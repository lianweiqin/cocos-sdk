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
exports.GltfHandler = void 0;
exports.migrateMeshOptimizerOption = migrateMeshOptimizerOption;
exports.migrateFbxMatchMeshNames = migrateFbxMatchMeshNames;
exports.migrateMeshSimplifyOption = migrateMeshSimplifyOption;
const asset_db_1 = require("@cocos/asset-db");
const assert_1 = require("assert");
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
const urijs_1 = __importDefault(require("urijs"));
const url_1 = __importDefault(require("url"));
const asset_finder_1 = require("./gltf/asset-finder");
const material_1 = require("./gltf/material");
const reader_manager_1 = require("./gltf/reader-manager");
const uri_utils_1 = require("./utils/uri-utils");
const cc_1 = require("cc");
const resolve_glTF_image_path_1 = require("./utils/resolve-glTF-image-path");
const serialize_library_1 = require("./utils/serialize-library");
const original_animation_1 = require("./gltf/original-animation");
const path_1 = require("path");
const utils_1 = require("../utils");
const meshSimplify_1 = require("./gltf/meshSimplify");
const utils_2 = require("./image/utils");
const query_1 = __importDefault(require("../../manager/query"));
const asset_config_1 = __importDefault(require("../../asset-config"));
const lodash = require('lodash');
// const ajv = new Ajv({
//     errorDataPath: '',
// });
// const schemaFile = path.join(__dirname, '..', '..', '..', 'dist', 'meta-schemas', 'glTF.meta.json');
// const schema = fs.readJSONSync(schemaFile);
// const metaValidator = ajv.compile(schema);
exports.GltfHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'gltf',
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '2.3.14',
        versionCode: 3,
        /**
         * 实际导入流程
         * 需要自己控制是否生成、拷贝文件
         *
         * 返回是否导入成功的 boolean
         * 如果返回 false，则下次启动还会重新导入
         * @param asset
         */
        async import(asset) {
            await validateMeta(asset);
            return await importSubAssets(asset, this.version);
        },
        async afterSubAssetsImport(asset) {
            await reader_manager_1.glTfReaderManager.delete(asset);
        },
    },
};
exports.default = exports.GltfHandler;
async function validateMeta(asset) {
    // asset.meta.userData.imageMetas ??= [];
    // const metaValidation = await metaValidator(asset.meta.userData);
    // if (!metaValidation) {
    //     if (Object.keys(asset.meta.userData).length !== 0) {
    //         console.debug(
    //             'Meta file of asset ' +
    //             asset.source +
    //             ' is damaged: \n' +
    //             (metaValidator.errors || []).map((error) => error.message) +
    //             '\nA default meta file is patched.',
    //         );
    //     }
    const defaultMeta = {
        imageMetas: [],
        legacyFbxImporter: false,
        allowMeshDataAccess: true,
        addVertexColor: false,
        generateLightmapUVNode: false,
        meshOptimizer: {
            enable: false,
            algorithm: 'simplify',
            simplifyOptions: (0, meshSimplify_1.getDefaultSimplifyOptions)(),
        },
        lods: {
            enable: false,
            hasBuiltinLOD: false,
            options: [],
        },
    };
    // TODO 由于目前资源界面编辑的部分默认值是自行编写的，很容易出现此类默认值有缺失的情况，补齐即可
    asset.meta.userData = lodash.defaultsDeep(asset.meta.userData, defaultMeta);
}
async function importSubAssets(asset, importVersion) {
    // Create the converter
    reader_manager_1.glTfReaderManager.delete(asset);
    const gltfConverter = await reader_manager_1.glTfReaderManager.getOrCreate(asset, importVersion, true);
    await adjustMeta(asset, gltfConverter);
    const userData = asset.userData;
    const gltfAssetFinder = new asset_finder_1.DefaultGltfAssetFinder(userData.assetFinder);
    // 导入 glTF 网格。
    const meshUUIDs = await importMeshes(asset, gltfConverter);
    gltfAssetFinder.set('meshes', meshUUIDs);
    // 保存所有原始动画（未分割）
    await saveOriginalAnimations(asset, gltfConverter, true);
    // 导入 glTF 动画。
    const { animationImportSettings } = userData;
    if (animationImportSettings) {
        for (const animationSetting of animationImportSettings) {
            for (const split of animationSetting.splits) {
                const { previousId, name, from, to, fps, ...remain } = split;
                const subAsset = await asset.createSubAsset(`${name}.animation`, 'gltf-animation', {
                    id: previousId,
                });
                split.previousId = subAsset._id;
                const subAssetUserData = subAsset.userData;
                subAssetUserData.gltfIndex = animationImportSettings.indexOf(animationSetting);
                Object.assign(subAssetUserData, remain);
                subAssetUserData.sample = fps ?? animationSetting.fps;
                subAssetUserData.span = {
                    from,
                    to,
                };
            }
        }
    }
    // 导入 glTF 皮肤。
    const skinUUIDs = await importSkins(asset, gltfConverter);
    gltfAssetFinder.set('skeletons', skinUUIDs);
    // 导入 glTF 图像。
    await importImages(asset, gltfConverter);
    // 导入 glTF 贴图。
    const textureUUIDs = await importTextures(asset, gltfConverter);
    gltfAssetFinder.set('textures', textureUUIDs);
    // 导入 glTF 材质。
    const materialUUIDs = await importMaterials(asset, gltfConverter, gltfAssetFinder);
    gltfAssetFinder.set('materials', materialUUIDs);
    // 导入 glTF 场景。
    const sceneUUIDs = await importScenes(asset, gltfConverter);
    gltfAssetFinder.set('scenes', sceneUUIDs);
    // 第一次导入，设置是否 fbx 自带 lod，是否开启
    if (sceneUUIDs.length && (!userData.lods || !userData.lods.options || !userData.lods.options.length)) {
        const assetMeta = query_1.default.queryAssetMeta(sceneUUIDs[gltfConverter.gltf.scene || 0]);
        if (assetMeta) {
            // 获取节点信息
            const sceneNode = gltfConverter.createScene(assetMeta.userData.gltfIndex || 0, gltfAssetFinder);
            const builtinLODsOption = await loadLODs(userData, sceneNode, gltfConverter);
            const hasLODs = builtinLODsOption.length > 0;
            userData.lods = {
                enable: hasLODs,
                hasBuiltinLOD: hasLODs,
                options: hasLODs ? builtinLODsOption : await generateDefaultLODsOption(),
            };
        }
    }
    if (userData.dumpMaterials && !materialUUIDs.every((uuid) => uuid !== null)) {
        console.debug('Waiting for dependency materials...');
        return false;
    }
    // 保存 AssetFinder。
    userData.assetFinder = gltfAssetFinder.serialize();
    return true;
}
async function adjustMeta(asset, glTFConverter) {
    const meta = asset.userData;
    const glTFImages = glTFConverter.gltf.images;
    if (!glTFImages) {
        meta.imageMetas = [];
    }
    else {
        const oldImageMetas = meta.imageMetas;
        const imageMetas = glTFImages.map((glTFImage, index) => {
            const imageMeta = {};
            if (glTFImage.name) {
                // If the image has name, we find old remap according the name.
                imageMeta.name = glTFImage.name;
                if (oldImageMetas) {
                    const oldImageMeta = oldImageMetas.find((remap) => remap.remap && remap.name && remap.name === imageMeta.name);
                    if (oldImageMeta) {
                        imageMeta.remap = oldImageMeta.remap;
                    }
                }
            }
            else if (oldImageMetas &&
                glTFImages.length === oldImageMetas.length &&
                !oldImageMetas[index].name &&
                oldImageMetas[index].remap) {
                // Otherwise, if the remaps count are same, and the corresponding old remap also has no name,
                // we can suppose they are for the same image.
                imageMeta.remap = oldImageMetas[index].remap;
            }
            return imageMeta;
        });
        meta.imageMetas = imageMetas;
    }
    const glTFAnimations = glTFConverter.gltf.animations;
    if (!glTFAnimations) {
        delete meta.animationImportSettings;
    }
    else {
        // 尝试从旧的动画设置中读取数据。
        const oldAnimationImportSettings = meta.animationImportSettings || [];
        const splitNames = makeUniqueSubAssetNames(asset.basename, glTFAnimations, 'animations', '');
        const newAnimationImportSettings = glTFAnimations.map((gltfAnimation, animationIndex) => {
            const duration = glTFConverter.getAnimationDuration(animationIndex);
            const splitName = gltfAnimation.name || splitNames[animationIndex];
            let defaultSplitName = splitName;
            if (glTFAnimations.length === 1) {
                const baseNameNoExt = path.basename(asset.basename, path.extname(asset.basename));
                const parts = baseNameNoExt.split('@');
                if (parts.length > 1) {
                    defaultSplitName = parts[parts.length - 1];
                }
            }
            const animationSetting = {
                name: splitName,
                duration,
                fps: 30,
                splits: [
                    {
                        name: defaultSplitName,
                        from: 0,
                        to: duration,
                        wrapMode: cc_1.AnimationClip.WrapMode.Loop,
                    },
                ],
            };
            let oldAnimationSetting = oldAnimationImportSettings.find((oldImportSetting) => oldImportSetting.name === animationSetting.name);
            if (!oldAnimationSetting && oldAnimationImportSettings.length === gltfAnimation.length) {
                oldAnimationSetting = oldAnimationImportSettings[animationIndex];
            }
            if (oldAnimationSetting) {
                animationSetting.fps = oldAnimationSetting.fps;
                const tryAdjust = (oldTime) => {
                    if (oldTime === oldAnimationSetting.duration) {
                        // A little opt.
                        return duration;
                    }
                    else {
                        // It should not exceed the new duration.
                        return Math.min(oldTime, duration);
                    }
                };
                animationSetting.splits = oldAnimationSetting.splits.map((split) => {
                    // We are trying to adjust the previous split
                    // to ensure the split range always falling in new range [0, duration].
                    return {
                        ...split,
                        from: tryAdjust(split.from),
                        to: tryAdjust(split.to),
                        wrapMode: split.wrapMode ?? cc_1.AnimationClip.WrapMode.Loop,
                    };
                });
            }
            return animationSetting;
        });
        meta.animationImportSettings = newAnimationImportSettings;
    }
}
async function importMeshes(asset, glTFConverter) {
    const glTFMeshes = glTFConverter.gltf.meshes;
    if (glTFMeshes === undefined) {
        return [];
    }
    const assetNames = makeUniqueSubAssetNames(asset.basename, glTFMeshes, 'meshes', '.mesh');
    const meshArray = [];
    for (let index = 0; index < glTFMeshes.length; index++) {
        const glTFMesh = glTFMeshes[index];
        const subAsset = await asset.createSubAsset(assetNames[index], 'gltf-mesh');
        subAsset.userData.gltfIndex = index;
        meshArray.push(subAsset.uuid);
    }
    // 添加新的 mesh 子资源
    const userData = asset.userData;
    if (userData.lods && !userData.lods.hasBuiltinLOD && userData.lods.enable) {
        for (let index = 0; index < assetNames.length; index++) {
            const lodsOption = userData.lods.options;
            // LOD0 不需要生成处理
            for (let keyIndex = 1; keyIndex < lodsOption.length; keyIndex++) {
                // 新 mesh 子资源名称
                const newSubAssetName = assetNames[index].split('.mesh')[0] + `LOD${keyIndex}.mesh`;
                const newSubAsset = await asset.createSubAsset(newSubAssetName, 'gltf-mesh');
                // 记录一些新 mesh 子资源数据
                newSubAsset.userData.gltfIndex = index;
                newSubAsset.userData.lodLevel = keyIndex;
                newSubAsset.userData.lodOptions = {
                    faceCount: lodsOption[keyIndex].faceCount,
                };
                meshArray.push(newSubAsset.uuid);
            }
        }
    }
    return meshArray;
}
async function importSkins(asset, glTFConverter) {
    const glTFSkins = glTFConverter.gltf.skins;
    if (glTFSkins === undefined) {
        return [];
    }
    const assetNames = makeUniqueSubAssetNames(asset.basename, glTFSkins, 'skeletons', '.skeleton');
    const skinArray = new Array(glTFSkins.length);
    for (let index = 0; index < glTFSkins.length; index++) {
        const glTFSkin = glTFSkins[index];
        const subAsset = await asset.createSubAsset(assetNames[index], 'gltf-skeleton');
        subAsset.userData.gltfIndex = index;
        skinArray[index] = subAsset.uuid;
    }
    return skinArray;
}
async function importImages(asset, glTFConverter) {
    const glTFImages = glTFConverter.gltf.images;
    if (glTFImages === undefined) {
        return;
    }
    const userData = asset.userData;
    const fbxMissingImageUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
    const isProducedByFBX2glTF = () => {
        const generator = glTFConverter.gltf.asset.generator;
        return generator?.includes('FBX2glTF');
    };
    const isFBX2glTFSourceMissingImageUri = (uri) => {
        return isProducedByFBX2glTF() && uri === fbxMissingImageUri;
    };
    const isProducedByFbxGlTfConv = () => {
        const generator = glTFConverter.gltf.asset.generator;
        return generator?.includes('FBX-glTF-conv');
    };
    const isFBXGlTfConvMissingImageUri = (uri) => {
        return isProducedByFbxGlTfConv() && uri === fbxMissingImageUri;
    };
    const imageNames = makeUniqueSubAssetNames(asset.basename, glTFImages, 'images', '.image');
    for (let index = 0; index < glTFImages.length; ++index) {
        const glTFImage = glTFImages[index];
        const imageMeta = userData.imageMetas[index];
        const vendorURI = glTFImage.uri;
        let isResolveNeeded = false;
        // If isResolvedNeeded is `true`, the resolve algorithm will take this parameter.
        // There may be `isResolveNeeded && !imagePath`, see below.
        let imagePath;
        // We will not create sub-asset-Handler if:
        // - `uri` field is relative or is file URL, and
        // - the resolved absolute file path, after the image lookup rules applied is inside the project.
        // In such cases, we directly use this location instead of create the image asset.
        if (vendorURI && (isFBX2glTFSourceMissingImageUri(vendorURI) || isFBXGlTfConvMissingImageUri(vendorURI))) {
            // Note, if the glTF is converted from FBX by FBX2glTF
            // and there are missing textures, the FBX2glTF will assign a constant data-uri as uri of image.
            // We capture these cases and try resolve the image according the glTF image asset name
            // using our own algorithm.
            isResolveNeeded = true;
        }
        else if (vendorURI && !vendorURI.startsWith('data:')) {
            // Note: should not be `asset.source`, which may be path to fbx.
            const glTFFilePath = glTFConverter.path;
            const baseURI = url_1.default.pathToFileURL(glTFFilePath).toString();
            try {
                let normalizedURI = new urijs_1.default(vendorURI);
                normalizedURI = normalizedURI.absoluteTo(baseURI);
                (0, uri_utils_1.convertsEncodedSeparatorsInURI)(normalizedURI);
                if (normalizedURI.scheme() === 'file') {
                    imagePath = url_1.default.fileURLToPath(normalizedURI.toString());
                    isResolveNeeded = true;
                }
            }
            catch { }
        }
        let resolved = '';
        if (isResolveNeeded) {
            const resolveJail = asset._assetDB.options.target;
            const resolvedImagePath = await (0, resolve_glTF_image_path_1.resolveGlTfImagePath)(glTFImage.name, imagePath, path.dirname(asset.source), glTFImage.extras, resolveJail);
            if (resolvedImagePath) {
                const dbURL = (0, asset_db_1.queryUrl)(resolvedImagePath);
                if (dbURL) {
                    // In asset database, use it.
                    imageMeta.uri = dbURL;
                }
                else {
                    // This is happened usually when
                    // - 1. Model file contains absolute URL point to an out-of-project location;
                    // - 2. Model file contains relative URL but resolved to an out-of-project location;
                    // - 3. FBX model file and its reference images are converted using FBX2glTF to a temporary path.
                    // This location may be only able accessed by current-user.
                    // 1 & 2 hurts if project are shared by multi-user.
                    const relativeFromTmpDir = (0, path_1.relative)(asset_config_1.default.data.tempRoot, resolvedImagePath);
                    if (!(0, path_1.isAbsolute)(relativeFromTmpDir) && !relativeFromTmpDir.startsWith(`..${path_1.sep}`)) {
                        resolved = resolvedImagePath;
                    }
                    else {
                        console.warn(`In model file ${asset.source},` +
                            `the image ${glTFImage.name} is resolved to ${resolvedImagePath},` +
                            'which is a location out of asset directory.' +
                            'This can cause problem as your project migrated.');
                    }
                }
            }
        }
        if (!imageMeta.uri) {
            const subAsset = await asset.createSubAsset(imageNames[index], 'gltf-embeded-image');
            subAsset.userData.gltfIndex = index;
            imageMeta.uri = subAsset.uuid;
            if (resolved) {
                subAsset.getSwapSpace().resolved = resolved;
            }
            else {
                if (glTFImage.uri === fbxMissingImageUri) {
                    glTFConverter.fbxMissingImagesId.push(index);
                }
            }
        }
    }
}
async function importTextures(asset, glTFConverter) {
    const glTFTextures = glTFConverter.gltf.textures;
    if (glTFTextures === undefined) {
        return [];
    }
    const assetNames = makeUniqueSubAssetNames(asset.basename, glTFTextures, 'textures', '.texture');
    const textureArray = new Array(glTFTextures.length);
    for (let index = 0; index < glTFTextures.length; index++) {
        const glTFTexture = glTFTextures[index];
        const name = assetNames[index];
        const subAsset = await asset.createSubAsset(name, 'texture');
        const defaultTextureUserdata = (0, utils_2.makeDefaultTexture2DAssetUserData)();
        // 这里只是设置一个默认值，如果用户修改过，或者已经生成过数据，我们需要尽量保持存储在用户 meta 里的数据
        glTFConverter.getTextureParameters(glTFTexture, defaultTextureUserdata);
        const textureUserdata = subAsset.userData;
        subAsset.assignUserData(defaultTextureUserdata);
        if (glTFTexture.source !== undefined) {
            const imageMeta = asset.userData.imageMetas[glTFTexture.source];
            const imageURI = imageMeta.remap || imageMeta.uri;
            if (!imageURI) {
                delete textureUserdata.imageUuidOrDatabaseUri;
                delete textureUserdata.isUuid;
            }
            else {
                const isUuid = !imageURI.startsWith('db://');
                textureUserdata.isUuid = isUuid;
                textureUserdata.imageUuidOrDatabaseUri = imageURI;
                if (!isUuid) {
                    const imagePath = (0, asset_db_1.queryPath)(textureUserdata.imageUuidOrDatabaseUri);
                    if (!imagePath) {
                        throw new assert_1.AssertionError({
                            message: `${textureUserdata.imageUuidOrDatabaseUri} is not found in asset-db.`,
                        });
                    }
                    subAsset.depend(imagePath);
                }
            }
        }
        textureArray[index] = subAsset.uuid;
    }
    return textureArray;
}
async function importMaterials(asset, glTFConverter, assetFinder) {
    const glTFMaterials = glTFConverter.gltf.materials;
    if (glTFMaterials === undefined) {
        return [];
    }
    const { dumpMaterials } = asset.userData;
    const assetNames = makeUniqueSubAssetNames(asset.basename, glTFMaterials, 'materials', dumpMaterials ? '.mtl' : '.material');
    const materialArray = new Array(glTFMaterials.length);
    for (let index = 0; index < glTFMaterials.length; index++) {
        // const glTFMaterial = glTFMaterials[index];
        if (dumpMaterials) {
            materialArray[index] = await (0, material_1.dumpMaterial)(asset, assetFinder, glTFConverter, index, assetNames[index]);
        }
        else {
            const subAsset = await asset.createSubAsset(assetNames[index], 'gltf-material');
            subAsset.userData.gltfIndex = index;
            materialArray[index] = subAsset.uuid;
        }
    }
    return materialArray;
}
async function importScenes(asset, glTFConverter) {
    const glTFScenes = glTFConverter.gltf.scenes;
    if (glTFScenes === undefined) {
        return [];
    }
    let id = '';
    if (asset.uuid2recycle) {
        for (const cID in asset.uuid2recycle) {
            const item = asset.uuid2recycle[cID];
            if (item.importer === 'gltf-scene' && 'id' in item) {
                id = cID;
            }
        }
    }
    const assetNames = makeUniqueSubAssetNames(asset.basename, glTFScenes, 'scenes', '.prefab');
    const sceneArray = new Array(glTFScenes.length);
    for (let index = 0; index < glTFScenes.length; index++) {
        const subAsset = await asset.createSubAsset(assetNames[index], 'gltf-scene', {
            id,
        });
        subAsset.userData.gltfIndex = index;
        sceneArray[index] = subAsset.uuid;
    }
    return sceneArray;
}
async function saveOriginalAnimations(asset, glTFConverter, compress) {
    const glTFAnimations = glTFConverter.gltf.animations;
    if (!glTFAnimations) {
        return;
    }
    await Promise.all(glTFAnimations.map(async (_, iAnimation) => {
        const animation = glTFConverter.createAnimation(iAnimation);
        // if (compress) {
        //     compressAnimationClip(animation);
        // }
        const { data, extension } = (0, serialize_library_1.serializeForLibrary)(animation);
        const libraryPath = (0, original_animation_1.getOriginalAnimationLibraryPath)(iAnimation);
        // @ts-expect-error
        await asset.saveToLibrary(libraryPath, data);
        const depends = (0, utils_1.getDependUUIDList)(data);
        asset.setData('depends', depends);
    }));
}
// lod 配置最多层级
const maxLodLevel = 7;
// 默认 lod 层级的
const defaultLODsOptions = {
    screenRatio: 0,
    faceCount: 0,
};
// 递归查询节点下所有 mesh 的减面数
async function deepFindMeshRenderer(node, glTFConverter, lodLevel, generateLightmapUVNode) {
    const meshRenderers = node.getComponents(cc_1.MeshRenderer);
    let meshRendererTriangleCount = 0;
    if (meshRenderers && meshRenderers.length > 0) {
        for (const meshRenderer of meshRenderers) {
            if (meshRenderer.mesh && meshRenderer.mesh.uuid) {
                let meshTriangleCount = 0;
                const meshMeta = query_1.default.queryAssetMeta(meshRenderer.mesh.uuid);
                // 如果 fbx 自身含有 lod，meshMeta 里记录相应的 lod 层级
                meshMeta.userData.lodLevel = lodLevel;
                // 获取 mesh 面数
                const mesh = glTFConverter.createMesh(meshMeta.userData.gltfIndex, generateLightmapUVNode);
                mesh.struct.primitives?.forEach((subMesh) => {
                    if (subMesh && subMesh.indexView) {
                        meshTriangleCount += subMesh.indexView.count;
                    }
                });
                meshRendererTriangleCount += meshTriangleCount / 3;
            }
        }
    }
    if (node.children && node.children.length > 0) {
        for (const childNode of node.children) {
            const childCount = await deepFindMeshRenderer(childNode, glTFConverter, lodLevel, generateLightmapUVNode);
            return meshRendererTriangleCount + childCount;
        }
    }
    return meshRendererTriangleCount;
}
async function loadLODs(gltfUserData, sceneNode, gltfConverter) {
    const LODsOptionArr = [];
    const triangleCounts = [];
    // 获取模型以 LOD# 结尾的节点，计算 lod 层级节点下的所有 mesh 的减面数总和
    for (const child of sceneNode.children) {
        const lodArr = /LOD(\d+)$/i.exec(child.name);
        if (lodArr && lodArr.length > 1) {
            const index = parseInt(lodArr[1], 10);
            // 只取 7 层
            if (index <= maxLodLevel) {
                LODsOptionArr[index] = LODsOptionArr[index] || Object.assign({}, defaultLODsOptions);
                triangleCounts[index] =
                    (triangleCounts[index] || 0) +
                        (await deepFindMeshRenderer(child, gltfConverter, index, gltfUserData.generateLightmapUVNode));
            }
        }
    }
    if (LODsOptionArr.length > 0) {
        const maxLod = Math.max(...Object.keys(LODsOptionArr).map((key) => +key));
        // 屏占比从 0.25 逐级减半
        let screenRatio = 0.25;
        for (let index = 0; index < maxLod; index++) {
            // 填充 LOD 层级，maxLod 层级肯定存在
            if (!LODsOptionArr[index]) {
                console.debug(`No mesh name are ending with LOD${index}`);
                LODsOptionArr[index] = Object.assign({}, defaultLODsOptions);
            }
            // 计算 screenRatio faceCount
            LODsOptionArr[index].screenRatio = screenRatio;
            screenRatio /= 2;
            // 每个层级 triangle 和 LOD0 的比值
            if (triangleCounts[0] !== 0) {
                LODsOptionArr[index].faceCount = triangleCounts[index] / triangleCounts[0];
            }
        }
        // screenRatio 最后一层小于 1%，以计算结果为准。如果大于1，则用 1% 作为最后一个层级的屏占比
        LODsOptionArr[maxLod].screenRatio = screenRatio < 0.01 ? screenRatio : 0.01;
        LODsOptionArr[maxLod].faceCount = triangleCounts[0] ? triangleCounts[maxLod] / triangleCounts[0] : 0;
    }
    return LODsOptionArr;
}
async function generateDefaultLODsOption() {
    const LODsOptionArr = [];
    // 生成默认 screenRatio faceCount
    const defaultScreenRatioArr = [0.25, 0.125, 0.01], defaultFaceCountArr = [1, 0.25, 0.1];
    for (let index = 0; index < 3; index++) {
        LODsOptionArr[index] = {
            screenRatio: defaultScreenRatioArr[index],
            faceCount: defaultFaceCountArr[index],
        };
    }
    return LODsOptionArr;
}
/**
 * 为glTF子资源数组中的所有子资源生成在子资源数组中独一无二的名字，这个名字可用作EditorAsset的名称以及文件系统上的文件名。
 * @param gltfFileBaseName glTF文件名，不含扩展名部分。
 * @param assetsArray glTF子资源数组。
 * @param extension 附加的扩展名。该扩展名将作为后缀附加到结果名字上。
 * @param options.preferedFileBaseName 尽可能地使用glTF文件本身的名字而不是glTF子资源本身的名称来生成结果。
 */
function makeUniqueSubAssetNames(gltfFileBaseName, assetsArray, finderKind, extension) {
    const getBaseNameIfNoName = () => {
        switch (finderKind) {
            case 'animations':
                return 'UnnamedAnimation';
            case 'images':
                return 'UnnamedImage';
            case 'meshes':
                return 'UnnamedMesh';
            case 'materials':
                return 'UnnamedMaterial';
            case 'skeletons':
                return 'UnnamedSkeleton';
            case 'textures':
                return 'UnnamedTexture';
            default:
                return 'Unnamed';
        }
    };
    let names = assetsArray.map((asset) => {
        let unchecked;
        if (finderKind === 'scenes') {
            unchecked = gltfFileBaseName;
        }
        else if (typeof asset.name === 'string') {
            unchecked = asset.name;
        }
        else {
            unchecked = getBaseNameIfNoName();
        }
        return unchecked;
    });
    if (!isDifferWithEachOther(names)) {
        let tail = '-';
        while (true) {
            if (names.every((name) => !name.endsWith(tail))) {
                break;
            }
            tail += '-';
        }
        names = names.map((name, index) => name + `${tail}${index}`);
    }
    return names.map((name) => name + extension);
}
function isDifferWithEachOther(values) {
    if (values.length >= 2) {
        const sorted = values.slice().sort();
        for (let i = 0; i < sorted.length - 1; ++i) {
            if (sorted[i] === sorted[i + 1]) {
                return false;
            }
        }
    }
    return true;
}
async function migrateImageLocations(asset) {
    const oldMeta = asset.meta.userData;
    const imageMetas = [];
    if (oldMeta.imageLocations) {
        const { imageLocations } = oldMeta;
        for (const imageName of Object.keys(imageLocations)) {
            const imageLocation = imageLocations[imageName];
            if (imageLocation.targetDatabaseUrl) {
                imageMetas.push({
                    name: imageName,
                    remap: imageLocation.targetDatabaseUrl,
                });
            }
        }
        delete oldMeta.imageLocations;
    }
    asset.meta.userData.imageMetas = imageMetas;
    if (oldMeta.assetFinder && oldMeta.assetFinder.images) {
        delete oldMeta.assetFinder.images;
    }
}
async function migrateImageRemap(asset) {
    const oldMeta = asset.meta.userData;
    if (!oldMeta.imageMetas) {
        return;
    }
    for (const imageMeta of oldMeta.imageMetas) {
        const { remap } = imageMeta;
        if (!remap) {
            continue;
        }
        const uuid = (0, asset_db_1.queryUUID)(remap);
        if (!uuid) {
            continue;
        }
        else {
            imageMeta.remap = uuid;
        }
    }
}
/**
 * 如果使用了 dumpMaterial，并且生成目录带有 FBX
 * 就需要改名，并重新导入新的 material
 * @param asset gltf 资源
 */
async function migrateDumpMaterial(asset) {
    if (!asset.userData.dumpMaterials || asset.userData.materialDumpDir) {
        return;
    }
    const old = path.join(asset.source, `../Materials${asset.basename}.FBX`);
    const oldMeta = path.join(asset.source, `../Materials${asset.basename}.FBX.meta`);
    const current = path.join(asset.source, `../Materials${asset.basename}`);
    const currentMeta = path.join(asset.source, `../Materials${asset.basename}.meta`);
    if (fs.existsSync(old) && !fs.existsSync(current)) {
        fs.renameSync(old, current);
        if (fs.existsSync(oldMeta)) {
            fs.renameSync(oldMeta, currentMeta);
        }
        asset._assetDB.refresh(current);
    }
}
/**
 * 从 FBX 导入器 2.0 开始，新增了 `legacyFbxHandler` 字段用来确定是
 * 使用旧的 `FBX2glTF` 还是 `FBX-glTF-conv`。
 * 当低于 2.0 版本的资源迁移上来时，默认使用旧版本的。
 * 但是所有新资源的创建将使用新版本的。
 */
async function migrateFbxConverterSelector(asset) {
    if (asset.extname !== '.fbx') {
        return;
    }
    asset.userData.legacyFbxImporter = true;
}
/**
 * FBX 导入器 v1.0.0-alpha.12 开始引入了 `--unit-conversion` 选项，并且默认使用了 `geometry-level`，
 * 而之前使用的是 `hierarchy-level`。
 *
 * @param asset
 */
async function migrateFbxConverterUnitConversion(asset) {
    if (asset.extname !== '.fbx') {
        return;
    }
    const userData = asset.userData;
    if (userData.legacyFbxImporter) {
        return;
    }
    // @ts-ignore
    (userData.fbx ??= {}).unitConversion = 'hierarchy-level';
}
/**
 * FBX 导入器 v1.0.0-alpha.27 开始引入了 `--prefer-local-time-span` 选项，并且默认使用了 `true`，
 * 而之前使用的是 `false`。
 *
 * @param asset
 */
async function migrateFbxConverterPreferLocalTimeSpan(asset) {
    if (asset.extname !== '.fbx') {
        return;
    }
    const userData = asset.userData;
    if (userData.legacyFbxImporter) {
        return;
    }
    // @ts-ignore
    (userData.fbx ??= {}).preferLocalTimeSpan = false;
}
/**
 * FBX 导入器 3.5.1 引入了 `smartMaterialEnabled` 属性,这个属性在旧版本的资源中是默认关闭的.
 *
 * @param asset
 */
async function migrateSmartMaterialEnabled(asset) {
    if (asset.extname !== '.fbx') {
        return;
    }
    const userData = asset.userData;
    (userData.fbx ??= {}).smartMaterialEnabled = false;
}
/**
 * 在 3.6.x，glTF 也需要增加 `promoteSingleRootNode` 选项。所以我们把之前专属于 FBX 的直接迁移过来。
 * 见：https://github.com/cocos/cocos-engine/issues/11858
 */
async function migrateFBXPromoteSingleRootNode(asset) {
    if (asset.extname !== '.fbx') {
        return;
    }
    // 迁移前的 UserData 数据格式
    const userData = asset.userData;
    if (userData.fbx?.promoteSingleRootNode) {
        userData.promoteSingleRootNode = userData.fbx.promoteSingleRootNode;
        delete userData.fbx.promoteSingleRootNode;
    }
}
/**
 * 3.7.0 引入了新的减面算法，选项与之前完全不同，需要对字段存储做调整
 * @param asset
 */
function migrateMeshOptimizerOption(asset) {
    const userData = asset.userData;
    // 使用过原来的减面算法，先保存数据，再移除旧数据
    if (!userData.meshOptimizer) {
        return;
    }
    userData.meshOptimizer = {
        algorithm: 'gltfpack',
        enable: true,
        // @ts-ignore
        gltfpackOptions: userData.meshOptimizerOptions || {},
    };
    // 直接移除旧数据
    // @ts-ignore
    delete userData.meshOptimizerOptions;
}
function migrateFbxMatchMeshNames(asset) {
    if (asset.extname !== '.fbx') {
        return;
    }
    const userData = asset.userData;
    (userData.fbx ??= {}).matchMeshNames = false;
}
/**
 * 3.8.1 引入了新的减面选项，需要对字段存储做调整
 */
function migrateMeshSimplifyOption(asset) {
    const userData = asset.userData;
    // 使用过原来的减面算法，先保存数据，再移除旧数据
    if (!userData.meshOptimizer) {
        return;
    }
    const optimizer = userData.meshOptimizer;
    const options = optimizer.simplifyOptions;
    userData.meshSimplify = {
        enable: optimizer.enable,
        targetRatio: options?.targetRatio || 1,
    };
    delete userData.meshOptimizer;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2x0Zi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9hc3NldC1oYW5kbGVyL2Fzc2V0cy9nbHRmLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQTA1QkEsZ0VBZUM7QUFFRCw0REFNQztBQUtELDhEQWdCQztBQXQ4QkQsOENBQXdFO0FBQ3hFLG1DQUF3QztBQUN4Qyw2Q0FBK0I7QUFDL0IsMkNBQTZCO0FBQzdCLGtEQUF3QjtBQUN4Qiw4Q0FBc0I7QUFFdEIsc0RBQTJFO0FBQzNFLDhDQUErQztBQUMvQywwREFBMEQ7QUFTMUQsaURBQW1FO0FBQ25FLDJCQUF1RDtBQUV2RCw2RUFBdUU7QUFDdkUsaUVBQWdFO0FBQ2hFLGtFQUE0RTtBQUM1RSwrQkFBaUQ7QUFFakQsb0NBQTZDO0FBQzdDLHNEQUFnRTtBQUdoRSx5Q0FBa0U7QUFFbEUsZ0VBQTZDO0FBQzdDLHNFQUE2QztBQUc3QyxNQUFNLE1BQU0sR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLENBQUM7QUFFakMsd0JBQXdCO0FBQ3hCLHlCQUF5QjtBQUN6QixNQUFNO0FBQ04sdUdBQXVHO0FBQ3ZHLDhDQUE4QztBQUM5Qyw2Q0FBNkM7QUFFaEMsUUFBQSxXQUFXLEdBQXFCO0lBQ3pDLGdDQUFnQztJQUNoQyxJQUFJLEVBQUUsTUFBTTtJQUVaLFFBQVEsRUFBRTtRQUNOLG1CQUFtQjtRQUNuQixPQUFPLEVBQUUsUUFBUTtRQUNqQixXQUFXLEVBQUUsQ0FBQztRQUVkOzs7Ozs7O1dBT0c7UUFDSCxLQUFLLENBQUMsTUFBTSxDQUFDLEtBQVk7WUFDckIsTUFBTSxZQUFZLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDMUIsT0FBTyxNQUFNLGVBQWUsQ0FBQyxLQUFLLEVBQUUsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ3RELENBQUM7UUFDRCxLQUFLLENBQUMsb0JBQW9CLENBQUMsS0FBWTtZQUNuQyxNQUFNLGtDQUFpQixDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUMxQyxDQUFDO0tBQ0o7Q0FDSixDQUFDO0FBQ0Ysa0JBQWUsbUJBQVcsQ0FBQztBQUUzQixLQUFLLFVBQVUsWUFBWSxDQUFDLEtBQVk7SUFDcEMseUNBQXlDO0lBQ3pDLG1FQUFtRTtJQUNuRSx5QkFBeUI7SUFDekIsMkRBQTJEO0lBQzNELHlCQUF5QjtJQUN6QixzQ0FBc0M7SUFDdEMsNkJBQTZCO0lBQzdCLGtDQUFrQztJQUNsQywyRUFBMkU7SUFDM0UsbURBQW1EO0lBQ25ELGFBQWE7SUFDYixRQUFRO0lBQ1IsTUFBTSxXQUFXLEdBQWlCO1FBQzlCLFVBQVUsRUFBRSxFQUFFO1FBQ2QsaUJBQWlCLEVBQUUsS0FBSztRQUN4QixtQkFBbUIsRUFBRSxJQUFJO1FBQ3pCLGNBQWMsRUFBRSxLQUFLO1FBQ3JCLHNCQUFzQixFQUFFLEtBQUs7UUFDN0IsYUFBYSxFQUFFO1lBQ1gsTUFBTSxFQUFFLEtBQUs7WUFDYixTQUFTLEVBQUUsVUFBVTtZQUNyQixlQUFlLEVBQUUsSUFBQSx3Q0FBeUIsR0FBRTtTQUMvQztRQUNELElBQUksRUFBRTtZQUNGLE1BQU0sRUFBRSxLQUFLO1lBQ2IsYUFBYSxFQUFFLEtBQUs7WUFDcEIsT0FBTyxFQUFFLEVBQUU7U0FDZDtLQUNKLENBQUM7SUFDRixvREFBb0Q7SUFDcEQsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRLEdBQUcsTUFBTSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsRUFBRSxXQUFXLENBQUMsQ0FBQztBQUNoRixDQUFDO0FBRUQsS0FBSyxVQUFVLGVBQWUsQ0FBQyxLQUFZLEVBQUUsYUFBcUI7SUFDOUQsdUJBQXVCO0lBQ3ZCLGtDQUFpQixDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsQ0FBQztJQUNoQyxNQUFNLGFBQWEsR0FBRyxNQUFNLGtDQUFpQixDQUFDLFdBQVcsQ0FBQyxLQUFLLEVBQUUsYUFBYSxFQUFFLElBQUksQ0FBQyxDQUFDO0lBRXRGLE1BQU0sVUFBVSxDQUFDLEtBQUssRUFBRSxhQUFhLENBQUMsQ0FBQztJQUV2QyxNQUFNLFFBQVEsR0FBRyxLQUFLLENBQUMsUUFBd0IsQ0FBQztJQUVoRCxNQUFNLGVBQWUsR0FBRyxJQUFJLHFDQUFzQixDQUFDLFFBQVEsQ0FBQyxXQUFXLENBQUMsQ0FBQztJQUV6RSxjQUFjO0lBQ2QsTUFBTSxTQUFTLEdBQUcsTUFBTSxZQUFZLENBQUMsS0FBSyxFQUFFLGFBQWEsQ0FBQyxDQUFDO0lBQzNELGVBQWUsQ0FBQyxHQUFHLENBQUMsUUFBUSxFQUFFLFNBQVMsQ0FBQyxDQUFDO0lBRXpDLGdCQUFnQjtJQUNoQixNQUFNLHNCQUFzQixDQUFDLEtBQUssRUFBRSxhQUFhLEVBQUUsSUFBSSxDQUFDLENBQUM7SUFFekQsY0FBYztJQUNkLE1BQU0sRUFBRSx1QkFBdUIsRUFBRSxHQUFHLFFBQVEsQ0FBQztJQUM3QyxJQUFJLHVCQUF1QixFQUFFLENBQUM7UUFDMUIsS0FBSyxNQUFNLGdCQUFnQixJQUFJLHVCQUF1QixFQUFFLENBQUM7WUFDckQsS0FBSyxNQUFNLEtBQUssSUFBSSxnQkFBZ0IsQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDMUMsTUFBTSxFQUFFLFVBQVUsRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLEVBQUUsRUFBRSxHQUFHLEVBQUUsR0FBRyxNQUFNLEVBQUUsR0FBRyxLQUFLLENBQUM7Z0JBQzdELE1BQU0sUUFBUSxHQUFHLE1BQU0sS0FBSyxDQUFDLGNBQWMsQ0FBQyxHQUFHLElBQUksWUFBWSxFQUFFLGdCQUFnQixFQUFFO29CQUMvRSxFQUFFLEVBQUUsVUFBVTtpQkFDakIsQ0FBQyxDQUFDO2dCQUNILEtBQUssQ0FBQyxVQUFVLEdBQUcsUUFBUSxDQUFDLEdBQUcsQ0FBQztnQkFDaEMsTUFBTSxnQkFBZ0IsR0FBRyxRQUFRLENBQUMsUUFBc0MsQ0FBQztnQkFDekUsZ0JBQWdCLENBQUMsU0FBUyxHQUFHLHVCQUF1QixDQUFDLE9BQU8sQ0FBQyxnQkFBZ0IsQ0FBQyxDQUFDO2dCQUMvRSxNQUFNLENBQUMsTUFBTSxDQUFDLGdCQUFnQixFQUFFLE1BQU0sQ0FBQyxDQUFDO2dCQUN4QyxnQkFBZ0IsQ0FBQyxNQUFNLEdBQUcsR0FBRyxJQUFJLGdCQUFnQixDQUFDLEdBQUcsQ0FBQztnQkFDdEQsZ0JBQWdCLENBQUMsSUFBSSxHQUFHO29CQUNwQixJQUFJO29CQUNKLEVBQUU7aUJBQ0wsQ0FBQztZQUNOLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztJQUVELGNBQWM7SUFDZCxNQUFNLFNBQVMsR0FBRyxNQUFNLFdBQVcsQ0FBQyxLQUFLLEVBQUUsYUFBYSxDQUFDLENBQUM7SUFDMUQsZUFBZSxDQUFDLEdBQUcsQ0FBQyxXQUFXLEVBQUUsU0FBUyxDQUFDLENBQUM7SUFFNUMsY0FBYztJQUNkLE1BQU0sWUFBWSxDQUFDLEtBQUssRUFBRSxhQUFhLENBQUMsQ0FBQztJQUV6QyxjQUFjO0lBQ2QsTUFBTSxZQUFZLEdBQUcsTUFBTSxjQUFjLENBQUMsS0FBSyxFQUFFLGFBQWEsQ0FBQyxDQUFDO0lBQ2hFLGVBQWUsQ0FBQyxHQUFHLENBQUMsVUFBVSxFQUFFLFlBQVksQ0FBQyxDQUFDO0lBRTlDLGNBQWM7SUFDZCxNQUFNLGFBQWEsR0FBRyxNQUFNLGVBQWUsQ0FBQyxLQUFLLEVBQUUsYUFBYSxFQUFFLGVBQWUsQ0FBQyxDQUFDO0lBQ25GLGVBQWUsQ0FBQyxHQUFHLENBQUMsV0FBVyxFQUFFLGFBQWEsQ0FBQyxDQUFDO0lBRWhELGNBQWM7SUFDZCxNQUFNLFVBQVUsR0FBRyxNQUFNLFlBQVksQ0FBQyxLQUFLLEVBQUUsYUFBYSxDQUFDLENBQUM7SUFDNUQsZUFBZSxDQUFDLEdBQUcsQ0FBQyxRQUFRLEVBQUUsVUFBVSxDQUFDLENBQUM7SUFFMUMsNkJBQTZCO0lBQzdCLElBQUksVUFBVSxDQUFDLE1BQU0sSUFBSSxDQUFDLENBQUMsUUFBUSxDQUFDLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsT0FBTyxJQUFJLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQztRQUNuRyxNQUFNLFNBQVMsR0FBRyxlQUFVLENBQUMsY0FBYyxDQUFDLFVBQVUsQ0FBQyxhQUFhLENBQUMsSUFBSSxDQUFDLEtBQUssSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDO1FBQ3ZGLElBQUksU0FBUyxFQUFFLENBQUM7WUFDWixTQUFTO1lBQ1QsTUFBTSxTQUFTLEdBQUcsYUFBYSxDQUFDLFdBQVcsQ0FBQyxTQUFTLENBQUMsUUFBUSxDQUFDLFNBQVMsSUFBSSxDQUFDLEVBQUUsZUFBZSxDQUFDLENBQUM7WUFDaEcsTUFBTSxpQkFBaUIsR0FBRyxNQUFNLFFBQVEsQ0FBQyxRQUFRLEVBQUUsU0FBUyxFQUFFLGFBQWEsQ0FBQyxDQUFDO1lBQzdFLE1BQU0sT0FBTyxHQUFHLGlCQUFpQixDQUFDLE1BQU0sR0FBRyxDQUFDLENBQUM7WUFDN0MsUUFBUSxDQUFDLElBQUksR0FBRztnQkFDWixNQUFNLEVBQUUsT0FBTztnQkFDZixhQUFhLEVBQUUsT0FBTztnQkFDdEIsT0FBTyxFQUFFLE9BQU8sQ0FBQyxDQUFDLENBQUMsaUJBQWlCLENBQUMsQ0FBQyxDQUFDLE1BQU0seUJBQXlCLEVBQUU7YUFDM0UsQ0FBQztRQUNOLENBQUM7SUFDTCxDQUFDO0lBRUQsSUFBSSxRQUFRLENBQUMsYUFBYSxJQUFJLENBQUMsYUFBYSxDQUFDLEtBQUssQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFLENBQUMsSUFBSSxLQUFLLElBQUksQ0FBQyxFQUFFLENBQUM7UUFDMUUsT0FBTyxDQUFDLEtBQUssQ0FBQyxxQ0FBcUMsQ0FBQyxDQUFDO1FBQ3JELE9BQU8sS0FBSyxDQUFDO0lBQ2pCLENBQUM7SUFDRCxrQkFBa0I7SUFDbEIsUUFBUSxDQUFDLFdBQVcsR0FBRyxlQUFlLENBQUMsU0FBUyxFQUFFLENBQUM7SUFFbkQsT0FBTyxJQUFJLENBQUM7QUFDaEIsQ0FBQztBQUVELEtBQUssVUFBVSxVQUFVLENBQUMsS0FBWSxFQUFFLGFBQTRCO0lBQ2hFLE1BQU0sSUFBSSxHQUFHLEtBQUssQ0FBQyxRQUF3QixDQUFDO0lBRTVDLE1BQU0sVUFBVSxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDO0lBQzdDLElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztRQUNkLElBQUksQ0FBQyxVQUFVLEdBQUcsRUFBRSxDQUFDO0lBQ3pCLENBQUM7U0FBTSxDQUFDO1FBQ0osTUFBTSxhQUFhLEdBQUcsSUFBSSxDQUFDLFVBQVUsQ0FBQztRQUN0QyxNQUFNLFVBQVUsR0FBRyxVQUFVLENBQUMsR0FBRyxDQUFDLENBQUMsU0FBYyxFQUFFLEtBQVUsRUFBRSxFQUFFO1lBQzdELE1BQU0sU0FBUyxHQUFjLEVBQUUsQ0FBQztZQUNoQyxJQUFJLFNBQVMsQ0FBQyxJQUFJLEVBQUUsQ0FBQztnQkFDakIsK0RBQStEO2dCQUMvRCxTQUFTLENBQUMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxJQUFJLENBQUM7Z0JBQ2hDLElBQUksYUFBYSxFQUFFLENBQUM7b0JBQ2hCLE1BQU0sWUFBWSxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUMsQ0FBQyxLQUFLLEVBQUUsRUFBRSxDQUFDLEtBQUssQ0FBQyxLQUFLLElBQUksS0FBSyxDQUFDLElBQUksSUFBSSxLQUFLLENBQUMsSUFBSSxLQUFLLFNBQVMsQ0FBQyxJQUFJLENBQUMsQ0FBQztvQkFDL0csSUFBSSxZQUFZLEVBQUUsQ0FBQzt3QkFDZixTQUFTLENBQUMsS0FBSyxHQUFHLFlBQVksQ0FBQyxLQUFLLENBQUM7b0JBQ3pDLENBQUM7Z0JBQ0wsQ0FBQztZQUNMLENBQUM7aUJBQU0sSUFDSCxhQUFhO2dCQUNiLFVBQVUsQ0FBQyxNQUFNLEtBQUssYUFBYSxDQUFDLE1BQU07Z0JBQzFDLENBQUMsYUFBYSxDQUFDLEtBQUssQ0FBQyxDQUFDLElBQUk7Z0JBQzFCLGFBQWEsQ0FBQyxLQUFLLENBQUMsQ0FBQyxLQUFLLEVBQzVCLENBQUM7Z0JBQ0MsNkZBQTZGO2dCQUM3Riw4Q0FBOEM7Z0JBQzlDLFNBQVMsQ0FBQyxLQUFLLEdBQUcsYUFBYSxDQUFDLEtBQUssQ0FBQyxDQUFDLEtBQUssQ0FBQztZQUNqRCxDQUFDO1lBQ0QsT0FBTyxTQUFTLENBQUM7UUFDckIsQ0FBQyxDQUFDLENBQUM7UUFDSCxJQUFJLENBQUMsVUFBVSxHQUFHLFVBQVUsQ0FBQztJQUNqQyxDQUFDO0lBRUQsTUFBTSxjQUFjLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUM7SUFDckQsSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO1FBQ2xCLE9BQU8sSUFBSSxDQUFDLHVCQUF1QixDQUFDO0lBQ3hDLENBQUM7U0FBTSxDQUFDO1FBQ0osa0JBQWtCO1FBQ2xCLE1BQU0sMEJBQTBCLEdBQUcsSUFBSSxDQUFDLHVCQUF1QixJQUFJLEVBQUUsQ0FBQztRQUN0RSxNQUFNLFVBQVUsR0FBRyx1QkFBdUIsQ0FBQyxLQUFLLENBQUMsUUFBUSxFQUFFLGNBQWMsRUFBRSxZQUFZLEVBQUUsRUFBRSxDQUFDLENBQUM7UUFDN0YsTUFBTSwwQkFBMEIsR0FBRyxjQUFjLENBQUMsR0FBRyxDQUFDLENBQUMsYUFBa0IsRUFBRSxjQUFtQixFQUFFLEVBQUU7WUFDOUYsTUFBTSxRQUFRLEdBQUcsYUFBYSxDQUFDLG9CQUFvQixDQUFDLGNBQWMsQ0FBQyxDQUFDO1lBQ3BFLE1BQU0sU0FBUyxHQUFHLGFBQWEsQ0FBQyxJQUFJLElBQUksVUFBVSxDQUFDLGNBQWMsQ0FBQyxDQUFDO1lBQ25FLElBQUksZ0JBQWdCLEdBQUcsU0FBUyxDQUFDO1lBQ2pDLElBQUksY0FBYyxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztnQkFDOUIsTUFBTSxhQUFhLEdBQUcsSUFBSSxDQUFDLFFBQVEsQ0FBQyxLQUFLLENBQUMsUUFBUSxFQUFFLElBQUksQ0FBQyxPQUFPLENBQUMsS0FBSyxDQUFDLFFBQVEsQ0FBQyxDQUFDLENBQUM7Z0JBQ2xGLE1BQU0sS0FBSyxHQUFHLGFBQWEsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7Z0JBQ3ZDLElBQUksS0FBSyxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztvQkFDbkIsZ0JBQWdCLEdBQUcsS0FBSyxDQUFDLEtBQUssQ0FBQyxNQUFNLEdBQUcsQ0FBQyxDQUFDLENBQUM7Z0JBQy9DLENBQUM7WUFDTCxDQUFDO1lBQ0QsTUFBTSxnQkFBZ0IsR0FBMkI7Z0JBQzdDLElBQUksRUFBRSxTQUFTO2dCQUNmLFFBQVE7Z0JBQ1IsR0FBRyxFQUFFLEVBQUU7Z0JBQ1AsTUFBTSxFQUFFO29CQUNKO3dCQUNJLElBQUksRUFBRSxnQkFBZ0I7d0JBQ3RCLElBQUksRUFBRSxDQUFDO3dCQUNQLEVBQUUsRUFBRSxRQUFRO3dCQUNaLFFBQVEsRUFBRSxrQkFBYSxDQUFDLFFBQVEsQ0FBQyxJQUFJO3FCQUN4QztpQkFDSjthQUNKLENBQUM7WUFDRixJQUFJLG1CQUFtQixHQUFHLDBCQUEwQixDQUFDLElBQUksQ0FDckQsQ0FBQyxnQkFBZ0IsRUFBRSxFQUFFLENBQUMsZ0JBQWdCLENBQUMsSUFBSSxLQUFLLGdCQUFnQixDQUFDLElBQUksQ0FDeEUsQ0FBQztZQUNGLElBQUksQ0FBQyxtQkFBbUIsSUFBSSwwQkFBMEIsQ0FBQyxNQUFNLEtBQUssYUFBYSxDQUFDLE1BQU0sRUFBRSxDQUFDO2dCQUNyRixtQkFBbUIsR0FBRywwQkFBMEIsQ0FBQyxjQUFjLENBQUMsQ0FBQztZQUNyRSxDQUFDO1lBQ0QsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO2dCQUN0QixnQkFBZ0IsQ0FBQyxHQUFHLEdBQUcsbUJBQW1CLENBQUMsR0FBRyxDQUFDO2dCQUMvQyxNQUFNLFNBQVMsR0FBRyxDQUFDLE9BQWUsRUFBRSxFQUFFO29CQUNsQyxJQUFJLE9BQU8sS0FBSyxtQkFBb0IsQ0FBQyxRQUFRLEVBQUUsQ0FBQzt3QkFDNUMsZ0JBQWdCO3dCQUNoQixPQUFPLFFBQVEsQ0FBQztvQkFDcEIsQ0FBQzt5QkFBTSxDQUFDO3dCQUNKLHlDQUF5Qzt3QkFDekMsT0FBTyxJQUFJLENBQUMsR0FBRyxDQUFDLE9BQU8sRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFDdkMsQ0FBQztnQkFDTCxDQUFDLENBQUM7Z0JBQ0YsZ0JBQWdCLENBQUMsTUFBTSxHQUFHLG1CQUFtQixDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQyxLQUFLLEVBQXVDLEVBQUU7b0JBQ3BHLDZDQUE2QztvQkFDN0MsdUVBQXVFO29CQUN2RSxPQUFPO3dCQUNILEdBQUcsS0FBSzt3QkFDUixJQUFJLEVBQUUsU0FBUyxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUM7d0JBQzNCLEVBQUUsRUFBRSxTQUFTLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQzt3QkFDdkIsUUFBUSxFQUFFLEtBQUssQ0FBQyxRQUFRLElBQUksa0JBQWEsQ0FBQyxRQUFRLENBQUMsSUFBSTtxQkFDMUQsQ0FBQztnQkFDTixDQUFDLENBQUMsQ0FBQztZQUNQLENBQUM7WUFDRCxPQUFPLGdCQUFnQixDQUFDO1FBQzVCLENBQUMsQ0FBQyxDQUFDO1FBQ0gsSUFBSSxDQUFDLHVCQUF1QixHQUFHLDBCQUEwQixDQUFDO0lBQzlELENBQUM7QUFDTCxDQUFDO0FBRUQsS0FBSyxVQUFVLFlBQVksQ0FBQyxLQUFZLEVBQUUsYUFBNEI7SUFDbEUsTUFBTSxVQUFVLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxNQUFNLENBQUM7SUFDN0MsSUFBSSxVQUFVLEtBQUssU0FBUyxFQUFFLENBQUM7UUFDM0IsT0FBTyxFQUFFLENBQUM7SUFDZCxDQUFDO0lBQ0QsTUFBTSxVQUFVLEdBQUcsdUJBQXVCLENBQUMsS0FBSyxDQUFDLFFBQVEsRUFBRSxVQUFVLEVBQUUsUUFBUSxFQUFFLE9BQU8sQ0FBQyxDQUFDO0lBQzFGLE1BQU0sU0FBUyxHQUFHLEVBQUUsQ0FBQztJQUNyQixLQUFLLElBQUksS0FBSyxHQUFHLENBQUMsRUFBRSxLQUFLLEdBQUcsVUFBVSxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO1FBQ3JELE1BQU0sUUFBUSxHQUFHLFVBQVUsQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUNuQyxNQUFNLFFBQVEsR0FBRyxNQUFNLEtBQUssQ0FBQyxjQUFjLENBQUMsVUFBVSxDQUFDLEtBQUssQ0FBQyxFQUFFLFdBQVcsQ0FBQyxDQUFDO1FBQzVFLFFBQVEsQ0FBQyxRQUFRLENBQUMsU0FBUyxHQUFHLEtBQUssQ0FBQztRQUNwQyxTQUFTLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsQ0FBQztJQUNsQyxDQUFDO0lBQ0QsZ0JBQWdCO0lBQ2hCLE1BQU0sUUFBUSxHQUFHLEtBQUssQ0FBQyxRQUF3QixDQUFDO0lBQ2hELElBQUksUUFBUSxDQUFDLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsYUFBYSxJQUFJLFFBQVEsQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7UUFDeEUsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLEVBQUUsS0FBSyxHQUFHLFVBQVUsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUUsQ0FBQztZQUNyRCxNQUFNLFVBQVUsR0FBRyxRQUFRLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQztZQUN6QyxlQUFlO1lBQ2YsS0FBSyxJQUFJLFFBQVEsR0FBRyxDQUFDLEVBQUUsUUFBUSxHQUFHLFVBQVUsQ0FBQyxNQUFNLEVBQUUsUUFBUSxFQUFFLEVBQUUsQ0FBQztnQkFDOUQsZUFBZTtnQkFDZixNQUFNLGVBQWUsR0FBRyxVQUFVLENBQUMsS0FBSyxDQUFDLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsQ0FBQyxHQUFHLE1BQU0sUUFBUSxPQUFPLENBQUM7Z0JBQ3BGLE1BQU0sV0FBVyxHQUFHLE1BQU0sS0FBSyxDQUFDLGNBQWMsQ0FBQyxlQUFlLEVBQUUsV0FBVyxDQUFDLENBQUM7Z0JBQzdFLG1CQUFtQjtnQkFDbkIsV0FBVyxDQUFDLFFBQVEsQ0FBQyxTQUFTLEdBQUcsS0FBSyxDQUFDO2dCQUN2QyxXQUFXLENBQUMsUUFBUSxDQUFDLFFBQVEsR0FBRyxRQUFRLENBQUM7Z0JBQ3pDLFdBQVcsQ0FBQyxRQUFRLENBQUMsVUFBVSxHQUFHO29CQUM5QixTQUFTLEVBQUUsVUFBVSxDQUFDLFFBQVEsQ0FBQyxDQUFDLFNBQVM7aUJBQzVDLENBQUM7Z0JBQ0YsU0FBUyxDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDckMsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBQ0QsT0FBTyxTQUFTLENBQUM7QUFDckIsQ0FBQztBQUVELEtBQUssVUFBVSxXQUFXLENBQUMsS0FBWSxFQUFFLGFBQTRCO0lBQ2pFLE1BQU0sU0FBUyxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDO0lBQzNDLElBQUksU0FBUyxLQUFLLFNBQVMsRUFBRSxDQUFDO1FBQzFCLE9BQU8sRUFBRSxDQUFDO0lBQ2QsQ0FBQztJQUNELE1BQU0sVUFBVSxHQUFHLHVCQUF1QixDQUFDLEtBQUssQ0FBQyxRQUFRLEVBQUUsU0FBUyxFQUFFLFdBQVcsRUFBRSxXQUFXLENBQUMsQ0FBQztJQUNoRyxNQUFNLFNBQVMsR0FBRyxJQUFJLEtBQUssQ0FBQyxTQUFTLENBQUMsTUFBTSxDQUFDLENBQUM7SUFDOUMsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLEVBQUUsS0FBSyxHQUFHLFNBQVMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUUsQ0FBQztRQUNwRCxNQUFNLFFBQVEsR0FBRyxTQUFTLENBQUMsS0FBSyxDQUFDLENBQUM7UUFDbEMsTUFBTSxRQUFRLEdBQUcsTUFBTSxLQUFLLENBQUMsY0FBYyxDQUFDLFVBQVUsQ0FBQyxLQUFLLENBQUMsRUFBRSxlQUFlLENBQUMsQ0FBQztRQUNoRixRQUFRLENBQUMsUUFBUSxDQUFDLFNBQVMsR0FBRyxLQUFLLENBQUM7UUFDcEMsU0FBUyxDQUFDLEtBQUssQ0FBQyxHQUFHLFFBQVEsQ0FBQyxJQUFJLENBQUM7SUFDckMsQ0FBQztJQUNELE9BQU8sU0FBUyxDQUFDO0FBQ3JCLENBQUM7QUFFRCxLQUFLLFVBQVUsWUFBWSxDQUFDLEtBQVksRUFBRSxhQUE0QjtJQUNsRSxNQUFNLFVBQVUsR0FBRyxhQUFhLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQztJQUM3QyxJQUFJLFVBQVUsS0FBSyxTQUFTLEVBQUUsQ0FBQztRQUMzQixPQUFPO0lBQ1gsQ0FBQztJQUVELE1BQU0sUUFBUSxHQUFHLEtBQUssQ0FBQyxRQUF3QixDQUFDO0lBRWhELE1BQU0sa0JBQWtCLEdBQ3BCLHdIQUF3SCxDQUFDO0lBRTdILE1BQU0sb0JBQW9CLEdBQUcsR0FBRyxFQUFFO1FBQzlCLE1BQU0sU0FBUyxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDLFNBQVMsQ0FBQztRQUNyRCxPQUFPLFNBQVMsRUFBRSxRQUFRLENBQUMsVUFBVSxDQUFDLENBQUM7SUFDM0MsQ0FBQyxDQUFDO0lBRUYsTUFBTSwrQkFBK0IsR0FBRyxDQUFDLEdBQVcsRUFBRSxFQUFFO1FBQ3BELE9BQU8sb0JBQW9CLEVBQUUsSUFBSSxHQUFHLEtBQUssa0JBQWtCLENBQUM7SUFDaEUsQ0FBQyxDQUFDO0lBRUYsTUFBTSx1QkFBdUIsR0FBRyxHQUFHLEVBQUU7UUFDakMsTUFBTSxTQUFTLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsU0FBUyxDQUFDO1FBQ3JELE9BQU8sU0FBUyxFQUFFLFFBQVEsQ0FBQyxlQUFlLENBQUMsQ0FBQztJQUNoRCxDQUFDLENBQUM7SUFFRixNQUFNLDRCQUE0QixHQUFHLENBQUMsR0FBVyxFQUFFLEVBQUU7UUFDakQsT0FBTyx1QkFBdUIsRUFBRSxJQUFJLEdBQUcsS0FBSyxrQkFBa0IsQ0FBQztJQUNuRSxDQUFDLENBQUM7SUFFRixNQUFNLFVBQVUsR0FBRyx1QkFBdUIsQ0FBQyxLQUFLLENBQUMsUUFBUSxFQUFFLFVBQVUsRUFBRSxRQUFRLEVBQUUsUUFBUSxDQUFDLENBQUM7SUFDM0YsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLEVBQUUsS0FBSyxHQUFHLFVBQVUsQ0FBQyxNQUFNLEVBQUUsRUFBRSxLQUFLLEVBQUUsQ0FBQztRQUNyRCxNQUFNLFNBQVMsR0FBRyxVQUFVLENBQUMsS0FBSyxDQUFDLENBQUM7UUFDcEMsTUFBTSxTQUFTLEdBQUcsUUFBUSxDQUFDLFVBQVUsQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUM3QyxNQUFNLFNBQVMsR0FBRyxTQUFTLENBQUMsR0FBRyxDQUFDO1FBRWhDLElBQUksZUFBZSxHQUFHLEtBQUssQ0FBQztRQUM1QixpRkFBaUY7UUFDakYsMkRBQTJEO1FBQzNELElBQUksU0FBNkIsQ0FBQztRQUVsQywyQ0FBMkM7UUFDM0MsZ0RBQWdEO1FBQ2hELGlHQUFpRztRQUNqRyxrRkFBa0Y7UUFDbEYsSUFBSSxTQUFTLElBQUksQ0FBQywrQkFBK0IsQ0FBQyxTQUFTLENBQUMsSUFBSSw0QkFBNEIsQ0FBQyxTQUFTLENBQUMsQ0FBQyxFQUFFLENBQUM7WUFDdkcsc0RBQXNEO1lBQ3RELGdHQUFnRztZQUNoRyx1RkFBdUY7WUFDdkYsMkJBQTJCO1lBQzNCLGVBQWUsR0FBRyxJQUFJLENBQUM7UUFDM0IsQ0FBQzthQUFNLElBQUksU0FBUyxJQUFJLENBQUMsU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ3JELGdFQUFnRTtZQUNoRSxNQUFNLFlBQVksR0FBRyxhQUFhLENBQUMsSUFBSSxDQUFDO1lBQ3hDLE1BQU0sT0FBTyxHQUFHLGFBQUcsQ0FBQyxhQUFhLENBQUMsWUFBWSxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDM0QsSUFBSSxDQUFDO2dCQUNELElBQUksYUFBYSxHQUFHLElBQUksZUFBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO2dCQUN2QyxhQUFhLEdBQUcsYUFBYSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsQ0FBQztnQkFDbEQsSUFBQSwwQ0FBOEIsRUFBQyxhQUFhLENBQUMsQ0FBQztnQkFDOUMsSUFBSSxhQUFhLENBQUMsTUFBTSxFQUFFLEtBQUssTUFBTSxFQUFFLENBQUM7b0JBQ3BDLFNBQVMsR0FBRyxhQUFHLENBQUMsYUFBYSxDQUFDLGFBQWEsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxDQUFDO29CQUN4RCxlQUFlLEdBQUcsSUFBSSxDQUFDO2dCQUMzQixDQUFDO1lBQ0wsQ0FBQztZQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUM7UUFDZixDQUFDO1FBRUQsSUFBSSxRQUFRLEdBQUcsRUFBRSxDQUFDO1FBQ2xCLElBQUksZUFBZSxFQUFFLENBQUM7WUFDbEIsTUFBTSxXQUFXLEdBQUcsS0FBSyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDO1lBQ2xELE1BQU0saUJBQWlCLEdBQUcsTUFBTSxJQUFBLDhDQUFvQixFQUNoRCxTQUFTLENBQUMsSUFBSSxFQUNkLFNBQVMsRUFDVCxJQUFJLENBQUMsT0FBTyxDQUFDLEtBQUssQ0FBQyxNQUFNLENBQUMsRUFDMUIsU0FBUyxDQUFDLE1BQU0sRUFDaEIsV0FBVyxDQUNkLENBQUM7WUFDRixJQUFJLGlCQUFpQixFQUFFLENBQUM7Z0JBQ3BCLE1BQU0sS0FBSyxHQUFHLElBQUEsbUJBQVEsRUFBQyxpQkFBaUIsQ0FBQyxDQUFDO2dCQUMxQyxJQUFJLEtBQUssRUFBRSxDQUFDO29CQUNSLDZCQUE2QjtvQkFDN0IsU0FBUyxDQUFDLEdBQUcsR0FBRyxLQUFLLENBQUM7Z0JBQzFCLENBQUM7cUJBQU0sQ0FBQztvQkFDSixnQ0FBZ0M7b0JBQ2hDLDZFQUE2RTtvQkFDN0Usb0ZBQW9GO29CQUNwRixpR0FBaUc7b0JBQ2pHLDJEQUEyRDtvQkFDM0QsbURBQW1EO29CQUNuRCxNQUFNLGtCQUFrQixHQUFHLElBQUEsZUFBUSxFQUFDLHNCQUFXLENBQUMsSUFBSSxDQUFDLFFBQVEsRUFBRSxpQkFBaUIsQ0FBQyxDQUFDO29CQUNsRixJQUFJLENBQUMsSUFBQSxpQkFBVSxFQUFDLGtCQUFrQixDQUFDLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxVQUFVLENBQUMsS0FBSyxVQUFHLEVBQUUsQ0FBQyxFQUFFLENBQUM7d0JBQ2hGLFFBQVEsR0FBRyxpQkFBaUIsQ0FBQztvQkFDakMsQ0FBQzt5QkFBTSxDQUFDO3dCQUNKLE9BQU8sQ0FBQyxJQUFJLENBQ1IsaUJBQWlCLEtBQUssQ0FBQyxNQUFNLEdBQUc7NEJBQ2hDLGFBQWEsU0FBUyxDQUFDLElBQUksbUJBQW1CLGlCQUFpQixHQUFHOzRCQUNsRSw2Q0FBNkM7NEJBQzdDLGtEQUFrRCxDQUNyRCxDQUFDO29CQUNOLENBQUM7Z0JBQ0wsQ0FBQztZQUNMLENBQUM7UUFDTCxDQUFDO1FBRUQsSUFBSSxDQUFDLFNBQVMsQ0FBQyxHQUFHLEVBQUUsQ0FBQztZQUNqQixNQUFNLFFBQVEsR0FBRyxNQUFNLEtBQUssQ0FBQyxjQUFjLENBQUMsVUFBVSxDQUFDLEtBQUssQ0FBQyxFQUFFLG9CQUFvQixDQUFDLENBQUM7WUFDckYsUUFBUSxDQUFDLFFBQVEsQ0FBQyxTQUFTLEdBQUcsS0FBSyxDQUFDO1lBQ3BDLFNBQVMsQ0FBQyxHQUFHLEdBQUcsUUFBUSxDQUFDLElBQUksQ0FBQztZQUM5QixJQUFJLFFBQVEsRUFBRSxDQUFDO2dCQUNYLFFBQVEsQ0FBQyxZQUFZLEVBQXlCLENBQUMsUUFBUSxHQUFHLFFBQVEsQ0FBQztZQUN2RSxDQUFDO2lCQUFNLENBQUM7Z0JBQ0osSUFBSSxTQUFTLENBQUMsR0FBRyxLQUFLLGtCQUFrQixFQUFFLENBQUM7b0JBQ3ZDLGFBQWEsQ0FBQyxrQkFBa0IsQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUM7Z0JBQ2pELENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7QUFDTCxDQUFDO0FBRUQsS0FBSyxVQUFVLGNBQWMsQ0FBQyxLQUFZLEVBQUUsYUFBNEI7SUFDcEUsTUFBTSxZQUFZLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUM7SUFDakQsSUFBSSxZQUFZLEtBQUssU0FBUyxFQUFFLENBQUM7UUFDN0IsT0FBTyxFQUFFLENBQUM7SUFDZCxDQUFDO0lBQ0QsTUFBTSxVQUFVLEdBQUcsdUJBQXVCLENBQUMsS0FBSyxDQUFDLFFBQVEsRUFBRSxZQUFZLEVBQUUsVUFBVSxFQUFFLFVBQVUsQ0FBQyxDQUFDO0lBQ2pHLE1BQU0sWUFBWSxHQUFHLElBQUksS0FBSyxDQUFDLFlBQVksQ0FBQyxNQUFNLENBQUMsQ0FBQztJQUNwRCxLQUFLLElBQUksS0FBSyxHQUFHLENBQUMsRUFBRSxLQUFLLEdBQUcsWUFBWSxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO1FBQ3ZELE1BQU0sV0FBVyxHQUFHLFlBQVksQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUN4QyxNQUFNLElBQUksR0FBRyxVQUFVLENBQUMsS0FBSyxDQUFDLENBQUM7UUFDL0IsTUFBTSxRQUFRLEdBQUcsTUFBTSxLQUFLLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSxTQUFTLENBQUMsQ0FBQztRQUM3RCxNQUFNLHNCQUFzQixHQUFHLElBQUEseUNBQWlDLEdBQUUsQ0FBQztRQUNuRSx3REFBd0Q7UUFDeEQsYUFBYSxDQUFDLG9CQUFvQixDQUFDLFdBQVcsRUFBRSxzQkFBc0IsQ0FBQyxDQUFDO1FBQ3hFLE1BQU0sZUFBZSxHQUFHLFFBQVEsQ0FBQyxRQUFrQyxDQUFDO1FBQ3BFLFFBQVEsQ0FBQyxjQUFjLENBQUMsc0JBQXNCLENBQUMsQ0FBQztRQUNoRCxJQUFJLFdBQVcsQ0FBQyxNQUFNLEtBQUssU0FBUyxFQUFFLENBQUM7WUFDbkMsTUFBTSxTQUFTLEdBQUksS0FBSyxDQUFDLFFBQXlCLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQyxNQUFNLENBQUMsQ0FBQztZQUNsRixNQUFNLFFBQVEsR0FBRyxTQUFTLENBQUMsS0FBSyxJQUFJLFNBQVMsQ0FBQyxHQUFHLENBQUM7WUFDbEQsSUFBSSxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNaLE9BQU8sZUFBZSxDQUFDLHNCQUFzQixDQUFDO2dCQUM5QyxPQUFPLGVBQWUsQ0FBQyxNQUFNLENBQUM7WUFDbEMsQ0FBQztpQkFBTSxDQUFDO2dCQUNKLE1BQU0sTUFBTSxHQUFHLENBQUMsUUFBUSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsQ0FBQztnQkFDN0MsZUFBZSxDQUFDLE1BQU0sR0FBRyxNQUFNLENBQUM7Z0JBQ2hDLGVBQWUsQ0FBQyxzQkFBc0IsR0FBRyxRQUFRLENBQUM7Z0JBQ2xELElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztvQkFDVixNQUFNLFNBQVMsR0FBRyxJQUFBLG9CQUFTLEVBQUMsZUFBZSxDQUFDLHNCQUFzQixDQUFDLENBQUM7b0JBQ3BFLElBQUksQ0FBQyxTQUFTLEVBQUUsQ0FBQzt3QkFDYixNQUFNLElBQUksdUJBQWMsQ0FBQzs0QkFDckIsT0FBTyxFQUFFLEdBQUcsZUFBZSxDQUFDLHNCQUFzQiw0QkFBNEI7eUJBQ2pGLENBQUMsQ0FBQztvQkFDUCxDQUFDO29CQUNELFFBQVEsQ0FBQyxNQUFNLENBQUMsU0FBUyxDQUFDLENBQUM7Z0JBQy9CLENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztRQUNELFlBQVksQ0FBQyxLQUFLLENBQUMsR0FBRyxRQUFRLENBQUMsSUFBSSxDQUFDO0lBQ3hDLENBQUM7SUFDRCxPQUFPLFlBQVksQ0FBQztBQUN4QixDQUFDO0FBRUQsS0FBSyxVQUFVLGVBQWUsQ0FDMUIsS0FBWSxFQUNaLGFBQTRCLEVBQzVCLFdBQW1DO0lBRW5DLE1BQU0sYUFBYSxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDO0lBQ25ELElBQUksYUFBYSxLQUFLLFNBQVMsRUFBRSxDQUFDO1FBQzlCLE9BQU8sRUFBRSxDQUFDO0lBQ2QsQ0FBQztJQUNELE1BQU0sRUFBRSxhQUFhLEVBQUUsR0FBRyxLQUFLLENBQUMsUUFBd0IsQ0FBQztJQUN6RCxNQUFNLFVBQVUsR0FBRyx1QkFBdUIsQ0FBQyxLQUFLLENBQUMsUUFBUSxFQUFFLGFBQWEsRUFBRSxXQUFXLEVBQUUsYUFBYSxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLFdBQVcsQ0FBQyxDQUFDO0lBQzdILE1BQU0sYUFBYSxHQUFHLElBQUksS0FBSyxDQUFDLGFBQWEsQ0FBQyxNQUFNLENBQUMsQ0FBQztJQUN0RCxLQUFLLElBQUksS0FBSyxHQUFHLENBQUMsRUFBRSxLQUFLLEdBQUcsYUFBYSxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO1FBQ3hELDZDQUE2QztRQUM3QyxJQUFJLGFBQWEsRUFBRSxDQUFDO1lBQ2hCLGFBQWEsQ0FBQyxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUEsdUJBQVksRUFBQyxLQUFLLEVBQUUsV0FBVyxFQUFFLGFBQWEsRUFBRSxLQUFLLEVBQUUsVUFBVSxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUM7UUFDM0csQ0FBQzthQUFNLENBQUM7WUFDSixNQUFNLFFBQVEsR0FBRyxNQUFNLEtBQUssQ0FBQyxjQUFjLENBQUMsVUFBVSxDQUFDLEtBQUssQ0FBQyxFQUFFLGVBQWUsQ0FBQyxDQUFDO1lBQ2hGLFFBQVEsQ0FBQyxRQUFRLENBQUMsU0FBUyxHQUFHLEtBQUssQ0FBQztZQUNwQyxhQUFhLENBQUMsS0FBSyxDQUFDLEdBQUcsUUFBUSxDQUFDLElBQUksQ0FBQztRQUN6QyxDQUFDO0lBQ0wsQ0FBQztJQUNELE9BQU8sYUFBYSxDQUFDO0FBQ3pCLENBQUM7QUFFRCxLQUFLLFVBQVUsWUFBWSxDQUFDLEtBQVksRUFBRSxhQUE0QjtJQUNsRSxNQUFNLFVBQVUsR0FBRyxhQUFhLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQztJQUM3QyxJQUFJLFVBQVUsS0FBSyxTQUFTLEVBQUUsQ0FBQztRQUMzQixPQUFPLEVBQUUsQ0FBQztJQUNkLENBQUM7SUFDRCxJQUFJLEVBQUUsR0FBRyxFQUFFLENBQUM7SUFDWixJQUFJLEtBQUssQ0FBQyxZQUFZLEVBQUUsQ0FBQztRQUNyQixLQUFLLE1BQU0sR0FBRyxJQUFJLEtBQUssQ0FBQyxZQUFZLEVBQUUsQ0FBQztZQUNuQyxNQUFNLElBQUksR0FBRyxLQUFLLENBQUMsWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO1lBQ3JDLElBQUksSUFBSSxDQUFDLFFBQVEsS0FBSyxZQUFZLElBQUksSUFBSSxJQUFJLElBQUksRUFBRSxDQUFDO2dCQUNqRCxFQUFFLEdBQUcsR0FBRyxDQUFDO1lBQ2IsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBQ0QsTUFBTSxVQUFVLEdBQUcsdUJBQXVCLENBQUMsS0FBSyxDQUFDLFFBQVEsRUFBRSxVQUFVLEVBQUUsUUFBUSxFQUFFLFNBQVMsQ0FBQyxDQUFDO0lBQzVGLE1BQU0sVUFBVSxHQUFHLElBQUksS0FBSyxDQUFDLFVBQVUsQ0FBQyxNQUFNLENBQUMsQ0FBQztJQUNoRCxLQUFLLElBQUksS0FBSyxHQUFHLENBQUMsRUFBRSxLQUFLLEdBQUcsVUFBVSxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO1FBQ3JELE1BQU0sUUFBUSxHQUFHLE1BQU0sS0FBSyxDQUFDLGNBQWMsQ0FBQyxVQUFVLENBQUMsS0FBSyxDQUFDLEVBQUUsWUFBWSxFQUFFO1lBQ3pFLEVBQUU7U0FDTCxDQUFDLENBQUM7UUFDSCxRQUFRLENBQUMsUUFBUSxDQUFDLFNBQVMsR0FBRyxLQUFLLENBQUM7UUFDcEMsVUFBVSxDQUFDLEtBQUssQ0FBQyxHQUFHLFFBQVEsQ0FBQyxJQUFJLENBQUM7SUFDdEMsQ0FBQztJQUNELE9BQU8sVUFBVSxDQUFDO0FBQ3RCLENBQUM7QUFFRCxLQUFLLFVBQVUsc0JBQXNCLENBQUMsS0FBWSxFQUFFLGFBQTRCLEVBQUUsUUFBaUI7SUFDL0YsTUFBTSxjQUFjLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUM7SUFDckQsSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO1FBQ2xCLE9BQU87SUFDWCxDQUFDO0lBQ0QsTUFBTSxPQUFPLENBQUMsR0FBRyxDQUNiLGNBQWMsQ0FBQyxHQUFHLENBQUMsS0FBSyxFQUFFLENBQU0sRUFBRSxVQUFlLEVBQUUsRUFBRTtRQUNqRCxNQUFNLFNBQVMsR0FBRyxhQUFhLENBQUMsZUFBZSxDQUFDLFVBQVUsQ0FBQyxDQUFDO1FBQzVELGtCQUFrQjtRQUNsQix3Q0FBd0M7UUFDeEMsSUFBSTtRQUNKLE1BQU0sRUFBRSxJQUFJLEVBQUUsU0FBUyxFQUFFLEdBQUcsSUFBQSx1Q0FBbUIsRUFBQyxTQUFTLENBQUMsQ0FBQztRQUMzRCxNQUFNLFdBQVcsR0FBRyxJQUFBLG9EQUErQixFQUFDLFVBQVUsQ0FBQyxDQUFDO1FBRWhFLG1CQUFtQjtRQUNuQixNQUFNLEtBQUssQ0FBQyxhQUFhLENBQUMsV0FBVyxFQUFFLElBQUksQ0FBQyxDQUFDO1FBRTdDLE1BQU0sT0FBTyxHQUFHLElBQUEseUJBQWlCLEVBQUMsSUFBSSxDQUFDLENBQUM7UUFDeEMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxTQUFTLEVBQUUsT0FBTyxDQUFDLENBQUM7SUFDdEMsQ0FBQyxDQUFDLENBQ0wsQ0FBQztBQUNOLENBQUM7QUFJRCxhQUFhO0FBQ2IsTUFBTSxXQUFXLEdBQUcsQ0FBQyxDQUFDO0FBRXRCLGFBQWE7QUFDYixNQUFNLGtCQUFrQixHQUFHO0lBQ3ZCLFdBQVcsRUFBRSxDQUFDO0lBQ2QsU0FBUyxFQUFFLENBQUM7Q0FDZixDQUFDO0FBRUYsc0JBQXNCO0FBQ3RCLEtBQUssVUFBVSxvQkFBb0IsQ0FBQyxJQUFVLEVBQUUsYUFBNEIsRUFBRSxRQUFnQixFQUFFLHNCQUFnQztJQUM1SCxNQUFNLGFBQWEsR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLGlCQUFZLENBQUMsQ0FBQztJQUN2RCxJQUFJLHlCQUF5QixHQUFHLENBQUMsQ0FBQztJQUNsQyxJQUFJLGFBQWEsSUFBSSxhQUFhLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1FBQzVDLEtBQUssTUFBTSxZQUFZLElBQUksYUFBYSxFQUFFLENBQUM7WUFDdkMsSUFBSSxZQUFZLENBQUMsSUFBSSxJQUFJLFlBQVksQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7Z0JBQzlDLElBQUksaUJBQWlCLEdBQUcsQ0FBQyxDQUFDO2dCQUMxQixNQUFNLFFBQVEsR0FBRyxlQUFVLENBQUMsY0FBYyxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUM7Z0JBQ25FLHlDQUF5QztnQkFDekMsUUFBUyxDQUFDLFFBQVEsQ0FBQyxRQUFRLEdBQUcsUUFBUSxDQUFDO2dCQUN2QyxhQUFhO2dCQUNiLE1BQU0sSUFBSSxHQUFHLGFBQWEsQ0FBQyxVQUFVLENBQUMsUUFBUyxDQUFDLFFBQVEsQ0FBQyxTQUFTLEVBQUUsc0JBQXNCLENBQUMsQ0FBQztnQkFDNUYsSUFBSSxDQUFDLE1BQU0sQ0FBQyxVQUFVLEVBQUUsT0FBTyxDQUFDLENBQUMsT0FBWSxFQUFFLEVBQUU7b0JBQzdDLElBQUksT0FBTyxJQUFJLE9BQU8sQ0FBQyxTQUFTLEVBQUUsQ0FBQzt3QkFDL0IsaUJBQWlCLElBQUksT0FBTyxDQUFDLFNBQVMsQ0FBQyxLQUFLLENBQUM7b0JBQ2pELENBQUM7Z0JBQ0wsQ0FBQyxDQUFDLENBQUM7Z0JBQ0gseUJBQXlCLElBQUksaUJBQWlCLEdBQUcsQ0FBQyxDQUFDO1lBQ3ZELENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztJQUNELElBQUksSUFBSSxDQUFDLFFBQVEsSUFBSSxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztRQUM1QyxLQUFLLE1BQU0sU0FBUyxJQUFJLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztZQUNwQyxNQUFNLFVBQVUsR0FBVyxNQUFNLG9CQUFvQixDQUFDLFNBQVMsRUFBRSxhQUFhLEVBQUUsUUFBUSxFQUFFLHNCQUFzQixDQUFDLENBQUM7WUFDbEgsT0FBTyx5QkFBeUIsR0FBRyxVQUFVLENBQUM7UUFDbEQsQ0FBQztJQUNMLENBQUM7SUFDRCxPQUFPLHlCQUF5QixDQUFDO0FBQ3JDLENBQUM7QUFFRCxLQUFLLFVBQVUsUUFBUSxDQUFDLFlBQTBCLEVBQUUsU0FBZSxFQUFFLGFBQTRCO0lBQzdGLE1BQU0sYUFBYSxHQUFpQixFQUFFLENBQUM7SUFDdkMsTUFBTSxjQUFjLEdBQWEsRUFBRSxDQUFDO0lBQ3BDLCtDQUErQztJQUMvQyxLQUFLLE1BQU0sS0FBSyxJQUFJLFNBQVMsQ0FBQyxRQUFRLEVBQUUsQ0FBQztRQUNyQyxNQUFNLE1BQU0sR0FBRyxZQUFZLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUM3QyxJQUFJLE1BQU0sSUFBSSxNQUFNLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQzlCLE1BQU0sS0FBSyxHQUFHLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7WUFDdEMsU0FBUztZQUNULElBQUksS0FBSyxJQUFJLFdBQVcsRUFBRSxDQUFDO2dCQUN2QixhQUFhLENBQUMsS0FBSyxDQUFDLEdBQUcsYUFBYSxDQUFDLEtBQUssQ0FBQyxJQUFJLE1BQU0sQ0FBQyxNQUFNLENBQUMsRUFBRSxFQUFFLGtCQUFrQixDQUFDLENBQUM7Z0JBQ3JGLGNBQWMsQ0FBQyxLQUFLLENBQUM7b0JBQ2pCLENBQUMsY0FBYyxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsQ0FBQzt3QkFDNUIsQ0FBQyxNQUFNLG9CQUFvQixDQUFDLEtBQUssRUFBRSxhQUFhLEVBQUUsS0FBSyxFQUFFLFlBQVksQ0FBQyxzQkFBc0IsQ0FBQyxDQUFDLENBQUM7WUFDdkcsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQsSUFBSSxhQUFhLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1FBQzNCLE1BQU0sTUFBTSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQUMsR0FBRyxNQUFNLENBQUMsSUFBSSxDQUFDLGFBQWEsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQVcsRUFBRSxFQUFFLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDO1FBQ2xGLGlCQUFpQjtRQUNqQixJQUFJLFdBQVcsR0FBRyxJQUFJLENBQUM7UUFDdkIsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLEVBQUUsS0FBSyxHQUFHLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO1lBQzFDLDBCQUEwQjtZQUMxQixJQUFJLENBQUMsYUFBYSxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUM7Z0JBQ3hCLE9BQU8sQ0FBQyxLQUFLLENBQUMsbUNBQW1DLEtBQUssRUFBRSxDQUFDLENBQUM7Z0JBQzFELGFBQWEsQ0FBQyxLQUFLLENBQUMsR0FBRyxNQUFNLENBQUMsTUFBTSxDQUFDLEVBQUUsRUFBRSxrQkFBa0IsQ0FBQyxDQUFDO1lBQ2pFLENBQUM7WUFFRCwyQkFBMkI7WUFDM0IsYUFBYSxDQUFDLEtBQUssQ0FBQyxDQUFDLFdBQVcsR0FBRyxXQUFXLENBQUM7WUFDL0MsV0FBVyxJQUFJLENBQUMsQ0FBQztZQUNqQiwyQkFBMkI7WUFDM0IsSUFBSSxjQUFjLENBQUMsQ0FBQyxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUM7Z0JBQzFCLGFBQWEsQ0FBQyxLQUFLLENBQUMsQ0FBQyxTQUFTLEdBQUcsY0FBYyxDQUFDLEtBQUssQ0FBQyxHQUFHLGNBQWMsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUMvRSxDQUFDO1FBQ0wsQ0FBQztRQUNELHlEQUF5RDtRQUN6RCxhQUFhLENBQUMsTUFBTSxDQUFDLENBQUMsV0FBVyxHQUFHLFdBQVcsR0FBRyxJQUFJLENBQUMsQ0FBQyxDQUFDLFdBQVcsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDO1FBQzVFLGFBQWEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxTQUFTLEdBQUcsY0FBYyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxjQUFjLENBQUMsTUFBTSxDQUFDLEdBQUcsY0FBYyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7SUFDekcsQ0FBQztJQUVELE9BQU8sYUFBYSxDQUFDO0FBQ3pCLENBQUM7QUFFRCxLQUFLLFVBQVUseUJBQXlCO0lBQ3BDLE1BQU0sYUFBYSxHQUFpQixFQUFFLENBQUM7SUFDdkMsNkJBQTZCO0lBQzdCLE1BQU0scUJBQXFCLEdBQUcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxFQUFFLElBQUksQ0FBQyxFQUM3QyxtQkFBbUIsR0FBRyxDQUFDLENBQUMsRUFBRSxJQUFJLEVBQUUsR0FBRyxDQUFDLENBQUM7SUFDekMsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLEVBQUUsS0FBSyxHQUFHLENBQUMsRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO1FBQ3JDLGFBQWEsQ0FBQyxLQUFLLENBQUMsR0FBRztZQUNuQixXQUFXLEVBQUUscUJBQXFCLENBQUMsS0FBSyxDQUFDO1lBQ3pDLFNBQVMsRUFBRSxtQkFBbUIsQ0FBQyxLQUFLLENBQUM7U0FDeEMsQ0FBQztJQUNOLENBQUM7SUFDRCxPQUFPLGFBQWEsQ0FBQztBQUN6QixDQUFDO0FBRUQ7Ozs7OztHQU1HO0FBQ0gsU0FBUyx1QkFBdUIsQ0FDNUIsZ0JBQXdCLEVBQ3hCLFdBQTJCLEVBQzNCLFVBQW1DLEVBQ25DLFNBQWlCO0lBRWpCLE1BQU0sbUJBQW1CLEdBQUcsR0FBRyxFQUFFO1FBQzdCLFFBQVEsVUFBVSxFQUFFLENBQUM7WUFDakIsS0FBSyxZQUFZO2dCQUNiLE9BQU8sa0JBQWtCLENBQUM7WUFDOUIsS0FBSyxRQUFRO2dCQUNULE9BQU8sY0FBYyxDQUFDO1lBQzFCLEtBQUssUUFBUTtnQkFDVCxPQUFPLGFBQWEsQ0FBQztZQUN6QixLQUFLLFdBQVc7Z0JBQ1osT0FBTyxpQkFBaUIsQ0FBQztZQUM3QixLQUFLLFdBQVc7Z0JBQ1osT0FBTyxpQkFBaUIsQ0FBQztZQUM3QixLQUFLLFVBQVU7Z0JBQ1gsT0FBTyxnQkFBZ0IsQ0FBQztZQUM1QjtnQkFDSSxPQUFPLFNBQVMsQ0FBQztRQUN6QixDQUFDO0lBQ0wsQ0FBQyxDQUFDO0lBRUYsSUFBSSxLQUFLLEdBQUcsV0FBVyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEtBQUssRUFBRSxFQUFFO1FBQ2xDLElBQUksU0FBNkIsQ0FBQztRQUNsQyxJQUFJLFVBQVUsS0FBSyxRQUFRLEVBQUUsQ0FBQztZQUMxQixTQUFTLEdBQUcsZ0JBQWdCLENBQUM7UUFDakMsQ0FBQzthQUFNLElBQUksT0FBTyxLQUFLLENBQUMsSUFBSSxLQUFLLFFBQVEsRUFBRSxDQUFDO1lBQ3hDLFNBQVMsR0FBRyxLQUFLLENBQUMsSUFBSSxDQUFDO1FBQzNCLENBQUM7YUFBTSxDQUFDO1lBQ0osU0FBUyxHQUFHLG1CQUFtQixFQUFFLENBQUM7UUFDdEMsQ0FBQztRQUNELE9BQU8sU0FBUyxDQUFDO0lBQ3JCLENBQUMsQ0FBQyxDQUFDO0lBRUgsSUFBSSxDQUFDLHFCQUFxQixDQUFDLEtBQWlCLENBQUMsRUFBRSxDQUFDO1FBQzVDLElBQUksSUFBSSxHQUFHLEdBQUcsQ0FBQztRQUVmLE9BQU8sSUFBSSxFQUFFLENBQUM7WUFFVixJQUFJLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQyxJQUFJLEVBQUUsRUFBRSxDQUFDLENBQUMsSUFBSyxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsQ0FBQyxFQUFFLENBQUM7Z0JBRS9DLE1BQU07WUFDVixDQUFDO1lBQ0QsSUFBSSxJQUFJLEdBQUcsQ0FBQztRQUNoQixDQUFDO1FBQ0QsS0FBSyxHQUFHLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLEVBQUUsS0FBSyxFQUFFLEVBQUUsQ0FBQyxJQUFJLEdBQUcsR0FBRyxJQUFJLEdBQUcsS0FBSyxFQUFFLENBQUMsQ0FBQztJQUNqRSxDQUFDO0lBRUQsT0FBTyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxFQUFFLEVBQUUsQ0FBQyxJQUFJLEdBQUcsU0FBUyxDQUFDLENBQUM7QUFDakQsQ0FBQztBQUVELFNBQVMscUJBQXFCLENBQUMsTUFBZ0I7SUFDM0MsSUFBSSxNQUFNLENBQUMsTUFBTSxJQUFJLENBQUMsRUFBRSxDQUFDO1FBQ3JCLE1BQU0sTUFBTSxHQUFHLE1BQU0sQ0FBQyxLQUFLLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUNyQyxLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsTUFBTSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsRUFBRSxDQUFDLEVBQUUsQ0FBQztZQUN6QyxJQUFJLE1BQU0sQ0FBQyxDQUFDLENBQUMsS0FBSyxNQUFNLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxFQUFFLENBQUM7Z0JBQzlCLE9BQU8sS0FBSyxDQUFDO1lBQ2pCLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztJQUNELE9BQU8sSUFBSSxDQUFDO0FBQ2hCLENBQUM7QUFFRCxLQUFLLFVBQVUscUJBQXFCLENBQUMsS0FBWTtJQXVCN0MsTUFBTSxPQUFPLEdBQUcsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFtQixDQUFDO0lBQy9DLE1BQU0sVUFBVSxHQUFnQixFQUFFLENBQUM7SUFDbkMsSUFBSSxPQUFPLENBQUMsY0FBYyxFQUFFLENBQUM7UUFDekIsTUFBTSxFQUFFLGNBQWMsRUFBRSxHQUFHLE9BQU8sQ0FBQztRQUNuQyxLQUFLLE1BQU0sU0FBUyxJQUFJLE1BQU0sQ0FBQyxJQUFJLENBQUMsY0FBYyxDQUFDLEVBQUUsQ0FBQztZQUNsRCxNQUFNLGFBQWEsR0FBRyxjQUFjLENBQUMsU0FBUyxDQUFDLENBQUM7WUFDaEQsSUFBSSxhQUFhLENBQUMsaUJBQWlCLEVBQUUsQ0FBQztnQkFDbEMsVUFBVSxDQUFDLElBQUksQ0FBQztvQkFDWixJQUFJLEVBQUUsU0FBUztvQkFDZixLQUFLLEVBQUUsYUFBYSxDQUFDLGlCQUFpQjtpQkFDekMsQ0FBQyxDQUFDO1lBQ1AsQ0FBQztRQUNMLENBQUM7UUFDRCxPQUFPLE9BQU8sQ0FBQyxjQUFjLENBQUM7SUFDbEMsQ0FBQztJQUNBLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBeUIsQ0FBQyxVQUFVLEdBQUcsVUFBVSxDQUFDO0lBRTlELElBQUksT0FBTyxDQUFDLFdBQVcsSUFBSSxPQUFPLENBQUMsV0FBVyxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQ3BELE9BQU8sT0FBTyxDQUFDLFdBQVcsQ0FBQyxNQUFNLENBQUM7SUFDdEMsQ0FBQztBQUNMLENBQUM7QUFFRCxLQUFLLFVBQVUsaUJBQWlCLENBQUMsS0FBWTtJQUN6QyxNQUFNLE9BQU8sR0FBRyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQXdCLENBQUM7SUFDcEQsSUFBSSxDQUFDLE9BQU8sQ0FBQyxVQUFVLEVBQUUsQ0FBQztRQUN0QixPQUFPO0lBQ1gsQ0FBQztJQUNELEtBQUssTUFBTSxTQUFTLElBQUksT0FBTyxDQUFDLFVBQVUsRUFBRSxDQUFDO1FBQ3pDLE1BQU0sRUFBRSxLQUFLLEVBQUUsR0FBRyxTQUFTLENBQUM7UUFDNUIsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ1QsU0FBUztRQUNiLENBQUM7UUFFRCxNQUFNLElBQUksR0FBRyxJQUFBLG9CQUFTLEVBQUMsS0FBSyxDQUFDLENBQUM7UUFDOUIsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO1lBQ1IsU0FBUztRQUNiLENBQUM7YUFBTSxDQUFDO1lBQ0osU0FBUyxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUM7UUFDM0IsQ0FBQztJQUNMLENBQUM7QUFDTCxDQUFDO0FBQ0Q7Ozs7R0FJRztBQUNILEtBQUssVUFBVSxtQkFBbUIsQ0FBQyxLQUFZO0lBQzNDLElBQUksQ0FBQyxLQUFLLENBQUMsUUFBUSxDQUFDLGFBQWEsSUFBSSxLQUFLLENBQUMsUUFBUSxDQUFDLGVBQWUsRUFBRSxDQUFDO1FBQ2xFLE9BQU87SUFDWCxDQUFDO0lBQ0QsTUFBTSxHQUFHLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDLFFBQVEsTUFBTSxDQUFDLENBQUM7SUFDekUsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDLFFBQVEsV0FBVyxDQUFDLENBQUM7SUFDbEYsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDLFFBQVEsRUFBRSxDQUFDLENBQUM7SUFDekUsTUFBTSxXQUFXLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDLFFBQVEsT0FBTyxDQUFDLENBQUM7SUFDbEYsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1FBQ2hELEVBQUUsQ0FBQyxVQUFVLENBQUMsR0FBRyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQzVCLElBQUksRUFBRSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ3pCLEVBQUUsQ0FBQyxVQUFVLENBQUMsT0FBTyxFQUFFLFdBQVcsQ0FBQyxDQUFDO1FBQ3hDLENBQUM7UUFDRCxLQUFLLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQztJQUNwQyxDQUFDO0FBQ0wsQ0FBQztBQUVEOzs7OztHQUtHO0FBQ0gsS0FBSyxVQUFVLDJCQUEyQixDQUFDLEtBQVk7SUFDbkQsSUFBSSxLQUFLLENBQUMsT0FBTyxLQUFLLE1BQU0sRUFBRSxDQUFDO1FBQzNCLE9BQU87SUFDWCxDQUFDO0lBQ0EsS0FBSyxDQUFDLFFBQXlCLENBQUMsaUJBQWlCLEdBQUcsSUFBSSxDQUFDO0FBQzlELENBQUM7QUFFRDs7Ozs7R0FLRztBQUNILEtBQUssVUFBVSxpQ0FBaUMsQ0FBQyxLQUFZO0lBQ3pELElBQUksS0FBSyxDQUFDLE9BQU8sS0FBSyxNQUFNLEVBQUUsQ0FBQztRQUMzQixPQUFPO0lBQ1gsQ0FBQztJQUNELE1BQU0sUUFBUSxHQUFHLEtBQUssQ0FBQyxRQUF3QixDQUFDO0lBQ2hELElBQUksUUFBUSxDQUFDLGlCQUFpQixFQUFFLENBQUM7UUFDN0IsT0FBTztJQUNYLENBQUM7SUFDRCxhQUFhO0lBQ2IsQ0FBQyxRQUFRLENBQUMsR0FBRyxLQUFLLEVBQUUsQ0FBQyxDQUFDLGNBQWMsR0FBRyxpQkFBaUIsQ0FBQztBQUM3RCxDQUFDO0FBRUQ7Ozs7O0dBS0c7QUFDSCxLQUFLLFVBQVUsc0NBQXNDLENBQUMsS0FBWTtJQUM5RCxJQUFJLEtBQUssQ0FBQyxPQUFPLEtBQUssTUFBTSxFQUFFLENBQUM7UUFDM0IsT0FBTztJQUNYLENBQUM7SUFDRCxNQUFNLFFBQVEsR0FBRyxLQUFLLENBQUMsUUFBd0IsQ0FBQztJQUNoRCxJQUFJLFFBQVEsQ0FBQyxpQkFBaUIsRUFBRSxDQUFDO1FBQzdCLE9BQU87SUFDWCxDQUFDO0lBQ0QsYUFBYTtJQUNiLENBQUMsUUFBUSxDQUFDLEdBQUcsS0FBSyxFQUFFLENBQUMsQ0FBQyxtQkFBbUIsR0FBRyxLQUFLLENBQUM7QUFDdEQsQ0FBQztBQUVEOzs7O0dBSUc7QUFDSCxLQUFLLFVBQVUsMkJBQTJCLENBQUMsS0FBWTtJQUNuRCxJQUFJLEtBQUssQ0FBQyxPQUFPLEtBQUssTUFBTSxFQUFFLENBQUM7UUFDM0IsT0FBTztJQUNYLENBQUM7SUFDRCxNQUFNLFFBQVEsR0FBRyxLQUFLLENBQUMsUUFBd0IsQ0FBQztJQUNoRCxDQUFDLFFBQVEsQ0FBQyxHQUFHLEtBQUssRUFBRSxDQUFDLENBQUMsb0JBQW9CLEdBQUcsS0FBSyxDQUFDO0FBQ3ZELENBQUM7QUFFRDs7O0dBR0c7QUFDSCxLQUFLLFVBQVUsK0JBQStCLENBQUMsS0FBWTtJQUN2RCxJQUFJLEtBQUssQ0FBQyxPQUFPLEtBQUssTUFBTSxFQUFFLENBQUM7UUFDM0IsT0FBTztJQUNYLENBQUM7SUFDRCxxQkFBcUI7SUFDckIsTUFBTSxRQUFRLEdBQUcsS0FBSyxDQUFDLFFBSXRCLENBQUM7SUFDRixJQUFJLFFBQVEsQ0FBQyxHQUFHLEVBQUUscUJBQXFCLEVBQUUsQ0FBQztRQUN0QyxRQUFRLENBQUMscUJBQXFCLEdBQUcsUUFBUSxDQUFDLEdBQUcsQ0FBQyxxQkFBcUIsQ0FBQztRQUNwRSxPQUFPLFFBQVEsQ0FBQyxHQUFHLENBQUMscUJBQXFCLENBQUM7SUFDOUMsQ0FBQztBQUNMLENBQUM7QUFFRDs7O0dBR0c7QUFDSCxTQUFnQiwwQkFBMEIsQ0FBQyxLQUFZO0lBQ25ELE1BQU0sUUFBUSxHQUFHLEtBQUssQ0FBQyxRQUF3QixDQUFDO0lBQ2hELDBCQUEwQjtJQUMxQixJQUFJLENBQUMsUUFBUSxDQUFDLGFBQWEsRUFBRSxDQUFDO1FBQzFCLE9BQU87SUFDWCxDQUFDO0lBQ0QsUUFBUSxDQUFDLGFBQWEsR0FBRztRQUNyQixTQUFTLEVBQUUsVUFBVTtRQUNyQixNQUFNLEVBQUUsSUFBSTtRQUNaLGFBQWE7UUFDYixlQUFlLEVBQUUsUUFBUSxDQUFDLG9CQUFvQixJQUFJLEVBQUU7S0FDdkQsQ0FBQztJQUNGLFVBQVU7SUFDVixhQUFhO0lBQ2IsT0FBTyxRQUFRLENBQUMsb0JBQW9CLENBQUM7QUFDekMsQ0FBQztBQUVELFNBQWdCLHdCQUF3QixDQUFDLEtBQVk7SUFDakQsSUFBSSxLQUFLLENBQUMsT0FBTyxLQUFLLE1BQU0sRUFBRSxDQUFDO1FBQzNCLE9BQU87SUFDWCxDQUFDO0lBQ0QsTUFBTSxRQUFRLEdBQUcsS0FBSyxDQUFDLFFBQXdCLENBQUM7SUFDaEQsQ0FBQyxRQUFRLENBQUMsR0FBRyxLQUFLLEVBQUUsQ0FBQyxDQUFDLGNBQWMsR0FBRyxLQUFLLENBQUM7QUFDakQsQ0FBQztBQUVEOztHQUVHO0FBQ0gsU0FBZ0IseUJBQXlCLENBQUMsS0FBWTtJQUNsRCxNQUFNLFFBQVEsR0FBRyxLQUFLLENBQUMsUUFBd0IsQ0FBQztJQUNoRCwwQkFBMEI7SUFDMUIsSUFBSSxDQUFDLFFBQVEsQ0FBQyxhQUFhLEVBQUUsQ0FBQztRQUMxQixPQUFPO0lBQ1gsQ0FBQztJQUVELE1BQU0sU0FBUyxHQUFHLFFBQVEsQ0FBQyxhQUFhLENBQUM7SUFDekMsTUFBTSxPQUFPLEdBQUcsU0FBUyxDQUFDLGVBQWUsQ0FBQztJQUUxQyxRQUFRLENBQUMsWUFBWSxHQUFHO1FBQ3BCLE1BQU0sRUFBRSxTQUFTLENBQUMsTUFBTTtRQUN4QixXQUFXLEVBQUUsT0FBTyxFQUFFLFdBQVcsSUFBSSxDQUFDO0tBQ3pDLENBQUM7SUFFRixPQUFPLFFBQVEsQ0FBQyxhQUFhLENBQUM7QUFDbEMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFzc2V0LCBxdWVyeVBhdGgsIHF1ZXJ5VXJsLCBxdWVyeVVVSUQgfSBmcm9tICdAY29jb3MvYXNzZXQtZGInO1xuaW1wb3J0IHsgQXNzZXJ0aW9uRXJyb3IgfSBmcm9tICdhc3NlcnQnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCBVUkkgZnJvbSAndXJpanMnO1xuaW1wb3J0IFVSTCBmcm9tICd1cmwnO1xuaW1wb3J0IHsgQW5pbWF0aW9uLCBNYXRlcmlhbCwgTWVzaCwgU2tpbiB9IGZyb20gJy4uLy4uL0B0eXBlcy9nbFRGJztcbmltcG9ydCB7IERlZmF1bHRHbHRmQXNzZXRGaW5kZXIsIE15RmluZGVyS2luZCB9IGZyb20gJy4vZ2x0Zi9hc3NldC1maW5kZXInO1xuaW1wb3J0IHsgZHVtcE1hdGVyaWFsIH0gZnJvbSAnLi9nbHRmL21hdGVyaWFsJztcbmltcG9ydCB7IGdsVGZSZWFkZXJNYW5hZ2VyIH0gZnJvbSAnLi9nbHRmL3JlYWRlci1tYW5hZ2VyJztcbmltcG9ydCB7IEdsdGZDb252ZXJ0ZXIsIEdsdGZTdWJBc3NldCB9IGZyb20gJy4vdXRpbHMvZ2x0Zi1jb252ZXJ0ZXInO1xuXG5pbXBvcnQge1xuICAgIEFuaW1hdGlvbkltcG9ydFNldHRpbmcsXG4gICAgR2xURlVzZXJEYXRhLFxuICAgIEltYWdlTWV0YSxcbiAgICBMT0RzT3B0aW9uLFxufSBmcm9tICcuLi8uLi9AdHlwZXMvdXNlckRhdGFzJztcbmltcG9ydCB7IGNvbnZlcnRzRW5jb2RlZFNlcGFyYXRvcnNJblVSSSB9IGZyb20gJy4vdXRpbHMvdXJpLXV0aWxzJztcbmltcG9ydCB7IEFuaW1hdGlvbkNsaXAsIE1lc2hSZW5kZXJlciwgTm9kZSB9IGZyb20gJ2NjJztcblxuaW1wb3J0IHsgcmVzb2x2ZUdsVGZJbWFnZVBhdGggfSBmcm9tICcuL3V0aWxzL3Jlc29sdmUtZ2xURi1pbWFnZS1wYXRoJztcbmltcG9ydCB7IHNlcmlhbGl6ZUZvckxpYnJhcnkgfSBmcm9tICcuL3V0aWxzL3NlcmlhbGl6ZS1saWJyYXJ5JztcbmltcG9ydCB7IGdldE9yaWdpbmFsQW5pbWF0aW9uTGlicmFyeVBhdGggfSBmcm9tICcuL2dsdGYvb3JpZ2luYWwtYW5pbWF0aW9uJztcbmltcG9ydCB7IGlzQWJzb2x1dGUsIHJlbGF0aXZlLCBzZXAgfSBmcm9tICdwYXRoJztcblxuaW1wb3J0IHsgZ2V0RGVwZW5kVVVJRExpc3QgfSBmcm9tICcuLi91dGlscyc7XG5pbXBvcnQgeyBnZXREZWZhdWx0U2ltcGxpZnlPcHRpb25zIH0gZnJvbSAnLi9nbHRmL21lc2hTaW1wbGlmeSc7XG5pbXBvcnQgeyBBc3NldEhhbmRsZXIsIEFzc2V0SGFuZGxlckJhc2UgfSBmcm9tICcuLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IGZvcmsgfSBmcm9tICdjaGlsZF9wcm9jZXNzJztcbmltcG9ydCB7IG1ha2VEZWZhdWx0VGV4dHVyZTJEQXNzZXRVc2VyRGF0YSB9IGZyb20gJy4vaW1hZ2UvdXRpbHMnO1xuaW1wb3J0IHsgVGV4dHVyZTJEQXNzZXRVc2VyRGF0YSwgR2x0ZkFuaW1hdGlvbkFzc2V0VXNlckRhdGEgfSBmcm9tICcuLi8uLi9AdHlwZXMvdXNlckRhdGFzJztcbmltcG9ydCBhc3NldFF1ZXJ5IGZyb20gJy4uLy4uL21hbmFnZXIvcXVlcnknO1xuaW1wb3J0IGFzc2V0Q29uZmlnIGZyb20gJy4uLy4uL2Fzc2V0LWNvbmZpZyc7XG5pbXBvcnQgeyBHbG9iYWxQYXRocyB9IGZyb20gJy4uLy4uLy4uLy4uL2dsb2JhbCc7XG5cbmNvbnN0IGxvZGFzaCA9IHJlcXVpcmUoJ2xvZGFzaCcpO1xuXG4vLyBjb25zdCBhanYgPSBuZXcgQWp2KHtcbi8vICAgICBlcnJvckRhdGFQYXRoOiAnJyxcbi8vIH0pO1xuLy8gY29uc3Qgc2NoZW1hRmlsZSA9IHBhdGguam9pbihfX2Rpcm5hbWUsICcuLicsICcuLicsICcuLicsICdkaXN0JywgJ21ldGEtc2NoZW1hcycsICdnbFRGLm1ldGEuanNvbicpO1xuLy8gY29uc3Qgc2NoZW1hID0gZnMucmVhZEpTT05TeW5jKHNjaGVtYUZpbGUpO1xuLy8gY29uc3QgbWV0YVZhbGlkYXRvciA9IGFqdi5jb21waWxlKHNjaGVtYSk7XG5cbmV4cG9ydCBjb25zdCBHbHRmSGFuZGxlcjogQXNzZXRIYW5kbGVyQmFzZSA9IHtcbiAgICAvLyBIYW5kbGVyIOeahOWQjeWtl++8jOeUqOS6juaMh+WumiBIYW5kbGVyIGFzIOetiVxuICAgIG5hbWU6ICdnbHRmJyxcblxuICAgIGltcG9ydGVyOiB7XG4gICAgICAgIC8vIOeJiOacrOWPt+WmguaenOWPmOabtO+8jOWImeS8muW8uuWItumHjeaWsOWvvOWFpVxuICAgICAgICB2ZXJzaW9uOiAnMi4zLjE0JyxcbiAgICAgICAgdmVyc2lvbkNvZGU6IDMsXG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIOWunumZheWvvOWFpea1geeoi1xuICAgICAgICAgKiDpnIDopoHoh6rlt7HmjqfliLbmmK/lkKbnlJ/miJDjgIHmi7fotJ3mlofku7ZcbiAgICAgICAgICpcbiAgICAgICAgICog6L+U5Zue5piv5ZCm5a+85YWl5oiQ5Yqf55qEIGJvb2xlYW5cbiAgICAgICAgICog5aaC5p6c6L+U5ZueIGZhbHNl77yM5YiZ5LiL5qyh5ZCv5Yqo6L+Y5Lya6YeN5paw5a+85YWlXG4gICAgICAgICAqIEBwYXJhbSBhc3NldFxuICAgICAgICAgKi9cbiAgICAgICAgYXN5bmMgaW1wb3J0KGFzc2V0OiBBc3NldCkge1xuICAgICAgICAgICAgYXdhaXQgdmFsaWRhdGVNZXRhKGFzc2V0KTtcbiAgICAgICAgICAgIHJldHVybiBhd2FpdCBpbXBvcnRTdWJBc3NldHMoYXNzZXQsIHRoaXMudmVyc2lvbik7XG4gICAgICAgIH0sXG4gICAgICAgIGFzeW5jIGFmdGVyU3ViQXNzZXRzSW1wb3J0KGFzc2V0OiBBc3NldCkge1xuICAgICAgICAgICAgYXdhaXQgZ2xUZlJlYWRlck1hbmFnZXIuZGVsZXRlKGFzc2V0KTtcbiAgICAgICAgfSxcbiAgICB9LFxufTtcbmV4cG9ydCBkZWZhdWx0IEdsdGZIYW5kbGVyO1xuXG5hc3luYyBmdW5jdGlvbiB2YWxpZGF0ZU1ldGEoYXNzZXQ6IEFzc2V0KSB7XG4gICAgLy8gYXNzZXQubWV0YS51c2VyRGF0YS5pbWFnZU1ldGFzID8/PSBbXTtcbiAgICAvLyBjb25zdCBtZXRhVmFsaWRhdGlvbiA9IGF3YWl0IG1ldGFWYWxpZGF0b3IoYXNzZXQubWV0YS51c2VyRGF0YSk7XG4gICAgLy8gaWYgKCFtZXRhVmFsaWRhdGlvbikge1xuICAgIC8vICAgICBpZiAoT2JqZWN0LmtleXMoYXNzZXQubWV0YS51c2VyRGF0YSkubGVuZ3RoICE9PSAwKSB7XG4gICAgLy8gICAgICAgICBjb25zb2xlLmRlYnVnKFxuICAgIC8vICAgICAgICAgICAgICdNZXRhIGZpbGUgb2YgYXNzZXQgJyArXG4gICAgLy8gICAgICAgICAgICAgYXNzZXQuc291cmNlICtcbiAgICAvLyAgICAgICAgICAgICAnIGlzIGRhbWFnZWQ6IFxcbicgK1xuICAgIC8vICAgICAgICAgICAgIChtZXRhVmFsaWRhdG9yLmVycm9ycyB8fCBbXSkubWFwKChlcnJvcikgPT4gZXJyb3IubWVzc2FnZSkgK1xuICAgIC8vICAgICAgICAgICAgICdcXG5BIGRlZmF1bHQgbWV0YSBmaWxlIGlzIHBhdGNoZWQuJyxcbiAgICAvLyAgICAgICAgICk7XG4gICAgLy8gICAgIH1cbiAgICBjb25zdCBkZWZhdWx0TWV0YTogR2xURlVzZXJEYXRhID0ge1xuICAgICAgICBpbWFnZU1ldGFzOiBbXSxcbiAgICAgICAgbGVnYWN5RmJ4SW1wb3J0ZXI6IGZhbHNlLFxuICAgICAgICBhbGxvd01lc2hEYXRhQWNjZXNzOiB0cnVlLFxuICAgICAgICBhZGRWZXJ0ZXhDb2xvcjogZmFsc2UsXG4gICAgICAgIGdlbmVyYXRlTGlnaHRtYXBVVk5vZGU6IGZhbHNlLFxuICAgICAgICBtZXNoT3B0aW1pemVyOiB7XG4gICAgICAgICAgICBlbmFibGU6IGZhbHNlLFxuICAgICAgICAgICAgYWxnb3JpdGhtOiAnc2ltcGxpZnknLFxuICAgICAgICAgICAgc2ltcGxpZnlPcHRpb25zOiBnZXREZWZhdWx0U2ltcGxpZnlPcHRpb25zKCksXG4gICAgICAgIH0sXG4gICAgICAgIGxvZHM6IHtcbiAgICAgICAgICAgIGVuYWJsZTogZmFsc2UsXG4gICAgICAgICAgICBoYXNCdWlsdGluTE9EOiBmYWxzZSxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtdLFxuICAgICAgICB9LFxuICAgIH07XG4gICAgLy8gVE9ETyDnlLHkuo7nm67liY3otYTmupDnlYzpnaLnvJbovpHnmoTpg6jliIbpu5jorqTlgLzmmK/oh6rooYznvJblhpnnmoTvvIzlvojlrrnmmJPlh7rnjrDmraTnsbvpu5jorqTlgLzmnInnvLrlpLHnmoTmg4XlhrXvvIzooaXpvZDljbPlj69cbiAgICBhc3NldC5tZXRhLnVzZXJEYXRhID0gbG9kYXNoLmRlZmF1bHRzRGVlcChhc3NldC5tZXRhLnVzZXJEYXRhLCBkZWZhdWx0TWV0YSk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGltcG9ydFN1YkFzc2V0cyhhc3NldDogQXNzZXQsIGltcG9ydFZlcnNpb246IHN0cmluZykge1xuICAgIC8vIENyZWF0ZSB0aGUgY29udmVydGVyXG4gICAgZ2xUZlJlYWRlck1hbmFnZXIuZGVsZXRlKGFzc2V0KTtcbiAgICBjb25zdCBnbHRmQ29udmVydGVyID0gYXdhaXQgZ2xUZlJlYWRlck1hbmFnZXIuZ2V0T3JDcmVhdGUoYXNzZXQsIGltcG9ydFZlcnNpb24sIHRydWUpO1xuXG4gICAgYXdhaXQgYWRqdXN0TWV0YShhc3NldCwgZ2x0ZkNvbnZlcnRlcik7XG5cbiAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcblxuICAgIGNvbnN0IGdsdGZBc3NldEZpbmRlciA9IG5ldyBEZWZhdWx0R2x0ZkFzc2V0RmluZGVyKHVzZXJEYXRhLmFzc2V0RmluZGVyKTtcblxuICAgIC8vIOWvvOWFpSBnbFRGIOe9keagvOOAglxuICAgIGNvbnN0IG1lc2hVVUlEcyA9IGF3YWl0IGltcG9ydE1lc2hlcyhhc3NldCwgZ2x0ZkNvbnZlcnRlcik7XG4gICAgZ2x0ZkFzc2V0RmluZGVyLnNldCgnbWVzaGVzJywgbWVzaFVVSURzKTtcblxuICAgIC8vIOS/neWtmOaJgOacieWOn+Wni+WKqOeUu++8iOacquWIhuWJsu+8iVxuICAgIGF3YWl0IHNhdmVPcmlnaW5hbEFuaW1hdGlvbnMoYXNzZXQsIGdsdGZDb252ZXJ0ZXIsIHRydWUpO1xuXG4gICAgLy8g5a+85YWlIGdsVEYg5Yqo55S744CCXG4gICAgY29uc3QgeyBhbmltYXRpb25JbXBvcnRTZXR0aW5ncyB9ID0gdXNlckRhdGE7XG4gICAgaWYgKGFuaW1hdGlvbkltcG9ydFNldHRpbmdzKSB7XG4gICAgICAgIGZvciAoY29uc3QgYW5pbWF0aW9uU2V0dGluZyBvZiBhbmltYXRpb25JbXBvcnRTZXR0aW5ncykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBzcGxpdCBvZiBhbmltYXRpb25TZXR0aW5nLnNwbGl0cykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHsgcHJldmlvdXNJZCwgbmFtZSwgZnJvbSwgdG8sIGZwcywgLi4ucmVtYWluIH0gPSBzcGxpdDtcbiAgICAgICAgICAgICAgICBjb25zdCBzdWJBc3NldCA9IGF3YWl0IGFzc2V0LmNyZWF0ZVN1YkFzc2V0KGAke25hbWV9LmFuaW1hdGlvbmAsICdnbHRmLWFuaW1hdGlvbicsIHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IHByZXZpb3VzSWQsXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgc3BsaXQucHJldmlvdXNJZCA9IHN1YkFzc2V0Ll9pZDtcbiAgICAgICAgICAgICAgICBjb25zdCBzdWJBc3NldFVzZXJEYXRhID0gc3ViQXNzZXQudXNlckRhdGEgYXMgR2x0ZkFuaW1hdGlvbkFzc2V0VXNlckRhdGE7XG4gICAgICAgICAgICAgICAgc3ViQXNzZXRVc2VyRGF0YS5nbHRmSW5kZXggPSBhbmltYXRpb25JbXBvcnRTZXR0aW5ncy5pbmRleE9mKGFuaW1hdGlvblNldHRpbmcpO1xuICAgICAgICAgICAgICAgIE9iamVjdC5hc3NpZ24oc3ViQXNzZXRVc2VyRGF0YSwgcmVtYWluKTtcbiAgICAgICAgICAgICAgICBzdWJBc3NldFVzZXJEYXRhLnNhbXBsZSA9IGZwcyA/PyBhbmltYXRpb25TZXR0aW5nLmZwcztcbiAgICAgICAgICAgICAgICBzdWJBc3NldFVzZXJEYXRhLnNwYW4gPSB7XG4gICAgICAgICAgICAgICAgICAgIGZyb20sXG4gICAgICAgICAgICAgICAgICAgIHRvLFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvLyDlr7zlhaUgZ2xURiDnmq7ogqTjgIJcbiAgICBjb25zdCBza2luVVVJRHMgPSBhd2FpdCBpbXBvcnRTa2lucyhhc3NldCwgZ2x0ZkNvbnZlcnRlcik7XG4gICAgZ2x0ZkFzc2V0RmluZGVyLnNldCgnc2tlbGV0b25zJywgc2tpblVVSURzKTtcblxuICAgIC8vIOWvvOWFpSBnbFRGIOWbvuWDj+OAglxuICAgIGF3YWl0IGltcG9ydEltYWdlcyhhc3NldCwgZ2x0ZkNvbnZlcnRlcik7XG5cbiAgICAvLyDlr7zlhaUgZ2xURiDotLTlm77jgIJcbiAgICBjb25zdCB0ZXh0dXJlVVVJRHMgPSBhd2FpdCBpbXBvcnRUZXh0dXJlcyhhc3NldCwgZ2x0ZkNvbnZlcnRlcik7XG4gICAgZ2x0ZkFzc2V0RmluZGVyLnNldCgndGV4dHVyZXMnLCB0ZXh0dXJlVVVJRHMpO1xuXG4gICAgLy8g5a+85YWlIGdsVEYg5p2Q6LSo44CCXG4gICAgY29uc3QgbWF0ZXJpYWxVVUlEcyA9IGF3YWl0IGltcG9ydE1hdGVyaWFscyhhc3NldCwgZ2x0ZkNvbnZlcnRlciwgZ2x0ZkFzc2V0RmluZGVyKTtcbiAgICBnbHRmQXNzZXRGaW5kZXIuc2V0KCdtYXRlcmlhbHMnLCBtYXRlcmlhbFVVSURzKTtcblxuICAgIC8vIOWvvOWFpSBnbFRGIOWcuuaZr+OAglxuICAgIGNvbnN0IHNjZW5lVVVJRHMgPSBhd2FpdCBpbXBvcnRTY2VuZXMoYXNzZXQsIGdsdGZDb252ZXJ0ZXIpO1xuICAgIGdsdGZBc3NldEZpbmRlci5zZXQoJ3NjZW5lcycsIHNjZW5lVVVJRHMpO1xuXG4gICAgLy8g56ys5LiA5qyh5a+85YWl77yM6K6+572u5piv5ZCmIGZieCDoh6rluKYgbG9k77yM5piv5ZCm5byA5ZCvXG4gICAgaWYgKHNjZW5lVVVJRHMubGVuZ3RoICYmICghdXNlckRhdGEubG9kcyB8fCAhdXNlckRhdGEubG9kcy5vcHRpb25zIHx8ICF1c2VyRGF0YS5sb2RzLm9wdGlvbnMubGVuZ3RoKSkge1xuICAgICAgICBjb25zdCBhc3NldE1ldGEgPSBhc3NldFF1ZXJ5LnF1ZXJ5QXNzZXRNZXRhKHNjZW5lVVVJRHNbZ2x0ZkNvbnZlcnRlci5nbHRmLnNjZW5lIHx8IDBdKTtcbiAgICAgICAgaWYgKGFzc2V0TWV0YSkge1xuICAgICAgICAgICAgLy8g6I635Y+W6IqC54K55L+h5oGvXG4gICAgICAgICAgICBjb25zdCBzY2VuZU5vZGUgPSBnbHRmQ29udmVydGVyLmNyZWF0ZVNjZW5lKGFzc2V0TWV0YS51c2VyRGF0YS5nbHRmSW5kZXggfHwgMCwgZ2x0ZkFzc2V0RmluZGVyKTtcbiAgICAgICAgICAgIGNvbnN0IGJ1aWx0aW5MT0RzT3B0aW9uID0gYXdhaXQgbG9hZExPRHModXNlckRhdGEsIHNjZW5lTm9kZSwgZ2x0ZkNvbnZlcnRlcik7XG4gICAgICAgICAgICBjb25zdCBoYXNMT0RzID0gYnVpbHRpbkxPRHNPcHRpb24ubGVuZ3RoID4gMDtcbiAgICAgICAgICAgIHVzZXJEYXRhLmxvZHMgPSB7XG4gICAgICAgICAgICAgICAgZW5hYmxlOiBoYXNMT0RzLFxuICAgICAgICAgICAgICAgIGhhc0J1aWx0aW5MT0Q6IGhhc0xPRHMsXG4gICAgICAgICAgICAgICAgb3B0aW9uczogaGFzTE9EcyA/IGJ1aWx0aW5MT0RzT3B0aW9uIDogYXdhaXQgZ2VuZXJhdGVEZWZhdWx0TE9Ec09wdGlvbigpLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGlmICh1c2VyRGF0YS5kdW1wTWF0ZXJpYWxzICYmICFtYXRlcmlhbFVVSURzLmV2ZXJ5KCh1dWlkKSA9PiB1dWlkICE9PSBudWxsKSkge1xuICAgICAgICBjb25zb2xlLmRlYnVnKCdXYWl0aW5nIGZvciBkZXBlbmRlbmN5IG1hdGVyaWFscy4uLicpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIC8vIOS/neWtmCBBc3NldEZpbmRlcuOAglxuICAgIHVzZXJEYXRhLmFzc2V0RmluZGVyID0gZ2x0ZkFzc2V0RmluZGVyLnNlcmlhbGl6ZSgpO1xuXG4gICAgcmV0dXJuIHRydWU7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGFkanVzdE1ldGEoYXNzZXQ6IEFzc2V0LCBnbFRGQ29udmVydGVyOiBHbHRmQ29udmVydGVyKSB7XG4gICAgY29uc3QgbWV0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcblxuICAgIGNvbnN0IGdsVEZJbWFnZXMgPSBnbFRGQ29udmVydGVyLmdsdGYuaW1hZ2VzO1xuICAgIGlmICghZ2xURkltYWdlcykge1xuICAgICAgICBtZXRhLmltYWdlTWV0YXMgPSBbXTtcbiAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBvbGRJbWFnZU1ldGFzID0gbWV0YS5pbWFnZU1ldGFzO1xuICAgICAgICBjb25zdCBpbWFnZU1ldGFzID0gZ2xURkltYWdlcy5tYXAoKGdsVEZJbWFnZTogYW55LCBpbmRleDogYW55KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBpbWFnZU1ldGE6IEltYWdlTWV0YSA9IHt9O1xuICAgICAgICAgICAgaWYgKGdsVEZJbWFnZS5uYW1lKSB7XG4gICAgICAgICAgICAgICAgLy8gSWYgdGhlIGltYWdlIGhhcyBuYW1lLCB3ZSBmaW5kIG9sZCByZW1hcCBhY2NvcmRpbmcgdGhlIG5hbWUuXG4gICAgICAgICAgICAgICAgaW1hZ2VNZXRhLm5hbWUgPSBnbFRGSW1hZ2UubmFtZTtcbiAgICAgICAgICAgICAgICBpZiAob2xkSW1hZ2VNZXRhcykge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBvbGRJbWFnZU1ldGEgPSBvbGRJbWFnZU1ldGFzLmZpbmQoKHJlbWFwKSA9PiByZW1hcC5yZW1hcCAmJiByZW1hcC5uYW1lICYmIHJlbWFwLm5hbWUgPT09IGltYWdlTWV0YS5uYW1lKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKG9sZEltYWdlTWV0YSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaW1hZ2VNZXRhLnJlbWFwID0gb2xkSW1hZ2VNZXRhLnJlbWFwO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICAgICAgICBvbGRJbWFnZU1ldGFzICYmXG4gICAgICAgICAgICAgICAgZ2xURkltYWdlcy5sZW5ndGggPT09IG9sZEltYWdlTWV0YXMubGVuZ3RoICYmXG4gICAgICAgICAgICAgICAgIW9sZEltYWdlTWV0YXNbaW5kZXhdLm5hbWUgJiZcbiAgICAgICAgICAgICAgICBvbGRJbWFnZU1ldGFzW2luZGV4XS5yZW1hcFxuICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgLy8gT3RoZXJ3aXNlLCBpZiB0aGUgcmVtYXBzIGNvdW50IGFyZSBzYW1lLCBhbmQgdGhlIGNvcnJlc3BvbmRpbmcgb2xkIHJlbWFwIGFsc28gaGFzIG5vIG5hbWUsXG4gICAgICAgICAgICAgICAgLy8gd2UgY2FuIHN1cHBvc2UgdGhleSBhcmUgZm9yIHRoZSBzYW1lIGltYWdlLlxuICAgICAgICAgICAgICAgIGltYWdlTWV0YS5yZW1hcCA9IG9sZEltYWdlTWV0YXNbaW5kZXhdLnJlbWFwO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIGltYWdlTWV0YTtcbiAgICAgICAgfSk7XG4gICAgICAgIG1ldGEuaW1hZ2VNZXRhcyA9IGltYWdlTWV0YXM7XG4gICAgfVxuXG4gICAgY29uc3QgZ2xURkFuaW1hdGlvbnMgPSBnbFRGQ29udmVydGVyLmdsdGYuYW5pbWF0aW9ucztcbiAgICBpZiAoIWdsVEZBbmltYXRpb25zKSB7XG4gICAgICAgIGRlbGV0ZSBtZXRhLmFuaW1hdGlvbkltcG9ydFNldHRpbmdzO1xuICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIOWwneivleS7juaXp+eahOWKqOeUu+iuvue9ruS4reivu+WPluaVsOaNruOAglxuICAgICAgICBjb25zdCBvbGRBbmltYXRpb25JbXBvcnRTZXR0aW5ncyA9IG1ldGEuYW5pbWF0aW9uSW1wb3J0U2V0dGluZ3MgfHwgW107XG4gICAgICAgIGNvbnN0IHNwbGl0TmFtZXMgPSBtYWtlVW5pcXVlU3ViQXNzZXROYW1lcyhhc3NldC5iYXNlbmFtZSwgZ2xURkFuaW1hdGlvbnMsICdhbmltYXRpb25zJywgJycpO1xuICAgICAgICBjb25zdCBuZXdBbmltYXRpb25JbXBvcnRTZXR0aW5ncyA9IGdsVEZBbmltYXRpb25zLm1hcCgoZ2x0ZkFuaW1hdGlvbjogYW55LCBhbmltYXRpb25JbmRleDogYW55KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBkdXJhdGlvbiA9IGdsVEZDb252ZXJ0ZXIuZ2V0QW5pbWF0aW9uRHVyYXRpb24oYW5pbWF0aW9uSW5kZXgpO1xuICAgICAgICAgICAgY29uc3Qgc3BsaXROYW1lID0gZ2x0ZkFuaW1hdGlvbi5uYW1lIHx8IHNwbGl0TmFtZXNbYW5pbWF0aW9uSW5kZXhdO1xuICAgICAgICAgICAgbGV0IGRlZmF1bHRTcGxpdE5hbWUgPSBzcGxpdE5hbWU7XG4gICAgICAgICAgICBpZiAoZ2xURkFuaW1hdGlvbnMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYmFzZU5hbWVOb0V4dCA9IHBhdGguYmFzZW5hbWUoYXNzZXQuYmFzZW5hbWUsIHBhdGguZXh0bmFtZShhc3NldC5iYXNlbmFtZSkpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHBhcnRzID0gYmFzZU5hbWVOb0V4dC5zcGxpdCgnQCcpO1xuICAgICAgICAgICAgICAgIGlmIChwYXJ0cy5sZW5ndGggPiAxKSB7XG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHRTcGxpdE5hbWUgPSBwYXJ0c1twYXJ0cy5sZW5ndGggLSAxXTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBhbmltYXRpb25TZXR0aW5nOiBBbmltYXRpb25JbXBvcnRTZXR0aW5nID0ge1xuICAgICAgICAgICAgICAgIG5hbWU6IHNwbGl0TmFtZSxcbiAgICAgICAgICAgICAgICBkdXJhdGlvbixcbiAgICAgICAgICAgICAgICBmcHM6IDMwLFxuICAgICAgICAgICAgICAgIHNwbGl0czogW1xuICAgICAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgICAgICBuYW1lOiBkZWZhdWx0U3BsaXROYW1lLFxuICAgICAgICAgICAgICAgICAgICAgICAgZnJvbTogMCxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRvOiBkdXJhdGlvbixcbiAgICAgICAgICAgICAgICAgICAgICAgIHdyYXBNb2RlOiBBbmltYXRpb25DbGlwLldyYXBNb2RlLkxvb3AsXG4gICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBsZXQgb2xkQW5pbWF0aW9uU2V0dGluZyA9IG9sZEFuaW1hdGlvbkltcG9ydFNldHRpbmdzLmZpbmQoXG4gICAgICAgICAgICAgICAgKG9sZEltcG9ydFNldHRpbmcpID0+IG9sZEltcG9ydFNldHRpbmcubmFtZSA9PT0gYW5pbWF0aW9uU2V0dGluZy5uYW1lLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIGlmICghb2xkQW5pbWF0aW9uU2V0dGluZyAmJiBvbGRBbmltYXRpb25JbXBvcnRTZXR0aW5ncy5sZW5ndGggPT09IGdsdGZBbmltYXRpb24ubGVuZ3RoKSB7XG4gICAgICAgICAgICAgICAgb2xkQW5pbWF0aW9uU2V0dGluZyA9IG9sZEFuaW1hdGlvbkltcG9ydFNldHRpbmdzW2FuaW1hdGlvbkluZGV4XTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChvbGRBbmltYXRpb25TZXR0aW5nKSB7XG4gICAgICAgICAgICAgICAgYW5pbWF0aW9uU2V0dGluZy5mcHMgPSBvbGRBbmltYXRpb25TZXR0aW5nLmZwcztcbiAgICAgICAgICAgICAgICBjb25zdCB0cnlBZGp1c3QgPSAob2xkVGltZTogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChvbGRUaW1lID09PSBvbGRBbmltYXRpb25TZXR0aW5nIS5kdXJhdGlvbikge1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8gQSBsaXR0bGUgb3B0LlxuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGR1cmF0aW9uO1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8gSXQgc2hvdWxkIG5vdCBleGNlZWQgdGhlIG5ldyBkdXJhdGlvbi5cbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiBNYXRoLm1pbihvbGRUaW1lLCBkdXJhdGlvbik7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIGFuaW1hdGlvblNldHRpbmcuc3BsaXRzID0gb2xkQW5pbWF0aW9uU2V0dGluZy5zcGxpdHMubWFwKChzcGxpdCk6IEFuaW1hdGlvbkltcG9ydFNldHRpbmdbJ3NwbGl0cyddWzBdID0+IHtcbiAgICAgICAgICAgICAgICAgICAgLy8gV2UgYXJlIHRyeWluZyB0byBhZGp1c3QgdGhlIHByZXZpb3VzIHNwbGl0XG4gICAgICAgICAgICAgICAgICAgIC8vIHRvIGVuc3VyZSB0aGUgc3BsaXQgcmFuZ2UgYWx3YXlzIGZhbGxpbmcgaW4gbmV3IHJhbmdlIFswLCBkdXJhdGlvbl0uXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAuLi5zcGxpdCxcbiAgICAgICAgICAgICAgICAgICAgICAgIGZyb206IHRyeUFkanVzdChzcGxpdC5mcm9tKSxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRvOiB0cnlBZGp1c3Qoc3BsaXQudG8pLFxuICAgICAgICAgICAgICAgICAgICAgICAgd3JhcE1vZGU6IHNwbGl0LndyYXBNb2RlID8/IEFuaW1hdGlvbkNsaXAuV3JhcE1vZGUuTG9vcCxcbiAgICAgICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiBhbmltYXRpb25TZXR0aW5nO1xuICAgICAgICB9KTtcbiAgICAgICAgbWV0YS5hbmltYXRpb25JbXBvcnRTZXR0aW5ncyA9IG5ld0FuaW1hdGlvbkltcG9ydFNldHRpbmdzO1xuICAgIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gaW1wb3J0TWVzaGVzKGFzc2V0OiBBc3NldCwgZ2xURkNvbnZlcnRlcjogR2x0ZkNvbnZlcnRlcikge1xuICAgIGNvbnN0IGdsVEZNZXNoZXMgPSBnbFRGQ29udmVydGVyLmdsdGYubWVzaGVzO1xuICAgIGlmIChnbFRGTWVzaGVzID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgcmV0dXJuIFtdO1xuICAgIH1cbiAgICBjb25zdCBhc3NldE5hbWVzID0gbWFrZVVuaXF1ZVN1YkFzc2V0TmFtZXMoYXNzZXQuYmFzZW5hbWUsIGdsVEZNZXNoZXMsICdtZXNoZXMnLCAnLm1lc2gnKTtcbiAgICBjb25zdCBtZXNoQXJyYXkgPSBbXTtcbiAgICBmb3IgKGxldCBpbmRleCA9IDA7IGluZGV4IDwgZ2xURk1lc2hlcy5sZW5ndGg7IGluZGV4KyspIHtcbiAgICAgICAgY29uc3QgZ2xURk1lc2ggPSBnbFRGTWVzaGVzW2luZGV4XTtcbiAgICAgICAgY29uc3Qgc3ViQXNzZXQgPSBhd2FpdCBhc3NldC5jcmVhdGVTdWJBc3NldChhc3NldE5hbWVzW2luZGV4XSwgJ2dsdGYtbWVzaCcpO1xuICAgICAgICBzdWJBc3NldC51c2VyRGF0YS5nbHRmSW5kZXggPSBpbmRleDtcbiAgICAgICAgbWVzaEFycmF5LnB1c2goc3ViQXNzZXQudXVpZCk7XG4gICAgfVxuICAgIC8vIOa3u+WKoOaWsOeahCBtZXNoIOWtkOi1hOa6kFxuICAgIGNvbnN0IHVzZXJEYXRhID0gYXNzZXQudXNlckRhdGEgYXMgR2xURlVzZXJEYXRhO1xuICAgIGlmICh1c2VyRGF0YS5sb2RzICYmICF1c2VyRGF0YS5sb2RzLmhhc0J1aWx0aW5MT0QgJiYgdXNlckRhdGEubG9kcy5lbmFibGUpIHtcbiAgICAgICAgZm9yIChsZXQgaW5kZXggPSAwOyBpbmRleCA8IGFzc2V0TmFtZXMubGVuZ3RoOyBpbmRleCsrKSB7XG4gICAgICAgICAgICBjb25zdCBsb2RzT3B0aW9uID0gdXNlckRhdGEubG9kcy5vcHRpb25zO1xuICAgICAgICAgICAgLy8gTE9EMCDkuI3pnIDopoHnlJ/miJDlpITnkIZcbiAgICAgICAgICAgIGZvciAobGV0IGtleUluZGV4ID0gMTsga2V5SW5kZXggPCBsb2RzT3B0aW9uLmxlbmd0aDsga2V5SW5kZXgrKykge1xuICAgICAgICAgICAgICAgIC8vIOaWsCBtZXNoIOWtkOi1hOa6kOWQjeensFxuICAgICAgICAgICAgICAgIGNvbnN0IG5ld1N1YkFzc2V0TmFtZSA9IGFzc2V0TmFtZXNbaW5kZXhdLnNwbGl0KCcubWVzaCcpWzBdICsgYExPRCR7a2V5SW5kZXh9Lm1lc2hgO1xuICAgICAgICAgICAgICAgIGNvbnN0IG5ld1N1YkFzc2V0ID0gYXdhaXQgYXNzZXQuY3JlYXRlU3ViQXNzZXQobmV3U3ViQXNzZXROYW1lLCAnZ2x0Zi1tZXNoJyk7XG4gICAgICAgICAgICAgICAgLy8g6K6w5b2V5LiA5Lqb5pawIG1lc2gg5a2Q6LWE5rqQ5pWw5o2uXG4gICAgICAgICAgICAgICAgbmV3U3ViQXNzZXQudXNlckRhdGEuZ2x0ZkluZGV4ID0gaW5kZXg7XG4gICAgICAgICAgICAgICAgbmV3U3ViQXNzZXQudXNlckRhdGEubG9kTGV2ZWwgPSBrZXlJbmRleDtcbiAgICAgICAgICAgICAgICBuZXdTdWJBc3NldC51c2VyRGF0YS5sb2RPcHRpb25zID0ge1xuICAgICAgICAgICAgICAgICAgICBmYWNlQ291bnQ6IGxvZHNPcHRpb25ba2V5SW5kZXhdLmZhY2VDb3VudCxcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIG1lc2hBcnJheS5wdXNoKG5ld1N1YkFzc2V0LnV1aWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiBtZXNoQXJyYXk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGltcG9ydFNraW5zKGFzc2V0OiBBc3NldCwgZ2xURkNvbnZlcnRlcjogR2x0ZkNvbnZlcnRlcikge1xuICAgIGNvbnN0IGdsVEZTa2lucyA9IGdsVEZDb252ZXJ0ZXIuZ2x0Zi5za2lucztcbiAgICBpZiAoZ2xURlNraW5zID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgcmV0dXJuIFtdO1xuICAgIH1cbiAgICBjb25zdCBhc3NldE5hbWVzID0gbWFrZVVuaXF1ZVN1YkFzc2V0TmFtZXMoYXNzZXQuYmFzZW5hbWUsIGdsVEZTa2lucywgJ3NrZWxldG9ucycsICcuc2tlbGV0b24nKTtcbiAgICBjb25zdCBza2luQXJyYXkgPSBuZXcgQXJyYXkoZ2xURlNraW5zLmxlbmd0aCk7XG4gICAgZm9yIChsZXQgaW5kZXggPSAwOyBpbmRleCA8IGdsVEZTa2lucy5sZW5ndGg7IGluZGV4KyspIHtcbiAgICAgICAgY29uc3QgZ2xURlNraW4gPSBnbFRGU2tpbnNbaW5kZXhdO1xuICAgICAgICBjb25zdCBzdWJBc3NldCA9IGF3YWl0IGFzc2V0LmNyZWF0ZVN1YkFzc2V0KGFzc2V0TmFtZXNbaW5kZXhdLCAnZ2x0Zi1za2VsZXRvbicpO1xuICAgICAgICBzdWJBc3NldC51c2VyRGF0YS5nbHRmSW5kZXggPSBpbmRleDtcbiAgICAgICAgc2tpbkFycmF5W2luZGV4XSA9IHN1YkFzc2V0LnV1aWQ7XG4gICAgfVxuICAgIHJldHVybiBza2luQXJyYXk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGltcG9ydEltYWdlcyhhc3NldDogQXNzZXQsIGdsVEZDb252ZXJ0ZXI6IEdsdGZDb252ZXJ0ZXIpIHtcbiAgICBjb25zdCBnbFRGSW1hZ2VzID0gZ2xURkNvbnZlcnRlci5nbHRmLmltYWdlcztcbiAgICBpZiAoZ2xURkltYWdlcyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcblxuICAgIGNvbnN0IGZieE1pc3NpbmdJbWFnZVVyaSA9XG4gICAgICAgICdkYXRhOmltYWdlL3BuZztiYXNlNjQsaVZCT1J3MEtHZ29BQUFBTlNVaEVVZ0FBQUFFQUFBQUJDQVlBQUFBZkZjU0pBQUFBRFVsRVFWUjQybVA4LzUraEhnQUhnZ0ovUGNoSTd3QUFBQUJKUlU1RXJrSmdnZz09JztcblxuICAgIGNvbnN0IGlzUHJvZHVjZWRCeUZCWDJnbFRGID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBnZW5lcmF0b3IgPSBnbFRGQ29udmVydGVyLmdsdGYuYXNzZXQuZ2VuZXJhdG9yO1xuICAgICAgICByZXR1cm4gZ2VuZXJhdG9yPy5pbmNsdWRlcygnRkJYMmdsVEYnKTtcbiAgICB9O1xuXG4gICAgY29uc3QgaXNGQlgyZ2xURlNvdXJjZU1pc3NpbmdJbWFnZVVyaSA9ICh1cmk6IHN0cmluZykgPT4ge1xuICAgICAgICByZXR1cm4gaXNQcm9kdWNlZEJ5RkJYMmdsVEYoKSAmJiB1cmkgPT09IGZieE1pc3NpbmdJbWFnZVVyaTtcbiAgICB9O1xuXG4gICAgY29uc3QgaXNQcm9kdWNlZEJ5RmJ4R2xUZkNvbnYgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGdlbmVyYXRvciA9IGdsVEZDb252ZXJ0ZXIuZ2x0Zi5hc3NldC5nZW5lcmF0b3I7XG4gICAgICAgIHJldHVybiBnZW5lcmF0b3I/LmluY2x1ZGVzKCdGQlgtZ2xURi1jb252Jyk7XG4gICAgfTtcblxuICAgIGNvbnN0IGlzRkJYR2xUZkNvbnZNaXNzaW5nSW1hZ2VVcmkgPSAodXJpOiBzdHJpbmcpID0+IHtcbiAgICAgICAgcmV0dXJuIGlzUHJvZHVjZWRCeUZieEdsVGZDb252KCkgJiYgdXJpID09PSBmYnhNaXNzaW5nSW1hZ2VVcmk7XG4gICAgfTtcblxuICAgIGNvbnN0IGltYWdlTmFtZXMgPSBtYWtlVW5pcXVlU3ViQXNzZXROYW1lcyhhc3NldC5iYXNlbmFtZSwgZ2xURkltYWdlcywgJ2ltYWdlcycsICcuaW1hZ2UnKTtcbiAgICBmb3IgKGxldCBpbmRleCA9IDA7IGluZGV4IDwgZ2xURkltYWdlcy5sZW5ndGg7ICsraW5kZXgpIHtcbiAgICAgICAgY29uc3QgZ2xURkltYWdlID0gZ2xURkltYWdlc1tpbmRleF07XG4gICAgICAgIGNvbnN0IGltYWdlTWV0YSA9IHVzZXJEYXRhLmltYWdlTWV0YXNbaW5kZXhdO1xuICAgICAgICBjb25zdCB2ZW5kb3JVUkkgPSBnbFRGSW1hZ2UudXJpO1xuXG4gICAgICAgIGxldCBpc1Jlc29sdmVOZWVkZWQgPSBmYWxzZTtcbiAgICAgICAgLy8gSWYgaXNSZXNvbHZlZE5lZWRlZCBpcyBgdHJ1ZWAsIHRoZSByZXNvbHZlIGFsZ29yaXRobSB3aWxsIHRha2UgdGhpcyBwYXJhbWV0ZXIuXG4gICAgICAgIC8vIFRoZXJlIG1heSBiZSBgaXNSZXNvbHZlTmVlZGVkICYmICFpbWFnZVBhdGhgLCBzZWUgYmVsb3cuXG4gICAgICAgIGxldCBpbWFnZVBhdGg6IHN0cmluZyB8IHVuZGVmaW5lZDtcblxuICAgICAgICAvLyBXZSB3aWxsIG5vdCBjcmVhdGUgc3ViLWFzc2V0LUhhbmRsZXIgaWY6XG4gICAgICAgIC8vIC0gYHVyaWAgZmllbGQgaXMgcmVsYXRpdmUgb3IgaXMgZmlsZSBVUkwsIGFuZFxuICAgICAgICAvLyAtIHRoZSByZXNvbHZlZCBhYnNvbHV0ZSBmaWxlIHBhdGgsIGFmdGVyIHRoZSBpbWFnZSBsb29rdXAgcnVsZXMgYXBwbGllZCBpcyBpbnNpZGUgdGhlIHByb2plY3QuXG4gICAgICAgIC8vIEluIHN1Y2ggY2FzZXMsIHdlIGRpcmVjdGx5IHVzZSB0aGlzIGxvY2F0aW9uIGluc3RlYWQgb2YgY3JlYXRlIHRoZSBpbWFnZSBhc3NldC5cbiAgICAgICAgaWYgKHZlbmRvclVSSSAmJiAoaXNGQlgyZ2xURlNvdXJjZU1pc3NpbmdJbWFnZVVyaSh2ZW5kb3JVUkkpIHx8IGlzRkJYR2xUZkNvbnZNaXNzaW5nSW1hZ2VVcmkodmVuZG9yVVJJKSkpIHtcbiAgICAgICAgICAgIC8vIE5vdGUsIGlmIHRoZSBnbFRGIGlzIGNvbnZlcnRlZCBmcm9tIEZCWCBieSBGQlgyZ2xURlxuICAgICAgICAgICAgLy8gYW5kIHRoZXJlIGFyZSBtaXNzaW5nIHRleHR1cmVzLCB0aGUgRkJYMmdsVEYgd2lsbCBhc3NpZ24gYSBjb25zdGFudCBkYXRhLXVyaSBhcyB1cmkgb2YgaW1hZ2UuXG4gICAgICAgICAgICAvLyBXZSBjYXB0dXJlIHRoZXNlIGNhc2VzIGFuZCB0cnkgcmVzb2x2ZSB0aGUgaW1hZ2UgYWNjb3JkaW5nIHRoZSBnbFRGIGltYWdlIGFzc2V0IG5hbWVcbiAgICAgICAgICAgIC8vIHVzaW5nIG91ciBvd24gYWxnb3JpdGhtLlxuICAgICAgICAgICAgaXNSZXNvbHZlTmVlZGVkID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIGlmICh2ZW5kb3JVUkkgJiYgIXZlbmRvclVSSS5zdGFydHNXaXRoKCdkYXRhOicpKSB7XG4gICAgICAgICAgICAvLyBOb3RlOiBzaG91bGQgbm90IGJlIGBhc3NldC5zb3VyY2VgLCB3aGljaCBtYXkgYmUgcGF0aCB0byBmYnguXG4gICAgICAgICAgICBjb25zdCBnbFRGRmlsZVBhdGggPSBnbFRGQ29udmVydGVyLnBhdGg7XG4gICAgICAgICAgICBjb25zdCBiYXNlVVJJID0gVVJMLnBhdGhUb0ZpbGVVUkwoZ2xURkZpbGVQYXRoKS50b1N0cmluZygpO1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBsZXQgbm9ybWFsaXplZFVSSSA9IG5ldyBVUkkodmVuZG9yVVJJKTtcbiAgICAgICAgICAgICAgICBub3JtYWxpemVkVVJJID0gbm9ybWFsaXplZFVSSS5hYnNvbHV0ZVRvKGJhc2VVUkkpO1xuICAgICAgICAgICAgICAgIGNvbnZlcnRzRW5jb2RlZFNlcGFyYXRvcnNJblVSSShub3JtYWxpemVkVVJJKTtcbiAgICAgICAgICAgICAgICBpZiAobm9ybWFsaXplZFVSSS5zY2hlbWUoKSA9PT0gJ2ZpbGUnKSB7XG4gICAgICAgICAgICAgICAgICAgIGltYWdlUGF0aCA9IFVSTC5maWxlVVJMVG9QYXRoKG5vcm1hbGl6ZWRVUkkudG9TdHJpbmcoKSk7XG4gICAgICAgICAgICAgICAgICAgIGlzUmVzb2x2ZU5lZWRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBjYXRjaCB7IH1cbiAgICAgICAgfVxuXG4gICAgICAgIGxldCByZXNvbHZlZCA9ICcnO1xuICAgICAgICBpZiAoaXNSZXNvbHZlTmVlZGVkKSB7XG4gICAgICAgICAgICBjb25zdCByZXNvbHZlSmFpbCA9IGFzc2V0Ll9hc3NldERCLm9wdGlvbnMudGFyZ2V0O1xuICAgICAgICAgICAgY29uc3QgcmVzb2x2ZWRJbWFnZVBhdGggPSBhd2FpdCByZXNvbHZlR2xUZkltYWdlUGF0aChcbiAgICAgICAgICAgICAgICBnbFRGSW1hZ2UubmFtZSxcbiAgICAgICAgICAgICAgICBpbWFnZVBhdGgsXG4gICAgICAgICAgICAgICAgcGF0aC5kaXJuYW1lKGFzc2V0LnNvdXJjZSksXG4gICAgICAgICAgICAgICAgZ2xURkltYWdlLmV4dHJhcyxcbiAgICAgICAgICAgICAgICByZXNvbHZlSmFpbCxcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICBpZiAocmVzb2x2ZWRJbWFnZVBhdGgpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBkYlVSTCA9IHF1ZXJ5VXJsKHJlc29sdmVkSW1hZ2VQYXRoKTtcbiAgICAgICAgICAgICAgICBpZiAoZGJVUkwpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gSW4gYXNzZXQgZGF0YWJhc2UsIHVzZSBpdC5cbiAgICAgICAgICAgICAgICAgICAgaW1hZ2VNZXRhLnVyaSA9IGRiVVJMO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIFRoaXMgaXMgaGFwcGVuZWQgdXN1YWxseSB3aGVuXG4gICAgICAgICAgICAgICAgICAgIC8vIC0gMS4gTW9kZWwgZmlsZSBjb250YWlucyBhYnNvbHV0ZSBVUkwgcG9pbnQgdG8gYW4gb3V0LW9mLXByb2plY3QgbG9jYXRpb247XG4gICAgICAgICAgICAgICAgICAgIC8vIC0gMi4gTW9kZWwgZmlsZSBjb250YWlucyByZWxhdGl2ZSBVUkwgYnV0IHJlc29sdmVkIHRvIGFuIG91dC1vZi1wcm9qZWN0IGxvY2F0aW9uO1xuICAgICAgICAgICAgICAgICAgICAvLyAtIDMuIEZCWCBtb2RlbCBmaWxlIGFuZCBpdHMgcmVmZXJlbmNlIGltYWdlcyBhcmUgY29udmVydGVkIHVzaW5nIEZCWDJnbFRGIHRvIGEgdGVtcG9yYXJ5IHBhdGguXG4gICAgICAgICAgICAgICAgICAgIC8vIFRoaXMgbG9jYXRpb24gbWF5IGJlIG9ubHkgYWJsZSBhY2Nlc3NlZCBieSBjdXJyZW50LXVzZXIuXG4gICAgICAgICAgICAgICAgICAgIC8vIDEgJiAyIGh1cnRzIGlmIHByb2plY3QgYXJlIHNoYXJlZCBieSBtdWx0aS11c2VyLlxuICAgICAgICAgICAgICAgICAgICBjb25zdCByZWxhdGl2ZUZyb21UbXBEaXIgPSByZWxhdGl2ZShhc3NldENvbmZpZy5kYXRhLnRlbXBSb290LCByZXNvbHZlZEltYWdlUGF0aCk7XG4gICAgICAgICAgICAgICAgICAgIGlmICghaXNBYnNvbHV0ZShyZWxhdGl2ZUZyb21UbXBEaXIpICYmICFyZWxhdGl2ZUZyb21UbXBEaXIuc3RhcnRzV2l0aChgLi4ke3NlcH1gKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVzb2x2ZWQgPSByZXNvbHZlZEltYWdlUGF0aDtcbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBgSW4gbW9kZWwgZmlsZSAke2Fzc2V0LnNvdXJjZX0sYCArXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYHRoZSBpbWFnZSAke2dsVEZJbWFnZS5uYW1lfSBpcyByZXNvbHZlZCB0byAke3Jlc29sdmVkSW1hZ2VQYXRofSxgICtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAnd2hpY2ggaXMgYSBsb2NhdGlvbiBvdXQgb2YgYXNzZXQgZGlyZWN0b3J5LicgK1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICdUaGlzIGNhbiBjYXVzZSBwcm9ibGVtIGFzIHlvdXIgcHJvamVjdCBtaWdyYXRlZC4nLFxuICAgICAgICAgICAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghaW1hZ2VNZXRhLnVyaSkge1xuICAgICAgICAgICAgY29uc3Qgc3ViQXNzZXQgPSBhd2FpdCBhc3NldC5jcmVhdGVTdWJBc3NldChpbWFnZU5hbWVzW2luZGV4XSwgJ2dsdGYtZW1iZWRlZC1pbWFnZScpO1xuICAgICAgICAgICAgc3ViQXNzZXQudXNlckRhdGEuZ2x0ZkluZGV4ID0gaW5kZXg7XG4gICAgICAgICAgICBpbWFnZU1ldGEudXJpID0gc3ViQXNzZXQudXVpZDtcbiAgICAgICAgICAgIGlmIChyZXNvbHZlZCkge1xuICAgICAgICAgICAgICAgIHN1YkFzc2V0LmdldFN3YXBTcGFjZTx7IHJlc29sdmVkPzogc3RyaW5nIH0+KCkucmVzb2x2ZWQgPSByZXNvbHZlZDtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgaWYgKGdsVEZJbWFnZS51cmkgPT09IGZieE1pc3NpbmdJbWFnZVVyaSkge1xuICAgICAgICAgICAgICAgICAgICBnbFRGQ29udmVydGVyLmZieE1pc3NpbmdJbWFnZXNJZC5wdXNoKGluZGV4KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGltcG9ydFRleHR1cmVzKGFzc2V0OiBBc3NldCwgZ2xURkNvbnZlcnRlcjogR2x0ZkNvbnZlcnRlcik6IFByb21pc2U8QXJyYXk8c3RyaW5nIHwgbnVsbD4+IHtcbiAgICBjb25zdCBnbFRGVGV4dHVyZXMgPSBnbFRGQ29udmVydGVyLmdsdGYudGV4dHVyZXM7XG4gICAgaWYgKGdsVEZUZXh0dXJlcyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHJldHVybiBbXTtcbiAgICB9XG4gICAgY29uc3QgYXNzZXROYW1lcyA9IG1ha2VVbmlxdWVTdWJBc3NldE5hbWVzKGFzc2V0LmJhc2VuYW1lLCBnbFRGVGV4dHVyZXMsICd0ZXh0dXJlcycsICcudGV4dHVyZScpO1xuICAgIGNvbnN0IHRleHR1cmVBcnJheSA9IG5ldyBBcnJheShnbFRGVGV4dHVyZXMubGVuZ3RoKTtcbiAgICBmb3IgKGxldCBpbmRleCA9IDA7IGluZGV4IDwgZ2xURlRleHR1cmVzLmxlbmd0aDsgaW5kZXgrKykge1xuICAgICAgICBjb25zdCBnbFRGVGV4dHVyZSA9IGdsVEZUZXh0dXJlc1tpbmRleF07XG4gICAgICAgIGNvbnN0IG5hbWUgPSBhc3NldE5hbWVzW2luZGV4XTtcbiAgICAgICAgY29uc3Qgc3ViQXNzZXQgPSBhd2FpdCBhc3NldC5jcmVhdGVTdWJBc3NldChuYW1lLCAndGV4dHVyZScpO1xuICAgICAgICBjb25zdCBkZWZhdWx0VGV4dHVyZVVzZXJkYXRhID0gbWFrZURlZmF1bHRUZXh0dXJlMkRBc3NldFVzZXJEYXRhKCk7XG4gICAgICAgIC8vIOi/memHjOWPquaYr+iuvue9ruS4gOS4qum7mOiupOWAvO+8jOWmguaenOeUqOaIt+S/ruaUuei/h++8jOaIluiAheW3sue7j+eUn+aIkOi/h+aVsOaNru+8jOaIkeS7rOmcgOimgeWwvemHj+S/neaMgeWtmOWCqOWcqOeUqOaItyBtZXRhIOmHjOeahOaVsOaNrlxuICAgICAgICBnbFRGQ29udmVydGVyLmdldFRleHR1cmVQYXJhbWV0ZXJzKGdsVEZUZXh0dXJlLCBkZWZhdWx0VGV4dHVyZVVzZXJkYXRhKTtcbiAgICAgICAgY29uc3QgdGV4dHVyZVVzZXJkYXRhID0gc3ViQXNzZXQudXNlckRhdGEgYXMgVGV4dHVyZTJEQXNzZXRVc2VyRGF0YTtcbiAgICAgICAgc3ViQXNzZXQuYXNzaWduVXNlckRhdGEoZGVmYXVsdFRleHR1cmVVc2VyZGF0YSk7XG4gICAgICAgIGlmIChnbFRGVGV4dHVyZS5zb3VyY2UgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgY29uc3QgaW1hZ2VNZXRhID0gKGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YSkuaW1hZ2VNZXRhc1tnbFRGVGV4dHVyZS5zb3VyY2VdO1xuICAgICAgICAgICAgY29uc3QgaW1hZ2VVUkkgPSBpbWFnZU1ldGEucmVtYXAgfHwgaW1hZ2VNZXRhLnVyaTtcbiAgICAgICAgICAgIGlmICghaW1hZ2VVUkkpIHtcbiAgICAgICAgICAgICAgICBkZWxldGUgdGV4dHVyZVVzZXJkYXRhLmltYWdlVXVpZE9yRGF0YWJhc2VVcmk7XG4gICAgICAgICAgICAgICAgZGVsZXRlIHRleHR1cmVVc2VyZGF0YS5pc1V1aWQ7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnN0IGlzVXVpZCA9ICFpbWFnZVVSSS5zdGFydHNXaXRoKCdkYjovLycpO1xuICAgICAgICAgICAgICAgIHRleHR1cmVVc2VyZGF0YS5pc1V1aWQgPSBpc1V1aWQ7XG4gICAgICAgICAgICAgICAgdGV4dHVyZVVzZXJkYXRhLmltYWdlVXVpZE9yRGF0YWJhc2VVcmkgPSBpbWFnZVVSSTtcbiAgICAgICAgICAgICAgICBpZiAoIWlzVXVpZCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBpbWFnZVBhdGggPSBxdWVyeVBhdGgodGV4dHVyZVVzZXJkYXRhLmltYWdlVXVpZE9yRGF0YWJhc2VVcmkpO1xuICAgICAgICAgICAgICAgICAgICBpZiAoIWltYWdlUGF0aCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhyb3cgbmV3IEFzc2VydGlvbkVycm9yKHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBtZXNzYWdlOiBgJHt0ZXh0dXJlVXNlcmRhdGEuaW1hZ2VVdWlkT3JEYXRhYmFzZVVyaX0gaXMgbm90IGZvdW5kIGluIGFzc2V0LWRiLmAsXG4gICAgICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBzdWJBc3NldC5kZXBlbmQoaW1hZ2VQYXRoKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGV4dHVyZUFycmF5W2luZGV4XSA9IHN1YkFzc2V0LnV1aWQ7XG4gICAgfVxuICAgIHJldHVybiB0ZXh0dXJlQXJyYXk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGltcG9ydE1hdGVyaWFscyhcbiAgICBhc3NldDogQXNzZXQsXG4gICAgZ2xURkNvbnZlcnRlcjogR2x0ZkNvbnZlcnRlcixcbiAgICBhc3NldEZpbmRlcjogRGVmYXVsdEdsdGZBc3NldEZpbmRlcixcbik6IFByb21pc2U8QXJyYXk8c3RyaW5nIHwgbnVsbD4+IHtcbiAgICBjb25zdCBnbFRGTWF0ZXJpYWxzID0gZ2xURkNvbnZlcnRlci5nbHRmLm1hdGVyaWFscztcbiAgICBpZiAoZ2xURk1hdGVyaWFscyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHJldHVybiBbXTtcbiAgICB9XG4gICAgY29uc3QgeyBkdW1wTWF0ZXJpYWxzIH0gPSBhc3NldC51c2VyRGF0YSBhcyBHbFRGVXNlckRhdGE7XG4gICAgY29uc3QgYXNzZXROYW1lcyA9IG1ha2VVbmlxdWVTdWJBc3NldE5hbWVzKGFzc2V0LmJhc2VuYW1lLCBnbFRGTWF0ZXJpYWxzLCAnbWF0ZXJpYWxzJywgZHVtcE1hdGVyaWFscyA/ICcubXRsJyA6ICcubWF0ZXJpYWwnKTtcbiAgICBjb25zdCBtYXRlcmlhbEFycmF5ID0gbmV3IEFycmF5KGdsVEZNYXRlcmlhbHMubGVuZ3RoKTtcbiAgICBmb3IgKGxldCBpbmRleCA9IDA7IGluZGV4IDwgZ2xURk1hdGVyaWFscy5sZW5ndGg7IGluZGV4KyspIHtcbiAgICAgICAgLy8gY29uc3QgZ2xURk1hdGVyaWFsID0gZ2xURk1hdGVyaWFsc1tpbmRleF07XG4gICAgICAgIGlmIChkdW1wTWF0ZXJpYWxzKSB7XG4gICAgICAgICAgICBtYXRlcmlhbEFycmF5W2luZGV4XSA9IGF3YWl0IGR1bXBNYXRlcmlhbChhc3NldCwgYXNzZXRGaW5kZXIsIGdsVEZDb252ZXJ0ZXIsIGluZGV4LCBhc3NldE5hbWVzW2luZGV4XSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zdCBzdWJBc3NldCA9IGF3YWl0IGFzc2V0LmNyZWF0ZVN1YkFzc2V0KGFzc2V0TmFtZXNbaW5kZXhdLCAnZ2x0Zi1tYXRlcmlhbCcpO1xuICAgICAgICAgICAgc3ViQXNzZXQudXNlckRhdGEuZ2x0ZkluZGV4ID0gaW5kZXg7XG4gICAgICAgICAgICBtYXRlcmlhbEFycmF5W2luZGV4XSA9IHN1YkFzc2V0LnV1aWQ7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG1hdGVyaWFsQXJyYXk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGltcG9ydFNjZW5lcyhhc3NldDogQXNzZXQsIGdsVEZDb252ZXJ0ZXI6IEdsdGZDb252ZXJ0ZXIpOiBQcm9taXNlPEFycmF5PHN0cmluZz4+IHtcbiAgICBjb25zdCBnbFRGU2NlbmVzID0gZ2xURkNvbnZlcnRlci5nbHRmLnNjZW5lcztcbiAgICBpZiAoZ2xURlNjZW5lcyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHJldHVybiBbXTtcbiAgICB9XG4gICAgbGV0IGlkID0gJyc7XG4gICAgaWYgKGFzc2V0LnV1aWQycmVjeWNsZSkge1xuICAgICAgICBmb3IgKGNvbnN0IGNJRCBpbiBhc3NldC51dWlkMnJlY3ljbGUpIHtcbiAgICAgICAgICAgIGNvbnN0IGl0ZW0gPSBhc3NldC51dWlkMnJlY3ljbGVbY0lEXTtcbiAgICAgICAgICAgIGlmIChpdGVtLmltcG9ydGVyID09PSAnZ2x0Zi1zY2VuZScgJiYgJ2lkJyBpbiBpdGVtKSB7XG4gICAgICAgICAgICAgICAgaWQgPSBjSUQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgY29uc3QgYXNzZXROYW1lcyA9IG1ha2VVbmlxdWVTdWJBc3NldE5hbWVzKGFzc2V0LmJhc2VuYW1lLCBnbFRGU2NlbmVzLCAnc2NlbmVzJywgJy5wcmVmYWInKTtcbiAgICBjb25zdCBzY2VuZUFycmF5ID0gbmV3IEFycmF5KGdsVEZTY2VuZXMubGVuZ3RoKTtcbiAgICBmb3IgKGxldCBpbmRleCA9IDA7IGluZGV4IDwgZ2xURlNjZW5lcy5sZW5ndGg7IGluZGV4KyspIHtcbiAgICAgICAgY29uc3Qgc3ViQXNzZXQgPSBhd2FpdCBhc3NldC5jcmVhdGVTdWJBc3NldChhc3NldE5hbWVzW2luZGV4XSwgJ2dsdGYtc2NlbmUnLCB7XG4gICAgICAgICAgICBpZCxcbiAgICAgICAgfSk7XG4gICAgICAgIHN1YkFzc2V0LnVzZXJEYXRhLmdsdGZJbmRleCA9IGluZGV4O1xuICAgICAgICBzY2VuZUFycmF5W2luZGV4XSA9IHN1YkFzc2V0LnV1aWQ7XG4gICAgfVxuICAgIHJldHVybiBzY2VuZUFycmF5O1xufVxuXG5hc3luYyBmdW5jdGlvbiBzYXZlT3JpZ2luYWxBbmltYXRpb25zKGFzc2V0OiBBc3NldCwgZ2xURkNvbnZlcnRlcjogR2x0ZkNvbnZlcnRlciwgY29tcHJlc3M6IGJvb2xlYW4pIHtcbiAgICBjb25zdCBnbFRGQW5pbWF0aW9ucyA9IGdsVEZDb252ZXJ0ZXIuZ2x0Zi5hbmltYXRpb25zO1xuICAgIGlmICghZ2xURkFuaW1hdGlvbnMpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgZ2xURkFuaW1hdGlvbnMubWFwKGFzeW5jIChfOiBhbnksIGlBbmltYXRpb246IGFueSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYW5pbWF0aW9uID0gZ2xURkNvbnZlcnRlci5jcmVhdGVBbmltYXRpb24oaUFuaW1hdGlvbik7XG4gICAgICAgICAgICAvLyBpZiAoY29tcHJlc3MpIHtcbiAgICAgICAgICAgIC8vICAgICBjb21wcmVzc0FuaW1hdGlvbkNsaXAoYW5pbWF0aW9uKTtcbiAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgIGNvbnN0IHsgZGF0YSwgZXh0ZW5zaW9uIH0gPSBzZXJpYWxpemVGb3JMaWJyYXJ5KGFuaW1hdGlvbik7XG4gICAgICAgICAgICBjb25zdCBsaWJyYXJ5UGF0aCA9IGdldE9yaWdpbmFsQW5pbWF0aW9uTGlicmFyeVBhdGgoaUFuaW1hdGlvbik7XG5cbiAgICAgICAgICAgIC8vIEB0cy1leHBlY3QtZXJyb3JcbiAgICAgICAgICAgIGF3YWl0IGFzc2V0LnNhdmVUb0xpYnJhcnkobGlicmFyeVBhdGgsIGRhdGEpO1xuXG4gICAgICAgICAgICBjb25zdCBkZXBlbmRzID0gZ2V0RGVwZW5kVVVJRExpc3QoZGF0YSk7XG4gICAgICAgICAgICBhc3NldC5zZXREYXRhKCdkZXBlbmRzJywgZGVwZW5kcyk7XG4gICAgICAgIH0pLFxuICAgICk7XG59XG5cbnR5cGUgSW1wb3J0bGV0ID0gKGFzc2V0OiBNZXNoIHwgQW5pbWF0aW9uIHwgU2tpbiB8IE1hdGVyaWFsLCBpbmRleDogbnVtYmVyLCBuYW1lOiBzdHJpbmcpID0+IFByb21pc2U8c3RyaW5nIHwgbnVsbD47XG5cbi8vIGxvZCDphY3nva7mnIDlpJrlsYLnuqdcbmNvbnN0IG1heExvZExldmVsID0gNztcblxuLy8g6buY6K6kIGxvZCDlsYLnuqfnmoRcbmNvbnN0IGRlZmF1bHRMT0RzT3B0aW9ucyA9IHtcbiAgICBzY3JlZW5SYXRpbzogMCxcbiAgICBmYWNlQ291bnQ6IDAsXG59O1xuXG4vLyDpgJLlvZLmn6Xor6LoioLngrnkuIvmiYDmnIkgbWVzaCDnmoTlh4/pnaLmlbBcbmFzeW5jIGZ1bmN0aW9uIGRlZXBGaW5kTWVzaFJlbmRlcmVyKG5vZGU6IE5vZGUsIGdsVEZDb252ZXJ0ZXI6IEdsdGZDb252ZXJ0ZXIsIGxvZExldmVsOiBudW1iZXIsIGdlbmVyYXRlTGlnaHRtYXBVVk5vZGU/OiBib29sZWFuKSB7XG4gICAgY29uc3QgbWVzaFJlbmRlcmVycyA9IG5vZGUuZ2V0Q29tcG9uZW50cyhNZXNoUmVuZGVyZXIpO1xuICAgIGxldCBtZXNoUmVuZGVyZXJUcmlhbmdsZUNvdW50ID0gMDtcbiAgICBpZiAobWVzaFJlbmRlcmVycyAmJiBtZXNoUmVuZGVyZXJzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgZm9yIChjb25zdCBtZXNoUmVuZGVyZXIgb2YgbWVzaFJlbmRlcmVycykge1xuICAgICAgICAgICAgaWYgKG1lc2hSZW5kZXJlci5tZXNoICYmIG1lc2hSZW5kZXJlci5tZXNoLnV1aWQpIHtcbiAgICAgICAgICAgICAgICBsZXQgbWVzaFRyaWFuZ2xlQ291bnQgPSAwO1xuICAgICAgICAgICAgICAgIGNvbnN0IG1lc2hNZXRhID0gYXNzZXRRdWVyeS5xdWVyeUFzc2V0TWV0YShtZXNoUmVuZGVyZXIubWVzaC51dWlkKTtcbiAgICAgICAgICAgICAgICAvLyDlpoLmnpwgZmJ4IOiHqui6q+WQq+aciSBsb2TvvIxtZXNoTWV0YSDph4zorrDlvZXnm7jlupTnmoQgbG9kIOWxgue6p1xuICAgICAgICAgICAgICAgIG1lc2hNZXRhIS51c2VyRGF0YS5sb2RMZXZlbCA9IGxvZExldmVsO1xuICAgICAgICAgICAgICAgIC8vIOiOt+WPliBtZXNoIOmdouaVsFxuICAgICAgICAgICAgICAgIGNvbnN0IG1lc2ggPSBnbFRGQ29udmVydGVyLmNyZWF0ZU1lc2gobWVzaE1ldGEhLnVzZXJEYXRhLmdsdGZJbmRleCwgZ2VuZXJhdGVMaWdodG1hcFVWTm9kZSk7XG4gICAgICAgICAgICAgICAgbWVzaC5zdHJ1Y3QucHJpbWl0aXZlcz8uZm9yRWFjaCgoc3ViTWVzaDogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChzdWJNZXNoICYmIHN1Yk1lc2guaW5kZXhWaWV3KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBtZXNoVHJpYW5nbGVDb3VudCArPSBzdWJNZXNoLmluZGV4Vmlldy5jb3VudDtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIG1lc2hSZW5kZXJlclRyaWFuZ2xlQ291bnQgKz0gbWVzaFRyaWFuZ2xlQ291bnQgLyAzO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIGlmIChub2RlLmNoaWxkcmVuICYmIG5vZGUuY2hpbGRyZW4ubGVuZ3RoID4gMCkge1xuICAgICAgICBmb3IgKGNvbnN0IGNoaWxkTm9kZSBvZiBub2RlLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICBjb25zdCBjaGlsZENvdW50OiBudW1iZXIgPSBhd2FpdCBkZWVwRmluZE1lc2hSZW5kZXJlcihjaGlsZE5vZGUsIGdsVEZDb252ZXJ0ZXIsIGxvZExldmVsLCBnZW5lcmF0ZUxpZ2h0bWFwVVZOb2RlKTtcbiAgICAgICAgICAgIHJldHVybiBtZXNoUmVuZGVyZXJUcmlhbmdsZUNvdW50ICsgY2hpbGRDb3VudDtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbWVzaFJlbmRlcmVyVHJpYW5nbGVDb3VudDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gbG9hZExPRHMoZ2x0ZlVzZXJEYXRhOiBHbFRGVXNlckRhdGEsIHNjZW5lTm9kZTogTm9kZSwgZ2x0ZkNvbnZlcnRlcjogR2x0ZkNvbnZlcnRlcikge1xuICAgIGNvbnN0IExPRHNPcHRpb25BcnI6IExPRHNPcHRpb25bXSA9IFtdO1xuICAgIGNvbnN0IHRyaWFuZ2xlQ291bnRzOiBudW1iZXJbXSA9IFtdO1xuICAgIC8vIOiOt+WPluaooeWei+S7pSBMT0QjIOe7k+WwvueahOiKgueCue+8jOiuoeeulyBsb2Qg5bGC57qn6IqC54K55LiL55qE5omA5pyJIG1lc2gg55qE5YeP6Z2i5pWw5oC75ZKMXG4gICAgZm9yIChjb25zdCBjaGlsZCBvZiBzY2VuZU5vZGUuY2hpbGRyZW4pIHtcbiAgICAgICAgY29uc3QgbG9kQXJyID0gL0xPRChcXGQrKSQvaS5leGVjKGNoaWxkLm5hbWUpO1xuICAgICAgICBpZiAobG9kQXJyICYmIGxvZEFyci5sZW5ndGggPiAxKSB7XG4gICAgICAgICAgICBjb25zdCBpbmRleCA9IHBhcnNlSW50KGxvZEFyclsxXSwgMTApO1xuICAgICAgICAgICAgLy8g5Y+q5Y+WIDcg5bGCXG4gICAgICAgICAgICBpZiAoaW5kZXggPD0gbWF4TG9kTGV2ZWwpIHtcbiAgICAgICAgICAgICAgICBMT0RzT3B0aW9uQXJyW2luZGV4XSA9IExPRHNPcHRpb25BcnJbaW5kZXhdIHx8IE9iamVjdC5hc3NpZ24oe30sIGRlZmF1bHRMT0RzT3B0aW9ucyk7XG4gICAgICAgICAgICAgICAgdHJpYW5nbGVDb3VudHNbaW5kZXhdID1cbiAgICAgICAgICAgICAgICAgICAgKHRyaWFuZ2xlQ291bnRzW2luZGV4XSB8fCAwKSArXG4gICAgICAgICAgICAgICAgICAgIChhd2FpdCBkZWVwRmluZE1lc2hSZW5kZXJlcihjaGlsZCwgZ2x0ZkNvbnZlcnRlciwgaW5kZXgsIGdsdGZVc2VyRGF0YS5nZW5lcmF0ZUxpZ2h0bWFwVVZOb2RlKSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoTE9Ec09wdGlvbkFyci5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IG1heExvZCA9IE1hdGgubWF4KC4uLk9iamVjdC5rZXlzKExPRHNPcHRpb25BcnIpLm1hcCgoa2V5OiBzdHJpbmcpID0+ICtrZXkpKTtcbiAgICAgICAgLy8g5bGP5Y2g5q+U5LuOIDAuMjUg6YCQ57qn5YeP5Y2KXG4gICAgICAgIGxldCBzY3JlZW5SYXRpbyA9IDAuMjU7XG4gICAgICAgIGZvciAobGV0IGluZGV4ID0gMDsgaW5kZXggPCBtYXhMb2Q7IGluZGV4KyspIHtcbiAgICAgICAgICAgIC8vIOWhq+WFhSBMT0Qg5bGC57qn77yMbWF4TG9kIOWxgue6p+iCr+WumuWtmOWcqFxuICAgICAgICAgICAgaWYgKCFMT0RzT3B0aW9uQXJyW2luZGV4XSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoYE5vIG1lc2ggbmFtZSBhcmUgZW5kaW5nIHdpdGggTE9EJHtpbmRleH1gKTtcbiAgICAgICAgICAgICAgICBMT0RzT3B0aW9uQXJyW2luZGV4XSA9IE9iamVjdC5hc3NpZ24oe30sIGRlZmF1bHRMT0RzT3B0aW9ucyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIOiuoeeulyBzY3JlZW5SYXRpbyBmYWNlQ291bnRcbiAgICAgICAgICAgIExPRHNPcHRpb25BcnJbaW5kZXhdLnNjcmVlblJhdGlvID0gc2NyZWVuUmF0aW87XG4gICAgICAgICAgICBzY3JlZW5SYXRpbyAvPSAyO1xuICAgICAgICAgICAgLy8g5q+P5Liq5bGC57qnIHRyaWFuZ2xlIOWSjCBMT0QwIOeahOavlOWAvFxuICAgICAgICAgICAgaWYgKHRyaWFuZ2xlQ291bnRzWzBdICE9PSAwKSB7XG4gICAgICAgICAgICAgICAgTE9Ec09wdGlvbkFycltpbmRleF0uZmFjZUNvdW50ID0gdHJpYW5nbGVDb3VudHNbaW5kZXhdIC8gdHJpYW5nbGVDb3VudHNbMF07XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gc2NyZWVuUmF0aW8g5pyA5ZCO5LiA5bGC5bCP5LqOIDEl77yM5Lul6K6h566X57uT5p6c5Li65YeG44CC5aaC5p6c5aSn5LqOMe+8jOWImeeUqCAxJSDkvZzkuLrmnIDlkI7kuIDkuKrlsYLnuqfnmoTlsY/ljaDmr5RcbiAgICAgICAgTE9Ec09wdGlvbkFyclttYXhMb2RdLnNjcmVlblJhdGlvID0gc2NyZWVuUmF0aW8gPCAwLjAxID8gc2NyZWVuUmF0aW8gOiAwLjAxO1xuICAgICAgICBMT0RzT3B0aW9uQXJyW21heExvZF0uZmFjZUNvdW50ID0gdHJpYW5nbGVDb3VudHNbMF0gPyB0cmlhbmdsZUNvdW50c1ttYXhMb2RdIC8gdHJpYW5nbGVDb3VudHNbMF0gOiAwO1xuICAgIH1cblxuICAgIHJldHVybiBMT0RzT3B0aW9uQXJyO1xufVxuXG5hc3luYyBmdW5jdGlvbiBnZW5lcmF0ZURlZmF1bHRMT0RzT3B0aW9uKCkge1xuICAgIGNvbnN0IExPRHNPcHRpb25BcnI6IExPRHNPcHRpb25bXSA9IFtdO1xuICAgIC8vIOeUn+aIkOm7mOiupCBzY3JlZW5SYXRpbyBmYWNlQ291bnRcbiAgICBjb25zdCBkZWZhdWx0U2NyZWVuUmF0aW9BcnIgPSBbMC4yNSwgMC4xMjUsIDAuMDFdLFxuICAgICAgICBkZWZhdWx0RmFjZUNvdW50QXJyID0gWzEsIDAuMjUsIDAuMV07XG4gICAgZm9yIChsZXQgaW5kZXggPSAwOyBpbmRleCA8IDM7IGluZGV4KyspIHtcbiAgICAgICAgTE9Ec09wdGlvbkFycltpbmRleF0gPSB7XG4gICAgICAgICAgICBzY3JlZW5SYXRpbzogZGVmYXVsdFNjcmVlblJhdGlvQXJyW2luZGV4XSxcbiAgICAgICAgICAgIGZhY2VDb3VudDogZGVmYXVsdEZhY2VDb3VudEFycltpbmRleF0sXG4gICAgICAgIH07XG4gICAgfVxuICAgIHJldHVybiBMT0RzT3B0aW9uQXJyO1xufVxuXG4vKipcbiAqIOS4umdsVEblrZDotYTmupDmlbDnu4TkuK3nmoTmiYDmnInlrZDotYTmupDnlJ/miJDlnKjlrZDotYTmupDmlbDnu4TkuK3ni6zkuIDml6DkuoznmoTlkI3lrZfvvIzov5nkuKrlkI3lrZflj6/nlKjkvZxFZGl0b3JBc3NldOeahOWQjeensOS7peWPiuaWh+S7tuezu+e7n+S4iueahOaWh+S7tuWQjeOAglxuICogQHBhcmFtIGdsdGZGaWxlQmFzZU5hbWUgZ2xURuaWh+S7tuWQje+8jOS4jeWQq+aJqeWxleWQjemDqOWIhuOAglxuICogQHBhcmFtIGFzc2V0c0FycmF5IGdsVEblrZDotYTmupDmlbDnu4TjgIJcbiAqIEBwYXJhbSBleHRlbnNpb24g6ZmE5Yqg55qE5omp5bGV5ZCN44CC6K+l5omp5bGV5ZCN5bCG5L2c5Li65ZCO57yA6ZmE5Yqg5Yiw57uT5p6c5ZCN5a2X5LiK44CCXG4gKiBAcGFyYW0gb3B0aW9ucy5wcmVmZXJlZEZpbGVCYXNlTmFtZSDlsL3lj6/og73lnLDkvb/nlKhnbFRG5paH5Lu25pys6Lqr55qE5ZCN5a2X6ICM5LiN5pivZ2xURuWtkOi1hOa6kOacrOi6q+eahOWQjeensOadpeeUn+aIkOe7k+aenOOAglxuICovXG5mdW5jdGlvbiBtYWtlVW5pcXVlU3ViQXNzZXROYW1lcyhcbiAgICBnbHRmRmlsZUJhc2VOYW1lOiBzdHJpbmcsXG4gICAgYXNzZXRzQXJyYXk6IEdsdGZTdWJBc3NldFtdLFxuICAgIGZpbmRlcktpbmQ6IE15RmluZGVyS2luZCB8ICdpbWFnZXMnLFxuICAgIGV4dGVuc2lvbjogc3RyaW5nLFxuKSB7XG4gICAgY29uc3QgZ2V0QmFzZU5hbWVJZk5vTmFtZSA9ICgpID0+IHtcbiAgICAgICAgc3dpdGNoIChmaW5kZXJLaW5kKSB7XG4gICAgICAgICAgICBjYXNlICdhbmltYXRpb25zJzpcbiAgICAgICAgICAgICAgICByZXR1cm4gJ1VubmFtZWRBbmltYXRpb24nO1xuICAgICAgICAgICAgY2FzZSAnaW1hZ2VzJzpcbiAgICAgICAgICAgICAgICByZXR1cm4gJ1VubmFtZWRJbWFnZSc7XG4gICAgICAgICAgICBjYXNlICdtZXNoZXMnOlxuICAgICAgICAgICAgICAgIHJldHVybiAnVW5uYW1lZE1lc2gnO1xuICAgICAgICAgICAgY2FzZSAnbWF0ZXJpYWxzJzpcbiAgICAgICAgICAgICAgICByZXR1cm4gJ1VubmFtZWRNYXRlcmlhbCc7XG4gICAgICAgICAgICBjYXNlICdza2VsZXRvbnMnOlxuICAgICAgICAgICAgICAgIHJldHVybiAnVW5uYW1lZFNrZWxldG9uJztcbiAgICAgICAgICAgIGNhc2UgJ3RleHR1cmVzJzpcbiAgICAgICAgICAgICAgICByZXR1cm4gJ1VubmFtZWRUZXh0dXJlJztcbiAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuICdVbm5hbWVkJztcbiAgICAgICAgfVxuICAgIH07XG5cbiAgICBsZXQgbmFtZXMgPSBhc3NldHNBcnJheS5tYXAoKGFzc2V0KSA9PiB7XG4gICAgICAgIGxldCB1bmNoZWNrZWQ6IHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGZpbmRlcktpbmQgPT09ICdzY2VuZXMnKSB7XG4gICAgICAgICAgICB1bmNoZWNrZWQgPSBnbHRmRmlsZUJhc2VOYW1lO1xuICAgICAgICB9IGVsc2UgaWYgKHR5cGVvZiBhc3NldC5uYW1lID09PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgdW5jaGVja2VkID0gYXNzZXQubmFtZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHVuY2hlY2tlZCA9IGdldEJhc2VOYW1lSWZOb05hbWUoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdW5jaGVja2VkO1xuICAgIH0pO1xuXG4gICAgaWYgKCFpc0RpZmZlcldpdGhFYWNoT3RoZXIobmFtZXMgYXMgc3RyaW5nW10pKSB7XG4gICAgICAgIGxldCB0YWlsID0gJy0nO1xuXG4gICAgICAgIHdoaWxlICh0cnVlKSB7XG5cbiAgICAgICAgICAgIGlmIChuYW1lcy5ldmVyeSgobmFtZSkgPT4gIW5hbWUhLmVuZHNXaXRoKHRhaWwpKSkge1xuXG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0YWlsICs9ICctJztcbiAgICAgICAgfVxuICAgICAgICBuYW1lcyA9IG5hbWVzLm1hcCgobmFtZSwgaW5kZXgpID0+IG5hbWUgKyBgJHt0YWlsfSR7aW5kZXh9YCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIG5hbWVzLm1hcCgobmFtZSkgPT4gbmFtZSArIGV4dGVuc2lvbik7XG59XG5cbmZ1bmN0aW9uIGlzRGlmZmVyV2l0aEVhY2hPdGhlcih2YWx1ZXM6IHN0cmluZ1tdKSB7XG4gICAgaWYgKHZhbHVlcy5sZW5ndGggPj0gMikge1xuICAgICAgICBjb25zdCBzb3J0ZWQgPSB2YWx1ZXMuc2xpY2UoKS5zb3J0KCk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc29ydGVkLmxlbmd0aCAtIDE7ICsraSkge1xuICAgICAgICAgICAgaWYgKHNvcnRlZFtpXSA9PT0gc29ydGVkW2kgKyAxXSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gdHJ1ZTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gbWlncmF0ZUltYWdlTG9jYXRpb25zKGFzc2V0OiBBc3NldCkge1xuICAgIGludGVyZmFjZSBJbWFnZURldGFpbCB7XG4gICAgICAgIHV1aWRPckRhdGFiYXNlVXJpOiBzdHJpbmc7XG4gICAgICAgIGVtYmVkZWQ6IGJvb2xlYW47XG4gICAgfVxuXG4gICAgaW50ZXJmYWNlIE9sZE1ldGEge1xuICAgICAgICBpbWFnZUxvY2F0aW9ucz86IFJlY29yZDxcbiAgICAgICAgICAgIHN0cmluZyxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAvLyDmqKHlnovmlofku7bkuK3or6Xlm77niYfnmoTot6/lvoTkv6Hmga/jgIJcbiAgICAgICAgICAgICAgICBvcmlnaW5hbFBhdGg/OiBzdHJpbmcgfCBudWxsO1xuXG4gICAgICAgICAgICAgICAgLy8g55So5oi36K6+572u55qE5Zu+54mH6Lev5b6E77yMRGF0YWJhc2UtdXJsIOW9ouW8j+OAglxuICAgICAgICAgICAgICAgIHRhcmdldERhdGFiYXNlVXJsOiBzdHJpbmcgfCBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICA+O1xuXG4gICAgICAgIGFzc2V0RmluZGVyPzoge1xuICAgICAgICAgICAgaW1hZ2VzPzogQXJyYXk8SW1hZ2VEZXRhaWwgfCBudWxsPjtcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICBjb25zdCBvbGRNZXRhID0gYXNzZXQubWV0YS51c2VyRGF0YSBhcyBPbGRNZXRhO1xuICAgIGNvbnN0IGltYWdlTWV0YXM6IEltYWdlTWV0YVtdID0gW107XG4gICAgaWYgKG9sZE1ldGEuaW1hZ2VMb2NhdGlvbnMpIHtcbiAgICAgICAgY29uc3QgeyBpbWFnZUxvY2F0aW9ucyB9ID0gb2xkTWV0YTtcbiAgICAgICAgZm9yIChjb25zdCBpbWFnZU5hbWUgb2YgT2JqZWN0LmtleXMoaW1hZ2VMb2NhdGlvbnMpKSB7XG4gICAgICAgICAgICBjb25zdCBpbWFnZUxvY2F0aW9uID0gaW1hZ2VMb2NhdGlvbnNbaW1hZ2VOYW1lXTtcbiAgICAgICAgICAgIGlmIChpbWFnZUxvY2F0aW9uLnRhcmdldERhdGFiYXNlVXJsKSB7XG4gICAgICAgICAgICAgICAgaW1hZ2VNZXRhcy5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgbmFtZTogaW1hZ2VOYW1lLFxuICAgICAgICAgICAgICAgICAgICByZW1hcDogaW1hZ2VMb2NhdGlvbi50YXJnZXREYXRhYmFzZVVybCxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBkZWxldGUgb2xkTWV0YS5pbWFnZUxvY2F0aW9ucztcbiAgICB9XG4gICAgKGFzc2V0Lm1ldGEudXNlckRhdGEgYXMgR2xURlVzZXJEYXRhKS5pbWFnZU1ldGFzID0gaW1hZ2VNZXRhcztcblxuICAgIGlmIChvbGRNZXRhLmFzc2V0RmluZGVyICYmIG9sZE1ldGEuYXNzZXRGaW5kZXIuaW1hZ2VzKSB7XG4gICAgICAgIGRlbGV0ZSBvbGRNZXRhLmFzc2V0RmluZGVyLmltYWdlcztcbiAgICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIG1pZ3JhdGVJbWFnZVJlbWFwKGFzc2V0OiBBc3NldCkge1xuICAgIGNvbnN0IG9sZE1ldGEgPSBhc3NldC5tZXRhLnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcbiAgICBpZiAoIW9sZE1ldGEuaW1hZ2VNZXRhcykge1xuICAgICAgICByZXR1cm47XG4gICAgfVxuICAgIGZvciAoY29uc3QgaW1hZ2VNZXRhIG9mIG9sZE1ldGEuaW1hZ2VNZXRhcykge1xuICAgICAgICBjb25zdCB7IHJlbWFwIH0gPSBpbWFnZU1ldGE7XG4gICAgICAgIGlmICghcmVtYXApIHtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgdXVpZCA9IHF1ZXJ5VVVJRChyZW1hcCk7XG4gICAgICAgIGlmICghdXVpZCkge1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpbWFnZU1ldGEucmVtYXAgPSB1dWlkO1xuICAgICAgICB9XG4gICAgfVxufVxuLyoqXG4gKiDlpoLmnpzkvb/nlKjkuoYgZHVtcE1hdGVyaWFs77yM5bm25LiU55Sf5oiQ55uu5b2V5bim5pyJIEZCWFxuICog5bCx6ZyA6KaB5pS55ZCN77yM5bm26YeN5paw5a+85YWl5paw55qEIG1hdGVyaWFsXG4gKiBAcGFyYW0gYXNzZXQgZ2x0ZiDotYTmupBcbiAqL1xuYXN5bmMgZnVuY3Rpb24gbWlncmF0ZUR1bXBNYXRlcmlhbChhc3NldDogQXNzZXQpIHtcbiAgICBpZiAoIWFzc2V0LnVzZXJEYXRhLmR1bXBNYXRlcmlhbHMgfHwgYXNzZXQudXNlckRhdGEubWF0ZXJpYWxEdW1wRGlyKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgb2xkID0gcGF0aC5qb2luKGFzc2V0LnNvdXJjZSwgYC4uL01hdGVyaWFscyR7YXNzZXQuYmFzZW5hbWV9LkZCWGApO1xuICAgIGNvbnN0IG9sZE1ldGEgPSBwYXRoLmpvaW4oYXNzZXQuc291cmNlLCBgLi4vTWF0ZXJpYWxzJHthc3NldC5iYXNlbmFtZX0uRkJYLm1ldGFgKTtcbiAgICBjb25zdCBjdXJyZW50ID0gcGF0aC5qb2luKGFzc2V0LnNvdXJjZSwgYC4uL01hdGVyaWFscyR7YXNzZXQuYmFzZW5hbWV9YCk7XG4gICAgY29uc3QgY3VycmVudE1ldGEgPSBwYXRoLmpvaW4oYXNzZXQuc291cmNlLCBgLi4vTWF0ZXJpYWxzJHthc3NldC5iYXNlbmFtZX0ubWV0YWApO1xuICAgIGlmIChmcy5leGlzdHNTeW5jKG9sZCkgJiYgIWZzLmV4aXN0c1N5bmMoY3VycmVudCkpIHtcbiAgICAgICAgZnMucmVuYW1lU3luYyhvbGQsIGN1cnJlbnQpO1xuICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyhvbGRNZXRhKSkge1xuICAgICAgICAgICAgZnMucmVuYW1lU3luYyhvbGRNZXRhLCBjdXJyZW50TWV0YSk7XG4gICAgICAgIH1cbiAgICAgICAgYXNzZXQuX2Fzc2V0REIucmVmcmVzaChjdXJyZW50KTtcbiAgICB9XG59XG5cbi8qKlxuICog5LuOIEZCWCDlr7zlhaXlmaggMi4wIOW8gOWni++8jOaWsOWinuS6hiBgbGVnYWN5RmJ4SGFuZGxlcmAg5a2X5q6155So5p2l56Gu5a6a5pivXG4gKiDkvb/nlKjml6fnmoQgYEZCWDJnbFRGYCDov5jmmK8gYEZCWC1nbFRGLWNvbnZg44CCXG4gKiDlvZPkvY7kuo4gMi4wIOeJiOacrOeahOi1hOa6kOi/geenu+S4iuadpeaXtu+8jOm7mOiupOS9v+eUqOaXp+eJiOacrOeahOOAglxuICog5L2G5piv5omA5pyJ5paw6LWE5rqQ55qE5Yib5bu65bCG5L2/55So5paw54mI5pys55qE44CCXG4gKi9cbmFzeW5jIGZ1bmN0aW9uIG1pZ3JhdGVGYnhDb252ZXJ0ZXJTZWxlY3Rvcihhc3NldDogQXNzZXQpIHtcbiAgICBpZiAoYXNzZXQuZXh0bmFtZSAhPT0gJy5mYngnKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgKGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YSkubGVnYWN5RmJ4SW1wb3J0ZXIgPSB0cnVlO1xufVxuXG4vKipcbiAqIEZCWCDlr7zlhaXlmaggdjEuMC4wLWFscGhhLjEyIOW8gOWni+W8leWFpeS6hiBgLS11bml0LWNvbnZlcnNpb25gIOmAiemhue+8jOW5tuS4lOm7mOiupOS9v+eUqOS6hiBgZ2VvbWV0cnktbGV2ZWxg77yMXG4gKiDogIzkuYvliY3kvb/nlKjnmoTmmK8gYGhpZXJhcmNoeS1sZXZlbGDjgIJcbiAqXG4gKiBAcGFyYW0gYXNzZXRcbiAqL1xuYXN5bmMgZnVuY3Rpb24gbWlncmF0ZUZieENvbnZlcnRlclVuaXRDb252ZXJzaW9uKGFzc2V0OiBBc3NldCkge1xuICAgIGlmIChhc3NldC5leHRuYW1lICE9PSAnLmZieCcpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcbiAgICBpZiAodXNlckRhdGEubGVnYWN5RmJ4SW1wb3J0ZXIpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICAvLyBAdHMtaWdub3JlXG4gICAgKHVzZXJEYXRhLmZieCA/Pz0ge30pLnVuaXRDb252ZXJzaW9uID0gJ2hpZXJhcmNoeS1sZXZlbCc7XG59XG5cbi8qKlxuICogRkJYIOWvvOWFpeWZqCB2MS4wLjAtYWxwaGEuMjcg5byA5aeL5byV5YWl5LqGIGAtLXByZWZlci1sb2NhbC10aW1lLXNwYW5gIOmAiemhue+8jOW5tuS4lOm7mOiupOS9v+eUqOS6hiBgdHJ1ZWDvvIxcbiAqIOiAjOS5i+WJjeS9v+eUqOeahOaYryBgZmFsc2Vg44CCXG4gKlxuICogQHBhcmFtIGFzc2V0XG4gKi9cbmFzeW5jIGZ1bmN0aW9uIG1pZ3JhdGVGYnhDb252ZXJ0ZXJQcmVmZXJMb2NhbFRpbWVTcGFuKGFzc2V0OiBBc3NldCkge1xuICAgIGlmIChhc3NldC5leHRuYW1lICE9PSAnLmZieCcpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcbiAgICBpZiAodXNlckRhdGEubGVnYWN5RmJ4SW1wb3J0ZXIpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICAvLyBAdHMtaWdub3JlXG4gICAgKHVzZXJEYXRhLmZieCA/Pz0ge30pLnByZWZlckxvY2FsVGltZVNwYW4gPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBGQlgg5a+85YWl5ZmoIDMuNS4xIOW8leWFpeS6hiBgc21hcnRNYXRlcmlhbEVuYWJsZWRgIOWxnuaApyzov5nkuKrlsZ7mgKflnKjml6fniYjmnKznmoTotYTmupDkuK3mmK/pu5jorqTlhbPpl63nmoQuXG4gKlxuICogQHBhcmFtIGFzc2V0XG4gKi9cbmFzeW5jIGZ1bmN0aW9uIG1pZ3JhdGVTbWFydE1hdGVyaWFsRW5hYmxlZChhc3NldDogQXNzZXQpIHtcbiAgICBpZiAoYXNzZXQuZXh0bmFtZSAhPT0gJy5mYngnKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgdXNlckRhdGEgPSBhc3NldC51c2VyRGF0YSBhcyBHbFRGVXNlckRhdGE7XG4gICAgKHVzZXJEYXRhLmZieCA/Pz0ge30pLnNtYXJ0TWF0ZXJpYWxFbmFibGVkID0gZmFsc2U7XG59XG5cbi8qKlxuICog5ZyoIDMuNi5477yMZ2xURiDkuZ/pnIDopoHlop7liqAgYHByb21vdGVTaW5nbGVSb290Tm9kZWAg6YCJ6aG544CC5omA5Lul5oiR5Lus5oqK5LmL5YmN5LiT5bGe5LqOIEZCWCDnmoTnm7TmjqXov4Hnp7vov4fmnaXjgIJcbiAqIOinge+8mmh0dHBzOi8vZ2l0aHViLmNvbS9jb2Nvcy9jb2Nvcy1lbmdpbmUvaXNzdWVzLzExODU4XG4gKi9cbmFzeW5jIGZ1bmN0aW9uIG1pZ3JhdGVGQlhQcm9tb3RlU2luZ2xlUm9vdE5vZGUoYXNzZXQ6IEFzc2V0KSB7XG4gICAgaWYgKGFzc2V0LmV4dG5hbWUgIT09ICcuZmJ4Jykge1xuICAgICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIOi/geenu+WJjeeahCBVc2VyRGF0YSDmlbDmja7moLzlvI9cbiAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIE9taXQ8R2xURlVzZXJEYXRhLCAnZmJ4Jz4gJiB7XG4gICAgICAgIGZieD86IE5vbk51bGxhYmxlPEdsVEZVc2VyRGF0YVsnZmJ4J10+ICYge1xuICAgICAgICAgICAgcHJvbW90ZVNpbmdsZVJvb3ROb2RlPzogYm9vbGVhbjtcbiAgICAgICAgfTtcbiAgICB9O1xuICAgIGlmICh1c2VyRGF0YS5mYng/LnByb21vdGVTaW5nbGVSb290Tm9kZSkge1xuICAgICAgICB1c2VyRGF0YS5wcm9tb3RlU2luZ2xlUm9vdE5vZGUgPSB1c2VyRGF0YS5mYngucHJvbW90ZVNpbmdsZVJvb3ROb2RlO1xuICAgICAgICBkZWxldGUgdXNlckRhdGEuZmJ4LnByb21vdGVTaW5nbGVSb290Tm9kZTtcbiAgICB9XG59XG5cbi8qKlxuICogMy43LjAg5byV5YWl5LqG5paw55qE5YeP6Z2i566X5rOV77yM6YCJ6aG55LiO5LmL5YmN5a6M5YWo5LiN5ZCM77yM6ZyA6KaB5a+55a2X5q615a2Y5YKo5YGa6LCD5pW0XG4gKiBAcGFyYW0gYXNzZXRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG1pZ3JhdGVNZXNoT3B0aW1pemVyT3B0aW9uKGFzc2V0OiBBc3NldCkge1xuICAgIGNvbnN0IHVzZXJEYXRhID0gYXNzZXQudXNlckRhdGEgYXMgR2xURlVzZXJEYXRhO1xuICAgIC8vIOS9v+eUqOi/h+WOn+adpeeahOWHj+mdoueul+azle+8jOWFiOS/neWtmOaVsOaNru+8jOWGjeenu+mZpOaXp+aVsOaNrlxuICAgIGlmICghdXNlckRhdGEubWVzaE9wdGltaXplcikge1xuICAgICAgICByZXR1cm47XG4gICAgfVxuICAgIHVzZXJEYXRhLm1lc2hPcHRpbWl6ZXIgPSB7XG4gICAgICAgIGFsZ29yaXRobTogJ2dsdGZwYWNrJyxcbiAgICAgICAgZW5hYmxlOiB0cnVlLFxuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGdsdGZwYWNrT3B0aW9uczogdXNlckRhdGEubWVzaE9wdGltaXplck9wdGlvbnMgfHwge30sXG4gICAgfTtcbiAgICAvLyDnm7TmjqXnp7vpmaTml6fmlbDmja5cbiAgICAvLyBAdHMtaWdub3JlXG4gICAgZGVsZXRlIHVzZXJEYXRhLm1lc2hPcHRpbWl6ZXJPcHRpb25zO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbWlncmF0ZUZieE1hdGNoTWVzaE5hbWVzKGFzc2V0OiBBc3NldCkge1xuICAgIGlmIChhc3NldC5leHRuYW1lICE9PSAnLmZieCcpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEdsVEZVc2VyRGF0YTtcbiAgICAodXNlckRhdGEuZmJ4ID8/PSB7fSkubWF0Y2hNZXNoTmFtZXMgPSBmYWxzZTtcbn1cblxuLyoqXG4gKiAzLjguMSDlvJXlhaXkuobmlrDnmoTlh4/pnaLpgInpobnvvIzpnIDopoHlr7nlrZfmrrXlrZjlgqjlgZrosIPmlbRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG1pZ3JhdGVNZXNoU2ltcGxpZnlPcHRpb24oYXNzZXQ6IEFzc2V0KSB7XG4gICAgY29uc3QgdXNlckRhdGEgPSBhc3NldC51c2VyRGF0YSBhcyBHbFRGVXNlckRhdGE7XG4gICAgLy8g5L2/55So6L+H5Y6f5p2l55qE5YeP6Z2i566X5rOV77yM5YWI5L+d5a2Y5pWw5o2u77yM5YaN56e76Zmk5pen5pWw5o2uXG4gICAgaWYgKCF1c2VyRGF0YS5tZXNoT3B0aW1pemVyKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBvcHRpbWl6ZXIgPSB1c2VyRGF0YS5tZXNoT3B0aW1pemVyO1xuICAgIGNvbnN0IG9wdGlvbnMgPSBvcHRpbWl6ZXIuc2ltcGxpZnlPcHRpb25zO1xuXG4gICAgdXNlckRhdGEubWVzaFNpbXBsaWZ5ID0ge1xuICAgICAgICBlbmFibGU6IG9wdGltaXplci5lbmFibGUsXG4gICAgICAgIHRhcmdldFJhdGlvOiBvcHRpb25zPy50YXJnZXRSYXRpbyB8fCAxLFxuICAgIH07XG5cbiAgICBkZWxldGUgdXNlckRhdGEubWVzaE9wdGltaXplcjtcbn1cbiJdfQ==