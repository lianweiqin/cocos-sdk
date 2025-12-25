import cc from 'cc';
import { BaseService } from './core';
import { IBaseIdentifier, ICloseOptions, ICreateOptions, IEditorEvents, IEditorService, INode, IOpenOptions, IReloadOptions, ISaveOptions, IScene } from '../../common';
import { IAssetInfo } from '../../../assets/@types/public';
/**
 * EditorAsset - 统一的编辑器管理入口
 * 作为调度器，根据资源类型动态创建和管理编辑器实例
 */
export declare class EditorService extends BaseService<IEditorEvents> implements IEditorService {
    private needReloadAgain;
    private lastSceneOrNode;
    private reloadPromise;
    private currentEditorUuid;
    private editorMap;
    /**
     * 当前编辑的类型
     */
    getCurrentEditorType(): 'scene' | 'prefab' | 'unknown';
    /**
     * 是否打开场景
     */
    hasOpen(): Promise<boolean>;
    /**
     * 根据资源类型创建对应的编辑器
     */
    private createEditor;
    queryCurrent(): Promise<IScene | INode | null>;
    getRootNode(): cc.Scene | cc.Node | null;
    open(params: IOpenOptions): Promise<IScene | INode>;
    close(params: ICloseOptions): Promise<boolean>;
    save(params: ISaveOptions): Promise<IAssetInfo>;
    reload(params: IReloadOptions): Promise<boolean>;
    create(params: ICreateOptions): Promise<IBaseIdentifier>;
    onScriptExecutionFinished(): void;
}
