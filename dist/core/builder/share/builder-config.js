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
Object.defineProperty(exports, "__esModule", { value: true });
exports.commonOptionConfigs = exports.BuildGlobalInfo = void 0;
exports.getBuildCommonOptions = getBuildCommonOptions;
exports.getDefaultConfig = getDefaultConfig;
const path_1 = require("path");
const utils_1 = require("./utils");
const configuration_1 = require("../../configuration");
exports.BuildGlobalInfo = {
    // 一些常量
    LIBRARY_NAME: 'library',
    IMPORT_HEADER: 'import',
    RESOURCES: 'resources',
    SUBPACKAGES_HEADER: 'subpackages',
    ASSETS_HEADER: 'assets',
    REMOTE_HEADER: 'remote',
    NATIVE_HEADER: 'native',
    BUNDLE_SCRIPTS_HEADER: 'bundle-scripts',
    SCRIPT_NAME: 'index.js',
    CONFIG_NAME: 'config.json',
    BUNDLE_ZIP_NAME: 'res.zip',
    projectRoot: '',
    buildTemplateDir: '',
    projectTempDir: '',
    projectName: 'projectName',
    debugMode: false,
    isCommand: false,
    buildOptionsFileName: 'cocos.compile.config.json',
};
function getBuildCommonOptions() {
    const defaultOptions = (0, utils_1.getOptionsDefault)(exports.commonOptionConfigs);
    return {
        ...defaultOptions,
        moveRemoteBundleScript: false,
        packages: {},
    };
}
function getDefaultConfig() {
    return {
        common: getBuildCommonOptions(),
        platforms: {
        // 'web-desktop': { xxx }
        },
        useCacheConfig: {
            serializeData: true,
            engine: true,
            textureCompress: true,
            autoAtlas: true,
        },
        bundleConfig: {
            custom: {},
        },
        textureCompressConfig: {
            userPreset: {},
            defaultConfig: {
                default: {
                    name: 'Default Opaque',
                    options: {
                        miniGame: {
                            etc1_rgb: {
                                quality: 'fast'
                            },
                            pvrtc_4bits_rgb: {
                                quality: 'fast'
                            },
                            jpg: {
                                quality: 80
                            }
                        },
                        android: {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            etc1_rgb: {
                                quality: 'fast'
                            },
                            jpg: {
                                quality: 80
                            }
                        },
                        'harmonyos-next': {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            etc1_rgb: {
                                quality: 'fast'
                            },
                            jpg: {
                                quality: 80
                            }
                        },
                        ios: {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            pvrtc_4bits_rgb: {
                                quality: 'fast'
                            },
                            jpg: {
                                quality: 80
                            }
                        },
                        web: {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            etc1_rgb: {
                                quality: 'fast'
                            },
                            pvrtc_4bits_rgb: {
                                quality: 'fast'
                            },
                            png: {
                                quality: 80
                            }
                        },
                        pc: {}
                    }
                },
                transparent: {
                    name: 'Default Transparent',
                    options: {
                        miniGame: {
                            etc1_rgb_a: {
                                quality: 'fast'
                            },
                            pvrtc_4bits_rgb_a: {
                                quality: 'fast'
                            },
                            png: {
                                quality: 80
                            }
                        },
                        android: {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            etc1_rgb_a: {
                                quality: 'fast'
                            },
                            png: {
                                quality: 80
                            }
                        },
                        'harmonyos-next': {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            etc1_rgb_a: {
                                quality: 'fast'
                            },
                            png: {
                                quality: 80
                            }
                        },
                        ios: {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            pvrtc_4bits_rgb_a: {
                                quality: 'fast'
                            },
                            png: {
                                quality: 80
                            }
                        },
                        web: {
                            astc_8x8: {
                                quality: 'medium'
                            },
                            etc1_rgb_a: {
                                quality: 'fast'
                            },
                            pvrtc_4bits_rgb_a: {
                                quality: 'fast'
                            },
                            png: {
                                quality: 80
                            }
                        },
                        pc: {}
                    }
                }
            },
            customConfigs: {},
            genMipmaps: true
        }
    };
}
class BuilderConfig {
    /**
     * 持有的可双向绑定的配置管理实例
     */
    _configInstance;
    getProject(path, scope) {
        return this._configInstance.get(path, scope);
    }
    setProject(path, value, scope) {
        return this._configInstance.set(path, value, scope);
    }
    constructor() {
    }
    _init = false;
    async init() {
        if (this._init) {
            return;
        }
        const project = await Promise.resolve().then(() => __importStar(require('../../project')));
        const projectInfo = project.default.getInfo();
        exports.BuildGlobalInfo.projectName = projectInfo.name;
        exports.BuildGlobalInfo.projectRoot = project.default.path;
        exports.BuildGlobalInfo.buildTemplateDir = (0, path_1.join)(exports.BuildGlobalInfo.projectRoot, 'build-template');
        exports.BuildGlobalInfo.projectTempDir = (0, path_1.join)(exports.BuildGlobalInfo.projectRoot, 'temp', 'builder');
        this._init = true;
        this._configInstance = await configuration_1.configurationRegistry.register('builder', getDefaultConfig());
        await this.getProject();
    }
}
exports.default = new BuilderConfig();
exports.commonOptionConfigs = {
    platform: {
        label: 'i18n:builder.options.platform',
        default: 'web-mobile',
        type: 'string',
    },
    name: {
        label: 'i18n:builder.options.name',
        type: 'string',
        default: (0, path_1.basename)(exports.BuildGlobalInfo.projectRoot),
        verifyRules: ['required'],
    },
    polyfills: {
        label: 'i18n:builder.options.polyfills',
        description: 'i18n:builder.options.polyfills_tips',
        type: 'object',
        hidden: true,
        default: {
            asyncFunctions: false,
        },
        properties: {
            asyncFunctions: {
                label: 'i18n:builder.options.async_functions',
                description: 'i18n:builder.options.async_functions_tips',
                type: 'boolean',
                default: false,
            },
            coreJs: {
                label: 'i18n:builder.options.core_js',
                description: 'i18n:builder.options.core_js_tips',
                type: 'boolean',
                default: false,
            },
        },
    },
    buildScriptTargets: {
        label: 'i18n:builder.options.buildScriptTargets',
        description: 'i18n:builder.options.buildScriptTargetsTips',
        hidden: true,
        type: 'string',
        default: '',
    },
    server: {
        label: 'i18n:builder.options.remote_server_address',
        description: 'i18n:builder.options.remote_server_address_tips',
        default: '',
        type: 'string',
        verifyRules: ['http'],
    },
    sourceMaps: {
        label: 'i18n:builder.options.sourceMap',
        default: 'inline',
        description: 'i18n:builder.options.sourceMapTips',
        type: 'enum',
        items: [{
                label: 'i18n:builder.off',
                value: 'false',
            }, {
                label: 'i18n:builder.options.sourceMapsInline',
                value: 'inline',
            }, {
                label: 'i18n:builder.options.standaloneSourceMaps',
                value: 'true',
            }],
    },
    experimentalEraseModules: {
        label: 'i18n:builder.options.experimental_erase_modules',
        description: 'i18n:builder.options.experimental_erase_modules_tips',
        default: false,
        experiment: true,
        type: 'boolean',
    },
    startSceneAssetBundle: {
        label: 'i18n:builder.options.start_scene_asset_bundle',
        description: 'i18n:builder.options.start_scene_asset_bundle_tips',
        default: false,
        hidden: true,
        type: 'boolean',
    },
    bundleConfigs: {
        label: 'i18n:builder.options.includeBundles',
        default: [],
        type: 'array',
        items: {
            type: 'object',
            properties: {}, // Placeholder for bundle config properties if needed
        },
        verifyLevel: 'warn',
    },
    // 之前 ios-app-clip 有隐藏 buildPath 的需求
    buildPath: {
        label: 'i18n:builder.options.build_path',
        description: 'i18n:builder.tips.build_path',
        default: 'project://build',
        type: 'string',
        verifyRules: ['required'],
    },
    debug: {
        label: 'i18n:builder.options.debug',
        description: 'i18n:builder.options.debugTips',
        default: true,
        type: 'boolean',
    },
    mangleProperties: {
        label: 'i18n:builder.options.mangleProperties',
        description: 'i18n:builder.options.manglePropertiesTip',
        default: false,
        type: 'boolean',
    },
    inlineEnum: {
        label: 'i18n:builder.options.inlineEnum',
        description: 'i18n:builder.options.inlineEnumTip',
        default: true,
        type: 'boolean',
    },
    md5Cache: {
        label: 'i18n:builder.options.md5_cache',
        description: 'i18n:builder.options.md5CacheTips',
        default: false,
        type: 'boolean',
    },
    md5CacheOptions: {
        default: {
            excludes: [],
            includes: [],
            replaceOnly: [],
            handleTemplateMd5Link: true,
        },
        type: 'object',
        properties: {
            excludes: { type: 'array', items: { type: 'string' }, default: [] },
            includes: { type: 'array', items: { type: 'string' }, default: [] },
            replaceOnly: { type: 'array', items: { type: 'string' }, default: [] },
            handleTemplateMd5Link: { type: 'boolean', default: true },
        },
    },
    mainBundleIsRemote: {
        label: 'i18n:builder.options.main_bundle_is_remote',
        description: 'i18n:builder.asset_bundle.remote_bundle_invalid_tooltip',
        default: false,
        type: 'boolean',
    },
    mainBundleCompressionType: {
        label: 'i18n:builder.options.main_bundle_compression_type',
        description: 'i18n:builder.asset_bundle.compression_type_tooltip',
        default: 'merge_dep',
        type: 'string',
    },
    useSplashScreen: {
        label: 'i18n:builder.use_splash_screen',
        default: true,
        type: 'boolean',
    },
    bundleCommonChunk: {
        label: 'i18n:builder.bundleCommonChunk',
        description: 'i18n:builder.bundleCommonChunkTips',
        default: false,
        type: 'boolean',
    },
    skipCompressTexture: {
        label: 'i18n:builder.options.skip_compress_texture',
        default: false,
        type: 'boolean',
    },
    packAutoAtlas: {
        label: 'i18n:builder.options.pack_autoAtlas',
        default: true,
        type: 'boolean',
    },
    startScene: {
        label: 'i18n:builder.options.start_scene',
        description: 'i18n:builder.options.startSceneTips',
        default: '',
        type: 'string',
    },
    outputName: {
        // 这个数据界面不显示，不需要 i18n
        description: '构建的输出目录名，将会作为后续构建任务上的名称',
        default: '',
        type: 'string',
        verifyRules: ['required', 'normalName'],
    },
    taskName: {
        default: '',
        type: 'string',
        verifyRules: ['required'],
    },
    scenes: {
        label: 'i18n:builder.options.scenes',
        description: 'i18n:builder.tips.build_scenes',
        default: [],
        type: 'array',
        items: {
            type: 'object',
            properties: {
                url: { type: 'string' },
                uuid: { type: 'string' },
            },
        },
    },
    overwriteProjectSettings: {
        default: {
            macroConfig: {
                cleanupImageCache: 'inherit-project-setting',
            },
            includeModules: {
                physics: 'inherit-project-setting',
                'physics-2d': 'inherit-project-setting',
                'gfx-webgl2': 'off',
            },
        },
        type: 'object',
        properties: {
            macroConfig: {
                type: 'object',
                properties: {
                    cleanupImageCache: { type: 'string', default: 'inherit-project-setting' },
                },
            },
            includeModules: {
                type: 'object',
                properties: {
                    physics: { type: 'string', default: 'inherit-project-setting' },
                    'physics-2d': { type: 'string', default: 'inherit-project-setting' },
                    'gfx-webgl2': { type: 'string', default: 'off' },
                },
            },
        },
    },
    nativeCodeBundleMode: {
        default: 'asmjs',
        type: 'string',
    },
    wasmCompressionMode: {
        hidden: true,
        default: false,
        type: 'boolean',
    },
    binGroupConfig: {
        default: {
            threshold: 16,
            enable: false,
        },
        type: 'object',
        label: 'i18n:builder.options.bin_group_config',
        properties: {
            enable: {
                label: 'i18n:builder.options.enable_cconb_group',
                description: 'i18n:builder.options.enable_cconb_group_tips',
                type: 'boolean',
                default: false,
            },
            threshold: {
                type: 'number',
                default: 16,
            },
        },
    },
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVpbGRlci1jb25maWcuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3NoYXJlL2J1aWxkZXItY29uZmlnLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQStCQSxzREFPQztBQUVELDRDQXVKQztBQS9MRCwrQkFBc0M7QUFDdEMsbUNBQTRDO0FBQzVDLHVEQUFvRztBQUt2RixRQUFBLGVBQWUsR0FBRztJQUMzQixPQUFPO0lBQ1AsWUFBWSxFQUFFLFNBQVM7SUFDdkIsYUFBYSxFQUFFLFFBQVE7SUFDdkIsU0FBUyxFQUFFLFdBQVc7SUFDdEIsa0JBQWtCLEVBQUUsYUFBYTtJQUNqQyxhQUFhLEVBQUUsUUFBUTtJQUN2QixhQUFhLEVBQUUsUUFBUTtJQUN2QixhQUFhLEVBQUUsUUFBUTtJQUN2QixxQkFBcUIsRUFBRSxnQkFBZ0I7SUFDdkMsV0FBVyxFQUFFLFVBQVU7SUFDdkIsV0FBVyxFQUFFLGFBQWE7SUFDMUIsZUFBZSxFQUFFLFNBQVM7SUFDMUIsV0FBVyxFQUFFLEVBQUU7SUFDZixnQkFBZ0IsRUFBRSxFQUFFO0lBQ3BCLGNBQWMsRUFBRSxFQUFFO0lBQ2xCLFdBQVcsRUFBRSxhQUFhO0lBRTFCLFNBQVMsRUFBRSxLQUFLO0lBQ2hCLFNBQVMsRUFBRSxLQUFLO0lBRWhCLG9CQUFvQixFQUFFLDJCQUEyQjtDQUNwRCxDQUFDO0FBRUYsU0FBZ0IscUJBQXFCO0lBQ2pDLE1BQU0sY0FBYyxHQUFHLElBQUEseUJBQWlCLEVBQUMsMkJBQW1CLENBQUMsQ0FBQztJQUM5RCxPQUFPO1FBQ0gsR0FBRyxjQUFjO1FBQ2pCLHNCQUFzQixFQUFFLEtBQUs7UUFDN0IsUUFBUSxFQUFFLEVBQUU7S0FDUSxDQUFDO0FBQzdCLENBQUM7QUFFRCxTQUFnQixnQkFBZ0I7SUFDNUIsT0FBTztRQUNILE1BQU0sRUFBRSxxQkFBcUIsRUFBRTtRQUMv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b3J0IHsgam9pbiwgYmFzZW5hbWUgfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IGdldE9wdGlvbnNEZWZhdWx0IH0gZnJvbSAnLi91dGlscyc7XG5pbXBvcnQgeyBJQmFzZUNvbmZpZ3VyYXRpb24sIENvbmZpZ3VyYXRpb25TY29wZSwgY29uZmlndXJhdGlvblJlZ2lzdHJ5IH0gZnJvbSAnLi4vLi4vY29uZmlndXJhdGlvbic7XG5pbXBvcnQgeyBJQnVpbGRDb21tb25PcHRpb25zLCBQbGF0Zm9ybSB9IGZyb20gJy4uL0B0eXBlcyc7XG5pbXBvcnQgeyBJQnVpbGRlckNvbmZpZ0l0ZW0gfSBmcm9tICcuLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IEJ1aWxkQ29uZmlndXJhdGlvbiB9IGZyb20gJy4uL0B0eXBlcy9jb25maWctZXhwb3J0JztcblxuZXhwb3J0IGNvbnN0IEJ1aWxkR2xvYmFsSW5mbyA9IHtcbiAgICAvLyDkuIDkupvluLjph49cbiAgICBMSUJSQVJZX05BTUU6ICdsaWJyYXJ5JyxcbiAgICBJTVBPUlRfSEVBREVSOiAnaW1wb3J0JyxcbiAgICBSRVNPVVJDRVM6ICdyZXNvdXJjZXMnLFxuICAgIFNVQlBBQ0tBR0VTX0hFQURFUjogJ3N1YnBhY2thZ2VzJyxcbiAgICBBU1NFVFNfSEVBREVSOiAnYXNzZXRzJyxcbiAgICBSRU1PVEVfSEVBREVSOiAncmVtb3RlJyxcbiAgICBOQVRJVkVfSEVBREVSOiAnbmF0aXZlJyxcbiAgICBCVU5ETEVfU0NSSVBUU19IRUFERVI6ICdidW5kbGUtc2NyaXB0cycsXG4gICAgU0NSSVBUX05BTUU6ICdpbmRleC5qcycsXG4gICAgQ09ORklHX05BTUU6ICdjb25maWcuanNvbicsXG4gICAgQlVORExFX1pJUF9OQU1FOiAncmVzLnppcCcsXG4gICAgcHJvamVjdFJvb3Q6ICcnLFxuICAgIGJ1aWxkVGVtcGxhdGVEaXI6ICcnLFxuICAgIHByb2plY3RUZW1wRGlyOiAnJyxcbiAgICBwcm9qZWN0TmFtZTogJ3Byb2plY3ROYW1lJyxcblxuICAgIGRlYnVnTW9kZTogZmFsc2UsXG4gICAgaXNDb21tYW5kOiBmYWxzZSxcblxuICAgIGJ1aWxkT3B0aW9uc0ZpbGVOYW1lOiAnY29jb3MuY29tcGlsZS5jb25maWcuanNvbicsXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0QnVpbGRDb21tb25PcHRpb25zKCk6IElCdWlsZENvbW1vbk9wdGlvbnMge1xuICAgIGNvbnN0IGRlZmF1bHRPcHRpb25zID0gZ2V0T3B0aW9uc0RlZmF1bHQoY29tbW9uT3B0aW9uQ29uZmlncyk7XG4gICAgcmV0dXJuIHtcbiAgICAgICAgLi4uZGVmYXVsdE9wdGlvbnMsXG4gICAgICAgIG1vdmVSZW1vdGVCdW5kbGVTY3JpcHQ6IGZhbHNlLFxuICAgICAgICBwYWNrYWdlczoge30sXG4gICAgfSBhcyBJQnVpbGRDb21tb25PcHRpb25zO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RGVmYXVsdENvbmZpZygpOiBCdWlsZENvbmZpZ3VyYXRpb24ge1xuICAgIHJldHVybiB7XG4gICAgICAgIGNvbW1vbjogZ2V0QnVpbGRDb21tb25PcHRpb25zKCksXG4gICAgICAgIHBsYXRmb3Jtczoge1xuICAgICAgICAgICAgLy8gJ3dlYi1kZXNrdG9wJzogeyB4eHggfVxuICAgICAgICB9LFxuICAgICAgICB1c2VDYWNoZUNvbmZpZzoge1xuICAgICAgICAgICAgc2VyaWFsaXplRGF0YTogdHJ1ZSxcbiAgICAgICAgICAgIGVuZ2luZTogdHJ1ZSxcbiAgICAgICAgICAgIHRleHR1cmVDb21wcmVzczogdHJ1ZSxcbiAgICAgICAgICAgIGF1dG9BdGxhczogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgICAgYnVuZGxlQ29uZmlnOiB7XG4gICAgICAgICAgICBjdXN0b206IHt9LFxuICAgICAgICB9LFxuICAgICAgICB0ZXh0dXJlQ29tcHJlc3NDb25maWc6IHtcbiAgICAgICAgICAgIHVzZXJQcmVzZXQ6IHt9LFxuICAgICAgICAgICAgZGVmYXVsdENvbmZpZzoge1xuICAgICAgICAgICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgICAgICAgICAgbmFtZTogJ0RlZmF1bHQgT3BhcXVlJyxcbiAgICAgICAgICAgICAgICAgICAgb3B0aW9uczoge1xuICAgICAgICAgICAgICAgICAgICAgICAgbWluaUdhbWU6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBldGMxX3JnYjoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnZmFzdCdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHB2cnRjXzRiaXRzX3JnYjoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnZmFzdCdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGpwZzoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiA4MFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICBhbmRyb2lkOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYXN0Y184eDg6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ21lZGl1bSdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGV0YzFfcmdiOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHF1YWxpdHk6ICdmYXN0J1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAganBnOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHF1YWxpdHk6IDgwXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICdoYXJtb255b3MtbmV4dCc6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBhc3RjXzh4ODoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnbWVkaXVtJ1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZXRjMV9yZ2I6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ2Zhc3QnXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBqcGc6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogODBcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgaW9zOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYXN0Y184eDg6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ21lZGl1bSdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHB2cnRjXzRiaXRzX3JnYjoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnZmFzdCdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGpwZzoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiA4MFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICB3ZWI6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBhc3RjXzh4ODoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnbWVkaXVtJ1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZXRjMV9yZ2I6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ2Zhc3QnXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwdnJ0Y180Yml0c19yZ2I6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ2Zhc3QnXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwbmc6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogODBcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgcGM6IHt9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHRyYW5zcGFyZW50OiB7XG4gICAgICAgICAgICAgICAgICAgIG5hbWU6ICdEZWZhdWx0IFRyYW5zcGFyZW50JyxcbiAgICAgICAgICAgICAgICAgICAgb3B0aW9uczoge1xuICAgICAgICAgICAgICAgICAgICAgICAgbWluaUdhbWU6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBldGMxX3JnYl9hOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHF1YWxpdHk6ICdmYXN0J1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcHZydGNfNGJpdHNfcmdiX2E6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ2Zhc3QnXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwbmc6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogODBcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgYW5kcm9pZDoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGFzdGNfOHg4OiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHF1YWxpdHk6ICdtZWRpdW0nXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBldGMxX3JnYl9hOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHF1YWxpdHk6ICdmYXN0J1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcG5nOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHF1YWxpdHk6IDgwXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICdoYXJtb255b3MtbmV4dCc6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBhc3RjXzh4ODoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnbWVkaXVtJ1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZXRjMV9yZ2JfYToge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnZmFzdCdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBuZzoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiA4MFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICBpb3M6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBhc3RjXzh4ODoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnbWVkaXVtJ1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcHZydGNfNGJpdHNfcmdiX2E6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ2Zhc3QnXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwbmc6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogODBcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgd2ViOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYXN0Y184eDg6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ21lZGl1bSdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGV0YzFfcmdiX2E6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcXVhbGl0eTogJ2Zhc3QnXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwdnJ0Y180Yml0c19yZ2JfYToge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiAnZmFzdCdcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBuZzoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBxdWFsaXR5OiA4MFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICBwYzoge31cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBjdXN0b21Db25maWdzOiB7fSxcbiAgICAgICAgICAgIGdlbk1pcG1hcHM6IHRydWVcbiAgICAgICAgfVxuICAgIH07XG59XG5cbmNsYXNzIEJ1aWxkZXJDb25maWcge1xuICAgIC8qKlxuICAgICAqIOaMgeacieeahOWPr+WPjOWQkee7keWumueahOmFjee9rueuoeeQhuWunuS+i1xuICAgICAqL1xuICAgIHByaXZhdGUgX2NvbmZpZ0luc3RhbmNlITogSUJhc2VDb25maWd1cmF0aW9uO1xuICAgIGdldFByb2plY3Q8VD4ocGF0aD86IHN0cmluZywgc2NvcGU/OiBDb25maWd1cmF0aW9uU2NvcGUpOiBQcm9taXNlPFQ+IHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX2NvbmZpZ0luc3RhbmNlLmdldChwYXRoLCBzY29wZSk7XG4gICAgfVxuXG4gICAgc2V0UHJvamVjdChwYXRoOiBzdHJpbmcsIHZhbHVlOiBhbnksIHNjb3BlPzogQ29uZmlndXJhdGlvblNjb3BlKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9jb25maWdJbnN0YW5jZS5zZXQocGF0aCwgdmFsdWUsIHNjb3BlKTtcbiAgICB9XG5cbiAgICBjb25zdHJ1Y3RvcigpIHtcblxuICAgIH1cblxuICAgIF9pbml0ID0gZmFsc2U7XG5cbiAgICBhc3luYyBpbml0KCkge1xuICAgICAgICBpZiAodGhpcy5faW5pdCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHByb2plY3QgPSBhd2FpdCBpbXBvcnQoJy4uLy4uL3Byb2plY3QnKTtcbiAgICAgICAgY29uc3QgcHJvamVjdEluZm8gPSBwcm9qZWN0LmRlZmF1bHQuZ2V0SW5mbygpO1xuICAgICAgICBCdWlsZEdsb2JhbEluZm8ucHJvamVjdE5hbWUgPSBwcm9qZWN0SW5mby5uYW1lO1xuICAgICAgICBCdWlsZEdsb2JhbEluZm8ucHJvamVjdFJvb3QgPSBwcm9qZWN0LmRlZmF1bHQucGF0aDtcbiAgICAgICAgQnVpbGRHbG9iYWxJbmZvLmJ1aWxkVGVtcGxhdGVEaXIgPSBqb2luKEJ1aWxkR2xvYmFsSW5mby5wcm9qZWN0Um9vdCwgJ2J1aWxkLXRlbXBsYXRlJyk7XG4gICAgICAgIEJ1aWxkR2xvYmFsSW5mby5wcm9qZWN0VGVtcERpciA9IGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LCAndGVtcCcsICdidWlsZGVyJywpO1xuICAgICAgICB0aGlzLl9pbml0ID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5fY29uZmlnSW5zdGFuY2UgPSBhd2FpdCBjb25maWd1cmF0aW9uUmVnaXN0cnkucmVnaXN0ZXIoJ2J1aWxkZXInLCBnZXREZWZhdWx0Q29uZmlnKCkpO1xuICAgICAgICBhd2FpdCB0aGlzLmdldFByb2plY3Q8UmVjb3JkPHN0cmluZywgYW55Pj4oKTtcbiAgICB9XG59XG5cbmV4cG9ydCBkZWZhdWx0IG5ldyBCdWlsZGVyQ29uZmlnKCk7XG5cblxuZXhwb3J0IGNvbnN0IGNvbW1vbk9wdGlvbkNvbmZpZ3M6IFJlY29yZDxzdHJpbmcsIElCdWlsZGVyQ29uZmlnSXRlbT4gPSB7XG4gICAgcGxhdGZvcm06IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5wbGF0Zm9ybScsXG4gICAgICAgIGRlZmF1bHQ6ICd3ZWItbW9iaWxlJyxcbiAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgfSxcbiAgICBuYW1lOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMubmFtZScsXG4gICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICBkZWZhdWx0OiBiYXNlbmFtZShCdWlsZEdsb2JhbEluZm8ucHJvamVjdFJvb3QpLFxuICAgICAgICB2ZXJpZnlSdWxlczogWydyZXF1aXJlZCddLFxuICAgIH0sXG4gICAgcG9seWZpbGxzOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMucG9seWZpbGxzJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5wb2x5ZmlsbHNfdGlwcycsXG4gICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICBoaWRkZW46IHRydWUsXG4gICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgIGFzeW5jRnVuY3Rpb25zOiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgICAgYXN5bmNGdW5jdGlvbnM6IHtcbiAgICAgICAgICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLmFzeW5jX2Z1bmN0aW9ucycsXG4gICAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5hc3luY19mdW5jdGlvbnNfdGlwcycsXG4gICAgICAgICAgICAgICAgdHlwZTogJ2Jvb2xlYW4nLFxuICAgICAgICAgICAgICAgIGRlZmF1bHQ6IGZhbHNlLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGNvcmVKczoge1xuICAgICAgICAgICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuY29yZV9qcycsXG4gICAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5jb3JlX2pzX3RpcHMnLFxuICAgICAgICAgICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgICAgICAgICBkZWZhdWx0OiBmYWxzZSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgfSxcbiAgICBidWlsZFNjcmlwdFRhcmdldHM6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5idWlsZFNjcmlwdFRhcmdldHMnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ2kxOG46YnVpbGRlci5vcHRpb25zLmJ1aWxkU2NyaXB0VGFyZ2V0c1RpcHMnLFxuICAgICAgICBoaWRkZW46IHRydWUsXG4gICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICBkZWZhdWx0OiAnJyxcbiAgICB9LFxuICAgIHNlcnZlcjoge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLnJlbW90ZV9zZXJ2ZXJfYWRkcmVzcycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMucmVtb3RlX3NlcnZlcl9hZGRyZXNzX3RpcHMnLFxuICAgICAgICBkZWZhdWx0OiAnJyxcbiAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgIHZlcmlmeVJ1bGVzOiBbJ2h0dHAnXSxcbiAgICB9LFxuICAgIHNvdXJjZU1hcHM6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5zb3VyY2VNYXAnLFxuICAgICAgICBkZWZhdWx0OiAnaW5saW5lJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5zb3VyY2VNYXBUaXBzJyxcbiAgICAgICAgdHlwZTogJ2VudW0nLFxuICAgICAgICBpdGVtczogW3tcbiAgICAgICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9mZicsXG4gICAgICAgICAgICB2YWx1ZTogJ2ZhbHNlJyxcbiAgICAgICAgfSwge1xuICAgICAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5zb3VyY2VNYXBzSW5saW5lJyxcbiAgICAgICAgICAgIHZhbHVlOiAnaW5saW5lJyxcbiAgICAgICAgfSwge1xuICAgICAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5zdGFuZGFsb25lU291cmNlTWFwcycsXG4gICAgICAgICAgICB2YWx1ZTogJ3RydWUnLFxuICAgICAgICB9XSxcbiAgICB9LFxuICAgIGV4cGVyaW1lbnRhbEVyYXNlTW9kdWxlczoge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLmV4cGVyaW1lbnRhbF9lcmFzZV9tb2R1bGVzJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5leHBlcmltZW50YWxfZXJhc2VfbW9kdWxlc190aXBzJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgIGV4cGVyaW1lbnQ6IHRydWUsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICB9LFxuICAgIHN0YXJ0U2NlbmVBc3NldEJ1bmRsZToge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLnN0YXJ0X3NjZW5lX2Fzc2V0X2J1bmRsZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuc3RhcnRfc2NlbmVfYXNzZXRfYnVuZGxlX3RpcHMnLFxuICAgICAgICBkZWZhdWx0OiBmYWxzZSxcbiAgICAgICAgaGlkZGVuOiB0cnVlLFxuICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgfSxcbiAgICBidW5kbGVDb25maWdzOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuaW5jbHVkZUJ1bmRsZXMnLFxuICAgICAgICBkZWZhdWx0OiBbXSxcbiAgICAgICAgdHlwZTogJ2FycmF5JyxcbiAgICAgICAgaXRlbXM6IHtcbiAgICAgICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICAgICAgcHJvcGVydGllczoge30sIC8vIFBsYWNlaG9sZGVyIGZvciBidW5kbGUgY29uZmlnIHByb3BlcnRpZXMgaWYgbmVlZGVkXG4gICAgICAgIH0sXG4gICAgICAgIHZlcmlmeUxldmVsOiAnd2FybicsXG4gICAgfSxcbiAgICAvLyDkuYvliY0gaW9zLWFwcC1jbGlwIOaciemakOiXjyBidWlsZFBhdGgg55qE6ZyA5rGCXG4gICAgYnVpbGRQYXRoOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuYnVpbGRfcGF0aCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnaTE4bjpidWlsZGVyLnRpcHMuYnVpbGRfcGF0aCcsXG4gICAgICAgIGRlZmF1bHQ6ICdwcm9qZWN0Oi8vYnVpbGQnLFxuICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgdmVyaWZ5UnVsZXM6IFsncmVxdWlyZWQnXSxcbiAgICB9LFxuICAgIGRlYnVnOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuZGVidWcnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ2kxOG46YnVpbGRlci5vcHRpb25zLmRlYnVnVGlwcycsXG4gICAgICAgIGRlZmF1bHQ6IHRydWUsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICB9LFxuICAgIG1hbmdsZVByb3BlcnRpZXM6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5tYW5nbGVQcm9wZXJ0aWVzJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5tYW5nbGVQcm9wZXJ0aWVzVGlwJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICB9LFxuICAgIGlubGluZUVudW06IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5pbmxpbmVFbnVtJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5pbmxpbmVFbnVtVGlwJyxcbiAgICAgICAgZGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgdHlwZTogJ2Jvb2xlYW4nLFxuICAgIH0sXG4gICAgbWQ1Q2FjaGU6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5tZDVfY2FjaGUnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ2kxOG46YnVpbGRlci5vcHRpb25zLm1kNUNhY2hlVGlwcycsXG4gICAgICAgIGRlZmF1bHQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgfSxcbiAgICBtZDVDYWNoZU9wdGlvbnM6IHtcbiAgICAgICAgZGVmYXVsdDoge1xuICAgICAgICAgICAgZXhjbHVkZXM6IFtdLFxuICAgICAgICAgICAgaW5jbHVkZXM6IFtdLFxuICAgICAgICAgICAgcmVwbGFjZU9ubHk6IFtdLFxuICAgICAgICAgICAgaGFuZGxlVGVtcGxhdGVNZDVMaW5rOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgICAgZXhjbHVkZXM6IHsgdHlwZTogJ2FycmF5JywgaXRlbXM6IHsgdHlwZTogJ3N0cmluZycgfSwgZGVmYXVsdDogW10gfSxcbiAgICAgICAgICAgIGluY2x1ZGVzOiB7IHR5cGU6ICdhcnJheScsIGl0ZW1zOiB7IHR5cGU6ICdzdHJpbmcnIH0sIGRlZmF1bHQ6IFtdIH0sXG4gICAgICAgICAgICByZXBsYWNlT25seTogeyB0eXBlOiAnYXJyYXknLCBpdGVtczogeyB0eXBlOiAnc3RyaW5nJyB9LCBkZWZhdWx0OiBbXSB9LFxuICAgICAgICAgICAgaGFuZGxlVGVtcGxhdGVNZDVMaW5rOiB7IHR5cGU6ICdib29sZWFuJywgZGVmYXVsdDogdHJ1ZSB9LFxuICAgICAgICB9LFxuICAgIH0sXG4gICAgbWFpbkJ1bmRsZUlzUmVtb3RlOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMubWFpbl9idW5kbGVfaXNfcmVtb3RlJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIuYXNzZXRfYnVuZGxlLnJlbW90ZV9idW5kbGVfaW52YWxpZF90b29sdGlwJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICB9LFxuICAgIG1haW5CdW5kbGVDb21wcmVzc2lvblR5cGU6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5tYWluX2J1bmRsZV9jb21wcmVzc2lvbl90eXBlJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIuYXNzZXRfYnVuZGxlLmNvbXByZXNzaW9uX3R5cGVfdG9vbHRpcCcsXG4gICAgICAgIGRlZmF1bHQ6ICdtZXJnZV9kZXAnLFxuICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICB9LFxuICAgIHVzZVNwbGFzaFNjcmVlbjoge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci51c2Vfc3BsYXNoX3NjcmVlbicsXG4gICAgICAgIGRlZmF1bHQ6IHRydWUsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICB9LFxuICAgIGJ1bmRsZUNvbW1vbkNodW5rOiB7XG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLmJ1bmRsZUNvbW1vbkNodW5rJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIuYnVuZGxlQ29tbW9uQ2h1bmtUaXBzJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICB9LFxuICAgIHNraXBDb21wcmVzc1RleHR1cmU6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5za2lwX2NvbXByZXNzX3RleHR1cmUnLFxuICAgICAgICBkZWZhdWx0OiBmYWxzZSxcbiAgICAgICAgdHlwZTogJ2Jvb2xlYW4nLFxuICAgIH0sXG4gICAgcGFja0F1dG9BdGxhczoge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLnBhY2tfYXV0b0F0bGFzJyxcbiAgICAgICAgZGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgdHlwZTogJ2Jvb2xlYW4nLFxuICAgIH0sXG4gICAgc3RhcnRTY2VuZToge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLnN0YXJ0X3NjZW5lJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOmJ1aWxkZXIub3B0aW9ucy5zdGFydFNjZW5lVGlwcycsXG4gICAgICAgIGRlZmF1bHQ6ICcnLFxuICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICB9LFxuICAgIG91dHB1dE5hbWU6IHtcbiAgICAgICAgLy8g6L+Z5Liq5pWw5o2u55WM6Z2i5LiN5pi+56S677yM5LiN6ZyA6KaBIGkxOG5cbiAgICAgICAgZGVzY3JpcHRpb246ICfmnoTlu7rnmoTovpPlh7rnm67lvZXlkI3vvIzlsIbkvJrkvZzkuLrlkI7nu63mnoTlu7rku7vliqHkuIrnmoTlkI3np7AnLFxuICAgICAgICBkZWZhdWx0OiAnJyxcbiAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgIHZlcmlmeVJ1bGVzOiBbJ3JlcXVpcmVkJywgJ25vcm1hbE5hbWUnXSxcbiAgICB9LFxuICAgIHRhc2tOYW1lOiB7XG4gICAgICAgIGRlZmF1bHQ6ICcnLFxuICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgdmVyaWZ5UnVsZXM6IFsncmVxdWlyZWQnXSxcbiAgICB9LFxuICAgIHNjZW5lczoge1xuICAgICAgICBsYWJlbDogJ2kxOG46YnVpbGRlci5vcHRpb25zLnNjZW5lcycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnaTE4bjpidWlsZGVyLnRpcHMuYnVpbGRfc2NlbmVzJyxcbiAgICAgICAgZGVmYXVsdDogW10sXG4gICAgICAgIHR5cGU6ICdhcnJheScsXG4gICAgICAgIGl0ZW1zOiB7XG4gICAgICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICAgICAgICB1cmw6IHsgdHlwZTogJ3N0cmluZycgfSxcbiAgICAgICAgICAgICAgICB1dWlkOiB7IHR5cGU6ICdzdHJpbmcnIH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgIH0sXG4gICAgb3ZlcndyaXRlUHJvamVjdFNldHRpbmdzOiB7XG4gICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgIG1hY3JvQ29uZmlnOiB7XG4gICAgICAgICAgICAgICAgY2xlYW51cEltYWdlQ2FjaGU6ICdpbmhlcml0LXByb2plY3Qtc2V0dGluZycsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgaW5jbHVkZU1vZHVsZXM6IHtcbiAgICAgICAgICAgICAgICBwaHlzaWNzOiAnaW5oZXJpdC1wcm9qZWN0LXNldHRpbmcnLFxuICAgICAgICAgICAgICAgICdwaHlzaWNzLTJkJzogJ2luaGVyaXQtcHJvamVjdC1zZXR0aW5nJyxcbiAgICAgICAgICAgICAgICAnZ2Z4LXdlYmdsMic6ICdvZmYnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICAgIG1hY3JvQ29uZmlnOiB7XG4gICAgICAgICAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgICAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgICAgICAgICAgICBjbGVhbnVwSW1hZ2VDYWNoZTogeyB0eXBlOiAnc3RyaW5nJywgZGVmYXVsdDogJ2luaGVyaXQtcHJvamVjdC1zZXR0aW5nJyB9LFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgaW5jbHVkZU1vZHVsZXM6IHtcbiAgICAgICAgICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzOiB7XG4gICAgICAgICAgICAgICAgICAgIHBoeXNpY3M6IHsgdHlwZTogJ3N0cmluZycsIGRlZmF1bHQ6ICdpbmhlcml0LXByb2plY3Qtc2V0dGluZycgfSxcbiAgICAgICAgICAgICAgICAgICAgJ3BoeXNpY3MtMmQnOiB7IHR5cGU6ICdzdHJpbmcnLCBkZWZhdWx0OiAnaW5oZXJpdC1wcm9qZWN0LXNldHRpbmcnIH0sXG4gICAgICAgICAgICAgICAgICAgICdnZngtd2ViZ2wyJzogeyB0eXBlOiAnc3RyaW5nJywgZGVmYXVsdDogJ29mZicgfSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIG5hdGl2ZUNvZGVCdW5kbGVNb2RlOiB7XG4gICAgICAgIGRlZmF1bHQ6ICdhc21qcycsXG4gICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgIH0sXG4gICAgd2FzbUNvbXByZXNzaW9uTW9kZToge1xuICAgICAgICBoaWRkZW46IHRydWUsXG4gICAgICAgIGRlZmF1bHQ6IGZhbHNlLFxuICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgfSxcbiAgICBiaW5Hcm91cENvbmZpZzoge1xuICAgICAgICBkZWZhdWx0OiB7XG4gICAgICAgICAgICB0aHJlc2hvbGQ6IDE2LFxuICAgICAgICAgICAgZW5hYmxlOiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuYmluX2dyb3VwX2NvbmZpZycsXG4gICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICAgIGVuYWJsZToge1xuICAgICAgICAgICAgICAgIGxhYmVsOiAnaTE4bjpidWlsZGVyLm9wdGlvbnMuZW5hYmxlX2Njb25iX2dyb3VwJyxcbiAgICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ2kxOG46YnVpbGRlci5vcHRpb25zLmVuYWJsZV9jY29uYl9ncm91cF90aXBzJyxcbiAgICAgICAgICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgICAgICAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgdGhyZXNob2xkOiB7XG4gICAgICAgICAgICAgICAgdHlwZTogJ251bWJlcicsXG4gICAgICAgICAgICAgICAgZGVmYXVsdDogMTYsXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgIH0sXG59OyJdfQ==