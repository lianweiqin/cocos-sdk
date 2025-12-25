"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssetsApi = void 0;
const schema_1 = require("./schema");
const zod_1 = require("zod");
const decorator_js_1 = require("../decorator/decorator.js");
const schema_base_1 = require("../base/schema-base");
const assets_1 = require("../../core/assets");
class AssetsApi {
    /**
     * 删除资源
     */
    async deleteAsset(dbPath) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: { dbPath },
        };
        try {
            await assets_1.assetManager.removeAsset(dbPath);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('remove asset fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 刷新资源目录
     */
    async refresh(dir) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            await assets_1.assetManager.refreshAsset(dir);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('refresh dir fail:', e);
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源信息
     */
    async queryAssetInfo(urlOrUUIDOrPath, dataKeys) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.queryAssetInfo(urlOrUUIDOrPath, dataKeys);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset info fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源元数据
     */
    async queryAssetMeta(urlOrUUIDOrPath) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.queryAssetMeta(urlOrUUIDOrPath);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset meta fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询可创建资源映射表
     */
    async queryCreateMap() {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = await assets_1.assetManager.getCreateMap();
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query create map fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 批量查询资源信息
     */
    async queryAssetInfos(options) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = await assets_1.assetManager.queryAssetInfos(options);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset infos fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询所有资源数据库信息
     */
    // @tool('assets-query-asset-db-infos')
    async queryAssetDBInfos() {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = Object.values(assets_1.assetDBManager.assetDBInfo);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset db infos fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 按类型创建资源
     */
    async createAssetByType(ccType, dirOrUrl, baseName, options) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.createAssetByType(ccType, dirOrUrl, baseName, options);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error(e);
            ret.reason = e instanceof Error ? e.message + e.stack : String(e);
        }
        return ret;
    }
    async createAsset(options) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.createAsset(options);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error(e);
            ret.reason = e instanceof Error ? e.message + e.stack : String(e);
        }
        return ret;
    }
    /**
     * 导入资源
     */
    async importAsset(source, target, options) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = await assets_1.assetManager.importAsset(source, target, options);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('import asset fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 重新导入资源
     */
    async reimportAsset(pathOrUrlOrUUID) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            const assetInfo = await assets_1.assetManager.reimportAsset(pathOrUrlOrUUID);
            ret.data = assetInfo;
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error(e);
            ret.reason = e instanceof Error ? e.message + e.stack : String(e);
        }
        return ret;
    }
    /**
     * 保存资源
     */
    async saveAsset(pathOrUrlOrUUID, data) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.saveAsset(pathOrUrlOrUUID, data);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('save asset fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源 UUID
     */
    async queryUUID(urlOrPath) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = assets_1.assetManager.queryUUID(urlOrPath);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query UUID fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源路径
     */
    async queryPath(urlOrUuid) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = assets_1.assetManager.queryPath(urlOrUuid);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query path fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源 URL
     */
    async queryUrl(uuidOrPath) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = assets_1.assetManager.queryUrl(uuidOrPath);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query URL fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源依赖
     */
    // @tool('assets-query-asset-dependencies')
    async queryAssetDependencies(uuidOrUrl, type = 'asset') {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = await assets_1.assetManager.queryAssetDependencies(uuidOrUrl, type);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset dependencies fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源使用者
     */
    // @tool('assets-query-asset-users')
    async queryAssetUsers(uuidOrUrl, type = 'asset') {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = await assets_1.assetManager.queryAssetUsers(uuidOrUrl, type);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset users fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询排序后的插件脚本
     */
    // @tool('assets-query-sorted-plugins')
    async querySortedPlugins(filterOptions = {}) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: [],
        };
        try {
            ret.data = assets_1.assetManager.querySortedPlugins(filterOptions);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query sorted plugins fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 重命名资源
     */
    async renameAsset(source, target, options = {}) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.renameAsset(source, target, options);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('rename asset fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 移动资源
     */
    async moveAsset(source, target, options = {}) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.moveAsset(source, target, options);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('move asset fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 更新默认用户数据
     */
    async updateDefaultUserData(handler, path, value) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            await assets_1.assetManager.updateDefaultUserData(handler, path, value);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('update default user data fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源用户数据配置
     */
    async queryAssetUserDataConfig(urlOrUuidOrPath) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            const asset = assets_1.assetManager.queryAsset(urlOrUuidOrPath);
            if (asset) {
                ret.data = await assets_1.assetManager.queryAssetUserDataConfig(asset);
            }
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset user data config fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 更新资源用户数据
     */
    async updateAssetUserData(urlOrUuidOrPath, path, value) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: null,
        };
        try {
            ret.data = await assets_1.assetManager.updateUserData(urlOrUuidOrPath, path, value);
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('update asset user data fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    /**
     * 查询资源配置映射表
     */
    // @tool('assets-query-asset-config-map')
    async queryAssetConfigMap() {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: {},
        };
        try {
            ret.data = await assets_1.assetManager.queryAssetConfigMap();
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('query asset config map fail:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
}
exports.AssetsApi = AssetsApi;
__decorate([
    (0, decorator_js_1.tool)('assets-delete-asset'),
    (0, decorator_js_1.title)('删除项目资源'),
    (0, decorator_js_1.description)('从 Cocos Creator 项目中删除指定的资源文件。支持删除单个文件或整个目录。删除的资源会从资源数据库中移除，同时删除对应的 .meta 文件。删除操作不可逆，请谨慎使用。'),
    (0, decorator_js_1.result)(schema_1.SchemaDbDirResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaDirOrDbPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "deleteAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-refresh'),
    (0, decorator_js_1.title)('刷新资源目录'),
    (0, decorator_js_1.description)('刷新 Cocos Creator 项目中的指定资源目录，重新扫描目录下的所有资源文件，更新资源数据库索引。当外部修改了资源文件或添加了新文件时，需要调用此方法同步资源状态。'),
    (0, decorator_js_1.result)(schema_1.SchemaRefreshDirResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaDirOrDbPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "refresh", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-asset-info'),
    (0, decorator_js_1.title)('查询资源详细信息'),
    (0, decorator_js_1.description)('根据资源的 URL、UUID 或文件路径查询资源的详细信息。可以通过 dataKeys 参数指定需要查询的字段，以优化性能。返回的信息包括资源名称、类型、路径、UUID、导入状态等。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetInfoResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaDataKeys)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetInfo", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-asset-meta'),
    (0, decorator_js_1.title)('查询资源元数据'),
    (0, decorator_js_1.description)('根据资源的 URL、UUID 或文件路径查询资源的 .meta 文件内容。元数据包含资源的导入配置、用户自定义数据、版本信息等。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetMetaResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetMeta", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-create-map'),
    (0, decorator_js_1.title)('查询可创建资源映射表'),
    (0, decorator_js_1.description)('获取所有支持创建的资源类型映射表。返回的映射表包含资源处理器名称、对应的引擎类型、创建菜单信息等，用于了解系统支持创建哪些类型的资源。'),
    (0, decorator_js_1.result)(schema_1.SchemaCreateMapResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryCreateMap", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-asset-infos'),
    (0, decorator_js_1.title)('批量查询资源信息'),
    (0, decorator_js_1.description)('根据查询条件批量获取资源信息。支持按资源类型、导入器、路径模式、扩展名、userData 等条件筛选。可用于资源列表展示、批量处理等场景。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetInfosResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaQueryAssetsOption)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetInfos", null);
__decorate([
    (0, decorator_js_1.title)('查询所有资源数据库信息'),
    (0, decorator_js_1.description)('获取项目中所有资源数据库的信息，包括内置数据库（internal）、资源数据库（assets）等。返回数据库的配置、路径、选项等信息。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetDBInfosResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetDBInfos", null);
__decorate([
    (0, decorator_js_1.tool)('assets-create-asset-by-type'),
    (0, decorator_js_1.title)('按类型创建资源'),
    (0, decorator_js_1.description)('根据指定的资源处理器类型在目标路径创建新资源。支持创建动画、脚本、材质、场景、预制体等各类资源。可通过 options 参数自定义文件内容、模板名称或者控制是否覆盖、自动重命名，未指定文件内容时将使用对应类型的内置默认模板创建。'),
    (0, decorator_js_1.result)(schema_1.SchemaCreatedAssetResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaSupportCreateType)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaDirOrDbPath)),
    __param(2, (0, decorator_js_1.param)(schema_1.SchemaBaseName)),
    __param(3, (0, decorator_js_1.param)(schema_1.SchemaCreateAssetByTypeOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "createAssetByType", null);
__decorate([
    (0, decorator_js_1.tool)('assets-create-asset'),
    (0, decorator_js_1.title)('创建资源'),
    (0, decorator_js_1.description)('根据实际地址和文件内容创建资源'),
    (0, decorator_js_1.result)(schema_1.SchemaCreatedAssetResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaCreateAssetOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "createAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-import-asset'),
    (0, decorator_js_1.title)('导入外部资源'),
    (0, decorator_js_1.description)('将外部资源文件导入到项目中。从源路径复制文件到目标路径，并自动执行资源导入流程，生成 .meta 文件和库文件。适用于从外部引入图片、音频、模型等资源。'),
    (0, decorator_js_1.result)(schema_1.SchemaImportedAssetResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaSourcePath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaTargetPath)),
    __param(2, (0, decorator_js_1.param)(schema_1.SchemaAssetOperationOption)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "importAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-reimport-asset'),
    (0, decorator_js_1.title)('重新导入资源'),
    (0, decorator_js_1.description)('强制重新导入指定资源。当资源文件或导入配置发生变化时，调用此方法重新执行导入流程，更新库文件和资源信息。常用于资源修复或配置更新后的刷新。'),
    (0, decorator_js_1.result)(schema_1.SchemaReimportResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "reimportAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-save-asset'),
    (0, decorator_js_1.title)('保存资源数据'),
    (0, decorator_js_1.description)('保存资源文件的内容。用于修改文本类资源（如脚本、配置文件、场景等）的内容并写入磁盘。支持字符串和 Buffer 两种数据格式。'),
    (0, decorator_js_1.result)(schema_1.SchemaSaveAssetResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaAssetData)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "saveAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-uuid'),
    (0, decorator_js_1.title)('查询资源 UUID'),
    (0, decorator_js_1.description)('根据资源的 URL 或文件路径查询资源的唯一标识符 UUID。支持 db:// 协议路径和文件系统路径。'),
    (0, decorator_js_1.result)(schema_1.SchemaUUIDResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryUUID", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-path'),
    (0, decorator_js_1.title)('查询资源文件路径'),
    (0, decorator_js_1.description)('根据资源的 URL 或 UUID 查询资源在文件系统中的实际路径。返回绝对路径字符串。'),
    (0, decorator_js_1.result)(schema_1.SchemaPathResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryPath", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-url'),
    (0, decorator_js_1.title)('查询资源 URL'),
    (0, decorator_js_1.description)('根据资源的文件路径或 UUID 查询资源在数据库中的 URL 地址。返回 db:// 协议格式的 URL。'),
    (0, decorator_js_1.result)(schema_1.SchemaUrlResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryUrl", null);
__decorate([
    (0, decorator_js_1.title)('查询资源依赖'),
    (0, decorator_js_1.description)('查询指定资源所依赖的其他资源列表。支持查询普通资源依赖、脚本依赖或全部依赖。'),
    (0, decorator_js_1.result)(zod_1.z.array(zod_1.z.string()).describe('依赖资源的 UUID 列表')),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaQueryAssetType)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetDependencies", null);
__decorate([
    (0, decorator_js_1.title)('查询资源使用者'),
    (0, decorator_js_1.description)('查询使用指定资源的其他资源列表。支持查询普通资源使用者、脚本使用者或全部使用者。'),
    (0, decorator_js_1.result)(zod_1.z.array(zod_1.z.string()).describe('使用该资源的资源 UUID 列表')),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaQueryAssetType)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetUsers", null);
__decorate([
    (0, decorator_js_1.title)('查询排序后的插件脚本'),
    (0, decorator_js_1.description)('查询项目中所有插件脚本的排序列表。支持按平台筛选插件脚本。'),
    (0, decorator_js_1.result)(zod_1.z.array(schema_1.SchemaPluginScriptInfo).describe('插件脚本信息列表')),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaFilterPluginOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "querySortedPlugins", null);
__decorate([
    (0, decorator_js_1.tool)('assets-rename-asset'),
    (0, decorator_js_1.title)('重命名资源'),
    (0, decorator_js_1.description)('重命名指定的资源文件。支持重命名文件和文件夹，可选择是否覆盖或自动重命名。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetInfoResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(2, (0, decorator_js_1.param)(schema_1.SchemaAssetRenameOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "renameAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-move-asset'),
    (0, decorator_js_1.title)('移动资源'),
    (0, decorator_js_1.description)('将资源从源位置移动到目标位置。支持移动文件和文件夹，可选择是否覆盖或自动重命名。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetInfoResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(2, (0, decorator_js_1.param)(schema_1.SchemaAssetMoveOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "moveAsset", null);
__decorate([
    (0, decorator_js_1.tool)('assets-update-default-user-data'),
    (0, decorator_js_1.title)('更新默认用户数据'),
    (0, decorator_js_1.description)('更新指定资源处理器的默认用户数据配置。用于修改资源的默认导入设置。'),
    (0, decorator_js_1.result)(zod_1.z.null().describe('更新操作结果（无返回值）')),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUserDataHandler)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaUpdateAssetUserDataPath)),
    __param(2, (0, decorator_js_1.param)(schema_1.SchemaUpdateAssetUserDataValue)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "updateDefaultUserData", null);
__decorate([
    (0, decorator_js_1.tool)('assets-query-asset-user-data-config'),
    (0, decorator_js_1.title)('查询资源用户数据配置'),
    (0, decorator_js_1.description)('查询指定资源的用户数据配置信息。返回资源的导入配置和用户自定义数据。'),
    (0, decorator_js_1.result)(zod_1.z.any().nullable().describe('资源用户数据配置对象')),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetUserDataConfig", null);
__decorate([
    (0, decorator_js_1.tool)('assets-update-asset-user-data'),
    (0, decorator_js_1.title)('更新资源用户数据'),
    (0, decorator_js_1.description)('更新指定资源的用户数据配置。通过路径和值来精确更新资源的用户数据，支持嵌套路径访问。'),
    (0, decorator_js_1.result)(schema_1.SchemaUpdateAssetUserDataResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaUrlOrUUIDOrPath)),
    __param(1, (0, decorator_js_1.param)(schema_1.SchemaUpdateAssetUserDataPath)),
    __param(2, (0, decorator_js_1.param)(schema_1.SchemaUpdateAssetUserDataValue)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "updateAssetUserData", null);
__decorate([
    (0, decorator_js_1.title)('查询资源配置映射表'),
    (0, decorator_js_1.description)('查询各个资源处理器的基本配置映射表。返回包含资源显示名称、描述、文档URL、用户数据配置、图标信息等配置信息的映射表。'),
    (0, decorator_js_1.result)(schema_1.SchemaAssetConfigMapResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AssetsApi.prototype, "queryAssetConfigMap", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXNzZXRzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vc3JjL2FwaS9hc3NldHMvYXNzZXRzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHFDQXVFa0I7QUFDbEIsNkJBQXdCO0FBQ3hCLDREQUFvRjtBQUNwRixxREFBc0Y7QUFDdEYsOENBQWlFO0FBR2pFLE1BQWEsU0FBUztJQUVsQjs7T0FFRztJQUtHLEFBQU4sS0FBSyxDQUFDLFdBQVcsQ0FBMkIsTUFBb0I7UUFDNUQsTUFBTSxJQUFJLEdBQW1CLDJCQUFhLENBQUMsT0FBTyxDQUFDO1FBQ25ELE1BQU0sR0FBRyxHQUFtQztZQUN4QyxJQUFJLEVBQUUsSUFBSTtZQUNWLElBQUksRUFBRSxFQUFFLE1BQU0sRUFBRTtTQUNuQixDQUFDO1FBRUYsSUFBSSxDQUFDO1lBQ0QsTUFBTSxxQkFBWSxDQUFDLFdBQVcsQ0FBQyxNQUFNLENBQUMsQ0FBQztRQUMzQyxDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULEdBQUcsQ0FBQyxJQUFJLEdBQUcsMkJBQWEsQ0FBQyxJQUFJLENBQUM7WUFDOUIsT0FBTyxDQUFDLEtBQUssQ0FBQyxvQkFBb0IsRUFBRSxDQUFDLFlBQVksS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUNoRixHQUFHLENBQUMsTUFBTSxHQUFHLENBQUMsWUFBWSxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsQ0FBQztRQUM1RCxDQUFDO1FBRUQsT0FBTyxHQUFHLENBQUM7SUFDZixDQUFDO0lBRUQ7O09BRUc7SUFLRyxBQUFOLEtBQUssQ0FBQyxPQUFPLENBQTJCLEdBQWlCO1FBQ3JELE1BQU0sSUFBSSxHQUFtQiwyQkFBYSxDQUFDLE9BQU8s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LElBQUEscUJBQU0sRUFBQyxPQUFDLENBQUMsR0FBRyxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsUUFBUSxDQUFDLFlBQVksQ0FBQyxDQUFDO0lBRTdDLFdBQUEsSUFBQSxvQkFBSyxFQUFDLDhCQUFxQixDQUFDLENBQUE7Ozs7eURBb0JoQztBQVNLO0lBSkwsSUFBQSxtQkFBSSxFQUFDLCtCQUErQixDQUFDO0lBQ3JDLElBQUEsb0JBQUssRUFBQyxVQUFVLENBQUM7SUFDakIsSUFBQSwwQkFBVyxFQUFDLDRDQUE0QyxDQUFDO0lBQ3pELElBQUEscUJBQU0sRUFBQyx3Q0FBK0IsQ0FBQztJQUVuQyxXQUFBLElBQUEsb0JBQUssRUFBQyw4QkFBcUIsQ0FBQyxDQUFBO0lBQzVCLFdBQUEsSUFBQSxvQkFBSyxFQUFDLHNDQUE2QixDQUFDLENBQUE7SUFDcEMsV0FBQSxJQUFBLG9CQUFLLEVBQUMsdUNBQThCLENBQUMsQ0FBQTs7OztvREFpQnpDO0FBU0s7SUFITCxJQUFBLG9CQUFLLEVBQUMsV0FBVyxDQUFDO0lBQ2xCLElBQUEsMEJBQVcsRUFBQyw2REFBNkQsQ0FBQztJQUMxRSxJQUFBLHFCQUFNLEVBQUMsbUNBQTBCLENBQUM7Ozs7b0RBaUJsQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7XG4gICAgU2NoZW1hRGJEaXJSZXN1bHQsXG4gICAgU2NoZW1hRGlyT3JEYlBhdGgsXG4gICAgVERiRGlyUmVzdWx0LFxuICAgIFREaXJPckRiUGF0aCxcbiAgICBTY2hlbWFVcmxPclVVSURPclBhdGgsXG4gICAgU2NoZW1hRGF0YUtleXMsXG4gICAgU2NoZW1hUXVlcnlBc3NldHNPcHRpb24sXG4gICAgU2NoZW1hU3VwcG9ydENyZWF0ZVR5cGUsXG4gICAgU2NoZW1hVGFyZ2V0UGF0aCxcbiAgICBTY2hlbWFBc3NldE9wZXJhdGlvbk9wdGlvbixcbiAgICBTY2hlbWFTb3VyY2VQYXRoLFxuICAgIFNjaGVtYUFzc2V0RGF0YSxcbiAgICBUVXJsT3JVVUlET3JQYXRoLFxuICAgIFREYXRhS2V5cyxcbiAgICBUUXVlcnlBc3NldHNPcHRpb24sXG4gICAgVFN1cHBvcnRDcmVhdGVUeXBlLFxuICAgIFRBc3NldE9wZXJhdGlvbk9wdGlvbixcbiAgICBUQXNzZXREYXRhLFxuICAgIFNjaGVtYUFzc2V0SW5mb1Jlc3VsdCxcbiAgICBTY2hlbWFBc3NldE1ldGFSZXN1bHQsXG4gICAgU2NoZW1hQ3JlYXRlTWFwUmVzdWx0LFxuICAgIFNjaGVtYUFzc2V0SW5mb3NSZXN1bHQsXG4gICAgU2NoZW1hQXNzZXREQkluZm9zUmVzdWx0LFxuICAgIFNjaGVtYUNyZWF0ZWRBc3NldFJlc3VsdCxcbiAgICBTY2hlbWFJbXBvcnRlZEFzc2V0UmVzdWx0LFxuICAgIFNjaGVtYVJlaW1wb3J0UmVzdWx0LFxuICAgIFNjaGVtYVNhdmVBc3NldFJlc3VsdCxcbiAgICBUQXNzZXRJbmZvUmVzdWx0LFxuICAgIFRBc3NldE1ldGFSZXN1bHQsXG4gICAgVENyZWF0ZU1hcFJlc3VsdCxcbiAgICBUQXNzZXRJbmZvc1Jlc3VsdCxcbiAgICBUQXNzZXREQkluZm9zUmVzdWx0LFxuICAgIFRDcmVhdGVkQXNzZXRSZXN1bHQsXG4gICAgVEltcG9ydGVkQXNzZXRSZXN1bHQsXG4gICAgVFJlaW1wb3J0UmVzdWx0LFxuICAgIFRTYXZlQXNzZXRSZXN1bHQsXG4gICAgVFJlZnJlc2hEaXJSZXN1bHQsXG4gICAgU2NoZW1hQmFzZU5hbWUsXG4gICAgVEJhc2VOYW1lLFxuICAgIFNjaGVtYVJlZnJlc2hEaXJSZXN1bHQsXG4gICAgU2NoZW1hQ3JlYXRlQXNzZXRCeVR5cGVPcHRpb25zLFxuICAgIFRDcmVhdGVBc3NldEJ5VHlwZU9wdGlvbnMsXG4gICAgU2NoZW1hQ3JlYXRlQXNzZXRPcHRpb25zLFxuICAgIFRDcmVhdGVBc3NldE9wdGlvbnMsXG4gICAgU2NoZW1hVVVJRFJlc3VsdCxcbiAgICBTY2hlbWFQYXRoUmVzdWx0LFxuICAgIFNjaGVtYVVybFJlc3VsdCxcbiAgICBUVVVJRFJlc3VsdCxcbiAgICBUUGF0aFJlc3VsdCxcbiAgICBUVXJsUmVzdWx0LFxuICAgIFNjaGVtYVF1ZXJ5QXNzZXRUeXBlLFxuICAgIFNjaGVtYUZpbHRlclBsdWdpbk9wdGlvbnMsXG4gICAgU2NoZW1hUGx1Z2luU2NyaXB0SW5mbyxcbiAgICBTY2hlbWFBc3NldE1vdmVPcHRpb25zLFxuICAgIFNjaGVtYUFzc2V0UmVuYW1lT3B0aW9ucyxcbiAgICBTY2hlbWFVc2VyRGF0YUhhbmRsZXIsXG4gICAgVFF1ZXJ5QXNzZXRUeXBlLFxuICAgIFRGaWx0ZXJQbHVnaW5PcHRpb25zLFxuICAgIFRQbHVnaW5TY3JpcHRJbmZvLFxuICAgIFRBc3NldE1vdmVPcHRpb25zLFxuICAgIFRBc3NldFJlbmFtZU9wdGlvbnMsXG4gICAgVFVzZXJEYXRhSGFuZGxlcixcbiAgICBTY2hlbWFVcGRhdGVBc3NldFVzZXJEYXRhUGF0aCxcbiAgICBTY2hlbWFVcGRhdGVBc3NldFVzZXJEYXRhVmFsdWUsXG4gICAgU2NoZW1hVXBkYXRlQXNzZXRVc2VyRGF0YVJlc3VsdCxcbiAgICBUVXBkYXRlQXNzZXRVc2VyRGF0YVBhdGgsXG4gICAgVFVwZGF0ZUFzc2V0VXNlckRhdGFWYWx1ZSxcbiAgICBUVXBkYXRlQXNzZXRVc2VyRGF0YVJlc3VsdCxcbiAgICBTY2hlbWFBc3NldENvbmZpZ01hcFJlc3VsdCxcbiAgICBUQXNzZXRDb25maWdNYXBSZXN1bHRcbn0gZnJvbSAnLi9zY2hlbWEnO1xuaW1wb3J0IHsgeiB9IGZyb20gJ3pvZCc7XG5pbXBvcnQgeyBkZXNjcmlwdGlvbiwgcGFyYW0sIHJlc3VsdCwgdGl0bGUsIHRvb2wgfSBmcm9tICcuLi9kZWNvcmF0b3IvZGVjb3JhdG9yLmpzJztcbmltcG9ydCB7IENPTU1PTl9TVEFUVVMsIENvbW1vblJlc3VsdFR5cGUsIEh0dHBTdGF0dXNDb2RlIH0gZnJvbSAnLi4vYmFzZS9zY2hlbWEtYmFzZSc7XG5pbXBvcnQgeyBhc3NldERCTWFuYWdlciwgYXNzZXRNYW5hZ2VyIH0gZnJvbSAnLi4vLi4vY29yZS9hc3NldHMnO1xuaW1wb3J0IHsgSUFzc2V0SW5mbyB9IGZyb20gJy4uLy4uL2NvcmUvYXNzZXRzL0B0eXBlcy9wdWJsaWMnO1xuXG5leHBvcnQgY2xhc3MgQXNzZXRzQXBpIHtcblxuICAgIC8qKlxuICAgICAqIOWIoOmZpOi1hOa6kFxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtZGVsZXRlLWFzc2V0JylcbiAgICBAdGl0bGUoJ+WIoOmZpOmhueebrui1hOa6kCcpXG4gICAgQGRlc2NyaXB0aW9uKCfku44gQ29jb3MgQ3JlYXRvciDpobnnm67kuK3liKDpmaTmjIflrprnmoTotYTmupDmlofku7bjgILmlK/mjIHliKDpmaTljZXkuKrmlofku7bmiJbmlbTkuKrnm67lvZXjgILliKDpmaTnmoTotYTmupDkvJrku47otYTmupDmlbDmja7lupPkuK3np7vpmaTvvIzlkIzml7bliKDpmaTlr7nlupTnmoQgLm1ldGEg5paH5Lu244CC5Yig6Zmk5pON5L2c5LiN5Y+v6YCG77yM6K+36LCo5oWO5L2/55So44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYURiRGlyUmVzdWx0KVxuICAgIGFzeW5jIGRlbGV0ZUFzc2V0KEBwYXJhbShTY2hlbWFEaXJPckRiUGF0aCkgZGJQYXRoOiBURGlyT3JEYlBhdGgpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VERiRGlyUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFREYkRpclJlc3VsdD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogeyBkYlBhdGggfSxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgYXNzZXRNYW5hZ2VyLnJlbW92ZUFzc2V0KGRiUGF0aCk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcigncmVtb3ZlIGFzc2V0IGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWIt+aWsOi1hOa6kOebruW9lVxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcmVmcmVzaCcpXG4gICAgQHRpdGxlKCfliLfmlrDotYTmupDnm67lvZUnKVxuICAgIEBkZXNjcmlwdGlvbign5Yi35pawIENvY29zIENyZWF0b3Ig6aG555uu5Lit55qE5oyH5a6a6LWE5rqQ55uu5b2V77yM6YeN5paw5omr5o+P55uu5b2V5LiL55qE5omA5pyJ6LWE5rqQ5paH5Lu277yM5pu05paw6LWE5rqQ5pWw5o2u5bqT57Si5byV44CC5b2T5aSW6YOo5L+u5pS55LqG6LWE5rqQ5paH5Lu25oiW5re75Yqg5LqG5paw5paH5Lu25pe277yM6ZyA6KaB6LCD55So5q2k5pa55rOV5ZCM5q2l6LWE5rqQ54q25oCB44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYVJlZnJlc2hEaXJSZXN1bHQpXG4gICAgYXN5bmMgcmVmcmVzaChAcGFyYW0oU2NoZW1hRGlyT3JEYlBhdGgpIGRpcjogVERpck9yRGJQYXRoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRSZWZyZXNoRGlyUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRSZWZyZXNoRGlyUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBhd2FpdCBhc3NldE1hbmFnZXIucmVmcmVzaEFzc2V0KGRpcik7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcigncmVmcmVzaCBkaXIgZmFpbDonLCBlKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivoui1hOa6kOS/oeaBr1xuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcXVlcnktYXNzZXQtaW5mbycpXG4gICAgQHRpdGxlKCfmn6Xor6LotYTmupDor6bnu4bkv6Hmga8nKVxuICAgIEBkZXNjcmlwdGlvbign5qC55o2u6LWE5rqQ55qEIFVSTOOAgVVVSUQg5oiW5paH5Lu26Lev5b6E5p+l6K+i6LWE5rqQ55qE6K+m57uG5L+h5oGv44CC5Y+v5Lul6YCa6L+HIGRhdGFLZXlzIOWPguaVsOaMh+WumumcgOimgeafpeivoueahOWtl+aute+8jOS7peS8mOWMluaAp+iDveOAgui/lOWbnueahOS/oeaBr+WMheaLrOi1hOa6kOWQjeensOOAgeexu+Wei+OAgei3r+W+hOOAgVVVSUTjgIHlr7zlhaXnirbmgIHnrYnjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hQXNzZXRJbmZvUmVzdWx0KVxuICAgIGFzeW5jIHF1ZXJ5QXNzZXRJbmZvKFxuICAgICAgICBAcGFyYW0oU2NoZW1hVXJsT3JVVUlET3JQYXRoKSB1cmxPclVVSURPclBhdGg6IFRVcmxPclVVSURPclBhdGgsXG4gICAgICAgIEBwYXJhbShTY2hlbWFEYXRhS2V5cykgZGF0YUtleXM/OiBURGF0YUtleXNcbiAgICApOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VEFzc2V0SW5mb1Jlc3VsdD4+IHtcbiAgICAgICAgY29uc3QgY29kZTogSHR0cFN0YXR1c0NvZGUgPSBDT01NT05fU1RBVFVTLlNVQ0NFU1M7XG4gICAgICAgIGNvbnN0IHJldDogQ29tbW9uUmVzdWx0VHlwZTxUQXNzZXRJbmZvUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGF3YWl0IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0SW5mbyh1cmxPclVVSURPclBhdGgsIGRhdGFLZXlzIGFzIChrZXlvZiBJQXNzZXRJbmZvKVtdIHwgdW5kZWZpbmVkKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCBpbmZvIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivoui1hOa6kOWFg+aVsOaNrlxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcXVlcnktYXNzZXQtbWV0YScpXG4gICAgQHRpdGxlKCfmn6Xor6LotYTmupDlhYPmlbDmja4nKVxuICAgIEBkZXNjcmlwdGlvbign5qC55o2u6LWE5rqQ55qEIFVSTOOAgVVVSUQg5oiW5paH5Lu26Lev5b6E5p+l6K+i6LWE5rqQ55qEIC5tZXRhIOaWh+S7tuWGheWuueOAguWFg+aVsOaNruWMheWQq+i1hOa6kOeahOWvvOWFpemFjee9ruOAgeeUqOaIt+iHquWumuS5ieaVsOaNruOAgeeJiOacrOS/oeaBr+etieOAgicpXG4gICAgQHJlc3VsdChTY2hlbWFBc3NldE1ldGFSZXN1bHQpXG4gICAgYXN5bmMgcXVlcnlBc3NldE1ldGEoQHBhcmFtKFNjaGVtYVVybE9yVVVJRE9yUGF0aCkgdXJsT3JVVUlET3JQYXRoOiBUVXJsT3JVVUlET3JQYXRoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRBc3NldE1ldGFSZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VEFzc2V0TWV0YVJlc3VsdD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogbnVsbCxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBhd2FpdCBhc3NldE1hbmFnZXIucXVlcnlBc3NldE1ldGEodXJsT3JVVUlET3JQYXRoKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCBtZXRhIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivouWPr+WIm+W7uui1hOa6kOaYoOWwhOihqFxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcXVlcnktY3JlYXRlLW1hcCcpXG4gICAgQHRpdGxlKCfmn6Xor6Llj6/liJvlu7rotYTmupDmmKDlsITooagnKVxuICAgIEBkZXNjcmlwdGlvbign6I635Y+W5omA5pyJ5pSv5oyB5Yib5bu655qE6LWE5rqQ57G75Z6L5pig5bCE6KGo44CC6L+U5Zue55qE5pig5bCE6KGo5YyF5ZCr6LWE5rqQ5aSE55CG5Zmo5ZCN56ew44CB5a+55bqU55qE5byV5pOO57G75Z6L44CB5Yib5bu66I+c5Y2V5L+h5oGv562J77yM55So5LqO5LqG6Kej57O757uf5pSv5oyB5Yib5bu65ZOq5Lqb57G75Z6L55qE6LWE5rqQ44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYUNyZWF0ZU1hcFJlc3VsdClcbiAgICBhc3luYyBxdWVyeUNyZWF0ZU1hcCgpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VENyZWF0ZU1hcFJlc3VsdD4+IHtcbiAgICAgICAgY29uc3QgY29kZTogSHR0cFN0YXR1c0NvZGUgPSBDT01NT05fU1RBVFVTLlNVQ0NFU1M7XG4gICAgICAgIGNvbnN0IHJldDogQ29tbW9uUmVzdWx0VHlwZTxUQ3JlYXRlTWFwUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBbXSxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBhd2FpdCBhc3NldE1hbmFnZXIuZ2V0Q3JlYXRlTWFwKCk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcigncXVlcnkgY3JlYXRlIG1hcCBmYWlsOicsIGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKSk7XG4gICAgICAgICAgICByZXQucmVhc29uID0gZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJldDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmibnph4/mn6Xor6LotYTmupDkv6Hmga9cbiAgICAgKi9cbiAgICBAdG9vbCgnYXNzZXRzLXF1ZXJ5LWFzc2V0LWluZm9zJylcbiAgICBAdGl0bGUoJ+aJuemHj+afpeivoui1hOa6kOS/oeaBrycpXG4gICAgQGRlc2NyaXB0aW9uKCfmoLnmja7mn6Xor6LmnaHku7bmibnph4/ojrflj5botYTmupDkv6Hmga/jgILmlK/mjIHmjInotYTmupDnsbvlnovjgIHlr7zlhaXlmajjgIHot6/lvoTmqKHlvI/jgIHmianlsZXlkI3jgIF1c2VyRGF0YSDnrYnmnaHku7bnrZvpgInjgILlj6/nlKjkuo7otYTmupDliJfooajlsZXnpLrjgIHmibnph4/lpITnkIbnrYnlnLrmma/jgIInKVxuICAgIEByZXN1bHQoU2NoZW1hQXNzZXRJbmZvc1Jlc3VsdClcbiAgICBhc3luYyBxdWVyeUFzc2V0SW5mb3MoQHBhcmFtKFNjaGVtYVF1ZXJ5QXNzZXRzT3B0aW9uKSBvcHRpb25zPzogVFF1ZXJ5QXNzZXRzT3B0aW9uKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRBc3NldEluZm9zUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRBc3NldEluZm9zUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBbXSxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBhd2FpdCBhc3NldE1hbmFnZXIucXVlcnlBc3NldEluZm9zKG9wdGlvbnMpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXQuY29kZSA9IENPTU1PTl9TVEFUVVMuRkFJTDtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ3F1ZXJ5IGFzc2V0IGluZm9zIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivouaJgOaciei1hOa6kOaVsOaNruW6k+S/oeaBr1xuICAgICAqL1xuICAgIC8vIEB0b29sKCdhc3NldHMtcXVlcnktYXNzZXQtZGItaW5mb3MnKVxuICAgIEB0aXRsZSgn5p+l6K+i5omA5pyJ6LWE5rqQ5pWw5o2u5bqT5L+h5oGvJylcbiAgICBAZGVzY3JpcHRpb24oJ+iOt+WPlumhueebruS4reaJgOaciei1hOa6kOaVsOaNruW6k+eahOS/oeaBr++8jOWMheaLrOWGhee9ruaVsOaNruW6k++8iGludGVybmFs77yJ44CB6LWE5rqQ5pWw5o2u5bqT77yIYXNzZXRz77yJ562J44CC6L+U5Zue5pWw5o2u5bqT55qE6YWN572u44CB6Lev5b6E44CB6YCJ6aG5562J5L+h5oGv44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYUFzc2V0REJJbmZvc1Jlc3VsdClcbiAgICBhc3luYyBxdWVyeUFzc2V0REJJbmZvcygpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VEFzc2V0REJJbmZvc1Jlc3VsdD4+IHtcbiAgICAgICAgY29uc3QgY29kZTogSHR0cFN0YXR1c0NvZGUgPSBDT01NT05fU1RBVFVTLlNVQ0NFU1M7XG4gICAgICAgIGNvbnN0IHJldDogQ29tbW9uUmVzdWx0VHlwZTxUQXNzZXREQkluZm9zUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBbXSxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBPYmplY3QudmFsdWVzKGFzc2V0REJNYW5hZ2VyLmFzc2V0REJJbmZvKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCBkYiBpbmZvcyBmYWlsOicsIGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKSk7XG4gICAgICAgICAgICByZXQucmVhc29uID0gZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJldDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmjInnsbvlnovliJvlu7rotYTmupBcbiAgICAgKi9cbiAgICBAdG9vbCgnYXNzZXRzLWNyZWF0ZS1hc3NldC1ieS10eXBlJylcbiAgICBAdGl0bGUoJ+aMieexu+Wei+WIm+W7uui1hOa6kCcpXG4gICAgQGRlc2NyaXB0aW9uKCfmoLnmja7mjIflrprnmoTotYTmupDlpITnkIblmajnsbvlnovlnKjnm67moIfot6/lvoTliJvlu7rmlrDotYTmupDjgILmlK/mjIHliJvlu7rliqjnlLvjgIHohJrmnKzjgIHmnZDotKjjgIHlnLrmma/jgIHpooTliLbkvZPnrYnlkITnsbvotYTmupDjgILlj6/pgJrov4cgb3B0aW9ucyDlj4LmlbDoh6rlrprkuYnmlofku7blhoXlrrnjgIHmqKHmnb/lkI3np7DmiJbogIXmjqfliLbmmK/lkKbopobnm5bjgIHoh6rliqjph43lkb3lkI3vvIzmnKrmjIflrprmlofku7blhoXlrrnml7blsIbkvb/nlKjlr7nlupTnsbvlnovnmoTlhoXnva7pu5jorqTmqKHmnb/liJvlu7rjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hQ3JlYXRlZEFzc2V0UmVzdWx0KVxuICAgIGFzeW5jIGNyZWF0ZUFzc2V0QnlUeXBlKFxuICAgICAgICBAcGFyYW0oU2NoZW1hU3VwcG9ydENyZWF0ZVR5cGUpIGNjVHlwZTogVFN1cHBvcnRDcmVhdGVUeXBlLFxuICAgICAgICBAcGFyYW0oU2NoZW1hRGlyT3JEYlBhdGgpIGRpck9yVXJsOiBURGlyT3JEYlBhdGgsXG4gICAgICAgIEBwYXJhbShTY2hlbWFCYXNlTmFtZSkgYmFzZU5hbWU6IFRCYXNlTmFtZSxcbiAgICAgICAgQHBhcmFtKFNjaGVtYUNyZWF0ZUFzc2V0QnlUeXBlT3B0aW9ucykgb3B0aW9ucz86IFRDcmVhdGVBc3NldEJ5VHlwZU9wdGlvbnNcbiAgICApOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VENyZWF0ZWRBc3NldFJlc3VsdD4+IHtcbiAgICAgICAgY29uc3QgY29kZTogSHR0cFN0YXR1c0NvZGUgPSBDT01NT05fU1RBVFVTLlNVQ0NFU1M7XG4gICAgICAgIGNvbnN0IHJldDogQ29tbW9uUmVzdWx0VHlwZTxUQ3JlYXRlZEFzc2V0UmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGF3YWl0IGFzc2V0TWFuYWdlci5jcmVhdGVBc3NldEJ5VHlwZShjY1R5cGUsIGRpck9yVXJsLCBiYXNlTmFtZSwgb3B0aW9ucyk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgKyBlLnN0YWNrIDogU3RyaW5nKGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJldDtcbiAgICB9XG5cbiAgICBAdG9vbCgnYXNzZXRzLWNyZWF0ZS1hc3NldCcpXG4gICAgQHRpdGxlKCfliJvlu7rotYTmupAnKVxuICAgIEBkZXNjcmlwdGlvbign5qC55o2u5a6e6ZmF5Zyw5Z2A5ZKM5paH5Lu25YaF5a655Yib5bu66LWE5rqQJylcbiAgICBAcmVzdWx0KFNjaGVtYUNyZWF0ZWRBc3NldFJlc3VsdClcbiAgICBhc3luYyBjcmVhdGVBc3NldChcbiAgICAgICAgQHBhcmFtKFNjaGVtYUNyZWF0ZUFzc2V0T3B0aW9ucykgb3B0aW9uczogVENyZWF0ZUFzc2V0T3B0aW9uc1xuICAgICk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUQ3JlYXRlZEFzc2V0UmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRDcmVhdGVkQXNzZXRSZXN1bHQ+ID0ge1xuICAgICAgICAgICAgY29kZTogY29kZSxcbiAgICAgICAgICAgIGRhdGE6IG51bGwsXG4gICAgICAgIH07XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldC5kYXRhID0gYXdhaXQgYXNzZXRNYW5hZ2VyLmNyZWF0ZUFzc2V0KG9wdGlvbnMpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXQuY29kZSA9IENPTU1PTl9TVEFUVVMuRkFJTDtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZSk7XG4gICAgICAgICAgICByZXQucmVhc29uID0gZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlICsgZS5zdGFjayA6IFN0cmluZyhlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWvvOWFpei1hOa6kFxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtaW1wb3J0LWFzc2V0JylcbiAgICBAdGl0bGUoJ+WvvOWFpeWklumDqOi1hOa6kCcpXG4gICAgQGRlc2NyaXB0aW9uKCflsIblpJbpg6jotYTmupDmlofku7blr7zlhaXliLDpobnnm67kuK3jgILku47mupDot6/lvoTlpI3liLbmlofku7bliLDnm67moIfot6/lvoTvvIzlubboh6rliqjmiafooYzotYTmupDlr7zlhaXmtYHnqIvvvIznlJ/miJAgLm1ldGEg5paH5Lu25ZKM5bqT5paH5Lu244CC6YCC55So5LqO5LuO5aSW6YOo5byV5YWl5Zu+54mH44CB6Z+z6aKR44CB5qih5Z6L562J6LWE5rqQ44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYUltcG9ydGVkQXNzZXRSZXN1bHQpXG4gICAgYXN5bmMgaW1wb3J0QXNzZXQoXG4gICAgICAgIEBwYXJhbShTY2hlbWFTb3VyY2VQYXRoKSBzb3VyY2U6IFREaXJPckRiUGF0aCxcbiAgICAgICAgQHBhcmFtKFNjaGVtYVRhcmdldFBhdGgpIHRhcmdldDogVERpck9yRGJQYXRoLFxuICAgICAgICBAcGFyYW0oU2NoZW1hQXNzZXRPcGVyYXRpb25PcHRpb24pIG9wdGlvbnM/OiBUQXNzZXRPcGVyYXRpb25PcHRpb25cbiAgICApOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VEltcG9ydGVkQXNzZXRSZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VEltcG9ydGVkQXNzZXRSZXN1bHQ+ID0ge1xuICAgICAgICAgICAgY29kZTogY29kZSxcbiAgICAgICAgICAgIGRhdGE6IFtdLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGF3YWl0IGFzc2V0TWFuYWdlci5pbXBvcnRBc3NldChzb3VyY2UsIHRhcmdldCwgb3B0aW9ucyk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignaW1wb3J0IGFzc2V0IGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOmHjeaWsOWvvOWFpei1hOa6kFxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcmVpbXBvcnQtYXNzZXQnKVxuICAgIEB0aXRsZSgn6YeN5paw5a+85YWl6LWE5rqQJylcbiAgICBAZGVzY3JpcHRpb24oJ+W8uuWItumHjeaWsOWvvOWFpeaMh+Wumui1hOa6kOOAguW9k+i1hOa6kOaWh+S7tuaIluWvvOWFpemFjee9ruWPkeeUn+WPmOWMluaXtu+8jOiwg+eUqOatpOaWueazlemHjeaWsOaJp+ihjOWvvOWFpea1geeoi++8jOabtOaWsOW6k+aWh+S7tuWSjOi1hOa6kOS/oeaBr+OAguW4uOeUqOS6jui1hOa6kOS/ruWkjeaIlumFjee9ruabtOaWsOWQjueahOWIt+aWsOOAgicpXG4gICAgQHJlc3VsdChTY2hlbWFSZWltcG9ydFJlc3VsdClcbiAgICBhc3luYyByZWltcG9ydEFzc2V0KEBwYXJhbShTY2hlbWFVcmxPclVVSURPclBhdGgpIHBhdGhPclVybE9yVVVJRDogVFVybE9yVVVJRE9yUGF0aCk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUUmVpbXBvcnRSZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VFJlaW1wb3J0UmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBhc3NldEluZm8gPSBhd2FpdCBhc3NldE1hbmFnZXIucmVpbXBvcnRBc3NldChwYXRoT3JVcmxPclVVSUQpO1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBhc3NldEluZm87XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgKyBlLnN0YWNrIDogU3RyaW5nKGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJldDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDkv53lrZjotYTmupBcbiAgICAgKi9cbiAgICBAdG9vbCgnYXNzZXRzLXNhdmUtYXNzZXQnKVxuICAgIEB0aXRsZSgn5L+d5a2Y6LWE5rqQ5pWw5o2uJylcbiAgICBAZGVzY3JpcHRpb24oJ+S/neWtmOi1hOa6kOaWh+S7tueahOWGheWuueOAgueUqOS6juS/ruaUueaWh+acrOexu+i1hOa6kO+8iOWmguiEmuacrOOAgemFjee9ruaWh+S7tuOAgeWcuuaZr+etie+8ieeahOWGheWuueW5tuWGmeWFpeejgeebmOOAguaUr+aMgeWtl+espuS4suWSjCBCdWZmZXIg5Lik56eN5pWw5o2u5qC85byP44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYVNhdmVBc3NldFJlc3VsdClcbiAgICBhc3luYyBzYXZlQXNzZXQoXG4gICAgICAgIEBwYXJhbShTY2hlbWFVcmxPclVVSURPclBhdGgpIHBhdGhPclVybE9yVVVJRDogVFVybE9yVVVJRE9yUGF0aCxcbiAgICAgICAgQHBhcmFtKFNjaGVtYUFzc2V0RGF0YSkgZGF0YTogVEFzc2V0RGF0YVxuICAgICk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUU2F2ZUFzc2V0UmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRTYXZlQXNzZXRSZXN1bHQ+ID0ge1xuICAgICAgICAgICAgY29kZTogY29kZSxcbiAgICAgICAgICAgIGRhdGE6IG51bGwsXG4gICAgICAgIH07XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldC5kYXRhID0gYXdhaXQgYXNzZXRNYW5hZ2VyLnNhdmVBc3NldChwYXRoT3JVcmxPclVVSUQsIGRhdGEpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXQuY29kZSA9IENPTU1PTl9TVEFUVVMuRkFJTDtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ3NhdmUgYXNzZXQgZmFpbDonLCBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSkpO1xuICAgICAgICAgICAgcmV0LnJlYXNvbiA9IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i6LWE5rqQIFVVSURcbiAgICAgKi9cbiAgICBAdG9vbCgnYXNzZXRzLXF1ZXJ5LXV1aWQnKVxuICAgIEB0aXRsZSgn5p+l6K+i6LWE5rqQIFVVSUQnKVxuICAgIEBkZXNjcmlwdGlvbign5qC55o2u6LWE5rqQ55qEIFVSTCDmiJbmlofku7bot6/lvoTmn6Xor6LotYTmupDnmoTllK/kuIDmoIfor4bnrKYgVVVJROOAguaUr+aMgSBkYjovLyDljY/orq7ot6/lvoTlkozmlofku7bns7vnu5/ot6/lvoTjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hVVVJRFJlc3VsdClcbiAgICBhc3luYyBxdWVyeVVVSUQoQHBhcmFtKFNjaGVtYVVybE9yVVVJRE9yUGF0aCkgdXJsT3JQYXRoOiBUVXJsT3JVVUlET3JQYXRoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRVVUlEUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRVVUlEUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGFzc2V0TWFuYWdlci5xdWVyeVVVSUQodXJsT3JQYXRoKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBVVUlEIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivoui1hOa6kOi3r+W+hFxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcXVlcnktcGF0aCcpXG4gICAgQHRpdGxlKCfmn6Xor6LotYTmupDmlofku7bot6/lvoQnKVxuICAgIEBkZXNjcmlwdGlvbign5qC55o2u6LWE5rqQ55qEIFVSTCDmiJYgVVVJRCDmn6Xor6LotYTmupDlnKjmlofku7bns7vnu5/kuK3nmoTlrp7pmYXot6/lvoTjgILov5Tlm57nu53lr7not6/lvoTlrZfnrKbkuLLjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hUGF0aFJlc3VsdClcbiAgICBhc3luYyBxdWVyeVBhdGgoQHBhcmFtKFNjaGVtYVVybE9yVVVJRE9yUGF0aCkgdXJsT3JVdWlkOiBUVXJsT3JVVUlET3JQYXRoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRQYXRoUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRQYXRoUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGFzc2V0TWFuYWdlci5xdWVyeVBhdGgodXJsT3JVdWlkKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBwYXRoIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivoui1hOa6kCBVUkxcbiAgICAgKi9cbiAgICBAdG9vbCgnYXNzZXRzLXF1ZXJ5LXVybCcpXG4gICAgQHRpdGxlKCfmn6Xor6LotYTmupAgVVJMJylcbiAgICBAZGVzY3JpcHRpb24oJ+agueaNrui1hOa6kOeahOaWh+S7tui3r+W+hOaIliBVVUlEIOafpeivoui1hOa6kOWcqOaVsOaNruW6k+S4reeahCBVUkwg5Zyw5Z2A44CC6L+U5ZueIGRiOi8vIOWNj+iuruagvOW8j+eahCBVUkzjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hVXJsUmVzdWx0KVxuICAgIGFzeW5jIHF1ZXJ5VXJsKEBwYXJhbShTY2hlbWFVcmxPclVVSURPclBhdGgpIHV1aWRPclBhdGg6IFRVcmxPclVVSURPclBhdGgpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VFVybFJlc3VsdD4+IHtcbiAgICAgICAgY29uc3QgY29kZTogSHR0cFN0YXR1c0NvZGUgPSBDT01NT05fU1RBVFVTLlNVQ0NFU1M7XG4gICAgICAgIGNvbnN0IHJldDogQ29tbW9uUmVzdWx0VHlwZTxUVXJsUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiBudWxsLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGFzc2V0TWFuYWdlci5xdWVyeVVybCh1dWlkT3JQYXRoKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBVUkwgZmFpbDonLCBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSkpO1xuICAgICAgICAgICAgcmV0LnJlYXNvbiA9IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i6LWE5rqQ5L6d6LWWXG4gICAgICovXG4gICAgLy8gQHRvb2woJ2Fzc2V0cy1xdWVyeS1hc3NldC1kZXBlbmRlbmNpZXMnKVxuICAgIEB0aXRsZSgn5p+l6K+i6LWE5rqQ5L6d6LWWJylcbiAgICBAZGVzY3JpcHRpb24oJ+afpeivouaMh+Wumui1hOa6kOaJgOS+nei1lueahOWFtuS7lui1hOa6kOWIl+ihqOOAguaUr+aMgeafpeivouaZrumAmui1hOa6kOS+nei1luOAgeiEmuacrOS+nei1luaIluWFqOmDqOS+nei1luOAgicpXG4gICAgQHJlc3VsdCh6LmFycmF5KHouc3RyaW5nKCkpLmRlc2NyaWJlKCfkvp3otZbotYTmupDnmoQgVVVJRCDliJfooagnKSlcbiAgICBhc3luYyBxdWVyeUFzc2V0RGVwZW5kZW5jaWVzKFxuICAgICAgICBAcGFyYW0oU2NoZW1hVXJsT3JVVUlET3JQYXRoKSB1dWlkT3JVcmw6IFRVcmxPclVVSURPclBhdGgsXG4gICAgICAgIEBwYXJhbShTY2hlbWFRdWVyeUFzc2V0VHlwZSkgdHlwZTogVFF1ZXJ5QXNzZXRUeXBlID0gJ2Fzc2V0J1xuICAgICk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxzdHJpbmdbXT4+IHtcbiAgICAgICAgY29uc3QgY29kZTogSHR0cFN0YXR1c0NvZGUgPSBDT01NT05fU1RBVFVTLlNVQ0NFU1M7XG4gICAgICAgIGNvbnN0IHJldDogQ29tbW9uUmVzdWx0VHlwZTxzdHJpbmdbXT4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogW10sXG4gICAgICAgIH07XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldC5kYXRhID0gYXdhaXQgYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXREZXBlbmRlbmNpZXModXVpZE9yVXJsLCB0eXBlKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCBkZXBlbmRlbmNpZXMgZmFpbDonLCBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSkpO1xuICAgICAgICAgICAgcmV0LnJlYXNvbiA9IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i6LWE5rqQ5L2/55So6ICFXG4gICAgICovXG4gICAgLy8gQHRvb2woJ2Fzc2V0cy1xdWVyeS1hc3NldC11c2VycycpXG4gICAgQHRpdGxlKCfmn6Xor6LotYTmupDkvb/nlKjogIUnKVxuICAgIEBkZXNjcmlwdGlvbign5p+l6K+i5L2/55So5oyH5a6a6LWE5rqQ55qE5YW25LuW6LWE5rqQ5YiX6KGo44CC5pSv5oyB5p+l6K+i5pmu6YCa6LWE5rqQ5L2/55So6ICF44CB6ISa5pys5L2/55So6ICF5oiW5YWo6YOo5L2/55So6ICF44CCJylcbiAgICBAcmVzdWx0KHouYXJyYXkoei5zdHJpbmcoKSkuZGVzY3JpYmUoJ+S9v+eUqOivpei1hOa6kOeahOi1hOa6kCBVVUlEIOWIl+ihqCcpKVxuICAgIGFzeW5jIHF1ZXJ5QXNzZXRVc2VycyhcbiAgICAgICAgQHBhcmFtKFNjaGVtYVVybE9yVVVJRE9yUGF0aCkgdXVpZE9yVXJsOiBUVXJsT3JVVUlET3JQYXRoLFxuICAgICAgICBAcGFyYW0oU2NoZW1hUXVlcnlBc3NldFR5cGUpIHR5cGU6IFRRdWVyeUFzc2V0VHlwZSA9ICdhc3NldCdcbiAgICApOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8c3RyaW5nW10+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8c3RyaW5nW10+ID0ge1xuICAgICAgICAgICAgY29kZTogY29kZSxcbiAgICAgICAgICAgIGRhdGE6IFtdLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGF3YWl0IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0VXNlcnModXVpZE9yVXJsLCB0eXBlKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCB1c2VycyBmYWlsOicsIGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKSk7XG4gICAgICAgICAgICByZXQucmVhc29uID0gZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJldDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmn6Xor6LmjpLluo/lkI7nmoTmj5Lku7bohJrmnKxcbiAgICAgKi9cbiAgICAvLyBAdG9vbCgnYXNzZXRzLXF1ZXJ5LXNvcnRlZC1wbHVnaW5zJylcbiAgICBAdGl0bGUoJ+afpeivouaOkuW6j+WQjueahOaPkuS7tuiEmuacrCcpXG4gICAgQGRlc2NyaXB0aW9uKCfmn6Xor6Lpobnnm67kuK3miYDmnInmj5Lku7bohJrmnKznmoTmjpLluo/liJfooajjgILmlK/mjIHmjInlubPlj7DnrZvpgInmj5Lku7bohJrmnKzjgIInKVxuICAgIEByZXN1bHQoei5hcnJheShTY2hlbWFQbHVnaW5TY3JpcHRJbmZvKS5kZXNjcmliZSgn5o+S5Lu26ISa5pys5L+h5oGv5YiX6KGoJykpXG4gICAgYXN5bmMgcXVlcnlTb3J0ZWRQbHVnaW5zKFxuICAgICAgICBAcGFyYW0oU2NoZW1hRmlsdGVyUGx1Z2luT3B0aW9ucykgZmlsdGVyT3B0aW9uczogVEZpbHRlclBsdWdpbk9wdGlvbnMgPSB7fVxuICAgICk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUUGx1Z2luU2NyaXB0SW5mb1tdPj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRQbHVnaW5TY3JpcHRJbmZvW10+ID0ge1xuICAgICAgICAgICAgY29kZTogY29kZSxcbiAgICAgICAgICAgIGRhdGE6IFtdLFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXQuZGF0YSA9IGFzc2V0TWFuYWdlci5xdWVyeVNvcnRlZFBsdWdpbnMoZmlsdGVyT3B0aW9ucyk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcigncXVlcnkgc29ydGVkIHBsdWdpbnMgZmFpbDonLCBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSkpO1xuICAgICAgICAgICAgcmV0LnJlYXNvbiA9IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6YeN5ZG95ZCN6LWE5rqQXG4gICAgICovXG4gICAgQHRvb2woJ2Fzc2V0cy1yZW5hbWUtYXNzZXQnKVxuICAgIEB0aXRsZSgn6YeN5ZG95ZCN6LWE5rqQJylcbiAgICBAZGVzY3JpcHRpb24oJ+mHjeWRveWQjeaMh+WumueahOi1hOa6kOaWh+S7tuOAguaUr+aMgemHjeWRveWQjeaWh+S7tuWSjOaWh+S7tuWkue+8jOWPr+mAieaLqeaYr+WQpuimhuebluaIluiHquWKqOmHjeWRveWQjeOAgicpXG4gICAgQHJlc3VsdChTY2hlbWFBc3NldEluZm9SZXN1bHQpXG4gICAgYXN5bmMgcmVuYW1lQXNzZXQoXG4gICAgICAgIEBwYXJhbShTY2hlbWFVcmxPclVVSURPclBhdGgpIHNvdXJjZTogVERpck9yRGJQYXRoLFxuICAgICAgICBAcGFyYW0oU2NoZW1hVXJsT3JVVUlET3JQYXRoKSB0YXJnZXQ6IFREaXJPckRiUGF0aCxcbiAgICAgICAgQHBhcmFtKFNjaGVtYUFzc2V0UmVuYW1lT3B0aW9ucykgb3B0aW9uczogVEFzc2V0UmVuYW1lT3B0aW9ucyA9IHt9XG4gICAgKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRBc3NldEluZm9SZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VEFzc2V0SW5mb1Jlc3VsdD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogbnVsbCxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBhd2FpdCBhc3NldE1hbmFnZXIucmVuYW1lQXNzZXQoc291cmNlLCB0YXJnZXQsIG9wdGlvbnMpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXQuY29kZSA9IENPTU1PTl9TVEFUVVMuRkFJTDtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ3JlbmFtZSBhc3NldCBmYWlsOicsIGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKSk7XG4gICAgICAgICAgICByZXQucmVhc29uID0gZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJldDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnp7vliqjotYTmupBcbiAgICAgKi9cbiAgICBAdG9vbCgnYXNzZXRzLW1vdmUtYXNzZXQnKVxuICAgIEB0aXRsZSgn56e75Yqo6LWE5rqQJylcbiAgICBAZGVzY3JpcHRpb24oJ+Wwhui1hOa6kOS7jua6kOS9jee9ruenu+WKqOWIsOebruagh+S9jee9ruOAguaUr+aMgeenu+WKqOaWh+S7tuWSjOaWh+S7tuWkue+8jOWPr+mAieaLqeaYr+WQpuimhuebluaIluiHquWKqOmHjeWRveWQjeOAgicpXG4gICAgQHJlc3VsdChTY2hlbWFBc3NldEluZm9SZXN1bHQpXG4gICAgYXN5bmMgbW92ZUFzc2V0KFxuICAgICAgICBAcGFyYW0oU2NoZW1hVXJsT3JVVUlET3JQYXRoKSBzb3VyY2U6IFREaXJPckRiUGF0aCxcbiAgICAgICAgQHBhcmFtKFNjaGVtYVVybE9yVVVJRE9yUGF0aCkgdGFyZ2V0OiBURGlyT3JEYlBhdGgsXG4gICAgICAgIEBwYXJhbShTY2hlbWFBc3NldE1vdmVPcHRpb25zKSBvcHRpb25zOiBUQXNzZXRNb3ZlT3B0aW9ucyA9IHt9XG4gICAgKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRBc3NldEluZm9SZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VEFzc2V0SW5mb1Jlc3VsdD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogbnVsbCxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgcmV0LmRhdGEgPSBhd2FpdCBhc3NldE1hbmFnZXIubW92ZUFzc2V0KHNvdXJjZSwgdGFyZ2V0LCBvcHRpb25zKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdtb3ZlIGFzc2V0IGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOabtOaWsOm7mOiupOeUqOaIt+aVsOaNrlxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtdXBkYXRlLWRlZmF1bHQtdXNlci1kYXRhJylcbiAgICBAdGl0bGUoJ+abtOaWsOm7mOiupOeUqOaIt+aVsOaNricpXG4gICAgQGRlc2NyaXB0aW9uKCfmm7TmlrDmjIflrprotYTmupDlpITnkIblmajnmoTpu5jorqTnlKjmiLfmlbDmja7phY3nva7jgILnlKjkuo7kv67mlLnotYTmupDnmoTpu5jorqTlr7zlhaXorr7nva7jgIInKVxuICAgIEByZXN1bHQoei5udWxsKCkuZGVzY3JpYmUoJ+abtOaWsOaTjeS9nOe7k+aenO+8iOaXoOi/lOWbnuWAvO+8iScpKVxuICAgIGFzeW5jIHVwZGF0ZURlZmF1bHRVc2VyRGF0YShcbiAgICAgICAgQHBhcmFtKFNjaGVtYVVzZXJEYXRhSGFuZGxlcikgaGFuZGxlcjogVFVzZXJEYXRhSGFuZGxlcixcbiAgICAgICAgQHBhcmFtKFNjaGVtYVVwZGF0ZUFzc2V0VXNlckRhdGFQYXRoKSBwYXRoOiBUVXBkYXRlQXNzZXRVc2VyRGF0YVBhdGgsXG4gICAgICAgIEBwYXJhbShTY2hlbWFVcGRhdGVBc3NldFVzZXJEYXRhVmFsdWUpIHZhbHVlOiBUVXBkYXRlQXNzZXRVc2VyRGF0YVZhbHVlXG4gICAgKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPG51bGw+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8bnVsbD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogbnVsbCxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgYXNzZXRNYW5hZ2VyLnVwZGF0ZURlZmF1bHRVc2VyRGF0YShoYW5kbGVyLCBwYXRoLCB2YWx1ZSk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldC5jb2RlID0gQ09NTU9OX1NUQVRVUy5GQUlMO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcigndXBkYXRlIGRlZmF1bHQgdXNlciBkYXRhIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivoui1hOa6kOeUqOaIt+aVsOaNrumFjee9rlxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtcXVlcnktYXNzZXQtdXNlci1kYXRhLWNvbmZpZycpXG4gICAgQHRpdGxlKCfmn6Xor6LotYTmupDnlKjmiLfmlbDmja7phY3nva4nKVxuICAgIEBkZXNjcmlwdGlvbign5p+l6K+i5oyH5a6a6LWE5rqQ55qE55So5oi35pWw5o2u6YWN572u5L+h5oGv44CC6L+U5Zue6LWE5rqQ55qE5a+85YWl6YWN572u5ZKM55So5oi36Ieq5a6a5LmJ5pWw5o2u44CCJylcbiAgICBAcmVzdWx0KHouYW55KCkubnVsbGFibGUoKS5kZXNjcmliZSgn6LWE5rqQ55So5oi35pWw5o2u6YWN572u5a+56LGhJykpXG4gICAgYXN5bmMgcXVlcnlBc3NldFVzZXJEYXRhQ29uZmlnKFxuICAgICAgICBAcGFyYW0oU2NoZW1hVXJsT3JVVUlET3JQYXRoKSB1cmxPclV1aWRPclBhdGg6IFRVcmxPclVVSURPclBhdGhcbiAgICApOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8YW55Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPGFueT4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YTogbnVsbCxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgYXNzZXQgPSBhc3NldE1hbmFnZXIucXVlcnlBc3NldCh1cmxPclV1aWRPclBhdGgpO1xuICAgICAgICAgICAgaWYgKGFzc2V0KSB7XG4gICAgICAgICAgICAgICAgcmV0LmRhdGEgPSBhd2FpdCBhc3NldE1hbmFnZXIucXVlcnlBc3NldFVzZXJEYXRhQ29uZmlnKGFzc2V0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCB1c2VyIGRhdGEgY29uZmlnIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOabtOaWsOi1hOa6kOeUqOaIt+aVsOaNrlxuICAgICAqL1xuICAgIEB0b29sKCdhc3NldHMtdXBkYXRlLWFzc2V0LXVzZXItZGF0YScpXG4gICAgQHRpdGxlKCfmm7TmlrDotYTmupDnlKjmiLfmlbDmja4nKVxuICAgIEBkZXNjcmlwdGlvbign5pu05paw5oyH5a6a6LWE5rqQ55qE55So5oi35pWw5o2u6YWN572u44CC6YCa6L+H6Lev5b6E5ZKM5YC85p2l57K+56Gu5pu05paw6LWE5rqQ55qE55So5oi35pWw5o2u77yM5pSv5oyB5bWM5aWX6Lev5b6E6K6/6Zeu44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYVVwZGF0ZUFzc2V0VXNlckRhdGFSZXN1bHQpXG4gICAgYXN5bmMgdXBkYXRlQXNzZXRVc2VyRGF0YShcbiAgICAgICAgQHBhcmFtKFNjaGVtYVVybE9yVVVJRE9yUGF0aCkgdXJsT3JVdWlkT3JQYXRoOiBUVXJsT3JVVUlET3JQYXRoLFxuICAgICAgICBAcGFyYW0oU2NoZW1hVXBkYXRlQXNzZXRVc2VyRGF0YVBhdGgpIHBhdGg6IFRVcGRhdGVBc3NldFVzZXJEYXRhUGF0aCxcbiAgICAgICAgQHBhcmFtKFNjaGVtYVVwZGF0ZUFzc2V0VXNlckRhdGFWYWx1ZSkgdmFsdWU6IFRVcGRhdGVBc3NldFVzZXJEYXRhVmFsdWVcbiAgICApOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VFVwZGF0ZUFzc2V0VXNlckRhdGFSZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VFVwZGF0ZUFzc2V0VXNlckRhdGFSZXN1bHQ+ID0ge1xuICAgICAgICAgICAgY29kZTogY29kZSxcbiAgICAgICAgICAgIGRhdGE6IG51bGwsXG4gICAgICAgIH07XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldC5kYXRhID0gYXdhaXQgYXNzZXRNYW5hZ2VyLnVwZGF0ZVVzZXJEYXRhKHVybE9yVXVpZE9yUGF0aCwgcGF0aCwgdmFsdWUpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXQuY29kZSA9IENPTU1PTl9TVEFUVVMuRkFJTDtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ3VwZGF0ZSBhc3NldCB1c2VyIGRhdGEgZmFpbDonLCBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSkpO1xuICAgICAgICAgICAgcmV0LnJlYXNvbiA9IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i6LWE5rqQ6YWN572u5pig5bCE6KGoXG4gICAgICovXG4gICAgLy8gQHRvb2woJ2Fzc2V0cy1xdWVyeS1hc3NldC1jb25maWctbWFwJylcbiAgICBAdGl0bGUoJ+afpeivoui1hOa6kOmFjee9ruaYoOWwhOihqCcpXG4gICAgQGRlc2NyaXB0aW9uKCfmn6Xor6LlkITkuKrotYTmupDlpITnkIblmajnmoTln7rmnKzphY3nva7mmKDlsITooajjgILov5Tlm57ljIXlkKvotYTmupDmmL7npLrlkI3np7DjgIHmj4/ov7DjgIHmlofmoaNVUkzjgIHnlKjmiLfmlbDmja7phY3nva7jgIHlm77moIfkv6Hmga/nrYnphY3nva7kv6Hmga/nmoTmmKDlsITooajjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hQXNzZXRDb25maWdNYXBSZXN1bHQpXG4gICAgYXN5bmMgcXVlcnlBc3NldENvbmZpZ01hcCgpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VEFzc2V0Q29uZmlnTWFwUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRBc3NldENvbmZpZ01hcFJlc3VsdD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YToge30sXG4gICAgICAgIH07XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldC5kYXRhID0gYXdhaXQgYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRDb25maWdNYXAoKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdxdWVyeSBhc3NldCBjb25maWcgbWFwIGZhaWw6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cbn1cbiJdfQ==