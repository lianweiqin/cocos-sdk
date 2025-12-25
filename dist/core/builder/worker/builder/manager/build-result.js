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
exports.BuildResult = exports.InternalBuildResult = void 0;
const path_1 = require("path");
const asset_library_1 = require("./asset-library");
const BundleUtils = __importStar(require("../asset-handler/bundle/utils"));
const events_1 = __importDefault(require("events"));
const utils_1 = require("../utils");
const builder_config_1 = require("../../../share/builder-config");
const i18n_1 = __importDefault(require("../../../../base/i18n"));
class Paths {
    dir;
    output;
    cache = {};
    compileConfig;
    effectBin = '';
    engineMeta = '';
    hashedMap = {};
    plugins = {};
    tempDir;
    constructor(dir, platform) {
        this.dir = dir || '';
        this.output = this.dir;
        this.compileConfig = (0, path_1.join)(dir, builder_config_1.BuildGlobalInfo.buildOptionsFileName);
        this.tempDir = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectTempDir, 'builder', platform);
    }
    get settings() {
        return this.cache.settings || (0, path_1.join)(this.dir, 'src', 'settings.json');
    }
    set settings(val) {
        this.cache.settings = val;
    }
    get subpackages() {
        return this.cache.subpackages || (0, path_1.join)(this.dir, builder_config_1.BuildGlobalInfo.SUBPACKAGES_HEADER);
    }
    set subpackages(val) {
        this.cache.subpackages = val;
    }
    get assets() {
        return this.cache.assets || (0, path_1.join)(this.dir, builder_config_1.BuildGlobalInfo.ASSETS_HEADER);
    }
    set assets(val) {
        this.cache.assets = val;
    }
    get remote() {
        return this.cache.remote || (0, path_1.join)(this.dir, builder_config_1.BuildGlobalInfo.REMOTE_HEADER);
    }
    set remote(val) {
        this.cache.remote = val;
    }
    get applicationJS() {
        return this.cache.applicationJS || (0, path_1.join)(this.dir, 'application.js');
    }
    set applicationJS(val) {
        this.cache.applicationJS = val;
    }
    get importMap() {
        return this.cache.importMap || (0, path_1.join)(this.dir, 'import-map.js');
    }
    set importMap(val) {
        this.cache.importMap = val;
    }
    get bundleScripts() {
        return this.cache.bundleScripts || (0, path_1.join)(this.dir, 'src', builder_config_1.BuildGlobalInfo.BUNDLE_SCRIPTS_HEADER);
    }
    set bundleScripts(val) {
        this.cache.bundleScripts = val;
    }
}
// 构建过程处理的缓存对象
class InternalBuildResult extends events_1.default {
    settings = {
        CocosEngine: '0.0.0',
        engine: {
            debug: true,
            platform: 'web-desktop',
            customLayers: [],
            sortingLayers: [],
            macros: {},
            builtinAssets: [],
        },
        animation: {
            customJointTextureLayouts: [],
        },
        assets: {
            server: '',
            remoteBundles: [],
            subpackages: [],
            preloadBundles: [],
            bundleVers: {},
            preloadAssets: [],
            projectBundles: [],
        },
        plugins: {
            jsList: [],
        },
        scripting: {},
        launch: {
            launchScene: '',
        },
        screen: {
            exactFitScreen: true,
            designResolution: {
                width: 960,
                height: 640,
                policy: 0,
            },
        },
        rendering: {
            renderPipeline: '',
        },
    };
    // 脚本资源包分组（子包/分包）
    scriptPackages = [];
    // 插件版本
    pluginVers = {};
    // 纹理压缩结果存储
    compressImageResult = {};
    /**
     * @param name
     * @param options
     * 导入映射
     */
    importMap = { imports: {} };
    rawOptions;
    paths;
    compileOptions = null; // 允许自定义编译选项，如果未指定将会使用构建 options 存储
    __task;
    pluginScripts = [];
    separateEngineResult;
    get dest() {
        // TODO 兼容 adsense 插件从外部插件转为内部插件，兼容至 3.9
        return this.paths.dir;
    }
    constructor(task, preview) {
        super();
        this.rawOptions = JSON.parse(JSON.stringify(task.options));
        // 虚拟路径
        let dest = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'build', 'preview');
        if (!preview) {
            dest = (0, utils_1.getBuildPath)(task.options);
        }
        this.paths = new Paths(dest, task.options.platform);
        this.__task = task;
    }
}
exports.InternalBuildResult = InternalBuildResult;
class BuildResult {
    __task;
    settings;
    dest;
    get paths() {
        return this.__task.result.paths;
    }
    constructor(task) {
        this.__task = task;
        this.dest = (0, utils_1.getBuildPath)(task.options);
        this.settings = task.result.settings;
    }
    /**
     * 指定的 uuid 资源是否包含在构建资源中
     */
    containsAsset(uuid) {
        return !!this.__task.bundleManager.bundles.find((bundle) => bundle.containsAsset(uuid));
    }
    /**
     * 获取指定 uuid 原始资源的存放路径（不包括序列化 json）
     * 自动图集的小图 uuid 和自动图集的 uuid 都将会查询到合图大图的生成路径
     * 实际返回多个路径的情况：查询 uuid 为自动图集资源，且对应图集生成多张大图，纹理压缩会有多个图片格式路径
     */
    getRawAssetPaths(uuid) {
        const assetInfo = asset_library_1.buildAssetLibrary.getAsset(uuid);
        if (!assetInfo) {
            return [];
        }
        const bundles = this.__task.bundleManager.bundles.filter((bundle) => bundle.containsAsset(uuid, true));
        if (!bundles.length) {
            return [];
        }
        return bundles.flatMap((bundle) => {
            const res = {
                bundleName: bundle.name,
                raw: [],
            };
            if (bundle.getRedirect(uuid)) {
                res.redirect = bundle.getRedirect(uuid);
            }
            else {
                res.raw = BundleUtils.getRawAssetPaths(uuid, bundle);
            }
            if (!res.raw.length && !res.redirect) {
                return [];
            }
            return res;
        });
    }
    /**
     * 获取指定 uuid 资源的路径相关信息
     * @return Array<{raw?: string | string[]; import?: string; groupIndex?: number;}>
     * @return.raw: 该资源源文件的实际存储位置，存在多个为数组，不存在则为空
     * @return.import: 该资源序列化数据的实际存储位置，不存在为空，可能是 .bin 或者 .json 格式
     * @return.groupIndex: 若该资源的序列化数据在某个分组内，这里标识在分组内的 index，不存在为空
     */
    getAssetPathInfo(uuid) {
        const bundles = this.__task.bundleManager.bundles.filter((bundle) => bundle.containsAsset(uuid, true));
        if (!bundles.length) {
            return [];
        }
        return bundles.flatMap((bundle) => {
            const result = {
                bundleName: bundle.name,
            };
            if (bundle.getRedirect(uuid)) {
                result.redirect = bundle.getRedirect(uuid);
            }
            else {
                Object.assign(result, BundleUtils.getAssetPathInfo(uuid, bundle));
            }
            if (!result.raw && !result.redirect && !result.import) {
                return [];
            }
            return result;
        });
    }
    /**
     * @deprecated please use getImportAssetPaths instead
     * @param uuid
     */
    getJsonPathInfo(uuid) {
        console.warn(i18n_1.default.t('builder.warn.deprecated_tip', {
            oldName: 'result.getJsonPathInfo',
            newName: 'result.getImportAssetPaths',
        }));
        return this.getImportAssetPaths(uuid);
    }
    /**
     * 指定 uuid 资源的序列化信息在构建后的信息
     * @param uuid
     */
    getImportAssetPaths(uuid) {
        const bundles = this.__task.bundleManager.bundles.filter((bundle) => bundle.containsAsset(uuid));
        if (!bundles.length) {
            return [];
        }
        return bundles.flatMap((bundle) => {
            const result = {
                bundleName: bundle.name,
            };
            if (bundle.getRedirect(uuid)) {
                result.redirect = bundle.getRedirect(uuid);
            }
            else {
                const info = BundleUtils.getImportPathInfo(uuid, bundle);
                if (!info) {
                    return [];
                }
                Object.assign(result, info);
            }
            return result;
        });
    }
}
exports.BuildResult = BuildResult;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVpbGQtcmVzdWx0LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci93b3JrZXIvYnVpbGRlci9tYW5hZ2VyL2J1aWxkLXJlc3VsdC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSwrQkFBNEI7QUFDNUIsbURBQW9EO0FBQ3BELDJFQUE2RDtBQUM3RCxvREFBa0M7QUFDbEMsb0NBQXdDO0FBR3hDLGtFQUFnRTtBQUNoRSxpRUFBeUM7QUFFekMsTUFBTSxLQUFLO0lBQ1AsR0FBRyxDQUFTO0lBQ0gsTUFBTSxDQUFTO0lBQ3hCLEtBQUssR0FBMkIsRUFBRSxDQUFDO0lBQ25DLGFBQWEsQ0FBUztJQUV0QixTQUFTLEdBQVksRUFBRSxDQUFDO0lBQ3hCLFVBQVUsR0FBRyxFQUFFLENBQUM7SUFFaEIsU0FBUyxHQUEyQixFQUFFLENBQUM7SUFFdkMsT0FBTyxHQUEyQixFQUFFLENBQUM7SUFDckMsT0FBTyxDQUFTO0lBQ2hCLFlBQVksR0FBVyxFQUFFLFFBQWdCO1FBQ3JDLElBQUksQ0FBQyxHQUFHLEdBQUcsR0FBRyxJQUFJLEVBQUUsQ0FBQztRQUNyQixJQUFJLENBQUMsTUFBTSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQUM7UUFDdkIsSUFBSSxDQUFDLGFBQWEsR0FBRyxJQUFBLFdBQUksRUFBQyxHQUFHLEVBQUUsZ0NBQWUsQ0FBQyxvQkFBb0IsQ0FBQyxDQUFDO1FBQ3JFLElBQUksQ0FBQyxPQUFPLEdBQUcsSUFBQSxXQUFJLEVBQUMsZ0NBQWUsQ0FBQyxjQUFjLEVBQUUsU0FBUyxFQUFFLFFBQVEsQ0FBQyxDQUFDO0lBQzdFLENBQUM7SUFFRCxJQUFJLFFBQVE7UUFDUixPQUFPLElBQUksQ0FBQyxLQUFLLENBQUMsUUFBUSxJQUFJLElBQUEsV0FBSSxFQUFDLElBQUksQ0FBQyxHQUFHLEVBQUUsS0FBSyxFQUFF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QUMsTUFBTSxDQUFDLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQyxNQUFNLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7UUFDakcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUNsQixPQUFPLEVBQUUsQ0FBQztRQUNkLENBQUM7UUFDRCxPQUFPLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQyxNQUFNLEVBQUUsRUFBRTtZQUM5QixNQUFNLE1BQU0sR0FBeUI7Z0JBQ2pDLFVBQVUsRUFBRSxNQUFNLENBQUMsSUFBSTthQUMxQixDQUFDO1lBQ0YsSUFBSSxNQUFNLENBQUMsV0FBVyxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7Z0JBQzNCLE1BQU0sQ0FBQyxRQUFRLEdBQUcsTUFBTSxDQUFDLFdBQVcsQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUMvQyxDQUFDO2lCQUFNLENBQUM7Z0JBQ0osTUFBTSxJQUFJLEdBQUcsV0FBVyxDQUFDLGlCQUFpQixDQUFDLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQztnQkFDekQsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO29CQUNSLE9BQU8sRUFBRSxDQUFDO2dCQUNkLENBQUM7Z0JBQ0QsTUFBTSxDQUFDLE1BQU0sQ0FBQyxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUM7WUFDaEMsQ0FBQztZQUNELE9BQU8sTUFBTSxDQUFDO1FBQ2xCLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztDQUVKO0FBeEhELGtDQXdIQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IGJ1aWxkQXNzZXRMaWJyYXJ5IH0gZnJvbSAnLi9hc3NldC1saWJyYXJ5JztcbmltcG9ydCAqIGFzIEJ1bmRsZVV0aWxzIGZyb20gJy4uL2Fzc2V0LWhhbmRsZXIvYnVuZGxlL3V0aWxzJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRzJztcbmltcG9ydCB7IGdldEJ1aWxkUGF0aCB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCB7IElCdWlsZFBhdGhzLCBJU2V0dGluZ3MsIElCdWlsZE9wdGlvbkJhc2UsIElCdWlsZFJlc3VsdCwgSVJhd0Fzc2V0UGF0aEluZm8sIElBc3NldFBhdGhJbmZvLCBJSW1wb3J0QXNzZXRQYXRoSW5mbyB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcyc7XG5pbXBvcnQgeyBJQ29tcHJlc3NJbWFnZVJlc3VsdCwgSW1wb3J0TWFwV2l0aEltcG9ydHMsIElCdWlsZGVyLCBJQnVpbGRTZXBhcmF0ZUVuZ2luZVJlc3VsdCwgSW50ZXJuYWxCdWlsZFJlc3VsdCBhcyBJSW50ZXJuYWxCdWlsZFJlc3VsdCB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgQnVpbGRHbG9iYWxJbmZvIH0gZnJvbSAnLi4vLi4vLi4vc2hhcmUvYnVpbGRlci1jb25maWcnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vLi4vLi4vYmFzZS9pMThuJztcblxuY2xhc3MgUGF0aHMgaW1wbGVtZW50cyBJQnVpbGRQYXRocyB7XG4gICAgZGlyOiBzdHJpbmc7XG4gICAgcmVhZG9ubHkgb3V0cHV0OiBzdHJpbmc7XG4gICAgY2FjaGU6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcbiAgICBjb21waWxlQ29uZmlnOiBzdHJpbmc7XG5cbiAgICBlZmZlY3RCaW4/OiBzdHJpbmcgPSAnJztcbiAgICBlbmdpbmVNZXRhID0gJyc7XG5cbiAgICBoYXNoZWRNYXA6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcblxuICAgIHBsdWdpbnM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcbiAgICB0ZW1wRGlyOiBzdHJpbmc7XG4gICAgY29uc3RydWN0b3IoZGlyOiBzdHJpbmcsIHBsYXRmb3JtOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5kaXIgPSBkaXIgfHwgJyc7XG4gICAgICAgIHRoaXMub3V0cHV0ID0gdGhpcy5kaXI7XG4gICAgICAgIHRoaXMuY29tcGlsZUNvbmZpZyA9IGpvaW4oZGlyLCBCdWlsZEdsb2JhbEluZm8uYnVpbGRPcHRpb25zRmlsZU5hbWUpO1xuICAgICAgICB0aGlzLnRlbXBEaXIgPSBqb2luKEJ1aWxkR2xvYmFsSW5mby5wcm9qZWN0VGVtcERpciwgJ2J1aWxkZXInLCBwbGF0Zm9ybSk7XG4gICAgfVxuXG4gICAgZ2V0IHNldHRpbmdzKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5jYWNoZS5zZXR0aW5ncyB8fCBqb2luKHRoaXMuZGlyLCAnc3JjJywgJ3NldHRpbmdzLmpzb24nKTtcbiAgICB9XG5cbiAgICBzZXQgc2V0dGluZ3ModmFsOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5jYWNoZS5zZXR0aW5ncyA9IHZhbDtcbiAgICB9XG5cbiAgICBnZXQgc3VicGFja2FnZXMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNhY2hlLnN1YnBhY2thZ2VzIHx8IGpvaW4odGhpcy5kaXIsIEJ1aWxkR2xvYmFsSW5mby5TVUJQQUNLQUdFU19IRUFERVIpO1xuICAgIH1cblxuICAgIHNldCBzdWJwYWNrYWdlcyh2YWw6IHN0cmluZykge1xuICAgICAgICB0aGlzLmNhY2hlLnN1YnBhY2thZ2VzID0gdmFsO1xuICAgIH1cblxuICAgIGdldCBhc3NldHMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNhY2hlLmFzc2V0cyB8fCBqb2luKHRoaXMuZGlyLCBCdWlsZEdsb2JhbEluZm8uQVNTRVRTX0hFQURFUik7XG4gICAgfVxuXG4gICAgc2V0IGFzc2V0cyh2YWw6IHN0cmluZykge1xuICAgICAgICB0aGlzLmNhY2hlLmFzc2V0cyA9IHZhbDtcbiAgICB9XG5cbiAgICBnZXQgcmVtb3RlKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5jYWNoZS5yZW1vdGUgfHwgam9pbih0aGlzLmRpciwgQnVpbGRHbG9iYWxJbmZvLlJFTU9URV9IRUFERVIpO1xuICAgIH1cblxuICAgIHNldCByZW1vdGUodmFsOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5jYWNoZS5yZW1vdGUgPSB2YWw7XG4gICAgfVxuXG4gICAgZ2V0IGFwcGxpY2F0aW9uSlMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNhY2hlLmFwcGxpY2F0aW9uSlMgfHwgam9pbih0aGlzLmRpciwgJ2FwcGxpY2F0aW9uLmpzJyk7XG4gICAgfVxuXG4gICAgc2V0IGFwcGxpY2F0aW9uSlModmFsOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5jYWNoZS5hcHBsaWNhdGlvbkpTID0gdmFsO1xuICAgIH1cblxuICAgIGdldCBpbXBvcnRNYXAoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNhY2hlLmltcG9ydE1hcCB8fCBqb2luKHRoaXMuZGlyLCAnaW1wb3J0LW1hcC5qcycpO1xuICAgIH1cblxuICAgIHNldCBpbXBvcnRNYXAodmFsOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5jYWNoZS5pbXBvcnRNYXAgPSB2YWw7XG4gICAgfVxuXG4gICAgZ2V0IGJ1bmRsZVNjcmlwdHMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNhY2hlLmJ1bmRsZVNjcmlwdHMgfHwgam9pbih0aGlzLmRpciwgJ3NyYycsIEJ1aWxkR2xvYmFsSW5mby5CVU5ETEVfU0NSSVBUU19IRUFERVIpO1xuICAgIH1cblxuICAgIHNldCBidW5kbGVTY3JpcHRzKHZhbDogc3RyaW5nKSB7XG4gICAgICAgIHRoaXMuY2FjaGUuYnVuZGxlU2NyaXB0cyA9IHZhbDtcbiAgICB9XG59XG5cbi8vIOaehOW7uui/h+eoi+WkhOeQhueahOe8k+WtmOWvueixoVxuZXhwb3J0IGNsYXNzIEludGVybmFsQnVpbGRSZXN1bHQgZXh0ZW5kcyBFdmVudEVtaXR0ZXIgaW1wbGVtZW50cyBJSW50ZXJuYWxCdWlsZFJlc3VsdCB7XG4gICAgcHVibGljIHNldHRpbmdzOiBJU2V0dGluZ3MgPSB7XG4gICAgICAgIENvY29zRW5naW5lOiAnMC4wLjAnLFxuICAgICAgICBlbmdpbmU6IHtcbiAgICAgICAgICAgIGRlYnVnOiB0cnVlLFxuICAgICAgICAgICAgcGxhdGZvcm06ICd3ZWItZGVza3RvcCcsXG4gICAgICAgICAgICBjdXN0b21MYXllcnM6IFtdLFxuICAgICAgICAgICAgc29ydGluZ0xheWVyczogW10sXG4gICAgICAgICAgICBtYWNyb3M6IHt9LFxuICAgICAgICAgICAgYnVpbHRpbkFzc2V0czogW10sXG4gICAgICAgIH0sXG4gICAgICAgIGFuaW1hdGlvbjoge1xuICAgICAgICAgICAgY3VzdG9tSm9pbnRUZXh0dXJlTGF5b3V0czogW10sXG4gICAgICAgIH0sXG4gICAgICAgIGFzc2V0czoge1xuICAgICAgICAgICAgc2VydmVyOiAnJyxcbiAgICAgICAgICAgIHJlbW90ZUJ1bmRsZXM6IFtdLFxuICAgICAgICAgICAgc3VicGFja2FnZXM6IFtdLFxuICAgICAgICAgICAgcHJlbG9hZEJ1bmRsZXM6IFtdLFxuICAgICAgICAgICAgYnVuZGxlVmVyczoge30sXG4gICAgICAgICAgICBwcmVsb2FkQXNzZXRzOiBbXSxcbiAgICAgICAgICAgIHByb2plY3RCdW5kbGVzOiBbXSxcbiAgICAgICAgfSxcbiAgICAgICAgcGx1Z2luczoge1xuICAgICAgICAgICAganNMaXN0OiBbXSxcbiAgICAgICAgfSxcbiAgICAgICAgc2NyaXB0aW5nOiB7fSxcbiAgICAgICAgbGF1bmNoOiB7XG4gICAgICAgICAgICBsYXVuY2hTY2VuZTogJycsXG4gICAgICAgIH0sXG4gICAgICAgIHNjcmVlbjoge1xuICAgICAgICAgICAgZXhhY3RGaXRTY3JlZW46IHRydWUsXG4gICAgICAgICAgICBkZXNpZ25SZXNvbHV0aW9uOiB7XG4gICAgICAgICAgICAgICAgd2lkdGg6IDk2MCxcbiAgICAgICAgICAgICAgICBoZWlnaHQ6IDY0MCxcbiAgICAgICAgICAgICAgICBwb2xpY3k6IDAsXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICByZW5kZXJpbmc6IHtcbiAgICAgICAgICAgIHJlbmRlclBpcGVsaW5lOiAnJyxcbiAgICAgICAgfSxcbiAgICB9O1xuXG4gICAgLy8g6ISa5pys6LWE5rqQ5YyF5YiG57uE77yI5a2Q5YyFL+WIhuWMhe+8iVxuICAgIHB1YmxpYyBzY3JpcHRQYWNrYWdlczogc3RyaW5nW10gPSBbXTtcblxuICAgIC8vIOaPkuS7tueJiOacrFxuICAgIHB1YmxpYyBwbHVnaW5WZXJzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG5cbiAgICAvLyDnurnnkIbljovnvKnnu5PmnpzlrZjlgqhcbiAgICBwdWJsaWMgY29tcHJlc3NJbWFnZVJlc3VsdDogSUNvbXByZXNzSW1hZ2VSZXN1bHQgPSB7fTtcblxuICAgIC8qKlxuICAgICAqIEBwYXJhbSBuYW1lXG4gICAgICogQHBhcmFtIG9wdGlvbnNcbiAgICAgKiDlr7zlhaXmmKDlsIRcbiAgICAgKi9cbiAgICBwdWJsaWMgaW1wb3J0TWFwOiBJbXBvcnRNYXBXaXRoSW1wb3J0cyA9IHsgaW1wb3J0czoge30gfTtcblxuICAgIHB1YmxpYyByYXdPcHRpb25zOiBJQnVpbGRPcHRpb25CYXNlO1xuXG4gICAgcHVibGljIHBhdGhzOiBJQnVpbGRQYXRocztcblxuICAgIHB1YmxpYyBjb21waWxlT3B0aW9uczogYW55ID0gbnVsbDsgLy8g5YWB6K646Ieq5a6a5LmJ57yW6K+R6YCJ6aG577yM5aaC5p6c5pyq5oyH5a6a5bCG5Lya5L2/55So5p6E5bu6IG9wdGlvbnMg5a2Y5YKoXG5cbiAgICBwcml2YXRlIF9fdGFzazogSUJ1aWxkZXI7XG5cbiAgICBwdWJsaWMgcGx1Z2luU2NyaXB0czogQXJyYXk8e1xuICAgICAgICB1dWlkOiBzdHJpbmc7XG4gICAgICAgIHVybDogc3RyaW5nO1xuICAgICAgICBmaWxlOiBzdHJpbmc7XG4gICAgfT4gPSBbXTtcblxuICAgIHB1YmxpYyBzZXBhcmF0ZUVuZ2luZVJlc3VsdD86IElCdWlsZFNlcGFyYXRlRW5naW5lUmVzdWx0O1xuXG4gICAgcHVibGljIGdldCBkZXN0KCkge1xuICAgICAgICAvLyBUT0RPIOWFvOWuuSBhZHNlbnNlIOaPkuS7tuS7juWklumDqOaPkuS7tui9rOS4uuWGhemDqOaPkuS7tu+8jOWFvOWuueiHsyAzLjlcbiAgICAgICAgcmV0dXJuIHRoaXMucGF0aHMuZGlyO1xuICAgIH1cblxuICAgIGNvbnN0cnVjdG9yKHRhc2s6IElCdWlsZGVyLCBwcmV2aWV3OiBib29sZWFuKSB7XG4gICAgICAgIHN1cGVyKCk7XG4gICAgICAgIHRoaXMucmF3T3B0aW9ucyA9IEpTT04ucGFyc2UoSlNPTi5zdHJpbmdpZnkodGFzay5vcHRpb25zKSk7XG4gICAgICAgIC8vIOiZmuaLn+i3r+W+hFxuICAgICAgICBsZXQgZGVzdCA9IGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LCAnYnVpbGQnLCAncHJldmlldycpO1xuICAgICAgICBpZiAoIXByZXZpZXcpIHtcbiAgICAgICAgICAgIGRlc3QgPSBnZXRCdWlsZFBhdGgodGFzay5vcHRpb25zKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnBhdGhzID0gbmV3IFBhdGhzKGRlc3QsIHRhc2sub3B0aW9ucy5wbGF0Zm9ybSk7XG4gICAgICAgIHRoaXMuX190YXNrID0gdGFzaztcbiAgICB9XG5cbn1cblxuZXhwb3J0IGNsYXNzIEJ1aWxkUmVzdWx0IGltcGxlbWVudHMgSUJ1aWxkUmVzdWx0IHtcbiAgICBwcml2YXRlIHJlYWRvbmx5IF9fdGFzazogSUJ1aWxkZXI7XG5cbiAgICBwdWJsaWMgc2V0dGluZ3M/OiBJU2V0dGluZ3M7XG4gICAgcHVibGljIGRlc3Q6IHN0cmluZztcblxuICAgIHB1YmxpYyBnZXQgcGF0aHMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9fdGFzay5yZXN1bHQucGF0aHM7XG4gICAgfVxuXG4gICAgY29uc3RydWN0b3IodGFzazogSUJ1aWxkZXIpIHtcbiAgICAgICAgdGhpcy5fX3Rhc2sgPSB0YXNrO1xuICAgICAgICB0aGlzLmRlc3QgPSBnZXRCdWlsZFBhdGgodGFzay5vcHRpb25zKTtcbiAgICAgICAgdGhpcy5zZXR0aW5ncyA9IHRhc2sucmVzdWx0LnNldHRpbmdzO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaMh+WumueahCB1dWlkIOi1hOa6kOaYr+WQpuWMheWQq+WcqOaehOW7uui1hOa6kOS4rVxuICAgICAqL1xuICAgIHB1YmxpYyBjb250YWluc0Fzc2V0KHV1aWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgICAgICByZXR1cm4gISF0aGlzLl9fdGFzay5idW5kbGVNYW5hZ2VyLmJ1bmRsZXMuZmluZCgoYnVuZGxlKSA9PiBidW5kbGUuY29udGFpbnNBc3NldCh1dWlkKSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W5oyH5a6aIHV1aWQg5Y6f5aeL6LWE5rqQ55qE5a2Y5pS+6Lev5b6E77yI5LiN5YyF5ous5bqP5YiX5YyWIGpzb27vvIlcbiAgICAgKiDoh6rliqjlm77pm4bnmoTlsI/lm74gdXVpZCDlkozoh6rliqjlm77pm4bnmoQgdXVpZCDpg73lsIbkvJrmn6Xor6LliLDlkIjlm77lpKflm77nmoTnlJ/miJDot6/lvoRcbiAgICAgKiDlrp7pmYXov5Tlm57lpJrkuKrot6/lvoTnmoTmg4XlhrXvvJrmn6Xor6IgdXVpZCDkuLroh6rliqjlm77pm4botYTmupDvvIzkuJTlr7nlupTlm77pm4bnlJ/miJDlpJrlvKDlpKflm77vvIznurnnkIbljovnvKnkvJrmnInlpJrkuKrlm77niYfmoLzlvI/ot6/lvoRcbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0UmF3QXNzZXRQYXRocyh1dWlkOiBzdHJpbmcpOiBJUmF3QXNzZXRQYXRoSW5mb1tdIHtcbiAgICAgICAgY29uc3QgYXNzZXRJbmZvID0gYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXQodXVpZCk7XG4gICAgICAgIGlmICghYXNzZXRJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYnVuZGxlcyA9IHRoaXMuX190YXNrLmJ1bmRsZU1hbmFnZXIuYnVuZGxlcy5maWx0ZXIoKGJ1bmRsZSkgPT4gYnVuZGxlLmNvbnRhaW5zQXNzZXQodXVpZCwgdHJ1ZSkpO1xuICAgICAgICBpZiAoIWJ1bmRsZXMubGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGJ1bmRsZXMuZmxhdE1hcCgoYnVuZGxlKSA9PiB7XG4gICAgICAgICAgICBjb25zdCByZXM6IElSYXdBc3NldFBhdGhJbmZvID0ge1xuICAgICAgICAgICAgICAgIGJ1bmRsZU5hbWU6IGJ1bmRsZS5uYW1lLFxuICAgICAgICAgICAgICAgIHJhdzogW10sXG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgaWYgKGJ1bmRsZS5nZXRSZWRpcmVjdCh1dWlkKSkge1xuICAgICAgICAgICAgICAgIHJlcy5yZWRpcmVjdCA9IGJ1bmRsZS5nZXRSZWRpcmVjdCh1dWlkKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgcmVzLnJhdyA9IEJ1bmRsZVV0aWxzLmdldFJhd0Fzc2V0UGF0aHModXVpZCwgYnVuZGxlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICghcmVzLnJhdy5sZW5ndGggJiYgIXJlcy5yZWRpcmVjdCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiByZXM7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPluaMh+WumiB1dWlkIOi1hOa6kOeahOi3r+W+hOebuOWFs+S/oeaBr1xuICAgICAqIEByZXR1cm4gQXJyYXk8e3Jhdz86IHN0cmluZyB8IHN0cmluZ1tdOyBpbXBvcnQ/OiBzdHJpbmc7IGdyb3VwSW5kZXg/OiBudW1iZXI7fT5cbiAgICAgKiBAcmV0dXJuLnJhdzog6K+l6LWE5rqQ5rqQ5paH5Lu255qE5a6e6ZmF5a2Y5YKo5L2N572u77yM5a2Y5Zyo5aSa5Liq5Li65pWw57uE77yM5LiN5a2Y5Zyo5YiZ5Li656m6XG4gICAgICogQHJldHVybi5pbXBvcnQ6IOivpei1hOa6kOW6j+WIl+WMluaVsOaNrueahOWunumZheWtmOWCqOS9jee9ru+8jOS4jeWtmOWcqOS4uuepuu+8jOWPr+iDveaYryAuYmluIOaIluiAhSAuanNvbiDmoLzlvI9cbiAgICAgKiBAcmV0dXJuLmdyb3VwSW5kZXg6IOiLpeivpei1hOa6kOeahOW6j+WIl+WMluaVsOaNruWcqOafkOS4quWIhue7hOWGhe+8jOi/memHjOagh+ivhuWcqOWIhue7hOWGheeahCBpbmRleO+8jOS4jeWtmOWcqOS4uuepulxuICAgICAqL1xuICAgIHB1YmxpYyBnZXRBc3NldFBhdGhJbmZvKHV1aWQ6IHN0cmluZyk6IElBc3NldFBhdGhJbmZvW10ge1xuICAgICAgICBjb25zdCBidW5kbGVzID0gdGhpcy5fX3Rhc2suYnVuZGxlTWFuYWdlci5idW5kbGVzLmZpbHRlcigoYnVuZGxlKSA9PiBidW5kbGUuY29udGFpbnNBc3NldCh1dWlkLCB0cnVlKSk7XG4gICAgICAgIGlmICghYnVuZGxlcy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gYnVuZGxlcy5mbGF0TWFwKChidW5kbGUpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdDogSUFzc2V0UGF0aEluZm8gPSB7XG4gICAgICAgICAgICAgICAgYnVuZGxlTmFtZTogYnVuZGxlLm5hbWUsXG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgaWYgKGJ1bmRsZS5nZXRSZWRpcmVjdCh1dWlkKSkge1xuICAgICAgICAgICAgICAgIHJlc3VsdC5yZWRpcmVjdCA9IGJ1bmRsZS5nZXRSZWRpcmVjdCh1dWlkKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgT2JqZWN0LmFzc2lnbihyZXN1bHQsIEJ1bmRsZVV0aWxzLmdldEFzc2V0UGF0aEluZm8odXVpZCwgYnVuZGxlKSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoIXJlc3VsdC5yYXcgJiYgIXJlc3VsdC5yZWRpcmVjdCAmJiAhcmVzdWx0LmltcG9ydCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIEBkZXByZWNhdGVkIHBsZWFzZSB1c2UgZ2V0SW1wb3J0QXNzZXRQYXRocyBpbnN0ZWFkXG4gICAgICogQHBhcmFtIHV1aWQgXG4gICAgICovXG4gICAgcHVibGljIGdldEpzb25QYXRoSW5mbyh1dWlkOiBzdHJpbmcpOiBJSW1wb3J0QXNzZXRQYXRoSW5mb1tdIHtcbiAgICAgICAgY29uc29sZS53YXJuKGkxOG4udCgnYnVpbGRlci53YXJuLmRlcHJlY2F0ZWRfdGlwJywge1xuICAgICAgICAgICAgb2xkTmFtZTogJ3Jlc3VsdC5nZXRKc29uUGF0aEluZm8nLFxuICAgICAgICAgICAgbmV3TmFtZTogJ3Jlc3VsdC5nZXRJbXBvcnRBc3NldFBhdGhzJyxcbiAgICAgICAgfSkpO1xuICAgICAgICByZXR1cm4gdGhpcy5nZXRJbXBvcnRBc3NldFBhdGhzKHV1aWQpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaMh+WumiB1dWlkIOi1hOa6kOeahOW6j+WIl+WMluS/oeaBr+WcqOaehOW7uuWQjueahOS/oeaBr1xuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGdldEltcG9ydEFzc2V0UGF0aHModXVpZDogc3RyaW5nKTogSUltcG9ydEFzc2V0UGF0aEluZm9bXSB7XG4gICAgICAgIGNvbnN0IGJ1bmRsZXMgPSB0aGlzLl9fdGFzay5idW5kbGVNYW5hZ2VyLmJ1bmRsZXMuZmlsdGVyKChidW5kbGUpID0+IGJ1bmRsZS5jb250YWluc0Fzc2V0KHV1aWQpKTtcbiAgICAgICAgaWYgKCFidW5kbGVzLmxlbmd0aCkge1xuICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBidW5kbGVzLmZsYXRNYXAoKGJ1bmRsZSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0OiBJSW1wb3J0QXNzZXRQYXRoSW5mbyA9IHtcbiAgICAgICAgICAgICAgICBidW5kbGVOYW1lOiBidW5kbGUubmFtZSxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBpZiAoYnVuZGxlLmdldFJlZGlyZWN0KHV1aWQpKSB7XG4gICAgICAgICAgICAgICAgcmVzdWx0LnJlZGlyZWN0ID0gYnVuZGxlLmdldFJlZGlyZWN0KHV1aWQpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmZvID0gQnVuZGxlVXRpbHMuZ2V0SW1wb3J0UGF0aEluZm8odXVpZCwgYnVuZGxlKTtcbiAgICAgICAgICAgICAgICBpZiAoIWluZm8pIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBPYmplY3QuYXNzaWduKHJlc3VsdCwgaW5mbyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgICAgICB9KTtcbiAgICB9XG5cbn0iXX0=