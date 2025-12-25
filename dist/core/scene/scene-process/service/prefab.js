"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrefabService = void 0;
const core_1 = require("./core");
const cc_1 = require("cc");
const component_1 = require("./prefab/component");
const node_1 = require("./prefab/node");
const utils_1 = require("./prefab/utils");
const validate_params_1 = require("./prefab/validate-params");
const utils_2 = require("./scene/utils");
const rpc_1 = require("../rpc");
let PrefabService = class PrefabService extends core_1.BaseService {
    _softReloadTimer = null;
    _utils = utils_1.prefabUtils;
    init() { }
    /**
     * 将节点转换为预制体资源
     */
    async createPrefabFromNode(params) {
        try {
            (0, validate_params_1.validateCreatePrefabParams)(params);
            const nodeUuid = EditorExtends.Node.getNodeUuidByPathOrThrow(params.nodePath);
            const assetInfo = await rpc_1.Rpc.getInstance().request('assetManager', 'queryAssetInfo', [params.dbURL]);
            if (!params.overwrite && assetInfo && assetInfo.type === 'cc.Prefab') {
                throw new Error(`已有同名 ${assetInfo.url} 预制体`);
            }
            const node = await this.createPrefabAssetFromNode(nodeUuid, params.dbURL, {
                overwrite: !!params.overwrite,
                undo: true,
            });
            if (!node) {
                throw new Error('创建预制体资源失败，返回结果为 null');
            }
            return utils_2.sceneUtils.generateNodeInfo(node, false);
        }
        catch (e) {
            console.error(`创建预制体失败: 节点路径: ${params.nodePath} 资源 URL: ${params.dbURL} 错误信息:`, e);
            throw e;
        }
    }
    /**
     * 将节点的修改应用回预制体资源
     */
    async applyPrefabChanges(params) {
        try {
            (0, validate_params_1.validateNodePathParams)(params);
            const node = EditorExtends.Node.getNodeByPathOrThrow(params.nodePath);
            const prefabInfo = utils_1.prefabUtils.getPrefab(node);
            if (!prefabInfo) {
                throw new Error(`该节点 '${params.nodePath}' 不是预制体`);
            }
            await this.applyPrefab(node.uuid);
            return true;
        }
        catch (e) {
            console.error(`应用回预制体资源失败: 节点路径: ${params.nodePath} 错误信息:`, e);
            throw e;
        }
    }
    /**
     * 重置节点到预制体原始状态
     */
    async revertToPrefab(params) {
        try {
            (0, validate_params_1.validateNodePathParams)(params);
            const node = EditorExtends.Node.getNodeByPathOrThrow(params.nodePath);
            return await this.revertPrefab(node);
        }
        catch (e) {
            console.error(`重置节点到预制体原始状态失败：节点路径 ${params.nodePath} 错误信息:`, e);
            throw e;
        }
    }
    /**
     * 解耦预制体实例，使其成为普通节点
     */
    async unpackPrefabInstance(params) {
        try {
            (0, validate_params_1.validateNodePathParams)(params);
            const node = EditorExtends.Node.getNodeByPathOrThrow(params.nodePath);
            if (!utils_1.prefabUtils.getPrefab(node)?.instance) {
                throw new Error(`${params.nodePath} 是普通节点`);
            }
            this.unWrapPrefabInstance(node.uuid, !!params.recursive);
            return utils_2.sceneUtils.generateNodeInfo(node, true);
        }
        catch (e) {
            console.error(`解耦为普通节点失败：节点路径 ${params.nodePath} 是否递归: ${params.recursive} 错误信息:`, e);
            throw e;
        }
    }
    /**
     * 检查节点是否为预制体实例
     */
    async isPrefabInstance(params) {
        try {
            const node = EditorExtends.Node.getNodeByPathOrThrow(params.nodePath);
            return !!utils_1.prefabUtils.getPrefab(node)?.instance;
        }
        catch (e) {
            console.error(`检查节点是否预制体实例失败：节点路径 ${params.nodePath} 错误信息:`, e);
            throw e;
        }
    }
    /**
     * 获取节点的预制体信息
     */
    async getPrefabInfo(params) {
        try {
            const node = EditorExtends.Node.getNodeByPathOrThrow(params.nodePath);
            const prefabInfo = utils_1.prefabUtils.getPrefab(node);
            if (!prefabInfo) {
                return null;
            }
            return utils_2.sceneUtils.generatePrefabInfo(prefabInfo);
        }
        catch (e) {
            console.error(`获取节点的预制体信息失败：节点路径 ${params.nodePath} 错误信息:`, e);
            throw e;
        }
    }
    /////////////////////////
    // node operation
    ////////////////////////
    onEditorOpened() {
        node_1.nodeOperation.onSceneOpened();
    }
    onNodeRemoved(node) {
        node_1.nodeOperation.onNodeRemoved(node);
    }
    onNodeChangedInGeneralMode(node, opts, root) {
        node_1.nodeOperation.onNodeChangedInGeneralMode(node, opts, root);
    }
    onAddNode(node) {
        node_1.nodeOperation.onAddNode(node);
    }
    onNodeAdded(node) {
        node_1.nodeOperation.onNodeAdded(node);
    }
    onNodeChanged(node, opts = {}) {
        this.onNodeChangedInGeneralMode(node, opts, core_1.Service.Editor.getRootNode());
    }
    onSetPropertyComponent(comp, opts = {}) {
        this.onNodeChangedInGeneralMode(comp.node, opts, core_1.Service.Editor.getRootNode());
    }
    removePrefabInfoFromNode(node, removeNested) {
        node_1.nodeOperation.removePrefabInfoFromNode(node, removeNested);
    }
    checkToRemoveTargetOverride(source, root) {
        utils_1.prefabUtils.checkToRemoveTargetOverride(source, root);
    }
    /**
     * 从一个节点生成一个PrefabAsset
     * @param nodeUUID
     * @param url
     * @param options
     */
    async createPrefabAssetFromNode(nodeUUID, url, options = { undo: true, overwrite: true }) {
        return await node_1.nodeOperation.createPrefabAssetFromNode(nodeUUID, url, options);
    }
    /**
     * 将一个 node 与一个 prefab 关联到一起
     * @param nodeUUID
     * @param {*} assetUuid 关联的资源
     */
    async linkNodeWithPrefabAsset(nodeUUID, assetUuid) {
        await node_1.nodeOperation.linkNodeWithPrefabAsset(nodeUUID, assetUuid);
    }
    /**
     * 从一个节点生成 prefab数据
     * 返回序列化数据
     * @param {*} nodeUUID
     */
    generatePrefabDataFromNode(nodeUUID) {
        return utils_1.prefabUtils.generatePrefabDataFromNode(nodeUUID);
    }
    /**
     * 还原一个PrefabInstance的数据为它所关联的PrefabAsset
     * @param nodeUUID node
     */
    async revertPrefab(nodeUUID) {
        return node_1.nodeOperation.revertPrefab(nodeUUID);
    }
    // 获取unlinkPrefab会影响到的uuid
    getUnlinkNodeUuids(uuid, removeNested) {
        const uuids = [];
        const node = EditorExtends.Node.getNode(uuid);
        function collectUuids(node) {
            const prefabInfo = utils_1.prefabUtils.getPrefab(node);
            if (removeNested) {
                uuids.push(node.uuid);
                node.children.forEach((child) => {
                    collectUuids(child);
                });
            }
            else if (prefabInfo) {
                if (!prefabInfo.instance) {
                    uuids.push(node.uuid);
                    node.children.forEach((child) => {
                        collectUuids(child);
                    });
                }
            }
        }
        if (node) {
            uuids.push(uuid);
            node.children.forEach((child) => {
                collectUuids(child);
            });
        }
        return uuids;
    }
    /**
     * 解除PrefabInstance对PrefabAsset的关联
     * @param nodeUUID 节点或节点的UUID
     * @param removeNested 是否递归的解除子节点PrefabInstance
     */
    unWrapPrefabInstance(nodeUUID, removeNested) {
        return node_1.nodeOperation.unWrapPrefabInstance(nodeUUID, removeNested);
    }
    // 在Prefab编辑模式下不能移除prefabInfo，只需要移除instance
    unWrapPrefabInstanceInPrefabMode(nodeUUID, removeNested) {
        return node_1.nodeOperation.unWrapPrefabInstanceInPrefabMode(nodeUUID, removeNested);
    }
    /**
     * 将一个PrefabInstance的数据应用到对应的Asset资源上
     * @param nodeUUID uuid
     */
    async applyPrefab(nodeUUID) {
        return await node_1.nodeOperation.applyPrefab(nodeUUID);
    }
    /// /////////////////////
    // components operation
    ////////////////////////
    onAddComponent(comp) {
        component_1.componentOperation.onAddComponent(comp);
    }
    onComponentAdded(comp) {
        component_1.componentOperation.onComponentAdded(comp);
    }
    // 编辑器主动删除Component时调用
    onRemoveComponentInGeneralMode(comp, rootNode) {
        component_1.componentOperation.onRemoveComponentInGeneralMode(comp, rootNode);
    }
    // Component被删除时调用，当根节点删除时，所有子节点的Component删除事件也会触发到这里
    onComponentRemovedInGeneralMode(comp, rootNode) {
        component_1.componentOperation.onComponentRemovedInGeneralMode(comp, rootNode);
    }
    async revertRemovedComponent(nodeUUID, fileID) {
        await component_1.componentOperation.revertRemovedComponent(nodeUUID, fileID);
    }
    async applyRemovedComponent(nodeUUID, fileID) {
        await component_1.componentOperation.applyRemovedComponent(nodeUUID, fileID);
    }
    async onAssetChanged(uuid) {
        // prefab 资源的变动，softReload场景
        if (node_1.nodeOperation.assetToNodesMap.has(uuid) && await core_1.Service.Editor.hasOpen()) {
            clearTimeout(this._softReloadTimer);
            this._softReloadTimer = setTimeout(async () => {
                await core_1.Service.Editor.reload({});
            }, 500);
        }
    }
    async onAssetDeleted(uuid) {
        if (node_1.nodeOperation.assetToNodesMap.has(uuid) && await core_1.Service.Editor.hasOpen()) {
            clearTimeout(this._softReloadTimer);
            this._softReloadTimer = setTimeout(async () => {
                await core_1.Service.Editor.reload({});
            }, 500);
        }
    }
    /**
     * 将一个节点恢复到关联的 prefab 的状态
     * @param {*} nodeUuid
     */
    revert(nodeUuid) { }
    /**
     * 将一个节点的修改，应用到关联的 prefab 上
     * @param {*} nodeUuid
     */
    sync(nodeUuid) { }
    createNodeFromPrefabAsset(asset) {
        const node = (0, cc_1.instantiate)(asset);
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            console.error('Not a Prefab Asset:', asset.uuid);
            return null;
        }
        if (!prefabInfo.instance) {
            prefabInfo.instance = utils_1.prefabUtils.createPrefabInstance();
        }
        return node;
    }
    // TODO: apply单个属性的override到prefabAsset
    filterChildOfAssetOfPrefabInstance(uuids, operationTips) {
        if (!Array.isArray(uuids)) {
            uuids = [uuids];
        }
        const filterUUIDs = [];
        for (const uuid of uuids) {
            const node = EditorExtends.Node.getNode(uuid);
            // 增加容错
            if (!node) {
                continue;
            }
            // 是当前环境下的mountedChildren，就不算是资源里的
            if (utils_1.prefabUtils.isOutmostPrefabInstanceMountedChildren(node)) {
                filterUUIDs.push(uuid);
                continue;
            }
            if (!utils_1.prefabUtils.isPrefabInstanceRoot(node) && utils_1.prefabUtils.isPartOfAssetInPrefabInstance(node)) {
                console.warn(`Node [${node.name}] is a prefab child of prefabInstance [${node['_prefab']?.root?.name}], ${operationTips}`);
                // 消除其它面板的等待操作，例如hierarchy操作节点时会先进入等待状态，如果没有node的change消息，就会一直处于等待状态。
                core_1.ServiceEvents.broadcast('scene:change-node', node.uuid);
                continue;
            }
            filterUUIDs.push(uuid);
        }
        return filterUUIDs;
    }
    filterPartOfPrefabAsset(uuids, operationTips) {
        if (!Array.isArray(uuids)) {
            uuids = [uuids];
        }
        const filterUUIDs = [];
        for (const uuid of uuids) {
            const node = EditorExtends.Node.getNode(uuid);
            // 增加容错
            if (!node) {
                continue;
            }
            if (utils_1.prefabUtils.isPartOfAssetInPrefabInstance(node)) {
                console.warn(`Node [${node.name}] is part of prefabInstance [${node['_prefab']?.root?.name}], ${operationTips}`);
                // 消除其它面板的等待操作，例如hierarchy操作节点时会先进入等待状态，如果没有node的change消息，就会一直处于等待状态。
                core_1.ServiceEvents.broadcast('scene:change-node', node.uuid);
                continue;
            }
            filterUUIDs.push(uuid);
        }
        return filterUUIDs;
    }
    // PrefabInstance的Prefab子节点不能删除
    filterChildOfPrefabAssetWhenRemoveNode(uuids) {
        return this.filterChildOfAssetOfPrefabInstance(uuids, 'it\'s not allowed to delete in current context, you can delete it in it\'s prefabAsset or \
        do it after unlink prefab from root node');
    }
    filterChildOfPrefabAssetWhenSetParent(uuids) {
        return this.filterChildOfAssetOfPrefabInstance(uuids, 'it\'s not allowed to change parent in current context, you can modify it in it\'s prefabAsset or \
        do it after unlink prefab from root node');
    }
    canModifySibling(uuid, target, offset) {
        // 不需要移动
        if (offset === 0) {
            return false;
        }
        // 传入的是一个父节点ID
        const node = EditorExtends.Node.getNode(uuid);
        // 增加容错
        if (!node) {
            return false;
        }
        // 保处理在PrefabInstance下的属于PrefabAsset中的节点
        if (node['_prefab'] && utils_1.prefabUtils.isPartOfPrefabAsset(node) && node['_prefab']?.root?.['_prefab']?.instance && node.children) {
            // 过滤在hierarchy隐藏的节点
            const filterHiddenChildren = node.children.filter((child) => !(child.objFlags & cc.Object.Flags.HideInHierarchy));
            const child = node.children[target];
            if (!child) {
                return false;
            }
            let isAddedChild = true;
            if (child['_prefab']) {
                const prefabState = utils_1.prefabUtils.getPrefabStateInfo(child);
                isAddedChild = prefabState.isAddedChild;
                // 如果要移动的节点是一个Prefab的子节点
                if (!isAddedChild) {
                    console.warn(`Node [${child.name}] is a prefab child of prefabInstance [${child['_prefab'].root?.name}], \
                    it's not allowed to modify hierarchy in current context, you can modify it in it's prefabAsset or do it after unlink prefab from root node`);
                    // 消除其它面板的等待操作，例如hierarchy操作节点时会先进入等待状态，如果没有node的change消息，就会一直处于等待状态。
                    core_1.ServiceEvents.broadcast('scene:change-node', child.uuid);
                    return false;
                }
            }
            // 找出要移动的节点在没有过滤掉隐藏节点的场景中的位置
            const targetChild = filterHiddenChildren[target + offset];
            if (isAddedChild && targetChild['_prefab']) {
                console.warn(`Node [${targetChild.name}] is a prefab child of prefabInstance [${targetChild['_prefab'].root?.name}], \
                it's not allowed to modify hierarchy in current context, you can modify it in it's prefabAsset or do it after unlink prefab from root node`);
                // 消除其它面板的等待操作，例如hierarchy操作节点时会先进入等待状态，如果没有node的change消息，就会一直处于等待状态。
                core_1.ServiceEvents.broadcast('scene:change-node', child.uuid);
                return false;
            }
        }
        return true;
    }
    filterPartOfPrefabAssetWhenCreateComponent(uuids) {
        return this.filterPartOfPrefabAsset(uuids, 'it\'s not allow to add component in current context currently, you can add component in it\'s prefabAsset or \
        do it after unlink prefab from root node');
    }
    filterPartOfPrefabAssetWhenRemoveComponent(uuids) {
        return this.filterPartOfPrefabAsset(uuids, 'it\'s not allow to remove component in current context currently, you can remove component in it\'s prefabAsset or \
        do it after unlink prefab from root node');
    }
    /**
     * 暴力遍历root所有属性，找到rule返回true的路径
     * 比如找Scene节点的路径，rule = (obj)=> return obj.globals
     * @param root 根节点
     * @param rule 判断函数
     * @returns
     */
    findPathWithRule(root, rule) {
        const path = [];
        const cache = new Map();
        const walk = function (obj, prekey) {
            const keys = Object.keys(obj);
            keys.forEach(key => {
                if (typeof (obj[key]) === 'object' && obj[key]) {
                    // @ts-ignore
                    if (!cache.get(obj[key])) {
                        cache.set(obj[key], true);
                        if (rule(obj[key])) {
                            console.log('找到了', prekey + '|' + key);
                            path.push(prekey + '|' + key);
                        }
                        else {
                            walk(obj[key], prekey + '|' + key);
                        }
                    }
                }
            });
        };
        walk(root, '');
        return path;
    }
};
exports.PrefabService = PrefabService;
exports.PrefabService = PrefabService = __decorate([
    (0, core_1.register)('Prefab')
], PrefabService);
exports.default = new PrefabService();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJlZmFiLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvc2NlbmUtcHJvY2Vzcy9zZXJ2aWNlL3ByZWZhYi50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7QUFBQSxpQ0FBdUU7QUFDdkUsMkJBQXlEO0FBQ3pELGtEQUF3RDtBQUN4RCx3Q0FBOEM7QUFDOUMsMENBQTZDO0FBYzdDLDhEQUE4RjtBQUM5Rix5Q0FBMkM7QUFDM0MsZ0NBQTZCO0FBR3RCLElBQU0sYUFBYSxHQUFuQixNQUFNLGFBQWMsU0FBUSxrQkFBMEI7SUFFakQsZ0JBQWdCLEdBQVEsSUFBSSxDQUFDO0lBQzdCLE1BQU0sR0FBRyxtQkFBVyxDQUFDO0lBRXRCLElBQUksS0FBSyxDQUFDO0lBRWpCOztPQUVHO0lBQ0gsS0FBSyxDQUFDLG9CQUFvQixDQUFDLE1BQW1DO1FBQzFELElBQUksQ0FBQztZQUVELElBQUEsNENBQTBCLEVBQUMsTUFBTSxDQUFDLENBQUM7WUFFbkMsTUFBTSxRQUFRLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyx3QkFBd0IsQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLENBQUM7WUFFOUUsTUFBTSxTQUFTLEdBQUcsTUFBTSxTQUFHLENBQUMsV0FBVyxFQUFFLENBQUMsT0FBTyxDQUFDLGNBQWMsRUFBRSxnQkFBZ0IsRUFBRSxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDO1lBQ3BHLElBQUksQ0FBQyxNQUFNLENBQUMsU0FBUyxJQUFJLFNBQVMsSUFBSSxTQUFTLENBQUMsSUFBSSxLQUFLLFdBQVcsRUFBRSxDQUFDO2dCQUNuRSxNQUFNLElBQUksS0FBSyxDQUFDLFFBQVEsU0FBUyxDQUFDLEdBQUcsTUFBTSxDQUFDLENBQUM7WUFDakQsQ0FBQztZQUVELE1BQU0sSUFBSSxHQUFnQixNQUFNLElBQUksQ0FBQyx5QkFBeUIsQ0FBQyxRQUFRLEVBQUUsTUFBTSxDQUFDLEtBQUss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ZVksc0NBQWE7d0JBQWIsYUFBYTtJQUR6QixJQUFBLGVBQVEsRUFBQyxRQUFRLENBQUM7R0FDTixhQUFhLENBMGV6QjtBQUVELGtCQUFlLElBQUksYUFBYSxFQUFFLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBCYXNlU2VydmljZSwgcmVnaXN0ZXIsIFNlcnZpY2UsIFNlcnZpY2VFdmVudHMgfSBmcm9tICcuL2NvcmUnO1xuaW1wb3J0IHsgQ29tcG9uZW50LCBpbnN0YW50aWF0ZSwgTm9kZSwgU2NlbmUgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBjb21wb25lbnRPcGVyYXRpb24gfSBmcm9tICcuL3ByZWZhYi9jb21wb25lbnQnO1xuaW1wb3J0IHsgbm9kZU9wZXJhdGlvbiB9IGZyb20gJy4vcHJlZmFiL25vZGUnO1xuaW1wb3J0IHsgcHJlZmFiVXRpbHMgfSBmcm9tICcuL3ByZWZhYi91dGlscyc7XG5pbXBvcnQgdHlwZSB7XG4gICAgSUFwcGx5UHJlZmFiQ2hhbmdlc1BhcmFtcyxcbiAgICBJQ2hhbmdlTm9kZU9wdGlvbnMsXG4gICAgSUNyZWF0ZVByZWZhYkZyb21Ob2RlUGFyYW1zLFxuICAgIElHZXRQcmVmYWJJbmZvUGFyYW1zLFxuICAgIElJc1ByZWZhYkluc3RhbmNlUGFyYW1zLFxuICAgIElOb2RlLFxuICAgIElQcmVmYWJFdmVudHMsXG4gICAgSVByZWZhYkluZm8sXG4gICAgSVByZWZhYlNlcnZpY2UsXG4gICAgSVJldmVydFRvUHJlZmFiUGFyYW1zLFxuICAgIElVbnBhY2tQcmVmYWJJbnN0YW5jZVBhcmFtcyxcbn0gZnJvbSAnLi4vLi4vY29tbW9uJztcbmltcG9ydCB7IHZhbGlkYXRlQ3JlYXRlUHJlZmFiUGFyYW1zLCB2YWxpZGF0ZU5vZGVQYXRoUGFyYW1zIH0gZnJvbSAnLi9wcmVmYWIvdmFsaWRhdGUtcGFyYW1zJztcbmltcG9ydCB7IHNjZW5lVXRpbHMgfSBmcm9tICcuL3NjZW5lL3V0aWxzJztcbmltcG9ydCB7IFJwYyB9IGZyb20gJy4uL3JwYyc7XG5cbkByZWdpc3RlcignUHJlZmFiJylcbmV4cG9ydCBjbGFzcyBQcmVmYWJTZXJ2aWNlIGV4dGVuZHMgQmFzZVNlcnZpY2U8SVByZWZhYkV2ZW50cz4gaW1wbGVtZW50cyBJUHJlZmFiU2VydmljZSB7XG5cbiAgICBwcml2YXRlIF9zb2Z0UmVsb2FkVGltZXI6IGFueSA9IG51bGw7XG4gICAgcHJpdmF0ZSBfdXRpbHMgPSBwcmVmYWJVdGlscztcblxuICAgIHB1YmxpYyBpbml0KCkgeyB9XG5cbiAgICAvKipcbiAgICAgKiDlsIboioLngrnovazmjaLkuLrpooTliLbkvZPotYTmupBcbiAgICAgKi9cbiAgICBhc3luYyBjcmVhdGVQcmVmYWJGcm9tTm9kZShwYXJhbXM6IElDcmVhdGVQcmVmYWJGcm9tTm9kZVBhcmFtcyk6IFByb21pc2U8SU5vZGU+IHtcbiAgICAgICAgdHJ5IHtcblxuICAgICAgICAgICAgdmFsaWRhdGVDcmVhdGVQcmVmYWJQYXJhbXMocGFyYW1zKTtcblxuICAgICAgICAgICAgY29uc3Qgbm9kZVV1aWQgPSBFZGl0b3JFeHRlbmRzLk5vZGUuZ2V0Tm9kZVV1aWRCeVBhdGhPclRocm93KHBhcmFtcy5ub2RlUGF0aCk7XG5cbiAgICAgICAgICAgIGNvbnN0IGFzc2V0SW5mbyA9IGF3YWl0IFJwYy5nZXRJbnN0YW5jZSgpLnJlcXVlc3QoJ2Fzc2V0TWFuYWdlcicsICdxdWVyeUFzc2V0SW5mbycsIFtwYXJhbXMuZGJVUkxdKTtcbiAgICAgICAgICAgIGlmICghcGFyYW1zLm92ZXJ3cml0ZSAmJiBhc3NldEluZm8gJiYgYXNzZXRJbmZvLnR5cGUgPT09ICdjYy5QcmVmYWInKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGDlt7LmnInlkIzlkI0gJHthc3NldEluZm8udXJsfSDpooTliLbkvZNgKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3Qgbm9kZTogTm9kZSB8IG51bGwgPSBhd2FpdCB0aGlzLmNyZWF0ZVByZWZhYkFzc2V0RnJvbU5vZGUobm9kZVV1aWQsIHBhcmFtcy5kYlVSTCwge1xuICAgICAgICAgICAgICAgIG92ZXJ3cml0ZTogISFwYXJhbXMub3ZlcndyaXRlLFxuICAgICAgICAgICAgICAgIHVuZG86IHRydWUsXG4gICAgICAgICAgICB9KTtcblxuICAgICAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCfliJvlu7rpooTliLbkvZPotYTmupDlpLHotKXvvIzov5Tlm57nu5PmnpzkuLogbnVsbCcpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHNjZW5lVXRpbHMuZ2VuZXJhdGVOb2RlSW5mbyhub2RlLCBmYWxzZSk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYOWIm+W7uumihOWItuS9k+Wksei0pTog6IqC54K56Lev5b6EOiAke3BhcmFtcy5ub2RlUGF0aH0g6LWE5rqQIFVSTDogJHtwYXJhbXMuZGJVUkx9IOmUmeivr+S/oeaBrzpgLCBlKTtcbiAgICAgICAgICAgIHRocm93IGU7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDlsIboioLngrnnmoTkv67mlLnlupTnlKjlm57pooTliLbkvZPotYTmupBcbiAgICAgKi9cbiAgICBhc3luYyBhcHBseVByZWZhYkNoYW5nZXMocGFyYW1zOiBJQXBwbHlQcmVmYWJDaGFuZ2VzUGFyYW1zKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YWxpZGF0ZU5vZGVQYXRoUGFyYW1zKHBhcmFtcyk7XG5cbiAgICAgICAgICAgIGNvbnN0IG5vZGUgPSBFZGl0b3JFeHRlbmRzLk5vZGUuZ2V0Tm9kZUJ5UGF0aE9yVGhyb3cocGFyYW1zLm5vZGVQYXRoKTtcbiAgICAgICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIobm9kZSk7XG4gICAgICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYOivpeiKgueCuSAnJHtwYXJhbXMubm9kZVBhdGh9JyDkuI3mmK/pooTliLbkvZNgKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgYXdhaXQgdGhpcy5hcHBseVByZWZhYihub2RlLnV1aWQpO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYOW6lOeUqOWbnumihOWItuS9k+i1hOa6kOWksei0pTog6IqC54K56Lev5b6EOiAke3BhcmFtcy5ub2RlUGF0aH0g6ZSZ6K+v5L+h5oGvOmAsIGUpO1xuICAgICAgICAgICAgdGhyb3cgZTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOmHjee9ruiKgueCueWIsOmihOWItuS9k+WOn+Wni+eKtuaAgVxuICAgICAqL1xuICAgIGFzeW5jIHJldmVydFRvUHJlZmFiKHBhcmFtczogSVJldmVydFRvUHJlZmFiUGFyYW1zKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YWxpZGF0ZU5vZGVQYXRoUGFyYW1zKHBhcmFtcyk7XG4gICAgICAgICAgICBjb25zdCBub2RlID0gRWRpdG9yRXh0ZW5kcy5Ob2RlLmdldE5vZGVCeVBhdGhPclRocm93KHBhcmFtcy5ub2RlUGF0aCk7XG4gICAgICAgICAgICByZXR1cm4gYXdhaXQgdGhpcy5yZXZlcnRQcmVmYWIobm9kZSk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYOmHjee9ruiKgueCueWIsOmihOWItuS9k+WOn+Wni+eKtuaAgeWksei0pe+8muiKgueCuei3r+W+hCAke3BhcmFtcy5ub2RlUGF0aH0g6ZSZ6K+v5L+h5oGvOmAsIGUpO1xuICAgICAgICAgICAgdGhyb3cgZTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOino+iApumihOWItuS9k+WunuS+i++8jOS9v+WFtuaIkOS4uuaZrumAmuiKgueCuVxuICAgICAqL1xuICAgIGFzeW5jIHVucGFja1ByZWZhYkluc3RhbmNlKHBhcmFtczogSVVucGFja1ByZWZhYkluc3RhbmNlUGFyYW1zKTogUHJvbWlzZTxJTm9kZT4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFsaWRhdGVOb2RlUGF0aFBhcmFtcyhwYXJhbXMpO1xuICAgICAgICAgICAgY29uc3Qgbm9kZSA9IEVkaXRvckV4dGVuZHMuTm9kZS5nZXROb2RlQnlQYXRoT3JUaHJvdyhwYXJhbXMubm9kZVBhdGgpO1xuXG4gICAgICAgICAgICBpZiAoIXByZWZhYlV0aWxzLmdldFByZWZhYihub2RlKT8uaW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYCR7cGFyYW1zLm5vZGVQYXRofSDmmK/mma7pgJroioLngrlgKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgdGhpcy51bldyYXBQcmVmYWJJbnN0YW5jZShub2RlLnV1aWQsICEhcGFyYW1zLnJlY3Vyc2l2ZSk7XG4gICAgICAgICAgICByZXR1cm4gc2NlbmVVdGlscy5nZW5lcmF0ZU5vZGVJbmZvKG5vZGUsIHRydWUpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGDop6PogKbkuLrmma7pgJroioLngrnlpLHotKXvvJroioLngrnot6/lvoQgJHtwYXJhbXMubm9kZVBhdGh9IOaYr+WQpumAkuW9kjogJHtwYXJhbXMucmVjdXJzaXZlfSDplJnor6/kv6Hmga86YCwgZSk7XG4gICAgICAgICAgICB0aHJvdyBlO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5qOA5p+l6IqC54K55piv5ZCm5Li66aKE5Yi25L2T5a6e5L6LXG4gICAgICovXG4gICAgYXN5bmMgaXNQcmVmYWJJbnN0YW5jZShwYXJhbXM6IElJc1ByZWZhYkluc3RhbmNlUGFyYW1zKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBub2RlID0gRWRpdG9yRXh0ZW5kcy5Ob2RlLmdldE5vZGVCeVBhdGhPclRocm93KHBhcmFtcy5ub2RlUGF0aCk7XG4gICAgICAgICAgICByZXR1cm4gISFwcmVmYWJVdGlscy5nZXRQcmVmYWIobm9kZSk/Lmluc3RhbmNlO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGDmo4Dmn6XoioLngrnmmK/lkKbpooTliLbkvZPlrp7kvovlpLHotKXvvJroioLngrnot6/lvoQgJHtwYXJhbXMubm9kZVBhdGh9IOmUmeivr+S/oeaBrzpgLCBlKTtcbiAgICAgICAgICAgIHRocm93IGU7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5boioLngrnnmoTpooTliLbkvZPkv6Hmga9cbiAgICAgKi9cbiAgICBhc3luYyBnZXRQcmVmYWJJbmZvKHBhcmFtczogSUdldFByZWZhYkluZm9QYXJhbXMpOiBQcm9taXNlPElQcmVmYWJJbmZvIHwgbnVsbD4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3Qgbm9kZSA9IEVkaXRvckV4dGVuZHMuTm9kZS5nZXROb2RlQnlQYXRoT3JUaHJvdyhwYXJhbXMubm9kZVBhdGgpO1xuICAgICAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihub2RlKTtcbiAgICAgICAgICAgIGlmICghcHJlZmFiSW5mbykge1xuICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHNjZW5lVXRpbHMuZ2VuZXJhdGVQcmVmYWJJbmZvKHByZWZhYkluZm8pIGFzIElQcmVmYWJJbmZvO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGDojrflj5boioLngrnnmoTpooTliLbkvZPkv6Hmga/lpLHotKXvvJroioLngrnot6/lvoQgJHtwYXJhbXMubm9kZVBhdGh9IOmUmeivr+S/oeaBrzpgLCBlKTtcbiAgICAgICAgICAgIHRocm93IGU7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvLy8vLy8vLy8vLy8vLy8vLy8vLy8vLy8vXG4gICAgLy8gbm9kZSBvcGVyYXRpb25cbiAgICAvLy8vLy8vLy8vLy8vLy8vLy8vLy8vLy9cbiAgICBwdWJsaWMgb25FZGl0b3JPcGVuZWQoKSB7XG4gICAgICAgIG5vZGVPcGVyYXRpb24ub25TY2VuZU9wZW5lZCgpO1xuICAgIH1cblxuICAgIHB1YmxpYyBvbk5vZGVSZW1vdmVkKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgbm9kZU9wZXJhdGlvbi5vbk5vZGVSZW1vdmVkKG5vZGUpO1xuICAgIH1cblxuICAgIHB1YmxpYyBvbk5vZGVDaGFuZ2VkSW5HZW5lcmFsTW9kZShub2RlOiBOb2RlLCBvcHRzOiBJQ2hhbmdlTm9kZU9wdGlvbnMsIHJvb3Q6IE5vZGUgfCBTY2VuZSB8IG51bGwpIHtcbiAgICAgICAgbm9kZU9wZXJhdGlvbi5vbk5vZGVDaGFuZ2VkSW5HZW5lcmFsTW9kZShub2RlLCBvcHRzLCByb290KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgb25BZGROb2RlKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgbm9kZU9wZXJhdGlvbi5vbkFkZE5vZGUobm9kZSk7XG4gICAgfVxuXG4gICAgcHVibGljIG9uTm9kZUFkZGVkKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgbm9kZU9wZXJhdGlvbi5vbk5vZGVBZGRlZChub2RlKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgb25Ob2RlQ2hhbmdlZChub2RlOiBOb2RlLCBvcHRzOiBJQ2hhbmdlTm9kZU9wdGlvbnMgPSB7fSkge1xuICAgICAgICB0aGlzLm9uTm9kZUNoYW5nZWRJbkdlbmVyYWxNb2RlKG5vZGUsIG9wdHMsIFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCkpO1xuICAgIH1cblxuICAgIHB1YmxpYyBvblNldFByb3BlcnR5Q29tcG9uZW50KGNvbXA6IENvbXBvbmVudCwgb3B0czogSUNoYW5nZU5vZGVPcHRpb25zID0ge30pIHtcbiAgICAgICAgdGhpcy5vbk5vZGVDaGFuZ2VkSW5HZW5lcmFsTW9kZShjb21wLm5vZGUsIG9wdHMsIFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCkpO1xuICAgIH1cblxuICAgIHB1YmxpYyByZW1vdmVQcmVmYWJJbmZvRnJvbU5vZGUobm9kZTogTm9kZSwgcmVtb3ZlTmVzdGVkPzogYm9vbGVhbikge1xuICAgICAgICBub2RlT3BlcmF0aW9uLnJlbW92ZVByZWZhYkluZm9Gcm9tTm9kZShub2RlLCByZW1vdmVOZXN0ZWQpO1xuICAgIH1cblxuICAgIHB1YmxpYyBjaGVja1RvUmVtb3ZlVGFyZ2V0T3ZlcnJpZGUoc291cmNlOiBOb2RlIHwgQ29tcG9uZW50LCByb290OiBOb2RlIHwgU2NlbmUgfCBudWxsKSB7XG4gICAgICAgIHByZWZhYlV0aWxzLmNoZWNrVG9SZW1vdmVUYXJnZXRPdmVycmlkZShzb3VyY2UsIHJvb3QpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS7juS4gOS4quiKgueCueeUn+aIkOS4gOS4qlByZWZhYkFzc2V0XG4gICAgICogQHBhcmFtIG5vZGVVVUlEXG4gICAgICogQHBhcmFtIHVybFxuICAgICAqIEBwYXJhbSBvcHRpb25zXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGNyZWF0ZVByZWZhYkFzc2V0RnJvbU5vZGUobm9kZVVVSUQ6IHN0cmluZywgdXJsOiBzdHJpbmcsIG9wdGlvbnMgPSB7IHVuZG86IHRydWUsIG92ZXJ3cml0ZTogdHJ1ZSB9KTogUHJvbWlzZTxOb2RlIHwgbnVsbD4ge1xuICAgICAgICByZXR1cm4gYXdhaXQgbm9kZU9wZXJhdGlvbi5jcmVhdGVQcmVmYWJBc3NldEZyb21Ob2RlKG5vZGVVVUlELCB1cmwsIG9wdGlvbnMpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWwhuS4gOS4qiBub2RlIOS4juS4gOS4qiBwcmVmYWIg5YWz6IGU5Yiw5LiA6LW3XG4gICAgICogQHBhcmFtIG5vZGVVVUlEXG4gICAgICogQHBhcmFtIHsqfSBhc3NldFV1aWQg5YWz6IGU55qE6LWE5rqQXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGxpbmtOb2RlV2l0aFByZWZhYkFzc2V0KG5vZGVVVUlEOiBzdHJpbmcgfCBOb2RlLCBhc3NldFV1aWQ6IHN0cmluZyB8IGFueSkge1xuICAgICAgICBhd2FpdCBub2RlT3BlcmF0aW9uLmxpbmtOb2RlV2l0aFByZWZhYkFzc2V0KG5vZGVVVUlELCBhc3NldFV1aWQpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS7juS4gOS4quiKgueCueeUn+aIkCBwcmVmYWLmlbDmja5cbiAgICAgKiDov5Tlm57luo/liJfljJbmlbDmja5cbiAgICAgKiBAcGFyYW0geyp9IG5vZGVVVUlEXG4gICAgICovXG4gICAgcHVibGljIGdlbmVyYXRlUHJlZmFiRGF0YUZyb21Ob2RlKG5vZGVVVUlEOiBzdHJpbmcgfCBOb2RlKSB7XG4gICAgICAgIHJldHVybiBwcmVmYWJVdGlscy5nZW5lcmF0ZVByZWZhYkRhdGFGcm9tTm9kZShub2RlVVVJRCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6L+Y5Y6f5LiA5LiqUHJlZmFiSW5zdGFuY2XnmoTmlbDmja7kuLrlroPmiYDlhbPogZTnmoRQcmVmYWJBc3NldFxuICAgICAqIEBwYXJhbSBub2RlVVVJRCBub2RlXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIHJldmVydFByZWZhYihub2RlVVVJRDogTm9kZSB8IHN0cmluZykge1xuICAgICAgICByZXR1cm4gbm9kZU9wZXJhdGlvbi5yZXZlcnRQcmVmYWIobm9kZVVVSUQpO1xuICAgIH1cblxuICAgIC8vIOiOt+WPlnVubGlua1ByZWZhYuS8muW9seWTjeWIsOeahHV1aWRcbiAgICBwdWJsaWMgZ2V0VW5saW5rTm9kZVV1aWRzKHV1aWQ6IHN0cmluZywgcmVtb3ZlTmVzdGVkPzogYm9vbGVhbik6IHN0cmluZ1tdIHtcbiAgICAgICAgY29uc3QgdXVpZHM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGNvbnN0IG5vZGUgPSBFZGl0b3JFeHRlbmRzLk5vZGUuZ2V0Tm9kZSh1dWlkKTtcbiAgICAgICAgZnVuY3Rpb24gY29sbGVjdFV1aWRzKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIobm9kZSk7XG4gICAgICAgICAgICBpZiAocmVtb3ZlTmVzdGVkKSB7XG4gICAgICAgICAgICAgICAgdXVpZHMucHVzaChub2RlLnV1aWQpO1xuICAgICAgICAgICAgICAgIG5vZGUuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29sbGVjdFV1aWRzKGNoaWxkKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAocHJlZmFiSW5mbykge1xuICAgICAgICAgICAgICAgIGlmICghcHJlZmFiSW5mby5pbnN0YW5jZSkge1xuICAgICAgICAgICAgICAgICAgICB1dWlkcy5wdXNoKG5vZGUudXVpZCk7XG4gICAgICAgICAgICAgICAgICAgIG5vZGUuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbGxlY3RVdWlkcyhjaGlsZCk7XG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAobm9kZSkge1xuICAgICAgICAgICAgdXVpZHMucHVzaCh1dWlkKTtcbiAgICAgICAgICAgIG5vZGUuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQpID0+IHtcbiAgICAgICAgICAgICAgICBjb2xsZWN0VXVpZHMoY2hpbGQpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHV1aWRzO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOino+mZpFByZWZhYkluc3RhbmNl5a+5UHJlZmFiQXNzZXTnmoTlhbPogZRcbiAgICAgKiBAcGFyYW0gbm9kZVVVSUQg6IqC54K55oiW6IqC54K555qEVVVJRFxuICAgICAqIEBwYXJhbSByZW1vdmVOZXN0ZWQg5piv5ZCm6YCS5b2S55qE6Kej6Zmk5a2Q6IqC54K5UHJlZmFiSW5zdGFuY2VcbiAgICAgKi9cbiAgICBwdWJsaWMgdW5XcmFwUHJlZmFiSW5zdGFuY2Uobm9kZVVVSUQ6IHN0cmluZywgcmVtb3ZlTmVzdGVkPzogYm9vbGVhbikge1xuICAgICAgICByZXR1cm4gbm9kZU9wZXJhdGlvbi51bldyYXBQcmVmYWJJbnN0YW5jZShub2RlVVVJRCwgcmVtb3ZlTmVzdGVkKTtcbiAgICB9XG5cbiAgICAvLyDlnKhQcmVmYWLnvJbovpHmqKHlvI/kuIvkuI3og73np7vpmaRwcmVmYWJJbmZv77yM5Y+q6ZyA6KaB56e76ZmkaW5zdGFuY2VcbiAgICBwdWJsaWMgdW5XcmFwUHJlZmFiSW5zdGFuY2VJblByZWZhYk1vZGUobm9kZVVVSUQ6IHN0cmluZyB8IE5vZGUsIHJlbW92ZU5lc3RlZD86IGJvb2xlYW4pIHtcbiAgICAgICAgcmV0dXJuIG5vZGVPcGVyYXRpb24udW5XcmFwUHJlZmFiSW5zdGFuY2VJblByZWZhYk1vZGUobm9kZVVVSUQsIHJlbW92ZU5lc3RlZCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5bCG5LiA5LiqUHJlZmFiSW5zdGFuY2XnmoTmlbDmja7lupTnlKjliLDlr7nlupTnmoRBc3NldOi1hOa6kOS4ilxuICAgICAqIEBwYXJhbSBub2RlVVVJRCB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGFwcGx5UHJlZmFiKG5vZGVVVUlEOiBzdHJpbmcpIHtcbiAgICAgICAgcmV0dXJuIGF3YWl0IG5vZGVPcGVyYXRpb24uYXBwbHlQcmVmYWIobm9kZVVVSUQpO1xuICAgIH1cblxuICAgIC8vLyAvLy8vLy8vLy8vLy8vLy8vLy8vLy9cbiAgICAvLyBjb21wb25lbnRzIG9wZXJhdGlvblxuICAgIC8vLy8vLy8vLy8vLy8vLy8vLy8vLy8vL1xuICAgIHB1YmxpYyBvbkFkZENvbXBvbmVudChjb21wOiBDb21wb25lbnQpIHtcbiAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLm9uQWRkQ29tcG9uZW50KGNvbXApO1xuICAgIH1cblxuICAgIHB1YmxpYyBvbkNvbXBvbmVudEFkZGVkKGNvbXA6IENvbXBvbmVudCkge1xuICAgICAgICBjb21wb25lbnRPcGVyYXRpb24ub25Db21wb25lbnRBZGRlZChjb21wKTtcbiAgICB9XG5cbiAgICAvLyDnvJbovpHlmajkuLvliqjliKDpmaRDb21wb25lbnTml7bosIPnlKhcbiAgICBwdWJsaWMgb25SZW1vdmVDb21wb25lbnRJbkdlbmVyYWxNb2RlKGNvbXA6IENvbXBvbmVudCwgcm9vdE5vZGU6IE5vZGUgfCBTY2VuZSB8IG51bGwpIHtcbiAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLm9uUmVtb3ZlQ29tcG9uZW50SW5HZW5lcmFsTW9kZShjb21wLCByb290Tm9kZSk7XG4gICAgfVxuXG4gICAgLy8gQ29tcG9uZW506KKr5Yig6Zmk5pe26LCD55So77yM5b2T5qC56IqC54K55Yig6Zmk5pe277yM5omA5pyJ5a2Q6IqC54K555qEQ29tcG9uZW505Yig6Zmk5LqL5Lu25Lmf5Lya6Kem5Y+R5Yiw6L+Z6YeMXG4gICAgcHVibGljIG9uQ29tcG9uZW50UmVtb3ZlZEluR2VuZXJhbE1vZGUoY29tcDogQ29tcG9uZW50LCByb290Tm9kZTogTm9kZSB8IFNjZW5lIHwgbnVsbCkge1xuICAgICAgICBjb21wb25lbnRPcGVyYXRpb24ub25Db21wb25lbnRSZW1vdmVkSW5HZW5lcmFsTW9kZShjb21wLCByb290Tm9kZSk7XG4gICAgfVxuXG4gICAgcHVibGljIGFzeW5jIHJldmVydFJlbW92ZWRDb21wb25lbnQobm9kZVVVSUQ6IHN0cmluZywgZmlsZUlEOiBzdHJpbmcpIHtcbiAgICAgICAgYXdhaXQgY29tcG9uZW50T3BlcmF0aW9uLnJldmVydFJlbW92ZWRDb21wb25lbnQobm9kZVVVSUQsIGZpbGVJRCk7XG4gICAgfVxuXG4gICAgcHVibGljIGFzeW5jIGFwcGx5UmVtb3ZlZENvbXBvbmVudChub2RlVVVJRDogc3RyaW5nLCBmaWxlSUQ6IHN0cmluZykge1xuICAgICAgICBhd2FpdCBjb21wb25lbnRPcGVyYXRpb24uYXBwbHlSZW1vdmVkQ29tcG9uZW50KG5vZGVVVUlELCBmaWxlSUQpO1xuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyBvbkFzc2V0Q2hhbmdlZCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgLy8gcHJlZmFiIOi1hOa6kOeahOWPmOWKqO+8jHNvZnRSZWxvYWTlnLrmma9cbiAgICAgICAgaWYgKG5vZGVPcGVyYXRpb24uYXNzZXRUb05vZGVzTWFwLmhhcyh1dWlkKSAmJiBhd2FpdCBTZXJ2aWNlLkVkaXRvci5oYXNPcGVuKCkpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLl9zb2Z0UmVsb2FkVGltZXIpO1xuICAgICAgICAgICAgdGhpcy5fc29mdFJlbG9hZFRpbWVyID0gc2V0VGltZW91dChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICAgICAgYXdhaXQgU2VydmljZS5FZGl0b3IucmVsb2FkKHt9KTtcbiAgICAgICAgICAgIH0sIDUwMCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgb25Bc3NldERlbGV0ZWQodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIGlmIChub2RlT3BlcmF0aW9uLmFzc2V0VG9Ob2Rlc01hcC5oYXModXVpZCkgJiYgYXdhaXQgU2VydmljZS5FZGl0b3IuaGFzT3BlbigpKSB7XG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy5fc29mdFJlbG9hZFRpbWVyKTtcbiAgICAgICAgICAgIHRoaXMuX3NvZnRSZWxvYWRUaW1lciA9IHNldFRpbWVvdXQoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgICAgIGF3YWl0IFNlcnZpY2UuRWRpdG9yLnJlbG9hZCh7fSk7XG4gICAgICAgICAgICB9LCA1MDApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5bCG5LiA5Liq6IqC54K55oGi5aSN5Yiw5YWz6IGU55qEIHByZWZhYiDnmoTnirbmgIFcbiAgICAgKiBAcGFyYW0geyp9IG5vZGVVdWlkXG4gICAgICovXG4gICAgcHVibGljIHJldmVydChub2RlVXVpZDogc3RyaW5nKSB7IH1cblxuICAgIC8qKlxuICAgICAqIOWwhuS4gOS4quiKgueCueeahOS/ruaUue+8jOW6lOeUqOWIsOWFs+iBlOeahCBwcmVmYWIg5LiKXG4gICAgICogQHBhcmFtIHsqfSBub2RlVXVpZFxuICAgICAqL1xuICAgIHB1YmxpYyBzeW5jKG5vZGVVdWlkOiBzdHJpbmcpIHsgfVxuXG4gICAgcHVibGljIGNyZWF0ZU5vZGVGcm9tUHJlZmFiQXNzZXQoYXNzZXQ6IGFueSkge1xuICAgICAgICBjb25zdCBub2RlOiBOb2RlID0gaW5zdGFudGlhdGUoYXNzZXQpO1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdOb3QgYSBQcmVmYWIgQXNzZXQ6JywgYXNzZXQudXVpZCk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghcHJlZmFiSW5mby5pbnN0YW5jZSkge1xuICAgICAgICAgICAgcHJlZmFiSW5mby5pbnN0YW5jZSA9IHByZWZhYlV0aWxzLmNyZWF0ZVByZWZhYkluc3RhbmNlKCk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gbm9kZTtcbiAgICB9XG5cbiAgICAvLyBUT0RPOiBhcHBseeWNleS4quWxnuaAp+eahG92ZXJyaWRl5YiwcHJlZmFiQXNzZXRcblxuICAgIHB1YmxpYyBmaWx0ZXJDaGlsZE9mQXNzZXRPZlByZWZhYkluc3RhbmNlKHV1aWRzOiBzdHJpbmcgfCBzdHJpbmdbXSwgb3BlcmF0aW9uVGlwczogc3RyaW5nKSB7XG4gICAgICAgIGlmICghQXJyYXkuaXNBcnJheSh1dWlkcykpIHtcbiAgICAgICAgICAgIHV1aWRzID0gW3V1aWRzXTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGZpbHRlclVVSURzID0gW107XG4gICAgICAgIGZvciAoY29uc3QgdXVpZCBvZiB1dWlkcykge1xuICAgICAgICAgICAgY29uc3Qgbm9kZSA9IEVkaXRvckV4dGVuZHMuTm9kZS5nZXROb2RlKHV1aWQpO1xuXG4gICAgICAgICAgICAvLyDlop7liqDlrrnplJlcbiAgICAgICAgICAgIGlmICghbm9kZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyDmmK/lvZPliY3njq/looPkuIvnmoRtb3VudGVkQ2hpbGRyZW7vvIzlsLHkuI3nrpfmmK/otYTmupDph4znmoRcbiAgICAgICAgICAgIGlmIChwcmVmYWJVdGlscy5pc091dG1vc3RQcmVmYWJJbnN0YW5jZU1vdW50ZWRDaGlsZHJlbihub2RlKSkge1xuICAgICAgICAgICAgICAgIGZpbHRlclVVSURzLnB1c2godXVpZCk7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICghcHJlZmFiVXRpbHMuaXNQcmVmYWJJbnN0YW5jZVJvb3Qobm9kZSkgJiYgcHJlZmFiVXRpbHMuaXNQYXJ0T2ZBc3NldEluUHJlZmFiSW5zdGFuY2Uobm9kZSkpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oYE5vZGUgWyR7bm9kZS5uYW1lfV0gaXMgYSBwcmVmYWIgY2hpbGQgb2YgcHJlZmFiSW5zdGFuY2UgWyR7bm9kZVsnX3ByZWZhYiddPy5yb290Py5uYW1lfV0sICR7b3BlcmF0aW9uVGlwc31gKTtcbiAgICAgICAgICAgICAgICAvLyDmtojpmaTlhbblroPpnaLmnb/nmoTnrYnlvoXmk43kvZzvvIzkvovlpoJoaWVyYXJjaHnmk43kvZzoioLngrnml7bkvJrlhYjov5vlhaXnrYnlvoXnirbmgIHvvIzlpoLmnpzmsqHmnIlub2Rl55qEY2hhbmdl5raI5oGv77yM5bCx5Lya5LiA55u05aSE5LqO562J5b6F54q25oCB44CCXG4gICAgICAgICAgICAgICAgU2VydmljZUV2ZW50cy5icm9hZGNhc3QoJ3NjZW5lOmNoYW5nZS1ub2RlJywgbm9kZS51dWlkKTtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgZmlsdGVyVVVJRHMucHVzaCh1dWlkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBmaWx0ZXJVVUlEcztcbiAgICB9XG5cbiAgICBwdWJsaWMgZmlsdGVyUGFydE9mUHJlZmFiQXNzZXQodXVpZHM6IHN0cmluZyB8IHN0cmluZ1tdLCBvcGVyYXRpb25UaXBzOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKCFBcnJheS5pc0FycmF5KHV1aWRzKSkge1xuICAgICAgICAgICAgdXVpZHMgPSBbdXVpZHNdO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgZmlsdGVyVVVJRHMgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCB1dWlkIG9mIHV1aWRzKSB7XG4gICAgICAgICAgICBjb25zdCBub2RlID0gRWRpdG9yRXh0ZW5kcy5Ob2RlLmdldE5vZGUodXVpZCk7XG5cbiAgICAgICAgICAgIC8vIOWinuWKoOWuuemUmVxuICAgICAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChwcmVmYWJVdGlscy5pc1BhcnRPZkFzc2V0SW5QcmVmYWJJbnN0YW5jZShub2RlKSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihgTm9kZSBbJHtub2RlLm5hbWV9XSBpcyBwYXJ0IG9mIHByZWZhYkluc3RhbmNlIFske25vZGVbJ19wcmVmYWInXT8ucm9vdD8ubmFtZX1dLCAke29wZXJhdGlvblRpcHN9YCk7XG4gICAgICAgICAgICAgICAgLy8g5raI6Zmk5YW25a6D6Z2i5p2/55qE562J5b6F5pON5L2c77yM5L6L5aaCaGllcmFyY2h55pON5L2c6IqC54K55pe25Lya5YWI6L+b5YWl562J5b6F54q25oCB77yM5aaC5p6c5rKh5pyJbm9kZeeahGNoYW5nZea2iOaBr++8jOWwseS8muS4gOebtOWkhOS6juetieW+heeKtuaAgeOAglxuICAgICAgICAgICAgICAgIFNlcnZpY2VFdmVudHMuYnJvYWRjYXN0KCdzY2VuZTpjaGFuZ2Utbm9kZScsIG5vZGUudXVpZCk7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGZpbHRlclVVSURzLnB1c2godXVpZCk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmlsdGVyVVVJRHM7XG4gICAgfVxuXG4gICAgLy8gUHJlZmFiSW5zdGFuY2XnmoRQcmVmYWLlrZDoioLngrnkuI3og73liKDpmaRcbiAgICBwdWJsaWMgZmlsdGVyQ2hpbGRPZlByZWZhYkFzc2V0V2hlblJlbW92ZU5vZGUodXVpZHM6IHN0cmluZyB8IHN0cmluZ1tdKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmZpbHRlckNoaWxkT2ZBc3NldE9mUHJlZmFiSW5zdGFuY2UodXVpZHMsICdpdFxcJ3Mgbm90IGFsbG93ZWQgdG8gZGVsZXRlIGluIGN1cnJlbnQgY29udGV4dCwgeW91IGNhbiBkZWxldGUgaXQgaW4gaXRcXCdzIHByZWZhYkFzc2V0IG9yIFxcXG4gICAgICAgIGRvIGl0IGFmdGVyIHVubGluayBwcmVmYWIgZnJvbSByb290IG5vZGUnKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZmlsdGVyQ2hpbGRPZlByZWZhYkFzc2V0V2hlblNldFBhcmVudCh1dWlkczogc3RyaW5nIHwgc3RyaW5nW10pIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZmlsdGVyQ2hpbGRPZkFzc2V0T2ZQcmVmYWJJbnN0YW5jZSh1dWlkcywgJ2l0XFwncyBub3QgYWxsb3dlZCB0byBjaGFuZ2UgcGFyZW50IGluIGN1cnJlbnQgY29udGV4dCwgeW91IGNhbiBtb2RpZnkgaXQgaW4gaXRcXCdzIHByZWZhYkFzc2V0IG9yIFxcXG4gICAgICAgIGRvIGl0IGFmdGVyIHVubGluayBwcmVmYWIgZnJvbSByb290IG5vZGUnKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgY2FuTW9kaWZ5U2libGluZyh1dWlkOiBzdHJpbmcsIHRhcmdldDogbnVtYmVyLCBvZmZzZXQ6IG51bWJlcikge1xuICAgICAgICAvLyDkuI3pnIDopoHnp7vliqhcbiAgICAgICAgaWYgKG9mZnNldCA9PT0gMCkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5Lyg5YWl55qE5piv5LiA5Liq54i26IqC54K5SURcbiAgICAgICAgY29uc3Qgbm9kZSA9IEVkaXRvckV4dGVuZHMuTm9kZS5nZXROb2RlKHV1aWQpO1xuXG4gICAgICAgIC8vIOWinuWKoOWuuemUmVxuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOS/neWkhOeQhuWcqFByZWZhYkluc3RhbmNl5LiL55qE5bGe5LqOUHJlZmFiQXNzZXTkuK3nmoToioLngrlcbiAgICAgICAgaWYgKG5vZGVbJ19wcmVmYWInXSAmJiBwcmVmYWJVdGlscy5pc1BhcnRPZlByZWZhYkFzc2V0KG5vZGUpICYmIG5vZGVbJ19wcmVmYWInXT8ucm9vdD8uWydfcHJlZmFiJ10/Lmluc3RhbmNlICYmIG5vZGUuY2hpbGRyZW4pIHtcbiAgICAgICAgICAgIC8vIOi/h+a7pOWcqGhpZXJhcmNoeemakOiXj+eahOiKgueCuVxuICAgICAgICAgICAgY29uc3QgZmlsdGVySGlkZGVuQ2hpbGRyZW4gPSBub2RlLmNoaWxkcmVuLmZpbHRlcigoY2hpbGQ6IE5vZGUpID0+ICEoY2hpbGQub2JqRmxhZ3MgJiBjYy5PYmplY3QuRmxhZ3MuSGlkZUluSGllcmFyY2h5KSk7XG4gICAgICAgICAgICBjb25zdCBjaGlsZCA9IG5vZGUuY2hpbGRyZW5bdGFyZ2V0XTtcbiAgICAgICAgICAgIGlmICghY2hpbGQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGxldCBpc0FkZGVkQ2hpbGQgPSB0cnVlO1xuICAgICAgICAgICAgaWYgKGNoaWxkWydfcHJlZmFiJ10pIHtcbiAgICAgICAgICAgICAgICBjb25zdCBwcmVmYWJTdGF0ZSA9IHByZWZhYlV0aWxzLmdldFByZWZhYlN0YXRlSW5mbyhjaGlsZCk7XG4gICAgICAgICAgICAgICAgaXNBZGRlZENoaWxkID0gcHJlZmFiU3RhdGUuaXNBZGRlZENoaWxkO1xuICAgICAgICAgICAgICAgIC8vIOWmguaenOimgeenu+WKqOeahOiKgueCueaYr+S4gOS4qlByZWZhYueahOWtkOiKgueCuVxuICAgICAgICAgICAgICAgIGlmICghaXNBZGRlZENoaWxkKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihgTm9kZSBbJHtjaGlsZC5uYW1lfV0gaXMgYSBwcmVmYWIgY2hpbGQgb2YgcHJlZmFiSW5zdGFuY2UgWyR7Y2hpbGRbJ19wcmVmYWInXS5yb290Py5uYW1lfV0sIFxcXG4gICAgICAgICAgICAgICAgICAgIGl0J3Mgbm90IGFsbG93ZWQgdG8gbW9kaWZ5IGhpZXJhcmNoeSBpbiBjdXJyZW50IGNvbnRleHQsIHlvdSBjYW4gbW9kaWZ5IGl0IGluIGl0J3MgcHJlZmFiQXNzZXQgb3IgZG8gaXQgYWZ0ZXIgdW5saW5rIHByZWZhYiBmcm9tIHJvb3Qgbm9kZWApO1xuICAgICAgICAgICAgICAgICAgICAvLyDmtojpmaTlhbblroPpnaLmnb/nmoTnrYnlvoXmk43kvZzvvIzkvovlpoJoaWVyYXJjaHnmk43kvZzoioLngrnml7bkvJrlhYjov5vlhaXnrYnlvoXnirbmgIHvvIzlpoLmnpzmsqHmnIlub2Rl55qEY2hhbmdl5raI5oGv77yM5bCx5Lya5LiA55u05aSE5LqO562J5b6F54q25oCB44CCXG4gICAgICAgICAgICAgICAgICAgIFNlcnZpY2VFdmVudHMuYnJvYWRjYXN0KCdzY2VuZTpjaGFuZ2Utbm9kZScsIGNoaWxkLnV1aWQpO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyDmib7lh7ropoHnp7vliqjnmoToioLngrnlnKjmsqHmnInov4fmu6TmjonpmpDol4/oioLngrnnmoTlnLrmma/kuK3nmoTkvY3nva5cbiAgICAgICAgICAgIGNvbnN0IHRhcmdldENoaWxkID0gZmlsdGVySGlkZGVuQ2hpbGRyZW5bdGFyZ2V0ICsgb2Zmc2V0XTtcbiAgICAgICAgICAgIGlmIChpc0FkZGVkQ2hpbGQgJiYgdGFyZ2V0Q2hpbGRbJ19wcmVmYWInXSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihgTm9kZSBbJHt0YXJnZXRDaGlsZC5uYW1lfV0gaXMgYSBwcmVmYWIgY2hpbGQgb2YgcHJlZmFiSW5zdGFuY2UgWyR7dGFyZ2V0Q2hpbGRbJ19wcmVmYWInXS5yb290Py5uYW1lfV0sIFxcXG4gICAgICAgICAgICAgICAgaXQncyBub3QgYWxsb3dlZCB0byBtb2RpZnkgaGllcmFyY2h5IGluIGN1cnJlbnQgY29udGV4dCwgeW91IGNhbiBtb2RpZnkgaXQgaW4gaXQncyBwcmVmYWJBc3NldCBvciBkbyBpdCBhZnRlciB1bmxpbmsgcHJlZmFiIGZyb20gcm9vdCBub2RlYCk7XG4gICAgICAgICAgICAgICAgLy8g5raI6Zmk5YW25a6D6Z2i5p2/55qE562J5b6F5pON5L2c77yM5L6L5aaCaGllcmFyY2h55pON5L2c6IqC54K55pe25Lya5YWI6L+b5YWl562J5b6F54q25oCB77yM5aaC5p6c5rKh5pyJbm9kZeeahGNoYW5nZea2iOaBr++8jOWwseS8muS4gOebtOWkhOS6juetieW+heeKtuaAgeOAglxuICAgICAgICAgICAgICAgIFNlcnZpY2VFdmVudHMuYnJvYWRjYXN0KCdzY2VuZTpjaGFuZ2Utbm9kZScsIGNoaWxkLnV1aWQpO1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHB1YmxpYyBmaWx0ZXJQYXJ0T2ZQcmVmYWJBc3NldFdoZW5DcmVhdGVDb21wb25lbnQodXVpZHM6IHN0cmluZyB8IHN0cmluZ1tdKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmZpbHRlclBhcnRPZlByZWZhYkFzc2V0KHV1aWRzLCAnaXRcXCdzIG5vdCBhbGxvdyB0byBhZGQgY29tcG9uZW50IGluIGN1cnJlbnQgY29udGV4dCBjdXJyZW50bHksIHlvdSBjYW4gYWRkIGNvbXBvbmVudCBpbiBpdFxcJ3MgcHJlZmFiQXNzZXQgb3IgXFxcbiAgICAgICAgZG8gaXQgYWZ0ZXIgdW5saW5rIHByZWZhYiBmcm9tIHJvb3Qgbm9kZScpO1xuICAgIH1cblxuICAgIHB1YmxpYyBmaWx0ZXJQYXJ0T2ZQcmVmYWJBc3NldFdoZW5SZW1vdmVDb21wb25lbnQodXVpZHM6IHN0cmluZyB8IHN0cmluZ1tdKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmZpbHRlclBhcnRPZlByZWZhYkFzc2V0KHV1aWRzLCAnaXRcXCdzIG5vdCBhbGxvdyB0byByZW1vdmUgY29tcG9uZW50IGluIGN1cnJlbnQgY29udGV4dCBjdXJyZW50bHksIHlvdSBjYW4gcmVtb3ZlIGNvbXBvbmVudCBpbiBpdFxcJ3MgcHJlZmFiQXNzZXQgb3IgXFxcbiAgICAgICAgZG8gaXQgYWZ0ZXIgdW5saW5rIHByZWZhYiBmcm9tIHJvb3Qgbm9kZScpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaatOWKm+mBjeWOhnJvb3TmiYDmnInlsZ7mgKfvvIzmib7liLBydWxl6L+U5ZuedHJ1ZeeahOi3r+W+hFxuICAgICAqIOavlOWmguaJvlNjZW5l6IqC54K555qE6Lev5b6E77yMcnVsZSA9IChvYmopPT4gcmV0dXJuIG9iai5nbG9iYWxzXG4gICAgICogQHBhcmFtIHJvb3Qg5qC56IqC54K5XG4gICAgICogQHBhcmFtIHJ1bGUg5Yik5pat5Ye95pWwXG4gICAgICogQHJldHVybnNcbiAgICAgKi9cbiAgICBwdWJsaWMgZmluZFBhdGhXaXRoUnVsZShyb290OiBOb2RlLCBydWxlOiBGdW5jdGlvbikge1xuICAgICAgICBjb25zdCBwYXRoOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgICBjb25zdCBjYWNoZSA9IG5ldyBNYXAoKTtcbiAgICAgICAgY29uc3Qgd2FsayA9IGZ1bmN0aW9uIChvYmo6IGFueSwgcHJla2V5OiBzdHJpbmcpIHtcbiAgICAgICAgICAgIGNvbnN0IGtleXMgPSBPYmplY3Qua2V5cyhvYmopO1xuICAgICAgICAgICAga2V5cy5mb3JFYWNoKGtleSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKHR5cGVvZiAob2JqW2tleV0pID09PSAnb2JqZWN0JyAmJiBvYmpba2V5XSkge1xuICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIGlmICghY2FjaGUuZ2V0KG9ialtrZXldKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgY2FjaGUuc2V0KG9ialtrZXldLCB0cnVlKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChydWxlKG9ialtrZXldKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKCfmib7liLDkuoYnLCBwcmVrZXkgKyAnfCcgKyBrZXkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBhdGgucHVzaChwcmVrZXkgKyAnfCcgKyBrZXkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB3YWxrKG9ialtrZXldLCBwcmVrZXkgKyAnfCcgKyBrZXkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfTtcbiAgICAgICAgd2Fsayhyb290LCAnJyk7XG4gICAgICAgIHJldHVybiBwYXRoO1xuICAgIH1cbn1cblxuZXhwb3J0IGRlZmF1bHQgbmV3IFByZWZhYlNlcnZpY2UoKTtcbiJdfQ==