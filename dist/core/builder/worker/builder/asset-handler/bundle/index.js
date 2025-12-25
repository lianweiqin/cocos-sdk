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
exports.BundleManager = void 0;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const bundle_1 = require("./bundle");
const texture_compress_1 = require("./texture-compress");
const pac_1 = require("./pac");
const cconb_1 = require("../../utils/cconb");
const script_1 = require("../script");
const bundle_utils_1 = require("../../../../share/bundle-utils");
const asset_library_1 = require("../../manager/asset-library");
const asset_1 = require("../../manager/asset");
const utils_1 = require("../../utils");
const json_group_1 = require("./json-group");
const utils_2 = require("../../../../share/utils");
const task_base_1 = require("../../manager/task-base");
const utils_3 = require("../../../../share/utils");
const bin_group_1 = require("./bin-group");
const console_1 = require("../../../../../base/console");
const i18n_1 = __importDefault(require("../../../../../base/i18n"));
const plugin_1 = require("../../../../manager/plugin");
const utils_4 = __importDefault(require("../../../../../base/utils"));
const scripting_1 = __importDefault(require("../../../../../scripting"));
const builder_config_1 = __importStar(require("../../../../share/builder-config"));
const query_1 = __importDefault(require("../../../../../assets/manager/query"));
const { MAIN, START_SCENE, INTERNAL, RESOURCES } = bundle_utils_1.BuiltinBundleName;
// 只 Bundle 构建时，可走此类的生成执行函数
class BundleManager extends task_base_1.BuildTaskBase {
    static BuiltinBundleName = bundle_utils_1.BuiltinBundleName;
    static BundleConfigs = {};
    _task;
    options;
    destDir;
    hooksInfo;
    bundleMap = {};
    bundles = [];
    _pacAssets = [];
    // 按照优先级排序过的 bundle 数组
    _bundleGroupInPriority;
    // 纹理压缩管理器
    imageCompressManager;
    scriptBuilder;
    packResults = [];
    cache;
    hookMap = {
        onBeforeBundleInit: 'onBeforeBundleInit',
        onAfterBundleInit: 'onAfterBundleInit',
        onBeforeBundleDataTask: 'onBeforeBundleDataTask',
        onAfterBundleDataTask: 'onAfterBundleDataTask',
        onBeforeBundleBuildTask: 'onBeforeBundleBuildTask',
        onAfterBundleBuildTask: 'onAfterBundleBuildTask',
    };
    // 执行整个构建流程的顺序流程
    pipeline = [
        this.initOptions,
        this.hookMap.onBeforeBundleInit,
        this.initBundle,
        this.hookMap.onAfterBundleInit,
        this.hookMap.onBeforeBundleDataTask,
        this.initAsset,
        this.bundleDataTask,
        this.hookMap.onAfterBundleDataTask,
        this.hookMap.onBeforeBundleBuildTask,
        this.clearBundleDest,
        this.buildScript,
        this.buildAsset,
        this.hookMap.onAfterBundleBuildTask,
        this.outputBundle,
    ];
    get bundleGroupInPriority() {
        if (this._bundleGroupInPriority) {
            return this._bundleGroupInPriority;
        }
        // bundle 按优先级分组
        let bundleGroupInPriority = new Array(21);
        this.bundles.forEach((bundle) => {
            if (!bundleGroupInPriority[bundle.priority - 1]) {
                bundleGroupInPriority[bundle.priority - 1] = [];
            }
            bundleGroupInPriority[bundle.priority - 1].push(bundle);
        });
        bundleGroupInPriority = bundleGroupInPriority.filter((group) => group).reverse();
        this._bundleGroupInPriority = bundleGroupInPriority;
        return bundleGroupInPriority;
    }
    static internalBundlePriority = {
        [MAIN]: 7,
        [START_SCENE]: 20,
        [INTERNAL]: 21,
        [RESOURCES]: 8,
    };
    constructor(options, imageCompressManager, task) {
        super(options.taskId, 'Bundle Task');
        // @ts-ignore TODO 补全 options 为 IInternalBundleBuildOptions
        this.options = options;
        if (imageCompressManager) {
            this.imageCompressManager = imageCompressManager;
            imageCompressManager.on('update-progress', (message) => {
                this.updateProcess(message);
            });
        }
        this._task = task;
        this.destDir = this.options.dest && utils_4.default.Path.resolveToRaw(this.options.dest) || (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'build', 'assetBundle');
        this.scriptBuilder = new script_1.ScriptBuilder();
        // @ts-ignore
        this.cache = task ? task.cache : new asset_1.BuilderAssetCache();
        this.hooksInfo = task ? task.hooksInfo : plugin_1.pluginManager.getHooksInfo(this.options.platform);
    }
    static async create(options, task) {
        if (!options.skipCompressTexture) {
            const { TextureCompress } = await Promise.resolve().then(() => __importStar(require('../texture-compress')));
            const imageCompressManager = new TextureCompress(options.platform, options.useCacheConfig?.textureCompress);
            return new BundleManager(options, imageCompressManager, task);
        }
        return new BundleManager(options, null, task);
    }
    async loadScript(scriptUuids, pluginScripts) {
        if (this.options.preview) {
            return;
        }
        await scripting_1.default.loadScript(scriptUuids, pluginScripts);
    }
    /**
     * 初始化项目设置的一些 bundle 配置信息
     */
    static async initStaticBundleConfig() {
        const bundleConfig = (await builder_config_1.default.getProject('bundleConfig.custom')) || {};
        if (!bundleConfig.default) {
            bundleConfig.default = bundle_utils_1.DefaultBundleConfig;
        }
        const res = {};
        Object.keys(bundleConfig).forEach((ID) => {
            const configs = bundleConfig[ID].configs;
            res[ID] = {};
            Object.keys(configs).forEach((platformType) => {
                const platformOption = (0, bundle_utils_1.transformPlatformSettings)(configs[platformType], plugin_1.pluginManager.bundleConfigs);
                Object.assign(res[ID], platformOption);
            });
        });
        BundleManager.BundleConfigs = res;
    }
    getUserConfig(ID = 'default') {
        const configMap = BundleManager.BundleConfigs[ID];
        if (!configMap) {
            return null;
        }
        return configMap[this.options.platform];
    }
    /**
     * 对 options 上的数据做补全处理
     */
    async initOptions() {
        this.options.platformType = plugin_1.pluginManager.platformConfig[this.options.platform].platformType;
        this.options.buildScriptParam = {
            experimentalEraseModules: this.options.experimentalEraseModules,
            outputName: 'project',
            flags: {
                DEBUG: !!this.options.debug,
                ...this.options.flags,
            },
            polyfills: this.options.polyfills,
            hotModuleReload: false,
            platform: this.options.platformType || 'INVALID_PLATFORM', // v3.8.6 开始 ccbuild 支持 'INVALID_PLATFORM' 表示无效平台，防止之前初始化为 'HTML5' 后，平台插件忘记覆盖 platform 参数导致走 'HTML5' 的引擎打包流程导致的较难排查的问题
            commonDir: '',
            bundleCommonChunk: this.options.bundleCommonChunk ?? false,
        };
        this.options.assetSerializeOptions = {
            'cc.EffectAsset': {
                glsl1: this.options.includeModules.includes('gfx-webgl'),
                glsl3: this.options.includeModules.includes('gfx-webgl2'),
                glsl4: false,
            },
        };
    }
    clearBundleDest() {
        this.bundles.forEach((bundle) => {
            if (bundle.output) {
                (0, fs_extra_1.emptyDirSync)(bundle.dest);
            }
        });
    }
    /**
     * 初始化整理资源列表
     */
    async initAsset() {
        await this.initBundleRootAssets();
        // 需要在 this.cache 初始化后之后执行
        await this.loadScript(this.cache.scriptUuids, query_1.default.querySortedPlugins());
        await this.initBundleShareAssets();
        await this.initBundleConfig();
    }
    async initBundleConfig() {
        for (const bundle of this.bundles) {
            // TODO 废弃 bundle 的 config 结构，输出 config 时即时整理即可
            // 此处的整理实际上仅为预览服务
            bundle.initConfig();
            if (this.options.preview) {
                await bundle.initAssetPaths();
            }
        }
    }
    async buildAsset() {
        // 先自动图集再纹理压缩
        await this.packImage();
        await this.compressImage();
        await this.outputAssets();
    }
    /**
     * 独立构建 Bundle 时调用
     * @returns
     */
    async run() {
        // 独立构建 Bundle 时，不能抽取公共脚本到 src
        this.options.bundleCommonChunk = true;
        await this.runAllTask();
        return true;
    }
    async outputBundle() {
        this.updateProcess('Output asset in bundles start');
        await Promise.all(this.bundles.map(async (bundle) => {
            if (!bundle.output) {
                return;
            }
            await bundle.build();
        }));
        this.updateProcess('Output asset in bundles success');
    }
    addBundle(options) {
        if (this.bundleMap[options.name]) {
            const newName = options.name + Date.now();
            // Bundle 重名会导致脚本内动态加载出错，需要及时提示
            console.error(i18n_1.default.t('builder.asset_bundle.duplicate_name_messaged_auto_rename', {
                name: options.name,
                newName,
                url: this.bundleMap[options.name].root,
                newUrl: options.root,
            }));
            options.name = newName;
        }
        this.bundleMap[options.name] = new bundle_1.Bundle(options);
    }
    getDefaultBundleConfig(name) {
        const dest = (0, path_1.join)(this.destDir, name);
        const defaultPriority = BundleManager.internalBundlePriority[name];
        return {
            name,
            dest,
            root: '',
            scriptDest: (0, path_1.join)(dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME),
            priority: defaultPriority || 1,
            compressionType: bundle_utils_1.BundleCompressionTypes.MERGE_DEP,
            isRemote: false,
            md5Cache: this.options.md5Cache,
            debug: this.options.debug,
        };
    }
    /**
     * 根据参数初始化一些信息配置，整理所有的 bundle 分组信息
     */
    async initBundle() {
        await BundleManager.initStaticBundleConfig();
        const options = this.options;
        const cocosBundles = [MAIN, START_SCENE, INTERNAL];
        const internalBundleConfigMap = {};
        this.updateProcess('Init all bundles start...');
        const bundleAssets = await asset_library_1.buildAssetLibrary.queryAssetsByOptions({ isBundle: true });
        options.bundleConfigs = options.bundleConfigs || [];
        // 整理所有的 bundle 信息
        if (options.bundleConfigs.length) {
            options.bundleConfigs.forEach((customConfig) => {
                if (cocosBundles.includes(customConfig.name)) {
                    internalBundleConfigMap[customConfig.name] = customConfig;
                    return;
                }
                const config = this.patchProjectBundleConfig(customConfig);
                if (!config) {
                    console.warn('Invalid bundle config: ', customConfig);
                    return;
                }
                this.addBundle(config);
            });
        }
        const otherBundleOutput = options.bundleConfigs.length ? false : (this._task ? true : false);
        if (!options.buildBundleOnly) {
            // 非只 Bundle 构建模式下，需要补全其他项目内存在的 bundle 信息
            bundleAssets.forEach((assetInfo) => {
                const config = this.patchProjectBundleConfig({
                    root: assetInfo.url,
                    name: '',
                });
                if (!config || this.bundleMap[config.name]) {
                    return;
                }
                config.output = otherBundleOutput;
                this.addBundle(config);
            });
        }
        // 正常构建模式，或者仅构建 Bundle 模式有内置 Bundle 的自定义配置才自动补全
        if (!options.buildBundleOnly || Object.keys(internalBundleConfigMap).length) {
            // 检查填充编辑器内置 Bundle
            this.initInternalBundleConfigs(internalBundleConfigMap);
        }
        this.bundles = Object.values(this.bundleMap).sort((bundleA, bundleB) => {
            return (bundleB.priority - bundleA.priority) || (0, utils_3.compareUUID)(bundleA.name, bundleB.name);
        });
        // 存在 bundleConfigs 时，如果循环完没有获取到任何 bundle 则代表配置有误，需要报错中断
        if (!this.bundles.length) {
            throw new Error('Invalid bundle config, please check your bundle config');
        }
        this.updateProcess(`Num of bundles: ${this.bundles.length}...`);
    }
    /**
     * 初始化内置 Bundle（由于一些历史的 bundle 行为配置，内置 Bundle 的配置需要单独处理）
     */
    initInternalBundleConfigs(internalBundleConfigMap) {
        // 注意顺序，START_SCENE, INTERNAL 的默认配置会取自 MAIN 的配置
        const cocosBundles = [MAIN, START_SCENE, INTERNAL];
        const output = this.options.buildBundleOnly ? false : true;
        cocosBundles.forEach((name) => {
            if (name === START_SCENE && !this.options.startSceneAssetBundle && !internalBundleConfigMap[name]) {
                return;
            }
            if (this.options.buildBundleOnly && !internalBundleConfigMap[name]) {
                return;
            }
            let config = this.getDefaultBundleConfig(name);
            const customConfig = internalBundleConfigMap[name] || { name };
            config = (0, utils_2.defaultsDeep)(Object.assign({}, customConfig), config);
            // 整理后的数据，其他内置 Bundle 可能会再次使用，需要存到 internalBundleConfigMap
            internalBundleConfigMap[name] = config;
            config.output = customConfig.output ?? output;
            if (customConfig.name === MAIN) {
                const isRemote = this.options.mainBundleIsRemote;
                // 如未配置远程服务器地址，取消主包的远程包配置，需要导出的 bundle 才警告
                if (customConfig.output && isRemote && !this.options.server && !this.options.preview) {
                    console.warn(i18n_1.default.t('builder.warn.asset_bundle_is_remote_invalid', {
                        directoryName: 'main',
                    }));
                }
                config.isRemote = customConfig.isRemote || isRemote;
                config.compressionType = customConfig.compressionType || this.options.mainBundleCompressionType;
            }
            else {
                // START_SCENE, INTERNAL 的默认配置是根据实际的项目经验设定的一套规则
                config.isRemote = !!(customConfig.isRemote ?? (this.options.startSceneAssetBundle ? false : internalBundleConfigMap[MAIN].isRemote));
                if (!customConfig.compressionType) {
                    config.compressionType = (this.options.startSceneAssetBundle || internalBundleConfigMap[MAIN].compressionType === bundle_utils_1.BundleCompressionTypes.MERGE_DEP) ?
                        bundle_utils_1.BundleCompressionTypes.MERGE_ALL_JSON : internalBundleConfigMap[MAIN].compressionType;
                }
            }
            // TODO 提取以及单元测试，后续此配置还会调整，临时处理
            if (!customConfig.dest && config.compressionType === 'subpackage') {
                config.dest = (0, path_1.join)((0, path_1.dirname)(this.destDir), builder_config_1.BuildGlobalInfo.SUBPACKAGES_HEADER, config.name);
                config.scriptDest = (0, path_1.join)(config.dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME);
            }
            else if (!customConfig.dest) {
                config.dest = config.isRemote ? (0, path_1.join)((0, path_1.dirname)(this.destDir), builder_config_1.BuildGlobalInfo.REMOTE_HEADER, config.name) : (0, path_1.join)(this.destDir, config.name);
                config.scriptDest = (0, path_1.join)(config.dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME);
            }
            if ((this.options.moveRemoteBundleScript && config.isRemote) && !customConfig.scriptDest) {
                config.scriptDest = this._task ? (0, path_1.join)(this._task.result.paths.bundleScripts, config.name, builder_config_1.BuildGlobalInfo.SCRIPT_NAME) : (0, path_1.join)(config.dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME);
            }
            this.addBundle(config);
        });
    }
    /**
     * 填充成完整可用的项目 Bundle 配置（传入自定义配置 > Bundle 文件夹配置 > 默认配置）
     * @param customConfig
     * @returns IBundleInitOptions | null
     */
    patchProjectBundleConfig(customConfig) {
        // 非内置 Bundle 的配置必须填写 root 选项
        if (!customConfig.root) {
            console.debug(`Invalid Bundle config with bundle root:${customConfig.root}`);
            return null;
        }
        const uuid = asset_library_1.buildAssetLibrary.url2uuid(customConfig.root);
        if (!uuid) {
            console.debug(`Invalid Bundle config with bundle ${customConfig.root}`);
            return null;
        }
        const assetInfo = asset_library_1.buildAssetLibrary.getAsset(uuid);
        if (!assetInfo) {
            console.debug(`Invalid Bundle config with bundle ${customConfig.root}`);
            return null;
        }
        const { bundleFilterConfig, priority, bundleConfigID, bundleName } = assetInfo.meta.userData;
        const name = customConfig.name || bundleName || (0, bundle_utils_1.getBundleDefaultName)(assetInfo);
        const userBundleConfig = this.getUserConfig(bundleConfigID);
        let config = this.getDefaultBundleConfig(name);
        const validCustomConfig = (0, utils_2.defaultsDeep)({
            compressionType: userBundleConfig && userBundleConfig.compressionType,
            isRemote: userBundleConfig && userBundleConfig.isRemote,
            priority,
            bundleFilterConfig,
            name,
        }, customConfig);
        config = (0, utils_2.defaultsDeep)(validCustomConfig, config);
        if (!userBundleConfig) {
            console.warn(`Invalid Bundle config ID ${bundleConfigID} in bundle ${customConfig.root}, the bundle config will use the default config ${JSON.stringify(config)}`);
        }
        // 未配置远程服务器地址，给用户警告提示
        if (config.isRemote && !this.options.server && !this.options.preview) {
            console.warn(i18n_1.default.t('builder.warn.asset_bundle_is_remote_invalid', {
                directoryName: name,
            }));
        }
        // TODO 提取以及单元测试，后续此配置还会调整，临时处理
        if (!customConfig.dest && config.compressionType === 'subpackage' && !this.options.buildBundleOnly) {
            config.dest = (0, path_1.join)((0, path_1.dirname)(this.destDir), builder_config_1.BuildGlobalInfo.SUBPACKAGES_HEADER, config.name);
            config.scriptDest = (0, path_1.join)(config.dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME);
        }
        else if (!customConfig.dest && config.isRemote && !this.options.buildBundleOnly) {
            config.dest = (0, path_1.join)((0, path_1.dirname)(this.destDir), builder_config_1.BuildGlobalInfo.REMOTE_HEADER, config.name);
            config.scriptDest = (0, path_1.join)(config.dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME);
        }
        if ((this.options.moveRemoteBundleScript && config.isRemote) && !customConfig.scriptDest) {
            config.scriptDest = this._task ? (0, path_1.join)(this._task.result.paths.bundleScripts, config.name, builder_config_1.BuildGlobalInfo.SCRIPT_NAME) : (0, path_1.join)(config.dest, builder_config_1.BuildGlobalInfo.SCRIPT_NAME);
        }
        return config;
    }
    /**
     * 初始化 bundle 分组内的根资源信息
     * 初始化 bundle 内的各项不同的处理任务
     */
    async initBundleRootAssets() {
        this.updateProcess('Init bundle root assets start...');
        if (this.bundleMap[INTERNAL]) {
            const internalAssets = await queryPreloadAssetList(this.options.includeModules, this.options.engineInfo.typescript.path);
            // 添加引擎依赖的预加载内置资源/脚本到 internal 包内
            console.debug(`Query preload assets/scripts from cc.config.json`);
            internalAssets.forEach((uuid) => {
                this.bundleMap[INTERNAL].addRootAsset(asset_library_1.buildAssetLibrary.getAsset(uuid));
            });
        }
        const launchBundle = this.bundleMap[START_SCENE] || this.bundleMap[MAIN];
        const assets = asset_library_1.buildAssetLibrary.assets;
        for (let i = 0; i < assets.length; i++) {
            const assetInfo = assets[i];
            if (assetInfo.isDirectory()) {
                continue;
            }
            const assetType = asset_library_1.buildAssetLibrary.getAssetProperty(assetInfo, 'type');
            this.cache.addAsset(assetInfo, assetType);
            let bundleWithAsset = this.bundles.find((bundle) => assetInfo.url.startsWith(bundle.root + '/'));
            // 不在 Bundle 内的脚本默认加到启动 bundle 内
            if (assetType === 'cc.Script') {
                if (assetInfo.url.startsWith('db://internal')) {
                    // internal db 下的脚本，不全量构建，以 dependentScripts 为准
                    continue;
                }
                bundleWithAsset = bundleWithAsset || launchBundle;
                if (bundleWithAsset) {
                    bundleWithAsset.addScript(assetInfo);
                }
                continue;
            }
            // 场景作为特殊资源管理: 只要包含在 bundle 内默认参与构建 > 没有指定 scenes 的情况下默认参与 > 指定 scenes 按照此名单
            if (assetType === 'cc.SceneAsset' && (bundleWithAsset || !this.options.scenes || this.options.scenes.find(item => item.uuid === assetInfo.uuid))) {
                // 初始场景加入到初始场景 bundle 内
                if (launchBundle && this.options.startScene === assetInfo.uuid) {
                    launchBundle.addRootAsset(assetInfo);
                    continue;
                }
                if (bundleWithAsset) {
                    bundleWithAsset.addRootAsset(assetInfo);
                }
                else {
                    // 不在 bundle 内的其他场景，放入主包，由于支持 bundle 剔除，main bundle 可能不存在
                    this.bundleMap[MAIN] && this.bundleMap[MAIN].addRootAsset(assetInfo);
                }
                continue;
            }
            if (assetInfo.source.endsWith('.pac')) {
                this._pacAssets.push(assetInfo.uuid);
            }
            if (bundleWithAsset && assetType !== 'cc.SceneAsset') {
                bundleWithAsset.addRootAsset(assetInfo);
                continue;
            }
        }
        if (launchBundle) {
            // 加入项目设置中的 renderPipeline 资源
            if (this.options.renderPipeline) {
                launchBundle.addRootAsset(asset_library_1.buildAssetLibrary.getAsset(this.options.renderPipeline));
            }
            // 加入项目设置中的物理材质
            if (this.options.physicsConfig.defaultMaterial) {
                const asset = asset_library_1.buildAssetLibrary.getAsset(this.options.physicsConfig.defaultMaterial);
                launchBundle.addRootAsset(asset);
            }
        }
        console.debug(`  Number of all scenes: ${this.cache.scenes.length}`);
        console.debug(`  Number of all scripts: ${this.cache.scriptUuids.length}`);
        console.debug(`  Number of other assets: ${this.cache.assetUuids.length}`);
        this.updateProcess('Init bundle root assets success...');
    }
    /**
     * 按照 Bundle 优先级整理 Bundle 的资源列表
     */
    async initBundleShareAssets() {
        // 预览无需根据优先级分析共享资源，预览本身就是按需加载的，不需要提前整理完整的 bundle 资源列表
        if (this.options.preview) {
            return;
        }
        this.updateProcess('Init bundle share assets start...');
        // 处理共享资源
        const sharedAssets = {};
        const manager = this;
        async function walkDepend(uuid, bundle, checked, fatherUuid) {
            if (checked.has(uuid)) {
                return;
            }
            const asset = asset_library_1.buildAssetLibrary.getAsset(uuid);
            if (!asset) {
                if (fatherUuid) {
                    // const fatherAsset = buildAssetLibrary.getAsset(fatherUuid);
                    // console.warn(i18n.t('builder.error.required_asset_missing', {
                    //     uuid: `{asset(${uuid})}`,
                    //     fatherUrl: `{asset(${fatherAsset.url})}`,
                    // }));
                }
                else {
                    console.warn(i18n_1.default.t('builder.error.missing_asset', {
                        uuid: `{asset(${uuid})}`,
                    }));
                }
                return;
            }
            checked.add(uuid);
            bundle.addAsset(asset);
            if ((0, cconb_1.hasCCONFormatAssetInLibrary)(asset)) {
                // TODO 需要优化流程，后续可能被 removeAsset
                const cconExtension = (0, cconb_1.getDesiredCCONExtensionMap)(manager.options.assetSerializeOptions);
                (bundle.config.extensionMap[cconExtension] ??= []).push(asset.uuid);
            }
            if (sharedAssets[uuid]) {
                bundle.addRedirect(uuid, sharedAssets[uuid]);
                return;
            }
            const depends = await asset_library_1.buildAssetLibrary.getDependUuids(uuid);
            await Promise.all(depends.map(async (dependUuid) => {
                return await walkDepend(dependUuid, bundle, checked, uuid);
            }));
        }
        const bundleGroupInPriority = this.bundleGroupInPriority;
        // 递归处理所有 bundle 中场景与根资源
        for (const bundleGroup of bundleGroupInPriority) {
            await Promise.all(bundleGroup.map(async (bundle) => {
                const checked = new Set();
                return await Promise.all(bundle.rootAssets.map(async (uuid) => await walkDepend(uuid, bundle, checked)));
            }));
            // 每循环一组，将该组包含的 uuid 增加到 sharedAssets 中，供下一组 bundle 复用
            bundleGroup.forEach((bundle) => {
                bundle.assetsWithoutRedirect.forEach((uuid) => {
                    if (!sharedAssets[uuid]) {
                        sharedAssets[uuid] = bundle.name;
                    }
                });
            });
        }
        this.updateProcess('Init bundle share assets success...');
    }
    /**
     * 根据不同的选项做不同的 bundle 任务注册
     */
    async bundleDataTask() {
        const imageCompressManager = this.imageCompressManager;
        imageCompressManager && (await imageCompressManager.init());
        await Promise.all(this.bundles.map(async (bundle) => {
            if (!bundle.output) {
                return;
            }
            await (0, json_group_1.handleJsonGroup)(bundle);
            await (0, bin_group_1.handleBinGroup)(bundle, this.options.binGroupConfig);
            imageCompressManager && await (0, texture_compress_1.bundleDataTask)(bundle, imageCompressManager);
        }));
    }
    /**
     * 纹理压缩处理
     * @returns
     */
    async compressImage() {
        if (!this.imageCompressManager) {
            return;
        }
        this.updateProcess('Compress image start...');
        await this.imageCompressManager.run();
        this.updateProcess('Compress image success...');
    }
    /**
     * 执行自动图集任务
     */
    async packImage() {
        this.updateProcess('Pack Images start');
        console_1.newConsole.trackTimeStart('builder:pack-auto-atlas-image');
        // 确认实际参与构建的图集资源列表
        let pacAssets = [];
        if (this.options.buildBundleOnly) {
            this._pacAssets.reduce((pacAssets, pacUuid) => {
                const pacInfo = asset_library_1.buildAssetLibrary.getAsset(pacUuid);
                const inBundle = this.bundles.some((bundle) => {
                    if (!bundle.output) {
                        return false;
                    }
                    if (utils_4.default.Path.contains(pacInfo.url, bundle.root) || utils_4.default.Path.contains(bundle.root, pacInfo.url)) {
                        return true;
                    }
                });
                if (inBundle) {
                    pacAssets.push(pacInfo);
                }
                return pacAssets;
            }, pacAssets);
        }
        else {
            // 非独立构建 Bundle 模式下，所有的图集都需要参与构建，TODO 需要优化
            pacAssets = this._pacAssets.map((pacUuid) => asset_library_1.buildAssetLibrary.getAsset(pacUuid));
        }
        if (!pacAssets.length) {
            console.debug('No pac assets');
            return;
        }
        console.debug(`Number of pac assets: ${pacAssets.length}`);
        const includeAssets = new Set();
        this.bundles.forEach((bundle => bundle.assets.forEach((asset) => includeAssets.add(asset))));
        const { TexturePacker } = await Promise.resolve().then(() => __importStar(require('../texture-packer/index')));
        this.packResults = await (await new TexturePacker().init(pacAssets, Array.from(includeAssets))).pack();
        if (!this.packResults.length) {
            console.debug('No pack results');
            return;
        }
        const imageCompressManager = this.imageCompressManager;
        const dependedAssets = {};
        console.debug(`Number of pack results: ${this.packResults.length}`);
        await Promise.all(this.packResults.map(async (pacRes) => {
            if (!pacRes.result) {
                console.debug('No pack result in pac', pacRes.uuid);
                return;
            }
            const atlases = pacRes.result.atlases;
            const assetInfo = asset_library_1.buildAssetLibrary.getAsset(pacRes.uuid);
            const { createAssetInstance } = await Promise.resolve().then(() => __importStar(require('../texture-packer/pac-info')));
            // atlases 是可被序列化的缓存信息，不包含 spriteFrames
            const pacInstances = createAssetInstance(atlases, assetInfo, pacRes.spriteFrames);
            pacInstances.forEach((instance) => {
                this.cache.addInstance(instance);
            });
            console.debug('start collect depend assets in pac', pacRes.uuid);
            // includeAssets 是 Bundle 根据依赖关系整理的配置，包含了所有有被依赖的构建资源
            await collectDependAssets(pacRes.uuid, includeAssets, dependedAssets);
            for (const spriteFrameInfo of pacRes.spriteFrameInfos) {
                await collectDependAssets(spriteFrameInfo.uuid, includeAssets, dependedAssets);
                await collectDependAssets(spriteFrameInfo.textureUuid, includeAssets, dependedAssets);
                if (dependedAssets[spriteFrameInfo.textureUuid]) {
                    // 由于图集小图内部之间会存在互相依赖，属于伪依赖，不作为真实项目依赖考虑
                    dependedAssets[spriteFrameInfo.textureUuid] = dependedAssets[spriteFrameInfo.textureUuid].filter((uuid) => uuid !== spriteFrameInfo.uuid);
                    if (!dependedAssets[spriteFrameInfo.textureUuid].length) {
                        delete dependedAssets[spriteFrameInfo.textureUuid];
                    }
                }
                await collectDependAssets(spriteFrameInfo.imageUuid, includeAssets, dependedAssets);
                if (dependedAssets[spriteFrameInfo.imageUuid]) {
                    dependedAssets[spriteFrameInfo.imageUuid] = dependedAssets[spriteFrameInfo.imageUuid].filter((uuid) => uuid !== spriteFrameInfo.textureUuid);
                    if (!dependedAssets[spriteFrameInfo.imageUuid].length) {
                        delete dependedAssets[spriteFrameInfo.imageUuid];
                    }
                    imageCompressManager && imageCompressManager.removeTask((0, utils_1.queryImageAssetFromSubAssetByUuid)(spriteFrameInfo.uuid));
                }
            }
            console.debug('start sort bundle in pac', pacRes.uuid);
            await Promise.all((atlases).map(async (atlas) => {
                await (0, pac_1.sortBundleInPac)(this.bundles, atlas, pacRes, dependedAssets, imageCompressManager);
            }));
            console.debug('end sort bundle in pac', pacRes.uuid);
        }));
        await console_1.newConsole.trackTimeEnd('builder:pack-auto-atlas-image', { output: true });
        this.updateProcess('Pack Images success');
    }
    /**
     * 编译项目脚本
     */
    async buildScript() {
        this.updateProcess(`${i18n_1.default.t('builder.tasks.build_project_script')} start...`);
        console_1.newConsole.trackTimeStart('builder:build-project-script');
        if (this.options.buildScriptParam && !this.options.buildScriptParam.commonDir) {
            this.options.buildScriptParam.commonDir = (0, path_1.join)(this.destDir, 'src', 'chunks');
        }
        await this.scriptBuilder.initProjectOptions(this.options);
        const res = await this.scriptBuilder.buildBundleScript(this.bundles);
        const buildProjectTime = await console_1.newConsole.trackTimeEnd('builder:build-project-script');
        this.updateProcess(`${i18n_1.default.t('builder.tasks.build_project_script')} in (${buildProjectTime} ms) √`);
        return res;
    }
    /**
     * 输出所有的 bundle 资源，包含脚本、json、普通资源、纹理压缩、图集等
     */
    async outputAssets() {
        this.updateProcess('Output asset in bundles start');
        const hasCheckedAsset = new Set();
        await Promise.all(this.bundles.map(async (bundle) => {
            if (!bundle.output) {
                return;
            }
            if (this.imageCompressManager) {
                await (0, texture_compress_1.bundleOutputTask)(bundle, this.cache);
            }
            // 输出 json 分组
            await (0, json_group_1.outputJsonGroup)(bundle, this);
            await (0, bin_group_1.outputBinGroup)(bundle, this.options.binGroupConfig);
            // 循环分组内的资源
            await Promise.all(bundle.assetsWithoutRedirect.map(async (uuid) => {
                if (uuid.length <= 15 || bundle.compressTask[uuid]) {
                    // 合图资源、已参与纹理压缩的资源无需拷贝原图
                    return Promise.resolve();
                }
                // 将资源复制到指定位置
                const asset = asset_library_1.buildAssetLibrary.getAsset(uuid);
                if (!asset) {
                    console.error(`Can not get asset info with uuid(${uuid})`);
                    return;
                }
                if (!hasCheckedAsset.has(uuid)) {
                    hasCheckedAsset.add(uuid);
                    // 校验 effect 是否需要 mipmap
                    await checkEffectTextureMipmap(asset, uuid);
                }
                try {
                    await copyAssetFile(asset, bundle, this.options);
                }
                catch (error) {
                    console.error(error);
                    console.error(`output asset file error with uuid(${uuid})`);
                    return Promise.resolve();
                }
            }));
        }));
        this.updateProcess('Output asset in bundles success');
    }
    async handleHook(func, internal, ...args) {
        if (internal) {
            await func.call(this, this.options, this.bundles, this.cache);
        }
        else {
            await func();
        }
    }
    async runAllTask() {
        const weight = 1 / this.pipeline.length;
        for (const task of this.pipeline) {
            if (typeof task === 'string') {
                await this.runPluginTask(task, weight);
            }
            else if (typeof task === 'function') {
                await this.runBuildTask(task, weight);
            }
        }
    }
    async runBuildTask(handle, increment) {
        if (this.error) {
            await this.onError(this.error);
            return;
        }
        try {
            await handle.bind(this)();
            this.updateProcess(`run bundle task ${handle.name} success!`, increment);
        }
        catch (error) {
            this.updateProcess(`run bundle task failed!`, increment);
            await this.onError(error);
        }
    }
}
exports.BundleManager = BundleManager;
async function collectDependAssets(uuid, allAssets, dependedAssets) {
    if (allAssets.has(uuid)) {
        const res = await asset_library_1.buildAssetLibrary.queryAssetUsers(uuid);
        res && res.length && (dependedAssets[uuid] = res);
    }
}
const featuresWithDependencies = [];
const preloadAssets = []; // 预加载资源 uuid 数组（包含脚本）
/**
 * 将资源复制到指定位置
 * @param rawAssetDir 输出文件夹路径
 * @param asset
 */
function copyAssetFile(asset, bundle, options) {
    const cconFormatSource = (0, cconb_1.getCCONFormatAssetInLibrary)(asset);
    if (cconFormatSource) {
        const isCconHandledInGroup = !!bundle.groups.find(group => group.type == 'BIN' && group.uuids.includes(asset.uuid));
        if (isCconHandledInGroup) {
            return Promise.resolve();
        }
        const rawAssetDir = (0, path_1.join)(bundle.dest, bundle.importBase);
        const source = cconFormatSource;
        const relativeName = (0, path_1.relative)((0, utils_1.getLibraryDir)(source), source);
        const dest = (0, path_1.join)((0, path_1.join)(rawAssetDir, relativeName));
        return asset_library_1.buildAssetLibrary.outputCCONAsset(asset.uuid, dest, options);
    }
    const excludeExtName = ['.json'];
    return Promise.all(asset.meta.files.map((extname) => {
        if (excludeExtName.includes(extname)) {
            return Promise.resolve();
        }
        // 规则：构建不打包 __ 开头的资源数据
        if (extname.startsWith('__')) {
            return Promise.resolve();
        }
        const rawAssetDir = (0, path_1.join)(bundle.dest, bundle.nativeBase);
        const source = extname.startsWith('.') ? asset.library + extname : (0, path_1.join)(asset.library, extname);
        // 利用相对路径来获取资源相对地址，避免耦合一些特殊资源的路径拼写规则，比如 font 
        const relativeName = (0, path_1.relative)((0, utils_1.getLibraryDir)(source), source);
        if (!(0, fs_extra_1.existsSync)(source)) {
            console.error(i18n_1.default.t('builder.error.missing_import_files', {
                path: `{link(${source})}`,
                url: `{asset(${asset.url})}`,
            }));
            return Promise.resolve();
        }
        const dest = (0, path_1.join)(rawAssetDir, relativeName);
        // 其他流程可能生成同类型后缀资源，比如压缩纹理，不能将其覆盖
        if ((0, fs_extra_1.existsSync)(dest)) {
            return Promise.resolve();
        }
        return (0, fs_extra_1.copy)(source, dest);
    }));
}
function traversalDependencies(features, featuresInJson) {
    features.forEach((featureName) => {
        if (featuresInJson[featureName]) {
            if (!featuresWithDependencies.includes(featureName)) {
                featuresWithDependencies.push(featureName);
                if (featuresInJson[featureName].dependentAssets) {
                    preloadAssets.push(...featuresInJson[featureName].dependentAssets);
                }
                if (featuresInJson[featureName].dependentScripts) {
                    preloadAssets.push(...featuresInJson[featureName].dependentScripts);
                }
                if (featuresInJson[featureName].dependentModules) {
                    const dependentModules = featuresInJson[featureName].dependentModules;
                    traversalDependencies(dependentModules, featuresInJson);
                }
            }
        }
    });
}
/**
 * 根据模块信息，查找需要预加载的资源列表（包含普通资源与脚本）
 * @param features
 * @returns
 */
async function queryPreloadAssetList(features, enginePath) {
    const ccConfigJson = await (0, fs_extra_1.readJSON)((0, path_1.join)(enginePath, 'cc.config.json'));
    const featuresInJson = ccConfigJson.features;
    featuresWithDependencies.length = 0;
    preloadAssets.length = 0;
    traversalDependencies(features, featuresInJson);
    return Array.from(new Set(preloadAssets));
}
/**
 * effect 设置了 requireMipmaps，对材质进行校验，若发现关联的纹理没有开启 mipmap 则输出警告
 */
async function checkEffectTextureMipmap(asset, uuid) {
    try {
        if (asset_library_1.buildAssetLibrary.getAssetProperty(asset, 'type') === 'cc.Material') {
            const mtl = (await asset_library_1.buildAssetLibrary.getInstance(asset_library_1.buildAssetLibrary.getAsset(uuid)));
            if (mtl.effectAsset && mtl.effectAsset._uuid) {
                const effect = (await asset_library_1.buildAssetLibrary.getInstance(asset_library_1.buildAssetLibrary.getAsset(mtl.effectAsset._uuid)));
                // 遍历 effect.techniques[mtl._techIdx] 下的所有 pass
                // @ts-ignore
                effect.techniques[mtl._techIdx].passes.forEach(async (pass, index) => {
                    if (pass.properties && pass.properties.mainTexture && pass.properties.mainTexture.requireMipmaps) {
                        // 引擎接口报错
                        // const mainTexture = mtl.getProperty('mainTexture', index);
                        // 获取 mainTexture 的 uuid
                        // @ts-ignore
                        const prop = mtl._props && mtl._props[index];
                        // @ts-ignore
                        if (prop.mainTexture && prop.mainTexture._uuid) {
                            // requireMipmaps === ture 的 mainTexture 校验是否开启了 mipmap
                            // @ts-ignore
                            const meta = await asset_library_1.buildAssetLibrary.getMeta(prop.mainTexture._uuid);
                            if (!['nearest', 'linear'].includes(meta.userData.mipfilter)) {
                                console.warn(i18n_1.default.t('builder.warn.require_mipmaps', {
                                    effectUUID: effect._uuid,
                                    // @ts-ignore
                                    textureUUID: prop.mainTexture._uuid,
                                }));
                            }
                        }
                    }
                });
            }
        }
    }
    catch (error) {
        console.debug(error);
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2Fzc2V0LWhhbmRsZXIvYnVuZGxlL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHVDQUFvRTtBQUNwRSwrQkFBK0M7QUFHL0MscUNBQWtDO0FBQ2xDLHlEQUFzRTtBQUV0RSwrQkFBd0M7QUFDeEMsNkNBQXlIO0FBQ3pILHNDQUEwQztBQUMxQyxpRUFBaUs7QUFDakssK0RBQWdFO0FBQ2hFLCtDQUF3RDtBQUN4RCx1Q0FBK0U7QUFDL0UsNkNBQWdFO0FBQ2hFLG1EQUF1RDtBQUV2RCx1REFBd0Q7QUFDeEQsbURBQXNEO0FBQ3RELDJDQUE2RDtBQUM3RCx5REFBeUQ7QUFDekQsb0VBQTRDO0FBSTVDLHVEQUEyRDtBQUMzRCxzRUFBOEM7QUFDOUMseUVBQThDO0FBQzlDLG1GQUFrRjtBQUVsRixnRkFBNkQ7QUFFN0QsTUFBTSxFQUFFLElBQUksRUFBRSxXQUFXLEVBQUUsUUFBUSxFQUFFLFNBQVMsRUFBRSxHQUFHLGdDQUFpQixDQUFDO0FBQ3JFLDJCQUEyQjtBQUMzQixNQUFhLGFBQWMsU0FBUSx5QkFBYTtJQUM1QyxNQUFNLENBQUMsaUJBQWlCLEdBQUcsZ0NBQWlCLENBQUM7SUFDN0MsTUFBTSxDQUFDLGFBQWEsR0FBbUcsRUFBRSxDQUFDO0lBRWxILEtBQUssQ0FBWTtJQUN6QixPQUFPLENBQThCO0lBQ3JDLE9BQU8sQ0FBUztJQUNULFNBQVMsQ0FBa0I7SUFFbEMsU0FBUyxHQUE0QixFQUFFLENBQUM7SUFDeEMsT0FBTyxHQUFjLEVBQUUsQ0FBQztJQUV4QixVQUFVLEdBQWEsRUFBRSxDQUFDO0lBRTFCLHNCQUFzQjtJQUN0QixzQkFBc0IsQ0FBb0I7SUFFMUMsVUFBVTtJQUNWLG9CQUFvQixDQUFtQjtJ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IH0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgZGlybmFtZSwgam9pbiwgcmVsYXRpdmUgfSBmcm9tICdwYXRoJztcblxuaW1wb3J0IHR5cGUgeyBUZXh0dXJlQ29tcHJlc3MgfSBmcm9tICcuLi90ZXh0dXJlLWNvbXByZXNzJztcbmltcG9ydCB7IEJ1bmRsZSB9IGZyb20gJy4vYnVuZGxlJztcbmltcG9ydCB7IGJ1bmRsZURhdGFUYXNrLCBidW5kbGVPdXRwdXRUYXNrIH0gZnJvbSAnLi90ZXh0dXJlLWNvbXByZXNzJztcbmltcG9ydCB0eXBlIHsgUGFjSW5mbyB9IGZyb20gJy4uL3RleHR1cmUtcGFja2VyL3BhYy1pbmZvJztcbmltcG9ydCB7IHNvcnRCdW5kbGVJblBhYyB9IGZyb20gJy4vcGFjJztcbmltcG9ydCB7IGdldENDT05Gb3JtYXRBc3NldEluTGlicmFyeSwgZ2V0RGVzaXJlZENDT05FeHRlbnNpb25NYXAsIGhhc0NDT05Gb3JtYXRBc3NldEluTGlicmFyeSB9IGZyb20gJy4uLy4uL3V0aWxzL2Njb25iJztcbmltcG9ydCB7IFNjcmlwdEJ1aWxkZXIgfSBmcm9tICcuLi9zY3JpcHQnO1xuaW1wb3J0IHsgQnVpbHRpbkJ1bmRsZU5hbWUsIEJ1bmRsZUNvbXByZXNzaW9uVHlwZXMsIERlZmF1bHRCdW5kbGVDb25maWcsIGdldEJ1bmRsZURlZmF1bHROYW1lLCB0cmFuc2Zvcm1QbGF0Zm9ybVNldHRpbmdzIH0gZnJvbSAnLi4vLi4vLi4vLi4vc2hhcmUvYnVuZGxlLXV0aWxzJztcbmltcG9ydCB7IGJ1aWxkQXNzZXRMaWJyYXJ5IH0gZnJvbSAnLi4vLi4vbWFuYWdlci9hc3NldC1saWJyYXJ5JztcbmltcG9ydCB7IEJ1aWxkZXJBc3NldENhY2hlIH0gZnJvbSAnLi4vLi4vbWFuYWdlci9hc3NldCc7XG5pbXBvcnQgeyBnZXRMaWJyYXJ5RGlyLCBxdWVyeUltYWdlQXNzZXRGcm9tU3ViQXNzZXRCeVV1aWQgfSBmcm9tICcuLi8uLi91dGlscyc7XG5pbXBvcnQgeyBoYW5kbGVKc29uR3JvdXAsIG91dHB1dEpzb25Hcm91cCB9IGZyb20gJy4vanNvbi1ncm91cCc7XG5pbXBvcnQgeyBkZWZhdWx0c0RlZXAgfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS91dGlscyc7XG5pbXBvcnQgeyBFZmZlY3RBc3NldCwgTWF0ZXJpYWwgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBCdWlsZFRhc2tCYXNlIH0gZnJvbSAnLi4vLi4vbWFuYWdlci90YXNrLWJhc2UnO1xuaW1wb3J0IHsgY29tcGFyZVVVSUQgfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS91dGlscyc7XG5pbXBvcnQgeyBoYW5kbGVCaW5Hcm91cCwgb3V0cHV0QmluR3JvdXAgfSBmcm9tICcuL2Jpbi1ncm91cCc7XG5pbXBvcnQgeyBuZXdDb25zb2xlIH0gZnJvbSAnLi4vLi4vLi4vLi4vLi4vYmFzZS9jb25zb2xlJztcbmltcG9ydCBpMThuIGZyb20gJy4uLy4uLy4uLy4uLy4uL2Jhc2UvaTE4bic7XG5pbXBvcnQgeyBJQXNzZXQgfSBmcm9tICcuLi8uLi8uLi8uLi8uLi9hc3NldHMvQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBJQnVuZGxlT3B0aW9ucyB9IGZyb20gJy4uLy4uLy4uLy4uL0B0eXBlcyc7XG5pbXBvcnQgeyBJQnVuZGxlTWFuYWdlciwgSUJ1aWxkZXIsIElJbnRlcm5hbEJ1bmRsZUJ1aWxkT3B0aW9ucywgSUJ1aWxkSG9va3NJbmZvLCBJQnVuZGxlLCBDdXN0b21CdW5kbGVDb25maWcsIEJ1bmRsZVJlbmRlckNvbmZpZywgQnVuZGxlUGxhdGZvcm1UeXBlLCBJQnVuZGxlSW5pdE9wdGlvbnMsIElCdW5kbGVCdWlsZE9wdGlvbnMsIElCdWlsZE9wdGlvbkJhc2UgfSBmcm9tICcuLi8uLi8uLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IHBsdWdpbk1hbmFnZXIgfSBmcm9tICcuLi8uLi8uLi8uLi9tYW5hZ2VyL3BsdWdpbic7XG5pbXBvcnQgdXRpbHMgZnJvbSAnLi4vLi4vLi4vLi4vLi4vYmFzZS91dGlscyc7XG5pbXBvcnQgc2NyaXB0IGZyb20gJy4uLy4uLy4uLy4uLy4uL3NjcmlwdGluZyc7XG5pbXBvcnQgYnVpbGRlckNvbmZpZywgeyBCdWlsZEdsb2JhbEluZm8gfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS9idWlsZGVyLWNvbmZpZyc7XG5pbXBvcnQgeyBJUGx1Z2luU2NyaXB0SW5mbyB9IGZyb20gJy4uLy4uLy4uLy4uLy4uL3NjcmlwdGluZy9pbnRlcmZhY2UnO1xuaW1wb3J0IGFzc2V0UXVlcnkgZnJvbSAnLi4vLi4vLi4vLi4vLi4vYXNzZXRzL21hbmFnZXIvcXVlcnknO1xuXG5jb25zdCB7IE1BSU4sIFNUQVJUX1NDRU5FLCBJTlRFUk5BTCwgUkVTT1VSQ0VTIH0gPSBCdWlsdGluQnVuZGxlTmFtZTtcbi8vIOWPqiBCdW5kbGUg5p6E5bu65pe277yM5Y+v6LWw5q2k57G755qE55Sf5oiQ5omn6KGM5Ye95pWwXG5leHBvcnQgY2xhc3MgQnVuZGxlTWFuYWdlciBleHRlbmRzIEJ1aWxkVGFza0Jhc2UgaW1wbGVtZW50cyBJQnVuZGxlTWFuYWdlciB7XG4gICAgc3RhdGljIEJ1aWx0aW5CdW5kbGVOYW1lID0gQnVpbHRpbkJ1bmRsZU5hbWU7XG4gICAgc3RhdGljIEJ1bmRsZUNvbmZpZ3M6IFJlY29yZDxzdHJpbmcsIFJlY29yZDxzdHJpbmcsIHsgaXNSZW1vdGU6IGJvb2xlYW4sIGNvbXByZXNzaW9uVHlwZTogQnVuZGxlQ29tcHJlc3Npb25UeXBlcyB9Pj4gPSB7fTtcblxuICAgIHByaXZhdGUgX3Rhc2s/OiBJQnVpbGRlcjtcbiAgICBvcHRpb25zOiBJSW50ZXJuYWxCdW5kbGVCdWlsZE9wdGlvbnM7XG4gICAgZGVzdERpcjogc3RyaW5nO1xuICAgIHB1YmxpYyBob29rc0luZm86IElCdWlsZEhvb2tzSW5mbztcblxuICAgIGJ1bmRsZU1hcDogUmVjb3JkPHN0cmluZywgSUJ1bmRsZT4gPSB7fTtcbiAgICBidW5kbGVzOiBJQnVuZGxlW10gPSBbXTtcblxuICAgIF9wYWNBc3NldHM6IHN0cmluZ1tdID0gW107XG5cbiAgICAvLyDmjInnhafkvJjlhYjnuqfmjpLluo/ov4fnmoQgYnVuZGxlIOaVsOe7hFxuICAgIF9idW5kbGVHcm91cEluUHJpb3JpdHk/OiBBcnJheTxJQnVuZGxlW10+O1xuXG4gICAgLy8g57q555CG5Y6L57yp566h55CG5ZmoXG4gICAgaW1hZ2VDb21wcmVzc01hbmFnZXI/OiBUZXh0dXJlQ29tcHJlc3M7XG4gICAgc2NyaXB0QnVpbGRlcjogU2NyaXB0QnVpbGRlcjtcbiAgICBwYWNrUmVzdWx0czogUGFjSW5mb1tdID0gW107XG4gICAgY2FjaGU6IEJ1aWxkZXJBc3NldENhY2hlO1xuXG4gICAgcHVibGljIGhvb2tNYXAgPSB7XG4gICAgICAgIG9uQmVmb3JlQnVuZGxlSW5pdDogJ29uQmVmb3JlQnVuZGxlSW5pdCcsXG4gICAgICAgIG9uQWZ0ZXJCdW5kbGVJbml0OiAnb25BZnRlckJ1bmRsZUluaXQnLFxuICAgICAgICBvbkJlZm9yZUJ1bmRsZURhdGFUYXNrOiAnb25CZWZvcmVCdW5kbGVEYXRhVGFzaycsXG4gICAgICAgIG9uQWZ0ZXJCdW5kbGVEYXRhVGFzazogJ29uQWZ0ZXJCdW5kbGVEYXRhVGFzaycsXG4gICAgICAgIG9uQmVmb3JlQnVuZGxlQnVpbGRUYXNrOiAnb25CZWZvcmVCdW5kbGVCdWlsZFRhc2snLFxuICAgICAgICBvbkFmdGVyQnVuZGxlQnVpbGRUYXNrOiAnb25BZnRlckJ1bmRsZUJ1aWxkVGFzaycsXG4gICAgfTtcblxuICAgIC8vIOaJp+ihjOaVtOS4quaehOW7uua1geeoi+eahOmhuuW6j+a1geeoi1xuICAgIHB1YmxpYyBwaXBlbGluZTogKHN0cmluZyB8IEZ1bmN0aW9uKVtdID0gW1xuICAgICAgICB0aGlzLmluaXRPcHRpb25zLFxuICAgICAgICB0aGlzLmhvb2tNYXAub25CZWZvcmVCdW5kbGVJbml0LFxuICAgICAgICB0aGlzLmluaXRCdW5kbGUsXG4gICAgICAgIHRoaXMuaG9va01hcC5vbkFmdGVyQnVuZGxlSW5pdCxcbiAgICAgICAgdGhpcy5ob29rTWFwLm9uQmVmb3JlQnVuZGxlRGF0YVRhc2ssXG4gICAgICAgIHRoaXMuaW5pdEFzc2V0LFxuICAgICAgICB0aGlzLmJ1bmRsZURhdGFUYXNrLFxuICAgICAgICB0aGlzLmhvb2tNYXAub25BZnRlckJ1bmRsZURhdGFUYXNrLFxuICAgICAgICB0aGlzLmhvb2tNYXAub25CZWZvcmVCdW5kbGVCdWlsZFRhc2ssXG4gICAgICAgIHRoaXMuY2xlYXJCdW5kbGVEZXN0LFxuICAgICAgICB0aGlzLmJ1aWxkU2NyaXB0LFxuICAgICAgICB0aGlzLmJ1aWxkQXNzZXQsXG4gICAgICAgIHRoaXMuaG9va01hcC5vbkFmdGVyQnVuZGxlQnVpbGRUYXNrLFxuICAgICAgICB0aGlzLm91dHB1dEJ1bmRsZSxcbiAgICBdO1xuXG4gICAgZ2V0IGJ1bmRsZUdyb3VwSW5Qcmlvcml0eSgpIHtcbiAgICAgICAgaWYgKHRoaXMuX2J1bmRsZUdyb3VwSW5Qcmlvcml0eSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2J1bmRsZUdyb3VwSW5Qcmlvcml0eTtcbiAgICAgICAgfVxuICAgICAgICAvLyBidW5kbGUg5oyJ5LyY5YWI57qn5YiG57uEXG4gICAgICAgIGxldCBidW5kbGVHcm91cEluUHJpb3JpdHkgPSBuZXcgQXJyYXk8SUJ1bmRsZVtdPigyMSk7XG4gICAgICAgIHRoaXMuYnVuZGxlcy5mb3JFYWNoKChidW5kbGUpID0+IHtcbiAgICAgICAgICAgIGlmICghYnVuZGxlR3JvdXBJblByaW9yaXR5W2J1bmRsZS5wcmlvcml0eSAtIDFdKSB7XG4gICAgICAgICAgICAgICAgYnVuZGxlR3JvdXBJblByaW9yaXR5W2J1bmRsZS5wcmlvcml0eSAtIDFdID0gW107XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBidW5kbGVHcm91cEluUHJpb3JpdHlbYnVuZGxlLnByaW9yaXR5IC0gMV0ucHVzaChidW5kbGUpO1xuICAgICAgICB9KTtcbiAgICAgICAgYnVuZGxlR3JvdXBJblByaW9yaXR5ID0gYnVuZGxlR3JvdXBJblByaW9yaXR5LmZpbHRlcigoZ3JvdXApID0+IGdyb3VwKS5yZXZlcnNlKCk7XG4gICAgICAgIHRoaXMuX2J1bmRsZUdyb3VwSW5Qcmlvcml0eSA9IGJ1bmRsZUdyb3VwSW5Qcmlvcml0eTtcbiAgICAgICAgcmV0dXJuIGJ1bmRsZUdyb3VwSW5Qcmlvcml0eTtcblxuICAgIH1cblxuICAgIHN0YXRpYyBpbnRlcm5hbEJ1bmRsZVByaW9yaXR5OiBSZWNvcmQ8c3RyaW5nLCBudW1iZXI+ID0ge1xuICAgICAgICBbTUFJTl06IDcsXG4gICAgICAgIFtTVEFSVF9TQ0VORV06IDIwLFxuICAgICAgICBbSU5URVJOQUxdOiAyMSxcbiAgICAgICAgW1JFU09VUkNFU106IDgsXG4gICAgfTtcblxuICAgIHByaXZhdGUgY29uc3RydWN0b3Iob3B0aW9uczogSUJ1aWxkT3B0aW9uQmFzZSwgaW1hZ2VDb21wcmVzc01hbmFnZXI6IFRleHR1cmVDb21wcmVzcyB8IG51bGwsIHRhc2s/OiBJQnVpbGRlcikge1xuICAgICAgICBzdXBlcihvcHRpb25zLnRhc2tJZCEsICdCdW5kbGUgVGFzaycpO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRPRE8g6KGl5YWoIG9wdGlvbnMg5Li6IElJbnRlcm5hbEJ1bmRsZUJ1aWxkT3B0aW9uc1xuICAgICAgICB0aGlzLm9wdGlvbnMgPSBvcHRpb25zIGFzIElJbnRlcm5hbEJ1bmRsZUJ1aWxkT3B0aW9ucztcbiAgICAgICAgaWYgKGltYWdlQ29tcHJlc3NNYW5hZ2VyKSB7XG4gICAgICAgICAgICB0aGlzLmltYWdlQ29tcHJlc3NNYW5hZ2VyID0gaW1hZ2VDb21wcmVzc01hbmFnZXI7XG4gICAgICAgICAgICBpbWFnZUNvbXByZXNzTWFuYWdlci5vbigndXBkYXRlLXByb2dyZXNzJywgKG1lc3NhZ2UpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MobWVzc2FnZSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLl90YXNrID0gdGFzaztcbiAgICAgICAgdGhpcy5kZXN0RGlyID0gdGhpcy5vcHRpb25zLmRlc3QgJiYgdXRpbHMuUGF0aC5yZXNvbHZlVG9SYXcodGhpcy5vcHRpb25zLmRlc3QpIHx8IGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LCAnYnVpbGQnLCAnYXNzZXRCdW5kbGUnKTtcbiAgICAgICAgdGhpcy5zY3JpcHRCdWlsZGVyID0gbmV3IFNjcmlwdEJ1aWxkZXIoKTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICB0aGlzLmNhY2hlID0gdGFzayA/IHRhc2suY2FjaGUgOiBuZXcgQnVpbGRlckFzc2V0Q2FjaGUoKTtcbiAgICAgICAgdGhpcy5ob29rc0luZm8gPSB0YXNrID8gdGFzay5ob29rc0luZm8gOiBwbHVnaW5NYW5hZ2VyLmdldEhvb2tzSW5mbyh0aGlzLm9wdGlvbnMucGxhdGZvcm0pO1xuICAgIH1cblxuICAgIHN0YXRpYyBhc3luYyBjcmVhdGUob3B0aW9uczogSUJ1aWxkT3B0aW9uQmFzZSwgdGFzaz86IElCdWlsZGVyKSB7XG4gICAgICAgIGlmICghb3B0aW9ucy5za2lwQ29tcHJlc3NUZXh0dXJlKSB7XG4gICAgICAgICAgICBjb25zdCB7IFRleHR1cmVDb21wcmVzcyB9ID0gYXdhaXQgaW1wb3J0KCcuLi90ZXh0dXJlLWNvbXByZXNzJyk7XG4gICAgICAgICAgICBjb25zdCBpbWFnZUNvbXByZXNzTWFuYWdlciA9IG5ldyBUZXh0dXJlQ29tcHJlc3Mob3B0aW9ucy5wbGF0Zm9ybSwgb3B0aW9ucy51c2VDYWNoZUNvbmZpZz8udGV4dHVyZUNvbXByZXNzKTtcbiAgICAgICAgICAgIHJldHVybiBuZXcgQnVuZGxlTWFuYWdlcihvcHRpb25zLCBpbWFnZUNvbXByZXNzTWFuYWdlciwgdGFzayk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG5ldyBCdW5kbGVNYW5hZ2VyKG9wdGlvbnMsIG51bGwsIHRhc2spO1xuICAgIH1cblxuICAgIGFzeW5jIGxvYWRTY3JpcHQoc2NyaXB0VXVpZHM6IHN0cmluZ1tdLCBwbHVnaW5TY3JpcHRzOiBJUGx1Z2luU2NyaXB0SW5mb1tdKSB7XG4gICAgICAgIGlmICh0aGlzLm9wdGlvbnMucHJldmlldykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGF3YWl0IHNjcmlwdC5sb2FkU2NyaXB0KHNjcmlwdFV1aWRzLCBwbHVnaW5TY3JpcHRzKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDliJ3lp4vljJbpobnnm67orr7nva7nmoTkuIDkupsgYnVuZGxlIOmFjee9ruS/oeaBr1xuICAgICAqL1xuICAgIHN0YXRpYyBhc3luYyBpbml0U3RhdGljQnVuZGxlQ29uZmlnKCkge1xuICAgICAgICBjb25zdCBidW5kbGVDb25maWc6IFJlY29yZDxzdHJpbmcsIEN1c3RvbUJ1bmRsZUNvbmZpZz4gPSAoYXdhaXQgYnVpbGRlckNvbmZpZy5nZXRQcm9qZWN0KCdidW5kbGVDb25maWcuY3VzdG9tJykpIHx8IHt9O1xuICAgICAgICBpZiAoIWJ1bmRsZUNvbmZpZy5kZWZhdWx0KSB7XG4gICAgICAgICAgICBidW5kbGVDb25maWcuZGVmYXVsdCA9IERlZmF1bHRCdW5kbGVDb25maWc7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcmVzOiBSZWNvcmQ8c3RyaW5nLCBhbnk+ID0ge307XG4gICAgICAgIE9iamVjdC5rZXlzKGJ1bmRsZUNvbmZpZykuZm9yRWFjaCgoSUQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNvbmZpZ3MgPSBidW5kbGVDb25maWdbSURdLmNvbmZpZ3M7XG4gICAgICAgICAgICByZXNbSURdID0ge307XG4gICAgICAgICAgICBPYmplY3Qua2V5cyhjb25maWdzKS5mb3JFYWNoKChwbGF0Zm9ybVR5cGUpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBwbGF0Zm9ybU9wdGlvbiA9IHRyYW5zZm9ybVBsYXRmb3JtU2V0dGluZ3MoY29uZmlnc1twbGF0Zm9ybVR5cGUgYXMgQnVuZGxlUGxhdGZvcm1UeXBlXSwgcGx1Z2luTWFuYWdlci5idW5kbGVDb25maWdzKTtcbiAgICAgICAgICAgICAgICBPYmplY3QuYXNzaWduKHJlc1tJRF0sIHBsYXRmb3JtT3B0aW9uKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICAgICAgQnVuZGxlTWFuYWdlci5CdW5kbGVDb25maWdzID0gcmVzO1xuICAgIH1cblxuICAgIGdldFVzZXJDb25maWcoSUQgPSAnZGVmYXVsdCcpIHtcbiAgICAgICAgY29uc3QgY29uZmlnTWFwID0gQnVuZGxlTWFuYWdlci5CdW5kbGVDb25maWdzW0lEXTtcbiAgICAgICAgaWYgKCFjb25maWdNYXApIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGNvbmZpZ01hcFt0aGlzLm9wdGlvbnMucGxhdGZvcm1dO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWvuSBvcHRpb25zIOS4iueahOaVsOaNruWBmuihpeWFqOWkhOeQhlxuICAgICAqL1xuICAgIGFzeW5jIGluaXRPcHRpb25zKCkge1xuICAgICAgICB0aGlzLm9wdGlvbnMucGxhdGZvcm1UeXBlID0gcGx1Z2luTWFuYWdlci5wbGF0Zm9ybUNvbmZpZ1t0aGlzLm9wdGlvbnMucGxhdGZvcm1dLnBsYXRmb3JtVHlwZTtcbiAgICAgICAgdGhpcy5vcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0gPSB7XG4gICAgICAgICAgICBleHBlcmltZW50YWxFcmFzZU1vZHVsZXM6IHRoaXMub3B0aW9ucy5leHBlcmltZW50YWxFcmFzZU1vZHVsZXMsXG4gICAgICAgICAgICBvdXRwdXROYW1lOiAncHJvamVjdCcsXG4gICAgICAgICAgICBmbGFnczoge1xuICAgICAgICAgICAgICAgIERFQlVHOiAhIXRoaXMub3B0aW9ucy5kZWJ1ZyxcbiAgICAgICAgICAgICAgICAuLi50aGlzLm9wdGlvbnMuZmxhZ3MsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgcG9seWZpbGxzOiB0aGlzLm9wdGlvbnMucG9seWZpbGxzLFxuICAgICAgICAgICAgaG90TW9kdWxlUmVsb2FkOiBmYWxzZSxcbiAgICAgICAgICAgIHBsYXRmb3JtOiB0aGlzLm9wdGlvbnMucGxhdGZvcm1UeXBlIHx8ICdJTlZBTElEX1BMQVRGT1JNJywgLy8gdjMuOC42IOW8gOWniyBjY2J1aWxkIOaUr+aMgSAnSU5WQUxJRF9QTEFURk9STScg6KGo56S65peg5pWI5bmz5Y+w77yM6Ziy5q2i5LmL5YmN5Yid5aeL5YyW5Li6ICdIVE1MNScg5ZCO77yM5bmz5Y+w5o+S5Lu25b+Y6K6w6KaG55uWIHBsYXRmb3JtIOWPguaVsOWvvOiHtOi1sCAnSFRNTDUnIOeahOW8leaTjuaJk+WMhea1geeoi+WvvOiHtOeahOi+g+mavuaOkuafpeeahOmXrumimFxuICAgICAgICAgICAgY29tbW9uRGlyOiAnJyxcbiAgICAgICAgICAgIGJ1bmRsZUNvbW1vbkNodW5rOiB0aGlzLm9wdGlvbnMuYnVuZGxlQ29tbW9uQ2h1bmsgPz8gZmFsc2UsXG4gICAgICAgIH07XG5cbiAgICAgICAgdGhpcy5vcHRpb25zLmFzc2V0U2VyaWFsaXplT3B0aW9ucyA9IHtcbiAgICAgICAgICAgICdjYy5FZmZlY3RBc3NldCc6IHtcbiAgICAgICAgICAgICAgICBnbHNsMTogdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdnZngtd2ViZ2wnKSxcbiAgICAgICAgICAgICAgICBnbHNsMzogdGhpcy5vcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdnZngtd2ViZ2wyJyksXG4gICAgICAgICAgICAgICAgZ2xzbDQ6IGZhbHNlLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICBjbGVhckJ1bmRsZURlc3QoKSB7XG4gICAgICAgIHRoaXMuYnVuZGxlcy5mb3JFYWNoKChidW5kbGUpID0+IHtcbiAgICAgICAgICAgIGlmIChidW5kbGUub3V0cHV0KSB7XG4gICAgICAgICAgICAgICAgZW1wdHlEaXJTeW5jKGJ1bmRsZS5kZXN0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yid5aeL5YyW5pW055CG6LWE5rqQ5YiX6KGoXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGluaXRBc3NldCgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0QnVuZGxlUm9vdEFzc2V0cygpO1xuICAgICAgICAvLyDpnIDopoHlnKggdGhpcy5jYWNoZSDliJ3lp4vljJblkI7kuYvlkI7miafooYxcbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkU2NyaXB0KHRoaXMuY2FjaGUuc2NyaXB0VXVpZHMsIGFzc2V0UXVlcnkucXVlcnlTb3J0ZWRQbHVnaW5zKCkpO1xuICAgICAgICBhd2FpdCB0aGlzLmluaXRCdW5kbGVTaGFyZUFzc2V0cygpO1xuICAgICAgICBhd2FpdCB0aGlzLmluaXRCdW5kbGVDb25maWcoKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgaW5pdEJ1bmRsZUNvbmZpZygpIHtcbiAgICAgICAgZm9yIChjb25zdCBidW5kbGUgb2YgdGhpcy5idW5kbGVzKSB7XG4gICAgICAgICAgICAvLyBUT0RPIOW6n+W8gyBidW5kbGUg55qEIGNvbmZpZyDnu5PmnoTvvIzovpPlh7ogY29uZmlnIOaXtuWNs+aXtuaVtOeQhuWNs+WPr1xuICAgICAgICAgICAgLy8g5q2k5aSE55qE5pW055CG5a6e6ZmF5LiK5LuF5Li66aKE6KeI5pyN5YqhXG4gICAgICAgICAgICBidW5kbGUuaW5pdENvbmZpZygpO1xuICAgICAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5wcmV2aWV3KSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgYnVuZGxlLmluaXRBc3NldFBhdGhzKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgYnVpbGRBc3NldCgpIHtcbiAgICAgICAgLy8g5YWI6Ieq5Yqo5Zu+6ZuG5YaN57q555CG5Y6L57ypXG4gICAgICAgIGF3YWl0IHRoaXMucGFja0ltYWdlKCk7XG4gICAgICAgIGF3YWl0IHRoaXMuY29tcHJlc3NJbWFnZSgpO1xuICAgICAgICBhd2FpdCB0aGlzLm91dHB1dEFzc2V0cygpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOeLrOeri+aehOW7uiBCdW5kbGUg5pe26LCD55SoXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIHJ1bigpIHtcbiAgICAgICAgLy8g54us56uL5p6E5bu6IEJ1bmRsZSDml7bvvIzkuI3og73mir3lj5blhazlhbHohJrmnKzliLAgc3JjXG4gICAgICAgIHRoaXMub3B0aW9ucy5idW5kbGVDb21tb25DaHVuayA9IHRydWU7XG4gICAgICAgIGF3YWl0IHRoaXMucnVuQWxsVGFzaygpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgb3V0cHV0QnVuZGxlKCkge1xuICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoJ091dHB1dCBhc3NldCBpbiBidW5kbGVzIHN0YXJ0Jyk7XG4gICAgICAgIGF3YWl0IFByb21pc2UuYWxsKHRoaXMuYnVuZGxlcy5tYXAoYXN5bmMgKGJ1bmRsZSkgPT4ge1xuICAgICAgICAgICAgaWYgKCFidW5kbGUub3V0cHV0KSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXdhaXQgYnVuZGxlLmJ1aWxkKCk7XG4gICAgICAgIH0pKTtcbiAgICAgICAgdGhpcy51cGRhdGVQcm9jZXNzKCdPdXRwdXQgYXNzZXQgaW4gYnVuZGxlcyBzdWNjZXNzJyk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhZGRCdW5kbGUob3B0aW9uczogSUJ1bmRsZUluaXRPcHRpb25zKSB7XG4gICAgICAgIGlmICh0aGlzLmJ1bmRsZU1hcFtvcHRpb25zLm5hbWVdKSB7XG4gICAgICAgICAgICBjb25zdCBuZXdOYW1lID0gb3B0aW9ucy5uYW1lICsgRGF0ZS5ub3coKTtcbiAgICAgICAgICAgIC8vIEJ1bmRsZSDph43lkI3kvJrlr7zoh7TohJrmnKzlhoXliqjmgIHliqDovb3lh7rplJnvvIzpnIDopoHlj4rml7bmj5DnpLpcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoaTE4bi50KCdidWlsZGVyLmFzc2V0X2J1bmRsZS5kdXBsaWNhdGVfbmFtZV9tZXNzYWdlZF9hdXRvX3JlbmFtZScsIHtcbiAgICAgICAgICAgICAgICBuYW1lOiBvcHRpb25zLm5hbWUsXG4gICAgICAgICAgICAgICAgbmV3TmFtZSxcbiAgICAgICAgICAgICAgICB1cmw6IHRoaXMuYnVuZGxlTWFwW29wdGlvbnMubmFtZV0ucm9vdCxcbiAgICAgICAgICAgICAgICBuZXdVcmw6IG9wdGlvbnMucm9vdCxcbiAgICAgICAgICAgIH0pKTtcbiAgICAgICAgICAgIG9wdGlvbnMubmFtZSA9IG5ld05hbWU7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5idW5kbGVNYXBbb3B0aW9ucy5uYW1lXSA9IG5ldyBCdW5kbGUob3B0aW9ucyk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBnZXREZWZhdWx0QnVuZGxlQ29uZmlnKG5hbWU6IHN0cmluZyk6IElCdW5kbGVJbml0T3B0aW9ucyB7XG4gICAgICAgIGNvbnN0IGRlc3QgPSBqb2luKHRoaXMuZGVzdERpciwgbmFtZSk7XG4gICAgICAgIGNvbnN0IGRlZmF1bHRQcmlvcml0eTogbnVtYmVyID0gQnVuZGxlTWFuYWdlci5pbnRlcm5hbEJ1bmRsZVByaW9yaXR5W25hbWVdO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgbmFtZSxcbiAgICAgICAgICAgIGRlc3QsXG4gICAgICAgICAgICByb290OiAnJyxcbiAgICAgICAgICAgIHNjcmlwdERlc3Q6IGpvaW4oZGVzdCwgQnVpbGRHbG9iYWxJbmZvLlNDUklQVF9OQU1FKSxcbiAgICAgICAgICAgIHByaW9yaXR5OiBkZWZhdWx0UHJpb3JpdHkgfHwgMSxcbiAgICAgICAgICAgIGNvbXByZXNzaW9uVHlwZTogQnVuZGxlQ29tcHJlc3Npb25UeXBlcy5NRVJHRV9ERVAsXG4gICAgICAgICAgICBpc1JlbW90ZTogZmFsc2UsXG4gICAgICAgICAgICBtZDVDYWNoZTogdGhpcy5vcHRpb25zLm1kNUNhY2hlLFxuICAgICAgICAgICAgZGVidWc6IHRoaXMub3B0aW9ucy5kZWJ1ZyxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmoLnmja7lj4LmlbDliJ3lp4vljJbkuIDkupvkv6Hmga/phY3nva7vvIzmlbTnkIbmiYDmnInnmoQgYnVuZGxlIOWIhue7hOS/oeaBr1xuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBpbml0QnVuZGxlKCkge1xuICAgICAgICBhd2FpdCBCdW5kbGVNYW5hZ2VyLmluaXRTdGF0aWNCdW5kbGVDb25maWcoKTtcbiAgICAgICAgY29uc3Qgb3B0aW9ucyA9IHRoaXMub3B0aW9ucztcbiAgICAgICAgY29uc3QgY29jb3NCdW5kbGVzOiBzdHJpbmdbXSA9IFtNQUlOLCBTVEFSVF9TQ0VORSwgSU5URVJOQUxdO1xuICAgICAgICBjb25zdCBpbnRlcm5hbEJ1bmRsZUNvbmZpZ01hcDogUmVjb3JkPHN0cmluZywgSUJ1bmRsZU9wdGlvbnM+ID0ge307XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcygnSW5pdCBhbGwgYnVuZGxlcyBzdGFydC4uLicpO1xuICAgICAgICBjb25zdCBidW5kbGVBc3NldHMgPSBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5xdWVyeUFzc2V0c0J5T3B0aW9ucyh7IGlzQnVuZGxlOiB0cnVlIH0pO1xuICAgICAgICBvcHRpb25zLmJ1bmRsZUNvbmZpZ3MgPSBvcHRpb25zLmJ1bmRsZUNvbmZpZ3MgfHwgW107XG4gICAgICAgIC8vIOaVtOeQhuaJgOacieeahCBidW5kbGUg5L+h5oGvXG4gICAgICAgIGlmIChvcHRpb25zLmJ1bmRsZUNvbmZpZ3MubGVuZ3RoKSB7XG4gICAgICAgICAgICBvcHRpb25zLmJ1bmRsZUNvbmZpZ3MuZm9yRWFjaCgoY3VzdG9tQ29uZmlnKSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKGNvY29zQnVuZGxlcy5pbmNsdWRlcyhjdXN0b21Db25maWcubmFtZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgaW50ZXJuYWxCdW5kbGVDb25maWdNYXBbY3VzdG9tQ29uZmlnLm5hbWVdID0gY3VzdG9tQ29uZmlnO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNvbnN0IGNvbmZpZyA9IHRoaXMucGF0Y2hQcm9qZWN0QnVuZGxlQ29uZmlnKGN1c3RvbUNvbmZpZyk7XG4gICAgICAgICAgICAgICAgaWYgKCFjb25maWcpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS53YXJuKCdJbnZhbGlkIGJ1bmRsZSBjb25maWc6ICcsIGN1c3RvbUNvbmZpZyk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgdGhpcy5hZGRCdW5kbGUoY29uZmlnKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG90aGVyQnVuZGxlT3V0cHV0ID0gb3B0aW9ucy5idW5kbGVDb25maWdzLmxlbmd0aCA/IGZhbHNlIDogKHRoaXMuX3Rhc2sgPyB0cnVlIDogZmFsc2UpO1xuICAgICAgICBpZiAoIW9wdGlvbnMuYnVpbGRCdW5kbGVPbmx5KSB7XG4gICAgICAgICAgICAvLyDpnZ7lj6ogQnVuZGxlIOaehOW7uuaooeW8j+S4i++8jOmcgOimgeihpeWFqOWFtuS7lumhueebruWGheWtmOWcqOeahCBidW5kbGUg5L+h5oGvXG4gICAgICAgICAgICBidW5kbGVBc3NldHMuZm9yRWFjaCgoYXNzZXRJbmZvKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgY29uZmlnID0gdGhpcy5wYXRjaFByb2plY3RCdW5kbGVDb25maWcoe1xuICAgICAgICAgICAgICAgICAgICByb290OiBhc3NldEluZm8udXJsLFxuICAgICAgICAgICAgICAgICAgICBuYW1lOiAnJyxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICBpZiAoIWNvbmZpZyB8fCB0aGlzLmJ1bmRsZU1hcFtjb25maWcubmFtZV0pIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25maWcub3V0cHV0ID0gb3RoZXJCdW5kbGVPdXRwdXQ7XG4gICAgICAgICAgICAgICAgdGhpcy5hZGRCdW5kbGUoY29uZmlnKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIC8vIOato+W4uOaehOW7uuaooeW8j++8jOaIluiAheS7heaehOW7uiBCdW5kbGUg5qih5byP5pyJ5YaF572uIEJ1bmRsZSDnmoToh6rlrprkuYnphY3nva7miY3oh6rliqjooaXlhahcbiAgICAgICAgaWYgKCFvcHRpb25zLmJ1aWxkQnVuZGxlT25seSB8fCBPYmplY3Qua2V5cyhpbnRlcm5hbEJ1bmRsZUNvbmZpZ01hcCkubGVuZ3RoKSB7XG4gICAgICAgICAgICAvLyDmo4Dmn6XloavlhYXnvJbovpHlmajlhoXnva4gQnVuZGxlXG4gICAgICAgICAgICB0aGlzLmluaXRJbnRlcm5hbEJ1bmRsZUNvbmZpZ3MoaW50ZXJuYWxCdW5kbGVDb25maWdNYXApO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuYnVuZGxlcyA9IE9iamVjdC52YWx1ZXModGhpcy5idW5kbGVNYXApLnNvcnQoKGJ1bmRsZUEsIGJ1bmRsZUIpID0+IHtcbiAgICAgICAgICAgIHJldHVybiAoYnVuZGxlQi5wcmlvcml0eSAtIGJ1bmRsZUEucHJpb3JpdHkpIHx8IGNvbXBhcmVVVUlEKGJ1bmRsZUEubmFtZSwgYnVuZGxlQi5uYW1lKTtcbiAgICAgICAgfSk7XG4gICAgICAgIC8vIOWtmOWcqCBidW5kbGVDb25maWdzIOaXtu+8jOWmguaenOW+queOr+WujOayoeacieiOt+WPluWIsOS7u+S9lSBidW5kbGUg5YiZ5Luj6KGo6YWN572u5pyJ6K+v77yM6ZyA6KaB5oql6ZSZ5Lit5patXG4gICAgICAgIGlmICghdGhpcy5idW5kbGVzLmxlbmd0aCkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdJbnZhbGlkIGJ1bmRsZSBjb25maWcsIHBsZWFzZSBjaGVjayB5b3VyIGJ1bmRsZSBjb25maWcnKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoYE51bSBvZiBidW5kbGVzOiAke3RoaXMuYnVuZGxlcy5sZW5ndGh9Li4uYCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yid5aeL5YyW5YaF572uIEJ1bmRsZe+8iOeUseS6juS4gOS6m+WOhuWPsueahCBidW5kbGUg6KGM5Li66YWN572u77yM5YaF572uIEJ1bmRsZSDnmoTphY3nva7pnIDopoHljZXni6zlpITnkIbvvIlcbiAgICAgKi9cbiAgICBwcml2YXRlIGluaXRJbnRlcm5hbEJ1bmRsZUNvbmZpZ3MoaW50ZXJuYWxCdW5kbGVDb25maWdNYXA6IFJlY29yZDxzdHJpbmcsIElCdW5kbGVPcHRpb25zPikge1xuICAgICAgICAvLyDms6jmhI/pobrluo/vvIxTVEFSVF9TQ0VORSwgSU5URVJOQUwg55qE6buY6K6k6YWN572u5Lya5Y+W6IeqIE1BSU4g55qE6YWN572uXG4gICAgICAgIGNvbnN0IGNvY29zQnVuZGxlczogc3RyaW5nW10gPSBbTUFJTiwgU1RBUlRfU0NFTkUsIElOVEVSTkFMXTtcbiAgICAgICAgY29uc3Qgb3V0cHV0ID0gdGhpcy5vcHRpb25zLmJ1aWxkQnVuZGxlT25seSA/IGZhbHNlIDogdHJ1ZTtcblxuICAgICAgICBjb2Nvc0J1bmRsZXMuZm9yRWFjaCgobmFtZSkgPT4ge1xuICAgICAgICAgICAgaWYgKG5hbWUgPT09IFNUQVJUX1NDRU5FICYmICF0aGlzLm9wdGlvbnMuc3RhcnRTY2VuZUFzc2V0QnVuZGxlICYmICFpbnRlcm5hbEJ1bmRsZUNvbmZpZ01hcFtuYW1lXSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh0aGlzLm9wdGlvbnMuYnVpbGRCdW5kbGVPbmx5ICYmICFpbnRlcm5hbEJ1bmRsZUNvbmZpZ01hcFtuYW1lXSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGxldCBjb25maWc6IElCdW5kbGVJbml0T3B0aW9ucyA9IHRoaXMuZ2V0RGVmYXVsdEJ1bmRsZUNvbmZpZyhuYW1lKTtcbiAgICAgICAgICAgIGNvbnN0IGN1c3RvbUNvbmZpZzogSUJ1bmRsZU9wdGlvbnMgPSBpbnRlcm5hbEJ1bmRsZUNvbmZpZ01hcFtuYW1lXSB8fCB7IG5hbWUgfTtcbiAgICAgICAgICAgIGNvbmZpZyA9IGRlZmF1bHRzRGVlcChPYmplY3QuYXNzaWduKHt9LCBjdXN0b21Db25maWcpLCBjb25maWcpO1xuICAgICAgICAgICAgLy8g5pW055CG5ZCO55qE5pWw5o2u77yM5YW25LuW5YaF572uIEJ1bmRsZSDlj6/og73kvJrlho3mrKHkvb/nlKjvvIzpnIDopoHlrZjliLAgaW50ZXJuYWxCdW5kbGVDb25maWdNYXBcbiAgICAgICAgICAgIGludGVybmFsQnVuZGxlQ29uZmlnTWFwW25hbWVdID0gY29uZmlnO1xuICAgICAgICAgICAgY29uZmlnLm91dHB1dCA9IGN1c3RvbUNvbmZpZy5vdXRwdXQgPz8gb3V0cHV0O1xuICAgICAgICAgICAgaWYgKGN1c3RvbUNvbmZpZy5uYW1lID09PSBNQUlOKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaXNSZW1vdGUgPSB0aGlzLm9wdGlvbnMubWFpbkJ1bmRsZUlzUmVtb3RlO1xuICAgICAgICAgICAgICAgIC8vIOWmguacqumFjee9rui/nOeoi+acjeWKoeWZqOWcsOWdgO+8jOWPlua2iOS4u+WMheeahOi/nOeoi+WMhemFjee9ru+8jOmcgOimgeWvvOWHuueahCBidW5kbGUg5omN6K2m5ZGKXG4gICAgICAgICAgICAgICAgaWYgKGN1c3RvbUNvbmZpZy5vdXRwdXQgJiYgaXNSZW1vdGUgJiYgIXRoaXMub3B0aW9ucy5zZXJ2ZXIgJiYgIXRoaXMub3B0aW9ucy5wcmV2aWV3KSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihpMThuLnQoJ2J1aWxkZXIud2Fybi5hc3NldF9idW5kbGVfaXNfcmVtb3RlX2ludmFsaWQnLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICBkaXJlY3RvcnlOYW1lOiAnbWFpbicsXG4gICAgICAgICAgICAgICAgICAgIH0pKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uZmlnLmlzUmVtb3RlID0gY3VzdG9tQ29uZmlnLmlzUmVtb3RlIHx8IGlzUmVtb3RlO1xuICAgICAgICAgICAgICAgIGNvbmZpZy5jb21wcmVzc2lvblR5cGUgPSBjdXN0b21Db25maWcuY29tcHJlc3Npb25UeXBlIHx8IHRoaXMub3B0aW9ucy5tYWluQnVuZGxlQ29tcHJlc3Npb25UeXBlO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAvLyBTVEFSVF9TQ0VORSwgSU5URVJOQUwg55qE6buY6K6k6YWN572u5piv5qC55o2u5a6e6ZmF55qE6aG555uu57uP6aqM6K6+5a6a55qE5LiA5aWX6KeE5YiZXG4gICAgICAgICAgICAgICAgY29uZmlnLmlzUmVtb3RlID0gISEoY3VzdG9tQ29uZmlnLmlzUmVtb3RlID8/ICh0aGlzLm9wdGlvbnMuc3RhcnRTY2VuZUFzc2V0QnVuZGxlID8gZmFsc2UgOiBpbnRlcm5hbEJ1bmRsZUNvbmZpZ01hcFtNQUlOXS5pc1JlbW90ZSkpO1xuICAgICAgICAgICAgICAgIGlmICghY3VzdG9tQ29uZmlnLmNvbXByZXNzaW9uVHlwZSkge1xuICAgICAgICAgICAgICAgICAgICBjb25maWcuY29tcHJlc3Npb25UeXBlID0gKHRoaXMub3B0aW9ucy5zdGFydFNjZW5lQXNzZXRCdW5kbGUgfHwgaW50ZXJuYWxCdW5kbGVDb25maWdNYXBbTUFJTl0uY29tcHJlc3Npb25UeXBlID09PSBCdW5kbGVDb21wcmVzc2lvblR5cGVzLk1FUkdFX0RFUCkgP1xuICAgICAgICAgICAgICAgICAgICAgICAgQnVuZGxlQ29tcHJlc3Npb25UeXBlcy5NRVJHRV9BTExfSlNPTiA6IGludGVybmFsQnVuZGxlQ29uZmlnTWFwW01BSU5dLmNvbXByZXNzaW9uVHlwZSE7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gVE9ETyDmj5Dlj5bku6Xlj4rljZXlhYPmtYvor5XvvIzlkI7nu63mraTphY3nva7ov5jkvJrosIPmlbTvvIzkuLTml7blpITnkIZcbiAgICAgICAgICAgIGlmICghY3VzdG9tQ29uZmlnLmRlc3QgJiYgY29uZmlnLmNvbXByZXNzaW9uVHlwZSA9PT0gJ3N1YnBhY2thZ2UnKSB7XG4gICAgICAgICAgICAgICAgY29uZmlnLmRlc3QgPSBqb2luKGRpcm5hbWUodGhpcy5kZXN0RGlyKSwgQnVpbGRHbG9iYWxJbmZvLlNVQlBBQ0tBR0VTX0hFQURFUiwgY29uZmlnLm5hbWUpO1xuICAgICAgICAgICAgICAgIGNvbmZpZy5zY3JpcHREZXN0ID0gam9pbihjb25maWcuZGVzdCwgQnVpbGRHbG9iYWxJbmZvLlNDUklQVF9OQU1FKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWN1c3RvbUNvbmZpZy5kZXN0KSB7XG4gICAgICAgICAgICAgICAgY29uZmlnLmRlc3QgPSBjb25maWcuaXNSZW1vdGUgPyBqb2luKGRpcm5hbWUodGhpcy5kZXN0RGlyKSwgQnVpbGRHbG9iYWxJbmZvLlJFTU9URV9IRUFERVIsIGNvbmZpZy5uYW1lKSA6IGpvaW4odGhpcy5kZXN0RGlyLCBjb25maWcubmFtZSk7XG4gICAgICAgICAgICAgICAgY29uZmlnLnNjcmlwdERlc3QgPSBqb2luKGNvbmZpZy5kZXN0LCBCdWlsZEdsb2JhbEluZm8uU0NSSVBUX05BTUUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKCh0aGlzLm9wdGlvbnMubW92ZVJlbW90ZUJ1bmRsZVNjcmlwdCAmJiBjb25maWcuaXNSZW1vdGUpICYmICFjdXN0b21Db25maWcuc2NyaXB0RGVzdCkge1xuICAgICAgICAgICAgICAgIGNvbmZpZy5zY3JpcHREZXN0ID0gdGhpcy5fdGFzayA/IGpvaW4odGhpcy5fdGFzay5yZXN1bHQucGF0aHMuYnVuZGxlU2NyaXB0cywgY29uZmlnLm5hbWUsIEJ1aWxkR2xvYmFsSW5mby5TQ1JJUFRfTkFNRSkgOiBqb2luKGNvbmZpZy5kZXN0LCBCdWlsZEdsb2JhbEluZm8uU0NSSVBUX05BTUUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICB0aGlzLmFkZEJ1bmRsZShjb25maWcpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDloavlhYXmiJDlrozmlbTlj6/nlKjnmoTpobnnm64gQnVuZGxlIOmFjee9ru+8iOS8oOWFpeiHquWumuS5iemFjee9riA+IEJ1bmRsZSDmlofku7blpLnphY3nva4gPiDpu5jorqTphY3nva7vvIlcbiAgICAgKiBAcGFyYW0gY3VzdG9tQ29uZmlnIFxuICAgICAqIEByZXR1cm5zIElCdW5kbGVJbml0T3B0aW9ucyB8IG51bGxcbiAgICAgKi9cbiAgICBwcml2YXRlIHBhdGNoUHJvamVjdEJ1bmRsZUNvbmZpZyhjdXN0b21Db25maWc6IFBhcnRpYWw8SUJ1bmRsZU9wdGlvbnM+KTogSUJ1bmRsZUluaXRPcHRpb25zIHwgbnVsbCB7XG4gICAgICAgIC8vIOmdnuWGhee9riBCdW5kbGUg55qE6YWN572u5b+F6aG75aGr5YaZIHJvb3Qg6YCJ6aG5XG4gICAgICAgIGlmICghY3VzdG9tQ29uZmlnLnJvb3QpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoYEludmFsaWQgQnVuZGxlIGNvbmZpZyB3aXRoIGJ1bmRsZSByb290OiR7Y3VzdG9tQ29uZmlnLnJvb3R9YCk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB1dWlkID0gYnVpbGRBc3NldExpYnJhcnkudXJsMnV1aWQoY3VzdG9tQ29uZmlnLnJvb3QpO1xuICAgICAgICBpZiAoIXV1aWQpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoYEludmFsaWQgQnVuZGxlIGNvbmZpZyB3aXRoIGJ1bmRsZSAke2N1c3RvbUNvbmZpZy5yb290fWApO1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhc3NldEluZm8gPSBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldCh1dWlkKTtcbiAgICAgICAgaWYgKCFhc3NldEluZm8pIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoYEludmFsaWQgQnVuZGxlIGNvbmZpZyB3aXRoIGJ1bmRsZSAke2N1c3RvbUNvbmZpZy5yb290fWApO1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB7IGJ1bmRsZUZpbHRlckNvbmZpZywgcHJpb3JpdHksIGJ1bmRsZUNvbmZpZ0lELCBidW5kbGVOYW1lIH0gPSBhc3NldEluZm8ubWV0YS51c2VyRGF0YTtcbiAgICAgICAgY29uc3QgbmFtZSA9IGN1c3RvbUNvbmZpZy5uYW1lIHx8IGJ1bmRsZU5hbWUgfHwgZ2V0QnVuZGxlRGVmYXVsdE5hbWUoYXNzZXRJbmZvKTtcbiAgICAgICAgY29uc3QgdXNlckJ1bmRsZUNvbmZpZyA9IHRoaXMuZ2V0VXNlckNvbmZpZyhidW5kbGVDb25maWdJRCk7XG4gICAgICAgIGxldCBjb25maWcgPSB0aGlzLmdldERlZmF1bHRCdW5kbGVDb25maWcobmFtZSk7XG4gICAgICAgIGNvbnN0IHZhbGlkQ3VzdG9tQ29uZmlnID0gZGVmYXVsdHNEZWVwKHtcbiAgICAgICAgICAgIGNvbXByZXNzaW9uVHlwZTogdXNlckJ1bmRsZUNvbmZpZyAmJiB1c2VyQnVuZGxlQ29uZmlnLmNvbXByZXNzaW9uVHlwZSxcbiAgICAgICAgICAgIGlzUmVtb3RlOiB1c2VyQnVuZGxlQ29uZmlnICYmIHVzZXJCdW5kbGVDb25maWcuaXNSZW1vdGUsXG4gICAgICAgICAgICBwcmlvcml0eSxcbiAgICAgICAgICAgIGJ1bmRsZUZpbHRlckNvbmZpZyxcbiAgICAgICAgICAgIG5hbWUsXG4gICAgICAgIH0sIGN1c3RvbUNvbmZpZyk7XG4gICAgICAgIGNvbmZpZyA9IGRlZmF1bHRzRGVlcCh2YWxpZEN1c3RvbUNvbmZpZywgY29uZmlnKTtcbiAgICAgICAgaWYgKCF1c2VyQnVuZGxlQ29uZmlnKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oYEludmFsaWQgQnVuZGxlIGNvbmZpZyBJRCAke2J1bmRsZUNvbmZpZ0lEfSBpbiBidW5kbGUgJHtjdXN0b21Db25maWcucm9vdH0sIHRoZSBidW5kbGUgY29uZmlnIHdpbGwgdXNlIHRoZSBkZWZhdWx0IGNvbmZpZyAke0pTT04uc3RyaW5naWZ5KGNvbmZpZyl9YCk7XG4gICAgICAgIH1cbiAgICAgICAgLy8g5pyq6YWN572u6L+c56iL5pyN5Yqh5Zmo5Zyw5Z2A77yM57uZ55So5oi36K2m5ZGK5o+Q56S6XG4gICAgICAgIGlmIChjb25maWcuaXNSZW1vdGUgJiYgIXRoaXMub3B0aW9ucy5zZXJ2ZXIgJiYgIXRoaXMub3B0aW9ucy5wcmV2aWV3KSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oaTE4bi50KCdidWlsZGVyLndhcm4uYXNzZXRfYnVuZGxlX2lzX3JlbW90ZV9pbnZhbGlkJywge1xuICAgICAgICAgICAgICAgIGRpcmVjdG9yeU5hbWU6IG5hbWUsXG4gICAgICAgICAgICB9KSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBUT0RPIOaPkOWPluS7peWPiuWNleWFg+a1i+ivle+8jOWQjue7reatpOmFjee9rui/mOS8muiwg+aVtO+8jOS4tOaXtuWkhOeQhlxuICAgICAgICBpZiAoIWN1c3RvbUNvbmZpZy5kZXN0ICYmIGNvbmZpZy5jb21wcmVzc2lvblR5cGUgPT09ICdzdWJwYWNrYWdlJyAmJiAhdGhpcy5vcHRpb25zLmJ1aWxkQnVuZGxlT25seSkge1xuICAgICAgICAgICAgY29uZmlnLmRlc3QgPSBqb2luKGRpcm5hbWUodGhpcy5kZXN0RGlyKSwgQnVpbGRHbG9iYWxJbmZvLlNVQlBBQ0tBR0VTX0hFQURFUiwgY29uZmlnLm5hbWUpO1xuICAgICAgICAgICAgY29uZmlnLnNjcmlwdERlc3QgPSBqb2luKGNvbmZpZy5kZXN0LCBCdWlsZEdsb2JhbEluZm8uU0NSSVBUX05BTUUpO1xuICAgICAgICB9IGVsc2UgaWYgKCFjdXN0b21Db25maWcuZGVzdCAmJiBjb25maWcuaXNSZW1vdGUgJiYgIXRoaXMub3B0aW9ucy5idWlsZEJ1bmRsZU9ubHkpIHtcbiAgICAgICAgICAgIGNvbmZpZy5kZXN0ID0gam9pbihkaXJuYW1lKHRoaXMuZGVzdERpciksIEJ1aWxkR2xvYmFsSW5mby5SRU1PVEVfSEVBREVSLCBjb25maWcubmFtZSk7XG4gICAgICAgICAgICBjb25maWcuc2NyaXB0RGVzdCA9IGpvaW4oY29uZmlnLmRlc3QsIEJ1aWxkR2xvYmFsSW5mby5TQ1JJUFRfTkFNRSk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoKHRoaXMub3B0aW9ucy5tb3ZlUmVtb3RlQnVuZGxlU2NyaXB0ICYmIGNvbmZpZy5pc1JlbW90ZSkgJiYgIWN1c3RvbUNvbmZpZy5zY3JpcHREZXN0KSB7XG4gICAgICAgICAgICBjb25maWcuc2NyaXB0RGVzdCA9IHRoaXMuX3Rhc2sgPyBqb2luKHRoaXMuX3Rhc2sucmVzdWx0LnBhdGhzLmJ1bmRsZVNjcmlwdHMsIGNvbmZpZy5uYW1lLCBCdWlsZEdsb2JhbEluZm8uU0NSSVBUX05BTUUpIDogam9pbihjb25maWcuZGVzdCwgQnVpbGRHbG9iYWxJbmZvLlNDUklQVF9OQU1FKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gY29uZmlnO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWIneWni+WMliBidW5kbGUg5YiG57uE5YaF55qE5qC56LWE5rqQ5L+h5oGvXG4gICAgICog5Yid5aeL5YyWIGJ1bmRsZSDlhoXnmoTlkITpobnkuI3lkIznmoTlpITnkIbku7vliqFcbiAgICAgKi9cbiAgICBwcml2YXRlIGFzeW5jIGluaXRCdW5kbGVSb290QXNzZXRzKCkge1xuICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoJ0luaXQgYnVuZGxlIHJvb3QgYXNzZXRzIHN0YXJ0Li4uJyk7XG4gICAgICAgIGlmICh0aGlzLmJ1bmRsZU1hcFtJTlRFUk5BTF0pIHtcbiAgICAgICAgICAgIGNvbnN0IGludGVybmFsQXNzZXRzID0gYXdhaXQgcXVlcnlQcmVsb2FkQXNzZXRMaXN0KHRoaXMub3B0aW9ucy5pbmNsdWRlTW9kdWxlcywgdGhpcy5vcHRpb25zLmVuZ2luZUluZm8udHlwZXNjcmlwdC5wYXRoKTtcbiAgICAgICAgICAgIC8vIOa3u+WKoOW8leaTjuS+nei1lueahOmihOWKoOi9veWGhee9rui1hOa6kC/ohJrmnKzliLAgaW50ZXJuYWwg5YyF5YaFXG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBRdWVyeSBwcmVsb2FkIGFzc2V0cy9zY3JpcHRzIGZyb20gY2MuY29uZmlnLmpzb25gKTtcbiAgICAgICAgICAgIGludGVybmFsQXNzZXRzLmZvckVhY2goKHV1aWQpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLmJ1bmRsZU1hcFtJTlRFUk5BTF0uYWRkUm9vdEFzc2V0KGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGxhdW5jaEJ1bmRsZSA9IHRoaXMuYnVuZGxlTWFwW1NUQVJUX1NDRU5FXSB8fCB0aGlzLmJ1bmRsZU1hcFtNQUlOXTtcbiAgICAgICAgY29uc3QgYXNzZXRzID0gYnVpbGRBc3NldExpYnJhcnkuYXNzZXRzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFzc2V0cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgYXNzZXRJbmZvID0gYXNzZXRzW2ldO1xuICAgICAgICAgICAgaWYgKGFzc2V0SW5mby5pc0RpcmVjdG9yeSgpKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBhc3NldFR5cGUgPSBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldFByb3BlcnR5KGFzc2V0SW5mbywgJ3R5cGUnKTtcbiAgICAgICAgICAgIHRoaXMuY2FjaGUuYWRkQXNzZXQoYXNzZXRJbmZvLCBhc3NldFR5cGUpO1xuICAgICAgICAgICAgbGV0IGJ1bmRsZVdpdGhBc3NldCA9IHRoaXMuYnVuZGxlcy5maW5kKChidW5kbGUpID0+IGFzc2V0SW5mby51cmwuc3RhcnRzV2l0aChidW5kbGUucm9vdCArICcvJykpO1xuICAgICAgICAgICAgLy8g5LiN5ZyoIEJ1bmRsZSDlhoXnmoTohJrmnKzpu5jorqTliqDliLDlkK/liqggYnVuZGxlIOWGhVxuICAgICAgICAgICAgaWYgKGFzc2V0VHlwZSA9PT0gJ2NjLlNjcmlwdCcpIHtcbiAgICAgICAgICAgICAgICBpZiAoYXNzZXRJbmZvLnVybC5zdGFydHNXaXRoKCdkYjovL2ludGVybmFsJykpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gaW50ZXJuYWwgZGIg5LiL55qE6ISa5pys77yM5LiN5YWo6YeP5p6E5bu677yM5LulIGRlcGVuZGVudFNjcmlwdHMg5Li65YeGXG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBidW5kbGVXaXRoQXNzZXQgPSBidW5kbGVXaXRoQXNzZXQgfHwgbGF1bmNoQnVuZGxlO1xuICAgICAgICAgICAgICAgIGlmIChidW5kbGVXaXRoQXNzZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgYnVuZGxlV2l0aEFzc2V0LmFkZFNjcmlwdChhc3NldEluZm8pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8g5Zy65pmv5L2c5Li654m55q6K6LWE5rqQ566h55CGOiDlj6ropoHljIXlkKvlnKggYnVuZGxlIOWGhem7mOiupOWPguS4juaehOW7uiA+IOayoeacieaMh+WumiBzY2VuZXMg55qE5oOF5Ya15LiL6buY6K6k5Y+C5LiOID4g5oyH5a6aIHNjZW5lcyDmjInnhafmraTlkI3ljZVcbiAgICAgICAgICAgIGlmIChhc3NldFR5cGUgPT09ICdjYy5TY2VuZUFzc2V0JyAmJiAoYnVuZGxlV2l0aEFzc2V0IHx8ICF0aGlzLm9wdGlvbnMuc2NlbmVzIHx8IHRoaXMub3B0aW9ucy5zY2VuZXMuZmluZChpdGVtID0+IGl0ZW0udXVpZCA9PT0gYXNzZXRJbmZvLnV1aWQpKSkge1xuICAgICAgICAgICAgICAgIC8vIOWIneWni+WcuuaZr+WKoOWFpeWIsOWIneWni+WcuuaZryBidW5kbGUg5YaFXG4gICAgICAgICAgICAgICAgaWYgKGxhdW5jaEJ1bmRsZSAmJiB0aGlzLm9wdGlvbnMuc3RhcnRTY2VuZSA9PT0gYXNzZXRJbmZvLnV1aWQpIHtcbiAgICAgICAgICAgICAgICAgICAgbGF1bmNoQnVuZGxlLmFkZFJvb3RBc3NldChhc3NldEluZm8pO1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICBpZiAoYnVuZGxlV2l0aEFzc2V0KSB7XG4gICAgICAgICAgICAgICAgICAgIGJ1bmRsZVdpdGhBc3NldC5hZGRSb290QXNzZXQoYXNzZXRJbmZvKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAvLyDkuI3lnKggYnVuZGxlIOWGheeahOWFtuS7luWcuuaZr++8jOaUvuWFpeS4u+WMhe+8jOeUseS6juaUr+aMgSBidW5kbGUg5YmU6Zmk77yMbWFpbiBidW5kbGUg5Y+v6IO95LiN5a2Y5ZyoXG4gICAgICAgICAgICAgICAgICAgIHRoaXMuYnVuZGxlTWFwW01BSU5dICYmIHRoaXMuYnVuZGxlTWFwW01BSU5dLmFkZFJvb3RBc3NldChhc3NldEluZm8pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKGFzc2V0SW5mby5zb3VyY2UuZW5kc1dpdGgoJy5wYWMnKSkge1xuICAgICAgICAgICAgICAgIHRoaXMuX3BhY0Fzc2V0cy5wdXNoKGFzc2V0SW5mby51dWlkKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKGJ1bmRsZVdpdGhBc3NldCAmJiBhc3NldFR5cGUgIT09ICdjYy5TY2VuZUFzc2V0Jykge1xuICAgICAgICAgICAgICAgIGJ1bmRsZVdpdGhBc3NldC5hZGRSb290QXNzZXQoYXNzZXRJbmZvKTtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGxhdW5jaEJ1bmRsZSkge1xuICAgICAgICAgICAgLy8g5Yqg5YWl6aG555uu6K6+572u5Lit55qEIHJlbmRlclBpcGVsaW5lIOi1hOa6kFxuICAgICAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5yZW5kZXJQaXBlbGluZSkge1xuICAgICAgICAgICAgICAgIGxhdW5jaEJ1bmRsZS5hZGRSb290QXNzZXQoYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXQodGhpcy5vcHRpb25zLnJlbmRlclBpcGVsaW5lKSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIOWKoOWFpemhueebruiuvue9ruS4reeahOeJqeeQhuadkOi0qFxuICAgICAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5waHlzaWNzQ29uZmlnLmRlZmF1bHRNYXRlcmlhbCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGFzc2V0ID0gYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXQodGhpcy5vcHRpb25zLnBoeXNpY3NDb25maWcuZGVmYXVsdE1hdGVyaWFsKTtcbiAgICAgICAgICAgICAgICBsYXVuY2hCdW5kbGUuYWRkUm9vdEFzc2V0KGFzc2V0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGAgIE51bWJlciBvZiBhbGwgc2NlbmVzOiAke3RoaXMuY2FjaGUuc2NlbmVzLmxlbmd0aH1gKTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgICBOdW1iZXIgb2YgYWxsIHNjcmlwdHM6ICR7dGhpcy5jYWNoZS5zY3JpcHRVdWlkcy5sZW5ndGh9YCk7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYCAgTnVtYmVyIG9mIG90aGVyIGFzc2V0czogJHt0aGlzLmNhY2hlLmFzc2V0VXVpZHMubGVuZ3RofWApO1xuICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoJ0luaXQgYnVuZGxlIHJvb3QgYXNzZXRzIHN1Y2Nlc3MuLi4nKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmjInnhacgQnVuZGxlIOS8mOWFiOe6p+aVtOeQhiBCdW5kbGUg55qE6LWE5rqQ5YiX6KGoXG4gICAgICovXG4gICAgcHJpdmF0ZSBhc3luYyBpbml0QnVuZGxlU2hhcmVBc3NldHMoKSB7XG4gICAgICAgIC8vIOmihOiniOaXoOmcgOagueaNruS8mOWFiOe6p+WIhuaekOWFseS6q+i1hOa6kO+8jOmihOiniOacrOi6q+WwseaYr+aMiemcgOWKoOi9veeahO+8jOS4jemcgOimgeaPkOWJjeaVtOeQhuWujOaVtOeahCBidW5kbGUg6LWE5rqQ5YiX6KGoXG4gICAgICAgIGlmICh0aGlzLm9wdGlvbnMucHJldmlldykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcygnSW5pdCBidW5kbGUgc2hhcmUgYXNzZXRzIHN0YXJ0Li4uJyk7XG4gICAgICAgIC8vIOWkhOeQhuWFseS6q+i1hOa6kFxuICAgICAgICBjb25zdCBzaGFyZWRBc3NldHM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcbiAgICAgICAgY29uc3QgbWFuYWdlciA9IHRoaXM7XG4gICAgICAgIGFzeW5jIGZ1bmN0aW9uIHdhbGtEZXBlbmQodXVpZDogc3RyaW5nLCBidW5kbGU6IElCdW5kbGUsIGNoZWNrZWQ6IFNldDxzdHJpbmc+LCBmYXRoZXJVdWlkPzogc3RyaW5nKSB7XG4gICAgICAgICAgICBpZiAoY2hlY2tlZC5oYXModXVpZCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBhc3NldCA9IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpO1xuICAgICAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgICAgIGlmIChmYXRoZXJVdWlkKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIGNvbnN0IGZhdGhlckFzc2V0ID0gYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXQoZmF0aGVyVXVpZCk7XG4gICAgICAgICAgICAgICAgICAgIC8vIGNvbnNvbGUud2FybihpMThuLnQoJ2J1aWxkZXIuZXJyb3IucmVxdWlyZWRfYXNzZXRfbWlzc2luZycsIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gICAgIHV1aWQ6IGB7YXNzZXQoJHt1dWlkfSl9YCxcbiAgICAgICAgICAgICAgICAgICAgLy8gICAgIGZhdGhlclVybDogYHthc3NldCgke2ZhdGhlckFzc2V0LnVybH0pfWAsXG4gICAgICAgICAgICAgICAgICAgIC8vIH0pKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oaTE4bi50KCdidWlsZGVyLmVycm9yLm1pc3NpbmdfYXNzZXQnLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICB1dWlkOiBge2Fzc2V0KCR7dXVpZH0pfWAsXG4gICAgICAgICAgICAgICAgICAgIH0pKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2hlY2tlZC5hZGQodXVpZCk7XG4gICAgICAgICAgICBidW5kbGUuYWRkQXNzZXQoYXNzZXQpO1xuXG4gICAgICAgICAgICBpZiAoaGFzQ0NPTkZvcm1hdEFzc2V0SW5MaWJyYXJ5KGFzc2V0KSkge1xuICAgICAgICAgICAgICAgIC8vIFRPRE8g6ZyA6KaB5LyY5YyW5rWB56iL77yM5ZCO57ut5Y+v6IO96KKrIHJlbW92ZUFzc2V0XG4gICAgICAgICAgICAgICAgY29uc3QgY2NvbkV4dGVuc2lvbiA9IGdldERlc2lyZWRDQ09ORXh0ZW5zaW9uTWFwKG1hbmFnZXIub3B0aW9ucy5hc3NldFNlcmlhbGl6ZU9wdGlvbnMpO1xuICAgICAgICAgICAgICAgIChidW5kbGUuY29uZmlnLmV4dGVuc2lvbk1hcFtjY29uRXh0ZW5zaW9uXSA/Pz0gW10pLnB1c2goYXNzZXQudXVpZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChzaGFyZWRBc3NldHNbdXVpZF0pIHtcbiAgICAgICAgICAgICAgICBidW5kbGUuYWRkUmVkaXJlY3QodXVpZCwgc2hhcmVkQXNzZXRzW3V1aWRdKTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBkZXBlbmRzID0gYXdhaXQgYnVpbGRBc3NldExpYnJhcnkuZ2V0RGVwZW5kVXVpZHModXVpZCk7XG4gICAgICAgICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgICAgICAgICBkZXBlbmRzLm1hcChhc3luYyAoZGVwZW5kVXVpZCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gYXdhaXQgd2Fsa0RlcGVuZChkZXBlbmRVdWlkLCBidW5kbGUsIGNoZWNrZWQsIHV1aWQpO1xuICAgICAgICAgICAgICAgIH0pLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGJ1bmRsZUdyb3VwSW5Qcmlvcml0eSA9IHRoaXMuYnVuZGxlR3JvdXBJblByaW9yaXR5O1xuICAgICAgICAvLyDpgJLlvZLlpITnkIbmiYDmnIkgYnVuZGxlIOS4reWcuuaZr+S4juaguei1hOa6kFxuICAgICAgICBmb3IgKGNvbnN0IGJ1bmRsZUdyb3VwIG9mIGJ1bmRsZUdyb3VwSW5Qcmlvcml0eSkge1xuICAgICAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoYnVuZGxlR3JvdXAubWFwKGFzeW5jIChidW5kbGUpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBjaGVja2VkID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGF3YWl0IFByb21pc2UuYWxsKGJ1bmRsZS5yb290QXNzZXRzLm1hcChhc3luYyAodXVpZCkgPT4gYXdhaXQgd2Fsa0RlcGVuZCh1dWlkLCBidW5kbGUsIGNoZWNrZWQpKSk7XG4gICAgICAgICAgICB9KSk7XG5cbiAgICAgICAgICAgIC8vIOavj+W+queOr+S4gOe7hO+8jOWwhuivpee7hOWMheWQq+eahCB1dWlkIOWinuWKoOWIsCBzaGFyZWRBc3NldHMg5Lit77yM5L6b5LiL5LiA57uEIGJ1bmRsZSDlpI3nlKhcbiAgICAgICAgICAgIGJ1bmRsZUdyb3VwLmZvckVhY2goKGJ1bmRsZSkgPT4ge1xuICAgICAgICAgICAgICAgIGJ1bmRsZS5hc3NldHNXaXRob3V0UmVkaXJlY3QuZm9yRWFjaCgodXVpZCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBpZiAoIXNoYXJlZEFzc2V0c1t1dWlkXSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgc2hhcmVkQXNzZXRzW3V1aWRdID0gYnVuZGxlLm5hbWU7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcygnSW5pdCBidW5kbGUgc2hhcmUgYXNzZXRzIHN1Y2Nlc3MuLi4nKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmoLnmja7kuI3lkIznmoTpgInpobnlgZrkuI3lkIznmoQgYnVuZGxlIOS7u+WKoeazqOWGjFxuICAgICAqL1xuICAgIGFzeW5jIGJ1bmRsZURhdGFUYXNrKCkge1xuICAgICAgICBjb25zdCBpbWFnZUNvbXByZXNzTWFuYWdlciA9IHRoaXMuaW1hZ2VDb21wcmVzc01hbmFnZXI7XG4gICAgICAgIGltYWdlQ29tcHJlc3NNYW5hZ2VyICYmIChhd2FpdCBpbWFnZUNvbXByZXNzTWFuYWdlci5pbml0KCkpO1xuICAgICAgICBhd2FpdCBQcm9taXNlLmFsbCh0aGlzLmJ1bmRsZXMubWFwKGFzeW5jIChidW5kbGUpID0+IHtcbiAgICAgICAgICAgIGlmICghYnVuZGxlLm91dHB1dCkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGF3YWl0IGhhbmRsZUpzb25Hcm91cChidW5kbGUpO1xuICAgICAgICAgICAgYXdhaXQgaGFuZGxlQmluR3JvdXAoYnVuZGxlLCB0aGlzLm9wdGlvbnMuYmluR3JvdXBDb25maWcpO1xuICAgICAgICAgICAgaW1hZ2VDb21wcmVzc01hbmFnZXIgJiYgYXdhaXQgYnVuZGxlRGF0YVRhc2soYnVuZGxlLCBpbWFnZUNvbXByZXNzTWFuYWdlcik7XG4gICAgICAgIH0pKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnurnnkIbljovnvKnlpITnkIZcbiAgICAgKiBAcmV0dXJucyBcbiAgICAgKi9cbiAgICBwcml2YXRlIGFzeW5jIGNvbXByZXNzSW1hZ2UoKSB7XG4gICAgICAgIGlmICghdGhpcy5pbWFnZUNvbXByZXNzTWFuYWdlcikge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcygnQ29tcHJlc3MgaW1hZ2Ugc3RhcnQuLi4nKTtcbiAgICAgICAgYXdhaXQgdGhpcy5pbWFnZUNvbXByZXNzTWFuYWdlci5ydW4oKTtcbiAgICAgICAgdGhpcy51cGRhdGVQcm9jZXNzKCdDb21wcmVzcyBpbWFnZSBzdWNjZXNzLi4uJyk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5omn6KGM6Ieq5Yqo5Zu+6ZuG5Lu75YqhXG4gICAgICovXG4gICAgcHJpdmF0ZSBhc3luYyBwYWNrSW1hZ2UoKSB7XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcygnUGFjayBJbWFnZXMgc3RhcnQnKTtcbiAgICAgICAgbmV3Q29uc29sZS50cmFja1RpbWVTdGFydCgnYnVpbGRlcjpwYWNrLWF1dG8tYXRsYXMtaW1hZ2UnKTtcbiAgICAgICAgLy8g56Gu6K6k5a6e6ZmF5Y+C5LiO5p6E5bu655qE5Zu+6ZuG6LWE5rqQ5YiX6KGoXG4gICAgICAgIGxldCBwYWNBc3NldHM6IChJQXNzZXQpW10gPSBbXTtcbiAgICAgICAgaWYgKHRoaXMub3B0aW9ucy5idWlsZEJ1bmRsZU9ubHkpIHtcbiAgICAgICAgICAgIHRoaXMuX3BhY0Fzc2V0cy5yZWR1Y2UoKHBhY0Fzc2V0cywgcGFjVXVpZCkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IHBhY0luZm8gPSBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldChwYWNVdWlkKTtcbiAgICAgICAgICAgICAgICBjb25zdCBpbkJ1bmRsZSA9IHRoaXMuYnVuZGxlcy5zb21lKChidW5kbGUpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFidW5kbGUub3V0cHV0KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgaWYgKHV0aWxzLlBhdGguY29udGFpbnMocGFjSW5mby51cmwsIGJ1bmRsZS5yb290KSB8fCB1dGlscy5QYXRoLmNvbnRhaW5zKGJ1bmRsZS5yb290LCBwYWNJbmZvLnVybCkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgaWYgKGluQnVuZGxlKSB7XG4gICAgICAgICAgICAgICAgICAgIHBhY0Fzc2V0cy5wdXNoKHBhY0luZm8pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXR1cm4gcGFjQXNzZXRzO1xuICAgICAgICAgICAgfSwgcGFjQXNzZXRzKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIOmdnueLrOeri+aehOW7uiBCdW5kbGUg5qih5byP5LiL77yM5omA5pyJ55qE5Zu+6ZuG6YO96ZyA6KaB5Y+C5LiO5p6E5bu677yMVE9ETyDpnIDopoHkvJjljJZcbiAgICAgICAgICAgIHBhY0Fzc2V0cyA9IHRoaXMuX3BhY0Fzc2V0cy5tYXAoKHBhY1V1aWQpID0+IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHBhY1V1aWQpKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXBhY0Fzc2V0cy5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ05vIHBhYyBhc3NldHMnKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGBOdW1iZXIgb2YgcGFjIGFzc2V0czogJHtwYWNBc3NldHMubGVuZ3RofWApO1xuICAgICAgICBjb25zdCBpbmNsdWRlQXNzZXRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgICAgIHRoaXMuYnVuZGxlcy5mb3JFYWNoKChidW5kbGUgPT4gYnVuZGxlLmFzc2V0cy5mb3JFYWNoKChhc3NldCkgPT4gaW5jbHVkZUFzc2V0cy5hZGQoYXNzZXQpKSkpO1xuICAgICAgICBjb25zdCB7IFRleHR1cmVQYWNrZXIgfSA9IGF3YWl0IGltcG9ydCgnLi4vdGV4dHVyZS1wYWNrZXIvaW5kZXgnKTtcbiAgICAgICAgdGhpcy5wYWNrUmVzdWx0cyA9IGF3YWl0IChhd2FpdCBuZXcgVGV4dHVyZVBhY2tlcigpLmluaXQocGFjQXNzZXRzLCBBcnJheS5mcm9tKGluY2x1ZGVBc3NldHMpKSkucGFjaygpO1xuICAgICAgICBpZiAoIXRoaXMucGFja1Jlc3VsdHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKCdObyBwYWNrIHJlc3VsdHMnKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBpbWFnZUNvbXByZXNzTWFuYWdlciA9IHRoaXMuaW1hZ2VDb21wcmVzc01hbmFnZXI7XG4gICAgICAgIGNvbnN0IGRlcGVuZGVkQXNzZXRzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmdbXT4gPSB7fTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgTnVtYmVyIG9mIHBhY2sgcmVzdWx0czogJHt0aGlzLnBhY2tSZXN1bHRzLmxlbmd0aH1gKTtcbiAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGwodGhpcy5wYWNrUmVzdWx0cy5tYXAoYXN5bmMgKHBhY1JlcykgPT4ge1xuICAgICAgICAgICAgaWYgKCFwYWNSZXMucmVzdWx0KSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnTm8gcGFjayByZXN1bHQgaW4gcGFjJywgcGFjUmVzLnV1aWQpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGF0bGFzZXMgPSBwYWNSZXMucmVzdWx0LmF0bGFzZXM7XG4gICAgICAgICAgICBjb25zdCBhc3NldEluZm8gPSBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldChwYWNSZXMudXVpZCk7XG4gICAgICAgICAgICBjb25zdCB7IGNyZWF0ZUFzc2V0SW5zdGFuY2UgfSA9IGF3YWl0IGltcG9ydCgnLi4vdGV4dHVyZS1wYWNrZXIvcGFjLWluZm8nKTtcbiAgICAgICAgICAgIC8vIGF0bGFzZXMg5piv5Y+v6KKr5bqP5YiX5YyW55qE57yT5a2Y5L+h5oGv77yM5LiN5YyF5ZCrIHNwcml0ZUZyYW1lc1xuICAgICAgICAgICAgY29uc3QgcGFjSW5zdGFuY2VzID0gY3JlYXRlQXNzZXRJbnN0YW5jZShhdGxhc2VzLCBhc3NldEluZm8sIHBhY1Jlcy5zcHJpdGVGcmFtZXMpO1xuICAgICAgICAgICAgcGFjSW5zdGFuY2VzLmZvckVhY2goKGluc3RhbmNlKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5jYWNoZS5hZGRJbnN0YW5jZShpbnN0YW5jZSk7XG4gICAgICAgICAgICB9KTtcblxuICAgICAgICAgICAgY29uc29sZS5kZWJ1Zygnc3RhcnQgY29sbGVjdCBkZXBlbmQgYXNzZXRzIGluIHBhYycsIHBhY1Jlcy51dWlkKTtcbiAgICAgICAgICAgIC8vIGluY2x1ZGVBc3NldHMg5pivIEJ1bmRsZSDmoLnmja7kvp3otZblhbPns7vmlbTnkIbnmoTphY3nva7vvIzljIXlkKvkuobmiYDmnInmnInooqvkvp3otZbnmoTmnoTlu7rotYTmupBcbiAgICAgICAgICAgIGF3YWl0IGNvbGxlY3REZXBlbmRBc3NldHMocGFjUmVzLnV1aWQsIGluY2x1ZGVBc3NldHMsIGRlcGVuZGVkQXNzZXRzKTtcbiAgICAgICAgICAgIGZvciAoY29uc3Qgc3ByaXRlRnJhbWVJbmZvIG9mIHBhY1Jlcy5zcHJpdGVGcmFtZUluZm9zKSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgY29sbGVjdERlcGVuZEFzc2V0cyhzcHJpdGVGcmFtZUluZm8udXVpZCwgaW5jbHVkZUFzc2V0cywgZGVwZW5kZWRBc3NldHMpO1xuXG4gICAgICAgICAgICAgICAgYXdhaXQgY29sbGVjdERlcGVuZEFzc2V0cyhzcHJpdGVGcmFtZUluZm8udGV4dHVyZVV1aWQsIGluY2x1ZGVBc3NldHMsIGRlcGVuZGVkQXNzZXRzKTtcbiAgICAgICAgICAgICAgICBpZiAoZGVwZW5kZWRBc3NldHNbc3ByaXRlRnJhbWVJbmZvLnRleHR1cmVVdWlkXSkge1xuICAgICAgICAgICAgICAgICAgICAvLyDnlLHkuo7lm77pm4blsI/lm77lhoXpg6jkuYvpl7TkvJrlrZjlnKjkupLnm7jkvp3otZbvvIzlsZ7kuo7kvKrkvp3otZbvvIzkuI3kvZzkuLrnnJ/lrp7pobnnm67kvp3otZbogIPomZFcbiAgICAgICAgICAgICAgICAgICAgZGVwZW5kZWRBc3NldHNbc3ByaXRlRnJhbWVJbmZvLnRleHR1cmVVdWlkXSA9IGRlcGVuZGVkQXNzZXRzW3Nwcml0ZUZyYW1lSW5mby50ZXh0dXJlVXVpZF0uZmlsdGVyKCh1dWlkKSA9PiB1dWlkICE9PSBzcHJpdGVGcmFtZUluZm8udXVpZCk7XG4gICAgICAgICAgICAgICAgICAgIGlmICghZGVwZW5kZWRBc3NldHNbc3ByaXRlRnJhbWVJbmZvLnRleHR1cmVVdWlkXS5sZW5ndGgpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGRlbGV0ZSBkZXBlbmRlZEFzc2V0c1tzcHJpdGVGcmFtZUluZm8udGV4dHVyZVV1aWRdO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgYXdhaXQgY29sbGVjdERlcGVuZEFzc2V0cyhzcHJpdGVGcmFtZUluZm8uaW1hZ2VVdWlkLCBpbmNsdWRlQXNzZXRzLCBkZXBlbmRlZEFzc2V0cyk7XG4gICAgICAgICAgICAgICAgaWYgKGRlcGVuZGVkQXNzZXRzW3Nwcml0ZUZyYW1lSW5mby5pbWFnZVV1aWRdKSB7XG4gICAgICAgICAgICAgICAgICAgIGRlcGVuZGVkQXNzZXRzW3Nwcml0ZUZyYW1lSW5mby5pbWFnZVV1aWRdID0gZGVwZW5kZWRBc3NldHNbc3ByaXRlRnJhbWVJbmZvLmltYWdlVXVpZF0uZmlsdGVyKCh1dWlkKSA9PiB1dWlkICE9PSBzcHJpdGVGcmFtZUluZm8udGV4dHVyZVV1aWQpO1xuICAgICAgICAgICAgICAgICAgICBpZiAoIWRlcGVuZGVkQXNzZXRzW3Nwcml0ZUZyYW1lSW5mby5pbWFnZVV1aWRdLmxlbmd0aCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZGVsZXRlIGRlcGVuZGVkQXNzZXRzW3Nwcml0ZUZyYW1lSW5mby5pbWFnZVV1aWRdO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGltYWdlQ29tcHJlc3NNYW5hZ2VyICYmIGltYWdlQ29tcHJlc3NNYW5hZ2VyLnJlbW92ZVRhc2socXVlcnlJbWFnZUFzc2V0RnJvbVN1YkFzc2V0QnlVdWlkKHNwcml0ZUZyYW1lSW5mby51dWlkKSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc29sZS5kZWJ1Zygnc3RhcnQgc29ydCBidW5kbGUgaW4gcGFjJywgcGFjUmVzLnV1aWQpO1xuICAgICAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoKGF0bGFzZXMpLm1hcChhc3luYyAoYXRsYXMpID0+IHtcbiAgICAgICAgICAgICAgICBhd2FpdCBzb3J0QnVuZGxlSW5QYWModGhpcy5idW5kbGVzLCBhdGxhcywgcGFjUmVzLCBkZXBlbmRlZEFzc2V0cywgaW1hZ2VDb21wcmVzc01hbmFnZXIpO1xuICAgICAgICAgICAgfSkpO1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnZW5kIHNvcnQgYnVuZGxlIGluIHBhYycsIHBhY1Jlcy51dWlkKTtcbiAgICAgICAgfSkpO1xuICAgICAgICBhd2FpdCBuZXdDb25zb2xlLnRyYWNrVGltZUVuZCgnYnVpbGRlcjpwYWNrLWF1dG8tYXRsYXMtaW1hZ2UnLCB7IG91dHB1dDogdHJ1ZSB9KTtcbiAgICAgICAgdGhpcy51cGRhdGVQcm9jZXNzKCdQYWNrIEltYWdlcyBzdWNjZXNzJyk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog57yW6K+R6aG555uu6ISa5pysXG4gICAgICovXG4gICAgYXN5bmMgYnVpbGRTY3JpcHQoKSB7XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgJHtpMThuLnQoJ2J1aWxkZXIudGFza3MuYnVpbGRfcHJvamVjdF9zY3JpcHQnKX0gc3RhcnQuLi5gKTtcbiAgICAgICAgbmV3Q29uc29sZS50cmFja1RpbWVTdGFydCgnYnVpbGRlcjpidWlsZC1wcm9qZWN0LXNjcmlwdCcpO1xuICAgICAgICBpZiAodGhpcy5vcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0gJiYgIXRoaXMub3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLmNvbW1vbkRpcikge1xuICAgICAgICAgICAgdGhpcy5vcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uY29tbW9uRGlyID0gam9pbih0aGlzLmRlc3REaXIsICdzcmMnLCAnY2h1bmtzJyk7XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgdGhpcy5zY3JpcHRCdWlsZGVyLmluaXRQcm9qZWN0T3B0aW9ucyh0aGlzLm9wdGlvbnMpO1xuICAgICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLnNjcmlwdEJ1aWxkZXIuYnVpbGRCdW5kbGVTY3JpcHQodGhpcy5idW5kbGVzKTtcbiAgICAgICAgY29uc3QgYnVpbGRQcm9qZWN0VGltZSA9IGF3YWl0IG5ld0NvbnNvbGUudHJhY2tUaW1lRW5kKCdidWlsZGVyOmJ1aWxkLXByb2plY3Qtc2NyaXB0Jyk7XG4gICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgJHtpMThuLnQoJ2J1aWxkZXIudGFza3MuYnVpbGRfcHJvamVjdF9zY3JpcHQnKX0gaW4gKCR7YnVpbGRQcm9qZWN0VGltZX0gbXMpIOKImmApO1xuICAgICAgICByZXR1cm4gcmVzO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOi+k+WHuuaJgOacieeahCBidW5kbGUg6LWE5rqQ77yM5YyF5ZCr6ISa5pys44CBanNvbuOAgeaZrumAmui1hOa6kOOAgee6ueeQhuWOi+e8qeOAgeWbvumbhuetiVxuICAgICAqL1xuICAgIHByaXZhdGUgYXN5bmMgb3V0cHV0QXNzZXRzKCkge1xuICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoJ091dHB1dCBhc3NldCBpbiBidW5kbGVzIHN0YXJ0Jyk7XG4gICAgICAgIGNvbnN0IGhhc0NoZWNrZWRBc3NldCA9IG5ldyBTZXQoKTtcbiAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGwodGhpcy5idW5kbGVzLm1hcChhc3luYyAoYnVuZGxlKSA9PiB7XG4gICAgICAgICAgICBpZiAoIWJ1bmRsZS5vdXRwdXQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAodGhpcy5pbWFnZUNvbXByZXNzTWFuYWdlcikge1xuICAgICAgICAgICAgICAgIGF3YWl0IGJ1bmRsZU91dHB1dFRhc2soYnVuZGxlLCB0aGlzLmNhY2hlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8g6L6T5Ye6IGpzb24g5YiG57uEXG4gICAgICAgICAgICBhd2FpdCBvdXRwdXRKc29uR3JvdXAoYnVuZGxlLCB0aGlzKTtcbiAgICAgICAgICAgIGF3YWl0IG91dHB1dEJpbkdyb3VwKGJ1bmRsZSwgdGhpcy5vcHRpb25zLmJpbkdyb3VwQ29uZmlnKTtcbiAgICAgICAgICAgIC8vIOW+queOr+WIhue7hOWGheeahOi1hOa6kFxuICAgICAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoYnVuZGxlLmFzc2V0c1dpdGhvdXRSZWRpcmVjdC5tYXAoYXN5bmMgKHV1aWQ6IHN0cmluZykgPT4ge1xuICAgICAgICAgICAgICAgIGlmICh1dWlkLmxlbmd0aCA8PSAxNSB8fCBidW5kbGUuY29tcHJlc3NUYXNrW3V1aWRdKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIOWQiOWbvui1hOa6kOOAgeW3suWPguS4jue6ueeQhuWOi+e8qeeahOi1hOa6kOaXoOmcgOaLt+i0neWOn+WbvlxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIC8vIOWwhui1hOa6kOWkjeWItuWIsOaMh+WumuS9jee9rlxuICAgICAgICAgICAgICAgIGNvbnN0IGFzc2V0ID0gYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXQodXVpZCk7XG4gICAgICAgICAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBDYW4gbm90IGdldCBhc3NldCBpbmZvIHdpdGggdXVpZCgke3V1aWR9KWApO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgaWYgKCFoYXNDaGVja2VkQXNzZXQuaGFzKHV1aWQpKSB7XG4gICAgICAgICAgICAgICAgICAgIGhhc0NoZWNrZWRBc3NldC5hZGQodXVpZCk7XG4gICAgICAgICAgICAgICAgICAgIC8vIOagoemqjCBlZmZlY3Qg5piv5ZCm6ZyA6KaBIG1pcG1hcFxuICAgICAgICAgICAgICAgICAgICBhd2FpdCBjaGVja0VmZmVjdFRleHR1cmVNaXBtYXAoYXNzZXQsIHV1aWQpO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IGNvcHlBc3NldEZpbGUoYXNzZXQsIGJ1bmRsZSwgdGhpcy5vcHRpb25zKTtcbiAgICAgICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgb3V0cHV0IGFzc2V0IGZpbGUgZXJyb3Igd2l0aCB1dWlkKCR7dXVpZH0pYCk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KSk7XG4gICAgICAgIH0pKTtcbiAgICAgICAgdGhpcy51cGRhdGVQcm9jZXNzKCdPdXRwdXQgYXNzZXQgaW4gYnVuZGxlcyBzdWNjZXNzJyk7XG4gICAgfVxuXG4gICAgYXN5bmMgaGFuZGxlSG9vayhmdW5jOiBGdW5jdGlvbiwgaW50ZXJuYWw6IGJvb2xlYW4sIC4uLmFyZ3M6IGFueVtdKSB7XG4gICAgICAgIGlmIChpbnRlcm5hbCkge1xuICAgICAgICAgICAgYXdhaXQgZnVuYy5jYWxsKHRoaXMsIHRoaXMub3B0aW9ucywgdGhpcy5idW5kbGVzLCB0aGlzLmNhY2hlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGF3YWl0IGZ1bmMoKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGFzeW5jIHJ1bkFsbFRhc2soKSB7XG4gICAgICAgIGNvbnN0IHdlaWdodCA9IDEgLyB0aGlzLnBpcGVsaW5lLmxlbmd0aDtcbiAgICAgICAgZm9yIChjb25zdCB0YXNrIG9mIHRoaXMucGlwZWxpbmUpIHtcbiAgICAgICAgICAgIGlmICh0eXBlb2YgdGFzayA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLnJ1blBsdWdpblRhc2sodGFzaywgd2VpZ2h0KTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHRhc2sgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLnJ1bkJ1aWxkVGFzayh0YXNrLCB3ZWlnaHQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgYXN5bmMgcnVuQnVpbGRUYXNrKGhhbmRsZTogRnVuY3Rpb24sIGluY3JlbWVudDogbnVtYmVyKSB7XG4gICAgICAgIGlmICh0aGlzLmVycm9yKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLm9uRXJyb3IodGhpcy5lcnJvcik7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IGhhbmRsZS5iaW5kKHRoaXMpKCk7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZVByb2Nlc3MoYHJ1biBidW5kbGUgdGFzayAke2hhbmRsZS5uYW1lfSBzdWNjZXNzIWAsIGluY3JlbWVudCk7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yOiBhbnkpIHtcbiAgICAgICAgICAgIHRoaXMudXBkYXRlUHJvY2VzcyhgcnVuIGJ1bmRsZSB0YXNrIGZhaWxlZCFgLCBpbmNyZW1lbnQpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5vbkVycm9yKGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gY29sbGVjdERlcGVuZEFzc2V0cyh1dWlkOiBzdHJpbmcsIGFsbEFzc2V0czogU2V0PHN0cmluZz4sIGRlcGVuZGVkQXNzZXRzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmdbXT4pIHtcbiAgICBpZiAoYWxsQXNzZXRzLmhhcyh1dWlkKSkge1xuICAgICAgICBjb25zdCByZXMgPSBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5xdWVyeUFzc2V0VXNlcnModXVpZCk7XG4gICAgICAgIHJlcyAmJiByZXMubGVuZ3RoICYmIChkZXBlbmRlZEFzc2V0c1t1dWlkXSA9IHJlcyk7XG4gICAgfVxufVxuXG5jb25zdCBmZWF0dXJlc1dpdGhEZXBlbmRlbmNpZXM6IHN0cmluZ1tdID0gW107XG5jb25zdCBwcmVsb2FkQXNzZXRzOiBzdHJpbmdbXSA9IFtdOyAvLyDpooTliqDovb3otYTmupAgdXVpZCDmlbDnu4TvvIjljIXlkKvohJrmnKzvvIlcblxuLyoqXG4gKiDlsIbotYTmupDlpI3liLbliLDmjIflrprkvY3nva5cbiAqIEBwYXJhbSByYXdBc3NldERpciDovpPlh7rmlofku7blpLnot6/lvoRcbiAqIEBwYXJhbSBhc3NldFxuICovXG5mdW5jdGlvbiBjb3B5QXNzZXRGaWxlKGFzc2V0OiBJQXNzZXQsIGJ1bmRsZTogSUJ1bmRsZSwgb3B0aW9uczogSUludGVybmFsQnVuZGxlQnVpbGRPcHRpb25zKTogUHJvbWlzZTxhbnk+IHtcbiAgICBjb25zdCBjY29uRm9ybWF0U291cmNlID0gZ2V0Q0NPTkZvcm1hdEFzc2V0SW5MaWJyYXJ5KGFzc2V0KTtcblxuICAgIGlmIChjY29uRm9ybWF0U291cmNlKSB7XG4gICAgICAgIGNvbnN0IGlzQ2NvbkhhbmRsZWRJbkdyb3VwID0gISFidW5kbGUuZ3JvdXBzLmZpbmQoZ3JvdXAgPT4gZ3JvdXAudHlwZSA9PSAnQklOJyAmJiBncm91cC51dWlkcy5pbmNsdWRlcyhhc3NldC51dWlkKSk7XG4gICAgICAgIGlmIChpc0Njb25IYW5kbGVkSW5Hcm91cCkge1xuICAgICAgICAgICAgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJhd0Fzc2V0RGlyID0gam9pbihidW5kbGUuZGVzdCwgYnVuZGxlLmltcG9ydEJhc2UpO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjY29uRm9ybWF0U291cmNlO1xuICAgICAgICBjb25zdCByZWxhdGl2ZU5hbWUgPSByZWxhdGl2ZShnZXRMaWJyYXJ5RGlyKHNvdXJjZSksIHNvdXJjZSk7XG4gICAgICAgIGNvbnN0IGRlc3QgPSBqb2luKGpvaW4ocmF3QXNzZXREaXIsIHJlbGF0aXZlTmFtZSkpO1xuICAgICAgICByZXR1cm4gYnVpbGRBc3NldExpYnJhcnkub3V0cHV0Q0NPTkFzc2V0KFxuICAgICAgICAgICAgYXNzZXQudXVpZCxcbiAgICAgICAgICAgIGRlc3QsXG4gICAgICAgICAgICBvcHRpb25zLFxuICAgICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IGV4Y2x1ZGVFeHROYW1lID0gWycuanNvbiddO1xuICAgIHJldHVybiBQcm9taXNlLmFsbChcbiAgICAgICAgYXNzZXQubWV0YS5maWxlcy5tYXAoKGV4dG5hbWUpID0+IHtcbiAgICAgICAgICAgIGlmIChleGNsdWRlRXh0TmFtZS5pbmNsdWRlcyhleHRuYW1lKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIOinhOWIme+8muaehOW7uuS4jeaJk+WMhSBfXyDlvIDlpLTnmoTotYTmupDmlbDmja5cbiAgICAgICAgICAgIGlmIChleHRuYW1lLnN0YXJ0c1dpdGgoJ19fJykpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnN0IHJhd0Fzc2V0RGlyID0gam9pbihidW5kbGUuZGVzdCwgYnVuZGxlLm5hdGl2ZUJhc2UpO1xuICAgICAgICAgICAgY29uc3Qgc291cmNlID0gZXh0bmFtZS5zdGFydHNXaXRoKCcuJykgPyBhc3NldC5saWJyYXJ5ICsgZXh0bmFtZSA6IGpvaW4oYXNzZXQubGlicmFyeSwgZXh0bmFtZSk7XG4gICAgICAgICAgICAvLyDliKnnlKjnm7jlr7not6/lvoTmnaXojrflj5botYTmupDnm7jlr7nlnLDlnYDvvIzpgb/lhY3ogKblkIjkuIDkupvnibnmrorotYTmupDnmoTot6/lvoTmi7zlhpnop4TliJnvvIzmr5TlpoIgZm9udCBcbiAgICAgICAgICAgIGNvbnN0IHJlbGF0aXZlTmFtZSA9IHJlbGF0aXZlKGdldExpYnJhcnlEaXIoc291cmNlKSwgc291cmNlKTtcbiAgICAgICAgICAgIGlmICghZXhpc3RzU3luYyhzb3VyY2UpKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihcbiAgICAgICAgICAgICAgICAgICAgaTE4bi50KCdidWlsZGVyLmVycm9yLm1pc3NpbmdfaW1wb3J0X2ZpbGVzJywge1xuICAgICAgICAgICAgICAgICAgICAgICAgcGF0aDogYHtsaW5rKCR7c291cmNlfSl9YCxcbiAgICAgICAgICAgICAgICAgICAgICAgIHVybDogYHthc3NldCgke2Fzc2V0LnVybH0pfWAsXG4gICAgICAgICAgICAgICAgICAgIH0pLFxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZGVzdCA9IGpvaW4ocmF3QXNzZXREaXIsIHJlbGF0aXZlTmFtZSk7XG4gICAgICAgICAgICAvLyDlhbbku5bmtYHnqIvlj6/og73nlJ/miJDlkIznsbvlnovlkI7nvIDotYTmupDvvIzmr5TlpoLljovnvKnnurnnkIbvvIzkuI3og73lsIblhbbopobnm5ZcbiAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKGRlc3QpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIGNvcHkoc291cmNlLCBkZXN0KTtcbiAgICAgICAgfSksXG4gICAgKTtcbn1cblxuZnVuY3Rpb24gdHJhdmVyc2FsRGVwZW5kZW5jaWVzKGZlYXR1cmVzOiBzdHJpbmdbXSwgZmVhdHVyZXNJbkpzb246IGFueSk6IHZvaWQge1xuICAgIGZlYXR1cmVzLmZvckVhY2goKGZlYXR1cmVOYW1lKSA9PiB7XG4gICAgICAgIGlmIChmZWF0dXJlc0luSnNvbltmZWF0dXJlTmFtZV0pIHtcbiAgICAgICAgICAgIGlmICghZmVhdHVyZXNXaXRoRGVwZW5kZW5jaWVzLmluY2x1ZGVzKGZlYXR1cmVOYW1lKSkge1xuICAgICAgICAgICAgICAgIGZlYXR1cmVzV2l0aERlcGVuZGVuY2llcy5wdXNoKGZlYXR1cmVOYW1lKTtcbiAgICAgICAgICAgICAgICBpZiAoZmVhdHVyZXNJbkpzb25bZmVhdHVyZU5hbWVdLmRlcGVuZGVudEFzc2V0cykge1xuICAgICAgICAgICAgICAgICAgICBwcmVsb2FkQXNzZXRzLnB1c2goLi4uZmVhdHVyZXNJbkpzb25bZmVhdHVyZU5hbWVdLmRlcGVuZGVudEFzc2V0cyk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGlmIChmZWF0dXJlc0luSnNvbltmZWF0dXJlTmFtZV0uZGVwZW5kZW50U2NyaXB0cykge1xuICAgICAgICAgICAgICAgICAgICBwcmVsb2FkQXNzZXRzLnB1c2goLi4uZmVhdHVyZXNJbkpzb25bZmVhdHVyZU5hbWVdLmRlcGVuZGVudFNjcmlwdHMpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAoZmVhdHVyZXNJbkpzb25bZmVhdHVyZU5hbWVdLmRlcGVuZGVudE1vZHVsZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZGVwZW5kZW50TW9kdWxlczogc3RyaW5nW10gPSBmZWF0dXJlc0luSnNvbltmZWF0dXJlTmFtZV0uZGVwZW5kZW50TW9kdWxlcztcbiAgICAgICAgICAgICAgICAgICAgdHJhdmVyc2FsRGVwZW5kZW5jaWVzKGRlcGVuZGVudE1vZHVsZXMsIGZlYXR1cmVzSW5Kc29uKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9KTtcbn1cblxuLyoqXG4gKiDmoLnmja7mqKHlnZfkv6Hmga/vvIzmn6Xmib7pnIDopoHpooTliqDovb3nmoTotYTmupDliJfooajvvIjljIXlkKvmma7pgJrotYTmupDkuI7ohJrmnKzvvIlcbiAqIEBwYXJhbSBmZWF0dXJlcyBcbiAqIEByZXR1cm5zIFxuICovXG5hc3luYyBmdW5jdGlvbiBxdWVyeVByZWxvYWRBc3NldExpc3QoZmVhdHVyZXM6IHN0cmluZ1tdLCBlbmdpbmVQYXRoOiBzdHJpbmcpIHtcbiAgICBjb25zdCBjY0NvbmZpZ0pzb24gPSBhd2FpdCByZWFkSlNPTihqb2luKGVuZ2luZVBhdGgsICdjYy5jb25maWcuanNvbicpKTtcbiAgICBjb25zdCBmZWF0dXJlc0luSnNvbiA9IGNjQ29uZmlnSnNvbi5mZWF0dXJlcztcbiAgICBmZWF0dXJlc1dpdGhEZXBlbmRlbmNpZXMubGVuZ3RoID0gMDtcbiAgICBwcmVsb2FkQXNzZXRzLmxlbmd0aCA9IDA7XG4gICAgdHJhdmVyc2FsRGVwZW5kZW5jaWVzKGZlYXR1cmVzLCBmZWF0dXJlc0luSnNvbik7XG4gICAgcmV0dXJuIEFycmF5LmZyb20obmV3IFNldChwcmVsb2FkQXNzZXRzKSk7XG59XG5cbi8qKlxuICogZWZmZWN0IOiuvue9ruS6hiByZXF1aXJlTWlwbWFwc++8jOWvueadkOi0qOi/m+ihjOagoemqjO+8jOiLpeWPkeeOsOWFs+iBlOeahOe6ueeQhuayoeacieW8gOWQryBtaXBtYXAg5YiZ6L6T5Ye66K2m5ZGKXG4gKi9cbmFzeW5jIGZ1bmN0aW9uIGNoZWNrRWZmZWN0VGV4dHVyZU1pcG1hcChhc3NldDogSUFzc2V0LCB1dWlkOiBzdHJpbmcpIHtcbiAgICB0cnkge1xuICAgICAgICBpZiAoYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXRQcm9wZXJ0eShhc3NldCwgJ3R5cGUnKSA9PT0gJ2NjLk1hdGVyaWFsJykge1xuICAgICAgICAgICAgY29uc3QgbXRsID0gKGF3YWl0IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEluc3RhbmNlKGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpKSkgYXMgTWF0ZXJpYWw7XG4gICAgICAgICAgICBpZiAobXRsLmVmZmVjdEFzc2V0ICYmIG10bC5lZmZlY3RBc3NldC5fdXVpZCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGVmZmVjdCA9IChhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5nZXRJbnN0YW5jZShidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldChtdGwuZWZmZWN0QXNzZXQuX3V1aWQpKSkgYXMgRWZmZWN0QXNzZXQ7XG4gICAgICAgICAgICAgICAgLy8g6YGN5Y6GIGVmZmVjdC50ZWNobmlxdWVzW210bC5fdGVjaElkeF0g5LiL55qE5omA5pyJIHBhc3NcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgZWZmZWN0LnRlY2huaXF1ZXNbbXRsLl90ZWNoSWR4XS5wYXNzZXMuZm9yRWFjaChhc3luYyAocGFzczogYW55LCBpbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChwYXNzLnByb3BlcnRpZXMgJiYgcGFzcy5wcm9wZXJ0aWVzLm1haW5UZXh0dXJlICYmIHBhc3MucHJvcGVydGllcy5tYWluVGV4dHVyZS5yZXF1aXJlTWlwbWFwcykge1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8g5byV5pOO5o6l5Y+j5oql6ZSZXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBjb25zdCBtYWluVGV4dHVyZSA9IG10bC5nZXRQcm9wZXJ0eSgnbWFpblRleHR1cmUnLCBpbmRleCk7XG5cbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOiOt+WPliBtYWluVGV4dHVyZSDnmoQgdXVpZFxuICAgICAgICAgICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgcHJvcCA9IG10bC5fcHJvcHMgJiYgbXRsLl9wcm9wc1tpbmRleF07XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocHJvcC5tYWluVGV4dHVyZSAmJiBwcm9wLm1haW5UZXh0dXJlLl91dWlkKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLy8gcmVxdWlyZU1pcG1hcHMgPT09IHR1cmUg55qEIG1haW5UZXh0dXJlIOagoemqjOaYr+WQpuW8gOWQr+S6hiBtaXBtYXBcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgbWV0YSA9IGF3YWl0IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldE1ldGEocHJvcC5tYWluVGV4dHVyZS5fdXVpZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCFbJ25lYXJlc3QnLCAnbGluZWFyJ10uaW5jbHVkZXMobWV0YS51c2VyRGF0YS5taXBmaWx0ZXIpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihpMThuLnQoJ2J1aWxkZXIud2Fybi5yZXF1aXJlX21pcG1hcHMnLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBlZmZlY3RVVUlEOiBlZmZlY3QuX3V1aWQsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB0ZXh0dXJlVVVJRDogcHJvcC5tYWluVGV4dHVyZS5fdXVpZCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgfSkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhlcnJvcik7XG4gICAgfVxufSJdfQ==