import { BaseService } from './core';
import { type ICreateByAssetParams, type ICreateByNodeTypeParams, type IDeleteNodeParams, type IDeleteNodeResult, type INode, type INodeService, type IQueryNodeParams, type INodeEvents, type IUpdateNodeParams, type IUpdateNodeResult } from '../../common';
import { Node, Vec3, TransformBit } from 'cc';
/**
 * 子进程节点处理器
 * 在子进程中处理所有节点相关操作
 */
export declare class NodeService extends BaseService<INodeEvents> implements INodeService {
    createNodeByType(params: ICreateByNodeTypeParams): Promise<INode | null>;
    createNodeByAsset(params: ICreateByAssetParams): Promise<INode | null>;
    _createNode(assetUuid: string | null, canvasNeeded: boolean, checkUITransform: boolean, params: ICreateByNodeTypeParams | ICreateByAssetParams): Promise<INode | null>;
    /**
     * 获取或创建路径节点
     */
    private _getOrCreateNodeByPath;
    /**
     * 确保路径存在，如果不存在则创建空节点
     */
    private _ensurePathExists;
    deleteNode(params: IDeleteNodeParams): Promise<IDeleteNodeResult | null>;
    private _walkNode;
    updateNode(params: IUpdateNodeParams): Promise<IUpdateNodeResult>;
    queryNode(params: IQueryNodeParams): Promise<INode | null>;
    /**
     * 确保节点有 UITransform 组件
     * 目前只需保障在创建空节点的时候检查任意上级是否为 canvas
     */
    ensureUITransformComponent(node: Node): void;
    /**
     * 检查并根据需要创建 canvas节点或为父级添加UITransform组件，返回父级节点，如果需要canvas节点，则父级节点会是canvas节点
     * @param workMode
     * @param canvasRequiredParam
     * @param parent
     * @param position
     * @returns
     */
    checkCanvasRequired(workMode: string, canvasRequiredParam: boolean | undefined, parent: Node | null, position: Vec3 | undefined): Promise<Node | null>;
    onEditorOpened(): void;
    onEditorClosed(): void;
    private readonly NodeHandlers;
    private nodeHandlers;
    /**
     * 监听引擎发出的 node 事件
     * @param {*} node
     */
    registerEventListeners(node: Node): void;
    /**
     * 取消监听引擎发出的node事件
     * @param {*} node
     */
    unregisterEventListeners(node: Node): void;
    private readonly NodeMgrEventHandlers;
    private nodeMgrEventHandlers;
    /**
     * 注册引擎 Node 管理相关事件的监听
     */
    registerNodeMgrEvents(): void;
    unregisterNodeMgrEvents(): void;
    onNodeTransformChanged(node: Node, transformBit: TransformBit): void;
    onNodeSizeChanged(node: Node): void;
    onNodeAnchorChanged(node: Node): void;
    onNodeParentChanged(parent: Node, child: Node): void;
    onLightProbeChanged(node: Node): void;
    /**
     * 添加一个节点到管理器内
     * @param uuid
     * @param {*} node
     */
    add(uuid: string, node: Node): void;
    /**
     * 一个节点被修改,由 EditorExtends.Node.emit('change') 触发
     * @param uuid
     * @param node
     */
    change(uuid: string, node: Node): void;
    /**
     * 从管理器内移除一个指定的节点
     * @param uuid
     * @param {*} node
     */
    remove(uuid: string, node: Node): void;
}
