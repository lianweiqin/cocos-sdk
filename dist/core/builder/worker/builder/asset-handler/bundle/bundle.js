"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bundle = void 0;
const asset_db_1 = require("@cocos/asset-db");
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const bundle_utils_1 = require("../../../../share/bundle-utils");
const asset_library_1 = require("../../manager/asset-library");
const utils_1 = require("../../utils");
const bundle_1 = require("../../utils/bundle");
const zip_1 = require("../../utils/zip");
const cconb_1 = require("../../utils/cconb");
const fast_glob_1 = __importDefault(require("fast-glob"));
const asset_1 = __importDefault(require("../../../../../assets/manager/asset"));
const utils_2 = require("./utils");
const i18n_1 = __importDefault(require("../../../../../base/i18n"));
const utils_3 = __importDefault(require("../../../../../base/utils"));
const builder_config_1 = require("../../../../share/builder-config");
class Bundle {
    get scenes() {
        return Array.from(Object.values(this._scenes)).sort();
    }
    get assets() {
        return Array.from(this._assets).sort();
    }
    get assetsWithoutRedirect() {
        return this.assets.filter((x) => !this.getRedirect(x));
    }
    get scripts() {
        return Array.from(this._scripts).sort();
    }
    get rootAssets() {
        return Array.from(this._rootAssets);
    }
    get isSubpackage() {
        return this.compressionType === bundle_utils_1.BundleCompressionTypes.SUBPACKAGE;
    }
    root = ''; // bundle 的根目录, 开发者勾选的目录，如果是 main 包，这个字段为 ''
    dest = ''; // bundle 的输出目录
    importBase = builder_config_1.BuildGlobalInfo.IMPORT_HEADER;
    nativeBase = builder_config_1.BuildGlobalInfo.NATIVE_HEADER;
    scriptDest = ''; // 脚本的输出地址
    name = ''; // bundle 的名称
    priority = 0; // bundle 的优先级
    compressionType = bundle_utils_1.BundleCompressionTypes.MERGE_DEP; // bundle 的压缩类型
    assetVer = { import: {}, native: {} };
    zipVer = ''; // Zip 压缩模式，压缩包的版本
    version = ''; // bundle 的版本信息
    isRemote = false; // bundle 是否是远程包
    isZip = false; // bundle 是否是 zip 包，即使压缩类型设置为 zip，也不一定是 zip 包
    redirect = {};
    deps = new Set();
    groups = [];
    bundleFilterConfig;
    output;
    hasPreloadScript = true;
    extensionMap = {};
    packs = {};
    paths = {};
    md5Cache = false;
    debug = false;
    // TODO 废弃 bundle 的 config 结构，输出 config 时即时整理即可
    config = {
        importBase: builder_config_1.BuildGlobalInfo.IMPORT_HEADER,
        nativeBase: builder_config_1.BuildGlobalInfo.NATIVE_HEADER,
        name: '',
        deps: [],
        uuids: [],
        paths: {},
        scenes: {},
        packs: {},
        versions: { import: [], native: [] },
        redirect: [],
        debug: false,
        extensionMap: {},
        hasPreloadScript: true,
        dependencyRelationships: {},
    };
    configOutPutName = '';
    atlasRes = {
        // 存储 texture/sprite/atlas 和 image 的对应关系
        assetsToImage: {},
        imageToAtlas: {},
        atlasToImages: {},
    };
    // 存储纹理压缩 image uuid 与对应的纹理资源地址
    compressRes = {};
    _rootAssets = new Set(); // 该 bundle 直接包含的资源
    _scenes = {};
    _scripts = new Set();
    // 除脚本、图片以外的资源 uuid 合集
    _assets = new Set();
    compressTask = {};
    _jsonAsset = new Set();
    _cconAsset = new Set();
    _pacAssets = new Set();
    constructor(options) {
        this.root = options.root;
        this.name = options.name;
        this.dest = options.dest;
        this.md5Cache = options.md5Cache;
        this.debug = options.debug;
        this.priority = options.priority;
        this.compressionType = options.compressionType;
        this.isRemote = options.isRemote;
        this.scriptDest = options.scriptDest;
        this.bundleFilterConfig = (0, utils_2.initBundleConfig)(options.bundleFilterConfig);
        this.output = options.output ?? true;
    }
    /**
     * 添加根资源，此方法会递归添加子资源的数据支持普通资源与脚本资源
     * @param asset
     * @returns
     */
    addRootAsset(asset) {
        if (!asset) {
            return;
        }
        (0, utils_1.recursively)(asset, (asset) => {
            const assetType = asset_1.default.queryAssetProperty(asset, 'type');
            if (assetType === 'cc.Script') {
                this.addScript(asset);
                return;
            }
            if (asset.meta?.files && !asset.meta.files.includes('.json') && !(0, cconb_1.hasCCONFormatAssetInLibrary)(asset)) {
                return;
            }
            const canAdd = (0, bundle_1.checkAssetWithFilterConfig)(asset, this.bundleFilterConfig);
            if (!canAdd) {
                // root asset 根据 bundle 配置的正常剔除行为，无需警告，打印记录即可
                console.debug(`asset {asset(${asset.url})} can not match the bundler filter config(${this.name})`);
                return;
            }
            this._rootAssets.add(asset.uuid);
            this.addAsset(asset);
        });
    }
    /**
     * 添加参与 Bundle 打包的脚本资源，最终输出到 index.js 内
     * 需要提前判断脚本资源类型
     * @param asset
     * @returns
     */
    addScript(asset) {
        if (!asset || this._scripts.has(asset.uuid)) {
            return;
        }
        // hack 过滤特殊的声明文件
        if (asset.url.toLowerCase().endsWith('.d.ts')) {
            return;
        }
        if (!asset.meta.userData.isPlugin) {
            this._scripts.add(asset.uuid);
        }
    }
    /**
     * 添加一个资源到该 bundle 中
     */
    addAsset(asset) {
        if (!asset || this._assets.has(asset.uuid)) {
            return;
        }
        if (asset.meta.files.includes('.json')) {
            this._jsonAsset.add(asset.uuid);
        }
        if ((0, cconb_1.hasCCONFormatAssetInLibrary)(asset)) {
            this._cconAsset.add(asset.uuid);
        }
        const assetType = asset_1.default.queryAssetProperty(asset, 'type');
        switch (assetType) {
            case 'cc.Script':
                this.addScript(asset);
                return;
            case 'cc.SceneAsset':
                this._scenes[asset.uuid] = {
                    uuid: asset.uuid,
                    url: asset.url,
                };
                this._assets.add(asset.uuid);
                return;
            default:
                this._assets.add(asset.uuid);
        }
    }
    removeAsset(assetUuid) {
        if (!assetUuid) {
            return;
        }
        this._assets.delete(assetUuid);
        this._rootAssets.delete(assetUuid);
        delete this._scenes[assetUuid];
        this._jsonAsset.delete(assetUuid);
        this._scripts.delete(assetUuid);
        delete this.redirect[assetUuid];
        this.removeFromGroups(assetUuid);
        delete this.compressTask[assetUuid];
        delete this.compressRes[assetUuid];
    }
    addRedirect(uuid, redirect) {
        if (!uuid) {
            return;
        }
        this.redirect[uuid] = redirect;
        this.deps.add(redirect);
        this.addAssetWithUuid(uuid);
    }
    addScriptWithUuid(asset) {
        this._scripts.add(asset);
    }
    /**
     * 类似图集等资源的 uuid 可能没有 asset info
     * @param asset
     */
    addAssetWithUuid(asset) {
        this._assets.add(asset);
    }
    getRedirect(uuid) {
        return this.redirect[uuid];
    }
    addGroup(type, uuids, name = '') {
        this.groups.push({ type, uuids, name });
    }
    addToGroup(type, uuid) {
        const group = this.groups.find((item) => item.type === type);
        if (group) {
            group.uuids.push(uuid);
        }
        else {
            this.addGroup(type, [uuid]);
        }
    }
    removeFromGroups(uuid) {
        this.groups.forEach((group) => {
            cc.js.array.fastRemove(group.uuids, uuid);
        });
        this.groups = this.groups.filter((group) => group.uuids.length > 1);
    }
    /**
     * 初始化 bundle 的 config 数据
     */
    initConfig() {
        this.config.importBase = this.importBase;
        this.config.nativeBase = this.nativeBase;
        this.config.name = this.name;
        this.config.debug = this.debug;
        this.config.hasPreloadScript = this.hasPreloadScript;
        this.config.deps = Array.from(this.deps).sort();
        this.config.uuids = this.assets.sort();
        const redirect = this.config.redirect = [];
        const uuids = Object.keys(this.redirect).sort();
        for (const uuid of uuids) {
            redirect.push(uuid, String(this.config.deps.indexOf(this.redirect[uuid])));
        }
        this.scenes.forEach((sceneItem) => {
            this.config.scenes[sceneItem.url] = sceneItem.uuid;
        });
    }
    async initAssetPaths() {
        // HACK internal bundle 是引擎自身引用的资源，不需要支持 paths 动态加载
        // if (this.name === BuiltinBundleName.INTERNAL) {
        //     return;
        // }
        // 整理 Bundle 根资源的加载路径
        const urlCollect = {};
        // 先去重一次
        this.rootAssets.forEach((uuid) => {
            const asset = asset_library_1.buildAssetLibrary.getAssetInfo(uuid);
            const info = [asset.loadUrl.replace(this.root + '/', '').replace((0, path_1.extname)(asset.url), ''), asset.type];
            // 内置资源不做此警告提示
            this.name !== bundle_utils_1.BuiltinBundleName.INTERNAL && checkUrl(asset.uuid, info[0], info[1]);
            // 作为判断是否为子资源的标识符，子资源需要加标记 1
            if (!(asset instanceof asset_db_1.Asset)) {
                info.push(1);
            }
            this.config.paths[asset.uuid] = info;
        });
        function checkUrl(uuid, url, type) {
            if (!urlCollect[url]) {
                urlCollect[url] = {};
            }
            if (!urlCollect[url][type]) {
                urlCollect[url][type] = uuid;
            }
            // 同名，同类型 url
            const existUuid = urlCollect[url][type];
            if (existUuid === uuid) {
                return;
            }
            const assetA = asset_library_1.buildAssetLibrary.getAsset(existUuid);
            const assetB = asset_library_1.buildAssetLibrary.getAsset(uuid);
            console.warn(i18n_1.default.t('builder.warn.same_load_url', {
                urlA: `{asset(${assetA.url})} uuid: ${existUuid}`,
                urlB: `{asset(${assetB.url})} uuid: ${uuid}`,
                url,
            }));
        }
        // Note: dependencyRelationships 引擎尚未支持，无需写入
        // 并且由于预览不加载脚本并且场景 prefab 的依赖信息目前无法脱离反序列化流程等原因，无法在预览阶段获取完整依赖，如需开放此功能需要这两处问题解决后
        // for (const uuid of this.assetsWithoutRedirect) {
        //     const depends = await buildAssetLibrary.getDependUuids(uuid);
        //     depends.length && (this.config.dependencyRelationships[uuid] = depends);
        // }
    }
    async outputConfigs() {
        if (!this.output) {
            return;
        }
        if (this.isZip) {
            this.config.isZip = true;
            this.config.zipVersion = this.zipVer;
        }
        console.debug(`output config of bundle ${this.name}`);
        let outputPath = (0, path_1.join)(this.dest, (this.configOutPutName || (0, path_1.parse)(builder_config_1.BuildGlobalInfo.CONFIG_NAME).name) + '.json');
        if (this.version) {
            outputPath = (0, path_1.join)(this.dest, `${this.configOutPutName || (0, path_1.parse)(builder_config_1.BuildGlobalInfo.CONFIG_NAME).name}.${this.version}.json`);
        }
        const content = JSON.stringify(this.config, null, this.config.debug ? 4 : 0);
        (0, fs_extra_1.outputFileSync)(outputPath, content, 'utf8');
        console.debug(`output config of bundle ${this.name} success`);
    }
    async build() {
        // 重新整理一次 config 避免漏掉一些后续流程新增的数据
        await this.initConfig();
        await this.genPackedAssetsConfig();
        if (this.md5Cache) {
            await this.createAssetsMd5();
            await this.compress();
            await this.zipBundle();
            await this.md5Bundle();
            await this.outputConfigs();
        }
        else {
            await this.compress();
            await this.zipBundle();
            await this.outputConfigs();
        }
    }
    async md5Bundle() {
        if (!this.md5Cache) {
            return;
        }
        const hash = (0, utils_1.calcMd5)([JSON.stringify(this.config), (0, fs_extra_1.readFileSync)(this.scriptDest)]);
        if (!this.isSubpackage) {
            const newName = (0, path_1.join)((0, path_1.dirname)(this.scriptDest), `${(0, path_1.parse)(this.scriptDest).name}.${hash}${(0, path_1.extname)(this.scriptDest)}`);
            (0, fs_extra_1.renameSync)(this.scriptDest, newName);
            this.scriptDest = newName;
        }
        this.version = hash;
        if (this.isZip) {
            const zipPath = (0, path_1.join)(this.dest, builder_config_1.BuildGlobalInfo.BUNDLE_ZIP_NAME);
            if ((0, fs_extra_1.existsSync)(zipPath)) {
                const res = await (0, utils_1.appendMd5ToPaths)([zipPath]);
                if (res) {
                    this.zipVer = res.hash;
                }
            }
        }
    }
    /**
     * 对 bundle 内的资源文件进行 md5 处理
     * @returns
     */
    async createAssetsMd5() {
        if (!this.md5Cache || this.isZip) {
            return;
        }
        this.assetVer.import = {};
        this.assetVer.native = {};
        if (!this.assets.length) {
            return;
        }
        console.debug(`add md5 to bundle ${this.name}...`);
        // 先收集每个 uuid 下对应的多个路径
        const suffixMap = {
            native: {},
            import: {},
        };
        const fontPaths = [];
        const importPaths = await (0, fast_glob_1.default)('**', { cwd: (0, path_1.join)(this.dest, this.importBase), absolute: true });
        for (let i = 0; i < importPaths.length; i++) {
            const filePath = importPaths[i];
            const uuid = (0, utils_1.getUuidFromPath)(filePath);
            if (!suffixMap.import[uuid]) {
                suffixMap.import[uuid] = [];
            }
            suffixMap.import[uuid].push(filePath);
        }
        const nativePaths = await (0, fast_glob_1.default)('**', { cwd: (0, path_1.join)(this.dest, this.nativeBase), absolute: true });
        for (let i = 0; i < nativePaths.length; i++) {
            const filePath = nativePaths[i];
            const uuid = (0, utils_1.getUuidFromPath)(filePath);
            if (!suffixMap.native[uuid]) {
                suffixMap.native[uuid] = [];
            }
            // ttf 字体类型路径需要单独提取出来特殊处理,只对文件夹做 hash 值处理
            if ((0, path_1.basename)((0, path_1.dirname)(filePath)) === uuid) {
                fontPaths.push(filePath);
                continue;
            }
            suffixMap.native[uuid].push(filePath);
        }
        for (const uuid in suffixMap.import) {
            const res = await (0, utils_1.appendMd5ToPaths)(suffixMap.import[uuid]);
            if (!res) {
                continue;
            }
            this.assetVer.import[uuid] = res.hash;
        }
        for (const uuid in suffixMap.native) {
            const res = await (0, utils_1.appendMd5ToPaths)(suffixMap.native[uuid]);
            if (!res) {
                continue;
            }
            this.assetVer.native[uuid] = res.hash;
        }
        for (let i = 0; i < fontPaths.length; i++) {
            const path = fontPaths[i];
            try {
                const hash = (0, utils_1.calcMd5)((0, fs_extra_1.readFileSync)(path));
                const uuid = (0, utils_1.getUuidFromPath)(path);
                (0, fs_extra_1.renameSync)((0, path_1.dirname)(path), (0, path_1.dirname)(path) + `.${hash}`);
                this.assetVer.native[uuid] = hash;
            }
            catch (error) {
                console.error(error);
            }
        }
        // 填充 md5 数据
        const importUUids = Object.keys(this.assetVer.import).sort();
        for (const uuid of importUUids) {
            if (!this.config.uuids.includes(uuid)) {
                // 做一层校验报错，避免在运行时才暴露混淆排查
                console.error(`Can not find import asset(${uuid}) in bundle ${this.root}.`);
                this.config.uuids.push(uuid);
            }
            this.config.versions.import.push(uuid, this.assetVer.import[uuid]);
        }
        const nativeUUids = Object.keys(this.assetVer.native).sort();
        for (const uuid of nativeUUids) {
            if (!this.config.uuids.includes(uuid)) {
                // 做一层校验报错，避免在运行时才暴露混淆排查
                console.error(`Can not find native asset(${uuid}) in bundle ${this.root}.`);
                this.config.uuids.push(uuid);
            }
            this.config.versions.native.push(uuid, this.assetVer.native[uuid]);
        }
        console.debug(`add md5 to bundle ${this.name} success`);
    }
    async zipBundle() {
        if (this.compressionType !== bundle_utils_1.BundleCompressionTypes.ZIP || !this.output) {
            return;
        }
        console.debug(`zip bundle ${this.name}...`);
        const dest = this.dest;
        const nativeDir = (0, path_1.join)(dest, this.nativeBase);
        const importDir = (0, path_1.join)(dest, this.importBase);
        const dirsToCompress = [nativeDir, importDir].filter(dir => (0, fs_extra_1.existsSync)(dir));
        if (dirsToCompress.length > 0) {
            this.isZip = true;
            await (0, zip_1.compressDirs)(dirsToCompress, dest, (0, path_1.join)(dest, builder_config_1.BuildGlobalInfo.BUNDLE_ZIP_NAME));
        }
        console.debug(`zip bundle ${this.name} success...`);
    }
    compress() {
        if (this.debug) {
            return;
        }
        console.debug(`compress config of bundle ${this.name}...`);
        function collectUuids(config) {
            const uuidCount = {};
            const uuidIndices = {};
            function addUuid(uuid) {
                const count = (uuidCount[uuid] || 0) + 1;
                uuidCount[uuid] = count;
                if (!(uuid in uuidIndices)) {
                    uuidIndices[uuid] = uuid;
                }
            }
            const paths = config.paths;
            for (const path in paths) {
                addUuid(path);
            }
            const scenes = config.scenes;
            for (const name in scenes) {
                addUuid(scenes[name]);
            }
            for (const extName in config.extensionMap) {
                config.extensionMap[extName].forEach(addUuid);
            }
            const packIds = Object.keys(config.packs).sort();
            const sortedPackAssets = {};
            for (const packId of packIds) {
                config.packs[packId].forEach(addUuid);
                sortedPackAssets[packId] = config.packs[packId];
            }
            config.packs = sortedPackAssets;
            const versions = config.versions;
            for (const entries of Object.values(versions)) {
                for (let i = 0; i < entries.length; i += 2) {
                    addUuid(entries[i]);
                }
            }
            const redirect = config.redirect;
            for (let i = 0; i < redirect.length; i += 2) {
                addUuid(redirect[i]);
            }
            // sort by reference count
            config.uuids.sort((a, b) => uuidCount[b] - uuidCount[a]);
            config.uuids.forEach((uuid, index) => uuidIndices[uuid] = index);
            config.uuids = config.uuids.map((uuid) => utils_3.default.UUID.compressUUID(uuid, true));
            return uuidIndices;
        }
        const config = this.config;
        const uuidIndices = collectUuids(config);
        const paths = config.paths;
        const newPaths = config.paths = {};
        const types = config.types = [];
        for (const uuid in paths) {
            const entry = paths[uuid];
            const index = uuidIndices[uuid];
            let typeIndex = types.indexOf(entry[1]);
            if (typeIndex === -1) {
                typeIndex = types.length;
                types.push(entry[1]);
            }
            entry[1] = typeIndex;
            newPaths[index] = entry;
        }
        // 引擎尚未对接使用 https://github.com/cocos/3d-tasks/issues/16152
        // const newDependencyRelationships: Record<string, Array<string | number>> = {};
        // for (const uuid in config.dependencyRelationships) {
        //     let depends: Array<string | number> = config.dependencyRelationships[uuid];
        //     const index = uuidIndices[uuid] ?? utils.string.compressUUID(uuid, true);
        //     depends = depends.map((uuid) => uuidIndices[uuid] ?? utils.string.compressUUID(uuid as string, true));
        //     newDependencyRelationships[index] = depends;
        // }
        // config.dependencyRelationships = newDependencyRelationships;
        const scenes = config.scenes;
        for (const name in scenes) {
            const scene = scenes[name];
            const uuidIndex = uuidIndices[scene];
            scenes[name] = Number(uuidIndex);
        }
        for (const extName in config.extensionMap) {
            const uuids = config.extensionMap[extName];
            for (let i = 0; i < uuids.length; ++i) {
                const uuidIndex = uuidIndices[uuids[i]];
                uuids[i] = uuidIndex;
            }
            uuids.sort();
        }
        const packedAssets = config.packs;
        for (const packId in packedAssets) {
            const packedIds = packedAssets[packId];
            for (let i = 0; i < packedIds.length; ++i) {
                const uuidIndex = uuidIndices[packedIds[i]];
                packedIds[i] = uuidIndex;
            }
        }
        const redirect = config.redirect;
        for (let i = 0; i < redirect.length; i += 2) {
            const uuidIndex = uuidIndices[redirect[i]];
            redirect[i] = Number(uuidIndex);
        }
        if (!this.debug) {
            const versions = this.config.versions;
            for (const entries of Object.values(versions)) {
                for (let i = 0; i < entries.length; i += 2) {
                    const uuidIndex = uuidIndices[entries[i]];
                    entries[i] = Number(uuidIndex);
                }
            }
        }
        console.debug(`compress config of bundle ${this.name} success`);
    }
    /**
     * 整理 JSON 分组以及资源路径数据到 config 内
     */
    async genPackedAssetsConfig() {
        // 重新计算一次，中间过程可能会新增数据
        this.config.uuids = this.assets.sort();
        const redirect = this.config.redirect = [];
        const uuids = Object.keys(this.redirect).sort();
        for (const uuid of uuids) {
            redirect.push(uuid, String(this.config.deps.indexOf(this.redirect[uuid])));
        }
        Object.keys(this.config.extensionMap).forEach((key) => {
            this.config.extensionMap[key].sort();
        });
        // group 里的数据转换成 packedAssets 数据
        const usedUuids = [];
        for (const group of this.groups) {
            if (!group.name) {
                continue;
            }
            if (group.uuids.length === 0) {
                continue;
            }
            // 这里的 uuids 不能排序，在 json 分组生成阶段就需要确定，group.uuids 需要用做数据查询，config.packs 后续会压缩，需要深拷贝
            this.config.packs[group.name] = JSON.parse(JSON.stringify(group.uuids));
            group.uuids.forEach((uuid) => {
                usedUuids.push(uuid);
            });
        }
        // 需要在比较晚期的时候进行，因为有些图集相关资源可能因为不同的配置选项过滤移出 Bundle
        await this.initAssetPaths();
    }
    /**
     * 指定的 uuid 资源是否包含在构建资源中
     * @param deep 是否深度查找，指定 uuid 的关联资源存在即视为存在 Bundle 包含该资源，例如未生成图集序列化资源但是合图 Image 存在的情况
     */
    containsAsset(uuid, deep = false) {
        return this._scripts.has(uuid)
            || this._assets.has(uuid)
            || !!this._scenes[uuid]
            || (deep ? !!(this.atlasRes.atlasToImages[uuid] && this.atlasRes.atlasToImages[uuid].length) : false);
    }
}
exports.Bundle = Bundle;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVuZGxlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci93b3JrZXIvYnVpbGRlci9hc3NldC1oYW5kbGVyL2J1bmRsZS9idW5kbGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBQUEsOENBQXNEO0FBQ3RELHVDQUEwRjtBQUMxRiwrQkFBK0Q7QUFDL0QsaUVBQTJGO0FBQzNGLCtEQUFnRTtBQUNoRSx1Q0FBc0Y7QUFDdEYsK0NBQWdFO0FBQ2hFLHlDQUErQztBQUMvQyw2Q0FBZ0U7QUFDaEUsMERBQTJCO0FBRzNCLGdGQUErRDtBQUUvRCxtQ0FBMkM7QUFDM0Msb0VBQTRDO0FBQzVDLHNFQUE4QztBQUM5QyxxRUFBbUU7QUFDbkUsTUFBYSxNQUFNO0lBRWYsSUFBVyxNQUFNO1FBQ2IsT0FBTyxLQUFLLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUM7SUFDMUQsQ0FBQztJQUVELElBQVcsTUFBTTtRQUNiLE9BQU8sS0FBSyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUM7SUFDM0MsQ0FBQztJQUVELElBQVcscUJBQXFCO1FBQzVCLE9BQU8sSUFBSSxDQUFDLE1BQU0sQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQzNELENBQUM7SUFFRCxJQUFXLE9BQU87UUFDZCxPQUFPLEtBQUssQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDO0lBQzVDLENBQUM7SUFFRCxJQUFXLFVBQVU7UUFDakIsT0FBTyxLQUFLLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxXQUFXLENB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QUMsQ0FBQyxLQUFLLElBQUksRUFBRSxDQUFDO2dCQUN2QyxTQUFTLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO2dCQUN6QixTQUFTO1lBQ2IsQ0FBQztZQUNELFNBQVMsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzFDLENBQUM7UUFFRCxLQUFLLE1BQU0sSUFBSSxJQUFJLFNBQVMsQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUNsQyxNQUFNLEdBQUcsR0FBRyxNQUFNLElBQUEsd0JBQWdCLEVBQUMsU0FBUyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDO1lBQzNELElBQUksQ0FBQyxHQUFHLEVBQUUsQ0FBQztnQkFDUCxTQUFTO1lBQ2IsQ0FBQztZQUNELElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxHQUFHLEdBQUcsQ0FBQyxJQUFJLENBQUM7UUFDMUMsQ0FBQztRQUNELEtBQUssTUFBTSxJQUFJLElBQUksU0FBUyxDQUFDLE1BQU0sRUFBRSxDQUFDO1lBQ2xDLE1BQU0sR0FBRyxHQUFHLE1BQU0sSUFBQSx3QkFBZ0IsRUFBQyxTQUFTLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7WUFDM0QsSUFBSSxDQUFDLEdBQUcsRUFBRSxDQUFDO2dCQUNQLFNBQVM7WUFDYixDQUFDO1lBQ0QsSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLEdBQUcsR0FBRyxDQUFDLElBQUksQ0FBQztRQUMxQyxDQUFDO1FBQ0QsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLFNBQVMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUN4QyxNQUFNLElBQUksR0FBRyxTQUFTLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDMUIsSUFBSSxDQUFDO2dCQUNELE1BQU0sSUFBSSxHQUFHLElBQUEsZUFBTyxFQUFDLElBQUEsdUJBQVksRUFBQyxJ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QUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxhQUFhLENBQUMsSUFBSSxDQUFDLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxhQUFhLENBQUMsSUFBSSxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQzlHLENBQUM7Q0FFSjtBQTNvQkQsd0JBMm9CQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFzc2V0LCBWaXJ0dWFsQXNzZXQgfSBmcm9tICdAY29jb3MvYXNzZXQtZGInO1xuaW1wb3J0IHsgcmVhZEZpbGVTeW5jLCByZW5hbWVTeW5jLCBvdXRwdXRGaWxlU3luYywgZXhpc3RzU3luYywgZW1wdHlEaXIgfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyBiYXNlbmFtZSwgZGlybmFtZSwgZXh0bmFtZSwgam9pbiwgcGFyc2UgfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IEJ1aWx0aW5CdW5kbGVOYW1lLCBCdW5kbGVDb21wcmVzc2lvblR5cGVzIH0gZnJvbSAnLi4vLi4vLi4vLi4vc2hhcmUvYnVuZGxlLXV0aWxzJztcbmltcG9ydCB7IGJ1aWxkQXNzZXRMaWJyYXJ5IH0gZnJvbSAnLi4vLi4vbWFuYWdlci9hc3NldC1saWJyYXJ5JztcbmltcG9ydCB7IHJlY3Vyc2l2ZWx5LCBnZXRVdWlkRnJvbVBhdGgsIGFwcGVuZE1kNVRvUGF0aHMsIGNhbGNNZDUgfSBmcm9tICcuLi8uLi91dGlscyc7XG5pbXBvcnQgeyBjaGVja0Fzc2V0V2l0aEZpbHRlckNvbmZpZyB9IGZyb20gJy4uLy4uL3V0aWxzL2J1bmRsZSc7XG5pbXBvcnQgeyBjb21wcmVzc0RpcnMgfSBmcm9tICcuLi8uLi91dGlscy96aXAnO1xuaW1wb3J0IHsgaGFzQ0NPTkZvcm1hdEFzc2V0SW5MaWJyYXJ5IH0gZnJvbSAnLi4vLi4vdXRpbHMvY2NvbmInO1xuaW1wb3J0IGZnIGZyb20gJ2Zhc3QtZ2xvYic7XG5pbXBvcnQgeyBCdW5kbGVDb21wcmVzc2lvblR5cGUsIEJ1bmRsZUZpbHRlckNvbmZpZywgSUJ1bmRsZUNvbmZpZywgSUJ1aWxkU2NlbmVJdGVtIH0gZnJvbSAnLi4vLi4vLi4vLi4vQHR5cGVzJztcbmltcG9ydCB7IElWZXJzaW9uTWFwLCBJR3JvdXAsIElBdGxhc1Jlc3VsdCwgSUltYWdlVGFza0luZm8sIElCdW5kbGVJbml0T3B0aW9ucywgSUpTT05Hcm91cFR5cGUsIElTdWZmaXhNYXAgfSBmcm9tICcuLi8uLi8uLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCBhc3NldE1hbmFnZXIgZnJvbSAnLi4vLi4vLi4vLi4vLi4vYXNzZXRzL21hbmFnZXIvYXNzZXQnO1xuaW1wb3J0IHsgSUFzc2V0IH0gZnJvbSAnLi4vLi4vLi4vLi4vLi4vYXNzZXRzL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgaW5pdEJ1bmRsZUNvbmZpZyB9IGZyb20gJy4vdXRpbHMnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vLi4vLi4vLi4vYmFzZS9pMThuJztcbmltcG9ydCB1dGlscyBmcm9tICcuLi8uLi8uLi8uLi8uLi9iYXNlL3V0aWxzJztcbmltcG9ydCB7IEJ1aWxkR2xvYmFsSW5mbyB9IGZyb20gJy4uLy4uLy4uLy4uL3NoYXJlL2J1aWxkZXItY29uZmlnJztcbmV4cG9ydCBjbGFzcyBCdW5kbGUge1xuXG4gICAgcHVibGljIGdldCBzY2VuZXMoKSB7XG4gICAgICAgIHJldHVybiBBcnJheS5mcm9tKE9iamVjdC52YWx1ZXModGhpcy5fc2NlbmVzKSkuc29ydCgpO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXQgYXNzZXRzKCkge1xuICAgICAgICByZXR1cm4gQXJyYXkuZnJvbSh0aGlzLl9hc3NldHMpLnNvcnQoKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0IGFzc2V0c1dpdGhvdXRSZWRpcmVjdCgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuYXNzZXRzLmZpbHRlcigoeCkgPT4gIXRoaXMuZ2V0UmVkaXJlY3QoeCkpO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXQgc2NyaXB0cygpIHtcbiAgICAgICAgcmV0dXJuIEFycmF5LmZyb20odGhpcy5fc2NyaXB0cykuc29ydCgpO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXQgcm9vdEFzc2V0cygpIHtcbiAgICAgICAgcmV0dXJuIEFycmF5LmZyb20odGhpcy5fcm9vdEFzc2V0cyk7XG4gICAgfVxuXG4gICAgcHVibGljIGdldCBpc1N1YnBhY2thZ2UoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNvbXByZXNzaW9uVHlwZSA9PT0gQnVuZGxlQ29tcHJlc3Npb25UeXBlcy5TVUJQQUNLQUdFO1xuICAgIH1cblxuICAgIHB1YmxpYyByb290ID0gJyc7IC8vIGJ1bmRsZSDnmoTmoLnnm67lvZUsIOW8gOWPkeiAheWLvumAieeahOebruW9le+8jOWmguaenOaYryBtYWluIOWMhe+8jOi/meS4quWtl+auteS4uiAnJ1xuICAgIHB1YmxpYyBkZXN0ID0gJyc7IC8vIGJ1bmRsZSDnmoTovpPlh7rnm67lvZVcbiAgICBwdWJsaWMgaW1wb3J0QmFzZTogc3RyaW5nID0gQnVpbGRHbG9iYWxJbmZvLklNUE9SVF9IRUFERVI7XG4gICAgcHVibGljIG5hdGl2ZUJhc2U6IHN0cmluZyA9IEJ1aWxkR2xvYmFsSW5mby5OQVRJVkVfSEVBREVSO1xuICAgIHB1YmxpYyBzY3JpcHREZXN0ID0gJyc7IC8vIOiEmuacrOeahOi+k+WHuuWcsOWdgFxuICAgIHB1YmxpYyBuYW1lID0gJyc7IC8vIGJ1bmRsZSDnmoTlkI3np7BcbiAgICBwdWJsaWMgcHJpb3JpdHkgPSAwOyAvLyBidW5kbGUg55qE5LyY5YWI57qnXG4gICAgcHVibGljIGNvbXByZXNzaW9uVHlwZTogQnVuZGxlQ29tcHJlc3Npb25UeXBlID0gQnVuZGxlQ29tcHJlc3Npb25UeXBlcy5NRVJHRV9ERVA7IC8vIGJ1bmRsZSDnmoTljovnvKnnsbvlnotcbiAgICBwdWJsaWMgYXNzZXRWZXI6IElWZXJzaW9uTWFwID0geyBpbXBvcnQ6IHt9LCBuYXRpdmU6IHt9IH07XG4gICAgcHVibGljIHppcFZlciA9ICcnOyAvLyBaaXAg5Y6L57yp5qih5byP77yM5Y6L57yp5YyF55qE54mI5pysXG4gICAgcHVibGljIHZlcnNpb24gPSAnJzsgLy8gYnVuZGxlIOeahOeJiOacrOS/oeaBr1xuICAgIHB1YmxpYyBpc1JlbW90ZSA9IGZhbHNlOyAvLyBidW5kbGUg5piv5ZCm5piv6L+c56iL5YyFXG4gICAgcHVibGljIGlzWmlwID0gZmFsc2U7IC8vIGJ1bmRsZSDmmK/lkKbmmK8gemlwIOWMhe+8jOWNs+S9v+WOi+e8qeexu+Wei+iuvue9ruS4uiB6aXDvvIzkuZ/kuI3kuIDlrprmmK8gemlwIOWMhVxuICAgIHB1YmxpYyByZWRpcmVjdDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9O1xuICAgIHB1YmxpYyBkZXBzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIHB1YmxpYyBncm91cHM6IElHcm91cFtdID0gW107XG4gICAgcHVibGljIGJ1bmRsZUZpbHRlckNvbmZpZz86IEJ1bmRsZUZpbHRlckNvbmZpZ1tdO1xuICAgIHB1YmxpYyBvdXRwdXQ6IGJvb2xlYW47XG4gICAgcHVibGljIGhhc1ByZWxvYWRTY3JpcHQgPSB0cnVlO1xuICAgIHB1YmxpYyBleHRlbnNpb25NYXA6IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPiA9IHt9O1xuICAgIHB1YmxpYyBwYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nW10+ID0ge307XG4gICAgcHVibGljIHBhdGhzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmdbXT4gPSB7fTtcbiAgICBwdWJsaWMgbWQ1Q2FjaGUgPSBmYWxzZTtcbiAgICBwdWJsaWMgZGVidWcgPSBmYWxzZTtcbiAgICAvLyBUT0RPIOW6n+W8gyBidW5kbGUg55qEIGNvbmZpZyDnu5PmnoTvvIzovpPlh7ogY29uZmlnIOaXtuWNs+aXtuaVtOeQhuWNs+WPr1xuICAgIHB1YmxpYyBjb25maWc6IElCdW5kbGVDb25maWcgPSB7XG4gICAgICAgIGltcG9ydEJhc2U6IEJ1aWxkR2xvYmFsSW5mby5JTVBPUlRfSEVBREVSLFxuICAgICAgICBuYXRpdmVCYXNlOiBCdWlsZEdsb2JhbEluZm8uTkFUSVZFX0hFQURFUixcbiAgICAgICAgbmFtZTogJycsXG4gICAgICAgIGRlcHM6IFtdLFxuICAgICAgICB1dWlkczogW10sXG4gICAgICAgIHBhdGhzOiB7fSxcbiAgICAgICAgc2NlbmVzOiB7fSxcbiAgICAgICAgcGFja3M6IHt9LFxuICAgICAgICB2ZXJzaW9uczogeyBpbXBvcnQ6IFtdLCBuYXRpdmU6IFtdIH0sXG4gICAgICAgIHJlZGlyZWN0OiBbXSxcbiAgICAgICAgZGVidWc6IGZhbHNlLFxuICAgICAgICBleHRlbnNpb25NYXA6IHt9LFxuICAgICAgICBoYXNQcmVsb2FkU2NyaXB0OiB0cnVlLFxuICAgICAgICBkZXBlbmRlbmN5UmVsYXRpb25zaGlwczoge30sXG4gICAgfTtcblxuICAgIHB1YmxpYyBjb25maWdPdXRQdXROYW1lID0gJyc7XG5cbiAgICBwdWJsaWMgYXRsYXNSZXM6IElBdGxhc1Jlc3VsdCA9IHtcbiAgICAgICAgLy8g5a2Y5YKoIHRleHR1cmUvc3ByaXRlL2F0bGFzIOWSjCBpbWFnZSDnmoTlr7nlupTlhbPns7tcbiAgICAgICAgYXNzZXRzVG9JbWFnZToge30sXG4gICAgICAgIGltYWdlVG9BdGxhczoge30sXG4gICAgICAgIGF0bGFzVG9JbWFnZXM6IHt9LFxuICAgIH07XG5cbiAgICAvLyDlrZjlgqjnurnnkIbljovnvKkgaW1hZ2UgdXVpZCDkuI7lr7nlupTnmoTnurnnkIbotYTmupDlnLDlnYBcbiAgICBwdWJsaWMgY29tcHJlc3NSZXM6IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPiA9IHt9O1xuXG4gICAgX3Jvb3RBc3NldHM6IFNldDxzdHJpbmc+ID0gbmV3IFNldDxzdHJpbmc+KCk7IC8vIOivpSBidW5kbGUg55u05o6l5YyF5ZCr55qE6LWE5rqQXG4gICAgX3NjZW5lczogUmVjb3JkPHN0cmluZywgSUJ1aWxkU2NlbmVJdGVtPiA9IHt9O1xuICAgIF9zY3JpcHRzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIC8vIOmZpOiEmuacrOOAgeWbvueJh+S7peWklueahOi1hOa6kCB1dWlkIOWQiOmbhlxuICAgIF9hc3NldHM6IFNldDxzdHJpbmc+ID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgY29tcHJlc3NUYXNrOiBSZWNvcmQ8c3RyaW5nLCBJSW1hZ2VUYXNrSW5mbz4gPSB7fTtcbiAgICBfanNvbkFzc2V0OiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIF9jY29uQXNzZXQ6IFNldDxzdHJpbmc+ID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgX3BhY0Fzc2V0czogU2V0PHN0cmluZz4gPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAgIGNvbnN0cnVjdG9yKG9wdGlvbnM6IElCdW5kbGVJbml0T3B0aW9ucykge1xuICAgICAgICB0aGlzLnJvb3QgPSBvcHRpb25zLnJvb3Q7XG4gICAgICAgIHRoaXMubmFtZSA9IG9wdGlvbnMubmFtZTtcbiAgICAgICAgdGhpcy5kZXN0ID0gb3B0aW9ucy5kZXN0O1xuICAgICAgICB0aGlzLm1kNUNhY2hlID0gb3B0aW9ucy5tZDVDYWNoZTtcbiAgICAgICAgdGhpcy5kZWJ1ZyA9IG9wdGlvbnMuZGVidWc7XG4gICAgICAgIHRoaXMucHJpb3JpdHkgPSBvcHRpb25zLnByaW9yaXR5O1xuICAgICAgICB0aGlzLmNvbXByZXNzaW9uVHlwZSA9IG9wdGlvbnMuY29tcHJlc3Npb25UeXBlO1xuICAgICAgICB0aGlzLmlzUmVtb3RlID0gb3B0aW9ucy5pc1JlbW90ZTtcbiAgICAgICAgdGhpcy5zY3JpcHREZXN0ID0gb3B0aW9ucy5zY3JpcHREZXN0O1xuICAgICAgICB0aGlzLmJ1bmRsZUZpbHRlckNvbmZpZyA9IGluaXRCdW5kbGVDb25maWcob3B0aW9ucy5idW5kbGVGaWx0ZXJDb25maWcpO1xuICAgICAgICB0aGlzLm91dHB1dCA9IG9wdGlvbnMub3V0cHV0ID8/IHRydWU7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5re75Yqg5qC56LWE5rqQ77yM5q2k5pa55rOV5Lya6YCS5b2S5re75Yqg5a2Q6LWE5rqQ55qE5pWw5o2u5pSv5oyB5pmu6YCa6LWE5rqQ5LiO6ISa5pys6LWE5rqQXG4gICAgICogQHBhcmFtIGFzc2V0IFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIHB1YmxpYyBhZGRSb290QXNzZXQoYXNzZXQ6IEFzc2V0IHwgVmlydHVhbEFzc2V0KSB7XG4gICAgICAgIGlmICghYXNzZXQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICByZWN1cnNpdmVseShhc3NldCwgKGFzc2V0OiBBc3NldCB8IFZpcnR1YWxBc3NldCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYXNzZXRUeXBlID0gYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ3R5cGUnKTtcbiAgICAgICAgICAgIGlmIChhc3NldFR5cGUgPT09ICdjYy5TY3JpcHQnKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5hZGRTY3JpcHQoYXNzZXQpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChhc3NldC5tZXRhPy5maWxlcyAmJiAhYXNzZXQubWV0YS5maWxlcy5pbmNsdWRlcygnLmpzb24nKSAmJiAhaGFzQ0NPTkZvcm1hdEFzc2V0SW5MaWJyYXJ5KGFzc2V0KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGNhbkFkZCA9IGNoZWNrQXNzZXRXaXRoRmlsdGVyQ29uZmlnKGFzc2V0LCB0aGlzLmJ1bmRsZUZpbHRlckNvbmZpZyk7XG4gICAgICAgICAgICBpZiAoIWNhbkFkZCkge1xuICAgICAgICAgICAgICAgIC8vIHJvb3QgYXNzZXQg5qC55o2uIGJ1bmRsZSDphY3nva7nmoTmraPluLjliZTpmaTooYzkuLrvvIzml6DpnIDorablkYrvvIzmiZPljbDorrDlvZXljbPlj69cbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBhc3NldCB7YXNzZXQoJHthc3NldC51cmx9KX0gY2FuIG5vdCBtYXRjaCB0aGUgYnVuZGxlciBmaWx0ZXIgY29uZmlnKCR7dGhpcy5uYW1lfSlgKTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLl9yb290QXNzZXRzLmFkZChhc3NldC51dWlkKTtcbiAgICAgICAgICAgIHRoaXMuYWRkQXNzZXQoYXNzZXQpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmt7vliqDlj4LkuI4gQnVuZGxlIOaJk+WMheeahOiEmuacrOi1hOa6kO+8jOacgOe7iOi+k+WHuuWIsCBpbmRleC5qcyDlhoVcbiAgICAgKiDpnIDopoHmj5DliY3liKTmlq3ohJrmnKzotYTmupDnsbvlnotcbiAgICAgKiBAcGFyYW0gYXNzZXQgXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgcHVibGljIGFkZFNjcmlwdChhc3NldDogQXNzZXQgfCBWaXJ0dWFsQXNzZXQpIHtcbiAgICAgICAgaWYgKCFhc3NldCB8fCB0aGlzLl9zY3JpcHRzLmhhcyhhc3NldC51dWlkKSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIGhhY2sg6L+H5ruk54m55q6K55qE5aOw5piO5paH5Lu2XG4gICAgICAgIGlmIChhc3NldC51cmwudG9Mb3dlckNhc2UoKS5lbmRzV2l0aCgnLmQudHMnKSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICghYXNzZXQubWV0YS51c2VyRGF0YS5pc1BsdWdpbikge1xuICAgICAgICAgICAgdGhpcy5fc2NyaXB0cy5hZGQoYXNzZXQudXVpZCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmt7vliqDkuIDkuKrotYTmupDliLDor6UgYnVuZGxlIOS4rVxuICAgICAqL1xuICAgIHB1YmxpYyBhZGRBc3NldChhc3NldDogSUFzc2V0KSB7XG4gICAgICAgIGlmICghYXNzZXQgfHwgdGhpcy5fYXNzZXRzLmhhcyhhc3NldC51dWlkKSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGFzc2V0Lm1ldGEuZmlsZXMuaW5jbHVkZXMoJy5qc29uJykpIHtcbiAgICAgICAgICAgIHRoaXMuX2pzb25Bc3NldC5hZGQoYXNzZXQudXVpZCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoaGFzQ0NPTkZvcm1hdEFzc2V0SW5MaWJyYXJ5KGFzc2V0KSkge1xuICAgICAgICAgICAgdGhpcy5fY2NvbkFzc2V0LmFkZChhc3NldC51dWlkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGFzc2V0VHlwZSA9IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd0eXBlJyk7XG4gICAgICAgIHN3aXRjaCAoYXNzZXRUeXBlKSB7XG4gICAgICAgICAgICBjYXNlICdjYy5TY3JpcHQnOlxuICAgICAgICAgICAgICAgIHRoaXMuYWRkU2NyaXB0KGFzc2V0KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICBjYXNlICdjYy5TY2VuZUFzc2V0JzpcbiAgICAgICAgICAgICAgICB0aGlzLl9zY2VuZXNbYXNzZXQudXVpZF0gPSB7XG4gICAgICAgICAgICAgICAgICAgIHV1aWQ6IGFzc2V0LnV1aWQsXG4gICAgICAgICAgICAgICAgICAgIHVybDogYXNzZXQudXJsLFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgdGhpcy5fYXNzZXRzLmFkZChhc3NldC51dWlkKTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIHRoaXMuX2Fzc2V0cy5hZGQoYXNzZXQudXVpZCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgcmVtb3ZlQXNzZXQoYXNzZXRVdWlkOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKCFhc3NldFV1aWQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLl9hc3NldHMuZGVsZXRlKGFzc2V0VXVpZCk7XG4gICAgICAgIHRoaXMuX3Jvb3RBc3NldHMuZGVsZXRlKGFzc2V0VXVpZCk7XG4gICAgICAgIGRlbGV0ZSB0aGlzLl9zY2VuZXNbYXNzZXRVdWlkXTtcbiAgICAgICAgdGhpcy5fanNvbkFzc2V0LmRlbGV0ZShhc3NldFV1aWQpO1xuICAgICAgICB0aGlzLl9zY3JpcHRzLmRlbGV0ZShhc3NldFV1aWQpO1xuICAgICAgICBkZWxldGUgdGhpcy5yZWRpcmVjdFthc3NldFV1aWRdO1xuICAgICAgICB0aGlzLnJlbW92ZUZyb21Hcm91cHMoYXNzZXRVdWlkKTtcbiAgICAgICAgZGVsZXRlIHRoaXMuY29tcHJlc3NUYXNrW2Fzc2V0VXVpZF07XG4gICAgICAgIGRlbGV0ZSB0aGlzLmNvbXByZXNzUmVzW2Fzc2V0VXVpZF07XG4gICAgfVxuXG4gICAgcHVibGljIGFkZFJlZGlyZWN0KHV1aWQ6IHN0cmluZywgcmVkaXJlY3Q6IHN0cmluZykge1xuICAgICAgICBpZiAoIXV1aWQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlZGlyZWN0W3V1aWRdID0gcmVkaXJlY3Q7XG4gICAgICAgIHRoaXMuZGVwcy5hZGQocmVkaXJlY3QpO1xuICAgICAgICB0aGlzLmFkZEFzc2V0V2l0aFV1aWQodXVpZCk7XG4gICAgfVxuXG4gICAgcHVibGljIGFkZFNjcmlwdFdpdGhVdWlkKGFzc2V0OiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5fc2NyaXB0cy5hZGQoYXNzZXQpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOexu+S8vOWbvumbhuetiei1hOa6kOeahCB1dWlkIOWPr+iDveayoeaciSBhc3NldCBpbmZvXG4gICAgICogQHBhcmFtIGFzc2V0IFxuICAgICAqL1xuICAgIHB1YmxpYyBhZGRBc3NldFdpdGhVdWlkKGFzc2V0OiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5fYXNzZXRzLmFkZChhc3NldCk7XG4gICAgfVxuXG4gICAgcHVibGljIGdldFJlZGlyZWN0KHV1aWQ6IHN0cmluZyk6IHN0cmluZyB8IHVuZGVmaW5lZCB7XG4gICAgICAgIHJldHVybiB0aGlzLnJlZGlyZWN0W3V1aWRdO1xuICAgIH1cblxuICAgIHB1YmxpYyBhZGRHcm91cCh0eXBlOiBJSlNPTkdyb3VwVHlwZSwgdXVpZHM6IHN0cmluZ1tdLCBuYW1lID0gJycpIHtcbiAgICAgICAgdGhpcy5ncm91cHMucHVzaCh7IHR5cGUsIHV1aWRzLCBuYW1lIH0pO1xuICAgIH1cblxuICAgIHB1YmxpYyBhZGRUb0dyb3VwKHR5cGU6IElKU09OR3JvdXBUeXBlLCB1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgZ3JvdXAgPSB0aGlzLmdyb3Vwcy5maW5kKChpdGVtKSA9PiBpdGVtLnR5cGUgPT09IHR5cGUpO1xuICAgICAgICBpZiAoZ3JvdXApIHtcbiAgICAgICAgICAgIGdyb3VwLnV1aWRzLnB1c2godXVpZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmFkZEdyb3VwKHR5cGUsIFt1dWlkXSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgcmVtb3ZlRnJvbUdyb3Vwcyh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5ncm91cHMuZm9yRWFjaCgoZ3JvdXApID0+IHtcbiAgICAgICAgICAgIGNjLmpzLmFycmF5LmZhc3RSZW1vdmUoZ3JvdXAudXVpZHMsIHV1aWQpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ncm91cHMgPSB0aGlzLmdyb3Vwcy5maWx0ZXIoKGdyb3VwKSA9PiBncm91cC51dWlkcy5sZW5ndGggPiAxKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDliJ3lp4vljJYgYnVuZGxlIOeahCBjb25maWcg5pWw5o2uXG4gICAgICovXG4gICAgcHVibGljIGluaXRDb25maWcoKSB7XG4gICAgICAgIHRoaXMuY29uZmlnLmltcG9ydEJhc2UgPSB0aGlzLmltcG9ydEJhc2U7XG4gICAgICAgIHRoaXMuY29uZmlnLm5hdGl2ZUJhc2UgPSB0aGlzLm5hdGl2ZUJhc2U7XG4gICAgICAgIHRoaXMuY29uZmlnLm5hbWUgPSB0aGlzLm5hbWU7XG4gICAgICAgIHRoaXMuY29uZmlnLmRlYnVnID0gdGhpcy5kZWJ1ZztcbiAgICAgICAgdGhpcy5jb25maWcuaGFzUHJlbG9hZFNjcmlwdCA9IHRoaXMuaGFzUHJlbG9hZFNjcmlwdDtcbiAgICAgICAgdGhpcy5jb25maWcuZGVwcyA9IEFycmF5LmZyb20odGhpcy5kZXBzKS5zb3J0KCk7XG4gICAgICAgIHRoaXMuY29uZmlnLnV1aWRzID0gdGhpcy5hc3NldHMuc29ydCgpO1xuICAgICAgICBjb25zdCByZWRpcmVjdDogKHN0cmluZyB8IG51bWJlcilbXSA9IHRoaXMuY29uZmlnLnJlZGlyZWN0ID0gW107XG4gICAgICAgIGNvbnN0IHV1aWRzID0gT2JqZWN0LmtleXModGhpcy5yZWRpcmVjdCkuc29ydCgpO1xuICAgICAgICBmb3IgKGNvbnN0IHV1aWQgb2YgdXVpZHMpIHtcbiAgICAgICAgICAgIHJlZGlyZWN0LnB1c2godXVpZCwgU3RyaW5nKHRoaXMuY29uZmlnLmRlcHMuaW5kZXhPZih0aGlzLnJlZGlyZWN0W3V1aWRdKSkpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2NlbmVzLmZvckVhY2goKHNjZW5lSXRlbSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5jb25maWcuc2NlbmVzW3NjZW5lSXRlbS51cmxdID0gc2NlbmVJdGVtLnV1aWQ7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyBpbml0QXNzZXRQYXRocygpIHtcbiAgICAgICAgLy8gSEFDSyBpbnRlcm5hbCBidW5kbGUg5piv5byV5pOO6Ieq6Lqr5byV55So55qE6LWE5rqQ77yM5LiN6ZyA6KaB5pSv5oyBIHBhdGhzIOWKqOaAgeWKoOi9vVxuICAgICAgICAvLyBpZiAodGhpcy5uYW1lID09PSBCdWlsdGluQnVuZGxlTmFtZS5JTlRFUk5BTCkge1xuICAgICAgICAvLyAgICAgcmV0dXJuO1xuICAgICAgICAvLyB9XG4gICAgICAgIC8vIOaVtOeQhiBCdW5kbGUg5qC56LWE5rqQ55qE5Yqg6L296Lev5b6EXG4gICAgICAgIGNvbnN0IHVybENvbGxlY3Q6IGFueSA9IHt9O1xuICAgICAgICAvLyDlhYjljrvph43kuIDmrKFcbiAgICAgICAgdGhpcy5yb290QXNzZXRzLmZvckVhY2goKHV1aWQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGFzc2V0ID0gYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXRJbmZvKHV1aWQpO1xuICAgICAgICAgICAgY29uc3QgaW5mbzogYW55ID0gW2Fzc2V0LmxvYWRVcmwucmVwbGFjZSh0aGlzLnJvb3QgKyAnLycsICcnKS5yZXBsYWNlKGV4dG5hbWUoYXNzZXQudXJsKSwgJycpLCBhc3NldC50eXBlXTtcbiAgICAgICAgICAgIC8vIOWGhee9rui1hOa6kOS4jeWBmuatpOitpuWRiuaPkOekulxuICAgICAgICAgICAgdGhpcy5uYW1lICE9PSBCdWlsdGluQnVuZGxlTmFtZS5JTlRFUk5BTCAmJiBjaGVja1VybChhc3NldC51dWlkLCBpbmZvWzBdLCBpbmZvWzFdKTtcbiAgICAgICAgICAgIC8vIOS9nOS4uuWIpOaWreaYr+WQpuS4uuWtkOi1hOa6kOeahOagh+ivhuespu+8jOWtkOi1hOa6kOmcgOimgeWKoOagh+iusCAxXG4gICAgICAgICAgICBpZiAoIShhc3NldCBpbnN0YW5jZW9mIEFzc2V0KSkge1xuICAgICAgICAgICAgICAgIGluZm8ucHVzaCgxKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuY29uZmlnLnBhdGhzW2Fzc2V0LnV1aWRdID0gaW5mbztcbiAgICAgICAgfSk7XG5cblxuICAgICAgICBmdW5jdGlvbiBjaGVja1VybCh1dWlkOiBzdHJpbmcsIHVybDogc3RyaW5nLCB0eXBlOiBzdHJpbmcpIHtcbiAgICAgICAgICAgIGlmICghdXJsQ29sbGVjdFt1cmxdKSB7XG4gICAgICAgICAgICAgICAgdXJsQ29sbGVjdFt1cmxdID0ge307XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoIXVybENvbGxlY3RbdXJsXVt0eXBlXSkge1xuICAgICAgICAgICAgICAgIHVybENvbGxlY3RbdXJsXVt0eXBlXSA9IHV1aWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyDlkIzlkI3vvIzlkIznsbvlnosgdXJsXG4gICAgICAgICAgICBjb25zdCBleGlzdFV1aWQgPSB1cmxDb2xsZWN0W3VybF1bdHlwZV07XG4gICAgICAgICAgICBpZiAoZXhpc3RVdWlkID09PSB1dWlkKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgYXNzZXRBID0gYnVpbGRBc3NldExpYnJhcnkuZ2V0QXNzZXQoZXhpc3RVdWlkKTtcbiAgICAgICAgICAgIGNvbnN0IGFzc2V0QiA9IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpO1xuICAgICAgICAgICAgY29uc29sZS53YXJuKGkxOG4udCgnYnVpbGRlci53YXJuLnNhbWVfbG9hZF91cmwnLCB7XG4gICAgICAgICAgICAgICAgdXJsQTogYHthc3NldCgke2Fzc2V0QS51cmx9KX0gdXVpZDogJHtleGlzdFV1aWR9YCxcbiAgICAgICAgICAgICAgICB1cmxCOiBge2Fzc2V0KCR7YXNzZXRCLnVybH0pfSB1dWlkOiAke3V1aWR9YCxcbiAgICAgICAgICAgICAgICB1cmwsXG4gICAgICAgICAgICB9KSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBOb3RlOiBkZXBlbmRlbmN5UmVsYXRpb25zaGlwcyDlvJXmk47lsJrmnKrmlK/mjIHvvIzml6DpnIDlhpnlhaVcbiAgICAgICAgLy8g5bm25LiU55Sx5LqO6aKE6KeI5LiN5Yqg6L296ISa5pys5bm25LiU5Zy65pmvIHByZWZhYiDnmoTkvp3otZbkv6Hmga/nm67liY3ml6Dms5XohLHnprvlj43luo/liJfljJbmtYHnqIvnrYnljp/lm6DvvIzml6Dms5XlnKjpooTop4jpmLbmrrXojrflj5blrozmlbTkvp3otZbvvIzlpoLpnIDlvIDmlL7mraTlip/og73pnIDopoHov5nkuKTlpITpl67popjop6PlhrPlkI5cbiAgICAgICAgLy8gZm9yIChjb25zdCB1dWlkIG9mIHRoaXMuYXNzZXRzV2l0aG91dFJlZGlyZWN0KSB7XG4gICAgICAgIC8vICAgICBjb25zdCBkZXBlbmRzID0gYXdhaXQgYnVpbGRBc3NldExpYnJhcnkuZ2V0RGVwZW5kVXVpZHModXVpZCk7XG4gICAgICAgIC8vICAgICBkZXBlbmRzLmxlbmd0aCAmJiAodGhpcy5jb25maWcuZGVwZW5kZW5jeVJlbGF0aW9uc2hpcHNbdXVpZF0gPSBkZXBlbmRzKTtcbiAgICAgICAgLy8gfVxuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyBvdXRwdXRDb25maWdzKCkge1xuICAgICAgICBpZiAoIXRoaXMub3V0cHV0KSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuaXNaaXApIHtcbiAgICAgICAgICAgIHRoaXMuY29uZmlnLmlzWmlwID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuY29uZmlnLnppcFZlcnNpb24gPSB0aGlzLnppcFZlcjtcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGBvdXRwdXQgY29uZmlnIG9mIGJ1bmRsZSAke3RoaXMubmFtZX1gKTtcbiAgICAgICAgbGV0IG91dHB1dFBhdGggPSBqb2luKHRoaXMuZGVzdCwgKHRoaXMuY29uZmlnT3V0UHV0TmFtZSB8fCBwYXJzZShCdWlsZEdsb2JhbEluZm8uQ09ORklHX05BTUUpLm5hbWUpICsgJy5qc29uJyk7XG4gICAgICAgIGlmICh0aGlzLnZlcnNpb24pIHtcbiAgICAgICAgICAgIG91dHB1dFBhdGggPSBqb2luKHRoaXMuZGVzdCwgYCR7dGhpcy5jb25maWdPdXRQdXROYW1lIHx8IHBhcnNlKEJ1aWxkR2xvYmFsSW5mby5DT05GSUdfTkFNRSkubmFtZX0uJHt0aGlzLnZlcnNpb259Lmpzb25gKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGNvbnRlbnQgPSBKU09OLnN0cmluZ2lmeSh0aGlzLmNvbmZpZywgbnVsbCwgdGhpcy5jb25maWcuZGVidWcgPyA0IDogMCk7XG4gICAgICAgIG91dHB1dEZpbGVTeW5jKG91dHB1dFBhdGgsIGNvbnRlbnQsICd1dGY4Jyk7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYG91dHB1dCBjb25maWcgb2YgYnVuZGxlICR7dGhpcy5uYW1lfSBzdWNjZXNzYCk7XG4gICAgfVxuXG4gICAgYXN5bmMgYnVpbGQoKSB7XG4gICAgICAgIC8vIOmHjeaWsOaVtOeQhuS4gOasoSBjb25maWcg6YG/5YWN5ryP5o6J5LiA5Lqb5ZCO57ut5rWB56iL5paw5aKe55qE5pWw5o2uXG4gICAgICAgIGF3YWl0IHRoaXMuaW5pdENvbmZpZygpO1xuICAgICAgICBhd2FpdCB0aGlzLmdlblBhY2tlZEFzc2V0c0NvbmZpZygpO1xuXG4gICAgICAgIGlmICh0aGlzLm1kNUNhY2hlKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmNyZWF0ZUFzc2V0c01kNSgpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5jb21wcmVzcygpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy56aXBCdW5kbGUoKTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubWQ1QnVuZGxlKCk7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLm91dHB1dENvbmZpZ3MoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuY29tcHJlc3MoKTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuemlwQnVuZGxlKCk7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLm91dHB1dENvbmZpZ3MoKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGFzeW5jIG1kNUJ1bmRsZSgpIHtcbiAgICAgICAgaWYgKCF0aGlzLm1kNUNhY2hlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaGFzaCA9IGNhbGNNZDUoW0pTT04uc3RyaW5naWZ5KHRoaXMuY29uZmlnKSwgcmVhZEZpbGVTeW5jKHRoaXMuc2NyaXB0RGVzdCldKTtcbiAgICAgICAgaWYgKCF0aGlzLmlzU3VicGFja2FnZSkge1xuICAgICAgICAgICAgY29uc3QgbmV3TmFtZSA9IGpvaW4oZGlybmFtZSh0aGlzLnNjcmlwdERlc3QpLCBgJHtwYXJzZSh0aGlzLnNjcmlwdERlc3QpLm5hbWV9LiR7aGFzaH0ke2V4dG5hbWUodGhpcy5zY3JpcHREZXN0KX1gKTtcbiAgICAgICAgICAgIHJlbmFtZVN5bmModGhpcy5zY3JpcHREZXN0LCBuZXdOYW1lKTtcbiAgICAgICAgICAgIHRoaXMuc2NyaXB0RGVzdCA9IG5ld05hbWU7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy52ZXJzaW9uID0gaGFzaDtcblxuICAgICAgICBpZiAodGhpcy5pc1ppcCkge1xuICAgICAgICAgICAgY29uc3QgemlwUGF0aCA9IGpvaW4odGhpcy5kZXN0LCBCdWlsZEdsb2JhbEluZm8uQlVORExFX1pJUF9OQU1FKTtcbiAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKHppcFBhdGgpKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgcmVzID0gYXdhaXQgYXBwZW5kTWQ1VG9QYXRocyhbemlwUGF0aF0pO1xuICAgICAgICAgICAgICAgIGlmIChyZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy56aXBWZXIgPSByZXMuaGFzaCE7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5a+5IGJ1bmRsZSDlhoXnmoTotYTmupDmlofku7bov5vooYwgbWQ1IOWkhOeQhlxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIGFzeW5jIGNyZWF0ZUFzc2V0c01kNSgpIHtcbiAgICAgICAgaWYgKCF0aGlzLm1kNUNhY2hlIHx8IHRoaXMuaXNaaXApIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmFzc2V0VmVyLmltcG9ydCA9IHt9O1xuICAgICAgICB0aGlzLmFzc2V0VmVyLm5hdGl2ZSA9IHt9O1xuICAgICAgICBpZiAoIXRoaXMuYXNzZXRzLmxlbmd0aCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYGFkZCBtZDUgdG8gYnVuZGxlICR7dGhpcy5uYW1lfS4uLmApO1xuICAgICAgICAvLyDlhYjmlLbpm4bmr4/kuKogdXVpZCDkuIvlr7nlupTnmoTlpJrkuKrot6/lvoRcbiAgICAgICAgY29uc3Qgc3VmZml4TWFwOiBJU3VmZml4TWFwID0ge1xuICAgICAgICAgICAgbmF0aXZlOiB7fSxcbiAgICAgICAgICAgIGltcG9ydDoge30sXG4gICAgICAgIH07XG4gICAgICAgIGNvbnN0IGZvbnRQYXRoczogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgY29uc3QgaW1wb3J0UGF0aHMgPSBhd2FpdCBmZygnKionLCB7IGN3ZDogam9pbih0aGlzLmRlc3QsIHRoaXMuaW1wb3J0QmFzZSksIGFic29sdXRlOiB0cnVlIH0pO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGltcG9ydFBhdGhzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBmaWxlUGF0aCA9IGltcG9ydFBhdGhzW2ldO1xuICAgICAgICAgICAgY29uc3QgdXVpZCA9IGdldFV1aWRGcm9tUGF0aChmaWxlUGF0aCk7XG4gICAgICAgICAgICBpZiAoIXN1ZmZpeE1hcC5pbXBvcnRbdXVpZF0pIHtcbiAgICAgICAgICAgICAgICBzdWZmaXhNYXAuaW1wb3J0W3V1aWRdID0gW107XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzdWZmaXhNYXAuaW1wb3J0W3V1aWRdLnB1c2goZmlsZVBhdGgpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG5hdGl2ZVBhdGhzID0gYXdhaXQgZmcoJyoqJywgeyBjd2Q6IGpvaW4odGhpcy5kZXN0LCB0aGlzLm5hdGl2ZUJhc2UpLCBhYnNvbHV0ZTogdHJ1ZSB9KTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuYXRpdmVQYXRocy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgZmlsZVBhdGggPSBuYXRpdmVQYXRoc1tpXTtcbiAgICAgICAgICAgIGNvbnN0IHV1aWQgPSBnZXRVdWlkRnJvbVBhdGgoZmlsZVBhdGgpO1xuICAgICAgICAgICAgaWYgKCFzdWZmaXhNYXAubmF0aXZlW3V1aWRdKSB7XG4gICAgICAgICAgICAgICAgc3VmZml4TWFwLm5hdGl2ZVt1dWlkXSA9IFtdO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gdHRmIOWtl+S9k+exu+Wei+i3r+W+hOmcgOimgeWNleeLrOaPkOWPluWHuuadpeeJueauiuWkhOeQhizlj6rlr7nmlofku7blpLnlgZogaGFzaCDlgLzlpITnkIZcbiAgICAgICAgICAgIGlmIChiYXNlbmFtZShkaXJuYW1lKGZpbGVQYXRoKSkgPT09IHV1aWQpIHtcbiAgICAgICAgICAgICAgICBmb250UGF0aHMucHVzaChmaWxlUGF0aCk7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzdWZmaXhNYXAubmF0aXZlW3V1aWRdLnB1c2goZmlsZVBhdGgpO1xuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChjb25zdCB1dWlkIGluIHN1ZmZpeE1hcC5pbXBvcnQpIHtcbiAgICAgICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGFwcGVuZE1kNVRvUGF0aHMoc3VmZml4TWFwLmltcG9ydFt1dWlkXSk7XG4gICAgICAgICAgICBpZiAoIXJlcykge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy5hc3NldFZlci5pbXBvcnRbdXVpZF0gPSByZXMuaGFzaDtcbiAgICAgICAgfVxuICAgICAgICBmb3IgKGNvbnN0IHV1aWQgaW4gc3VmZml4TWFwLm5hdGl2ZSkge1xuICAgICAgICAgICAgY29uc3QgcmVzID0gYXdhaXQgYXBwZW5kTWQ1VG9QYXRocyhzdWZmaXhNYXAubmF0aXZlW3V1aWRdKTtcbiAgICAgICAgICAgIGlmICghcmVzKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmFzc2V0VmVyLm5hdGl2ZVt1dWlkXSA9IHJlcy5oYXNoO1xuICAgICAgICB9XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZm9udFBhdGhzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBwYXRoID0gZm9udFBhdGhzW2ldO1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBoYXNoID0gY2FsY01kNShyZWFkRmlsZVN5bmMocGF0aCkpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHV1aWQgPSBnZXRVdWlkRnJvbVBhdGgocGF0aCk7XG4gICAgICAgICAgICAgICAgcmVuYW1lU3luYyhkaXJuYW1lKHBhdGgpLCBkaXJuYW1lKHBhdGgpICsgYC4ke2hhc2h9YCk7XG4gICAgICAgICAgICAgICAgdGhpcy5hc3NldFZlci5uYXRpdmVbdXVpZF0gPSBoYXNoO1xuICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWhq+WFhSBtZDUg5pWw5o2uXG4gICAgICAgIGNvbnN0IGltcG9ydFVVaWRzID0gT2JqZWN0LmtleXModGhpcy5hc3NldFZlci5pbXBvcnQpLnNvcnQoKTtcbiAgICAgICAgZm9yIChjb25zdCB1dWlkIG9mIGltcG9ydFVVaWRzKSB7XG4gICAgICAgICAgICBpZiAoIXRoaXMuY29uZmlnLnV1aWRzLmluY2x1ZGVzKHV1aWQpKSB7XG4gICAgICAgICAgICAgICAgLy8g5YGa5LiA5bGC5qCh6aqM5oql6ZSZ77yM6YG/5YWN5Zyo6L+Q6KGM5pe25omN5pq06Zyy5re35reG5o6S5p+lXG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgQ2FuIG5vdCBmaW5kIGltcG9ydCBhc3NldCgke3V1aWR9KSBpbiBidW5kbGUgJHt0aGlzLnJvb3R9LmApO1xuICAgICAgICAgICAgICAgIHRoaXMuY29uZmlnLnV1aWRzLnB1c2godXVpZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmNvbmZpZy52ZXJzaW9ucy5pbXBvcnQucHVzaCh1dWlkLCB0aGlzLmFzc2V0VmVyLmltcG9ydFt1dWlkXSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbmF0aXZlVVVpZHMgPSBPYmplY3Qua2V5cyh0aGlzLmFzc2V0VmVyLm5hdGl2ZSkuc29ydCgpO1xuICAgICAgICBmb3IgKGNvbnN0IHV1aWQgb2YgbmF0aXZlVVVpZHMpIHtcbiAgICAgICAgICAgIGlmICghdGhpcy5jb25maWcudXVpZHMuaW5jbHVkZXModXVpZCkpIHtcbiAgICAgICAgICAgICAgICAvLyDlgZrkuIDlsYLmoKHpqozmiqXplJnvvIzpgb/lhY3lnKjov5DooYzml7bmiY3mmrTpnLLmt7fmt4bmjpLmn6VcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBDYW4gbm90IGZpbmQgbmF0aXZlIGFzc2V0KCR7dXVpZH0pIGluIGJ1bmRsZSAke3RoaXMucm9vdH0uYCk7XG4gICAgICAgICAgICAgICAgdGhpcy5jb25maWcudXVpZHMucHVzaCh1dWlkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuY29uZmlnLnZlcnNpb25zLm5hdGl2ZS5wdXNoKHV1aWQsIHRoaXMuYXNzZXRWZXIubmF0aXZlW3V1aWRdKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGBhZGQgbWQ1IHRvIGJ1bmRsZSAke3RoaXMubmFtZX0gc3VjY2Vzc2ApO1xuICAgIH1cblxuICAgIGFzeW5jIHppcEJ1bmRsZSgpIHtcbiAgICAgICAgaWYgKHRoaXMuY29tcHJlc3Npb25UeXBlICE9PSBCdW5kbGVDb21wcmVzc2lvblR5cGVzLlpJUCB8fCAhdGhpcy5vdXRwdXQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGB6aXAgYnVuZGxlICR7dGhpcy5uYW1lfS4uLmApO1xuICAgICAgICBjb25zdCBkZXN0ID0gdGhpcy5kZXN0O1xuICAgICAgICBjb25zdCBuYXRpdmVEaXIgPSBqb2luKGRlc3QsIHRoaXMubmF0aXZlQmFzZSk7XG4gICAgICAgIGNvbnN0IGltcG9ydERpciA9IGpvaW4oZGVzdCwgdGhpcy5pbXBvcnRCYXNlKTtcbiAgICAgICAgY29uc3QgZGlyc1RvQ29tcHJlc3MgPSBbbmF0aXZlRGlyLCBpbXBvcnREaXJdLmZpbHRlcihkaXIgPT4gZXhpc3RzU3luYyhkaXIpKTtcbiAgICAgICAgaWYgKGRpcnNUb0NvbXByZXNzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIHRoaXMuaXNaaXAgPSB0cnVlO1xuICAgICAgICAgICAgYXdhaXQgY29tcHJlc3NEaXJzKGRpcnNUb0NvbXByZXNzLCBkZXN0LCBqb2luKGRlc3QsIEJ1aWxkR2xvYmFsSW5mby5CVU5ETEVfWklQX05BTUUpKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKGB6aXAgYnVuZGxlICR7dGhpcy5uYW1lfSBzdWNjZXNzLi4uYCk7XG4gICAgfVxuXG4gICAgY29tcHJlc3MoKSB7XG4gICAgICAgIGlmICh0aGlzLmRlYnVnKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgY29tcHJlc3MgY29uZmlnIG9mIGJ1bmRsZSAke3RoaXMubmFtZX0uLi5gKTtcbiAgICAgICAgZnVuY3Rpb24gY29sbGVjdFV1aWRzKGNvbmZpZzogSUJ1bmRsZUNvbmZpZykge1xuICAgICAgICAgICAgY29uc3QgdXVpZENvdW50OiBSZWNvcmQ8c3RyaW5nLCBudW1iZXI+ID0ge307XG4gICAgICAgICAgICBjb25zdCB1dWlkSW5kaWNlczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgbnVtYmVyPiA9IHt9O1xuXG4gICAgICAgICAgICBmdW5jdGlvbiBhZGRVdWlkKHV1aWQ6IHN0cmluZyB8IG51bWJlcikge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNvdW50ID0gKHV1aWRDb3VudFt1dWlkXSB8fCAwKSArIDE7XG4gICAgICAgICAgICAgICAgdXVpZENvdW50W3V1aWRdID0gY291bnQ7XG4gICAgICAgICAgICAgICAgaWYgKCEodXVpZCBpbiB1dWlkSW5kaWNlcykpIHtcbiAgICAgICAgICAgICAgICAgICAgdXVpZEluZGljZXNbdXVpZF0gPSB1dWlkO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgcGF0aHMgPSBjb25maWcucGF0aHM7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IHBhdGggaW4gcGF0aHMpIHtcbiAgICAgICAgICAgICAgICBhZGRVdWlkKHBhdGgpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBzY2VuZXMgPSBjb25maWcuc2NlbmVzO1xuICAgICAgICAgICAgZm9yIChjb25zdCBuYW1lIGluIHNjZW5lcykge1xuICAgICAgICAgICAgICAgIGFkZFV1aWQoc2NlbmVzW25hbWVdIGFzIHN0cmluZyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGZvciAoY29uc3QgZXh0TmFtZSBpbiBjb25maWcuZXh0ZW5zaW9uTWFwKSB7XG4gICAgICAgICAgICAgICAgY29uZmlnLmV4dGVuc2lvbk1hcFtleHROYW1lXS5mb3JFYWNoKGFkZFV1aWQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBwYWNrSWRzID0gT2JqZWN0LmtleXMoY29uZmlnLnBhY2tzKS5zb3J0KCk7XG4gICAgICAgICAgICBjb25zdCBzb3J0ZWRQYWNrQXNzZXRzOiBSZWNvcmQ8c3RyaW5nLCBBcnJheTxzdHJpbmcgfCBudW1iZXI+PiA9IHt9O1xuICAgICAgICAgICAgZm9yIChjb25zdCBwYWNrSWQgb2YgcGFja0lkcykge1xuICAgICAgICAgICAgICAgIGNvbmZpZy5wYWNrc1twYWNrSWRdLmZvckVhY2goYWRkVXVpZCk7XG4gICAgICAgICAgICAgICAgc29ydGVkUGFja0Fzc2V0c1twYWNrSWRdID0gY29uZmlnLnBhY2tzW3BhY2tJZF07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25maWcucGFja3MgPSBzb3J0ZWRQYWNrQXNzZXRzO1xuXG4gICAgICAgICAgICBjb25zdCB2ZXJzaW9ucyA9IGNvbmZpZy52ZXJzaW9ucztcbiAgICAgICAgICAgIGZvciAoY29uc3QgZW50cmllcyBvZiBPYmplY3QudmFsdWVzKHZlcnNpb25zKSkge1xuICAgICAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZW50cmllcy5sZW5ndGg7IGkgKz0gMikge1xuICAgICAgICAgICAgICAgICAgICBhZGRVdWlkKGVudHJpZXNbaV0gYXMgc3RyaW5nKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnN0IHJlZGlyZWN0ID0gY29uZmlnLnJlZGlyZWN0O1xuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCByZWRpcmVjdC5sZW5ndGg7IGkgKz0gMikge1xuICAgICAgICAgICAgICAgIGFkZFV1aWQocmVkaXJlY3RbaV0gYXMgc3RyaW5nKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gc29ydCBieSByZWZlcmVuY2UgY291bnRcbiAgICAgICAgICAgIGNvbmZpZy51dWlkcy5zb3J0KChhLCBiKSA9PiB1dWlkQ291bnRbYl0gLSB1dWlkQ291bnRbYV0pO1xuICAgICAgICAgICAgY29uZmlnLnV1aWRzLmZvckVhY2goKHV1aWQsIGluZGV4KSA9PiB1dWlkSW5kaWNlc1t1dWlkXSA9IGluZGV4KTtcbiAgICAgICAgICAgIGNvbmZpZy51dWlkcyA9IGNvbmZpZy51dWlkcy5tYXAoKHV1aWQpID0+IHV0aWxzLlVVSUQuY29tcHJlc3NVVUlEKHV1aWQsIHRydWUpKTtcbiAgICAgICAgICAgIHJldHVybiB1dWlkSW5kaWNlcztcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjb25maWcgPSB0aGlzLmNvbmZpZztcbiAgICAgICAgY29uc3QgdXVpZEluZGljZXMgPSBjb2xsZWN0VXVpZHMoY29uZmlnKTtcbiAgICAgICAgY29uc3QgcGF0aHMgPSBjb25maWcucGF0aHM7XG4gICAgICAgIGNvbnN0IG5ld1BhdGhzOiBSZWNvcmQ8c3RyaW5nLCBhbnk+ID0gY29uZmlnLnBhdGhzID0ge307XG4gICAgICAgIGNvbnN0IHR5cGVzOiBzdHJpbmdbXSA9IGNvbmZpZy50eXBlcyA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IHV1aWQgaW4gcGF0aHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGVudHJ5ID0gcGF0aHNbdXVpZF07XG4gICAgICAgICAgICBjb25zdCBpbmRleCA9IHV1aWRJbmRpY2VzW3V1aWRdO1xuICAgICAgICAgICAgbGV0IHR5cGVJbmRleCA9IHR5cGVzLmluZGV4T2YoZW50cnlbMV0pO1xuICAgICAgICAgICAgaWYgKHR5cGVJbmRleCA9PT0gLTEpIHtcbiAgICAgICAgICAgICAgICB0eXBlSW5kZXggPSB0eXBlcy5sZW5ndGg7XG4gICAgICAgICAgICAgICAgdHlwZXMucHVzaChlbnRyeVsxXSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbnRyeVsxXSA9IHR5cGVJbmRleDtcbiAgICAgICAgICAgIG5ld1BhdGhzW2luZGV4XSA9IGVudHJ5O1xuICAgICAgICB9XG4gICAgICAgIC8vIOW8leaTjuWwmuacquWvueaOpeS9v+eUqCBodHRwczovL2dpdGh1Yi5jb20vY29jb3MvM2QtdGFza3MvaXNzdWVzLzE2MTUyXG4gICAgICAgIC8vIGNvbnN0IG5ld0RlcGVuZGVuY3lSZWxhdGlvbnNoaXBzOiBSZWNvcmQ8c3RyaW5nLCBBcnJheTxzdHJpbmcgfCBudW1iZXI+PiA9IHt9O1xuICAgICAgICAvLyBmb3IgKGNvbnN0IHV1aWQgaW4gY29uZmlnLmRlcGVuZGVuY3lSZWxhdGlvbnNoaXBzKSB7XG4gICAgICAgIC8vICAgICBsZXQgZGVwZW5kczogQXJyYXk8c3RyaW5nIHwgbnVtYmVyPiA9IGNvbmZpZy5kZXBlbmRlbmN5UmVsYXRpb25zaGlwc1t1dWlkXTtcbiAgICAgICAgLy8gICAgIGNvbnN0IGluZGV4ID0gdXVpZEluZGljZXNbdXVpZF0gPz8gdXRpbHMuc3RyaW5nLmNvbXByZXNzVVVJRCh1dWlkLCB0cnVlKTtcbiAgICAgICAgLy8gICAgIGRlcGVuZHMgPSBkZXBlbmRzLm1hcCgodXVpZCkgPT4gdXVpZEluZGljZXNbdXVpZF0gPz8gdXRpbHMuc3RyaW5nLmNvbXByZXNzVVVJRCh1dWlkIGFzIHN0cmluZywgdHJ1ZSkpO1xuICAgICAgICAvLyAgICAgbmV3RGVwZW5kZW5jeVJlbGF0aW9uc2hpcHNbaW5kZXhdID0gZGVwZW5kcztcbiAgICAgICAgLy8gfVxuICAgICAgICAvLyBjb25maWcuZGVwZW5kZW5jeVJlbGF0aW9uc2hpcHMgPSBuZXdEZXBlbmRlbmN5UmVsYXRpb25zaGlwcztcblxuICAgICAgICBjb25zdCBzY2VuZXMgPSBjb25maWcuc2NlbmVzO1xuICAgICAgICBmb3IgKGNvbnN0IG5hbWUgaW4gc2NlbmVzKSB7XG4gICAgICAgICAgICBjb25zdCBzY2VuZSA9IHNjZW5lc1tuYW1lXTtcbiAgICAgICAgICAgIGNvbnN0IHV1aWRJbmRleCA9IHV1aWRJbmRpY2VzW3NjZW5lXTtcbiAgICAgICAgICAgIHNjZW5lc1tuYW1lXSA9IE51bWJlcih1dWlkSW5kZXgpO1xuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChjb25zdCBleHROYW1lIGluIGNvbmZpZy5leHRlbnNpb25NYXApIHtcbiAgICAgICAgICAgIGNvbnN0IHV1aWRzID0gY29uZmlnLmV4dGVuc2lvbk1hcFtleHROYW1lXTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdXVpZHMubGVuZ3RoOyArK2kpIHtcbiAgICAgICAgICAgICAgICBjb25zdCB1dWlkSW5kZXggPSB1dWlkSW5kaWNlc1t1dWlkc1tpXV07XG4gICAgICAgICAgICAgICAgdXVpZHNbaV0gPSB1dWlkSW5kZXg7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB1dWlkcy5zb3J0KCk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBwYWNrZWRBc3NldHMgPSBjb25maWcucGFja3M7XG4gICAgICAgIGZvciAoY29uc3QgcGFja0lkIGluIHBhY2tlZEFzc2V0cykge1xuICAgICAgICAgICAgY29uc3QgcGFja2VkSWRzID0gcGFja2VkQXNzZXRzW3BhY2tJZF07XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBhY2tlZElkcy5sZW5ndGg7ICsraSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHV1aWRJbmRleCA9IHV1aWRJbmRpY2VzW3BhY2tlZElkc1tpXV07XG4gICAgICAgICAgICAgICAgcGFja2VkSWRzW2ldID0gdXVpZEluZGV4O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcmVkaXJlY3QgPSBjb25maWcucmVkaXJlY3Q7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmVkaXJlY3QubGVuZ3RoOyBpICs9IDIpIHtcbiAgICAgICAgICAgIGNvbnN0IHV1aWRJbmRleCA9IHV1aWRJbmRpY2VzW3JlZGlyZWN0W2ldXTtcbiAgICAgICAgICAgIHJlZGlyZWN0W2ldID0gTnVtYmVyKHV1aWRJbmRleCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCF0aGlzLmRlYnVnKSB7XG4gICAgICAgICAgICBjb25zdCB2ZXJzaW9ucyA9IHRoaXMuY29uZmlnLnZlcnNpb25zO1xuICAgICAgICAgICAgZm9yIChjb25zdCBlbnRyaWVzIG9mIE9iamVjdC52YWx1ZXModmVyc2lvbnMpKSB7XG4gICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBlbnRyaWVzLmxlbmd0aDsgaSArPSAyKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHV1aWRJbmRleCA9IHV1aWRJbmRpY2VzW2VudHJpZXNbaV1dO1xuICAgICAgICAgICAgICAgICAgICBlbnRyaWVzW2ldID0gTnVtYmVyKHV1aWRJbmRleCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYGNvbXByZXNzIGNvbmZpZyBvZiBidW5kbGUgJHt0aGlzLm5hbWV9IHN1Y2Nlc3NgKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmlbTnkIYgSlNPTiDliIbnu4Tku6Xlj4rotYTmupDot6/lvoTmlbDmja7liLAgY29uZmlnIOWGhVxuICAgICAqL1xuICAgIGFzeW5jIGdlblBhY2tlZEFzc2V0c0NvbmZpZygpIHtcbiAgICAgICAgLy8g6YeN5paw6K6h566X5LiA5qyh77yM5Lit6Ze06L+H56iL5Y+v6IO95Lya5paw5aKe5pWw5o2uXG4gICAgICAgIHRoaXMuY29uZmlnLnV1aWRzID0gdGhpcy5hc3NldHMuc29ydCgpO1xuICAgICAgICBjb25zdCByZWRpcmVjdDogKHN0cmluZyB8IG51bWJlcilbXSA9IHRoaXMuY29uZmlnLnJlZGlyZWN0ID0gW107XG4gICAgICAgIGNvbnN0IHV1aWRzID0gT2JqZWN0LmtleXModGhpcy5yZWRpcmVjdCkuc29ydCgpO1xuICAgICAgICBmb3IgKGNvbnN0IHV1aWQgb2YgdXVpZHMpIHtcbiAgICAgICAgICAgIHJlZGlyZWN0LnB1c2godXVpZCwgU3RyaW5nKHRoaXMuY29uZmlnLmRlcHMuaW5kZXhPZih0aGlzLnJlZGlyZWN0W3V1aWRdKSkpO1xuICAgICAgICB9XG4gICAgICAgIE9iamVjdC5rZXlzKHRoaXMuY29uZmlnLmV4dGVuc2lvbk1hcCkuZm9yRWFjaCgoa2V5KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmNvbmZpZy5leHRlbnNpb25NYXBba2V5XS5zb3J0KCk7XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBncm91cCDph4znmoTmlbDmja7ovazmjaLmiJAgcGFja2VkQXNzZXRzIOaVsOaNrlxuICAgICAgICBjb25zdCB1c2VkVXVpZHM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGZvciAoY29uc3QgZ3JvdXAgb2YgdGhpcy5ncm91cHMpIHtcbiAgICAgICAgICAgIGlmICghZ3JvdXAubmFtZSkgeyBjb250aW51ZTsgfVxuICAgICAgICAgICAgaWYgKGdyb3VwLnV1aWRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8g6L+Z6YeM55qEIHV1aWRzIOS4jeiDveaOkuW6j++8jOWcqCBqc29uIOWIhue7hOeUn+aIkOmYtuauteWwsemcgOimgeehruWumu+8jGdyb3VwLnV1aWRzIOmcgOimgeeUqOWBmuaVsOaNruafpeivou+8jGNvbmZpZy5wYWNrcyDlkI7nu63kvJrljovnvKnvvIzpnIDopoHmt7Hmi7fotJ1cbiAgICAgICAgICAgIHRoaXMuY29uZmlnLnBhY2tzW2dyb3VwLm5hbWUhXSA9IEpTT04ucGFyc2UoSlNPTi5zdHJpbmdpZnkoZ3JvdXAudXVpZHMpKTtcbiAgICAgICAgICAgIGdyb3VwLnV1aWRzLmZvckVhY2goKHV1aWQ6IHN0cmluZykgPT4ge1xuICAgICAgICAgICAgICAgIHVzZWRVdWlkcy5wdXNoKHV1aWQpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgLy8g6ZyA6KaB5Zyo5q+U6L6D5pma5pyf55qE5pe25YCZ6L+b6KGM77yM5Zug5Li65pyJ5Lqb5Zu+6ZuG55u45YWz6LWE5rqQ5Y+v6IO95Zug5Li65LiN5ZCM55qE6YWN572u6YCJ6aG56L+H5ruk56e75Ye6IEJ1bmRsZVxuICAgICAgICBhd2FpdCB0aGlzLmluaXRBc3NldFBhdGhzKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5oyH5a6a55qEIHV1aWQg6LWE5rqQ5piv5ZCm5YyF5ZCr5Zyo5p6E5bu66LWE5rqQ5LitXG4gICAgICogQHBhcmFtIGRlZXAg5piv5ZCm5rex5bqm5p+l5om+77yM5oyH5a6aIHV1aWQg55qE5YWz6IGU6LWE5rqQ5a2Y5Zyo5Y2z6KeG5Li65a2Y5ZyoIEJ1bmRsZSDljIXlkKvor6XotYTmupDvvIzkvovlpoLmnKrnlJ/miJDlm77pm4bluo/liJfljJbotYTmupDkvYbmmK/lkIjlm74gSW1hZ2Ug5a2Y5Zyo55qE5oOF5Ya1XG4gICAgICovXG4gICAgcHVibGljIGNvbnRhaW5zQXNzZXQodXVpZDogc3RyaW5nLCBkZWVwID0gZmFsc2UpOiBib29sZWFuIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX3NjcmlwdHMuaGFzKHV1aWQpXG4gICAgICAgICAgICB8fCB0aGlzLl9hc3NldHMuaGFzKHV1aWQpXG4gICAgICAgICAgICB8fCAhIXRoaXMuX3NjZW5lc1t1dWlkXVxuICAgICAgICAgICAgfHwgKGRlZXAgPyAhISh0aGlzLmF0bGFzUmVzLmF0bGFzVG9JbWFnZXNbdXVpZF0gJiYgdGhpcy5hdGxhc1Jlcy5hdGxhc1RvSW1hZ2VzW3V1aWRdLmxlbmd0aCkgOiBmYWxzZSk7XG4gICAgfVxuXG59Il19