"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EngineCompiler = void 0;
const quick_compiler_1 = require("@cocos/quick-compiler");
const ccbuild_1 = require("@cocos/ccbuild");
const utils_1 = require("@cocos/lib-programming/dist/utils");
const path_1 = require("path");
const fs_extra_1 = require("fs-extra");
const VERSION = '3';
const TEMP_ENGINE_CONFIG = { "configs": { "defaultConfig": { "name": "默认配置", "cache": { "base": { "_value": true }, "gfx-webgl": { "_value": true }, "gfx-webgl2": { "_value": false }, "gfx-webgpu": { "_value": false }, "animation": { "_value": true }, "skeletal-animation": { "_value": true }, "3d": { "_value": true }, "meshopt": { "_value": false }, "2d": { "_value": true }, "sorting-2d": { "_value": false }, "rich-text": { "_value": true }, "mask": { "_value": true }, "graphics": { "_value": true }, "ui-skew": { "_value": true }, "affine-transform": { "_value": true }, "ui": { "_value": true }, "particle": { "_value": true }, "physics": { "_value": true, "_option": "physics-physx" }, "physics-ammo": { "_value": true, "_flags": { "LOAD_BULLET_MANUALLY": false } }, "physics-cannon": { "_value": false }, "physics-physx": { "_value": false, "_flags": { "LOAD_PHYSX_MANUALLY": false } }, "physics-builtin": { "_value": false }, "physics-2d": { "_value": true, "_option": "physics-2d-box2d" }, "physics-2d-box2d": { "_value": true }, "physics-2d-box2d-wasm": { "_value": false, "_flags": { "LOAD_BOX2D_MANUALLY": false } }, "physics-2d-builtin": { "_value": false }, "physics-2d-box2d-jsb": { "_value": false }, "intersection-2d": { "_value": true }, "primitive": { "_value": true }, "profiler": { "_value": true }, "occlusion-query": { "_value": false }, "geometry-renderer": { "_value": false }, "debug-renderer": { "_value": false }, "particle-2d": { "_value": true }, "audio": { "_value": true }, "video": { "_value": true }, "webview": { "_value": true }, "tween": { "_value": true }, "websocket": { "_value": true }, "websocket-server": { "_value": false }, "terrain": { "_value": true }, "light-probe": { "_value": true }, "tiled-map": { "_value": true }, "vendor-google": { "_value": false }, "spine": { "_value": true, "_option": "spine-3.8" }, "spine-3.8": { "_value": true, "_flags": { "LOAD_SPINE_MANUALLY": false } }, "spine-4.2": { "_value": false, "_flags": { "LOAD_SPINE_MANUALLY": false } }, "dragon-bones": { "_value": true }, "marionette": { "_value": true }, "procedural-animation": { "_value": true }, "custom-pipeline-post-process": { "_value": false }, "render-pipeline": { "_value": true, "_option": "custom-pipeline" }, "custom-pipeline": { "_value": true }, "legacy-pipeline": { "_value": false }, "xr": { "_value": false } }, "flags": { "LOAD_BULLET_MANUALLY": false, "LOAD_SPINE_MANUALLY": false, "LOAD_PHYSX_MANUALLY": false }, "includeModules": ["2d", "3d", "affine-transform", "animation", "audio", "base", "custom-pipeline", "dragon-bones", "gfx-webgl", "graphics", "intersection-2d", "light-probe", "marionette", "mask", "particle", "particle-2d", "physics-2d-box2d", "physics-physx", "primitive", "procedural-animation", "profiler", "rich-text", "skeletal-animation", "spine-3.8", "terrain", "tiled-map", "tween", "ui", "ui-skew", "video", "websocket", "webview"], "noDeprecatedFeatures": { "value": false, "version": "" } } }, "globalConfigKey": "defaultConfig", "graphics": { "pipeline": "custom-pipeline", "custom-pipeline-post-process": false } };
class EngineCompiler {
    enginePath;
    busy = false;
    compiler = null;
    editorFeaturesCache = [];
    outDir = '';
    statsQuery = null;
    constructor(enginePath) {
        this.enginePath = enginePath;
        this.outDir = (0, path_1.join)(enginePath, 'bin', '.cache', 'dev-cli');
    }
    getOutDir() {
        return this.outDir;
    }
    static create(path) {
        return new EngineCompiler(path);
    }
    async compile(force = false) {
        // 发布之后不需要编译内置引擎
        // 开始第一次编译引擎
        const versionFile = (0, path_1.join)(this.outDir, 'VERSION');
        let needClear = false;
        try {
            const version = await (0, fs_extra_1.readFile)(versionFile, 'utf8');
            if (version !== VERSION) {
                needClear = true;
            }
        }
        catch {
            needClear = true;
        }
        this.compiler = await this.generateCompiler();
        const isNativeScene = false;
        const debugNative = false;
        if (needClear) {
            console.debug('[EditorQuickCompiler]Version information lost.');
            await (0, fs_extra_1.emptyDir)(this.outDir);
        }
        else {
            console.debug('[EditorQuickCompiler]Version information looks good.');
        }
        if ((needClear || force) && !process.argv.includes('--no-quick-compile')) {
            await this.rebuild({ isNativeScene, debugNative });
        }
        else {
            console.debug('Note, quick compiler does not get launched.');
        }
        this.statsQuery = this.statsQuery || await ccbuild_1.StatsQuery.create(this.enginePath);
    }
    async generateCompiler(options) {
        const logFile = (0, path_1.join)(this.enginePath, 'bin', '.cache', 'logs', 'log.txt');
        if (logFile) {
            await (0, fs_extra_1.ensureDir)((0, path_1.dirname)(logFile));
        }
        this.statsQuery = this.statsQuery || await ccbuild_1.StatsQuery.create(this.enginePath);
        let allFeatures = this.statsQuery.getFeatures();
        // Spine Hack Begin
        // 先移除 spine 所有版本
        allFeatures = allFeatures.filter((f) => !f.startsWith('spine-'));
        //todo:暂时只打包 spine 3.8，迁移差不多完成后再支持其他版本
        allFeatures.push('spine-3.8');
        /* if (Editor) {
            // 编辑器状态下，可以选择切换 spine 版本
            const engineModule = (await Editor.Profile.getProject('engine', 'modules'));
            const moduleConfig = engineModule?.configs[engineModule.globalConfigKey];

            const includeModules: string[] | undefined = moduleConfig?.includeModules ?? [];
            const spineVersion = includeModules?.find((m) => m.startsWith('spine-'));
            if (spineVersion) {
                allFeatures.push(spineVersion);
            } else {
                // Fallback to spine 3.8
                allFeatures.push('spine-3.8');
            }
        } else {
            编辑器打包默认只打 spine 3.8 版本
            allFeatures.push('spine-3.8');
        } */
        // Spine Hack End
        const env = {
            platform: 'NODEJS',
            mode: 'EDITOR',
            flags: {
                DEBUG: true,
            },
        };
        const featureUnitPrefix = 'cce:/internal/x/cc-fu/'; // cc-fu -> cc feature unit
        if (options?.isNative) {
            env.platform = 'NATIVE';
            if (process.platform === 'win32') {
                env.platform = 'WINDOWS';
            }
            else if (process.platform === 'darwin') {
                env.platform = 'MAC';
            }
            else {
                console.error(`Unsupported platform: ${process.platform}`);
            }
            const editorFeatures = await this.filterEngineModules(env, allFeatures);
            this.editorFeaturesCache.push(...editorFeatures);
            const nativeOutDir = (0, path_1.join)(this.enginePath, 'bin/.editor');
            return new quick_compiler_1.QuickCompiler({
                rootDir: this.enginePath,
                outDir: nativeOutDir,
                platform: env.platform,
                targets: [{
                        featureUnitPrefix,
                        dir: nativeOutDir,
                        format: 'systemjs',
                        targets: 'node 10',
                        loose: true,
                        includeEditorExports: true,
                        includeIndex: {
                            features: editorFeatures,
                        },
                        loader: true,
                    }],
                logFile,
            });
        }
        else {
            const editorFeatures = await this.filterEngineModules(env, allFeatures);
            this.editorFeaturesCache.push(...editorFeatures);
            return new quick_compiler_1.QuickCompiler({
                rootDir: this.enginePath,
                outDir: this.outDir,
                platform: env.platform,
                targets: [
                    {
                        featureUnitPrefix,
                        dir: (0, path_1.join)(this.outDir, 'editor'),
                        format: 'systemjs',
                        // inlineSourceMap: true,
                        // 使用 indexed source map 加快编译速度：
                        // 见 https://github.com/cocos-creator/3d-tasks/issues/4720
                        // indexedSourceMap: true,
                        usedInElectron509: true,
                        targets: utils_1.editorBrowserslistQuery,
                        includeIndex: {
                            features: editorFeatures,
                        },
                        loader: true, // 编辑器里没有 SystemJS，所以需要生成 loader
                        loose: true, // TODO(cjh): 当前 ccbuild 构建强制使用了 loose 模式且后面一个 preview target 也是强制开启，先把当前 editor target 也开启 loose 模式，临时修复 Though the "loose" option was set to "false" in your @babel/preset-env config ... 问题。后续需要考虑使用项目设置中的「宽松模式」设置选项。
                    },
                    // {
                    //     featureUnitPrefix,
                    //     dir: join(this.outDir, 'preview'),
                    //     format: 'systemjs',
                    //     loose: true,
                    //     // indexedSourceMap: true,
                    // },
                ],
                logFile,
            });
        }
    }
    // TODO 目前引擎分离、engine 插件内部都需要这个过滤功能，需要统一复用
    async filterEngineModules(envOptions, features) {
        const engineStatsQuery = await ccbuild_1.StatsQuery.create(this.enginePath);
        const ccEnvConstants = engineStatsQuery.constantManager.genCCEnvConstants(envOptions);
        const envLimitModule = this.queryEnvLimitModule();
        const moduleToFallBack = {};
        Object.keys(envLimitModule).forEach((moduleId) => {
            if (!features.includes(moduleId)) {
                return;
            }
            const { envList, fallback } = envLimitModule[moduleId];
            const enable = envList.some((env) => ccEnvConstants[env]);
            if (enable) {
                return;
            }
            moduleToFallBack[moduleId] = fallback || '';
            if (fallback) {
                features.splice(features.indexOf(moduleId), 1, fallback);
            }
            else {
                features.splice(features.indexOf(moduleId), 1);
            }
        });
        return features;
    }
    async rebuild(options) {
        if (options?.isNativeScene === undefined) {
            options ??= {};
            options.isNativeScene = await this.getIsSceneNative();
            if (options.isNativeScene) {
                options.debugNative = await this.getIsDebugNative();
            }
        }
        if (!this.compiler || (options?.isNativeScene)) {
            await this.compileEngine(this.enginePath, true);
            return;
        }
        if (this.busy) {
            console.error('Compile engine fails: The compilation is in progress');
            return;
        }
        this.busy = true;
        console.log('Start Quick Compile');
        const time = Date.now();
        if (!this.compiler) {
            this.busy = false;
            console.error('Compile engine fails: The compiler does not exist.');
            return;
        }
        try {
            // if (options.isNativeScene) {
            //     await this.rebuildNativeImportMap();
            //     await this.generateEngineAddon(options);
            //     await this.updateAdapter();
            // }
            await this.updateAdapter();
            await this.compiler.build();
            await this.rebuildImportMaps();
            const versionFile = (0, path_1.join)(this.outDir, 'VERSION');
            await (0, fs_extra_1.outputFile)(versionFile, VERSION, { encoding: 'utf8' });
            // eslint-disable-next-line no-useless-catch
        }
        catch (error) {
            throw error;
        }
        finally {
            console.log('Quick Compile: ' + (Date.now() - time) + 'ms');
            this.busy = false;
        }
    }
    async clear() {
        try {
            await (0, fs_extra_1.remove)(this.outDir);
        }
        catch (error) { }
    }
    async compileEngine(directory, force, options) {
        this.enginePath = directory;
        this.outDir = (0, path_1.join)(directory, 'bin', '.cache', 'dev-cli');
        // 发布之后不需要编译内置引擎
        // 开始第一次编译引擎
        const versionFile = (0, path_1.join)(this.outDir, 'VERSION');
        let needClear = false;
        try {
            const version = await (0, fs_extra_1.readFile)(versionFile, 'utf8');
            if (version !== VERSION) {
                needClear = true;
            }
        }
        catch {
            needClear = true;
        }
        this.compiler = await this.generateCompiler();
        const isNativeScene = options && options.isNativeScene && await this.getIsSceneNative();
        const debugNative = false;
        if (needClear) {
            console.debug('[EditorQuickCompiler] Version information lost.');
            await (0, fs_extra_1.emptyDir)(this.outDir);
        }
        else {
            console.debug('[EditorQuickCompiler] Version information looks good.');
        }
        if ((needClear || debugNative || force) && !process.argv.includes('--no-quick-compile')) {
            await this.rebuild({ isNativeScene, debugNative });
        }
        else {
            console.debug('Note, quick compiler does not get launched.');
        }
        this.statsQuery = this.statsQuery || await ccbuild_1.StatsQuery.create(this.enginePath);
    }
    async getIsSceneNative() {
        return false;
    }
    async getIsDebugNative() {
        return false;
    }
    queryEnvLimitModule() {
        const modulesInfo = (0, fs_extra_1.readJSONSync)((0, path_1.join)(this.enginePath, 'editor', 'engine-features', 'render-config.json'));
        const envLimitModule = {};
        const stepModule = (moduleKey, moduleItem) => {
            if (moduleItem.envCondition) {
                envLimitModule[moduleKey] = {
                    envList: this.extractMacros(moduleItem.envCondition),
                    fallback: moduleItem.fallback,
                };
            }
        };
        function addModuleOrGroup(moduleKey, moduleItem) {
            if ('options' in moduleItem) {
                Object.entries(moduleItem.options).forEach(([optionKey, optionItem]) => {
                    stepModule(optionKey, optionItem);
                });
            }
            else {
                stepModule(moduleKey, moduleItem);
            }
        }
        Object.entries(modulesInfo.features).forEach(([moduleKey, moduleItem]) => {
            addModuleOrGroup(moduleKey, moduleItem);
        });
        return envLimitModule;
    }
    async updateAdapter() {
        try {
            let isSuccess = true;
            const nativeOutDir = (0, path_1.join)(this.enginePath, 'bin/.editor');
            const webAdapter = (0, path_1.join)(this.enginePath, 'bin/adapter/nodejs/web-adapter.js');
            if (!(0, fs_extra_1.existsSync)(nativeOutDir)) {
                (0, fs_extra_1.mkdirSync)(nativeOutDir);
            }
            if ((0, fs_extra_1.existsSync)(webAdapter)) {
                const output = (0, path_1.join)(nativeOutDir, 'web-adapter.js');
                (0, fs_extra_1.copyFileSync)(webAdapter, output);
            }
            else {
                isSuccess = false;
                console.error(`${webAdapter} not exist, please build engine first`);
            }
            const engineAdapter = (0, path_1.join)(this.enginePath, 'bin/adapter/nodejs/engine-adapter.js');
            if ((0, fs_extra_1.existsSync)(engineAdapter)) {
                (0, fs_extra_1.copyFileSync)(engineAdapter, (0, path_1.join)(nativeOutDir, 'engine-adapter.js'));
            }
            else {
                isSuccess = false;
                console.error(`${engineAdapter} not exist, please build engine first`);
            }
            if (isSuccess) {
                console.log('update adapter success');
            }
            else {
                console.error('update adapter failed');
            }
            return Promise.resolve();
        }
        catch (error) {
            console.error(error);
            return Promise.reject(error);
        }
    }
    async rebuildImportMaps() {
        if (!this.compiler) {
            return;
        }
        const editorShippedFeatures = this.editorFeaturesCache;
        await this.rebuildTargetImportMap(this.compiler, 0, editorShippedFeatures);
        // const previewShippedFeatures = await this.getPreviewShippedFeatures();
        // await this.rebuildTargetImportMap(
        //     this.compiler,
        //     1,
        //     previewShippedFeatures,
        // );
    }
    async rebuildTargetImportMap(compiler, targetIndex, features, platform, mode, out) {
        const configurableFlags = await this.getConfigurableFlagsOfFeatures(features);
        await compiler.buildImportMap(targetIndex, features, {
            mode,
            platform,
            out,
            features,
            configurableFlags,
        });
    }
    async getConfigurableFlagsOfFeatures(features) {
        const flags = {};
        const EngineModulesConfig = TEMP_ENGINE_CONFIG;
        const featureFlagsQuery = EngineModulesConfig.configs[EngineModulesConfig.globalConfigKey].flags;
        if (featureFlagsQuery) {
            for (const [feature, configurableFeatureFlags] of Object.entries(featureFlagsQuery)) {
                if (features.includes(feature)) {
                    Object.assign(flags, configurableFeatureFlags);
                }
            }
        }
        return flags;
    }
    async getPreviewShippedFeatures() {
        const EngineModulesConfig = TEMP_ENGINE_CONFIG;
        const engineModules = EngineModulesConfig.configs[EngineModulesConfig.globalConfigKey].includeModules;
        return engineModules || [];
    }
    extractMacros(expression) {
        return expression.split('||').map(match => match.trim().substring(1));
    }
}
exports.EngineCompiler = EngineCompiler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcGlsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29yZS9jb21waWxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFBQSwwREFBc0Q7QUFDdEQsNENBQTRDO0FBQzVDLDZEQUE0RTtBQUM1RSwrQkFBcUM7QUFDckMsdUNBQWdJO0FBR2hJLE1BQU0sT0FBTyxHQUFHLEdBQUcsQ0FBQztBQUNwQixNQUFNLGtCQUFrQixHQUFRLEVBQUUsU0FBUyxFQUFFLEVBQUUsZUFBZSxFQUFFLEVBQUUsTUFBTSxFQUFFLE1BQU0sRUFBRSxPQUFPLEVBQUUsRUFBRSxNQUFNLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsV0FBVyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFlBQVksRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxZQUFZLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLEVBQUUsV0FBVyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLG9CQUFvQixFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLElBQUksRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxTQUFTLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLEVBQUUsSUFBSSxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFlBQVksRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxXQUFXLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsTUFBTSxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFVBQVUsRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxTQUFTLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsa0JBQWtCLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsSUFBSSxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFVBQVUsRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxTQUFTLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLFNBQVMsRUFBRSxlQUFlLEVBQUUsRUFBRSxjQUFjLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLFFBQVEsRUFBRSxFQUFFLHNCQUFzQixFQUFFLEtBQUssRUFBRSxFQUFFLEVBQUUsZ0JBQWdCLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLEVBQUUsZUFBZSxFQUFFLEVBQUUsUUFBUSxFQUFFLEtBQUssRUFBRSxRQUFRLEVBQUUsRUFBRSxxQkFBcUIsRUFBRSxLQUFLLEVBQUUsRUFBRSxFQUFFLGlCQUFpQixFQUFFLEVBQUUsUUFBUSxFQUFFLEtBQUssRUFBRSxFQUFFLFlBQVksRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsU0FBUyxFQUFFLGtCQUFrQixFQUFFLEVBQUUsa0JBQWtCLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsdUJBQXVCLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLFFBQVEsRUFBRSxFQUFFLHFCQUFxQixFQUFFLEtBQUssRUFBRSxFQUFFLEVBQUUsb0JBQW9CLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLEVBQUUsc0JBQXNCLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLEVBQUUsaUJBQWlCLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsV0FBVyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFVBQVUsRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxpQkFBaUIsRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxtQkFBbUIsRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxnQkFBZ0IsRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxhQUFhLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsT0FBTyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLE9BQU8sRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxTQUFTLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsT0FBTyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFdBQVcsRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxrQkFBa0IsRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsRUFBRSxTQUFTLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsYUFBYSxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLFdBQVcsRUFBRSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsRUFBRSxlQUFlLEVBQUUsRUFBRSxRQUFRLEVBQUUsS0FBSyxFQUFFLEVBQUUsT0FBTyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxTQUFTLEVBQUUsV0FBVyxFQUFFLEVBQUUsV0FBVyxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxRQUFRLEVBQUUsRUFBRSxxQkFBcUIsRUFBRSxLQUFLLEVBQUUsRUFBRSxFQUFFLFdBQVcsRUFBRSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsUUFBUSxFQUFFLEVBQUUscUJBQXFCLEVBQUUsS0FBSyxFQUFFLEVBQUUsRUFBRSxjQUFjLEVBQUUsRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEVBQUUsWUFBWSxFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLHNCQUFzQixFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxFQUFFLDhCQUE4QixFQUFFLEVBQUUsUUFBUSxFQUFFLEtBQUssRUFBRSxFQUFFLGlCQUFpQixFQUFFLEVBQUUsUUFBUSxFQUFFLElBQUksRUFBRSxTQUFTLEVBQUUsaUJBQWlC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QU0sbUJBQW1CLEdBQUcsa0JBQWtCLENBQUM7UUFDL0MsTUFBTSxhQUFhLEdBQUcsbUJBQW1CLENBQUMsT0FBTyxDQUFDLG1CQUFtQixDQUFDLGVBQWUsQ0FBQyxDQUFDLGNBQWMsQ0FBQztRQUN0RyxPQUFPLGFBQWEsSUFBSSxFQUFFLENBQUM7SUFDL0IsQ0FBQztJQUVELGFBQWEsQ0FBQyxVQUFrQjtRQUM1QixPQUFPLFVBQVUsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLENBQUMsR0FBRyxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUMsS0FBSyxDQUFDLElBQUksRUFBRSxDQUFDLFNBQVMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQzFFLENBQUM7Q0FDSjtBQWpaRCx3Q0FpWkMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBRdWlja0NvbXBpbGVyIH0gZnJvbSAnQGNvY29zL3F1aWNrLWNvbXBpbGVyJztcbmltcG9ydCB7IFN0YXRzUXVlcnkgfSBmcm9tICdAY29jb3MvY2NidWlsZCc7XG5pbXBvcnQgeyBlZGl0b3JCcm93c2Vyc2xpc3RRdWVyeSB9IGZyb20gJ0Bjb2Nvcy9saWItcHJvZ3JhbW1pbmcvZGlzdC91dGlscyc7XG5pbXBvcnQgeyBkaXJuYW1lLCBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBlbXB0eURpciwgZW5zdXJlRGlyLCBvdXRwdXRGaWxlLCByZWFkRmlsZSwgcmVhZEpTT05TeW5jLCByZW1vdmUsIGV4aXN0c1N5bmMsIG1rZGlyU3luYywgY29weUZpbGVTeW5jIH0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgSUZlYXR1cmVJdGVtLCBJTW9kdWxlSXRlbSwgTW9kdWxlUmVuZGVyQ29uZmlnIH0gZnJvbSAnLi9tb2R1bGVzJztcblxuY29uc3QgVkVSU0lPTiA9ICczJztcbmNvbnN0IFRFTVBfRU5HSU5FX0NPTkZJRzogYW55ID0geyBcImNvbmZpZ3NcIjogeyBcImRlZmF1bHRDb25maWdcIjogeyBcIm5hbWVcIjogXCLpu5jorqTphY3nva5cIiwgXCJjYWNoZVwiOiB7IFwiYmFzZVwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJnZngtd2ViZ2xcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwiZ2Z4LXdlYmdsMlwiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlIH0sIFwiZ2Z4LXdlYmdwdVwiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlIH0sIFwiYW5pbWF0aW9uXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcInNrZWxldGFsLWFuaW1hdGlvblwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCIzZFwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJtZXNob3B0XCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCIyZFwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJzb3J0aW5nLTJkXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCJyaWNoLXRleHRcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwibWFza1wiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJncmFwaGljc1wiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJ1aS1za2V3XCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcImFmZmluZS10cmFuc2Zvcm1cIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwidWlcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwicGFydGljbGVcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwicGh5c2ljc1wiOiB7IFwiX3ZhbHVlXCI6IHRydWUsIFwiX29wdGlvblwiOiBcInBoeXNpY3MtcGh5c3hcIiB9LCBcInBoeXNpY3MtYW1tb1wiOiB7IFwiX3ZhbHVlXCI6IHRydWUsIFwiX2ZsYWdzXCI6IHsgXCJMT0FEX0JVTExFVF9NQU5VQUxMWVwiOiBmYWxzZSB9IH0sIFwicGh5c2ljcy1jYW5ub25cIjogeyBcIl92YWx1ZVwiOiBmYWxzZSB9LCBcInBoeXNpY3MtcGh5c3hcIjogeyBcIl92YWx1ZVwiOiBmYWxzZSwgXCJfZmxhZ3NcIjogeyBcIkxPQURfUEhZU1hfTUFOVUFMTFlcIjogZmFsc2UgfSB9LCBcInBoeXNpY3MtYnVpbHRpblwiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlIH0sIFwicGh5c2ljcy0yZFwiOiB7IFwiX3ZhbHVlXCI6IHRydWUsIFwiX29wdGlvblwiOiBcInBoeXNpY3MtMmQtYm94MmRcIiB9LCBcInBoeXNpY3MtMmQtYm94MmRcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwicGh5c2ljcy0yZC1ib3gyZC13YXNtXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UsIFwiX2ZsYWdzXCI6IHsgXCJMT0FEX0JPWDJEX01BTlVBTExZXCI6IGZhbHNlIH0gfSwgXCJwaHlzaWNzLTJkLWJ1aWx0aW5cIjogeyBcIl92YWx1ZVwiOiBmYWxzZSB9LCBcInBoeXNpY3MtMmQtYm94MmQtanNiXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCJpbnRlcnNlY3Rpb24tMmRcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwicHJpbWl0aXZlXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcInByb2ZpbGVyXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcIm9jY2x1c2lvbi1xdWVyeVwiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlIH0sIFwiZ2VvbWV0cnktcmVuZGVyZXJcIjogeyBcIl92YWx1ZVwiOiBmYWxzZSB9LCBcImRlYnVnLXJlbmRlcmVyXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCJwYXJ0aWNsZS0yZFwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJhdWRpb1wiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJ2aWRlb1wiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJ3ZWJ2aWV3XCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcInR3ZWVuXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcIndlYnNvY2tldFwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJ3ZWJzb2NrZXQtc2VydmVyXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCJ0ZXJyYWluXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcImxpZ2h0LXByb2JlXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcInRpbGVkLW1hcFwiOiB7IFwiX3ZhbHVlXCI6IHRydWUgfSwgXCJ2ZW5kb3ItZ29vZ2xlXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCJzcGluZVwiOiB7IFwiX3ZhbHVlXCI6IHRydWUsIFwiX29wdGlvblwiOiBcInNwaW5lLTMuOFwiIH0sIFwic3BpbmUtMy44XCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSwgXCJfZmxhZ3NcIjogeyBcIkxPQURfU1BJTkVfTUFOVUFMTFlcIjogZmFsc2UgfSB9LCBcInNwaW5lLTQuMlwiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlLCBcIl9mbGFnc1wiOiB7IFwiTE9BRF9TUElORV9NQU5VQUxMWVwiOiBmYWxzZSB9IH0sIFwiZHJhZ29uLWJvbmVzXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSB9LCBcIm1hcmlvbmV0dGVcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwicHJvY2VkdXJhbC1hbmltYXRpb25cIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwiY3VzdG9tLXBpcGVsaW5lLXBvc3QtcHJvY2Vzc1wiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlIH0sIFwicmVuZGVyLXBpcGVsaW5lXCI6IHsgXCJfdmFsdWVcIjogdHJ1ZSwgXCJfb3B0aW9uXCI6IFwiY3VzdG9tLXBpcGVsaW5lXCIgfSwgXCJjdXN0b20tcGlwZWxpbmVcIjogeyBcIl92YWx1ZVwiOiB0cnVlIH0sIFwibGVnYWN5LXBpcGVsaW5lXCI6IHsgXCJfdmFsdWVcIjogZmFsc2UgfSwgXCJ4clwiOiB7IFwiX3ZhbHVlXCI6IGZhbHNlIH0gfSwgXCJmbGFnc1wiOiB7IFwiTE9BRF9CVUxMRVRfTUFOVUFMTFlcIjogZmFsc2UsIFwiTE9BRF9TUElORV9NQU5VQUxMWVwiOiBmYWxzZSwgXCJMT0FEX1BIWVNYX01BTlVBTExZXCI6IGZhbHNlIH0sIFwiaW5jbHVkZU1vZHVsZXNcIjogW1wiMmRcIiwgXCIzZFwiLCBcImFmZmluZS10cmFuc2Zvcm1cIiwgXCJhbmltYXRpb25cIiwgXCJhdWRpb1wiLCBcImJhc2VcIiwgXCJjdXN0b20tcGlwZWxpbmVcIiwgXCJkcmFnb24tYm9uZXNcIiwgXCJnZngtd2ViZ2xcIiwgXCJncmFwaGljc1wiLCBcImludGVyc2VjdGlvbi0yZFwiLCBcImxpZ2h0LXByb2JlXCIsIFwibWFyaW9uZXR0ZVwiLCBcIm1hc2tcIiwgXCJwYXJ0aWNsZVwiLCBcInBhcnRpY2xlLTJkXCIsIFwicGh5c2ljcy0yZC1ib3gyZFwiLCBcInBoeXNpY3MtcGh5c3hcIiwgXCJwcmltaXRpdmVcIiwgXCJwcm9jZWR1cmFsLWFuaW1hdGlvblwiLCBcInByb2ZpbGVyXCIsIFwicmljaC10ZXh0XCIsIFwic2tlbGV0YWwtYW5pbWF0aW9uXCIsIFwic3BpbmUtMy44XCIsIFwidGVycmFpblwiLCBcInRpbGVkLW1hcFwiLCBcInR3ZWVuXCIsIFwidWlcIiwgXCJ1aS1za2V3XCIsIFwidmlkZW9cIiwgXCJ3ZWJzb2NrZXRcIiwgXCJ3ZWJ2aWV3XCJdLCBcIm5vRGVwcmVjYXRlZEZlYXR1cmVzXCI6IHsgXCJ2YWx1ZVwiOiBmYWxzZSwgXCJ2ZXJzaW9uXCI6IFwiXCIgfSB9IH0sIFwiZ2xvYmFsQ29uZmlnS2V5XCI6IFwiZGVmYXVsdENvbmZpZ1wiLCBcImdyYXBoaWNzXCI6IHsgXCJwaXBlbGluZVwiOiBcImN1c3RvbS1waXBlbGluZVwiLCBcImN1c3RvbS1waXBlbGluZS1wb3N0LXByb2Nlc3NcIjogZmFsc2UgfSB9O1xuaW50ZXJmYWNlIElSZWJ1aWxkT3B0aW9ucyB7XG4gICAgZGVidWdOYXRpdmU/OiBib29sZWFuO1xuICAgIGlzTmF0aXZlU2NlbmU/OiBib29sZWFuO1xufVxuXG50eXBlIElFbnZMaW1pdE1vZHVsZSA9IFJlY29yZDxzdHJpbmcsIHtcbiAgICBlbnZMaXN0OiBzdHJpbmdbXTtcbiAgICBmYWxsYmFjaz86IHN0cmluZztcbn0+XG5cbmV4cG9ydCBjbGFzcyBFbmdpbmVDb21waWxlciB7XG4gICAgcHJpdmF0ZSBidXN5OiBib29sZWFuID0gZmFsc2U7XG4gICAgcHJpdmF0ZSBjb21waWxlcjogUXVpY2tDb21waWxlciB8IG51bGwgPSBudWxsO1xuICAgIHByaXZhdGUgZWRpdG9yRmVhdHVyZXNDYWNoZTogc3RyaW5nW10gPSBbXTtcbiAgICBwcml2YXRlIG91dERpcjogc3RyaW5nID0gJyc7XG4gICAgcHJpdmF0ZSBzdGF0c1F1ZXJ5OiBTdGF0c1F1ZXJ5IHwgbnVsbCA9IG51bGw7XG4gICAgcHJpdmF0ZSBjb25zdHJ1Y3RvcihcbiAgICAgICAgcHJpdmF0ZSBlbmdpbmVQYXRoOiBzdHJpbmcsXG4gICAgKSB7XG4gICAgICAgIHRoaXMub3V0RGlyID0gam9pbihlbmdpbmVQYXRoLCAnYmluJywgJy5jYWNoZScsICdkZXYtY2xpJyk7XG4gICAgfVxuXG4gICAgcHVibGljIGdldE91dERpcigpOiBzdHJpbmcge1xuICAgICAgICByZXR1cm4gdGhpcy5vdXREaXI7XG4gICAgfVxuXG4gICAgc3RhdGljIGNyZWF0ZShwYXRoOiBzdHJpbmcpIHtcbiAgICAgICAgcmV0dXJuIG5ldyBFbmdpbmVDb21waWxlcihwYXRoKTtcbiAgICB9XG5cbiAgICBhc3luYyBjb21waWxlKGZvcmNlOiBib29sZWFuID0gZmFsc2UpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAgICAgLy8g5Y+R5biD5LmL5ZCO5LiN6ZyA6KaB57yW6K+R5YaF572u5byV5pOOXG4gICAgICAgIC8vIOW8gOWni+esrOS4gOasoee8luivkeW8leaTjlxuICAgICAgICBjb25zdCB2ZXJzaW9uRmlsZSA9IGpvaW4odGhpcy5vdXREaXIsICdWRVJTSU9OJyk7XG5cbiAgICAgICAgbGV0IG5lZWRDbGVhciA9IGZhbHNlO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgdmVyc2lvbiA9IGF3YWl0IHJlYWRGaWxlKHZlcnNpb25GaWxlLCAndXRmOCcpO1xuICAgICAgICAgICAgaWYgKHZlcnNpb24gIT09IFZFUlNJT04pIHtcbiAgICAgICAgICAgICAgICBuZWVkQ2xlYXIgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgIG5lZWRDbGVhciA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jb21waWxlciA9IGF3YWl0IHRoaXMuZ2VuZXJhdGVDb21waWxlcigpO1xuICAgICAgICBjb25zdCBpc05hdGl2ZVNjZW5lID0gZmFsc2U7XG5cbiAgICAgICAgY29uc3QgZGVidWdOYXRpdmUgPSBmYWxzZTtcblxuICAgICAgICBpZiAobmVlZENsZWFyKSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKCdbRWRpdG9yUXVpY2tDb21waWxlcl1WZXJzaW9uIGluZm9ybWF0aW9uIGxvc3QuJyk7XG4gICAgICAgICAgICBhd2FpdCBlbXB0eURpcih0aGlzLm91dERpcik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKCdbRWRpdG9yUXVpY2tDb21waWxlcl1WZXJzaW9uIGluZm9ybWF0aW9uIGxvb2tzIGdvb2QuJyk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKChuZWVkQ2xlYXIgfHwgZm9yY2UpICYmICFwcm9jZXNzLmFyZ3YuaW5jbHVkZXMoJy0tbm8tcXVpY2stY29tcGlsZScpKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLnJlYnVpbGQoeyBpc05hdGl2ZVNjZW5lLCBkZWJ1Z05hdGl2ZSB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ05vdGUsIHF1aWNrIGNvbXBpbGVyIGRvZXMgbm90IGdldCBsYXVuY2hlZC4nKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuc3RhdHNRdWVyeSA9IHRoaXMuc3RhdHNRdWVyeSB8fCBhd2FpdCBTdGF0c1F1ZXJ5LmNyZWF0ZSh0aGlzLmVuZ2luZVBhdGgpO1xuICAgIH1cblxuICAgIGFzeW5jIGdlbmVyYXRlQ29tcGlsZXIob3B0aW9ucz86IHsgaXNOYXRpdmU/OiBib29sZWFuIH0pOiBQcm9taXNlPFF1aWNrQ29tcGlsZXI+IHtcbiAgICAgICAgY29uc3QgbG9nRmlsZSA9IGpvaW4odGhpcy5lbmdpbmVQYXRoLCAnYmluJywgJy5jYWNoZScsICdsb2dzJywgJ2xvZy50eHQnKTtcbiAgICAgICAgaWYgKGxvZ0ZpbGUpIHtcbiAgICAgICAgICAgIGF3YWl0IGVuc3VyZURpcihkaXJuYW1lKGxvZ0ZpbGUpKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN0YXRzUXVlcnkgPSB0aGlzLnN0YXRzUXVlcnkgfHwgYXdhaXQgU3RhdHNRdWVyeS5jcmVhdGUodGhpcy5lbmdpbmVQYXRoKTtcbiAgICAgICAgbGV0IGFsbEZlYXR1cmVzID0gdGhpcy5zdGF0c1F1ZXJ5LmdldEZlYXR1cmVzKCk7XG4gICAgICAgIC8vIFNwaW5lIEhhY2sgQmVnaW5cbiAgICAgICAgLy8g5YWI56e76ZmkIHNwaW5lIOaJgOacieeJiOacrFxuICAgICAgICBhbGxGZWF0dXJlcyA9IGFsbEZlYXR1cmVzLmZpbHRlcigoZikgPT4gIWYuc3RhcnRzV2l0aCgnc3BpbmUtJykpO1xuICAgICAgICAvL3RvZG865pqC5pe25Y+q5omT5YyFIHNwaW5lIDMuOO+8jOi/geenu+W3ruS4jeWkmuWujOaIkOWQjuWGjeaUr+aMgeWFtuS7lueJiOacrFxuICAgICAgICBhbGxGZWF0dXJlcy5wdXNoKCdzcGluZS0zLjgnKTtcbiAgICAgICAgLyogaWYgKEVkaXRvcikge1xuICAgICAgICAgICAgLy8g57yW6L6R5Zmo54q25oCB5LiL77yM5Y+v5Lul6YCJ5oup5YiH5o2iIHNwaW5lIOeJiOacrFxuICAgICAgICAgICAgY29uc3QgZW5naW5lTW9kdWxlID0gKGF3YWl0IEVkaXRvci5Qcm9maWxlLmdldFByb2plY3QoJ2VuZ2luZScsICdtb2R1bGVzJykpO1xuICAgICAgICAgICAgY29uc3QgbW9kdWxlQ29uZmlnID0gZW5naW5lTW9kdWxlPy5jb25maWdzW2VuZ2luZU1vZHVsZS5nbG9iYWxDb25maWdLZXldO1xuXG4gICAgICAgICAgICBjb25zdCBpbmNsdWRlTW9kdWxlczogc3RyaW5nW10gfCB1bmRlZmluZWQgPSBtb2R1bGVDb25maWc/LmluY2x1ZGVNb2R1bGVzID8/IFtdO1xuICAgICAgICAgICAgY29uc3Qgc3BpbmVWZXJzaW9uID0gaW5jbHVkZU1vZHVsZXM/LmZpbmQoKG0pID0+IG0uc3RhcnRzV2l0aCgnc3BpbmUtJykpO1xuICAgICAgICAgICAgaWYgKHNwaW5lVmVyc2lvbikge1xuICAgICAgICAgICAgICAgIGFsbEZlYXR1cmVzLnB1c2goc3BpbmVWZXJzaW9uKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8gRmFsbGJhY2sgdG8gc3BpbmUgMy44XG4gICAgICAgICAgICAgICAgYWxsRmVhdHVyZXMucHVzaCgnc3BpbmUtMy44Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICDnvJbovpHlmajmiZPljIXpu5jorqTlj6rmiZMgc3BpbmUgMy44IOeJiOacrFxuICAgICAgICAgICAgYWxsRmVhdHVyZXMucHVzaCgnc3BpbmUtMy44Jyk7XG4gICAgICAgIH0gKi9cbiAgICAgICAgLy8gU3BpbmUgSGFjayBFbmRcbiAgICAgICAgY29uc3QgZW52OiBTdGF0c1F1ZXJ5LkNvbnN0YW50TWFuYWdlci5Db25zdGFudE9wdGlvbnMgPSB7XG4gICAgICAgICAgICBwbGF0Zm9ybTogJ05PREVKUycsXG4gICAgICAgICAgICBtb2RlOiAnRURJVE9SJyxcbiAgICAgICAgICAgIGZsYWdzOiB7XG4gICAgICAgICAgICAgICAgREVCVUc6IHRydWUsXG4gICAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgICBjb25zdCBmZWF0dXJlVW5pdFByZWZpeCA9ICdjY2U6L2ludGVybmFsL3gvY2MtZnUvJzsgLy8gY2MtZnUgLT4gY2MgZmVhdHVyZSB1bml0XG4gICAgICAgIGlmIChvcHRpb25zPy5pc05hdGl2ZSkge1xuICAgICAgICAgICAgZW52LnBsYXRmb3JtID0gJ05BVElWRSc7XG4gICAgICAgICAgICBpZiAocHJvY2Vzcy5wbGF0Zm9ybSA9PT0gJ3dpbjMyJykge1xuICAgICAgICAgICAgICAgIGVudi5wbGF0Zm9ybSA9ICdXSU5ET1dTJztcbiAgICAgICAgICAgIH0gZWxzZSBpZiAocHJvY2Vzcy5wbGF0Zm9ybSA9PT0gJ2RhcndpbicpIHtcbiAgICAgICAgICAgICAgICBlbnYucGxhdGZvcm0gPSAnTUFDJztcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgVW5zdXBwb3J0ZWQgcGxhdGZvcm06ICR7cHJvY2Vzcy5wbGF0Zm9ybX1gKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgZWRpdG9yRmVhdHVyZXMgPSBhd2FpdCB0aGlzLmZpbHRlckVuZ2luZU1vZHVsZXMoZW52LCBhbGxGZWF0dXJlcyk7XG4gICAgICAgICAgICB0aGlzLmVkaXRvckZlYXR1cmVzQ2FjaGUucHVzaCguLi5lZGl0b3JGZWF0dXJlcyk7XG4gICAgICAgICAgICBjb25zdCBuYXRpdmVPdXREaXIgPSBqb2luKHRoaXMuZW5naW5lUGF0aCwgJ2Jpbi8uZWRpdG9yJyk7XG4gICAgICAgICAgICByZXR1cm4gbmV3IFF1aWNrQ29tcGlsZXIoe1xuICAgICAgICAgICAgICAgIHJvb3REaXI6IHRoaXMuZW5naW5lUGF0aCxcbiAgICAgICAgICAgICAgICBvdXREaXI6IG5hdGl2ZU91dERpcixcbiAgICAgICAgICAgICAgICBwbGF0Zm9ybTogZW52LnBsYXRmb3JtLFxuICAgICAgICAgICAgICAgIHRhcmdldHM6IFt7XG4gICAgICAgICAgICAgICAgICAgIGZlYXR1cmVVbml0UHJlZml4LFxuICAgICAgICAgICAgICAgICAgICBkaXI6IG5hdGl2ZU91dERpcixcbiAgICAgICAgICAgICAgICAgICAgZm9ybWF0OiAnc3lzdGVtanMnLFxuICAgICAgICAgICAgICAgICAgICB0YXJnZXRzOiAnbm9kZSAxMCcsXG4gICAgICAgICAgICAgICAgICAgIGxvb3NlOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICBpbmNsdWRlRWRpdG9yRXhwb3J0czogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgICAgaW5jbHVkZUluZGV4OiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBmZWF0dXJlczogZWRpdG9yRmVhdHVyZXMsXG4gICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgIGxvYWRlcjogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9XSxcbiAgICAgICAgICAgICAgICBsb2dGaWxlLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zdCBlZGl0b3JGZWF0dXJlcyA9IGF3YWl0IHRoaXMuZmlsdGVyRW5naW5lTW9kdWxlcyhlbnYsIGFsbEZlYXR1cmVzKTtcbiAgICAgICAgICAgIHRoaXMuZWRpdG9yRmVhdHVyZXNDYWNoZS5wdXNoKC4uLmVkaXRvckZlYXR1cmVzKTtcbiAgICAgICAgICAgIHJldHVybiBuZXcgUXVpY2tDb21waWxlcih7XG4gICAgICAgICAgICAgICAgcm9vdERpcjogdGhpcy5lbmdpbmVQYXRoLFxuICAgICAgICAgICAgICAgIG91dERpcjogdGhpcy5vdXREaXIsXG4gICAgICAgICAgICAgICAgcGxhdGZvcm06IGVudi5wbGF0Zm9ybSxcbiAgICAgICAgICAgICAgICB0YXJnZXRzOiBbXG4gICAgICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGZlYXR1cmVVbml0UHJlZml4LFxuICAgICAgICAgICAgICAgICAgICAgICAgZGlyOiBqb2luKHRoaXMub3V0RGlyLCAnZWRpdG9yJyksXG4gICAgICAgICAgICAgICAgICAgICAgICBmb3JtYXQ6ICdzeXN0ZW1qcycsXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBpbmxpbmVTb3VyY2VNYXA6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyDkvb/nlKggaW5kZXhlZCBzb3VyY2UgbWFwIOWKoOW/q+e8luivkemAn+W6pu+8mlxuICAgICAgICAgICAgICAgICAgICAgICAgLy8g6KeBIGh0dHBzOi8vZ2l0aHViLmNvbS9jb2Nvcy1jcmVhdG9yLzNkLXRhc2tzL2lzc3Vlcy80NzIwXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBpbmRleGVkU291cmNlTWFwOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICAgICAgdXNlZEluRWxlY3Ryb241MDk6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXRzOiBlZGl0b3JCcm93c2Vyc2xpc3RRdWVyeSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGluY2x1ZGVJbmRleDoge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGZlYXR1cmVzOiBlZGl0b3JGZWF0dXJlcyxcbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICBsb2FkZXI6IHRydWUsIC8vIOe8lui+keWZqOmHjOayoeaciSBTeXN0ZW1KU++8jOaJgOS7pemcgOimgeeUn+aIkCBsb2FkZXJcbiAgICAgICAgICAgICAgICAgICAgICAgIGxvb3NlOiB0cnVlLCAvLyBUT0RPKGNqaCk6IOW9k+WJjSBjY2J1aWxkIOaehOW7uuW8uuWItuS9v+eUqOS6hiBsb29zZSDmqKHlvI/kuJTlkI7pnaLkuIDkuKogcHJldmlldyB0YXJnZXQg5Lmf5piv5by65Yi25byA5ZCv77yM5YWI5oqK5b2T5YmNIGVkaXRvciB0YXJnZXQg5Lmf5byA5ZCvIGxvb3NlIOaooeW8j++8jOS4tOaXtuS/ruWkjSBUaG91Z2ggdGhlIFwibG9vc2VcIiBvcHRpb24gd2FzIHNldCB0byBcImZhbHNlXCIgaW4geW91ciBAYmFiZWwvcHJlc2V0LWVudiBjb25maWcgLi4uIOmXrumimOOAguWQjue7remcgOimgeiAg+iZkeS9v+eUqOmhueebruiuvue9ruS4reeahOOAjOWuveadvuaooeW8j+OAjeiuvue9rumAiemhueOAglxuICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICAvLyB7XG4gICAgICAgICAgICAgICAgICAgIC8vICAgICBmZWF0dXJlVW5pdFByZWZpeCxcbiAgICAgICAgICAgICAgICAgICAgLy8gICAgIGRpcjogam9pbih0aGlzLm91dERpciwgJ3ByZXZpZXcnKSxcbiAgICAgICAgICAgICAgICAgICAgLy8gICAgIGZvcm1hdDogJ3N5c3RlbWpzJyxcbiAgICAgICAgICAgICAgICAgICAgLy8gICAgIGxvb3NlOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICAvLyAgICAgLy8gaW5kZXhlZFNvdXJjZU1hcDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgICAgLy8gfSxcbiAgICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgICAgIGxvZ0ZpbGUsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvLyBUT0RPIOebruWJjeW8leaTjuWIhuemu+OAgWVuZ2luZSDmj5Lku7blhoXpg6jpg73pnIDopoHov5nkuKrov4fmu6Tlip/og73vvIzpnIDopoHnu5/kuIDlpI3nlKhcbiAgICBhc3luYyBmaWx0ZXJFbmdpbmVNb2R1bGVzKGVudk9wdGlvbnM6IFN0YXRzUXVlcnkuQ29uc3RhbnRNYW5hZ2VyLkNvbnN0YW50T3B0aW9ucywgZmVhdHVyZXM6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IGVuZ2luZVN0YXRzUXVlcnkgPSBhd2FpdCBTdGF0c1F1ZXJ5LmNyZWF0ZSh0aGlzLmVuZ2luZVBhdGgpO1xuICAgICAgICBjb25zdCBjY0VudkNvbnN0YW50cyA9IGVuZ2luZVN0YXRzUXVlcnkuY29uc3RhbnRNYW5hZ2VyLmdlbkNDRW52Q29uc3RhbnRzKGVudk9wdGlvbnMpO1xuICAgICAgICBjb25zdCBlbnZMaW1pdE1vZHVsZSA9IHRoaXMucXVlcnlFbnZMaW1pdE1vZHVsZSgpO1xuICAgICAgICBjb25zdCBtb2R1bGVUb0ZhbGxCYWNrOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG4gICAgICAgIE9iamVjdC5rZXlzKGVudkxpbWl0TW9kdWxlKS5mb3JFYWNoKChtb2R1bGVJZDogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICBpZiAoIWZlYXR1cmVzLmluY2x1ZGVzKG1vZHVsZUlkKSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHsgZW52TGlzdCwgZmFsbGJhY2sgfSA9IGVudkxpbWl0TW9kdWxlW21vZHVsZUlkXTtcbiAgICAgICAgICAgIGNvbnN0IGVuYWJsZSA9IGVudkxpc3Quc29tZSgoZW52KSA9PiBjY0VudkNvbnN0YW50c1tlbnYgYXMga2V5b2YgU3RhdHNRdWVyeS5Db25zdGFudE1hbmFnZXIuQ0NFbnZDb25zdGFudHNdKTtcbiAgICAgICAgICAgIGlmIChlbmFibGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBtb2R1bGVUb0ZhbGxCYWNrW21vZHVsZUlkXSA9IGZhbGxiYWNrIHx8ICcnO1xuICAgICAgICAgICAgaWYgKGZhbGxiYWNrKSB7XG4gICAgICAgICAgICAgICAgZmVhdHVyZXMuc3BsaWNlKGZlYXR1cmVzLmluZGV4T2YobW9kdWxlSWQpLCAxLCBmYWxsYmFjayk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGZlYXR1cmVzLnNwbGljZShmZWF0dXJlcy5pbmRleE9mKG1vZHVsZUlkKSwgMSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gZmVhdHVyZXM7XG4gICAgfVxuXG4gICAgYXN5bmMgcmVidWlsZChvcHRpb25zPzogSVJlYnVpbGRPcHRpb25zKSB7XG4gICAgICAgIGlmIChvcHRpb25zPy5pc05hdGl2ZVNjZW5lID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIG9wdGlvbnMgPz89IHt9O1xuICAgICAgICAgICAgb3B0aW9ucy5pc05hdGl2ZVNjZW5lID0gYXdhaXQgdGhpcy5nZXRJc1NjZW5lTmF0aXZlKCk7XG4gICAgICAgICAgICBpZiAob3B0aW9ucy5pc05hdGl2ZVNjZW5lKSB7XG4gICAgICAgICAgICAgICAgb3B0aW9ucy5kZWJ1Z05hdGl2ZSA9IGF3YWl0IHRoaXMuZ2V0SXNEZWJ1Z05hdGl2ZSgpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgIH1cbiAgICAgICAgaWYgKCF0aGlzLmNvbXBpbGVyIHx8IChvcHRpb25zPy5pc05hdGl2ZVNjZW5lKSkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5jb21waWxlRW5naW5lKHRoaXMuZW5naW5lUGF0aCwgdHJ1ZSk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuYnVzeSkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignQ29tcGlsZSBlbmdpbmUgZmFpbHM6IFRoZSBjb21waWxhdGlvbiBpcyBpbiBwcm9ncmVzcycpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuYnVzeSA9IHRydWU7XG4gICAgICAgIGNvbnNvbGUubG9nKCdTdGFydCBRdWljayBDb21waWxlJyk7XG4gICAgICAgIGNvbnN0IHRpbWUgPSBEYXRlLm5vdygpO1xuICAgICAgICBpZiAoIXRoaXMuY29tcGlsZXIpIHtcbiAgICAgICAgICAgIHRoaXMuYnVzeSA9IGZhbHNlO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignQ29tcGlsZSBlbmdpbmUgZmFpbHM6IFRoZSBjb21waWxlciBkb2VzIG5vdCBleGlzdC4nKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gaWYgKG9wdGlvbnMuaXNOYXRpdmVTY2VuZSkge1xuICAgICAgICAgICAgLy8gICAgIGF3YWl0IHRoaXMucmVidWlsZE5hdGl2ZUltcG9ydE1hcCgpO1xuICAgICAgICAgICAgLy8gICAgIGF3YWl0IHRoaXMuZ2VuZXJhdGVFbmdpbmVBZGRvbihvcHRpb25zKTtcbiAgICAgICAgICAgIC8vICAgICBhd2FpdCB0aGlzLnVwZGF0ZUFkYXB0ZXIoKTtcbiAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgIGF3YWl0IHRoaXMudXBkYXRlQWRhcHRlcigpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5jb21waWxlci5idWlsZCgpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5yZWJ1aWxkSW1wb3J0TWFwcygpO1xuICAgICAgICAgICAgY29uc3QgdmVyc2lvbkZpbGUgPSBqb2luKHRoaXMub3V0RGlyLCAnVkVSU0lPTicpO1xuICAgICAgICAgICAgYXdhaXQgb3V0cHV0RmlsZSh2ZXJzaW9uRmlsZSwgVkVSU0lPTiwgeyBlbmNvZGluZzogJ3V0ZjgnIH0pO1xuXG4gICAgICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgbm8tdXNlbGVzcy1jYXRjaFxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhyb3cgZXJyb3I7XG5cbiAgICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKCdRdWljayBDb21waWxlOiAnICsgKERhdGUubm93KCkgLSB0aW1lKSArICdtcycpO1xuICAgICAgICAgICAgdGhpcy5idXN5ID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBhc3luYyBjbGVhcigpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IHJlbW92ZSh0aGlzLm91dERpcik7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7IH1cbiAgICB9XG5cbiAgICBhc3luYyBjb21waWxlRW5naW5lKGRpcmVjdG9yeTogc3RyaW5nLCBmb3JjZT86IGJvb2xlYW4sIG9wdGlvbnM/OiBJUmVidWlsZE9wdGlvbnMpIHtcbiAgICAgICAgdGhpcy5lbmdpbmVQYXRoID0gZGlyZWN0b3J5O1xuICAgICAgICB0aGlzLm91dERpciA9IGpvaW4oZGlyZWN0b3J5LCAnYmluJywgJy5jYWNoZScsICdkZXYtY2xpJyk7XG4gICAgICAgIC8vIOWPkeW4g+S5i+WQjuS4jemcgOimgee8luivkeWGhee9ruW8leaTjlxuICAgICAgICAvLyDlvIDlp4vnrKzkuIDmrKHnvJbor5HlvJXmk45cbiAgICAgICAgY29uc3QgdmVyc2lvbkZpbGUgPSBqb2luKHRoaXMub3V0RGlyLCAnVkVSU0lPTicpO1xuXG4gICAgICAgIGxldCBuZWVkQ2xlYXIgPSBmYWxzZTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHZlcnNpb24gPSBhd2FpdCByZWFkRmlsZSh2ZXJzaW9uRmlsZSwgJ3V0ZjgnKTtcbiAgICAgICAgICAgIGlmICh2ZXJzaW9uICE9PSBWRVJTSU9OKSB7XG4gICAgICAgICAgICAgICAgbmVlZENsZWFyID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICBuZWVkQ2xlYXIgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuY29tcGlsZXIgPSBhd2FpdCB0aGlzLmdlbmVyYXRlQ29tcGlsZXIoKTtcbiAgICAgICAgY29uc3QgaXNOYXRpdmVTY2VuZSA9IG9wdGlvbnMgJiYgb3B0aW9ucy5pc05hdGl2ZVNjZW5lICYmIGF3YWl0IHRoaXMuZ2V0SXNTY2VuZU5hdGl2ZSgpO1xuXG4gICAgICAgIGNvbnN0IGRlYnVnTmF0aXZlID0gZmFsc2U7XG5cbiAgICAgICAgaWYgKG5lZWRDbGVhcikge1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnW0VkaXRvclF1aWNrQ29tcGlsZXJdIFZlcnNpb24gaW5mb3JtYXRpb24gbG9zdC4nKTtcbiAgICAgICAgICAgIGF3YWl0IGVtcHR5RGlyKHRoaXMub3V0RGlyKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ1tFZGl0b3JRdWlja0NvbXBpbGVyXSBWZXJzaW9uIGluZm9ybWF0aW9uIGxvb2tzIGdvb2QuJyk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKChuZWVkQ2xlYXIgfHwgZGVidWdOYXRpdmUgfHwgZm9yY2UpICYmICFwcm9jZXNzLmFyZ3YuaW5jbHVkZXMoJy0tbm8tcXVpY2stY29tcGlsZScpKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLnJlYnVpbGQoeyBpc05hdGl2ZVNjZW5lLCBkZWJ1Z05hdGl2ZSB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ05vdGUsIHF1aWNrIGNvbXBpbGVyIGRvZXMgbm90IGdldCBsYXVuY2hlZC4nKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuc3RhdHNRdWVyeSA9IHRoaXMuc3RhdHNRdWVyeSB8fCBhd2FpdCBTdGF0c1F1ZXJ5LmNyZWF0ZSh0aGlzLmVuZ2luZVBhdGgpO1xuICAgIH1cblxuICAgIGFzeW5jIGdldElzU2NlbmVOYXRpdmUoKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBhc3luYyBnZXRJc0RlYnVnTmF0aXZlKCk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcXVlcnlFbnZMaW1pdE1vZHVsZSgpIHtcbiAgICAgICAgY29uc3QgbW9kdWxlc0luZm86IE1vZHVsZVJlbmRlckNvbmZpZyA9IHJlYWRKU09OU3luYyhqb2luKHRoaXMuZW5naW5lUGF0aCwgJ2VkaXRvcicsICdlbmdpbmUtZmVhdHVyZXMnLCAncmVuZGVyLWNvbmZpZy5qc29uJykpO1xuXG4gICAgICAgIGNvbnN0IGVudkxpbWl0TW9kdWxlOiBJRW52TGltaXRNb2R1bGUgPSB7fTtcbiAgICAgICAgY29uc3Qgc3RlcE1vZHVsZSA9IChtb2R1bGVLZXk6IHN0cmluZywgbW9kdWxlSXRlbTogSUZlYXR1cmVJdGVtKSA9PiB7XG4gICAgICAgICAgICBpZiAobW9kdWxlSXRlbS5lbnZDb25kaXRpb24pIHtcbiAgICAgICAgICAgICAgICBlbnZMaW1pdE1vZHVsZVttb2R1bGVLZXldID0ge1xuICAgICAgICAgICAgICAgICAgICBlbnZMaXN0OiB0aGlzLmV4dHJhY3RNYWNyb3MobW9kdWxlSXRlbS5lbnZDb25kaXRpb24pLFxuICAgICAgICAgICAgICAgICAgICBmYWxsYmFjazogbW9kdWxlSXRlbS5mYWxsYmFjayxcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuICAgICAgICBmdW5jdGlvbiBhZGRNb2R1bGVPckdyb3VwKG1vZHVsZUtleTogc3RyaW5nLCBtb2R1bGVJdGVtOiBJTW9kdWxlSXRlbSkge1xuICAgICAgICAgICAgaWYgKCdvcHRpb25zJyBpbiBtb2R1bGVJdGVtKSB7XG4gICAgICAgICAgICAgICAgT2JqZWN0LmVudHJpZXMobW9kdWxlSXRlbS5vcHRpb25zKS5mb3JFYWNoKChbb3B0aW9uS2V5LCBvcHRpb25JdGVtXSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBzdGVwTW9kdWxlKG9wdGlvbktleSwgb3B0aW9uSXRlbSk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHN0ZXBNb2R1bGUobW9kdWxlS2V5LCBtb2R1bGVJdGVtKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBPYmplY3QuZW50cmllcyhtb2R1bGVzSW5mby5mZWF0dXJlcykuZm9yRWFjaCgoW21vZHVsZUtleSwgbW9kdWxlSXRlbV0pID0+IHtcbiAgICAgICAgICAgIGFkZE1vZHVsZU9yR3JvdXAobW9kdWxlS2V5LCBtb2R1bGVJdGVtKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIGVudkxpbWl0TW9kdWxlO1xuICAgIH1cblxuICAgIGFzeW5jIHVwZGF0ZUFkYXB0ZXIoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBsZXQgaXNTdWNjZXNzID0gdHJ1ZTtcblxuICAgICAgICAgICAgY29uc3QgbmF0aXZlT3V0RGlyID0gam9pbih0aGlzLmVuZ2luZVBhdGgsICdiaW4vLmVkaXRvcicpO1xuICAgICAgICAgICAgY29uc3Qgd2ViQWRhcHRlciA9IGpvaW4odGhpcy5lbmdpbmVQYXRoLCAnYmluL2FkYXB0ZXIvbm9kZWpzL3dlYi1hZGFwdGVyLmpzJyk7XG4gICAgICAgICAgICBpZiAoIWV4aXN0c1N5bmMobmF0aXZlT3V0RGlyKSkge1xuICAgICAgICAgICAgICAgIG1rZGlyU3luYyhuYXRpdmVPdXREaXIpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGV4aXN0c1N5bmMod2ViQWRhcHRlcikpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBvdXRwdXQgPSBqb2luKG5hdGl2ZU91dERpciwgJ3dlYi1hZGFwdGVyLmpzJyk7XG4gICAgICAgICAgICAgICAgY29weUZpbGVTeW5jKHdlYkFkYXB0ZXIsIG91dHB1dCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGlzU3VjY2VzcyA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYCR7d2ViQWRhcHRlcn0gbm90IGV4aXN0LCBwbGVhc2UgYnVpbGQgZW5naW5lIGZpcnN0YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBlbmdpbmVBZGFwdGVyID0gam9pbih0aGlzLmVuZ2luZVBhdGgsICdiaW4vYWRhcHRlci9ub2RlanMvZW5naW5lLWFkYXB0ZXIuanMnKTtcbiAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKGVuZ2luZUFkYXB0ZXIpKSB7XG4gICAgICAgICAgICAgICAgY29weUZpbGVTeW5jKGVuZ2luZUFkYXB0ZXIsIGpvaW4obmF0aXZlT3V0RGlyLCAnZW5naW5lLWFkYXB0ZXIuanMnKSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGlzU3VjY2VzcyA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYCR7ZW5naW5lQWRhcHRlcn0gbm90IGV4aXN0LCBwbGVhc2UgYnVpbGQgZW5naW5lIGZpcnN0YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoaXNTdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ3VwZGF0ZSBhZGFwdGVyIHN1Y2Nlc3MnKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcigndXBkYXRlIGFkYXB0ZXIgZmFpbGVkJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuIFByb21pc2UucmVqZWN0KGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cblxuXG4gICAgYXN5bmMgcmVidWlsZEltcG9ydE1hcHMoKSB7XG4gICAgICAgIGlmICghdGhpcy5jb21waWxlcikge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgZWRpdG9yU2hpcHBlZEZlYXR1cmVzID0gdGhpcy5lZGl0b3JGZWF0dXJlc0NhY2hlO1xuICAgICAgICBhd2FpdCB0aGlzLnJlYnVpbGRUYXJnZXRJbXBvcnRNYXAoXG4gICAgICAgICAgICB0aGlzLmNvbXBpbGVyLFxuICAgICAgICAgICAgMCxcbiAgICAgICAgICAgIGVkaXRvclNoaXBwZWRGZWF0dXJlcyxcbiAgICAgICAgKTtcblxuICAgICAgICAvLyBjb25zdCBwcmV2aWV3U2hpcHBlZEZlYXR1cmVzID0gYXdhaXQgdGhpcy5nZXRQcmV2aWV3U2hpcHBlZEZlYXR1cmVzKCk7XG4gICAgICAgIC8vIGF3YWl0IHRoaXMucmVidWlsZFRhcmdldEltcG9ydE1hcChcbiAgICAgICAgLy8gICAgIHRoaXMuY29tcGlsZXIsXG4gICAgICAgIC8vICAgICAxLFxuICAgICAgICAvLyAgICAgcHJldmlld1NoaXBwZWRGZWF0dXJlcyxcbiAgICAgICAgLy8gKTtcbiAgICB9XG4gICAgYXN5bmMgcmVidWlsZFRhcmdldEltcG9ydE1hcChjb21waWxlcjogUXVpY2tDb21waWxlciwgdGFyZ2V0SW5kZXg6IG51bWJlciwgZmVhdHVyZXM6IHN0cmluZ1tdLCBwbGF0Zm9ybT86IHN0cmluZywgbW9kZT86IHN0cmluZywgb3V0Pzogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IGNvbmZpZ3VyYWJsZUZsYWdzID0gYXdhaXQgdGhpcy5nZXRDb25maWd1cmFibGVGbGFnc09mRmVhdHVyZXMoZmVhdHVyZXMpO1xuICAgICAgICBhd2FpdCBjb21waWxlci5idWlsZEltcG9ydE1hcChcbiAgICAgICAgICAgIHRhcmdldEluZGV4LCBmZWF0dXJlcywge1xuICAgICAgICAgICAgbW9kZSxcbiAgICAgICAgICAgIHBsYXRmb3JtLFxuICAgICAgICAgICAgb3V0LFxuICAgICAgICAgICAgZmVhdHVyZXMsXG4gICAgICAgICAgICBjb25maWd1cmFibGVGbGFncyxcbiAgICAgICAgfSxcbiAgICAgICAgKTtcbiAgICB9XG5cbiAgICBhc3luYyBnZXRDb25maWd1cmFibGVGbGFnc09mRmVhdHVyZXMoZmVhdHVyZXM6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IGZsYWdzOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9IHt9O1xuICAgICAgICBjb25zdCBFbmdpbmVNb2R1bGVzQ29uZmlnID0gVEVNUF9FTkdJTkVfQ09ORklHO1xuICAgICAgICBjb25zdCBmZWF0dXJlRmxhZ3NRdWVyeSA9IEVuZ2luZU1vZHVsZXNDb25maWcuY29uZmlnc1tFbmdpbmVNb2R1bGVzQ29uZmlnLmdsb2JhbENvbmZpZ0tleV0uZmxhZ3M7XG4gICAgICAgIGlmIChmZWF0dXJlRmxhZ3NRdWVyeSkge1xuICAgICAgICAgICAgZm9yIChjb25zdCBbZmVhdHVyZSwgY29uZmlndXJhYmxlRmVhdHVyZUZsYWdzXSBvZiBPYmplY3QuZW50cmllcyhmZWF0dXJlRmxhZ3NRdWVyeSkpIHtcbiAgICAgICAgICAgICAgICBpZiAoZmVhdHVyZXMuaW5jbHVkZXMoZmVhdHVyZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgT2JqZWN0LmFzc2lnbihmbGFncywgY29uZmlndXJhYmxlRmVhdHVyZUZsYWdzKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZsYWdzO1xuICAgIH1cblxuICAgIGFzeW5jIGdldFByZXZpZXdTaGlwcGVkRmVhdHVyZXMoKSB7XG4gICAgICAgIGNvbnN0IEVuZ2luZU1vZHVsZXNDb25maWcgPSBURU1QX0VOR0lORV9DT05GSUc7XG4gICAgICAgIGNvbnN0IGVuZ2luZU1vZHVsZXMgPSBFbmdpbmVNb2R1bGVzQ29uZmlnLmNvbmZpZ3NbRW5naW5lTW9kdWxlc0NvbmZpZy5nbG9iYWxDb25maWdLZXldLmluY2x1ZGVNb2R1bGVzO1xuICAgICAgICByZXR1cm4gZW5naW5lTW9kdWxlcyB8fCBbXTtcbiAgICB9XG5cbiAgICBleHRyYWN0TWFjcm9zKGV4cHJlc3Npb246IHN0cmluZyk6IHN0cmluZ1tdIHtcbiAgICAgICAgcmV0dXJuIGV4cHJlc3Npb24uc3BsaXQoJ3x8JykubWFwKG1hdGNoID0+IG1hdGNoLnRyaW0oKS5zdWJzdHJpbmcoMSkpO1xuICAgIH1cbn0iXX0=