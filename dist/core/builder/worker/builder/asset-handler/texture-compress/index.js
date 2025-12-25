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
exports.TextureCompress = void 0;
exports.previewCompressImage = previewCompressImage;
exports.queryCompressCache = queryCompressCache;
exports.queryAllCompressConfig = queryAllCompressConfig;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const minimaps_1 = require("./minimaps");
const compress_tool_1 = require("./compress-tool");
const cc_1 = require("cc");
const asset_library_1 = require("../../manager/asset-library");
const utils_1 = require("./utils");
const stream_1 = require("stream");
const os_1 = require("os");
const numCPUs = (0, os_1.cpus)().length;
const sharp_1 = __importDefault(require("sharp"));
const lodash_1 = __importDefault(require("lodash"));
const utils_2 = require("../../../../share/utils");
const console_1 = require("../../../../../base/console");
const plugin_1 = require("../../../../manager/plugin");
const texture_compress_1 = require("../../../../share/texture-compress");
const builder_config_1 = __importStar(require("../../../../share/builder-config"));
class TextureCompress extends stream_1.EventEmitter {
    _taskMap = {};
    platform;
    static overwriteFormats = {};
    static _presetIdToCompressOption = {};
    static allTextureCompressConfig;
    static userCompressConfig;
    static compressCacheDir = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'temp', 'builder', 'CompressTexture');
    static storedCompressInfo = {};
    static storedCompressInfoPath = (0, path_1.join)(TextureCompress.compressCacheDir, 'compress-info.json');
    static enableMipMaps = false;
    _waitingCompressQueue = new Set();
    _compressAssetLen = 0;
    _compressExecuteInfo = null;
    textureCompress;
    constructor(platform, textureCompress) {
        super();
        this.platform = platform;
        this.textureCompress = textureCompress ?? true;
    }
    static async initCommonOptions() {
        TextureCompress.allTextureCompressConfig = await queryAllCompressConfig();
        if ((0, fs_extra_1.existsSync)(TextureCompress.storedCompressInfoPath)) {
            TextureCompress.storedCompressInfo = (0, fs_extra_1.readJsonSync)(TextureCompress.storedCompressInfoPath);
        }
        else {
            TextureCompress.storedCompressInfo = {};
        }
        TextureCompress.enableMipMaps = !!(await builder_config_1.default.getProject('textureCompressConfig.genMipmaps'));
    }
    async init() {
        await this.updateUserConfig();
    }
    /**
     * 更新缓存的纹理压缩项目配置
     */
    async updateUserConfig() {
        await TextureCompress.initCommonOptions();
        // 查询纹理压缩配置等
        TextureCompress.userCompressConfig = await builder_config_1.default.getProject('textureCompressConfig');
        const { customConfigs } = TextureCompress.userCompressConfig;
        // 收集目前已有配置内会覆盖现有格式的配置集合
        const overwriteFormats = {};
        if (customConfigs && Object.values(customConfigs).length) {
            Object.values(customConfigs).forEach((formatConfig) => {
                if (formatConfig.overwrite) {
                    overwriteFormats[formatConfig.format] = formatConfig.id;
                    console.debug(`compress format (${formatConfig.format}) will be overwritten by custom compress ${formatConfig.id}(${formatConfig.name})`);
                }
            });
        }
        TextureCompress.overwriteFormats = overwriteFormats;
        TextureCompress._presetIdToCompressOption = {};
    }
    static queryTextureCompressCache(uuid) {
        return TextureCompress.storedCompressInfo[uuid];
    }
    /**
     * 根据资源信息返回资源的纹理压缩任务，无压缩任务的返回 null
     * @param assetInfo
     * @returns IImageTaskInfo | null
     */
    addTask(uuid, task) {
        if (this._taskMap[uuid]) {
            Object.assign(this._taskMap[uuid], task);
        }
        else {
            this._taskMap[uuid] = task;
        }
        return this._taskMap[uuid];
    }
    /**
     * 根据 Image 信息添加资源的压缩任务
     * @param assetInfo （不支持自动图集）
     * @returns
     */
    addTaskWithAssetInfo(assetInfo) {
        if (this._taskMap[assetInfo.uuid]) {
            return this._taskMap[assetInfo.uuid];
        }
        // 自动图集无法直接通过 assetInfo 获取到正确的压缩任务
        if (assetInfo.meta.importer === 'auto-atlas') {
            return;
        }
        const task = this.genTaskInfoFromAssetInfo(assetInfo);
        if (!task) {
            return;
        }
        this._taskMap[assetInfo.uuid] = task;
        return task;
    }
    /**
     * 根据图集或者 Image 资源信息返回资源的纹理压缩任务，无压缩任务的返回 null
     */
    genTaskInfoFromAssetInfo(assetInfo) {
        if (this._taskMap[assetInfo.uuid]) {
            return this._taskMap[assetInfo.uuid];
        }
        const compressSettings = assetInfo.meta.userData.compressSettings;
        if (!compressSettings || !compressSettings.useCompressTexture) {
            return null;
        }
        // 判断资源是否存在
        let extName = assetInfo.extname;
        if (!assetInfo.meta.files.includes(extName)) {
            // HACK 此处假定了每张图导入后如果改了后缀一定是转成 png / jpg 等，但目前没有好的方式得知这个信息
            extName = assetInfo.meta.files.find((fileExtName) => ['.png', '.jpg'].includes(fileExtName)) || '.png';
        }
        const src = assetInfo.library + extName;
        if (assetInfo.meta.importer !== 'auto-atlas' && !src) {
            console.warn(`genTaskInfoFromAssetInfo failed ! Image asset does not exist: ${assetInfo.source}`);
            return;
        }
        const compressOptions = this.getCompressOptions(compressSettings.presetId);
        if (!compressOptions) {
            return;
        }
        return {
            src,
            presetId: compressSettings.presetId,
            compressOptions,
            hasAlpha: assetInfo.meta.userData.hasAlpha,
            mtime: asset_library_1.buildAssetLibrary.getAssetProperty(assetInfo, 'mtime'),
            hasMipmaps: TextureCompress.enableMipMaps ? (0, minimaps_1.checkHasMipMaps)(assetInfo.meta) : false,
            dest: [],
            suffix: [],
        };
    }
    /**
     * 根据纹理压缩配置 id 获取对应的纹理压缩选项
     * @param presetId
     * @returns Record<string, number | string> | null
     */
    getCompressOptions(presetId) {
        if (TextureCompress._presetIdToCompressOption[presetId]) {
            return TextureCompress._presetIdToCompressOption[presetId];
        }
        const { userPreset, defaultConfig, customConfigs } = TextureCompress.userCompressConfig;
        const { platformConfig, customFormats } = TextureCompress.allTextureCompressConfig;
        if (!platformConfig[this.platform]) {
            return null;
        }
        const textureCompressConfig = platformConfig[this.platform].textureCompressConfig;
        if (!textureCompressConfig) {
            return null;
        }
        const platformType = textureCompressConfig.platformType;
        const config = userPreset[presetId] || defaultConfig[presetId] || defaultConfig.default;
        if (!config || (!config.options[platformType] && (!config.overwrite || !config.overwrite[this.platform]))) {
            console.debug(`Invalid compress task: ${JSON.stringify(config)}`);
            return null;
        }
        let compressOptions = {};
        if (config.overwrite && config.overwrite[this.platform]) {
            compressOptions = config.overwrite[this.platform];
        }
        else {
            const support = textureCompressConfig.support;
            // const suffixMap: Record<string, string> = {};
            Object.keys(config.options[platformType]).forEach((format) => {
                const formats = [...support.rgba, ...support.rgb];
                if (formats.includes(format) || Object.keys(customFormats).includes(format)) {
                    compressOptions[format] = JSON.parse(JSON.stringify(config.options[platformType][format]));
                    // suffixMap[format] = textureFormatConfigs[formatsInfo[format].formatType].suffix;
                }
            });
        }
        // 收集目前已有配置内会覆盖现有格式的配置集合
        const overwriteFormats = {};
        if (customConfigs && Object.values(customConfigs).length) {
            Object.values(customConfigs).forEach((formatConfig) => {
                if (formatConfig.overwrite) {
                    overwriteFormats[formatConfig.format] = formatConfig.id;
                    console.debug(`compress format (${formatConfig.format}) will be overwritten by custom compress ${formatConfig.id}(${formatConfig.name})`);
                }
            });
        }
        Object.keys(overwriteFormats).forEach((format) => {
            if (compressOptions[format]) {
                compressOptions[overwriteFormats[format]] = compressOptions[format];
                delete compressOptions[format];
            }
        });
        if (!Object.keys(compressOptions).length) {
            return null;
        }
        TextureCompress._presetIdToCompressOption[presetId] = compressOptions;
        return compressOptions;
    }
    /**
     * 查询某个指定 uuid 资源的纹理压缩任务
     * @param uuid
     * @returns
     */
    queryTask(uuid) {
        return this._taskMap[uuid];
    }
    removeTask(uuid) {
        delete this._taskMap[uuid];
    }
    /**
     * 执行所有纹理压缩任务，支持限定任务，否则将执行收集的所有纹理压缩任务
     */
    async run(taskMap = this._taskMap) {
        const { customConfigs } = TextureCompress.userCompressConfig;
        // 1. 整理纹理压缩任务
        const compressQueue = await this.sortImageTask(taskMap);
        console.debug(`Num of all image compress task ${Object.keys(taskMap).length}, really: ${this._compressAssetLen}, configTasks: ${compressQueue.length}`);
        if (!compressQueue.length) {
            console.debug('No image need to compress');
            return;
        }
        const compressQueueCopy = JSON.parse(JSON.stringify(compressQueue));
        // 2. 优先执行构建自定义纹理压缩钩子函数，此流程会修改 compressQueueCopy 内的任务数量，需要深拷贝
        const customHandlerInfos = plugin_1.pluginManager.getAssetHandlers('compressTextures');
        if (customHandlerInfos.pkgNameOrder.length) {
            this.emit('update-progress', 'start compress custom compress hooks...');
            console_1.newConsole.trackTimeStart('builder:custom-compress-texture');
            await this.customCompressImage(compressQueueCopy, customHandlerInfos);
            await console_1.newConsole.trackTimeEnd('builder:custom-compress-texture', { output: true });
            console.debug(`custom compress ${compressQueue.length - compressQueueCopy.length} / ${compressQueue.length}`);
        }
        if (compressQueueCopy.length) {
            this._waitingCompressQueue = new Set(compressQueueCopy);
            console_1.newConsole.trackTimeStart('builder:compress-texture');
            // 5. 处理实际需要压缩的纹理任务
            await this.executeCompressQueue();
            const time = await console_1.newConsole.trackTimeEnd('builder:compress-texture', { output: true });
            console.debug(`builder:compress-texture: ${(0, utils_2.formatMSTime)(time)}`);
        }
        // 6. 填充压缩后的路径到 info 内
        await Promise.all(compressQueue.map(async (config) => {
            if ((0, fs_extra_1.existsSync)(config.dest)) {
                taskMap[config.uuid].dest.push(config.dest);
                taskMap[config.uuid].suffix.push(config.suffix);
            }
            else {
                console.error(`texture compress task width asset ${config.uuid}, format: ${config.format} failed!`);
            }
        }));
        // 存储纹理压缩缓存信息
        await (0, fs_extra_1.outputJSON)(TextureCompress.storedCompressInfoPath, TextureCompress.storedCompressInfo);
        console.debug(`Num of sorted image asset: ${Object.keys(taskMap).length}`);
        return taskMap;
    }
    /**
     * 筛选整理压缩任务中缓存失效的实际需要压缩的任务队列
     * @param taskMap
     * @returns
     */
    async sortImageTask(taskMap) {
        const compressQueue = [];
        const { textureFormatConfigs, formatsInfo } = TextureCompress.allTextureCompressConfig;
        const { customConfigs } = TextureCompress.userCompressConfig;
        // 记录格式的压缩数量
        const collectFormatNum = {};
        for (const uuid of Object.keys(taskMap)) {
            const info = taskMap[uuid];
            const compressOptions = info.compressOptions;
            let mipmapFiles = [];
            if (info.hasMipmaps && TextureCompress.enableMipMaps) {
                try {
                    // TODO mipmap file 需要缓存机制管理
                    const files = await (0, minimaps_1.genMipmapFiles)(info.src, asset_library_1.buildAssetLibrary.getAssetTempDirByUuid(uuid));
                    if (!files.length) {
                        continue;
                    }
                    mipmapFiles = files;
                }
                catch (error) {
                    if (error instanceof Error) {
                        error.message = `{asset(${uuid})}` + error.message;
                    }
                    console.warn(error);
                    continue;
                }
            }
            const formats = Object.keys(compressOptions);
            const assetCustomConfigs = {};
            formats.forEach((format) => customConfigs[format] && (assetCustomConfigs[format] = customConfigs[format]));
            const newCompressInfo = { option: { mtime: info.mtime, src: info.src, compressOptions }, mipmapFiles, customConfigs: assetCustomConfigs };
            const dirty = !lodash_1.default.isEqual(TextureCompress.storedCompressInfo[uuid] && TextureCompress.storedCompressInfo[uuid].option, newCompressInfo.option);
            info.dest = [];
            info.dirty = dirty;
            info.suffix = [];
            let hasCompressConfig = false;
            Object.keys(compressOptions).forEach((format) => {
                let realFormat = format;
                if (TextureCompress.userCompressConfig.customConfigs[format]) {
                    realFormat = TextureCompress.userCompressConfig.customConfigs[format].format;
                }
                const formatType = formatsInfo[realFormat]?.formatType;
                if (!formatType) {
                    console.error(`Invalid format ${format}`);
                    return;
                }
                const cacheDest = (0, path_1.join)(TextureCompress.compressCacheDir, uuid.substr(0, 2), uuid + textureFormatConfigs[formatType].suffix);
                if (this.textureCompress && !dirty && (0, fs_extra_1.existsSync)(cacheDest)) {
                    info.dest.push(cacheDest);
                    info.suffix.push((0, utils_1.getSuffix)(formatsInfo[realFormat], textureFormatConfigs[formatType].suffix));
                    console.debug(`Use cache compress image of {Asset(${uuid})} ({link(${cacheDest})})`);
                    return;
                }
                info.dirty = true;
                if (TextureCompress.userCompressConfig.customConfigs[format]) {
                    // [自定义纹理压缩统计] 1.收集统计所需数据（自定义配置被使用次数）
                    increaseCustomCompressNum(TextureCompress.userCompressConfig.customConfigs[format]);
                }
                hasCompressConfig = true;
                compressQueue.push({
                    format,
                    src: info.src,
                    dest: cacheDest,
                    compressOptions: compressOptions[format],
                    customConfig: customConfigs[format],
                    uuid,
                    mipmapFiles,
                    suffix: (0, utils_1.getSuffix)(formatsInfo[realFormat], textureFormatConfigs[formatType].suffix),
                    formatType,
                });
                collectFormatNum[formatType] = (collectFormatNum[formatType] || 0) + 1;
            });
            if (hasCompressConfig) {
                this._compressAssetLen++;
            }
            newCompressInfo.dest = info.dest;
            TextureCompress.storedCompressInfo[uuid] = newCompressInfo;
        }
        console.debug(`sort compress task ${JSON.stringify(collectFormatNum)}`);
        return compressQueue;
    }
    executeCompressQueue() {
        if (!this._waitingCompressQueue.size) {
            return;
        }
        return new Promise((resolve, reject) => {
            try {
                this._compressExecuteInfo = {
                    reject,
                    resolve,
                    state: 'progress',
                    busyFormatType: {},
                    busyAsset: new Set(),
                    complete: 0,
                    total: this._waitingCompressQueue.size,
                    childProcess: 0,
                };
                this.emit('update-progress', `start compress task 0 / ${this._waitingCompressQueue.size}`);
                // 由于资源文件并发会有权限问题，压缩任务至多并发数 <= 压缩任务里的总资源数量
                for (let i = 0; i < this._compressAssetLen; i++) {
                    const nextTask = this._getNextTask();
                    nextTask && (this._compressImage(nextTask).catch((error) => {
                        reject(error);
                    }));
                }
            }
            catch (error) {
                reject(error);
            }
        });
    }
    _getNextTask() {
        for (const task of this._waitingCompressQueue.values()) {
            // TODO 小优化，其实加了核心数限制后，有可能遇到下一次获取任务时拿到了因为 busyAsset 导致延后的 sharp 任务，此时其实可以连续启动两个任务
            if (this._checkTaskCanExecute(task)) {
                return task;
            }
        }
        return null;
    }
    _checkTaskCanExecute(taskConfig) {
        const { busyAsset, busyFormatType } = this._compressExecuteInfo;
        if (busyAsset.has(taskConfig.uuid)) {
            return false;
        }
        if (busyFormatType[taskConfig.formatType] && !TextureCompress.allTextureCompressConfig.textureFormatConfigs[taskConfig.formatType].parallelism) {
            // 检查当前格式是否支持并行
            return false;
        }
        return true;
    }
    async _compressImage(config) {
        const { busyAsset, busyFormatType, total, childProcess } = this._compressExecuteInfo;
        const useChildProcess = TextureCompress.allTextureCompressConfig.textureFormatConfigs[config.formatType].childProcess;
        if (useChildProcess) {
            if (childProcess > numCPUs) {
                console.debug(`${config.formatType} wait for child process ${childProcess}`);
                // 超过最大进程数，需要等待
                return;
            }
            this._compressExecuteInfo.childProcess++;
        }
        let oldValue = busyFormatType[config.formatType];
        if (oldValue && oldValue > 0) {
            if (!TextureCompress.allTextureCompressConfig.textureFormatConfigs[config.formatType].parallelism) {
                return;
            }
            busyFormatType[config.formatType] = ++oldValue;
        }
        else {
            busyFormatType[config.formatType] = 1;
        }
        busyAsset.add(config.uuid);
        this.emit('update-progress', `execute compress task ${this._compressExecuteInfo.complete}/${total}, ${busyAsset.size} in progress`);
        this._waitingCompressQueue.delete(config);
        try {
            await this.compressImageByConfig(config);
        }
        catch (error) {
            console.error(error);
        }
        useChildProcess && (this._compressExecuteInfo.childProcess--);
        busyAsset.delete(config.uuid);
        busyFormatType[config.formatType] = --busyFormatType[config.formatType];
        this._compressExecuteInfo.complete++;
        await this._step();
    }
    /**
     * 检查压缩任务是否已经完成，如未完成，则继续执行剩下的任务
     * @returns
     */
    async _step() {
        if (this._waitingCompressQueue.size) {
            const nextTask = this._getNextTask();
            nextTask && this._compressImage(nextTask);
            return;
        }
        // 进入检查任务是否全部完成
        const { busyAsset, resolve } = this._compressExecuteInfo;
        if (!busyAsset.size) {
            return resolve();
        }
    }
    async customCompressImage(compressQueue, infos) {
        for (let i = 0; i < infos.pkgNameOrder.length; i++) {
            const pkgName = infos.pkgNameOrder[i];
            const handler = infos.handles[pkgName];
            if (!handler) {
                continue;
            }
            try {
                console.debug(`Start custom compress(${pkgName})`);
                // 实际需要压缩的纹理任务
                await handler(compressQueue);
            }
            catch (error) {
                console.error(error);
                console.error(`Custom Compress (${pkgName}) failed!`);
            }
        }
    }
    async compressImageByConfig(optionItem) {
        const { dest } = optionItem;
        let src = optionItem.src;
        await (0, fs_extra_1.ensureDir)((0, path_1.dirname)(dest));
        try {
            if (optionItem.compressOptions.quality === 100 && (0, path_1.extname)(optionItem.src).endsWith(optionItem.format)) {
                console.log(`${optionItem.format} with quality is 100, will copy the image from ${optionItem.src} to ${optionItem.dest}`);
                await (0, fs_extra_1.copy)(optionItem.src, optionItem.dest, { overwrite: true });
                return;
            }
        }
        catch (error) {
            console.warn(error);
        }
        if ((0, path_1.extname)(src) === '.webp') {
            const image = (0, sharp_1.default)(src);
            src = src.replace('webp', 'png');
            await image.toFile(src);
        }
        let compressFunc;
        // 自定义压缩流程
        if (optionItem.customConfig) {
            try {
                console.debug(`start custom compress config ${optionItem.format}(${optionItem.customConfig.name})`);
                await (0, compress_tool_1.compressCustomFormat)({
                    ...optionItem,
                    src,
                });
                console.debug('Custom compress config', `${optionItem.format}(${optionItem.customConfig.name})`, 'sucess');
                return;
            }
            catch (error) {
                console.warn(`Compress {asset(${optionItem.uuid})} with custom config failed!`);
                console.warn(error);
                // 自定义纹理压缩失败后，回退成默认的压缩格式
                compressFunc = (0, compress_tool_1.getCompressFunc)(optionItem.customConfig.format);
                if (!compressFunc) {
                    console.warn(`Invalid format ${optionItem.customConfig.format}`);
                    return;
                }
            }
        }
        compressFunc = compressFunc || (0, compress_tool_1.getCompressFunc)(optionItem.format);
        if (!compressFunc) {
            console.warn(`Invalid format ${optionItem.format}`);
            return;
        }
        // 正常压缩流程
        await compressFunc({
            ...optionItem,
            src,
        });
        // 依赖第三方工具的纹理压缩格式才需要依赖构建生成
        if (TextureCompress.enableMipMaps) {
            try {
                const files = await (0, minimaps_1.compressMipmapFiles)({
                    ...optionItem,
                    src,
                }, compressFunc);
                if (files.length) {
                    files.splice(0, 0, (0, fs_extra_1.readFileSync)(optionItem.dest));
                    const data = cc_1.ImageAsset.mergeCompressedTextureMips(files);
                    await (0, fs_extra_1.outputFile)(optionItem.dest, data);
                }
            }
            catch (error) {
                console.error(error);
                await (0, fs_extra_1.remove)(optionItem.dest);
                console.error(`Generate {asset(${optionItem.uuid})} compress texture mipmap files failed!`);
            }
        }
        try {
            // 注意： 需要使用 optionItem.src 判断，src 变量可能被修改
            if ((0, path_1.extname)(optionItem.src).endsWith(optionItem.format)) {
                const srcState = await (0, fs_extra_1.stat)(optionItem.src);
                const destState = await (0, fs_extra_1.stat)(optionItem.dest);
                if (destState.size > srcState.size) {
                    console.log(`The compressed image(${optionItem.dest}) size(${destState.size}) is larger than the original image(${optionItem.src}) size(${srcState.size}), and the original image will be used. To ignore this protection mechanism, please configure it in Project Settings -> Texture Compression Configuration.`);
                    await (0, fs_extra_1.copy)(optionItem.src, optionItem.dest, { overwrite: true });
                }
            }
        }
        catch (error) {
            console.warn(error);
        }
    }
}
exports.TextureCompress = TextureCompress;
async function previewCompressImage(assetUuid, platform = 'web-mobile') {
    const defaultCompressManager = new TextureCompress(platform, true);
    await defaultCompressManager.init();
    const assetInfo = asset_library_1.buildAssetLibrary.getAsset(assetUuid);
    const task = defaultCompressManager.addTaskWithAssetInfo(assetInfo);
    if (!task) {
        return;
    }
    await defaultCompressManager.run();
    return task;
}
async function queryCompressCache(uuid) {
    await TextureCompress.initCommonOptions();
    return TextureCompress.queryTextureCompressCache(uuid);
}
function increaseCustomCompressNum(config) {
    if (!config) {
        return;
    }
    if (!config.num) {
        config.num = 0;
    }
    config.num++;
}
async function queryAllCompressConfig() {
    const customConfig = await builder_config_1.default.getProject('textureCompressConfig.customConfigs');
    const customFormats = {};
    if (customConfig && Object.keys(customConfig).length) {
        for (const config of Object.values(customConfig)) {
            customFormats[config.id] = {
                ...texture_compress_1.formatsInfo[config.format],
                displayName: config.name,
                value: config.id,
                custom: true,
            };
        }
    }
    return {
        defaultSupport: texture_compress_1.defaultSupport,
        configGroups: texture_compress_1.configGroups,
        textureFormatConfigs: texture_compress_1.textureFormatConfigs,
        formatsInfo: {
            ...texture_compress_1.formatsInfo,
            ...customFormats,
        },
        customFormats,
        platformConfig: plugin_1.pluginManager.getTexturePlatformConfigs(),
    };
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2Fzc2V0LWhhbmRsZXIvdGV4dHVyZS1jb21wcmVzcy9pbmRleC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFtbUJBLG9EQVVDO0FBRUQsZ0RBR0M7QUFhRCx3REF5QkM7QUF4cEJELHVDQUEwSztBQUMxSywrQkFBd0Q7QUFDeEQseUNBQWtGO0FBQ2xGLG1EQUF3RTtBQUN4RSwyQkFBZ0M7QUFDaEMsK0RBQWdFO0FBQ2hFLG1DQUF1RDtBQUN2RCxtQ0FBc0M7QUFHdEMsMkJBQTBCO0FBQzFCLE1BQU0sT0FBTyxHQUFHLElBQUEsU0FBSSxHQUFFLENBQUMsTUFBTSxDQUFDO0FBQzlCLGtEQUEwQjtBQUMxQixvREFBNEI7QUFDNUIsbURBQXVEO0FBQ3ZELHlEQUF5RDtBQUl6RCx1REFBMkQ7QUFDM0QseUVBQXFIO0FBQ3JILG1GQUFrRjtBQXlCbEYsTUFBYSxlQUFnQixTQUFRLHFCQUFZO0lBQzdDLFFBQVEsR0FBbUMsRUFBRSxDQUFDO0lBQzlDLFFBQVEsQ0FBUztJQUVqQixNQUFNLENBQUMsZ0JBQWdCLEdBQTJCLEVBQUUsQ0FBQztJQUNyRCxNQUFNLENBQUMseUJBQXlCLEdBQW9FLEVBQUUsQ0FBQztJQUN2RyxNQUFNLENBQUMsd0JBQXdCLENBQTJCO0lBQzFELE1BQU0sQ0FBQyxrQkFBa0IsQ0FBcUI7SUFDOUMsTUFBTSxDQUFDLGdCQUFnQixHQUFHLElBQUEsV0FBSSxFQUFDLGdDQUFlLENBQUMsV0FBVyxFQUFFLE1BQU0sRUFBRSxTQUFTLEVBQUUsaUJBQWlCLENBQUMsQ0FBQztJQUNsRyxNQUFNLENBQUMsa0JBQWtCLEdBQXNDLEVBQUUsQ0FBQztJQUNsRSxNQUFNLENBQUMsc0JBQXNCLEdBQUcsSUFBQSxXQUFJLEVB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QUMsWUFBWSxDQUFDLEVBQUUsQ0FBQztZQUMvQyxhQUFhLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQyxHQUFHO2dCQUN2QixHQUFHLDhCQUFXLENBQUMsTUFBTSxDQUFDLE1BQU0sQ0FBQztnQkFDN0IsV0FBVyxFQUFFLE1BQU0sQ0FBQyxJQUFJO2dCQUN4QixLQUFLLEVBQUUsTUFBTSxDQUFDLEVBQUU7Z0JBQ2hCLE1BQU0sRUFBRSxJQUFJO2FBQ2YsQ0FBQztRQUNOLENBQUM7SUFDTCxDQUFDO0lBRUQsT0FBTztRQUNILGNBQWMsRUFBZCxpQ0FBYztRQUNkLFlBQVksRUFBWiwrQkFBWTtRQUNaLG9CQUFvQixFQUFwQix1Q0FBb0I7UUFDcEIsV0FBVyxFQUFFO1lBQ1QsR0FBRyw4QkFBVztZQUNkLEdBQUcsYUFBYTtTQUNuQjtRQUNELGFBQWE7UUFDYixjQUFjLEVBQUUsc0JBQWEsQ0FBQyx5QkFBeUIsRUFBRTtLQUM1RCxDQUFDO0FBQ04sQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGNvcHlTeW5jLCBlbnN1cmVEaXJTeW5jLCBvdXRwdXRGaWxlLCByZWFkRmlsZVN5bmMsIHJlYWRKc29uU3luYywgcmVtb3ZlLCBzdGF0LCBleGlzdHNTeW5jLCBvdXRwdXRKU09OU3luYywgY29weSwgZW5zdXJlRGlyLCBleGlzdHMsIG91dHB1dEpTT04gfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyBiYXNlbmFtZSwgZGlybmFtZSwgZXh0bmFtZSwgam9pbiB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgY2hlY2tIYXNNaXBNYXBzLCBjb21wcmVzc01pcG1hcEZpbGVzLCBnZW5NaXBtYXBGaWxlcyB9IGZyb20gJy4vbWluaW1hcHMnO1xuaW1wb3J0IHsgY29tcHJlc3NDdXN0b21Gb3JtYXQsIGdldENvbXByZXNzRnVuYyB9IGZyb20gJy4vY29tcHJlc3MtdG9vbCc7XG5pbXBvcnQgeyBJbWFnZUFzc2V0IH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgYnVpbGRBc3NldExpYnJhcnkgfSBmcm9tICcuLi8uLi9tYW5hZ2VyL2Fzc2V0LWxpYnJhcnknO1xuaW1wb3J0IHsgY2hhbmdlSW5mb1RvTGFiZWwsIGdldFN1ZmZpeCB9IGZyb20gJy4vdXRpbHMnO1xuaW1wb3J0IHsgRXZlbnRFbWl0dGVyIH0gZnJvbSAnc3RyZWFtJztcblxuaW1wb3J0IHsgQXNzZXQsIFZpcnR1YWxBc3NldCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYi9saWJzL2Fzc2V0JztcbmltcG9ydCB7IGNwdXMgfSBmcm9tICdvcyc7XG5jb25zdCBudW1DUFVzID0gY3B1cygpLmxlbmd0aDtcbmltcG9ydCBTaGFycCBmcm9tICdzaGFycCc7XG5pbXBvcnQgTG9kYXNoIGZyb20gJ2xvZGFzaCc7XG5pbXBvcnQgeyBmb3JtYXRNU1RpbWUgfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS91dGlscyc7XG5pbXBvcnQgeyBuZXdDb25zb2xlIH0gZnJvbSAnLi4vLi4vLi4vLi4vLi4vYmFzZS9jb25zb2xlJztcbmltcG9ydCB7IElDdXN0b21Db25maWcsIElUZXh0dXJlQ29tcHJlc3NGb3JtYXRUeXBlLCBBbGxUZXh0dXJlQ29tcHJlc3NDb25maWcsIFVzZXJDb21wcmVzc0NvbmZpZywgSUNvbXByZXNzQ29uZmlnIH0gZnJvbSAnLi4vLi4vLi4vLi4vQHR5cGVzJztcbmltcG9ydCB7IElCdWlsZEFzc2V0SGFuZGxlckluZm8gfSBmcm9tICcuLi8uLi8uLi8uLi9AdHlwZXMvcHJpdmF0ZSc7XG5pbXBvcnQgeyBJSW1hZ2VUYXNrSW5mbywgSVRleHR1cmVGb3JtYXRJbmZvIH0gZnJvbSAnLi4vLi4vLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBwbHVnaW5NYW5hZ2VyIH0gZnJvbSAnLi4vLi4vLi4vLi4vbWFuYWdlci9wbHVnaW4nO1xuaW1wb3J0IHsgY29uZmlnR3JvdXBzLCBkZWZhdWx0U3VwcG9ydCwgZm9ybWF0c0luZm8sIHRleHR1cmVGb3JtYXRDb25maWdzIH0gZnJvbSAnLi4vLi4vLi4vLi4vc2hhcmUvdGV4dHVyZS1jb21wcmVzcyc7XG5pbXBvcnQgYnVpbGRlckNvbmZpZywgeyBCdWlsZEdsb2JhbEluZm8gfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS9idWlsZGVyLWNvbmZpZyc7XG5pbnRlcmZhY2UgQ29tcHJlc3NDYWNoZUluZm8ge1xuICAgIG9wdGlvbjoge1xuICAgICAgICBtdGltZTogbnVtYmVyIHwgc3RyaW5nO1xuICAgICAgICBzcmM6IHN0cmluZztcbiAgICAgICAgY29tcHJlc3NPcHRpb25zOiBSZWNvcmQ8c3RyaW5nLCBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBudW1iZXI+PjtcbiAgICB9O1xuICAgIG1pcG1hcEZpbGVzOiBzdHJpbmdbXSB8IHVuZGVmaW5lZDtcbiAgICBjdXN0b21Db25maWdzOiBSZWNvcmQ8c3RyaW5nLCBJQ3VzdG9tQ29uZmlnPjtcbiAgICBkZXN0Pzogc3RyaW5nW107XG59XG5cbmludGVyZmFjZSBDb21wcmVzc0V4ZWN1dGVJbmZvIHtcbiAgICAvLyDlrZjlgqjlvZPliY3mnInlnKjmiafooYzljovnvKnku7vliqHmoLzlvI/nmoTlhbfkvZPku7vliqHmlbDph48g77yM5pa55L6/5Yqg6ZSBXG4gICAgYnVzeUZvcm1hdFR5cGU6IFBhcnRpYWw8UmVjb3JkPElUZXh0dXJlQ29tcHJlc3NGb3JtYXRUeXBlIHwgc3RyaW5nLCBudW1iZXI+PjtcbiAgICAvLyDlrZjlgqjlvZPliY3mnInlnKjmiafooYzljovnvKnku7vliqHnmoTotYTmupAgdXVpZCDvvIzmlrnkvr/liqDplIFcbiAgICBidXN5QXNzZXQ6IFNldDxzdHJpbmc+O1xuICAgIHJlc29sdmU6IEZ1bmN0aW9uO1xuICAgIHJlamVjdDogRnVuY3Rpb247XG4gICAgc3RhdGU6ICdwcm9ncmVzcycgfCAnc3VjY2VzcycgfCAnZmFpbGVkJztcbiAgICBjb21wbGV0ZTogbnVtYmVyO1xuICAgIHRvdGFsOiBudW1iZXI7XG4gICAgY2hpbGRQcm9jZXNzOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBUZXh0dXJlQ29tcHJlc3MgZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICAgIF90YXNrTWFwOiBSZWNvcmQ8c3RyaW5nLCBJSW1hZ2VUYXNrSW5mbz4gPSB7fTtcbiAgICBwbGF0Zm9ybTogc3RyaW5nO1xuXG4gICAgc3RhdGljIG92ZXJ3cml0ZUZvcm1hdHM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcbiAgICBzdGF0aWMgX3ByZXNldElkVG9Db21wcmVzc09wdGlvbjogUmVjb3JkPHN0cmluZywgUmVjb3JkPHN0cmluZywgUmVjb3JkPHN0cmluZywgbnVtYmVyIHwgc3RyaW5nPj4+ID0ge307XG4gICAgc3RhdGljIGFsbFRleHR1cmVDb21wcmVzc0NvbmZpZzogQWxsVGV4dHVyZUNvbXByZXNzQ29uZmlnO1xuICAgIHN0YXRpYyB1c2VyQ29tcHJlc3NDb25maWc6IFVzZXJDb21wcmVzc0NvbmZpZztcbiAgICBzdGF0aWMgY29tcHJlc3NDYWNoZURpciA9IGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LCAndGVtcCcsICdidWlsZGVyJywgJ0NvbXByZXNzVGV4dHVyZScpO1xuICAgIHN0YXRpYyBzdG9yZWRDb21wcmVzc0luZm86IFJlY29yZDxzdHJpbmcsIENvbXByZXNzQ2FjaGVJbmZvPiA9IHt9O1xuICAgIHN0YXRpYyBzdG9yZWRDb21wcmVzc0luZm9QYXRoID0gam9pbihUZXh0dXJlQ29tcHJlc3MuY29tcHJlc3NDYWNoZURpciwgJ2NvbXByZXNzLWluZm8uanNvbicpO1xuICAgIHN0YXRpYyBlbmFibGVNaXBNYXBzID0gZmFsc2U7XG5cbiAgICBfd2FpdGluZ0NvbXByZXNzUXVldWU6IFNldDxJQ29tcHJlc3NDb25maWc+ID0gbmV3IFNldCgpO1xuICAgIF9jb21wcmVzc0Fzc2V0TGVuID0gMDtcbiAgICBfY29tcHJlc3NFeGVjdXRlSW5mbzogQ29tcHJlc3NFeGVjdXRlSW5mbyB8IG51bGwgPSBudWxsO1xuICAgIHRleHR1cmVDb21wcmVzczogYm9vbGVhbjtcblxuICAgIGNvbnN0cnVjdG9yKHBsYXRmb3JtOiBzdHJpbmcsIHRleHR1cmVDb21wcmVzcz86IGJvb2xlYW4pIHtcbiAgICAgICAgc3VwZXIoKTtcbiAgICAgICAgdGhpcy5wbGF0Zm9ybSA9IHBsYXRmb3JtO1xuICAgICAgICB0aGlzLnRleHR1cmVDb21wcmVzcyA9IHRleHR1cmVDb21wcmVzcyA/PyB0cnVlO1xuICAgIH1cblxuICAgIHN0YXRpYyBhc3luYyBpbml0Q29tbW9uT3B0aW9ucygpIHtcbiAgICAgICAgVGV4dHVyZUNvbXByZXNzLmFsbFRleHR1cmVDb21wcmVzc0NvbmZpZyA9IGF3YWl0IHF1ZXJ5QWxsQ29tcHJlc3NDb25maWcoKTtcbiAgICAgICAgaWYgKGV4aXN0c1N5bmMoVGV4dHVyZUNvbXByZXNzLnN0b3JlZENvbXByZXNzSW5mb1BhdGgpKSB7XG4gICAgICAgICAgICBUZXh0dXJlQ29tcHJlc3Muc3RvcmVkQ29tcHJlc3NJbmZvID0gcmVhZEpzb25TeW5jKFRleHR1cmVDb21wcmVzcy5zdG9yZWRDb21wcmVzc0luZm9QYXRoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIFRleHR1cmVDb21wcmVzcy5zdG9yZWRDb21wcmVzc0luZm8gPSB7fTtcbiAgICAgICAgfVxuICAgICAgICBUZXh0dXJlQ29tcHJlc3MuZW5hYmxlTWlwTWFwcyA9ICEhKGF3YWl0IGJ1aWxkZXJDb25maWcuZ2V0UHJvamVjdDxib29sZWFuPigndGV4dHVyZUNvbXByZXNzQ29uZmlnLmdlbk1pcG1hcHMnKSk7XG4gICAgfVxuXG4gICAgYXN5bmMgaW5pdCgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy51cGRhdGVVc2VyQ29uZmlnKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5pu05paw57yT5a2Y55qE57q555CG5Y6L57yp6aG555uu6YWN572uXG4gICAgICovXG4gICAgYXN5bmMgdXBkYXRlVXNlckNvbmZpZygpIHtcbiAgICAgICAgYXdhaXQgVGV4dHVyZUNvbXByZXNzLmluaXRDb21tb25PcHRpb25zKCk7XG4gICAgICAgIC8vIOafpeivoue6ueeQhuWOi+e8qemFjee9ruetiVxuICAgICAgICBUZXh0dXJlQ29tcHJlc3MudXNlckNvbXByZXNzQ29uZmlnID0gYXdhaXQgYnVpbGRlckNvbmZpZy5nZXRQcm9qZWN0PFVzZXJDb21wcmVzc0NvbmZpZz4oJ3RleHR1cmVDb21wcmVzc0NvbmZpZycpIGFzIFVzZXJDb21wcmVzc0NvbmZpZztcbiAgICAgICAgY29uc3QgeyBjdXN0b21Db25maWdzIH0gPSBUZXh0dXJlQ29tcHJlc3MudXNlckNvbXByZXNzQ29uZmlnO1xuICAgICAgICAvLyDmlLbpm4bnm67liY3lt7LmnInphY3nva7lhoXkvJropobnm5bnjrDmnInmoLzlvI/nmoTphY3nva7pm4blkIhcbiAgICAgICAgY29uc3Qgb3ZlcndyaXRlRm9ybWF0czogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9O1xuICAgICAgICBpZiAoY3VzdG9tQ29uZmlncyAmJiBPYmplY3QudmFsdWVzKGN1c3RvbUNvbmZpZ3MpLmxlbmd0aCkge1xuICAgICAgICAgICAgT2JqZWN0LnZhbHVlcyhjdXN0b21Db25maWdzIGFzIFJlY29yZDxzdHJpbmcsIElDdXN0b21Db25maWc+KS5mb3JFYWNoKChmb3JtYXRDb25maWcpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoZm9ybWF0Q29uZmlnLm92ZXJ3cml0ZSkge1xuICAgICAgICAgICAgICAgICAgICBvdmVyd3JpdGVGb3JtYXRzW2Zvcm1hdENvbmZpZy5mb3JtYXRdID0gZm9ybWF0Q29uZmlnLmlkO1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBjb21wcmVzcyBmb3JtYXQgKCR7Zm9ybWF0Q29uZmlnLmZvcm1hdH0pIHdpbGwgYmUgb3ZlcndyaXR0ZW4gYnkgY3VzdG9tIGNvbXByZXNzICR7Zm9ybWF0Q29uZmlnLmlkfSgke2Zvcm1hdENvbmZpZy5uYW1lfSlgKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICBUZXh0dXJlQ29tcHJlc3Mub3ZlcndyaXRlRm9ybWF0cyA9IG92ZXJ3cml0ZUZvcm1hdHM7XG4gICAgICAgIFRleHR1cmVDb21wcmVzcy5fcHJlc2V0SWRUb0NvbXByZXNzT3B0aW9uID0ge307XG4gICAgfVxuXG4gICAgc3RhdGljIHF1ZXJ5VGV4dHVyZUNvbXByZXNzQ2FjaGUodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiBUZXh0dXJlQ29tcHJlc3Muc3RvcmVkQ29tcHJlc3NJbmZvW3V1aWRdO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOagueaNrui1hOa6kOS/oeaBr+i/lOWbnui1hOa6kOeahOe6ueeQhuWOi+e8qeS7u+WKoe+8jOaXoOWOi+e8qeS7u+WKoeeahOi/lOWbniBudWxsXG4gICAgICogQHBhcmFtIGFzc2V0SW5mbyBcbiAgICAgKiBAcmV0dXJucyBJSW1hZ2VUYXNrSW5mbyB8IG51bGxcbiAgICAgKi9cbiAgICBhZGRUYXNrKHV1aWQ6IHN0cmluZywgdGFzazogSUltYWdlVGFza0luZm8pIHtcbiAgICAgICAgaWYgKHRoaXMuX3Rhc2tNYXBbdXVpZF0pIHtcbiAgICAgICAgICAgIE9iamVjdC5hc3NpZ24odGhpcy5fdGFza01hcFt1dWlkXSwgdGFzayk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLl90YXNrTWFwW3V1aWRdID0gdGFzaztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdGhpcy5fdGFza01hcFt1dWlkXTtcbiAgICB9XG4gICAgLyoqXG4gICAgICog5qC55o2uIEltYWdlIOS/oeaBr+a3u+WKoOi1hOa6kOeahOWOi+e8qeS7u+WKoVxuICAgICAqIEBwYXJhbSBhc3NldEluZm8g77yI5LiN5pSv5oyB6Ieq5Yqo5Zu+6ZuG77yJXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYWRkVGFza1dpdGhBc3NldEluZm8oYXNzZXRJbmZvOiBBc3NldCB8IFZpcnR1YWxBc3NldCkge1xuICAgICAgICBpZiAodGhpcy5fdGFza01hcFthc3NldEluZm8udXVpZF0pIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl90YXNrTWFwW2Fzc2V0SW5mby51dWlkXTtcbiAgICAgICAgfVxuICAgICAgICAvLyDoh6rliqjlm77pm4bml6Dms5Xnm7TmjqXpgJrov4cgYXNzZXRJbmZvIOiOt+WPluWIsOato+ehrueahOWOi+e8qeS7u+WKoVxuICAgICAgICBpZiAoYXNzZXRJbmZvLm1ldGEuaW1wb3J0ZXIgPT09ICdhdXRvLWF0bGFzJykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHRhc2sgPSB0aGlzLmdlblRhc2tJbmZvRnJvbUFzc2V0SW5mbyhhc3NldEluZm8pO1xuICAgICAgICBpZiAoIXRhc2spIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLl90YXNrTWFwW2Fzc2V0SW5mby51dWlkXSA9IHRhc2s7XG4gICAgICAgIHJldHVybiB0YXNrO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOagueaNruWbvumbhuaIluiAhSBJbWFnZSDotYTmupDkv6Hmga/ov5Tlm57otYTmupDnmoTnurnnkIbljovnvKnku7vliqHvvIzml6DljovnvKnku7vliqHnmoTov5Tlm54gbnVsbFxuICAgICAqL1xuICAgIGdlblRhc2tJbmZvRnJvbUFzc2V0SW5mbyhhc3NldEluZm86IEFzc2V0IHwgVmlydHVhbEFzc2V0KSB7XG4gICAgICAgIGlmICh0aGlzLl90YXNrTWFwW2Fzc2V0SW5mby51dWlkXSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX3Rhc2tNYXBbYXNzZXRJbmZvLnV1aWRdO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNvbXByZXNzU2V0dGluZ3MgPSBhc3NldEluZm8ubWV0YS51c2VyRGF0YS5jb21wcmVzc1NldHRpbmdzO1xuICAgICAgICBpZiAoIWNvbXByZXNzU2V0dGluZ3MgfHwgIWNvbXByZXNzU2V0dGluZ3MudXNlQ29tcHJlc3NUZXh0dXJlKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWIpOaWrei1hOa6kOaYr+WQpuWtmOWcqFxuICAgICAgICBsZXQgZXh0TmFtZSA9IChhc3NldEluZm8gYXMgQXNzZXQpLmV4dG5hbWU7XG4gICAgICAgIGlmICghYXNzZXRJbmZvLm1ldGEuZmlsZXMuaW5jbHVkZXMoZXh0TmFtZSkpIHtcbiAgICAgICAgICAgIC8vIEhBQ0sg5q2k5aSE5YGH5a6a5LqG5q+P5byg5Zu+5a+85YWl5ZCO5aaC5p6c5pS55LqG5ZCO57yA5LiA5a6a5piv6L2s5oiQIHBuZyAvIGpwZyDnrYnvvIzkvYbnm67liY3msqHmnInlpb3nmoTmlrnlvI/lvpfnn6Xov5nkuKrkv6Hmga9cbiAgICAgICAgICAgIGV4dE5hbWUgPSBhc3NldEluZm8ubWV0YS5maWxlcy5maW5kKChmaWxlRXh0TmFtZSkgPT4gWycucG5nJywgJy5qcGcnXS5pbmNsdWRlcyhmaWxlRXh0TmFtZSkpIHx8ICcucG5nJztcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBzcmMgPSBhc3NldEluZm8ubGlicmFyeSArIGV4dE5hbWU7XG4gICAgICAgIGlmIChhc3NldEluZm8ubWV0YS5pbXBvcnRlciAhPT0gJ2F1dG8tYXRsYXMnICYmICFzcmMpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihgZ2VuVGFza0luZm9Gcm9tQXNzZXRJbmZvIGZhaWxlZCAhIEltYWdlIGFzc2V0IGRvZXMgbm90IGV4aXN0OiAke2Fzc2V0SW5mby5zb3VyY2V9YCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBjb21wcmVzc09wdGlvbnMgPSB0aGlzLmdldENvbXByZXNzT3B0aW9ucyhjb21wcmVzc1NldHRpbmdzLnByZXNldElkKTtcbiAgICAgICAgaWYgKCFjb21wcmVzc09wdGlvbnMpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3JjLFxuICAgICAgICAgICAgcHJlc2V0SWQ6IGNvbXByZXNzU2V0dGluZ3MucHJlc2V0SWQsXG4gICAgICAgICAgICBjb21wcmVzc09wdGlvbnMsXG4gICAgICAgICAgICBoYXNBbHBoYTogYXNzZXRJbmZvLm1ldGEudXNlckRhdGEuaGFzQWxwaGEsXG4gICAgICAgICAgICBtdGltZTogYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXRQcm9wZXJ0eShhc3NldEluZm8sICdtdGltZScpLFxuICAgICAgICAgICAgaGFzTWlwbWFwczogVGV4dHVyZUNvbXByZXNzLmVuYWJsZU1pcE1hcHMgPyBjaGVja0hhc01pcE1hcHMoYXNzZXRJbmZvLm1ldGEpIDogZmFsc2UsXG4gICAgICAgICAgICBkZXN0OiBbXSxcbiAgICAgICAgICAgIHN1ZmZpeDogW10sXG4gICAgICAgIH07XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5qC55o2u57q555CG5Y6L57yp6YWN572uIGlkIOiOt+WPluWvueW6lOeahOe6ueeQhuWOi+e8qemAiemhuVxuICAgICAqIEBwYXJhbSBwcmVzZXRJZCBcbiAgICAgKiBAcmV0dXJucyBSZWNvcmQ8c3RyaW5nLCBudW1iZXIgfCBzdHJpbmc+IHwgbnVsbFxuICAgICAqL1xuICAgIGdldENvbXByZXNzT3B0aW9ucyhwcmVzZXRJZDogc3RyaW5nKTogKFJlY29yZDxzdHJpbmcsIFJlY29yZDxzdHJpbmcsIG51bWJlciB8IHN0cmluZz4+KSB8IG51bGwge1xuICAgICAgICBpZiAoVGV4dHVyZUNvbXByZXNzLl9wcmVzZXRJZFRvQ29tcHJlc3NPcHRpb25bcHJlc2V0SWRdKSB7XG4gICAgICAgICAgICByZXR1cm4gVGV4dHVyZUNvbXByZXNzLl9wcmVzZXRJZFRvQ29tcHJlc3NPcHRpb25bcHJlc2V0SWRdO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHsgdXNlclByZXNldCwgZGVmYXVsdENvbmZpZywgY3VzdG9tQ29uZmlncyB9ID0gVGV4dHVyZUNvbXByZXNzLnVzZXJDb21wcmVzc0NvbmZpZztcbiAgICAgICAgY29uc3QgeyBwbGF0Zm9ybUNvbmZpZywgY3VzdG9tRm9ybWF0cyB9ID0gVGV4dHVyZUNvbXByZXNzLmFsbFRleHR1cmVDb21wcmVzc0NvbmZpZztcblxuICAgICAgICBpZiAoIXBsYXRmb3JtQ29uZmlnW3RoaXMucGxhdGZvcm1dKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB0ZXh0dXJlQ29tcHJlc3NDb25maWcgPSBwbGF0Zm9ybUNvbmZpZ1t0aGlzLnBsYXRmb3JtXS50ZXh0dXJlQ29tcHJlc3NDb25maWc7XG4gICAgICAgIGlmICghdGV4dHVyZUNvbXByZXNzQ29uZmlnKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwbGF0Zm9ybVR5cGUgPSB0ZXh0dXJlQ29tcHJlc3NDb25maWcucGxhdGZvcm1UeXBlO1xuICAgICAgICBjb25zdCBjb25maWcgPSB1c2VyUHJlc2V0W3ByZXNldElkXSB8fCBkZWZhdWx0Q29uZmlnW3ByZXNldElkXSB8fCBkZWZhdWx0Q29uZmlnLmRlZmF1bHQ7XG4gICAgICAgIGlmICghY29uZmlnIHx8ICghY29uZmlnLm9wdGlvbnNbcGxhdGZvcm1UeXBlXSAmJiAoIWNvbmZpZy5vdmVyd3JpdGUgfHwgIWNvbmZpZy5vdmVyd3JpdGVbdGhpcy5wbGF0Zm9ybV0pKSkge1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgSW52YWxpZCBjb21wcmVzcyB0YXNrOiAke0pTT04uc3RyaW5naWZ5KGNvbmZpZyl9YCk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBsZXQgY29tcHJlc3NPcHRpb25zOiBSZWNvcmQ8c3RyaW5nLCBSZWNvcmQ8c3RyaW5nLCBudW1iZXIgfCBzdHJpbmc+PiA9IHt9O1xuICAgICAgICBpZiAoY29uZmlnLm92ZXJ3cml0ZSAmJiBjb25maWcub3ZlcndyaXRlW3RoaXMucGxhdGZvcm1dKSB7XG4gICAgICAgICAgICBjb21wcmVzc09wdGlvbnMgPSBjb25maWcub3ZlcndyaXRlW3RoaXMucGxhdGZvcm1dO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3Qgc3VwcG9ydCA9IHRleHR1cmVDb21wcmVzc0NvbmZpZy5zdXBwb3J0O1xuICAgICAgICAgICAgLy8gY29uc3Qgc3VmZml4TWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG4gICAgICAgICAgICBPYmplY3Qua2V5cyhjb25maWcub3B0aW9uc1twbGF0Zm9ybVR5cGVdKS5mb3JFYWNoKChmb3JtYXQpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBmb3JtYXRzOiBzdHJpbmdbXSA9IFsuLi5zdXBwb3J0LnJnYmEsIC4uLnN1cHBvcnQucmdiXTtcbiAgICAgICAgICAgICAgICBpZiAoZm9ybWF0cy5pbmNsdWRlcyhmb3JtYXQpIHx8IE9iamVjdC5rZXlzKGN1c3RvbUZvcm1hdHMpLmluY2x1ZGVzKGZvcm1hdCkpIHtcbiAgICAgICAgICAgICAgICAgICAgY29tcHJlc3NPcHRpb25zW2Zvcm1hdF0gPSBKU09OLnBhcnNlKEpTT04uc3RyaW5naWZ5KGNvbmZpZy5vcHRpb25zW3BsYXRmb3JtVHlwZV1bZm9ybWF0XSkpO1xuICAgICAgICAgICAgICAgICAgICAvLyBzdWZmaXhNYXBbZm9ybWF0XSA9IHRleHR1cmVGb3JtYXRDb25maWdzW2Zvcm1hdHNJbmZvW2Zvcm1hdF0uZm9ybWF0VHlwZV0uc3VmZml4O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIC8vIOaUtumbhuebruWJjeW3suaciemFjee9ruWGheS8muimhueblueOsOacieagvOW8j+eahOmFjee9rumbhuWQiFxuICAgICAgICBjb25zdCBvdmVyd3JpdGVGb3JtYXRzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG4gICAgICAgIGlmIChjdXN0b21Db25maWdzICYmIE9iamVjdC52YWx1ZXMoY3VzdG9tQ29uZmlncykubGVuZ3RoKSB7XG4gICAgICAgICAgICBPYmplY3QudmFsdWVzKGN1c3RvbUNvbmZpZ3MgYXMgUmVjb3JkPHN0cmluZywgSUN1c3RvbUNvbmZpZz4pLmZvckVhY2goKGZvcm1hdENvbmZpZykgPT4ge1xuICAgICAgICAgICAgICAgIGlmIChmb3JtYXRDb25maWcub3ZlcndyaXRlKSB7XG4gICAgICAgICAgICAgICAgICAgIG92ZXJ3cml0ZUZvcm1hdHNbZm9ybWF0Q29uZmlnLmZvcm1hdF0gPSBmb3JtYXRDb25maWcuaWQ7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoYGNvbXByZXNzIGZvcm1hdCAoJHtmb3JtYXRDb25maWcuZm9ybWF0fSkgd2lsbCBiZSBvdmVyd3JpdHRlbiBieSBjdXN0b20gY29tcHJlc3MgJHtmb3JtYXRDb25maWcuaWR9KCR7Zm9ybWF0Q29uZmlnLm5hbWV9KWApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIE9iamVjdC5rZXlzKG92ZXJ3cml0ZUZvcm1hdHMpLmZvckVhY2goKGZvcm1hdCkgPT4ge1xuICAgICAgICAgICAgaWYgKGNvbXByZXNzT3B0aW9uc1tmb3JtYXRdKSB7XG4gICAgICAgICAgICAgICAgY29tcHJlc3NPcHRpb25zW292ZXJ3cml0ZUZvcm1hdHNbZm9ybWF0XV0gPSBjb21wcmVzc09wdGlvbnNbZm9ybWF0XTtcbiAgICAgICAgICAgICAgICBkZWxldGUgY29tcHJlc3NPcHRpb25zW2Zvcm1hdF07XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmICghT2JqZWN0LmtleXMoY29tcHJlc3NPcHRpb25zKS5sZW5ndGgpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIFRleHR1cmVDb21wcmVzcy5fcHJlc2V0SWRUb0NvbXByZXNzT3B0aW9uW3ByZXNldElkXSA9IGNvbXByZXNzT3B0aW9ucztcbiAgICAgICAgcmV0dXJuIGNvbXByZXNzT3B0aW9ucztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmn6Xor6Lmn5DkuKrmjIflrpogdXVpZCDotYTmupDnmoTnurnnkIbljovnvKnku7vliqFcbiAgICAgKiBAcGFyYW0gdXVpZCBcbiAgICAgKiBAcmV0dXJucyBcbiAgICAgKi9cbiAgICBxdWVyeVRhc2sodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl90YXNrTWFwW3V1aWRdO1xuICAgIH1cblxuICAgIHJlbW92ZVRhc2sodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIGRlbGV0ZSB0aGlzLl90YXNrTWFwW3V1aWRdO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaJp+ihjOaJgOaciee6ueeQhuWOi+e8qeS7u+WKoe+8jOaUr+aMgemZkOWumuS7u+WKoe+8jOWQpuWImeWwhuaJp+ihjOaUtumbhueahOaJgOaciee6ueeQhuWOi+e8qeS7u+WKoVxuICAgICAqL1xuICAgIGFzeW5jIHJ1bih0YXNrTWFwID0gdGhpcy5fdGFza01hcCkge1xuXG4gICAgICAgIGNvbnN0IHsgY3VzdG9tQ29uZmlncyB9ID0gVGV4dHVyZUNvbXByZXNzLnVzZXJDb21wcmVzc0NvbmZpZztcbiAgICAgICAgLy8gMS4g5pW055CG57q555CG5Y6L57yp5Lu75YqhXG4gICAgICAgIGNvbnN0IGNvbXByZXNzUXVldWUgPSBhd2FpdCB0aGlzLnNvcnRJbWFnZVRhc2sodGFza01hcCk7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYE51bSBvZiBhbGwgaW1hZ2UgY29tcHJlc3MgdGFzayAke09iamVjdC5rZXlzKHRhc2tNYXApLmxlbmd0aH0sIHJlYWxseTogJHt0aGlzLl9jb21wcmVzc0Fzc2V0TGVufSwgY29uZmlnVGFza3M6ICR7Y29tcHJlc3NRdWV1ZS5sZW5ndGh9YCk7XG5cbiAgICAgICAgaWYgKCFjb21wcmVzc1F1ZXVlLmxlbmd0aCkge1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnTm8gaW1hZ2UgbmVlZCB0byBjb21wcmVzcycpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNvbXByZXNzUXVldWVDb3B5ID0gSlNPTi5wYXJzZShKU09OLnN0cmluZ2lmeShjb21wcmVzc1F1ZXVlKSk7XG4gICAgICAgIC8vIDIuIOS8mOWFiOaJp+ihjOaehOW7uuiHquWumuS5iee6ueeQhuWOi+e8qemSqeWtkOWHveaVsO+8jOatpOa1geeoi+S8muS/ruaUuSBjb21wcmVzc1F1ZXVlQ29weSDlhoXnmoTku7vliqHmlbDph4/vvIzpnIDopoHmt7Hmi7fotJ1cbiAgICAgICAgY29uc3QgY3VzdG9tSGFuZGxlckluZm9zOiBJQnVpbGRBc3NldEhhbmRsZXJJbmZvID0gcGx1Z2luTWFuYWdlci5nZXRBc3NldEhhbmRsZXJzKCdjb21wcmVzc1RleHR1cmVzJyk7XG4gICAgICAgIGlmIChjdXN0b21IYW5kbGVySW5mb3MucGtnTmFtZU9yZGVyLmxlbmd0aCkge1xuICAgICAgICAgICAgdGhpcy5lbWl0KCd1cGRhdGUtcHJvZ3Jlc3MnLCAnc3RhcnQgY29tcHJlc3MgY3VzdG9tIGNvbXByZXNzIGhvb2tzLi4uJyk7XG4gICAgICAgICAgICBuZXdDb25zb2xlLnRyYWNrVGltZVN0YXJ0KCdidWlsZGVyOmN1c3RvbS1jb21wcmVzcy10ZXh0dXJlJyk7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmN1c3RvbUNvbXByZXNzSW1hZ2UoY29tcHJlc3NRdWV1ZUNvcHksIGN1c3RvbUhhbmRsZXJJbmZvcyk7XG4gICAgICAgICAgICBhd2FpdCBuZXdDb25zb2xlLnRyYWNrVGltZUVuZCgnYnVpbGRlcjpjdXN0b20tY29tcHJlc3MtdGV4dHVyZScsIHsgb3V0cHV0OiB0cnVlIH0pO1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgY3VzdG9tIGNvbXByZXNzICR7Y29tcHJlc3NRdWV1ZS5sZW5ndGggLSBjb21wcmVzc1F1ZXVlQ29weS5sZW5ndGh9IC8gJHtjb21wcmVzc1F1ZXVlLmxlbmd0aH1gKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChjb21wcmVzc1F1ZXVlQ29weS5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMuX3dhaXRpbmdDb21wcmVzc1F1ZXVlID0gbmV3IFNldChjb21wcmVzc1F1ZXVlQ29weSk7XG5cbiAgICAgICAgICAgIG5ld0NvbnNvbGUudHJhY2tUaW1lU3RhcnQoJ2J1aWxkZXI6Y29tcHJlc3MtdGV4dHVyZScpO1xuICAgICAgICAgICAgLy8gNS4g5aSE55CG5a6e6ZmF6ZyA6KaB5Y6L57yp55qE57q555CG5Lu75YqhXG4gICAgICAgICAgICBhd2FpdCB0aGlzLmV4ZWN1dGVDb21wcmVzc1F1ZXVlKCk7XG4gICAgICAgICAgICBjb25zdCB0aW1lID0gYXdhaXQgbmV3Q29uc29sZS50cmFja1RpbWVFbmQoJ2J1aWxkZXI6Y29tcHJlc3MtdGV4dHVyZScsIHsgb3V0cHV0OiB0cnVlIH0pO1xuXG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBidWlsZGVyOmNvbXByZXNzLXRleHR1cmU6ICR7Zm9ybWF0TVNUaW1lKHRpbWUpfWApO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gNi4g5aGr5YWF5Y6L57yp5ZCO55qE6Lev5b6E5YiwIGluZm8g5YaFXG4gICAgICAgIGF3YWl0IFByb21pc2UuYWxsKGNvbXByZXNzUXVldWUubWFwKGFzeW5jIChjb25maWcpID0+IHtcbiAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKGNvbmZpZy5kZXN0KSkge1xuICAgICAgICAgICAgICAgIHRhc2tNYXBbY29uZmlnLnV1aWRdLmRlc3QucHVzaChjb25maWcuZGVzdCk7XG4gICAgICAgICAgICAgICAgdGFza01hcFtjb25maWcudXVpZF0uc3VmZml4LnB1c2goY29uZmlnLnN1ZmZpeCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYHRleHR1cmUgY29tcHJlc3MgdGFzayB3aWR0aCBhc3NldCAke2NvbmZpZy51dWlkfSwgZm9ybWF0OiAke2NvbmZpZy5mb3JtYXR9IGZhaWxlZCFgKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSkpO1xuXG4gICAgICAgIC8vIOWtmOWCqOe6ueeQhuWOi+e8qee8k+WtmOS/oeaBr1xuICAgICAgICBhd2FpdCBvdXRwdXRKU09OKFRleHR1cmVDb21wcmVzcy5zdG9yZWRDb21wcmVzc0luZm9QYXRoLCBUZXh0dXJlQ29tcHJlc3Muc3RvcmVkQ29tcHJlc3NJbmZvKTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgTnVtIG9mIHNvcnRlZCBpbWFnZSBhc3NldDogJHtPYmplY3Qua2V5cyh0YXNrTWFwKS5sZW5ndGh9YCk7XG4gICAgICAgIHJldHVybiB0YXNrTWFwO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOetm+mAieaVtOeQhuWOi+e8qeS7u+WKoeS4ree8k+WtmOWkseaViOeahOWunumZhemcgOimgeWOi+e8qeeahOS7u+WKoemYn+WIl1xuICAgICAqIEBwYXJhbSB0YXNrTWFwIFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIHByaXZhdGUgYXN5bmMgc29ydEltYWdlVGFzayh0YXNrTWFwOiBSZWNvcmQ8c3RyaW5nLCBJSW1hZ2VUYXNrSW5mbz4pIHtcbiAgICAgICAgY29uc3QgY29tcHJlc3NRdWV1ZTogSUNvbXByZXNzQ29uZmlnW10gPSBbXTtcbiAgICAgICAgY29uc3QgeyB0ZXh0dXJlRm9ybWF0Q29uZmlncywgZm9ybWF0c0luZm8gfSA9IFRleHR1cmVDb21wcmVzcy5hbGxUZXh0dXJlQ29tcHJlc3NDb25maWc7XG4gICAgICAgIGNvbnN0IHsgY3VzdG9tQ29uZmlncyB9ID0gVGV4dHVyZUNvbXByZXNzLnVzZXJDb21wcmVzc0NvbmZpZztcbiAgICAgICAgLy8g6K6w5b2V5qC85byP55qE5Y6L57yp5pWw6YePXG4gICAgICAgIGNvbnN0IGNvbGxlY3RGb3JtYXROdW06IFJlY29yZDxzdHJpbmcsIG51bWJlcj4gPSB7fTtcblxuICAgICAgICBmb3IgKGNvbnN0IHV1aWQgb2YgT2JqZWN0LmtleXModGFza01hcCkpIHtcbiAgICAgICAgICAgIGNvbnN0IGluZm8gPSB0YXNrTWFwW3V1aWRdO1xuICAgICAgICAgICAgY29uc3QgY29tcHJlc3NPcHRpb25zID0gaW5mby5jb21wcmVzc09wdGlvbnM7XG4gICAgICAgICAgICBsZXQgbWlwbWFwRmlsZXM6IHN0cmluZ1tdID0gW107XG4gICAgICAgICAgICBpZiAoaW5mby5oYXNNaXBtYXBzICYmIFRleHR1cmVDb21wcmVzcy5lbmFibGVNaXBNYXBzKSB7XG4gICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgLy8gVE9ETyBtaXBtYXAgZmlsZSDpnIDopoHnvJPlrZjmnLrliLbnrqHnkIZcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZmlsZXMgPSBhd2FpdCBnZW5NaXBtYXBGaWxlcyhpbmZvLnNyYywgYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXRUZW1wRGlyQnlVdWlkKHV1aWQpKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFmaWxlcy5sZW5ndGgpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIG1pcG1hcEZpbGVzID0gZmlsZXM7XG4gICAgICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGVycm9yIGluc3RhbmNlb2YgRXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGVycm9yLm1lc3NhZ2UgPSBge2Fzc2V0KCR7dXVpZH0pfWAgKyBlcnJvci5tZXNzYWdlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihlcnJvcik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGZvcm1hdHMgPSBPYmplY3Qua2V5cyhjb21wcmVzc09wdGlvbnMpO1xuICAgICAgICAgICAgY29uc3QgYXNzZXRDdXN0b21Db25maWdzOiBSZWNvcmQ8c3RyaW5nLCBJQ3VzdG9tQ29uZmlnPiA9IHt9O1xuICAgICAgICAgICAgZm9ybWF0cy5mb3JFYWNoKChmb3JtYXQpID0+IGN1c3RvbUNvbmZpZ3NbZm9ybWF0XSAmJiAoYXNzZXRDdXN0b21Db25maWdzW2Zvcm1hdF0gPSBjdXN0b21Db25maWdzW2Zvcm1hdF0pKTtcbiAgICAgICAgICAgIGNvbnN0IG5ld0NvbXByZXNzSW5mbzogQ29tcHJlc3NDYWNoZUluZm8gPSB7IG9wdGlvbjogeyBtdGltZTogaW5mby5tdGltZSwgc3JjOiBpbmZvLnNyYywgY29tcHJlc3NPcHRpb25zIH0sIG1pcG1hcEZpbGVzLCBjdXN0b21Db25maWdzOiBhc3NldEN1c3RvbUNvbmZpZ3MgfTtcbiAgICAgICAgICAgIGNvbnN0IGRpcnR5ID0gIUxvZGFzaC5pc0VxdWFsKFRleHR1cmVDb21wcmVzcy5zdG9yZWRDb21wcmVzc0luZm9bdXVpZF0gJiYgVGV4dHVyZUNvbXByZXNzLnN0b3JlZENvbXByZXNzSW5mb1t1dWlkXS5vcHRpb24sIG5ld0NvbXByZXNzSW5mby5vcHRpb24pO1xuICAgICAgICAgICAgaW5mby5kZXN0ID0gW107XG4gICAgICAgICAgICBpbmZvLmRpcnR5ID0gZGlydHk7XG4gICAgICAgICAgICBpbmZvLnN1ZmZpeCA9IFtdO1xuICAgICAgICAgICAgbGV0IGhhc0NvbXByZXNzQ29uZmlnID0gZmFsc2U7XG4gICAgICAgICAgICBPYmplY3Qua2V5cyhjb21wcmVzc09wdGlvbnMpLmZvckVhY2goKGZvcm1hdCkgPT4ge1xuICAgICAgICAgICAgICAgIGxldCByZWFsRm9ybWF0ID0gZm9ybWF0O1xuICAgICAgICAgICAgICAgIGlmIChUZXh0dXJlQ29tcHJlc3MudXNlckNvbXByZXNzQ29uZmlnLmN1c3RvbUNvbmZpZ3NbZm9ybWF0XSkge1xuICAgICAgICAgICAgICAgICAgICByZWFsRm9ybWF0ID0gVGV4dHVyZUNvbXByZXNzLnVzZXJDb21wcmVzc0NvbmZpZy5jdXN0b21Db25maWdzW2Zvcm1hdF0uZm9ybWF0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBmb3JtYXRUeXBlID0gZm9ybWF0c0luZm9bcmVhbEZvcm1hdF0/LmZvcm1hdFR5cGUhO1xuICAgICAgICAgICAgICAgIGlmICghZm9ybWF0VHlwZSkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBJbnZhbGlkIGZvcm1hdCAke2Zvcm1hdH1gKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBjYWNoZURlc3QgPSBqb2luKFRleHR1cmVDb21wcmVzcy5jb21wcmVzc0NhY2hlRGlyLCB1dWlkLnN1YnN0cigwLCAyKSwgdXVpZCArIHRleHR1cmVGb3JtYXRDb25maWdzW2Zvcm1hdFR5cGVdLnN1ZmZpeCk7XG4gICAgICAgICAgICAgICAgaWYgKHRoaXMudGV4dHVyZUNvbXByZXNzICYmICFkaXJ0eSAmJiBleGlzdHNTeW5jKGNhY2hlRGVzdCkpIHtcbiAgICAgICAgICAgICAgICAgICAgaW5mby5kZXN0IS5wdXNoKGNhY2hlRGVzdCk7XG4gICAgICAgICAgICAgICAgICAgIGluZm8uc3VmZml4LnB1c2goZ2V0U3VmZml4KGZvcm1hdHNJbmZvW3JlYWxGb3JtYXRdLCB0ZXh0dXJlRm9ybWF0Q29uZmlnc1tmb3JtYXRUeXBlXS5zdWZmaXgpKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgVXNlIGNhY2hlIGNvbXByZXNzIGltYWdlIG9mIHtBc3NldCgke3V1aWR9KX0gKHtsaW5rKCR7Y2FjaGVEZXN0fSl9KWApO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGluZm8uZGlydHkgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGlmIChUZXh0dXJlQ29tcHJlc3MudXNlckNvbXByZXNzQ29uZmlnLmN1c3RvbUNvbmZpZ3NbZm9ybWF0XSkge1xuICAgICAgICAgICAgICAgICAgICAvLyBb6Ieq5a6a5LmJ57q555CG5Y6L57yp57uf6K6hXSAxLuaUtumbhue7n+iuoeaJgOmcgOaVsOaNru+8iOiHquWumuS5iemFjee9ruiiq+S9v+eUqOasoeaVsO+8iVxuICAgICAgICAgICAgICAgICAgICBpbmNyZWFzZUN1c3RvbUNvbXByZXNzTnVtKFRleHR1cmVDb21wcmVzcy51c2VyQ29tcHJlc3NDb25maWcuY3VzdG9tQ29uZmlnc1tmb3JtYXRdKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaGFzQ29tcHJlc3NDb25maWcgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGNvbXByZXNzUXVldWUucHVzaCh7XG4gICAgICAgICAgICAgICAgICAgIGZvcm1hdCxcbiAgICAgICAgICAgICAgICAgICAgc3JjOiBpbmZvLnNyYyxcbiAgICAgICAgICAgICAgICAgICAgZGVzdDogY2FjaGVEZXN0LFxuICAgICAgICAgICAgICAgICAgICBjb21wcmVzc09wdGlvbnM6IGNvbXByZXNzT3B0aW9uc1tmb3JtYXRdLFxuICAgICAgICAgICAgICAgICAgICBjdXN0b21Db25maWc6IGN1c3RvbUNvbmZpZ3NbZm9ybWF0XSxcbiAgICAgICAgICAgICAgICAgICAgdXVpZCxcbiAgICAgICAgICAgICAgICAgICAgbWlwbWFwRmlsZXMsXG4gICAgICAgICAgICAgICAgICAgIHN1ZmZpeDogZ2V0U3VmZml4KGZvcm1hdHNJbmZvW3JlYWxGb3JtYXRdLCB0ZXh0dXJlRm9ybWF0Q29uZmlnc1tmb3JtYXRUeXBlXS5zdWZmaXgpLFxuICAgICAgICAgICAgICAgICAgICBmb3JtYXRUeXBlLFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIGNvbGxlY3RGb3JtYXROdW1bZm9ybWF0VHlwZV0gPSAoY29sbGVjdEZvcm1hdE51bVtmb3JtYXRUeXBlXSB8fCAwKSArIDE7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChoYXNDb21wcmVzc0NvbmZpZykge1xuICAgICAgICAgICAgICAgIHRoaXMuX2NvbXByZXNzQXNzZXRMZW4rKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIG5ld0NvbXByZXNzSW5mby5kZXN0ID0gaW5mby5kZXN0O1xuICAgICAgICAgICAgVGV4dHVyZUNvbXByZXNzLnN0b3JlZENvbXByZXNzSW5mb1t1dWlkXSA9IG5ld0NvbXByZXNzSW5mbztcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGBzb3J0IGNvbXByZXNzIHRhc2sgJHtKU09OLnN0cmluZ2lmeShjb2xsZWN0Rm9ybWF0TnVtKX1gKTtcbiAgICAgICAgcmV0dXJuIGNvbXByZXNzUXVldWU7XG4gICAgfVxuXG4gICAgZXhlY3V0ZUNvbXByZXNzUXVldWUoKSB7XG4gICAgICAgIGlmICghdGhpcy5fd2FpdGluZ0NvbXByZXNzUXVldWUuc2l6ZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIHRoaXMuX2NvbXByZXNzRXhlY3V0ZUluZm8gPSB7XG4gICAgICAgICAgICAgICAgICAgIHJlamVjdCxcbiAgICAgICAgICAgICAgICAgICAgcmVzb2x2ZSxcbiAgICAgICAgICAgICAgICAgICAgc3RhdGU6ICdwcm9ncmVzcycsXG4gICAgICAgICAgICAgICAgICAgIGJ1c3lGb3JtYXRUeXBlOiB7fSxcbiAgICAgICAgICAgICAgICAgICAgYnVzeUFzc2V0OiBuZXcgU2V0KCksXG4gICAgICAgICAgICAgICAgICAgIGNvbXBsZXRlOiAwLFxuICAgICAgICAgICAgICAgICAgICB0b3RhbDogdGhpcy5fd2FpdGluZ0NvbXByZXNzUXVldWUuc2l6ZSxcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRQcm9jZXNzOiAwLFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgdGhpcy5lbWl0KCd1cGRhdGUtcHJvZ3Jlc3MnLCBgc3RhcnQgY29tcHJlc3MgdGFzayAwIC8gJHt0aGlzLl93YWl0aW5nQ29tcHJlc3NRdWV1ZS5zaXplfWApO1xuICAgICAgICAgICAgICAgIC8vIOeUseS6jui1hOa6kOaWh+S7tuW5tuWPkeS8muacieadg+mZkOmXrumimO+8jOWOi+e8qeS7u+WKoeiHs+WkmuW5tuWPkeaVsCA8PSDljovnvKnku7vliqHph4znmoTmgLvotYTmupDmlbDph49cbiAgICAgICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuX2NvbXByZXNzQXNzZXRMZW47IGkrKykge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBuZXh0VGFzayA9IHRoaXMuX2dldE5leHRUYXNrKCk7XG4gICAgICAgICAgICAgICAgICAgIG5leHRUYXNrICYmICh0aGlzLl9jb21wcmVzc0ltYWdlKG5leHRUYXNrKS5jYXRjaCgoZXJyb3IpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlamVjdChlcnJvcik7XG4gICAgICAgICAgICAgICAgICAgIH0pKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIHJlamVjdChlcnJvcik7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIF9nZXROZXh0VGFzaygpIHtcbiAgICAgICAgZm9yIChjb25zdCB0YXNrIG9mIHRoaXMuX3dhaXRpbmdDb21wcmVzc1F1ZXVlLnZhbHVlcygpKSB7XG4gICAgICAgICAgICAvLyBUT0RPIOWwj+S8mOWMlu+8jOWFtuWunuWKoOS6huaguOW/g+aVsOmZkOWItuWQju+8jOacieWPr+iDvemBh+WIsOS4i+S4gOasoeiOt+WPluS7u+WKoeaXtuaLv+WIsOS6huWboOS4uiBidXN5QXNzZXQg5a+86Ie05bu25ZCO55qEIHNoYXJwIOS7u+WKoe+8jOatpOaXtuWFtuWunuWPr+S7pei/nue7reWQr+WKqOS4pOS4quS7u+WKoVxuICAgICAgICAgICAgaWYgKHRoaXMuX2NoZWNrVGFza0NhbkV4ZWN1dGUodGFzaykpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gdGFzaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBfY2hlY2tUYXNrQ2FuRXhlY3V0ZSh0YXNrQ29uZmlnOiBJQ29tcHJlc3NDb25maWcpIHtcbiAgICAgICAgY29uc3QgeyBidXN5QXNzZXQsIGJ1c3lGb3JtYXRUeXBlIH0gPSB0aGlzLl9jb21wcmVzc0V4ZWN1dGVJbmZvITtcbiAgICAgICAgaWYgKGJ1c3lBc3NldC5oYXModGFza0NvbmZpZy51dWlkKSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGlmIChidXN5Rm9ybWF0VHlwZVt0YXNrQ29uZmlnLmZvcm1hdFR5cGVdICYmICFUZXh0dXJlQ29tcHJlc3MuYWxsVGV4dHVyZUNvbXByZXNzQ29uZmlnLnRleHR1cmVGb3JtYXRDb25maWdzW3Rhc2tDb25maWcuZm9ybWF0VHlwZV0ucGFyYWxsZWxpc20pIHtcbiAgICAgICAgICAgIC8vIOajgOafpeW9k+WJjeagvOW8j+aYr+WQpuaUr+aMgeW5tuihjFxuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGFzeW5jIF9jb21wcmVzc0ltYWdlKGNvbmZpZzogSUNvbXByZXNzQ29uZmlnKSB7XG4gICAgICAgIGNvbnN0IHsgYnVzeUFzc2V0LCBidXN5Rm9ybWF0VHlwZSwgdG90YWwsIGNoaWxkUHJvY2VzcyB9ID0gdGhpcy5fY29tcHJlc3NFeGVjdXRlSW5mbyE7XG4gICAgICAgIGNvbnN0IHVzZUNoaWxkUHJvY2VzcyA9IFRleHR1cmVDb21wcmVzcy5hbGxUZXh0dXJlQ29tcHJlc3NDb25maWcudGV4dHVyZUZvcm1hdENvbmZpZ3NbY29uZmlnLmZvcm1hdFR5cGVdLmNoaWxkUHJvY2VzcztcbiAgICAgICAgaWYgKHVzZUNoaWxkUHJvY2Vzcykge1xuICAgICAgICAgICAgaWYgKGNoaWxkUHJvY2VzcyA+IG51bUNQVXMpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGAke2NvbmZpZy5mb3JtYXRUeXBlfSB3YWl0IGZvciBjaGlsZCBwcm9jZXNzICR7Y2hpbGRQcm9jZXNzfWApO1xuICAgICAgICAgICAgICAgIC8vIOi2hei/h+acgOWkp+i/m+eoi+aVsO+8jOmcgOimgeetieW+hVxuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuX2NvbXByZXNzRXhlY3V0ZUluZm8hLmNoaWxkUHJvY2VzcysrO1xuICAgICAgICB9XG4gICAgICAgIGxldCBvbGRWYWx1ZSA9IGJ1c3lGb3JtYXRUeXBlW2NvbmZpZy5mb3JtYXRUeXBlXTtcbiAgICAgICAgaWYgKG9sZFZhbHVlICYmIG9sZFZhbHVlID4gMCkge1xuICAgICAgICAgICAgaWYgKCFUZXh0dXJlQ29tcHJlc3MuYWxsVGV4dHVyZUNvbXByZXNzQ29uZmlnLnRleHR1cmVGb3JtYXRDb25maWdzW2NvbmZpZy5mb3JtYXRUeXBlXS5wYXJhbGxlbGlzbSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGJ1c3lGb3JtYXRUeXBlW2NvbmZpZy5mb3JtYXRUeXBlXSA9ICsrb2xkVmFsdWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBidXN5Rm9ybWF0VHlwZVtjb25maWcuZm9ybWF0VHlwZV0gPSAxO1xuICAgICAgICB9XG4gICAgICAgIGJ1c3lBc3NldC5hZGQoY29uZmlnLnV1aWQpO1xuICAgICAgICB0aGlzLmVtaXQoJ3VwZGF0ZS1wcm9ncmVzcycsIGBleGVjdXRlIGNvbXByZXNzIHRhc2sgJHt0aGlzLl9jb21wcmVzc0V4ZWN1dGVJbmZvIS5jb21wbGV0ZX0vJHt0b3RhbH0sICR7YnVzeUFzc2V0LnNpemV9IGluIHByb2dyZXNzYCk7XG4gICAgICAgIHRoaXMuX3dhaXRpbmdDb21wcmVzc1F1ZXVlLmRlbGV0ZShjb25maWcpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5jb21wcmVzc0ltYWdlQnlDb25maWcoY29uZmlnKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICB9XG4gICAgICAgIHVzZUNoaWxkUHJvY2VzcyAmJiAodGhpcy5fY29tcHJlc3NFeGVjdXRlSW5mbyEuY2hpbGRQcm9jZXNzLS0pO1xuICAgICAgICBidXN5QXNzZXQuZGVsZXRlKGNvbmZpZy51dWlkKTtcbiAgICAgICAgYnVzeUZvcm1hdFR5cGVbY29uZmlnLmZvcm1hdFR5cGVdID0gLS1idXN5Rm9ybWF0VHlwZVtjb25maWcuZm9ybWF0VHlwZV0hO1xuICAgICAgICB0aGlzLl9jb21wcmVzc0V4ZWN1dGVJbmZvIS5jb21wbGV0ZSsrO1xuICAgICAgICBhd2FpdCB0aGlzLl9zdGVwKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5qOA5p+l5Y6L57yp5Lu75Yqh5piv5ZCm5bey57uP5a6M5oiQ77yM5aaC5pyq5a6M5oiQ77yM5YiZ57un57ut5omn6KGM5Ymp5LiL55qE5Lu75YqhXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYXN5bmMgX3N0ZXAoKSB7XG4gICAgICAgIGlmICh0aGlzLl93YWl0aW5nQ29tcHJlc3NRdWV1ZS5zaXplKSB7XG4gICAgICAgICAgICBjb25zdCBuZXh0VGFzayA9IHRoaXMuX2dldE5leHRUYXNrKCk7XG4gICAgICAgICAgICBuZXh0VGFzayAmJiB0aGlzLl9jb21wcmVzc0ltYWdlKG5leHRUYXNrKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOi/m+WFpeajgOafpeS7u+WKoeaYr+WQpuWFqOmDqOWujOaIkFxuICAgICAgICBjb25zdCB7IGJ1c3lBc3NldCwgcmVzb2x2ZSB9ID0gdGhpcy5fY29tcHJlc3NFeGVjdXRlSW5mbyE7XG4gICAgICAgIGlmICghYnVzeUFzc2V0LnNpemUpIHtcbiAgICAgICAgICAgIHJldHVybiByZXNvbHZlKCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIGN1c3RvbUNvbXByZXNzSW1hZ2UoY29tcHJlc3NRdWV1ZTogSUNvbXByZXNzQ29uZmlnW10sIGluZm9zOiBJQnVpbGRBc3NldEhhbmRsZXJJbmZvKSB7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaW5mb3MucGtnTmFtZU9yZGVyLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBwa2dOYW1lID0gaW5mb3MucGtnTmFtZU9yZGVyW2ldO1xuICAgICAgICAgICAgY29uc3QgaGFuZGxlciA9IGluZm9zLmhhbmRsZXNbcGtnTmFtZV07XG4gICAgICAgICAgICBpZiAoIWhhbmRsZXIpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgU3RhcnQgY3VzdG9tIGNvbXByZXNzKCR7cGtnTmFtZX0pYCk7XG4gICAgICAgICAgICAgICAgLy8g5a6e6ZmF6ZyA6KaB5Y6L57yp55qE57q555CG5Lu75YqhXG4gICAgICAgICAgICAgICAgYXdhaXQgaGFuZGxlcihjb21wcmVzc1F1ZXVlKTtcbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgQ3VzdG9tIENvbXByZXNzICgke3BrZ05hbWV9KSBmYWlsZWQhYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBhc3luYyBjb21wcmVzc0ltYWdlQnlDb25maWcob3B0aW9uSXRlbTogSUNvbXByZXNzQ29uZmlnKSB7XG4gICAgICAgIGNvbnN0IHsgZGVzdCB9ID0gb3B0aW9uSXRlbTtcbiAgICAgICAgbGV0IHNyYyA9IG9wdGlvbkl0ZW0uc3JjO1xuICAgICAgICBhd2FpdCBlbnN1cmVEaXIoZGlybmFtZShkZXN0KSk7XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGlmIChvcHRpb25JdGVtLmNvbXByZXNzT3B0aW9ucy5xdWFsaXR5ID09PSAxMDAgJiYgZXh0bmFtZShvcHRpb25JdGVtLnNyYykuZW5kc1dpdGgob3B0aW9uSXRlbS5mb3JtYXQpKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coYCR7b3B0aW9uSXRlbS5mb3JtYXR9IHdpdGggcXVhbGl0eSBpcyAxMDAsIHdpbGwgY29weSB0aGUgaW1hZ2UgZnJvbSAke29wdGlvbkl0ZW0uc3JjfSB0byAke29wdGlvbkl0ZW0uZGVzdH1gKTtcbiAgICAgICAgICAgICAgICBhd2FpdCBjb3B5KG9wdGlvbkl0ZW0uc3JjLCBvcHRpb25JdGVtLmRlc3QsIHsgb3ZlcndyaXRlOiB0cnVlIH0pO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihlcnJvcik7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGV4dG5hbWUoc3JjKSA9PT0gJy53ZWJwJykge1xuICAgICAgICAgICAgY29uc3QgaW1hZ2UgPSBTaGFycChzcmMpO1xuICAgICAgICAgICAgc3JjID0gc3JjLnJlcGxhY2UoJ3dlYnAnLCAncG5nJyk7XG4gICAgICAgICAgICBhd2FpdCBpbWFnZS50b0ZpbGUoc3JjKTtcbiAgICAgICAgfVxuICAgICAgICBsZXQgY29tcHJlc3NGdW5jOiAoKG9wdGlvbjogSUNvbXByZXNzQ29uZmlnKSA9PiBQcm9taXNlPHZvaWQ+KSB8IHVuZGVmaW5lZDtcbiAgICAgICAgLy8g6Ieq5a6a5LmJ5Y6L57yp5rWB56iLXG4gICAgICAgIGlmIChvcHRpb25JdGVtLmN1c3RvbUNvbmZpZykge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBzdGFydCBjdXN0b20gY29tcHJlc3MgY29uZmlnICR7b3B0aW9uSXRlbS5mb3JtYXR9KCR7b3B0aW9uSXRlbS5jdXN0b21Db25maWchLm5hbWV9KWApO1xuICAgICAgICAgICAgICAgIGF3YWl0IGNvbXByZXNzQ3VzdG9tRm9ybWF0KHtcbiAgICAgICAgICAgICAgICAgICAgLi4ub3B0aW9uSXRlbSxcbiAgICAgICAgICAgICAgICAgICAgc3JjLFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ0N1c3RvbSBjb21wcmVzcyBjb25maWcnLCBgJHtvcHRpb25JdGVtLmZvcm1hdH0oJHtvcHRpb25JdGVtLmN1c3RvbUNvbmZpZyEubmFtZX0pYCwgJ3N1Y2VzcycpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKGBDb21wcmVzcyB7YXNzZXQoJHtvcHRpb25JdGVtLnV1aWR9KX0gd2l0aCBjdXN0b20gY29uZmlnIGZhaWxlZCFgKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oZXJyb3IpO1xuICAgICAgICAgICAgICAgIC8vIOiHquWumuS5iee6ueeQhuWOi+e8qeWksei0peWQju+8jOWbnumAgOaIkOm7mOiupOeahOWOi+e8qeagvOW8j1xuICAgICAgICAgICAgICAgIGNvbXByZXNzRnVuYyA9IGdldENvbXByZXNzRnVuYyhvcHRpb25JdGVtLmN1c3RvbUNvbmZpZyEuZm9ybWF0KTtcbiAgICAgICAgICAgICAgICBpZiAoIWNvbXByZXNzRnVuYykge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oYEludmFsaWQgZm9ybWF0ICR7b3B0aW9uSXRlbS5jdXN0b21Db25maWchLmZvcm1hdH1gKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb21wcmVzc0Z1bmMgPSBjb21wcmVzc0Z1bmMgfHwgZ2V0Q29tcHJlc3NGdW5jKG9wdGlvbkl0ZW0uZm9ybWF0KTtcbiAgICAgICAgaWYgKCFjb21wcmVzc0Z1bmMpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihgSW52YWxpZCBmb3JtYXQgJHtvcHRpb25JdGVtLmZvcm1hdH1gKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyDmraPluLjljovnvKnmtYHnqItcbiAgICAgICAgYXdhaXQgY29tcHJlc3NGdW5jKHtcbiAgICAgICAgICAgIC4uLm9wdGlvbkl0ZW0sXG4gICAgICAgICAgICBzcmMsXG4gICAgICAgIH0pO1xuXG4gICAgICAgIC8vIOS+nei1luesrOS4ieaWueW3peWFt+eahOe6ueeQhuWOi+e8qeagvOW8j+aJjemcgOimgeS+nei1luaehOW7uueUn+aIkFxuICAgICAgICBpZiAoVGV4dHVyZUNvbXByZXNzLmVuYWJsZU1pcE1hcHMpIHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgZmlsZXMgPSBhd2FpdCBjb21wcmVzc01pcG1hcEZpbGVzKHtcbiAgICAgICAgICAgICAgICAgICAgLi4ub3B0aW9uSXRlbSxcbiAgICAgICAgICAgICAgICAgICAgc3JjLFxuICAgICAgICAgICAgICAgIH0sIGNvbXByZXNzRnVuYyk7XG4gICAgICAgICAgICAgICAgaWYgKGZpbGVzLmxlbmd0aCkge1xuICAgICAgICAgICAgICAgICAgICBmaWxlcy5zcGxpY2UoMCwgMCwgcmVhZEZpbGVTeW5jKG9wdGlvbkl0ZW0uZGVzdCkpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBkYXRhID0gSW1hZ2VBc3NldC5tZXJnZUNvbXByZXNzZWRUZXh0dXJlTWlwcyhmaWxlcyk7XG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IG91dHB1dEZpbGUob3B0aW9uSXRlbS5kZXN0LCBkYXRhKTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICAgICAgYXdhaXQgcmVtb3ZlKG9wdGlvbkl0ZW0uZGVzdCk7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgR2VuZXJhdGUge2Fzc2V0KCR7b3B0aW9uSXRlbS51dWlkfSl9IGNvbXByZXNzIHRleHR1cmUgbWlwbWFwIGZpbGVzIGZhaWxlZCFgKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICAvLyDms6jmhI/vvJog6ZyA6KaB5L2/55SoIG9wdGlvbkl0ZW0uc3JjIOWIpOaWre+8jHNyYyDlj5jph4/lj6/og73ooqvkv67mlLlcbiAgICAgICAgICAgIGlmIChleHRuYW1lKG9wdGlvbkl0ZW0uc3JjKS5lbmRzV2l0aChvcHRpb25JdGVtLmZvcm1hdCkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBzcmNTdGF0ZSA9IGF3YWl0IHN0YXQob3B0aW9uSXRlbS5zcmMpO1xuICAgICAgICAgICAgICAgIGNvbnN0IGRlc3RTdGF0ZSA9IGF3YWl0IHN0YXQob3B0aW9uSXRlbS5kZXN0KTtcbiAgICAgICAgICAgICAgICBpZiAoZGVzdFN0YXRlLnNpemUgPiBzcmNTdGF0ZS5zaXplKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGBUaGUgY29tcHJlc3NlZCBpbWFnZSgke29wdGlvbkl0ZW0uZGVzdH0pIHNpemUoJHtkZXN0U3RhdGUuc2l6ZX0pIGlzIGxhcmdlciB0aGFuIHRoZSBvcmlnaW5hbCBpbWFnZSgke29wdGlvbkl0ZW0uc3JjfSkgc2l6ZSgke3NyY1N0YXRlLnNpemV9KSwgYW5kIHRoZSBvcmlnaW5hbCBpbWFnZSB3aWxsIGJlIHVzZWQuIFRvIGlnbm9yZSB0aGlzIHByb3RlY3Rpb24gbWVjaGFuaXNtLCBwbGVhc2UgY29uZmlndXJlIGl0IGluIFByb2plY3QgU2V0dGluZ3MgLT4gVGV4dHVyZSBDb21wcmVzc2lvbiBDb25maWd1cmF0aW9uLmApO1xuICAgICAgICAgICAgICAgICAgICBhd2FpdCBjb3B5KG9wdGlvbkl0ZW0uc3JjLCBvcHRpb25JdGVtLmRlc3QsIHsgb3ZlcndyaXRlOiB0cnVlIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG5cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHByZXZpZXdDb21wcmVzc0ltYWdlKGFzc2V0VXVpZDogc3RyaW5nLCBwbGF0Zm9ybSA9ICd3ZWItbW9iaWxlJykge1xuICAgIGNvbnN0IGRlZmF1bHRDb21wcmVzc01hbmFnZXIgPSBuZXcgVGV4dHVyZUNvbXByZXNzKHBsYXRmb3JtLCB0cnVlKTtcbiAgICBhd2FpdCBkZWZhdWx0Q29tcHJlc3NNYW5hZ2VyLmluaXQoKTtcbiAgICBjb25zdCBhc3NldEluZm8gPSBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldChhc3NldFV1aWQpO1xuICAgIGNvbnN0IHRhc2sgPSBkZWZhdWx0Q29tcHJlc3NNYW5hZ2VyLmFkZFRhc2tXaXRoQXNzZXRJbmZvKGFzc2V0SW5mbyk7XG4gICAgaWYgKCF0YXNrKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgYXdhaXQgZGVmYXVsdENvbXByZXNzTWFuYWdlci5ydW4oKTtcbiAgICByZXR1cm4gdGFzaztcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHF1ZXJ5Q29tcHJlc3NDYWNoZSh1dWlkOiBzdHJpbmcpIHtcbiAgICBhd2FpdCBUZXh0dXJlQ29tcHJlc3MuaW5pdENvbW1vbk9wdGlvbnMoKTtcbiAgICByZXR1cm4gVGV4dHVyZUNvbXByZXNzLnF1ZXJ5VGV4dHVyZUNvbXByZXNzQ2FjaGUodXVpZCk7XG59XG5cbmZ1bmN0aW9uIGluY3JlYXNlQ3VzdG9tQ29tcHJlc3NOdW0oY29uZmlnOiBJQ3VzdG9tQ29uZmlnKSB7XG4gICAgaWYgKCFjb25maWcpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoIWNvbmZpZy5udW0pIHtcbiAgICAgICAgY29uZmlnLm51bSA9IDA7XG4gICAgfVxuICAgIGNvbmZpZy5udW0rKztcbn1cblxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcXVlcnlBbGxDb21wcmVzc0NvbmZpZygpOiBQcm9taXNlPEFsbFRleHR1cmVDb21wcmVzc0NvbmZpZz4ge1xuICAgIGNvbnN0IGN1c3RvbUNvbmZpZzogUmVjb3JkPHN0cmluZywgSUN1c3RvbUNvbmZpZz4gPSBhd2FpdCBidWlsZGVyQ29uZmlnLmdldFByb2plY3QoJ3RleHR1cmVDb21wcmVzc0NvbmZpZy5jdXN0b21Db25maWdzJyk7XG4gICAgY29uc3QgY3VzdG9tRm9ybWF0czogUmVjb3JkPHN0cmluZywgSVRleHR1cmVGb3JtYXRJbmZvPiA9IHt9O1xuICAgIGlmIChjdXN0b21Db25maWcgJiYgT2JqZWN0LmtleXMoY3VzdG9tQ29uZmlnKS5sZW5ndGgpIHtcbiAgICAgICAgZm9yIChjb25zdCBjb25maWcgb2YgT2JqZWN0LnZhbHVlcyhjdXN0b21Db25maWcpKSB7XG4gICAgICAgICAgICBjdXN0b21Gb3JtYXRzW2NvbmZpZy5pZF0gPSB7XG4gICAgICAgICAgICAgICAgLi4uZm9ybWF0c0luZm9bY29uZmlnLmZvcm1hdF0sXG4gICAgICAgICAgICAgICAgZGlzcGxheU5hbWU6IGNvbmZpZy5uYW1lLFxuICAgICAgICAgICAgICAgIHZhbHVlOiBjb25maWcuaWQsXG4gICAgICAgICAgICAgICAgY3VzdG9tOiB0cnVlLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICAgIGRlZmF1bHRTdXBwb3J0LFxuICAgICAgICBjb25maWdHcm91cHMsXG4gICAgICAgIHRleHR1cmVGb3JtYXRDb25maWdzLFxuICAgICAgICBmb3JtYXRzSW5mbzoge1xuICAgICAgICAgICAgLi4uZm9ybWF0c0luZm8sXG4gICAgICAgICAgICAuLi5jdXN0b21Gb3JtYXRzLFxuICAgICAgICB9LFxuICAgICAgICBjdXN0b21Gb3JtYXRzLFxuICAgICAgICBwbGF0Zm9ybUNvbmZpZzogcGx1Z2luTWFuYWdlci5nZXRUZXh0dXJlUGxhdGZvcm1Db25maWdzKCksXG4gICAgfTtcbn0iXX0=