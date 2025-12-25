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
exports.BuildTask = void 0;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const asset_1 = require("./manager/asset");
const build_result_1 = require("./manager/build-result");
const build_result_2 = require("./manager/build-result");
const task_config_1 = require("./task-config");
const stage_task_manager_1 = require("./stage-task-manager");
const sub_process_manager_1 = require("../worker-pools/sub-process-manager");
const bundle_1 = require("./asset-handler/bundle");
const cc_1 = require("cc");
const task_base_1 = require("./manager/task-base");
const utils_1 = require("../../share/utils");
const build_template_1 = require("./manager/build-template");
const console_1 = require("../../../base/console");
const assets_1 = require("../../../assets");
const utils_2 = __importDefault(require("../../../base/utils"));
const plugin_1 = require("../../manager/plugin");
const i18n_1 = __importDefault(require("../../../base/i18n"));
const common_options_validator_1 = require("../../share/common-options-validator");
const buildUtils = __importStar(require("./utils"));
const utils_3 = __importDefault(require("../../../base/utils"));
class BuildTask extends task_base_1.BuildTaskBase {
    cache;
    result;
    buildTemplate;
    // 对外部插件提供的构建结果
    buildResult;
    options;
    hooksInfo;
    taskManager;
    // 构建主流程任务权重，随着其他阶段性任务的加入可能会有变化
    mainTaskWeight = 1;
    // 是否为命令行构建
    static isCommandBuild = false;
    currentStageTask;
    bundleManager;
    hookMap = {
        onBeforeBuild: 'onBeforeBuild',
        onBeforeInit: 'onBeforeInit',
        onAfterInit: 'onAfterInit',
        onBeforeBuildAssets: 'onBeforeBuildAssets',
        onAfterBuildAssets: 'onAfterBuildAssets',
        onBeforeCompressSettings: 'onBeforeCompressSettings',
        onAfterCompressSettings: 'onAfterCompressSettings',
        onAfterBuild: 'onAfterBuild',
        onBeforeCopyBuildTemplate: 'onBeforeCopyBuildTemplate',
        onAfterCopyBuildTemplate: 'onAfterCopyBuildTemplate',
        onError: 'onError',
    };
    // 执行整个构建流程的顺序流程
    pipeline = [];
    /**
     * 构建任务的结果缓存，只允许接口访问
     */
    taskResMap = {};
    static utils = {
        isInstallNodeJs: buildUtils.isInstallNodeJs,
        relativeUrl: buildUtils.relativeUrl,
        transformCode: buildUtils.transformCode,
        resolveToRaw: utils_3.default.Path.resolveToRaw,
    };
    get utils() {
        return BuildTask.utils;
    }
    constructor(id, options) {
        super(id, 'build');
        this.taskManager = new task_config_1.TaskManager();
        this.taskManager.activeTask('dataTasks');
        this.taskManager.activeTask('settingTasks');
        this.taskManager.activeTask('buildTasks');
        this.taskManager.activeTask('md5Tasks');
        this.taskManager.activeTask('postprocessTasks');
        this.hooksInfo = plugin_1.pluginManager.getHooksInfo(options.platform);
        // TODO 补全 options 为 IInternalBuildOptions
        this.options = options;
        this.cache = new asset_1.BuilderAssetCache(this);
        this.result = new build_result_1.InternalBuildResult(this, !!options.preview);
        if (options.preview || options.buildMode === 'bundle') {
            return;
        }
        this.result.addListener('updateProcess', (message) => {
            this.updateProcess(message);
        });
        this.taskManager.activeTask('buildTasks');
        this.options.md5Cache && (this.taskManager.activeTask('md5Tasks'));
        this.taskManager.activeTask('postprocessTasks');
        this.buildResult = new build_result_2.BuildResult(this);
        if (this.options.nextStages) {
            // 当存在阶段性任务时，构建主流程的权重降级
            this.mainTaskWeight = 1 / (this.options.nextStages.length + 1);
        }
        this.hookWeight = this.mainTaskWeight * this.taskManager.taskWeight;
        this.buildTemplate = new build_template_1.BuildTemplate(this.options.platform, this.options.taskName, plugin_1.pluginManager.getBuildTemplateConfig(this.options.platform));
        // TODO
        // this.pipeline = [
        //     this.hookMap.onBeforeBuild,
        //     this.lockAssetDB,
        //     this.hookMap.onBeforeInit,
        //     this.init,
        //     this.hookMap.onAfterInit,
        //     this.initBundleManager,
        //     this.dataTasks,
        //     this.buildTasks,
        //     this.hookMap.onAfterBuildAssets,
        //     this.md5Tasks,
        //     this.settingTasks,
        //     this.hookMap.onBeforeCompressSettings,
        //     this.postprocessTasks,
        //     this.hookMap.onAfterCompressSettings,
        //     this.hookMap.onAfterBuild,
        // ];
    }
    get stage() {
        if (!this.currentStageTask) {
            return 'build';
        }
        return this.currentStageTask.name;
    }
    /**
     * 获取某个任务结果
     * @param name
     */
    getTaskResult(name) {
        return this.taskResMap[name];
    }
    /**
     * 开始整理构建需要的参数
     */
    async init() {
        // TODO 所有类似的新流程，都应该走统一的 runBuildTask 处理，否则可能无法中断
        if (this.error) {
            return;
        }
        console.debug('Query all assets info in project');
        await this.initOptions();
        // 清空所有资源缓存
        cc.assetManager.releaseAll();
        await this.cache.init();
    }
    /**
     * 执行具体的构建任务
     */
    async run() {
        const { dir } = this.result.paths;
        if (!dir) {
            console.error('No output path can be built.');
            return false;
        }
        if (this.options.buildMode === 'bundle') {
            await this.buildBundleOnly();
            return true;
        }
        await (0, fs_extra_1.ensureDir)(this.result.paths.dir);
        // 允许插件在 onBeforeBuild 内修改 useCache
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onBeforeBuild);
        if (!this.options.useCache) {
            // 固定清理工程的时机，请勿改动以免造成不必要的插件兼容问题
            (0, fs_extra_1.emptyDirSync)(this.result.paths.dir);
        }
        await this.lockAssetDB();
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onBeforeInit);
        await this.init();
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onAfterInit);
        await this.initBundleManager();
        await this.bundleManager.runPluginTask(this.bundleManager.hookMap.onBeforeBundleDataTask);
        // 开始执行预制任务
        await this.runBuildTask(task_config_1.TaskManager.getBuildTask('dataTasks'), this.taskManager.taskWeight);
        await this.bundleManager.runPluginTask(this.bundleManager.hookMap.onAfterBundleDataTask);
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onBeforeBuildAssets);
        await this.bundleManager.runPluginTask(this.bundleManager.hookMap.onBeforeBundleBuildTask);
        // 开始执行构建任务
        await this.runBuildTask(task_config_1.TaskManager.getBuildTask('buildTasks'), this.taskManager.taskWeight);
        await this.bundleManager.runPluginTask(this.bundleManager.hookMap.onAfterBundleBuildTask);
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onAfterBuildAssets);
        await this.runBuildTask(task_config_1.TaskManager.getBuildTask('settingTasks'), this.taskManager.taskWeight);
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onBeforeCompressSettings);
        await this.runBuildTask(task_config_1.TaskManager.getBuildTask('postprocessTasks'), this.taskManager.taskWeight);
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onAfterCompressSettings);
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onBeforeCopyBuildTemplate);
        // 拷贝自定义模板
        await this.buildTemplate.copyTo(this.result.paths.output);
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onAfterCopyBuildTemplate);
        // MD5 处理
        this.options.md5Cache && (await this.runBuildTask(task_config_1.TaskManager.getBuildTask('md5Tasks'), this.taskManager.taskWeight));
        // 构建进程结束之前
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onAfterBuild);
        await this.postBuild();
        this.options.nextStages && (await this.handleBuildStageTask(this.options.nextStages));
        return true;
    }
    /**
     * 仅构建 Bundle 流程
     */
    async buildBundleOnly() {
        const settingTasks = this.taskManager.activeCustomTask('settingTasks', [
            'setting-task/cache',
            'setting-task/asset',
            'setting-task/script',
        ]);
        await this.lockAssetDB();
        // 走构建任务的仅 Bundle 构建模式也需要执行 init 前后钩子，因为此时需要保障包完整
        // 不执行一些选项的修改可能没有同步到
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onBeforeInit);
        await this.init();
        await this.runPluginTask(task_config_1.TaskManager.pluginTasks.onAfterInit);
        this.bundleManager = await bundle_1.BundleManager.create(this.options, this);
        this.bundleManager.options.dest = this.result.paths.assets;
        this.bundleManager.destDir = this.result.paths.assets;
        this.bundleManager.updateProcess = (message, progress) => {
            this.updateProcess(message, progress - this.bundleManager.progress);
        };
        await this.bundleManager.run();
        await this.runBuildTask(settingTasks, this.taskManager.taskWeight);
        const bundles = this.bundleManager.bundles.filter((bundle) => bundle.output).sort((a, b) => a.name.localeCompare(b.name));
        if (this.options.md5Cache) {
            for (const bundle of bundles) {
                this.result.settings.assets.bundleVers[bundle.name] = bundle.version;
            }
        }
        // 生成 settings.json
        const content = JSON.stringify(this.result.settings, null, this.options.debug ? 4 : 0);
        (0, fs_extra_1.outputFileSync)(this.result.paths.settings, content, 'utf8');
        await this.unLockAssetDB();
    }
    async postBuild() {
        this.unLockAssetDB();
        if (this.options.generateCompileConfig) {
            // 保存当前的 options 到实际包内，作为后续编译参数也为将来制作仅构建引擎等等处理做备份
            (0, fs_extra_1.outputJSONSync)(this.result.paths.compileConfig, this.result.compileOptions || this.options);
        }
        // 统计流程放在最后，避免出错时干扰其他流程
        // 追踪构建时长，统计构建错误，发送统计消息
        const totalTime = await console_1.newConsole.trackTimeEnd('builder:build-project-total', { output: true });
        console.debug(`build task(${this.options.taskName}) in ${totalTime}!`);
    }
    async handleBuildStageTask(stages) {
        const stageWeight = 1 - this.mainTaskWeight;
        for (const taskName of stages) {
            const stageConfig = plugin_1.pluginManager.getBuildStageWithHookTasks(this.options.platform, taskName);
            if (!stageConfig) {
                this.updateProcess(`No stage task: ${taskName} in platform ${this.options.platform}, please check your build options`, stageWeight);
                continue;
            }
            // HACK 目前原生平台钩子函数修改了 result.paths.dir 因而构建路径需要自行重新拼接
            const root = (0, utils_1.getBuildPath)(this.options);
            const buildStageTask = new stage_task_manager_1.BuildStageTask(this.id, {
                ...stageConfig,
                hooksInfo: this.hooksInfo,
                root,
                buildTaskOptions: this.options,
            });
            this.currentStageTask = buildStageTask;
            buildStageTask.on('update', (message, increment) => {
                this.updateProcess(message, increment * stageWeight);
            });
            await buildStageTask.run();
            if (this.error) {
                await this.onError(this.error);
                return;
            }
            else if (buildStageTask.error) {
                this.error = buildStageTask.error;
                return;
            }
        }
    }
    async initBundleManager() {
        // TODO 所有类似的新流程，都应该走统一的 runBuildTask 处理，否则可能无法中断
        if (this.error) {
            await this.onError(this.error);
            return;
        }
        this.bundleManager = await bundle_1.BundleManager.create(this.options, this);
        this.bundleManager.options.dest = this.result.paths.assets;
        this.bundleManager.destDir = this.result.paths.assets;
        if (this.options.preview) {
            await this.bundleManager.initOptions();
        }
        else {
            this.bundleManager.updateProcess = (message, progress) => {
                this.updateProcess(message, progress - this.bundleManager.progress);
            };
        }
        await this.bundleManager.runPluginTask(this.bundleManager.hookMap.onBeforeBundleInit);
        await this.bundleManager.initBundle();
        await this.bundleManager.runPluginTask(this.bundleManager.hookMap.onAfterBundleInit);
    }
    break(reason) {
        sub_process_manager_1.workerManager.killRunningChilds();
        this.unLockAssetDB();
        this.bundleManager && this.bundleManager.break(reason);
        if (this.currentStageTask) {
            // 这里不需要等待，break 触发一下即可，后续有抛异常会被正常捕获
            this.currentStageTask.break(reason);
        }
        this.onError(new Error(`Build task ${this.options.taskName || this.options.outputName} is break!`), false);
    }
    async lockAssetDB() {
        // TODO 所有类似的新流程，都应该走统一的 runBuildTask 处理，否则可能无法中断
        this.updateProcess('Start lock asset db...');
        await assets_1.assetDBManager.pause('build');
    }
    unLockAssetDB() {
        assets_1.assetDBManager.resume();
    }
    /**
     * 获取预览 settings 信息
     */
    async getPreviewSettings() {
        await this.init();
        this.result.settings.engine.engineModules = this.options.includeModules;
        await this.initBundleManager();
        // 开始执行预制任务
        await this.runBuildTask(task_config_1.TaskManager.getBuildTask('dataTasks'), this.taskManager.taskWeight);
        await this.runBuildTask(task_config_1.TaskManager.getBuildTask('settingTasks'), this.taskManager.taskWeight);
        return this.result.settings;
    }
    async initOptions() {
        this.options.platformType = plugin_1.pluginManager.platformConfig[this.options.platform].platformType;
        const defaultMd5CacheOptions = {
            excludes: [],
            includes: [],
            replaceOnly: [],
            handleTemplateMd5Link: false,
        };
        this.options.md5CacheOptions = Object.assign(defaultMd5CacheOptions, this.options.md5CacheOptions || {});
        await (0, common_options_validator_1.checkProjectSetting)(this.options);
        // TODO 支持传参直接传递 resolution
        this.options.resolution = {
            width: this.options.designResolution.width,
            height: this.options.designResolution.height,
            policy: cc_1.ResolutionPolicy.SHOW_ALL,
        };
        const resolution = this.options.resolution;
        if (this.options.designResolution.fitHeight) {
            if (this.options.designResolution.fitWidth) {
                resolution.policy = cc_1.ResolutionPolicy.SHOW_ALL;
            }
            else {
                resolution.policy = cc_1.ResolutionPolicy.FIXED_HEIGHT;
            }
        }
        else {
            if (this.options.designResolution.fitWidth) {
                resolution.policy = cc_1.ResolutionPolicy.FIXED_WIDTH;
            }
            else {
                resolution.policy = cc_1.ResolutionPolicy.NO_BORDER;
            }
        }
        // 处理自定义管线的相关逻辑，项目设置交互已处理过的主要是为了场景环境，构建需要再次确认，避免模块有出入
        const CUSTOM_PIPELINE_NAME = this.options.macroConfig.CUSTOM_PIPELINE_NAME;
        if (this.options.customPipeline) {
            const legacyPipelineIndex = this.options.includeModules.findIndex((module) => module === 'legacy-pipeline');
            if (legacyPipelineIndex !== -1) {
                this.options.includeModules.splice(legacyPipelineIndex, 1);
            }
            !this.options.includeModules.includes('custom-pipeline') && this.options.includeModules.push('custom-pipeline');
            // 使用了内置管线的情况下, 添加 custom-pipeline-builtin-scripts 模块方能打包对应的脚本
            if (CUSTOM_PIPELINE_NAME === 'Builtin' || !CUSTOM_PIPELINE_NAME) {
                this.options.includeModules.push('custom-pipeline-builtin-scripts');
            }
        }
        else {
            const customPipelineIndex = this.options.includeModules.findIndex((module) => module === 'custom-pipeline');
            if (customPipelineIndex !== -1) {
                this.options.includeModules.splice(customPipelineIndex, 1);
            }
            !this.options.includeModules.includes('legacy-pipeline') && this.options.includeModules.push('legacy-pipeline');
        }
        if (this.options.preview) {
            return;
        }
        this.options.appTemplateData = {
            debugMode: this.options.debug,
            renderMode: false, // !!options.renderMode,
            showFPS: this.options.debug,
            resolution,
            md5Cache: this.options.md5Cache,
            cocosTemplate: '',
        };
        this.options.buildEngineParam = {
            entry: this.options.engineInfo.typescript.path,
            debug: this.options.debug,
            mangleProperties: this.options.mangleProperties,
            inlineEnum: this.options.inlineEnum,
            sourceMaps: this.options.sourceMaps,
            includeModules: this.options.includeModules,
            engineVersion: this.options.engineInfo.version,
            // 参与影响引擎复用规则的参数 key
            md5Map: [],
            engineName: 'cocos-js',
            output: (0, path_1.join)(this.result.paths.dir, 'cocos-js'),
            platformType: this.options.platformType,
            useCache: this.options.useCacheConfig?.engine === false ? false : true,
            nativeCodeBundleMode: this.options.nativeCodeBundleMode,
            wasmCompressionMode: this.options.wasmCompressionMode,
        };
        this.options.buildScriptParam = {
            experimentalEraseModules: this.options.experimentalEraseModules,
            outputName: 'project',
            flags: {
                DEBUG: !!this.options.debug,
                ...this.options.flags,
            },
            polyfills: this.options.polyfills,
            hotModuleReload: false,
            platform: this.options.platformType,
            commonDir: '',
            bundleCommonChunk: this.options.bundleCommonChunk ?? false,
            targets: this.options.buildScriptTargets,
        };
        if (this.options.polyfills) {
            this.options.polyfills.targets = this.options.buildScriptTargets;
        }
        else {
            this.options.polyfills = {
                targets: this.options.buildScriptTargets,
            };
        }
        this.options.assetSerializeOptions = {
            'cc.EffectAsset': {
                glsl1: this.options.includeModules.includes('gfx-webgl'),
                glsl3: this.options.includeModules.includes('gfx-webgl2'),
                glsl4: false,
            },
        };
        this.buildExitRes.dest = this.result.paths.dir;
    }
    /**
     * 执行某个任务列表
     * @param buildTasks 任务列表数组
     * @param weight 全部任务列表所占权重
     * @param args 需要传递给任务的其他参数
     */
    async runBuildTask(buildTasks, weight, ...args) {
        weight = this.mainTaskWeight * weight / buildTasks.length;
        // 开始执行预制任务
        for (let i = 0; i < buildTasks.length; i++) {
            if (this.error) {
                this.onError(this.error);
                return;
            }
            const task = buildTasks[i];
            const taskTitle = await transTitle(task.title);
            const trickTimeLabel = `// ---- build task ${taskTitle} ----`;
            console_1.newConsole.trackTimeStart(trickTimeLabel);
            this.updateProcess(taskTitle + ' start');
            console.debug(trickTimeLabel);
            console_1.newConsole.trackMemoryStart(taskTitle);
            try {
                const result = await task.handle.call(this, this.options, this.result, this.cache, ...args);
                // @ts-ignore
                task.name && result && (this.taskResMap[task.name] = result);
                const time = await console_1.newConsole.trackTimeEnd(trickTimeLabel, { output: true });
                this.updateProcess(`run build task ${taskTitle} success in ${(0, utils_1.formatMSTime)(time)}√`, weight, 'log');
            }
            catch (error) {
                console_1.newConsole.trackMemoryEnd(taskTitle);
                this.updateProcess(`run build task ${taskTitle} failed!`, weight, 'error');
                await this.onError(error, true);
                return;
            }
            console_1.newConsole.trackMemoryEnd(taskTitle);
        }
    }
    async handleHook(func, internal, ...args) {
        if (internal) {
            await func.call(this, this.options, this.result, this.cache, ...args);
        }
        else {
            await func(this.result.rawOptions, this.buildResult, ...args);
        }
    }
    onError(error, throwError = true) {
        this.error = error;
        this.bundleManager && (this.bundleManager.error = error);
        if (throwError) {
            throw error;
        }
    }
    async runErrorHook() {
        try {
            const funcName = 'onError';
            for (const pkgName of this.hooksInfo.pkgNameOrder) {
                const info = this.hooksInfo.infos[pkgName];
                let hooks;
                const timeLabel = `${pkgName}:(${funcName})`;
                try {
                    hooks = utils_2.default.File.requireFile(info.path);
                    if (hooks[funcName]) {
                        this.updateProcess(`${timeLabel} start...`);
                        console.debug(`// ---- ${pkgName}:(${funcName}) ----`);
                        console_1.newConsole.trackMemoryStart(timeLabel);
                        if (info.internal) {
                            await hooks[funcName].call(this, this.options, this.result, this.cache);
                        }
                        else {
                            // @ts-ignore
                            await hooks[funcName](this.result.rawOptions, this.buildResult);
                        }
                        console_1.newConsole.trackMemoryEnd(timeLabel);
                        console.debug(`// ---- ${pkgName}:(${funcName}) success ----`);
                        this.updateProcess(`${pkgName}:(${funcName})`);
                    }
                }
                catch (error) {
                    console_1.newConsole.trackMemoryEnd(timeLabel);
                    // @ts-ignore
                    console.error((new BuildError(`Run build plugin ${pkgName}:(${funcName}) failed!`)).stack);
                }
            }
            await this.postBuild();
        }
        catch (error) {
            console.debug(error);
        }
    }
}
exports.BuildTask = BuildTask;
/**
 * 翻译 title
 * @param title 原始 title 或者带有 i18n 开头的 title
 */
function transTitle(title) {
    if (typeof title !== 'string') {
        return '';
    }
    if (title.startsWith('i18n:')) {
        title = title.replace('i18n:', '');
        const res = i18n_1.default.t(title);
        if (res === title) {
            console.debug(`${title} is not defined in i18n`);
        }
        return res || title;
    }
    return title;
}
class BuildError {
    message;
    constructor(msg) {
        Error.captureStackTrace(this, BuildError);
        this.message = msg;
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBRWIsdUNBQW1GO0FBQ25GLCtCQUE0QjtBQUM1QiwyQ0FBb0Q7QUFDcEQseURBQTZEO0FBQzdELHlEQUFxRDtBQUNyRCwrQ0FBNEM7QUFDNUMsNkRBQXNEO0FBQ3RELDZFQUFvRTtBQUNwRSxtREFBdUQ7QUFDdkQsMkJBQXNDO0FBQ3RDLG1EQUFvRDtBQUNwRCw2Q0FBK0Q7QUFDL0QsNkRBQXlEO0FBQ3pELG1EQUFtRDtBQUduRCw0Q0FBaUQ7QUFDakQsZ0VBQXdDO0FBQ3hDLGlEQUFxRDtBQUNyRCw4REFBc0M7QUFDdEMsbUZBQTJFO0FBRTNFLG9EQUFzQztBQUN0QyxnRUFBd0M7QUFFeEMsTUFBYSxTQUFVLFNBQVEseUJBQWE7SUFDakMsS0FBSyxDQUFvQjtJQUV6QixNQUFNLENBQXNCO0lBQzVCLGFBQWEsQ0FBaUI7SUFFckMsZUFBZTtJQUNSLFdBQVcsQ0FBZTtJQUUxQixPQUFPLENBQXdCO0lBRS9CLFNBQVMsQ0FBa0I7SUFFM0IsV0FBVyxDQUFjO0lBRWhDLCtCQUErQjtJQUN2QixjQUFjLEdBQUcsQ0FBQyxDQUFDO0lBRTNCLFdBQVc7SUFDWCxNQUFNLENBQUMsY0FBYyxHQUFHLEtBQUssQ0FBQztJQUV0QixnQkFBZ0IsQ0FBa0I7SUFFbkMsYUFBYSxDQUFpQjtJQUU5QixPQUFPLEdBQTZDO1FBQ3ZELGFBQWEsRUFBRSxlQUFlO1FBQzlCLFlBQVksRUFBRSxjQUFjO1FBQzVCLFdBQVcsRUFBRSxhQUFhO1FBQzFCLG1CQUFtQixFQUFFLHFCQUFxQjtRQUMxQyxrQkFBa0IsRUFBRSxvQkFBb0I7UUFDeEMsd0JBQXdCLEVBQUUsMEJBQTBCO1FBQ3BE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SyxRQUFRLEVBQUUsQ0FBQztRQUM1QixPQUFPLEVBQUUsQ0FBQztJQUNkLENBQUM7SUFDRCxJQUFJLEtBQUssQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztRQUM1QixLQUFLLEdBQUcsS0FBSyxDQUFDLE9BQU8sQ0FBQyxPQUFPLEVBQUUsRUFBRSxDQUFDLENBQUM7UUFDbkMsTUFBTSxHQUFHLEdBQUcsY0FBSSxDQUFDLENBQUMsQ0FBQyxLQUFpQixDQUFDLENBQUM7UUFDdEMsSUFBSSxHQUFHLEtBQUssS0FBSyxFQUFFLENBQUM7WUFDaEIsT0FBTyxDQUFDLEtBQUssQ0FBQyxHQUFHLEtBQUsseUJBQXlCLENBQUMsQ0FBQztRQUNyRCxDQUFDO1FBQ0QsT0FBTyxHQUFHLElBQUksS0FBSyxDQUFDO0lBQ3hCLENBQUM7SUFDRCxPQUFPLEtBQUssQ0FBQztBQUNqQixDQUFDO0FBRUQsTUFBTSxVQUFVO0lBQ1osT0FBTyxDQUFTO0lBQ2hCLFlBQVksR0FBVztRQUNuQixLQUFLLENBQUMsaUJBQWlCLENBQUMsSUFBSSxFQUFFLFVBQVUsQ0FBQyxDQUFDO1FBQzFDLElBQUksQ0FBQyxPQUFPLEdBQUcsR0FBRyxDQUFDO0lBQ3ZCLENBQUM7Q0FDSiIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IHsgZW1wdHlEaXJTeW5jLCBlbnN1cmVEaXIsIG91dHB1dEZpbGVTeW5jLCBvdXRwdXRKU09OU3luYyB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IEJ1aWxkZXJBc3NldENhY2hlIH0gZnJvbSAnLi9tYW5hZ2VyL2Fzc2V0JztcbmltcG9ydCB7IEludGVybmFsQnVpbGRSZXN1bHQgfSBmcm9tICcuL21hbmFnZXIvYnVpbGQtcmVzdWx0JztcbmltcG9ydCB7IEJ1aWxkUmVzdWx0IH0gZnJvbSAnLi9tYW5hZ2VyL2J1aWxkLXJlc3VsdCc7XG5pbXBvcnQgeyBUYXNrTWFuYWdlciB9IGZyb20gJy4vdGFzay1jb25maWcnO1xuaW1wb3J0IHsgQnVpbGRTdGFnZVRhc2sgfSBmcm9tICcuL3N0YWdlLXRhc2stbWFuYWdlcic7XG5pbXBvcnQgeyB3b3JrZXJNYW5hZ2VyIH0gZnJvbSAnLi4vd29ya2VyLXBvb2xzL3N1Yi1wcm9jZXNzLW1hbmFnZXInO1xuaW1wb3J0IHsgQnVuZGxlTWFuYWdlciB9IGZyb20gJy4vYXNzZXQtaGFuZGxlci9idW5kbGUnO1xuaW1wb3J0IHsgUmVzb2x1dGlvblBvbGljeSB9IGZyb20gJ2NjJztcbmltcG9ydCB7IEJ1aWxkVGFza0Jhc2UgfSBmcm9tICcuL21hbmFnZXIvdGFzay1iYXNlJztcbmltcG9ydCB7IGZvcm1hdE1TVGltZSwgZ2V0QnVpbGRQYXRoIH0gZnJvbSAnLi4vLi4vc2hhcmUvdXRpbHMnO1xuaW1wb3J0IHsgQnVpbGRUZW1wbGF0ZSB9IGZyb20gJy4vbWFuYWdlci9idWlsZC10ZW1wbGF0ZSc7XG5pbXBvcnQgeyBuZXdDb25zb2xlIH0gZnJvbSAnLi4vLi4vLi4vYmFzZS9jb25zb2xlJztcbmltcG9ydCB7IElUYXNrUmVzdWx0TWFwIH0gZnJvbSAnLi4vLi4vQHR5cGVzL2J1aWxkZXInO1xuaW1wb3J0IHsgSUJ1aWxkZXIsIElJbnRlcm5hbEJ1aWxkT3B0aW9ucywgSUJ1aWxkSG9va3NJbmZvLCBJQnVpbGRUYXNrLCBJUGx1Z2luSG9va05hbWUsIElCdWlsZE9wdGlvbkJhc2UsIElCdWlsZFJlc3VsdERhdGEsIElCdWlsZFV0aWxzIH0gZnJvbSAnLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBhc3NldERCTWFuYWdlciB9IGZyb20gJy4uLy4uLy4uL2Fzc2V0cyc7XG5pbXBvcnQgVXRpbHMgZnJvbSAnLi4vLi4vLi4vYmFzZS91dGlscyc7XG5pbXBvcnQgeyBwbHVnaW5NYW5hZ2VyIH0gZnJvbSAnLi4vLi4vbWFuYWdlci9wbHVnaW4nO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vLi4vYmFzZS9pMThuJztcbmltcG9ydCB7IGNoZWNrUHJvamVjdFNldHRpbmcgfSBmcm9tICcuLi8uLi9zaGFyZS9jb21tb24tb3B0aW9ucy12YWxpZGF0b3InO1xuaW1wb3J0IHsgSTE4bktleXMgfSBmcm9tICcuLi8uLi8uLi8uLi9pMThuL3R5cGVzL2dlbmVyYXRlZCc7XG5pbXBvcnQgKiBhcyBidWlsZFV0aWxzIGZyb20gJy4vdXRpbHMnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuXG5leHBvcnQgY2xhc3MgQnVpbGRUYXNrIGV4dGVuZHMgQnVpbGRUYXNrQmFzZSBpbXBsZW1lbnRzIElCdWlsZGVyIHtcbiAgICBwdWJsaWMgY2FjaGU6IEJ1aWxkZXJBc3NldENhY2hlO1xuXG4gICAgcHVibGljIHJlc3VsdDogSW50ZXJuYWxCdWlsZFJlc3VsdDtcbiAgICBwdWJsaWMgYnVpbGRUZW1wbGF0ZSE6IEJ1aWxkVGVtcGxhdGU7XG5cbiAgICAvLyDlr7nlpJbpg6jmj5Lku7bmj5DkvpvnmoTmnoTlu7rnu5PmnpxcbiAgICBwdWJsaWMgYnVpbGRSZXN1bHQ/OiBCdWlsZFJlc3VsdDtcblxuICAgIHB1YmxpYyBvcHRpb25zOiBJSW50ZXJuYWxCdWlsZE9wdGlvbnM7XG5cbiAgICBwdWJsaWMgaG9va3NJbmZvOiBJQnVpbGRIb29rc0luZm87XG5cbiAgICBwdWJsaWMgdGFza01hbmFnZXI6IFRhc2tNYW5hZ2VyO1xuXG4gICAgLy8g5p6E5bu65Li75rWB56iL5Lu75Yqh5p2D6YeN77yM6ZqP552A5YW25LuW6Zi25q615oCn5Lu75Yqh55qE5Yqg5YWl5Y+v6IO95Lya5pyJ5Y+Y5YyWXG4gICAgcHJpdmF0ZSBtYWluVGFza1dlaWdodCA9IDE7XG5cbiAgICAvLyDmmK/lkKbkuLrlkb3ku6TooYzmnoTlu7pcbiAgICBzdGF0aWMgaXNDb21tYW5kQnVpbGQgPSBmYWxzZTtcblxuICAgIHByaXZhdGUgY3VycmVudFN0YWdlVGFzaz86IEJ1aWxkU3RhZ2VUYXNrO1xuXG4gICAgcHVibGljIGJ1bmRsZU1hbmFnZXIhOiBCdW5kbGVNYW5hZ2VyO1xuXG4gICAgcHVibGljIGhvb2tNYXA6IFJlY29yZDxJUGx1Z2luSG9va05hbWUsIElQbHVnaW5Ib29rTmFtZT4gPSB7XG4gICAgICAgIG9uQmVmb3JlQnVpbGQ6ICdvbkJlZm9yZUJ1aWxkJyxcbiAgICAgICAgb25CZWZvcmVJbml0OiAnb25CZWZvcmVJbml0JyxcbiAgICAgICAgb25BZnRlckluaXQ6ICdvbkFmdGVySW5pdCcsXG4gICAgICAgIG9uQmVmb3JlQnVpbGRBc3NldHM6ICdvbkJlZm9yZUJ1aWxkQXNzZXRzJyxcbiAgICAgICAgb25BZnRlckJ1aWxkQXNzZXRzOiAnb25BZnRlckJ1aWxkQXNzZXRzJyxcbiAgICAgICAgb25CZWZvcmVDb21wcmVzc1NldHRpbmdzOiAnb25CZWZvcmVDb21wcmVzc1NldHRpbmdzJyxcbiAgICAgICAgb25BZnRlckNvbXByZXNzU2V0dGluZ3M6ICdvbkFmdGVyQ29tcHJlc3NTZXR0aW5ncycsXG4gICAgICAgIG9uQWZ0ZXJCdWlsZDogJ29uQWZ0ZXJCdWlsZCcsXG4gICAgICAgIG9uQmVmb3JlQ29weUJ1aWxkVGVtcGxhdGU6ICdvbkJlZm9yZUNvcHlCdWlsZFRlbXBsYXRlJyxcbiAgICAgICAgb25BZnRlckNvcHlCdWlsZFRlbXBsYXRlOiAnb25BZnRlckNvcHlCdWlsZFRlbXBsYXRlJyxcbiAgICAgICAgb25FcnJvcjogJ29uRXJyb3InLFxuICAgIH07XG5cbiAgICAvLyDmiafooYzmlbTkuKrmnoTlu7rmtYHnqIvnmoTpobrluo/mtYHnqItcbiAgICBwdWJsaWMgcGlwZWxpbmU6IChzdHJpbmcgfCBGdW5jdGlvbiB8IElCdWlsZFRhc2tbXSlbXSA9IFtdO1xuXG4gICAgLyoqXG4gICAgICog5p6E5bu65Lu75Yqh55qE57uT5p6c57yT5a2Y77yM5Y+q5YWB6K645o6l5Y+j6K6/6ZeuXG4gICAgICovXG4gICAgcHJpdmF0ZSB0YXNrUmVzTWFwOiBJVGFza1Jlc3VsdE1hcCA9IHt9O1xuXG4gICAgc3RhdGljIHV0aWxzOiBJQnVpbGRVdGlscyA9IHtcbiAgICAgICAgaXNJbnN0YWxsTm9kZUpzOiBidWlsZFV0aWxzLmlzSW5zdGFsbE5vZGVKcyxcbiAgICAgICAgcmVsYXRpdmVVcmw6IGJ1aWxkVXRpbHMucmVsYXRpdmVVcmwsXG4gICAgICAgIHRyYW5zZm9ybUNvZGU6IGJ1aWxkVXRpbHMudHJhbnNmb3JtQ29kZSxcbiAgICAgICAgcmVzb2x2ZVRvUmF3OiB1dGlscy5QYXRoLnJlc29sdmVUb1JhdyxcbiAgICB9O1xuXG4gICAgZ2V0IHV0aWxzKCkge1xuICAgICAgICByZXR1cm4gQnVpbGRUYXNrLnV0aWxzO1xuICAgIH1cblxuICAgIGNvbnN0cnVjdG9yKGlkOiBzdHJpbmcsIG9wdGlvbnM6IElCdWlsZE9wdGlvbkJhc2UpIHtcbiAgICAgICAgc3VwZXIoaWQsICdidWlsZCcpO1xuICAgICAgICB0aGlzLnRhc2tNYW5hZ2VyID0gbmV3IFRhc2tNYW5hZ2VyKCk7XG4gICAgICAgIHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygnZGF0YVRhc2tzJyk7XG4gICAgICAgIHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygnc2V0dGluZ1Rhc2tzJyk7XG4gICAgICAgIHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygnYnVpbGRUYXNrcycpO1xuICAgICAgICB0aGlzLnRhc2tNYW5hZ2VyLmFjdGl2ZVRhc2soJ21kNVRhc2tzJyk7XG4gICAgICAgIHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygncG9zdHByb2Nlc3NUYXNrcycpO1xuICAgICAgICB0aGlzLmhvb2tzSW5mbyA9IHBsdWdpbk1hbmFnZXIuZ2V0SG9va3NJbmZvKG9wdGlvbnMucGxhdGZvcm0pO1xuICAgICAgICAvLyBUT0RPIOihpeWFqCBvcHRpb25zIOS4uiBJSW50ZXJuYWxCdWlsZE9wdGlvbnNcbiAgICAgICAgdGhpcy5vcHRpb25zID0gb3B0aW9ucyBhcyBJSW50ZXJuYWxCdWlsZE9wdGlvbnM7XG5cbiAgICAgICAgdGhpcy5jYWNoZSA9IG5ldyBCdWlsZGVyQXNzZXRDYWNoZSh0aGlzKTtcbiAgICAgICAgdGhpcy5yZXN1bHQgPSBuZXcgSW50ZXJuYWxCdWlsZFJlc3VsdCh0aGlzLCAhIW9wdGlvbnMucHJldmlldyk7XG5cbiAgICAgICAgaWYgKG9wdGlvbnMucHJldmlldyB8fCBvcHRpb25zLmJ1aWxkTW9kZSA9PT0gJ2J1bmRsZScpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlc3VsdC5hZGRMaXN0ZW5lcigndXBkYXRlUHJvY2VzcycsIChtZXNzYWdlOiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhtZXNzYWdlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygnYnVpbGRUYXNrcycpO1xuICAgICAgICB0aGlzLm9wdGlvbnMubWQ1Q2FjaGUgJiYgKHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygnbWQ1VGFza3MnKSk7XG4gICAgICAgIHRoaXMudGFza01hbmFnZXIuYWN0aXZlVGFzaygncG9zdHByb2Nlc3NUYXNrcycpO1xuICAgICAgICB0aGlzLmJ1aWxkUmVzdWx0ID0gbmV3IEJ1aWxkUmVzdWx0KHRoaXMpO1xuICAgICAgICBpZiAodGhpcy5vcHRpb25zLm5leHRTdGFnZXMpIHtcbiAgICAgICAgICAgIC8vIOW9k+WtmOWcqOmYtuauteaAp+S7u+WKoeaXtu+8jOaehOW7uuS4u+a1geeoi+eahOadg+mHjemZjee6p1xuICAgICAgICAgICAgdGhpcy5tYWluVGFza1dlaWdodCA9IDEgLyAodGhpcy5vcHRpb25zLm5leHRTdGFnZXMubGVuZ3RoICsgMSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5ob29rV2VpZ2h0ID0gdGhpcy5tYWluVGFza1dlaWdodCAqIHRoaXMudGFza01hbmFnZXIudGFza1dlaWdodDtcbiAgICAgICAgdGhpcy5idWlsZFRlbXBsYXRlID0gbmV3IEJ1aWxkVGVtcGxhdGUodGhpcy5vcHRpb25zLnBsYXRmb3JtLCB0aGlzLm9wdGlvbnMudGFza05hbWUsIHBsdWdpbk1hbmFnZXIuZ2V0QnVpbGRUZW1wbGF0ZUNvbmZpZyh0aGlzLm9wdGlvbnMucGxhdGZvcm0pKTtcblxuICAgICAgICAvLyBUT0RPXG4gICAgICAgIC8vIHRoaXMucGlwZWxpbmUgPSBbXG4gICAgICAgIC8vICAgICB0aGlzLmhvb2tNYXAub25CZWZvcmVCdWlsZCxcbiAgICAgICAgLy8gICAgIHRoaXMubG9ja0Fzc2V0REIsXG4gICAgICAgIC8vICAgICB0aGlzLmhvb2tNYXAub25CZWZvcmVJbml0LFxuICAgICAgICAvLyAgICAgdGhpcy5pbml0LFxuICAgICAgICAvLyAgICAgdGhpcy5ob29rTWFwLm9uQWZ0ZXJJbml0LFxuICAgICAgICAvLyAgICAgdGhpcy5pbml0QnVuZGxlTWFuYWdlcixcbiAgICAgICAgLy8gICAgIHRoaXMuZGF0YVRhc2tzLFxuICAgICAgICAvLyAgICAgdGhpcy5idWlsZFRhc2tzLFxuICAgICAgICAvLyAgICAgdGhpcy5ob29rTWFwLm9uQWZ0ZXJCdWlsZEFzc2V0cyxcbiAgICAgICAgLy8gICAgIHRoaXMubWQ1VGFza3MsXG4gICAgICAgIC8vICAgICB0aGlzLnNldHRpbmdUYXNrcyxcbiAgICAgICAgLy8gICAgIHRoaXMuaG9va01hcC5vbkJlZm9yZUNvbXByZXNzU2V0dGluZ3MsXG4gICAgICAgIC8vICAgICB0aGlzLnBvc3Rwcm9jZXNzVGFza3MsXG4gICAgICAgIC8vICAgICB0aGlzLmhvb2tNYXAub25BZnRlckNvbXByZXNzU2V0dGluZ3MsXG4gICAgICAgIC8vICAgICB0aGlzLmhvb2tNYXAub25BZnRlckJ1aWxkLFxuICAgICAgICAvLyBdO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXQgc3RhZ2UoKSB7XG4gICAgICAgIGlmICghdGhpcy5jdXJyZW50U3RhZ2VUYXNrKSB7XG4gICAgICAgICAgICByZXR1cm4gJ2J1aWxkJztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdGhpcy5jdXJyZW50U3RhZ2VUYXNrLm5hbWU7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W5p+Q5Liq5Lu75Yqh57uT5p6cXG4gICAgICogQHBhcmFtIG5hbWVcbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0VGFza1Jlc3VsdChuYW1lOiBrZXlvZiBJVGFza1Jlc3VsdE1hcCkge1xuICAgICAgICByZXR1cm4gdGhpcy50YXNrUmVzTWFwW25hbWVdO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOW8gOWni+aVtOeQhuaehOW7uumcgOimgeeahOWPguaVsFxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBpbml0KCkge1xuICAgICAgICAvLyBUT0RPIOaJgOacieexu+S8vOeahOaWsOa1geeoi++8jOmDveW6lOivpei1sOe7n+S4gOeahCBydW5CdWlsZFRhc2sg5aSE55CG77yM5ZCm5YiZ5Y+v6IO95peg5rOV5Lit5patXG4gICAgICAgIGlmICh0aGlzLmVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc29sZS5kZWJ1ZygnUXVlcnkgYWxsIGFzc2V0cyBpbmZvIGluIHByb2plY3QnKTtcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0T3B0aW9ucygpO1xuXG4gICAgICAgIC8vIOa4heepuuaJgOaciei1hOa6kOe8k+WtmFxuICAgICAgICBjYy5hc3NldE1hbmFnZXIucmVsZWFzZUFsbCgpO1xuICAgICAgICBhd2FpdCB0aGlzLmNhY2hlLmluaXQoKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmiafooYzlhbfkvZPnmoTmnoTlu7rku7vliqFcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgcnVuKCkge1xuICAgICAgICBjb25zdCB7IGRpciB9ID0gdGhpcy5yZXN1bHQucGF0aHM7XG4gICAgICAgIGlmICghZGlyKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdObyBvdXRwdXQgcGF0aCBjYW4gYmUgYnVpbHQuJyk7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAodGhpcy5vcHRpb25zLmJ1aWxkTW9kZSA9PT0gJ2J1bmRsZScpIHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuYnVpbGRCdW5kbGVPbmx5KCk7XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBhd2FpdCBlbnN1cmVEaXIodGhpcy5yZXN1bHQucGF0aHMuZGlyKTtcbiAgICAgICAgLy8g5YWB6K645o+S5Lu25ZyoIG9uQmVmb3JlQnVpbGQg5YaF5L+u5pS5IHVzZUNhY2hlXG4gICAgICAgIGF3YWl0IHRoaXMucnVuUGx1Z2luVGFzayhUYXNrTWFuYWdlci5wbHVnaW5UYXNrcy5vbkJlZm9yZUJ1aWxkKTtcbiAgICAgICAgaWYgKCF0aGlzLm9wdGlvbnMudXNlQ2FjaGUpIHtcbiAgICAgICAgICAgIC8vIOWbuuWumua4heeQhuW3peeoi+eahOaXtuacuu+8jOivt+WLv+aUueWKqOS7peWFjemAoOaIkOS4jeW/heimgeeahOaPkuS7tuWFvOWuuemXrumimFxuICAgICAgICAgICAgZW1wdHlEaXJTeW5jKHRoaXMucmVzdWx0LnBhdGhzLmRpcik7XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgdGhpcy5sb2NrQXNzZXREQigpO1xuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25CZWZvcmVJbml0KTtcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0KCk7XG4gICAgICAgIGF3YWl0IHRoaXMucnVuUGx1Z2luVGFzayhUYXNrTWFuYWdlci5wbHVnaW5UYXNrcy5vbkFmdGVySW5pdCk7XG5cbiAgICAgICAgYXdhaXQgdGhpcy5pbml0QnVuZGxlTWFuYWdlcigpO1xuXG4gICAgICAgIGF3YWl0IHRoaXMuYnVuZGxlTWFuYWdlci5ydW5QbHVnaW5UYXNrKHRoaXMuYnVuZGxlTWFuYWdlci5ob29rTWFwLm9uQmVmb3JlQnVuZGxlRGF0YVRhc2spO1xuICAgICAgICAvLyDlvIDlp4vmiafooYzpooTliLbku7vliqFcbiAgICAgICAgYXdhaXQgdGhpcy5ydW5CdWlsZFRhc2soVGFza01hbmFnZXIuZ2V0QnVpbGRUYXNrKCdkYXRhVGFza3MnKSwgdGhpcy50YXNrTWFuYWdlci50YXNrV2VpZ2h0KTtcbiAgICAgICAgYXdhaXQgdGhpcy5idW5kbGVNYW5hZ2VyLnJ1blBsdWdpblRhc2sodGhpcy5idW5kbGVNYW5hZ2VyLmhvb2tNYXAub25BZnRlckJ1bmRsZURhdGFUYXNrKTtcblxuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25CZWZvcmVCdWlsZEFzc2V0cyk7XG4gICAgICAgIGF3YWl0IHRoaXMuYnVuZGxlTWFuYWdlci5ydW5QbHVnaW5UYXNrKHRoaXMuYnVuZGxlTWFuYWdlci5ob29rTWFwLm9uQmVmb3JlQnVuZGxlQnVpbGRUYXNrKTtcbiAgICAgICAgLy8g5byA5aeL5omn6KGM5p6E5bu65Lu75YqhXG4gICAgICAgIGF3YWl0IHRoaXMucnVuQnVpbGRUYXNrKFRhc2tNYW5hZ2VyLmdldEJ1aWxkVGFzaygnYnVpbGRUYXNrcycpLCB0aGlzLnRhc2tNYW5hZ2VyLnRhc2tXZWlnaHQpO1xuICAgICAgICBhd2FpdCB0aGlzLmJ1bmRsZU1hbmFnZXIucnVuUGx1Z2luVGFzayh0aGlzLmJ1bmRsZU1hbmFnZXIuaG9va01hcC5vbkFmdGVyQnVuZGxlQnVpbGRUYXNrKTtcbiAgICAgICAgYXdhaXQgdGhpcy5ydW5QbHVnaW5UYXNrKFRhc2tNYW5hZ2VyLnBsdWdpblRhc2tzLm9uQWZ0ZXJCdWlsZEFzc2V0cyk7XG5cbiAgICAgICAgYXdhaXQgdGhpcy5ydW5CdWlsZFRhc2soVGFza01hbmFnZXIuZ2V0QnVpbGRUYXNrKCdzZXR0aW5nVGFza3MnKSwgdGhpcy50YXNrTWFuYWdlci50YXNrV2VpZ2h0KTtcbiAgICAgICAgYXdhaXQgdGhpcy5ydW5QbHVnaW5UYXNrKFRhc2tNYW5hZ2VyLnBsdWdpblRhc2tzLm9uQmVmb3JlQ29tcHJlc3NTZXR0aW5ncyk7XG4gICAgICAgIGF3YWl0IHRoaXMucnVuQnVpbGRUYXNrKFRhc2tNYW5hZ2VyLmdldEJ1aWxkVGFzaygncG9zdHByb2Nlc3NUYXNrcycpLCB0aGlzLnRhc2tNYW5hZ2VyLnRhc2tXZWlnaHQpO1xuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25BZnRlckNvbXByZXNzU2V0dGluZ3MpO1xuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25CZWZvcmVDb3B5QnVpbGRUZW1wbGF0ZSk7XG4gICAgICAgIC8vIOaLt+i0neiHquWumuS5ieaooeadv1xuICAgICAgICBhd2FpdCB0aGlzLmJ1aWxkVGVtcGxhdGUhLmNvcHlUbyh0aGlzLnJlc3VsdC5wYXRocy5vdXRwdXQpO1xuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25BZnRlckNvcHlCdWlsZFRlbXBsYXRlKTtcbiAgICAgICAgLy8gTUQ1IOWkhOeQhlxuICAgICAgICB0aGlzLm9wdGlvbnMubWQ1Q2FjaGUgJiYgKGF3YWl0IHRoaXMucnVuQnVpbGRUYXNrKFRhc2tNYW5hZ2VyLmdldEJ1aWxkVGFzaygnbWQ1VGFza3MnKSwgdGhpcy50YXNrTWFuYWdlci50YXNrV2VpZ2h0KSk7XG4gICAgICAgIC8vIOaehOW7uui/m+eoi+e7k+adn+S5i+WJjVxuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25BZnRlckJ1aWxkKTtcbiAgICAgICAgYXdhaXQgdGhpcy5wb3N0QnVpbGQoKTtcbiAgICAgICAgdGhpcy5vcHRpb25zLm5leHRTdGFnZXMgJiYgKGF3YWl0IHRoaXMuaGFuZGxlQnVpbGRTdGFnZVRhc2sodGhpcy5vcHRpb25zLm5leHRTdGFnZXMpKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5LuF5p6E5bu6IEJ1bmRsZSDmtYHnqItcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgYnVpbGRCdW5kbGVPbmx5KCkge1xuICAgICAgICBjb25zdCBzZXR0aW5nVGFza3MgPSB0aGlzLnRhc2tNYW5hZ2VyLmFjdGl2ZUN1c3RvbVRhc2soJ3NldHRpbmdUYXNrcycsIFtcbiAgICAgICAgICAgICdzZXR0aW5nLXRhc2svY2FjaGUnLFxuICAgICAgICAgICAgJ3NldHRpbmctdGFzay9hc3NldCcsXG4gICAgICAgICAgICAnc2V0dGluZy10YXNrL3NjcmlwdCcsXG4gICAgICAgIF0pO1xuICAgICAgICBhd2FpdCB0aGlzLmxvY2tBc3NldERCKCk7XG4gICAgICAgIC8vIOi1sOaehOW7uuS7u+WKoeeahOS7hSBCdW5kbGUg5p6E5bu65qih5byP5Lmf6ZyA6KaB5omn6KGMIGluaXQg5YmN5ZCO6ZKp5a2Q77yM5Zug5Li65q2k5pe26ZyA6KaB5L+d6Zqc5YyF5a6M5pW0XG4gICAgICAgIC8vIOS4jeaJp+ihjOS4gOS6m+mAiemhueeahOS/ruaUueWPr+iDveayoeacieWQjOatpeWIsFxuICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2soVGFza01hbmFnZXIucGx1Z2luVGFza3Mub25CZWZvcmVJbml0KTtcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0KCk7XG4gICAgICAgIGF3YWl0IHRoaXMucnVuUGx1Z2luVGFzayhUYXNrTWFuYWdlci5wbHVnaW5UYXNrcy5vbkFmdGVySW5pdCk7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlciA9IGF3YWl0IEJ1bmRsZU1hbmFnZXIuY3JlYXRlKHRoaXMub3B0aW9ucywgdGhpcyk7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlci5vcHRpb25zLmRlc3QgPSB0aGlzLnJlc3VsdC5wYXRocy5hc3NldHM7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlci5kZXN0RGlyID0gdGhpcy5yZXN1bHQucGF0aHMuYXNzZXRzO1xuICAgICAgICB0aGlzLmJ1bmRsZU1hbmFnZXIudXBkYXRlUHJvY2VzcyA9IChtZXNzYWdlLCBwcm9ncmVzczogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MobWVzc2FnZSwgcHJvZ3Jlc3MgLSB0aGlzLmJ1bmRsZU1hbmFnZXIucHJvZ3Jlc3MpO1xuICAgICAgICB9O1xuICAgICAgICBhd2FpdCB0aGlzLmJ1bmRsZU1hbmFnZXIucnVuKCk7XG4gICAgICAgIGF3YWl0IHRoaXMucnVuQnVpbGRUYXNrKHNldHRpbmdUYXNrcywgdGhpcy50YXNrTWFuYWdlci50YXNrV2VpZ2h0KTtcbiAgICAgICAgY29uc3QgYnVuZGxlcyA9IHRoaXMuYnVuZGxlTWFuYWdlci5idW5kbGVzLmZpbHRlcigoYnVuZGxlKSA9PiBidW5kbGUub3V0cHV0KS5zb3J0KChhLCBiKSA9PiBhLm5hbWUubG9jYWxlQ29tcGFyZShiLm5hbWUpKTtcbiAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5tZDVDYWNoZSkge1xuICAgICAgICAgICAgZm9yIChjb25zdCBidW5kbGUgb2YgYnVuZGxlcykge1xuICAgICAgICAgICAgICAgIHRoaXMucmVzdWx0LnNldHRpbmdzLmFzc2V0cy5idW5kbGVWZXJzW2J1bmRsZS5uYW1lXSA9IGJ1bmRsZS52ZXJzaW9uO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIOeUn+aIkCBzZXR0aW5ncy5qc29uXG4gICAgICAgIGNvbnN0IGNvbnRlbnQgPSBKU09OLnN0cmluZ2lmeSh0aGlzLnJlc3VsdC5zZXR0aW5ncywgbnVsbCwgdGhpcy5vcHRpb25zLmRlYnVnID8gNCA6IDApO1xuICAgICAgICBvdXRwdXRGaWxlU3luYyh0aGlzLnJlc3VsdC5wYXRocy5zZXR0aW5ncywgY29udGVudCwgJ3V0ZjgnKTtcbiAgICAgICAgYXdhaXQgdGhpcy51bkxvY2tBc3NldERCKCk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhc3luYyBwb3N0QnVpbGQoKSB7XG5cbiAgICAgICAgdGhpcy51bkxvY2tBc3NldERCKCk7XG5cbiAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5nZW5lcmF0ZUNvbXBpbGVDb25maWcpIHtcbiAgICAgICAgICAgIC8vIOS/neWtmOW9k+WJjeeahCBvcHRpb25zIOWIsOWunumZheWMheWGhe+8jOS9nOS4uuWQjue7ree8luivkeWPguaVsOS5n+S4uuWwhuadpeWItuS9nOS7heaehOW7uuW8leaTjuetieetieWkhOeQhuWBmuWkh+S7vVxuICAgICAgICAgICAgb3V0cHV0SlNPTlN5bmModGhpcy5yZXN1bHQucGF0aHMuY29tcGlsZUNvbmZpZywgdGhpcy5yZXN1bHQuY29tcGlsZU9wdGlvbnMgfHwgdGhpcy5vcHRpb25zKTtcbiAgICAgICAgfVxuICAgICAgICAvLyDnu5/orqHmtYHnqIvmlL7lnKjmnIDlkI7vvIzpgb/lhY3lh7rplJnml7blubLmibDlhbbku5bmtYHnqItcbiAgICAgICAgLy8g6L+96Liq5p6E5bu65pe26ZW/77yM57uf6K6h5p6E5bu66ZSZ6K+v77yM5Y+R6YCB57uf6K6h5raI5oGvXG4gICAgICAgIGNvbnN0IHRvdGFsVGltZSA9IGF3YWl0IG5ld0NvbnNvbGUudHJhY2tUaW1lRW5kKCdidWlsZGVyOmJ1aWxkLXByb2plY3QtdG90YWwnLCB7IG91dHB1dDogdHJ1ZSB9KTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgYnVpbGQgdGFzaygke3RoaXMub3B0aW9ucy50YXNrTmFtZX0pIGluICR7dG90YWxUaW1lfSFgKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIGhhbmRsZUJ1aWxkU3RhZ2VUYXNrKHN0YWdlczogc3RyaW5nW10pIHtcbiAgICAgICAgY29uc3Qgc3RhZ2VXZWlnaHQgPSAxIC0gdGhpcy5tYWluVGFza1dlaWdodDtcbiAgICAgICAgZm9yIChjb25zdCB0YXNrTmFtZSBvZiBzdGFnZXMpIHtcbiAgICAgICAgICAgIGNvbnN0IHN0YWdlQ29uZmlnID0gcGx1Z2luTWFuYWdlci5nZXRCdWlsZFN0YWdlV2l0aEhvb2tUYXNrcyh0aGlzLm9wdGlvbnMucGxhdGZvcm0sIHRhc2tOYW1lKTtcbiAgICAgICAgICAgIGlmICghc3RhZ2VDb25maWcpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoYE5vIHN0YWdlIHRhc2s6ICR7dGFza05hbWV9IGluIHBsYXRmb3JtICR7dGhpcy5vcHRpb25zLnBsYXRmb3JtfSwgcGxlYXNlIGNoZWNrIHlvdXIgYnVpbGQgb3B0aW9uc2AsIHN0YWdlV2VpZ2h0KTtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIEhBQ0sg55uu5YmN5Y6f55Sf5bmz5Y+w6ZKp5a2Q5Ye95pWw5L+u5pS55LqGIHJlc3VsdC5wYXRocy5kaXIg5Zug6ICM5p6E5bu66Lev5b6E6ZyA6KaB6Ieq6KGM6YeN5paw5ou85o6lXG4gICAgICAgICAgICBjb25zdCByb290ID0gZ2V0QnVpbGRQYXRoKHRoaXMub3B0aW9ucyk7XG4gICAgICAgICAgICBjb25zdCBidWlsZFN0YWdlVGFzayA9IG5ldyBCdWlsZFN0YWdlVGFzayh0aGlzLmlkLCB7XG4gICAgICAgICAgICAgICAgLi4uc3RhZ2VDb25maWcsXG4gICAgICAgICAgICAgICAgaG9va3NJbmZvOiB0aGlzLmhvb2tzSW5mbyxcbiAgICAgICAgICAgICAgICByb290LFxuICAgICAgICAgICAgICAgIGJ1aWxkVGFza09wdGlvbnM6IHRoaXMub3B0aW9ucyxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgdGhpcy5jdXJyZW50U3RhZ2VUYXNrID0gYnVpbGRTdGFnZVRhc2s7XG4gICAgICAgICAgICBidWlsZFN0YWdlVGFzay5vbigndXBkYXRlJywgKG1lc3NhZ2U6IHN0cmluZywgaW5jcmVtZW50OiBudW1iZXIpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MobWVzc2FnZSwgaW5jcmVtZW50ICogc3RhZ2VXZWlnaHQpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBhd2FpdCBidWlsZFN0YWdlVGFzay5ydW4oKTtcbiAgICAgICAgICAgIGlmICh0aGlzLmVycm9yKSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgdGhpcy5vbkVycm9yKHRoaXMuZXJyb3IpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoYnVpbGRTdGFnZVRhc2suZXJyb3IpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmVycm9yID0gYnVpbGRTdGFnZVRhc2suZXJyb3I7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhc3luYyBpbml0QnVuZGxlTWFuYWdlcigpIHtcbiAgICAgICAgLy8gVE9ETyDmiYDmnInnsbvkvLznmoTmlrDmtYHnqIvvvIzpg73lupTor6XotbDnu5/kuIDnmoQgcnVuQnVpbGRUYXNrIOWkhOeQhu+8jOWQpuWImeWPr+iDveaXoOazleS4reaWrVxuICAgICAgICBpZiAodGhpcy5lcnJvcikge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5vbkVycm9yKHRoaXMuZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlciA9IGF3YWl0IEJ1bmRsZU1hbmFnZXIuY3JlYXRlKHRoaXMub3B0aW9ucywgdGhpcyk7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlci5vcHRpb25zLmRlc3QgPSB0aGlzLnJlc3VsdC5wYXRocy5hc3NldHM7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlci5kZXN0RGlyID0gdGhpcy5yZXN1bHQucGF0aHMuYXNzZXRzO1xuICAgICAgICBpZiAodGhpcy5vcHRpb25zLnByZXZpZXcpIHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuYnVuZGxlTWFuYWdlci5pbml0T3B0aW9ucygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5idW5kbGVNYW5hZ2VyLnVwZGF0ZVByb2Nlc3MgPSAobWVzc2FnZTogc3RyaW5nLCBwcm9ncmVzczogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy51cGRhdGVQcm9jZXNzKG1lc3NhZ2UsIHByb2dyZXNzIC0gdGhpcy5idW5kbGVNYW5hZ2VyLnByb2dyZXNzKTtcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgdGhpcy5idW5kbGVNYW5hZ2VyLnJ1blBsdWdpblRhc2sodGhpcy5idW5kbGVNYW5hZ2VyLmhvb2tNYXAub25CZWZvcmVCdW5kbGVJbml0KTtcbiAgICAgICAgYXdhaXQgdGhpcy5idW5kbGVNYW5hZ2VyLmluaXRCdW5kbGUoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5idW5kbGVNYW5hZ2VyLnJ1blBsdWdpblRhc2sodGhpcy5idW5kbGVNYW5hZ2VyLmhvb2tNYXAub25BZnRlckJ1bmRsZUluaXQpO1xuXG4gICAgfVxuXG4gICAgcHVibGljIGJyZWFrKHJlYXNvbjogc3RyaW5nKSB7XG4gICAgICAgIHdvcmtlck1hbmFnZXIua2lsbFJ1bm5pbmdDaGlsZHMoKTtcbiAgICAgICAgdGhpcy51bkxvY2tBc3NldERCKCk7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlciAmJiB0aGlzLmJ1bmRsZU1hbmFnZXIuYnJlYWsocmVhc29uKTtcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudFN0YWdlVGFzaykge1xuICAgICAgICAgICAgLy8g6L+Z6YeM5LiN6ZyA6KaB562J5b6F77yMYnJlYWsg6Kem5Y+R5LiA5LiL5Y2z5Y+v77yM5ZCO57ut5pyJ5oqb5byC5bi45Lya6KKr5q2j5bi45o2V6I63XG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRTdGFnZVRhc2suYnJlYWsocmVhc29uKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMub25FcnJvcihuZXcgRXJyb3IoYEJ1aWxkIHRhc2sgJHt0aGlzLm9wdGlvbnMudGFza05hbWUgfHwgdGhpcy5vcHRpb25zLm91dHB1dE5hbWV9IGlzIGJyZWFrIWApLCBmYWxzZSk7XG4gICAgfVxuXG4gICAgcHVibGljIGFzeW5jIGxvY2tBc3NldERCKCkge1xuICAgICAgICAvLyBUT0RPIOaJgOacieexu+S8vOeahOaWsOa1geeoi++8jOmDveW6lOivpei1sOe7n+S4gOeahCBydW5CdWlsZFRhc2sg5aSE55CG77yM5ZCm5YiZ5Y+v6IO95peg5rOV5Lit5patXG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcygnU3RhcnQgbG9jayBhc3NldCBkYi4uLicpO1xuICAgICAgICBhd2FpdCBhc3NldERCTWFuYWdlci5wYXVzZSgnYnVpbGQnKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgdW5Mb2NrQXNzZXREQigpIHtcbiAgICAgICAgYXNzZXREQk1hbmFnZXIucmVzdW1lKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W6aKE6KeIIHNldHRpbmdzIOS/oeaBr1xuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBnZXRQcmV2aWV3U2V0dGluZ3MoKSB7XG4gICAgICAgIGF3YWl0IHRoaXMuaW5pdCgpO1xuICAgICAgICB0aGlzLnJlc3VsdC5zZXR0aW5ncy5lbmdpbmUuZW5naW5lTW9kdWxlcyA9IHRoaXMub3B0aW9ucy5pbmNsdWRlTW9kdWxlcztcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0QnVuZGxlTWFuYWdlcigpO1xuICAgICAgICAvLyDlvIDlp4vmiafooYzpooTliLbku7vliqFcbiAgICAgICAgYXdhaXQgdGhpcy5ydW5CdWlsZFRhc2soVGFza01hbmFnZXIuZ2V0QnVpbGRUYXNrKCdkYXRhVGFza3MnKSwgdGhpcy50YXNrTWFuYWdlci50YXNrV2VpZ2h0KTtcbiAgICAgICAgYXdhaXQgdGhpcy5ydW5CdWlsZFRhc2soVGFza01hbmFnZXIuZ2V0QnVpbGRUYXNrKCdzZXR0aW5nVGFza3MnKSwgdGhpcy50YXNrTWFuYWdlci50YXNrV2VpZ2h0KTtcbiAgICAgICAgcmV0dXJuIHRoaXMucmVzdWx0LnNldHRpbmdzO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgaW5pdE9wdGlvbnMoKSB7XG4gICAgICAgIHRoaXMub3B0aW9ucy5wbGF0Zm9ybVR5cGUgPSBwbHVnaW5NYW5hZ2VyLnBsYXRmb3JtQ29uZmlnW3RoaXMub3B0aW9ucy5wbGF0Zm9ybV0ucGxhdGZvcm1UeXBlO1xuICAgICAgICBjb25zdCBkZWZhdWx0TWQ1Q2FjaGVPcHRpb25zID0ge1xuICAgICAgICAgICAgZXhjbHVkZXM6IFtdLFxuICAgICAgICAgICAgaW5jbHVkZXM6IFtdLFxuICAgICAgICAgICAgcmVwbGFjZU9ubHk6IFtdLFxuICAgICAgICAgICAgaGFuZGxlVGVtcGxhdGVNZDVMaW5rOiBmYWxzZSxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5vcHRpb25zLm1kNUNhY2hlT3B0aW9ucyA9IE9iamVjdC5hc3NpZ24oZGVmYXVsdE1kNUNhY2hlT3B0aW9ucywgdGhpcy5vcHRpb25zLm1kNUNhY2hlT3B0aW9ucyB8fCB7fSk7XG4gICAgICAgIGF3YWl0IGNoZWNrUHJvamVjdFNldHRpbmcodGhpcy5vcHRpb25zKTtcblxuICAgICAgICAvLyBUT0RPIOaUr+aMgeS8oOWPguebtOaOpeS8oOmAkiByZXNvbHV0aW9uXG4gICAgICAgIHRoaXMub3B0aW9ucy5yZXNvbHV0aW9uID0ge1xuICAgICAgICAgICAgd2lkdGg6IHRoaXMub3B0aW9ucy5kZXNpZ25SZXNvbHV0aW9uLndpZHRoLFxuICAgICAgICAgICAgaGVpZ2h0OiB0aGlzLm9wdGlvbnMuZGVzaWduUmVzb2x1dGlvbi5oZWlnaHQsXG4gICAgICAgICAgICBwb2xpY3k6IFJlc29sdXRpb25Qb2xpY3kuU0hPV19BTEwsXG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc3QgcmVzb2x1dGlvbiA9IHRoaXMub3B0aW9ucy5yZXNvbHV0aW9uO1xuICAgICAgICBpZiAodGhpcy5vcHRpb25zLmRlc2lnblJlc29sdXRpb24uZml0SGVpZ2h0KSB7XG4gICAgICAgICAgICBpZiAodGhpcy5vcHRpb25zLmRlc2lnblJlc29sdXRpb24uZml0V2lkdGgpIHtcbiAgICAgICAgICAgICAgICByZXNvbHV0aW9uLnBvbGljeSA9IFJlc29sdXRpb25Qb2xpY3kuU0hPV19BTEw7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHJlc29sdXRpb24ucG9saWN5ID0gUmVzb2x1dGlvblBvbGljeS5GSVhFRF9IRUlHSFQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpZiAodGhpcy5vcHRpb25zLmRlc2lnblJlc29sdXRpb24uZml0V2lkdGgpIHtcbiAgICAgICAgICAgICAgICByZXNvbHV0aW9uLnBvbGljeSA9IFJlc29sdXRpb25Qb2xpY3kuRklYRURfV0lEVEg7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHJlc29sdXRpb24ucG9saWN5ID0gUmVzb2x1dGlvblBvbGljeS5OT19CT1JERVI7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyDlpITnkIboh6rlrprkuYnnrqHnur/nmoTnm7jlhbPpgLvovpHvvIzpobnnm67orr7nva7kuqTkupLlt7LlpITnkIbov4fnmoTkuLvopoHmmK/kuLrkuoblnLrmma/njq/looPvvIzmnoTlu7rpnIDopoHlho3mrKHnoa7orqTvvIzpgb/lhY3mqKHlnZfmnInlh7rlhaVcbiAgICAgICAgY29uc3QgQ1VTVE9NX1BJUEVMSU5FX05BTUUgPSB0aGlzLm9wdGlvbnMubWFjcm9Db25maWcuQ1VTVE9NX1BJUEVMSU5FX05BTUU7XG4gICAgICAgIGlmICh0aGlzLm9wdGlvbnMuY3VzdG9tUGlwZWxpbmUpIHtcbiAgICAgICAgICAgIGNvbnN0IGxlZ2FjeVBpcGVsaW5lSW5kZXggPSB0aGlzLm9wdGlvbnMuaW5jbHVkZU1vZHVsZXMuZmluZEluZGV4KChtb2R1bGU6IHN0cmluZykgPT4gbW9kdWxlID09PSAnbGVnYWN5LXBpcGVsaW5lJyk7XG4gICAgICAgICAgICBpZiAobGVnYWN5UGlwZWxpbmVJbmRleCAhPT0gLTEpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9wdGlvbnMuaW5jbHVkZU1vZHVsZXMuc3BsaWNlKGxlZ2FjeVBpcGVsaW5lSW5kZXgsIDEpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgIXRoaXMub3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5pbmNsdWRlcygnY3VzdG9tLXBpcGVsaW5lJykgJiYgdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLnB1c2goJ2N1c3RvbS1waXBlbGluZScpO1xuICAgICAgICAgICAgLy8g5L2/55So5LqG5YaF572u566h57q/55qE5oOF5Ya15LiLLCDmt7vliqAgY3VzdG9tLXBpcGVsaW5lLWJ1aWx0aW4tc2NyaXB0cyDmqKHlnZfmlrnog73miZPljIXlr7nlupTnmoTohJrmnKxcbiAgICAgICAgICAgIGlmIChDVVNUT01fUElQRUxJTkVfTkFNRSA9PT0gJ0J1aWx0aW4nIHx8ICFDVVNUT01fUElQRUxJTkVfTkFNRSkge1xuICAgICAgICAgICAgICAgIHRoaXMub3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5wdXNoKCdjdXN0b20tcGlwZWxpbmUtYnVpbHRpbi1zY3JpcHRzJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zdCBjdXN0b21QaXBlbGluZUluZGV4ID0gdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLmZpbmRJbmRleCgobW9kdWxlOiBzdHJpbmcpID0+IG1vZHVsZSA9PT0gJ2N1c3RvbS1waXBlbGluZScpO1xuICAgICAgICAgICAgaWYgKGN1c3RvbVBpcGVsaW5lSW5kZXggIT09IC0xKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLnNwbGljZShjdXN0b21QaXBlbGluZUluZGV4LCAxKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgICF0aGlzLm9wdGlvbnMuaW5jbHVkZU1vZHVsZXMuaW5jbHVkZXMoJ2xlZ2FjeS1waXBlbGluZScpICYmIHRoaXMub3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5wdXNoKCdsZWdhY3ktcGlwZWxpbmUnKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5vcHRpb25zLnByZXZpZXcpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm9wdGlvbnMuYXBwVGVtcGxhdGVEYXRhID0ge1xuICAgICAgICAgICAgZGVidWdNb2RlOiB0aGlzLm9wdGlvbnMuZGVidWcsXG4gICAgICAgICAgICByZW5kZXJNb2RlOiBmYWxzZSwgLy8gISFvcHRpb25zLnJlbmRlck1vZGUsXG4gICAgICAgICAgICBzaG93RlBTOiB0aGlzLm9wdGlvbnMuZGVidWcsXG4gICAgICAgICAgICByZXNvbHV0aW9uLFxuICAgICAgICAgICAgbWQ1Q2FjaGU6IHRoaXMub3B0aW9ucy5tZDVDYWNoZSxcbiAgICAgICAgICAgIGNvY29zVGVtcGxhdGU6ICcnLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLm9wdGlvbnMuYnVpbGRFbmdpbmVQYXJhbSA9IHtcbiAgICAgICAgICAgIGVudHJ5OiB0aGlzLm9wdGlvbnMuZW5naW5lSW5mby50eXBlc2NyaXB0LnBhdGgsXG4gICAgICAgICAgICBkZWJ1ZzogdGhpcy5vcHRpb25zLmRlYnVnLFxuICAgICAgICAgICAgbWFuZ2xlUHJvcGVydGllczogdGhpcy5vcHRpb25zLm1hbmdsZVByb3BlcnRpZXMsXG4gICAgICAgICAgICBpbmxpbmVFbnVtOiB0aGlzLm9wdGlvbnMuaW5saW5lRW51bSxcbiAgICAgICAgICAgIHNvdXJjZU1hcHM6IHRoaXMub3B0aW9ucy5zb3VyY2VNYXBzLFxuICAgICAgICAgICAgaW5jbHVkZU1vZHVsZXM6IHRoaXMub3B0aW9ucy5pbmNsdWRlTW9kdWxlcyxcbiAgICAgICAgICAgIGVuZ2luZVZlcnNpb246IHRoaXMub3B0aW9ucy5lbmdpbmVJbmZvLnZlcnNpb24sXG4gICAgICAgICAgICAvLyDlj4LkuI7lvbHlk43lvJXmk47lpI3nlKjop4TliJnnmoTlj4LmlbAga2V5XG4gICAgICAgICAgICBtZDVNYXA6IFtdLFxuICAgICAgICAgICAgZW5naW5lTmFtZTogJ2NvY29zLWpzJyxcbiAgICAgICAgICAgIG91dHB1dDogam9pbih0aGlzLnJlc3VsdC5wYXRocy5kaXIsICdjb2Nvcy1qcycpLFxuICAgICAgICAgICAgcGxhdGZvcm1UeXBlOiB0aGlzLm9wdGlvbnMucGxhdGZvcm1UeXBlLFxuICAgICAgICAgICAgdXNlQ2FjaGU6IHRoaXMub3B0aW9ucy51c2VDYWNoZUNvbmZpZz8uZW5naW5lID09PSBmYWxzZSA/IGZhbHNlIDogdHJ1ZSxcbiAgICAgICAgICAgIG5hdGl2ZUNvZGVCdW5kbGVNb2RlOiB0aGlzLm9wdGlvbnMubmF0aXZlQ29kZUJ1bmRsZU1vZGUsXG4gICAgICAgICAgICB3YXNtQ29tcHJlc3Npb25Nb2RlOiB0aGlzLm9wdGlvbnMud2FzbUNvbXByZXNzaW9uTW9kZSxcbiAgICAgICAgfTtcblxuICAgICAgICB0aGlzLm9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbSA9IHtcbiAgICAgICAgICAgIGV4cGVyaW1lbnRhbEVyYXNlTW9kdWxlczogdGhpcy5vcHRpb25zLmV4cGVyaW1lbnRhbEVyYXNlTW9kdWxlcyxcbiAgICAgICAgICAgIG91dHB1dE5hbWU6ICdwcm9qZWN0JyxcbiAgICAgICAgICAgIGZsYWdzOiB7XG4gICAgICAgICAgICAgICAgREVCVUc6ICEhdGhpcy5vcHRpb25zLmRlYnVnLFxuICAgICAgICAgICAgICAgIC4uLnRoaXMub3B0aW9ucy5mbGFncyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBwb2x5ZmlsbHM6IHRoaXMub3B0aW9ucy5wb2x5ZmlsbHMsXG4gICAgICAgICAgICBob3RNb2R1bGVSZWxvYWQ6IGZhbHNlLFxuICAgICAgICAgICAgcGxhdGZvcm06IHRoaXMub3B0aW9ucy5wbGF0Zm9ybVR5cGUsXG4gICAgICAgICAgICBjb21tb25EaXI6ICcnLFxuICAgICAgICAgICAgYnVuZGxlQ29tbW9uQ2h1bms6IHRoaXMub3B0aW9ucy5idW5kbGVDb21tb25DaHVuayA/PyBmYWxzZSxcbiAgICAgICAgICAgIHRhcmdldHM6IHRoaXMub3B0aW9ucy5idWlsZFNjcmlwdFRhcmdldHMsXG4gICAgICAgIH07XG5cbiAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5wb2x5ZmlsbHMpIHtcbiAgICAgICAgICAgIHRoaXMub3B0aW9ucy5wb2x5ZmlsbHMudGFyZ2V0cyA9IHRoaXMub3B0aW9ucy5idWlsZFNjcmlwdFRhcmdldHM7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLm9wdGlvbnMucG9seWZpbGxzID0ge1xuICAgICAgICAgICAgICAgIHRhcmdldHM6IHRoaXMub3B0aW9ucy5idWlsZFNjcmlwdFRhcmdldHMsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5vcHRpb25zLmFzc2V0U2VyaWFsaXplT3B0aW9ucyA9IHtcbiAgICAgICAgICAgICdjYy5FZmZlY3RBc3NldCc6IHtcbiAgICAgICAgICAgICAgICBnbHNsMTogdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdnZngtd2ViZ2wnKSxcbiAgICAgICAgICAgICAgICBnbHNsMzogdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdnZngtd2ViZ2wyJyksXG4gICAgICAgICAgICAgICAgZ2xzbDQ6IGZhbHNlLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgfTtcblxuICAgICAgICB0aGlzLmJ1aWxkRXhpdFJlcy5kZXN0ID0gdGhpcy5yZXN1bHQucGF0aHMuZGlyO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaJp+ihjOafkOS4quS7u+WKoeWIl+ihqFxuICAgICAqIEBwYXJhbSBidWlsZFRhc2tzIOS7u+WKoeWIl+ihqOaVsOe7hFxuICAgICAqIEBwYXJhbSB3ZWlnaHQg5YWo6YOo5Lu75Yqh5YiX6KGo5omA5Y2g5p2D6YeNXG4gICAgICogQHBhcmFtIGFyZ3Mg6ZyA6KaB5Lyg6YCS57uZ5Lu75Yqh55qE5YW25LuW5Y+C5pWwXG4gICAgICovXG4gICAgcHJpdmF0ZSBhc3luYyBydW5CdWlsZFRhc2soYnVpbGRUYXNrczogSUJ1aWxkVGFza1tdLCB3ZWlnaHQ6IG51bWJlciwgLi4uYXJnczogYW55KSB7XG4gICAgICAgIHdlaWdodCA9IHRoaXMubWFpblRhc2tXZWlnaHQgKiB3ZWlnaHQgLyBidWlsZFRhc2tzLmxlbmd0aDtcbiAgICAgICAgLy8g5byA5aeL5omn6KGM6aKE5Yi25Lu75YqhXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVpbGRUYXNrcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgaWYgKHRoaXMuZXJyb3IpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uRXJyb3IodGhpcy5lcnJvcik7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgdGFzayA9IGJ1aWxkVGFza3NbaV07XG4gICAgICAgICAgICBjb25zdCB0YXNrVGl0bGUgPSBhd2FpdCB0cmFuc1RpdGxlKHRhc2sudGl0bGUpO1xuICAgICAgICAgICAgY29uc3QgdHJpY2tUaW1lTGFiZWwgPSBgLy8gLS0tLSBidWlsZCB0YXNrICR7dGFza1RpdGxlfSAtLS0tYDtcbiAgICAgICAgICAgIG5ld0NvbnNvbGUudHJhY2tUaW1lU3RhcnQodHJpY2tUaW1lTGFiZWwpO1xuICAgICAgICAgICAgdGhpcy51cGRhdGVQcm9jZXNzKHRhc2tUaXRsZSArICcgc3RhcnQnKTtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcodHJpY2tUaW1lTGFiZWwpO1xuICAgICAgICAgICAgbmV3Q29uc29sZS50cmFja01lbW9yeVN0YXJ0KHRhc2tUaXRsZSk7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IHRhc2suaGFuZGxlLmNhbGwodGhpcywgdGhpcy5vcHRpb25zLCB0aGlzLnJlc3VsdCwgdGhpcy5jYWNoZSwgLi4uYXJncyk7XG4gICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgICAgIHRhc2submFtZSAmJiByZXN1bHQgJiYgKHRoaXMudGFza1Jlc01hcFt0YXNrLm5hbWVdID0gcmVzdWx0KTtcbiAgICAgICAgICAgICAgICBjb25zdCB0aW1lID0gYXdhaXQgbmV3Q29uc29sZS50cmFja1RpbWVFbmQodHJpY2tUaW1lTGFiZWwsIHsgb3V0cHV0OiB0cnVlIH0pO1xuICAgICAgICAgICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgcnVuIGJ1aWxkIHRhc2sgJHt0YXNrVGl0bGV9IHN1Y2Nlc3MgaW4gJHtmb3JtYXRNU1RpbWUodGltZSl94oiaYCwgd2VpZ2h0LCAnbG9nJyk7XG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcjogYW55KSB7XG4gICAgICAgICAgICAgICAgbmV3Q29uc29sZS50cmFja01lbW9yeUVuZCh0YXNrVGl0bGUpO1xuICAgICAgICAgICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgcnVuIGJ1aWxkIHRhc2sgJHt0YXNrVGl0bGV9IGZhaWxlZCFgLCB3ZWlnaHQsICdlcnJvcicpO1xuICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMub25FcnJvcihlcnJvciwgdHJ1ZSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgbmV3Q29uc29sZS50cmFja01lbW9yeUVuZCh0YXNrVGl0bGUpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgYXN5bmMgaGFuZGxlSG9vayhmdW5jOiBGdW5jdGlvbiwgaW50ZXJuYWw6IGJvb2xlYW4sIC4uLmFyZ3M6IGFueVtdKSB7XG4gICAgICAgIGlmIChpbnRlcm5hbCkge1xuICAgICAgICAgICAgYXdhaXQgZnVuYy5jYWxsKHRoaXMsIHRoaXMub3B0aW9ucywgdGhpcy5yZXN1bHQsIHRoaXMuY2FjaGUsIC4uLmFyZ3MpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgYXdhaXQgZnVuYyh0aGlzLnJlc3VsdC5yYXdPcHRpb25zLCB0aGlzLmJ1aWxkUmVzdWx0LCAuLi5hcmdzKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIG9uRXJyb3IoZXJyb3I6IEVycm9yLCB0aHJvd0Vycm9yID0gdHJ1ZSkge1xuICAgICAgICB0aGlzLmVycm9yID0gZXJyb3I7XG4gICAgICAgIHRoaXMuYnVuZGxlTWFuYWdlciAmJiAodGhpcy5idW5kbGVNYW5hZ2VyLmVycm9yID0gZXJyb3IpO1xuICAgICAgICBpZiAodGhyb3dFcnJvcikge1xuICAgICAgICAgICAgdGhyb3cgZXJyb3I7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBhc3luYyBydW5FcnJvckhvb2soKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBmdW5jTmFtZSA9ICdvbkVycm9yJztcbiAgICAgICAgICAgIGZvciAoY29uc3QgcGtnTmFtZSBvZiB0aGlzLmhvb2tzSW5mby5wa2dOYW1lT3JkZXIpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmZvID0gdGhpcy5ob29rc0luZm8uaW5mb3NbcGtnTmFtZV07XG4gICAgICAgICAgICAgICAgbGV0IGhvb2tzOiBhbnk7XG4gICAgICAgICAgICAgICAgY29uc3QgdGltZUxhYmVsID0gYCR7cGtnTmFtZX06KCR7ZnVuY05hbWV9KWA7XG4gICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgaG9va3MgPSBVdGlscy5GaWxlLnJlcXVpcmVGaWxlKGluZm8ucGF0aCk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChob29rc1tmdW5jTmFtZV0pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgJHt0aW1lTGFiZWx9IHN0YXJ0Li4uYCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGAvLyAtLS0tICR7cGtnTmFtZX06KCR7ZnVuY05hbWV9KSAtLS0tYCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBuZXdDb25zb2xlLnRyYWNrTWVtb3J5U3RhcnQodGltZUxhYmVsKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChpbmZvLmludGVybmFsKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYXdhaXQgaG9va3NbZnVuY05hbWVdLmNhbGwodGhpcywgdGhpcy5vcHRpb25zLCB0aGlzLnJlc3VsdCwgdGhpcy5jYWNoZSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBhd2FpdCBob29rc1tmdW5jTmFtZV0odGhpcy5yZXN1bHQucmF3T3B0aW9ucywgdGhpcy5idWlsZFJlc3VsdCk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBuZXdDb25zb2xlLnRyYWNrTWVtb3J5RW5kKHRpbWVMYWJlbCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGAvLyAtLS0tICR7cGtnTmFtZX06KCR7ZnVuY05hbWV9KSBzdWNjZXNzIC0tLS1gKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgJHtwa2dOYW1lfTooJHtmdW5jTmFtZX0pYCk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9IGNhdGNoIChlcnJvcjogYW55KSB7XG4gICAgICAgICAgICAgICAgICAgIG5ld0NvbnNvbGUudHJhY2tNZW1vcnlFbmQodGltZUxhYmVsKTtcbiAgICAgICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKChuZXcgQnVpbGRFcnJvcihgUnVuIGJ1aWxkIHBsdWdpbiAke3BrZ05hbWV9Oigke2Z1bmNOYW1lfSkgZmFpbGVkIWApKS5zdGFjayk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXdhaXQgdGhpcy5wb3N0QnVpbGQoKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxufVxuXG4vKipcbiAqIOe/u+ivkSB0aXRsZVxuICogQHBhcmFtIHRpdGxlIOWOn+WniyB0aXRsZSDmiJbogIXluKbmnIkgaTE4biDlvIDlpLTnmoQgdGl0bGVcbiAqL1xuZnVuY3Rpb24gdHJhbnNUaXRsZSh0aXRsZTogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBpZiAodHlwZW9mIHRpdGxlICE9PSAnc3RyaW5nJykge1xuICAgICAgICByZXR1cm4gJyc7XG4gICAgfVxuICAgIGlmICh0aXRsZS5zdGFydHNXaXRoKCdpMThuOicpKSB7XG4gICAgICAgIHRpdGxlID0gdGl0bGUucmVwbGFjZSgnaTE4bjonLCAnJyk7XG4gICAgICAgIGNvbnN0IHJlcyA9IGkxOG4udCh0aXRsZSBhcyBJMThuS2V5cyk7XG4gICAgICAgIGlmIChyZXMgPT09IHRpdGxlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGAke3RpdGxlfSBpcyBub3QgZGVmaW5lZCBpbiBpMThuYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHJlcyB8fCB0aXRsZTtcbiAgICB9XG4gICAgcmV0dXJuIHRpdGxlO1xufVxuXG5jbGFzcyBCdWlsZEVycm9yIHtcbiAgICBtZXNzYWdlOiBzdHJpbmc7XG4gICAgY29uc3RydWN0b3IobXNnOiBzdHJpbmcpIHtcbiAgICAgICAgRXJyb3IuY2FwdHVyZVN0YWNrVHJhY2UodGhpcywgQnVpbGRFcnJvcik7XG4gICAgICAgIHRoaXMubWVzc2FnZSA9IG1zZztcbiAgICB9XG59XG4iXX0=