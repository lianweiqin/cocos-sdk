"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GltfImageHandler = void 0;
const DataURI = __importStar(require("@cocos/data-uri"));
const fs_extra_1 = __importStar(require("fs-extra"));
const path_1 = __importStar(require("path"));
const urijs_1 = __importDefault(require("urijs"));
const url_1 = __importDefault(require("url"));
const image_mics_1 = require("../image/image-mics");
const uri_utils_1 = require("../utils/uri-utils");
const reader_manager_1 = require("./reader-manager");
const utils_1 = require("../../utils");
const match_image_type_pattern_1 = require("../utils/match-image-type-pattern");
const image_mime_type_to_ext_1 = require("../utils/image-mime-type-to-ext");
const base64_1 = require("../utils/base64");
const cc_1 = require("cc");
const utils_2 = require("../../utils");
const utils_3 = require("../image/utils");
const fbx_1 = __importDefault(require("../fbx"));
const gltf_1 = __importDefault(require("../gltf"));
exports.GltfImageHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'gltf-embeded-image',
    // 引擎内对应的类型
    assetType: 'cc.ImageAsset',
    iconInfo: {
        default: utils_3.defaultIconConfig,
        generateThumbnail(asset) {
            return {
                type: 'image',
                value: asset.library + asset.getData('imageExtName'),
            };
        },
    },
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '1.0.3',
        /**
         * 实际导入流程
         * 需要自己控制是否生成、拷贝文件
         *
         * 返回是否导入成功的 boolean
         * 如果返回 false，则下次启动还会重新导入
         * @param asset
         */
        async import(asset) {
            if (!asset.parent) {
                return false;
            }
            const imageIndex = asset.userData.gltfIndex;
            let version = gltf_1.default.importer.version;
            if (asset.parent.meta.importer === 'fbx') {
                version = fbx_1.default.importer.version;
            }
            const gltfConverter = await reader_manager_1.glTfReaderManager.getOrCreate(asset.parent, version);
            const glTFImage = gltfConverter.gltf.images[imageIndex];
            // The `mimeType` is the mime type which is recorded on or deduced from transport layer.
            let image;
            const tryLoadFile = async (fileURL) => {
                try {
                    const imagePath = url_1.default.fileURLToPath(fileURL);
                    const imageData = await fs_extra_1.default.readFile(imagePath);
                    // https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#file-extensions-and-mime-types
                    // > Implementations should use the image type pattern matching algorithm
                    // > from the MIME Sniffing Standard to detect PNG and JPEG images as file extensions
                    // > may be unavailable in some contexts.
                    const mimeType = (0, match_image_type_pattern_1.matchImageTypePattern)(imageData);
                    image = { data: imageData, mimeType, extName: path_1.default.extname(imagePath) };
                }
                catch (error) {
                    console.error((0, utils_1.i18nTranslate)('importer.gltf.failed_to_load_image', {
                        url: fileURL,
                        reason: error,
                    }), (0, utils_1.linkToAssetTarget)(asset.uuid));
                }
            };
            const resolved = asset.getSwapSpace().resolved;
            if (resolved) {
                const fileURL = url_1.default.pathToFileURL(resolved);
                await tryLoadFile(fileURL.href);
            }
            else {
                if (glTFImage.bufferView !== undefined) {
                    image = {
                        data: gltfConverter.readImageInBufferView(gltfConverter.gltf.bufferViews[glTFImage.bufferView]),
                    };
                }
                else if (glTFImage.uri !== undefined) {
                    // Note: should not be `asset.parent.source`, which may be path to fbx.
                    const glTFFilePath = gltfConverter.path;
                    const badURI = (error) => {
                        console.error(`The uri "${glTFImage.uri}" provided by model file${glTFFilePath} is not correct: ${error}`);
                    };
                    if (glTFImage.uri.startsWith('data:')) {
                        try {
                            const dataURI = DataURI.parse(glTFImage.uri);
                            if (!dataURI) {
                                throw new Error(`Unable to parse data uri "${glTFImage.uri}"`);
                            }
                            image = resolveImageDataURI(dataURI);
                        }
                        catch (error) {
                            badURI(error);
                        }
                    }
                    else {
                        // Note: should not be `asset.parent.source`, which may be path to fbx.
                        const glTFFilePath = gltfConverter.path;
                        let imageURI;
                        try {
                            const baseURI = url_1.default.pathToFileURL(glTFFilePath).toString();
                            let uriObj = new urijs_1.default(glTFImage.uri);
                            uriObj = uriObj.absoluteTo(baseURI);
                            (0, uri_utils_1.convertsEncodedSeparatorsInURI)(uriObj);
                            imageURI = uriObj.toString();
                        }
                        catch (error) {
                            badURI(error);
                        }
                        if (imageURI) {
                            if (!imageURI.startsWith('file://')) {
                                console.error((0, utils_1.i18nTranslate)('importer.gltf.image_uri_should_be_file_url'), (0, utils_1.linkToAssetTarget)(asset.uuid));
                            }
                            else {
                                await tryLoadFile(imageURI);
                            }
                        }
                    }
                }
            }
            const imageAsset = new cc_1.ImageAsset();
            if (image) {
                let extName;
                // Note, we prefer to use `mimeType` to detect image type and
                // reduce to use the possible `extName` if mime type is not available or is some we can't process.
                // https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#images
                // > When image data is provided by uri and mimeType is defined,
                // > client implementations should prefer JSON-defined MIME Type over one provided by transport layer.
                const mimeType = glTFImage.mimeType ?? image.mimeType;
                if (mimeType) {
                    extName = (0, image_mime_type_to_ext_1.imageMimeTypeToExt)(mimeType);
                }
                if (!extName) {
                    extName = image.extName;
                }
                if (!extName) {
                    throw new Error('Unknown image type');
                }
                let imageData = image.data;
                if (extName.toLowerCase() === '.tga') {
                    const converted = await (0, image_mics_1.convertTGA)(imageData);
                    if (converted instanceof Error || !converted) {
                        console.error((0, utils_1.i18nTranslate)('importer.gltf.failed_to_convert_tga'), (0, utils_1.linkToAssetTarget)(asset.uuid));
                        return false;
                    }
                    extName = converted.extName;
                    imageData = converted.data;
                }
                else if (extName.toLowerCase() === '.psd') {
                    const converted = await (0, image_mics_1.convertPSD)(imageData);
                    ({ extName, data: imageData } = converted);
                }
                else if (extName.toLowerCase() === '.exr') {
                    const tempFile = (0, path_1.join)(asset.temp, `image${extName}`);
                    await (0, fs_extra_1.outputFile)(tempFile, imageData);
                    // TODO 需要与 image/index 整合复用 https://github.com/cocos/3d-tasks/issues/19092
                    const converted = await (0, image_mics_1.convertHDROrEXR)(extName, tempFile, asset.uuid, asset.temp);
                    if (converted instanceof Error || !converted) {
                        console.error((0, utils_1.i18nTranslate)('importer.gltf.failed_to_convert_tga'), (0, utils_1.linkToAssetTarget)(asset.uuid));
                        return false;
                    }
                    extName = converted.extName;
                    imageData = converted.source;
                }
                imageAsset._setRawAsset(extName);
                asset.userData.fixAlphaTransparencyArtifacts = true;
                // 和imageImport保持一致 cocos/3d-tasks#13641
                imageData = await (0, utils_3.handleImageUserData)(asset, imageData, extName);
                await asset.saveToLibrary(extName, imageData);
                asset.setData('imageExtName', extName);
            }
            const serializeJSON = EditorExtends.serialize(imageAsset);
            await asset.saveToLibrary('.json', serializeJSON);
            const depends = (0, utils_2.getDependUUIDList)(serializeJSON);
            asset.setData('depends', depends);
            return true;
        },
    },
};
exports.default = exports.GltfImageHandler;
function resolveImageDataURI(uri) {
    if (!uri.base64 || !uri.mediaType || uri.mediaType.type !== 'image') {
        throw new Error(`Cannot understand data uri(base64: ${uri.base64}, mediaType: ${uri.mediaType}) for image.`);
    }
    const data = (0, base64_1.decodeBase64ToArrayBuffer)(uri.data);
    return {
        data: Buffer.from(data),
        mimeType: uri.mediaType.value,
    };
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW1hZ2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvYXNzZXQtaGFuZGxlci9hc3NldHMvZ2x0Zi9pbWFnZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5REFBMkM7QUFFM0MscURBQTBDO0FBQzFDLDZDQUFnQztBQUNoQyxrREFBd0I7QUFDeEIsOENBQXNCO0FBQ3RCLG9EQUE4RTtBQUM5RSxrREFBb0U7QUFDcEUscURBQXFEO0FBQ3JELHVDQUErRDtBQUMvRCxnRkFBMEU7QUFDMUUsNEVBQXFFO0FBQ3JFLDRDQUE0RDtBQUM1RCwyQkFBZ0M7QUFDaEMsdUNBQWdEO0FBQ2hELDBDQUF3RTtBQUV4RSxpREFBZ0M7QUFDaEMsbURBQWtDO0FBRXJCLFFBQUEsZ0JBQWdCLEdBQWlCO0lBQzFDLGdDQUFnQztJQUNoQyxJQUFJLEVBQUUsb0JBQW9CO0lBRTFCLFdBQVc7SUFDWCxTQUFTLEVBQUUsZUFBZTtJQUMxQixRQUFRLEVBQUU7UUFDTixPQUFPLEVBQUUseUJBQWlCO1FBQzFCLGlCQUFpQixDQUFDLEtBQVk7WUFDMUIsT0FBTztnQkFDSCxJQUFJLEVBQUUsT0FBTztnQkFDYixLQUFLLEVBQUUsS0FBSyxDQUFDLE9BQU8sR0FBRyxLQUFLLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQzthQUN2RCxDQUFDO1FBQ04sQ0FBQztLQUNKO0lBQ0QsUUFBUSxFQUFFO1FBQ04sbUJBQW1CO1FBQ25CLE9BQU8sRUFBRSxPQUFPO1FBQ2hCOzs7Ozs7O1dBT0c7UUFDSCxLQUFLLENBQUMsTUFBTSxDQUFDLEtBQW1CO1lBQzVCLElBQUksQ0FBQyxLQUFLLENBQUMsTUFBTSxFQUFFLENBQUM7Z0JBQ2hCLE9BQU8sS0FBSyxDQUFDO1lBQ2pCLENBQUM7WUFFRCxNQUFNLFVBQVUsR0FBRyxLQUFLLENBQUMsUUFBUSxDQUFDLFNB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UyxDQUFDLEtBQUs7S0FDaEMsQ0FBQztBQUNOLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBEYXRhVVJJIGZyb20gJ0Bjb2Nvcy9kYXRhLXVyaSc7XG5pbXBvcnQgeyBBc3NldCwgVmlydHVhbEFzc2V0IH0gZnJvbSAnQGNvY29zL2Fzc2V0LWRiJztcbmltcG9ydCBmcywgeyBvdXRwdXRGaWxlIH0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHBzLCB7IGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCBVUkkgZnJvbSAndXJpanMnO1xuaW1wb3J0IFVSTCBmcm9tICd1cmwnO1xuaW1wb3J0IHsgY29udmVydEhEUk9yRVhSLCBjb252ZXJ0UFNELCBjb252ZXJ0VEdBIH0gZnJvbSAnLi4vaW1hZ2UvaW1hZ2UtbWljcyc7XG5pbXBvcnQgeyBjb252ZXJ0c0VuY29kZWRTZXBhcmF0b3JzSW5VUkkgfSBmcm9tICcuLi91dGlscy91cmktdXRpbHMnO1xuaW1wb3J0IHsgZ2xUZlJlYWRlck1hbmFnZXIgfSBmcm9tICcuL3JlYWRlci1tYW5hZ2VyJztcbmltcG9ydCB7IGkxOG5UcmFuc2xhdGUsIGxpbmtUb0Fzc2V0VGFyZ2V0IH0gZnJvbSAnLi4vLi4vdXRpbHMnO1xuaW1wb3J0IHsgbWF0Y2hJbWFnZVR5cGVQYXR0ZXJuIH0gZnJvbSAnLi4vdXRpbHMvbWF0Y2gtaW1hZ2UtdHlwZS1wYXR0ZXJuJztcbmltcG9ydCB7IGltYWdlTWltZVR5cGVUb0V4dCB9IGZyb20gJy4uL3V0aWxzL2ltYWdlLW1pbWUtdHlwZS10by1leHQnO1xuaW1wb3J0IHsgZGVjb2RlQmFzZTY0VG9BcnJheUJ1ZmZlciB9IGZyb20gJy4uL3V0aWxzL2Jhc2U2NCc7XG5pbXBvcnQgeyBJbWFnZUFzc2V0IH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgZ2V0RGVwZW5kVVVJRExpc3QgfSBmcm9tICcuLi8uLi91dGlscyc7XG5pbXBvcnQgeyBkZWZhdWx0SWNvbkNvbmZpZywgaGFuZGxlSW1hZ2VVc2VyRGF0YSB9IGZyb20gJy4uL2ltYWdlL3V0aWxzJztcbmltcG9ydCB7IEFzc2V0SGFuZGxlciB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IEZieEhhbmRsZXIgZnJvbSAnLi4vZmJ4JztcbmltcG9ydCBHbHRmSGFuZGxlciBmcm9tICcuLi9nbHRmJztcblxuZXhwb3J0IGNvbnN0IEdsdGZJbWFnZUhhbmRsZXI6IEFzc2V0SGFuZGxlciA9IHtcbiAgICAvLyBIYW5kbGVyIOeahOWQjeWtl++8jOeUqOS6juaMh+WumiBIYW5kbGVyIGFzIOetiVxuICAgIG5hbWU6ICdnbHRmLWVtYmVkZWQtaW1hZ2UnLFxuXG4gICAgLy8g5byV5pOO5YaF5a+55bqU55qE57G75Z6LXG4gICAgYXNzZXRUeXBlOiAnY2MuSW1hZ2VBc3NldCcsXG4gICAgaWNvbkluZm86IHtcbiAgICAgICAgZGVmYXVsdDogZGVmYXVsdEljb25Db25maWcsXG4gICAgICAgIGdlbmVyYXRlVGh1bWJuYWlsKGFzc2V0OiBBc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICB0eXBlOiAnaW1hZ2UnLFxuICAgICAgICAgICAgICAgIHZhbHVlOiBhc3NldC5saWJyYXJ5ICsgYXNzZXQuZ2V0RGF0YSgnaW1hZ2VFeHROYW1lJyksXG4gICAgICAgICAgICB9O1xuICAgICAgICB9LFxuICAgIH0sXG4gICAgaW1wb3J0ZXI6IHtcbiAgICAgICAgLy8g54mI5pys5Y+35aaC5p6c5Y+Y5pu077yM5YiZ5Lya5by65Yi26YeN5paw5a+85YWlXG4gICAgICAgIHZlcnNpb246ICcxLjAuMycsXG4gICAgICAgIC8qKlxuICAgICAgICAgKiDlrp7pmYXlr7zlhaXmtYHnqItcbiAgICAgICAgICog6ZyA6KaB6Ieq5bex5o6n5Yi25piv5ZCm55Sf5oiQ44CB5ou36LSd5paH5Lu2XG4gICAgICAgICAqXG4gICAgICAgICAqIOi/lOWbnuaYr+WQpuWvvOWFpeaIkOWKn+eahCBib29sZWFuXG4gICAgICAgICAqIOWmguaenOi/lOWbniBmYWxzZe+8jOWImeS4i+asoeWQr+WKqOi/mOS8mumHjeaWsOWvvOWFpVxuICAgICAgICAgKiBAcGFyYW0gYXNzZXRcbiAgICAgICAgICovXG4gICAgICAgIGFzeW5jIGltcG9ydChhc3NldDogVmlydHVhbEFzc2V0KSB7XG4gICAgICAgICAgICBpZiAoIWFzc2V0LnBhcmVudCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgaW1hZ2VJbmRleCA9IGFzc2V0LnVzZXJEYXRhLmdsdGZJbmRleCBhcyBudW1iZXI7XG4gICAgICAgICAgICBsZXQgdmVyc2lvbiA9IEdsdGZIYW5kbGVyLmltcG9ydGVyLnZlcnNpb247XG4gICAgICAgICAgICBpZiAoYXNzZXQucGFyZW50Lm1ldGEuaW1wb3J0ZXIgPT09ICdmYngnKSB7XG4gICAgICAgICAgICAgICAgdmVyc2lvbiA9IEZieEhhbmRsZXIuaW1wb3J0ZXIudmVyc2lvbjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGdsdGZDb252ZXJ0ZXIgPSBhd2FpdCBnbFRmUmVhZGVyTWFuYWdlci5nZXRPckNyZWF0ZShhc3NldC5wYXJlbnQgYXMgQXNzZXQsIHZlcnNpb24pO1xuICAgICAgICAgICAgY29uc3QgZ2xURkltYWdlID0gZ2x0ZkNvbnZlcnRlci5nbHRmLmltYWdlcyFbaW1hZ2VJbmRleF07XG5cbiAgICAgICAgICAgIC8vIFRoZSBgbWltZVR5cGVgIGlzIHRoZSBtaW1lIHR5cGUgd2hpY2ggaXMgcmVjb3JkZWQgb24gb3IgZGVkdWNlZCBmcm9tIHRyYW5zcG9ydCBsYXllci5cbiAgICAgICAgICAgIGxldCBpbWFnZTogeyBkYXRhOiBCdWZmZXI7IG1pbWVUeXBlPzogc3RyaW5nOyBleHROYW1lPzogc3RyaW5nIH0gfCB1bmRlZmluZWQ7XG5cbiAgICAgICAgICAgIGNvbnN0IHRyeUxvYWRGaWxlID0gYXN5bmMgKGZpbGVVUkw6IHN0cmluZykgPT4ge1xuICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGltYWdlUGF0aCA9IFVSTC5maWxlVVJMVG9QYXRoKGZpbGVVUkwpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBpbWFnZURhdGEgPSBhd2FpdCBmcy5yZWFkRmlsZShpbWFnZVBhdGgpO1xuICAgICAgICAgICAgICAgICAgICAvLyBodHRwczovL2dpdGh1Yi5jb20vS2hyb25vc0dyb3VwL2dsVEYvdHJlZS9tYXN0ZXIvc3BlY2lmaWNhdGlvbi8yLjAjZmlsZS1leHRlbnNpb25zLWFuZC1taW1lLXR5cGVzXG4gICAgICAgICAgICAgICAgICAgIC8vID4gSW1wbGVtZW50YXRpb25zIHNob3VsZCB1c2UgdGhlIGltYWdlIHR5cGUgcGF0dGVybiBtYXRjaGluZyBhbGdvcml0aG1cbiAgICAgICAgICAgICAgICAgICAgLy8gPiBmcm9tIHRoZSBNSU1FIFNuaWZmaW5nIFN0YW5kYXJkIHRvIGRldGVjdCBQTkcgYW5kIEpQRUcgaW1hZ2VzIGFzIGZpbGUgZXh0ZW5zaW9uc1xuICAgICAgICAgICAgICAgICAgICAvLyA+IG1heSBiZSB1bmF2YWlsYWJsZSBpbiBzb21lIGNvbnRleHRzLlxuICAgICAgICAgICAgICAgICAgICBjb25zdCBtaW1lVHlwZSA9IG1hdGNoSW1hZ2VUeXBlUGF0dGVybihpbWFnZURhdGEpO1xuICAgICAgICAgICAgICAgICAgICBpbWFnZSA9IHsgZGF0YTogaW1hZ2VEYXRhLCBtaW1lVHlwZSwgZXh0TmFtZTogcHMuZXh0bmFtZShpbWFnZVBhdGgpIH07XG4gICAgICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihcbiAgICAgICAgICAgICAgICAgICAgICAgIGkxOG5UcmFuc2xhdGUoJ2ltcG9ydGVyLmdsdGYuZmFpbGVkX3RvX2xvYWRfaW1hZ2UnLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdXJsOiBmaWxlVVJMLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJlYXNvbjogZXJyb3IsXG4gICAgICAgICAgICAgICAgICAgICAgICB9KSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGxpbmtUb0Fzc2V0VGFyZ2V0KGFzc2V0LnV1aWQpLFxuICAgICAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG5cbiAgICAgICAgICAgIGNvbnN0IHJlc29sdmVkID0gYXNzZXQuZ2V0U3dhcFNwYWNlPHsgcmVzb2x2ZWQ/OiBzdHJpbmcgfT4oKS5yZXNvbHZlZDtcbiAgICAgICAgICAgIGlmIChyZXNvbHZlZCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGZpbGVVUkwgPSBVUkwucGF0aFRvRmlsZVVSTChyZXNvbHZlZCk7XG4gICAgICAgICAgICAgICAgYXdhaXQgdHJ5TG9hZEZpbGUoZmlsZVVSTC5ocmVmKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgaWYgKGdsVEZJbWFnZS5idWZmZXJWaWV3ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgaW1hZ2UgPSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBkYXRhOiBnbHRmQ29udmVydGVyLnJlYWRJbWFnZUluQnVmZmVyVmlldyhnbHRmQ29udmVydGVyLmdsdGYuYnVmZmVyVmlld3MhW2dsVEZJbWFnZS5idWZmZXJWaWV3XSksXG4gICAgICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgfSBlbHNlIGlmIChnbFRGSW1hZ2UudXJpICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gTm90ZTogc2hvdWxkIG5vdCBiZSBgYXNzZXQucGFyZW50LnNvdXJjZWAsIHdoaWNoIG1heSBiZSBwYXRoIHRvIGZieC5cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZ2xURkZpbGVQYXRoID0gZ2x0ZkNvbnZlcnRlci5wYXRoO1xuXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGJhZFVSSSA9IChlcnJvcjogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBUaGUgdXJpIFwiJHtnbFRGSW1hZ2UudXJpfVwiIHByb3ZpZGVkIGJ5IG1vZGVsIGZpbGUke2dsVEZGaWxlUGF0aH0gaXMgbm90IGNvcnJlY3Q6ICR7ZXJyb3J9YCk7XG4gICAgICAgICAgICAgICAgICAgIH07XG5cbiAgICAgICAgICAgICAgICAgICAgaWYgKGdsVEZJbWFnZS51cmkuc3RhcnRzV2l0aCgnZGF0YTonKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBkYXRhVVJJID0gRGF0YVVSSS5wYXJzZShnbFRGSW1hZ2UudXJpKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAoIWRhdGFVUkkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBVbmFibGUgdG8gcGFyc2UgZGF0YSB1cmkgXCIke2dsVEZJbWFnZS51cml9XCJgKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaW1hZ2UgPSByZXNvbHZlSW1hZ2VEYXRhVVJJKGRhdGFVUkkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBiYWRVUkkoZXJyb3IpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8gTm90ZTogc2hvdWxkIG5vdCBiZSBgYXNzZXQucGFyZW50LnNvdXJjZWAsIHdoaWNoIG1heSBiZSBwYXRoIHRvIGZieC5cbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGdsVEZGaWxlUGF0aCA9IGdsdGZDb252ZXJ0ZXIucGF0aDtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxldCBpbWFnZVVSSTogc3RyaW5nIHwgdW5kZWZpbmVkO1xuICAgICAgICAgICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBiYXNlVVJJID0gVVJMLnBhdGhUb0ZpbGVVUkwoZ2xURkZpbGVQYXRoKS50b1N0cmluZygpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxldCB1cmlPYmogPSBuZXcgVVJJKGdsVEZJbWFnZS51cmkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHVyaU9iaiA9IHVyaU9iai5hYnNvbHV0ZVRvKGJhc2VVUkkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnZlcnRzRW5jb2RlZFNlcGFyYXRvcnNJblVSSSh1cmlPYmopO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGltYWdlVVJJID0gdXJpT2JqLnRvU3RyaW5nKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGJhZFVSSShlcnJvcik7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChpbWFnZVVSSSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmICghaW1hZ2VVUkkuc3RhcnRzV2l0aCgnZmlsZTovLycpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBpMThuVHJhbnNsYXRlKCdpbXBvcnRlci5nbHRmLmltYWdlX3VyaV9zaG91bGRfYmVfZmlsZV91cmwnKSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxpbmtUb0Fzc2V0VGFyZ2V0KGFzc2V0LnV1aWQpLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGF3YWl0IHRyeUxvYWRGaWxlKGltYWdlVVJJKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnN0IGltYWdlQXNzZXQgPSBuZXcgSW1hZ2VBc3NldCgpO1xuICAgICAgICAgICAgaWYgKGltYWdlKSB7XG4gICAgICAgICAgICAgICAgbGV0IGV4dE5hbWU6IHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICAgICAgICAgICAgICAvLyBOb3RlLCB3ZSBwcmVmZXIgdG8gdXNlIGBtaW1lVHlwZWAgdG8gZGV0ZWN0IGltYWdlIHR5cGUgYW5kXG4gICAgICAgICAgICAgICAgLy8gcmVkdWNlIHRvIHVzZSB0aGUgcG9zc2libGUgYGV4dE5hbWVgIGlmIG1pbWUgdHlwZSBpcyBub3QgYXZhaWxhYmxlIG9yIGlzIHNvbWUgd2UgY2FuJ3QgcHJvY2Vzcy5cbiAgICAgICAgICAgICAgICAvLyBodHRwczovL2dpdGh1Yi5jb20vS2hyb25vc0dyb3VwL2dsVEYvdHJlZS9tYXN0ZXIvc3BlY2lmaWNhdGlvbi8yLjAjaW1hZ2VzXG4gICAgICAgICAgICAgICAgLy8gPiBXaGVuIGltYWdlIGRhdGEgaXMgcHJvdmlkZWQgYnkgdXJpIGFuZCBtaW1lVHlwZSBpcyBkZWZpbmVkLFxuICAgICAgICAgICAgICAgIC8vID4gY2xpZW50IGltcGxlbWVudGF0aW9ucyBzaG91bGQgcHJlZmVyIEpTT04tZGVmaW5lZCBNSU1FIFR5cGUgb3ZlciBvbmUgcHJvdmlkZWQgYnkgdHJhbnNwb3J0IGxheWVyLlxuICAgICAgICAgICAgICAgIGNvbnN0IG1pbWVUeXBlID0gZ2xURkltYWdlLm1pbWVUeXBlID8/IGltYWdlLm1pbWVUeXBlO1xuICAgICAgICAgICAgICAgIGlmIChtaW1lVHlwZSkge1xuICAgICAgICAgICAgICAgICAgICBleHROYW1lID0gaW1hZ2VNaW1lVHlwZVRvRXh0KG1pbWVUeXBlKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaWYgKCFleHROYW1lKSB7XG4gICAgICAgICAgICAgICAgICAgIGV4dE5hbWUgPSBpbWFnZS5leHROYW1lO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAoIWV4dE5hbWUpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdVbmtub3duIGltYWdlIHR5cGUnKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgbGV0IGltYWdlRGF0YTogQnVmZmVyIHwgc3RyaW5nID0gaW1hZ2UuZGF0YTtcbiAgICAgICAgICAgICAgICBpZiAoZXh0TmFtZS50b0xvd2VyQ2FzZSgpID09PSAnLnRnYScpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29udmVydGVkID0gYXdhaXQgY29udmVydFRHQShpbWFnZURhdGEpO1xuICAgICAgICAgICAgICAgICAgICBpZiAoY29udmVydGVkIGluc3RhbmNlb2YgRXJyb3IgfHwgIWNvbnZlcnRlZCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihpMThuVHJhbnNsYXRlKCdpbXBvcnRlci5nbHRmLmZhaWxlZF90b19jb252ZXJ0X3RnYScpLCBsaW5rVG9Bc3NldFRhcmdldChhc3NldC51dWlkKSk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgZXh0TmFtZSA9IGNvbnZlcnRlZC5leHROYW1lO1xuICAgICAgICAgICAgICAgICAgICBpbWFnZURhdGEgPSBjb252ZXJ0ZWQuZGF0YTtcbiAgICAgICAgICAgICAgICB9IGVsc2UgaWYgKGV4dE5hbWUudG9Mb3dlckNhc2UoKSA9PT0gJy5wc2QnKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbnZlcnRlZCA9IGF3YWl0IGNvbnZlcnRQU0QoaW1hZ2VEYXRhKTtcbiAgICAgICAgICAgICAgICAgICAgKHsgZXh0TmFtZSwgZGF0YTogaW1hZ2VEYXRhIH0gPSBjb252ZXJ0ZWQpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAoZXh0TmFtZS50b0xvd2VyQ2FzZSgpID09PSAnLmV4cicpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdGVtcEZpbGUgPSBqb2luKGFzc2V0LnRlbXAsIGBpbWFnZSR7ZXh0TmFtZX1gKTtcbiAgICAgICAgICAgICAgICAgICAgYXdhaXQgb3V0cHV0RmlsZSh0ZW1wRmlsZSwgaW1hZ2VEYXRhKTtcbiAgICAgICAgICAgICAgICAgICAgLy8gVE9ETyDpnIDopoHkuI4gaW1hZ2UvaW5kZXgg5pW05ZCI5aSN55SoIGh0dHBzOi8vZ2l0aHViLmNvbS9jb2Nvcy8zZC10YXNrcy9pc3N1ZXMvMTkwOTJcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29udmVydGVkID0gYXdhaXQgY29udmVydEhEUk9yRVhSKGV4dE5hbWUsIHRlbXBGaWxlLCBhc3NldC51dWlkLCBhc3NldC50ZW1wKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGNvbnZlcnRlZCBpbnN0YW5jZW9mIEVycm9yIHx8ICFjb252ZXJ0ZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoaTE4blRyYW5zbGF0ZSgnaW1wb3J0ZXIuZ2x0Zi5mYWlsZWRfdG9fY29udmVydF90Z2EnKSwgbGlua1RvQXNzZXRUYXJnZXQoYXNzZXQudXVpZCkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGV4dE5hbWUgPSBjb252ZXJ0ZWQuZXh0TmFtZTtcbiAgICAgICAgICAgICAgICAgICAgaW1hZ2VEYXRhID0gY29udmVydGVkLnNvdXJjZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaW1hZ2VBc3NldC5fc2V0UmF3QXNzZXQoZXh0TmFtZSk7XG4gICAgICAgICAgICAgICAgYXNzZXQudXNlckRhdGEuZml4QWxwaGFUcmFuc3BhcmVuY3lBcnRpZmFjdHMgPSB0cnVlO1xuICAgICAgICAgICAgICAgIC8vIOWSjGltYWdlSW1wb3J05L+d5oyB5LiA6Ie0IGNvY29zLzNkLXRhc2tzIzEzNjQxXG4gICAgICAgICAgICAgICAgaW1hZ2VEYXRhID0gYXdhaXQgaGFuZGxlSW1hZ2VVc2VyRGF0YShhc3NldCwgaW1hZ2VEYXRhLCBleHROYW1lKTtcbiAgICAgICAgICAgICAgICBhd2FpdCBhc3NldC5zYXZlVG9MaWJyYXJ5KGV4dE5hbWUsIGltYWdlRGF0YSk7XG4gICAgICAgICAgICAgICAgYXNzZXQuc2V0RGF0YSgnaW1hZ2VFeHROYW1lJywgZXh0TmFtZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnN0IHNlcmlhbGl6ZUpTT04gPSBFZGl0b3JFeHRlbmRzLnNlcmlhbGl6ZShpbWFnZUFzc2V0KTtcbiAgICAgICAgICAgIGF3YWl0IGFzc2V0LnNhdmVUb0xpYnJhcnkoJy5qc29uJywgc2VyaWFsaXplSlNPTik7XG5cbiAgICAgICAgICAgIGNvbnN0IGRlcGVuZHMgPSBnZXREZXBlbmRVVUlETGlzdChzZXJpYWxpemVKU09OKTtcbiAgICAgICAgICAgIGFzc2V0LnNldERhdGEoJ2RlcGVuZHMnLCBkZXBlbmRzKTtcblxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0sXG4gICAgfSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IEdsdGZJbWFnZUhhbmRsZXI7XG5cbmZ1bmN0aW9uIHJlc29sdmVJbWFnZURhdGFVUkkodXJpOiBEYXRhVVJJLkRhdGFVUkkpOiB7IGRhdGE6IEJ1ZmZlcjsgbWltZVR5cGU6IHN0cmluZyB9IHtcbiAgICBpZiAoIXVyaS5iYXNlNjQgfHwgIXVyaS5tZWRpYVR5cGUgfHwgdXJpLm1lZGlhVHlwZS50eXBlICE9PSAnaW1hZ2UnKSB7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcihgQ2Fubm90IHVuZGVyc3RhbmQgZGF0YSB1cmkoYmFzZTY0OiAke3VyaS5iYXNlNjR9LCBtZWRpYVR5cGU6ICR7dXJpLm1lZGlhVHlwZX0pIGZvciBpbWFnZS5gKTtcbiAgICB9XG4gICAgY29uc3QgZGF0YSA9IGRlY29kZUJhc2U2NFRvQXJyYXlCdWZmZXIodXJpLmRhdGEpO1xuICAgIHJldHVybiB7XG4gICAgICAgIGRhdGE6IEJ1ZmZlci5mcm9tKGRhdGEpLFxuICAgICAgICBtaW1lVHlwZTogdXJpLm1lZGlhVHlwZS52YWx1ZSxcbiAgICB9O1xufVxuIl19