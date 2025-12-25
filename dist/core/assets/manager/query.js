"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchAssets = searchAssets;
const asset_db_1 = require("@cocos/asset-db");
const path_1 = require("path");
const utils_1 = require("../utils");
const asset_db_2 = __importDefault(require("./asset-db"));
const asset_handler_1 = __importDefault(require("./asset-handler"));
const scripting_1 = __importDefault(require("../../scripting"));
const i18n_1 = __importDefault(require("../../base/i18n"));
const asset_config_1 = __importDefault(require("../asset-config"));
const minimatch_1 = __importDefault(require("minimatch"));
const utils_2 = __importDefault(require("../../base/utils"));
const fs_extra_1 = require("fs-extra");
class AssetQueryManager {
    /**
     * 1. 资源/脚本 uuid, asset -> uuid 依赖的普通资源列表
     * 2. 资源 uuid, script -> uuid 依赖的脚本列表
     * 3. 脚本 uuid, script -> uuid 脚本依赖的脚本列表
     * @param uuidOrURL
     * @param type
     * @returns
     */
    async queryAssetDependencies(uuidOrURL, type = 'asset') {
        const asset = this.queryAsset(uuidOrURL);
        if (!asset) {
            return [];
        }
        let uuids = [];
        if (['asset', 'all'].includes(type)) {
            uuids = this.queryAssetProperty(asset, 'depends');
        }
        if (['script', 'all'].includes(type)) {
            const ccType = this.queryAssetProperty(asset, 'type');
            if (ccType === 'cc.Script') {
                // 返回依赖脚本的 db URL
                // const pathList: string[] = await Editor.Message.request('programming', 'packer-driver/query-script-deps', asset.source);
                // uuids.push(...pathList.map(path => queryUUID(path)));
            }
            else {
                uuids.push(...this.queryAssetProperty(asset, 'dependScripts'));
            }
        }
        return uuids;
    }
    /**
     * 1. 资源/脚本 uuid, asset -> 使用 uuid 的普通资源列表
     * 2. 资源 uuid, script -> 使用 uuid 的脚本列表
     * 3. 脚本 uuid，script -> 使用此 uuid 脚本的脚本列表
     * @param uuidOrURL
     * @param type
     * @returns
     */
    async queryAssetUsers(uuidOrURL, type = 'asset') {
        const asset = this.queryAsset(uuidOrURL);
        if (!asset) {
            return [];
        }
        const ccType = this.queryAssetProperty(asset, 'type');
        let usages = [];
        if (['asset', 'all'].includes(type)) {
            if (ccType === 'cc.Script') {
                usages = this.queryAssetProperty(asset, 'dependedScripts');
            }
            else {
                usages = this.queryAssetProperty(asset, 'dependeds');
            }
        }
        if (['script', 'all'].includes(type)) {
            if (ccType === 'cc.Script') {
                const pathList = await scripting_1.default.queryScriptUsers(asset.source);
                pathList.forEach(path => usages.push((0, asset_db_1.queryUUID)(path)));
            }
            else {
                // 查询依赖此资源的脚本，目前依赖信息都记录在场景上，所以实际上并没有脚本会依赖资源，代码写死是无法查询的
            }
        }
        return usages;
    }
    /**
     * 传入一个 uuid 或者 url 或者绝对路径，查询指向的资源
     * @param uuidOrURLOrPath
     */
    queryAsset(uuidOrURLOrPath) {
        const uuid = utils_2.default.UUID.isUUID(uuidOrURLOrPath) ? uuidOrURLOrPath : this.queryUUID(uuidOrURLOrPath);
        for (const name in asset_db_2.default.assetDBMap) {
            const database = asset_db_2.default.assetDBMap[name];
            if (!database) {
                continue;
            }
            // 查找的是数据库, 由于数据库的单条数据不在 database 里，所以需要这里单独返回
            if (uuid === `db://${name}`) {
                return {
                    displayName: '',
                    basename: name,
                    extname: '',
                    imported: true,
                    source: `db://${name}`,
                    subAssets: {},
                    library: '',
                    parent: null,
                    userData: {},
                    isDirectory() {
                        return false;
                    },
                    uuid: `db://${name}`,
                    meta: {
                        ver: '1.0.0',
                        uuid: `db://${name}`,
                        name: name,
                        id: name,
                        subMetas: {},
                        userData: {},
                        importer: 'database',
                        imported: true,
                        files: [],
                        displayName: '',
                    },
                };
            }
            const asset = database.getAsset(uuid || '');
            if (asset) {
                return asset;
            }
        }
        return null;
    }
    queryAssetInfo(urlOrUUIDOrPath, dataKeys) {
        if (!urlOrUUIDOrPath || typeof urlOrUUIDOrPath !== 'string') {
            throw new Error('parameter error');
        }
        let uuid = '';
        if (urlOrUUIDOrPath.startsWith('db://')) {
            const name = urlOrUUIDOrPath.substr(5);
            if (asset_db_2.default.assetDBMap[name]) {
                return this.queryDBAssetInfo(name);
            }
            uuid = (0, utils_1.url2uuid)(urlOrUUIDOrPath);
        }
        else if ((0, path_1.isAbsolute)(urlOrUUIDOrPath)) {
            for (const name in asset_db_2.default.assetDBMap) {
                const database = asset_db_2.default.assetDBMap[name];
                if (!database) {
                    continue;
                }
                if (database.path2asset.has(urlOrUUIDOrPath)) {
                    uuid = database.path2asset.get(urlOrUUIDOrPath).uuid;
                    break;
                }
            }
        }
        else {
            uuid = urlOrUUIDOrPath;
        }
        if (!uuid) {
            return null;
        }
        return this.queryAssetInfoByUUID(uuid, dataKeys);
    }
    /**
     * 查询指定资源的信息
     * @param uuid 资源的唯一标识符
     * @param dataKeys 资源输出可选项
     */
    queryAssetInfoByUUID(uuid, dataKeys) {
        if (!uuid) {
            return null;
        }
        // 查询资源
        const asset = (0, asset_db_1.queryAsset)(uuid);
        if (!asset) {
            return null;
        }
        return this.encodeAsset(asset, dataKeys);
    }
    /**
     * 根据提供的 options 查询对应的资源数组(不包含数据库对象)
     * @param options 搜索配置
     * @param dataKeys 指定需要的资源信息字段
     */
    queryAssetInfos(options, dataKeys) {
        let allAssets = [];
        const dbInfos = [];
        // 循环每一个已经启动的 database
        for (const name in asset_db_2.default.assetDBMap) {
            const database = asset_db_2.default.assetDBMap[name];
            allAssets = allAssets.concat(Array.from(database.uuid2asset.values()));
            dbInfos.push(this.queryDBAssetInfo(name));
        }
        let filterAssets = allAssets;
        if (options) {
            if (options.isBundle) {
                // 兼容旧版本使用 isBundle 查询会默认带上 meta 的行为
                dataKeys = (dataKeys || []).concat(['meta']);
            }
            // 根据选项筛选过滤的函数信息
            const filterInfos = FilterHandlerInfos.filter(info => {
                info.value = options[info.name];
                if (info.resolve) {
                    info.value = info.resolve(info.value);
                }
                if (info.value === undefined) {
                    return false;
                }
                return true;
            });
            filterAssets = searchAssets(filterInfos, allAssets);
        }
        const result = filterAssets.map((asset) => this.encodeAsset(asset, dataKeys));
        if (!options || (allAssets.length && allAssets.length === result.length)) {
            // 无效过滤条件或者查询全部资源时需要包含默认 db 的资源，主要为了兼容旧版本的接口行为，正常资源查询应该不包含数据库对象
            return result.concat(dbInfos);
        }
        else if (options.pattern && Object.keys(options).length === 1) {
            // 存在 pattern 参数时，需要包含数据库对象，主要是兼容旧版本行为
            return dbInfos.filter((db) => {
                return (0, minimatch_1.default)(db.url, options.pattern);
            }).concat(result);
        }
        else {
            return result;
        }
    }
    queryAssets(options = {}) {
        if (typeof options !== 'object' || Array.isArray(options)) {
            options = {};
        }
        let assets = [];
        // 循环每一个已经启动的 database
        for (const name in asset_db_2.default.assetDBMap) {
            if (!(name in asset_db_2.default.assetDBMap)) {
                continue;
            }
            const database = asset_db_2.default.assetDBMap[name];
            assets = assets.concat(Array.from(database.uuid2asset.values()));
        }
        if (options) {
            // 根据选项筛选过滤的函数信息
            const filterInfos = FilterHandlerInfos.filter(info => {
                info.value = options[info.name];
                if (info.resolve) {
                    info.value = info.resolve(info.value);
                }
                if (info.value === undefined) {
                    return false;
                }
                return true;
            });
            assets = searchAssets(filterInfos, assets);
        }
        return assets;
    }
    /**
     * 查询符合某个筛选规则的排序后的插件脚本列表
     * @param filterOptions
     * @returns
     */
    querySortedPlugins(filterOptions = {}) {
        const plugins = this.queryAssetInfos({
            ccType: 'cc.Script',
            userData: {
                ...filterOptions,
                isPlugin: true,
            },
        }, ['name']);
        if (!plugins.length) {
            return [];
        }
        // 1. 先按照默认插件脚本的排序规则，取插件脚本名称排序
        plugins.sort((a, b) => a.name.localeCompare(b.name));
        // 2. 根据项目设置内配置好的脚本优先级顺序，调整原有的脚本排序
        const sorted = asset_config_1.default.data.sortingPlugin;
        if (Array.isArray(sorted) && sorted.length) {
            // 过滤掉用户配置排序中不符合当前环境或者说不存在的插件脚本
            const filterSorted = sorted.filter((uuid) => plugins.find(info => info.uuid === uuid));
            // 倒序处理主要是为了兼容 383 之前的处理规则，保持一致的结果行为。顺序排结果有差异。
            filterSorted.reverse().reduce((preIndex, current) => {
                const currentIndex = plugins.findIndex((info) => info.uuid === current);
                if (currentIndex > preIndex) {
                    const scripts = plugins.splice(currentIndex, 1);
                    plugins.splice(preIndex, 0, scripts[0]);
                    return preIndex;
                }
                return currentIndex;
            }, plugins.length);
        }
        return plugins.map((asset) => {
            return {
                uuid: asset.uuid,
                file: asset.library['.js'],
                url: asset.url,
            };
        });
    }
    /**
     * 将一个 Asset 转成 info 对象
     * @param database
     * @param asset
     * @param invalid 是否是无效的资源，例如已被删除的资源
     */
    encodeAsset(asset, dataKeys = ['subAssets', 'displayName'], invalid = false) {
        let name = '';
        let source = '';
        let file = '';
        const database = asset._assetDB;
        if (asset.uuid === asset.source || (asset instanceof asset_db_1.Asset && asset.source)) {
            name = (0, path_1.basename)(asset.source);
            source = asset_db_2.default.path2url(asset.source, database.options.name);
            file = asset.source;
        }
        else {
            name = asset._name;
        }
        let loadUrl = name;
        let url = name;
        // 注：asset.uuid === asset.source 是 mac 上的 db://assets
        if (asset.uuid === asset.source || asset instanceof asset_db_1.Asset) {
            url = loadUrl = source;
        }
        else {
            let parent = asset.parent;
            while (parent && !(parent instanceof asset_db_1.Asset)) {
                loadUrl = `${parent._name}/${name}`;
                parent = parent.parent;
            }
            // @ts-ignore
            if (parent instanceof asset_db_1.Asset) {
                const ext = (0, path_1.extname)(parent._source);
                const tempSource = asset_db_2.default.path2url(parent._source, database.options.name);
                url = tempSource + '/' + loadUrl;
                loadUrl = tempSource.substr(0, tempSource.length - ext.length) + '/' + loadUrl;
            }
        }
        let isDirectory = false;
        try {
            isDirectory = asset.isDirectory();
        }
        catch (error) {
            if (invalid) {
                // 被删除的资源此处抛异常不报错
                console.debug(error);
            }
            else {
                console.error(error);
            }
            isDirectory = (0, path_1.extname)(asset.source) === '';
        }
        if (!isDirectory) {
            loadUrl = loadUrl.replace(/\.[^./]+$/, '');
        }
        const info = {
            name,
            displayName: asset.displayName,
            source,
            loadUrl, // loader 加载使用的路径
            url, // 实际的带有扩展名的路径
            file, // 实际磁盘路径
            uuid: asset.uuid,
            importer: asset.meta.importer,
            imported: asset.meta.imported, // 是否结束导入过程
            invalid: asset.invalid, // 是否导入成功
            type: this.queryAssetProperty(asset, 'type'),
            isDirectory,
            readonly: database.options.readonly,
            library: (0, utils_1.libArr2Obj)(asset),
        };
        dataKeys.forEach((key) => {
            // @ts-ignore 2322
            info[key] = this.queryAssetProperty(asset, key) ?? info[key];
        });
        // 没有显示指定获取 isBundle 字段时，默认只有 bundle 文件夹才会加上标记
        if (!dataKeys.includes('isBundle')) {
            const value = this.queryAssetProperty(asset, 'isBundle');
            if (value) {
                info.isBundle = true;
            }
        }
        if (dataKeys.includes('parent') && asset.parent) {
            info.parent = {
                source: asset.parent.source,
                library: (0, utils_1.libArr2Obj)(asset.parent),
                uuid: asset.parent.uuid,
            };
        }
        if (dataKeys.includes('subAssets')) {
            info.subAssets = {};
            for (const name in asset.subAssets) {
                if (!(name in asset.subAssets)) {
                    continue;
                }
                const childInfo = this.encodeAsset(asset.subAssets[name], dataKeys);
                info.subAssets[name] = childInfo;
            }
        }
        return info;
    }
    queryAssetProperty(asset, property) {
        switch (property) {
            case 'loadUrl':
                {
                    const name = this.queryAssetProperty(asset, 'name');
                    let loadUrl = name;
                    // 注：asset.uuid === asset.source 是 mac 上的 db://assets
                    if (asset instanceof asset_db_1.Asset) {
                        loadUrl = asset_db_2.default.path2url(asset.source, asset._assetDB.options.name);
                    }
                    else {
                        let parent = asset.parent;
                        while (parent && !(parent instanceof asset_db_1.Asset)) {
                            loadUrl = `${parent._name}/${name}`;
                            parent = parent.parent;
                        }
                        // @ts-ignore
                        if (parent instanceof asset_db_1.Asset) {
                            const ext = (0, path_1.extname)(parent._source);
                            const tempSource = asset_db_2.default.path2url(parent._source, asset._assetDB.options.name);
                            loadUrl = tempSource.substr(0, tempSource.length - ext.length) + '/' + loadUrl;
                        }
                    }
                    const isDirectory = asset.isDirectory();
                    if (!isDirectory) {
                        loadUrl = loadUrl.replace(/\.[^./]+$/, '');
                    }
                    return loadUrl;
                }
            case 'name':
                if (asset.uuid === asset.source || (asset instanceof asset_db_1.Asset && asset.source)) {
                    return (0, path_1.basename)(asset.source);
                }
                else {
                    return asset._name;
                }
            case 'readonly':
                return asset._assetDB.options.readonly;
            case 'url':
                {
                    const name = this.queryAssetProperty(asset, 'name');
                    if (asset.uuid === asset.source || asset instanceof asset_db_1.Asset) {
                        return asset_db_2.default.path2url(asset.source, asset._assetDB.options.name);
                    }
                    else {
                        let path = name;
                        let parent = asset.parent;
                        while (parent && !(parent instanceof asset_db_1.Asset)) {
                            path = `${parent._name}/${name}`;
                            parent = parent.parent;
                        }
                        // @ts-ignore
                        if (parent instanceof asset_db_1.Asset) {
                            const tempSource = asset_db_2.default.path2url(parent._source, asset._assetDB.options.name);
                            return tempSource + '/' + path;
                        }
                        else {
                            return path;
                        }
                    }
                }
            case 'type':
                {
                    const handler = asset_handler_1.default.name2handler[asset.meta.importer] || asset._assetDB.importerManager.name2importer[asset.meta.importer] || null;
                    return handler ? handler.assetType || 'cc.Asset' : 'cc.Asset';
                }
            case 'isBundle':
                return asset.meta.userData && asset.meta.userData.isBundle;
            case 'instantiation':
                {
                    const handler = asset_handler_1.default.name2handler[asset.meta.importer] || asset._assetDB.importerManager.name2importer[asset.meta.importer] || null;
                    return handler ? handler.instantiation : undefined;
                }
            case 'library':
                return (0, utils_1.libArr2Obj)(asset);
            case 'displayName':
                return asset.displayName;
            case 'redirect':
                // 整理跳转数据
                if (asset.meta.userData && asset.meta.userData.redirect) {
                    const redirectInfo = this.queryAsset(asset.meta.userData.redirect);
                    if (redirectInfo) {
                        const redirectHandler = asset_handler_1.default.name2handler[redirectInfo.meta.importer] || null;
                        return {
                            uuid: redirectInfo.uuid,
                            type: redirectHandler ? redirectHandler.assetType || 'cc.Asset' : 'cc.Asset',
                        };
                    }
                }
                return;
            case 'extends':
                {
                    // 此处兼容了旧的资源导入器
                    const CCType = this.queryAssetProperty(asset, 'type');
                    return (0, utils_1.getExtendsFromCCType)(CCType);
                }
            case 'visible':
                {
                    // @ts-ignore TODO 底层 options 并无此字段
                    let visible = asset._assetDB.options.visible;
                    if (visible && asset.userData.visible === false) {
                        visible = false;
                    }
                    return visible === false ? false : true;
                }
            case 'mtime':
                {
                    const info = asset._assetDB.infoManager.get(asset.source);
                    return info ? info.time : null;
                }
            case 'meta':
                return asset.meta;
            case 'depends':
                {
                    return Array.from(asset.getData('depends') || []);
                }
            case 'dependeds':
                {
                    const usedList = [];
                    // 包含子资源时，子资源的使用也算使用父资源
                    const uuids = Object.values(asset.subAssets).map((subAsset) => subAsset.uuid);
                    let collectUuid;
                    if (uuids.length) {
                        uuids.push(asset.uuid);
                        collectUuid = (depends, uuid) => {
                            uuids.forEach((item) => {
                                // 需要剔除资源自身的重复依赖信息
                                if (depends.includes(item) && !uuids.includes(uuid)) {
                                    usedList.push(uuid);
                                }
                            });
                        };
                    }
                    else {
                        collectUuid = (depends, uuid) => {
                            if (depends.includes(asset.uuid)) {
                                usedList.push(uuid);
                            }
                        };
                    }
                    (0, asset_db_1.forEach)((db) => {
                        const map = db.dataManager.dataMap;
                        for (const id in map) {
                            const item = map[id];
                            if (item.value && item.value.depends && item.value.depends.length) {
                                collectUuid(item.value.depends, id);
                            }
                        }
                    });
                    return usedList;
                }
            case 'dependScripts':
                {
                    const data = asset._assetDB.dataManager.dataMap[asset.uuid];
                    return Array.from(data && data.value && data.value['dependScripts'] || []);
                }
            case 'dependedScripts':
                {
                    const usedList = [];
                    (0, asset_db_1.forEach)((db) => {
                        const map = db.dataManager.dataMap;
                        for (const id in map) {
                            const item = map[id];
                            if (item.value && item.value.dependScripts && item.value.dependScripts.includes(asset.uuid)) {
                                usedList.push(id);
                            }
                        }
                    });
                    return usedList;
                }
        }
    }
    /**
     * 查询指定的资源的 meta
     * @param uuidOrURLOrPath 资源的唯一标识符
     */
    queryAssetMeta(uuidOrURLOrPath) {
        if (!uuidOrURLOrPath || typeof uuidOrURLOrPath !== 'string') {
            return null;
        }
        let uuid = uuidOrURLOrPath;
        if (uuidOrURLOrPath.startsWith('db://')) {
            const name = uuidOrURLOrPath.substr(5);
            if (asset_db_2.default.assetDBMap[name]) {
                // @ts-ignore DB 数据库并不存在 meta 理论上并不需要返回，但旧版本已支持
                return {
                    // displayName: name,
                    files: [],
                    // id: '',
                    imported: true,
                    importer: 'database',
                    // name: '',
                    subMetas: {},
                    userData: {},
                    uuid: uuidOrURLOrPath,
                    ver: '1.0.0',
                };
            }
            uuid = (0, utils_1.url2uuid)(uuidOrURLOrPath);
        }
        const asset = (0, asset_db_1.queryAsset)(uuid);
        if (!asset) {
            return null;
        }
        return asset.meta;
    }
    /**
     * 查询指定的资源以及对应 meta 的 mtime
     * @param uuid 资源的唯一标识符
     */
    queryAssetMtime(uuid) {
        if (!uuid || typeof uuid !== 'string') {
            return null;
        }
        for (const name in asset_db_2.default.assetDBMap) {
            if (!(name in asset_db_2.default.assetDBMap)) {
                continue;
            }
            const database = asset_db_2.default.assetDBMap[name];
            if (!database) {
                continue;
            }
            const asset = database.getAsset(uuid);
            if (asset) {
                const info = database.infoManager.get(asset.source);
                return info ? info.time : null;
            }
        }
        return null;
    }
    queryUUID(urlOrPath) {
        if (!urlOrPath || typeof urlOrPath !== 'string') {
            return null;
        }
        if (urlOrPath.startsWith('db://')) {
            const name = urlOrPath.substr(5);
            if (asset_db_2.default.assetDBMap[name]) {
                return `db://${name}`;
            }
            const uuid = (0, utils_1.url2uuid)(urlOrPath);
            if (uuid) {
                return uuid;
            }
        }
        try {
            return (0, asset_db_1.queryUUID)(urlOrPath);
        }
        catch (error) {
            return null;
        }
    }
    /**
     * db 根节点不是有效的 asset 类型资源
     * 这里伪造一份它的数据信息
     * @param name db name
     */
    queryDBAssetInfo(name) {
        const dbInfo = asset_db_2.default.assetDBInfo[name];
        if (!dbInfo) {
            return null;
        }
        const info = {
            name,
            displayName: name || '',
            source: `db://${name}`,
            loadUrl: `db://${name}`,
            url: `db://${name}`,
            file: dbInfo.target, // 实际磁盘路径
            uuid: `db://${name}`,
            importer: 'database',
            imported: true,
            invalid: false,
            type: 'cce.Database',
            isDirectory: false,
            library: {},
            subAssets: {},
            readonly: dbInfo.readonly,
        };
        return info;
    }
    queryUrl(uuidOrPath) {
        if (!uuidOrPath || typeof uuidOrPath !== 'string') {
            throw new Error('parameter error');
        }
        // 根路径 /assets, /internal 对应的 url 模拟数据
        const name = uuidOrPath.substr(asset_config_1.default.data.root.length + 1);
        if (asset_db_2.default.assetDBMap[name]) {
            return `db://${name}`;
        }
        return (0, asset_db_1.queryUrl)(uuidOrPath);
    }
    queryPath(urlOrUuid) {
        if (!urlOrUuid || typeof urlOrUuid !== 'string') {
            return '';
        }
        if (urlOrUuid.startsWith('db://')) {
            const name = urlOrUuid.substr(5);
            if (asset_db_2.default.assetDBMap[name]) {
                return asset_db_2.default.assetDBMap[name].options.target;
            }
            const uuid = (0, utils_1.url2uuid)(urlOrUuid);
            if (uuid) {
                return (0, asset_db_1.queryPath)(uuid);
            }
        }
        return (0, asset_db_1.queryPath)(urlOrUuid);
    }
    generateAvailableURL(url) {
        if (!url || typeof url !== 'string') {
            return '';
        }
        const path = (0, asset_db_1.queryPath)(url);
        if (!path) {
            return '';
        }
        else if (!(0, fs_extra_1.existsSync)(path)) {
            return url;
        }
        const newPath = utils_2.default.File.getName(path);
        return (0, asset_db_1.queryUrl)(newPath);
    }
}
const assetQuery = new AssetQueryManager();
// 允许使用全局变量去查询 db 的一些数据信息
if (!globalThis.assetQuery) {
    globalThis.assetQuery = assetQuery;
}
exports.default = assetQuery;
// 根据资源类型筛选
const TYPES = {
    scripts: ['.js', '.ts'],
    scene: ['.scene'],
    effect: ['.effect'],
    image: ['.jpg', '.png', '.jpeg', '.webp', '.tga'],
};
function searchAssets(filterHandlerInfos, assets, resultAssets = []) {
    if (!filterHandlerInfos.length) {
        return assets;
    }
    assets.forEach((asset) => {
        if (asset.subAssets && Object.keys(asset.subAssets).length > 0) {
            searchAssets(filterHandlerInfos, Object.values(asset.subAssets), resultAssets);
        }
        const unMatch = filterHandlerInfos.some((filterHandlerInfo) => {
            if (filterHandlerInfo.value === undefined) {
                return false;
            }
            return !filterHandlerInfo.handler(filterHandlerInfo.value, asset);
        });
        if (!unMatch) {
            resultAssets.push(asset);
        }
    });
    return resultAssets;
}
function filterUserDataInfo(userDataFilters, asset) {
    return !Object.keys(userDataFilters).some((key) => userDataFilters[key] !== asset.meta.userData[key]);
}
const FilterHandlerInfos = [{
        name: 'ccType',
        handler: (ccTypes, asset) => {
            return ccTypes.includes(assetQuery.queryAssetProperty(asset, 'type'));
        },
        resolve: (value) => {
            if (typeof value === 'string') {
                if (typeof value === 'string') {
                    return [value.trim()];
                }
                else if (Array.isArray(value)) {
                    return value;
                }
                else {
                    return undefined;
                }
            }
            return value;
        },
    }, {
        name: 'pattern',
        handler: (value, asset) => {
            const loadUrl = assetQuery.queryAssetProperty(asset, 'loadUrl');
            const url = assetQuery.queryAssetProperty(asset, 'url');
            return (0, minimatch_1.default)(loadUrl, value) || (0, minimatch_1.default)(url, value);
        },
        resolve: (value) => {
            return typeof value === 'string' ? value : undefined;
        },
    }, {
        name: 'importer',
        handler: (importers, asset) => {
            return importers.includes(asset.meta.importer);
        },
        resolve: (value) => {
            if (typeof value === 'string') {
                if (typeof value === 'string') {
                    return [value.trim()];
                }
                else if (Array.isArray(value)) {
                    return value;
                }
                else {
                    return;
                }
            }
        },
    }, {
        name: 'isBundle',
        handler: (value, asset) => {
            return (!!assetQuery.queryAssetProperty(asset, 'isBundle')) === value;
        },
    }, {
        name: 'extname',
        handler: (extensionNames, asset) => {
            const extension = (0, path_1.extname)(asset.source).toLowerCase();
            if (extensionNames.includes(extension) && !/\.d\.ts$/.test(asset.source)) {
                return true;
            }
            return false;
        },
        resolve(value) {
            if (typeof value === 'string') {
                return [value.trim().toLocaleLowerCase()];
            }
            else if (Array.isArray(value)) {
                return value.map(name => name.trim().toLocaleLowerCase());
            }
            else {
                return;
            }
        },
    }, {
        name: 'userData',
        handler: (value, asset) => {
            return filterUserDataInfo(value, asset);
        },
    }, {
        name: 'type',
        handler: (types, asset) => {
            return types.includes((0, path_1.extname)(asset.source)) && !/\.d\.ts$/.test(asset.source);
        },
        resolve: (value) => {
            const types = TYPES[value];
            if (!types) {
                return;
            }
            console.warn(i18n_1.default.t('assets.deprecated_tip', {
                oldName: 'options.type',
                newName: 'options.ccType',
                version: '3.8.0',
            }));
            return types;
        },
    }];
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicXVlcnkuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvbWFuYWdlci9xdWVyeS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7OztBQW13QkEsb0NBd0JDO0FBM3hCRCw4Q0FBb0g7QUFDcEgsK0JBQXFEO0FBSXJELG9DQUFzRTtBQUN0RSwwREFBd0M7QUFDeEMsb0VBQWtEO0FBQ2xELGdFQUFxQztBQUNyQywyREFBbUM7QUFDbkMsbUVBQTBDO0FBQzFDLDBEQUFrQztBQUNsQyw2REFBcUM7QUFDckMsdUNBQXNDO0FBTXRDLE1BQU0saUJBQWlCO0lBRW5COzs7Ozs7O09BT0c7SUFDSCxLQUFLLENBQUMsc0JBQXNCLENBQUMsU0FBaUIsRUFBRSxPQUF1QixPQUFPO1FBQzFFLE1BQU0sS0FBSyxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUMsU0FBUyxDQUFDLENBQUM7UUFDekMsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ1QsT0FBTyxFQUFFLENBQUM7UUFDZCxDQUFDO1FBQ0QsSUFBSSxLQUFLLEdBQWEsRUFBRSxDQUFDO1FBQ3pCLElBQUksQ0FBQyxPQUFPLEVBQUUsS0FBSyxDQUFDLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDbEMsS0FBSyxHQUFHLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxLQUFLLEVBQUUsU0FBUyxDQUFDLENBQUM7UUFDdEQsQ0FBQztRQUNELElBQUksQ0FBQyxRQUFRLEVBQUUsS0FBSyxDQUFDLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDbkMsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLGtCQUFrQixDQUFDLEtBQUssRUFBRSxNQUFNLENBQUMsQ0FBQztZQUN0RCxJQUFJLE1BQU0sS0FBSyxXQUFXLEVBQUUsQ0FBQztnQkFDekIsaUJBQWlCO2dCQUNqQiwySEFBMkg7Z0JBQzNILHdEQUF3RDtZQUM1RCxDQUFDO2lCQUFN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Qyx1QkFBdUIsRUFBRTtnQkFDekMsT0FBTyxFQUFFLGNBQWM7Z0JBQ3ZCLE9BQU8sRUFBRSxnQkFBZ0I7Z0JBQ3pCLE9BQU8sRUFBRSxPQUFPO2FBQ25CLENBQUMsQ0FBQyxDQUFDO1lBQ0osT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztLQUNKLENBQUMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IHF1ZXJ5VVVJRCwgcXVlcnlBc3NldCwgVmlydHVhbEFzc2V0LCBBc3NldERCLCBxdWVyeVVybCwgQXNzZXQsIGZvckVhY2gsIHF1ZXJ5UGF0aCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYic7XG5pbXBvcnQgeyBpc0Fic29sdXRlLCBiYXNlbmFtZSwgZXh0bmFtZSB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgUXVlcnlBc3NldFR5cGUsIElBc3NldCB9IGZyb20gJy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgQXNzZXRIYW5kbGVyVHlwZSwgSUFzc2V0SW5mbywgSUFzc2V0TWV0YSwgUXVlcnlBc3NldHNPcHRpb24gfSBmcm9tICcuLi9AdHlwZXMvcHVibGljJztcbmltcG9ydCB7IEZpbHRlclBsdWdpbk9wdGlvbnMsIElQbHVnaW5TY3JpcHRJbmZvIH0gZnJvbSAnLi4vLi4vc2NyaXB0aW5nL2ludGVyZmFjZSc7XG5pbXBvcnQgeyB1cmwydXVpZCwgbGliQXJyMk9iaiwgZ2V0RXh0ZW5kc0Zyb21DQ1R5cGUgfSBmcm9tICcuLi91dGlscyc7XG5pbXBvcnQgYXNzZXREQk1hbmFnZXIgZnJvbSAnLi9hc3NldC1kYic7XG5pbXBvcnQgYXNzZXRIYW5kbGVyTWFuYWdlciBmcm9tICcuL2Fzc2V0LWhhbmRsZXInO1xuaW1wb3J0IHNjcmlwdCBmcm9tICcuLi8uLi9zY3JpcHRpbmcnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vYmFzZS9pMThuJztcbmltcG9ydCBhc3NldENvbmZpZyBmcm9tICcuLi9hc3NldC1jb25maWcnO1xuaW1wb3J0IG1pbmltYXRjaCBmcm9tICdtaW5pbWF0Y2gnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IHsgZXhpc3RzU3luYyB9IGZyb20gJ2ZzLWV4dHJhJztcblxuZGVjbGFyZSBnbG9iYWwge1xuICAgIHZhciBhc3NldFF1ZXJ5OiBBc3NldFF1ZXJ5TWFuYWdlcjtcbn1cblxuY2xhc3MgQXNzZXRRdWVyeU1hbmFnZXIge1xuXG4gICAgLyoqXG4gICAgICogMS4g6LWE5rqQL+iEmuacrCB1dWlkLCBhc3NldCAtPiB1dWlkIOS+nei1lueahOaZrumAmui1hOa6kOWIl+ihqFxuICAgICAqIDIuIOi1hOa6kCB1dWlkLCBzY3JpcHQgLT4gdXVpZCDkvp3otZbnmoTohJrmnKzliJfooahcbiAgICAgKiAzLiDohJrmnKwgdXVpZCwgc2NyaXB0IC0+IHV1aWQg6ISa5pys5L6d6LWW55qE6ISa5pys5YiX6KGoXG4gICAgICogQHBhcmFtIHV1aWRPclVSTFxuICAgICAqIEBwYXJhbSB0eXBlIFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIGFzeW5jIHF1ZXJ5QXNzZXREZXBlbmRlbmNpZXModXVpZE9yVVJMOiBzdHJpbmcsIHR5cGU6IFF1ZXJ5QXNzZXRUeXBlID0gJ2Fzc2V0Jykge1xuICAgICAgICBjb25zdCBhc3NldCA9IHRoaXMucXVlcnlBc3NldCh1dWlkT3JVUkwpO1xuICAgICAgICBpZiAoIWFzc2V0KSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgbGV0IHV1aWRzOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgICBpZiAoWydhc3NldCcsICdhbGwnXS5pbmNsdWRlcyh0eXBlKSkge1xuICAgICAgICAgICAgdXVpZHMgPSB0aGlzLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ2RlcGVuZHMnKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoWydzY3JpcHQnLCAnYWxsJ10uaW5jbHVkZXModHlwZSkpIHtcbiAgICAgICAgICAgIGNvbnN0IGNjVHlwZSA9IHRoaXMucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAndHlwZScpO1xuICAgICAgICAgICAgaWYgKGNjVHlwZSA9PT0gJ2NjLlNjcmlwdCcpIHtcbiAgICAgICAgICAgICAgICAvLyDov5Tlm57kvp3otZbohJrmnKznmoQgZGIgVVJMXG4gICAgICAgICAgICAgICAgLy8gY29uc3QgcGF0aExpc3Q6IHN0cmluZ1tdID0gYXdhaXQgRWRpdG9yLk1lc3NhZ2UucmVxdWVzdCgncHJvZ3JhbW1pbmcnLCAncGFja2VyLWRyaXZlci9xdWVyeS1zY3JpcHQtZGVwcycsIGFzc2V0LnNvdXJjZSk7XG4gICAgICAgICAgICAgICAgLy8gdXVpZHMucHVzaCguLi5wYXRoTGlzdC5tYXAocGF0aCA9PiBxdWVyeVVVSUQocGF0aCkpKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgdXVpZHMucHVzaCguLi50aGlzLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ2RlcGVuZFNjcmlwdHMnKSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHV1aWRzO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIDEuIOi1hOa6kC/ohJrmnKwgdXVpZCwgYXNzZXQgLT4g5L2/55SoIHV1aWQg55qE5pmu6YCa6LWE5rqQ5YiX6KGoXG4gICAgICogMi4g6LWE5rqQIHV1aWQsIHNjcmlwdCAtPiDkvb/nlKggdXVpZCDnmoTohJrmnKzliJfooahcbiAgICAgKiAzLiDohJrmnKwgdXVpZO+8jHNjcmlwdCAtPiDkvb/nlKjmraQgdXVpZCDohJrmnKznmoTohJrmnKzliJfooahcbiAgICAgKiBAcGFyYW0gdXVpZE9yVVJMIFxuICAgICAqIEBwYXJhbSB0eXBlIFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIGFzeW5jIHF1ZXJ5QXNzZXRVc2Vycyh1dWlkT3JVUkw6IHN0cmluZywgdHlwZTogUXVlcnlBc3NldFR5cGUgPSAnYXNzZXQnKTogUHJvbWlzZTxzdHJpbmdbXT4ge1xuICAgICAgICBjb25zdCBhc3NldCA9IHRoaXMucXVlcnlBc3NldCh1dWlkT3JVUkwpO1xuICAgICAgICBpZiAoIWFzc2V0KSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2NUeXBlID0gdGhpcy5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd0eXBlJyk7XG4gICAgICAgIGxldCB1c2FnZXM6IHN0cmluZ1tdID0gW107XG5cbiAgICAgICAgaWYgKFsnYXNzZXQnLCAnYWxsJ10uaW5jbHVkZXModHlwZSkpIHtcbiAgICAgICAgICAgIGlmIChjY1R5cGUgPT09ICdjYy5TY3JpcHQnKSB7XG4gICAgICAgICAgICAgICAgdXNhZ2VzID0gdGhpcy5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICdkZXBlbmRlZFNjcmlwdHMnKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgdXNhZ2VzID0gdGhpcy5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICdkZXBlbmRlZHMnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChbJ3NjcmlwdCcsICdhbGwnXS5pbmNsdWRlcyh0eXBlKSkge1xuICAgICAgICAgICAgaWYgKGNjVHlwZSA9PT0gJ2NjLlNjcmlwdCcpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBwYXRoTGlzdDogc3RyaW5nW10gPSBhd2FpdCBzY3JpcHQucXVlcnlTY3JpcHRVc2Vycyhhc3NldC5zb3VyY2UpO1xuICAgICAgICAgICAgICAgIHBhdGhMaXN0LmZvckVhY2gocGF0aCA9PiB1c2FnZXMucHVzaChxdWVyeVVVSUQocGF0aCkpKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8g5p+l6K+i5L6d6LWW5q2k6LWE5rqQ55qE6ISa5pys77yM55uu5YmN5L6d6LWW5L+h5oGv6YO96K6w5b2V5Zyo5Zy65pmv5LiK77yM5omA5Lul5a6e6ZmF5LiK5bm25rKh5pyJ6ISa5pys5Lya5L6d6LWW6LWE5rqQ77yM5Luj56CB5YaZ5q275piv5peg5rOV5p+l6K+i55qEXG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gdXNhZ2VzO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS8oOWFpeS4gOS4qiB1dWlkIOaIluiAhSB1cmwg5oiW6ICF57ud5a+56Lev5b6E77yM5p+l6K+i5oyH5ZCR55qE6LWE5rqQXG4gICAgICogQHBhcmFtIHV1aWRPclVSTE9yUGF0aFxuICAgICAqL1xuICAgIHF1ZXJ5QXNzZXQodXVpZE9yVVJMT3JQYXRoOiBzdHJpbmcpOiBJQXNzZXQgfCBudWxsIHtcbiAgICAgICAgY29uc3QgdXVpZCA9IHV0aWxzLlVVSUQuaXNVVUlEKHV1aWRPclVSTE9yUGF0aCkgPyB1dWlkT3JVUkxPclBhdGggOiB0aGlzLnF1ZXJ5VVVJRCh1dWlkT3JVUkxPclBhdGgpO1xuICAgICAgICBmb3IgKGNvbnN0IG5hbWUgaW4gYXNzZXREQk1hbmFnZXIuYXNzZXREQk1hcCkge1xuICAgICAgICAgICAgY29uc3QgZGF0YWJhc2UgPSBhc3NldERCTWFuYWdlci5hc3NldERCTWFwW25hbWVdO1xuICAgICAgICAgICAgaWYgKCFkYXRhYmFzZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyDmn6Xmib7nmoTmmK/mlbDmja7lupMsIOeUseS6juaVsOaNruW6k+eahOWNleadoeaVsOaNruS4jeWcqCBkYXRhYmFzZSDph4zvvIzmiYDku6XpnIDopoHov5nph4zljZXni6zov5Tlm55cbiAgICAgICAgICAgIGlmICh1dWlkID09PSBgZGI6Ly8ke25hbWV9YCkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgIGRpc3BsYXlOYW1lOiAnJyxcbiAgICAgICAgICAgICAgICAgICAgYmFzZW5hbWU6IG5hbWUsXG4gICAgICAgICAgICAgICAgICAgIGV4dG5hbWU6ICcnLFxuICAgICAgICAgICAgICAgICAgICBpbXBvcnRlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgICAgc291cmNlOiBgZGI6Ly8ke25hbWV9YCxcbiAgICAgICAgICAgICAgICAgICAgc3ViQXNzZXRzOiB7fSxcbiAgICAgICAgICAgICAgICAgICAgbGlicmFyeTogJycsXG4gICAgICAgICAgICAgICAgICAgIHBhcmVudDogbnVsbCxcbiAgICAgICAgICAgICAgICAgICAgdXNlckRhdGE6IHt9LFxuICAgICAgICAgICAgICAgICAgICBpc0RpcmVjdG9yeSgpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICAgICAgdXVpZDogYGRiOi8vJHtuYW1lfWAsXG4gICAgICAgICAgICAgICAgICAgIG1ldGE6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHZlcjogJzEuMC4wJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIHV1aWQ6IGBkYjovLyR7bmFtZX1gLFxuICAgICAgICAgICAgICAgICAgICAgICAgbmFtZTogbmFtZSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBuYW1lLFxuICAgICAgICAgICAgICAgICAgICAgICAgc3ViTWV0YXM6IHt9LFxuICAgICAgICAgICAgICAgICAgICAgICAgdXNlckRhdGE6IHt9LFxuICAgICAgICAgICAgICAgICAgICAgICAgaW1wb3J0ZXI6ICdkYXRhYmFzZScsXG4gICAgICAgICAgICAgICAgICAgICAgICBpbXBvcnRlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGZpbGVzOiBbXSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGRpc3BsYXlOYW1lOiAnJyxcbiAgICAgICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB9IGFzIHVua25vd24gYXMgSUFzc2V0O1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBhc3NldCA9IGRhdGFiYXNlLmdldEFzc2V0KHV1aWQgfHwgJycpO1xuICAgICAgICAgICAgaWYgKGFzc2V0KSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGFzc2V0IGFzIHVua25vd24gYXMgSUFzc2V0O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cblxuICAgIHF1ZXJ5QXNzZXRJbmZvKHVybE9yVVVJRE9yUGF0aDogc3RyaW5nLCBkYXRhS2V5cz86IChrZXlvZiBJQXNzZXRJbmZvKVtdKTogSUFzc2V0SW5mbyB8IG51bGwge1xuICAgICAgICBpZiAoIXVybE9yVVVJRE9yUGF0aCB8fCB0eXBlb2YgdXJsT3JVVUlET3JQYXRoICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdwYXJhbWV0ZXIgZXJyb3InKTtcbiAgICAgICAgfVxuICAgICAgICBsZXQgdXVpZCA9ICcnO1xuXG4gICAgICAgIGlmICh1cmxPclVVSURPclBhdGguc3RhcnRzV2l0aCgnZGI6Ly8nKSkge1xuICAgICAgICAgICAgY29uc3QgbmFtZSA9IHVybE9yVVVJRE9yUGF0aC5zdWJzdHIoNSk7XG4gICAgICAgICAgICBpZiAoYXNzZXREQk1hbmFnZXIuYXNzZXREQk1hcFtuYW1lXSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLnF1ZXJ5REJBc3NldEluZm8obmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB1dWlkID0gdXJsMnV1aWQodXJsT3JVVUlET3JQYXRoKTtcbiAgICAgICAgfSBlbHNlIGlmIChpc0Fic29sdXRlKHVybE9yVVVJRE9yUGF0aCkpIHtcbiAgICAgICAgICAgIGZvciAoY29uc3QgbmFtZSBpbiBhc3NldERCTWFuYWdlci5hc3NldERCTWFwKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgZGF0YWJhc2UgPSBhc3NldERCTWFuYWdlci5hc3NldERCTWFwW25hbWVdO1xuICAgICAgICAgICAgICAgIGlmICghZGF0YWJhc2UpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGlmIChkYXRhYmFzZS5wYXRoMmFzc2V0Lmhhcyh1cmxPclVVSURPclBhdGgpKSB7XG4gICAgICAgICAgICAgICAgICAgIHV1aWQgPSBkYXRhYmFzZS5wYXRoMmFzc2V0LmdldCh1cmxPclVVSURPclBhdGgpIS51dWlkO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB1dWlkID0gdXJsT3JVVUlET3JQYXRoO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCF1dWlkKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB0aGlzLnF1ZXJ5QXNzZXRJbmZvQnlVVUlEKHV1aWQsIGRhdGFLZXlzKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmn6Xor6LmjIflrprotYTmupDnmoTkv6Hmga9cbiAgICAgKiBAcGFyYW0gdXVpZCDotYTmupDnmoTllK/kuIDmoIfor4bnrKZcbiAgICAgKiBAcGFyYW0gZGF0YUtleXMg6LWE5rqQ6L6T5Ye65Y+v6YCJ6aG5XG4gICAgICovXG4gICAgcXVlcnlBc3NldEluZm9CeVVVSUQodXVpZDogc3RyaW5nLCBkYXRhS2V5cz86IChrZXlvZiBJQXNzZXRJbmZvKVtdKTogSUFzc2V0SW5mbyB8IG51bGwge1xuICAgICAgICBpZiAoIXV1aWQpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIOafpeivoui1hOa6kFxuICAgICAgICBjb25zdCBhc3NldCA9IHF1ZXJ5QXNzZXQodXVpZCk7XG4gICAgICAgIGlmICghYXNzZXQpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHRoaXMuZW5jb2RlQXNzZXQoYXNzZXQsIGRhdGFLZXlzKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmoLnmja7mj5DkvpvnmoQgb3B0aW9ucyDmn6Xor6Llr7nlupTnmoTotYTmupDmlbDnu4Qo5LiN5YyF5ZCr5pWw5o2u5bqT5a+56LGhKVxuICAgICAqIEBwYXJhbSBvcHRpb25zIOaQnOe0oumFjee9rlxuICAgICAqIEBwYXJhbSBkYXRhS2V5cyDmjIflrprpnIDopoHnmoTotYTmupDkv6Hmga/lrZfmrrVcbiAgICAgKi9cbiAgICBxdWVyeUFzc2V0SW5mb3Mob3B0aW9ucz86IFF1ZXJ5QXNzZXRzT3B0aW9uLCBkYXRhS2V5cz86IChrZXlvZiBJQXNzZXRJbmZvKVtdKTogSUFzc2V0SW5mb1tdIHtcbiAgICAgICAgbGV0IGFsbEFzc2V0czogSUFzc2V0W10gPSBbXTtcbiAgICAgICAgY29uc3QgZGJJbmZvczogSUFzc2V0SW5mb1tdID0gW107XG4gICAgICAgIC8vIOW+queOr+avj+S4gOS4quW3sue7j+WQr+WKqOeahCBkYXRhYmFzZVxuICAgICAgICBmb3IgKGNvbnN0IG5hbWUgaW4gYXNzZXREQk1hbmFnZXIuYXNzZXREQk1hcCkge1xuICAgICAgICAgICAgY29uc3QgZGF0YWJhc2UgPSBhc3NldERCTWFuYWdlci5hc3NldERCTWFwW25hbWVdO1xuICAgICAgICAgICAgYWxsQXNzZXRzID0gYWxsQXNzZXRzLmNvbmNhdChBcnJheS5mcm9tKGRhdGFiYXNlLnV1aWQyYXNzZXQudmFsdWVzKCkpKTtcbiAgICAgICAgICAgIGRiSW5mb3MucHVzaCh0aGlzLnF1ZXJ5REJBc3NldEluZm8obmFtZSkhKTtcbiAgICAgICAgfVxuICAgICAgICBsZXQgZmlsdGVyQXNzZXRzOiBJQXNzZXRbXSA9IGFsbEFzc2V0cztcbiAgICAgICAgaWYgKG9wdGlvbnMpIHtcbiAgICAgICAgICAgIGlmIChvcHRpb25zLmlzQnVuZGxlKSB7XG4gICAgICAgICAgICAgICAgLy8g5YW85a655pen54mI5pys5L2/55SoIGlzQnVuZGxlIOafpeivouS8mum7mOiupOW4puS4iiBtZXRhIOeahOihjOS4ulxuICAgICAgICAgICAgICAgIGRhdGFLZXlzID0gKGRhdGFLZXlzIHx8IFtdKS5jb25jYXQoWydtZXRhJ10pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8g5qC55o2u6YCJ6aG5562b6YCJ6L+H5ruk55qE5Ye95pWw5L+h5oGvXG4gICAgICAgICAgICBjb25zdCBmaWx0ZXJJbmZvcyA9IEZpbHRlckhhbmRsZXJJbmZvcy5maWx0ZXIoaW5mbyA9PiB7XG4gICAgICAgICAgICAgICAgaW5mby52YWx1ZSA9IG9wdGlvbnNbaW5mby5uYW1lXTtcbiAgICAgICAgICAgICAgICBpZiAoaW5mby5yZXNvbHZlKSB7XG4gICAgICAgICAgICAgICAgICAgIGluZm8udmFsdWUgPSBpbmZvLnJlc29sdmUoaW5mby52YWx1ZSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGlmIChpbmZvLnZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgZmlsdGVyQXNzZXRzID0gc2VhcmNoQXNzZXRzKGZpbHRlckluZm9zLCBhbGxBc3NldHMpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IGZpbHRlckFzc2V0cy5tYXAoKGFzc2V0KSA9PiB0aGlzLmVuY29kZUFzc2V0KGFzc2V0LCBkYXRhS2V5cykpO1xuICAgICAgICBpZiAoIW9wdGlvbnMgfHwgKGFsbEFzc2V0cy5sZW5ndGggJiYgYWxsQXNzZXRzLmxlbmd0aCA9PT0gcmVzdWx0Lmxlbmd0aCkpIHtcbiAgICAgICAgICAgIC8vIOaXoOaViOi/h+a7pOadoeS7tuaIluiAheafpeivouWFqOmDqOi1hOa6kOaXtumcgOimgeWMheWQq+m7mOiupCBkYiDnmoTotYTmupDvvIzkuLvopoHkuLrkuoblhbzlrrnml6fniYjmnKznmoTmjqXlj6PooYzkuLrvvIzmraPluLjotYTmupDmn6Xor6LlupTor6XkuI3ljIXlkKvmlbDmja7lupPlr7nosaFcbiAgICAgICAgICAgIHJldHVybiByZXN1bHQuY29uY2F0KGRiSW5mb3MpO1xuICAgICAgICB9IGVsc2UgaWYgKG9wdGlvbnMucGF0dGVybiAmJiBPYmplY3Qua2V5cyhvcHRpb25zKS5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgICAgIC8vIOWtmOWcqCBwYXR0ZXJuIOWPguaVsOaXtu+8jOmcgOimgeWMheWQq+aVsOaNruW6k+Wvueixoe+8jOS4u+imgeaYr+WFvOWuueaXp+eJiOacrOihjOS4ulxuICAgICAgICAgICAgcmV0dXJuIGRiSW5mb3MuZmlsdGVyKChkYikgPT4ge1xuICAgICAgICAgICAgICAgIHJldHVybiBtaW5pbWF0Y2goZGIudXJsLCBvcHRpb25zLnBhdHRlcm4hKTtcbiAgICAgICAgICAgIH0pLmNvbmNhdChyZXN1bHQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHF1ZXJ5QXNzZXRzKG9wdGlvbnM6IFF1ZXJ5QXNzZXRzT3B0aW9uID0ge30pIHtcbiAgICAgICAgaWYgKHR5cGVvZiBvcHRpb25zICE9PSAnb2JqZWN0JyB8fCBBcnJheS5pc0FycmF5KG9wdGlvbnMpKSB7XG4gICAgICAgICAgICBvcHRpb25zID0ge307XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgYXNzZXRzOiBJQXNzZXRbXSA9IFtdO1xuICAgICAgICAvLyDlvqrnjq/mr4/kuIDkuKrlt7Lnu4/lkK/liqjnmoQgZGF0YWJhc2VcbiAgICAgICAgZm9yIChjb25zdCBuYW1lIGluIGFzc2V0REJNYW5hZ2VyLmFzc2V0REJNYXApIHtcbiAgICAgICAgICAgIGlmICghKG5hbWUgaW4gYXNzZXREQk1hbmFnZXIuYXNzZXREQk1hcCkpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgZGF0YWJhc2UgPSBhc3NldERCTWFuYWdlci5hc3NldERCTWFwW25hbWVdO1xuICAgICAgICAgICAgYXNzZXRzID0gYXNzZXRzLmNvbmNhdChBcnJheS5mcm9tKGRhdGFiYXNlLnV1aWQyYXNzZXQudmFsdWVzKCkpKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChvcHRpb25zKSB7XG4gICAgICAgICAgICAvLyDmoLnmja7pgInpobnnrZvpgInov4fmu6TnmoTlh73mlbDkv6Hmga9cbiAgICAgICAgICAgIGNvbnN0IGZpbHRlckluZm9zID0gRmlsdGVySGFuZGxlckluZm9zLmZpbHRlcihpbmZvID0+IHtcbiAgICAgICAgICAgICAgICBpbmZvLnZhbHVlID0gb3B0aW9uc1tpbmZvLm5hbWVdO1xuICAgICAgICAgICAgICAgIGlmIChpbmZvLnJlc29sdmUpIHtcbiAgICAgICAgICAgICAgICAgICAgaW5mby52YWx1ZSA9IGluZm8ucmVzb2x2ZShpbmZvLnZhbHVlKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaWYgKGluZm8udmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBhc3NldHMgPSBzZWFyY2hBc3NldHMoZmlsdGVySW5mb3MsIGFzc2V0cyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGFzc2V0cztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmn6Xor6LnrKblkIjmn5DkuKrnrZvpgInop4TliJnnmoTmjpLluo/lkI7nmoTmj5Lku7bohJrmnKzliJfooahcbiAgICAgKiBAcGFyYW0gZmlsdGVyT3B0aW9ucyBcbiAgICAgKiBAcmV0dXJuc1xuICAgICAqL1xuICAgIHF1ZXJ5U29ydGVkUGx1Z2lucyhmaWx0ZXJPcHRpb25zOiBGaWx0ZXJQbHVnaW5PcHRpb25zID0ge30pOiBJUGx1Z2luU2NyaXB0SW5mb1tdIHtcbiAgICAgICAgY29uc3QgcGx1Z2lucyA9IHRoaXMucXVlcnlBc3NldEluZm9zKHtcbiAgICAgICAgICAgIGNjVHlwZTogJ2NjLlNjcmlwdCcsXG4gICAgICAgICAgICB1c2VyRGF0YToge1xuICAgICAgICAgICAgICAgIC4uLmZpbHRlck9wdGlvbnMsXG4gICAgICAgICAgICAgICAgaXNQbHVnaW46IHRydWUsXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LCBbJ25hbWUnXSk7XG4gICAgICAgIGlmICghcGx1Z2lucy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIDEuIOWFiOaMieeFp+m7mOiupOaPkuS7tuiEmuacrOeahOaOkuW6j+inhOWIme+8jOWPluaPkuS7tuiEmuacrOWQjeensOaOkuW6j1xuICAgICAgICBwbHVnaW5zLnNvcnQoKGEsIGIpID0+IGEubmFtZS5sb2NhbGVDb21wYXJlKGIubmFtZSkpO1xuXG4gICAgICAgIC8vIDIuIOagueaNrumhueebruiuvue9ruWGhemFjee9ruWlveeahOiEmuacrOS8mOWFiOe6p+mhuuW6j++8jOiwg+aVtOWOn+acieeahOiEmuacrOaOkuW6j1xuICAgICAgICBjb25zdCBzb3J0ZWQ6IHN0cmluZ1tdID0gYXNzZXRDb25maWcuZGF0YS5zb3J0aW5nUGx1Z2luO1xuICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShzb3J0ZWQpICYmIHNvcnRlZC5sZW5ndGgpIHtcbiAgICAgICAgICAgIC8vIOi/h+a7pOaOieeUqOaIt+mFjee9ruaOkuW6j+S4reS4jeespuWQiOW9k+WJjeeOr+Wig+aIluiAheivtOS4jeWtmOWcqOeahOaPkuS7tuiEmuacrFxuICAgICAgICAgICAgY29uc3QgZmlsdGVyU29ydGVkID0gc29ydGVkLmZpbHRlcigodXVpZCkgPT4gcGx1Z2lucy5maW5kKGluZm8gPT4gaW5mby51dWlkID09PSB1dWlkKSk7XG4gICAgICAgICAgICAvLyDlgJLluo/lpITnkIbkuLvopoHmmK/kuLrkuoblhbzlrrkgMzgzIOS5i+WJjeeahOWkhOeQhuinhOWIme+8jOS/neaMgeS4gOiHtOeahOe7k+aenOihjOS4uuOAgumhuuW6j+aOkue7k+aenOacieW3ruW8guOAglxuICAgICAgICAgICAgZmlsdGVyU29ydGVkLnJldmVyc2UoKS5yZWR1Y2UoKHByZUluZGV4LCBjdXJyZW50KSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgY3VycmVudEluZGV4ID0gcGx1Z2lucy5maW5kSW5kZXgoKGluZm8pID0+IGluZm8udXVpZCA9PT0gY3VycmVudCk7XG4gICAgICAgICAgICAgICAgaWYgKGN1cnJlbnRJbmRleCA+IHByZUluZGV4KSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHNjcmlwdHMgPSBwbHVnaW5zLnNwbGljZShjdXJyZW50SW5kZXgsIDEpO1xuICAgICAgICAgICAgICAgICAgICBwbHVnaW5zLnNwbGljZShwcmVJbmRleCwgMCwgc2NyaXB0c1swXSk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBwcmVJbmRleDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuIGN1cnJlbnRJbmRleDtcbiAgICAgICAgICAgIH0sIHBsdWdpbnMubGVuZ3RoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBwbHVnaW5zLm1hcCgoYXNzZXQpID0+IHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgdXVpZDogYXNzZXQudXVpZCxcbiAgICAgICAgICAgICAgICBmaWxlOiBhc3NldC5saWJyYXJ5WycuanMnXSxcbiAgICAgICAgICAgICAgICB1cmw6IGFzc2V0LnVybCxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0pO1xuICAgIH1cblxuXG4gICAgLyoqXG4gICAgICog5bCG5LiA5LiqIEFzc2V0IOi9rOaIkCBpbmZvIOWvueixoVxuICAgICAqIEBwYXJhbSBkYXRhYmFzZVxuICAgICAqIEBwYXJhbSBhc3NldFxuICAgICAqIEBwYXJhbSBpbnZhbGlkIOaYr+WQpuaYr+aXoOaViOeahOi1hOa6kO+8jOS+i+WmguW3suiiq+WIoOmZpOeahOi1hOa6kFxuICAgICAqL1xuICAgIGVuY29kZUFzc2V0KGFzc2V0OiBJQXNzZXQsIGRhdGFLZXlzOiAoa2V5b2YgSUFzc2V0SW5mbylbXSA9IFsnc3ViQXNzZXRzJywgJ2Rpc3BsYXlOYW1lJ10sIGludmFsaWQgPSBmYWxzZSkge1xuICAgICAgICBsZXQgbmFtZSA9ICcnO1xuICAgICAgICBsZXQgc291cmNlID0gJyc7XG4gICAgICAgIGxldCBmaWxlID0gJyc7XG4gICAgICAgIGNvbnN0IGRhdGFiYXNlID0gYXNzZXQuX2Fzc2V0REI7XG4gICAgICAgIGlmIChhc3NldC51dWlkID09PSBhc3NldC5zb3VyY2UgfHwgKGFzc2V0IGluc3RhbmNlb2YgQXNzZXQgJiYgYXNzZXQuc291cmNlKSkge1xuICAgICAgICAgICAgbmFtZSA9IGJhc2VuYW1lKGFzc2V0LnNvdXJjZSk7XG4gICAgICAgICAgICBzb3VyY2UgPSBhc3NldERCTWFuYWdlci5wYXRoMnVybChhc3NldC5zb3VyY2UsIGRhdGFiYXNlLm9wdGlvbnMubmFtZSk7XG4gICAgICAgICAgICBmaWxlID0gYXNzZXQuc291cmNlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbmFtZSA9IGFzc2V0Ll9uYW1lO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGxvYWRVcmwgPSBuYW1lO1xuICAgICAgICBsZXQgdXJsID0gbmFtZTtcblxuICAgICAgICAvLyDms6jvvJphc3NldC51dWlkID09PSBhc3NldC5zb3VyY2Ug5pivIG1hYyDkuIrnmoQgZGI6Ly9hc3NldHNcbiAgICAgICAgaWYgKGFzc2V0LnV1aWQgPT09IGFzc2V0LnNvdXJjZSB8fCBhc3NldCBpbnN0YW5jZW9mIEFzc2V0KSB7XG4gICAgICAgICAgICB1cmwgPSBsb2FkVXJsID0gc291cmNlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbGV0IHBhcmVudDogQXNzZXQgfCBWaXJ0dWFsQXNzZXQgfCBudWxsID0gYXNzZXQucGFyZW50O1xuICAgICAgICAgICAgd2hpbGUgKHBhcmVudCAmJiAhKHBhcmVudCBpbnN0YW5jZW9mIEFzc2V0KSkge1xuICAgICAgICAgICAgICAgIGxvYWRVcmwgPSBgJHtwYXJlbnQuX25hbWV9LyR7bmFtZX1gO1xuICAgICAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBpZiAocGFyZW50IGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBleHQgPSBleHRuYW1lKHBhcmVudC5fc291cmNlKTtcbiAgICAgICAgICAgICAgICBjb25zdCB0ZW1wU291cmNlID0gYXNzZXREQk1hbmFnZXIucGF0aDJ1cmwocGFyZW50Ll9zb3VyY2UsIGRhdGFiYXNlLm9wdGlvbnMubmFtZSk7XG4gICAgICAgICAgICAgICAgdXJsID0gdGVtcFNvdXJjZSArICcvJyArIGxvYWRVcmw7XG4gICAgICAgICAgICAgICAgbG9hZFVybCA9IHRlbXBTb3VyY2Uuc3Vic3RyKDAsIHRlbXBTb3VyY2UubGVuZ3RoIC0gZXh0Lmxlbmd0aCkgKyAnLycgKyBsb2FkVXJsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGxldCBpc0RpcmVjdG9yeSA9IGZhbHNlO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgaXNEaXJlY3RvcnkgPSBhc3NldC5pc0RpcmVjdG9yeSgpO1xuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgaWYgKGludmFsaWQpIHtcbiAgICAgICAgICAgICAgICAvLyDooqvliKDpmaTnmoTotYTmupDmraTlpITmipvlvILluLjkuI3miqXplJlcbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGVycm9yKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpc0RpcmVjdG9yeSA9IGV4dG5hbWUoYXNzZXQuc291cmNlKSA9PT0gJyc7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFpc0RpcmVjdG9yeSkge1xuICAgICAgICAgICAgbG9hZFVybCA9IGxvYWRVcmwucmVwbGFjZSgvXFwuW14uL10rJC8sICcnKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGluZm86IElBc3NldEluZm8gPSB7XG4gICAgICAgICAgICBuYW1lLFxuICAgICAgICAgICAgZGlzcGxheU5hbWU6IGFzc2V0LmRpc3BsYXlOYW1lLFxuICAgICAgICAgICAgc291cmNlLFxuICAgICAgICAgICAgbG9hZFVybCwgLy8gbG9hZGVyIOWKoOi9veS9v+eUqOeahOi3r+W+hFxuICAgICAgICAgICAgdXJsLCAvLyDlrp7pmYXnmoTluKbmnInmianlsZXlkI3nmoTot6/lvoRcbiAgICAgICAgICAgIGZpbGUsIC8vIOWunumZheejgeebmOi3r+W+hFxuICAgICAgICAgICAgdXVpZDogYXNzZXQudXVpZCxcbiAgICAgICAgICAgIGltcG9ydGVyOiBhc3NldC5tZXRhLmltcG9ydGVyIGFzIEFzc2V0SGFuZGxlclR5cGUsXG4gICAgICAgICAgICBpbXBvcnRlZDogYXNzZXQubWV0YS5pbXBvcnRlZCwgLy8g5piv5ZCm57uT5p2f5a+85YWl6L+H56iLXG4gICAgICAgICAgICBpbnZhbGlkOiBhc3NldC5pbnZhbGlkLCAvLyDmmK/lkKblr7zlhaXmiJDlip9cbiAgICAgICAgICAgIHR5cGU6IHRoaXMucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAndHlwZScpLFxuICAgICAgICAgICAgaXNEaXJlY3RvcnksXG4gICAgICAgICAgICByZWFkb25seTogZGF0YWJhc2Uub3B0aW9ucy5yZWFkb25seSxcbiAgICAgICAgICAgIGxpYnJhcnk6IGxpYkFycjJPYmooYXNzZXQpLFxuICAgICAgICB9O1xuXG4gICAgICAgIGRhdGFLZXlzLmZvckVhY2goKGtleSkgPT4ge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZSAyMzIyXG4gICAgICAgICAgICBpbmZvW2tleV0gPSB0aGlzLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwga2V5KSA/PyBpbmZvW2tleV07XG4gICAgICAgIH0pO1xuXG4gICAgICAgIC8vIOayoeacieaYvuekuuaMh+WumuiOt+WPliBpc0J1bmRsZSDlrZfmrrXml7bvvIzpu5jorqTlj6rmnIkgYnVuZGxlIOaWh+S7tuWkueaJjeS8muWKoOS4iuagh+iusFxuICAgICAgICBpZiAoIWRhdGFLZXlzLmluY2x1ZGVzKCdpc0J1bmRsZScpKSB7XG4gICAgICAgICAgICBjb25zdCB2YWx1ZSA9IHRoaXMucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAnaXNCdW5kbGUnKTtcbiAgICAgICAgICAgIGlmICh2YWx1ZSkge1xuICAgICAgICAgICAgICAgIGluZm8uaXNCdW5kbGUgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGRhdGFLZXlzLmluY2x1ZGVzKCdwYXJlbnQnKSAmJiBhc3NldC5wYXJlbnQpIHtcbiAgICAgICAgICAgIGluZm8ucGFyZW50ID0ge1xuICAgICAgICAgICAgICAgIHNvdXJjZTogYXNzZXQucGFyZW50LnNvdXJjZSxcbiAgICAgICAgICAgICAgICBsaWJyYXJ5OiBsaWJBcnIyT2JqKGFzc2V0LnBhcmVudCksXG4gICAgICAgICAgICAgICAgdXVpZDogYXNzZXQucGFyZW50LnV1aWQsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGlmIChkYXRhS2V5cy5pbmNsdWRlcygnc3ViQXNzZXRzJykpIHtcbiAgICAgICAgICAgIGluZm8uc3ViQXNzZXRzID0ge307XG4gICAgICAgICAgICBmb3IgKGNvbnN0IG5hbWUgaW4gYXNzZXQuc3ViQXNzZXRzKSB7XG4gICAgICAgICAgICAgICAgaWYgKCEobmFtZSBpbiBhc3NldC5zdWJBc3NldHMpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBjaGlsZEluZm86IElBc3NldEluZm8gPSB0aGlzLmVuY29kZUFzc2V0KGFzc2V0LnN1YkFzc2V0c1tuYW1lXSwgZGF0YUtleXMpO1xuICAgICAgICAgICAgICAgIGluZm8uc3ViQXNzZXRzW25hbWVdID0gY2hpbGRJbmZvO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBpbmZvO1xuICAgIH1cblxuICAgIHF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldDogSUFzc2V0LCBwcm9wZXJ0eTogKGtleW9mIElBc3NldEluZm8gfCAnZGVwZW5kcycgfCAnZGVwZW5kU2NyaXB0cycgfCAnZGVwZW5kZWRTY3JpcHRzJykpOiBhbnkge1xuXG4gICAgICAgIHN3aXRjaCAocHJvcGVydHkpIHtcbiAgICAgICAgICAgIGNhc2UgJ2xvYWRVcmwnOlxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbmFtZSA9IHRoaXMucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAnbmFtZScpIGFzIHN0cmluZztcbiAgICAgICAgICAgICAgICAgICAgbGV0IGxvYWRVcmwgPSBuYW1lO1xuICAgICAgICAgICAgICAgICAgICAvLyDms6jvvJphc3NldC51dWlkID09PSBhc3NldC5zb3VyY2Ug5pivIG1hYyDkuIrnmoQgZGI6Ly9hc3NldHNcbiAgICAgICAgICAgICAgICAgICAgaWYgKGFzc2V0IGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxvYWRVcmwgPSBhc3NldERCTWFuYWdlci5wYXRoMnVybChhc3NldC5zb3VyY2UsIGFzc2V0Ll9hc3NldERCLm9wdGlvbnMubmFtZSk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBsZXQgcGFyZW50OiBBc3NldCB8IFZpcnR1YWxBc3NldCB8IG51bGwgPSBhc3NldC5wYXJlbnQ7XG4gICAgICAgICAgICAgICAgICAgICAgICB3aGlsZSAocGFyZW50ICYmICEocGFyZW50IGluc3RhbmNlb2YgQXNzZXQpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgbG9hZFVybCA9IGAke3BhcmVudC5fbmFtZX0vJHtuYW1lfWA7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcGFyZW50ID0gcGFyZW50LnBhcmVudDtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChwYXJlbnQgaW5zdGFuY2VvZiBBc3NldCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGV4dCA9IGV4dG5hbWUocGFyZW50Ll9zb3VyY2UpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IHRlbXBTb3VyY2UgPSBhc3NldERCTWFuYWdlci5wYXRoMnVybChwYXJlbnQuX3NvdXJjZSwgYXNzZXQuX2Fzc2V0REIub3B0aW9ucy5uYW1lKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBsb2FkVXJsID0gdGVtcFNvdXJjZS5zdWJzdHIoMCwgdGVtcFNvdXJjZS5sZW5ndGggLSBleHQubGVuZ3RoKSArICcvJyArIGxvYWRVcmw7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgICAgICBjb25zdCBpc0RpcmVjdG9yeSA9IGFzc2V0LmlzRGlyZWN0b3J5KCk7XG4gICAgICAgICAgICAgICAgICAgIGlmICghaXNEaXJlY3RvcnkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxvYWRVcmwgPSBsb2FkVXJsLnJlcGxhY2UoL1xcLlteLi9dKyQvLCAnJyk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGxvYWRVcmw7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2FzZSAnbmFtZSc6XG4gICAgICAgICAgICAgICAgaWYgKGFzc2V0LnV1aWQgPT09IGFzc2V0LnNvdXJjZSB8fCAoYXNzZXQgaW5zdGFuY2VvZiBBc3NldCAmJiBhc3NldC5zb3VyY2UpKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBiYXNlbmFtZShhc3NldC5zb3VyY2UpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBhc3NldC5fbmFtZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXNlICdyZWFkb25seSc6XG4gICAgICAgICAgICAgICAgcmV0dXJuIGFzc2V0Ll9hc3NldERCLm9wdGlvbnMucmVhZG9ubHk7XG4gICAgICAgICAgICBjYXNlICd1cmwnOlxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbmFtZSA9IHRoaXMucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAnbmFtZScpIGFzIHN0cmluZztcbiAgICAgICAgICAgICAgICAgICAgaWYgKGFzc2V0LnV1aWQgPT09IGFzc2V0LnNvdXJjZSB8fCBhc3NldCBpbnN0YW5jZW9mIEFzc2V0KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gYXNzZXREQk1hbmFnZXIucGF0aDJ1cmwoYXNzZXQuc291cmNlLCBhc3NldC5fYXNzZXREQi5vcHRpb25zLm5hbWUpO1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgbGV0IHBhdGggPSBuYW1lO1xuICAgICAgICAgICAgICAgICAgICAgICAgbGV0IHBhcmVudDogQXNzZXQgfCBWaXJ0dWFsQXNzZXQgfCBudWxsID0gYXNzZXQucGFyZW50O1xuICAgICAgICAgICAgICAgICAgICAgICAgd2hpbGUgKHBhcmVudCAmJiAhKHBhcmVudCBpbnN0YW5jZW9mIEFzc2V0KSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBhdGggPSBgJHtwYXJlbnQuX25hbWV9LyR7bmFtZX1gO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocGFyZW50IGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCB0ZW1wU291cmNlID0gYXNzZXREQk1hbmFnZXIucGF0aDJ1cmwocGFyZW50Ll9zb3VyY2UsIGFzc2V0Ll9hc3NldERCLm9wdGlvbnMubmFtZSk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRlbXBTb3VyY2UgKyAnLycgKyBwYXRoO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gcGF0aDtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhc2UgJ3R5cGUnOlxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGFuZGxlciA9IGFzc2V0SGFuZGxlck1hbmFnZXIubmFtZTJoYW5kbGVyW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdIHx8IGFzc2V0Ll9hc3NldERCLmltcG9ydGVyTWFuYWdlci5uYW1lMmltcG9ydGVyW2Fzc2V0Lm1ldGEuaW1wb3J0ZXJdIHx8IG51bGw7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBoYW5kbGVyID8gaGFuZGxlci5hc3NldFR5cGUgfHwgJ2NjLkFzc2V0JyA6ICdjYy5Bc3NldCc7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2FzZSAnaXNCdW5kbGUnOlxuICAgICAgICAgICAgICAgIHJldHVybiBhc3NldC5tZXRhLnVzZXJEYXRhICYmIGFzc2V0Lm1ldGEudXNlckRhdGEuaXNCdW5kbGU7XG4gICAgICAgICAgICBjYXNlICdpbnN0YW50aWF0aW9uJzpcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSBhc3NldEhhbmRsZXJNYW5hZ2VyLm5hbWUyaGFuZGxlclthc3NldC5tZXRhLmltcG9ydGVyXSB8fCBhc3NldC5fYXNzZXREQi5pbXBvcnRlck1hbmFnZXIubmFtZTJpbXBvcnRlclthc3NldC5tZXRhLmltcG9ydGVyXSB8fCBudWxsO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gaGFuZGxlciA/IGhhbmRsZXIuaW5zdGFudGlhdGlvbiA6IHVuZGVmaW5lZDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXNlICdsaWJyYXJ5JzpcbiAgICAgICAgICAgICAgICByZXR1cm4gbGliQXJyMk9iaihhc3NldCk7XG4gICAgICAgICAgICBjYXNlICdkaXNwbGF5TmFtZSc6XG4gICAgICAgICAgICAgICAgcmV0dXJuIGFzc2V0LmRpc3BsYXlOYW1lO1xuICAgICAgICAgICAgY2FzZSAncmVkaXJlY3QnOlxuICAgICAgICAgICAgICAgIC8vIOaVtOeQhui3s+i9rOaVsOaNrlxuICAgICAgICAgICAgICAgIGlmIChhc3NldC5tZXRhLnVzZXJEYXRhICYmIGFzc2V0Lm1ldGEudXNlckRhdGEucmVkaXJlY3QpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgcmVkaXJlY3RJbmZvID0gdGhpcy5xdWVyeUFzc2V0KGFzc2V0Lm1ldGEudXNlckRhdGEucmVkaXJlY3QpO1xuICAgICAgICAgICAgICAgICAgICBpZiAocmVkaXJlY3RJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCByZWRpcmVjdEhhbmRsZXIgPSBhc3NldEhhbmRsZXJNYW5hZ2VyLm5hbWUyaGFuZGxlcltyZWRpcmVjdEluZm8ubWV0YS5pbXBvcnRlcl0gfHwgbnVsbDtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdXVpZDogcmVkaXJlY3RJbmZvLnV1aWQsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdHlwZTogcmVkaXJlY3RIYW5kbGVyID8gcmVkaXJlY3RIYW5kbGVyLmFzc2V0VHlwZSB8fCAnY2MuQXNzZXQnIDogJ2NjLkFzc2V0JyxcbiAgICAgICAgICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgY2FzZSAnZXh0ZW5kcyc6XG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICAvLyDmraTlpITlhbzlrrnkuobml6fnmoTotYTmupDlr7zlhaXlmahcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgQ0NUeXBlID0gdGhpcy5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd0eXBlJyk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBnZXRFeHRlbmRzRnJvbUNDVHlwZShDQ1R5cGUpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhc2UgJ3Zpc2libGUnOlxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZSBUT0RPIOW6leWxgiBvcHRpb25zIOW5tuaXoOatpOWtl+autVxuICAgICAgICAgICAgICAgICAgICBsZXQgdmlzaWJsZSA9IGFzc2V0Ll9hc3NldERCLm9wdGlvbnMudmlzaWJsZTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHZpc2libGUgJiYgYXNzZXQudXNlckRhdGEudmlzaWJsZSA9PT0gZmFsc2UpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdmlzaWJsZSA9PT0gZmFsc2UgPyBmYWxzZSA6IHRydWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2FzZSAnbXRpbWUnOlxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaW5mbyA9IGFzc2V0Ll9hc3NldERCLmluZm9NYW5hZ2VyLmdldChhc3NldC5zb3VyY2UpO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gaW5mbyA/IGluZm8udGltZSA6IG51bGw7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2FzZSAnbWV0YSc6XG4gICAgICAgICAgICAgICAgcmV0dXJuIGFzc2V0Lm1ldGE7XG4gICAgICAgICAgICBjYXNlICdkZXBlbmRzJzpcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBBcnJheS5mcm9tKGFzc2V0LmdldERhdGEoJ2RlcGVuZHMnKSB8fCBbXSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2FzZSAnZGVwZW5kZWRzJzpcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHVzZWRMaXN0OiBzdHJpbmdbXSA9IFtdO1xuICAgICAgICAgICAgICAgICAgICAvLyDljIXlkKvlrZDotYTmupDml7bvvIzlrZDotYTmupDnmoTkvb/nlKjkuZ/nrpfkvb/nlKjniLbotYTmupBcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdXVpZHMgPSBPYmplY3QudmFsdWVzKGFzc2V0LnN1YkFzc2V0cykubWFwKChzdWJBc3NldCkgPT4gc3ViQXNzZXQudXVpZCk7XG4gICAgICAgICAgICAgICAgICAgIGxldCBjb2xsZWN0VXVpZDogRnVuY3Rpb247XG4gICAgICAgICAgICAgICAgICAgIGlmICh1dWlkcy5sZW5ndGgpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHV1aWRzLnB1c2goYXNzZXQudXVpZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb2xsZWN0VXVpZCA9IChkZXBlbmRzOiBzdHJpbmdbXSwgdXVpZDogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdXVpZHMuZm9yRWFjaCgoaXRlbSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyDpnIDopoHliZTpmaTotYTmupDoh6rouqvnmoTph43lpI3kvp3otZbkv6Hmga9cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGRlcGVuZHMuaW5jbHVkZXMoaXRlbSkgJiYgIXV1aWRzLmluY2x1ZGVzKHV1aWQpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB1c2VkTGlzdC5wdXNoKHV1aWQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29sbGVjdFV1aWQgPSAoZGVwZW5kczogc3RyaW5nW10sIHV1aWQ6IHN0cmluZykgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChkZXBlbmRzLmluY2x1ZGVzKGFzc2V0LnV1aWQpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHVzZWRMaXN0LnB1c2godXVpZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBmb3JFYWNoKChkYjogQXNzZXREQikgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgbWFwID0gZGIuZGF0YU1hbmFnZXIuZGF0YU1hcDtcbiAgICAgICAgICAgICAgICAgICAgICAgIGZvciAoY29uc3QgaWQgaW4gbWFwKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgaXRlbSA9IG1hcFtpZF07XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGl0ZW0udmFsdWUgJiYgaXRlbS52YWx1ZS5kZXBlbmRzICYmIGl0ZW0udmFsdWUuZGVwZW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY29sbGVjdFV1aWQoaXRlbS52YWx1ZS5kZXBlbmRzLCBpZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHVzZWRMaXN0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhc2UgJ2RlcGVuZFNjcmlwdHMnOlxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZGF0YSA9IGFzc2V0Ll9hc3NldERCLmRhdGFNYW5hZ2VyLmRhdGFNYXBbYXNzZXQudXVpZF07XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBBcnJheS5mcm9tKGRhdGEgJiYgZGF0YS52YWx1ZSAmJiBkYXRhLnZhbHVlWydkZXBlbmRTY3JpcHRzJ10gfHwgW10pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhc2UgJ2RlcGVuZGVkU2NyaXB0cyc6XG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCB1c2VkTGlzdDogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgICAgICAgICAgICAgZm9yRWFjaCgoZGI6IEFzc2V0REIpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IG1hcCA9IGRiLmRhdGFNYW5hZ2VyLmRhdGFNYXA7XG4gICAgICAgICAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IGlkIGluIG1hcCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGl0ZW0gPSBtYXBbaWRdO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChpdGVtLnZhbHVlICYmIGl0ZW0udmFsdWUuZGVwZW5kU2NyaXB0cyAmJiBpdGVtLnZhbHVlLmRlcGVuZFNjcmlwdHMuaW5jbHVkZXMoYXNzZXQudXVpZCkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgdXNlZExpc3QucHVzaChpZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHVzZWRMaXN0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivouaMh+WumueahOi1hOa6kOeahCBtZXRhXG4gICAgICogQHBhcmFtIHV1aWRPclVSTE9yUGF0aCDotYTmupDnmoTllK/kuIDmoIfor4bnrKZcbiAgICAgKi9cbiAgICBxdWVyeUFzc2V0TWV0YSh1dWlkT3JVUkxPclBhdGg6IHN0cmluZyk6IElBc3NldE1ldGEgfCBudWxsIHtcbiAgICAgICAgaWYgKCF1dWlkT3JVUkxPclBhdGggfHwgdHlwZW9mIHV1aWRPclVSTE9yUGF0aCAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGxldCB1dWlkID0gdXVpZE9yVVJMT3JQYXRoO1xuICAgICAgICBpZiAodXVpZE9yVVJMT3JQYXRoLnN0YXJ0c1dpdGgoJ2RiOi8vJykpIHtcbiAgICAgICAgICAgIGNvbnN0IG5hbWUgPSB1dWlkT3JVUkxPclBhdGguc3Vic3RyKDUpO1xuICAgICAgICAgICAgaWYgKGFzc2V0REJNYW5hZ2VyLmFzc2V0REJNYXBbbmFtZV0pIHtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlIERCIOaVsOaNruW6k+W5tuS4jeWtmOWcqCBtZXRhIOeQhuiuuuS4iuW5tuS4jemcgOimgei/lOWbnu+8jOS9huaXp+eJiOacrOW3suaUr+aMgVxuICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgIC8vIGRpc3BsYXlOYW1lOiBuYW1lLFxuICAgICAgICAgICAgICAgICAgICBmaWxlczogW10sXG4gICAgICAgICAgICAgICAgICAgIC8vIGlkOiAnJyxcbiAgICAgICAgICAgICAgICAgICAgaW1wb3J0ZWQ6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgIGltcG9ydGVyOiAnZGF0YWJhc2UnLFxuICAgICAgICAgICAgICAgICAgICAvLyBuYW1lOiAnJyxcbiAgICAgICAgICAgICAgICAgICAgc3ViTWV0YXM6IHt9LFxuICAgICAgICAgICAgICAgICAgICB1c2VyRGF0YToge30sXG4gICAgICAgICAgICAgICAgICAgIHV1aWQ6IHV1aWRPclVSTE9yUGF0aCxcbiAgICAgICAgICAgICAgICAgICAgdmVyOiAnMS4wLjAnLFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB1dWlkID0gdXJsMnV1aWQodXVpZE9yVVJMT3JQYXRoKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhc3NldCA9IHF1ZXJ5QXNzZXQodXVpZCk7XG4gICAgICAgIGlmICghYXNzZXQpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGFzc2V0Lm1ldGE7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i5oyH5a6a55qE6LWE5rqQ5Lul5Y+K5a+55bqUIG1ldGEg55qEIG10aW1lXG4gICAgICogQHBhcmFtIHV1aWQg6LWE5rqQ55qE5ZSv5LiA5qCH6K+G56ymXG4gICAgICovXG4gICAgcXVlcnlBc3NldE10aW1lKHV1aWQ6IHN0cmluZykge1xuICAgICAgICBpZiAoIXV1aWQgfHwgdHlwZW9mIHV1aWQgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIGZvciAoY29uc3QgbmFtZSBpbiBhc3NldERCTWFuYWdlci5hc3NldERCTWFwKSB7XG4gICAgICAgICAgICBpZiAoIShuYW1lIGluIGFzc2V0REJNYW5hZ2VyLmFzc2V0REJNYXApKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBkYXRhYmFzZTogQXNzZXREQiA9IGFzc2V0REJNYW5hZ2VyLmFzc2V0REJNYXBbbmFtZV07XG4gICAgICAgICAgICBpZiAoIWRhdGFiYXNlKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBhc3NldCA9IGRhdGFiYXNlLmdldEFzc2V0KHV1aWQpO1xuICAgICAgICAgICAgaWYgKGFzc2V0KSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaW5mbyA9IGRhdGFiYXNlLmluZm9NYW5hZ2VyLmdldChhc3NldC5zb3VyY2UpO1xuICAgICAgICAgICAgICAgIHJldHVybiBpbmZvID8gaW5mby50aW1lIDogbnVsbDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBxdWVyeVVVSUQodXJsT3JQYXRoOiBzdHJpbmcpOiBzdHJpbmcgfCBudWxsIHtcbiAgICAgICAgaWYgKCF1cmxPclBhdGggfHwgdHlwZW9mIHVybE9yUGF0aCAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHVybE9yUGF0aC5zdGFydHNXaXRoKCdkYjovLycpKSB7XG4gICAgICAgICAgICBjb25zdCBuYW1lID0gdXJsT3JQYXRoLnN1YnN0cig1KTtcbiAgICAgICAgICAgIGlmIChhc3NldERCTWFuYWdlci5hc3NldERCTWFwW25hbWVdKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGBkYjovLyR7bmFtZX1gO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgdXVpZCA9IHVybDJ1dWlkKHVybE9yUGF0aCk7XG4gICAgICAgICAgICBpZiAodXVpZCkge1xuICAgICAgICAgICAgICAgIHJldHVybiB1dWlkO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldHVybiBxdWVyeVVVSUQodXJsT3JQYXRoKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICogZGIg5qC56IqC54K55LiN5piv5pyJ5pWI55qEIGFzc2V0IOexu+Wei+i1hOa6kFxuICAgICAqIOi/memHjOS8qumAoOS4gOS7veWug+eahOaVsOaNruS/oeaBr1xuICAgICAqIEBwYXJhbSBuYW1lIGRiIG5hbWVcbiAgICAgKi9cbiAgICBxdWVyeURCQXNzZXRJbmZvKG5hbWU6IHN0cmluZyk6IElBc3NldEluZm8gfCBudWxsIHtcbiAgICAgICAgY29uc3QgZGJJbmZvID0gYXNzZXREQk1hbmFnZXIuYXNzZXREQkluZm9bbmFtZV07XG4gICAgICAgIGlmICghZGJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGluZm86IElBc3NldEluZm8gPSB7XG4gICAgICAgICAgICBuYW1lLFxuICAgICAgICAgICAgZGlzcGxheU5hbWU6IG5hbWUgfHwgJycsXG4gICAgICAgICAgICBzb3VyY2U6IGBkYjovLyR7bmFtZX1gLFxuICAgICAgICAgICAgbG9hZFVybDogYGRiOi8vJHtuYW1lfWAsXG4gICAgICAgICAgICB1cmw6IGBkYjovLyR7bmFtZX1gLFxuICAgICAgICAgICAgZmlsZTogZGJJbmZvLnRhcmdldCwgLy8g5a6e6ZmF56OB55uY6Lev5b6EXG4gICAgICAgICAgICB1dWlkOiBgZGI6Ly8ke25hbWV9YCxcbiAgICAgICAgICAgIGltcG9ydGVyOiAnZGF0YWJhc2UnLFxuICAgICAgICAgICAgaW1wb3J0ZWQ6IHRydWUsXG4gICAgICAgICAgICBpbnZhbGlkOiBmYWxzZSxcbiAgICAgICAgICAgIHR5cGU6ICdjY2UuRGF0YWJhc2UnLFxuICAgICAgICAgICAgaXNEaXJlY3Rvcnk6IGZhbHNlLFxuICAgICAgICAgICAgbGlicmFyeToge30sXG4gICAgICAgICAgICBzdWJBc3NldHM6IHt9LFxuICAgICAgICAgICAgcmVhZG9ubHk6IGRiSW5mby5yZWFkb25seSxcbiAgICAgICAgfTtcblxuICAgICAgICByZXR1cm4gaW5mbztcbiAgICB9XG5cbiAgICBxdWVyeVVybCh1dWlkT3JQYXRoOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKCF1dWlkT3JQYXRoIHx8IHR5cGVvZiB1dWlkT3JQYXRoICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdwYXJhbWV0ZXIgZXJyb3InKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOaguei3r+W+hCAvYXNzZXRzLCAvaW50ZXJuYWwg5a+55bqU55qEIHVybCDmqKHmi5/mlbDmja5cbiAgICAgICAgY29uc3QgbmFtZSA9IHV1aWRPclBhdGguc3Vic3RyKGFzc2V0Q29uZmlnLmRhdGEucm9vdC5sZW5ndGggKyAxKTtcbiAgICAgICAgaWYgKGFzc2V0REJNYW5hZ2VyLmFzc2V0REJNYXBbbmFtZV0pIHtcbiAgICAgICAgICAgIHJldHVybiBgZGI6Ly8ke25hbWV9YDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcXVlcnlVcmwodXVpZE9yUGF0aCk7XG4gICAgfVxuXG4gICAgcXVlcnlQYXRoKHVybE9yVXVpZDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICAgICAgaWYgKCF1cmxPclV1aWQgfHwgdHlwZW9mIHVybE9yVXVpZCAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHJldHVybiAnJztcbiAgICAgICAgfVxuICAgICAgICBpZiAodXJsT3JVdWlkLnN0YXJ0c1dpdGgoJ2RiOi8vJykpIHtcbiAgICAgICAgICAgIGNvbnN0IG5hbWUgPSB1cmxPclV1aWQuc3Vic3RyKDUpO1xuICAgICAgICAgICAgaWYgKGFzc2V0REJNYW5hZ2VyLmFzc2V0REJNYXBbbmFtZV0pIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gYXNzZXREQk1hbmFnZXIuYXNzZXREQk1hcFtuYW1lXS5vcHRpb25zLnRhcmdldDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHV1aWQgPSB1cmwydXVpZCh1cmxPclV1aWQpO1xuICAgICAgICAgICAgaWYgKHV1aWQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcXVlcnlQYXRoKHV1aWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBxdWVyeVBhdGgodXJsT3JVdWlkKTtcbiAgICB9XG5cbiAgICBnZW5lcmF0ZUF2YWlsYWJsZVVSTCh1cmw6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgICAgIGlmICghdXJsIHx8IHR5cGVvZiB1cmwgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICByZXR1cm4gJyc7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcGF0aCA9IHF1ZXJ5UGF0aCh1cmwpO1xuICAgICAgICBpZiAoIXBhdGgpIHtcbiAgICAgICAgICAgIHJldHVybiAnJztcbiAgICAgICAgfSBlbHNlIGlmICghZXhpc3RzU3luYyhwYXRoKSkge1xuICAgICAgICAgICAgcmV0dXJuIHVybDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBuZXdQYXRoID0gdXRpbHMuRmlsZS5nZXROYW1lKHBhdGgpO1xuICAgICAgICByZXR1cm4gcXVlcnlVcmwobmV3UGF0aCk7XG4gICAgfVxufVxuXG5jb25zdCBhc3NldFF1ZXJ5ID0gbmV3IEFzc2V0UXVlcnlNYW5hZ2VyKCk7XG5cbi8vIOWFgeiuuOS9v+eUqOWFqOWxgOWPmOmHj+WOu+afpeivoiBkYiDnmoTkuIDkupvmlbDmja7kv6Hmga9cbmlmICghZ2xvYmFsVGhpcy5hc3NldFF1ZXJ5KSB7XG4gICAgZ2xvYmFsVGhpcy5hc3NldFF1ZXJ5ID0gYXNzZXRRdWVyeTtcbn1cblxuZXhwb3J0IGRlZmF1bHQgYXNzZXRRdWVyeTtcblxuLy8g5qC55o2u6LWE5rqQ57G75Z6L562b6YCJXG5jb25zdCBUWVBFUzogUmVjb3JkPHN0cmluZywgc3RyaW5nW10+ID0ge1xuICAgIHNjcmlwdHM6IFsnLmpzJywgJy50cyddLFxuICAgIHNjZW5lOiBbJy5zY2VuZSddLFxuICAgIGVmZmVjdDogWycuZWZmZWN0J10sXG4gICAgaW1hZ2U6IFsnLmpwZycsICcucG5nJywgJy5qcGVnJywgJy53ZWJwJywgJy50Z2EnXSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBzZWFyY2hBc3NldHMoZmlsdGVySGFuZGxlckluZm9zOiBGaWx0ZXJIYW5kbGVySW5mb1tdLCBhc3NldHM6IElBc3NldFtdLCByZXN1bHRBc3NldHM6IElBc3NldFtdID0gW10pIHtcbiAgICBpZiAoIWZpbHRlckhhbmRsZXJJbmZvcy5sZW5ndGgpIHtcbiAgICAgICAgcmV0dXJuIGFzc2V0cztcbiAgICB9XG4gICAgYXNzZXRzLmZvckVhY2goKGFzc2V0OiBBc3NldCB8IFZpcnR1YWxBc3NldCkgPT4ge1xuICAgICAgICBpZiAoYXNzZXQuc3ViQXNzZXRzICYmIE9iamVjdC5rZXlzKGFzc2V0LnN1YkFzc2V0cykubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgc2VhcmNoQXNzZXRzKFxuICAgICAgICAgICAgICAgIGZpbHRlckhhbmRsZXJJbmZvcyxcbiAgICAgICAgICAgICAgICBPYmplY3QudmFsdWVzKGFzc2V0LnN1YkFzc2V0cyksXG4gICAgICAgICAgICAgICAgcmVzdWx0QXNzZXRzLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB1bk1hdGNoID0gZmlsdGVySGFuZGxlckluZm9zLnNvbWUoKGZpbHRlckhhbmRsZXJJbmZvKSA9PiB7XG4gICAgICAgICAgICBpZiAoZmlsdGVySGFuZGxlckluZm8udmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiAhZmlsdGVySGFuZGxlckluZm8uaGFuZGxlcihmaWx0ZXJIYW5kbGVySW5mby52YWx1ZSwgYXNzZXQpO1xuICAgICAgICB9KTtcbiAgICAgICAgaWYgKCF1bk1hdGNoKSB7XG4gICAgICAgICAgICByZXN1bHRBc3NldHMucHVzaChhc3NldCk7XG4gICAgICAgIH1cbiAgICB9KTtcblxuICAgIHJldHVybiByZXN1bHRBc3NldHM7XG59XG5cbmZ1bmN0aW9uIGZpbHRlclVzZXJEYXRhSW5mbyh1c2VyRGF0YUZpbHRlcnM6IFJlY29yZDxzdHJpbmcsIGFueT4sIGFzc2V0OiBJQXNzZXQpIHtcbiAgICByZXR1cm4gIU9iamVjdC5rZXlzKHVzZXJEYXRhRmlsdGVycykuc29tZSgoa2V5KSA9PiB1c2VyRGF0YUZpbHRlcnNba2V5XSAhPT0gYXNzZXQubWV0YS51c2VyRGF0YVtrZXldKTtcbn1cblxuaW50ZXJmYWNlIEZpbHRlckhhbmRsZXJJbmZvIHtcbiAgICBuYW1lOiBrZXlvZiBRdWVyeUFzc2V0c09wdGlvbjtcbiAgICAvLyDlrp7pmYXnmoTlpITnkIbmlrnms5VcbiAgICBoYW5kbGVyOiAodmFsdWU6IGFueSwgYXNzZXRzOiBJQXNzZXQpID0+IGJvb2xlYW47XG4gICAgLy8g5a+56L+H5ruk5pWw5o2u6L+b6KGM6L2s5o2i5qOA5p+l77yM6L+U5ZueIG51bGwg6KGo56S65b2T5YmN5pWw5o2u5peg5pWIXG4gICAgcmVzb2x2ZT86ICh2YWx1ZTogYW55KSA9PiBhbnkgfCB1bmRlZmluZWQ7XG4gICAgdmFsdWU/OiBhbnk7XG59XG5cbmNvbnN0IEZpbHRlckhhbmRsZXJJbmZvczogRmlsdGVySGFuZGxlckluZm9bXSA9IFt7XG4gICAgbmFtZTogJ2NjVHlwZScsXG4gICAgaGFuZGxlcjogKGNjVHlwZXM6IHN0cmluZ1tdLCBhc3NldDogSUFzc2V0KSA9PiB7XG4gICAgICAgIHJldHVybiBjY1R5cGVzLmluY2x1ZGVzKGFzc2V0UXVlcnkucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAndHlwZScpKTtcbiAgICB9LFxuICAgIHJlc29sdmU6ICh2YWx1ZTogc3RyaW5nIHwgc3RyaW5nW10pID0+IHtcbiAgICAgICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIFt2YWx1ZS50cmltKCldO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChBcnJheS5pc0FycmF5KHZhbHVlKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB2YWx1ZTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdmFsdWU7XG4gICAgfSxcbn0sIHtcbiAgICBuYW1lOiAncGF0dGVybicsXG4gICAgaGFuZGxlcjogKHZhbHVlOiBzdHJpbmcsIGFzc2V0KSA9PiB7XG4gICAgICAgIGNvbnN0IGxvYWRVcmwgPSBhc3NldFF1ZXJ5LnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ2xvYWRVcmwnKTtcbiAgICAgICAgY29uc3QgdXJsID0gYXNzZXRRdWVyeS5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd1cmwnKTtcbiAgICAgICAgcmV0dXJuIG1pbmltYXRjaChsb2FkVXJsLCB2YWx1ZSkgfHwgbWluaW1hdGNoKHVybCwgdmFsdWUpO1xuICAgIH0sXG4gICAgcmVzb2x2ZTogKHZhbHVlOiBzdHJpbmcgfCBzdHJpbmdbXSkgPT4ge1xuICAgICAgICByZXR1cm4gdHlwZW9mIHZhbHVlID09PSAnc3RyaW5nJyA/IHZhbHVlIDogdW5kZWZpbmVkO1xuICAgIH0sXG59LCB7XG4gICAgbmFtZTogJ2ltcG9ydGVyJyxcbiAgICBoYW5kbGVyOiAoaW1wb3J0ZXJzOiBzdHJpbmdbXSwgYXNzZXQpID0+IHtcbiAgICAgICAgcmV0dXJuIGltcG9ydGVycy5pbmNsdWRlcyhhc3NldC5tZXRhLmltcG9ydGVyKTtcbiAgICB9LFxuICAgIHJlc29sdmU6ICh2YWx1ZTogc3RyaW5nIHwgc3RyaW5nW10pID0+IHtcbiAgICAgICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIFt2YWx1ZS50cmltKCldO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChBcnJheS5pc0FycmF5KHZhbHVlKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB2YWx1ZTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfSxcbn0sIHtcbiAgICBuYW1lOiAnaXNCdW5kbGUnLFxuICAgIGhhbmRsZXI6ICh2YWx1ZTogYm9vbGVhbiwgYXNzZXQpID0+IHtcbiAgICAgICAgcmV0dXJuICghIWFzc2V0UXVlcnkucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAnaXNCdW5kbGUnKSkgPT09IHZhbHVlO1xuICAgIH0sXG59LCB7XG4gICAgbmFtZTogJ2V4dG5hbWUnLFxuICAgIGhhbmRsZXI6IChleHRlbnNpb25OYW1lczogc3RyaW5nW10sIGFzc2V0KSA9PiB7XG4gICAgICAgIGNvbnN0IGV4dGVuc2lvbiA9IGV4dG5hbWUoYXNzZXQuc291cmNlKS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICBpZiAoZXh0ZW5zaW9uTmFtZXMuaW5jbHVkZXMoZXh0ZW5zaW9uKSAmJiAhL1xcLmRcXC50cyQvLnRlc3QoYXNzZXQuc291cmNlKSkge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH0sXG4gICAgcmVzb2x2ZSh2YWx1ZTogc3RyaW5nIHwgc3RyaW5nW10pIHtcbiAgICAgICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHJldHVybiBbdmFsdWUudHJpbSgpLnRvTG9jYWxlTG93ZXJDYXNlKCldO1xuICAgICAgICB9IGVsc2UgaWYgKEFycmF5LmlzQXJyYXkodmFsdWUpKSB7XG4gICAgICAgICAgICByZXR1cm4gdmFsdWUubWFwKG5hbWUgPT4gbmFtZS50cmltKCkudG9Mb2NhbGVMb3dlckNhc2UoKSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICB9LFxufSwge1xuICAgIG5hbWU6ICd1c2VyRGF0YScsXG4gICAgaGFuZGxlcjogKHZhbHVlOiBSZWNvcmQ8c3RyaW5nLCBhbnk+LCBhc3NldCkgPT4ge1xuICAgICAgICByZXR1cm4gZmlsdGVyVXNlckRhdGFJbmZvKHZhbHVlLCBhc3NldCk7XG4gICAgfSxcbn0sIHtcbiAgICBuYW1lOiAndHlwZScsXG4gICAgaGFuZGxlcjogKHR5cGVzOiBzdHJpbmdbXSwgYXNzZXQpID0+IHtcbiAgICAgICAgcmV0dXJuIHR5cGVzLmluY2x1ZGVzKGV4dG5hbWUoYXNzZXQuc291cmNlKSkgJiYgIS9cXC5kXFwudHMkLy50ZXN0KGFzc2V0LnNvdXJjZSk7XG4gICAgfSxcbiAgICByZXNvbHZlOiAodmFsdWU6IHN0cmluZykgPT4ge1xuICAgICAgICBjb25zdCB0eXBlcyA9IFRZUEVTW3ZhbHVlXTtcbiAgICAgICAgaWYgKCF0eXBlcykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnNvbGUud2FybihpMThuLnQoJ2Fzc2V0cy5kZXByZWNhdGVkX3RpcCcsIHtcbiAgICAgICAgICAgIG9sZE5hbWU6ICdvcHRpb25zLnR5cGUnLFxuICAgICAgICAgICAgbmV3TmFtZTogJ29wdGlvbnMuY2NUeXBlJyxcbiAgICAgICAgICAgIHZlcnNpb246ICczLjguMCcsXG4gICAgICAgIH0pKTtcbiAgICAgICAgcmV0dXJuIHR5cGVzO1xuICAgIH0sXG59XTsiXX0=