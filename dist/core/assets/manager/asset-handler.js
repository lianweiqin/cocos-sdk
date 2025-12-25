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
exports.CustomImporter = void 0;
const asset_db_1 = require("@cocos/asset-db");
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const utils_1 = require("../utils");
const lodash_1 = __importDefault(require("lodash"));
const fast_glob_1 = __importDefault(require("fast-glob"));
const sharp_1 = __importDefault(require("sharp"));
const i18n_1 = __importDefault(require("../../base/i18n"));
const asset_config_1 = __importDefault(require("../asset-config"));
const databaseIconConfig = {
    type: 'icon',
    value: 'database',
    thumbnail: false,
};
class CustomImporter extends asset_db_1.Importer {
    constructor(extensions, assetHandler) {
        super();
        const { migrations, migrationHook, version, versionCode, force, import: ImportAsset } = assetHandler.importer;
        if (!ImportAsset) {
            throw new Error(`Can not find import function in assetHandler(${assetHandler.name})`);
        }
        const { validate, name } = assetHandler;
        this._name = name;
        this._version = version || '0.0.0';
        this._versionCode = versionCode || 1;
        migrations && (this._migrations = migrations);
        migrationHook && (this._migrationHook = migrationHook);
        validate && (this.validate = validate);
        force && (this.force = force);
        // TODO 调整命名
        this.extnames = extensions;
        this.import = async (asset) => {
            await assetHandlerManager.runImporterHook(asset, 'before');
            const res = await ImportAsset.call(assetHandler, asset);
            await assetHandlerManager.runImporterHook(asset, 'after');
            return res;
        };
    }
}
exports.CustomImporter = CustomImporter;
class AssetHandlerManager {
    static createTemplateRoot;
    name2handler = {};
    type2handler = {};
    name2importer = {};
    // 缓存已经查找到的处理器
    // TODO 与 importer2custom 整合
    importer2OperateRecord = {};
    // [importer 懒加载] 1/3
    extname2registerInfo = {};
    name2registerInfo = {};
    // 扩展资源处理
    name2custom = {};
    importer2custom = {};
    _iconConfigMap = null;
    // 用户配置里的 userData 缓存
    _userDataCache = {};
    // 导入器里注册的默认 userData 值， 注册后不可修改
    _defaultUserData = {};
    clear() {
        this.name2handler = {};
        this.extname2registerInfo = {};
        this.name2registerInfo = {};
        this.name2custom = {};
        this.importer2OperateRecord = {};
        this.importer2custom = {};
        this._iconConfigMap = null;
    }
    async init() {
        const { assetHandlerInfos } = await Promise.resolve().then(() => __importStar(require('../../assets/asset-handler/config')));
        this.register('cocos-cli', assetHandlerInfos, true);
        AssetHandlerManager.createTemplateRoot = await asset_config_1.default.getProject('createTemplateRoot');
    }
    /**
     * 激活剩余未注册完成的资源处理器
     */
    async activateRegisterAll() {
        await Promise.all(Object.values(this.name2registerInfo).map((info) => {
            console.debug(`lazy register asset handler ${info.name}`);
            return this.activateRegister(info);
        }));
    }
    async activateRegister(registerInfos) {
        const { pkgName, name, extensions, internal } = registerInfos;
        if (this.name2importer[name]) {
            return this.name2importer[name];
        }
        try {
            const assetHandler = await registerInfos.load();
            if (assetHandler) {
                this.name2handler[name] = Object.assign(assetHandler, {
                    from: {
                        pkgName,
                        internal,
                    },
                });
                const extendsHandlerName = assetHandler.extends;
                if (extendsHandlerName) {
                    if (!this.name2handler[extendsHandlerName]) {
                        console.error(`Can not find extend asset-handler ${extendsHandlerName}`);
                        if (this.name2handler[name].assetType) {
                            const type = this.name2handler[name].assetType;
                            this.type2handler[type] = (this.type2handler[type] || []).concat([this.name2handler[name]]);
                        }
                        return null;
                    }
                    this.name2handler[name] = Object.assign({}, this.name2handler[extendsHandlerName], this.name2handler[name]);
                    this.name2handler[name].importer = Object.assign({}, this.name2handler[extendsHandlerName].importer, this.name2handler[name].importer);
                }
                if (this.name2handler[name].assetType) {
                    const type = this.name2handler[name].assetType;
                    this.type2handler[type] = (this.type2handler[type] || []).concat([this.name2handler[name]]);
                }
                // 收集默认配置，注册到导入系统内
                if (assetHandler.userDataConfig) {
                    for (const key in assetHandler.userDataConfig.default) {
                        if (this._userDataCache[name] && this._userDataCache[name][key]) {
                            assetHandler.userDataConfig.default[key].default = this._userDataCache[name][key];
                        }
                        if ([undefined, null].includes(assetHandler.userDataConfig.default[key].default)) {
                            continue;
                        }
                        lodash_1.default.set(this._defaultUserData, `${name}.${key}`, assetHandler.userDataConfig.default[key].default);
                    }
                    const combineUserData = {
                        ...(this._defaultUserData[name] || {}),
                        ...(this._userDataCache[name] || {}),
                    };
                    Object.keys(combineUserData).length && (0, asset_db_1.setDefaultUserData)(name, combineUserData);
                }
                return this.name2importer[name] = new CustomImporter(extensions, this.name2handler[name]);
            }
        }
        catch (error) {
            delete this.name2registerInfo[name];
            console.error(error);
            console.error(`register asset-handler ${name} failed!`);
        }
        return null;
    }
    register(pkgName, assetHandlerInfos, internal) {
        assetHandlerInfos.forEach((info) => {
            // 未传递 extname 的视为子资源导入器，extname = '-'
            const extensions = info.extensions && info.extensions.length ? info.extensions : ['-'];
            this.name2registerInfo[info.name] = {
                ...info,
                pkgName,
                extensions,
                internal,
            };
            extensions.forEach((extname) => {
                this.extname2registerInfo[extname] = this.extname2registerInfo[extname] || [];
                this.extname2registerInfo[extname].push(this.name2registerInfo[info.name]);
            });
        });
    }
    unregister(pkgName, assetHandlerInfos) {
        assetHandlerInfos.forEach((info) => {
            delete this.name2registerInfo[info.name];
            info.extensions.forEach((extname) => {
                if (!this.extname2registerInfo[extname]) {
                    return;
                }
                this.extname2registerInfo[extname] = this.extname2registerInfo[extname].filter((info) => info.pkgName === pkgName);
            });
            this.extname2registerInfo['-'] = this.extname2registerInfo['-'].filter((info) => info.pkgName === pkgName);
        });
    }
    async findImporter(asset, withoutDefaultImporter) {
        let extname = '';
        if (asset instanceof asset_db_1.Asset && asset.extname) {
            extname = asset.extname;
        }
        // 尝试使用标记的导入器, * 的导入器是每次找不到合适导入器时才会走的，再次进入时要重新走流程查找导入器
        if (asset.meta.importer && asset.meta.importer !== '*') {
            let importer = this.name2importer[asset.meta.importer];
            if (importer) {
                return importer;
            }
            const registerInfo = this.name2registerInfo[asset.meta.importer];
            if (registerInfo) {
                importer = await this.activateRegister(registerInfo);
                // 与标记导入器一致的不需要走检验
                if (importer && importer.name === asset.meta.importer) {
                    return importer;
                }
            }
            // 上面的逻辑走完还没有找到导入器，则说明以往标记的导入器已经无法找到，需要报错，之后重新寻找合适的导入器
            console.log(`Can not find the importer ${asset.meta.importer} in editor`);
        }
        // 尝试通过后缀找到适合这个资源的导入器
        const registerInfos = this.extname2registerInfo[extname] || [];
        if (registerInfos.length) {
            const importer = await this._findImporterInRegisterInfo(asset, registerInfos);
            if (importer) {
                return importer;
            }
        }
        if (withoutDefaultImporter) {
            return null;
        }
        // 找不到合适资源的导入器，尝试使用通过导入器
        return await this.getDefaultImporter(asset);
    }
    async getDefaultImporter(asset) {
        return (await this._findImporterInRegisterInfo(asset, this.extname2registerInfo['*'] || []) || null);
    }
    async _findImporterInRegisterInfo(asset, registerInfos) {
        for (let i = registerInfos.length - 1; i >= 0; i--) {
            const { name } = registerInfos[i];
            // 有可能在第一步的流程里已经获取到缓存在 name2importer 内了
            let importer = this.name2importer[name];
            if (!importer) {
                importer = await this.activateRegister(registerInfos[i]);
            }
            if (!importer) {
                continue;
            }
            try {
                const validate = await importer.validate(asset);
                if (validate) {
                    return importer;
                }
            }
            catch (error) {
                console.warn(`Importer(${name}) validate failed: ${asset.uuid}`);
                console.warn(error);
            }
        }
    }
    add(assetHandler, extensions) {
        // 如果已经存在同名的导入器则跳过
        if (assetHandler.name !== '*' &&
            this.name2handler[assetHandler.name] &&
            this.name2handler[assetHandler.name] !== assetHandler) {
            console.warn(`The AssetHandler[${assetHandler.name}] is already registered.`);
            return;
        }
        this.name2handler[assetHandler.name] = assetHandler;
        const importer = new CustomImporter(extensions, assetHandler);
        this.name2importer[assetHandler.name] = importer;
    }
    /**
     * 获取各个资源的新建列表数据
     */
    async getCreateMap() {
        const result = [];
        for (const importer of Object.keys(this.name2handler)) {
            const createMenu = await this.getCreateMenuByName(importer);
            result.push(...createMenu);
        }
        return result;
    }
    /**
     * 根据导入器名称获取资源模板信息
     * @param importer
     * @returns
     */
    async getCreateMenuByName(importer) {
        const handler = this.name2handler[importer];
        if (!handler || !handler.createInfo || !handler.createInfo.generateMenuInfo) {
            return [];
        }
        const { generateMenuInfo, preventDefaultTemplateMenu } = handler.createInfo;
        try {
            const defaultMenuInfo = await generateMenuInfo();
            const templateDir = getUserTemplateDir(importer);
            let templates = preventDefaultTemplateMenu ? [] : await queryUserTemplates(templateDir);
            // TODO 统一命名为 extensions
            const extensions = this.name2importer[importer].extnames;
            // 如果存在后缀则过滤不合法后缀的模板数据，无后缀作为正常模板处理（主要兼容旧版本无后缀的资源模板放置方式）
            templates = templates.filter((file) => {
                const extName = (0, path_1.extname)(file);
                if (!extName) {
                    return true;
                }
                return extensions.includes(extName);
            });
            const createMenu = [];
            defaultMenuInfo.forEach((info) => {
                // 存在用户模板时检查是否有覆盖默认模板的情况
                if (info.template && templates.length) {
                    const userTemplateIndex = templates.findIndex((templatePath) => {
                        return (0, path_1.basename)(templatePath) === (0, path_1.basename)(info.template);
                    });
                    if (userTemplateIndex !== -1) {
                        info = JSON.parse(JSON.stringify(info));
                        info.template = templates[userTemplateIndex];
                        templates.splice(userTemplateIndex, 1);
                    }
                }
                createMenu.push(patchHandler(info, importer, extensions));
            });
            // 与默认模板非同名的模板文件为用户自定义模板
            if (templates.length && createMenu.length) {
                templates.forEach((templatePath) => {
                    createMenu.push(patchHandler({
                        label: (0, path_1.basename)(templatePath, (0, path_1.extname)(templatePath)),
                        template: templatePath,
                        name: (0, path_1.basename)(templatePath, (0, path_1.extname)(templatePath)),
                        fullFileName: (0, path_1.basename)(templatePath, (0, path_1.extname)(templatePath)),
                    }, importer, extensions));
                });
            }
            return createMenu;
        }
        catch (error) {
            console.error(`Generate create list in handler ${importer} failed`);
        }
        return [];
    }
    /**
     * 生成创建资源模板
     * @param importer
     */
    async createAssetTemplate(importer, templatePath, target) {
        templatePath = (0, path_1.isAbsolute)(templatePath) ? templatePath : (0, utils_1.url2path)(templatePath);
        if (!templatePath || !(0, fs_extra_1.existsSync)(templatePath)) {
            return false;
        }
        const assetTemplateDir = getUserTemplateDir(importer);
        await (0, fs_extra_1.ensureDir)(assetTemplateDir);
        await (0, fs_extra_1.copy)(templatePath, target);
        return true;
    }
    async queryIconConfigMap() {
        if (this._iconConfigMap) {
            return this._iconConfigMap;
        }
        const result = {};
        for (const importer of Object.keys(this.name2handler)) {
            const handler = this.name2handler[importer];
            if (!handler.iconInfo) {
                result[importer] = {
                    type: 'icon',
                    value: importer,
                    thumbnail: false,
                };
                continue;
            }
            const { default: defaultConfig, generateThumbnail } = handler.iconInfo;
            result[importer] = {
                ...defaultConfig,
                thumbnail: !!generateThumbnail,
            };
        }
        // 手动补充 database 的资源处理器
        result['database'] = databaseIconConfig;
        this._iconConfigMap = result;
        return result;
    }
    /**
     * 创建资源
     * @param options
     * @returns 返回资源创建地址
     */
    async createAsset(options) {
        options.rename = options.rename ?? true;
        if (!options.handler) {
            const registerInfos = this.extname2registerInfo[(0, path_1.extname)(options.target)];
            options.handler = registerInfos && registerInfos.length ? registerInfos[0].name : undefined;
        }
        if (options.handler) {
            const assetHandler = this.name2handler[options.handler];
            if (assetHandler && assetHandler.createInfo && assetHandler.createInfo.create) {
                // 优先使用自定义的创建方法，若创建结果不存在则走默认的创建流程
                const result = await assetHandler.createInfo.create(options);
                await afterCreateAsset(result, options);
                return result;
            }
        }
        if (options.content === undefined || options.content === null) {
            // 如果给定了模板信息，使用 db 默认的创建拷贝方式
            if (options.template) {
                const path = (0, utils_1.url2path)(options.template);
                if ((0, fs_extra_1.existsSync)(path)) {
                    await (0, fs_extra_1.copy)(path, options.target, { overwrite: options.overwrite });
                    await afterCreateAsset(options.target, options);
                    return options.target;
                }
            }
            // content 不存在，新建一个文件夹
            await (0, fs_extra_1.ensureDir)(options.target);
        }
        else {
            if (typeof options.content === 'object') {
                options.content = JSON.stringify(options.content, null, 4);
            }
            // 部分自定义创建资源没有模板，内容为空，只需要一个空文件即可完成创建
            await (0, fs_extra_1.outputFile)(options.target, options.content, 'utf8');
        }
        await afterCreateAsset(options.target, options);
        return options.target;
    }
    /**
     * 调用自定义的销毁资源流程
     * @param asset
     * @returns
     */
    async destroyAsset(asset) {
        const assetHandler = this.name2handler[asset.meta.importer];
        if (assetHandler && assetHandler.destroy) {
            return await assetHandler.destroy(asset);
        }
    }
    async saveAsset(asset, content) {
        const assetHandler = this.name2handler[asset.meta.importer];
        if (assetHandler && assetHandler.createInfo && assetHandler.createInfo.save) {
            // 优先使用自定义的保存方法
            return await assetHandler.createInfo.save(asset, content);
        }
        await (0, fs_extra_1.outputFile)(asset.source, content);
        return true;
    }
    async generateThumbnail(asset, size = 'large') {
        if (!asset) {
            return null;
        }
        // 无效资源需要等待重新导入
        if (asset.invalid) {
            return {
                type: 'icon',
                value: 'file',
            };
        }
        const configMap = await this.queryIconConfigMap();
        if (!configMap[asset.meta.importer]) {
            return null;
        }
        const cacheDest = (0, path_1.join)(asset.temp, `thumbnail-${size}.png`);
        if ((0, fs_extra_1.existsSync)(cacheDest)) {
            return {
                type: 'image',
                value: cacheDest,
            };
        }
        let data;
        if (!configMap[asset.meta.importer].thumbnail) {
            data = configMap[asset.meta.importer];
        }
        else {
            const assetHandler = this.name2handler[asset.meta.importer];
            try {
                data = await assetHandler.iconInfo.generateThumbnail(asset);
            }
            catch (error) {
                console.warn(error);
                console.warn(`generateThumbnail failed for ${asset.url}`);
                return null;
            }
        }
        if (data.type === 'image') {
            const file = (0, path_1.isAbsolute)(data.value) ? data.value : (0, utils_1.url2path)(data.value);
            // SVG 无需 resize
            if (file.endsWith('.svg')) {
                return data;
            }
            if (!(0, fs_extra_1.existsSync)(file)) {
                return null;
            }
            try {
                data.value = await resizeThumbnail(file, cacheDest, size);
            }
            catch (error) {
                console.warn(error);
                console.warn(`resizeThumbnail failed for ${asset.url}`);
            }
        }
        return data;
    }
    /**
     * 生成某个资源的导出文件信息
     * @param asset
     * @param options
     * @returns
     */
    async generateExportData(asset, options) {
        const assetHandler = this.name2handler[asset.meta.importer];
        if (!assetHandler || !assetHandler.exporter || !assetHandler.exporter.generateExportData) {
            return null;
        }
        return await assetHandler.exporter.generateExportData(asset, options);
    }
    /**
     * 拷贝生成导入文件到最终目标地址
     * @param handler
     * @param src
     * @param dest
     * @returns
     */
    async outputExportData(handler, src, dest) {
        const assetHandler = this.name2handler[handler];
        if (!assetHandler || !assetHandler.exporter || !assetHandler.exporter.outputExportData) {
            return false;
        }
        return await assetHandler.exporter.outputExportData(src, dest);
    }
    /**
     * 查询各个资源的基本配置 MAP
     */
    async queryAssetConfigMap() {
        const result = {};
        for (const importer of Object.keys(this.name2handler)) {
            const handler = this.name2handler[importer];
            const config = {
                displayName: handler.displayName,
                description: handler.description,
                docURL: handler.docURL,
            };
            if (handler.iconInfo) {
                config.iconInfo = handler.iconInfo.default;
            }
            if (handler.userDataConfig) {
                config.userDataConfig = handler.userDataConfig.default;
            }
            result[importer] = config;
        }
        return result;
    }
    async queryUserDataConfig(asset) {
        if (!asset) {
            return false;
        }
        const assetHandler = this.name2handler[asset.meta.importer];
        if (!assetHandler || !assetHandler.userDataConfig) {
            return;
        }
        if (!assetHandler.userDataConfig.generate) {
            return assetHandler.userDataConfig.default;
        }
        return await assetHandler.userDataConfig.generate(asset);
    }
    async queryUserDataConfigDefault(importer) {
        const assetHandler = this.name2handler[importer];
        if (!assetHandler || !assetHandler.userDataConfig) {
            return;
        }
        return assetHandler.userDataConfig.default;
    }
    async runImporterHook(asset, hookName) {
        const assetHandler = this.name2handler[asset.meta.importer];
        // 1. 先执行资源处理器内的钩子
        if (assetHandler && assetHandler.importer && typeof assetHandler.importer[hookName] === 'function') {
            try {
                await assetHandler.importer[hookName](asset);
            }
            catch (error) {
                console.error(error);
                console.error(`run ${hookName} hook failed!`);
            }
        }
        // 2. 再执行扩展注册的钩子
        const customHandlers = this.importer2custom[asset.meta.importer];
        if (!customHandlers || !customHandlers.length) {
            return;
        }
        for (const customHandler of customHandlers) {
            const hook = customHandler.importer && customHandler.importer[hookName];
            if (!hook) {
                continue;
            }
            try {
                await hook(asset);
            }
            catch (error) {
                console.error(error);
                console.error(`run ${hookName} hook failed!`);
            }
        }
    }
    _findOperateHandler(importer, operate) {
        if (this.importer2OperateRecord[importer] && this.importer2OperateRecord[importer][operate]) {
            return this.importer2OperateRecord[importer][operate];
        }
        let assetHandler = this.name2handler[importer];
        if (assetHandler && !(operate in assetHandler) && this.importer2custom[importer]) {
            assetHandler = this.importer2custom[importer].find((item) => operate in item);
        }
        if (!assetHandler || !assetHandler[operate]) {
            console.debug(`Cannot find the asset handler of operate ${operate} for importer ${importer}`);
            return null;
        }
        if (!this.importer2OperateRecord[importer]) {
            this.importer2OperateRecord[importer] = {};
        }
        this.importer2OperateRecord[importer][operate] = assetHandler;
        return assetHandler;
    }
    queryAllImporter() {
        let importerArr = Object.keys(this.name2handler);
        // 兼容旧版本的资源导入器
        const internalDB = (0, asset_db_1.get)('internal');
        const name2importer = internalDB.importerManager.name2importer;
        if (Object.keys(name2importer).length) {
            importerArr.push(...Object.keys(internalDB.importerManager.name2importer));
            importerArr = Array.from(new Set(importerArr));
            // 兼容旧版本的升级提示
            console.warn('the importer version need to upgrade.');
        }
        return importerArr.sort();
    }
    queryAllAssetTypes() {
        const assetTypes = new Set();
        Object.values(this.name2handler).forEach((handler) => {
            const { assetType } = handler;
            assetType && assetTypes.add(assetType);
        });
        // 兼容旧版本的资源导入器
        const internalDB = (0, asset_db_1.get)('internal');
        const name2importer = internalDB.importerManager.name2importer;
        if (Object.keys(name2importer).length) {
            for (const importer in name2importer) {
                if (importer === '*') {
                    continue;
                }
                const { assetType } = name2importer[importer];
                assetType && assetTypes.add(assetType);
                console.warn(`the importer${importer} version need to upgrade.`);
            }
            // 兼容旧版本的升级提示
        }
        return Array.from(assetTypes).sort();
    }
    /**
     * 更新默认配置数据并保存（偏好设置的用户操作修改入口）
     */
    async updateDefaultUserData(handler, key, value) {
        lodash_1.default.set(this._userDataCache, `${handler}.${key}`, value);
        this._updateDefaultUserDataToHandler(handler, key, value);
        const combineUserData = {
            ...(this._defaultUserData[handler] || {}),
            ...this._userDataCache[handler],
        };
        (0, asset_db_1.setDefaultUserData)(handler, combineUserData);
        const defaultMetaPath = (0, path_1.join)(asset_config_1.default.data.root, '.creator', 'default-meta.json');
        await (0, fs_extra_1.outputJSON)(defaultMetaPath, this._userDataCache);
    }
    /**
     * 更新导入默认值到导入器的渲染配置内部
     * @param handler
     * @param key
     * @param value
     */
    _updateDefaultUserDataToHandler(handler, key, value) {
        const assetHandler = this.name2handler[handler];
        // 调整已有配置内的默认值
        if (assetHandler && assetHandler.userDataConfig && assetHandler.userDataConfig.default[key]) {
            assetHandler.userDataConfig.default[key].default = value;
        }
    }
}
const assetHandlerManager = new AssetHandlerManager();
exports.default = assetHandlerManager;
function patchHandler(info, handler, extensions) {
    // 避免污染原始 info 数据
    const res = {
        handler,
        ...info,
    };
    if (res.submenu) {
        res.submenu = res.submenu.map((subInfo) => patchHandler(subInfo, handler, extensions));
    }
    if (res.template && !res.fullFileName) {
        res.fullFileName = (0, path_1.basename)(res.template);
        if (!(0, path_1.extname)(res.fullFileName)) {
            // 支持无后缀的模板文件，主要兼容 3.8.2 版本之前的脚本模板
            res.fullFileName += extensions[0];
        }
    }
    return res;
}
async function queryUserTemplates(templateDir) {
    try {
        if ((0, fs_extra_1.existsSync)(templateDir)) {
            return (await (0, fast_glob_1.default)(['**/*', '!*.meta'], {
                onlyFiles: true,
                cwd: templateDir,
            }));
        }
    }
    catch (error) {
        console.warn(error);
    }
    return [];
}
function getUserTemplateDir(importer) {
    return (0, path_1.join)(AssetHandlerManager.createTemplateRoot, importer);
}
const SizeMap = {
    large: 512,
    small: 16,
    middle: 128,
};
async function resizeThumbnail(src, dest, size) {
    if (size === 'origin') {
        return src;
    }
    if (typeof size === 'string') {
        size = SizeMap[size] || 16;
    }
    await (0, fs_extra_1.ensureDir)((0, path_1.dirname)(dest));
    const img = (0, sharp_1.default)(src);
    const width = (await img.metadata()).width;
    // 如果图片尺寸小于缩略图尺寸，则直接拷贝
    if (width && width <= size) {
        await (0, fs_extra_1.copyFile)(src, dest);
        return dest;
    }
    await img.resize(size).toFile(dest);
    return dest;
}
async function afterCreateAsset(paths, options) {
    if (!Array.isArray(paths)) {
        paths = [paths];
    }
    for (const file of paths) {
        // 文件不存在，nodejs 没有成功创建文件
        if (!(0, fs_extra_1.existsSync)(file)) {
            throw new Error(`${i18n_1.default.t('assets.create_asset.fail.drop', {
                target: file,
            })}`);
        }
        // 根据选项配置 meta 模板文件
        if (options.userData || options.uuid) {
            const meta = {
                userData: options.userData || {},
            };
            if (options.uuid) {
                meta.uuid = options.uuid;
            }
            await (0, fs_extra_1.outputJSON)((0, path_1.join)(file + '.meta'), meta, {
                spaces: 4,
            });
        }
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXNzZXQtaGFuZGxlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9tYW5hZ2VyL2Fzc2V0LWhhbmRsZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsOENBQThGO0FBQzlGLHVDQUF1STtBQUN2SSwrQkFBb0U7QUFDcEUsb0NBQW9DO0FBQ3BDLG9EQUF3QztBQUN4QywwREFBMkI7QUFDM0Isa0RBQTBCO0FBRTFCLDJEQUFtQztBQUluQyxtRUFBMEM7QUFPMUMsTUFBTSxrQkFBa0IsR0FBZTtJQUNuQyxJQUFJLEVBQUUsTUFBTTtJQUNaLEtBQUssRUFBRSxVQUFVO0lBQ2pCLFNBQVMsRUFBRSxLQUFLO0NBQ25CLENBQUM7QUFFRixNQUFhLGNBQWUsU0FBUSxtQkFBZTtJQUMvQyxZQUFZLFVBQW9CLEVBQUUsWUFBMEI7UUFDeEQsS0FBSyxFQUFFLENBQUM7UUFDUixNQUFNLEVBQUUsVUFBVSxFQUFFLGFBQWEsRUFBRSxPQUFPLEVBQUUsV0FBVyxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsV0FBVyxFQUFFLEdBQUcsWUFBWSxDQUFDLFFBQTJCLENBQUM7UUFFakksSUFBSSxDQUFDLFdBQVcsRUFBRSxDQUFDO1lBQ2YsTUFBTSxJQUFJLEtBQUssQ0FBQyxnREFBZ0QsWUFBWSxDQUFDLElBQUksR0FBRyxDQUFDLENBQUM7UUFDMUYsQ0FBQztRQUNELE1BQU0sRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLEdBQUcsWUFBWSxDQUFDO1FBQ3hDLElBQUksQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDO1FBQ2xCLElBQUksQ0FBQyxRQUFRLEdBQUcsT0FBTyxJQUFJLE9BQU8sQ0FBQztRQUNuQyxJQUFJLENBQUMsWUFBWSxHQUFHLFdBQVcsSUFBSSxDQUFDLENBQUM7UUFDckMsVUFBVSxJQUFJLENBQUMsSUFBSSxDQUFDLFdBQVcsR0FBRyxVQUFVLENBQUMsQ0FBQztRQUM5QyxhQUFhLElBQUksQ0FBQyxJQUFJLENBQUMsY0FBYyxHQUFHLGFBQWEsQ0FBQyxDQUFDO1FBQ3ZELFFBQVEsSUFBSSxDQUFDLElBQUksQ0FBQyxRQUFRLEdBQUcsUUFBUSxDQUFDLENBQUM7UUFDdkMsS0FBSyxJQUFJLENBQUMsSUFBSSxDQUFDLEtBQUssR0FBRyxLQUFLLENBQUMsQ0FBQztRQUM5QixZQUFZO1FBQ1osSUFBSSxDQUFDLFFBQVEsR0FBRyxVQUFVLENBQUM7UUFFM0IsSUFBSSxDQUFDLE1BQU0sR0FBRyxLQUFLLEVBQUUsS0FBYSxFQUFFLEVBQUU7WUFDbEMsTUFBTSxtQkFBbUIsQ0FBQyxlQUFlLENBQUMsS0FBSyxFQUFFLFFBQVEsQ0FBQyxDQUFDO1lBQzNELE1BQU0sR0FBRyxHQUFHLE1BQU0sV0FBVyxDQUFDLElBQUksQ0FBQyxZQUFZLEVBQUUsS0FBSyxDQUFDLENBQUM7WUFDeEQsTUFBTSxtQkFBbUIsQ0FBQyxlQUFlLENBQUMsS0FBSyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1lBQzFELE9BQU8sR0FBRyxDQUFDO1FBQ2YsQ0FBQyxDQUFDO0lBQ04sQ0FBQztDQUNKO0FBMUJELHdDQTBCQztBQUVELE1BQU0sbUJBQW1CO0lBQ3JCLE1BQU0sQ0FBQyxrQkFBa0IsQ0FBUztJQUNsQyxZQUFZLEdBQWlDLEVBQUUsQ0FBQztJQUNoRCxZQUFZLEdBQW1DLEVBQUUsQ0FBQztJQUNsRCxhQUFhLEdBQW1DLEVBQUUsQ0FBQztJQUNuRCxjQUFjO0lBQ2QsNEJBQTRCO0lBQzVCLHNCQUFzQixHQUFnRixFQUFFLENBQUM7SUFDekcscUJBQXFCO0lBQ3JCLG9CQUFvQixHQUFrQyxFQUFFLENBQUM7SUFDekQsaUJBQWlCLEdBQWdDLEVBQUUsQ0FBQztJQUVwRCxTQUFTO0lBQ1QsV0FBVyxHQUFrQyxFQUFFLENBQUM7SUFDaEQsZUFBZSxHQUFvQyxFQUFFLENBQUM7SUFFdEQsY0FBYyxHQUFzQyxJQUFJLENBQUM7SUFFekQscUJBQXFCO0lBQ3JCLGNBQWMsR0FBd0IsRUFBRSxDQUFDO0lBQ3pDLGdDQUFnQztJQUNoQyxnQkFBZ0IsR0FBd0IsRUFBRSxDQUFDO0lBQzNDLEtBQUs7UUFDRCxJQUFJLENBQUMsWUFBWSxHQUFHLEVBQUUsQ0FBQztRQUN2QixJQUFJLENBQUMsb0JBQW9CLEdBQUcsRUFBRSxDQUFDO1FBQy9CLElBQUksQ0FBQyxpQkFBaUIsR0FBRyxFQUFFLENBQUM7UUFDNUIsSUFBSSxDQUFDLFdBQVcsR0FBRyxFQUFFLENBQUM7UUFDdEIsSUFBSSxDQUFDLHNCQUFzQixHQUFHLEVBQUUsQ0FBQztRQUNqQyxJQUFJLENBQUMsZUFBZSxHQUFHLEVBQUUsQ0FBQztRQUMxQixJQUFJLENBQUMsY0FBYyxHQUFHLElBQUksQ0FBQztJQUMvQixDQUFDO0lBRUQsS0FBSyxDQUFDLElBQUk7UUFDTixNQUFNLEVBQUUsaUJBQWlCLEVBQUUsR0FBRyx3REFBYSxtQ0FBbUMsR0FBQyxDQUFDO1FBQ2hGLElBQUksQ0FBQyxRQUFRLENBQUMsV0FBVyxFQUFFLGlCQUFpQixFQUFFLElBQUksQ0FBQyxDQUFDO1FBQ3BELG1CQUFtQixDQUFDLGtCQUFrQixHQUFHLE1BQU0sc0JBQVcsQ0FBQyxVQUFVLENBQUMsb0JBQW9CLENBQUMsQ0FBQztJQUNoRyxDQUFDO0lBRUQ7O09BRUc7SUFDSCxLQUFLLENBQUMsbUJBQW1CO1FBQ3JCLE1BQU0sT0FBTyxDQUFDLEdBQUcsQ0FBQyxNQUFNLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxpQkFBaUIsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFO1lBQ2pFLE9BQU8sQ0FBQyxLQUFLLENBQUMsK0JBQStCLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO1lBQzFELE9BQU8sSUFBSSxDQUFDLGdCQUFnQixDQUFDLElBQUksQ0FBQyxDQUFDO1FBQ3ZDLENBQUMsQ0FBQyxDQUFDLENBQUM7SUFDUixDQUFDO0lBRU8sS0FBSyxDQUFDLGdCQUFnQixDQUFDLGFBQTBCO1FBQ3JELE1BQU0sRUFBRSxPQUFPLEVBQUUsSUFBSSxFQUFFLFVBQVUsRUFBRSxRQUFRLEVBQUUsR0FBRyxhQUFhLENBQUM7UUFDOUQsSUFBSSxJQUFJLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDM0IsT0FBTyxJQUFJLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQ3BDLENBQUM7UUFDRCxJQUFJLENBQUM7WUFDRCxNQUFNLFlBQVksR0FBaUIsTUFBTSxhQUFhLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDOUQsSUFBSSxZQUFZLEVBQUUsQ0FBQztnQkFDZixJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUMsWUFBWSxFQUFFO29CQUNsRCxJQUFJLEVBQUU7d0JBQ0YsT0FBTzt3QkFDUCxRQUFRO3FCQUNYO2lCQUNKLENBQUMsQ0FBQztnQkFDSCxNQUFNLGtCQUFrQixHQUFJLFlBQW1DLENBQUMsT0FBTyxDQUFDO2dCQUN4RSxJQUFJLGtCQUFrQixFQUFFLENBQUM7b0JBQ3JCLElBQUksQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLGtCQUFrQixDQUFDLEVBQUUsQ0FBQzt3QkFDekMsT0FBTyxDQUFDLEtBQUssQ0FBQyxxQ0FBcUMsa0JBQWtCLEVBQUUsQ0FBQyxDQUFDO3dCQUN6RSxJQUFJLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUMsU0FBUyxFQUFFLENBQUM7NEJBQ3BDLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUMsU0FBVSxDQUFDOzRCQUNoRCxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQzt3QkFDaEcsQ0FBQzt3QkFDRCxPQUFPLElBQUksQ0FBQztvQkFDaEIsQ0FBQztvQkFDRCxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxZQUFZLENBQUMsa0JBQWtCLENBQUMsRUFBRSxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7b0JBQzVHLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUMsUUFBUSxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxZQUFZLENBQUMsa0JBQWtCLENBQUMsQ0FBQyxRQUFRLEVBQUUsSUFBSSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQztnQkFDM0ksQ0FBQztnQkFDRCxJQUFJLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUMsU0FBUyxFQUFFLENBQUM7b0JBQ3BDLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUMsU0FBVSxDQUFDO29CQUNoRCxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQztnQkFDaEcsQ0FBQztnQkFDRCxrQkFBa0I7Z0JBQ2xCLElBQUksWUFBWSxDQUFDLGNBQWMsRUFBRSxDQUFDO29CQUM5QixLQUFLLE1BQU0sR0FBRyxJQUFJLFlBQVksQ0FBQyxjQUFjLENBQUMsT0FBTyxFQUFFLENBQUM7d0JBQ3BELElBQUksSUFBSSxDQUFDLGNBQWMsQ0FBQyxJQUFJLENBQUMsSUFBSSxJQUFJLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUM7NEJBQzlELFlBQVksQ0FBQyxjQUFjLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLE9BQU8sR0FBRyxJQUFJLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDO3dCQUN0RixDQUFDO3dCQUNELElBQUksQ0FBQyxTQUFTLEVBQUUsSUFBSSxDQUFDLENBQUMsUUFBUSxDQUFDLFlBQVksQ0FBQyxjQUFjLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7NEJBQy9FLFNBQVM7d0JBQ2IsQ0FBQzt3QkFDRCxnQkFBTSxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsZ0JBQWdCLEVBQUUsR0FBRyxJQUFJLElBQUksR0FBRyxFQUFFLEVBQUUsWUFBWSxDQUFDLGNBQWMsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUM7b0JBQzFHLENBQUM7b0JBQ0QsTUFBTSxlQUFlLEdBQUc7d0JBQ3BCLEdBQUcsQ0FBQyxJQUFJLENBQUMsZ0JBQWdCLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO3dCQUN0QyxHQUFHLENBQUMsSUFBSSxDQUFDLGNBQWMsQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7cUJBQ3ZDLENBQUM7b0JBRUYsTUFBTSxDQUFDLElBQUksQ0FBQyxlQUFlLENBQUMsQ0FBQyxNQUFNLElBQUksSUFBQSw2QkFBa0IsRUFBQyxJQUFJLEVBQUUsZUFBZSxDQUFDLENBQUM7Z0JBQ3JGLENBQUM7Z0JBQ0QsT0FBTyxJQUFJLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxHQUFHLElBQUksY0FBYyxDQUFDLFVBQVUsRUFBRSxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7WUFDOUYsQ0FBQztRQUNMLENBQUM7UUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1lBQ2IsT0FBTyxJQUFJLENBQUMsaUJBQWlCLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDcEMsT0FBTyxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQztZQUNyQixPQUFPLENBQUMsS0FBSyxDQUFDLDBCQUEwQixJQUFJLFVBQVUsQ0FBQyxDQUFDO1FBQzVELENBQUM7UUFDRCxPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0lBRUQsUUFBUSxDQUFDLE9BQWUsRUFBRSxpQkFBcUMsRUFBRSxRQUFpQjtRQUM5RSxpQkFBaUIsQ0FBQyxPQUFPLENBQUMsQ0FBQyxJQUFJLEVBQUUsRUFBRTtZQUMvQixzQ0FBc0M7WUFDdEMsTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLFVBQVUsSUFBSSxJQUFJLENBQUMsVUFBVSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLFVBQVUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUN2RixJQUFJLENBQUMsaUJBQWlCLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHO2dCQUNoQyxHQUFHLElBQUk7Z0JBQ1AsT0FBTztnQkFDUCxVQUFVO2dCQUNWLFFBQVE7YUFDWCxDQUFDO1lBQ0YsVUFBVSxDQUFDLE9BQU8sQ0FBQyxDQUFDLE9BQU8sRUFBRSxFQUFFO2dCQUMzQixJQUFJLENBQUMsb0JBQW9CLENBQUMsT0FBTyxDQUFDLEdBQUcsSUFBSSxDQUFDLG9CQUFvQixDQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsQ0FBQztnQkFDOUUsSUFBSSxDQUFDLG9CQUFvQixDQUFDLE9BQU8sQ0FBQyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsaUJBQWlCLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7WUFDL0UsQ0FBQyxDQUFDLENBQUM7UUFDUCxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFRCxVQUFVLENBQUMsT0FBZSxFQUFFLGlCQUFxQztRQUM3RCxpQkFBaUIsQ0FBQyxPQUFPLENBQUMsQ0FBQyxJQUFJLEVBQUUsRUFBRTtZQUMvQixPQUFPLElBQUksQ0FBQyxpQkFBaUIsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDekMsSUFBSSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsQ0FBQyxPQUFPLEVBQUUsRUFBRTtnQkFDaEMsSUFBSSxDQUFDLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO29CQUN0QyxPQUFPO2dCQUNYLENBQUM7Z0JBQ0QsSUFBSSxDQUFDLG9CQUFvQixDQUFDLE9BQU8sQ0FBQyxHQUFHLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxPQUFPLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxJQUFJLEVBQUUsRUFBRSxDQUFDLElBQUksQ0FBQyxPQUFPLEtBQUssT0FBTyxDQUFDLENBQUM7WUFDdkgsQ0FBQyxDQUFDLENBQUM7WUFDSCxJQUFJLENBQUMsb0JBQW9CLENBQUMsR0FBRyxDQUFDLEdBQUcsSUFBSSxDQUFDLG9CQUFvQixDQUFDLEdBQUcsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFLENBQUMsSUFBSSxDQUFDLE9BQU8sS0FBSyxPQUFPLENBQUMsQ0FBQztRQUUvRyxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFRCxLQUFLLENBQUMsWUFBWSxDQUFDLEtBQWEsRUFBRSxzQkFBZ0M7UUFDOUQsSUFBSSxPQUFPLEdBQUcsRUFBRSxDQUFDO1FBQ2pCLElBQUksS0FBSyxZQUFZLGdCQUFLLElBQUksS0FBSyxDQUFDLE9BQU8sRUFBRSxDQUFDO1lBQzFDLE9BQU8sR0FBRyxLQUFLLENBQUMsT0FBTyxDQUFDO1FBQzVCLENBQUM7UUFDRCxzREFBc0Q7UUFDdEQsSUFBSSxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsSUFBSSxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsS0FBSyxHQUFHLEVBQUUsQ0FBQztZQUNyRCxJQUFJLFFBQVEsR0FBMkIsSUFBSSxDQUFDLGFBQWEsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQy9FLElBQUksUUFBUSxFQUFFLENBQUM7Z0JBQ1gsT0FBTyxRQUFRLENBQUM7WUFDcEIsQ0FBQztZQUNELE1BQU0sWUFBWSxHQUFHLElBQUksQ0FBQyxpQkFBaUIsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQ2pFLElBQUksWUFBWSxFQUFFLENBQUM7Z0JBQ2YsUUFBUSxHQUFHLE1BQU0sSUFBSSxDQUFDLGdCQUFnQixDQUFDLFlBQVksQ0FBQyxDQUFDO2dCQUNyRCxrQkFBa0I7Z0JBQ2xCLElBQUksUUFBUSxJQUFJLFFBQVEsQ0FBQyxJQUFJLEtBQUssS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztvQkFDcEQsT0FBTyxRQUFRLENBQUM7Z0JBQ3BCLENBQUM7WUFDTCxDQUFDO1lBQ0Qsc0RBQXNEO1lBQ3RELE9BQU8sQ0FBQyxHQUFHLENBQUMsNkJBQTZCLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxZQUFZLENBQUMsQ0FBQztRQUM5RSxDQUFDO1FBRUQscUJBQXFCO1FBQ3JCLE1BQU0sYUFBYSxHQUFHLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxPQUFPLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDL0QsSUFBSSxhQUFhLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDdkIsTUFBTSxRQUFRLEdBQUcsTUFBTSxJQUFJLENBQUMsMkJBQTJCLENBQUMsS0FBSyxFQUFFLGFBQWEsQ0FBQyxDQUFDO1lBQzlFLElBQUksUUFBUSxFQUFFLENBQUM7Z0JBQ1gsT0FBTyxRQUFRLENBQUM7WUFDcEIsQ0FBQztRQUNMLENBQUM7UUFFRCxJQUFJLHNCQUFzQixFQUFFLENBQUM7WUFDekIsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELHdCQUF3QjtRQUN4QixPQUFPLE1BQU0sSUFBSSxDQUFDLGtCQUFrQixDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQ2hELENBQUM7SUFFRCxLQUFLLENBQUMsa0JBQWtCLENBQUMsS0FBYTtRQUNsQyxPQUFPLENBQUMsTUFBTSxJQUFJLENBQUMsMkJBQTJCLENBQUMsS0FBSyxFQUFFLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFLENBQUMsSUFBSSxJQUFJLENBQUMsQ0FBQztJQUN6RyxDQUFDO0lBRUQsS0FBSyxDQUFDLDJCQUEyQixDQUFDLEtBQWEsRUFBRSxhQUE0QjtRQUN6RSxLQUFLLElBQUksQ0FBQyxHQUFHLGFBQWEsQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUNqRCxNQUFNLEVBQUUsSUFBSSxFQUFFLEdBQUcsYUFBYSxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ2xDLHVDQUF1QztZQUN2QyxJQUFJLFFBQVEsR0FBMkIsSUFBSSxDQUFDLGFBQWEsQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUNoRSxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ1osUUFBUSxHQUFHLE1BQU0sSUFBSSxDQUFDLGdCQUFnQixDQUFDLGFBQWEsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzdELENBQUM7WUFDRCxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ1osU0FBUztZQUNiLENBQUM7WUFDRCxJQUFJLENBQUM7Z0JBQ0QsTUFBTSxRQUFRLEdBQUcsTUFBTSxRQUFRLENBQUMsUUFBUSxDQUFDLEtBQUssQ0FBQyxDQUFDO2dCQUNoRCxJQUFJLFFBQVEsRUFBRSxDQUFDO29CQUNYLE9BQU8sUUFBUSxDQUFDO2dCQUNwQixDQUFDO1lBQ0wsQ0FBQztZQUFDLE9BQU8sS0FBSyxFQUFFLENBQUM7Z0JBQ2IsT0FBTyxDQUFDLElBQUksQ0FBQyxZQUFZLElBQUksc0JBQXNCLEtBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO2dCQUNqRSxPQUFPLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxDQUFDO1lBQ3hCLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztJQUVELEdBQUcsQ0FBQyxZQUEwQixFQUFFLFVBQW9CO1FBQ2hELGtCQUFrQjtRQUNsQixJQUNJLFlBQVksQ0FBQyxJQUFJLEtBQUssR0FBRztZQUN6QixJQUFJLENBQUMsWUFBWSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUM7WUFDcEMsSUFBSSxDQUFDLFlBQVksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLEtBQUssWUFBWSxFQUN2RCxDQUFDO1lBQ0MsT0FBTyxDQUFDLElBQUksQ0FBQyxvQkFBb0IsWUFBWSxDQUFDLElBQUksMEJBQTBCLENBQUMsQ0FBQztZQUM5RSxPQUFPO1FBQ1gsQ0FBQztRQUVELElBQUksQ0FBQyxZQUFZLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxHQUFHLFlBQVksQ0FBQztRQUVwRCxNQUFNLFFBQVEsR0FBRyxJQUFJLGNBQWMsQ0FBQyxVQUFVLEVBQUUsWUFBWSxDQUFDLENBQUM7UUFDOUQsSUFBSSxDQUFDLGFBQWEsQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLEdBQUcsUUFBUSxDQUFDO0lBQ3JELENBQUM7SUFFRDs7T0FFRztJQUNILEtBQUssQ0FBQyxZQUFZO1FBQ2QsTUFBTSxNQUFNLEdBQXNDLEVBQUUsQ0FBQztRQUNyRCxLQUFLLE1BQU0sUUFBUSxJQUFJLE1BQU0sQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxFQUFFLENBQUM7WUFDcEQsTUFBTSxVQUFVLEdBQUcsTUFBTSxJQUFJLENBQUMsbUJBQW1CLENBQUMsUUFBUSxDQUFDLENBQUM7WUFDNUQsTUFBTSxDQUFDLElBQUksQ0FBQyxHQUFHLFVBQVUsQ0FBQyxDQUFDO1FBQy9CLENBQUM7UUFDRCxPQUFPLE1BQU0sQ0FBQztJQUNsQixDQUFDO0lBRUQ7Ozs7T0FJRztJQUNILEtBQUssQ0FBQyxtQkFBbUIsQ0FBQyxRQUFnQjtRQUN0QyxNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzVDLElBQUksQ0FBQyxPQUFPLElBQUksQ0FBQyxPQUFPLENBQUMsVUFBVSxJQUFJLENBQUMsT0FBTyxDQUFDLFVBQVUsQ0FBQyxnQkFBZ0IsRUFBRSxDQUFDO1lBQzFFLE9BQU8sRUFBRSxDQUFDO1FBQ2QsQ0FBQztRQUNELE1BQU0sRUFBRSxnQkFBZ0IsRUFBRSwwQkFBMEIsRUFBRSxHQUFHLE9BQU8sQ0FBQyxVQUFVLENBQUM7UUFDNUUsSUFBSSxDQUFDO1lBQ0QsTUFBTSxlQUFlLEdBQUcsTUFBTSxnQkFBZ0IsRUFBRSxDQUFDO1lBQ2pELE1BQU0sV0FBVyxHQUFHLGtCQUFrQixDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQ2pELElBQUksU0FBUyxHQUFHLDBCQUEwQixDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLE1BQU0sa0JBQWtCLENBQUMsV0FBVyxDQUFDLENBQUM7WUFDeEYsd0JBQXdCO1lBQ3hCLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxhQUFhLENBQUMsUUFBUSxDQUFDLENBQUMsUUFBUSxDQUFDO1lBQ3pELHVEQUF1RDtZQUN2RCxTQUFTLEdBQUcsU0FBUyxDQUFDLE1BQU0sQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFO2dCQUNsQyxNQUFNLE9BQU8sR0FBRyxJQUFBLGNBQU8sRUFBQyxJQUFJLENBQUMsQ0FBQztnQkFDOUIsSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDO29CQUNYLE9BQU8sSUFBSSxDQUFDO2dCQUNoQixDQUFDO2dCQUNELE9BQU8sVUFBVSxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUN4QyxDQUFDLENBQUMsQ0FBQztZQUVILE1BQU0sVUFBVSxHQUFzQixFQUFFLENBQUM7WUFDekMsZUFBZSxDQUFDLE9BQU8sQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFO2dCQUM3Qix3QkFBd0I7Z0JBQ3hCLElBQUksSUFBSSxDQUFDLFFBQVEsSUFBSSxTQUFTLENBQUMsTUFBTSxFQUFFLENBQUM7b0JBQ3BDLE1BQU0saUJBQWlCLEdBQUcsU0FBUyxDQUFDLFNBQVMsQ0FBQyxDQUFDLFlBQVksRUFBRSxFQUFFO3dCQUMzRCxPQUFPLElBQUEsZUFBUSxFQUFDLFlBQVksQ0FBQyxLQUFLLElBQUEsZUFBUSxFQUFDLElBQUksQ0FBQyxRQUFTLENBQUMsQ0FBQztvQkFDL0QsQ0FBQyxDQUFDLENBQUM7b0JBQ0gsSUFBSSxpQkFBaUIsS0FBSyxDQUFDLENBQUMsRUFBRSxDQUFDO3dCQUMzQixJQUFJLEdBQUcsSUFBSSxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7d0JBQ3hDLElBQUksQ0FBQyxRQUFRLEdBQUcsU0FBUyxDQUFDLGlCQUFpQixDQUFDLENBQUM7d0JBQzdDLFNBQVMsQ0FBQyxNQUFNLENBQUMsaUJBQWlCLEVBQUUsQ0FBQyxDQUFDLENBQUM7b0JBQzNDLENBQUM7Z0JBQ0wsQ0FBQztnQkFDRCxVQUFVLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxJQUFJLEVBQUUsUUFBUSxFQUFFLFVBQVUsQ0FBQyxDQUFDLENBQUM7WUFDOUQsQ0FBQyxDQUFDLENBQUM7WUFFSCx3QkFBd0I7WUFDeEIsSUFBSSxTQUFTLENBQUMsTUFBTSxJQUFJLFVBQVUsQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDeEMsU0FBUyxDQUFDLE9BQU8sQ0FBQyxDQUFDLFlBQVksRUFBRSxFQUFFO29CQUMvQixVQUFVLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQzt3QkFDekIsS0FBSyxFQUFFLElBQUEsZUFBUSxFQUFDLFlBQVksRUFBRSxJQUFBLGNBQU8sRUFBQyxZQUFZLENBQUMsQ0FBQzt3QkFDcEQsUUFBUSxFQUFFLFlBQVk7d0JBQ3RCLElBQUksRUFBRSxJQUFBLGVBQVEsRUFBQyxZQUFZLEVBQUUsSUFBQSxjQUFPLEVBQUMsWUFBWSxDQUFDLENBQUM7d0JBQ25ELFlBQVksRUFBRSxJQUFBLGVBQVEsRUFBQyxZQUFZLEVBQUUsSUFBQSxjQUFPLEVBQUMsWUFBWSxDQUFDLENBQUM7cUJBQzlELEVBQUUsUUFBUSxFQUFFLFVBQVUsQ0FBQyxDQUFDLENBQUM7Z0JBQzlCLENBQUMsQ0FBQyxDQUFDO1lBQ1AsQ0FBQztZQUVELE9BQU8sVUFBVSxDQUFDO1FBQ3RCLENBQUM7UUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1lBQ2IsT0FBTyxDQUFDLEtBQUssQ0FBQyxtQ0FBbUMsUUFBUSxTQUFTLENBQUMsQ0FBQztRQUN4RSxDQUFDO1FBQ0QsT0FBTyxFQUFFLENBQUM7SUFDZCxDQUFDO0lBR0Q7OztPQUdHO0lBQ0gsS0FBSyxDQUFDLG1CQUFtQixDQUFDLFFBQWdCLEVBQUUsWUFBb0IsRUFBRSxNQUFjO1FBQzVFLFlBQVksR0FBRyxJQUFBLGlCQUFVLEVBQUMsWUFBWSxDQUFDLENBQUMsQ0FBQyxDQUFDLFlBQVksQ0FBQyxDQUFDLENBQUMsSUFBQSxnQkFBUSxFQUFDLFlBQVksQ0FBQyxDQUFDO1FBQ2hGLElBQUksQ0FBQyxZQUFZLElBQUksQ0FBQyxJQUFBLHFCQUFVLEVBQUMsWUFBWSxDQUFDLEVBQUUsQ0FBQztZQUM3QyxPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDO1FBQ0QsTUFBTSxnQkFBZ0IsR0FBRyxrQkFBa0IsQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUN0RCxNQUFNLElBQUEsb0JBQVMsRUFBQyxnQkFBZ0IsQ0FBQyxDQUFDO1FBQ2xDLE1BQU0sSUFBQSxlQUFJLEVBQUMsWUFBWSxFQUFFLE1BQU0sQ0FBQyxDQUFDO1FBQ2pDLE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFFRCxLQUFLLENBQUMsa0JBQWtCO1FBQ3BCLElBQUksSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO1lBQ3RCLE9BQU8sSUFBSSxDQUFDLGNBQWMsQ0FBQztRQUMvQixDQUFDO1FBQ0QsTUFBTSxNQUFNLEdBQStCLEVBQUUsQ0FBQztRQUM5QyxLQUFLLE1BQU0sUUFBUSxJQUFJLE1BQU0sQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxFQUFFLENBQUM7WUFDcEQsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxRQUFRLENBQUMsQ0FBQztZQUM1QyxJQUFJLENBQUMsT0FBTyxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNwQixNQUFNLENBQUMsUUFBUSxDQUFDLEdBQUc7b0JBQ2YsSUFBSSxFQUFFLE1BQU07b0JBQ1osS0FBSyxFQUFFLFFBQVE7b0JBQ2YsU0FBUyxFQUFFLEtBQUs7aUJBQ25CLENBQUM7Z0JBQ0YsU0FBUztZQUNiLENBQUM7WUFDRCxNQUFNLEVBQUUsT0FBTyxFQUFFLGFBQWEsRUFBRSxpQkFBaUIsRUFBRSxHQUFHLE9BQU8sQ0FBQyxRQUFRLENBQUM7WUFDdkUsTUFBTSxDQUFDLFFBQVEsQ0FBQyxHQUFHO2dCQUNmLEdBQUcsYUFBYTtnQkFDaEIsU0FBUyxFQUFFLENBQUMsQ0FBQyxpQkFBaUI7YUFDakMsQ0FBQztRQUNOLENBQUM7UUFDRCx1QkFBdUI7UUFDdkIsTUFBTSxDQUFDLFVBQVUsQ0FBQyxHQUFHLGtCQUFrQixDQUFDO1FBQ3hDLElBQUksQ0FBQyxjQUFjLEdBQUcsTUFBTSxDQUFDO1FBQzdCLE9BQU8sTUFBTSxDQUFDO0lBQ2xCLENBQUM7SUFFRDs7OztPQUlHO0lBQ0gsS0FBSyxDQUFDLFdBQVcsQ0FBQyxPQUEyQjtRQUN6QyxPQUFPLENBQUMsTUFBTSxHQUFHLE9BQU8sQ0FBQyxNQUFNLElBQUksSUFBSSxDQUFDO1FBQ3hDLElBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxFQUFFLENBQUM7WUFDbkIsTUFBTSxhQUFhLEdBQUcsSUFBSSxDQUFDLG9CQUFvQixDQUFDLElBQUEsY0FBTyxFQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO1lBQ3pFLE9BQU8sQ0FBQyxPQUFPLEdBQUcsYUFBYSxJQUFJLGFBQWEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLGFBQWEsQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLFNBQVMsQ0FBQztRQUNoRyxDQUFDO1FBRUQsSUFBSSxPQUFPLENBQUMsT0FBTyxFQUFFLENBQUM7WUFDbEIsTUFBTSxZQUFZLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxPQUFPLENBQUMsT0FBTyxDQUFDLENBQUM7WUFDeEQsSUFBSSxZQUFZLElBQUksWUFBWSxDQUFDLFVBQVUsSUFBSSxZQUFZLENBQUMsVUFBVSxDQUFDLE1BQU0sRUFBRSxDQUFDO2dCQUM1RSxpQ0FBaUM7Z0JBQ2pDLE1BQU0sTUFBTSxHQUFHLE1BQU0sWUFBWSxDQUFDLFVBQVUsQ0FBQyxNQUFNLENBQUMsT0FBTyxDQUFDLENBQUM7Z0JBQzdELE1BQU0sZ0JBQWdCLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxDQUFDO2dCQUN4QyxPQUFPLE1BQU0sQ0FBQztZQUNsQixDQUFDO1FBQ0wsQ0FBQztRQUVELElBQUksT0FBTyxDQUFDLE9BQU8sS0FBSyxTQUFTLElBQUksT0FBTyxDQUFDLE9BQU8sS0FBSyxJQUFJLEVBQUUsQ0FBQztZQUM1RCw0QkFBNEI7WUFDNUIsSUFBSSxPQUFPLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ25CLE1BQU0sSUFBSSxHQUFHLElBQUEsZ0JBQVEsRUFBQyxPQUFPLENBQUMsUUFBUSxDQUFDLENBQUM7Z0JBQ3hDLElBQUksSUFBQSxxQkFBVSxFQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7b0JBQ25CLE1BQU0sSUFBQSxlQUFJLEVBQUMsSUFBSSxFQUFFLE9BQU8sQ0FBQyxNQUFNLEVBQUUsRUFBRSxTQUFTLEVBQUUsT0FBTyxDQUFDLFNBQVMsRUFBRSxDQUFDLENBQUM7b0JBQ25FLE1BQU0sZ0JBQWdCLENBQUMsT0FBTyxDQUFDLE1BQU0sRUFBRSxPQUFPLENBQUMsQ0FBQztvQkFDaEQsT0FBTyxPQUFPLENBQUMsTUFBTSxDQUFDO2dCQUMxQixDQUFDO1lBQ0wsQ0FBQztZQUNELHNCQUFzQjtZQUN0QixNQUFNLElBQUEsb0JBQVMsRUFBQyxPQUFPLENBQUMsTUFBTSxDQUFDLENBQUM7UUFDcEMsQ0FBQzthQUFNLENBQUM7WUFDSixJQUFJLE9BQU8sT0FBTyxDQUFDLE9BQU8sS0FBSyxRQUFRLEVBQUUsQ0FBQztnQkFDdEMsT0FBTyxDQUFDLE9BQU8sR0FBRyxJQUFJLENBQUMsU0FBUyxDQUFDLE9BQU8sQ0FBQyxPQUFPLEVBQUUsSUFBSSxFQUFFLENBQUMsQ0FBQyxDQUFDO1lBQy9ELENBQUM7WUFDRCxvQ0FBb0M7WUFDcEMsTUFBTSxJQUFBLHFCQUFVLEVBQUMsT0FBTyxDQUFDLE1BQU0sRUFBRSxPQUFPLENBQUMsT0FBTyxFQUFFLE1BQU0sQ0FBQyxDQUFDO1FBQzlELENBQUM7UUFDRCxNQUFNLGdCQUFnQixDQUFDLE9BQU8sQ0FBQyxNQUFNLEVBQUUsT0FBTyxDQUFDLENBQUM7UUFDaEQsT0FBTyxPQUFPLENBQUMsTUFBTSxDQUFDO0lBQzFCLENBQUM7SUFFRDs7OztPQUlHO0lBQ0gsS0FBSyxDQUFDLFlBQVksQ0FBQyxLQUFhO1FBQzVCLE1BQU0sWUFBWSxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUM1RCxJQUFJLFlBQVksSUFBSSxZQUFZLENBQUMsT0FBTyxFQUFFLENBQUM7WUFDdkMsT0FBTyxNQUFNLFlBQVksQ0FBQyxPQUFPLENBQUMsS0FBSyxDQUFDLENBQUM7UUFDN0MsQ0FBQztJQUNMLENBQUM7SUFFRCxLQUFLLENBQUMsU0FBUyxDQUFDLEtBQWEsRUFBRSxPQUF3QjtRQUNuRCxNQUFNLFlBQVksR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDNUQsSUFBSSxZQUFZLElBQUksWUFBWSxDQUFDLFVBQVUsSUFBSSxZQUFZLENBQUMsVUFBVSxDQUFDLElBQUksRUFBRSxDQUFDO1lBQzFFLGVBQWU7WUFDZixPQUFPLE1BQU0sWUFBWSxDQUFDLFVBQVUsQ0FBQyxJQUFJLENBQUMsS0FBSyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQzlELENBQUM7UUFFRCxNQUFNLElBQUEscUJBQVUsRUFBQyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQ3hDLE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFFRCxLQUFLLENBQUMsaUJBQWlCLENBQUMsS0FBYSxFQUFFLE9BQStCLE9BQU87UUFDekUsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ1QsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELGVBQWU7UUFDZixJQUFJLEtBQUssQ0FBQyxPQUFPLEVBQUUsQ0FBQztZQUNoQixPQUFPO2dCQUNILElBQUksRUFBRSxNQUFNO2dCQUNaLEtBQUssRUFBRSxNQUFNO2FBQ2hCLENBQUM7UUFDTixDQUFDO1FBRUQsTUFBTSxTQUFTLEdBQUcsTUFBTSxJQUFJLENBQUMsa0JBQWtCLEVBQUUsQ0FBQztRQUNsRCxJQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLEVBQUUsQ0FBQztZQUNsQyxPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBRUQsTUFBTSxTQUFTLEdBQUcsSUFBQSxXQUFJLEVBQUMsS0FBSyxDQUFDLElBQUksRUFBRSxhQUFhLElBQUksTUFBTSxDQUFDLENBQUM7UUFDNUQsSUFBSSxJQUFBLHFCQUFVLEVBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztZQUN4QixPQUFPO2dCQUNILElBQUksRUFBRSxPQUFPO2dCQUNiLEtBQUssRUFBRSxTQUFTO2FBQ25CLENBQUM7UUFDTixDQUFDO1FBQ0QsSUFBSSxJQUFtQixDQUFDO1FBQ3hCLElBQUksQ0FBQyxTQUFTLENBQUMsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQyxTQUFTLEVBQUUsQ0FBQztZQUM1QyxJQUFJLEdBQUcsU0FBUyxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDMUMsQ0FBQzthQUFNLENBQUM7WUFDSixNQUFNLFlBQVksR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7WUFDNUQsSUFBSSxDQUFDO2dCQUNELElBQUksR0FBRyxNQUFNLFlBQVksQ0FBQyxRQUFTLENBQUMsaUJBQWtCLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDbEUsQ0FBQztZQUFDLE9BQU8sS0FBSyxFQUFFLENBQUM7Z0JBQ2IsT0FBTyxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQztnQkFDcEIsT0FBTyxDQUFDLElBQUksQ0FBQyxnQ0FBZ0MsS0FBSyxDQUFDLEdBQUcsRUFBRSxDQUFDLENBQUM7Z0JBQzFELE9BQU8sSUFBSSxDQUFDO1lBQ2hCLENBQUM7UUFDTCxDQUFDO1FBQ0QsSUFBSSxJQUFJLENBQUMsSUFBSSxLQUFLLE9BQU8sRUFBRSxDQUFDO1lBQ3hCLE1BQU0sSUFBSSxHQUFHLElBQUEsaUJBQVUsRUFBQyxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLElBQUEsZ0JBQVEsRUFBQyxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDeEUsZ0JBQWdCO1lBQ2hCLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDO2dCQUN4QixPQUFPLElBQUksQ0FBQztZQUNoQixDQUFDO1lBQ0QsSUFBSSxDQUFDLElBQUEscUJBQVUsRUFBQyxJQUFJLENBQUMsRUFBRSxDQUFDO2dCQUNwQixPQUFPLElBQUksQ0FBQztZQUNoQixDQUFDO1lBQ0QsSUFBSSxDQUFDO2dCQUNELElBQUksQ0FBQyxLQUFLLEdBQUcsTUFBTSxlQUFlLENBQUMsSUFBSSxFQUFFLFNBQVMsRUFBRSxJQUFJLENBQUMsQ0FBQztZQUM5RCxDQUFDO1lBQUMsT0FBTyxLQUFLLEVBQUUsQ0FBQztnQkFDYixPQUFPLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxDQUFDO2dCQUNwQixPQUFPLENBQUMsSUFBSSxDQUFDLDhCQUE4QixLQUFLLENBQUMsR0FBRyxFQUFFLENBQUMsQ0FBQztZQUM1RCxDQUFDO1FBQ0wsQ0FBQztRQUNELE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFFRDs7Ozs7T0FLRztJQUNILEtBQUssQ0FBQyxrQkFBa0IsQ0FBQyxLQUFhLEVBQUUsT0FBd0I7UUFDNUQsTUFBTSxZQUFZLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzVELElBQUksQ0FBQyxZQUFZLElBQUksQ0FBQyxZQUFZLENBQUMsUUFBUSxJQUFJLENBQUMsWUFBWSxDQUFDLFFBQVEsQ0FBQyxrQkFBa0IsRUFBRSxDQUFDO1lBQ3ZGLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxPQUFPLE1BQU0sWUFBWSxDQUFDLFFBQVEsQ0FBQyxrQkFBa0IsQ0FBQyxLQUFLLEVBQUUsT0FBTyxDQUFDLENBQUM7SUFDMUUsQ0FBQztJQUVEOzs7Ozs7T0FNRztJQUNILEtBQUssQ0FBQyxnQkFBZ0IsQ0FBQyxPQUFlLEVBQUUsR0FBZ0IsRUFBRSxJQUFpQjtRQUN2RSxNQUFNLFlBQVksR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ2hELElBQUksQ0FBQyxZQUFZLElBQUksQ0FBQyxZQUFZLENBQUMsUUFBUSxJQUFJLENBQUMsWUFBWSxDQUFDLFFBQVEsQ0FBQyxnQkFBZ0IsRUFBRSxDQUFDO1lBQ3JGLE9BQU8sS0FBSyxDQUFDO1FBQ2pCLENBQUM7UUFFRCxPQUFPLE1BQU0sWUFBWSxDQUFDLFFBQVEsQ0FBQyxnQkFBZ0IsQ0FBQyxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7SUFDbkUsQ0FBQztJQUVEOztPQUVHO0lBQ0gsS0FBSyxDQUFDLG1CQUFtQjtRQUNyQixNQUFNLE1BQU0sR0FBaUMsRUFBRSxDQUFDO1FBQ2hELEtBQUssTUFBTSxRQUFRLElBQUksTUFBTSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLEVBQUUsQ0FBQztZQUNwRCxNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQzVDLE1BQU0sTUFBTSxHQUFpQjtnQkFDekIsV0FBVyxFQUFFLE9BQU8sQ0FBQyxXQUFXO2dCQUNoQyxXQUFXLEVBQUUsT0FBTyxDQUFDLFdBQVc7Z0JBQ2hDLE1BQU0sRUFBRSxPQUFPLENBQUMsTUFBTTthQUN6QixDQUFDO1lBQ0YsSUFBSSxPQUFPLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ25CLE1BQU0sQ0FBQyxRQUFRLEdBQUcsT0FBTyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUM7WUFDL0MsQ0FBQztZQUVELElBQUksT0FBTyxDQUFDLGNBQWMsRUFBRSxDQUFDO2dCQUN6QixNQUFNLENBQUMsY0FBYyxHQUFHLE9BQU8sQ0FBQyxjQUFjLENBQUMsT0FBTyxDQUFDO1lBQzNELENBQUM7WUFDRCxNQUFNLENBQUMsUUFBUSxDQUFDLEdBQUcsTUFBTSxDQUFDO1FBQzlCLENBQUM7UUFDRCxPQUFPLE1BQU0sQ0FBQztJQUNsQixDQUFDO0lBRUQsS0FBSyxDQUFDLG1CQUFtQixDQUFDLEtBQWE7UUFDbkMsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ1QsT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztRQUNELE1BQU0sWUFBWSxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUM1RCxJQUFJLENBQUMsWUFBWSxJQUFJLENBQUMsWUFBWSxDQUFDLGNBQWMsRUFBRSxDQUFDO1lBQ2hELE9BQU87UUFDWCxDQUFDO1FBRUQsSUFBSSxDQUFDLFlBQVksQ0FBQyxjQUFjLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDeEMsT0FBTyxZQUFZLENBQUMsY0FBYyxDQUFDLE9BQU8sQ0FBQztRQUMvQyxDQUFDO1FBRUQsT0FBTyxNQUFNLFlBQVksQ0FBQyxjQUFjLENBQUMsUUFBUSxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQzdELENBQUM7SUFFRCxLQUFLLENBQUMsMEJBQTBCLENBQUMsUUFBZ0I7UUFDN0MsTUFBTSxZQUFZLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUNqRCxJQUFJLENBQUMsWUFBWSxJQUFJLENBQUMsWUFBWSxDQUFDLGNBQWMsRUFBRSxDQUFDO1lBQ2hELE9BQU87UUFDWCxDQUFDO1FBQ0QsT0FBTyxZQUFZLENBQUMsY0FBYyxDQUFDLE9BQU8sQ0FBQztJQUMvQyxDQUFDO0lBQ0QsS0FBSyxDQUFDLGVBQWUsQ0FBQyxLQUFhLEVBQUUsUUFBNEI7UUFDN0QsTUFBTSxZQUFZLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzVELGtCQUFrQjtRQUNsQixJQUFJLFlBQVksSUFBSSxZQUFZLENBQUMsUUFBUSxJQUFJLE9BQVEsWUFBWSxDQUFDLFFBQXlCLENBQUMsUUFBUSxDQUFDLEtBQUssVUFBVSxFQUFFLENBQUM7WUFDbkgsSUFBSSxDQUFDO2dCQUNELE1BQU8sWUFBWSxDQUFDLFFBQXlCLENBQUMsUUFBUSxDQUFFLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDcEUsQ0FBQztZQUFDLE9BQU8sS0FBSyxFQUFFLENBQUM7Z0JBQ2IsT0FBTyxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQztnQkFDckIsT0FBTyxDQUFDLEtBQUssQ0FBQyxPQUFPLFFBQVEsZUFBZSxDQUFDLENBQUM7WUFDbEQsQ0FBQztRQUNMLENBQUM7UUFFRCxnQkFBZ0I7UUFDaEIsTUFBTSxjQUFjLEdBQUcsSUFBSSxDQUFDLGVBQWUsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQ2pFLElBQUksQ0FBQyxjQUFjLElBQUksQ0FBQyxjQUFjLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDNUMsT0FBTztRQUNYLENBQUM7UUFFRCxLQUFLLE1BQU0sYUFBYSxJQUFJLGNBQWMsRUFBRSxDQUFDO1lBQ3pDLE1BQU0sSUFBSSxHQUFHLGFBQWEsQ0FBQyxRQUFRLElBQUksYUFBYSxDQUFDLFFBQVEsQ0FBQyxRQUFRLENBQUMsQ0FBQztZQUN4RSxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7Z0JBQ1IsU0FBUztZQUNiLENBQUM7WUFDRCxJQUFJLENBQUM7Z0JBQ0QsTUFBTSxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDdEIsQ0FBQztZQUFDLE9BQU8sS0FBSyxFQUFFLENBQUM7Z0JBQ2IsT0FBTyxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQztnQkFDckIsT0FBTyxDQUFDLEtBQUssQ0FBQyxPQUFPLFFBQVEsZUFBZSxDQUFDLENBQUM7WUFDbEQsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQsbUJBQW1CLENBQUMsUUFBZ0IsRUFBRSxPQUEyQjtRQUM3RCxJQUFJLElBQUksQ0FBQyxzQkFBc0IsQ0FBQyxRQUFRLENBQUMsSUFBSSxJQUFJLENBQUMsc0JBQXNCLENBQUMsUUFBUSxDQUFDLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUMxRixPQUFPLElBQUksQ0FBQyxzQkFBc0IsQ0FBQyxRQUFRLENBQUMsQ0FBQyxPQUFPLENBQWtCLENBQUM7UUFDM0UsQ0FBQztRQUNELElBQUksWUFBWSxHQUE2QyxJQUFJLENBQUMsWUFBWSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQ3pGLElBQUksWUFBWSxJQUFJLENBQUMsQ0FBQyxPQUFPLElBQUksWUFBWSxDQUFDLElBQUksSUFBSSxDQUFDLGVBQWUsQ0FBQyxRQUFRLENBQUMsRUFBRSxDQUFDO1lBQy9FLFlBQVksR0FBRyxJQUFJLENBQUMsZUFBZSxDQUFDLFFBQVEsQ0FBQyxDQUFDLElBQUksQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFLENBQUMsT0FBTyxJQUFJLElBQUksQ0FBQyxDQUFDO1FBQ2xGLENBQUM7UUFFRCxJQUFJLENBQUMsWUFBWSxJQUFJLENBQUUsWUFBb0IsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ25ELE9BQU8sQ0FBQyxLQUFLLENBQUMsNENBQTRDLE9BQU8saUJBQWlCLFFBQVEsRUFBRSxDQUFDLENBQUM7WUFDOUYsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUNELElBQUksQ0FBQyxJQUFJLENBQUMsc0JBQXNCLENBQUMsUUFBUSxDQUFDLEVBQUUsQ0FBQztZQUN6QyxJQUFJLENBQUMsc0JBQXNCLENBQUMsUUFBUSxDQUFDLEdBQUcsRUFBRSxDQUFDO1FBQy9DLENBQUM7UUFDRCxJQUFJLENBQUMsc0JBQXNCLENBQUMsUUFBUSxDQUFDLENBQUMsT0FBTyxDQUFDLEdBQUcsWUFBWSxDQUFDO1FBRTlELE9BQU8sWUFBWSxDQUFDO0lBQ3hCLENBQUM7SUFFTSxnQkFBZ0I7UUFDbkIsSUFBSSxXQUFXLEdBQUcsTUFBTSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUM7UUFDakQsY0FBYztRQUNkLE1BQU0sVUFBVSxHQUFHLElBQUEsY0FBRyxFQUFDLFVBQVUsQ0FBQyxDQUFDO1FBQ25DLE1BQU0sYUFBYSxHQUFHLFVBQVUsQ0FBQyxlQUFlLENBQUMsYUFBYSxDQUFDO1FBQy9ELElBQUksTUFBTSxDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUNwQyxXQUFXLENBQUMsSUFBSSxDQUFDLEdBQUcsTUFBTSxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUMsZUFBZSxDQUFDLGFBQWEsQ0FBQyxDQUFDLENBQUM7WUFDM0UsV0FBVyxHQUFHLEtBQUssQ0FBQyxJQUFJLENBQUMsSUFBSSxHQUFHLENBQUMsV0FBVyxDQUFDLENBQUMsQ0FBQztZQUMvQyxhQUFhO1lBQ2IsT0FBTyxDQUFDLElBQUksQ0FBQyx1Q0FBdUMsQ0FBQyxDQUFDO1FBQzFELENBQUM7UUFDRCxPQUFPLFdBQVcsQ0FBQyxJQUFJLEVBQUUsQ0FBQztJQUM5QixDQUFDO0lBRU0sa0JBQWtCO1FBQ3JCLE1BQU0sVUFBVSxHQUFHLElBQUksR0FBRyxFQUFFLENBQUM7UUFDN0IsTUFBTSxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsT0FBTyxFQUFFLEVBQUU7WUFDakQsTUFBTSxFQUFFLFNBQVMsRUFBRSxHQUFHLE9BQU8sQ0FBQztZQUM5QixTQUFTLElBQUksVUFBVSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUMzQyxDQUFDLENBQUMsQ0FBQztRQUVILGNBQWM7UUFDZCxNQUFNLFVBQVUsR0FBRyxJQUFBLGNBQUcsRUFBQyxVQUFVLENBQUMsQ0FBQztRQUNuQyxNQUFNLGFBQWEsR0FBRyxVQUFVLENBQUMsZUFBZSxDQUFDLGFBQWEsQ0FBQztRQUMvRCxJQUFJLE1BQU0sQ0FBQyxJQUFJLENBQUMsYUFBYSxDQUFDLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDcEMsS0FBSyxNQUFNLFFBQVEsSUFBSSxhQUFhLEVBQUUsQ0FBQztnQkFDbkMsSUFBSSxRQUFRLEtBQUssR0FBRyxFQUFFLENBQUM7b0JBQ25CLFNBQVM7Z0JBQ2IsQ0FBQztnQkFDRCxNQUFNLEVBQUUsU0FBUyxFQUFFLEdBQUcsYUFBYSxDQUFDLFFBQVEsQ0FBUSxDQUFDO2dCQUNyRCxTQUFTLElBQUksVUFBVSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztnQkFDdkMsT0FBTyxDQUFDLElBQUksQ0FBQyxlQUFlLFFBQVEsMkJBQTJCLENBQUMsQ0FBQztZQUNyRSxDQUFDO1lBQ0QsYUFBYTtRQUNqQixDQUFDO1FBRUQsT0FBTyxLQUFLLENBQUMsSUFBSSxDQUFDLFVBQVUsQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDO0lBQ3pDLENBQUM7SUFFRDs7T0FFRztJQUNJLEtBQUssQ0FBQyxxQkFBcUIsQ0FBQyxPQUFlLEVBQUUsR0FBVyxFQUFFLEtBQVU7UUFDdkUsZ0JBQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLGNBQWMsRUFBRSxHQUFHLE9BQU8sSUFBSSxHQUFHLEVBQUUsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUM1RCxJQUFJLENBQUMsK0JBQStCLENBQUMsT0FBTyxFQUFFLEdBQUcsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUMxRCxNQUFNLGVBQWUsR0FBRztZQUNwQixHQUFHLENBQUMsSUFBSSxDQUFDLGdCQUFnQixDQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUN6QyxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsT0FBTyxDQUFDO1NBQ2xDLENBQUM7UUFDRixJQUFBLDZCQUFrQixFQUFDLE9BQU8sRUFBRSxlQUFlLENBQUMsQ0FBQztRQUU3QyxNQUFNLGVBQWUsR0FBRyxJQUFBLFdBQUksRUFBQyxzQkFBVyxDQUFDLElBQUksQ0FBQyxJQUFJLEVBQUUsVUFBVSxFQUFFLG1CQUFtQixDQUFDLENBQUM7UUFDckYsTUFBTSxJQUFBLHFCQUFVLEVBQUMsZUFBZSxFQUFFLElBQUksQ0FBQyxjQUFjLENBQUMsQ0FBQztJQUMzRCxDQUFDO0lBRUQ7Ozs7O09BS0c7SUFDSywrQkFBK0IsQ0FBQyxPQUFlLEVBQUUsR0FBVyxFQUFFLEtBQVU7UUFDNUUsTUFBTSxZQUFZLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxPQUFPLENBQUMsQ0FBQztRQUNoRCxjQUFjO1FBQ2QsSUFBSSxZQUFZLElBQUksWUFBWSxDQUFDLGNBQWMsSUFBSSxZQUFZLENBQUMsY0FBYyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQzFGLFlBQVksQ0FBQyxjQUFjLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLE9BQU8sR0FBRyxLQUFLLENBQUM7UUFDN0QsQ0FBQztJQUNMLENBQUM7Q0FFSjtBQUVELE1BQU0sbUJBQW1CLEdBQUcsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO0FBRXRELGtCQUFlLG1CQUFtQixDQUFDO0FBQ25DLFNBQVMsWUFBWSxDQUFDLElBQXFCLEVBQUUsT0FBZSxFQUFFLFVBQW9CO0lBQzlFLGlCQUFpQjtJQUNqQixNQUFNLEdBQUcsR0FBRztRQUNSLE9BQU87UUFDUCxHQUFHLElBQUk7S0FDVixDQUFDO0lBQ0YsSUFBSSxHQUFHLENBQUMsT0FBTyxFQUFFLENBQUM7UUFDZCxHQUFHLENBQUMsT0FBTyxHQUFHLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsT0FBTyxFQUFFLEVBQUUsQ0FBQyxZQUFZLENBQUMsT0FBTyxFQUFFLE9BQU8sRUFBRSxVQUFVLENBQUMsQ0FBQyxDQUFDO0lBQzNGLENBQUM7SUFDRCxJQUFJLEdBQUcsQ0FBQyxRQUFRLElBQUksQ0FBQyxHQUFHLENBQUMsWUFBWSxFQUFFLENBQUM7UUFDcEMsR0FBRyxDQUFDLFlBQVksR0FBRyxJQUFBLGVBQVEsRUFBQyxHQUFHLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDMUMsSUFBSSxDQUFDLElBQUEsY0FBTyxFQUFDLEdBQUcsQ0FBQyxZQUFZLENBQUMsRUFBRSxDQUFDO1lBQzdCLGtDQUFrQztZQUNsQyxHQUFHLENBQUMsWUFBWSxJQUFJLFVBQVUsQ0FBQyxDQUFDLENBQUMsQ0FBQztRQUN0QyxDQUFDO0lBQ0wsQ0FBQztJQUNELE9BQU8sR0FBRyxDQUFDO0FBQ2YsQ0FBQztBQUVELEtBQUssVUFBVSxrQkFBa0IsQ0FBQyxXQUFtQjtJQUNqRCxJQUFJLENBQUM7UUFDRCxJQUFJLElBQUEscUJBQVUsRUFBQyxXQUFXLENBQUMsRUFBRSxDQUFDO1lBQzFCLE9BQU8sQ0FBQyxNQUFNLElBQUEsbUJBQUUsRUFBQyxDQUFDLE1BQU0sRUFBRSxTQUFTLENBQUMsRUFBRTtnQkFDbEMsU0FBUyxFQUFFLElBQUk7Z0JBQ2YsR0FBRyxFQUFFLFdBQVc7YUFDbkIsQ0FBQyxDQUFDLENBQUM7UUFDUixDQUFDO0lBQ0wsQ0FBQztJQUFDLE9BQU8sS0FBSyxFQUFFLENBQUM7UUFDYixPQUFPLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQ3hCLENBQUM7SUFDRCxPQUFPLEVBQUUsQ0FBQztBQUNkLENBQUM7QUFFRCxTQUFTLGtCQUFrQixDQUFDLFFBQWdCO0lBQ3hDLE9BQU8sSUFBQSxXQUFJLEVBQUMsbUJBQW1CLENBQUMsa0JBQWtCLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFDbEUsQ0FBQztBQUVELE1BQU0sT0FBTyxHQUFHO0lBQ1osS0FBSyxFQUFFLEdBQUc7SUFDVixLQUFLLEVBQUUsRUFBRTtJQUNULE1BQU0sRUFBRSxHQUFHO0NBQ2QsQ0FBQztBQUVGLEtBQUssVUFBVSxlQUFlLENBQUMsR0FBVyxFQUFFLElBQVksRUFBRSxJQUE0QjtJQUNsRixJQUFJLElBQUksS0FBSyxRQUFRLEVBQUUsQ0FBQztRQUNwQixPQUFPLEdBQUcsQ0FBQztJQUNmLENBQUM7SUFDRCxJQUFJLE9BQU8sSUFBSSxLQUFLLFFBQVEsRUFBRSxDQUFDO1FBQzNCLElBQUksR0FBRyxPQUFPLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO0lBQy9CLENBQUM7SUFDRCxNQUFNLElBQUEsb0JBQVMsRUFBQyxJQUFBLGNBQU8sRUFBQyxJQUFJLENBQUMsQ0FBQyxDQUFDO0lBQy9CLE1BQU0sR0FBRyxHQUFHLElBQUEsZUFBSyxFQUFDLEdBQUcsQ0FBQyxDQUFDO0lBQ3ZCLE1BQU0sS0FBSyxHQUFHLENBQUMsTUFBTSxHQUFHLENBQUMsUUFBUSxFQUFFLENBQUMsQ0FBQyxLQUFLLENBQUM7SUFDM0Msc0JBQXNCO0lBQ3RCLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxJQUFJLEVBQUUsQ0FBQztRQUN6QixNQUFNLElBQUEsbUJBQVEsRUFBQyxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDMUIsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUNELE1BQU0sR0FBRyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDcEMsT0FBTyxJQUFJLENBQUM7QUFDaEIsQ0FBQztBQUVELEtBQUssVUFBVSxnQkFBZ0IsQ0FBQyxLQUF3QixFQUFFLE9BQTJCO0lBQ2pGLElBQUksQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUM7UUFDeEIsS0FBSyxHQUFHLENBQUMsS0FBSyxDQUFDLENBQUM7SUFDcEIsQ0FBQztJQUNELEtBQUssTUFBTSxJQUFJLElBQUksS0FBSyxFQUFFLENBQUM7UUFDdkIsd0JBQXdCO1FBQ3hCLElBQUksQ0FBQyxJQUFBLHFCQUFVLEVBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztZQUNwQixNQUFNLElBQUksS0FBSyxDQUFDLEdBQUcsY0FBSSxDQUFDLENBQUMsQ0FBQywrQkFBK0IsRUFBRTtnQkFDdkQsTUFBTSxFQUFFLElBQUk7YUFDZixDQUFDLEVBQUUsQ0FBQyxDQUFDO1FBQ1YsQ0FBQztRQUVELG1CQUFtQjtRQUNuQixJQUFJLE9BQU8sQ0FBQyxRQUFRLElBQUksT0FBTyxDQUFDLElBQUksRUFBRSxDQUFDO1lBQ25DLE1BQU0sSUFBSSxHQUFRO2dCQUNkLFFBQVEsRUFBRSxPQUFPLENBQUMsUUFBUSxJQUFJLEVBQUU7YUFDbkMsQ0FBQztZQUNGLElBQUksT0FBTyxDQUFDLElBQUksRUFBRSxDQUFDO2dCQUNmLElBQUksQ0FBQyxJQUFJLEdBQUcsT0FBTyxDQUFDLElBQUksQ0FBQztZQUM3QixDQUFDO1lBQ0QsTUFBTSxJQUFBLHFCQUFVLEVBQUMsSUFBQSxXQUFJLEVBQUMsSUFBSSxHQUFHLE9BQU8sQ0FBQyxFQUFFLElBQUksRUFBRTtnQkFDekMsTUFBTSxFQUFFLENBQUM7YUFDWixDQUFDLENBQUM7UUFDUCxDQUFDO0lBQ0wsQ0FBQztBQUNMLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBJbXBvcnRlciBhcyBBc3NldERCSW1wb3J0ZXIsIEFzc2V0LCBzZXREZWZhdWx0VXNlckRhdGEsIGdldCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYic7XG5pbXBvcnQgeyBjb3B5LCBjb3B5RmlsZSwgZW5zdXJlRGlyLCBleGlzdHNTeW5jLCBvdXRwdXRGaWxlLCBvdXRwdXRGaWxlU3luYywgb3V0cHV0SlNPTiwgb3V0cHV0SlNPTlN5bmMsIHJlYWRKU09OU3luYyB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGJhc2VuYW1lLCBkaXJuYW1lLCBleHRuYW1lLCBpc0Fic29sdXRlLCBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyB1cmwycGF0aCB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCBsb2Rhc2gsIHsgZXh0ZW5kIH0gZnJvbSAnbG9kYXNoJztcbmltcG9ydCBmZyBmcm9tICdmYXN0LWdsb2InO1xuaW1wb3J0IFNoYXJwIGZyb20gJ3NoYXJwJztcbmltcG9ydCBVdGlscyBmcm9tICcuLi8uLi9iYXNlL3V0aWxzJztcbmltcG9ydCBpMThuIGZyb20gJy4uLy4uL2Jhc2UvaTE4bic7XG5pbXBvcnQgeyBBc3NldE9wZXJhdGlvbk9wdGlvbiwgSUFzc2V0LCBJRXhwb3J0RGF0YSwgSVN1cHBvcnRDcmVhdGVDQ1R5cGUsIElTdXBwb3J0Q3JlYXRlVHlwZSB9IGZyb20gJy4uL0B0eXBlcy9wcm90ZWN0ZWQvYXNzZXQnO1xuaW1wb3J0IHsgSUNPTkNvbmZpZywgQXNzZXRIYW5kbGVyLCBDdXN0b21IYW5kbGVyLCBDdXN0b21Bc3NldEhhbmRsZXIsIElDcmVhdGVNZW51SW5mbywgQ3JlYXRlQXNzZXRPcHRpb25zLCBUaHVtYm5haWxTaXplLCBUaHVtYm5haWxJbmZvLCBJRXhwb3J0T3B0aW9ucywgSUFzc2V0Q29uZmlnLCBJbXBvcnRlckhvb2sgfSBmcm9tICcuLi9AdHlwZXMvcHJvdGVjdGVkL2Fzc2V0LWhhbmRsZXInO1xuaW1wb3J0IHsgQXNzZXRIYW5kbGVySW5mbyB9IGZyb20gJy4uL2Fzc2V0LWhhbmRsZXIvY29uZmlnJztcbmltcG9ydCBhc3NldENvbmZpZyBmcm9tICcuLi9hc3NldC1jb25maWcnO1xuXG5pbnRlcmZhY2UgSGFuZGxlckluZm8gZXh0ZW5kcyBBc3NldEhhbmRsZXJJbmZvIHtcbiAgICBwa2dOYW1lOiBzdHJpbmc7XG4gICAgaW50ZXJuYWw6IGJvb2xlYW47XG59XG5cbmNvbnN0IGRhdGFiYXNlSWNvbkNvbmZpZzogSUNPTkNvbmZpZyA9IHtcbiAgICB0eXBlOiAnaWNvbicsXG4gICAgdmFsdWU6ICdkYXRhYmFzZScsXG4gICAgdGh1bWJuYWlsOiBmYWxzZSxcbn07XG5cbmV4cG9ydCBjbGFzcyBDdXN0b21JbXBvcnRlciBleHRlbmRzIEFzc2V0REJJbXBvcnRlciB7XG4gICAgY29uc3RydWN0b3IoZXh0ZW5zaW9uczogc3RyaW5nW10sIGFzc2V0SGFuZGxlcjogQXNzZXRIYW5kbGVyKSB7XG4gICAgICAgIHN1cGVyKCk7XG4gICAgICAgIGNvbnN0IHsgbWlncmF0aW9ucywgbWlncmF0aW9uSG9vaywgdmVyc2lvbiwgdmVyc2lvbkNvZGUsIGZvcmNlLCBpbXBvcnQ6IEltcG9ydEFzc2V0IH0gPSBhc3NldEhhbmRsZXIuaW1wb3J0ZXIgYXMgQXNzZXREQkltcG9ydGVyO1xuXG4gICAgICAgIGlmICghSW1wb3J0QXNzZXQpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgQ2FuIG5vdCBmaW5kIGltcG9ydCBmdW5jdGlvbiBpbiBhc3NldEhhbmRsZXIoJHthc3NldEhhbmRsZXIubmFtZX0pYCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgeyB2YWxpZGF0ZSwgbmFtZSB9ID0gYXNzZXRIYW5kbGVyO1xuICAgICAgICB0aGlzLl9uYW1lID0gbmFtZTtcbiAgICAgICAgdGhpcy5fdmVyc2lvbiA9IHZlcnNpb24gfHwgJzAuMC4wJztcbiAgICAgICAgdGhpcy5fdmVyc2lvbkNvZGUgPSB2ZXJzaW9uQ29kZSB8fCAxO1xuICAgICAgICBtaWdyYXRpb25zICYmICh0aGlzLl9taWdyYXRpb25zID0gbWlncmF0aW9ucyk7XG4gICAgICAgIG1pZ3JhdGlvbkhvb2sgJiYgKHRoaXMuX21pZ3JhdGlvbkhvb2sgPSBtaWdyYXRpb25Ib29rKTtcbiAgICAgICAgdmFsaWRhdGUgJiYgKHRoaXMudmFsaWRhdGUgPSB2YWxpZGF0ZSk7XG4gICAgICAgIGZvcmNlICYmICh0aGlzLmZvcmNlID0gZm9yY2UpO1xuICAgICAgICAvLyBUT0RPIOiwg+aVtOWRveWQjVxuICAgICAgICB0aGlzLmV4dG5hbWVzID0gZXh0ZW5zaW9ucztcblxuICAgICAgICB0aGlzLmltcG9ydCA9IGFzeW5jIChhc3NldDogSUFzc2V0KSA9PiB7XG4gICAgICAgICAgICBhd2FpdCBhc3NldEhhbmRsZXJNYW5hZ2VyLnJ1bkltcG9ydGVySG9vayhhc3NldCwgJ2JlZm9yZScpO1xuICAgICAgICAgICAgY29uc3QgcmVzID0gYXdhaXQgSW1wb3J0QXNzZXQuY2FsbChhc3NldEhhbmRsZXIsIGFzc2V0KTtcbiAgICAgICAgICAgIGF3YWl0IGFzc2V0SGFuZGxlck1hbmFnZXIucnVuSW1wb3J0ZXJIb29rKGFzc2V0LCAnYWZ0ZXInKTtcbiAgICAgICAgICAgIHJldHVybiByZXM7XG4gICAgICAgIH07XG4gICAgfVxufVxuXG5jbGFzcyBBc3NldEhhbmRsZXJNYW5hZ2VyIHtcbiAgICBzdGF0aWMgY3JlYXRlVGVtcGxhdGVSb290OiBzdHJpbmc7XG4gICAgbmFtZTJoYW5kbGVyOiBSZWNvcmQ8c3RyaW5nLCBBc3NldEhhbmRsZXI+ID0ge307XG4gICAgdHlwZTJoYW5kbGVyOiBSZWNvcmQ8c3RyaW5nLCBBc3NldEhhbmRsZXJbXT4gPSB7fTtcbiAgICBuYW1lMmltcG9ydGVyOiBSZWNvcmQ8c3RyaW5nLCBDdXN0b21JbXBvcnRlcj4gPSB7fTtcbiAgICAvLyDnvJPlrZjlt7Lnu4/mn6Xmib7liLDnmoTlpITnkIblmahcbiAgICAvLyBUT0RPIOS4jiBpbXBvcnRlcjJjdXN0b20g5pW05ZCIXG4gICAgaW1wb3J0ZXIyT3BlcmF0ZVJlY29yZDogeyBbaW1wb3J0ZXI6IHN0cmluZ106IHsgW29wZXJhdGU6IHN0cmluZ106IEFzc2V0SGFuZGxlciB8IEN1c3RvbUhhbmRsZXIgfSB9ID0ge307XG4gICAgLy8gW2ltcG9ydGVyIOaHkuWKoOi9vV0gMS8zXG4gICAgZXh0bmFtZTJyZWdpc3RlckluZm86IFJlY29yZDxzdHJpbmcsIEhhbmRsZXJJbmZvW10+ID0ge307XG4gICAgbmFtZTJyZWdpc3RlckluZm86IFJlY29yZDxzdHJpbmcsIEhhbmRsZXJJbmZvPiA9IHt9O1xuXG4gICAgLy8g5omp5bGV6LWE5rqQ5aSE55CGXG4gICAgbmFtZTJjdXN0b206IFJlY29yZDxzdHJpbmcsIEN1c3RvbUhhbmRsZXI+ID0ge307XG4gICAgaW1wb3J0ZXIyY3VzdG9tOiBSZWNvcmQ8c3RyaW5nLCBDdXN0b21IYW5kbGVyW10+ID0ge307XG5cbiAgICBfaWNvbkNvbmZpZ01hcDogUmVjb3JkPHN0cmluZywgSUNPTkNvbmZpZz4gfCBudWxsID0gbnVsbDtcblxuICAgIC8vIOeUqOaIt+mFjee9rumHjOeahCB1c2VyRGF0YSDnvJPlrZhcbiAgICBfdXNlckRhdGFDYWNoZTogUmVjb3JkPHN0cmluZywgYW55PiA9IHt9O1xuICAgIC8vIOWvvOWFpeWZqOmHjOazqOWGjOeahOm7mOiupCB1c2VyRGF0YSDlgLzvvIwg5rOo5YaM5ZCO5LiN5Y+v5L+u5pS5XG4gICAgX2RlZmF1bHRVc2VyRGF0YTogUmVjb3JkPHN0cmluZywgYW55PiA9IHt9O1xuICAgIGNsZWFyKCkge1xuICAgICAgICB0aGlzLm5hbWUyaGFuZGxlciA9IHt9O1xuICAgICAgICB0aGlzLmV4dG5hbWUycmVnaXN0ZXJJbmZvID0ge307XG4gICAgICAgIHRoaXMubmFtZTJyZWdpc3RlckluZm8gPSB7fTtcbiAgICAgICAgdGhpcy5uYW1lMmN1c3RvbSA9IHt9O1xuICAgICAgICB0aGlzLmltcG9ydGVyMk9wZXJhdGVSZWNvcmQgPSB7fTtcbiAgICAgICAgdGhpcy5pbXBvcnRlcjJjdXN0b20gPSB7fTtcbiAgICAgICAgdGhpcy5faWNvbkNvbmZpZ01hcCA9IG51bGw7XG4gICAgfVxuXG4gICAgYXN5bmMgaW5pdCgpIHtcbiAgICAgICAgY29uc3QgeyBhc3NldEhhbmRsZXJJbmZvcyB9ID0gYXdhaXQgaW1wb3J0KCcuLi8uLi9hc3NldHMvYXNzZXQtaGFuZGxlci9jb25maWcnKTtcbiAgICAgICAgdGhpcy5yZWdpc3RlcignY29jb3MtY2xpJywgYXNzZXRIYW5kbGVySW5mb3MsIHRydWUpO1xuICAgICAgICBBc3NldEhhbmRsZXJNYW5hZ2VyLmNyZWF0ZVRlbXBsYXRlUm9vdCA9IGF3YWl0IGFzc2V0Q29uZmlnLmdldFByb2plY3QoJ2NyZWF0ZVRlbXBsYXRlUm9vdCcpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa/gOa0u+WJqeS9meacquazqOWGjOWujOaIkOeahOi1hOa6kOWkhOeQhuWZqFxuICAgICAqL1xuICAgIGFzeW5jIGFjdGl2YXRlUmVnaXN0ZXJBbGwoKSB7XG4gICAgICAgIGF3YWl0IFByb21pc2UuYWxsKE9iamVjdC52YWx1ZXModGhpcy5uYW1lMnJlZ2lzdGVySW5mbykubWFwKChpbmZvKSA9PiB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBsYXp5IHJlZ2lzdGVyIGFzc2V0IGhhbmRsZXIgJHtpbmZvLm5hbWV9YCk7XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5hY3RpdmF0ZVJlZ2lzdGVyKGluZm8pO1xuICAgICAgICB9KSk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhc3luYyBhY3RpdmF0ZVJlZ2lzdGVyKHJlZ2lzdGVySW5mb3M6IEhhbmRsZXJJbmZvKSB7XG4gICAgICAgIGNvbnN0IHsgcGtnTmFtZSwgbmFtZSwgZXh0ZW5zaW9ucywgaW50ZXJuYWwgfSA9IHJlZ2lzdGVySW5mb3M7XG4gICAgICAgIGlmICh0aGlzLm5hbWUyaW1wb3J0ZXJbbmFtZV0pIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLm5hbWUyaW1wb3J0ZXJbbmFtZV07XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGFzc2V0SGFuZGxlcjogQXNzZXRIYW5kbGVyID0gYXdhaXQgcmVnaXN0ZXJJbmZvcy5sb2FkKCk7XG4gICAgICAgICAgICBpZiAoYXNzZXRIYW5kbGVyKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5uYW1lMmhhbmRsZXJbbmFtZV0gPSBPYmplY3QuYXNzaWduKGFzc2V0SGFuZGxlciwge1xuICAgICAgICAgICAgICAgICAgICBmcm9tOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBwa2dOYW1lLFxuICAgICAgICAgICAgICAgICAgICAgICAgaW50ZXJuYWwsXG4gICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgY29uc3QgZXh0ZW5kc0hhbmRsZXJOYW1lID0gKGFzc2V0SGFuZGxlciBhcyBDdXN0b21Bc3NldEhhbmRsZXIpLmV4dGVuZHM7XG4gICAgICAgICAgICAgICAgaWYgKGV4dGVuZHNIYW5kbGVyTmFtZSkge1xuICAgICAgICAgICAgICAgICAgICBpZiAoIXRoaXMubmFtZTJoYW5kbGVyW2V4dGVuZHNIYW5kbGVyTmFtZV0pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYENhbiBub3QgZmluZCBleHRlbmQgYXNzZXQtaGFuZGxlciAke2V4dGVuZHNIYW5kbGVyTmFtZX1gKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmICh0aGlzLm5hbWUyaGFuZGxlcltuYW1lXS5hc3NldFR5cGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCB0eXBlID0gdGhpcy5uYW1lMmhhbmRsZXJbbmFtZV0uYXNzZXRUeXBlITtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB0aGlzLnR5cGUyaGFuZGxlclt0eXBlXSA9ICh0aGlzLnR5cGUyaGFuZGxlclt0eXBlXSB8fCBbXSkuY29uY2F0KFt0aGlzLm5hbWUyaGFuZGxlcltuYW1lXV0pO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgdGhpcy5uYW1lMmhhbmRsZXJbbmFtZV0gPSBPYmplY3QuYXNzaWduKHt9LCB0aGlzLm5hbWUyaGFuZGxlcltleHRlbmRzSGFuZGxlck5hbWVdLCB0aGlzLm5hbWUyaGFuZGxlcltuYW1lXSk7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMubmFtZTJoYW5kbGVyW25hbWVdLmltcG9ydGVyID0gT2JqZWN0LmFzc2lnbih7fSwgdGhpcy5uYW1lMmhhbmRsZXJbZXh0ZW5kc0hhbmRsZXJOYW1lXS5pbXBvcnRlciwgdGhpcy5uYW1lMmhhbmRsZXJbbmFtZV0uaW1wb3J0ZXIpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAodGhpcy5uYW1lMmhhbmRsZXJbbmFtZV0uYXNzZXRUeXBlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHR5cGUgPSB0aGlzLm5hbWUyaGFuZGxlcltuYW1lXS5hc3NldFR5cGUhO1xuICAgICAgICAgICAgICAgICAgICB0aGlzLnR5cGUyaGFuZGxlclt0eXBlXSA9ICh0aGlzLnR5cGUyaGFuZGxlclt0eXBlXSB8fCBbXSkuY29uY2F0KFt0aGlzLm5hbWUyaGFuZGxlcltuYW1lXV0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAvLyDmlLbpm4bpu5jorqTphY3nva7vvIzms6jlhozliLDlr7zlhaXns7vnu5/lhoVcbiAgICAgICAgICAgICAgICBpZiAoYXNzZXRIYW5kbGVyLnVzZXJEYXRhQ29uZmlnKSB7XG4gICAgICAgICAgICAgICAgICAgIGZvciAoY29uc3Qga2V5IGluIGFzc2V0SGFuZGxlci51c2VyRGF0YUNvbmZpZy5kZWZhdWx0KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5fdXNlckRhdGFDYWNoZVtuYW1lXSAmJiB0aGlzLl91c2VyRGF0YUNhY2hlW25hbWVdW2tleV0pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBhc3NldEhhbmRsZXIudXNlckRhdGFDb25maWcuZGVmYXVsdFtrZXldLmRlZmF1bHQgPSB0aGlzLl91c2VyRGF0YUNhY2hlW25hbWVdW2tleV07XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoW3VuZGVmaW5lZCwgbnVsbF0uaW5jbHVkZXMoYXNzZXRIYW5kbGVyLnVzZXJEYXRhQ29uZmlnLmRlZmF1bHRba2V5XS5kZWZhdWx0KSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgbG9kYXNoLnNldCh0aGlzLl9kZWZhdWx0VXNlckRhdGEsIGAke25hbWV9LiR7a2V5fWAsIGFzc2V0SGFuZGxlci51c2VyRGF0YUNvbmZpZy5kZWZhdWx0W2tleV0uZGVmYXVsdCk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29tYmluZVVzZXJEYXRhID0ge1xuICAgICAgICAgICAgICAgICAgICAgICAgLi4uKHRoaXMuX2RlZmF1bHRVc2VyRGF0YVtuYW1lXSB8fCB7fSksXG4gICAgICAgICAgICAgICAgICAgICAgICAuLi4odGhpcy5fdXNlckRhdGFDYWNoZVtuYW1lXSB8fCB7fSksXG4gICAgICAgICAgICAgICAgICAgIH07XG5cbiAgICAgICAgICAgICAgICAgICAgT2JqZWN0LmtleXMoY29tYmluZVVzZXJEYXRhKS5sZW5ndGggJiYgc2V0RGVmYXVsdFVzZXJEYXRhKG5hbWUsIGNvbWJpbmVVc2VyRGF0YSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLm5hbWUyaW1wb3J0ZXJbbmFtZV0gPSBuZXcgQ3VzdG9tSW1wb3J0ZXIoZXh0ZW5zaW9ucywgdGhpcy5uYW1lMmhhbmRsZXJbbmFtZV0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgZGVsZXRlIHRoaXMubmFtZTJyZWdpc3RlckluZm9bbmFtZV07XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYHJlZ2lzdGVyIGFzc2V0LWhhbmRsZXIgJHtuYW1lfSBmYWlsZWQhYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgcmVnaXN0ZXIocGtnTmFtZTogc3RyaW5nLCBhc3NldEhhbmRsZXJJbmZvczogQXNzZXRIYW5kbGVySW5mb1tdLCBpbnRlcm5hbDogYm9vbGVhbikge1xuICAgICAgICBhc3NldEhhbmRsZXJJbmZvcy5mb3JFYWNoKChpbmZvKSA9PiB7XG4gICAgICAgICAgICAvLyDmnKrkvKDpgJIgZXh0bmFtZSDnmoTop4bkuLrlrZDotYTmupDlr7zlhaXlmajvvIxleHRuYW1lID0gJy0nXG4gICAgICAgICAgICBjb25zdCBleHRlbnNpb25zID0gaW5mby5leHRlbnNpb25zICYmIGluZm8uZXh0ZW5zaW9ucy5sZW5ndGggPyBpbmZvLmV4dGVuc2lvbnMgOiBbJy0nXTtcbiAgICAgICAgICAgIHRoaXMubmFtZTJyZWdpc3RlckluZm9baW5mby5uYW1lXSA9IHtcbiAgICAgICAgICAgICAgICAuLi5pbmZvLFxuICAgICAgICAgICAgICAgIHBrZ05hbWUsXG4gICAgICAgICAgICAgICAgZXh0ZW5zaW9ucyxcbiAgICAgICAgICAgICAgICBpbnRlcm5hbCxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBleHRlbnNpb25zLmZvckVhY2goKGV4dG5hbWUpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLmV4dG5hbWUycmVnaXN0ZXJJbmZvW2V4dG5hbWVdID0gdGhpcy5leHRuYW1lMnJlZ2lzdGVySW5mb1tleHRuYW1lXSB8fCBbXTtcbiAgICAgICAgICAgICAgICB0aGlzLmV4dG5hbWUycmVnaXN0ZXJJbmZvW2V4dG5hbWVdLnB1c2godGhpcy5uYW1lMnJlZ2lzdGVySW5mb1tpbmZvLm5hbWVdKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICB1bnJlZ2lzdGVyKHBrZ05hbWU6IHN0cmluZywgYXNzZXRIYW5kbGVySW5mb3M6IEFzc2V0SGFuZGxlckluZm9bXSkge1xuICAgICAgICBhc3NldEhhbmRsZXJJbmZvcy5mb3JFYWNoKChpbmZvKSA9PiB7XG4gICAgICAgICAgICBkZWxldGUgdGhpcy5uYW1lMnJlZ2lzdGVySW5mb1tpbmZvLm5hbWVdO1xuICAgICAgICAgICAgaW5mby5leHRlbnNpb25zLmZvckVhY2goKGV4dG5hbWUpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoIXRoaXMuZXh0bmFtZTJyZWdpc3RlckluZm9bZXh0bmFtZV0pIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB0aGlzLmV4dG5hbWUycmVnaXN0ZXJJbmZvW2V4dG5hbWVdID0gdGhpcy5leHRuYW1lMnJlZ2lzdGVySW5mb1tleHRuYW1lXS5maWx0ZXIoKGluZm8pID0+IGluZm8ucGtnTmFtZSA9PT0gcGtnTmFtZSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHRoaXMuZXh0bmFtZTJyZWdpc3RlckluZm9bJy0nXSA9IHRoaXMuZXh0bmFtZTJyZWdpc3RlckluZm9bJy0nXS5maWx0ZXIoKGluZm8pID0+IGluZm8ucGtnTmFtZSA9PT0gcGtnTmFtZSk7XG5cbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgYXN5bmMgZmluZEltcG9ydGVyKGFzc2V0OiBJQXNzZXQsIHdpdGhvdXREZWZhdWx0SW1wb3J0ZXI/OiBib29sZWFuKTogUHJvbWlzZTxBc3NldERCSW1wb3J0ZXIgfCBudWxsPiB7XG4gICAgICAgIGxldCBleHRuYW1lID0gJyc7XG4gICAgICAgIGlmIChhc3NldCBpbnN0YW5jZW9mIEFzc2V0ICYmIGFzc2V0LmV4dG5hbWUpIHtcbiAgICAgICAgICAgIGV4dG5hbWUgPSBhc3NldC5leHRuYW1lO1xuICAgICAgICB9XG4gICAgICAgIC8vIOWwneivleS9v+eUqOagh+iusOeahOWvvOWFpeWZqCwgKiDnmoTlr7zlhaXlmajmmK/mr4/mrKHmib7kuI3liLDlkIjpgILlr7zlhaXlmajml7bmiY3kvJrotbDnmoTvvIzlho3mrKHov5vlhaXml7bopoHph43mlrDotbDmtYHnqIvmn6Xmib7lr7zlhaXlmahcbiAgICAgICAgaWYgKGFzc2V0Lm1ldGEuaW1wb3J0ZXIgJiYgYXNzZXQubWV0YS5pbXBvcnRlciAhPT0gJyonKSB7XG4gICAgICAgICAgICBsZXQgaW1wb3J0ZXI6IEFzc2V0REJJbXBvcnRlciB8IG51bGwgPSB0aGlzLm5hbWUyaW1wb3J0ZXJbYXNzZXQubWV0YS5pbXBvcnRlcl07XG4gICAgICAgICAgICBpZiAoaW1wb3J0ZXIpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gaW1wb3J0ZXI7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCByZWdpc3RlckluZm8gPSB0aGlzLm5hbWUycmVnaXN0ZXJJbmZvW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdO1xuICAgICAgICAgICAgaWYgKHJlZ2lzdGVySW5mbykge1xuICAgICAgICAgICAgICAgIGltcG9ydGVyID0gYXdhaXQgdGhpcy5hY3RpdmF0ZVJlZ2lzdGVyKHJlZ2lzdGVySW5mbyk7XG4gICAgICAgICAgICAgICAgLy8g5LiO5qCH6K6w5a+85YWl5Zmo5LiA6Ie055qE5LiN6ZyA6KaB6LWw5qOA6aqMXG4gICAgICAgICAgICAgICAgaWYgKGltcG9ydGVyICYmIGltcG9ydGVyLm5hbWUgPT09IGFzc2V0Lm1ldGEuaW1wb3J0ZXIpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGltcG9ydGVyO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIOS4iumdoueahOmAu+i+kei1sOWujOi/mOayoeacieaJvuWIsOWvvOWFpeWZqO+8jOWImeivtOaYjuS7peW+gOagh+iusOeahOWvvOWFpeWZqOW3sue7j+aXoOazleaJvuWIsO+8jOmcgOimgeaKpemUme+8jOS5i+WQjumHjeaWsOWvu+aJvuWQiOmAgueahOWvvOWFpeWZqFxuICAgICAgICAgICAgY29uc29sZS5sb2coYENhbiBub3QgZmluZCB0aGUgaW1wb3J0ZXIgJHthc3NldC5tZXRhLmltcG9ydGVyfSBpbiBlZGl0b3JgKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWwneivlemAmui/h+WQjue8gOaJvuWIsOmAguWQiOi/meS4qui1hOa6kOeahOWvvOWFpeWZqFxuICAgICAgICBjb25zdCByZWdpc3RlckluZm9zID0gdGhpcy5leHRuYW1lMnJlZ2lzdGVySW5mb1tleHRuYW1lXSB8fCBbXTtcbiAgICAgICAgaWYgKHJlZ2lzdGVySW5mb3MubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBpbXBvcnRlciA9IGF3YWl0IHRoaXMuX2ZpbmRJbXBvcnRlckluUmVnaXN0ZXJJbmZvKGFzc2V0LCByZWdpc3RlckluZm9zKTtcbiAgICAgICAgICAgIGlmIChpbXBvcnRlcikge1xuICAgICAgICAgICAgICAgIHJldHVybiBpbXBvcnRlcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh3aXRob3V0RGVmYXVsdEltcG9ydGVyKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOaJvuS4jeWIsOWQiOmAgui1hOa6kOeahOWvvOWFpeWZqO+8jOWwneivleS9v+eUqOmAmui/h+WvvOWFpeWZqFxuICAgICAgICByZXR1cm4gYXdhaXQgdGhpcy5nZXREZWZhdWx0SW1wb3J0ZXIoYXNzZXQpO1xuICAgIH1cblxuICAgIGFzeW5jIGdldERlZmF1bHRJbXBvcnRlcihhc3NldDogSUFzc2V0KSB7XG4gICAgICAgIHJldHVybiAoYXdhaXQgdGhpcy5fZmluZEltcG9ydGVySW5SZWdpc3RlckluZm8oYXNzZXQsIHRoaXMuZXh0bmFtZTJyZWdpc3RlckluZm9bJyonXSB8fCBbXSkgfHwgbnVsbCk7XG4gICAgfVxuXG4gICAgYXN5bmMgX2ZpbmRJbXBvcnRlckluUmVnaXN0ZXJJbmZvKGFzc2V0OiBJQXNzZXQsIHJlZ2lzdGVySW5mb3M6IEhhbmRsZXJJbmZvW10pIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IHJlZ2lzdGVySW5mb3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgICAgIGNvbnN0IHsgbmFtZSB9ID0gcmVnaXN0ZXJJbmZvc1tpXTtcbiAgICAgICAgICAgIC8vIOacieWPr+iDveWcqOesrOS4gOatpeeahOa1geeoi+mHjOW3sue7j+iOt+WPluWIsOe8k+WtmOWcqCBuYW1lMmltcG9ydGVyIOWGheS6hlxuICAgICAgICAgICAgbGV0IGltcG9ydGVyOiBBc3NldERCSW1wb3J0ZXIgfCBudWxsID0gdGhpcy5uYW1lMmltcG9ydGVyW25hbWVdO1xuICAgICAgICAgICAgaWYgKCFpbXBvcnRlcikge1xuICAgICAgICAgICAgICAgIGltcG9ydGVyID0gYXdhaXQgdGhpcy5hY3RpdmF0ZVJlZ2lzdGVyKHJlZ2lzdGVySW5mb3NbaV0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKCFpbXBvcnRlcikge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCB2YWxpZGF0ZSA9IGF3YWl0IGltcG9ydGVyLnZhbGlkYXRlKGFzc2V0KTtcbiAgICAgICAgICAgICAgICBpZiAodmFsaWRhdGUpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGltcG9ydGVyO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKGBJbXBvcnRlcigke25hbWV9KSB2YWxpZGF0ZSBmYWlsZWQ6ICR7YXNzZXQudXVpZH1gKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oZXJyb3IpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgYWRkKGFzc2V0SGFuZGxlcjogQXNzZXRIYW5kbGVyLCBleHRlbnNpb25zOiBzdHJpbmdbXSkge1xuICAgICAgICAvLyDlpoLmnpzlt7Lnu4/lrZjlnKjlkIzlkI3nmoTlr7zlhaXlmajliJnot7Pov4dcbiAgICAgICAgaWYgKFxuICAgICAgICAgICAgYXNzZXRIYW5kbGVyLm5hbWUgIT09ICcqJyAmJlxuICAgICAgICAgICAgdGhpcy5uYW1lMmhhbmRsZXJbYXNzZXRIYW5kbGVyLm5hbWVdICYmXG4gICAgICAgICAgICB0aGlzLm5hbWUyaGFuZGxlclthc3NldEhhbmRsZXIubmFtZV0gIT09IGFzc2V0SGFuZGxlclxuICAgICAgICApIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihgVGhlIEFzc2V0SGFuZGxlclske2Fzc2V0SGFuZGxlci5uYW1lfV0gaXMgYWxyZWFkeSByZWdpc3RlcmVkLmApO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5uYW1lMmhhbmRsZXJbYXNzZXRIYW5kbGVyLm5hbWVdID0gYXNzZXRIYW5kbGVyO1xuXG4gICAgICAgIGNvbnN0IGltcG9ydGVyID0gbmV3IEN1c3RvbUltcG9ydGVyKGV4dGVuc2lvbnMsIGFzc2V0SGFuZGxlcik7XG4gICAgICAgIHRoaXMubmFtZTJpbXBvcnRlclthc3NldEhhbmRsZXIubmFtZV0gPSBpbXBvcnRlcjtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5blkITkuKrotYTmupDnmoTmlrDlu7rliJfooajmlbDmja5cbiAgICAgKi9cbiAgICBhc3luYyBnZXRDcmVhdGVNYXAoKTogUHJvbWlzZTxJQ3JlYXRlTWVudUluZm9bXT4ge1xuICAgICAgICBjb25zdCByZXN1bHQ6IE9taXQ8SUNyZWF0ZU1lbnVJbmZvLCAnY3JlYXRlJz5bXSA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IGltcG9ydGVyIG9mIE9iamVjdC5rZXlzKHRoaXMubmFtZTJoYW5kbGVyKSkge1xuICAgICAgICAgICAgY29uc3QgY3JlYXRlTWVudSA9IGF3YWl0IHRoaXMuZ2V0Q3JlYXRlTWVudUJ5TmFtZShpbXBvcnRlcik7XG4gICAgICAgICAgICByZXN1bHQucHVzaCguLi5jcmVhdGVNZW51KTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOagueaNruWvvOWFpeWZqOWQjeensOiOt+WPlui1hOa6kOaooeadv+S/oeaBr1xuICAgICAqIEBwYXJhbSBpbXBvcnRlciBcbiAgICAgKiBAcmV0dXJucyBcbiAgICAgKi9cbiAgICBhc3luYyBnZXRDcmVhdGVNZW51QnlOYW1lKGltcG9ydGVyOiBzdHJpbmcpOiBQcm9taXNlPElDcmVhdGVNZW51SW5mb1tdPiB7XG4gICAgICAgIGNvbnN0IGhhbmRsZXIgPSB0aGlzLm5hbWUyaGFuZGxlcltpbXBvcnRlcl07XG4gICAgICAgIGlmICghaGFuZGxlciB8fCAhaGFuZGxlci5jcmVhdGVJbmZvIHx8ICFoYW5kbGVyLmNyZWF0ZUluZm8uZ2VuZXJhdGVNZW51SW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHsgZ2VuZXJhdGVNZW51SW5mbywgcHJldmVudERlZmF1bHRUZW1wbGF0ZU1lbnUgfSA9IGhhbmRsZXIuY3JlYXRlSW5mbztcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGRlZmF1bHRNZW51SW5mbyA9IGF3YWl0IGdlbmVyYXRlTWVudUluZm8oKTtcbiAgICAgICAgICAgIGNvbnN0IHRlbXBsYXRlRGlyID0gZ2V0VXNlclRlbXBsYXRlRGlyKGltcG9ydGVyKTtcbiAgICAgICAgICAgIGxldCB0ZW1wbGF0ZXMgPSBwcmV2ZW50RGVmYXVsdFRlbXBsYXRlTWVudSA/IFtdIDogYXdhaXQgcXVlcnlVc2VyVGVtcGxhdGVzKHRlbXBsYXRlRGlyKTtcbiAgICAgICAgICAgIC8vIFRPRE8g57uf5LiA5ZG95ZCN5Li6IGV4dGVuc2lvbnNcbiAgICAgICAgICAgIGNvbnN0IGV4dGVuc2lvbnMgPSB0aGlzLm5hbWUyaW1wb3J0ZXJbaW1wb3J0ZXJdLmV4dG5hbWVzO1xuICAgICAgICAgICAgLy8g5aaC5p6c5a2Y5Zyo5ZCO57yA5YiZ6L+H5ruk5LiN5ZCI5rOV5ZCO57yA55qE5qih5p2/5pWw5o2u77yM5peg5ZCO57yA5L2c5Li65q2j5bi45qih5p2/5aSE55CG77yI5Li76KaB5YW85a655pen54mI5pys5peg5ZCO57yA55qE6LWE5rqQ5qih5p2/5pS+572u5pa55byP77yJXG4gICAgICAgICAgICB0ZW1wbGF0ZXMgPSB0ZW1wbGF0ZXMuZmlsdGVyKChmaWxlKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgZXh0TmFtZSA9IGV4dG5hbWUoZmlsZSk7XG4gICAgICAgICAgICAgICAgaWYgKCFleHROYW1lKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXR1cm4gZXh0ZW5zaW9ucy5pbmNsdWRlcyhleHROYW1lKTtcbiAgICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgICBjb25zdCBjcmVhdGVNZW51OiBJQ3JlYXRlTWVudUluZm9bXSA9IFtdO1xuICAgICAgICAgICAgZGVmYXVsdE1lbnVJbmZvLmZvckVhY2goKGluZm8pID0+IHtcbiAgICAgICAgICAgICAgICAvLyDlrZjlnKjnlKjmiLfmqKHmnb/ml7bmo4Dmn6XmmK/lkKbmnInopobnm5bpu5jorqTmqKHmnb/nmoTmg4XlhrVcbiAgICAgICAgICAgICAgICBpZiAoaW5mby50ZW1wbGF0ZSAmJiB0ZW1wbGF0ZXMubGVuZ3RoKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHVzZXJUZW1wbGF0ZUluZGV4ID0gdGVtcGxhdGVzLmZpbmRJbmRleCgodGVtcGxhdGVQYXRoKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gYmFzZW5hbWUodGVtcGxhdGVQYXRoKSA9PT0gYmFzZW5hbWUoaW5mby50ZW1wbGF0ZSEpO1xuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHVzZXJUZW1wbGF0ZUluZGV4ICE9PSAtMSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaW5mbyA9IEpTT04ucGFyc2UoSlNPTi5zdHJpbmdpZnkoaW5mbykpO1xuICAgICAgICAgICAgICAgICAgICAgICAgaW5mby50ZW1wbGF0ZSA9IHRlbXBsYXRlc1t1c2VyVGVtcGxhdGVJbmRleF07XG4gICAgICAgICAgICAgICAgICAgICAgICB0ZW1wbGF0ZXMuc3BsaWNlKHVzZXJUZW1wbGF0ZUluZGV4LCAxKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjcmVhdGVNZW51LnB1c2gocGF0Y2hIYW5kbGVyKGluZm8sIGltcG9ydGVyLCBleHRlbnNpb25zKSk7XG4gICAgICAgICAgICB9KTtcblxuICAgICAgICAgICAgLy8g5LiO6buY6K6k5qih5p2/6Z2e5ZCM5ZCN55qE5qih5p2/5paH5Lu25Li655So5oi36Ieq5a6a5LmJ5qih5p2/XG4gICAgICAgICAgICBpZiAodGVtcGxhdGVzLmxlbmd0aCAmJiBjcmVhdGVNZW51Lmxlbmd0aCkge1xuICAgICAgICAgICAgICAgIHRlbXBsYXRlcy5mb3JFYWNoKCh0ZW1wbGF0ZVBhdGgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY3JlYXRlTWVudS5wdXNoKHBhdGNoSGFuZGxlcih7XG4gICAgICAgICAgICAgICAgICAgICAgICBsYWJlbDogYmFzZW5hbWUodGVtcGxhdGVQYXRoLCBleHRuYW1lKHRlbXBsYXRlUGF0aCkpLFxuICAgICAgICAgICAgICAgICAgICAgICAgdGVtcGxhdGU6IHRlbXBsYXRlUGF0aCxcbiAgICAgICAgICAgICAgICAgICAgICAgIG5hbWU6IGJhc2VuYW1lKHRlbXBsYXRlUGF0aCwgZXh0bmFtZSh0ZW1wbGF0ZVBhdGgpKSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGZ1bGxGaWxlTmFtZTogYmFzZW5hbWUodGVtcGxhdGVQYXRoLCBleHRuYW1lKHRlbXBsYXRlUGF0aCkpLFxuICAgICAgICAgICAgICAgICAgICB9LCBpbXBvcnRlciwgZXh0ZW5zaW9ucykpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICByZXR1cm4gY3JlYXRlTWVudTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYEdlbmVyYXRlIGNyZWF0ZSBsaXN0IGluIGhhbmRsZXIgJHtpbXBvcnRlcn0gZmFpbGVkYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIFtdO1xuICAgIH1cblxuXG4gICAgLyoqXG4gICAgICog55Sf5oiQ5Yib5bu66LWE5rqQ5qih5p2/XG4gICAgICogQHBhcmFtIGltcG9ydGVyIFxuICAgICAqL1xuICAgIGFzeW5jIGNyZWF0ZUFzc2V0VGVtcGxhdGUoaW1wb3J0ZXI6IHN0cmluZywgdGVtcGxhdGVQYXRoOiBzdHJpbmcsIHRhcmdldDogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIHRlbXBsYXRlUGF0aCA9IGlzQWJzb2x1dGUodGVtcGxhdGVQYXRoKSA/IHRlbXBsYXRlUGF0aCA6IHVybDJwYXRoKHRlbXBsYXRlUGF0aCk7XG4gICAgICAgIGlmICghdGVtcGxhdGVQYXRoIHx8ICFleGlzdHNTeW5jKHRlbXBsYXRlUGF0aCkpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhc3NldFRlbXBsYXRlRGlyID0gZ2V0VXNlclRlbXBsYXRlRGlyKGltcG9ydGVyKTtcbiAgICAgICAgYXdhaXQgZW5zdXJlRGlyKGFzc2V0VGVtcGxhdGVEaXIpO1xuICAgICAgICBhd2FpdCBjb3B5KHRlbXBsYXRlUGF0aCwgdGFyZ2V0KTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgYXN5bmMgcXVlcnlJY29uQ29uZmlnTWFwKCk6IFByb21pc2U8UmVjb3JkPHN0cmluZywgSUNPTkNvbmZpZz4+IHtcbiAgICAgICAgaWYgKHRoaXMuX2ljb25Db25maWdNYXApIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9pY29uQ29uZmlnTWFwO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJlc3VsdDogUmVjb3JkPHN0cmluZywgSUNPTkNvbmZpZz4gPSB7fTtcbiAgICAgICAgZm9yIChjb25zdCBpbXBvcnRlciBvZiBPYmplY3Qua2V5cyh0aGlzLm5hbWUyaGFuZGxlcikpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSB0aGlzLm5hbWUyaGFuZGxlcltpbXBvcnRlcl07XG4gICAgICAgICAgICBpZiAoIWhhbmRsZXIuaWNvbkluZm8pIHtcbiAgICAgICAgICAgICAgICByZXN1bHRbaW1wb3J0ZXJdID0ge1xuICAgICAgICAgICAgICAgICAgICB0eXBlOiAnaWNvbicsXG4gICAgICAgICAgICAgICAgICAgIHZhbHVlOiBpbXBvcnRlcixcbiAgICAgICAgICAgICAgICAgICAgdGh1bWJuYWlsOiBmYWxzZSxcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgeyBkZWZhdWx0OiBkZWZhdWx0Q29uZmlnLCBnZW5lcmF0ZVRodW1ibmFpbCB9ID0gaGFuZGxlci5pY29uSW5mbztcbiAgICAgICAgICAgIHJlc3VsdFtpbXBvcnRlcl0gPSB7XG4gICAgICAgICAgICAgICAgLi4uZGVmYXVsdENvbmZpZyxcbiAgICAgICAgICAgICAgICB0aHVtYm5haWw6ICEhZ2VuZXJhdGVUaHVtYm5haWwsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIC8vIOaJi+WKqOihpeWFhSBkYXRhYmFzZSDnmoTotYTmupDlpITnkIblmahcbiAgICAgICAgcmVzdWx0WydkYXRhYmFzZSddID0gZGF0YWJhc2VJY29uQ29uZmlnO1xuICAgICAgICB0aGlzLl9pY29uQ29uZmlnTWFwID0gcmVzdWx0O1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWIm+W7uui1hOa6kFxuICAgICAqIEBwYXJhbSBvcHRpb25zIFxuICAgICAqIEByZXR1cm5zIOi/lOWbnui1hOa6kOWIm+W7uuWcsOWdgFxuICAgICAqL1xuICAgIGFzeW5jIGNyZWF0ZUFzc2V0KG9wdGlvbnM6IENyZWF0ZUFzc2V0T3B0aW9ucyk6IFByb21pc2U8c3RyaW5nPiB7XG4gICAgICAgIG9wdGlvbnMucmVuYW1lID0gb3B0aW9ucy5yZW5hbWUgPz8gdHJ1ZTtcbiAgICAgICAgaWYgKCFvcHRpb25zLmhhbmRsZXIpIHtcbiAgICAgICAgICAgIGNvbnN0IHJlZ2lzdGVySW5mb3MgPSB0aGlzLmV4dG5hbWUycmVnaXN0ZXJJbmZvW2V4dG5hbWUob3B0aW9ucy50YXJnZXQpXTtcbiAgICAgICAgICAgIG9wdGlvbnMuaGFuZGxlciA9IHJlZ2lzdGVySW5mb3MgJiYgcmVnaXN0ZXJJbmZvcy5sZW5ndGggPyByZWdpc3RlckluZm9zWzBdLm5hbWUgOiB1bmRlZmluZWQ7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAob3B0aW9ucy5oYW5kbGVyKSB7XG4gICAgICAgICAgICBjb25zdCBhc3NldEhhbmRsZXIgPSB0aGlzLm5hbWUyaGFuZGxlcltvcHRpb25zLmhhbmRsZXJdO1xuICAgICAgICAgICAgaWYgKGFzc2V0SGFuZGxlciAmJiBhc3NldEhhbmRsZXIuY3JlYXRlSW5mbyAmJiBhc3NldEhhbmRsZXIuY3JlYXRlSW5mby5jcmVhdGUpIHtcbiAgICAgICAgICAgICAgICAvLyDkvJjlhYjkvb/nlKjoh6rlrprkuYnnmoTliJvlu7rmlrnms5XvvIzoi6XliJvlu7rnu5PmnpzkuI3lrZjlnKjliJnotbDpu5jorqTnmoTliJvlu7rmtYHnqItcbiAgICAgICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBhc3NldEhhbmRsZXIuY3JlYXRlSW5mby5jcmVhdGUob3B0aW9ucyk7XG4gICAgICAgICAgICAgICAgYXdhaXQgYWZ0ZXJDcmVhdGVBc3NldChyZXN1bHQsIG9wdGlvbnMpO1xuICAgICAgICAgICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAob3B0aW9ucy5jb250ZW50ID09PSB1bmRlZmluZWQgfHwgb3B0aW9ucy5jb250ZW50ID09PSBudWxsKSB7XG4gICAgICAgICAgICAvLyDlpoLmnpznu5nlrprkuobmqKHmnb/kv6Hmga/vvIzkvb/nlKggZGIg6buY6K6k55qE5Yib5bu65ou36LSd5pa55byPXG4gICAgICAgICAgICBpZiAob3B0aW9ucy50ZW1wbGF0ZSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHBhdGggPSB1cmwycGF0aChvcHRpb25zLnRlbXBsYXRlKTtcbiAgICAgICAgICAgICAgICBpZiAoZXhpc3RzU3luYyhwYXRoKSkge1xuICAgICAgICAgICAgICAgICAgICBhd2FpdCBjb3B5KHBhdGgsIG9wdGlvbnMudGFyZ2V0LCB7IG92ZXJ3cml0ZTogb3B0aW9ucy5vdmVyd3JpdGUgfSk7XG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IGFmdGVyQ3JlYXRlQXNzZXQob3B0aW9ucy50YXJnZXQsIG9wdGlvbnMpO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gb3B0aW9ucy50YXJnZXQ7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gY29udGVudCDkuI3lrZjlnKjvvIzmlrDlu7rkuIDkuKrmlofku7blpLlcbiAgICAgICAgICAgIGF3YWl0IGVuc3VyZURpcihvcHRpb25zLnRhcmdldCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIG9wdGlvbnMuY29udGVudCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgICAgICAgICBvcHRpb25zLmNvbnRlbnQgPSBKU09OLnN0cmluZ2lmeShvcHRpb25zLmNvbnRlbnQsIG51bGwsIDQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8g6YOo5YiG6Ieq5a6a5LmJ5Yib5bu66LWE5rqQ5rKh5pyJ5qih5p2/77yM5YaF5a655Li656m677yM5Y+q6ZyA6KaB5LiA5Liq56m65paH5Lu25Y2z5Y+v5a6M5oiQ5Yib5bu6XG4gICAgICAgICAgICBhd2FpdCBvdXRwdXRGaWxlKG9wdGlvbnMudGFyZ2V0LCBvcHRpb25zLmNvbnRlbnQsICd1dGY4Jyk7XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgYWZ0ZXJDcmVhdGVBc3NldChvcHRpb25zLnRhcmdldCwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiBvcHRpb25zLnRhcmdldDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDosIPnlKjoh6rlrprkuYnnmoTplIDmr4HotYTmupDmtYHnqItcbiAgICAgKiBAcGFyYW0gYXNzZXQgXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYXN5bmMgZGVzdHJveUFzc2V0KGFzc2V0OiBJQXNzZXQpIHtcbiAgICAgICAgY29uc3QgYXNzZXRIYW5kbGVyID0gdGhpcy5uYW1lMmhhbmRsZXJbYXNzZXQubWV0YS5pbXBvcnRlcl07XG4gICAgICAgIGlmIChhc3NldEhhbmRsZXIgJiYgYXNzZXRIYW5kbGVyLmRlc3Ryb3kpIHtcbiAgICAgICAgICAgIHJldHVybiBhd2FpdCBhc3NldEhhbmRsZXIuZGVzdHJveShhc3NldCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBhc3luYyBzYXZlQXNzZXQoYXNzZXQ6IElBc3NldCwgY29udGVudDogc3RyaW5nIHwgQnVmZmVyKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0SGFuZGxlciA9IHRoaXMubmFtZTJoYW5kbGVyW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdO1xuICAgICAgICBpZiAoYXNzZXRIYW5kbGVyICYmIGFzc2V0SGFuZGxlci5jcmVhdGVJbmZvICYmIGFzc2V0SGFuZGxlci5jcmVhdGVJbmZvLnNhdmUpIHtcbiAgICAgICAgICAgIC8vIOS8mOWFiOS9v+eUqOiHquWumuS5ieeahOS/neWtmOaWueazlVxuICAgICAgICAgICAgcmV0dXJuIGF3YWl0IGFzc2V0SGFuZGxlci5jcmVhdGVJbmZvLnNhdmUoYXNzZXQsIGNvbnRlbnQpO1xuICAgICAgICB9XG5cbiAgICAgICAgYXdhaXQgb3V0cHV0RmlsZShhc3NldC5zb3VyY2UsIGNvbnRlbnQpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBhc3luYyBnZW5lcmF0ZVRodW1ibmFpbChhc3NldDogSUFzc2V0LCBzaXplOiBudW1iZXIgfCBUaHVtYm5haWxTaXplID0gJ2xhcmdlJyk6IFByb21pc2U8VGh1bWJuYWlsSW5mbyB8IG51bGw+IHtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDml6DmlYjotYTmupDpnIDopoHnrYnlvoXph43mlrDlr7zlhaVcbiAgICAgICAgaWYgKGFzc2V0LmludmFsaWQpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgdHlwZTogJ2ljb24nLFxuICAgICAgICAgICAgICAgIHZhbHVlOiAnZmlsZScsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY29uZmlnTWFwID0gYXdhaXQgdGhpcy5xdWVyeUljb25Db25maWdNYXAoKTtcbiAgICAgICAgaWYgKCFjb25maWdNYXBbYXNzZXQubWV0YS5pbXBvcnRlcl0pIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY2FjaGVEZXN0ID0gam9pbihhc3NldC50ZW1wLCBgdGh1bWJuYWlsLSR7c2l6ZX0ucG5nYCk7XG4gICAgICAgIGlmIChleGlzdHNTeW5jKGNhY2hlRGVzdCkpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgdHlwZTogJ2ltYWdlJyxcbiAgICAgICAgICAgICAgICB2YWx1ZTogY2FjaGVEZXN0LFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBsZXQgZGF0YTogVGh1bWJuYWlsSW5mbztcbiAgICAgICAgaWYgKCFjb25maWdNYXBbYXNzZXQubWV0YS5pbXBvcnRlcl0udGh1bWJuYWlsKSB7XG4gICAgICAgICAgICBkYXRhID0gY29uZmlnTWFwW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgYXNzZXRIYW5kbGVyID0gdGhpcy5uYW1lMmhhbmRsZXJbYXNzZXQubWV0YS5pbXBvcnRlcl07XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGRhdGEgPSBhd2FpdCBhc3NldEhhbmRsZXIuaWNvbkluZm8hLmdlbmVyYXRlVGh1bWJuYWlsIShhc3NldCk7XG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihlcnJvcik7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKGBnZW5lcmF0ZVRodW1ibmFpbCBmYWlsZWQgZm9yICR7YXNzZXQudXJsfWApO1xuICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChkYXRhLnR5cGUgPT09ICdpbWFnZScpIHtcbiAgICAgICAgICAgIGNvbnN0IGZpbGUgPSBpc0Fic29sdXRlKGRhdGEudmFsdWUpID8gZGF0YS52YWx1ZSA6IHVybDJwYXRoKGRhdGEudmFsdWUpO1xuICAgICAgICAgICAgLy8gU1ZHIOaXoOmcgCByZXNpemVcbiAgICAgICAgICAgIGlmIChmaWxlLmVuZHNXaXRoKCcuc3ZnJykpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZGF0YTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICghZXhpc3RzU3luYyhmaWxlKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBkYXRhLnZhbHVlID0gYXdhaXQgcmVzaXplVGh1bWJuYWlsKGZpbGUsIGNhY2hlRGVzdCwgc2l6ZSk7XG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihlcnJvcik7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKGByZXNpemVUaHVtYm5haWwgZmFpbGVkIGZvciAke2Fzc2V0LnVybH1gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZGF0YTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnlJ/miJDmn5DkuKrotYTmupDnmoTlr7zlh7rmlofku7bkv6Hmga9cbiAgICAgKiBAcGFyYW0gYXNzZXQgXG4gICAgICogQHBhcmFtIG9wdGlvbnMgXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYXN5bmMgZ2VuZXJhdGVFeHBvcnREYXRhKGFzc2V0OiBJQXNzZXQsIG9wdGlvbnM/OiBJRXhwb3J0T3B0aW9ucyk6IFByb21pc2U8SUV4cG9ydERhdGEgfCBudWxsPiB7XG4gICAgICAgIGNvbnN0IGFzc2V0SGFuZGxlciA9IHRoaXMubmFtZTJoYW5kbGVyW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdO1xuICAgICAgICBpZiAoIWFzc2V0SGFuZGxlciB8fCAhYXNzZXRIYW5kbGVyLmV4cG9ydGVyIHx8ICFhc3NldEhhbmRsZXIuZXhwb3J0ZXIuZ2VuZXJhdGVFeHBvcnREYXRhKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBhd2FpdCBhc3NldEhhbmRsZXIuZXhwb3J0ZXIuZ2VuZXJhdGVFeHBvcnREYXRhKGFzc2V0LCBvcHRpb25zKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmi7fotJ3nlJ/miJDlr7zlhaXmlofku7bliLDmnIDnu4jnm67moIflnLDlnYBcbiAgICAgKiBAcGFyYW0gaGFuZGxlciBcbiAgICAgKiBAcGFyYW0gc3JjIFxuICAgICAqIEBwYXJhbSBkZXN0IFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIGFzeW5jIG91dHB1dEV4cG9ydERhdGEoaGFuZGxlcjogc3RyaW5nLCBzcmM6IElFeHBvcnREYXRhLCBkZXN0OiBJRXhwb3J0RGF0YSk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgICAgICBjb25zdCBhc3NldEhhbmRsZXIgPSB0aGlzLm5hbWUyaGFuZGxlcltoYW5kbGVyXTtcbiAgICAgICAgaWYgKCFhc3NldEhhbmRsZXIgfHwgIWFzc2V0SGFuZGxlci5leHBvcnRlciB8fCAhYXNzZXRIYW5kbGVyLmV4cG9ydGVyLm91dHB1dEV4cG9ydERhdGEpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBhd2FpdCBhc3NldEhhbmRsZXIuZXhwb3J0ZXIub3V0cHV0RXhwb3J0RGF0YShzcmMsIGRlc3QpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivouWQhOS4qui1hOa6kOeahOWfuuacrOmFjee9riBNQVBcbiAgICAgKi9cbiAgICBhc3luYyBxdWVyeUFzc2V0Q29uZmlnTWFwKCk6IFByb21pc2U8UmVjb3JkPHN0cmluZywgSUFzc2V0Q29uZmlnPj4ge1xuICAgICAgICBjb25zdCByZXN1bHQ6IFJlY29yZDxzdHJpbmcsIElBc3NldENvbmZpZz4gPSB7fTtcbiAgICAgICAgZm9yIChjb25zdCBpbXBvcnRlciBvZiBPYmplY3Qua2V5cyh0aGlzLm5hbWUyaGFuZGxlcikpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSB0aGlzLm5hbWUyaGFuZGxlcltpbXBvcnRlcl07XG4gICAgICAgICAgICBjb25zdCBjb25maWc6IElBc3NldENvbmZpZyA9IHtcbiAgICAgICAgICAgICAgICBkaXNwbGF5TmFtZTogaGFuZGxlci5kaXNwbGF5TmFtZSxcbiAgICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogaGFuZGxlci5kZXNjcmlwdGlvbixcbiAgICAgICAgICAgICAgICBkb2NVUkw6IGhhbmRsZXIuZG9jVVJMLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIGlmIChoYW5kbGVyLmljb25JbmZvKSB7XG4gICAgICAgICAgICAgICAgY29uZmlnLmljb25JbmZvID0gaGFuZGxlci5pY29uSW5mby5kZWZhdWx0O1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoaGFuZGxlci51c2VyRGF0YUNvbmZpZykge1xuICAgICAgICAgICAgICAgIGNvbmZpZy51c2VyRGF0YUNvbmZpZyA9IGhhbmRsZXIudXNlckRhdGFDb25maWcuZGVmYXVsdDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJlc3VsdFtpbXBvcnRlcl0gPSBjb25maWc7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICBhc3luYyBxdWVyeVVzZXJEYXRhQ29uZmlnKGFzc2V0OiBJQXNzZXQpIHtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGFzc2V0SGFuZGxlciA9IHRoaXMubmFtZTJoYW5kbGVyW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdO1xuICAgICAgICBpZiAoIWFzc2V0SGFuZGxlciB8fCAhYXNzZXRIYW5kbGVyLnVzZXJEYXRhQ29uZmlnKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIWFzc2V0SGFuZGxlci51c2VyRGF0YUNvbmZpZy5nZW5lcmF0ZSkge1xuICAgICAgICAgICAgcmV0dXJuIGFzc2V0SGFuZGxlci51c2VyRGF0YUNvbmZpZy5kZWZhdWx0O1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGF3YWl0IGFzc2V0SGFuZGxlci51c2VyRGF0YUNvbmZpZy5nZW5lcmF0ZShhc3NldCk7XG4gICAgfVxuXG4gICAgYXN5bmMgcXVlcnlVc2VyRGF0YUNvbmZpZ0RlZmF1bHQoaW1wb3J0ZXI6IHN0cmluZykge1xuICAgICAgICBjb25zdCBhc3NldEhhbmRsZXIgPSB0aGlzLm5hbWUyaGFuZGxlcltpbXBvcnRlcl07XG4gICAgICAgIGlmICghYXNzZXRIYW5kbGVyIHx8ICFhc3NldEhhbmRsZXIudXNlckRhdGFDb25maWcpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gYXNzZXRIYW5kbGVyLnVzZXJEYXRhQ29uZmlnLmRlZmF1bHQ7XG4gICAgfVxuICAgIGFzeW5jIHJ1bkltcG9ydGVySG9vayhhc3NldDogSUFzc2V0LCBob29rTmFtZTogJ2JlZm9yZScgfCAnYWZ0ZXInKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0SGFuZGxlciA9IHRoaXMubmFtZTJoYW5kbGVyW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdO1xuICAgICAgICAvLyAxLiDlhYjmiafooYzotYTmupDlpITnkIblmajlhoXnmoTpkqnlrZBcbiAgICAgICAgaWYgKGFzc2V0SGFuZGxlciAmJiBhc3NldEhhbmRsZXIuaW1wb3J0ZXIgJiYgdHlwZW9mIChhc3NldEhhbmRsZXIuaW1wb3J0ZXIgYXMgSW1wb3J0ZXJIb29rKVtob29rTmFtZV0gPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgKGFzc2V0SGFuZGxlci5pbXBvcnRlciBhcyBJbXBvcnRlckhvb2spW2hvb2tOYW1lXSEoYXNzZXQpO1xuICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBydW4gJHtob29rTmFtZX0gaG9vayBmYWlsZWQhYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyAyLiDlho3miafooYzmianlsZXms6jlhoznmoTpkqnlrZBcbiAgICAgICAgY29uc3QgY3VzdG9tSGFuZGxlcnMgPSB0aGlzLmltcG9ydGVyMmN1c3RvbVthc3NldC5tZXRhLmltcG9ydGVyXTtcbiAgICAgICAgaWYgKCFjdXN0b21IYW5kbGVycyB8fCAhY3VzdG9tSGFuZGxlcnMubGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBmb3IgKGNvbnN0IGN1c3RvbUhhbmRsZXIgb2YgY3VzdG9tSGFuZGxlcnMpIHtcbiAgICAgICAgICAgIGNvbnN0IGhvb2sgPSBjdXN0b21IYW5kbGVyLmltcG9ydGVyICYmIGN1c3RvbUhhbmRsZXIuaW1wb3J0ZXJbaG9va05hbWVdO1xuICAgICAgICAgICAgaWYgKCFob29rKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGF3YWl0IGhvb2soYXNzZXQpO1xuICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBydW4gJHtob29rTmFtZX0gaG9vayBmYWlsZWQhYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBfZmluZE9wZXJhdGVIYW5kbGVyKGltcG9ydGVyOiBzdHJpbmcsIG9wZXJhdGU6IGtleW9mIEFzc2V0SGFuZGxlcik6IEN1c3RvbUhhbmRsZXIgfCBBc3NldEhhbmRsZXIgfCBudWxsIHtcbiAgICAgICAgaWYgKHRoaXMuaW1wb3J0ZXIyT3BlcmF0ZVJlY29yZFtpbXBvcnRlcl0gJiYgdGhpcy5pbXBvcnRlcjJPcGVyYXRlUmVjb3JkW2ltcG9ydGVyXVtvcGVyYXRlXSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuaW1wb3J0ZXIyT3BlcmF0ZVJlY29yZFtpbXBvcnRlcl1bb3BlcmF0ZV0gYXMgQ3VzdG9tSGFuZGxlcjtcbiAgICAgICAgfVxuICAgICAgICBsZXQgYXNzZXRIYW5kbGVyOiBDdXN0b21IYW5kbGVyIHwgQXNzZXRIYW5kbGVyIHwgdW5kZWZpbmVkID0gdGhpcy5uYW1lMmhhbmRsZXJbaW1wb3J0ZXJdO1xuICAgICAgICBpZiAoYXNzZXRIYW5kbGVyICYmICEob3BlcmF0ZSBpbiBhc3NldEhhbmRsZXIpICYmIHRoaXMuaW1wb3J0ZXIyY3VzdG9tW2ltcG9ydGVyXSkge1xuICAgICAgICAgICAgYXNzZXRIYW5kbGVyID0gdGhpcy5pbXBvcnRlcjJjdXN0b21baW1wb3J0ZXJdLmZpbmQoKGl0ZW0pID0+IG9wZXJhdGUgaW4gaXRlbSk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIWFzc2V0SGFuZGxlciB8fCAhKGFzc2V0SGFuZGxlciBhcyBhbnkpW29wZXJhdGVdKSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBDYW5ub3QgZmluZCB0aGUgYXNzZXQgaGFuZGxlciBvZiBvcGVyYXRlICR7b3BlcmF0ZX0gZm9yIGltcG9ydGVyICR7aW1wb3J0ZXJ9YCk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXRoaXMuaW1wb3J0ZXIyT3BlcmF0ZVJlY29yZFtpbXBvcnRlcl0pIHtcbiAgICAgICAgICAgIHRoaXMuaW1wb3J0ZXIyT3BlcmF0ZVJlY29yZFtpbXBvcnRlcl0gPSB7fTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmltcG9ydGVyMk9wZXJhdGVSZWNvcmRbaW1wb3J0ZXJdW29wZXJhdGVdID0gYXNzZXRIYW5kbGVyO1xuXG4gICAgICAgIHJldHVybiBhc3NldEhhbmRsZXI7XG4gICAgfVxuXG4gICAgcHVibGljIHF1ZXJ5QWxsSW1wb3J0ZXIoKSB7XG4gICAgICAgIGxldCBpbXBvcnRlckFyciA9IE9iamVjdC5rZXlzKHRoaXMubmFtZTJoYW5kbGVyKTtcbiAgICAgICAgLy8g5YW85a655pen54mI5pys55qE6LWE5rqQ5a+85YWl5ZmoXG4gICAgICAgIGNvbnN0IGludGVybmFsREIgPSBnZXQoJ2ludGVybmFsJyk7XG4gICAgICAgIGNvbnN0IG5hbWUyaW1wb3J0ZXIgPSBpbnRlcm5hbERCLmltcG9ydGVyTWFuYWdlci5uYW1lMmltcG9ydGVyO1xuICAgICAgICBpZiAoT2JqZWN0LmtleXMobmFtZTJpbXBvcnRlcikubGVuZ3RoKSB7XG4gICAgICAgICAgICBpbXBvcnRlckFyci5wdXNoKC4uLk9iamVjdC5rZXlzKGludGVybmFsREIuaW1wb3J0ZXJNYW5hZ2VyLm5hbWUyaW1wb3J0ZXIpKTtcbiAgICAgICAgICAgIGltcG9ydGVyQXJyID0gQXJyYXkuZnJvbShuZXcgU2V0KGltcG9ydGVyQXJyKSk7XG4gICAgICAgICAgICAvLyDlhbzlrrnml6fniYjmnKznmoTljYfnuqfmj5DnpLpcbiAgICAgICAgICAgIGNvbnNvbGUud2FybigndGhlIGltcG9ydGVyIHZlcnNpb24gbmVlZCB0byB1cGdyYWRlLicpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBpbXBvcnRlckFyci5zb3J0KCk7XG4gICAgfVxuXG4gICAgcHVibGljIHF1ZXJ5QWxsQXNzZXRUeXBlcygpIHtcbiAgICAgICAgY29uc3QgYXNzZXRUeXBlcyA9IG5ldyBTZXQoKTtcbiAgICAgICAgT2JqZWN0LnZhbHVlcyh0aGlzLm5hbWUyaGFuZGxlcikuZm9yRWFjaCgoaGFuZGxlcikgPT4ge1xuICAgICAgICAgICAgY29uc3QgeyBhc3NldFR5cGUgfSA9IGhhbmRsZXI7XG4gICAgICAgICAgICBhc3NldFR5cGUgJiYgYXNzZXRUeXBlcy5hZGQoYXNzZXRUeXBlKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgLy8g5YW85a655pen54mI5pys55qE6LWE5rqQ5a+85YWl5ZmoXG4gICAgICAgIGNvbnN0IGludGVybmFsREIgPSBnZXQoJ2ludGVybmFsJyk7XG4gICAgICAgIGNvbnN0IG5hbWUyaW1wb3J0ZXIgPSBpbnRlcm5hbERCLmltcG9ydGVyTWFuYWdlci5uYW1lMmltcG9ydGVyO1xuICAgICAgICBpZiAoT2JqZWN0LmtleXMobmFtZTJpbXBvcnRlcikubGVuZ3RoKSB7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGltcG9ydGVyIGluIG5hbWUyaW1wb3J0ZXIpIHtcbiAgICAgICAgICAgICAgICBpZiAoaW1wb3J0ZXIgPT09ICcqJykge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgeyBhc3NldFR5cGUgfSA9IG5hbWUyaW1wb3J0ZXJbaW1wb3J0ZXJdIGFzIGFueTtcbiAgICAgICAgICAgICAgICBhc3NldFR5cGUgJiYgYXNzZXRUeXBlcy5hZGQoYXNzZXRUeXBlKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oYHRoZSBpbXBvcnRlciR7aW1wb3J0ZXJ9IHZlcnNpb24gbmVlZCB0byB1cGdyYWRlLmApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8g5YW85a655pen54mI5pys55qE5Y2H57qn5o+Q56S6XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gQXJyYXkuZnJvbShhc3NldFR5cGVzKS5zb3J0KCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5pu05paw6buY6K6k6YWN572u5pWw5o2u5bm25L+d5a2Y77yI5YGP5aW96K6+572u55qE55So5oi35pON5L2c5L+u5pS55YWl5Y+j77yJXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIHVwZGF0ZURlZmF1bHRVc2VyRGF0YShoYW5kbGVyOiBzdHJpbmcsIGtleTogc3RyaW5nLCB2YWx1ZTogYW55KTogUHJvbWlzZTx2b2lkPiB7XG4gICAgICAgIGxvZGFzaC5zZXQodGhpcy5fdXNlckRhdGFDYWNoZSwgYCR7aGFuZGxlcn0uJHtrZXl9YCwgdmFsdWUpO1xuICAgICAgICB0aGlzLl91cGRhdGVEZWZhdWx0VXNlckRhdGFUb0hhbmRsZXIoaGFuZGxlciwga2V5LCB2YWx1ZSk7XG4gICAgICAgIGNvbnN0IGNvbWJpbmVVc2VyRGF0YSA9IHtcbiAgICAgICAgICAgIC4uLih0aGlzLl9kZWZhdWx0VXNlckRhdGFbaGFuZGxlcl0gfHwge30pLFxuICAgICAgICAgICAgLi4udGhpcy5fdXNlckRhdGFDYWNoZVtoYW5kbGVyXSxcbiAgICAgICAgfTtcbiAgICAgICAgc2V0RGVmYXVsdFVzZXJEYXRhKGhhbmRsZXIsIGNvbWJpbmVVc2VyRGF0YSk7XG5cbiAgICAgICAgY29uc3QgZGVmYXVsdE1ldGFQYXRoID0gam9pbihhc3NldENvbmZpZy5kYXRhLnJvb3QsICcuY3JlYXRvcicsICdkZWZhdWx0LW1ldGEuanNvbicpO1xuICAgICAgICBhd2FpdCBvdXRwdXRKU09OKGRlZmF1bHRNZXRhUGF0aCwgdGhpcy5fdXNlckRhdGFDYWNoZSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5pu05paw5a+85YWl6buY6K6k5YC85Yiw5a+85YWl5Zmo55qE5riy5p+T6YWN572u5YaF6YOoXG4gICAgICogQHBhcmFtIGhhbmRsZXIgXG4gICAgICogQHBhcmFtIGtleSBcbiAgICAgKiBAcGFyYW0gdmFsdWUgXG4gICAgICovXG4gICAgcHJpdmF0ZSBfdXBkYXRlRGVmYXVsdFVzZXJEYXRhVG9IYW5kbGVyKGhhbmRsZXI6IHN0cmluZywga2V5OiBzdHJpbmcsIHZhbHVlOiBhbnkpIHtcbiAgICAgICAgY29uc3QgYXNzZXRIYW5kbGVyID0gdGhpcy5uYW1lMmhhbmRsZXJbaGFuZGxlcl07XG4gICAgICAgIC8vIOiwg+aVtOW3suaciemFjee9ruWGheeahOm7mOiupOWAvFxuICAgICAgICBpZiAoYXNzZXRIYW5kbGVyICYmIGFzc2V0SGFuZGxlci51c2VyRGF0YUNvbmZpZyAmJiBhc3NldEhhbmRsZXIudXNlckRhdGFDb25maWcuZGVmYXVsdFtrZXldKSB7XG4gICAgICAgICAgICBhc3NldEhhbmRsZXIudXNlckRhdGFDb25maWcuZGVmYXVsdFtrZXldLmRlZmF1bHQgPSB2YWx1ZTtcbiAgICAgICAgfVxuICAgIH1cblxufVxuXG5jb25zdCBhc3NldEhhbmRsZXJNYW5hZ2VyID0gbmV3IEFzc2V0SGFuZGxlck1hbmFnZXIoKTtcblxuZXhwb3J0IGRlZmF1bHQgYXNzZXRIYW5kbGVyTWFuYWdlcjtcbmZ1bmN0aW9uIHBhdGNoSGFuZGxlcihpbmZvOiBJQ3JlYXRlTWVudUluZm8sIGhhbmRsZXI6IHN0cmluZywgZXh0ZW5zaW9uczogc3RyaW5nW10pIHtcbiAgICAvLyDpgb/lhY3msaHmn5Pljp/lp4sgaW5mbyDmlbDmja5cbiAgICBjb25zdCByZXMgPSB7XG4gICAgICAgIGhhbmRsZXIsXG4gICAgICAgIC4uLmluZm8sXG4gICAgfTtcbiAgICBpZiAocmVzLnN1Ym1lbnUpIHtcbiAgICAgICAgcmVzLnN1Ym1lbnUgPSByZXMuc3VibWVudS5tYXAoKHN1YkluZm8pID0+IHBhdGNoSGFuZGxlcihzdWJJbmZvLCBoYW5kbGVyLCBleHRlbnNpb25zKSk7XG4gICAgfVxuICAgIGlmIChyZXMudGVtcGxhdGUgJiYgIXJlcy5mdWxsRmlsZU5hbWUpIHtcbiAgICAgICAgcmVzLmZ1bGxGaWxlTmFtZSA9IGJhc2VuYW1lKHJlcy50ZW1wbGF0ZSk7XG4gICAgICAgIGlmICghZXh0bmFtZShyZXMuZnVsbEZpbGVOYW1lKSkge1xuICAgICAgICAgICAgLy8g5pSv5oyB5peg5ZCO57yA55qE5qih5p2/5paH5Lu277yM5Li76KaB5YW85a65IDMuOC4yIOeJiOacrOS5i+WJjeeahOiEmuacrOaooeadv1xuICAgICAgICAgICAgcmVzLmZ1bGxGaWxlTmFtZSArPSBleHRlbnNpb25zWzBdO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiByZXM7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHF1ZXJ5VXNlclRlbXBsYXRlcyh0ZW1wbGF0ZURpcjogc3RyaW5nKSB7XG4gICAgdHJ5IHtcbiAgICAgICAgaWYgKGV4aXN0c1N5bmModGVtcGxhdGVEaXIpKSB7XG4gICAgICAgICAgICByZXR1cm4gKGF3YWl0IGZnKFsnKiovKicsICchKi5tZXRhJ10sIHtcbiAgICAgICAgICAgICAgICBvbmx5RmlsZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgY3dkOiB0ZW1wbGF0ZURpcixcbiAgICAgICAgICAgIH0pKTtcbiAgICAgICAgfVxuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgIGNvbnNvbGUud2FybihlcnJvcik7XG4gICAgfVxuICAgIHJldHVybiBbXTtcbn1cblxuZnVuY3Rpb24gZ2V0VXNlclRlbXBsYXRlRGlyKGltcG9ydGVyOiBzdHJpbmcpIHtcbiAgICByZXR1cm4gam9pbihBc3NldEhhbmRsZXJNYW5hZ2VyLmNyZWF0ZVRlbXBsYXRlUm9vdCwgaW1wb3J0ZXIpO1xufVxuXG5jb25zdCBTaXplTWFwID0ge1xuICAgIGxhcmdlOiA1MTIsXG4gICAgc21hbGw6IDE2LFxuICAgIG1pZGRsZTogMTI4LFxufTtcblxuYXN5bmMgZnVuY3Rpb24gcmVzaXplVGh1bWJuYWlsKHNyYzogc3RyaW5nLCBkZXN0OiBzdHJpbmcsIHNpemU6IG51bWJlciB8IFRodW1ibmFpbFNpemUpOiBQcm9taXNlPHN0cmluZz4ge1xuICAgIGlmIChzaXplID09PSAnb3JpZ2luJykge1xuICAgICAgICByZXR1cm4gc3JjO1xuICAgIH1cbiAgICBpZiAodHlwZW9mIHNpemUgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHNpemUgPSBTaXplTWFwW3NpemVdIHx8IDE2O1xuICAgIH1cbiAgICBhd2FpdCBlbnN1cmVEaXIoZGlybmFtZShkZXN0KSk7XG4gICAgY29uc3QgaW1nID0gU2hhcnAoc3JjKTtcbiAgICBjb25zdCB3aWR0aCA9IChhd2FpdCBpbWcubWV0YWRhdGEoKSkud2lkdGg7XG4gICAgLy8g5aaC5p6c5Zu+54mH5bC65a+45bCP5LqO57yp55Wl5Zu+5bC65a+477yM5YiZ55u05o6l5ou36LSdXG4gICAgaWYgKHdpZHRoICYmIHdpZHRoIDw9IHNpemUpIHtcbiAgICAgICAgYXdhaXQgY29weUZpbGUoc3JjLCBkZXN0KTtcbiAgICAgICAgcmV0dXJuIGRlc3Q7XG4gICAgfVxuICAgIGF3YWl0IGltZy5yZXNpemUoc2l6ZSkudG9GaWxlKGRlc3QpO1xuICAgIHJldHVybiBkZXN0O1xufVxuXG5hc3luYyBmdW5jdGlvbiBhZnRlckNyZWF0ZUFzc2V0KHBhdGhzOiBzdHJpbmcgfCBzdHJpbmdbXSwgb3B0aW9uczogQ3JlYXRlQXNzZXRPcHRpb25zKSB7XG4gICAgaWYgKCFBcnJheS5pc0FycmF5KHBhdGhzKSkge1xuICAgICAgICBwYXRocyA9IFtwYXRoc107XG4gICAgfVxuICAgIGZvciAoY29uc3QgZmlsZSBvZiBwYXRocykge1xuICAgICAgICAvLyDmlofku7bkuI3lrZjlnKjvvIxub2RlanMg5rKh5pyJ5oiQ5Yqf5Yib5bu65paH5Lu2XG4gICAgICAgIGlmICghZXhpc3RzU3luYyhmaWxlKSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLmNyZWF0ZV9hc3NldC5mYWlsLmRyb3AnLCB7XG4gICAgICAgICAgICAgICAgdGFyZ2V0OiBmaWxlLFxuICAgICAgICAgICAgfSl9YCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDmoLnmja7pgInpobnphY3nva4gbWV0YSDmqKHmnb/mlofku7ZcbiAgICAgICAgaWYgKG9wdGlvbnMudXNlckRhdGEgfHwgb3B0aW9ucy51dWlkKSB7XG4gICAgICAgICAgICBjb25zdCBtZXRhOiBhbnkgPSB7XG4gICAgICAgICAgICAgICAgdXNlckRhdGE6IG9wdGlvbnMudXNlckRhdGEgfHwge30sXG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgaWYgKG9wdGlvbnMudXVpZCkge1xuICAgICAgICAgICAgICAgIG1ldGEudXVpZCA9IG9wdGlvbnMudXVpZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGF3YWl0IG91dHB1dEpTT04oam9pbihmaWxlICsgJy5tZXRhJyksIG1ldGEsIHtcbiAgICAgICAgICAgICAgICBzcGFjZXM6IDQsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiJdfQ==