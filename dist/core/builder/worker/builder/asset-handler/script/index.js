'use strict';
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
exports.ScriptBuilder = void 0;
const path_1 = require("path");
const build_time_constants_1 = require("./build-time-constants");
const fs_extra_1 = require("fs-extra");
const sub_process_manager_1 = require("../../../worker-pools/sub-process-manager");
const asset_library_1 = require("../../manager/asset-library");
const babel = __importStar(require("@babel/core"));
const preset_env_1 = __importDefault(require("@babel/preset-env"));
const assets_1 = require("../../../../../assets");
const scripting_1 = __importDefault(require("../../../../../scripting"));
const engine_1 = require("../../../../../engine");
const utils_1 = require("../../utils");
const project_1 = __importDefault(require("../../../../../project"));
class ScriptBuilder {
    _scriptOptions;
    _importMapOptions;
    // 脚本资源包分组（子包/分包）
    scriptPackages = [];
    static projectOptions;
    initTaskOptions(options) {
        // TODO 此处配置应该在外部整合好
        const transformOptions = {};
        if (!options.buildScriptParam.polyfills?.asyncFunctions) {
            (transformOptions.excludes ?? (transformOptions.excludes = [])).push('transform-regenerator');
        }
        if (options.buildScriptParam.targets) {
            transformOptions.targets = options.buildScriptParam.targets;
        }
        let modulePreservation = 'facade';
        if (options.buildScriptParam.experimentalEraseModules) {
            modulePreservation = 'erase';
        }
        const hotModuleReload = options.buildScriptParam.hotModuleReload ?? false;
        if (hotModuleReload) {
            modulePreservation = 'preserve';
        }
        const scriptOptions = {
            modulePreservation,
            debug: options.debug,
            sourceMaps: options.sourceMaps,
            hotModuleReload,
            transform: transformOptions,
            moduleFormat: 'system',
            commonDir: options.buildScriptParam.commonDir || '', // TODO 需要新的参数
            bundleCommonChunk: options.buildScriptParam.bundleCommonChunk ?? false,
        };
        return {
            scriptOptions,
            importMapOptions: {
                format: options.buildScriptParam.importMapFormat,
                data: { imports: {} },
                output: '',
            },
        };
    }
    async initProjectOptions(options) {
        const { scriptOptions, importMapOptions } = this.initTaskOptions(options);
        this._scriptOptions = scriptOptions;
        this._importMapOptions = importMapOptions;
        const ccEnvConstants = await (0, build_time_constants_1.getCCEnvConstants)({
            platform: options.buildScriptParam.platform,
            flags: options.buildScriptParam.flags,
        }, options.engineInfo.typescript.path);
        const sharedSettings = await scripting_1.default.querySharedSettings();
        // TODO 从 db 查询的都要封装在 asset-library 模块内
        const dbInfos = Object.values(assets_1.assetDBManager.assetDBMap).map((info) => {
            return {
                dbID: info.options.name,
                target: info.options.target,
            };
        });
        const customMacroList = engine_1.Engine.getConfig().macroCustom;
        ScriptBuilder.projectOptions = {
            customMacroList,
            dbInfos,
            ccEnvConstants,
            ...sharedSettings,
        };
    }
    async buildBundleScript(bundles) {
        const scriptBundles = [];
        const uuidCompressMap = {};
        bundles.forEach((bundle) => {
            if (!bundle.output) {
                return;
            }
            bundle.config.hasPreloadScript = !this._scriptOptions.hotModuleReload;
            scriptBundles.push({
                id: bundle.name,
                scripts: bundle.scripts.map((uuid) => {
                    uuidCompressMap[uuid] = (0, utils_1.compressUuid)(uuid, false);
                    return asset_library_1.buildAssetLibrary.getAssetInfo(uuid);
                }).sort((a, b) => a.name.localeCompare(b.name)),
                outFile: bundle.scriptDest,
            });
        });
        if (!scriptBundles.length) {
            console.debug('[script] no script to build');
            return;
        }
        const cceModuleMap = scripting_1.default.queryCCEModuleMap();
        const buildScriptOptions = {
            ...this._scriptOptions,
            ...ScriptBuilder.projectOptions,
            bundles: scriptBundles,
            uuidCompressMap,
            applicationJS: '',
            cceModuleMap,
        };
        // 项目脚本编译目前编译内存占用较大，需要独立进程管理
        await sub_process_manager_1.workerManager.registerTask({
            name: 'build-script',
            path: (0, path_1.join)(__dirname, './build-script'),
            options: {
                cwd: project_1.default.path,
            }
        });
        const res = await sub_process_manager_1.workerManager.runTask('build-script', 'buildScriptCommand', [buildScriptOptions]);
        if (res) {
            if (res.scriptPackages) {
                this.scriptPackages.push(...res.scriptPackages);
            }
            if (res.importMappings) {
                Object.assign(this._importMapOptions.data.imports, res.importMappings);
            }
        }
        sub_process_manager_1.workerManager.kill('build-script');
        console.debug('Copy externalScripts success!');
        return res;
    }
    static async buildPolyfills(options = {}, dest) {
        await sub_process_manager_1.workerManager.registerTask({
            name: 'build-script',
            path: (0, path_1.join)(__dirname, './build-script'),
        });
        return await sub_process_manager_1.workerManager.runTask('build-script', 'buildPolyfillsCommand', [options, dest]);
    }
    static async buildSystemJs(options) {
        await sub_process_manager_1.workerManager.registerTask({
            name: 'build-script',
            path: (0, path_1.join)(__dirname, './build-script'),
        });
        return await sub_process_manager_1.workerManager.runTask('build-script', 'buildSystemJsCommand', [options]);
    }
    static async outputImportMap(importMap, options) {
        const { content } = await transformImportMap(importMap, options);
        await (0, fs_extra_1.ensureDir)((0, path_1.dirname)(options.dest));
        await (0, fs_extra_1.writeFile)(options.dest, content, {
            encoding: 'utf8',
        });
    }
}
exports.ScriptBuilder = ScriptBuilder;
async function transformImportMap(importMap, options) {
    const { importMapFormat } = options;
    let extension;
    let content = JSON.stringify(importMap, undefined, options.debug ? 2 : 0);
    if (importMapFormat === undefined) {
        extension = '.json';
    }
    else {
        extension = '.js';
        const code = `export default ${content}`;
        content = (await babel.transformAsync(code, {
            presets: [[
                    preset_env_1.default, {
                        modules: importMapFormat === 'esm' ? false : importMapFormat,
                    },
                ]],
        }))?.code;
    }
    return {
        extension,
        content,
    };
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2Fzc2V0LWhhbmRsZXIvc2NyaXB0L2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBRWIsK0JBQXFDO0FBQ3JDLGlFQUEyRTtBQUUzRSx1Q0FBNEQ7QUFDNUQsbUZBQTBFO0FBQzFFLCtEQUFnRTtBQUNoRSxtREFBcUM7QUFDckMsbUVBQStDO0FBSy9DLGtEQUF1RDtBQUN2RCx5RUFBOEM7QUFDOUMsa0RBQStDO0FBRS9DLHVDQUEyQztBQUMzQyxxRUFBNkM7QUFlN0MsTUFBYSxhQUFhO0lBRXRCLGNBQWMsQ0FBa0I7SUFDaEMsaUJBQWlCLENBQW9CO0lBRXJDLGlCQUFpQjtJQUNWLGNBQWMsR0FBYSxFQUFFLENBQUM7SUFFckMsTUFBTSxDQUFDLGNBQWMsQ0FBdUI7SUFFNUMsZUFBZSxDQUFDLE9BQTREO1FBQ3hFLG9CQUFvQjtRQUNwQixNQUFNLGdCQUFnQixHQUFxQixFQUFFLENBQUM7UUFDOUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxnQkFBZ0IsQ0FBQyxTQUFTLEVBQUUsY0FBYyxFQUFFLENBQUM7WUFDdEQsQ0FBQyxnQkFBZ0IsQ0FBQyxRQUFRLElBQUksQ0FBQyxnQkFBZ0IsQ0FBQyxRQUFRLEdBQUcsRUFBRSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsdUJBQXVCLENBQUMsQ0FBQztRQUNsRyxDQUFDO1FBQ0QsSUFBSSxPQUFPLENBQUMsZ0JBQWdCLENBQUMsT0FBTyxFQUFFLENBQUM7WUFDbkMsZ0JBQWdCLENBQUMsT0FBTyxHQUFHLE9BQU8sQ0FBQyxnQkFBZ0IsQ0FBQyxPQUFPLENBQUM7UUFDaEUsQ0FBQztRQUVELElBQUksa0JBQWtCLEdBQXVCLFFBQVEsQ0FBQztRQUN0RCxJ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QUFFO3dCQUNaLE9BQU8sRUFBRSxlQUFlLEtBQUssS0FBSyxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLGVBQWU7cUJBQy9EO2lCQUNKLENBQUM7U0FDTCxDQUFDLENBQUMsRUFBRSxJQUFLLENBQUM7SUFDZixDQUFDO0lBQ0QsT0FBTztRQUNILFNBQVM7UUFDVCxPQUFPO0tBQ1YsQ0FBQztBQUNOLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB7IGRpcm5hbWUsIGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IENDRW52Q29uc3RhbnRzLCBnZXRDQ0VudkNvbnN0YW50cyB9IGZyb20gJy4vYnVpbGQtdGltZS1jb25zdGFudHMnO1xuaW1wb3J0IHsgYnVpbGRTY3JpcHRDb21tYW5kLCBidWlsZFN5c3RlbUpzQ29tbWFuZCwgSUJ1aWxkU2NyaXB0RnVuY3Rpb25PcHRpb24sIFRyYW5zZm9ybU9wdGlvbnMgfSBmcm9tICcuL2J1aWxkLXNjcmlwdCc7XG5pbXBvcnQgeyBlbnN1cmVEaXIsIHBhdGhFeGlzdHMsIHdyaXRlRmlsZSB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IHdvcmtlck1hbmFnZXIgfSBmcm9tICcuLi8uLi8uLi93b3JrZXItcG9vbHMvc3ViLXByb2Nlc3MtbWFuYWdlcic7XG5pbXBvcnQgeyBidWlsZEFzc2V0TGlicmFyeSB9IGZyb20gJy4uLy4uL21hbmFnZXIvYXNzZXQtbGlicmFyeSc7XG5pbXBvcnQgKiBhcyBiYWJlbCBmcm9tICdAYmFiZWwvY29yZSc7XG5pbXBvcnQgYmFiZWxQcmVzZXRFbnYgZnJvbSAnQGJhYmVsL3ByZXNldC1lbnYnO1xuaW1wb3J0IHsgU3RhdHNRdWVyeSB9IGZyb20gJ0Bjb2Nvcy9jY2J1aWxkJztcbmltcG9ydCB7IFNoYXJlZFNldHRpbmdzIH0gZnJvbSAnLi4vLi4vLi4vLi4vLi4vc2NyaXB0aW5nL2ludGVyZmFjZSc7XG5pbXBvcnQgeyBJUG9seUZpbGxzLCBJQnVpbGRTeXN0ZW1Kc09wdGlvbiB9IGZyb20gJy4uLy4uLy4uLy4uL0B0eXBlcyc7XG5pbXBvcnQgeyBJbXBvcnRNYXBXaXRoSW1wb3J0cywgSVNjcmlwdE9wdGlvbnMsIElJbnRlcm5hbEJ1aWxkT3B0aW9ucywgSUludGVybmFsQnVuZGxlQnVpbGRPcHRpb25zLCBNb2R1bGVQcmVzZXJ2YXRpb24sIElCdW5kbGUsIElBc3NldEluZm8sIEltcG9ydE1hcCwgSUltcG9ydE1hcE9wdGlvbnMgfSBmcm9tICcuLi8uLi8uLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IGFzc2V0REJNYW5hZ2VyIH0gZnJvbSAnLi4vLi4vLi4vLi4vLi4vYXNzZXRzJztcbmltcG9ydCBzY3JpcHQgZnJvbSAnLi4vLi4vLi4vLi4vLi4vc2NyaXB0aW5nJztcbmltcG9ydCB7IEVuZ2luZSB9IGZyb20gJy4uLy4uLy4uLy4uLy4uL2VuZ2luZSc7XG5pbXBvcnQgeyBNYWNyb0l0ZW0gfSBmcm9tICcuLi8uLi8uLi8uLi8uLi9lbmdpbmUvQHR5cGVzL2NvbmZpZyc7XG5pbXBvcnQgeyBjb21wcmVzc1V1aWQgfSBmcm9tICcuLi8uLi91dGlscyc7XG5pbXBvcnQgcHJvamVjdCBmcm9tICcuLi8uLi8uLi8uLi8uLi9wcm9qZWN0JztcbnR5cGUgUGxhdGZvcm1UeXBlID0gU3RhdHNRdWVyeS5Db25zdGFudE1hbmFnZXIuUGxhdGZvcm1UeXBlO1xuXG5pbnRlcmZhY2UgSVNjcmlwdFByb2plY3RPcHRpb24gZXh0ZW5kcyBTaGFyZWRTZXR0aW5ncyB7XG4gICAgY2NFbnZDb25zdGFudHM6IENDRW52Q29uc3RhbnRzO1xuICAgIGRiSW5mb3M6IHsgZGJJRDogc3RyaW5nOyB0YXJnZXQ6IHN0cmluZyB9W107XG4gICAgY3VzdG9tTWFjcm9MaXN0OiBNYWNyb0l0ZW1bXTtcbn1cblxuaW50ZXJmYWNlIEltcG9ydE1hcE9wdGlvbnMge1xuICAgIGRhdGE6IEltcG9ydE1hcFdpdGhJbXBvcnRzO1xuICAgIGZvcm1hdD86ICdjb21tb25qcycgfCAnZXNtJztcbiAgICBvdXRwdXQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNsYXNzIFNjcmlwdEJ1aWxkZXIge1xuXG4gICAgX3NjcmlwdE9wdGlvbnMhOiBJU2NyaXB0T3B0aW9ucztcbiAgICBfaW1wb3J0TWFwT3B0aW9ucyE6IEltcG9ydE1hcE9wdGlvbnM7XG5cbiAgICAvLyDohJrmnKzotYTmupDljIXliIbnu4TvvIjlrZDljIUv5YiG5YyF77yJXG4gICAgcHVibGljIHNjcmlwdFBhY2thZ2VzOiBzdHJpbmdbXSA9IFtdO1xuXG4gICAgc3RhdGljIHByb2plY3RPcHRpb25zOiBJU2NyaXB0UHJvamVjdE9wdGlvbjtcblxuICAgIGluaXRUYXNrT3B0aW9ucyhvcHRpb25zOiBJSW50ZXJuYWxCdWlsZE9wdGlvbnMgfCBJSW50ZXJuYWxCdW5kbGVCdWlsZE9wdGlvbnMpIHtcbiAgICAgICAgLy8gVE9ETyDmraTlpITphY3nva7lupTor6XlnKjlpJbpg6jmlbTlkIjlpb1cbiAgICAgICAgY29uc3QgdHJhbnNmb3JtT3B0aW9uczogVHJhbnNmb3JtT3B0aW9ucyA9IHt9O1xuICAgICAgICBpZiAoIW9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbS5wb2x5ZmlsbHM/LmFzeW5jRnVuY3Rpb25zKSB7XG4gICAgICAgICAgICAodHJhbnNmb3JtT3B0aW9ucy5leGNsdWRlcyA/PyAodHJhbnNmb3JtT3B0aW9ucy5leGNsdWRlcyA9IFtdKSkucHVzaCgndHJhbnNmb3JtLXJlZ2VuZXJhdG9yJyk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbS50YXJnZXRzKSB7XG4gICAgICAgICAgICB0cmFuc2Zvcm1PcHRpb25zLnRhcmdldHMgPSBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0udGFyZ2V0cztcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBtb2R1bGVQcmVzZXJ2YXRpb246IE1vZHVsZVByZXNlcnZhdGlvbiA9ICdmYWNhZGUnO1xuICAgICAgICBpZiAob3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLmV4cGVyaW1lbnRhbEVyYXNlTW9kdWxlcykge1xuICAgICAgICAgICAgbW9kdWxlUHJlc2VydmF0aW9uID0gJ2VyYXNlJztcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBob3RNb2R1bGVSZWxvYWQgPSBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uaG90TW9kdWxlUmVsb2FkID8/IGZhbHNlO1xuICAgICAgICBpZiAoaG90TW9kdWxlUmVsb2FkKSB7XG4gICAgICAgICAgICBtb2R1bGVQcmVzZXJ2YXRpb24gPSAncHJlc2VydmUnO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3Qgc2NyaXB0T3B0aW9uczogSVNjcmlwdE9wdGlvbnMgPSB7XG4gICAgICAgICAgICBtb2R1bGVQcmVzZXJ2YXRpb24sXG4gICAgICAgICAgICBkZWJ1Zzogb3B0aW9ucy5kZWJ1ZyxcbiAgICAgICAgICAgIHNvdXJjZU1hcHM6IG9wdGlvbnMuc291cmNlTWFwcyxcbiAgICAgICAgICAgIGhvdE1vZHVsZVJlbG9hZCxcbiAgICAgICAgICAgIHRyYW5zZm9ybTogdHJhbnNmb3JtT3B0aW9ucyxcbiAgICAgICAgICAgIG1vZHVsZUZvcm1hdDogJ3N5c3RlbScsXG4gICAgICAgICAgICBjb21tb25EaXI6IG9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbS5jb21tb25EaXIgfHwgJycsIC8vIFRPRE8g6ZyA6KaB5paw55qE5Y+C5pWwXG4gICAgICAgICAgICBidW5kbGVDb21tb25DaHVuazogb3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLmJ1bmRsZUNvbW1vbkNodW5rID8/IGZhbHNlLFxuICAgICAgICB9O1xuXG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzY3JpcHRPcHRpb25zLFxuICAgICAgICAgICAgaW1wb3J0TWFwT3B0aW9uczoge1xuICAgICAgICAgICAgICAgIGZvcm1hdDogb3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLmltcG9ydE1hcEZvcm1hdCxcbiAgICAgICAgICAgICAgICBkYXRhOiB7IGltcG9ydHM6IHt9IH0sXG4gICAgICAgICAgICAgICAgb3V0cHV0OiAnJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgfVxuXG4gICAgYXN5bmMgaW5pdFByb2plY3RPcHRpb25zKG9wdGlvbnM6IElJbnRlcm5hbEJ1aWxkT3B0aW9ucyB8IElJbnRlcm5hbEJ1bmRsZUJ1aWxkT3B0aW9ucykge1xuICAgICAgICBjb25zdCB7IHNjcmlwdE9wdGlvbnMsIGltcG9ydE1hcE9wdGlvbnMgfSA9IHRoaXMuaW5pdFRhc2tPcHRpb25zKG9wdGlvbnMpO1xuICAgICAgICB0aGlzLl9zY3JpcHRPcHRpb25zID0gc2NyaXB0T3B0aW9ucztcbiAgICAgICAgdGhpcy5faW1wb3J0TWFwT3B0aW9ucyA9IGltcG9ydE1hcE9wdGlvbnM7XG4gICAgICAgIGNvbnN0IGNjRW52Q29uc3RhbnRzID0gYXdhaXQgZ2V0Q0NFbnZDb25zdGFudHMoe1xuICAgICAgICAgICAgcGxhdGZvcm06IG9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbS5wbGF0Zm9ybSxcbiAgICAgICAgICAgIGZsYWdzOiBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uZmxhZ3MsXG4gICAgICAgIH0sIG9wdGlvbnMuZW5naW5lSW5mby50eXBlc2NyaXB0LnBhdGgpO1xuICAgICAgICBjb25zdCBzaGFyZWRTZXR0aW5ncyA9IGF3YWl0IHNjcmlwdC5xdWVyeVNoYXJlZFNldHRpbmdzKCk7XG4gICAgICAgIC8vIFRPRE8g5LuOIGRiIOafpeivoueahOmDveimgeWwgeijheWcqCBhc3NldC1saWJyYXJ5IOaooeWdl+WGhVxuICAgICAgICBjb25zdCBkYkluZm9zID0gT2JqZWN0LnZhbHVlcyhhc3NldERCTWFuYWdlci5hc3NldERCTWFwKS5tYXAoKGluZm8pID0+IHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGJJRDogaW5mby5vcHRpb25zLm5hbWUsXG4gICAgICAgICAgICAgICAgdGFyZ2V0OiBpbmZvLm9wdGlvbnMudGFyZ2V0LFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnN0IGN1c3RvbU1hY3JvTGlzdCA9IEVuZ2luZS5nZXRDb25maWcoKS5tYWNyb0N1c3RvbTtcbiAgICAgICAgU2NyaXB0QnVpbGRlci5wcm9qZWN0T3B0aW9ucyA9IHtcbiAgICAgICAgICAgIGN1c3RvbU1hY3JvTGlzdCxcbiAgICAgICAgICAgIGRiSW5mb3MsXG4gICAgICAgICAgICBjY0VudkNvbnN0YW50cyxcbiAgICAgICAgICAgIC4uLnNoYXJlZFNldHRpbmdzLFxuICAgICAgICB9O1xuICAgIH1cblxuICAgIGFzeW5jIGJ1aWxkQnVuZGxlU2NyaXB0KGJ1bmRsZXM6IElCdW5kbGVbXSkge1xuICAgICAgICBjb25zdCBzY3JpcHRCdW5kbGVzOiBBcnJheTx7IGlkOiBzdHJpbmcsIHNjcmlwdHM6IElBc3NldEluZm9bXSwgb3V0RmlsZTogc3RyaW5nIH0+ID0gW107XG4gICAgICAgIGNvbnN0IHV1aWRDb21wcmVzc01hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9O1xuICAgICAgICBidW5kbGVzLmZvckVhY2goKGJ1bmRsZSkgPT4ge1xuICAgICAgICAgICAgaWYgKCFidW5kbGUub3V0cHV0KSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYnVuZGxlLmNvbmZpZy5oYXNQcmVsb2FkU2NyaXB0ID0gIXRoaXMuX3NjcmlwdE9wdGlvbnMuaG90TW9kdWxlUmVsb2FkO1xuICAgICAgICAgICAgc2NyaXB0QnVuZGxlcy5wdXNoKHtcbiAgICAgICAgICAgICAgICBpZDogYnVuZGxlLm5hbWUsXG4gICAgICAgICAgICAgICAgc2NyaXB0czogYnVuZGxlLnNjcmlwdHMubWFwKCh1dWlkKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIHV1aWRDb21wcmVzc01hcFt1dWlkXSA9IGNvbXByZXNzVXVpZCh1dWlkLCBmYWxzZSk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldEluZm8odXVpZCk7XG4gICAgICAgICAgICAgICAgfSkuc29ydCgoYSwgYikgPT4gYS5uYW1lLmxvY2FsZUNvbXBhcmUoYi5uYW1lKSksXG4gICAgICAgICAgICAgICAgb3V0RmlsZTogYnVuZGxlLnNjcmlwdERlc3QsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgaWYgKCFzY3JpcHRCdW5kbGVzLmxlbmd0aCkge1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnW3NjcmlwdF0gbm8gc2NyaXB0IHRvIGJ1aWxkJyk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2NlTW9kdWxlTWFwID0gc2NyaXB0LnF1ZXJ5Q0NFTW9kdWxlTWFwKCk7XG4gICAgICAgIGNvbnN0IGJ1aWxkU2NyaXB0T3B0aW9uczogSUJ1aWxkU2NyaXB0RnVuY3Rpb25PcHRpb24gJiBTaGFyZWRTZXR0aW5ncyA9IHtcbiAgICAgICAgICAgIC4uLnRoaXMuX3NjcmlwdE9wdGlvbnMsXG4gICAgICAgICAgICAuLi5TY3JpcHRCdWlsZGVyLnByb2plY3RPcHRpb25zLFxuICAgICAgICAgICAgYnVuZGxlczogc2NyaXB0QnVuZGxlcyxcbiAgICAgICAgICAgIHV1aWRDb21wcmVzc01hcCxcbiAgICAgICAgICAgIGFwcGxpY2F0aW9uSlM6ICcnLFxuICAgICAgICAgICAgY2NlTW9kdWxlTWFwLFxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIOmhueebruiEmuacrOe8luivkeebruWJjee8luivkeWGheWtmOWNoOeUqOi+g+Wkp++8jOmcgOimgeeLrOeri+i/m+eoi+euoeeQhlxuICAgICAgICBhd2FpdCB3b3JrZXJNYW5hZ2VyLnJlZ2lzdGVyVGFzayh7XG4gICAgICAgICAgICBuYW1lOiAnYnVpbGQtc2NyaXB0JyxcbiAgICAgICAgICAgIHBhdGg6IGpvaW4oX19kaXJuYW1lLCAnLi9idWlsZC1zY3JpcHQnKSxcbiAgICAgICAgICAgIG9wdGlvbnM6IHtcbiAgICAgICAgICAgICAgICBjd2Q6IHByb2plY3QucGF0aCxcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHdvcmtlck1hbmFnZXIucnVuVGFzaygnYnVpbGQtc2NyaXB0JywgJ2J1aWxkU2NyaXB0Q29tbWFuZCcsIFtidWlsZFNjcmlwdE9wdGlvbnNdKTtcbiAgICAgICAgaWYgKHJlcykge1xuICAgICAgICAgICAgaWYgKHJlcy5zY3JpcHRQYWNrYWdlcykge1xuICAgICAgICAgICAgICAgIHRoaXMuc2NyaXB0UGFja2FnZXMucHVzaCguLi5yZXMuc2NyaXB0UGFja2FnZXMpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHJlcy5pbXBvcnRNYXBwaW5ncykge1xuICAgICAgICAgICAgICAgIE9iamVjdC5hc3NpZ24odGhpcy5faW1wb3J0TWFwT3B0aW9ucy5kYXRhLmltcG9ydHMsIHJlcy5pbXBvcnRNYXBwaW5ncyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICB3b3JrZXJNYW5hZ2VyLmtpbGwoJ2J1aWxkLXNjcmlwdCcpO1xuXG4gICAgICAgIGNvbnNvbGUuZGVidWcoJ0NvcHkgZXh0ZXJuYWxTY3JpcHRzIHN1Y2Nlc3MhJyk7XG5cbiAgICAgICAgcmV0dXJuIHJlcztcbiAgICB9XG5cbiAgICBzdGF0aWMgYXN5bmMgYnVpbGRQb2x5ZmlsbHMob3B0aW9uczogSVBvbHlGaWxscyA9IHt9LCBkZXN0OiBzdHJpbmcpIHtcbiAgICAgICAgYXdhaXQgd29ya2VyTWFuYWdlci5yZWdpc3RlclRhc2soe1xuICAgICAgICAgICAgbmFtZTogJ2J1aWxkLXNjcmlwdCcsXG4gICAgICAgICAgICBwYXRoOiBqb2luKF9fZGlybmFtZSwgJy4vYnVpbGQtc2NyaXB0JyksXG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gYXdhaXQgd29ya2VyTWFuYWdlci5ydW5UYXNrKCdidWlsZC1zY3JpcHQnLCAnYnVpbGRQb2x5ZmlsbHNDb21tYW5kJywgW29wdGlvbnMsIGRlc3RdKTtcbiAgICB9XG5cbiAgICBzdGF0aWMgYXN5bmMgYnVpbGRTeXN0ZW1KcyhvcHRpb25zOiBJQnVpbGRTeXN0ZW1Kc09wdGlvbikge1xuICAgICAgICBhd2FpdCB3b3JrZXJNYW5hZ2VyLnJlZ2lzdGVyVGFzayh7XG4gICAgICAgICAgICBuYW1lOiAnYnVpbGQtc2NyaXB0JyxcbiAgICAgICAgICAgIHBhdGg6IGpvaW4oX19kaXJuYW1lLCAnLi9idWlsZC1zY3JpcHQnKSxcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiBhd2FpdCB3b3JrZXJNYW5hZ2VyLnJ1blRhc2soJ2J1aWxkLXNjcmlwdCcsICdidWlsZFN5c3RlbUpzQ29tbWFuZCcsIFtvcHRpb25zXSk7XG4gICAgfVxuXG4gICAgc3RhdGljIGFzeW5jIG91dHB1dEltcG9ydE1hcChpbXBvcnRNYXA6IEltcG9ydE1hcCwgb3B0aW9uczogSUltcG9ydE1hcE9wdGlvbnMpIHtcbiAgICAgICAgY29uc3QgeyBjb250ZW50IH0gPSBhd2FpdCB0cmFuc2Zvcm1JbXBvcnRNYXAoaW1wb3J0TWFwLCBvcHRpb25zKTtcbiAgICAgICAgYXdhaXQgZW5zdXJlRGlyKGRpcm5hbWUob3B0aW9ucy5kZXN0KSk7XG4gICAgICAgIGF3YWl0IHdyaXRlRmlsZShvcHRpb25zLmRlc3QsIGNvbnRlbnQsIHtcbiAgICAgICAgICAgIGVuY29kaW5nOiAndXRmOCcsXG4gICAgICAgIH0pO1xuICAgIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gdHJhbnNmb3JtSW1wb3J0TWFwKGltcG9ydE1hcDogSW1wb3J0TWFwLCBvcHRpb25zOiBJSW1wb3J0TWFwT3B0aW9ucykge1xuICAgIGNvbnN0IHsgaW1wb3J0TWFwRm9ybWF0IH0gPSBvcHRpb25zO1xuICAgIGxldCBleHRlbnNpb246IHN0cmluZztcbiAgICBsZXQgY29udGVudCA9IEpTT04uc3RyaW5naWZ5KGltcG9ydE1hcCwgdW5kZWZpbmVkLCBvcHRpb25zLmRlYnVnID8gMiA6IDApO1xuICAgIGlmIChpbXBvcnRNYXBGb3JtYXQgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICBleHRlbnNpb24gPSAnLmpzb24nO1xuICAgIH0gZWxzZSB7XG4gICAgICAgIGV4dGVuc2lvbiA9ICcuanMnO1xuICAgICAgICBjb25zdCBjb2RlID0gYGV4cG9ydCBkZWZhdWx0ICR7Y29udGVudH1gO1xuICAgICAgICBjb250ZW50ID0gKGF3YWl0IGJhYmVsLnRyYW5zZm9ybUFzeW5jKGNvZGUsIHtcbiAgICAgICAgICAgIHByZXNldHM6IFtbXG4gICAgICAgICAgICAgICAgYmFiZWxQcmVzZXRFbnYsIHtcbiAgICAgICAgICAgICAgICAgICAgbW9kdWxlczogaW1wb3J0TWFwRm9ybWF0ID09PSAnZXNtJyA/IGZhbHNlIDogaW1wb3J0TWFwRm9ybWF0LFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdXSxcbiAgICAgICAgfSkpPy5jb2RlITtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgICAgZXh0ZW5zaW9uLFxuICAgICAgICBjb250ZW50LFxuICAgIH07XG59Il19