import { TDbDirResult, TDirOrDbPath, TUrlOrUUIDOrPath, TDataKeys, TQueryAssetsOption, TSupportCreateType, TAssetOperationOption, TAssetData, TAssetInfoResult, TAssetMetaResult, TCreateMapResult, TAssetInfosResult, TAssetDBInfosResult, TCreatedAssetResult, TImportedAssetResult, TReimportResult, TSaveAssetResult, TRefreshDirResult, TBaseName, TCreateAssetByTypeOptions, TCreateAssetOptions, TUUIDResult, TPathResult, TUrlResult, TQueryAssetType, TFilterPluginOptions, TPluginScriptInfo, TAssetMoveOptions, TAssetRenameOptions, TUserDataHandler, TUpdateAssetUserDataPath, TUpdateAssetUserDataValue, TUpdateAssetUserDataResult, TAssetConfigMapResult } from './schema';
import { CommonResultType } from '../base/schema-base';
export declare class AssetsApi {
    /**
     * 删除资源
     */
    deleteAsset(dbPath: TDirOrDbPath): Promise<CommonResultType<TDbDirResult>>;
    /**
     * 刷新资源目录
     */
    refresh(dir: TDirOrDbPath): Promise<CommonResultType<TRefreshDirResult>>;
    /**
     * 查询资源信息
     */
    queryAssetInfo(urlOrUUIDOrPath: TUrlOrUUIDOrPath, dataKeys?: TDataKeys): Promise<CommonResultType<TAssetInfoResult>>;
    /**
     * 查询资源元数据
     */
    queryAssetMeta(urlOrUUIDOrPath: TUrlOrUUIDOrPath): Promise<CommonResultType<TAssetMetaResult>>;
    /**
     * 查询可创建资源映射表
     */
    queryCreateMap(): Promise<CommonResultType<TCreateMapResult>>;
    /**
     * 批量查询资源信息
     */
    queryAssetInfos(options?: TQueryAssetsOption): Promise<CommonResultType<TAssetInfosResult>>;
    /**
     * 查询所有资源数据库信息
     */
    queryAssetDBInfos(): Promise<CommonResultType<TAssetDBInfosResult>>;
    /**
     * 按类型创建资源
     */
    createAssetByType(ccType: TSupportCreateType, dirOrUrl: TDirOrDbPath, baseName: TBaseName, options?: TCreateAssetByTypeOptions): Promise<CommonResultType<TCreatedAssetResult>>;
    createAsset(options: TCreateAssetOptions): Promise<CommonResultType<TCreatedAssetResult>>;
    /**
     * 导入资源
     */
    importAsset(source: TDirOrDbPath, target: TDirOrDbPath, options?: TAssetOperationOption): Promise<CommonResultType<TImportedAssetResult>>;
    /**
     * 重新导入资源
     */
    reimportAsset(pathOrUrlOrUUID: TUrlOrUUIDOrPath): Promise<CommonResultType<TReimportResult>>;
    /**
     * 保存资源
     */
    saveAsset(pathOrUrlOrUUID: TUrlOrUUIDOrPath, data: TAssetData): Promise<CommonResultType<TSaveAssetResult>>;
    /**
     * 查询资源 UUID
     */
    queryUUID(urlOrPath: TUrlOrUUIDOrPath): Promise<CommonResultType<TUUIDResult>>;
    /**
     * 查询资源路径
     */
    queryPath(urlOrUuid: TUrlOrUUIDOrPath): Promise<CommonResultType<TPathResult>>;
    /**
     * 查询资源 URL
     */
    queryUrl(uuidOrPath: TUrlOrUUIDOrPath): Promise<CommonResultType<TUrlResult>>;
    /**
     * 查询资源依赖
     */
    queryAssetDependencies(uuidOrUrl: TUrlOrUUIDOrPath, type?: TQueryAssetType): Promise<CommonResultType<string[]>>;
    /**
     * 查询资源使用者
     */
    queryAssetUsers(uuidOrUrl: TUrlOrUUIDOrPath, type?: TQueryAssetType): Promise<CommonResultType<string[]>>;
    /**
     * 查询排序后的插件脚本
     */
    querySortedPlugins(filterOptions?: TFilterPluginOptions): Promise<CommonResultType<TPluginScriptInfo[]>>;
    /**
     * 重命名资源
     */
    renameAsset(source: TDirOrDbPath, target: TDirOrDbPath, options?: TAssetRenameOptions): Promise<CommonResultType<TAssetInfoResult>>;
    /**
     * 移动资源
     */
    moveAsset(source: TDirOrDbPath, target: TDirOrDbPath, options?: TAssetMoveOptions): Promise<CommonResultType<TAssetInfoResult>>;
    /**
     * 更新默认用户数据
     */
    updateDefaultUserData(handler: TUserDataHandler, path: TUpdateAssetUserDataPath, value: TUpdateAssetUserDataValue): Promise<CommonResultType<null>>;
    /**
     * 查询资源用户数据配置
     */
    queryAssetUserDataConfig(urlOrUuidOrPath: TUrlOrUUIDOrPath): Promise<CommonResultType<any>>;
    /**
     * 更新资源用户数据
     */
    updateAssetUserData(urlOrUuidOrPath: TUrlOrUUIDOrPath, path: TUpdateAssetUserDataPath, value: TUpdateAssetUserDataValue): Promise<CommonResultType<TUpdateAssetUserDataResult>>;
    /**
     * 查询资源配置映射表
     */
    queryAssetConfigMap(): Promise<CommonResultType<TAssetConfigMapResult>>;
}
