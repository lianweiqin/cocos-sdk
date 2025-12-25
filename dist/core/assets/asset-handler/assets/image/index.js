"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageHandler = void 0;
const fs_extra_1 = require("fs-extra");
const erp_texture_cube_1 = require("../erp-texture-cube");
const image_mics_1 = require("./image-mics");
const sharp_1 = __importDefault(require("sharp"));
const path_1 = require("path");
const utils_1 = require("./utils");
const utils_2 = __importDefault(require("../../../../base/utils"));
exports.ImageHandler = {
    displayName: 'i18n:ENGINE.assets.image.label',
    description: 'i18n:ENGINE.assets.image.description',
    // Handler 的名字，用于指定 Handler as 等
    name: 'image',
    // 引擎内对应的类型
    assetType: 'cc.ImageAsset',
    open: utils_1.openImageAsset,
    iconInfo: {
        default: utils_1.defaultIconConfig,
        generateThumbnail(asset) {
            const extname = asset.meta.files.find((extName) => extName !== '.json') || '.png';
            return {
                type: 'image',
                value: asset.library + extname,
            };
        },
    },
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '1.0.27',
        /**
         * 是否强制刷新
         * @param asset
         */
        async force(asset) {
            return false;
        },
        /**
         * @param asset
         */
        async import(asset) {
            let extName = asset.extname.toLocaleLowerCase();
            // If it's a string, is a path to the image file.
            // Else it's the image data buffer.
            let imageDataBufferOrimagePath = asset.source;
            const userData = asset.meta.userData;
            // 这个流程会将不同类型的图片转成 png
            if (extName === '.bmp') {
                const converted = await (0, image_mics_1.convertHDR)(asset.source, asset.uuid, asset.temp);
                if (converted instanceof Error || !converted) {
                    console.error('Failed to convert bmp image.');
                    return false;
                }
                extName = converted.extName;
                imageDataBufferOrimagePath = converted.source;
                // bmp 导入的，默认钩上 isRGBE
                userData.isRGBE = true;
                // 对于 rgbe 类型图片默认关闭这个选项
                userData.fixAlphaTransparencyArtifacts ||= false;
            }
            else if (extName === '.znt') {
                const source = asset.source;
                const converted = await (0, image_mics_1.convertHDR)(source, asset.uuid, asset.temp);
                if (converted instanceof Error || !converted) {
                    console.error(`Failed to convert asset {asset(${asset.uuid})}.`);
                    return false;
                }
                extName = converted.extName;
                imageDataBufferOrimagePath = converted.source;
                // 对于 rgbe 类型图片默认关闭这个选项
                userData.fixAlphaTransparencyArtifacts = false;
                userData.isRGBE = true;
            }
            else if (extName === '.hdr' || extName === '.exr') {
                const source = asset.source;
                const converted = await (0, image_mics_1.convertHDROrEXR)(extName, source, asset.uuid, asset.temp);
                if (converted instanceof Error || !converted) {
                    console.error(`Failed to convert asset {asset(${asset.uuid})}.`);
                    return false;
                }
                extName = converted.extName;
                imageDataBufferOrimagePath = converted.source;
                // 对于 rgbe 类型图片默认关闭这个选项
                userData.fixAlphaTransparencyArtifacts = false;
                // hdr 导入的，默认钩上 isRGBE
                userData.isRGBE = true;
                const sharpResult = await (0, sharp_1.default)(imageDataBufferOrimagePath);
                const metaData = await sharpResult.metadata();
                // 长宽符合 cubemap 的导入规则时，默认导入成 texture cube
                if (!userData.type && (0, erp_texture_cube_1.checkSize)(metaData.width, metaData.height)) {
                    userData.type = 'texture cube';
                }
                const signFile = (0, path_1.join)(converted.source.replace('.png', '_sign.png'));
                if ((0, fs_extra_1.existsSync)(signFile)) {
                    userData.sign = utils_2.default.Path.resolveToUrl(signFile, 'project');
                }
                const alphaFile = (0, path_1.join)(converted.source.replace('.png', '_alpha.png'));
                if ((0, fs_extra_1.existsSync)(alphaFile)) {
                    userData.alpha = utils_2.default.Path.resolveToUrl(alphaFile, 'project');
                }
            }
            else if (extName === '.tga') {
                const converted = await (0, image_mics_1.convertTGA)(await (0, fs_extra_1.readFile)(asset.source));
                if (converted instanceof Error || !converted) {
                    console.error('Failed to convert tga image.');
                    return false;
                }
                extName = converted.extName;
                imageDataBufferOrimagePath = converted.data;
            }
            else if (extName === '.psd') {
                const converted = await (0, image_mics_1.convertPSD)(await (0, fs_extra_1.readFile)(asset.source));
                extName = converted.extName;
                imageDataBufferOrimagePath = converted.data;
            }
            else if (extName === '.tif' || extName === '.tiff') {
                const converted = await (0, image_mics_1.convertTIFF)(asset.source);
                if (converted instanceof Error || !converted) {
                    console.error(`Failed to convert ${extName} image.`);
                    return false;
                }
                extName = converted.extName;
                imageDataBufferOrimagePath = converted.data;
            }
            // 为不同导入类型的图片设置伪影的默认值
            if (userData.fixAlphaTransparencyArtifacts === undefined) {
                userData.fixAlphaTransparencyArtifacts = (0, utils_1.isCapableToFixAlphaTransparencyArtifacts)(asset, userData.type, asset.extname);
            }
            imageDataBufferOrimagePath = await (0, utils_1.handleImageUserData)(asset, imageDataBufferOrimagePath, extName);
            await (0, utils_1.saveImageAsset)(asset, imageDataBufferOrimagePath, extName, asset.basename);
            await (0, utils_1.importWithType)(asset, userData.type, asset.basename, asset.extname);
            if (userData.sign) {
                await asset.createSubAsset('sign', 'sign-image', {
                    displayName: 'sign',
                });
            }
            // if (userData.alpha) {
            //     // TODO 暂时先用着，后续可以更改更通用的名字
            //     await asset.createSubAsset('alpha', 'sign-image', {
            //         displayName: 'alpha',
            //     });
            // }
            // await this.importWithType(asset, userData.type, asset.basename);
            if (userData.alpha) {
                // TODO 暂时先用着，后续可以更改更通用的名字
                await asset.createSubAsset('alpha', 'alpha-image', {
                    displayName: 'alpha',
                });
            }
            return true;
        },
    },
    userDataConfig: {
        default: {
            type: {
                label: 'i18n:ENGINE.assets.image.type',
                default: 'sprite-frame',
                render: {
                    ui: 'ui-select',
                    items: [
                        {
                            label: 'raw',
                            value: 'raw',
                        },
                        {
                            label: 'texture',
                            value: 'texture',
                        },
                        {
                            label: 'normal map',
                            value: 'normal map',
                        },
                        {
                            label: 'sprite-frame',
                            value: 'sprite-frame',
                        },
                        {
                            label: 'texture cube',
                            value: 'texture cube',
                        },
                    ],
                },
            },
            flipVertical: {
                label: 'i18n:ENGINE.assets.image.flipVertical',
                render: {
                    ui: 'ui-checkbox',
                },
            },
        },
    },
    /**
     * 判断是否允许使用当前的 Handler 进行导入
     * @param asset
     */
    async validate(asset) {
        return !(await asset.isDirectory());
    },
};
exports.default = exports.ImageHandler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvYXNzZXQtaGFuZGxlci9hc3NldHMvaW1hZ2UvaW5kZXgudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBQ0EsdUNBQWdEO0FBQ2hELDBEQUFnRDtBQUNoRCw2Q0FBZ0c7QUFDaEcsa0RBQTBCO0FBRzFCLCtCQUE0QjtBQUM1QixtQ0FPaUI7QUFFakIsbUVBQTJDO0FBRTlCLFFBQUEsWUFBWSxHQUFpQjtJQUN0QyxXQUFXLEVBQUUsZ0NBQWdDO0lBQzdDLFdBQVcsRUFBRSxzQ0FBc0M7SUFDbkQsZ0NBQWdDO0lBQ2hDLElBQUksRUFBRSxPQUFPO0lBRWIsV0FBVztJQUNYLFNBQVMsRUFBRSxlQUFlO0lBQzFCLElBQUksRUFBRSxzQkFBYztJQUNwQixRQUFRLEVBQUU7UUFDTixPQUFPLEVBQUUseUJBQWlCO1FBQzFCLGlCQUFpQixDQUFDLEtBQVk7WUFDMUIsTUFBTSxPQUFPLEdBQUcsS0FBSyxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLENBQUMsT0FBTyxFQUFFLEVBQUUsQ0FBQyxPQUFPLEtBQUssT0FBTyxDQUFDLElBQUksTUFBTSxDQUFDO1lBQ2xGLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLE9BQU87Z0JBQ2IsS0FBSyxFQUFFLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTzthQUNqQyxDQUFDO1FBQ04sQ0FBQztLQUNKO0lBQ0QsUUFBUSxFQUFFO1FBQ04sbUJBQW1CO1FBQ25CLE9BQU8sRUFBRSxRQUFRO1FBQ2pCOzs7V0FHRztRQUNILEtBQUssQ0FBQyxLQUFLLENBQUMsS0FBWTtZQUNwQixPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDO1FBQ0Q7O1dBRUc7UUFDSCxLQUFLLENBQUMsTUFBTSxDQUFDLEtBQVk7WUFDckIsSUFBSSxPQUFPLEdBQUcsS0FBSyxDQUFDLE9BQU8sQ0FBQyxpQkFBaUIsRUFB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QUNyQixLQUFLLEVBQUUsY0FBYzt5QkFDeEI7d0JBQ0Q7NEJBQ0ksS0FBSyxFQUFFLGNBQWM7NEJBQ3JCLEtBQUssRUFBRSxjQUFjO3lCQUN4QjtxQkFDSjtpQkFDSjthQUNKO1lBQ0QsWUFBWSxFQUFFO2dCQUNWLEtBQUssRUFBRSx1Q0FBdUM7Z0JBQzlDLE1BQU0sRUFBRTtvQkFDSixFQUFFLEVBQUUsYUFBYTtpQkFDcEI7YUFDSjtTQUNKO0tBQ0o7SUFFRDs7O09BR0c7SUFDSCxLQUFLLENBQUMsUUFBUSxDQUFDLEtBQVk7UUFDdkIsT0FBTyxDQUFDLENBQUMsTUFBTSxLQUFLLENBQUMsV0FBVyxFQUFFLENBQUMsQ0FBQztJQUN4QyxDQUFDO0NBQ0osQ0FBQztBQUVGLGtCQUFlLG9CQUFZLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBBc3NldCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYic7XG5pbXBvcnQgeyBleGlzdHNTeW5jLCByZWFkRmlsZSB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGNoZWNrU2l6ZSB9IGZyb20gJy4uL2VycC10ZXh0dXJlLWN1YmUnO1xuaW1wb3J0IHsgY29udmVydFRHQSwgY29udmVydFBTRCwgY29udmVydFRJRkYsIGNvbnZlcnRIRFJPckVYUiwgY29udmVydEhEUiB9IGZyb20gJy4vaW1hZ2UtbWljcyc7XG5pbXBvcnQgU2hhcnAgZnJvbSAnc2hhcnAnO1xuaW1wb3J0IHsgSW1hZ2VBc3NldFVzZXJEYXRhIH0gZnJvbSAnLi4vLi4vLi4vQHR5cGVzL3VzZXJEYXRhcyc7XG5cbmltcG9ydCB7IGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCB7XG4gICAgZGVmYXVsdEljb25Db25maWcsXG4gICAgaGFuZGxlSW1hZ2VVc2VyRGF0YSxcbiAgICBpbXBvcnRXaXRoVHlwZSxcbiAgICBpc0NhcGFibGVUb0ZpeEFscGhhVHJhbnNwYXJlbmN5QXJ0aWZhY3RzLFxuICAgIG9wZW5JbWFnZUFzc2V0LFxuICAgIHNhdmVJbWFnZUFzc2V0LFxufSBmcm9tICcuL3V0aWxzJztcbmltcG9ydCB7IEFzc2V0SGFuZGxlciB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuXG5leHBvcnQgY29uc3QgSW1hZ2VIYW5kbGVyOiBBc3NldEhhbmRsZXIgPSB7XG4gICAgZGlzcGxheU5hbWU6ICdpMThuOkVOR0lORS5hc3NldHMuaW1hZ2UubGFiZWwnLFxuICAgIGRlc2NyaXB0aW9uOiAnaTE4bjpFTkdJTkUuYXNzZXRzLmltYWdlLmRlc2NyaXB0aW9uJyxcbiAgICAvLyBIYW5kbGVyIOeahOWQjeWtl++8jOeUqOS6juaMh+WumiBIYW5kbGVyIGFzIOetiVxuICAgIG5hbWU6ICdpbWFnZScsXG5cbiAgICAvLyDlvJXmk47lhoXlr7nlupTnmoTnsbvlnotcbiAgICBhc3NldFR5cGU6ICdjYy5JbWFnZUFzc2V0JyxcbiAgICBvcGVuOiBvcGVuSW1hZ2VBc3NldCxcbiAgICBpY29uSW5mbzoge1xuICAgICAgICBkZWZhdWx0OiBkZWZhdWx0SWNvbkNvbmZpZyxcbiAgICAgICAgZ2VuZXJhdGVUaHVtYm5haWwoYXNzZXQ6IEFzc2V0KSB7XG4gICAgICAgICAgICBjb25zdCBleHRuYW1lID0gYXNzZXQubWV0YS5maWxlcy5maW5kKChleHROYW1lKSA9PiBleHROYW1lICE9PSAnLmpzb24nKSB8fCAnLnBuZyc7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHR5cGU6ICdpbWFnZScsXG4gICAgICAgICAgICAgICAgdmFsdWU6IGFzc2V0LmxpYnJhcnkgKyBleHRuYW1lLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIGltcG9ydGVyOiB7XG4gICAgICAgIC8vIOeJiOacrOWPt+WmguaenOWPmOabtO+8jOWImeS8muW8uuWItumHjeaWsOWvvOWFpVxuICAgICAgICB2ZXJzaW9uOiAnMS4wLjI3JyxcbiAgICAgICAgLyoqXG4gICAgICAgICAqIOaYr+WQpuW8uuWItuWIt+aWsFxuICAgICAgICAgKiBAcGFyYW0gYXNzZXRcbiAgICAgICAgICovXG4gICAgICAgIGFzeW5jIGZvcmNlKGFzc2V0OiBBc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9LFxuICAgICAgICAvKipcbiAgICAgICAgICogQHBhcmFtIGFzc2V0XG4gICAgICAgICAqL1xuICAgICAgICBhc3luYyBpbXBvcnQoYXNzZXQ6IEFzc2V0KSB7XG4gICAgICAgICAgICBsZXQgZXh0TmFtZSA9IGFzc2V0LmV4dG5hbWUudG9Mb2NhbGVMb3dlckNhc2UoKTtcbiAgICAgICAgICAgIC8vIElmIGl0J3MgYSBzdHJpbmcsIGlzIGEgcGF0aCB0byB0aGUgaW1hZ2UgZmlsZS5cbiAgICAgICAgICAgIC8vIEVsc2UgaXQncyB0aGUgaW1hZ2UgZGF0YSBidWZmZXIuXG4gICAgICAgICAgICBsZXQgaW1hZ2VEYXRhQnVmZmVyT3JpbWFnZVBhdGg6IHN0cmluZyB8IEJ1ZmZlciA9IGFzc2V0LnNvdXJjZTtcbiAgICAgICAgICAgIGNvbnN0IHVzZXJEYXRhID0gYXNzZXQubWV0YS51c2VyRGF0YSBhcyBJbWFnZUFzc2V0VXNlckRhdGE7XG5cbiAgICAgICAgICAgIC8vIOi/meS4qua1geeoi+S8muWwhuS4jeWQjOexu+Wei+eahOWbvueJh+i9rOaIkCBwbmdcbiAgICAgICAgICAgIGlmIChleHROYW1lID09PSAnLmJtcCcpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBjb252ZXJ0ZWQgPSBhd2FpdCBjb252ZXJ0SERSKGFzc2V0LnNvdXJjZSwgYXNzZXQudXVpZCwgYXNzZXQudGVtcCk7XG4gICAgICAgICAgICAgICAgaWYgKGNvbnZlcnRlZCBpbnN0YW5jZW9mIEVycm9yIHx8ICFjb252ZXJ0ZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGNvbnZlcnQgYm1wIGltYWdlLicpO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGV4dE5hbWUgPSBjb252ZXJ0ZWQuZXh0TmFtZTtcbiAgICAgICAgICAgICAgICBpbWFnZURhdGFCdWZmZXJPcmltYWdlUGF0aCA9IGNvbnZlcnRlZC5zb3VyY2U7XG5cbiAgICAgICAgICAgICAgICAvLyBibXAg5a+85YWl55qE77yM6buY6K6k6ZKp5LiKIGlzUkdCRVxuICAgICAgICAgICAgICAgIHVzZXJEYXRhLmlzUkdCRSA9IHRydWU7XG4gICAgICAgICAgICAgICAgLy8g5a+55LqOIHJnYmUg57G75Z6L5Zu+54mH6buY6K6k5YWz6Zet6L+Z5Liq6YCJ6aG5XG4gICAgICAgICAgICAgICAgdXNlckRhdGEuZml4QWxwaGFUcmFuc3BhcmVuY3lBcnRpZmFjdHMgfHw9IGZhbHNlO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChleHROYW1lID09PSAnLnpudCcpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBzb3VyY2UgPSBhc3NldC5zb3VyY2U7XG4gICAgICAgICAgICAgICAgY29uc3QgY29udmVydGVkID0gYXdhaXQgY29udmVydEhEUihzb3VyY2UsIGFzc2V0LnV1aWQsIGFzc2V0LnRlbXApO1xuICAgICAgICAgICAgICAgIGlmIChjb252ZXJ0ZWQgaW5zdGFuY2VvZiBFcnJvciB8fCAhY29udmVydGVkKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYEZhaWxlZCB0byBjb252ZXJ0IGFzc2V0IHthc3NldCgke2Fzc2V0LnV1aWR9KX0uYCk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZXh0TmFtZSA9IGNvbnZlcnRlZC5leHROYW1lO1xuICAgICAgICAgICAgICAgIGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoID0gY29udmVydGVkLnNvdXJjZTtcbiAgICAgICAgICAgICAgICAvLyDlr7nkuo4gcmdiZSDnsbvlnovlm77niYfpu5jorqTlhbPpl63ov5nkuKrpgInpoblcbiAgICAgICAgICAgICAgICB1c2VyRGF0YS5maXhBbHBoYVRyYW5zcGFyZW5jeUFydGlmYWN0cyA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIHVzZXJEYXRhLmlzUkdCRSA9IHRydWU7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKGV4dE5hbWUgPT09ICcuaGRyJyB8fCBleHROYW1lID09PSAnLmV4cicpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBzb3VyY2UgPSBhc3NldC5zb3VyY2U7XG4gICAgICAgICAgICAgICAgY29uc3QgY29udmVydGVkID0gYXdhaXQgY29udmVydEhEUk9yRVhSKGV4dE5hbWUsIHNvdXJjZSwgYXNzZXQudXVpZCwgYXNzZXQudGVtcCk7XG4gICAgICAgICAgICAgICAgaWYgKGNvbnZlcnRlZCBpbnN0YW5jZW9mIEVycm9yIHx8ICFjb252ZXJ0ZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgRmFpbGVkIHRvIGNvbnZlcnQgYXNzZXQge2Fzc2V0KCR7YXNzZXQudXVpZH0pfS5gKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBleHROYW1lID0gY29udmVydGVkLmV4dE5hbWU7XG4gICAgICAgICAgICAgICAgaW1hZ2VEYXRhQnVmZmVyT3JpbWFnZVBhdGggPSBjb252ZXJ0ZWQuc291cmNlO1xuICAgICAgICAgICAgICAgIC8vIOWvueS6jiByZ2JlIOexu+Wei+WbvueJh+m7mOiupOWFs+mXrei/meS4qumAiemhuVxuICAgICAgICAgICAgICAgIHVzZXJEYXRhLmZpeEFscGhhVHJhbnNwYXJlbmN5QXJ0aWZhY3RzID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgLy8gaGRyIOWvvOWFpeeahO+8jOm7mOiupOmSqeS4iiBpc1JHQkVcbiAgICAgICAgICAgICAgICB1c2VyRGF0YS5pc1JHQkUgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGNvbnN0IHNoYXJwUmVzdWx0ID0gYXdhaXQgU2hhcnAoaW1hZ2VEYXRhQnVmZmVyT3JpbWFnZVBhdGgpO1xuICAgICAgICAgICAgICAgIGNvbnN0IG1ldGFEYXRhID0gYXdhaXQgc2hhcnBSZXN1bHQubWV0YWRhdGEoKTtcbiAgICAgICAgICAgICAgICAvLyDplb/lrr3nrKblkIggY3ViZW1hcCDnmoTlr7zlhaXop4TliJnml7bvvIzpu5jorqTlr7zlhaXmiJAgdGV4dHVyZSBjdWJlXG4gICAgICAgICAgICAgICAgaWYgKCF1c2VyRGF0YS50eXBlICYmIGNoZWNrU2l6ZShtZXRhRGF0YS53aWR0aCEsIG1ldGFEYXRhLmhlaWdodCEpKSB7XG4gICAgICAgICAgICAgICAgICAgIHVzZXJEYXRhLnR5cGUgPSAndGV4dHVyZSBjdWJlJztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3Qgc2lnbkZpbGUgPSBqb2luKGNvbnZlcnRlZC5zb3VyY2UucmVwbGFjZSgnLnBuZycsICdfc2lnbi5wbmcnKSk7XG4gICAgICAgICAgICAgICAgaWYgKGV4aXN0c1N5bmMoc2lnbkZpbGUpKSB7XG4gICAgICAgICAgICAgICAgICAgIHVzZXJEYXRhLnNpZ24gPSB1dGlscy5QYXRoLnJlc29sdmVUb1VybChzaWduRmlsZSwgJ3Byb2plY3QnKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgYWxwaGFGaWxlID0gam9pbihjb252ZXJ0ZWQuc291cmNlLnJlcGxhY2UoJy5wbmcnLCAnX2FscGhhLnBuZycpKTtcbiAgICAgICAgICAgICAgICBpZiAoZXhpc3RzU3luYyhhbHBoYUZpbGUpKSB7XG4gICAgICAgICAgICAgICAgICAgIHVzZXJEYXRhLmFscGhhID0gdXRpbHMuUGF0aC5yZXNvbHZlVG9VcmwoYWxwaGFGaWxlLCAncHJvamVjdCcpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSBpZiAoZXh0TmFtZSA9PT0gJy50Z2EnKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY29udmVydGVkID0gYXdhaXQgY29udmVydFRHQShhd2FpdCByZWFkRmlsZShhc3NldC5zb3VyY2UpKTtcbiAgICAgICAgICAgICAgICBpZiAoY29udmVydGVkIGluc3RhbmNlb2YgRXJyb3IgfHwgIWNvbnZlcnRlZCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gY29udmVydCB0Z2EgaW1hZ2UuJyk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZXh0TmFtZSA9IGNvbnZlcnRlZC5leHROYW1lO1xuICAgICAgICAgICAgICAgIGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoID0gY29udmVydGVkLmRhdGE7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKGV4dE5hbWUgPT09ICcucHNkJykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNvbnZlcnRlZCA9IGF3YWl0IGNvbnZlcnRQU0QoYXdhaXQgcmVhZEZpbGUoYXNzZXQuc291cmNlKSk7XG4gICAgICAgICAgICAgICAgZXh0TmFtZSA9IGNvbnZlcnRlZC5leHROYW1lO1xuICAgICAgICAgICAgICAgIGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoID0gY29udmVydGVkLmRhdGE7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKGV4dE5hbWUgPT09ICcudGlmJyB8fCBleHROYW1lID09PSAnLnRpZmYnKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY29udmVydGVkID0gYXdhaXQgY29udmVydFRJRkYoYXNzZXQuc291cmNlKTtcbiAgICAgICAgICAgICAgICBpZiAoY29udmVydGVkIGluc3RhbmNlb2YgRXJyb3IgfHwgIWNvbnZlcnRlZCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBGYWlsZWQgdG8gY29udmVydCAke2V4dE5hbWV9IGltYWdlLmApO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGV4dE5hbWUgPSBjb252ZXJ0ZWQuZXh0TmFtZTtcbiAgICAgICAgICAgICAgICBpbWFnZURhdGFCdWZmZXJPcmltYWdlUGF0aCA9IGNvbnZlcnRlZC5kYXRhO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8g5Li65LiN5ZCM5a+85YWl57G75Z6L55qE5Zu+54mH6K6+572u5Lyq5b2x55qE6buY6K6k5YC8XG4gICAgICAgICAgICBpZiAodXNlckRhdGEuZml4QWxwaGFUcmFuc3BhcmVuY3lBcnRpZmFjdHMgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIHVzZXJEYXRhLmZpeEFscGhhVHJhbnNwYXJlbmN5QXJ0aWZhY3RzID0gaXNDYXBhYmxlVG9GaXhBbHBoYVRyYW5zcGFyZW5jeUFydGlmYWN0cyhhc3NldCwgdXNlckRhdGEudHlwZSwgYXNzZXQuZXh0bmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpbWFnZURhdGFCdWZmZXJPcmltYWdlUGF0aCA9IGF3YWl0IGhhbmRsZUltYWdlVXNlckRhdGEoYXNzZXQsIGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoLCBleHROYW1lKTtcblxuICAgICAgICAgICAgYXdhaXQgc2F2ZUltYWdlQXNzZXQoYXNzZXQsIGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoLCBleHROYW1lLCBhc3NldC5iYXNlbmFtZSk7XG4gICAgICAgICAgICBhd2FpdCBpbXBvcnRXaXRoVHlwZShhc3NldCwgdXNlckRhdGEudHlwZSwgYXNzZXQuYmFzZW5hbWUsIGFzc2V0LmV4dG5hbWUpO1xuICAgICAgICAgICAgaWYgKHVzZXJEYXRhLnNpZ24pIHtcbiAgICAgICAgICAgICAgICBhd2FpdCBhc3NldC5jcmVhdGVTdWJBc3NldCgnc2lnbicsICdzaWduLWltYWdlJywge1xuICAgICAgICAgICAgICAgICAgICBkaXNwbGF5TmFtZTogJ3NpZ24nLFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBpZiAodXNlckRhdGEuYWxwaGEpIHtcbiAgICAgICAgICAgIC8vICAgICAvLyBUT0RPIOaaguaXtuWFiOeUqOedgO+8jOWQjue7reWPr+S7peabtOaUueabtOmAmueUqOeahOWQjeWtl1xuICAgICAgICAgICAgLy8gICAgIGF3YWl0IGFzc2V0LmNyZWF0ZVN1YkFzc2V0KCdhbHBoYScsICdzaWduLWltYWdlJywge1xuICAgICAgICAgICAgLy8gICAgICAgICBkaXNwbGF5TmFtZTogJ2FscGhhJyxcbiAgICAgICAgICAgIC8vICAgICB9KTtcbiAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgIC8vIGF3YWl0IHRoaXMuaW1wb3J0V2l0aFR5cGUoYXNzZXQsIHVzZXJEYXRhLnR5cGUsIGFzc2V0LmJhc2VuYW1lKTtcblxuICAgICAgICAgICAgaWYgKHVzZXJEYXRhLmFscGhhKSB7XG4gICAgICAgICAgICAgICAgLy8gVE9ETyDmmoLml7blhYjnlKjnnYDvvIzlkI7nu63lj6/ku6Xmm7TmlLnmm7TpgJrnlKjnmoTlkI3lrZdcbiAgICAgICAgICAgICAgICBhd2FpdCBhc3NldC5jcmVhdGVTdWJBc3NldCgnYWxwaGEnLCAnYWxwaGEtaW1hZ2UnLCB7XG4gICAgICAgICAgICAgICAgICAgIGRpc3BsYXlOYW1lOiAnYWxwaGEnLFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0sXG4gICAgfSxcblxuICAgIHVzZXJEYXRhQ29uZmlnOiB7XG4gICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgIHR5cGU6IHtcbiAgICAgICAgICAgICAgICBsYWJlbDogJ2kxOG46RU5HSU5FLmFzc2V0cy5pbWFnZS50eXBlJyxcbiAgICAgICAgICAgICAgICBkZWZhdWx0OiAnc3ByaXRlLWZyYW1lJyxcbiAgICAgICAgICAgICAgICByZW5kZXI6IHtcbiAgICAgICAgICAgICAgICAgICAgdWk6ICd1aS1zZWxlY3QnLFxuICAgICAgICAgICAgICAgICAgICBpdGVtczogW1xuICAgICAgICAgICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxhYmVsOiAncmF3JyxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB2YWx1ZTogJ3JhdycsXG4gICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxhYmVsOiAndGV4dHVyZScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWU6ICd0ZXh0dXJlJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgbGFiZWw6ICdub3JtYWwgbWFwJyxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB2YWx1ZTogJ25vcm1hbCBtYXAnLFxuICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBsYWJlbDogJ3Nwcml0ZS1mcmFtZScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWU6ICdzcHJpdGUtZnJhbWUnLFxuICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBsYWJlbDogJ3RleHR1cmUgY3ViZScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWU6ICd0ZXh0dXJlIGN1YmUnLFxuICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGZsaXBWZXJ0aWNhbDoge1xuICAgICAgICAgICAgICAgIGxhYmVsOiAnaTE4bjpFTkdJTkUuYXNzZXRzLmltYWdlLmZsaXBWZXJ0aWNhbCcsXG4gICAgICAgICAgICAgICAgcmVuZGVyOiB7XG4gICAgICAgICAgICAgICAgICAgIHVpOiAndWktY2hlY2tib3gnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiDliKTmlq3mmK/lkKblhYHorrjkvb/nlKjlvZPliY3nmoQgSGFuZGxlciDov5vooYzlr7zlhaVcbiAgICAgKiBAcGFyYW0gYXNzZXRcbiAgICAgKi9cbiAgICBhc3luYyB2YWxpZGF0ZShhc3NldDogQXNzZXQpIHtcbiAgICAgICAgcmV0dXJuICEoYXdhaXQgYXNzZXQuaXNEaXJlY3RvcnkoKSk7XG4gICAgfSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IEltYWdlSGFuZGxlcjtcbiJdfQ==