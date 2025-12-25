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
exports.SpriteFrameInfo = exports.AtlasInfo = exports.PacInfo = exports.DefaultPackOption = void 0;
exports.createAssetInstance = createAssetInstance;
exports.createApriteAtlasFromAtlas = createApriteAtlasFromAtlas;
exports.createTextureFromAtlas = createTextureFromAtlas;
exports.applyTextureBaseAssetUserData = applyTextureBaseAssetUserData;
exports.generateSpriteFrame = generateSpriteFrame;
/**
 * 此文件依赖了许多引擎接口，注意版本升级影响
 */
const cc_1 = require("cc");
const path_1 = require("path");
const asset_library_1 = require("../../manager/asset-library");
const HashUuid = __importStar(require("../../utils/hash-uuid"));
const utils_1 = __importDefault(require("../../../../../base/utils"));
const lodash_1 = __importDefault(require("lodash"));
const builder_config_1 = require("../../../../share/builder-config");
exports.DefaultPackOption = {
    maxWidth: 1024,
    maxHeight: 1024,
    // padding of image.
    padding: 2,
    allowRotation: true,
    forceSquared: false,
    powerOfTwo: false,
    algorithm: 'MaxRects',
    format: 'png',
    quality: 80,
    contourBleed: true,
    paddingBleed: true,
    filterUnused: true,
    removeTextureInBundle: true,
    removeImageInBundle: true,
    removeSpriteAtlasInBundle: true,
    compressSettings: {},
    bleed: 0,
    mode: 'build',
};
/**
 * 一个图集信息
 */
class PacInfo {
    spriteFrameInfos = [];
    spriteFrames = [];
    relativePath = '';
    relativeDir = '';
    path = '';
    uuid = '';
    imagePath = '';
    imageUuid = '';
    textureUuid = ''; // Texture2D
    name = 'autoatlas';
    width = 1024;
    height = 1024;
    dirty = false;
    packOptions = JSON.parse(JSON.stringify(exports.DefaultPackOption));
    storeInfo;
    result;
    constructor(pacAsset, options) {
        this.uuid = pacAsset.uuid;
        // 在 db 进程内取得得 meta 数据需要深拷贝避免影响原数据
        let userData = JSON.parse(JSON.stringify(pacAsset.meta.userData));
        userData = options ? Object.assign(userData, options) : userData;
        // TODO 可能会有非法数据被 assign
        this.packOptions = Object.assign(this.packOptions, userData);
        this.packOptions.bleed = this.packOptions.paddingBleed ? 1 : 0;
        this.path = pacAsset.url;
        // 参与缓存计算的数据
        this.storeInfo = {
            pac: {
                uuid: pacAsset.uuid,
                mtime: asset_library_1.buildAssetLibrary.getAssetProperty(pacAsset, 'mtime'),
            },
            sprites: [],
            options: this.packOptions,
        };
        const assetsPath = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'assets');
        this.relativePath = (0, path_1.relative)(assetsPath, pacAsset.source);
        this.relativeDir = (0, path_1.relative)(assetsPath, (0, path_1.dirname)(pacAsset.source));
        this.name = asset_library_1.buildAssetLibrary.getAssetProperty(pacAsset, 'name');
    }
    async initSpriteFramesWithRange(includeAssets) {
        const spriteFrameAssets = await this.queryInvalidSpriteAssets(includeAssets);
        if (!spriteFrameAssets.length) {
            return this;
        }
        await this.initSpriteFrames(spriteFrameAssets);
        return this;
    }
    /**
     * @param {Object} pacAssetInfo 从 db 中获取出来的 pac 信息
     */
    async initSpriteFrames(spriteFrameAssets) {
        let spriteFrameInfos = await Promise.all(spriteFrameAssets.map(async (asset) => {
            if (cc_1.assetManager.assets.has(asset.uuid)) {
                cc_1.assetManager.releaseAsset(cc_1.assetManager.assets.get(asset.uuid));
            }
            return new Promise((resolve, reject) => {
                cc_1.assetManager.loadAny(asset.uuid, (err, spriteFrame) => {
                    // 此处的错误处理都不 reject ，全部执行完后续会过滤非法数据
                    if (err || !spriteFrame) {
                        console.error(`sprite frame can't be load:${asset.uuid}, will remove it from atlas.`);
                        err && console.error(err);
                        resolve(null);
                        return;
                    }
                    try {
                        const spriteFrameInfo = new SpriteFrameInfo(spriteFrame, asset, this.packOptions);
                        spriteFrameInfo._pacUuid = this.uuid;
                        this.spriteFrames.push(spriteFrame);
                        resolve(spriteFrameInfo);
                    }
                    catch (error) {
                        console.error(`packer: load sprite frame failed:${asset.uuid}`);
                        console.error(error);
                        resolve(null);
                    }
                });
            });
        }));
        // 移除 无效的 sprite frame
        spriteFrameInfos = spriteFrameInfos.filter((info) => info != null);
        // 对 图片 进行排序，确保每次重新计算合图后的结果是稳定的。
        // 该排序只影响合图解析碎图的顺序，最终图集中的排序与合图算法有关，只有当图集中有相同尺寸的碎图时该排序才会产生作用。
        spriteFrameInfos = lodash_1.default.sortBy(spriteFrameInfos, 'uuid');
        this.spriteFrameInfos = spriteFrameInfos;
        this.storeInfo.sprites = this.spriteFrameInfos.map((info) => info.toJSON());
        return this;
    }
    async queryInvalidSpriteAssets(_includeAssets) {
        // 去 db 查询理论上会比在同进程 cache 里查询的慢 TODO
        const assets = await asset_library_1.buildAssetLibrary.queryAssetsByOptions({
            pattern: (0, path_1.dirname)(this.path) + '/**/*',
            importer: 'sprite-frame',
        });
        let spriteFrameAssets = [];
        // 过滤配置了不参与自动图集或者不在指定资源范围内的 sprite
        for (const asset of assets) {
            if (!asset.meta.userData.packable) {
                continue;
            }
            if (!this.packOptions.filterUnused) {
                spriteFrameAssets.push(asset);
                continue;
            }
            else if (this.packOptions.filterUnused && (!_includeAssets || _includeAssets.includes(asset.uuid))) {
                spriteFrameAssets.push(asset);
                continue;
            }
        }
        if (!spriteFrameAssets || spriteFrameAssets.length === 0) {
            return [];
        }
        // 查找子目录下的所有 pac 文件
        const subPacAssets = await asset_library_1.buildAssetLibrary.queryAssetsByOptions({
            pattern: (0, path_1.dirname)(this.path) + '/*/**/*.pac',
        });
        const subPacDirs = subPacAssets.map((subPac) => (0, path_1.dirname)(subPac.source));
        /// 查找子文件夹中的 .pac 文件，如果有则排除子文件夹下的 sprite frame
        if (subPacAssets.length !== 0) {
            // 排除含有 .pac 文件的子文件夹下的 sprite frame
            spriteFrameAssets = spriteFrameAssets.filter((info) => {
                for (const subPacDir of subPacDirs) {
                    if (utils_1.default.Path.contains(subPacDir, info.source)) {
                        return false;
                    }
                }
                return true;
            });
        }
        return spriteFrameAssets;
    }
    toJSON() {
        const json = Object.assign({}, this);
        // @ts-ignore
        delete json.spriteFrames;
        // @ts-ignore
        delete json.storeInfo;
    }
}
exports.PacInfo = PacInfo;
/**
 * 每张图集可能生成多张大图，每一张大图有对应的 AtlasInfo
 */
class AtlasInfo {
    imagePath;
    imageUuid = '';
    textureUuid = ''; // Texture2D
    name;
    spriteFrameInfos;
    width;
    height;
    compressed = {
        imagePathNoExt: '',
        suffixs: [],
    };
    constructor(spriteFrameInfos, width, height, name, imagePath) {
        // 这里使用碎图 uuid 来计算大图的 uuid
        const uuids = spriteFrameInfos.map((spriteFrameInfo) => spriteFrameInfo.uuid);
        this.imageUuid = HashUuid.calculate([uuids], HashUuid.BuiltinHashType.AutoAtlasImage)[0];
        this.textureUuid = this.imageUuid + '@' + require('@cocos/asset-db/libs/utils').nameToId('texture');
        this.spriteFrameInfos = spriteFrameInfos;
        this.width = width;
        this.height = height;
        this.name = name;
        // 暂时 hack 直接替换有风险，需要重新组织这块逻辑
        // 合图的临时缓存地址也需要使用计算好的 imageUuid ，因为 etc 的纹理压缩工具只支持指定输出文件夹，文件名将会用 src 的
        this.imagePath = imagePath.replace(name, this.imageUuid);
        this.compressed.suffixs.push((0, path_1.extname)(imagePath));
    }
    toJSON() {
        return {
            spriteFrameInfos: this.spriteFrameInfos.map((info) => info.toJSON()),
            width: this.width,
            height: this.height,
            name: this.name,
            imagePath: this.imagePath,
            imageUuid: this.imageUuid,
            textureUuid: this.textureUuid,
            compressed: this.compressed,
        };
    }
}
exports.AtlasInfo = AtlasInfo;
// 自定义的 spriteFrame 数据格式信息，将会序列化到缓存内二次使用
class SpriteFrameInfo {
    name = '';
    uuid = '';
    imageUuid = '';
    textureUuid = '';
    spriteFrame;
    trim = {
        width: 0,
        height: 0,
        rotatedWidth: 0,
        rotatedHeight: 0,
        x: 0,
        y: 0,
    };
    rawWidth = 0;
    rawHeight = 0;
    width = 0;
    height = 0;
    originalPath = '';
    rotated = false;
    _file = '';
    _libraryPath = '';
    _pacUuid = '';
    _mtime = 0;
    constructor(spriteFrame, assetInfo, options) {
        const trim = spriteFrame.rect;
        this.spriteFrame = spriteFrame;
        const rotatedWidth = spriteFrame.rotated ? trim.height : trim.width;
        const rotatedHeight = spriteFrame.rotated ? trim.width : trim.height;
        this.name = assetInfo.displayName || '';
        // 已经自动合图的情况下，不再动态合图
        spriteFrame.packable = false;
        this.rotated = spriteFrame.rotated;
        this.uuid = assetInfo.uuid;
        // @ts-ignore TODO 目前只有私有接口可用
        this.imageUuid = spriteFrame.texture._mipmaps[0]._uuid;
        this.textureUuid = spriteFrame.texture._uuid;
        // TODO 子资源嵌套时，取父资源可能依旧无法拿到实际图片地址
        // 目前 spriteFrame 的父资源都是图片，暂时没问题
        this._file = assetInfo.parent.source; // image 的原始地址
        // @ts-ignore
        this._libraryPath = (0, path_1.normalize)(spriteFrame.texture._mipmaps[0].url);
        this.trim = {
            rotatedWidth: rotatedWidth,
            rotatedHeight: rotatedHeight,
            x: trim.x,
            y: trim.y,
            width: trim.width,
            height: trim.height,
        };
        this.rawWidth = spriteFrame.originalSize.width;
        this.rawHeight = spriteFrame.originalSize.height;
        this.width = trim.width + (options.padding + options.bleed) * 2;
        this.height = trim.height + (options.padding + options.bleed) * 2;
        this._mtime = assetInfo._assetDB.infoManager.get(assetInfo.parent.source).time;
    }
    toJSON() {
        const json = Object.assign({}, this);
        // TODO 移除所有的私有属性（临时属性）
        delete json._libraryPath;
        delete json._file;
        delete json._pacUuid;
        delete json.spriteFrame;
        return json;
    }
}
exports.SpriteFrameInfo = SpriteFrameInfo;
function createAssetInstance(atlases, pacInfo, spriteFrames) {
    const res = createApriteAtlasFromAtlas(atlases, pacInfo, spriteFrames);
    return [
        res.spriteAtlas,
        ...res.images,
        ...res.spriteFrames,
        ...res.textures,
    ];
}
function createApriteAtlasFromAtlas(atlases, pacInfo, allSpriteFrames) {
    const spriteAtlas = new cc_1.SpriteAtlas();
    spriteAtlas._uuid = pacInfo.uuid;
    // TODO name 获取有误
    spriteAtlas.name = (0, path_1.basename)(pacInfo.source, (0, path_1.extname)(pacInfo.source));
    const images = [];
    const textures = [];
    const spriteFrames = [];
    for (const atlas of atlases) {
        const { image, texture } = createTextureFromAtlas(atlas, pacInfo);
        images.push(image);
        textures.push(texture);
        if (atlas.spriteFrameInfos) {
            atlas.spriteFrameInfos.forEach((spriteFrameInfo) => {
                let spriteFrame = allSpriteFrames.find((frame) => frame._uuid === spriteFrameInfo.uuid);
                // TODO 是否可以通过直接更改现有对象的某个属性实现
                spriteFrame = generateSpriteFrame(spriteFrameInfo, spriteFrame, texture);
                spriteFrames.push(spriteFrame);
                spriteAtlas.spriteFrames[spriteFrameInfo.name] = EditorExtends.serialize.asAsset(spriteFrameInfo.uuid);
            });
        }
    }
    return {
        spriteAtlas,
        textures,
        images,
        spriteFrames,
    };
}
function createTextureFromAtlas(atlas, pacInfo) {
    const imageUuid = atlas.imageUuid;
    const textureUuid = atlas.textureUuid;
    // @ts-ignore
    if (atlas.compressd) {
        // @ts-ignore
        atlas.compressed = atlas.compressd;
    }
    if (!atlas.compressed) {
        throw new Error('Can\'t find atlas.compressed.');
    }
    const image = new cc_1.ImageAsset();
    image._setRawAsset('.png');
    image._uuid = imageUuid;
    // @ts-ignore
    image._width = image._nativeAsset.width = atlas.width;
    // @ts-ignore
    image._height = image._nativeAsset.height = atlas.height;
    const texture = new cc_1.Texture2D();
    if (!pacInfo.meta.userData.textureSetting) {
        console.warn(`meta.userData.textureSetting in asset(${pacInfo.uuid}) is missing.`);
    }
    applyTextureBaseAssetUserData(pacInfo.meta.userData.textureSetting, texture);
    texture._mipmaps = [image];
    texture._uuid = textureUuid;
    return { texture, image };
}
function applyTextureBaseAssetUserData(userData, texture) {
    userData = userData || {
        wrapModeS: 'repeat',
        wrapModeT: 'repeat',
        minfilter: 'nearest',
        magfilter: 'linear',
        mipfilter: 'none',
        anisotropy: 1,
    };
    const getWrapMode = (wrapMode) => {
        switch (wrapMode) {
            case 'clamp-to-edge':
                return cc_1.Texture2D.WrapMode.CLAMP_TO_EDGE;
            case 'repeat':
                return cc_1.Texture2D.WrapMode.REPEAT;
            case 'mirrored-repeat':
                return cc_1.Texture2D.WrapMode.MIRRORED_REPEAT;
        }
    };
    const getFilter = (filter) => {
        switch (filter) {
            case 'nearest':
                return cc_1.Texture2D.Filter.NEAREST;
            case 'linear':
                return cc_1.Texture2D.Filter.LINEAR;
            case 'none':
                return cc_1.Texture2D.Filter.NONE;
        }
    };
    texture.setWrapMode(getWrapMode(userData.wrapModeS), getWrapMode(userData.wrapModeT));
    texture.setFilters(getFilter(userData.minfilter), getFilter(userData.magfilter));
    texture.setMipFilter(getFilter(userData.mipfilter));
    texture.setAnisotropy(userData.anisotropy);
}
function generateSpriteFrame(item, oldSpriteFrame, texture) {
    const spriteFrame = new cc_1.SpriteFrame();
    // texture 需要先设置，在引擎的接口实现里后续的 rect、originalSize、offset 会根据 texture 计算
    spriteFrame.texture = texture;
    spriteFrame.rect = new cc_1.Rect(item.trim.x, item.trim.y, item.trim.width, item.trim.height);
    spriteFrame.originalSize = new cc_1.Size(item.rawWidth, item.rawHeight);
    spriteFrame.offset = oldSpriteFrame.offset;
    spriteFrame.name = item.name;
    spriteFrame.rotated = item.rotated;
    spriteFrame.insetBottom = oldSpriteFrame.insetBottom;
    spriteFrame.insetTop = oldSpriteFrame.insetTop;
    spriteFrame.insetRight = oldSpriteFrame.insetRight;
    spriteFrame.insetLeft = oldSpriteFrame.insetLeft;
    spriteFrame._uuid = oldSpriteFrame.uuid;
    return spriteFrame;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicGFjLWluZm8uanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2Fzc2V0LWhhbmRsZXIvdGV4dHVyZS1wYWNrZXIvcGFjLWluZm8udHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBMlRBLGtEQVFDO0FBRUQsZ0VBOEJDO0FBRUQsd0RBMkJDO0FBRUQsc0VBaUNDO0FBRUQsa0RBa0JDO0FBdmJEOztHQUVHO0FBQ0gsMkJBQStGO0FBQy9GLCtCQUE2RTtBQUM3RSwrREFBZ0U7QUFDaEUsZ0VBQWtEO0FBR2xELHNFQUE4QztBQUM5QyxvREFBNEI7QUFDNUIscUVBQW1FO0FBRXRELFFBQUEsaUJBQWlCLEdBQWlCO0lBQzNDLFFBQVEsRUFBRSxJQUFJO0lBQ2QsU0FBUyxFQUFFLElBQUk7SUFFZixvQkFBb0I7SUFDcEIsT0FBTyxFQUFFLENBQUM7SUFFVixhQUFhLEVBQUUsSUFBSTtJQUNuQixZQUFZLEVBQUUsS0FBSztJQUNuQixVQUFVLEVBQUUsS0FBSztJQUNqQixTQUFTLEVBQUUsVUFBVTtJQUNyQixNQUFNLEVBQUUsS0FBSztJQUNiLE9BQU8sRUFBRSxFQUFFO0lBQ1gsWUFBWSxFQUFFLElBQUk7SUFDbEIsWUFBWSxFQUFFLElBQUk7SUFDbEIsWUFBWSxFQUFFLElBQUk7SUFDbEIscUJBQXFCLEVBQUUsSUFBSTtJQUMzQixtQkFBbUIsRUFBRSxJQUFJO0lBQ3pCLHlCQUF5QixFQUFFLElBQUk7SUFDL0IsZ0JBQWdCLEVBQUUsRUFBRTtJQUNwQixLQUFLLEVBQUUsQ0FBQztJQUNSLElBQUksRUFBRSxPQUFPO0NBQ2hCLENBQUM7QUFFRjs7R0FFRztBQUNILE1BQWEsT0FBTztJQUNULGdCQUFnQixHQUFzQixFQUFFLENBQUM7SUFDekMsWUFBWSxHQUFrQixFQUFFLENBQUM7SUFDakMsWUFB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QVcsQ0FBQyxTQUFTLEdBQUcsY0FBYyxDQUFDLFNBQVMsQ0FBQztJQUVqRCxXQUFXLENBQUMsS0FBSyxHQUFHLGNBQWMsQ0FBQyxJQUFJLENBQUM7SUFDeEMsT0FBTyxXQUFXLENBQUM7QUFDdkIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICog5q2k5paH5Lu25L6d6LWW5LqG6K645aSa5byV5pOO5o6l5Y+j77yM5rOo5oSP54mI5pys5Y2H57qn5b2x5ZONXG4gKi9cbmltcG9ydCB7IEltYWdlQXNzZXQsIFJlY3QsIFNpemUsIFNwcml0ZUF0bGFzLCBTcHJpdGVGcmFtZSwgVGV4dHVyZTJELCBhc3NldE1hbmFnZXIgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBiYXNlbmFtZSwgZGlybmFtZSwgZXh0bmFtZSwgam9pbiwgbm9ybWFsaXplLCByZWxhdGl2ZSB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgYnVpbGRBc3NldExpYnJhcnkgfSBmcm9tICcuLi8uLi9tYW5hZ2VyL2Fzc2V0LWxpYnJhcnknO1xuaW1wb3J0ICogYXMgSGFzaFV1aWQgZnJvbSAnLi4vLi4vdXRpbHMvaGFzaC11dWlkJztcbmltcG9ydCB7IElBc3NldCB9IGZyb20gJy4uLy4uLy4uLy4uLy4uL2Fzc2V0cy9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IElQYWNrT3B0aW9ucywgSVBhY0luZm8sIFBhY1N0b3JlSW5mbywgSVBhY2tSZXN1bHQsIENvbXByZXNzZWRJbmZvLCBJQXRsYXNJbmZvLCBJU3ByaXRlRnJhbWVJbmZvIH0gZnJvbSAnLi4vLi4vLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgdXRpbHMgZnJvbSAnLi4vLi4vLi4vLi4vLi4vYmFzZS91dGlscyc7XG5pbXBvcnQgbG9kYXNoIGZyb20gJ2xvZGFzaCc7XG5pbXBvcnQgeyBCdWlsZEdsb2JhbEluZm8gfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS9idWlsZGVyLWNvbmZpZyc7XG5cbmV4cG9ydCBjb25zdCBEZWZhdWx0UGFja09wdGlvbjogSVBhY2tPcHRpb25zID0ge1xuICAgIG1heFdpZHRoOiAxMDI0LFxuICAgIG1heEhlaWdodDogMTAyNCxcblxuICAgIC8vIHBhZGRpbmcgb2YgaW1hZ2UuXG4gICAgcGFkZGluZzogMixcblxuICAgIGFsbG93Um90YXRpb246IHRydWUsXG4gICAgZm9yY2VTcXVhcmVkOiBmYWxzZSxcbiAgICBwb3dlck9mVHdvOiBmYWxzZSxcbiAgICBhbGdvcml0aG06ICdNYXhSZWN0cycsXG4gICAgZm9ybWF0OiAncG5nJyxcbiAgICBxdWFsaXR5OiA4MCxcbiAgICBjb250b3VyQmxlZWQ6IHRydWUsXG4gICAgcGFkZGluZ0JsZWVkOiB0cnVlLFxuICAgIGZpbHRlclVudXNlZDogdHJ1ZSxcbiAgICByZW1vdmVUZXh0dXJlSW5CdW5kbGU6IHRydWUsXG4gICAgcmVtb3ZlSW1hZ2VJbkJ1bmRsZTogdHJ1ZSxcbiAgICByZW1vdmVTcHJpdGVBdGxhc0luQnVuZGxlOiB0cnVlLFxuICAgIGNvbXByZXNzU2V0dGluZ3M6IHt9LFxuICAgIGJsZWVkOiAwLFxuICAgIG1vZGU6ICdidWlsZCcsXG59O1xuXG4vKipcbiAqIOS4gOS4quWbvumbhuS/oeaBr1xuICovXG5leHBvcnQgY2xhc3MgUGFjSW5mbyBpbXBsZW1lbnRzIElQYWNJbmZvIHtcbiAgICBwdWJsaWMgc3ByaXRlRnJhbWVJbmZvczogU3ByaXRlRnJhbWVJbmZvW10gPSBbXTtcbiAgICBwdWJsaWMgc3ByaXRlRnJhbWVzOiBTcHJpdGVGcmFtZVtdID0gW107XG4gICAgcHVibGljIHJlbGF0aXZlUGF0aCA9ICcnO1xuICAgIHB1YmxpYyByZWxhdGl2ZURpciA9ICcnO1xuICAgIHB1YmxpYyBwYXRoID0gJyc7XG4gICAgcHVibGljIHV1aWQgPSAnJztcbiAgICBwdWJsaWMgaW1hZ2VQYXRoID0gJyc7XG4gICAgcHVibGljIGltYWdlVXVpZCA9ICcnO1xuICAgIHB1YmxpYyB0ZXh0dXJlVXVpZCA9ICcnOyAvLyBUZXh0dXJlMkRcbiAgICBwdWJsaWMgbmFtZSA9ICdhdXRvYXRsYXMnO1xuICAgIHB1YmxpYyB3aWR0aCA9IDEwMjQ7XG4gICAgcHVibGljIGhlaWdodCA9IDEwMjQ7XG4gICAgcHVibGljIGRpcnR5ID0gZmFsc2U7XG5cbiAgICBwdWJsaWMgcGFja09wdGlvbnM6IElQYWNrT3B0aW9ucyA9IEpTT04ucGFyc2UoSlNPTi5zdHJpbmdpZnkoRGVmYXVsdFBhY2tPcHRpb24pKTtcblxuICAgIHB1YmxpYyBzdG9yZUluZm86IFBhY1N0b3JlSW5mbztcbiAgICBwdWJsaWMgcmVzdWx0PzogSVBhY2tSZXN1bHQ7XG5cbiAgICBjb25zdHJ1Y3RvcihwYWNBc3NldDogSUFzc2V0LCBvcHRpb25zPzogUGFydGlhbDxJUGFja09wdGlvbnM+KSB7XG4gICAgICAgIHRoaXMudXVpZCA9IHBhY0Fzc2V0LnV1aWQ7XG4gICAgICAgIC8vIOWcqCBkYiDov5vnqIvlhoXlj5blvpflvpcgbWV0YSDmlbDmja7pnIDopoHmt7Hmi7fotJ3pgb/lhY3lvbHlk43ljp/mlbDmja5cbiAgICAgICAgbGV0IHVzZXJEYXRhID0gSlNPTi5wYXJzZShKU09OLnN0cmluZ2lmeShwYWNBc3NldC5tZXRhLnVzZXJEYXRhKSk7XG4gICAgICAgIHVzZXJEYXRhID0gb3B0aW9ucyA/IE9iamVjdC5hc3NpZ24odXNlckRhdGEsIG9wdGlvbnMpIDogdXNlckRhdGE7XG4gICAgICAgIC8vIFRPRE8g5Y+v6IO95Lya5pyJ6Z2e5rOV5pWw5o2u6KKrIGFzc2lnblxuICAgICAgICB0aGlzLnBhY2tPcHRpb25zID0gT2JqZWN0LmFzc2lnbih0aGlzLnBhY2tPcHRpb25zLCB1c2VyRGF0YSk7XG4gICAgICAgIHRoaXMucGFja09wdGlvbnMuYmxlZWQgPSB0aGlzLnBhY2tPcHRpb25zLnBhZGRpbmdCbGVlZCA/IDEgOiAwO1xuICAgICAgICB0aGlzLnBhdGggPSBwYWNBc3NldC51cmw7XG4gICAgICAgIC8vIOWPguS4jue8k+WtmOiuoeeul+eahOaVsOaNrlxuICAgICAgICB0aGlzLnN0b3JlSW5mbyA9IHtcbiAgICAgICAgICAgIHBhYzoge1xuICAgICAgICAgICAgICAgIHV1aWQ6IHBhY0Fzc2V0LnV1aWQsXG4gICAgICAgICAgICAgICAgbXRpbWU6IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0UHJvcGVydHkocGFjQXNzZXQsICdtdGltZScpLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHNwcml0ZXM6IFtdLFxuICAgICAgICAgICAgb3B0aW9uczogdGhpcy5wYWNrT3B0aW9ucyxcbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgYXNzZXRzUGF0aCA9IGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LCAnYXNzZXRzJyk7XG4gICAgICAgIHRoaXMucmVsYXRpdmVQYXRoID0gcmVsYXRpdmUoYXNzZXRzUGF0aCwgcGFjQXNzZXQuc291cmNlKTtcbiAgICAgICAgdGhpcy5yZWxhdGl2ZURpciA9IHJlbGF0aXZlKGFzc2V0c1BhdGgsIGRpcm5hbWUocGFjQXNzZXQuc291cmNlKSk7XG4gICAgICAgIHRoaXMubmFtZSA9IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0UHJvcGVydHkocGFjQXNzZXQsICduYW1lJyk7XG4gICAgfVxuXG4gICAgcHVibGljIGFzeW5jIGluaXRTcHJpdGVGcmFtZXNXaXRoUmFuZ2UoaW5jbHVkZUFzc2V0cz86IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IHNwcml0ZUZyYW1lQXNzZXRzID0gYXdhaXQgdGhpcy5xdWVyeUludmFsaWRTcHJpdGVBc3NldHMoaW5jbHVkZUFzc2V0cyk7XG4gICAgICAgIGlmICghc3ByaXRlRnJhbWVBc3NldHMubGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm4gdGhpcztcbiAgICAgICAgfVxuICAgICAgICBhd2FpdCB0aGlzLmluaXRTcHJpdGVGcmFtZXMoc3ByaXRlRnJhbWVBc3NldHMpO1xuICAgICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBAcGFyYW0ge09iamVjdH0gcGFjQXNzZXRJbmZvIOS7jiBkYiDkuK3ojrflj5blh7rmnaXnmoQgcGFjIOS/oeaBr1xuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBpbml0U3ByaXRlRnJhbWVzKHNwcml0ZUZyYW1lQXNzZXRzOiAoSUFzc2V0KVtdKSB7XG4gICAgICAgIGxldCBzcHJpdGVGcmFtZUluZm9zID0gYXdhaXQgUHJvbWlzZS5hbGwoc3ByaXRlRnJhbWVBc3NldHMubWFwKGFzeW5jIChhc3NldDogSUFzc2V0KSA9PiB7XG4gICAgICAgICAgICBpZiAoYXNzZXRNYW5hZ2VyLmFzc2V0cy5oYXMoYXNzZXQudXVpZCkpIHtcbiAgICAgICAgICAgICAgICBhc3NldE1hbmFnZXIucmVsZWFzZUFzc2V0KGFzc2V0TWFuYWdlci5hc3NldHMuZ2V0KGFzc2V0LnV1aWQpISk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgICAgIGFzc2V0TWFuYWdlci5sb2FkQW55KGFzc2V0LnV1aWQsIChlcnIsIHNwcml0ZUZyYW1lOiBTcHJpdGVGcmFtZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAvLyDmraTlpITnmoTplJnor6/lpITnkIbpg73kuI0gcmVqZWN0IO+8jOWFqOmDqOaJp+ihjOWujOWQjue7reS8mui/h+a7pOmdnuazleaVsOaNrlxuICAgICAgICAgICAgICAgICAgICBpZiAoZXJyIHx8ICFzcHJpdGVGcmFtZSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgc3ByaXRlIGZyYW1lIGNhbid0IGJlIGxvYWQ6JHthc3NldC51dWlkfSwgd2lsbCByZW1vdmUgaXQgZnJvbSBhdGxhcy5gKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGVyciAmJiBjb25zb2xlLmVycm9yKGVycik7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNvbHZlKG51bGwpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBzcHJpdGVGcmFtZUluZm8gPSBuZXcgU3ByaXRlRnJhbWVJbmZvKHNwcml0ZUZyYW1lLCBhc3NldCwgdGhpcy5wYWNrT3B0aW9ucyk7XG4gICAgICAgICAgICAgICAgICAgICAgICBzcHJpdGVGcmFtZUluZm8uX3BhY1V1aWQgPSB0aGlzLnV1aWQ7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLnNwcml0ZUZyYW1lcy5wdXNoKHNwcml0ZUZyYW1lKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlc29sdmUoc3ByaXRlRnJhbWVJbmZvKTtcbiAgICAgICAgICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYHBhY2tlcjogbG9hZCBzcHJpdGUgZnJhbWUgZmFpbGVkOiR7YXNzZXQudXVpZH1gKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVzb2x2ZShudWxsKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0pKTtcblxuICAgICAgICAvLyDnp7vpmaQg5peg5pWI55qEIHNwcml0ZSBmcmFtZVxuICAgICAgICBzcHJpdGVGcmFtZUluZm9zID0gc3ByaXRlRnJhbWVJbmZvcy5maWx0ZXIoKGluZm8pID0+IGluZm8gIT0gbnVsbCk7XG5cbiAgICAgICAgLy8g5a+5IOWbvueJhyDov5vooYzmjpLluo/vvIznoa7kv53mr4/mrKHph43mlrDorqHnrpflkIjlm77lkI7nmoTnu5PmnpzmmK/nqLPlrprnmoTjgIJcbiAgICAgICAgLy8g6K+l5o6S5bqP5Y+q5b2x5ZON5ZCI5Zu+6Kej5p6Q56KO5Zu+55qE6aG65bqP77yM5pyA57uI5Zu+6ZuG5Lit55qE5o6S5bqP5LiO5ZCI5Zu+566X5rOV5pyJ5YWz77yM5Y+q5pyJ5b2T5Zu+6ZuG5Lit5pyJ55u45ZCM5bC65a+455qE56KO5Zu+5pe26K+l5o6S5bqP5omN5Lya5Lqn55Sf5L2c55So44CCXG4gICAgICAgIHNwcml0ZUZyYW1lSW5mb3MgPSBsb2Rhc2guc29ydEJ5KHNwcml0ZUZyYW1lSW5mb3MsICd1dWlkJyk7XG4gICAgICAgIHRoaXMuc3ByaXRlRnJhbWVJbmZvcyA9IHNwcml0ZUZyYW1lSW5mb3MgYXMgU3ByaXRlRnJhbWVJbmZvW107XG4gICAgICAgIHRoaXMuc3RvcmVJbmZvLnNwcml0ZXMgPSB0aGlzLnNwcml0ZUZyYW1lSW5mb3MubWFwKChpbmZvKSA9PiBpbmZvLnRvSlNPTigpKTtcblxuICAgICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIHF1ZXJ5SW52YWxpZFNwcml0ZUFzc2V0cyhfaW5jbHVkZUFzc2V0cz86IHN0cmluZ1tdKTogUHJvbWlzZTxBcnJheTxJQXNzZXQ+PiB7XG5cbiAgICAgICAgLy8g5Y67IGRiIOafpeivoueQhuiuuuS4iuS8muavlOWcqOWQjOi/m+eoiyBjYWNoZSDph4zmn6Xor6LnmoTmhaIgVE9ET1xuICAgICAgICBjb25zdCBhc3NldHMgPSBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5xdWVyeUFzc2V0c0J5T3B0aW9ucyh7XG4gICAgICAgICAgICBwYXR0ZXJuOiBkaXJuYW1lKHRoaXMucGF0aCkgKyAnLyoqLyonLFxuICAgICAgICAgICAgaW1wb3J0ZXI6ICdzcHJpdGUtZnJhbWUnLFxuICAgICAgICB9KTtcbiAgICAgICAgbGV0IHNwcml0ZUZyYW1lQXNzZXRzOiBBcnJheTxJQXNzZXQ+ID0gW107XG4gICAgICAgIC8vIOi/h+a7pOmFjee9ruS6huS4jeWPguS4juiHquWKqOWbvumbhuaIluiAheS4jeWcqOaMh+Wumui1hOa6kOiMg+WbtOWGheeahCBzcHJpdGVcbiAgICAgICAgZm9yIChjb25zdCBhc3NldCBvZiBhc3NldHMpIHtcbiAgICAgICAgICAgIGlmICghYXNzZXQubWV0YS51c2VyRGF0YS5wYWNrYWJsZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKCF0aGlzLnBhY2tPcHRpb25zLmZpbHRlclVudXNlZCkge1xuICAgICAgICAgICAgICAgIHNwcml0ZUZyYW1lQXNzZXRzLnB1c2goYXNzZXQpO1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfSBlbHNlIGlmICh0aGlzLnBhY2tPcHRpb25zLmZpbHRlclVudXNlZCAmJiAoIV9pbmNsdWRlQXNzZXRzIHx8IF9pbmNsdWRlQXNzZXRzLmluY2x1ZGVzKGFzc2V0LnV1aWQpKSkge1xuICAgICAgICAgICAgICAgIHNwcml0ZUZyYW1lQXNzZXRzLnB1c2goYXNzZXQpO1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmICghc3ByaXRlRnJhbWVBc3NldHMgfHwgc3ByaXRlRnJhbWVBc3NldHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgLy8g5p+l5om+5a2Q55uu5b2V5LiL55qE5omA5pyJIHBhYyDmlofku7ZcbiAgICAgICAgY29uc3Qgc3ViUGFjQXNzZXRzOiBhbnkgPSBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5xdWVyeUFzc2V0c0J5T3B0aW9ucyh7XG4gICAgICAgICAgICBwYXR0ZXJuOiBkaXJuYW1lKHRoaXMucGF0aCkgKyAnLyovKiovKi5wYWMnLFxuICAgICAgICB9KTtcbiAgICAgICAgY29uc3Qgc3ViUGFjRGlycyA9IHN1YlBhY0Fzc2V0cy5tYXAoKHN1YlBhYzogSUFzc2V0KSA9PiBkaXJuYW1lKHN1YlBhYy5zb3VyY2UpKTtcbiAgICAgICAgLy8vIOafpeaJvuWtkOaWh+S7tuWkueS4reeahCAucGFjIOaWh+S7tu+8jOWmguaenOacieWImeaOkumZpOWtkOaWh+S7tuWkueS4i+eahCBzcHJpdGUgZnJhbWVcbiAgICAgICAgaWYgKHN1YlBhY0Fzc2V0cy5sZW5ndGggIT09IDApIHtcbiAgICAgICAgICAgIC8vIOaOkumZpOWQq+aciSAucGFjIOaWh+S7tueahOWtkOaWh+S7tuWkueS4i+eahCBzcHJpdGUgZnJhbWVcbiAgICAgICAgICAgIHNwcml0ZUZyYW1lQXNzZXRzID0gc3ByaXRlRnJhbWVBc3NldHMuZmlsdGVyKChpbmZvOiBJQXNzZXQpID0+IHtcbiAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IHN1YlBhY0RpciBvZiBzdWJQYWNEaXJzKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmICh1dGlscy5QYXRoLmNvbnRhaW5zKHN1YlBhY0RpciwgaW5mby5zb3VyY2UpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzcHJpdGVGcmFtZUFzc2V0cztcbiAgICB9XG5cbiAgICBwdWJsaWMgdG9KU09OKCkge1xuICAgICAgICBjb25zdCBqc29uID0gT2JqZWN0LmFzc2lnbih7fSwgdGhpcyk7XG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgZGVsZXRlIGpzb24uc3ByaXRlRnJhbWVzO1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGRlbGV0ZSBqc29uLnN0b3JlSW5mbztcbiAgICB9XG59XG5cbi8qKlxuICog5q+P5byg5Zu+6ZuG5Y+v6IO955Sf5oiQ5aSa5byg5aSn5Zu+77yM5q+P5LiA5byg5aSn5Zu+5pyJ5a+55bqU55qEIEF0bGFzSW5mb1xuICovXG5leHBvcnQgY2xhc3MgQXRsYXNJbmZvIHtcbiAgICBwdWJsaWMgaW1hZ2VQYXRoOiBzdHJpbmc7XG4gICAgcHVibGljIGltYWdlVXVpZCA9ICcnO1xuICAgIHB1YmxpYyB0ZXh0dXJlVXVpZCA9ICcnOyAvLyBUZXh0dXJlMkRcbiAgICBwdWJsaWMgbmFtZTogc3RyaW5nO1xuICAgIHB1YmxpYyBzcHJpdGVGcmFtZUluZm9zOiBTcHJpdGVGcmFtZUluZm9bXTtcbiAgICBwdWJsaWMgd2lkdGg6IG51bWJlcjtcbiAgICBwdWJsaWMgaGVpZ2h0OiBudW1iZXI7XG4gICAgcHVibGljIGNvbXByZXNzZWQ6IENvbXByZXNzZWRJbmZvID0ge1xuICAgICAgICBpbWFnZVBhdGhOb0V4dDogJycsXG4gICAgICAgIHN1ZmZpeHM6IFtdLFxuICAgIH07XG5cbiAgICBjb25zdHJ1Y3RvcihzcHJpdGVGcmFtZUluZm9zOiBTcHJpdGVGcmFtZUluZm9bXSwgd2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIsIG5hbWU6IHN0cmluZywgaW1hZ2VQYXRoOiBzdHJpbmcpIHtcbiAgICAgICAgLy8g6L+Z6YeM5L2/55So56KO5Zu+IHV1aWQg5p2l6K6h566X5aSn5Zu+55qEIHV1aWRcbiAgICAgICAgY29uc3QgdXVpZHMgPSBzcHJpdGVGcmFtZUluZm9zLm1hcCgoc3ByaXRlRnJhbWVJbmZvKSA9PiBzcHJpdGVGcmFtZUluZm8udXVpZCk7XG4gICAgICAgIHRoaXMuaW1hZ2VVdWlkID0gSGFzaFV1aWQuY2FsY3VsYXRlKFt1dWlkc10sIEhhc2hVdWlkLkJ1aWx0aW5IYXNoVHlwZS5BdXRvQXRsYXNJbWFnZSlbMF07XG4gICAgICAgIHRoaXMudGV4dHVyZVV1aWQgPSB0aGlzLmltYWdlVXVpZCArICdAJyArIHJlcXVpcmUoJ0Bjb2Nvcy9hc3NldC1kYi9saWJzL3V0aWxzJykubmFtZVRvSWQoJ3RleHR1cmUnKTtcbiAgICAgICAgdGhpcy5zcHJpdGVGcmFtZUluZm9zID0gc3ByaXRlRnJhbWVJbmZvcztcbiAgICAgICAgdGhpcy53aWR0aCA9IHdpZHRoO1xuICAgICAgICB0aGlzLmhlaWdodCA9IGhlaWdodDtcbiAgICAgICAgdGhpcy5uYW1lID0gbmFtZTtcbiAgICAgICAgLy8g5pqC5pe2IGhhY2sg55u05o6l5pu/5o2i5pyJ6aOO6Zmp77yM6ZyA6KaB6YeN5paw57uE57uH6L+Z5Z2X6YC76L6RXG4gICAgICAgIC8vIOWQiOWbvueahOS4tOaXtue8k+WtmOWcsOWdgOS5n+mcgOimgeS9v+eUqOiuoeeul+WlveeahCBpbWFnZVV1aWQg77yM5Zug5Li6IGV0YyDnmoTnurnnkIbljovnvKnlt6Xlhbflj6rmlK/mjIHmjIflrprovpPlh7rmlofku7blpLnvvIzmlofku7blkI3lsIbkvJrnlKggc3JjIOeahFxuICAgICAgICB0aGlzLmltYWdlUGF0aCA9IGltYWdlUGF0aC5yZXBsYWNlKG5hbWUsIHRoaXMuaW1hZ2VVdWlkKTtcbiAgICAgICAgdGhpcy5jb21wcmVzc2VkLnN1ZmZpeHMucHVzaChleHRuYW1lKGltYWdlUGF0aCkpO1xuICAgIH1cblxuICAgIHB1YmxpYyB0b0pTT04oKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzcHJpdGVGcmFtZUluZm9zOiB0aGlzLnNwcml0ZUZyYW1lSW5mb3MubWFwKChpbmZvKSA9PiBpbmZvLnRvSlNPTigpKSxcbiAgICAgICAgICAgIHdpZHRoOiB0aGlzLndpZHRoLFxuICAgICAgICAgICAgaGVpZ2h0OiB0aGlzLmhlaWdodCxcbiAgICAgICAgICAgIG5hbWU6IHRoaXMubmFtZSxcbiAgICAgICAgICAgIGltYWdlUGF0aDogdGhpcy5pbWFnZVBhdGgsXG4gICAgICAgICAgICBpbWFnZVV1aWQ6IHRoaXMuaW1hZ2VVdWlkLFxuICAgICAgICAgICAgdGV4dHVyZVV1aWQ6IHRoaXMudGV4dHVyZVV1aWQsXG4gICAgICAgICAgICBjb21wcmVzc2VkOiB0aGlzLmNvbXByZXNzZWQsXG4gICAgICAgIH07XG4gICAgfVxufVxuXG4vLyDoh6rlrprkuYnnmoQgc3ByaXRlRnJhbWUg5pWw5o2u5qC85byP5L+h5oGv77yM5bCG5Lya5bqP5YiX5YyW5Yiw57yT5a2Y5YaF5LqM5qyh5L2/55SoXG5leHBvcnQgY2xhc3MgU3ByaXRlRnJhbWVJbmZvIHtcbiAgICBwdWJsaWMgbmFtZSA9ICcnO1xuICAgIHB1YmxpYyB1dWlkID0gJyc7XG4gICAgcHVibGljIGltYWdlVXVpZCA9ICcnO1xuICAgIHB1YmxpYyB0ZXh0dXJlVXVpZCA9ICcnO1xuICAgIHB1YmxpYyBzcHJpdGVGcmFtZTogU3ByaXRlRnJhbWU7XG5cbiAgICBwdWJsaWMgdHJpbSA9IHtcbiAgICAgICAgd2lkdGg6IDAsXG4gICAgICAgIGhlaWdodDogMCxcbiAgICAgICAgcm90YXRlZFdpZHRoOiAwLFxuICAgICAgICByb3RhdGVkSGVpZ2h0OiAwLFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgIH07XG4gICAgcHVibGljIHJhd1dpZHRoID0gMDtcbiAgICBwdWJsaWMgcmF3SGVpZ2h0ID0gMDtcbiAgICBwdWJsaWMgd2lkdGggPSAwO1xuICAgIHB1YmxpYyBoZWlnaHQgPSAwO1xuICAgIHB1YmxpYyBvcmlnaW5hbFBhdGggPSAnJztcbiAgICBwdWJsaWMgcm90YXRlZCA9IGZhbHNlO1xuXG4gICAgcHVibGljIF9maWxlID0gJyc7XG4gICAgcHVibGljIF9saWJyYXJ5UGF0aCA9ICcnO1xuICAgIHB1YmxpYyBfcGFjVXVpZCA9ICcnO1xuXG4gICAgcHJpdmF0ZSBfbXRpbWUgPSAwO1xuXG4gICAgY29uc3RydWN0b3Ioc3ByaXRlRnJhbWU6IFNwcml0ZUZyYW1lLCBhc3NldEluZm86IElBc3NldCwgb3B0aW9uczogSVBhY2tPcHRpb25zKSB7XG4gICAgICAgIGNvbnN0IHRyaW0gPSBzcHJpdGVGcmFtZS5yZWN0O1xuICAgICAgICB0aGlzLnNwcml0ZUZyYW1lID0gc3ByaXRlRnJhbWU7XG4gICAgICAgIGNvbnN0IHJvdGF0ZWRXaWR0aCA9IHNwcml0ZUZyYW1lLnJvdGF0ZWQgPyB0cmltLmhlaWdodCA6IHRyaW0ud2lkdGg7XG4gICAgICAgIGNvbnN0IHJvdGF0ZWRIZWlnaHQgPSBzcHJpdGVGcmFtZS5yb3RhdGVkID8gdHJpbS53aWR0aCA6IHRyaW0uaGVpZ2h0O1xuXG4gICAgICAgIHRoaXMubmFtZSA9IGFzc2V0SW5mby5kaXNwbGF5TmFtZSB8fCAnJztcbiAgICAgICAgLy8g5bey57uP6Ieq5Yqo5ZCI5Zu+55qE5oOF5Ya15LiL77yM5LiN5YaN5Yqo5oCB5ZCI5Zu+XG4gICAgICAgIHNwcml0ZUZyYW1lLnBhY2thYmxlID0gZmFsc2U7XG4gICAgICAgIHRoaXMucm90YXRlZCA9IHNwcml0ZUZyYW1lLnJvdGF0ZWQ7XG4gICAgICAgIHRoaXMudXVpZCA9IGFzc2V0SW5mby51dWlkO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRPRE8g55uu5YmN5Y+q5pyJ56eB5pyJ5o6l5Y+j5Y+v55SoXG4gICAgICAgIHRoaXMuaW1hZ2VVdWlkID0gc3ByaXRlRnJhbWUudGV4dHVyZS5fbWlwbWFwcyFbMF0uX3V1aWQ7XG4gICAgICAgIHRoaXMudGV4dHVyZVV1aWQgPSBzcHJpdGVGcmFtZS50ZXh0dXJlLl91dWlkO1xuICAgICAgICAvLyBUT0RPIOWtkOi1hOa6kOW1jOWll+aXtu+8jOWPlueItui1hOa6kOWPr+iDveS+neaXp+aXoOazleaLv+WIsOWunumZheWbvueJh+WcsOWdgFxuICAgICAgICAvLyDnm67liY0gc3ByaXRlRnJhbWUg55qE54i26LWE5rqQ6YO95piv5Zu+54mH77yM5pqC5pe25rKh6Zeu6aKYXG4gICAgICAgIHRoaXMuX2ZpbGUgPSBhc3NldEluZm8ucGFyZW50IS5zb3VyY2U7IC8vIGltYWdlIOeahOWOn+Wni+WcsOWdgFxuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIHRoaXMuX2xpYnJhcnlQYXRoID0gbm9ybWFsaXplKHNwcml0ZUZyYW1lLnRleHR1cmUuX21pcG1hcHMhWzBdLnVybCk7XG4gICAgICAgIHRoaXMudHJpbSA9IHtcbiAgICAgICAgICAgIHJvdGF0ZWRXaWR0aDogcm90YXRlZFdpZHRoLFxuICAgICAgICAgICAgcm90YXRlZEhlaWdodDogcm90YXRlZEhlaWdodCxcbiAgICAgICAgICAgIHg6IHRyaW0ueCxcbiAgICAgICAgICAgIHk6IHRyaW0ueSxcbiAgICAgICAgICAgIHdpZHRoOiB0cmltLndpZHRoLFxuICAgICAgICAgICAgaGVpZ2h0OiB0cmltLmhlaWdodCxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5yYXdXaWR0aCA9IHNwcml0ZUZyYW1lLm9yaWdpbmFsU2l6ZS53aWR0aDtcbiAgICAgICAgdGhpcy5yYXdIZWlnaHQgPSBzcHJpdGVGcmFtZS5vcmlnaW5hbFNpemUuaGVpZ2h0O1xuICAgICAgICB0aGlzLndpZHRoID0gdHJpbS53aWR0aCArIChvcHRpb25zLnBhZGRpbmcgKyBvcHRpb25zLmJsZWVkKSAqIDI7XG4gICAgICAgIHRoaXMuaGVpZ2h0ID0gdHJpbS5oZWlnaHQgKyAob3B0aW9ucy5wYWRkaW5nICsgb3B0aW9ucy5ibGVlZCkgKiAyO1xuICAgICAgICB0aGlzLl9tdGltZSA9IGFzc2V0SW5mby5fYXNzZXREQi5pbmZvTWFuYWdlci5nZXQoYXNzZXRJbmZvLnBhcmVudCEuc291cmNlKS50aW1lO1xuICAgIH1cblxuICAgIHB1YmxpYyB0b0pTT04oKSB7XG4gICAgICAgIGNvbnN0IGpzb246IGFueSA9IE9iamVjdC5hc3NpZ24oe30sIHRoaXMpO1xuICAgICAgICAvLyBUT0RPIOenu+mZpOaJgOacieeahOengeacieWxnuaAp++8iOS4tOaXtuWxnuaAp++8iVxuICAgICAgICBkZWxldGUganNvbi5fbGlicmFyeVBhdGg7XG4gICAgICAgIGRlbGV0ZSBqc29uLl9maWxlO1xuICAgICAgICBkZWxldGUganNvbi5fcGFjVXVpZDtcbiAgICAgICAgZGVsZXRlIGpzb24uc3ByaXRlRnJhbWU7XG4gICAgICAgIHJldHVybiBqc29uO1xuICAgIH1cblxuICAgIC8vIHB1YmxpYyBjbG9uZSgpIHtcbiAgICAvLyAgICAgY29uc3Qgb2JqID0gbmV3IFNwcml0ZUZyYW1lSW5mbygpO1xuICAgIC8vICAgICBPYmplY3QuYXNzaWduKG9iaiwgdGhpcyk7XG4gICAgLy8gICAgIHJldHVybiBvYmo7XG4gICAgLy8gfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXNzZXRJbnN0YW5jZShhdGxhc2VzOiBJQXRsYXNJbmZvW10sIHBhY0luZm86IElBc3NldCwgc3ByaXRlRnJhbWVzOiBTcHJpdGVGcmFtZVtdKSB7XG4gICAgY29uc3QgcmVzID0gY3JlYXRlQXByaXRlQXRsYXNGcm9tQXRsYXMoYXRsYXNlcywgcGFjSW5mbywgc3ByaXRlRnJhbWVzKTtcbiAgICByZXR1cm4gW1xuICAgICAgICByZXMuc3ByaXRlQXRsYXMsXG4gICAgICAgIC4uLnJlcy5pbWFnZXMsXG4gICAgICAgIC4uLnJlcy5zcHJpdGVGcmFtZXMsXG4gICAgICAgIC4uLnJlcy50ZXh0dXJlcyxcbiAgICBdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXByaXRlQXRsYXNGcm9tQXRsYXMoYXRsYXNlczogSUF0bGFzSW5mb1tdLCBwYWNJbmZvOiBJQXNzZXQsIGFsbFNwcml0ZUZyYW1lczogU3ByaXRlRnJhbWVbXSkge1xuICAgIGNvbnN0IHNwcml0ZUF0bGFzID0gbmV3IFNwcml0ZUF0bGFzKCk7XG4gICAgc3ByaXRlQXRsYXMuX3V1aWQgPSBwYWNJbmZvLnV1aWQ7XG4gICAgLy8gVE9ETyBuYW1lIOiOt+WPluacieivr1xuICAgIHNwcml0ZUF0bGFzLm5hbWUgPSBiYXNlbmFtZShwYWNJbmZvLnNvdXJjZSwgZXh0bmFtZShwYWNJbmZvLnNvdXJjZSkpO1xuXG4gICAgY29uc3QgaW1hZ2VzOiBJbWFnZUFzc2V0W10gPSBbXTtcbiAgICBjb25zdCB0ZXh0dXJlczogVGV4dHVyZTJEW10gPSBbXTtcbiAgICBjb25zdCBzcHJpdGVGcmFtZXM6IFNwcml0ZUZyYW1lW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGF0bGFzIG9mIGF0bGFzZXMpIHtcbiAgICAgICAgY29uc3QgeyBpbWFnZSwgdGV4dHVyZSB9ID0gY3JlYXRlVGV4dHVyZUZyb21BdGxhcyhhdGxhcywgcGFjSW5mbyk7XG4gICAgICAgIGltYWdlcy5wdXNoKGltYWdlKTtcbiAgICAgICAgdGV4dHVyZXMucHVzaCh0ZXh0dXJlKTtcbiAgICAgICAgaWYgKGF0bGFzLnNwcml0ZUZyYW1lSW5mb3MpIHtcbiAgICAgICAgICAgIGF0bGFzLnNwcml0ZUZyYW1lSW5mb3MuZm9yRWFjaCgoc3ByaXRlRnJhbWVJbmZvKSA9PiB7XG4gICAgICAgICAgICAgICAgbGV0IHNwcml0ZUZyYW1lID0gYWxsU3ByaXRlRnJhbWVzLmZpbmQoKGZyYW1lKSA9PiBmcmFtZS5fdXVpZCA9PT0gc3ByaXRlRnJhbWVJbmZvLnV1aWQpO1xuICAgICAgICAgICAgICAgIC8vIFRPRE8g5piv5ZCm5Y+v5Lul6YCa6L+H55u05o6l5pu05pS5546w5pyJ5a+56LGh55qE5p+Q5Liq5bGe5oCn5a6e546wXG4gICAgICAgICAgICAgICAgc3ByaXRlRnJhbWUgPSBnZW5lcmF0ZVNwcml0ZUZyYW1lKHNwcml0ZUZyYW1lSW5mbywgc3ByaXRlRnJhbWUhLCB0ZXh0dXJlKTtcbiAgICAgICAgICAgICAgICBzcHJpdGVGcmFtZXMucHVzaChzcHJpdGVGcmFtZSk7XG4gICAgICAgICAgICAgICAgc3ByaXRlQXRsYXMuc3ByaXRlRnJhbWVzW3Nwcml0ZUZyYW1lSW5mby5uYW1lXSA9IEVkaXRvckV4dGVuZHMuc2VyaWFsaXplLmFzQXNzZXQoc3ByaXRlRnJhbWVJbmZvLnV1aWQpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgICBzcHJpdGVBdGxhcyxcbiAgICAgICAgdGV4dHVyZXMsXG4gICAgICAgIGltYWdlcyxcbiAgICAgICAgc3ByaXRlRnJhbWVzLFxuICAgIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVUZXh0dXJlRnJvbUF0bGFzKGF0bGFzOiBJQXRsYXNJbmZvLCBwYWNJbmZvOiBJQXNzZXQpIHtcbiAgICBjb25zdCBpbWFnZVV1aWQgPSBhdGxhcy5pbWFnZVV1aWQ7XG4gICAgY29uc3QgdGV4dHVyZVV1aWQgPSBhdGxhcy50ZXh0dXJlVXVpZDtcbiAgICAvLyBAdHMtaWdub3JlXG4gICAgaWYgKGF0bGFzLmNvbXByZXNzZCkge1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGF0bGFzLmNvbXByZXNzZWQgPSBhdGxhcy5jb21wcmVzc2Q7XG4gICAgfVxuICAgIGlmICghYXRsYXMuY29tcHJlc3NlZCkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NhblxcJ3QgZmluZCBhdGxhcy5jb21wcmVzc2VkLicpO1xuICAgIH1cbiAgICBjb25zdCBpbWFnZSA9IG5ldyBJbWFnZUFzc2V0KCk7XG4gICAgaW1hZ2UuX3NldFJhd0Fzc2V0KCcucG5nJyk7XG4gICAgaW1hZ2UuX3V1aWQgPSBpbWFnZVV1aWQ7XG4gICAgLy8gQHRzLWlnbm9yZVxuICAgIGltYWdlLl93aWR0aCA9IGltYWdlLl9uYXRpdmVBc3NldC53aWR0aCA9IGF0bGFzLndpZHRoO1xuICAgIC8vIEB0cy1pZ25vcmVcbiAgICBpbWFnZS5faGVpZ2h0ID0gaW1hZ2UuX25hdGl2ZUFzc2V0LmhlaWdodCA9IGF0bGFzLmhlaWdodDtcblxuICAgIGNvbnN0IHRleHR1cmUgPSBuZXcgVGV4dHVyZTJEKCk7XG4gICAgaWYgKCFwYWNJbmZvLm1ldGEudXNlckRhdGEudGV4dHVyZVNldHRpbmcpIHtcbiAgICAgICAgY29uc29sZS53YXJuKGBtZXRhLnVzZXJEYXRhLnRleHR1cmVTZXR0aW5nIGluIGFzc2V0KCR7cGFjSW5mby51dWlkfSkgaXMgbWlzc2luZy5gKTtcbiAgICB9XG4gICAgYXBwbHlUZXh0dXJlQmFzZUFzc2V0VXNlckRhdGEocGFjSW5mby5tZXRhLnVzZXJEYXRhLnRleHR1cmVTZXR0aW5nLCB0ZXh0dXJlKTtcbiAgICB0ZXh0dXJlLl9taXBtYXBzID0gW2ltYWdlXTtcbiAgICB0ZXh0dXJlLl91dWlkID0gdGV4dHVyZVV1aWQ7XG4gICAgcmV0dXJuIHsgdGV4dHVyZSwgaW1hZ2UgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFwcGx5VGV4dHVyZUJhc2VBc3NldFVzZXJEYXRhKHVzZXJEYXRhOiBhbnksIHRleHR1cmU6IFRleHR1cmUyRCkge1xuICAgIHVzZXJEYXRhID0gdXNlckRhdGEgfHwge1xuICAgICAgICB3cmFwTW9kZVM6ICdyZXBlYXQnLFxuICAgICAgICB3cmFwTW9kZVQ6ICdyZXBlYXQnLFxuICAgICAgICBtaW5maWx0ZXI6ICduZWFyZXN0JyxcbiAgICAgICAgbWFnZmlsdGVyOiAnbGluZWFyJyxcbiAgICAgICAgbWlwZmlsdGVyOiAnbm9uZScsXG4gICAgICAgIGFuaXNvdHJvcHk6IDEsXG4gICAgfTtcbiAgICBjb25zdCBnZXRXcmFwTW9kZSA9ICh3cmFwTW9kZTogJ2NsYW1wLXRvLWVkZ2UnIHwgJ3JlcGVhdCcgfCAnbWlycm9yZWQtcmVwZWF0JykgPT4ge1xuICAgICAgICBzd2l0Y2ggKHdyYXBNb2RlKSB7XG4gICAgICAgICAgICBjYXNlICdjbGFtcC10by1lZGdlJzpcbiAgICAgICAgICAgICAgICByZXR1cm4gVGV4dHVyZTJELldyYXBNb2RlLkNMQU1QX1RPX0VER0U7XG4gICAgICAgICAgICBjYXNlICdyZXBlYXQnOlxuICAgICAgICAgICAgICAgIHJldHVybiBUZXh0dXJlMkQuV3JhcE1vZGUuUkVQRUFUO1xuICAgICAgICAgICAgY2FzZSAnbWlycm9yZWQtcmVwZWF0JzpcbiAgICAgICAgICAgICAgICByZXR1cm4gVGV4dHVyZTJELldyYXBNb2RlLk1JUlJPUkVEX1JFUEVBVDtcbiAgICAgICAgfVxuICAgIH07XG4gICAgY29uc3QgZ2V0RmlsdGVyID0gKGZpbHRlcjogJ25lYXJlc3QnIHwgJ2xpbmVhcicgfCAnbm9uZScpID0+IHtcbiAgICAgICAgc3dpdGNoIChmaWx0ZXIpIHtcbiAgICAgICAgICAgIGNhc2UgJ25lYXJlc3QnOlxuICAgICAgICAgICAgICAgIHJldHVybiBUZXh0dXJlMkQuRmlsdGVyLk5FQVJFU1Q7XG4gICAgICAgICAgICBjYXNlICdsaW5lYXInOlxuICAgICAgICAgICAgICAgIHJldHVybiBUZXh0dXJlMkQuRmlsdGVyLkxJTkVBUjtcbiAgICAgICAgICAgIGNhc2UgJ25vbmUnOlxuICAgICAgICAgICAgICAgIHJldHVybiBUZXh0dXJlMkQuRmlsdGVyLk5PTkU7XG4gICAgICAgIH1cbiAgICB9O1xuICAgIHRleHR1cmUuc2V0V3JhcE1vZGUoZ2V0V3JhcE1vZGUodXNlckRhdGEud3JhcE1vZGVTKSwgZ2V0V3JhcE1vZGUodXNlckRhdGEud3JhcE1vZGVUKSk7XG4gICAgdGV4dHVyZS5zZXRGaWx0ZXJzKGdldEZpbHRlcih1c2VyRGF0YS5taW5maWx0ZXIpLCBnZXRGaWx0ZXIodXNlckRhdGEubWFnZmlsdGVyKSk7XG4gICAgdGV4dHVyZS5zZXRNaXBGaWx0ZXIoZ2V0RmlsdGVyKHVzZXJEYXRhLm1pcGZpbHRlcikpO1xuICAgIHRleHR1cmUuc2V0QW5pc290cm9weSh1c2VyRGF0YS5hbmlzb3Ryb3B5KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlU3ByaXRlRnJhbWUoaXRlbTogSVNwcml0ZUZyYW1lSW5mbywgb2xkU3ByaXRlRnJhbWU6IFNwcml0ZUZyYW1lLCB0ZXh0dXJlOiBUZXh0dXJlMkQpOiBTcHJpdGVGcmFtZSB7XG4gICAgY29uc3Qgc3ByaXRlRnJhbWUgPSBuZXcgU3ByaXRlRnJhbWUoKTtcbiAgICAvLyB0ZXh0dXJlIOmcgOimgeWFiOiuvue9ru+8jOWcqOW8leaTjueahOaOpeWPo+WunueOsOmHjOWQjue7reeahCByZWN044CBb3JpZ2luYWxTaXpl44CBb2Zmc2V0IOS8muagueaNriB0ZXh0dXJlIOiuoeeul1xuICAgIHNwcml0ZUZyYW1lLnRleHR1cmUgPSB0ZXh0dXJlO1xuXG4gICAgc3ByaXRlRnJhbWUucmVjdCA9IG5ldyBSZWN0KGl0ZW0udHJpbS54LCBpdGVtLnRyaW0ueSwgaXRlbS50cmltLndpZHRoLCBpdGVtLnRyaW0uaGVpZ2h0KTtcbiAgICBzcHJpdGVGcmFtZS5vcmlnaW5hbFNpemUgPSBuZXcgU2l6ZShpdGVtLnJhd1dpZHRoLCBpdGVtLnJhd0hlaWdodCk7XG4gICAgc3ByaXRlRnJhbWUub2Zmc2V0ID0gb2xkU3ByaXRlRnJhbWUub2Zmc2V0O1xuICAgIHNwcml0ZUZyYW1lLm5hbWUgPSBpdGVtLm5hbWU7XG4gICAgc3ByaXRlRnJhbWUucm90YXRlZCA9IGl0ZW0ucm90YXRlZDtcblxuICAgIHNwcml0ZUZyYW1lLmluc2V0Qm90dG9tID0gb2xkU3ByaXRlRnJhbWUuaW5zZXRCb3R0b207XG4gICAgc3ByaXRlRnJhbWUuaW5zZXRUb3AgPSBvbGRTcHJpdGVGcmFtZS5pbnNldFRvcDtcbiAgICBzcHJpdGVGcmFtZS5pbnNldFJpZ2h0ID0gb2xkU3ByaXRlRnJhbWUuaW5zZXRSaWdodDtcbiAgICBzcHJpdGVGcmFtZS5pbnNldExlZnQgPSBvbGRTcHJpdGVGcmFtZS5pbnNldExlZnQ7XG5cbiAgICBzcHJpdGVGcmFtZS5fdXVpZCA9IG9sZFNwcml0ZUZyYW1lLnV1aWQ7XG4gICAgcmV0dXJuIHNwcml0ZUZyYW1lO1xufSJdfQ==