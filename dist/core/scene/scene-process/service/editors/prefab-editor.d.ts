import { type IBaseIdentifier, ICreateOptions, IEditorTarget, INode } from '../../../common';
import { BaseEditor } from './base-editor';
import type { IAssetInfo } from '../../../../assets/@types/public';
/**
 * PrefabEditor - 预制体编辑器
 * 继承 BaseEditor，实现预制体相关的具体操作
 */
export declare class PrefabEditor extends BaseEditor {
    private virtualScene;
    encode(entity?: IEditorTarget | null): Promise<INode>;
    open(asset: IAssetInfo): Promise<INode>;
    close(): Promise<boolean>;
    save(): Promise<IAssetInfo>;
    protected _doReload(): Promise<INode>;
    create(params: ICreateOptions): Promise<IBaseIdentifier>;
}
