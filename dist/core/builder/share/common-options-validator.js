"use strict";
/**
 * 校验构建通用配置参数
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.overwriteModuleConfig = void 0;
exports.checkScenes = checkScenes;
exports.checkStartScene = checkStartScene;
exports.calcValidOutputName = calcValidOutputName;
exports.checkConflict = checkConflict;
exports.generateNewOutputName = generateNewOutputName;
exports.checkBuildPathIsInvalid = checkBuildPathIsInvalid;
exports.getDefaultScenes = getDefaultScenes;
exports.getDefaultStartScene = getDefaultStartScene;
exports.checkBuildCommonOptionsByKey = checkBuildCommonOptionsByKey;
exports.checkBuildCommonOptions = checkBuildCommonOptions;
exports.checkBundleCompressionSetting = checkBundleCompressionSetting;
exports.handleOverwriteProjectSettings = handleOverwriteProjectSettings;
exports.checkProjectSetting = checkProjectSetting;
const path_1 = require("path");
const bundle_utils_1 = require("./bundle-utils");
const validator_manager_1 = require("./validator-manager");
const platforms_options_1 = require("./platforms-options");
const i18n_1 = __importDefault(require("../../base/i18n"));
const utils_1 = __importDefault(require("../../base/utils"));
const asset_1 = __importDefault(require("../../assets/manager/asset"));
const engine_1 = require("../../engine");
const builder_config_1 = require("./builder-config");
exports.overwriteModuleConfig = {
    physics: {
        match: (key) => {
            return key.startsWith('physics-') && !key.startsWith('physics-2d');
        },
        default: 'inherit-project-setting',
    },
    'physics-2d': {
        match: (key) => {
            return key.startsWith('physics-2d-');
        },
        default: 'inherit-project-setting',
    },
};
/**
 * 校验场景数据
 * @returns 校验结果
 * @param scenes
 */
function checkScenes(scenes) {
    if (!Array.isArray(scenes) || !scenes.length) {
        return new Error('Scenes is empty');
    }
    const validScenes = scenes.filter((scene) => scene && scene.uuid);
    if (validScenes.length !== scenes.length) {
        return new Error(i18n_1.default.t('builder.error.missing_scenes'));
    }
    const res = validScenes.map((scene) => asset_1.default.queryUrl(scene.uuid));
    const invalidIndex = res.findIndex((url) => !url);
    if (invalidIndex !== -1) {
        return new Error(i18n_1.default.t('builder.error.missing_scenes', {
            url: validScenes[invalidIndex].url,
        }));
    }
    return true;
}
/**
  * 确认初始场景对错
  * @param uuidOrUrl
  */
function checkStartScene(uuidOrUrl) {
    const asset = asset_1.default.queryAsset(uuidOrUrl);
    if (!asset) {
        return new Error(`can not find asset by uuid or url ${uuidOrUrl}`);
    }
    const bundleDirInfos = asset_1.default.queryAssets({ isBundle: true });
    if (bundleDirInfos.find((info) => asset.url.startsWith(info.url + '/'))) {
        return new Error(`asset ${uuidOrUrl} is in bundle, can not be set as start scene`);
    }
    return true;
}
/**
  * 根据输入的文件夹和目标名称计算不和本地冲突的文件地址
  * @param root
  * @param dirName
  */
async function calcValidOutputName(root, dirName, platform, id) {
    if (!root || !dirName) {
        return '';
    }
    let dest = (0, path_1.join)(utils_1.default.Path.resolveToRaw(root), dirName);
    dest = utils_1.default.File.getName(dest);
    return (0, path_1.basename)(dest);
}
// 创建 taskMap 中 buildPath 字典
function createBuildPathDict(taskMap) {
    const buildPathDict = {};
    for (const key in taskMap) {
        const task = taskMap[key];
        const taskBuildPath = utils_1.default.Path.resolveToRaw(task.options.buildPath);
        if (!buildPathDict[taskBuildPath]) {
            buildPathDict[taskBuildPath] = [];
        }
        buildPathDict[taskBuildPath].push(task.options.outputName);
    }
    return buildPathDict;
}
// 判断输出路径是否与 taskMap 中的路径冲突
function checkConflict(buildPath, outputName, buildPathDict) {
    // 同 buildPath 下 outputName 是否重复
    const outputNames = buildPathDict[buildPath] || [];
    for (const name of outputNames) {
        if (outputName === name) {
            return true;
        }
    }
    return false;
}
// 生成新的输出目录名称
function generateNewOutputName(buildPath, platform, buildPathDict) {
    // 获取同 buildPath 下 platform 输出目录的最高序号
    const outputNames = buildPathDict[buildPath] || [];
    let maxIndex = 0;
    for (const name of outputNames) {
        if (name.startsWith(platform + '-')) {
            const index = parseInt(name.substring(platform.length + 1), 10);
            if (!isNaN(index) && index > maxIndex) {
                maxIndex = index;
            }
        }
    }
    // 生成新的输出目录名
    const newIndex = (maxIndex + 1).toString().padStart(3, '0');
    return `${platform}-${newIndex}`;
}
/**
 * 检查路径是否无效
 * @param path
 * @returns
 */
function checkBuildPathIsInvalid(path) {
    if (!path) {
        return true;
    }
    if (path.startsWith('project://')) {
        const matchInfo = path.match(/^([a-zA-z]*):\/\/(.*)$/);
        if (matchInfo) {
            const relPath = matchInfo[2].replace(/\\/g, '/');
            // 超出项目外的相对路径以及 project:// 下为绝对路径的地址无效
            if ((0, path_1.isAbsolute)(relPath) || relPath.includes('../') || relPath.startsWith('/')) {
                return true;
            }
        }
    }
    else {
        if (!(0, path_1.isAbsolute)(path)) {
            return true;
        }
    }
    return false;
}
/**
  * 校验传入的引擎模块信息
  * @param value[]
  * @returns 校验结果
  */
function checkIncludeModules(modules) {
    if (!Array.isArray(modules)) {
        return ` includeModules(${modules}) should be an array!`;
    }
    // TODO 校验是否包含一些引擎的必须模块
    return true;
}
// export async function getCommonOptions(platform: Platform, useDefault = false) {
//     const commonConfig = await builderConfig.getProject<IBuildCommonOptions>('common', useDefault ? 'default' : 'project');
//     const result: IBuildTaskOption<Platform> = JSON.parse(JSON.stringify(commonConfig));
//     if (!useDefault) {
//         const platformCustomCommonOptions = await builderConfig.getProject<IBuildCommonOptions>(`platforms.${platform}`);
//         if (platformCustomCommonOptions) {
//             Object.keys(platformCustomCommonOptions).forEach((key) => {
//                 if (platformCustomCommonOptions[key as keyof IBuildCommonOptions] !== undefined) {
//                     // @ts-ignore
//                     result[key] = platformCustomCommonOptions[key as keyof IBuildCommonOptions];
//                 }
//             });
//         }
//     }
//     // 场景信息不使用用户修改过的数据，这部分信息和资源相关联数据经常会变化，不存储使用
//     result.scenes = await getDefaultScenes();
//     if (!(await checkStartScene(result.startScene))) {
//         result.startScene = await getDefaultStartScene();
//     }
//     if (!result.startScene) {
//         console.error(i18n.t('builder.error.invalidStartScene'));
//     }
//     result.platform = platform;
//     return result;
// }
function getDefaultScenes() {
    const scenes = asset_1.default.queryAssets({ ccType: 'cc.SceneAsset', pattern: '!db://internal/default_file_content/**/*' });
    if (!scenes) {
        return [];
    }
    const directory = asset_1.default.queryAssets({ isBundle: true });
    return scenes.map((asset) => {
        return {
            url: asset.url,
            uuid: asset.uuid,
            bundle: directory.find((dir) => asset.url.startsWith(dir.url + '/'))?.url || '',
        };
    });
}
function getDefaultStartScene() {
    const scenes = getDefaultScenes();
    const realScenes = scenes.filter((item) => !item.bundle);
    return realScenes[0] && realScenes[0].uuid;
}
async function checkBuildCommonOptionsByKey(key, value, options) {
    const res = {
        error: '',
        newValue: value,
        level: 'error',
    };
    switch (key) {
        case 'scenes':
            {
                const error = checkScenes(value) || false;
                if (error instanceof Error) {
                    res.error = error.message;
                    res.newValue = getDefaultScenes();
                }
                return res;
            }
        case 'startScene':
            {
                const error = checkStartScene(value) || false;
                if (error instanceof Error) {
                    res.error = error.message;
                    res.newValue = getDefaultStartScene();
                }
                return res;
            }
        case 'mainBundleIsRemote':
            if (value && options.mainBundleCompressionType === bundle_utils_1.BundleCompressionTypes.SUBPACKAGE) {
                res.newValue = false;
                res.error = ' bundle can not be remote when compression type is subpackage!';
            }
            else if (!value && options.mainBundleCompressionType === bundle_utils_1.BundleCompressionTypes.ZIP) {
                res.newValue = true;
                res.error = ' bundle must be remote when compression type is zip!';
            }
            return res;
        case 'outputName':
            if (!value) {
                res.error = ' outputName can not be empty';
                res.newValue = await calcValidOutputName(options.buildPath, options.platform, options.platform);
            }
            else {
                // HACK 原生平台不支持中文和特殊符号
                if (platforms_options_1.NATIVE_PLATFORM.includes(options.platform) && checkIncludeChineseAndSymbol(value)) {
                    res.error = 'i18n:builder.error.buildPathContainsChineseAndSymbol';
                }
            }
            break;
        case 'taskName':
            if (!value) {
                res.error = ' taskName can not be empty';
                res.newValue = options.outputName;
            }
            break;
        case 'buildPath':
            if (!value || value === 'project://') {
                res.error = ' buildPath can not be empty';
                res.newValue = 'project://build';
            }
            else if (checkBuildPathIsInvalid(value)) {
                res.error = 'buildPath is invalid!';
                res.newValue = 'project://build';
            }
            else {
                // 添加对旧版本相对路径的转换支持
                if (typeof value === 'string' && value.startsWith('.')) {
                    value = 'project://' + value;
                }
                if (!value || !(0, path_1.isAbsolute)(utils_1.default.Path.resolveToRaw(value))) {
                    res.error = `buildPath(${value}) is invalid!`;
                    res.newValue = 'project://build';
                }
                // hack 原生平台不支持中文和特殊符号
                if (platforms_options_1.NATIVE_PLATFORM.includes(options.platform) && checkIncludeChineseAndSymbol(value)) {
                    res.error = 'i18n:builder.error.buildPathContainsChineseAndSymbol';
                }
            }
            break;
        case 'md5Cache':
        case 'debug':
        case 'useSplashScreen':
        case 'mergeStartScene':
        case 'experimentalEraseModules':
        case 'sourceMaps':
            if (value === 'true') {
                res.newValue = true;
            }
            else if (value === 'false') {
                res.newValue = false;
            }
            break;
        case 'server':
            {
                res.error = await validator_manager_1.validatorManager.check(value, builder_config_1.commonOptionConfigs.server.verifyRules || [], options, options.platform + options.platform);
            }
            break;
        default:
            return null;
    }
    return res;
}
function checkIncludeChineseAndSymbol(value) {
    return /[`~!#$%^&*+=<>?'{}|,;'·~！#￥%……&*（）+={}|《》？：“”【】、；‘'，。、@\u4e00-\u9fa5]/im.test(value);
}
async function checkBuildCommonOptions(options) {
    const commonOptions = (0, builder_config_1.getBuildCommonOptions)();
    const checkResMap = {};
    // const checkKeys = Array.from(new Set(Object.keys(commonOptions).concat(Object.keys(options))))
    // 正常来说应该检查默认值和 options 整合的 key
    for (const key of Object.keys(commonOptions)) {
        checkResMap[key] = await checkBuildCommonOptionsByKey(key, options[key], options) || { newValue: options[key], error: '', level: 'error' };
    }
    return checkResMap;
}
function checkBundleCompressionSetting(value, supportedCompressionTypes) {
    const result = {
        error: '',
        newValue: value,
    };
    if (supportedCompressionTypes && -1 === supportedCompressionTypes.indexOf(value)) {
        result.newValue = bundle_utils_1.BundleCompressionTypes.MERGE_DEP;
        result.error = ` compression type(${value}) is invalid for this platform!`;
    }
    return result;
}
/**
 * 整合构建配置的引擎模块配置
 * 规则：
 *   字段值为布尔值，则当前值作为此模块的开关
 *   字段值为字符串，则根据 overwriteModuleConfig 配置值进行剔除替换
 * @param options
 */
function handleOverwriteProjectSettings(options) {
    const overwriteModules = options.overwriteProjectSettings?.includeModules;
    let includeModules = options.includeModules;
    if (includeModules && overwriteModules && includeModules.length) {
        for (const module in overwriteModules) {
            if (overwriteModules[module] !== 'inherit-project-setting') {
                switch (overwriteModules[module]) {
                    case 'on':
                        includeModules.push(module);
                        break;
                    case 'off':
                        includeModules = includeModules.filter((engineModule) => engineModule !== module);
                        break;
                    default:
                        if (exports.overwriteModuleConfig[module]) {
                            const overwriteModuleIndex = includeModules.findIndex(exports.overwriteModuleConfig[module].match);
                            if (overwriteModuleIndex === -1) {
                                // 未开启模块时，替换无效
                                return;
                            }
                            includeModules.splice(overwriteModuleIndex, 1, overwriteModules[module]);
                        }
                        else {
                            console.warn('Invalid overwrite config of engine');
                        }
                }
            }
        }
        options.includeModules = Array.from(new Set(includeModules));
    }
}
async function checkProjectSetting(options) {
    options.engineInfo = options.engineInfo || engine_1.Engine.getInfo();
    const { designResolution, renderPipeline, physicsConfig, customLayers, sortingLayers, macroConfig, includeModules } = engine_1.Engine.getConfig();
    // 默认 Canvas 设置
    if (!options.designResolution) {
        options.designResolution = designResolution;
    }
    // renderPipeline
    if (!options.renderPipeline) {
        if (renderPipeline) {
            options.renderPipeline = renderPipeline;
        }
    }
    // physicsConfig
    if (!options.physicsConfig) {
        options.physicsConfig = physicsConfig;
        if (!options.physicsConfig.defaultMaterial) {
            options.physicsConfig.defaultMaterial = 'ba21476f-2866-4f81-9c4d-6e359316e448';
        }
    }
    // customLayers
    if (!options.customLayers) {
        options.customLayers = customLayers;
    }
    // sortingLayers
    if (!options.sortingLayers) {
        if (sortingLayers) {
            options.sortingLayers = sortingLayers;
        }
    }
    // macro 配置
    if (!options.macroConfig) {
        if (macroConfig) {
            options.macroConfig = macroConfig;
        }
    }
    if (!options.includeModules || !options.includeModules.length) {
        options.includeModules = includeModules;
    }
    if (!options.flags) {
        options.flags = {
            LOAD_BULLET_MANUALLY: false,
            LOAD_SPINE_MANUALLY: false,
        };
    }
    if (!options.splashScreen) {
        options.splashScreen = engine_1.Engine.getConfig().splashScreen;
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tbW9uLW9wdGlvbnMtdmFsaWRhdG9yLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci9zaGFyZS9jb21tb24tb3B0aW9ucy12YWxpZGF0b3IudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IjtBQUFBOztHQUVHOzs7Ozs7QUF5Q0gsa0NBaUJDO0FBTUQsMENBV0M7QUFPRCxrREFPQztBQWlCRCxzQ0FTQztBQUdELHNEQWVDO0FBT0QsMERBbUJDO0FBeUNELDRDQWFDO0FBRUQsb0RBSUM7QUFFRCxvRUFtR0M7QUFNRCwwREFTQztBQUVELHNFQVVDO0FBUUQsd0VBNkJDO0FBRUQsa0RBMERDO0FBMWJELCtCQUFrRDtBQUNsRCxpREFBd0Q7QUFHeEQsMkRBQXVEO0FBQ3ZELDJEQUFzRDtBQUl0RCwyREFBbUM7QUFDbkMsNkRBQXFDO0FBQ3JDLHVFQUFzRDtBQUN0RCx5Q0FBc0M7QUFDdEMscURBQStGO0FBTWxGLFFBQUEscUJBQXFCLEdBQWlDO0lBQy9ELE9BQU8sRUFBRTtRQUNMLEtBQUssRUFBRSxDQUFDLEdBQVcsRUFBRSxFQUFFO1lBQ25CLE9BQU8sR0FBRyxDQUFDLFVBQVUsQ0FBQyxVQUFVLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxVQUFVLENBQUMsWUFBWSxDQUFDLENBQUM7UUFDdkUsQ0FBQztRQUNELE9BQU8sRUFBRSx5QkFBeUI7S0FDckM7SUFDRCxZQUFZLEVBQUU7UUFDVixLQUFLLEVBQUUsQ0FBQyxHQUFXLEVBQUUsRUFBRTtZQUNuQixPQUFPLEdBQUcsQ0FBQyxVQUFVLENBQUMsYUFBYSxDQUFDLENBQUM7UUFDekMsQ0FBQztRQUNELE9BQU8sRUFBRSx5QkFBeUI7S0FDckM7Q0FDSixDQUFDO0FBRUY7Ozs7R0FJRztBQUNILFNBQWdCLFdBQVcsQ0FBQyxNQUF5QjtJQUNqRCxJQUFJLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FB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LENBQUMsTUFBTSxFQUFFLENBQUM7UUFDNUQsT0FBTyxDQUFDLGNBQWMsR0FBRyxjQUFjLENBQUM7SUFDNUMsQ0FBQztJQUVELElBQUksQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLENBQUM7UUFDakIsT0FBTyxDQUFDLEtBQUssR0FBRztZQUNaLG9CQUFvQixFQUFFLEtBQUs7WUFDM0IsbUJBQW1CLEVBQUUsS0FBSztTQUM3QixDQUFDO0lBQ04sQ0FBQztJQUVELElBQUksQ0FBQyxPQUFPLENBQUMsWUFBWSxFQUFFLENBQUM7UUFDeEIsT0FBTyxDQUFDLFlBQVksR0FBRyxlQUFNLENBQUMsU0FBUyxFQUFFLENBQUMsWUFBWSxDQUFDO0lBQzNELENBQUM7QUFFTCxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiDmoKHpqozmnoTlu7rpgJrnlKjphY3nva7lj4LmlbBcbiAqL1xuXG5pbXBvcnQgeyBiYXNlbmFtZSwgaXNBYnNvbHV0ZSwgam9pbiB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgQnVuZGxlQ29tcHJlc3Npb25UeXBlcyB9IGZyb20gJy4vYnVuZGxlLXV0aWxzJztcbmltcG9ydCB7IFBMQVRGT1JNUyB9IGZyb20gJy4vcGxhdGZvcm1zLW9wdGlvbnMnO1xuaW1wb3J0IHsgVmFsaWRhdG9yIH0gZnJvbSAnLi92YWxpZGF0b3InO1xuaW1wb3J0IHsgdmFsaWRhdG9yTWFuYWdlciB9IGZyb20gJy4vdmFsaWRhdG9yLW1hbmFnZXInO1xuaW1wb3J0IHsgTkFUSVZFX1BMQVRGT1JNIH0gZnJvbSAnLi9wbGF0Zm9ybXMtb3B0aW9ucyc7XG5pbXBvcnQgeyBQbGF0Zm9ybSwgSUJ1aWxkU2NlbmVJdGVtLCBJQnVpbGRUYXNrSXRlbUpTT04sIElCdWlsZFRhc2tPcHRpb24sIElCdWlsZENvbW1vbk9wdGlvbnMgfSBmcm9tICcuLi9AdHlwZXMnO1xuaW1wb3J0IHsgSUludGVybmFsQnVpbGRTY2VuZUl0ZW0gfSBmcm9tICcuLi9AdHlwZXMvb3B0aW9ucyc7XG5pbXBvcnQgeyBCdWlsZENoZWNrUmVzdWx0LCBCdW5kbGVDb21wcmVzc2lvblR5cGUsIElCdWlsZGVyQ29uZmlnSXRlbSwgSUludGVybmFsQnVpbGRPcHRpb25zLCBJSW50ZXJuYWxCdW5kbGVCdWlsZE9wdGlvbnMsIElQaHlzaWNzQ29uZmlnIH0gZnJvbSAnLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgaTE4biBmcm9tICcuLi8uLi9iYXNlL2kxOG4nO1xuaW1wb3J0IFV0aWxzIGZyb20gJy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IGFzc2V0TWFuYWdlciBmcm9tICcuLi8uLi9hc3NldHMvbWFuYWdlci9hc3NldCc7XG5pbXBvcnQgeyBFbmdpbmUgfSBmcm9tICcuLi8uLi9lbmdpbmUnO1xuaW1wb3J0IHsgQnVpbGRHbG9iYWxJbmZvLCBjb21tb25PcHRpb25Db25maWdzLCBnZXRCdWlsZENvbW1vbk9wdGlvbnMgfSBmcm9tICcuL2J1aWxkZXItY29uZmlnJztcbmludGVyZmFjZSBNb2R1bGVDb25maWcge1xuICAgIG1hdGNoOiAobW9kdWxlOiBzdHJpbmcpID0+IGJvb2xlYW47XG4gICAgZGVmYXVsdDogc3RyaW5nIHwgYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNvbnN0IG92ZXJ3cml0ZU1vZHVsZUNvbmZpZzogUmVjb3JkPHN0cmluZywgTW9kdWxlQ29uZmlnPiA9IHtcbiAgICBwaHlzaWNzOiB7XG4gICAgICAgIG1hdGNoOiAoa2V5OiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBrZXkuc3RhcnRzV2l0aCgncGh5c2ljcy0nKSAmJiAha2V5LnN0YXJ0c1dpdGgoJ3BoeXNpY3MtMmQnKTtcbiAgICAgICAgfSxcbiAgICAgICAgZGVmYXVsdDogJ2luaGVyaXQtcHJvamVjdC1zZXR0aW5nJyxcbiAgICB9LFxuICAgICdwaHlzaWNzLTJkJzoge1xuICAgICAgICBtYXRjaDogKGtleTogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICByZXR1cm4ga2V5LnN0YXJ0c1dpdGgoJ3BoeXNpY3MtMmQtJyk7XG4gICAgICAgIH0sXG4gICAgICAgIGRlZmF1bHQ6ICdpbmhlcml0LXByb2plY3Qtc2V0dGluZycsXG4gICAgfSxcbn07XG5cbi8qKlxuICog5qCh6aqM5Zy65pmv5pWw5o2uXG4gKiBAcmV0dXJucyDmoKHpqoznu5PmnpxcbiAqIEBwYXJhbSBzY2VuZXNcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNoZWNrU2NlbmVzKHNjZW5lczogSUJ1aWxkU2NlbmVJdGVtW10pOiBib29sZWFuIHwgRXJyb3Ige1xuICAgIGlmICghQXJyYXkuaXNBcnJheShzY2VuZXMpIHx8ICFzY2VuZXMubGVuZ3RoKSB7XG4gICAgICAgIHJldHVybiBuZXcgRXJyb3IoJ1NjZW5lcyBpcyBlbXB0eScpO1xuICAgIH1cbiAgICBjb25zdCB2YWxpZFNjZW5lcyA9IHNjZW5lcy5maWx0ZXIoKHNjZW5lKSA9PiBzY2VuZSAmJiBzY2VuZS51dWlkKTtcbiAgICBpZiAodmFsaWRTY2VuZXMubGVuZ3RoICE9PSBzY2VuZXMubGVuZ3RoKSB7XG4gICAgICAgIHJldHVybiBuZXcgRXJyb3IoaTE4bi50KCdidWlsZGVyLmVycm9yLm1pc3Npbmdfc2NlbmVzJykpO1xuICAgIH1cblxuICAgIGNvbnN0IHJlcyA9IHZhbGlkU2NlbmVzLm1hcCgoc2NlbmUpID0+IGFzc2V0TWFuYWdlci5xdWVyeVVybChzY2VuZS51dWlkKSk7XG4gICAgY29uc3QgaW52YWxpZEluZGV4ID0gcmVzLmZpbmRJbmRleCgodXJsKSA9PiAhdXJsKTtcbiAgICBpZiAoaW52YWxpZEluZGV4ICE9PSAtMSkge1xuICAgICAgICByZXR1cm4gbmV3IEVycm9yKGkxOG4udCgnYnVpbGRlci5lcnJvci5taXNzaW5nX3NjZW5lcycsIHtcbiAgICAgICAgICAgIHVybDogdmFsaWRTY2VuZXNbaW52YWxpZEluZGV4XS51cmwsXG4gICAgICAgIH0pKTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG59XG5cbi8qKlxuICAqIOehruiupOWIneWni+WcuuaZr+WvuemUmVxuICAqIEBwYXJhbSB1dWlkT3JVcmwgXG4gICovXG5leHBvcnQgZnVuY3Rpb24gY2hlY2tTdGFydFNjZW5lKHV1aWRPclVybDogc3RyaW5nKTogYm9vbGVhbiB8IEVycm9yIHtcbiAgICBjb25zdCBhc3NldCA9IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0KHV1aWRPclVybCk7XG4gICAgaWYgKCFhc3NldCkge1xuICAgICAgICByZXR1cm4gbmV3IEVycm9yKGBjYW4gbm90IGZpbmQgYXNzZXQgYnkgdXVpZCBvciB1cmwgJHt1dWlkT3JVcmx9YCk7XG4gICAgfVxuICAgIGNvbnN0IGJ1bmRsZURpckluZm9zID0gYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRzKHsgaXNCdW5kbGU6IHRydWUgfSk7XG4gICAgaWYgKGJ1bmRsZURpckluZm9zLmZpbmQoKGluZm8pID0+IGFzc2V0LnVybC5zdGFydHNXaXRoKGluZm8udXJsICsgJy8nKSkpIHtcbiAgICAgICAgcmV0dXJuIG5ldyBFcnJvcihgYXNzZXQgJHt1dWlkT3JVcmx9IGlzIGluIGJ1bmRsZSwgY2FuIG5vdCBiZSBzZXQgYXMgc3RhcnQgc2NlbmVgKTtcbiAgICB9XG5cbiAgICByZXR1cm4gdHJ1ZTtcbn1cblxuLyoqXG4gICog5qC55o2u6L6T5YWl55qE5paH5Lu25aS55ZKM55uu5qCH5ZCN56ew6K6h566X5LiN5ZKM5pys5Zyw5Yay56qB55qE5paH5Lu25Zyw5Z2AXG4gICogQHBhcmFtIHJvb3RcbiAgKiBAcGFyYW0gZGlyTmFtZVxuICAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNhbGNWYWxpZE91dHB1dE5hbWUocm9vdDogc3RyaW5nLCBkaXJOYW1lOiBzdHJpbmcsIHBsYXRmb3JtOiBzdHJpbmcsIGlkPzogc3RyaW5nKSB7XG4gICAgaWYgKCFyb290IHx8ICFkaXJOYW1lKSB7XG4gICAgICAgIHJldHVybiAnJztcbiAgICB9XG4gICAgbGV0IGRlc3QgPSBqb2luKFV0aWxzLlBhdGgucmVzb2x2ZVRvUmF3KHJvb3QpLCBkaXJOYW1lKTtcbiAgICBkZXN0ID0gVXRpbHMuRmlsZS5nZXROYW1lKGRlc3QpO1xuICAgIHJldHVybiBiYXNlbmFtZShkZXN0KTtcbn1cblxuLy8g5Yib5bu6IHRhc2tNYXAg5LitIGJ1aWxkUGF0aCDlrZflhbhcbmZ1bmN0aW9uIGNyZWF0ZUJ1aWxkUGF0aERpY3QodGFza01hcDogUmVjb3JkPHN0cmluZywgSUJ1aWxkVGFza0l0ZW1KU09OPikge1xuICAgIGNvbnN0IGJ1aWxkUGF0aERpY3Q6IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPiA9IHt9O1xuICAgIGZvciAoY29uc3Qga2V5IGluIHRhc2tNYXApIHtcbiAgICAgICAgY29uc3QgdGFzazogSUJ1aWxkVGFza0l0ZW1KU09OID0gdGFza01hcFtrZXldO1xuICAgICAgICBjb25zdCB0YXNrQnVpbGRQYXRoID0gVXRpbHMuUGF0aC5yZXNvbHZlVG9SYXcodGFzay5vcHRpb25zLmJ1aWxkUGF0aCk7XG4gICAgICAgIGlmICghYnVpbGRQYXRoRGljdFt0YXNrQnVpbGRQYXRoXSkge1xuICAgICAgICAgICAgYnVpbGRQYXRoRGljdFt0YXNrQnVpbGRQYXRoXSA9IFtdO1xuICAgICAgICB9XG4gICAgICAgIGJ1aWxkUGF0aERpY3RbdGFza0J1aWxkUGF0aF0ucHVzaCh0YXNrLm9wdGlvbnMub3V0cHV0TmFtZSk7XG4gICAgfVxuICAgIHJldHVybiBidWlsZFBhdGhEaWN0O1xufVxuXG4vLyDliKTmlq3ovpPlh7rot6/lvoTmmK/lkKbkuI4gdGFza01hcCDkuK3nmoTot6/lvoTlhrLnqoFcbmV4cG9ydCBmdW5jdGlvbiBjaGVja0NvbmZsaWN0KGJ1aWxkUGF0aDogc3RyaW5nLCBvdXRwdXROYW1lOiBzdHJpbmcsIGJ1aWxkUGF0aERpY3Q6IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPikge1xuICAgIC8vIOWQjCBidWlsZFBhdGgg5LiLIG91dHB1dE5hbWUg5piv5ZCm6YeN5aSNXG4gICAgY29uc3Qgb3V0cHV0TmFtZXMgPSBidWlsZFBhdGhEaWN0W2J1aWxkUGF0aF0gfHwgW107XG4gICAgZm9yIChjb25zdCBuYW1lIG9mIG91dHB1dE5hbWVzKSB7XG4gICAgICAgIGlmIChvdXRwdXROYW1lID09PSBuYW1lKSB7XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG59XG5cbi8vIOeUn+aIkOaWsOeahOi+k+WHuuebruW9leWQjeensFxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlTmV3T3V0cHV0TmFtZShidWlsZFBhdGg6IHN0cmluZywgcGxhdGZvcm06IHN0cmluZywgYnVpbGRQYXRoRGljdDogUmVjb3JkPHN0cmluZywgc3RyaW5nW10+KSB7XG4gICAgLy8g6I635Y+W5ZCMIGJ1aWxkUGF0aCDkuIsgcGxhdGZvcm0g6L6T5Ye655uu5b2V55qE5pyA6auY5bqP5Y+3XG4gICAgY29uc3Qgb3V0cHV0TmFtZXMgPSBidWlsZFBhdGhEaWN0W2J1aWxkUGF0aF0gfHwgW107XG4gICAgbGV0IG1heEluZGV4ID0gMDtcbiAgICBmb3IgKGNvbnN0IG5hbWUgb2Ygb3V0cHV0TmFtZXMpIHtcbiAgICAgICAgaWYgKG5hbWUuc3RhcnRzV2l0aChwbGF0Zm9ybSArICctJykpIHtcbiAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gcGFyc2VJbnQobmFtZS5zdWJzdHJpbmcocGxhdGZvcm0ubGVuZ3RoICsgMSksIDEwKTtcbiAgICAgICAgICAgIGlmICghaXNOYU4oaW5kZXgpICYmIGluZGV4ID4gbWF4SW5kZXgpIHtcbiAgICAgICAgICAgICAgICBtYXhJbmRleCA9IGluZGV4O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIC8vIOeUn+aIkOaWsOeahOi+k+WHuuebruW9leWQjVxuICAgIGNvbnN0IG5ld0luZGV4ID0gKG1heEluZGV4ICsgMSkudG9TdHJpbmcoKS5wYWRTdGFydCgzLCAnMCcpO1xuICAgIHJldHVybiBgJHtwbGF0Zm9ybX0tJHtuZXdJbmRleH1gO1xufVxuXG4vKipcbiAqIOajgOafpei3r+W+hOaYr+WQpuaXoOaViFxuICogQHBhcmFtIHBhdGggXG4gKiBAcmV0dXJucyBcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNoZWNrQnVpbGRQYXRoSXNJbnZhbGlkKHBhdGg6IHN0cmluZykge1xuICAgIGlmICghcGF0aCkge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHBhdGguc3RhcnRzV2l0aCgncHJvamVjdDovLycpKSB7XG4gICAgICAgIGNvbnN0IG1hdGNoSW5mbyA9IHBhdGgubWF0Y2goL14oW2EtekEtel0qKTpcXC9cXC8oLiopJC8pO1xuICAgICAgICBpZiAobWF0Y2hJbmZvKSB7XG4gICAgICAgICAgICBjb25zdCByZWxQYXRoID0gbWF0Y2hJbmZvWzJdLnJlcGxhY2UoL1xcXFwvZywgJy8nKTtcbiAgICAgICAgICAgIC8vIOi2heWHuumhueebruWklueahOebuOWvuei3r+W+hOS7peWPiiBwcm9qZWN0Oi8vIOS4i+S4uue7neWvuei3r+W+hOeahOWcsOWdgOaXoOaViFxuICAgICAgICAgICAgaWYgKGlzQWJzb2x1dGUocmVsUGF0aCkgfHwgcmVsUGF0aC5pbmNsdWRlcygnLi4vJykgfHwgcmVsUGF0aC5zdGFydHNXaXRoKCcvJykpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAgIGlmICghaXNBYnNvbHV0ZShwYXRoKSkge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xufVxuXG4vKipcbiAgKiDmoKHpqozkvKDlhaXnmoTlvJXmk47mqKHlnZfkv6Hmga9cbiAgKiBAcGFyYW0gdmFsdWVbXVxuICAqIEByZXR1cm5zIOagoemqjOe7k+aenFxuICAqL1xuZnVuY3Rpb24gY2hlY2tJbmNsdWRlTW9kdWxlcyhtb2R1bGVzOiBzdHJpbmdbXSk6IGJvb2xlYW4gfCBzdHJpbmcge1xuICAgIGlmICghQXJyYXkuaXNBcnJheShtb2R1bGVzKSkge1xuICAgICAgICByZXR1cm4gYCBpbmNsdWRlTW9kdWxlcygke21vZHVsZXN9KSBzaG91bGQgYmUgYW4gYXJyYXkhYDtcbiAgICB9XG4gICAgLy8gVE9ETyDmoKHpqozmmK/lkKbljIXlkKvkuIDkupvlvJXmk47nmoTlv4XpobvmqKHlnZdcbiAgICByZXR1cm4gdHJ1ZTtcbn1cblxuLy8gZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldENvbW1vbk9wdGlvbnMocGxhdGZvcm06IFBsYXRmb3JtLCB1c2VEZWZhdWx0ID0gZmFsc2UpIHtcbi8vICAgICBjb25zdCBjb21tb25Db25maWcgPSBhd2FpdCBidWlsZGVyQ29uZmlnLmdldFByb2plY3Q8SUJ1aWxkQ29tbW9uT3B0aW9ucz4oJ2NvbW1vbicsIHVzZURlZmF1bHQgPyAnZGVmYXVsdCcgOiAncHJvamVjdCcpO1xuLy8gICAgIGNvbnN0IHJlc3VsdDogSUJ1aWxkVGFza09wdGlvbjxQbGF0Zm9ybT4gPSBKU09OLnBhcnNlKEpTT04uc3RyaW5naWZ5KGNvbW1vbkNvbmZpZykpO1xuLy8gICAgIGlmICghdXNlRGVmYXVsdCkge1xuLy8gICAgICAgICBjb25zdCBwbGF0Zm9ybUN1c3RvbUNvbW1vbk9wdGlvbnMgPSBhd2FpdCBidWlsZGVyQ29uZmlnLmdldFByb2plY3Q8SUJ1aWxkQ29tbW9uT3B0aW9ucz4oYHBsYXRmb3Jtcy4ke3BsYXRmb3JtfWApO1xuLy8gICAgICAgICBpZiAocGxhdGZvcm1DdXN0b21Db21tb25PcHRpb25zKSB7XG4vLyAgICAgICAgICAgICBPYmplY3Qua2V5cyhwbGF0Zm9ybUN1c3RvbUNvbW1vbk9wdGlvbnMpLmZvckVhY2goKGtleSkgPT4ge1xuLy8gICAgICAgICAgICAgICAgIGlmIChwbGF0Zm9ybUN1c3RvbUNvbW1vbk9wdGlvbnNba2V5IGFzIGtleW9mIElCdWlsZENvbW1vbk9wdGlvbnNdICE9PSB1bmRlZmluZWQpIHtcbi8vICAgICAgICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuLy8gICAgICAgICAgICAgICAgICAgICByZXN1bHRba2V5XSA9IHBsYXRmb3JtQ3VzdG9tQ29tbW9uT3B0aW9uc1trZXkgYXMga2V5b2YgSUJ1aWxkQ29tbW9uT3B0aW9uc107XG4vLyAgICAgICAgICAgICAgICAgfVxuLy8gICAgICAgICAgICAgfSk7XG4vLyAgICAgICAgIH1cbi8vICAgICB9XG4vLyAgICAgLy8g5Zy65pmv5L+h5oGv5LiN5L2/55So55So5oi35L+u5pS56L+H55qE5pWw5o2u77yM6L+Z6YOo5YiG5L+h5oGv5ZKM6LWE5rqQ55u45YWz6IGU5pWw5o2u57uP5bi45Lya5Y+Y5YyW77yM5LiN5a2Y5YKo5L2/55SoXG4vLyAgICAgcmVzdWx0LnNjZW5lcyA9IGF3YWl0IGdldERlZmF1bHRTY2VuZXMoKTtcbi8vICAgICBpZiAoIShhd2FpdCBjaGVja1N0YXJ0U2NlbmUocmVzdWx0LnN0YXJ0U2NlbmUpKSkge1xuLy8gICAgICAgICByZXN1bHQuc3RhcnRTY2VuZSA9IGF3YWl0IGdldERlZmF1bHRTdGFydFNjZW5lKCk7XG4vLyAgICAgfVxuLy8gICAgIGlmICghcmVzdWx0LnN0YXJ0U2NlbmUpIHtcbi8vICAgICAgICAgY29uc29sZS5lcnJvcihpMThuLnQoJ2J1aWxkZXIuZXJyb3IuaW52YWxpZFN0YXJ0U2NlbmUnKSk7XG4vLyAgICAgfVxuLy8gICAgIHJlc3VsdC5wbGF0Zm9ybSA9IHBsYXRmb3JtO1xuLy8gICAgIHJldHVybiByZXN1bHQ7XG4vLyB9XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXREZWZhdWx0U2NlbmVzKCk6IElJbnRlcm5hbEJ1aWxkU2NlbmVJdGVtW10ge1xuICAgIGNvbnN0IHNjZW5lcyA9IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0cyh7IGNjVHlwZTogJ2NjLlNjZW5lQXNzZXQnLCBwYXR0ZXJuOiAnIWRiOi8vaW50ZXJuYWwvZGVmYXVsdF9maWxlX2NvbnRlbnQvKiovKicgfSk7XG4gICAgaWYgKCFzY2VuZXMpIHtcbiAgICAgICAgcmV0dXJuIFtdO1xuICAgIH1cbiAgICBjb25zdCBkaXJlY3RvcnkgPSBhc3NldE1hbmFnZXIucXVlcnlBc3NldHMoeyBpc0J1bmRsZTogdHJ1ZSB9KTtcbiAgICByZXR1cm4gc2NlbmVzLm1hcCgoYXNzZXQpID0+IHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHVybDogYXNzZXQudXJsLFxuICAgICAgICAgICAgdXVpZDogYXNzZXQudXVpZCxcbiAgICAgICAgICAgIGJ1bmRsZTogZGlyZWN0b3J5LmZpbmQoKGRpcikgPT4gYXNzZXQudXJsLnN0YXJ0c1dpdGgoZGlyLnVybCArICcvJykpPy51cmwgfHwgJycsXG4gICAgICAgIH07XG4gICAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXREZWZhdWx0U3RhcnRTY2VuZSgpIHtcbiAgICBjb25zdCBzY2VuZXMgPSBnZXREZWZhdWx0U2NlbmVzKCk7XG4gICAgY29uc3QgcmVhbFNjZW5lcyA9IHNjZW5lcy5maWx0ZXIoKGl0ZW06IGFueSkgPT4gIWl0ZW0uYnVuZGxlKTtcbiAgICByZXR1cm4gcmVhbFNjZW5lc1swXSAmJiByZWFsU2NlbmVzWzBdLnV1aWQ7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBjaGVja0J1aWxkQ29tbW9uT3B0aW9uc0J5S2V5KGtleTogc3RyaW5nLCB2YWx1ZTogYW55LCBvcHRpb25zOiBJQnVpbGRUYXNrT3B0aW9uKTogUHJvbWlzZTxCdWlsZENoZWNrUmVzdWx0IHwgbnVsbD4ge1xuICAgIGNvbnN0IHJlczogQnVpbGRDaGVja1Jlc3VsdCA9IHtcbiAgICAgICAgZXJyb3I6ICcnLFxuICAgICAgICBuZXdWYWx1ZTogdmFsdWUsXG4gICAgICAgIGxldmVsOiAnZXJyb3InLFxuICAgIH07XG4gICAgc3dpdGNoIChrZXkpIHtcbiAgICAgICAgY2FzZSAnc2NlbmVzJzpcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICBjb25zdCBlcnJvciA9IGNoZWNrU2NlbmVzKHZhbHVlKSB8fCBmYWxzZTtcbiAgICAgICAgICAgICAgICBpZiAoZXJyb3IgaW5zdGFuY2VvZiBFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICByZXMuZXJyb3IgPSBlcnJvci5tZXNzYWdlO1xuICAgICAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSBnZXREZWZhdWx0U2NlbmVzKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJldHVybiByZXM7XG4gICAgICAgICAgICB9XG4gICAgICAgIGNhc2UgJ3N0YXJ0U2NlbmUnOlxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgIGNvbnN0IGVycm9yID0gY2hlY2tTdGFydFNjZW5lKHZhbHVlKSB8fCBmYWxzZTtcbiAgICAgICAgICAgICAgICBpZiAoZXJyb3IgaW5zdGFuY2VvZiBFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICByZXMuZXJyb3IgPSBlcnJvci5tZXNzYWdlO1xuICAgICAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSBnZXREZWZhdWx0U3RhcnRTY2VuZSgpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzO1xuICAgICAgICAgICAgfVxuICAgICAgICBjYXNlICdtYWluQnVuZGxlSXNSZW1vdGUnOlxuICAgICAgICAgICAgaWYgKHZhbHVlICYmIG9wdGlvbnMubWFpbkJ1bmRsZUNvbXByZXNzaW9uVHlwZSA9PT0gQnVuZGxlQ29tcHJlc3Npb25UeXBlcy5TVUJQQUNLQUdFKSB7XG4gICAgICAgICAgICAgICAgcmVzLm5ld1ZhbHVlID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgcmVzLmVycm9yID0gJyBidW5kbGUgY2FuIG5vdCBiZSByZW1vdGUgd2hlbiBjb21wcmVzc2lvbiB0eXBlIGlzIHN1YnBhY2thZ2UhJztcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIXZhbHVlICYmIG9wdGlvbnMubWFpbkJ1bmRsZUNvbXByZXNzaW9uVHlwZSA9PT0gQnVuZGxlQ29tcHJlc3Npb25UeXBlcy5aSVApIHtcbiAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSB0cnVlO1xuICAgICAgICAgICAgICAgIHJlcy5lcnJvciA9ICcgYnVuZGxlIG11c3QgYmUgcmVtb3RlIHdoZW4gY29tcHJlc3Npb24gdHlwZSBpcyB6aXAhJztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiByZXM7XG4gICAgICAgIGNhc2UgJ291dHB1dE5hbWUnOlxuICAgICAgICAgICAgaWYgKCF2YWx1ZSkge1xuICAgICAgICAgICAgICAgIHJlcy5lcnJvciA9ICcgb3V0cHV0TmFtZSBjYW4gbm90IGJlIGVtcHR5JztcbiAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSBhd2FpdCBjYWxjVmFsaWRPdXRwdXROYW1lKG9wdGlvbnMuYnVpbGRQYXRoLCBvcHRpb25zLnBsYXRmb3JtLCBvcHRpb25zLnBsYXRmb3JtKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8gSEFDSyDljp/nlJ/lubPlj7DkuI3mlK/mjIHkuK3mloflkoznibnmrornrKblj7dcbiAgICAgICAgICAgICAgICBpZiAoTkFUSVZFX1BMQVRGT1JNLmluY2x1ZGVzKG9wdGlvbnMucGxhdGZvcm0pICYmIGNoZWNrSW5jbHVkZUNoaW5lc2VBbmRTeW1ib2wodmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlcy5lcnJvciA9ICdpMThuOmJ1aWxkZXIuZXJyb3IuYnVpbGRQYXRoQ29udGFpbnNDaGluZXNlQW5kU3ltYm9sJztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAndGFza05hbWUnOlxuICAgICAgICAgICAgaWYgKCF2YWx1ZSkge1xuICAgICAgICAgICAgICAgIHJlcy5lcnJvciA9ICcgdGFza05hbWUgY2FuIG5vdCBiZSBlbXB0eSc7XG4gICAgICAgICAgICAgICAgcmVzLm5ld1ZhbHVlID0gb3B0aW9ucy5vdXRwdXROYW1lO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2J1aWxkUGF0aCc6XG4gICAgICAgICAgICBpZiAoIXZhbHVlIHx8IHZhbHVlID09PSAncHJvamVjdDovLycpIHtcbiAgICAgICAgICAgICAgICByZXMuZXJyb3IgPSAnIGJ1aWxkUGF0aCBjYW4gbm90IGJlIGVtcHR5JztcbiAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSAncHJvamVjdDovL2J1aWxkJztcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoY2hlY2tCdWlsZFBhdGhJc0ludmFsaWQodmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgcmVzLmVycm9yID0gJ2J1aWxkUGF0aCBpcyBpbnZhbGlkISc7XG4gICAgICAgICAgICAgICAgcmVzLm5ld1ZhbHVlID0gJ3Byb2plY3Q6Ly9idWlsZCc7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIC8vIOa3u+WKoOWvueaXp+eJiOacrOebuOWvuei3r+W+hOeahOi9rOaNouaUr+aMgVxuICAgICAgICAgICAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdzdHJpbmcnICYmIHZhbHVlLnN0YXJ0c1dpdGgoJy4nKSkge1xuICAgICAgICAgICAgICAgICAgICB2YWx1ZSA9ICdwcm9qZWN0Oi8vJyArIHZhbHVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAoIXZhbHVlIHx8ICFpc0Fic29sdXRlKFV0aWxzLlBhdGgucmVzb2x2ZVRvUmF3KHZhbHVlKSkpIHtcbiAgICAgICAgICAgICAgICAgICAgcmVzLmVycm9yID0gYGJ1aWxkUGF0aCgke3ZhbHVlfSkgaXMgaW52YWxpZCFgO1xuICAgICAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSAncHJvamVjdDovL2J1aWxkJztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgLy8gaGFjayDljp/nlJ/lubPlj7DkuI3mlK/mjIHkuK3mloflkoznibnmrornrKblj7dcbiAgICAgICAgICAgICAgICBpZiAoTkFUSVZFX1BMQVRGT1JNLmluY2x1ZGVzKG9wdGlvbnMucGxhdGZvcm0pICYmIGNoZWNrSW5jbHVkZUNoaW5lc2VBbmRTeW1ib2wodmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlcy5lcnJvciA9ICdpMThuOmJ1aWxkZXIuZXJyb3IuYnVpbGRQYXRoQ29udGFpbnNDaGluZXNlQW5kU3ltYm9sJztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnbWQ1Q2FjaGUnOlxuICAgICAgICBjYXNlICdkZWJ1Zyc6XG4gICAgICAgIGNhc2UgJ3VzZVNwbGFzaFNjcmVlbic6XG4gICAgICAgIGNhc2UgJ21lcmdlU3RhcnRTY2VuZSc6XG4gICAgICAgIGNhc2UgJ2V4cGVyaW1lbnRhbEVyYXNlTW9kdWxlcyc6XG4gICAgICAgIGNhc2UgJ3NvdXJjZU1hcHMnOlxuICAgICAgICAgICAgaWYgKHZhbHVlID09PSAndHJ1ZScpIHtcbiAgICAgICAgICAgICAgICByZXMubmV3VmFsdWUgPSB0cnVlO1xuICAgICAgICAgICAgfSBlbHNlIGlmICh2YWx1ZSA9PT0gJ2ZhbHNlJykge1xuICAgICAgICAgICAgICAgIHJlcy5uZXdWYWx1ZSA9IGZhbHNlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3NlcnZlcic6XG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgcmVzLmVycm9yID0gYXdhaXQgdmFsaWRhdG9yTWFuYWdlci5jaGVjayhcbiAgICAgICAgICAgICAgICAgICAgdmFsdWUsXG4gICAgICAgICAgICAgICAgICAgIGNvbW1vbk9wdGlvbkNvbmZpZ3Muc2VydmVyLnZlcmlmeVJ1bGVzIHx8IFtdLFxuICAgICAgICAgICAgICAgICAgICBvcHRpb25zLFxuICAgICAgICAgICAgICAgICAgICBvcHRpb25zLnBsYXRmb3JtICsgb3B0aW9ucy5wbGF0Zm9ybSxcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgcmV0dXJuIHJlcztcbn1cblxuZnVuY3Rpb24gY2hlY2tJbmNsdWRlQ2hpbmVzZUFuZFN5bWJvbCh2YWx1ZTogc3RyaW5nKSB7XG4gICAgcmV0dXJuIC9bYH4hIyQlXiYqKz08Pj8ne318LDsnwrd+77yBI++/pSXigKbigKYmKu+8iO+8iSs9e31844CK44CL77yf77ya4oCc4oCd44CQ44CR44CB77yb4oCYJ++8jOOAguOAgUBcXHU0ZTAwLVxcdTlmYTVdL2ltLnRlc3QodmFsdWUpO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY2hlY2tCdWlsZENvbW1vbk9wdGlvbnMob3B0aW9uczogYW55KSB7XG4gICAgY29uc3QgY29tbW9uT3B0aW9ucyA9IGdldEJ1aWxkQ29tbW9uT3B0aW9ucygpO1xuICAgIGNvbnN0IGNoZWNrUmVzTWFwOiBSZWNvcmQ8c3RyaW5nLCBCdWlsZENoZWNrUmVzdWx0PiA9IHt9O1xuICAgIC8vIGNvbnN0IGNoZWNrS2V5cyA9IEFycmF5LmZyb20obmV3IFNldChPYmplY3Qua2V5cyhjb21tb25PcHRpb25zKS5jb25jYXQoT2JqZWN0LmtleXMob3B0aW9ucykpKSlcbiAgICAvLyDmraPluLjmnaXor7TlupTor6Xmo4Dmn6Xpu5jorqTlgLzlkowgb3B0aW9ucyDmlbTlkIjnmoQga2V5XG4gICAgZm9yIChjb25zdCBrZXkgb2YgT2JqZWN0LmtleXMoY29tbW9uT3B0aW9ucykpIHtcbiAgICAgICAgY2hlY2tSZXNNYXBba2V5XSA9IGF3YWl0IGNoZWNrQnVpbGRDb21tb25PcHRpb25zQnlLZXkoa2V5LCBvcHRpb25zW2tleV0sIG9wdGlvbnMpIHx8IHsgbmV3VmFsdWU6IG9wdGlvbnNba2V5XSwgZXJyb3I6ICcnLCBsZXZlbDogJ2Vycm9yJyB9O1xuICAgIH1cbiAgICByZXR1cm4gY2hlY2tSZXNNYXA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjaGVja0J1bmRsZUNvbXByZXNzaW9uU2V0dGluZyh2YWx1ZTogQnVuZGxlQ29tcHJlc3Npb25UeXBlLCBzdXBwb3J0ZWRDb21wcmVzc2lvblR5cGVzOiBCdW5kbGVDb21wcmVzc2lvblR5cGVbXSkge1xuICAgIGNvbnN0IHJlc3VsdCA9IHtcbiAgICAgICAgZXJyb3I6ICcnLFxuICAgICAgICBuZXdWYWx1ZTogdmFsdWUsXG4gICAgfTtcbiAgICBpZiAoc3VwcG9ydGVkQ29tcHJlc3Npb25UeXBlcyAmJiAtMSA9PT0gc3VwcG9ydGVkQ29tcHJlc3Npb25UeXBlcy5pbmRleE9mKHZhbHVlKSkge1xuICAgICAgICByZXN1bHQubmV3VmFsdWUgPSBCdW5kbGVDb21wcmVzc2lvblR5cGVzLk1FUkdFX0RFUDtcbiAgICAgICAgcmVzdWx0LmVycm9yID0gYCBjb21wcmVzc2lvbiB0eXBlKCR7dmFsdWV9KSBpcyBpbnZhbGlkIGZvciB0aGlzIHBsYXRmb3JtIWA7XG4gICAgfVxuICAgIHJldHVybiByZXN1bHQ7XG59XG4vKipcbiAqIOaVtOWQiOaehOW7uumFjee9rueahOW8leaTjuaooeWdl+mFjee9rlxuICog6KeE5YiZ77yaXG4gKiAgIOWtl+auteWAvOS4uuW4g+WwlOWAvO+8jOWImeW9k+WJjeWAvOS9nOS4uuatpOaooeWdl+eahOW8gOWFs1xuICogICDlrZfmrrXlgLzkuLrlrZfnrKbkuLLvvIzliJnmoLnmja4gb3ZlcndyaXRlTW9kdWxlQ29uZmlnIOmFjee9ruWAvOi/m+ihjOWJlOmZpOabv+aNolxuICogQHBhcmFtIG9wdGlvbnMgXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBoYW5kbGVPdmVyd3JpdGVQcm9qZWN0U2V0dGluZ3Mob3B0aW9uczogSUJ1aWxkVGFza09wdGlvbikge1xuICAgIGNvbnN0IG92ZXJ3cml0ZU1vZHVsZXMgPSBvcHRpb25zLm92ZXJ3cml0ZVByb2plY3RTZXR0aW5ncz8uaW5jbHVkZU1vZHVsZXM7XG4gICAgbGV0IGluY2x1ZGVNb2R1bGVzID0gb3B0aW9ucy5pbmNsdWRlTW9kdWxlcztcbiAgICBpZiAoaW5jbHVkZU1vZHVsZXMgJiYgb3ZlcndyaXRlTW9kdWxlcyAmJiBpbmNsdWRlTW9kdWxlcy5sZW5ndGgpIHtcbiAgICAgICAgZm9yIChjb25zdCBtb2R1bGUgaW4gb3ZlcndyaXRlTW9kdWxlcykge1xuICAgICAgICAgICAgaWYgKG92ZXJ3cml0ZU1vZHVsZXNbbW9kdWxlXSAhPT0gJ2luaGVyaXQtcHJvamVjdC1zZXR0aW5nJykge1xuICAgICAgICAgICAgICAgIHN3aXRjaCAob3ZlcndyaXRlTW9kdWxlc1ttb2R1bGVdKSB7XG4gICAgICAgICAgICAgICAgICAgIGNhc2UgJ29uJzpcbiAgICAgICAgICAgICAgICAgICAgICAgIGluY2x1ZGVNb2R1bGVzLnB1c2gobW9kdWxlKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgICBjYXNlICdvZmYnOlxuICAgICAgICAgICAgICAgICAgICAgICAgaW5jbHVkZU1vZHVsZXMgPSBpbmNsdWRlTW9kdWxlcy5maWx0ZXIoKGVuZ2luZU1vZHVsZSkgPT4gZW5naW5lTW9kdWxlICE9PSBtb2R1bGUpO1xuICAgICAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAob3ZlcndyaXRlTW9kdWxlQ29uZmlnW21vZHVsZV0pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBvdmVyd3JpdGVNb2R1bGVJbmRleCA9IGluY2x1ZGVNb2R1bGVzLmZpbmRJbmRleChvdmVyd3JpdGVNb2R1bGVDb25maWdbbW9kdWxlXS5tYXRjaCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKG92ZXJ3cml0ZU1vZHVsZUluZGV4ID09PSAtMSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyDmnKrlvIDlkK/mqKHlnZfml7bvvIzmm7/mjaLml6DmlYhcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpbmNsdWRlTW9kdWxlcy5zcGxpY2Uob3ZlcndyaXRlTW9kdWxlSW5kZXgsIDEsIG92ZXJ3cml0ZU1vZHVsZXNbbW9kdWxlXSBhcyBzdHJpbmcpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oJ0ludmFsaWQgb3ZlcndyaXRlIGNvbmZpZyBvZiBlbmdpbmUnKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgb3B0aW9ucy5pbmNsdWRlTW9kdWxlcyA9IEFycmF5LmZyb20obmV3IFNldChpbmNsdWRlTW9kdWxlcykpO1xuICAgIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNoZWNrUHJvamVjdFNldHRpbmcob3B0aW9uczogSUludGVybmFsQnVpbGRPcHRpb25zIHwgSUludGVybmFsQnVuZGxlQnVpbGRPcHRpb25zKSB7XG4gICAgb3B0aW9ucy5lbmdpbmVJbmZvID0gb3B0aW9ucy5lbmdpbmVJbmZvIHx8IEVuZ2luZS5nZXRJbmZvKCk7XG5cbiAgICBjb25zdCB7IGRlc2lnblJlc29sdXRpb24sIHJlbmRlclBpcGVsaW5lLCBwaHlzaWNzQ29uZmlnLCBjdXN0b21MYXllcnMsIHNvcnRpbmdMYXllcnMsIG1hY3JvQ29uZmlnLCBpbmNsdWRlTW9kdWxlcyB9ID0gRW5naW5lLmdldENvbmZpZygpO1xuICAgIC8vIOm7mOiupCBDYW52YXMg6K6+572uXG4gICAgaWYgKCFvcHRpb25zLmRlc2lnblJlc29sdXRpb24pIHtcbiAgICAgICAgb3B0aW9ucy5kZXNpZ25SZXNvbHV0aW9uID0gZGVzaWduUmVzb2x1dGlvbjtcbiAgICB9XG5cbiAgICAvLyByZW5kZXJQaXBlbGluZVxuICAgIGlmICghb3B0aW9ucy5yZW5kZXJQaXBlbGluZSkge1xuICAgICAgICBpZiAocmVuZGVyUGlwZWxpbmUpIHtcbiAgICAgICAgICAgIG9wdGlvbnMucmVuZGVyUGlwZWxpbmUgPSByZW5kZXJQaXBlbGluZTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8vIHBoeXNpY3NDb25maWdcbiAgICBpZiAoIW9wdGlvbnMucGh5c2ljc0NvbmZpZykge1xuICAgICAgICBvcHRpb25zLnBoeXNpY3NDb25maWcgPSBwaHlzaWNzQ29uZmlnO1xuICAgICAgICBpZiAoIW9wdGlvbnMucGh5c2ljc0NvbmZpZy5kZWZhdWx0TWF0ZXJpYWwpIHtcbiAgICAgICAgICAgIG9wdGlvbnMucGh5c2ljc0NvbmZpZy5kZWZhdWx0TWF0ZXJpYWwgPSAnYmEyMTQ3NmYtMjg2Ni00ZjgxLTljNGQtNmUzNTkzMTZlNDQ4JztcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8vIGN1c3RvbUxheWVyc1xuICAgIGlmICghb3B0aW9ucy5jdXN0b21MYXllcnMpIHtcbiAgICAgICAgb3B0aW9ucy5jdXN0b21MYXllcnMgPSBjdXN0b21MYXllcnM7XG4gICAgfVxuXG4gICAgLy8gc29ydGluZ0xheWVyc1xuICAgIGlmICghb3B0aW9ucy5zb3J0aW5nTGF5ZXJzKSB7XG4gICAgICAgIGlmIChzb3J0aW5nTGF5ZXJzKSB7XG4gICAgICAgICAgICBvcHRpb25zLnNvcnRpbmdMYXllcnMgPSBzb3J0aW5nTGF5ZXJzO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLy8gbWFjcm8g6YWN572uXG4gICAgaWYgKCFvcHRpb25zLm1hY3JvQ29uZmlnKSB7XG4gICAgICAgIGlmIChtYWNyb0NvbmZpZykge1xuICAgICAgICAgICAgb3B0aW9ucy5tYWNyb0NvbmZpZyA9IG1hY3JvQ29uZmlnO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCFvcHRpb25zLmluY2x1ZGVNb2R1bGVzIHx8ICFvcHRpb25zLmluY2x1ZGVNb2R1bGVzLmxlbmd0aCkge1xuICAgICAgICBvcHRpb25zLmluY2x1ZGVNb2R1bGVzID0gaW5jbHVkZU1vZHVsZXM7XG4gICAgfVxuXG4gICAgaWYgKCFvcHRpb25zLmZsYWdzKSB7XG4gICAgICAgIG9wdGlvbnMuZmxhZ3MgPSB7XG4gICAgICAgICAgICBMT0FEX0JVTExFVF9NQU5VQUxMWTogZmFsc2UsXG4gICAgICAgICAgICBMT0FEX1NQSU5FX01BTlVBTExZOiBmYWxzZSxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAoIW9wdGlvbnMuc3BsYXNoU2NyZWVuKSB7XG4gICAgICAgIG9wdGlvbnMuc3BsYXNoU2NyZWVuID0gRW5naW5lLmdldENvbmZpZygpLnNwbGFzaFNjcmVlbjtcbiAgICB9XG5cbn0iXX0=