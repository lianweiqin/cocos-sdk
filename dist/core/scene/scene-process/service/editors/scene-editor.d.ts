import { type IBaseIdentifier, ICreateOptions, IEditorTarget, IScene } from '../../../common';
import { BaseEditor } from './base-editor';
import type { IAssetInfo } from '../../../../assets/@types/public';
/**
 * SceneEditor - 场景编辑器
 * 继承 BaseEditor，实现场景相关的具体操作
 */
export declare class SceneEditor extends BaseEditor {
    encode(entity?: IEditorTarget | null): Promise<IScene>;
    open(asset: IAssetInfo): Promise<IScene>;
    close(): Promise<boolean>;
    save(): Promise<IAssetInfo>;
    protected _doReload(): Promise<IScene>;
    create(params: ICreateOptions): Promise<IBaseIdentifier>;
}
