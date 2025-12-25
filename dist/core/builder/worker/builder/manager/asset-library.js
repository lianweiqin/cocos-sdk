'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAssetLibrary = void 0;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const serialization_1 = require("cc/editor/serialization");
const cconb_utils_1 = require("./cconb-utils");
const cc_1 = require("cc");
const utils_1 = require("../utils");
const assert_1 = __importDefault(require("assert"));
const cconb_1 = require("../utils/cconb");
const asset_1 = __importDefault(require("../../../../assets/manager/asset"));
const asset_db_1 = __importDefault(require("../../../../assets/manager/asset-db"));
const builder_config_1 = require("../../../share/builder-config");
const i18n_1 = __importDefault(require("../../../../base/i18n"));
// 版本号记录
const CACHE_VERSION = '1.0.1';
/**
 * 资源管理器，主要负责资源的缓存更新
 * TODO 需要迁移到 asset-db 里面
 */
class BuildAssetLibrary {
    // 资源索引缓存，只记录引用，不需要担心缓存数据内存，需要注意 reset 避免内存泄漏
    assetMap = {};
    get assets() {
        const assets = Object.values(this.assetMap);
        if (!assets.length) {
            this.queryAllAssets();
            return Object.values(this.assetMap);
        }
        return assets;
    }
    // 资源依赖关系缓存, { uuid: 此资源依赖的资源 uuid 数组}
    depend = {};
    // 资源的被依赖关系缓存，{ uuid: 依赖此资源的资源 uuid 数组}
    dependedMap = {};
    meta = {};
    // 缓存地址
    cacheTempDir = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectTempDir, 'asset-db');
    assetMtimeCache = {};
    assetMtimeCacheFile = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectTempDir, 'builder', 'assets-mtime.json');
    // 是否使用缓存开关
    useCache = true;
    // 收集反序列化过程出现异常的资源 map （不缓存）
    hasMissingClassUuids = new Set();
    hasMissingAssetsUuids = new Set();
    // 存储 asset path 与 uuid 索引关系
    pathToUuid = {};
    // 默认的序列化选项
    defaultSerializedOptions = {
        compressUuid: true, // 是否是作为正式打包导出的序列化操作
        stringify: false, // 序列化出来的以 json 字符串形式还是 json 对象显示,这个要写死统一，否则对 json 做处理的时候都需要做类型判断
        dontStripDefault: false,
        useCCON: false,
        keepNodeUuid: false, // 序列化后是否保留节点组件的 uuid 数据
    };
    async initMtimeCache() {
        if ((0, fs_extra_1.existsSync)(this.assetMtimeCacheFile)) {
            try {
                this.assetMtimeCache = (await (0, fs_extra_1.readJSON)(this.assetMtimeCacheFile)) || {};
            }
            catch (error) { }
        }
    }
    async saveMtimeCache() {
        await (0, fs_extra_1.outputJSON)(this.assetMtimeCacheFile, this.assetMtimeCache);
    }
    /**
     * 资源管理器初始化
     */
    async init() {
        this.queryAllAssets();
        // TODO 允许外部修改
        this.defaultSerializedOptions.keepNodeUuid = false;
        this.useCache = true;
        console.debug(`init custom config: keepNodeUuid: ${this.defaultSerializedOptions.keepNodeUuid}, useCache: ${this.useCache}`);
        await this.initMtimeCache();
    }
    /**
     * 查询全部资源，包括子资源
     * @returns
     */
    queryAllAssets() {
        const assetMap = {};
        const assetDBMap = asset_db_1.default.assetDBMap;
        // 循环每一个已经启动的 database
        for (const name in assetDBMap) {
            const database = assetDBMap[name];
            for (const asset of database.uuid2asset.values()) {
                (0, utils_1.recursively)(asset, (asset) => {
                    assetMap[asset.uuid] = asset;
                });
            }
        }
        this.assetMap = assetMap;
        return this.assets;
    }
    /**
     * 获取资源的缓存目录
     * @param uuid
     */
    getAssetTempDirByUuid(uuid) {
        // 缓存目录需要根据 db 目录的不同发生变化
        const dbName = this.getAsset(uuid)._assetDB.options.name;
        return (0, path_1.join)(this.cacheTempDir, dbName, uuid.substr(0, 2), uuid, 'build' + CACHE_VERSION);
    }
    /**
     * 删除一个资源的缓存
     * @param uuid
     */
    clearAsset(uuid) {
        // 移除缓存的序列化信息
        const cacheFile = this.getAssetTempDirByUuid(uuid);
        if (cacheFile && (0, fs_extra_1.existsSync)(cacheFile)) {
            (0, fs_extra_1.removeSync)(cacheFile);
        }
        delete this.depend[uuid];
        // 移除 depend 里面的引用的相关 uuid 数据
        Object.keys(this.depend).forEach((uuid) => {
            const uuids = this.depend[uuid];
            uuids.includes(uuid) && uuids.splice(0, uuids.indexOf(uuid));
        });
    }
    /**
     * 查询一个资源的 meta 数据
     * @param uuid
     */
    getMeta(uuid) {
        if (this.meta[uuid] !== undefined) {
            return this.meta[uuid];
        }
        return this.meta[uuid] = asset_1.default.queryAssetMeta(uuid);
    }
    addMeta(uuid, meta) {
        meta && (this.meta[uuid] = meta);
    }
    getAsset(uuid) {
        return this.assetMap[uuid] || asset_1.default.queryAsset(uuid);
    }
    queryAssetsByOptions(options) {
        return asset_1.default.queryAssets(options);
    }
    async queryAssetUsers(uuid) {
        if (this.dependedMap[uuid]) {
            return this.dependedMap[uuid];
        }
        this.dependedMap[uuid] = await asset_1.default.queryAssetUsers(uuid) || [];
        return this.dependedMap[uuid];
    }
    /**
 * 获取一个资源的 asset info 数据
 * @param uuid
 */
    getAssetInfo(uuid, dataKeys = ['subAssets', 'mtime', 'meta', 'depends']) {
        return asset_1.default.queryAssetInfo(uuid, dataKeys);
    }
    /**
     * 查询一个资源依赖的其他资源的方法
     * @param uuid
     */
    async getDependUuids(uuid) {
        if (this.depend[uuid]) {
            return this.depend[uuid];
        }
        const asset = this.getAsset(uuid);
        if (!asset) {
            return [];
        }
        // cc.SceneAsset cc.Prefab 类型不可使用 db 缓存的依赖信息，因为存储了脚本信息，相关的更新机制目前有问题，获取的数据会有冗余
        if (!['cc.SceneAsset', 'cc.Prefab'].includes(asset_1.default.queryAssetProperty(asset, 'type'))) {
            this.depend[uuid] = await asset_1.default.queryAssetDependencies(uuid) || [];
            return this.depend[uuid];
        }
        await this.getRawInstance(asset);
        return this.depend[uuid] || [];
    }
    /**
     * 深度获取指定 uuid 资源的依赖资源 uuid 列表
     * @param uuid
     */
    async getDependUuidsDeep(uuid) {
        let result = [];
        let temp = [];
        const depends = await this.getDependUuids(uuid);
        if (!depends) {
            return [];
        }
        temp = [...depends];
        result = [...depends];
        do {
            const res = [];
            for (const subUuid of temp) {
                const depend = await this.getDependUuids(subUuid);
                res.push(...depend);
            }
            // 剔除已存在的资源避免循环依赖时的死循环
            temp = res.filter((uuid) => !result.includes(uuid));
            result.push(...temp);
        } while (temp.length > 0);
        return Array.from(new Set(result));
    }
    /**
     * 获取某个资源的反序列化对象
     * @param uuid
     */
    async getInstance(asset) {
        if (!asset) {
            return null;
        }
        const instanceResult = await this.getRawInstance(asset);
        return instanceResult.asset;
    }
    /**
     * 获取重新序列化后的即将输出的 JSON 数据
     * @param uuid
     * @param options
     * @returns
     */
    async getSerializedJSON(uuid, options) {
        const asset = this.getAsset(uuid);
        if (!asset || !asset.meta.files.includes('.json')) {
            return null;
        }
        // 构建缓存的文件夹
        const cacheFile = (0, path_1.join)(this.getAssetTempDirByUuid(uuid), `${options.debug ? 'debug' : 'release'}.json`);
        if (this.checkUseCache(asset) && (0, fs_extra_1.existsSync)(cacheFile)) {
            try {
                return await (0, fs_extra_1.readJSON)(cacheFile);
            }
            catch (error) {
                unExpectException(error);
            }
        }
        const result = await this.getRawInstance(asset);
        if (!result.asset) {
            console.error(i18n_1.default.t('builder.error.get_asset_json_failed', {
                url: asset.url,
                type: asset_1.default.queryAssetProperty(asset, 'type'),
            }));
            return null;
        }
        const jsonObject = this.serialize(result.asset, options);
        try {
            // 如果上一步读取缓存有失败，后续不再保存缓存
            if (this.checkCanSaveCache(asset.uuid)) {
                await (0, fs_extra_1.outputJSON)(cacheFile, jsonObject, {
                    spaces: 4,
                });
                this.assetMtimeCache[asset.uuid] = asset_1.default.queryAssetProperty(asset, 'mtime');
            }
        }
        catch (error) {
            unExpectException(error);
        }
        return jsonObject;
    }
    /**
     * 直接生成某个资源的构建后数据
     * @param uuid
     * @param debug
     */
    async outputAssets(uuid, dest, debug) {
        const cacheFile = (0, path_1.join)(this.getAssetTempDirByUuid(uuid), `${debug ? 'debug' : 'release'}.json`);
        try {
            if (this.checkCanSaveCache(uuid)) {
                await (0, fs_extra_1.copy)(cacheFile, dest);
                return;
            }
        }
        catch (error) {
            unExpectException(error);
        }
        const jsonObject = this.getSerializedJSON(uuid, {
            debug,
        });
        if (!jsonObject) {
            return;
        }
        try {
            await (0, fs_extra_1.outputJSON)(cacheFile, jsonObject);
            (0, fs_extra_1.copy)(cacheFile, dest);
        }
        catch (error) {
            unExpectException(error);
            await (0, fs_extra_1.outputJSON)(dest, jsonObject);
        }
    }
    async outputCCONAsset(uuid, dest, options) {
        const instanceRes = await this.getRawInstance(this.getAsset(uuid));
        if (!instanceRes || !instanceRes.asset) {
            console.error(`get instance (${uuid}) failed!`);
            return;
        }
        // 目前所有 CCON 资产在资产库里面的后缀都是 .bin
        // 后面如果调整了这里要对应调整。
        // 断言一下，确保没问题。
        const originalDest = dest;
        const originalExtname = (0, path_1.extname)(originalDest);
        (0, assert_1.default)(originalExtname === '.bin');
        const baseName = (0, path_1.basename)(originalDest, originalExtname);
        const fullBaseName = (0, path_1.join)((0, path_1.dirname)(originalDest), baseName);
        const ccon = exports.buildAssetLibrary.serialize(instanceRes.asset, {
            debug: options.debug,
            useCCONB: true,
            dontStripDefault: false,
            _exporting: true,
        });
        (0, assert_1.default)(ccon instanceof serialization_1.CCON);
        try {
            await (0, cconb_1.outputCCONFormat)(ccon, fullBaseName);
        }
        catch (error) {
            console.error(error);
            console.error(`outputCCONFormat with asset:(${uuid}) failed!`);
        }
    }
    /**
     * 获取某个资源的构建后序列化数据
     * @param uuid
     */
    serialize(instance, options) {
        if (!instance) {
            return null;
        }
        // 调用 effect 编译器来做 effect 多余数据剔除，不走数据缓存，每次重新剔除生成
        if (instance instanceof cc_1.EffectAsset) {
            const { stripEditorSupport } = require((0, path_1.join)(__dirname, '../../../../assets/effect-compiler/utils.js'));
            instance = stripEditorSupport(instance, options['cc.EffectAsset']);
        }
        // TODO: 引擎 https://github.com/cocos/cocos-engine/issues/14613 该 issue 正式修复关闭后，这段代码可以移除
        // HACK 剔除勾选了 light.staticSettings.editorOnly 的灯光组件
        if (instance instanceof cc_1.SceneAsset) {
            const nodes = instance.scene?.children || [];
            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                const comps = node.getComponentsInChildren(cc_1.LightComponent);
                comps.forEach((comp) => {
                    if (comp.staticSettings?.editorOnly) {
                        comp._destroyImmediate();
                    }
                });
            }
        }
        // 重新反序列化并保存
        return (options.useCCONB ? EditorExtends.serialize : EditorExtends.serializeCompiled)(instance, Object.assign(this.defaultSerializedOptions, {
            compressUuid: !options.debug,
            useCCON: options.useCCONB,
            noNativeDep: !instance._native, // 表明该资源是否存在原生依赖，这个字段在运行时会影响 preload 相关接口的表现
        }));
    }
    /**
     * 获取反序列化后的原始对象
     * @param uuid
     */
    async getRawInstance(asset) {
        const result = {
            asset: null,
            detail: null,
        };
        if (asset.invalid) {
            console.error(i18n_1.default.t('builder.error.asset_import_failed', {
                url: `{asset(${asset.url})}`,
                type: asset_1.default.queryAssetProperty(asset, 'type'),
            }));
            return result;
        }
        const jsonSrc = asset.meta.files.includes('.json') ? asset.library + '.json' : '';
        const cconbSrc = (0, cconb_1.getCCONFormatAssetInLibrary)(asset);
        if (!jsonSrc && !cconbSrc) {
            // TODO 由于目前无法确认，.json 不存在是由于资源本身如此还是因为导入器 bug，只能先 debug 打印
            console.debug(i18n_1.default.t('builder.warn.no_serialized_json', {
                url: `{asset(${asset.url})}`,
                type: asset_1.default.queryAssetProperty(asset, 'type'),
            }));
            return result;
        }
        const data = jsonSrc ? await (0, fs_extra_1.readJSON)(jsonSrc) : await (0, cconb_utils_1.transformCCON)(cconbSrc);
        return this.getRawInstanceFromData(data, asset);
    }
    getRawInstanceFromData(data, asset) {
        const result = {
            asset: null,
            detail: null,
        };
        const deserializeDetails = new cc.deserialize.Details();
        // detail 里面的数组分别一一对应，并且指向 asset 依赖资源的对象，不可随意更改 / 排序
        deserializeDetails.reset();
        const MissingClass = EditorExtends.MissingReporter.classInstance;
        MissingClass.hasMissingClass = false;
        const deserializedAsset = (0, cc_1.deserialize)(data, deserializeDetails, {
            createAssetRefs: true,
            ignoreEditorOnly: true,
            classFinder: MissingClass.classFinder,
        });
        if (!deserializedAsset) {
            console.error(i18n_1.default.t('builder.error.deserialize_failed', {
                url: `{asset(${asset.url})}`,
            }));
            return result;
        }
        // reportMissingClass 会根据 _uuid 来做判断，需要在调用 reportMissingClass 之前赋值
        deserializedAsset._uuid = asset.uuid;
        if (MissingClass.hasMissingClass && !this.hasMissingClassUuids.has(asset.uuid)) {
            MissingClass.reportMissingClass(deserializedAsset);
            this.hasMissingClassUuids.add(asset.uuid);
        }
        // 清空缓存，防止内存泄漏
        MissingClass.reset();
        // 预览时只需找出依赖的资源，无需缓存 asset
        // 检查以及查找对应资源，并返回给对应 asset 数据
        // const missingAssets: string[] = [];
        // 根据这个方法分配假的资源对象, 确保序列化时资源能被重新序列化成 uuid
        const test = this;
        let missingAssetReporter = null;
        deserializeDetails.assignAssetsBy(function (uuid, options) {
            const asset = test.getAsset(uuid);
            if (asset) {
                return EditorExtends.serialize.asAsset(uuid);
            }
            else {
                // if (!missingAssets.includes(uuid)) {
                //     missingAssets.push(uuid);
                test.hasMissingAssetsUuids.add(uuid);
                if (options && options.owner) {
                    missingAssetReporter = missingAssetReporter || new EditorExtends.MissingReporter.object(deserializedAsset);
                    missingAssetReporter.outputLevel = 'warn';
                    missingAssetReporter.stashByOwner(options.owner, options.prop, EditorExtends.serialize.asAsset(uuid, options.type));
                }
                // }
                // remove deleted asset reference
                return null;
            }
        });
        if (missingAssetReporter) {
            missingAssetReporter.reportByOwner();
        }
        // if (missingAssets.length > 0) {
        //     console.warn(
        //         i18n.t('builder.error.required_asset_missing', {
        //             url: `{asset(${asset.url})}`,
        //             uuid: missingAssets.join('\n '),
        //         }),
        //     );
        // }
        // https://github.com/cocos-creator/3d-tasks/issues/6042 处理 prefab 与 scene 名称同步问题
        if (['cc.SceneAsset', 'cc.Prefab'].includes(asset_1.default.queryAssetProperty(asset, 'type'))) {
            deserializedAsset.name = (0, path_1.basename)(asset.source, (0, path_1.extname)(asset.source));
        }
        result.asset = deserializedAsset;
        result.detail = deserializeDetails;
        this.depend[asset.uuid] = [...new Set(deserializeDetails.uuidList)];
        return result;
    }
    /**
     * 重置
     */
    reset() {
        this.assetMap = {};
        this.meta = {};
        this.depend = {};
        this.dependedMap = {};
        this.hasMissingClassUuids.clear();
        this.hasMissingAssetsUuids.clear();
    }
    checkUseCache(asset) {
        // 场景、prefab 资源的缓存，在发生脚本变化后就需要失效, effect 目前有构建剔除机制暂时不缓存结果
        if (!this.useCache || (['cc.SceneAsset', 'cc.Prefab', 'cc.EffectAsset'].includes(asset_1.default.queryAssetProperty(asset, 'type')))) {
            return false;
        }
        return true;
    }
    checkCanSaveCache(uuid) {
        // 场景、prefab 资源的缓存，在发生脚本变化后就需要失效
        if (this.hasMissingClassUuids.has(uuid) || this.hasMissingClassUuids.has(uuid)) {
            return false;
        }
        return true;
    }
    getAssetProperty = asset_1.default.queryAssetProperty;
    url2uuid = asset_1.default.url2uuid;
}
exports.buildAssetLibrary = new BuildAssetLibrary();
function unExpectException(error) {
    console.debug(error);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXNzZXQtbGlicmFyeS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2J1aWxkZXIvd29ya2VyL2J1aWxkZXIvbWFuYWdlci9hc3NldC1saWJyYXJ5LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7O0FBRWIsdUNBQThFO0FBQzlFLCtCQUF3RDtBQUN4RCwyREFBK0M7QUFDL0MsK0NBQThDO0FBQzlDLDJCQUFrRztBQUNsRyxvQ0FBdUM7QUFDdkMsb0RBQTRCO0FBQzVCLDBDQUErRTtBQUUvRSw2RUFBNEQ7QUFFNUQsbUZBQWlFO0FBQ2pFLGtFQUFnRTtBQUNoRSxpRUFBeUM7QUFFekMsUUFBUTtBQUNSLE1BQU0sYUFBYSxHQUFHLE9BQU8sQ0FBQztBQUU5Qjs7O0dBR0c7QUFDSCxNQUFNLGlCQUFpQjtJQUNuQiw2Q0FBNkM7SUFDckMsUUFBUSxHQUEyQixFQUFFLENBQUM7SUFFOUMsSUFBVyxNQUFNO1FBQ2IsTUFBTSxNQUFNLEdBQUcsTUFBTSxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDNUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUNqQixJQUFJLENBQUMsY0FBYyxFQUFFLENBQUM7WUFDdEIsT0FBTyxNQUFNLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUN4QyxDQUFDO1FBQ0QsT0FBTyxNQUFNLENBQUM7SUFDbEIsQ0FBQztJQUVELHNDQUFzQztJQUM5QixNQUFNLEdBQW1CLEVBQUUsQ0FBQztJQUNwQyx1Q0FBdUM7SUFDL0IsV0FBVyxHQUFtQixFQUFFLENBQUM7SUFFakMsSUFBSSxHQUFhLEVBQUUsQ0FBQztJQUU1QixPQUFPO0lBQ0MsWUFBWSxHQUFXLElBQUEsV0FBSSxFQUFDLGdDQUFlLENBQUMsY0FBYyxFQUFFLFVBQVUsQ0FBQyxDQUFDO0lBQ3hFLGVBQWUsR0FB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O0lBRU0sZ0JBQWdCLEdBQUcsZUFBWSxDQUFDLGtCQUFrQixDQUFDO0lBQ25ELFFBQVEsR0FBRyxlQUFZLENBQUMsUUFBUSxDQUFDO0NBQzNDO0FBQ1ksUUFBQSxpQkFBaUIsR0FBRyxJQUFJLGlCQUFpQixFQUFFLENBQUM7QUFFekQsU0FBUyxpQkFBaUIsQ0FBQyxLQUFVO0lBQ2pDLE9BQU8sQ0FBQyxLQUFLLENBQUMsS0FBSyxDQUFDLENBQUM7QUFDekIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IHsgcmVhZEpTT04sIGV4aXN0c1N5bmMsIG91dHB1dEpTT04sIHJlbW92ZVN5bmMsIGNvcHkgfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyBiYXNlbmFtZSwgZGlybmFtZSwgZXh0bmFtZSwgam9pbiB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgQ0NPTiB9IGZyb20gJ2NjL2VkaXRvci9zZXJpYWxpemF0aW9uJztcbmltcG9ydCB7IHRyYW5zZm9ybUNDT04gfSBmcm9tICcuL2Njb25iLXV0aWxzJztcbmltcG9ydCB7IGRlc2VyaWFsaXplLCBFZmZlY3RBc3NldCwgQXNzZXQgYXMgQ0NBc3NldCwgU2NlbmVBc3NldCwgTGlnaHRDb21wb25lbnQsIE5vZGUgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyByZWN1cnNpdmVseSB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCBhc3NlcnQgZnJvbSAnYXNzZXJ0JztcbmltcG9ydCB7IGdldENDT05Gb3JtYXRBc3NldEluTGlicmFyeSwgb3V0cHV0Q0NPTkZvcm1hdCB9IGZyb20gJy4uL3V0aWxzL2Njb25iJztcbmltcG9ydCB7IElBc3NldEluZm8sIElNZXRhTWFwLCBJU2VyaWFsaXplZE9wdGlvbnMsIElVdWlkRGVwZW5kTWFwLCB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IGFzc2V0TWFuYWdlciBmcm9tICcuLi8uLi8uLi8uLi9hc3NldHMvbWFuYWdlci9hc3NldCc7XG5pbXBvcnQgeyBJQXNzZXQsIFF1ZXJ5QXNzZXRzT3B0aW9uLCBJQXNzZXRJbmZvIGFzIElBc3NldEluZm9Gcm9tREIgfSBmcm9tICcuLi8uLi8uLi8uLi9hc3NldHMvQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgYXNzZXREQk1hbmFnZXIgZnJvbSAnLi4vLi4vLi4vLi4vYXNzZXRzL21hbmFnZXIvYXNzZXQtZGInO1xuaW1wb3J0IHsgQnVpbGRHbG9iYWxJbmZvIH0gZnJvbSAnLi4vLi4vLi4vc2hhcmUvYnVpbGRlci1jb25maWcnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vLi4vLi4vYmFzZS9pMThuJztcblxuLy8g54mI5pys5Y+36K6w5b2VXG5jb25zdCBDQUNIRV9WRVJTSU9OID0gJzEuMC4xJztcblxuLyoqXG4gKiDotYTmupDnrqHnkIblmajvvIzkuLvopoHotJ/otKPotYTmupDnmoTnvJPlrZjmm7TmlrBcbiAqIFRPRE8g6ZyA6KaB6L+B56e75YiwIGFzc2V0LWRiIOmHjOmdolxuICovXG5jbGFzcyBCdWlsZEFzc2V0TGlicmFyeSB7XG4gICAgLy8g6LWE5rqQ57Si5byV57yT5a2Y77yM5Y+q6K6w5b2V5byV55So77yM5LiN6ZyA6KaB5ouF5b+D57yT5a2Y5pWw5o2u5YaF5a2Y77yM6ZyA6KaB5rOo5oSPIHJlc2V0IOmBv+WFjeWGheWtmOazhOa8j1xuICAgIHByaXZhdGUgYXNzZXRNYXA6IFJlY29yZDxzdHJpbmcsIElBc3NldD4gPSB7fTtcblxuICAgIHB1YmxpYyBnZXQgYXNzZXRzKCkge1xuICAgICAgICBjb25zdCBhc3NldHMgPSBPYmplY3QudmFsdWVzKHRoaXMuYXNzZXRNYXApO1xuICAgICAgICBpZiAoIWFzc2V0cy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMucXVlcnlBbGxBc3NldHMoKTtcbiAgICAgICAgICAgIHJldHVybiBPYmplY3QudmFsdWVzKHRoaXMuYXNzZXRNYXApO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBhc3NldHM7XG4gICAgfVxuXG4gICAgLy8g6LWE5rqQ5L6d6LWW5YWz57O757yT5a2YLCB7IHV1aWQ6IOatpOi1hOa6kOS+nei1lueahOi1hOa6kCB1dWlkIOaVsOe7hH1cbiAgICBwcml2YXRlIGRlcGVuZDogSVV1aWREZXBlbmRNYXAgPSB7fTtcbiAgICAvLyDotYTmupDnmoTooqvkvp3otZblhbPns7vnvJPlrZjvvIx7IHV1aWQ6IOS+nei1luatpOi1hOa6kOeahOi1hOa6kCB1dWlkIOaVsOe7hH1cbiAgICBwcml2YXRlIGRlcGVuZGVkTWFwOiBJVXVpZERlcGVuZE1hcCA9IHt9O1xuXG4gICAgcHJpdmF0ZSBtZXRhOiBJTWV0YU1hcCA9IHt9O1xuXG4gICAgLy8g57yT5a2Y5Zyw5Z2AXG4gICAgcHJpdmF0ZSBjYWNoZVRlbXBEaXI6IHN0cmluZyA9IGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RUZW1wRGlyLCAnYXNzZXQtZGInKTtcbiAgICBwcml2YXRlIGFzc2V0TXRpbWVDYWNoZTogUmVjb3JkPHN0cmluZywgbnVtYmVyPiA9IHt9O1xuICAgIHByaXZhdGUgYXNzZXRNdGltZUNhY2hlRmlsZTogc3RyaW5nID0gam9pbihCdWlsZEdsb2JhbEluZm8ucHJvamVjdFRlbXBEaXIsICdidWlsZGVyJywgJ2Fzc2V0cy1tdGltZS5qc29uJyk7XG5cbiAgICAvLyDmmK/lkKbkvb/nlKjnvJPlrZjlvIDlhbNcbiAgICBwdWJsaWMgdXNlQ2FjaGUgPSB0cnVlO1xuXG4gICAgLy8g5pS26ZuG5Y+N5bqP5YiX5YyW6L+H56iL5Ye6546w5byC5bi455qE6LWE5rqQIG1hcCDvvIjkuI3nvJPlrZjvvIlcbiAgICBwcml2YXRlIGhhc01pc3NpbmdDbGFzc1V1aWRzID0gbmV3IFNldCgpO1xuICAgIHByaXZhdGUgaGFzTWlzc2luZ0Fzc2V0c1V1aWRzID0gbmV3IFNldCgpO1xuICAgIC8vIOWtmOWCqCBhc3NldCBwYXRoIOS4jiB1dWlkIOe0ouW8leWFs+ezu1xuICAgIHB1YmxpYyBwYXRoVG9VdWlkOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG5cbiAgICAvLyDpu5jorqTnmoTluo/liJfljJbpgInpoblcbiAgICBwcml2YXRlIGRlZmF1bHRTZXJpYWxpemVkT3B0aW9ucyA9IHtcbiAgICAgICAgY29tcHJlc3NVdWlkOiB0cnVlLCAvLyDmmK/lkKbmmK/kvZzkuLrmraPlvI/miZPljIXlr7zlh7rnmoTluo/liJfljJbmk43kvZxcbiAgICAgICAgc3RyaW5naWZ5OiBmYWxzZSwgLy8g5bqP5YiX5YyW5Ye65p2l55qE5LulIGpzb24g5a2X56ym5Liy5b2i5byP6L+Y5pivIGpzb24g5a+56LGh5pi+56S6LOi/meS4quimgeWGmeatu+e7n+S4gO+8jOWQpuWImeWvuSBqc29uIOWBmuWkhOeQhueahOaXtuWAmemDvemcgOimgeWBmuexu+Wei+WIpOaWrVxuICAgICAgICBkb250U3RyaXBEZWZhdWx0OiBmYWxzZSxcbiAgICAgICAgdXNlQ0NPTjogZmFsc2UsXG4gICAgICAgIGtlZXBOb2RlVXVpZDogZmFsc2UsIC8vIOW6j+WIl+WMluWQjuaYr+WQpuS/neeVmeiKgueCuee7hOS7tueahCB1dWlkIOaVsOaNrlxuICAgIH07XG5cbiAgICBhc3luYyBpbml0TXRpbWVDYWNoZSgpIHtcbiAgICAgICAgaWYgKGV4aXN0c1N5bmModGhpcy5hc3NldE10aW1lQ2FjaGVGaWxlKSkge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICB0aGlzLmFzc2V0TXRpbWVDYWNoZSA9IChhd2FpdCByZWFkSlNPTih0aGlzLmFzc2V0TXRpbWVDYWNoZUZpbGUpKSB8fCB7fTtcbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7IH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIGFzeW5jIHNhdmVNdGltZUNhY2hlKCkge1xuICAgICAgICBhd2FpdCBvdXRwdXRKU09OKHRoaXMuYXNzZXRNdGltZUNhY2hlRmlsZSwgdGhpcy5hc3NldE10aW1lQ2FjaGUpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOi1hOa6kOeuoeeQhuWZqOWIneWni+WMllxuICAgICAqL1xuICAgIGFzeW5jIGluaXQoKSB7XG4gICAgICAgIHRoaXMucXVlcnlBbGxBc3NldHMoKTtcbiAgICAgICAgLy8gVE9ETyDlhYHorrjlpJbpg6jkv67mlLlcbiAgICAgICAgdGhpcy5kZWZhdWx0U2VyaWFsaXplZE9wdGlvbnMua2VlcE5vZGVVdWlkID0gZmFsc2U7XG4gICAgICAgIHRoaXMudXNlQ2FjaGUgPSB0cnVlO1xuICAgICAgICBjb25zb2xlLmRlYnVnKGBpbml0IGN1c3RvbSBjb25maWc6IGtlZXBOb2RlVXVpZDogJHt0aGlzLmRlZmF1bHRTZXJpYWxpemVkT3B0aW9ucy5rZWVwTm9kZVV1aWR9LCB1c2VDYWNoZTogJHt0aGlzLnVzZUNhY2hlfWApO1xuICAgICAgICBhd2FpdCB0aGlzLmluaXRNdGltZUNhY2hlKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i5YWo6YOo6LWE5rqQ77yM5YyF5ous5a2Q6LWE5rqQXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgcXVlcnlBbGxBc3NldHMoKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0TWFwOiBSZWNvcmQ8c3RyaW5nLCBJQXNzZXQ+ID0ge307XG4gICAgICAgIGNvbnN0IGFzc2V0REJNYXAgPSBhc3NldERCTWFuYWdlci5hc3NldERCTWFwO1xuICAgICAgICAvLyDlvqrnjq/mr4/kuIDkuKrlt7Lnu4/lkK/liqjnmoQgZGF0YWJhc2VcbiAgICAgICAgZm9yIChjb25zdCBuYW1lIGluIGFzc2V0REJNYXApIHtcbiAgICAgICAgICAgIGNvbnN0IGRhdGFiYXNlID0gYXNzZXREQk1hcFtuYW1lXTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgYXNzZXQgb2YgZGF0YWJhc2UudXVpZDJhc3NldC52YWx1ZXMoKSkge1xuICAgICAgICAgICAgICAgIHJlY3Vyc2l2ZWx5KGFzc2V0LCAoYXNzZXQ6IElBc3NldCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBhc3NldE1hcFthc3NldC51dWlkXSA9IGFzc2V0O1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuYXNzZXRNYXAgPSBhc3NldE1hcDtcbiAgICAgICAgcmV0dXJuIHRoaXMuYXNzZXRzO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPlui1hOa6kOeahOe8k+WtmOebruW9lVxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGdldEFzc2V0VGVtcERpckJ5VXVpZCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgLy8g57yT5a2Y55uu5b2V6ZyA6KaB5qC55o2uIGRiIOebruW9leeahOS4jeWQjOWPkeeUn+WPmOWMllxuICAgICAgICBjb25zdCBkYk5hbWUgPSB0aGlzLmdldEFzc2V0KHV1aWQpLl9hc3NldERCLm9wdGlvbnMubmFtZTtcbiAgICAgICAgcmV0dXJuIGpvaW4odGhpcy5jYWNoZVRlbXBEaXIsIGRiTmFtZSwgdXVpZC5zdWJzdHIoMCwgMiksIHV1aWQsICdidWlsZCcgKyBDQUNIRV9WRVJTSU9OKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDliKDpmaTkuIDkuKrotYTmupDnmoTnvJPlrZhcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqL1xuICAgIHB1YmxpYyBjbGVhckFzc2V0KHV1aWQ6IHN0cmluZykge1xuICAgICAgICAvLyDnp7vpmaTnvJPlrZjnmoTluo/liJfljJbkv6Hmga9cbiAgICAgICAgY29uc3QgY2FjaGVGaWxlID0gdGhpcy5nZXRBc3NldFRlbXBEaXJCeVV1aWQodXVpZCk7XG4gICAgICAgIGlmIChjYWNoZUZpbGUgJiYgZXhpc3RzU3luYyhjYWNoZUZpbGUpKSB7XG4gICAgICAgICAgICByZW1vdmVTeW5jKGNhY2hlRmlsZSk7XG4gICAgICAgIH1cbiAgICAgICAgZGVsZXRlIHRoaXMuZGVwZW5kW3V1aWRdO1xuICAgICAgICAvLyDnp7vpmaQgZGVwZW5kIOmHjOmdoueahOW8leeUqOeahOebuOWFsyB1dWlkIOaVsOaNrlxuICAgICAgICBPYmplY3Qua2V5cyh0aGlzLmRlcGVuZCkuZm9yRWFjaCgodXVpZCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgdXVpZHMgPSB0aGlzLmRlcGVuZFt1dWlkXTtcbiAgICAgICAgICAgIHV1aWRzLmluY2x1ZGVzKHV1aWQpICYmIHV1aWRzLnNwbGljZSgwLCB1dWlkcy5pbmRleE9mKHV1aWQpKTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i5LiA5Liq6LWE5rqQ55qEIG1ldGEg5pWw5o2uXG4gICAgICogQHBhcmFtIHV1aWRcbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0TWV0YSh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKHRoaXMubWV0YVt1dWlkXSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5tZXRhW3V1aWRdO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHRoaXMubWV0YVt1dWlkXSA9IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0TWV0YSh1dWlkKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYWRkTWV0YSh1dWlkOiBzdHJpbmcsIG1ldGE6IGFueSkge1xuICAgICAgICBtZXRhICYmICh0aGlzLm1ldGFbdXVpZF0gPSBtZXRhKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0QXNzZXQodXVpZDogc3RyaW5nKTogSUFzc2V0IHtcbiAgICAgICAgcmV0dXJuIHRoaXMuYXNzZXRNYXBbdXVpZF0gfHwgYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXQodXVpZCk7XG4gICAgfVxuXG4gICAgcHVibGljIHF1ZXJ5QXNzZXRzQnlPcHRpb25zKG9wdGlvbnM6IFF1ZXJ5QXNzZXRzT3B0aW9uKTogSUFzc2V0W10ge1xuICAgICAgICByZXR1cm4gYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRzKG9wdGlvbnMpO1xuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyBxdWVyeUFzc2V0VXNlcnModXVpZDogc3RyaW5nKTogUHJvbWlzZTxzdHJpbmdbXT4ge1xuICAgICAgICBpZiAodGhpcy5kZXBlbmRlZE1hcFt1dWlkXSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZGVwZW5kZWRNYXBbdXVpZF07XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5kZXBlbmRlZE1hcFt1dWlkXSA9IGF3YWl0IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0VXNlcnModXVpZCkgfHwgW107XG4gICAgICAgIHJldHVybiB0aGlzLmRlcGVuZGVkTWFwW3V1aWRdO1xuICAgIH1cblxuICAgIC8qKlxuICog6I635Y+W5LiA5Liq6LWE5rqQ55qEIGFzc2V0IGluZm8g5pWw5o2uXG4gKiBAcGFyYW0gdXVpZFxuICovXG4gICAgcHVibGljIGdldEFzc2V0SW5mbyh1dWlkOiBzdHJpbmcsIGRhdGFLZXlzOiAoa2V5b2YgSUFzc2V0SW5mb0Zyb21EQilbXSA9IFsnc3ViQXNzZXRzJywgJ210aW1lJywgJ21ldGEnLCAnZGVwZW5kcyddKSB7XG4gICAgICAgIHJldHVybiBhc3NldE1hbmFnZXIucXVlcnlBc3NldEluZm8odXVpZCwgZGF0YUtleXMpIGFzIHVua25vd24gYXMgSUFzc2V0SW5mbztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmn6Xor6LkuIDkuKrotYTmupDkvp3otZbnmoTlhbbku5botYTmupDnmoTmlrnms5VcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBnZXREZXBlbmRVdWlkcyh1dWlkOiBzdHJpbmcpOiBQcm9taXNlPHN0cmluZ1tdPiB7XG4gICAgICAgIGlmICh0aGlzLmRlcGVuZFt1dWlkXSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZGVwZW5kW3V1aWRdO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGFzc2V0ID0gdGhpcy5nZXRBc3NldCh1dWlkKTtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICB9XG4gICAgICAgIC8vIGNjLlNjZW5lQXNzZXQgY2MuUHJlZmFiIOexu+Wei+S4jeWPr+S9v+eUqCBkYiDnvJPlrZjnmoTkvp3otZbkv6Hmga/vvIzlm6DkuLrlrZjlgqjkuobohJrmnKzkv6Hmga/vvIznm7jlhbPnmoTmm7TmlrDmnLrliLbnm67liY3mnInpl67popjvvIzojrflj5bnmoTmlbDmja7kvJrmnInlhpfkvZlcbiAgICAgICAgaWYgKCFbJ2NjLlNjZW5lQXNzZXQnLCAnY2MuUHJlZmFiJ10uaW5jbHVkZXMoYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ3R5cGUnKSkpIHtcbiAgICAgICAgICAgIHRoaXMuZGVwZW5kW3V1aWRdID0gYXdhaXQgYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXREZXBlbmRlbmNpZXModXVpZCkgfHwgW107XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5kZXBlbmRbdXVpZF07XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgdGhpcy5nZXRSYXdJbnN0YW5jZShhc3NldCk7XG5cbiAgICAgICAgcmV0dXJuIHRoaXMuZGVwZW5kW3V1aWRdIHx8IFtdO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa3seW6puiOt+WPluaMh+WumiB1dWlkIOi1hOa6kOeahOS+nei1lui1hOa6kCB1dWlkIOWIl+ihqFxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGdldERlcGVuZFV1aWRzRGVlcCh1dWlkOiBzdHJpbmcpOiBQcm9taXNlPHN0cmluZ1tdPiB7XG4gICAgICAgIGxldCByZXN1bHQ6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGxldCB0ZW1wOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgICBjb25zdCBkZXBlbmRzID0gYXdhaXQgdGhpcy5nZXREZXBlbmRVdWlkcyh1dWlkKTtcbiAgICAgICAgaWYgKCFkZXBlbmRzKSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgdGVtcCA9IFsuLi5kZXBlbmRzXTtcbiAgICAgICAgcmVzdWx0ID0gWy4uLmRlcGVuZHNdO1xuICAgICAgICBkbyB7XG4gICAgICAgICAgICBjb25zdCByZXMgPSBbXTtcbiAgICAgICAgICAgIGZvciAoY29uc3Qgc3ViVXVpZCBvZiB0ZW1wKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgZGVwZW5kID0gYXdhaXQgdGhpcy5nZXREZXBlbmRVdWlkcyhzdWJVdWlkKTtcbiAgICAgICAgICAgICAgICByZXMucHVzaCguLi5kZXBlbmQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8g5YmU6Zmk5bey5a2Y5Zyo55qE6LWE5rqQ6YG/5YWN5b6q546v5L6d6LWW5pe255qE5q275b6q546vXG4gICAgICAgICAgICB0ZW1wID0gcmVzLmZpbHRlcigodXVpZCkgPT4gIXJlc3VsdC5pbmNsdWRlcyh1dWlkKSk7XG4gICAgICAgICAgICByZXN1bHQucHVzaCguLi50ZW1wKTtcbiAgICAgICAgfSB3aGlsZSAodGVtcC5sZW5ndGggPiAwKTtcbiAgICAgICAgcmV0dXJuIEFycmF5LmZyb20obmV3IFNldChyZXN1bHQpKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bmn5DkuKrotYTmupDnmoTlj43luo/liJfljJblr7nosaFcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqL1xuICAgIGFzeW5jIGdldEluc3RhbmNlKGFzc2V0OiBJQXNzZXQpIHtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaW5zdGFuY2VSZXN1bHQgPSBhd2FpdCB0aGlzLmdldFJhd0luc3RhbmNlKGFzc2V0KTtcbiAgICAgICAgcmV0dXJuIGluc3RhbmNlUmVzdWx0LmFzc2V0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPlumHjeaWsOW6j+WIl+WMluWQjueahOWNs+Wwhui+k+WHuueahCBKU09OIOaVsOaNrlxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICogQHBhcmFtIG9wdGlvbnNcbiAgICAgKiBAcmV0dXJuc1xuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBnZXRTZXJpYWxpemVkSlNPTih1dWlkOiBzdHJpbmcsIG9wdGlvbnM6IElTZXJpYWxpemVkT3B0aW9ucyk6IFByb21pc2U8YW55IHwgbnVsbD4ge1xuICAgICAgICBjb25zdCBhc3NldCA9IHRoaXMuZ2V0QXNzZXQodXVpZCk7XG4gICAgICAgIGlmICghYXNzZXQgfHwgIWFzc2V0Lm1ldGEuZmlsZXMuaW5jbHVkZXMoJy5qc29uJykpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIOaehOW7uue8k+WtmOeahOaWh+S7tuWkuVxuICAgICAgICBjb25zdCBjYWNoZUZpbGUgPSBqb2luKHRoaXMuZ2V0QXNzZXRUZW1wRGlyQnlVdWlkKHV1aWQpISwgYCR7b3B0aW9ucy5kZWJ1ZyA/ICdkZWJ1ZycgOiAncmVsZWFzZSd9Lmpzb25gKTtcbiAgICAgICAgaWYgKHRoaXMuY2hlY2tVc2VDYWNoZShhc3NldCkgJiYgZXhpc3RzU3luYyhjYWNoZUZpbGUpKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIHJldHVybiBhd2FpdCByZWFkSlNPTihjYWNoZUZpbGUpO1xuICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICB1bkV4cGVjdEV4Y2VwdGlvbihlcnJvcik7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCByZXN1bHQ6IGFueSA9IGF3YWl0IHRoaXMuZ2V0UmF3SW5zdGFuY2UoYXNzZXQpO1xuICAgICAgICBpZiAoIXJlc3VsdC5hc3NldCkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihpMThuLnQoJ2J1aWxkZXIuZXJyb3IuZ2V0X2Fzc2V0X2pzb25fZmFpbGVkJywge1xuICAgICAgICAgICAgICAgIHVybDogYXNzZXQudXJsLFxuICAgICAgICAgICAgICAgIHR5cGU6IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd0eXBlJyksXG4gICAgICAgICAgICB9KSk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGpzb25PYmplY3QgPSB0aGlzLnNlcmlhbGl6ZShyZXN1bHQuYXNzZXQsIG9wdGlvbnMpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8g5aaC5p6c5LiK5LiA5q2l6K+75Y+W57yT5a2Y5pyJ5aSx6LSl77yM5ZCO57ut5LiN5YaN5L+d5a2Y57yT5a2YXG4gICAgICAgICAgICBpZiAodGhpcy5jaGVja0NhblNhdmVDYWNoZShhc3NldC51dWlkKSkge1xuICAgICAgICAgICAgICAgIGF3YWl0IG91dHB1dEpTT04oY2FjaGVGaWxlLCBqc29uT2JqZWN0LCB7XG4gICAgICAgICAgICAgICAgICAgIHNwYWNlczogNCxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICB0aGlzLmFzc2V0TXRpbWVDYWNoZVthc3NldC51dWlkXSA9IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICdtdGltZScpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdW5FeHBlY3RFeGNlcHRpb24oZXJyb3IpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBqc29uT2JqZWN0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOebtOaOpeeUn+aIkOafkOS4qui1hOa6kOeahOaehOW7uuWQjuaVsOaNrlxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICogQHBhcmFtIGRlYnVnXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIG91dHB1dEFzc2V0cyh1dWlkOiBzdHJpbmcsIGRlc3Q6IHN0cmluZywgZGVidWc6IGJvb2xlYW4pIHtcbiAgICAgICAgY29uc3QgY2FjaGVGaWxlID0gam9pbih0aGlzLmdldEFzc2V0VGVtcERpckJ5VXVpZCh1dWlkKSEsIGAke2RlYnVnID8gJ2RlYnVnJyA6ICdyZWxlYXNlJ30uanNvbmApO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgaWYgKHRoaXMuY2hlY2tDYW5TYXZlQ2FjaGUodXVpZCkpIHtcbiAgICAgICAgICAgICAgICBhd2FpdCBjb3B5KGNhY2hlRmlsZSwgZGVzdCk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdW5FeHBlY3RFeGNlcHRpb24oZXJyb3IpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGpzb25PYmplY3QgPSB0aGlzLmdldFNlcmlhbGl6ZWRKU09OKHV1aWQsIHtcbiAgICAgICAgICAgIGRlYnVnLFxuICAgICAgICB9KTtcbiAgICAgICAgaWYgKCFqc29uT2JqZWN0KSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IG91dHB1dEpTT04oY2FjaGVGaWxlLCBqc29uT2JqZWN0KTtcbiAgICAgICAgICAgIGNvcHkoY2FjaGVGaWxlLCBkZXN0KTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHVuRXhwZWN0RXhjZXB0aW9uKGVycm9yKTtcbiAgICAgICAgICAgIGF3YWl0IG91dHB1dEpTT04oZGVzdCwganNvbk9iamVjdCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgb3V0cHV0Q0NPTkFzc2V0KFxuICAgICAgICB1dWlkOiBzdHJpbmcsXG4gICAgICAgIGRlc3Q6IHN0cmluZyxcbiAgICAgICAgb3B0aW9uczogSVNlcmlhbGl6ZWRPcHRpb25zLFxuICAgICkge1xuICAgICAgICBjb25zdCBpbnN0YW5jZVJlcyA9IGF3YWl0IHRoaXMuZ2V0UmF3SW5zdGFuY2UodGhpcy5nZXRBc3NldCh1dWlkKSk7XG4gICAgICAgIGlmICghaW5zdGFuY2VSZXMgfHwgIWluc3RhbmNlUmVzLmFzc2V0KSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGBnZXQgaW5zdGFuY2UgKCR7dXVpZH0pIGZhaWxlZCFgKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOebruWJjeaJgOaciSBDQ09OIOi1hOS6p+WcqOi1hOS6p+W6k+mHjOmdoueahOWQjue8gOmDveaYryAuYmluXG4gICAgICAgIC8vIOWQjumdouWmguaenOiwg+aVtOS6hui/memHjOimgeWvueW6lOiwg+aVtOOAglxuICAgICAgICAvLyDmlq3oqIDkuIDkuIvvvIznoa7kv53msqHpl67popjjgIJcbiAgICAgICAgY29uc3Qgb3JpZ2luYWxEZXN0ID0gZGVzdDtcbiAgICAgICAgY29uc3Qgb3JpZ2luYWxFeHRuYW1lID0gZXh0bmFtZShvcmlnaW5hbERlc3QpO1xuICAgICAgICBhc3NlcnQob3JpZ2luYWxFeHRuYW1lID09PSAnLmJpbicpO1xuICAgICAgICBjb25zdCBiYXNlTmFtZSA9IGJhc2VuYW1lKG9yaWdpbmFsRGVzdCwgb3JpZ2luYWxFeHRuYW1lKTtcbiAgICAgICAgY29uc3QgZnVsbEJhc2VOYW1lID0gam9pbihkaXJuYW1lKG9yaWdpbmFsRGVzdCksIGJhc2VOYW1lKTtcblxuICAgICAgICBjb25zdCBjY29uOiBDQ09OID0gYnVpbGRBc3NldExpYnJhcnkuc2VyaWFsaXplKGluc3RhbmNlUmVzLmFzc2V0LCB7XG4gICAgICAgICAgICBkZWJ1Zzogb3B0aW9ucy5kZWJ1ZyxcbiAgICAgICAgICAgIHVzZUNDT05COiB0cnVlLFxuICAgICAgICAgICAgZG9udFN0cmlwRGVmYXVsdDogZmFsc2UsXG4gICAgICAgICAgICBfZXhwb3J0aW5nOiB0cnVlLFxuICAgICAgICB9KTtcbiAgICAgICAgYXNzZXJ0KGNjb24gaW5zdGFuY2VvZiBDQ09OKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IG91dHB1dENDT05Gb3JtYXQoY2NvbiwgZnVsbEJhc2VOYW1lKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgb3V0cHV0Q0NPTkZvcm1hdCB3aXRoIGFzc2V0Oigke3V1aWR9KSBmYWlsZWQhYCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bmn5DkuKrotYTmupDnmoTmnoTlu7rlkI7luo/liJfljJbmlbDmja5cbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqL1xuICAgIHB1YmxpYyBzZXJpYWxpemUoaW5zdGFuY2U6IGFueSwgb3B0aW9uczogSVNlcmlhbGl6ZWRPcHRpb25zKSB7XG4gICAgICAgIGlmICghaW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g6LCD55SoIGVmZmVjdCDnvJbor5HlmajmnaXlgZogZWZmZWN0IOWkmuS9meaVsOaNruWJlOmZpO+8jOS4jei1sOaVsOaNrue8k+WtmO+8jOavj+asoemHjeaWsOWJlOmZpOeUn+aIkFxuICAgICAgICBpZiAoaW5zdGFuY2UgaW5zdGFuY2VvZiBFZmZlY3RBc3NldCkge1xuICAgICAgICAgICAgY29uc3QgeyBzdHJpcEVkaXRvclN1cHBvcnQgfSA9IHJlcXVpcmUoam9pbihfX2Rpcm5hbWUsICcuLi8uLi8uLi8uLi9hc3NldHMvZWZmZWN0LWNvbXBpbGVyL3V0aWxzLmpzJykpO1xuICAgICAgICAgICAgaW5zdGFuY2UgPSBzdHJpcEVkaXRvclN1cHBvcnQoaW5zdGFuY2UsIG9wdGlvbnNbJ2NjLkVmZmVjdEFzc2V0J10pO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVE9ETzog5byV5pOOIGh0dHBzOi8vZ2l0aHViLmNvbS9jb2Nvcy9jb2Nvcy1lbmdpbmUvaXNzdWVzLzE0NjEzIOivpSBpc3N1ZSDmraPlvI/kv67lpI3lhbPpl63lkI7vvIzov5nmrrXku6PnoIHlj6/ku6Xnp7vpmaRcbiAgICAgICAgLy8gSEFDSyDliZTpmaTli77pgInkuoYgbGlnaHQuc3RhdGljU2V0dGluZ3MuZWRpdG9yT25seSDnmoTnga/lhYnnu4Tku7ZcbiAgICAgICAgaWYgKGluc3RhbmNlIGluc3RhbmNlb2YgU2NlbmVBc3NldCkge1xuICAgICAgICAgICAgY29uc3Qgbm9kZXMgPSBpbnN0YW5jZS5zY2VuZT8uY2hpbGRyZW4gfHwgW107XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG5vZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgbm9kZTogTm9kZSA9IG5vZGVzW2ldO1xuICAgICAgICAgICAgICAgIGNvbnN0IGNvbXBzID0gbm9kZS5nZXRDb21wb25lbnRzSW5DaGlsZHJlbihMaWdodENvbXBvbmVudCk7XG4gICAgICAgICAgICAgICAgY29tcHMuZm9yRWFjaCgoY29tcDogTGlnaHRDb21wb25lbnQpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGNvbXAuc3RhdGljU2V0dGluZ3M/LmVkaXRvck9ubHkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbXAuX2Rlc3Ryb3lJbW1lZGlhdGUoKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8g6YeN5paw5Y+N5bqP5YiX5YyW5bm25L+d5a2YXG4gICAgICAgIHJldHVybiAob3B0aW9ucy51c2VDQ09OQiA/IEVkaXRvckV4dGVuZHMuc2VyaWFsaXplIDogRWRpdG9yRXh0ZW5kcy5zZXJpYWxpemVDb21waWxlZCkoXG4gICAgICAgICAgICBpbnN0YW5jZSxcbiAgICAgICAgICAgIE9iamVjdC5hc3NpZ24odGhpcy5kZWZhdWx0U2VyaWFsaXplZE9wdGlvbnMsIHtcbiAgICAgICAgICAgICAgICBjb21wcmVzc1V1aWQ6ICFvcHRpb25zLmRlYnVnLFxuICAgICAgICAgICAgICAgIHVzZUNDT046IG9wdGlvbnMudXNlQ0NPTkIsXG4gICAgICAgICAgICAgICAgbm9OYXRpdmVEZXA6ICFpbnN0YW5jZS5fbmF0aXZlLCAvLyDooajmmI7or6XotYTmupDmmK/lkKblrZjlnKjljp/nlJ/kvp3otZbvvIzov5nkuKrlrZfmrrXlnKjov5DooYzml7bkvJrlvbHlk40gcHJlbG9hZCDnm7jlhbPmjqXlj6PnmoTooajnjrBcbiAgICAgICAgICAgIH0pLFxuICAgICAgICApO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPluWPjeW6j+WIl+WMluWQjueahOWOn+Wni+WvueixoVxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHJpdmF0ZSBhc3luYyBnZXRSYXdJbnN0YW5jZShhc3NldDogSUFzc2V0KSB7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IHtcbiAgICAgICAgICAgIGFzc2V0OiBudWxsLFxuICAgICAgICAgICAgZGV0YWlsOiBudWxsLFxuICAgICAgICB9O1xuICAgICAgICBpZiAoYXNzZXQuaW52YWxpZCkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihcbiAgICAgICAgICAgICAgICBpMThuLnQoJ2J1aWxkZXIuZXJyb3IuYXNzZXRfaW1wb3J0X2ZhaWxlZCcsIHtcbiAgICAgICAgICAgICAgICAgICAgdXJsOiBge2Fzc2V0KCR7YXNzZXQudXJsfSl9YCxcbiAgICAgICAgICAgICAgICAgICAgdHlwZTogYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ3R5cGUnKSxcbiAgICAgICAgICAgICAgICB9KSxcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QganNvblNyYyA9IGFzc2V0Lm1ldGEuZmlsZXMuaW5jbHVkZXMoJy5qc29uJykgPyBhc3NldC5saWJyYXJ5ICsgJy5qc29uJyA6ICcnO1xuICAgICAgICBjb25zdCBjY29uYlNyYyA9IGdldENDT05Gb3JtYXRBc3NldEluTGlicmFyeShhc3NldCk7XG4gICAgICAgIGlmICghanNvblNyYyAmJiAhY2NvbmJTcmMpIHtcbiAgICAgICAgICAgIC8vIFRPRE8g55Sx5LqO55uu5YmN5peg5rOV56Gu6K6k77yMLmpzb24g5LiN5a2Y5Zyo5piv55Sx5LqO6LWE5rqQ5pys6Lqr5aaC5q2k6L+Y5piv5Zug5Li65a+85YWl5ZmoIGJ1Z++8jOWPquiDveWFiCBkZWJ1ZyDmiZPljbBcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoXG4gICAgICAgICAgICAgICAgaTE4bi50KCdidWlsZGVyLndhcm4ubm9fc2VyaWFsaXplZF9qc29uJywge1xuICAgICAgICAgICAgICAgICAgICB1cmw6IGB7YXNzZXQoJHthc3NldC51cmx9KX1gLFxuICAgICAgICAgICAgICAgICAgICB0eXBlOiBhc3NldE1hbmFnZXIucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAndHlwZScpLFxuICAgICAgICAgICAgICAgIH0pLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBkYXRhID0ganNvblNyYyA/IGF3YWl0IHJlYWRKU09OKGpzb25TcmMpIDogYXdhaXQgdHJhbnNmb3JtQ0NPTihjY29uYlNyYyk7XG4gICAgICAgIHJldHVybiB0aGlzLmdldFJhd0luc3RhbmNlRnJvbURhdGEoZGF0YSwgYXNzZXQpO1xuICAgIH1cblxuICAgIGdldFJhd0luc3RhbmNlRnJvbURhdGEoZGF0YTogQ0NPTiB8IE9iamVjdCwgYXNzZXQ6IElBc3NldCkge1xuICAgICAgICBjb25zdCByZXN1bHQ6IHtcbiAgICAgICAgICAgIGFzc2V0OiBDQ0Fzc2V0IHwgbnVsbDtcbiAgICAgICAgICAgIGRldGFpbDogc3RyaW5nIHwgbnVsbDtcbiAgICAgICAgfSA9IHtcbiAgICAgICAgICAgIGFzc2V0OiBudWxsLFxuICAgICAgICAgICAgZGV0YWlsOiBudWxsLFxuICAgICAgICB9O1xuICAgICAgICBjb25zdCBkZXNlcmlhbGl6ZURldGFpbHMgPSBuZXcgY2MuZGVzZXJpYWxpemUuRGV0YWlscygpO1xuICAgICAgICAvLyBkZXRhaWwg6YeM6Z2i55qE5pWw57uE5YiG5Yir5LiA5LiA5a+55bqU77yM5bm25LiU5oyH5ZCRIGFzc2V0IOS+nei1lui1hOa6kOeahOWvueixoe+8jOS4jeWPr+maj+aEj+abtOaUuSAvIOaOkuW6j1xuICAgICAgICBkZXNlcmlhbGl6ZURldGFpbHMucmVzZXQoKTtcbiAgICAgICAgY29uc3QgTWlzc2luZ0NsYXNzID0gRWRpdG9yRXh0ZW5kcy5NaXNzaW5nUmVwb3J0ZXIuY2xhc3NJbnN0YW5jZTtcbiAgICAgICAgTWlzc2luZ0NsYXNzLmhhc01pc3NpbmdDbGFzcyA9IGZhbHNlO1xuICAgICAgICBjb25zdCBkZXNlcmlhbGl6ZWRBc3NldCA9IGRlc2VyaWFsaXplKGRhdGEsIGRlc2VyaWFsaXplRGV0YWlscywge1xuICAgICAgICAgICAgY3JlYXRlQXNzZXRSZWZzOiB0cnVlLFxuICAgICAgICAgICAgaWdub3JlRWRpdG9yT25seTogdHJ1ZSxcbiAgICAgICAgICAgIGNsYXNzRmluZGVyOiBNaXNzaW5nQ2xhc3MuY2xhc3NGaW5kZXIsXG4gICAgICAgIH0pIGFzIENDQXNzZXQ7XG4gICAgICAgIGlmICghZGVzZXJpYWxpemVkQXNzZXQpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoXG4gICAgICAgICAgICAgICAgaTE4bi50KCdidWlsZGVyLmVycm9yLmRlc2VyaWFsaXplX2ZhaWxlZCcsIHtcbiAgICAgICAgICAgICAgICAgICAgdXJsOiBge2Fzc2V0KCR7YXNzZXQudXJsfSl9YCxcbiAgICAgICAgICAgICAgICB9KSxcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgICAgICB9XG4gICAgICAgIC8vIHJlcG9ydE1pc3NpbmdDbGFzcyDkvJrmoLnmja4gX3V1aWQg5p2l5YGa5Yik5pat77yM6ZyA6KaB5Zyo6LCD55SoIHJlcG9ydE1pc3NpbmdDbGFzcyDkuYvliY3otYvlgLxcbiAgICAgICAgZGVzZXJpYWxpemVkQXNzZXQuX3V1aWQgPSBhc3NldC51dWlkO1xuXG4gICAgICAgIGlmIChNaXNzaW5nQ2xhc3MuaGFzTWlzc2luZ0NsYXNzICYmICF0aGlzLmhhc01pc3NpbmdDbGFzc1V1aWRzLmhhcyhhc3NldC51dWlkKSkge1xuICAgICAgICAgICAgTWlzc2luZ0NsYXNzLnJlcG9ydE1pc3NpbmdDbGFzcyhkZXNlcmlhbGl6ZWRBc3NldCk7XG4gICAgICAgICAgICB0aGlzLmhhc01pc3NpbmdDbGFzc1V1aWRzLmFkZChhc3NldC51dWlkKTtcbiAgICAgICAgfVxuICAgICAgICAvLyDmuIXnqbrnvJPlrZjvvIzpmLLmraLlhoXlrZjms4TmvI9cbiAgICAgICAgTWlzc2luZ0NsYXNzLnJlc2V0KCk7XG4gICAgICAgIC8vIOmihOiniOaXtuWPqumcgOaJvuWHuuS+nei1lueahOi1hOa6kO+8jOaXoOmcgOe8k+WtmCBhc3NldFxuICAgICAgICAvLyDmo4Dmn6Xku6Xlj4rmn6Xmib7lr7nlupTotYTmupDvvIzlubbov5Tlm57nu5nlr7nlupQgYXNzZXQg5pWw5o2uXG4gICAgICAgIC8vIGNvbnN0IG1pc3NpbmdBc3NldHM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIC8vIOagueaNrui/meS4quaWueazleWIhumFjeWBh+eahOi1hOa6kOWvueixoSwg56Gu5L+d5bqP5YiX5YyW5pe26LWE5rqQ6IO96KKr6YeN5paw5bqP5YiX5YyW5oiQIHV1aWRcbiAgICAgICAgY29uc3QgdGVzdCA9IHRoaXM7XG4gICAgICAgIGxldCBtaXNzaW5nQXNzZXRSZXBvcnRlcjogYW55ID0gbnVsbDtcbiAgICAgICAgZGVzZXJpYWxpemVEZXRhaWxzLmFzc2lnbkFzc2V0c0J5KGZ1bmN0aW9uICh1dWlkOiBzdHJpbmcsIG9wdGlvbnM6IHsgb3duZXI6IG9iamVjdDsgcHJvcDogc3RyaW5nOyB0eXBlOiBGdW5jdGlvbiB9KSB7XG4gICAgICAgICAgICBjb25zdCBhc3NldCA9IHRlc3QuZ2V0QXNzZXQodXVpZCk7XG4gICAgICAgICAgICBpZiAoYXNzZXQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gRWRpdG9yRXh0ZW5kcy5zZXJpYWxpemUuYXNBc3NldCh1dWlkKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8gaWYgKCFtaXNzaW5nQXNzZXRzLmluY2x1ZGVzKHV1aWQpKSB7XG4gICAgICAgICAgICAgICAgLy8gICAgIG1pc3NpbmdBc3NldHMucHVzaCh1dWlkKTtcbiAgICAgICAgICAgICAgICB0ZXN0Lmhhc01pc3NpbmdBc3NldHNVdWlkcy5hZGQodXVpZCk7XG4gICAgICAgICAgICAgICAgaWYgKG9wdGlvbnMgJiYgb3B0aW9ucy5vd25lcikge1xuICAgICAgICAgICAgICAgICAgICBtaXNzaW5nQXNzZXRSZXBvcnRlciA9IG1pc3NpbmdBc3NldFJlcG9ydGVyIHx8IG5ldyBFZGl0b3JFeHRlbmRzLk1pc3NpbmdSZXBvcnRlci5vYmplY3QoZGVzZXJpYWxpemVkQXNzZXQpO1xuICAgICAgICAgICAgICAgICAgICBtaXNzaW5nQXNzZXRSZXBvcnRlci5vdXRwdXRMZXZlbCA9ICd3YXJuJztcbiAgICAgICAgICAgICAgICAgICAgbWlzc2luZ0Fzc2V0UmVwb3J0ZXIuc3Rhc2hCeU93bmVyKG9wdGlvbnMub3duZXIsIG9wdGlvbnMucHJvcCwgRWRpdG9yRXh0ZW5kcy5zZXJpYWxpemUuYXNBc3NldCh1dWlkLCBvcHRpb25zLnR5cGUpKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgLy8gfVxuICAgICAgICAgICAgICAgIC8vIHJlbW92ZSBkZWxldGVkIGFzc2V0IHJlZmVyZW5jZVxuICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgaWYgKG1pc3NpbmdBc3NldFJlcG9ydGVyKSB7XG4gICAgICAgICAgICBtaXNzaW5nQXNzZXRSZXBvcnRlci5yZXBvcnRCeU93bmVyKCk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gaWYgKG1pc3NpbmdBc3NldHMubGVuZ3RoID4gMCkge1xuICAgICAgICAvLyAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAvLyAgICAgICAgIGkxOG4udCgnYnVpbGRlci5lcnJvci5yZXF1aXJlZF9hc3NldF9taXNzaW5nJywge1xuICAgICAgICAvLyAgICAgICAgICAgICB1cmw6IGB7YXNzZXQoJHthc3NldC51cmx9KX1gLFxuICAgICAgICAvLyAgICAgICAgICAgICB1dWlkOiBtaXNzaW5nQXNzZXRzLmpvaW4oJ1xcbiAnKSxcbiAgICAgICAgLy8gICAgICAgICB9KSxcbiAgICAgICAgLy8gICAgICk7XG4gICAgICAgIC8vIH1cblxuICAgICAgICAvLyBodHRwczovL2dpdGh1Yi5jb20vY29jb3MtY3JlYXRvci8zZC10YXNrcy9pc3N1ZXMvNjA0MiDlpITnkIYgcHJlZmFiIOS4jiBzY2VuZSDlkI3np7DlkIzmraXpl67pophcbiAgICAgICAgaWYgKFsnY2MuU2NlbmVBc3NldCcsICdjYy5QcmVmYWInXS5pbmNsdWRlcyhhc3NldE1hbmFnZXIucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAndHlwZScpKSkge1xuICAgICAgICAgICAgZGVzZXJpYWxpemVkQXNzZXQubmFtZSA9IGJhc2VuYW1lKGFzc2V0LnNvdXJjZSwgZXh0bmFtZShhc3NldC5zb3VyY2UpKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJlc3VsdC5hc3NldCA9IGRlc2VyaWFsaXplZEFzc2V0O1xuICAgICAgICByZXN1bHQuZGV0YWlsID0gZGVzZXJpYWxpemVEZXRhaWxzO1xuICAgICAgICB0aGlzLmRlcGVuZFthc3NldC51dWlkXSA9IFsuLi5uZXcgU2V0KGRlc2VyaWFsaXplRGV0YWlscy51dWlkTGlzdCldIGFzIHN0cmluZ1tdO1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOmHjee9rlxuICAgICAqL1xuICAgIHJlc2V0KCkge1xuICAgICAgICB0aGlzLmFzc2V0TWFwID0ge307XG4gICAgICAgIHRoaXMubWV0YSA9IHt9O1xuICAgICAgICB0aGlzLmRlcGVuZCA9IHt9O1xuICAgICAgICB0aGlzLmRlcGVuZGVkTWFwID0ge307XG4gICAgICAgIHRoaXMuaGFzTWlzc2luZ0NsYXNzVXVpZHMuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5oYXNNaXNzaW5nQXNzZXRzVXVpZHMuY2xlYXIoKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGNoZWNrVXNlQ2FjaGUoYXNzZXQ6IElBc3NldCk6IGJvb2xlYW4ge1xuICAgICAgICAvLyDlnLrmma/jgIFwcmVmYWIg6LWE5rqQ55qE57yT5a2Y77yM5Zyo5Y+R55Sf6ISa5pys5Y+Y5YyW5ZCO5bCx6ZyA6KaB5aSx5pWILCBlZmZlY3Qg55uu5YmN5pyJ5p6E5bu65YmU6Zmk5py65Yi25pqC5pe25LiN57yT5a2Y57uT5p6cXG4gICAgICAgIGlmICghdGhpcy51c2VDYWNoZSB8fCAoWydjYy5TY2VuZUFzc2V0JywgJ2NjLlByZWZhYicsICdjYy5FZmZlY3RBc3NldCddLmluY2x1ZGVzKGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd0eXBlJykpKSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHByaXZhdGUgY2hlY2tDYW5TYXZlQ2FjaGUodXVpZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgICAgIC8vIOWcuuaZr+OAgXByZWZhYiDotYTmupDnmoTnvJPlrZjvvIzlnKjlj5HnlJ/ohJrmnKzlj5jljJblkI7lsLHpnIDopoHlpLHmlYhcbiAgICAgICAgaWYgKHRoaXMuaGFzTWlzc2luZ0NsYXNzVXVpZHMuaGFzKHV1aWQpIHx8IHRoaXMuaGFzTWlzc2luZ0NsYXNzVXVpZHMuaGFzKHV1aWQpKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgcHVibGljIGdldEFzc2V0UHJvcGVydHkgPSBhc3NldE1hbmFnZXIucXVlcnlBc3NldFByb3BlcnR5O1xuICAgIHB1YmxpYyB1cmwydXVpZCA9IGFzc2V0TWFuYWdlci51cmwydXVpZDtcbn1cbmV4cG9ydCBjb25zdCBidWlsZEFzc2V0TGlicmFyeSA9IG5ldyBCdWlsZEFzc2V0TGlicmFyeSgpO1xuXG5mdW5jdGlvbiB1bkV4cGVjdEV4Y2VwdGlvbihlcnJvcjogYW55KSB7XG4gICAgY29uc29sZS5kZWJ1ZyhlcnJvcik7XG59XG4iXX0=