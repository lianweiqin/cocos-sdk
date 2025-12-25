'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.prefabUtils = exports.PrefabState = void 0;
const cc_1 = require("cc");
const node_utils_1 = require("../node/node-utils");
const core_1 = require("../core");
const common_1 = require("../../../common");
const PrefabInfo = cc_1.Prefab._utils.PrefabInfo;
const CompPrefabInfo = cc_1.Prefab._utils.CompPrefabInfo;
const PrefabInstance = cc_1.Prefab._utils.PrefabInstance;
const TargetInfo = cc_1.Prefab._utils.TargetInfo;
const PropertyOverrideInfo = cc_1.Prefab._utils.PropertyOverrideInfo;
const MountedChildrenInfo = cc_1.Prefab._utils.MountedChildrenInfo;
const TargetOverrideInfo = cc_1.Prefab._utils.TargetOverrideInfo;
const MountedComponentsInfo = cc_1.Prefab._utils.MountedComponentsInfo;
var PrefabState;
(function (PrefabState) {
    PrefabState[PrefabState["NotAPrefab"] = 0] = "NotAPrefab";
    PrefabState[PrefabState["PrefabChild"] = 1] = "PrefabChild";
    PrefabState[PrefabState["PrefabInstance"] = 2] = "PrefabInstance";
    PrefabState[PrefabState["PrefabLostAsset"] = 3] = "PrefabLostAsset";
})(PrefabState || (exports.PrefabState = PrefabState = {}));
const compKey = '_components';
const DELIMETER = cc_1.CCClass.Attr.DELIMETER;
function compareStringArray(array1, array2) {
    if (!array1 || !array2) {
        return false;
    }
    if (array1.length !== array2.length) {
        return false;
    }
    return array1.every((value, index) => value === array2[index]);
}
function isInClassChain(srcCtor, dstCtor) {
    if (srcCtor && dstCtor) {
        const chian = cc_1.CCClass.getInheritanceChain(srcCtor);
        chian.push(srcCtor);
        return chian.includes(dstCtor);
    }
    return false;
}
function isSameNode(src, dst) {
    return src.getPathInHierarchy() === dst.getPathInHierarchy() && src.getSiblingIndex() === dst.getSiblingIndex();
}
function pushNestedPrefab(nestedPrefabNode, root, paths) {
    let parent = nestedPrefabNode.parent;
    while (parent && parent !== root) {
        if (parent['_prefab']?.instance) {
            paths.unshift(parent['_prefab']?.instance.fileId);
        }
        parent = parent.parent;
    }
}
class PrefabUtil {
    static PrefabState = PrefabState;
    assetTargetMapCache = new Map();
    prefabAssetNodeInstanceMap = new Map(); // 用于PrefabAsset根节点实例化数据缓存，用于diff对比
    getPrefab(node) {
        return node['_prefab'];
    }
    // 发送节点修改前消息
    fireBeforeChangeMsg(node) {
        core_1.ServiceEvents.emit('node:before-change', node);
    }
    // 发送节点修改消息
    fireChangeMsg(node, opts = {}) {
        opts.type = common_1.NodeEventType.PREFAB_INFO_CHANGED;
        core_1.ServiceEvents.emit('node:change', node);
    }
    getPrefabAssetNodeInstance(prefabInfo) {
        if (this.prefabAssetNodeInstanceMap.has(prefabInfo)) {
            return this.prefabAssetNodeInstanceMap.get(prefabInfo);
        }
        let assetRootNode = undefined;
        if (prefabInfo && prefabInfo.asset && (0, cc_1.isValid)(prefabInfo.asset)) {
            assetRootNode = (0, cc_1.instantiate)(prefabInfo.asset);
        }
        if (assetRootNode) {
            // @ts-ignore
            const rootPrefabInfo = assetRootNode['_prefab'];
            if (rootPrefabInfo) {
                rootPrefabInfo.instance = prefabInfo.instance;
            }
            this.prefabAssetNodeInstanceMap.set(prefabInfo, assetRootNode);
        }
        return assetRootNode;
    }
    clearCache() {
        this.assetTargetMapCache.clear();
        this.prefabAssetNodeInstanceMap.clear();
    }
    removePrefabAssetNodeInstanceCache(prefabInfo) {
        if (this.prefabAssetNodeInstanceMap.has(prefabInfo)) {
            this.prefabAssetNodeInstanceMap.delete(prefabInfo);
        }
    }
    /**
     * 在编辑器中,node._prefab.instance.targetMap存在丢失的情况,比如新建预制体时
     * 所以编辑器中请不要通过引擎字段访问targetMap，从而去获取target
     * 请使用prefabUtil提供的方法来访问
     */
    getTargetMap(node, useCache = false) {
        if (useCache && this.assetTargetMapCache.has(node)) {
            return this.assetTargetMapCache.get(node);
        }
        const assetTargetMap = {};
        this.generateTargetMap(node, assetTargetMap, true);
        this.assetTargetMapCache.set(node, assetTargetMap);
        return assetTargetMap;
    }
    // 通过localID获取节点node上的节点
    getTarget(localID, node, useCache = false) {
        const targetMap = this.getTargetMap(node, useCache);
        return cc_1.Prefab._utils.getTarget(localID, targetMap);
    }
    // 与Prefab._utils.generateTargetMap不同的是，这个需要将mounted children都考虑进来
    generateTargetMap(node, targetMap, isRoot) {
        if (!node) {
            return;
        }
        let curTargetMap = targetMap;
        const prefabInstance = node['_prefab']?.instance;
        if (!isRoot && prefabInstance) {
            targetMap[prefabInstance.fileId] = {};
            curTargetMap = targetMap[prefabInstance.fileId];
        }
        const prefabInfo = node['_prefab'];
        if (prefabInfo) {
            curTargetMap[prefabInfo.fileId] = node;
        }
        const components = node.components;
        for (let i = 0; i < components.length; i++) {
            const comp = components[i];
            if (comp.__prefab) {
                curTargetMap[comp.__prefab.fileId] = comp;
            }
        }
        for (let i = 0; i < node.children.length; i++) {
            const childNode = node.children[i];
            this.generateTargetMap(childNode, curTargetMap, false);
        }
        if (prefabInstance && prefabInstance.mountedChildren.length > 0) {
            for (let i = 0; i < prefabInstance.mountedChildren.length; i++) {
                const childInfo = prefabInstance.mountedChildren[i];
                if (childInfo && childInfo.targetInfo) {
                    let mountedTargetMap = curTargetMap;
                    const localID = childInfo.targetInfo.localID;
                    if (localID.length > 0) {
                        for (let i = 0; i < localID.length - 1; i++) {
                            mountedTargetMap = mountedTargetMap[localID[i]];
                        }
                    }
                    // 如果目标节点是嵌套预制体时，可能出现挂载的节点已经不再是预制体实例的情况 #17493
                    if (childInfo.nodes && mountedTargetMap) {
                        for (let i = 0; i < childInfo.nodes.length; i++) {
                            const childNode = childInfo.nodes[i];
                            if (!childNode) {
                                continue;
                            }
                            // mounted node need to add to the target map
                            this.generateTargetMap(childNode, mountedTargetMap, false);
                        }
                    }
                }
            }
        }
    }
    getPropertyOverrideLocationInfo(node, pathKeys) {
        // 向上查找PrefabInstance路径
        const outMostPrefabInstanceInfo = this.getOutMostPrefabInstanceInfo(node);
        const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
        if (!outMostPrefabInstanceNode) {
            return null;
        }
        const targetPath = outMostPrefabInstanceInfo.targetPath;
        // @ts-ignore
        const outMostPrefabInstance = outMostPrefabInstanceNode['_prefab']?.instance;
        let target = node;
        if (outMostPrefabInstance) {
            targetPath.splice(0, 1); // 不需要存最外层的PrefabInstance的fileID，方便override可以在PrefabInstance复制后复用
            let relativePathKeys = []; // 相对于目标（node\component)的属性查找路径
            if (pathKeys.length <= 0) {
                return null;
            }
            if (pathKeys[0] === compKey) {
                if (pathKeys.length === 2) {
                    // modify component
                    return null;
                }
                if (pathKeys.length === 1) {
                    // TODO，改变components数组
                    return null;
                }
                // component
                const comp = node[pathKeys[0]][pathKeys[1]];
                if (comp.__prefab) {
                    targetPath.push(comp.__prefab.fileId);
                    relativePathKeys = pathKeys.slice(2);
                    target = comp;
                }
                else {
                    // console.error(`component: ${comp.name} doesn't have a prefabInfo`);
                    // mounted component doesn't have a prefabInfo
                    return null;
                }
            }
            else {
                // node
                // @ts-ignore
                const prefabInfo = node['_prefab'];
                if (prefabInfo) {
                    targetPath.push(prefabInfo.fileId);
                    relativePathKeys = pathKeys;
                }
                else {
                    console.error(`node: ${node.name} doesn't have a prefabInfo`);
                }
            }
            return { outMostPrefabInstanceNode, targetPath, relativePathKeys, target };
        }
        return null;
    }
    getPrefabForSerialize(node, quiet = undefined) {
        // deep clone, since we don't want the given node changed by codes below
        const cloneNode = (0, cc_1.instantiate)(node);
        // 在修改节点prefabInfo时先去掉mountedChild的挂载信息
        this.removeMountedRootInfo(cloneNode);
        const prefab = new cc.Prefab();
        const prefabInfo = this.createPrefabInfo(node.uuid);
        prefabInfo.asset = prefab;
        prefabInfo.root = cloneNode;
        // 复制预制体信息
        const oriPrefabInfo = this.getPrefab(cloneNode);
        if (oriPrefabInfo) {
            prefab.optimizationPolicy = oriPrefabInfo.asset?.optimizationPolicy;
            prefab.persistent = oriPrefabInfo.asset?.persistent;
            prefabInfo.targetOverrides = oriPrefabInfo.targetOverrides;
            prefabInfo.fileId = oriPrefabInfo.fileId;
        }
        // @ts-ignore
        cloneNode['_prefab'] = prefabInfo;
        const nestedInstNodes = [];
        // 给子节点设置prefabInfo-asset,处理nestedPrefabInstanceRoots和prefabRootNode
        this.walkNode(cloneNode, (child, isChild) => {
            // 私有节点不需要添加 prefabInfo 数据
            if (child.objFlags & cc.Object.Flags.HideInHierarchy) {
                return;
            }
            const childPrefab = this.getPrefab(child);
            if (childPrefab) {
                if (childPrefab.instance) {
                    // 处理嵌套预制体信息
                    const { outMostPrefabInstanceNode } = this.getOutMostPrefabInstanceInfo(child);
                    if (outMostPrefabInstanceNode === child) {
                        childPrefab.nestedPrefabInstanceRoots = undefined;
                        childPrefab.instance.prefabRootNode = cloneNode;
                        nestedInstNodes.push(child);
                    }
                }
                else {
                    if (child['_prefab']) {
                        child['_prefab'].root = prefabInfo.root;
                        child['_prefab'].asset = prefabInfo.asset;
                    }
                }
            }
            else {
                const newPrefab = new PrefabInfo();
                newPrefab.root = prefabInfo.root;
                newPrefab.asset = prefabInfo.asset;
                newPrefab.fileId = child.uuid;
                child['_prefab'] = newPrefab;
            }
            // 组件也添加 __prefab fileId 属性，以便复用
            if (child.components && child.components.length) {
                for (let i = 0; i < child.components.length; i++) {
                    const comp = child.components[i];
                    if (!comp.__prefab) {
                        comp.__prefab = new CompPrefabInfo();
                        comp.__prefab.fileId = comp.uuid;
                    }
                }
            }
        });
        prefabInfo.nestedPrefabInstanceRoots = nestedInstNodes.length > 0 ? nestedInstNodes : undefined;
        // 清理外部节点的引用,这里会清掉component的ID,必须在上述步骤执行完后才可以清(__prefab.fileId)
        const clearedReference = EditorExtends.PrefabUtils.checkAndStripNode(cloneNode, quiet);
        this.removeInvalidPrefabData(cloneNode);
        this.setMountedRoot(cloneNode, undefined);
        prefab.data = cloneNode;
        return {
            prefab: prefab,
            clearedReference: clearedReference,
        };
    }
    addPrefabInfo(node, rootNode, prefab) {
        return EditorExtends.PrefabUtils.addPrefabInfo(node, rootNode, prefab);
    }
    walkNode(node, handle, isChild = false) {
        EditorExtends.PrefabUtils.walkNode(node, handle, isChild);
    }
    addPrefabInfoToComponent(comp) {
        if (!comp.__prefab) {
            comp.__prefab = new CompPrefabInfo();
        }
        if (!comp.__prefab) {
            return;
        }
        comp.__prefab.fileId = comp.__prefab.fileId ? comp.__prefab.fileId : comp.uuid;
    }
    /**
     * 克隆一个节点，转为预制体，返回预制体序列化数据
     * 注意这个不会影响现有节点数据，但生成的预制体，会有部分外部引用数据被清理
     * @param {*} nodeUUID
     */
    generatePrefabDataFromNode(nodeUUID) {
        let node = null;
        if (typeof nodeUUID === 'string') {
            node = EditorExtends.Node.getNode(nodeUUID);
        }
        else {
            node = nodeUUID;
        }
        if (!node) {
            return null;
        }
        const { prefab, clearedReference } = this.getPrefabForSerialize(node);
        if (!prefab) {
            return null;
        }
        // 先去掉prefabInstance，等支持了Variant再实现不剔除的情况
        prefab.data['_prefab'].instance = undefined;
        // 拖拽生成prefab时要清理instance中对外部节点的引用，否则会把场景保存到prefab中
        this.removeInvalidPropertyOverrideReference(prefab.data);
        const data = EditorExtends.serialize(prefab);
        // 恢复clearedReference
        return {
            prefabData: data,
            clearedReference: clearedReference,
        };
        // return data as string;
    }
    removeMountedRootInfo(node) {
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return;
        }
        if (!prefabInfo.instance) {
            return;
        }
        const mountedChildren = prefabInfo.instance.mountedChildren;
        mountedChildren.forEach((mountedChildInfo) => {
            mountedChildInfo.nodes.forEach((node) => {
                this.setMountedRoot(node, undefined);
            });
        });
        const mountedComponents = prefabInfo.instance.mountedComponents;
        mountedComponents.forEach((mountedCompInfo) => {
            mountedCompInfo.components.forEach((comp) => {
                this.setMountedRoot(comp, undefined);
            });
        });
    }
    generateUUID() {
        return EditorExtends.UuidUtils.generate(true);
    }
    createPrefabInstance() {
        const prefabInstance = new PrefabInstance();
        prefabInstance.fileId = this.generateUUID();
        return prefabInstance;
    }
    createPrefabInfo(fileId) {
        const prefabInfo = new PrefabInfo();
        prefabInfo.fileId = fileId;
        return prefabInfo;
    }
    cloneInstanceWithNewFileId(instance) {
        const newInstance = this.createPrefabInstance();
        // 复制propertyOverrides
        const cloneSourcePropOverrides = instance.propertyOverrides;
        newInstance.propertyOverrides = [];
        for (let i = 0; i < cloneSourcePropOverrides.length; i++) {
            const cloneSourcePropOverride = cloneSourcePropOverrides[i];
            const propOverride = new PropertyOverrideInfo();
            propOverride.targetInfo = cloneSourcePropOverride.targetInfo;
            propOverride.propertyPath = cloneSourcePropOverride.propertyPath;
            propOverride.value = cloneSourcePropOverride.value;
            newInstance.propertyOverrides.push(propOverride);
        }
        // 复制mountedChildren
        const cloneMountedChildren = instance.mountedChildren;
        newInstance.mountedChildren = [];
        for (let i = 0; i < cloneMountedChildren.length; i++) {
            const cloneSourceMountedChild = cloneMountedChildren[i];
            const mountedChild = new MountedChildrenInfo();
            mountedChild.targetInfo = cloneSourceMountedChild.targetInfo;
            mountedChild.nodes = cloneSourceMountedChild.nodes.slice();
            newInstance.mountedChildren.push(mountedChild);
        }
        // 复制mountedComponents
        const cloneMountedComponents = instance.mountedComponents;
        newInstance.mountedComponents = [];
        for (let i = 0; i < cloneMountedComponents.length; i++) {
            const cloneSourceMountedComp = cloneMountedComponents[i];
            const mountedComp = new MountedComponentsInfo();
            mountedComp.targetInfo = cloneSourceMountedComp.targetInfo;
            mountedComp.components = cloneSourceMountedComp.components.slice();
            newInstance.mountedComponents.push(mountedComp);
        }
        // 复制removedComponents
        newInstance.removedComponents = instance.removedComponents.slice();
        return newInstance;
    }
    getPrefabInstanceRoot(node) {
        let parent = node;
        let root = null;
        while (parent) {
            // @ts-ignore member access
            if (parent['_prefab']?.instance) {
                root = parent;
                break;
            }
            parent = parent.parent;
        }
        return root;
    }
    isSameSourceTargetOverride(targetOverride, source, sourceLocalID, propPath) {
        if (targetOverride.source === source &&
            ((!sourceLocalID && !targetOverride.sourceInfo) ||
                compareStringArray(sourceLocalID, targetOverride.sourceInfo?.localID)) &&
            compareStringArray(targetOverride.propertyPath, propPath)) {
            return true;
        }
        return false;
    }
    getSourceData(source) {
        // 如果source是一个普通节点下的Component，那直接指向它就可以
        // 如果source是一个mountedComponent，直接指向它就可以
        // 如果source是一个Prefab节点下的非mounted的Component，那就需要通过[根节点+LocalID]的方式来索引。
        let sourceTarget = source;
        let sourceLocalID;
        const sourceNode = source.node;
        if (!sourceNode) {
            return null;
        }
        // @ts-ignore
        if (sourceNode['_prefab'] && !this.isMountedComponent(source)) {
            // 向上查找PrefabInstance路径
            const outMostPrefabInstanceInfo = this.getOutMostPrefabInstanceInfo(sourceNode);
            const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
            if (outMostPrefabInstanceNode) {
                sourceTarget = outMostPrefabInstanceNode;
                sourceLocalID = outMostPrefabInstanceInfo.targetPath;
                sourceLocalID.splice(0, 1); // 不需要存最外层的PrefabInstance的fileID
                if (source.__prefab?.fileId) {
                    sourceLocalID.push(source.__prefab?.fileId);
                }
                else {
                    console.error(`can't get fileId of component: ${source.name} in node: ${source.node.name}`);
                }
            }
        }
        return { sourceTarget, sourceLocalID };
    }
    removeTargetOverrideBySource(prefabInfo, source) {
        if (!prefabInfo) {
            return false;
        }
        if (!prefabInfo.targetOverrides) {
            return false;
        }
        let isAnyRemoved = false;
        for (let i = prefabInfo.targetOverrides.length - 1; i >= 0; i--) {
            const targetOverrideItr = prefabInfo.targetOverrides[i];
            if (targetOverrideItr.source === source) {
                prefabInfo.targetOverrides.splice(i, 1);
                isAnyRemoved = true;
            }
        }
        return isAnyRemoved;
    }
    removeTargetOverride(prefabInfo, source, propPath) {
        if (!prefabInfo) {
            return false;
        }
        if (!prefabInfo.targetOverrides) {
            return false;
        }
        const sourceData = this.getSourceData(source);
        if (!sourceData) {
            return false;
        }
        const sourceTarget = sourceData.sourceTarget;
        const sourceLocalID = sourceData.sourceLocalID;
        let result = false;
        for (let i = prefabInfo.targetOverrides.length - 1; i >= 0; i--) {
            const targetOverrideItr = prefabInfo.targetOverrides[i];
            if (this.isSameSourceTargetOverride(targetOverrideItr, sourceTarget, sourceLocalID, propPath)) {
                prefabInfo.targetOverrides.splice(i, 1);
                result = true;
            }
        }
        return result;
    }
    isInTargetOverrides(targetOverrides, source, propPath) {
        const sourceData = this.getSourceData(source);
        if (!sourceData) {
            return false;
        }
        const sourceTarget = sourceData.sourceTarget;
        const sourceLocalID = sourceData.sourceLocalID;
        for (let i = 0; i < targetOverrides.length; i++) {
            const targetOverrideItr = targetOverrides[i];
            if (this.isSameSourceTargetOverride(targetOverrideItr, sourceTarget, sourceLocalID, propPath)) {
                return true;
            }
        }
        return false;
    }
    getTargetOverride(prefabInfo, source, propPath) {
        let targetOverride = null;
        if (!prefabInfo.targetOverrides) {
            prefabInfo.targetOverrides = [];
        }
        const sourceData = this.getSourceData(source);
        if (!sourceData) {
            return null;
        }
        const sourceTarget = sourceData.sourceTarget;
        const sourceLocalID = sourceData.sourceLocalID;
        for (let i = 0; i < prefabInfo.targetOverrides.length; i++) {
            const targetOverrideItr = prefabInfo.targetOverrides[i];
            if (this.isSameSourceTargetOverride(targetOverrideItr, sourceTarget, sourceLocalID, propPath)) {
                targetOverride = targetOverrideItr;
                break;
            }
        }
        if (!targetOverride) {
            targetOverride = new TargetOverrideInfo();
            targetOverride.source = sourceTarget;
            if (sourceLocalID) {
                targetOverride.sourceInfo = new TargetInfo();
                targetOverride.sourceInfo.localID = sourceLocalID;
            }
            targetOverride.propertyPath = propPath;
            prefabInfo.targetOverrides.push(targetOverride);
        }
        return targetOverride;
    }
    getPropertyOverridesOfTarget(prefabInstance, localID) {
        const propOverrides = [];
        for (let i = 0; i < prefabInstance.propertyOverrides.length; i++) {
            const propOverrideItr = prefabInstance.propertyOverrides[i];
            if (compareStringArray(propOverrideItr.targetInfo?.localID, localID)) {
                propOverrides.push(propOverrideItr);
            }
        }
        return propOverrides;
    }
    isInPropertyOverrides(propPath, propertyOverrides) {
        for (let i = 0; i < propertyOverrides.length; i++) {
            const propOverrideItr = propertyOverrides[i];
            if (compareStringArray(propOverrideItr.propertyPath, propPath)) {
                return true;
            }
        }
        return false;
    }
    getPropertyOverride(prefabInstance, localID, propPath) {
        let propOverride = null;
        let targetInfo = null;
        for (let i = 0; i < prefabInstance.propertyOverrides.length; i++) {
            const propOverrideItr = prefabInstance.propertyOverrides[i];
            if (compareStringArray(propOverrideItr.targetInfo?.localID, localID)) {
                // 复用已有的targetInfo，减少数据冗余
                targetInfo = propOverrideItr.targetInfo;
                if (compareStringArray(propOverrideItr.propertyPath, propPath)) {
                    propOverride = propOverrideItr;
                    break;
                }
            }
        }
        if (!propOverride) {
            propOverride = new PropertyOverrideInfo();
            if (!targetInfo) {
                targetInfo = new TargetInfo();
                targetInfo.localID = localID;
            }
            propOverride.targetInfo = targetInfo;
            propOverride.propertyPath = propPath;
            prefabInstance.propertyOverrides.push(propOverride);
        }
        return propOverride;
    }
    removePropertyOverride(prefabInstance, localID, propPath) {
        for (let i = prefabInstance.propertyOverrides.length - 1; i >= 0; i--) {
            const propOverrideItr = prefabInstance.propertyOverrides[i];
            if (compareStringArray(propOverrideItr.targetInfo?.localID, localID) &&
                compareStringArray(propOverrideItr.propertyPath, propPath)) {
                prefabInstance.propertyOverrides.splice(i, 1);
            }
        }
    }
    findPrefabInstanceMountedChildren(prefabInstance, localID) {
        let mountedChild = null;
        const mountedChildren = prefabInstance.mountedChildren;
        for (let i = 0; i < mountedChildren.length; i++) {
            const childInfo = mountedChildren[i];
            if (childInfo.isTarget(localID)) {
                mountedChild = childInfo;
                break;
            }
        }
        return mountedChild;
    }
    createMountedChildrenInfo(localID) {
        const targetInfo = new TargetInfo();
        targetInfo.localID = localID;
        const mountedChildInfo = new MountedChildrenInfo();
        mountedChildInfo.targetInfo = targetInfo;
        return mountedChildInfo;
    }
    getPrefabInstanceMountedChildren(prefabInstance, localID) {
        let mountedChild = this.findPrefabInstanceMountedChildren(prefabInstance, localID);
        if (!mountedChild) {
            mountedChild = this.createMountedChildrenInfo(localID);
            prefabInstance.mountedChildren.push(mountedChild);
        }
        return mountedChild;
    }
    getPrefabInstanceMountedComponents(prefabInstance, localID) {
        let mountedComponentsInfo = null;
        const mountedComponents = prefabInstance.mountedComponents;
        for (let i = 0; i < mountedComponents.length; i++) {
            const componentsInfo = mountedComponents[i];
            if (componentsInfo.isTarget(localID)) {
                mountedComponentsInfo = componentsInfo;
                break;
            }
        }
        if (!mountedComponentsInfo) {
            const targetInfo = new TargetInfo();
            targetInfo.localID = localID;
            mountedComponentsInfo = new MountedComponentsInfo();
            mountedComponentsInfo.targetInfo = targetInfo;
            prefabInstance.mountedComponents.push(mountedComponentsInfo);
        }
        return mountedComponentsInfo;
    }
    addRemovedComponent(prefabInstance, localID) {
        const removedComponents = prefabInstance.removedComponents;
        for (let i = 0; i < removedComponents.length; i++) {
            const targetInfo = removedComponents[i];
            if (compareStringArray(targetInfo.localID, localID)) {
                return;
            }
        }
        const targetInfo = new TargetInfo();
        targetInfo.localID = localID;
        removedComponents.push(targetInfo);
    }
    deleteRemovedComponent(prefabInstance, localID) {
        const removedComponents = prefabInstance.removedComponents;
        for (let i = 0; i < removedComponents.length; i++) {
            const targetInfo = removedComponents[i];
            if (compareStringArray(targetInfo.localID, localID)) {
                removedComponents.splice(i, 1);
                break;
            }
        }
    }
    /**
     * whether the node is child of a prefab
     * @param node node
     */
    isChildOfPrefabInstance(node) {
        let parent = node.parent;
        let hasPrefabRootInParent = false;
        while (parent) {
            // @ts-ignore: private member access
            if (parent['_prefab']?.instance) {
                hasPrefabRootInParent = true;
                break;
            }
            parent = parent.parent;
        }
        return hasPrefabRootInParent;
    }
    isPrefabInstanceRoot(node) {
        // @ts-ignore: private member access
        const prefabInfo = node['_prefab'];
        if (!prefabInfo || !prefabInfo.instance) {
            return false;
        }
        // @ts-ignore: private member access
        if (!prefabInfo.instance.prefabRootNode || !prefabInfo.instance.prefabRootNode['_prefab']?.instance) {
            return true;
        }
        return false;
    }
    isChildOfPrefabAsset(node) {
        // @ts-ignore: private member access
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return false;
        }
        const parent = node.parent;
        if (!parent) {
            return false;
        }
        // @ts-ignore: private member access
        const parentPrefabInfo = parent['_prefab'];
        if (!parentPrefabInfo) {
            return false;
        }
        if (prefabInfo.root === parentPrefabInfo.root) {
            return true;
        }
        // 用于嵌套的prefab判断
        if (prefabInfo.instance?.prefabRootNode === parentPrefabInfo.root) {
            return true;
        }
        return false;
    }
    isPartOfPrefabAsset(node) {
        // @ts-ignore: private member access
        const prefabInfo = node['_prefab'];
        const outMostPrefabInfo = this.getOutMostPrefabInstanceInfo(node);
        if (prefabInfo && outMostPrefabInfo.outMostPrefabInstanceNode) {
            if (this.isMountedChildOf(outMostPrefabInfo.outMostPrefabInstanceNode, node)) {
                return false;
            }
            return true;
        }
        return false;
    }
    /**
     * whether the node is part of a prefab,
     * root of prefab is also part of prefab
     * @param node node
     */
    isPartOfPrefabInstance(node) {
        let parent = node;
        let hasPrefabRootInParent = false;
        while (parent) {
            // @ts-ignore: private member access
            if (parent['_prefab']?.instance) {
                hasPrefabRootInParent = true;
                break;
            }
            parent = parent.parent;
        }
        return hasPrefabRootInParent;
    }
    isPartOfAssetInPrefabInstance(node) {
        const isPartOfInstance = this.isPartOfPrefabInstance(node);
        if (!isPartOfInstance) {
            return false;
        }
        const isPartOfAsset = this.isPartOfPrefabAsset(node);
        return isPartOfAsset;
    }
    /**
     * 需要考虑很多种嵌套情况,需要注意mountedChild上又挂其它prefab的问题
     * 1. prefabA->node...
     * 2. prefabA->moutedNode->prefabB->node
     * 3. prefabA->moutedPrefabB->node
     * 4. prefabA->moutedPrefabB->prefabC->node
     * 5. prefabA->prefabB->node
     * @param node
     * @returns
     */
    getOutMostPrefabInstanceInfo(node) {
        const targetPath = [];
        let outMostPrefabInstanceNode = null;
        let nodeIter = node;
        while (nodeIter) {
            const prefabInstance = nodeIter['_prefab']?.instance;
            // 向上查找到第一个预制体实例节点，判断改实例是否有prefabRootNode(嵌套预制体)
            // 当预制体实例不存在prefabRootNode时,或者prefabRootNode指向了当前根节点时，说明找到了最外层预制体实例
            if (prefabInstance) {
                targetPath.unshift(prefabInstance.fileId);
                outMostPrefabInstanceNode = nodeIter;
                // 非嵌套预制体，直接返回
                if (!prefabInstance.prefabRootNode) {
                    break;
                }
                const prefabRoot = prefabInstance.prefabRootNode;
                const rootNode = core_1.Service.Editor.getRootNode();
                if (prefabRoot && rootNode && isSameNode(prefabRoot, rootNode)) {
                    break;
                }
                else {
                    // 是嵌套预制体，直接从prefabRootNode开始继续查找
                    // 需要把节点树中的prefabInstance的fileId加入到targetPath中，因为getTargetMap的生成是按照节点树生成的
                    pushNestedPrefab(nodeIter, prefabInstance.prefabRootNode, targetPath);
                    // 避免死循环
                    if (nodeIter !== prefabInstance.prefabRootNode) {
                        nodeIter = prefabInstance.prefabRootNode;
                    }
                    else {
                        console.warn('getOutMostPrefabInstanceInfo failed: prefab instance root node has loop');
                        break;
                    }
                    continue;
                }
            }
            nodeIter = nodeIter.parent;
        }
        return { outMostPrefabInstanceNode, targetPath };
    }
    isSceneNode(node) {
        if (node instanceof cc_1.Scene) {
            return true;
        }
        return false;
    }
    /**
     * 是否是嵌套的预制体
     * @param node
     * @private
     */
    isNestedPrefab(node) {
        const prefab = node['_prefab'];
        const assetUuid = prefab?.asset?.uuid;
        if (!prefab || !assetUuid)
            return false;
        let parent = node.parent;
        while (parent) {
            // 向上遍历到场景
            if (parent === parent.scene) {
                break;
            }
            const parentPrefabInfo = parent['_prefab'];
            if (parentPrefabInfo && assetUuid !== parentPrefabInfo.asset?.uuid) {
                // 如果检查的节点是预制体根节点就直接 true
                if (prefab.instance) {
                    return true;
                }
                const isNested = this.isNestedPrefab(parent);
                if (!isNested) {
                    return true;
                }
            }
            parent = parent.parent;
        }
        return false;
    }
    getPrefabStateInfo(node) {
        let prefabState = PrefabState.NotAPrefab;
        let isUnwrappable = false;
        let isRevertable = false;
        let isApplicable = false;
        let isAddedChild = false;
        let isNested = false;
        let assetUuid = '';
        if (this.isSceneNode(node)) {
            return { state: prefabState, isUnwrappable, isRevertable, isApplicable, isAddedChild, isNested, assetUuid };
        }
        // @ts-ignore
        if (node['_prefab']) {
            // @ts-ignore
            if (node['_prefab'].asset) {
                // @ts-ignore
                assetUuid = node['_prefab'].asset._uuid;
            }
            // @ts-ignore
            const prefabInstance = node['_prefab'].instance;
            if (prefabInstance) {
                isUnwrappable = true;
                isRevertable = true;
                isApplicable = true;
                prefabState = PrefabState.PrefabInstance;
                const { outMostPrefabInstanceNode } = this.getOutMostPrefabInstanceInfo(node);
                if (outMostPrefabInstanceNode !== node) {
                    isUnwrappable = false;
                    isRevertable = false;
                    isApplicable = false;
                }
            }
            else {
                prefabState = PrefabState.PrefabChild;
            }
            // 检查是否是嵌套 prefab
            isNested = this.isNestedPrefab(node);
            // @ts-ignore
            if (!node['_prefab'].asset || node['_prefab'].asset.isDefault || node['_prefab'].asset.uuid === '') {
                prefabState = PrefabState.PrefabLostAsset;
                // 资源丢失时要允许unlink
                isUnwrappable = true;
            }
            if (this.isSubAsset(assetUuid)) {
                isApplicable = false;
            }
        }
        if (node.parent && !this.isSceneNode(node.parent)) {
            // @ts-ignore
            const parentPrefabInfo = node.parent['_prefab'];
            if (parentPrefabInfo) {
                const outMostPrefabInstanceInfo = this.getOutMostPrefabInstanceInfo(node.parent);
                if (outMostPrefabInstanceInfo && outMostPrefabInstanceInfo.outMostPrefabInstanceNode) {
                    if (this.isMountedChildOf(outMostPrefabInstanceInfo.outMostPrefabInstanceNode, node)) {
                        isAddedChild = true;
                    }
                }
            }
        }
        return { state: prefabState, isUnwrappable, isRevertable, isApplicable, isAddedChild, isNested, assetUuid };
    }
    getMountedRoot(nodeOrComp) {
        return nodeOrComp[cc_1.editorExtrasTag]?.mountedRoot;
    }
    setMountedRoot(nodeOrComp, mountedRoot) {
        if (!nodeOrComp) {
            return;
        }
        if (!nodeOrComp[cc_1.editorExtrasTag]) {
            nodeOrComp[cc_1.editorExtrasTag] = {};
        }
        nodeOrComp[cc_1.editorExtrasTag].mountedRoot = mountedRoot;
    }
    // 待优化，这里要是增加的节点多了会比较费时
    isMountedChildOf(prefabInstanceNode, node) {
        const mountedRoot = this.getMountedRoot(node);
        if (mountedRoot && mountedRoot === prefabInstanceNode) {
            return true;
        }
        return false;
    }
    isMountedComponent(component) {
        const node = component.node;
        if (!node) {
            return false;
        }
        const outMostPrefabInstanceInfo = this.getOutMostPrefabInstanceInfo(node);
        const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
        if (!outMostPrefabInstanceNode) {
            return false;
        }
        const mountedRoot = this.getMountedRoot(component);
        if (mountedRoot && mountedRoot === outMostPrefabInstanceNode) {
            return true;
        }
        return false;
    }
    getRemovedComponents(node) {
        const removedComps = [];
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return removedComps;
        }
        const outMostPrefabInstanceInfo = this.getOutMostPrefabInstanceInfo(node);
        const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
        if (!outMostPrefabInstanceNode) {
            return removedComps;
        }
        const targetPath = outMostPrefabInstanceInfo.targetPath;
        // @ts-ignore
        const outMostPrefabInstance = outMostPrefabInstanceNode['_prefab']?.instance;
        // @ts-ignore
        const outMostPrefabInfo = outMostPrefabInstanceNode['_prefab'];
        if (outMostPrefabInstance && outMostPrefabInfo && outMostPrefabInfo.asset) {
            if (outMostPrefabInstance.removedComponents.length <= 0) {
                return removedComps;
            }
            targetPath.splice(0, 1);
            targetPath.push(prefabInfo.fileId);
            const assetRootNode = this.getPrefabAssetNodeInstance(outMostPrefabInfo);
            if (!assetRootNode) {
                return removedComps;
            }
            const assetNode = this.getTarget(targetPath, assetRootNode, true);
            if (!assetNode) {
                return removedComps;
            }
            const curCompFileIDs = node.components.map((comp) => comp.__prefab?.fileId).filter((id) => !!id);
            for (const assetComp of assetNode.components) {
                if (assetComp.__prefab) {
                    if (!curCompFileIDs.includes(assetComp.__prefab.fileId)) {
                        removedComps.push(assetComp);
                    }
                }
            }
        }
        return removedComps;
    }
    checkToRemoveTargetOverride(source, root) {
        if (!root) {
            return;
        }
        // @ts-ignore
        if (this.removeTargetOverrideBySource(root['_prefab'], source)) {
            this.fireChangeMsg(root);
        }
    }
    findOutmostPrefabInstanceNodes(node, instanceRoots) {
        if (!node)
            return;
        const prefabInfo = node['_prefab'];
        if (prefabInfo?.instance) {
            // 遇到预制体时，要对mountedchildren进行递归,不能无脑对子节点递归
            instanceRoots.push(node);
            // 清空预制体及其嵌套预制体的nestedPrefabInstanceRoots
            if (prefabInfo.nestedPrefabInstanceRoots) {
                prefabInfo.nestedPrefabInstanceRoots.forEach((prefabNode) => {
                    // @ts-ignore
                    if (prefabNode['_prefab']) {
                        // @ts-ignore
                        prefabNode['_prefab'].nestedPrefabInstanceRoots = undefined;
                    }
                });
                prefabInfo.nestedPrefabInstanceRoots = undefined;
            }
            prefabInfo.instance?.mountedChildren?.forEach((mountedChildrenInfo) => {
                mountedChildrenInfo.nodes.forEach((child) => {
                    this.findOutmostPrefabInstanceNodes(child, instanceRoots);
                });
            });
        }
        else {
            // 普通节点一直递归
            node.children.forEach((child) => {
                this.findOutmostPrefabInstanceNodes(child, instanceRoots);
            });
        }
    }
    gatherPrefabInstanceRoots(rootNode) {
        // gather prefabInstance node info
        const instanceRoots = [];
        rootNode.children.forEach((child) => {
            if ((0, node_utils_1.isEditorNode)(child)) {
                return;
            }
            this.findOutmostPrefabInstanceNodes(child, instanceRoots);
        });
        if (instanceRoots.length > 0) {
            if (!rootNode['_prefab']) {
                rootNode['_prefab'] = this.createPrefabInfo(rootNode.uuid);
            }
            const rootPrefabInfo = rootNode['_prefab'];
            rootPrefabInfo.nestedPrefabInstanceRoots = instanceRoots;
        }
        else {
            const rootPrefabInfo = rootNode['_prefab'];
            if (rootPrefabInfo) {
                rootPrefabInfo.nestedPrefabInstanceRoots = undefined;
            }
        }
    }
    // public collectPrefabInstanceIDs(rootNode: Node){
    //     const prefabInfo = this.getPrefab(rootNode);
    //     const instances = prefabInfo?.nestedPrefabInstanceRoots;
    //     if (instances && instances.length > 0) {
    //         // 遍历instance上所有子节点（包括mounted的节点）
    //         instances.forEach(node => {
    //             const prefab = this.getPrefab(node);
    //             if (prefab && !this.getMountedRoot(node)) {
    //                 const ids: string[] = [];
    //                 node.walk((child) => {
    //                     ids.push(child.uuid);
    //                     child.components.forEach(component => {
    //                         if (component.uuid){
    //                             ids.push(component.uuid);
    //                         }
    //                     });
    //                 });
    //                 if (prefab.instance?.ids) {
    //                     prefab.instance.ids = ids;
    //                 }
    //                 // console.log('收集后的预制体id', prefab.instance?.ids.length);
    //             }
    //         });
    //     }
    // }
    // prefab 是否是子资源，比如FBX生成的prefab
    isSubAsset(uuid) {
        return uuid.includes('@');
    }
    removePrefabInfo(node) {
        this.fireBeforeChangeMsg(node);
        // @ts-ignore member access
        node['_prefab'] = null;
        // remove component prefabInfo
        node.components.forEach((comp) => {
            comp.__prefab = null;
        });
        this.fireChangeMsg(node);
    }
    // 有可能一些意外情况导致错误的MountedRoot的引用
    // 导致序列化了一些无效的数据
    // 这里校验MountedRoot的数是否准确
    checkMountedRootData(node, recursively) {
        const mountedRoot = this.getMountedRoot(node);
        if (mountedRoot) {
            let isRight = false;
            // @ts-ignore
            const prefabInstance = mountedRoot['_prefab']?.instance;
            if (prefabInstance && prefabInstance.mountedChildren) {
                for (let i = 0; i < prefabInstance.mountedChildren.length; i++) {
                    const mountedInfo = prefabInstance.mountedChildren[i];
                    if (mountedInfo.nodes.includes(node)) {
                        isRight = true;
                        break;
                    }
                }
            }
            if (!isRight) {
                // 校验不通过，删除MountedRoot数据
                this.setMountedRoot(node, undefined);
            }
        }
        node.components.forEach((comp) => {
            const compMountedRoot = this.getMountedRoot(comp);
            if (compMountedRoot) {
                let isRight = false;
                // @ts-ignore
                const prefabInstance = compMountedRoot['_prefab']?.instance;
                if (prefabInstance && prefabInstance.mountedComponents) {
                    for (let i = 0; i < prefabInstance.mountedComponents.length; i++) {
                        const mountedInfo = prefabInstance.mountedComponents[i];
                        if (mountedInfo.components.includes(comp)) {
                            isRight = true;
                            break;
                        }
                    }
                }
                if (!isRight) {
                    // 校验不通过，删除MountedRoot数据
                    this.setMountedRoot(comp, undefined);
                }
            }
        });
        if (recursively) {
            node.children.forEach((child) => {
                this.checkMountedRootData(child, true);
            });
        }
    }
    removePrefabInstanceRoots(rootNode) {
        const prefabInfo = rootNode['_prefab'];
        if (prefabInfo) {
            prefabInfo.nestedPrefabInstanceRoots = undefined;
        }
    }
    // 有些targetOverride里的source都为空了，需要去掉这些
    // 冗余数据
    checkTargetOverridesData(node) {
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return;
        }
        const targetOverrides = prefabInfo.targetOverrides;
        if (!targetOverrides) {
            return;
        }
        for (let i = targetOverrides.length - 1; i >= 0; i--) {
            const targetOverrideItr = targetOverrides[i];
            if (!targetOverrideItr || !targetOverrideItr.source) {
                targetOverrides.splice(i, 1);
            }
        }
    }
    /**
     * 判断节点是否是最外一层的PrefabInstance的Mounted节点
     * mountedChild的普通子节点也需要判断
     * @param node
     * @returns
     */
    isOutmostPrefabInstanceMountedChildren(node) {
        let nodeIter = node;
        while (nodeIter) {
            const mountedRoot = this.getMountedRoot(nodeIter);
            if (mountedRoot) {
                const outMostPrefabInstanceInfo = this.getOutMostPrefabInstanceInfo(mountedRoot);
                const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
                // 节点是挂在最外层的PrefabInstance下的mountedChildren
                if (outMostPrefabInstanceNode === mountedRoot) {
                    return true;
                }
            }
            nodeIter = nodeIter.parent;
            if (!nodeIter || this.isPrefabInstanceRoot(nodeIter)) {
                break;
            }
        }
        return false;
    }
    /**
     * 移除无效的propertyOverrides信息,移除组件时，需要移除关于该组件的propertyOverrides
     * @param root 预制体实例节点
     */
    removeInvalidPropertyOverrides(root) {
        const prefabInfo = root['_prefab'];
        if (prefabInfo && prefabInfo.instance) {
            const instance = prefabInfo.instance;
            const propertyOverrides = instance.propertyOverrides;
            const size = propertyOverrides.length;
            const targetMap = this.getTargetMap(root);
            if (!targetMap || Object.keys(targetMap).length === 0) {
                console.debug('removeInvalidPropertyOverrides return,targetMap is empty', root);
                return;
            }
            for (let index = size - 1; index >= 0; index--) {
                const propOverride = propertyOverrides[index];
                const targetInfo = propOverride.targetInfo;
                if (targetInfo) {
                    // 判断targetInfo是否存在，不存在的话，移除数据
                    const target = cc_1.Prefab._utils.getTarget(targetInfo.localID, targetMap);
                    if (!target) {
                        propertyOverrides.splice(index, 1);
                        // console.log('移除无效的propertyOverrides信息', propOverride);
                    }
                }
            }
        }
    }
    /**
     * 脚本属性不存在时，或者预制体内的子节点/组件丢失时,要移除数据
     * @param root
     * @returns
     */
    removeInvalidTargetOverrides(root) {
        const prefabInfo = root?.['_prefab'];
        if (prefabInfo) {
            const targetOverrides = prefabInfo.targetOverrides;
            if (!targetOverrides)
                return;
            for (let index = targetOverrides.length - 1; index >= 0; index--) {
                const info = targetOverrides[index];
                // 判断引用节点是否存在
                let source = info.source;
                const sourceInfo = info.sourceInfo;
                let target = null;
                const targetInfo = info.targetInfo;
                if (sourceInfo) {
                    if (info.source instanceof cc_1.Node) {
                        source = this.getTarget(sourceInfo.localID, info.source);
                    }
                }
                // source (引用的节点或组件)
                // info.target (被引用的目标节点的预制体根节点)
                // targetInfo (被引用的 TargetInfo 信息，用来定位具体在哪个)
                // 1.如果 source 与 info.target 都没有也就是查询不到 target 也需要剔除
                if (!source && !info.target) {
                    targetOverrides.splice(index, 1);
                    continue;
                }
                // 2.如果没有 source 存在 info.target 也存在 targetInfo，但是需要查询一下是否有 target，如果没有就进行剔除
                if (!source && info.target && targetInfo && targetInfo.localID) {
                    target = this.getTarget(targetInfo.localID, info.target);
                    if (!target) {
                        targetOverrides.splice(index, 1);
                        continue;
                    }
                }
                if (!source || !targetInfo) {
                    continue;
                }
                if (!(info.target instanceof cc_1.Node)) {
                    continue;
                }
                target = this.getTarget(targetInfo.localID, info.target);
                if (!target) {
                    continue;
                }
                // 属性不存在，目标不存在,类型不一致，则移除属性
                const propertyPath = info.propertyPath.slice();
                let targetPropOwner = source;
                for (let i = 0; i < propertyPath.length; i++) {
                    const propName = propertyPath[i];
                    const attr = cc_1.CCClass.Attr.getClassAttrs(targetPropOwner.constructor);
                    targetPropOwner = targetPropOwner[propName];
                    // propertyPath中间可能会断掉，比如数组被清空
                    if (!targetPropOwner) {
                        targetOverrides.splice(index, 1);
                        break;
                    }
                    if (i === propertyPath.length - 1) {
                        const attrKey = propName + DELIMETER + 'ctor';
                        // 条件一: 当前值的属性目标值类型匹配
                        // 条件二：脚本中的属性类型（attr的ctor）应该是target的父类
                        // #14140 #14944 #13612 #14007
                        // 这里的逻辑经过反复修改，因为可能性实在太多了
                        // 需要考虑数组变化，类型变化，值残留，自定义类型，子类等
                        // 后续应该将清理的操作用户变成用户主动操作,在面板中显示实例上的override信息，并提供删除选项
                        if (!isInClassChain(targetPropOwner.constructor, target.constructor)
                            || (attr && attr[attrKey] && !isInClassChain(target.constructor, attr[attrKey]))) {
                            targetOverrides.splice(index, 1);
                        }
                    }
                }
            }
        }
    }
    /**
     * 清理预制体冗余数据
     * @param root
     */
    removeInvalidPrefabData(root) {
        // 清理targetOverrides
        this.removeInvalidTargetOverrides(root);
        // 清理propertyOverrides
        const prefabInfo = root['_prefab'];
        const nestedInstance = prefabInfo?.nestedPrefabInstanceRoots;
        if (nestedInstance) {
            // 嵌套预制体
            nestedInstance.forEach((node) => {
                this.removeInvalidPropertyOverrides(node);
            });
        }
    }
    /**
     * 清除预制体中，嵌套预制体的propertOverrides对非预制体子节点的引用
     * @param root 预制体根节点
     * @return {nestedPrefabInstanceRoots:{illegalReference}}
     */
    removeInvalidPropertyOverrideReference(root) {
        const prefabInfo = this.getPrefab(root);
        const ret = new Map();
        if (prefabInfo) {
            prefabInfo.nestedPrefabInstanceRoots?.forEach((prefabInstanceNode) => {
                const nestPrefabInfo = this.getPrefab(prefabInstanceNode);
                const propertyOverrides = nestPrefabInfo?.instance?.propertyOverrides;
                if (propertyOverrides) {
                    for (let index = propertyOverrides.length - 1; index >= 0; index--) {
                        const props = propertyOverrides[index];
                        let val = props.value;
                        if (val instanceof cc.Component.EventHandler) {
                            val = val.target;
                        }
                        else if (val instanceof cc.Component) {
                            val = val.node;
                        }
                        if (val && val instanceof cc.Node && !val.isChildOf(root)) {
                            // console.warn('cleanIllegalPropertyOverrideReference', props);
                            propertyOverrides.splice(index, 1);
                            let backUp = ret.get(prefabInstanceNode);
                            if (!backUp) {
                                backUp = [];
                                ret.set(prefabInstanceNode, backUp);
                            }
                            backUp.push(props);
                        }
                    }
                }
            });
        }
        return ret;
    }
}
exports.prefabUtils = new PrefabUtil();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXRpbHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9zY2VuZS1wcm9jZXNzL3NlcnZpY2UvcHJlZmFiL3V0aWxzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7O0FBRWIsMkJBQW9HO0FBQ3BHLG1EQUFrRDtBQUNsRCxrQ0FBaUQ7QUFDakQsNENBQTZEO0FBRzdELE1BQU0sVUFBVSxHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsVUFBVSxDQUFDO0FBRTVDLE1BQU0sY0FBYyxHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsY0FBYyxDQUFDO0FBRXBELE1BQU0sY0FBYyxHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsY0FBYyxDQUFDO0FBRXBELE1BQU0sVUFBVSxHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsVUFBVSxDQUFDO0FBRTVDLE1BQU0sb0JBQW9CLEdBQUcsV0FBTSxDQUFDLE1BQU0sQ0FBQyxvQkFBb0IsQ0FBQztBQUVoRSxNQUFNLG1CQUFtQixHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsbUJBQW1CLENBQUM7QUFFOUQsTUFBTSxrQkFBa0IsR0FBRyxXQUFNLENBQUMsTUFBTSxDQUFDLGtCQUFrQixDQUFDO0FBRTVELE1BQU0scUJBQXFCLEdBQUcsV0FBTSxDQUFDLE1BQU0sQ0FBQyxxQkFBcUIsQ0FBQztBQUVsRSxJQUFZLFdBS1g7QUFMRCxXQUFZLFdBQVc7SUFDbkIseURBQWMsQ0FBQTtJQUNkLDJEQUFlLENBQUE7SUFDZixpRUFBa0IsQ0FBQTtJQUNsQixtRUFBbUIsQ0FBQTtBQUN2QixDQUFDLEVBTFcsV0FBVywyQkFBWCxXQUFXLFFBS3RCO0FBRUQsTUFBTSxPQUFPLEdBQUcsYUFBYSxDQUFDO0FBQzlCLE1BQU0sU0FBUyxHQUFHLFlBQU8sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDO0FBRXpDLFNBQVMsa0JBQWtCLENBQUMsTUFBNEIsRUFBRSxNQUE0QjtJQUNsRixJQUFJLENBQUMsTUFBTSxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7UUFDckIsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVELElBQUksTUFBTSxDQUFDLE1BQU0sS0FBSyxNQUFNLENBQUMsTUFBTSxFQUFFLENBQUM7UUFDbEMsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVELE9BQU8sTUFBTSxDQUFDLEtBQUssQ0FBQyxDQUFDLEtBQUssRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDLEtBQUssS0FBSyxNQUFNLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQztBQUNuRSxDQUFDO0FBRUQsU0FBUyxjQUFjLENBQUMsT0FBWSxFQUFFLE9BQVk7SUFDOUMsSUFBSSxPQUFPLElBQUksT0FBTyxFQUFFLENBQUM7UUFDckIsTUFBTSxLQUFLLEdBQUcsWUFBTyxDQUFDLG1CQUFtQixDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ25ELEtBQUssQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLENBQUM7UUFDcEIsT0FBTyxLQUFLLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxDQUFDO0lBQ25DLENBQUM7SUFDRCxPQUFPLEtBQUssQ0FBQztBQUNqQixDQUFDO0FBRUQsU0FBUyxVQUFVLENBQUMsR0FBUyxFQUFFLEdBQVM7SUFDcEMsT0FBTyxHQUFHLENBQUMsa0JBQWtCLEVBQUUsS0FBSyxHQUFHLENBQUMsa0JBQWtCLEVBQUUsSUFBSSxHQUFHLENBQUMsZUFBZSxFQUFFLEtBQUssR0FBRyxDQUFDLGVBQWUsRUFBRSxDQUFDO0FBQ3BILENBQUM7QUFFRCxTQUFTLGdCQUFnQixDQUFDLGdCQUFzQixFQUFFLElBQVUsRUFBRSxLQUFlO0lBQ3pFLElBQUksTUFBTSxHQUFHLGdCQUFnQixDQUFDLE1BQWMsQ0FBQztJQUM3QyxPQUFPLE1BQU0sSUFBSSxNQUFNLEtBQUssSUFBSSxFQUFFLENBQUM7UUFDL0IsSUFBSSxNQUFNLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxFQUFFLENBQUM7WUFDOUIsS0FBSyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQ3RELENBQUM7UUFDRCxNQUFNLEdBQUcsTUFBTSxDQUFDLE1BQWMsQ0FBQztJQUNuQyxDQUFDO0FBQ0wsQ0FBQztBQUVELE1BQU0sVUFBVTtJQUNMLE1BQU0sQ0FBQyxXQUFXLEdBQUcsV0FBVyxDQUFDO0lBQ2hDLG1CQUFtQixHQUFrQixJQUFJLEdBQUcsRUFBRSxDQUFDO0lBQy9DLDBCQUEwQixHQUEwQixJQUFJLEdBQUcsRUFBRSxDQUFDLENBQUMsbUNBQW1DO0lBRW5HLFNBQVMsQ0FBQyxJQUFVO1FBQ3ZCLE9BQU8sSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQzNCLENBQUM7SUFFRCxZQUFZO0lBQ0wsbUJBQW1CLENBQUMsSUFBVTtRQUNqQyxvQkFBYSxDQUFDLElBQUksQ0FBYyxvQkFBb0IsRUFBRSxJQUFJLENBQUMsQ0FBQztJQUNoRSxDQUFDO0lBRUQsV0FBVztJQUNKLGFBQWEsQ0FBQyxJQUFrQixFQUFFLE9BQVksRUFBRTtRQUNuRCxJQUFJLENBQUMsSUFBSSxHQUFHLHNCQUFhLENBQUMsbUJBQW1CLENBQUM7UUFDOUMsb0JBQWEsQ0FBQyxJQUFJLENBQWMsYUFBYSxFQUFFLElBQUksQ0FBQyxDQUFDO0lBQ3pELENBQUM7SUFFTSwwQkFBMEIsQ0FBQyxVQUFzQjtRQUNwRCxJQUFJLElBQUksQ0FBQywwQkFBMEIsQ0FBQyxHQUFHLENBQUMsVUFBVSxDQUFDLEVBQUUsQ0FBQztZQUNsRCxPQUFPLElBQUksQ0FBQywwQkFBMEIsQ0FBQyxHQUFHLENBQUMsVUFBVSxDQUFDLENBQUM7UUFDM0QsQ0FBQztRQUVELElBQUksYUFBYSxHQUFxQixTQUFTLENBQUM7UUFDaEQsSUFBSSxVQUFVLElBQUksVUFBVSxDQUFDLEtBQUssSUFBSSxJQUFBLFlBQU8sRUFBQyxVQUFVLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQztZQUM5RCxhQUFhLEdBQUcsSUFBQSxnQkFBVyxFQUFDLFVBQVUsQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUNsRCxDQUFDO1FBRUQsSUFBSSxhQUFhLEVBQUUsQ0FBQztZQUNoQixhQUFhO1lBQ2IsTUFBTSxjQUFjLEdBQUcsYUFBYSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1lBQ2hELElBQUksY0FBYyxFQUFFLENBQUM7Z0JBQ2pCLGNBQWMsQ0FBQyxRQUFRLEdBQUcsVUFBVSxDQUFDLFFBQVEsQ0FBQztZQUNsRCxDQUFDO1lBRUQsSUFBSSxDQUFDLDBCQUEwQixDQUFDLEdBQUcsQ0FBQyxVQUFVLEVBQUUsYUFBYSxDQUFDLENBQUM7UUFDbkUsQ0FBQztRQUVELE9BQU8sYUFBYSxDQUFDO0lBQ3pCLENBQUM7SUFFTSxVQUFVO1FBQ2IsSUFBSSxDQUFDLG1CQUFtQixDQUFDLEtBQUssRUFBRSxDQUFDO1FBQ2pDLElBQUksQ0FBQywwQkFBMEIsQ0FBQyxLQUFLLEVBQUUsQ0FBQztJQUM1QyxDQUFDO0lBRU0sa0NBQWtDLENBQUMsVUFBc0I7UUFDNUQsSUFBSSxJQUFJLENBQUMsMEJBQTBCLENBQUMsR0FBRyxDQUFDLFVBQVUsQ0FBQyxFQUFFLENBQUM7WUFDbEQsSUFBSSxDQUFDLDBCQUEwQixDQUFDLE1BQU0sQ0FBQyxVQUFVLENBQUMsQ0FBQztRQUN2RCxDQUFDO0lBQ0wsQ0FBQztJQUVEOzs7O09BSUc7SUFDSSxZQUFZLENBQUMsSUFBVSxFQUFFLFFBQVEsR0FBRyxLQUFLO1FBQzVDLElBQUksUUFBUSxJQUFJLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztZQUNqRCxPQUFPLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDOUMsQ0FBQztRQUVELE1BQU0sY0FBYyxHQUFHLEVBQUUsQ0FBQztRQUMxQixJQUFJLENBQUMsaUJBQWlCLENBQUMsSUFBSSxFQUFFLGNBQWMsRUFBRSxJQUFJLENBQUMsQ0FBQztRQUVuRCxJQUFJLENBQUMsbUJBQW1CLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxjQUFjLENBQUMsQ0FBQztRQUVuRCxPQUFPLGNBQWMsQ0FBQztJQUMxQixDQUFDO0lBRUQsd0JBQXdCO0lBQ2pCLFNBQVMsQ0FBQyxPQUFpQixFQUFFLElBQVUsRUFBRSxRQUFRLEdBQUcsS0FBSztRQUM1RCxNQUFNLFNBQVMsR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQztRQUNwRCxPQUFPLFdBQU0sQ0FBQyxNQUFNLENBQUMsU0FBUyxDQUFDLE9BQU8sRUFBRSxTQUFTLENBQUMsQ0FBQztJQUN2RCxDQUFDO0lBRUQsa0VBQWtFO0lBQzFELGlCQUFpQixDQUFDLElBQVUsRUFBRSxTQUFjLEVBQUUsTUFBZTtRQUNqRSxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDUixPQUFPO1FBQ1gsQ0FBQztRQUNELElBQUksWUFBWSxHQUFHLFNBQVMsQ0FBQztRQUU3QixNQUFNLGNBQWMsR0FBRyxJQUFJLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFDO1FBQ2pELElBQUksQ0FBQyxNQUFNLElBQUksY0FBYyxFQUFFLENBQUM7WUFDNUIsU0FBUyxDQUFDLGNBQWMsQ0FBQyxNQUFNLENBQUMsR0FBRyxFQUFFLENBQUM7WUFDdEMsWUFBWSxHQUFHLFNBQVMsQ0FBQyxjQUFjLENBQUMsTUFBTSxDQUFDLENBQUM7UUFDcEQsQ0FBQztRQUVELE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUNuQyxJQUFJLFVBQVUsRUFBRSxDQUFDO1lBQ2IsWUFBWSxDQUFDLFVBQVUsQ0FBQyxNQUFNLENBQUMsR0FBRyxJQUFJLENBQUM7UUFDM0MsQ0FBQztRQUVELE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUM7UUFDbkMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLFVBQVUsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUN6QyxNQUFNLElBQUksR0FBRyxVQUFVLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDM0IsSUFBSSxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ2hCLFlBQVksQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxHQUFHLElBQUksQ0FBQztZQUM5QyxDQUFDO1FBQ0wsQ0FBQztRQUVELEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQzVDLE1BQU0sU0FBUyxHQUFHLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDbkMsSUFBSSxDQUFDLGlCQUFpQixDQUFDLFNBQVMsRUFBRSxZQUFZLEVBQUUsS0FBSyxDQUFDLENBQUM7UUFDM0QsQ0FBQztRQUVELElBQUksY0FBYyxJQUFJLGNBQWMsQ0FBQyxlQUFlLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQzlELEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxjQUFjLENBQUMsZUFBZSxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO2dCQUM3RCxNQUFNLFNBQVMsR0FBRyxjQUFjLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDO2dCQUNwRCxJQUFJLFNBQVMsSUFBSSxTQUFTLENBQUMsVUFBVSxFQUFFLENBQUM7b0JBQ3BDLElBQUksZ0JBQWdCLEdBQUcsWUFBWSxDQUFDO29CQUNwQyxNQUFNLE9BQU8sR0FBRyxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQztvQkFDN0MsSUFBSSxPQUFPLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO3dCQUNyQixLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsT0FBTyxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQzs0QkFDMUMsZ0JBQWdCLEdBQUcsZ0JBQWdCLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7d0JBQ3BELENBQUM7b0JBQ0wsQ0FBQztvQkFDRCw4Q0FBOEM7b0JBQzlDLElBQUksU0FBUyxDQUFDLEtBQUssSUFBSSxnQkFBZ0IsRUFBRSxDQUFDO3dCQUN0QyxLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsU0FBUyxDQUFDLEtBQUssQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQzs0QkFDOUMsTUFBTSxTQUFTLEdBQUcsU0FBUyxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQzs0QkFFckMsSUFBSSxDQUFDLFNBQVMsRUFBRSxDQUFDO2dDQUNiLFNBQVM7NEJBQ2IsQ0FBQzs0QkFFRCw2Q0FBNkM7NEJBQzdDLElBQUksQ0FBQyxpQkFBaUIsQ0FBQyxTQUFTLEVBQUUsZ0JBQWdCLEVBQUUsS0FBSyxDQUFDLENBQUM7d0JBQy9ELENBQUM7b0JBQ0wsQ0FBQztnQkFDTCxDQUFDO1lBQ0wsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRU0sK0JBQStCLENBQUMsSUFBVSxFQUFFLFFBQWtCO1FBQ2pFLHVCQUF1QjtRQUN2QixNQUFNLHlCQUF5QixHQUFHLElBQUksQ0FBQyw0QkFBNEIsQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUMxRSxNQUFNLHlCQUF5QixHQUFnQix5QkFBeUIsQ0FBQyx5QkFBeUIsQ0FBQztRQUNuRyxJQUFJLENBQUMseUJBQXlCLEVBQUUsQ0FBQztZQUM3QixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBQ0QsTUFBTSxVQUFVLEdBQWEseUJBQXlCLENBQUMsVUFBVSxDQUFDO1FBQ2xFLGFBQWE7UUFDYixNQUFNLHFCQUFxQixHQUE2Qyx5QkFBeUIsQ0FBQyxTQUFTLENBQUMsRUFBRSxRQUFRLENBQUM7UUFFdkgsSUFBSSxNQUFNLEdBQUcsSUFBSSxDQUFDO1FBQ2xCLElBQUkscUJBQXFCLEVBQUUsQ0FBQztZQUN4QixVQUFVLENBQUMsTUFBTSxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQyxDQUFDLGlFQUFpRTtZQUMxRixJQUFJLGdCQUFnQixHQUFhLEVBQUUsQ0FBQyxDQUFDLCtCQUErQjtZQUVwRSxJQUFJLFFBQVEsQ0FBQyxNQUFNLElBQUksQ0FBQyxFQUFFLENBQUM7Z0JBQ3ZCLE9BQU8sSUFBSSxDQUFDO1lBQ2hCLENBQUM7WUFFRCxJQUFJLFFBQVEsQ0FBQyxDQUFDLENBQUMsS0FBSyxPQUFPLEVBQUUsQ0FBQztnQkFDMUIsSUFBSSxRQUFRLENBQUMsTUFBTSxLQUFLLENBQUMsRUFBRSxDQUFDO29CQUN4QixtQkFBbUI7b0JBQ25CLE9BQU8sSUFBSSxDQUFDO2dCQUNoQixDQUFDO2dCQUVELElBQUksUUFBUSxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztvQkFDeEIsc0JBQXNCO29CQUN0QixPQUFPLElBQUksQ0FBQztnQkFDaEIsQ0FBQztnQkFFRCxZQUFZO2dCQUNaLE1BQU0sSUFBSSxHQUFJLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQVMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQztnQkFDckQsSUFBSSxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7b0JBQ2hCLFVBQVUsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQztvQkFDdEMsZ0JBQWdCLEdBQUcsUUFBUSxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQztvQkFDckMsTUFBTSxHQUFHLElBQUksQ0FBQztnQkFDbEIsQ0FBQztxQkFBTSxDQUFDO29CQUNKLHNFQUFzRTtvQkFDdEUsOENBQThDO29CQUM5QyxPQUFPLElBQUksQ0FBQztnQkFDaEIsQ0FBQztZQUNMLENBQUM7aUJBQU0sQ0FBQztnQkFDSixPQUFPO2dCQUNQLGFBQWE7Z0JBQ2IsTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO2dCQUVuQyxJQUFJLFVBQVUsRUFBRSxDQUFDO29CQUNiLFVBQVUsQ0FBQyxJQUFJLENBQUMsVUFBVSxDQUFDLE1BQU0sQ0FBQyxDQUFDO29CQUNuQyxnQkFBZ0IsR0FBRyxRQUFRLENBQUM7Z0JBQ2hDLENBQUM7cUJBQU0sQ0FBQztvQkFDSixPQUFPLENBQUMsS0FBSyxDQUFDLFNBQVMsSUFBSSxDQUFDLElBQUksNEJBQTRCLENBQUMsQ0FBQztnQkFDbEUsQ0FBQztZQUNMLENBQUM7WUFFRCxPQUFPLEVBQUUseUJBQXlCLEVBQUUsVUFBVSxFQUFFLGdCQUFnQixFQUFFLE1BQU0sRUFBRSxDQUFDO1FBQy9FLENBQUM7UUFFRCxPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0lBRU0scUJBQXFCLENBQUMsSUFBVSxFQUFFLFFBQTZCLFNBQVM7UUFDM0Usd0VBQXdFO1FBQ3hFLE1BQU0sU0FBUyxHQUFHLElBQUEsZ0JBQVcsRUFBQyxJQUFJLENBQUMsQ0FBQztRQUNwQyx1Q0FBdUM7UUFDdkMsSUFBSSxDQUFDLHFCQUFxQixDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBRXRDLE1BQU0sTUFBTSxHQUFHLElBQUksRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQy9CLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxnQkFBZ0IsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDcEQsVUFBVSxDQUFDLEtBQUssR0FBRyxNQUFNLENBQUM7UUFDMUIsVUFBVSxDQUFDLElBQUksR0FBRyxTQUFTLENBQUM7UUFFNUIsVUFBVTtRQUNWLE1BQU0sYUFBYSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsU0FBUyxDQUFlLENBQUM7UUFDOUQsSUFBSSxhQUFhLEVBQUUsQ0FBQztZQUNoQixNQUFNLENBQUMsa0JBQWtCLEdBQUcsYUFBYSxDQUFDLEtBQUssRUFBRSxrQkFBa0IsQ0FBQztZQUNwRSxNQUFNLENBQUMsVUFBVSxHQUFHLGFBQWEsQ0FBQyxLQUFLLEVBQUUsVUFBVSxDQUFDO1lBQ3BELFVBQVUsQ0FBQyxlQUFlLEdBQUcsYUFBYSxDQUFDLGVBQWUsQ0FBQztZQUMzRCxVQUFVLENBQUMsTUFBTSxHQUFHLGFBQWEsQ0FBQyxNQUFNLENBQUM7UUFDN0MsQ0FBQztRQUNELGFBQWE7UUFDYixTQUFTLENBQUMsU0FBUyxDQUFDLEdBQUcsVUFBVSxDQUFDO1FBRWxDLE1BQU0sZUFBZSxHQUFXLEVBQUUsQ0FBQztRQUNuQyxvRUFBb0U7UUFDcEUsSUFBSSxDQUFDLFFBQVEsQ0FBQyxTQUFTLEVBQUUsQ0FBQyxLQUFXLEVBQUUsT0FBZ0IsRUFBRSxFQUFFO1lBQ3ZELDBCQUEwQjtZQUMxQixJQUFJLEtBQUssQ0FBQyxRQUFRLEdBQUcsRUFBRSxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsZUFBZSxFQUFFLENBQUM7Z0JBQ25ELE9BQU87WUFDWCxDQUFDO1lBQ0QsTUFBTSxXQUFXLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxLQUFLLENBQUMsQ0FBQztZQUMxQyxJQUFJLFdBQVcsRUFBRSxDQUFDO2dCQUNkLElBQUksV0FBVyxDQUFDLFFBQVEsRUFBRSxDQUFDO29CQUN2QixZQUFZO29CQUNaLE1BQU0sRUFBRSx5QkFBeUIsRUFBRSxHQUFHLElBQUksQ0FBQyw0QkFBNEIsQ0FBQyxLQUFLLENBQUMsQ0FBQztvQkFDL0UsSUFBSSx5QkFBeUIsS0FBSyxLQUFLLEVBQUUsQ0FBQzt3QkFDdEMsV0FBVyxDQUFDLHlCQUF5QixHQUFHLFNBQVMsQ0FBQzt3QkFDbEQsV0FBVyxDQUFDLFFBQVEsQ0FBQyxjQUFjLEdBQUcsU0FBUyxDQUFDO3dCQUNoRCxlQUFlLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxDQUFDO29CQUNoQyxDQUFDO2dCQUNMLENBQUM7cUJBQU0sQ0FBQztvQkFDSixJQUFJLEtBQUssQ0FBQyxTQUFTLENBQUMsRUFBRSxDQUFDO3dCQUNuQixLQUFLLENBQUMsU0FBUyxDQUFDLENBQUMsSUFBSSxHQUFHLFVBQVUsQ0FBQyxJQUFJLENBQUM7d0JBQ3hDLEtBQUssQ0FBQyxTQUFTLENBQUMsQ0FBQyxLQUFLLEdBQUcsVUFBVSxDQUFDLEtBQUssQ0FBQztvQkFDOUMsQ0FBQztnQkFDTCxDQUFDO1lBQ0wsQ0FBQztpQkFBTSxDQUFDO2dCQUNKLE1BQU0sU0FBUyxHQUFHLElBQUksVUFBVSxFQUFFLENBQUM7Z0JBQ25DLFNBQVMsQ0FBQyxJQUFJLEdBQUcsVUFBVSxDQUFDLElBQUksQ0FBQztnQkFDakMsU0FBUyxDQUFDLEtBQUssR0FBRyxVQUFVLENBQUMsS0FBSyxDQUFDO2dCQUNuQyxTQUFTLENBQUMsTUFBTSxHQUFHLEtBQUssQ0FBQyxJQUFJLENBQUM7Z0JBRTlCLEtBQUssQ0FBQyxTQUFTLENBQUMsR0FBRyxTQUFTLENBQUM7WUFDakMsQ0FBQztZQUVELGdDQUFnQztZQUNoQyxJQUFJLEtBQUssQ0FBQyxVQUFVLElBQUksS0FBSyxDQUFDLFVBQVUsQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDOUMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLEtBQUssQ0FBQyxVQUFVLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7b0JBQy9DLE1BQU0sSUFBSSxHQUFHLEtBQUssQ0FBQyxVQUFVLENBQUMsQ0FBQyxDQUFDLENBQUM7b0JBQ2pDLElBQUksQ0FBQyxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7d0JBQ2pCLElBQUksQ0FBQyxRQUFRLEdBQUcsSUFBSSxjQUFjLEVBQUUsQ0FBQzt3QkFDckMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQztvQkFDckMsQ0FBQztnQkFDTCxDQUFDO1lBQ0wsQ0FBQztRQUNMLENBQUMsQ0FBQyxDQUFDO1FBQ0gsVUFBVSxDQUFDLHlCQUF5QixHQUFHLGVBQWUsQ0FBQyxNQUFNLEdBQUcsQ0FBQyxDQUFDLENBQUMsQ0FBQyxlQUFlLENBQUMsQ0FBQyxDQUFDLFNBQVMsQ0FBQztRQUVoRywrREFBK0Q7UUFDL0QsTUFBTSxnQkFBZ0IsR0FBRyxhQUFhLENBQUMsV0FBVyxDQUFDLGlCQUFpQixDQUFDLFNBQVMsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUV2RixJQUFJLENBQUMsdUJBQXVCLENBQUMsU0FBUyxDQUFDLENBQUM7UUFDeEMsSUFBSSxDQUFDLGNBQWMsQ0FBQyxTQUFTLEVBQUUsU0FBUyxDQUFDLENBQUM7UUFDMUMsTUFBTSxDQUFDLElBQUksR0FBRyxTQUFTLENBQUM7UUFDeEIsT0FBTztZQUNILE1BQU0sRUFBRSxNQUFNO1lBQ2QsZ0JBQWdCLEVBQUUsZ0JBQWdCO1NBQ3JDLENBQUM7SUFDTixDQUFDO0lBRU0sYUFBYSxDQUFDLElBQVUsRUFBRSxRQUFjLEVBQUUsTUFBMEI7UUFDdkUsT0FBTyxhQUFhLENBQUMsV0FBVyxDQUFDLGFBQWEsQ0FBQyxJQUFJLEVBQUUsUUFBUSxFQUFFLE1BQU0sQ0FBQyxDQUFDO0lBQzNFLENBQUM7SUFFTSxRQUFRLENBQUMsSUFBVSxFQUFFLE1BQXdELEVBQUUsT0FBTyxHQUFHLEtBQUs7UUFDakcsYUFBYSxDQUFDLFdBQVcsQ0FBQyxRQUFRLENBQUMsSUFBSSxFQUFFLE1BQU0sRUFBRSxPQUFPLENBQUMsQ0FBQztJQUM5RCxDQUFDO0lBRU0sd0JBQXdCLENBQUMsSUFBZTtRQUMzQyxJQUFJLENBQUMsSUFBSSxDQUFDLFFBQVEsRUFBRSxDQUFDO1lBQ2pCLElBQUksQ0FBQyxRQUFRLEdBQUcsSUFBSSxjQUFjLEVBQUUsQ0FBQztRQUN6QyxDQUFDO1FBRUQsSUFBSSxDQUFDLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztZQUNqQixPQUFPO1FBQ1gsQ0FBQztRQUVELElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxHQUFHLElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQztJQUNuRixDQUFDO0lBRUQ7Ozs7T0FJRztJQUNJLDBCQUEwQixDQUFDLFFBQXVCO1FBQ3JELElBQUksSUFBSSxHQUFnQixJQUFJLENBQUM7UUFDN0IsSUFBSSxPQUFPLFFBQVEsS0FBSyxRQUFRLEVBQUUsQ0FBQztZQUMvQixJQUFJLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDaEQsQ0FBQzthQUFNLENBQUM7WUFDSixJQUFJLEdBQUcsUUFBUSxDQUFDO1FBQ3BCLENBQUM7UUFFRCxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDUixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBQ0QsTUFBTSxFQUFFLE1BQU0sRUFBRSxnQkFBZ0IsRUFBRSxHQUFHLElBQUksQ0FBQyxxQkFBcUIsQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUN0RSxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDVixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBRUQseUNBQXlDO1FBQ3pDLE1BQU0sQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLENBQUMsUUFBUSxHQUFHLFNBQVMsQ0FBQztRQUU1QyxtREFBbUQ7UUFDbkQsSUFBSSxDQUFDLHNDQUFzQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUV6RCxNQUFNLElBQUksR0FBRyxhQUFhLENBQUMsU0FBUyxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBRTdDLHFCQUFxQjtRQUNyQixPQUFPO1lBQ0gsVUFBVSxFQUFFLElBQWM7WUFDMUIsZ0JBQWdCLEVBQUUsZ0JBQWdCO1NBQ3JDLENBQUM7UUFDRix5QkFBeUI7SUFDN0IsQ0FBQztJQUVNLHFCQUFxQixDQUFDLElBQVU7UUFDbkMsYUFBYTtRQUNiLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUNuQyxJQUFJLENBQUMsVUFBVSxFQUFFLENBQUM7WUFDZCxPQUFPO1FBQ1gsQ0FBQztRQUVELElBQUksQ0FBQyxVQUFVLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDdkIsT0FBTztRQUNYLENBQUM7UUFFRCxNQUFNLGVBQWUsR0FBRyxVQUFVLENBQUMsUUFBUSxDQUFDLGVBQWUsQ0FBQztRQUM1RCxlQUFlLENBQUMsT0FBTyxDQUFDLENBQUMsZ0JBQWdCLEVBQUUsRUFBRTtZQUN6QyxnQkFBZ0IsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDLENBQUMsSUFBSSxFQUFFLEVBQUU7Z0JBQ3BDLElBQUksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLFNBQVMsQ0FBQyxDQUFDO1lBQ3pDLENBQUMsQ0FBQyxDQUFDO1FBQ1AsQ0FBQyxDQUFDLENBQUM7UUFFSCxNQUFNLGlCQUFpQixHQUFHLFVBQVUsQ0FBQyxRQUFRLENBQUMsaUJBQWlCLENBQUM7UUFDaEUsaUJBQWlCLENBQUMsT0FBTyxDQUFDLENBQUMsZUFBZSxFQUFFLEVBQUU7WUFDMUMsZUFBZSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsQ0FBQyxJQUFJLEVBQUUsRUFBRTtnQkFDeEMsSUFBSSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsU0FBUyxDQUFDLENBQUM7WUFDekMsQ0FBQyxDQUFDLENBQUM7UUFDUCxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFTSxZQUFZO1FBQ2YsT0FBTyxhQUFhLENBQUMsU0FBUyxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsQ0FBQztJQUNsRCxDQUFDO0lBRU0sb0JBQW9CO1FBQ3ZCLE1BQU0sY0FBYyxHQUFHLElBQUksY0FBYyxFQUFFLENBQUM7UUFDNUMsY0FBYyxDQUFDLE1BQU0sR0FBRyxJQUFJLENBQUMsWUFBWSxFQUFFLENBQUM7UUFFNUMsT0FBTyxjQUFjLENBQUM7SUFDMUIsQ0FBQztJQUVNLGdCQUFnQixDQUFDLE1BQWM7UUFDbEMsTUFBTSxVQUFVLEdBQUcsSUFBSSxVQUFVLEVBQUUsQ0FBQztRQUNwQyxVQUFVLENBQUMsTUFBTSxHQUFHLE1BQU0sQ0FBQztRQUMzQixPQUFPLFVBQVUsQ0FBQztJQUN0QixDQUFDO0lBRU0sMEJBQTBCLENBQUMsUUFBd0I7UUFDdEQsTUFBTSxXQUFXLEdBQUcsSUFBSSxDQUFDLG9CQUFvQixFQUFFLENBQUM7UUFDaEQsc0JBQXNCO1FBQ3RCLE1BQU0sd0JBQXdCLEdBQUcsUUFBUSxDQUFDLGlCQUFpQixDQUFDO1FBQzVELFdBQVcsQ0FBQyxpQkFBaUIsR0FBRyxFQUFFLENBQUM7UUFDbkMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLHdCQUF3QixDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ3ZELE1BQU0sdUJBQXVCLEdBQUcsd0JBQXdCLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDNUQsTUFBTSxZQUFZLEdBQUcsSUFBSSxvQkFBb0IsRUFBRSxDQUFDO1lBQ2hELFlBQVksQ0FBQyxVQUFVLEdBQUcsdUJBQXVCLENBQUMsVUFBVSxDQUFDO1lBQzdELFlBQVksQ0FBQyxZQUFZLEdBQUcsdUJBQXVCLENBQUMsWUFBWSxDQUFDO1lBQ2pFLFlBQVksQ0FBQyxLQUFLLEdBQUcsdUJBQXVCLENBQUMsS0FBSyxDQUFDO1lBQ25ELFdBQVcsQ0FBQyxpQkFBaUIsQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUM7UUFDckQsQ0FBQztRQUVELG9CQUFvQjtRQUNwQixNQUFNLG9CQUFvQixHQUFHLFFBQVEsQ0FBQyxlQUFlLENBQUM7UUFDdEQsV0FBVyxDQUFDLGVBQWUsR0FBRyxFQUFFLENBQUM7UUFDakMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLG9CQUFvQixDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ25ELE1BQU0sdUJBQXVCLEdBQUcsb0JBQW9CLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDeEQsTUFBTSxZQUFZLEdBQUcsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO1lBQy9DLFlBQVksQ0FBQyxVQUFVLEdBQUcsdUJBQXVCLENBQUMsVUFBVSxDQUFDO1lBQzdELFlBQVksQ0FBQyxLQUFLLEdBQUcsdUJBQXVCLENBQUMsS0FBSyxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQzNELFdBQVcsQ0FBQyxlQUFlLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxDQUFDO1FBQ25ELENBQUM7UUFFRCxzQkFBc0I7UUFDdEIsTUFBTSxzQkFBc0IsR0FBRyxRQUFRLENBQUMsaUJBQWlCLENBQUM7UUFDMUQsV0FBVyxDQUFDLGlCQUFpQixHQUFHLEVBQUUsQ0FBQztRQUNuQyxLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsc0JBQXNCLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDckQsTUFBTSxzQkFBc0IsR0FBRyxzQkFBc0IsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUN6RCxNQUFNLFdBQVcsR0FBRyxJQUFJLHFCQUFxQixFQUFFLENBQUM7WUFDaEQsV0FBVyxDQUFDLFVBQVUsR0FBRyxzQkFBc0IsQ0FBQyxVQUFVLENBQUM7WUFDM0QsV0FBVyxDQUFDLFVBQVUsR0FBRyxzQkFBc0IsQ0FBQyxVQUFVLENBQUMsS0FBSyxFQUFFLENBQUM7WUFDbkUsV0FBVyxDQUFDLGlCQUFpQixDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsQ0FBQztRQUNwRCxDQUFDO1FBRUQsc0JBQXNCO1FBQ3RCLFdBQVcsQ0FBQyxpQkFBaUIsR0FBRyxRQUFRLENBQUMsaUJBQWlCLENBQUMsS0FBSyxFQUFFLENBQUM7UUFFbkUsT0FBTyxXQUFXLENBQUM7SUFDdkIsQ0FBQztJQUVNLHFCQUFxQixDQUFDLElBQVU7UUFDbkMsSUFBSSxNQUFNLEdBQWdCLElBQUksQ0FBQztRQUMvQixJQUFJLElBQUksR0FBZ0IsSUFBSSxDQUFDO1FBQzdCLE9BQU8sTUFBTSxFQUFFLENBQUM7WUFDWiwyQkFBMkI7WUFDM0IsSUFBSSxNQUFNLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxFQUFFLENBQUM7Z0JBQzlCLElBQUksR0FBRyxNQUFNLENBQUM7Z0JBQ2QsTUFBTTtZQUNWLENBQUM7WUFDRCxNQUFNLEdBQUcsTUFBTSxDQUFDLE1BQU0sQ0FBQztRQUMzQixDQUFDO1FBRUQsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUVELDBCQUEwQixDQUFDLGNBQWtDLEVBQUUsTUFBd0IsRUFBRSxhQUFtQyxFQUFFLFFBQWtCO1FBQzVJLElBQUksY0FBYyxDQUFDLE1BQU0sS0FBSyxNQUFNO1lBQ2hDLENBQUMsQ0FBQyxDQUFDLGFBQWEsSUFBSSxDQUFDLGNBQWMsQ0FBQyxVQUFVLENBQUM7Z0JBQzNDLGtCQUFrQixDQUFDLGFBQWEsRUFBRSxjQUFjLENBQUMsVUFBVSxFQUFFLE9BQU8sQ0FBQyxDQUFDO1lBQzFFLGtCQUFrQixDQUFDLGNBQWMsQ0FBQyxZQUFZLEVBQUUsUUFBUSxDQUFDLEVBQUUsQ0FBQztZQUM1RCxPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBRUQsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVELGFBQWEsQ0FBQyxNQUFpQjtRQUMzQix1Q0FBdUM7UUFDdkMsdUNBQXVDO1FBQ3ZDLHFFQUFxRTtRQUNyRSxJQUFJLFlBQVksR0FBcUIsTUFBTSxDQUFDO1FBQzVDLElBQUksYUFBYSxDQUFDO1FBQ2xCLE1BQU0sVUFBVSxHQUFHLE1BQU0sQ0FBQyxJQUFJLENBQUM7UUFDL0IsSUFBSSxDQUFDLFVBQVUsRUFBRSxDQUFDO1lBQ2QsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELGFBQWE7UUFDYixJQUFJLFVBQVUsQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDO1lBQzVELHVCQUF1QjtZQUN2QixNQUFNLHlCQUF5QixHQUFHLElBQUksQ0FBQyw0QkFBNEIsQ0FBQyxVQUFVLENBQUMsQ0FBQztZQUNoRixNQUFNLHlCQUF5QixHQUFnQix5QkFBeUIsQ0FBQyx5QkFBeUIsQ0FBQztZQUVuRyxJQUFJLHlCQUF5QixFQUFFLENBQUM7Z0JBQzVCLFlBQVksR0FBRyx5QkFBeUIsQ0FBQztnQkFDekMsYUFBYSxHQUFHLHlCQUF5QixDQUFDLFVBQVUsQ0FBQztnQkFDckQsYUFBYSxDQUFDLE1BQU0sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxnQ0FBZ0M7Z0JBQzVELElBQUksTUFBTSxDQUFDLFFBQVEsRUFBRSxNQUFNLEVBQUUsQ0FBQztvQkFDMUIsYUFBYSxDQUFDLElBQUksQ0FBQyxNQUFNLENBQUMsUUFBUSxFQUFFLE1BQU0sQ0FBQyxDQUFDO2dCQUNoRCxDQUFDO3FCQUFNLENBQUM7b0JBQ0osT0FBTyxDQUFDLEtBQUssQ0FBQyxrQ0FBa0MsTUFBTSxDQUFDLElBQUksYUFBYSxNQUFNLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDLENBQUM7Z0JBQ2hHLENBQUM7WUFFTCxDQUFDO1FBQ0wsQ0FBQztRQUVELE9BQU8sRUFBRSxZQUFZLEVBQUUsYUFBYSxFQUFFLENBQUM7SUFDM0MsQ0FBQztJQUVNLDRCQUE0QixDQUFDLFVBQWtDLEVBQUUsTUFBd0I7UUFDNUYsSUFBSSxDQUFDLFVBQVUsRUFBRSxDQUFDO1lBQ2QsT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztRQUVELElBQUksQ0FBQyxVQUFVLENBQUMsZUFBZSxFQUFFLENBQUM7WUFDOUIsT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztRQUVELElBQUksWUFBWSxHQUFHLEtBQUssQ0FBQztRQUN6QixLQUFLLElBQUksQ0FBQyxHQUFHLFVBQVUsQ0FBQyxlQUFlLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDOUQsTUFBTSxpQkFBaUIsR0FBRyxVQUFVLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ3hELElBQUksaUJBQWlCLENBQUMsTUFBTSxLQUFLLE1BQU0sRUFBRSxDQUFDO2dCQUN0QyxVQUFVLENBQUMsZUFBZSxDQUFDLE1BQU0sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUM7Z0JBQ3hDLFlBQVksR0FBRyxJQUFJLENBQUM7WUFDeEIsQ0FBQztRQUNMLENBQUM7UUFFRCxPQUFPLFlBQVksQ0FBQztJQUN4QixDQUFDO0lBRU0sb0JBQW9CLENBQUMsVUFBeUMsRUFBRSxNQUFpQixFQUFFLFFBQWtCO1FBQ3hHLElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztZQUNkLE9BQU8sS0FBSyxDQUFDO1FBQ2pCLENBQUM7UUFFRCxJQUFJLENBQUMsVUFBVSxDQUFDLGVBQWUsRUFBRSxDQUFDO1lBQzlCLE9BQU8sS0FBSyxDQUFDO1FBQ2pCLENBQUM7UUFFRCxNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQzlDLElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztZQUNkLE9BQU8sS0FBSyxDQUFDO1FBQ2pCLENBQUM7UUFFRCxNQUFNLFlBQVksR0FBcUIsVUFBVSxDQUFDLFlBQVksQ0FBQztRQUMvRCxNQUFNLGFBQWEsR0FBRyxVQUFVLENBQUMsYUFBYSxDQUFDO1FBRS9DLElBQUksTUFBTSxHQUFHLEtBQUssQ0FBQztRQUNuQixLQUFLLElBQUksQ0FBQyxHQUFHLFVBQVUsQ0FBQyxlQUFlLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDOUQsTUFBTSxpQkFBaUIsR0FBRyxVQUFVLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ3hELElBQUksSUFBSSxDQUFDLDBCQUEwQixDQUFDLGlCQUFpQixFQUFFLFlBQVksRUFBRSxhQUFhLEVBQUUsUUFBUSxDQUFDLEVBQUUsQ0FBQztnQkFDNUYsVUFBVSxDQUFDLGVBQWUsQ0FBQyxNQUFNLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDO2dCQUN4QyxNQUFNLEdBQUcsSUFBSSxDQUFDO1lBQ2xCLENBQUM7UUFDTCxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDbEIsQ0FBQztJQUVNLG1CQUFtQixDQUFDLGVBQXFDLEVBQUUsTUFBaUIsRUFBRSxRQUFrQjtRQUNuRyxNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQzlDLElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztZQUNkLE9BQU8sS0FBSyxDQUFDO1FBQ2pCLENBQUM7UUFFRCxNQUFNLFlBQVksR0FBcUIsVUFBVSxDQUFDLFlBQVksQ0FBQztRQUMvRCxNQUFNLGFBQWEsR0FBRyxVQUFVLENBQUMsYUFBYSxDQUFDO1FBRS9DLEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxlQUFlLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDOUMsTUFBTSxpQkFBaUIsR0FBRyxlQUFlLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDN0MsSUFBSSxJQUFJLENBQUMsMEJBQTBCLENBQUMsaUJBQWlCLEVBQUUsWUFBWSxFQUFFLGFBQWEsRUFBRSxRQUFRLENBQUMsRUFBRSxDQUFDO2dCQUM1RixPQUFPLElBQUksQ0FBQztZQUNoQixDQUFDO1FBQ0wsQ0FBQztRQUVELE9BQU8sS0FBSyxDQUFDO0lBQ2pCLENBQUM7SUFFTSxpQkFBaUIsQ0FBQyxVQUFzQixFQUFFLE1BQWlCLEVBQUUsUUFBa0I7UUFDbEYsSUFBSSxjQUFjLEdBQThCLElBQUksQ0FBQztRQUNyRCxJQUFJLENBQUMsVUFBVSxDQUFDLGVBQWUsRUFBRSxDQUFDO1lBQzlCLFVBQVUsQ0FBQyxlQUFlLEdBQUcsRUFBRSxDQUFDO1FBQ3BDLENBQUM7UUFFRCxNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQzlDLElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztZQUNkLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxNQUFNLFlBQVksR0FBcUIsVUFBVSxDQUFDLFlBQVksQ0FBQztRQUMvRCxNQUFNLGFBQWEsR0FBRyxVQUFVLENBQUMsYUFBYSxDQUFDO1FBRS9DLEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxVQUFVLENBQUMsZUFBZSxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ3pELE1BQU0saUJBQWlCLEdBQUcsVUFBVSxDQUFDLGVBQWUsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUN4RCxJQUFJLElBQUksQ0FBQywwQkFBMEIsQ0FBQyxpQkFBaUIsRUFBRSxZQUFZLEVBQUUsYUFBYSxFQUFFLFFBQVEsQ0FBQyxFQUFFLENBQUM7Z0JBQzVGLGNBQWMsR0FBRyxpQkFBaUIsQ0FBQztnQkFDbkMsTUFBTTtZQUNWLENBQUM7UUFDTCxDQUFDO1FBRUQsSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO1lBQ2xCLGNBQWMsR0FBRyxJQUFJLGtCQUFrQixFQUFFLENBQUM7WUFDMUMsY0FBYyxDQUFDLE1BQU0sR0FBRyxZQUFZLENBQUM7WUFDckMsSUFBSSxhQUFhLEVBQUUsQ0FBQztnQkFDaEIsY0FBYyxDQUFDLFVBQVUsR0FBRyxJQUFJLFVBQVUsRUFBRSxDQUFDO2dCQUM3QyxjQUFjLENBQUMsVUFBVSxDQUFDLE9BQU8sR0FBRyxhQUFhLENBQUM7WUFDdEQsQ0FBQztZQUNELGNBQWMsQ0FBQyxZQUFZLEdBQUcsUUFBUSxDQUFDO1lBQ3ZDLFVBQVUsQ0FBQyxlQUFlLENBQUMsSUFBSSxDQUFDLGNBQWMsQ0FBQyxDQUFDO1FBQ3BELENBQUM7UUFFRCxPQUFPLGNBQWMsQ0FBQztJQUMxQixDQUFDO0lBRU0sNEJBQTRCLENBQUMsY0FBOEIsRUFBRSxPQUFpQjtRQUNqRixNQUFNLGFBQWEsR0FBMkIsRUFBRSxDQUFDO1FBQ2pELEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxjQUFjLENBQUMsaUJBQWlCLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDL0QsTUFBTSxlQUFlLEdBQUcsY0FBYyxDQUFDLGlCQUFpQixDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzVELElBQUksa0JBQWtCLENBQUMsZUFBZSxDQUFDLFVBQVUsRUFBRSxPQUFPLEVBQUUsT0FBTyxDQUFDLEVBQUUsQ0FBQztnQkFDbkUsYUFBYSxDQUFDLElBQUksQ0FBQyxlQUFlLENBQUMsQ0FBQztZQUN4QyxDQUFDO1FBQ0wsQ0FBQztRQUVELE9BQU8sYUFBYSxDQUFDO0lBQ3pCLENBQUM7SUFFTSxxQkFBcUIsQ0FBQyxRQUFrQixFQUFFLGlCQUF5QztRQUN0RixLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsaUJBQWlCLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDaEQsTUFBTSxlQUFlLEdBQUcsaUJBQWlCLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDN0MsSUFBSSxrQkFBa0IsQ0FBQyxlQUFlLENBQUMsWUFBWSxFQUFFLFFBQVEsQ0FBQyxFQUFFLENBQUM7Z0JBQzdELE9BQU8sSUFBSSxDQUFDO1lBQ2hCLENBQUM7UUFDTCxDQUFDO1FBRUQsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVNLG1CQUFtQixDQUFDLGNBQThCLEVBQUUsT0FBaUIsRUFBRSxRQUFrQjtRQUM1RixJQUFJLFlBQVksR0FBZ0MsSUFBSSxDQUFDO1FBQ3JELElBQUksVUFBVSxHQUFzQixJQUFJLENBQUM7UUFDekMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLGNBQWMsQ0FBQyxpQkFBaUIsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUMvRCxNQUFNLGVBQWUsR0FBRyxjQUFjLENBQUMsaUJBQWlCLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDNUQsSUFBSSxrQkFBa0IsQ0FBQyxlQUFlLENBQUMsVUFBVSxFQUFFLE9BQU8sRUFBRSxPQUFPLENBQUMsRUFBRSxDQUFDO2dCQUNuRSx5QkFBeUI7Z0JBQ3pCLFVBQVUsR0FBRyxlQUFlLENBQUMsVUFBVSxDQUFDO2dCQUN4QyxJQUFJLGtCQUFrQixDQUFDLGVBQWUsQ0FBQyxZQUFZLEVBQUUsUUFBUSxDQUFDLEVBQUUsQ0FBQztvQkFDN0QsWUFBWSxHQUFHLGVBQWUsQ0FBQztvQkFDL0IsTUFBTTtnQkFDVixDQUFDO1lBQ0wsQ0FBQztRQUNMLENBQUM7UUFFRCxJQUFJLENBQUMsWUFBWSxFQUFFLENBQUM7WUFDaEIsWUFBWSxHQUFHLElBQUksb0JBQW9CLEVBQUUsQ0FBQztZQUUxQyxJQUFJLENBQUMsVUFBVSxFQUFFLENBQUM7Z0JBQ2QsVUFBVSxHQUFHLElBQUksVUFBVSxFQUFFLENBQUM7Z0JBQzlCLFVBQVUsQ0FBQyxPQUFPLEdBQUcsT0FBTyxDQUFDO1lBQ2pDLENBQUM7WUFFRCxZQUFZLENBQUMsVUFBVSxHQUFHLFVBQVUsQ0FBQztZQUNyQyxZQUFZLENBQUMsWUFBWSxHQUFHLFFBQVEsQ0FBQztZQUNyQyxjQUFjLENBQUMsaUJBQWlCLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxDQUFDO1FBQ3hELENBQUM7UUFFRCxPQUFPLFlBQVksQ0FBQztJQUN4QixDQUFDO0lBRU0sc0JBQXNCLENBQUMsY0FBOEIsRUFBRSxPQUFpQixFQUFFLFFBQWtCO1FBQy9GLEtBQUssSUFBSSxDQUFDLEdBQUcsY0FBYyxDQUFDLGlCQUFpQixDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ3BFLE1BQU0sZUFBZSxHQUFHLGNBQWMsQ0FBQyxpQkFBaUIsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUM1RCxJQUFJLGtCQUFrQixDQUFDLGVBQWUsQ0FBQyxVQUFVLEVBQUUsT0FBTyxFQUFFLE9BQU8sQ0FBQztnQkFDaEUsa0JBQWtCLENBQUMsZUFBZSxDQUFDLFlBQVksRUFBRSxRQUFRLENBQUMsRUFBRSxDQUFDO2dCQUM3RCxjQUFjLENBQUMsaUJBQWlCLENBQUMsTUFBTSxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztZQUNsRCxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7SUFFTSxpQ0FBaUMsQ0FBQyxjQUE4QixFQUFFLE9BQWlCO1FBQ3RGLElBQUksWUFBWSxHQUFHLElBQUksQ0FBQztRQUN4QixNQUFNLGVBQWUsR0FBRyxjQUFjLENBQUMsZUFBZSxDQUFDO1FBQ3ZELEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxlQUFlLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7WUFDOUMsTUFBTSxTQUFTLEdBQUcsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ3JDLElBQUksU0FBUyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO2dCQUM5QixZQUFZLEdBQUcsU0FBUyxDQUFDO2dCQUN6QixNQUFNO1lBQ1YsQ0FBQztRQUNMLENBQUM7UUFFRCxPQUFPLFlBQVksQ0FBQztJQUN4QixDQUFDO0lBRU0seUJBQXlCLENBQUMsT0FBaUI7UUFDOUMsTUFBTSxVQUFVLEdBQUcsSUFBSSxVQUFVLEVBQUUsQ0FBQztRQUNwQyxVQUFVLENBQUMsT0FBTyxHQUFHLE9BQU8sQ0FBQztRQUM3QixNQUFNLGdCQUFnQixHQUFHLElBQUksbUJBQW1CLEVBQUUsQ0FBQztRQUNuRCxnQkFBZ0IsQ0FBQyxVQUFVLEdBQUcsVUFBVSxDQUFDO1FBRXpDLE9BQU8sZ0JBQWdCLENBQUM7SUFDNUIsQ0FBQztJQUVNLGdDQUFnQyxDQUFDLGNBQThCLEVBQUUsT0FBaUI7UUFDckYsSUFBSSxZQUFZLEdBQUcsSUFBSSxDQUFDLGlDQUFpQyxDQUFDLGNBQWMsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUVuRixJQUFJLENBQUMsWUFBWSxFQUFFLENBQUM7WUFDaEIsWUFBWSxHQUFHLElBQUksQ0FBQyx5QkFBeUIsQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUN2RCxjQUFjLENBQUMsZUFBZSxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsQ0FBQztRQUN0RCxDQUFDO1FBRUQsT0FBTyxZQUFZLENBQUM7SUFDeEIsQ0FBQztJQUVNLGtDQUFrQyxDQUFDLGNBQThCLEVBQUUsT0FBaUI7UUFDdkYsSUFBSSxxQkFBcUIsR0FBRyxJQUFJLENBQUM7UUFDakMsTUFBTSxpQkFBaUIsR0FBRyxjQUFjLENBQUMsaUJBQWlCLENBQUM7UUFDM0QsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLGlCQUFpQixDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ2hELE1BQU0sY0FBYyxHQUFHLGlCQUFpQixDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzVDLElBQUksY0FBYyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO2dCQUNuQyxxQkFBcUIsR0FBRyxjQUFjLENBQUM7Z0JBQ3ZDLE1BQU07WUFDVixDQUFDO1FBQ0wsQ0FBQztRQUVELElBQUksQ0FBQyxxQkFBcUIsRUFBRSxDQUFDO1lBQ3pCLE1BQU0sVUFBVSxHQUFHLElBQUksVUFBVSxFQUFFLENBQUM7WUFDcEMsVUFBVSxDQUFDLE9BQU8sR0FBRyxPQUFPLENBQUM7WUFDN0IscUJBQXFCLEdBQUcsSUFBSSxxQkFBcUIsRUFBRSxDQUFDO1lBQ3BELHFCQUFxQixDQUFDLFVBQVUsR0FBRyxVQUFVLENBQUM7WUFDOUMsY0FBYyxDQUFDLGlCQUFpQixDQUFDLElBQUksQ0FBQyxxQkFBcUIsQ0FBQyxDQUFDO1FBQ2pFLENBQUM7UUFFRCxPQUFPLHFCQUFxQixDQUFDO0lBQ2pDLENBQUM7SUFFTSxtQkFBbUIsQ0FBQyxjQUE4QixFQUFFLE9BQWlCO1FBQ3hFLE1BQU0saUJBQWlCLEdBQUcsY0FBYyxDQUFDLGlCQUFpQixDQUFDO1FBQzNELEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxpQkFBaUIsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUNoRCxNQUFNLFVBQVUsR0FBRyxpQkFBaUIsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUN4QyxJQUFJLGtCQUFrQixDQUFDLFVBQVUsQ0FBQyxPQUFPLEVBQUUsT0FBTyxDQUFDLEVBQUUsQ0FBQztnQkFDbEQsT0FBTztZQUNYLENBQUM7UUFDTCxDQUFDO1FBRUQsTUFBTSxVQUFVLEdBQUcsSUFBSSxVQUFVLEVBQUUsQ0FBQztRQUNwQyxVQUFVLENBQUMsT0FBTyxHQUFHLE9BQU8sQ0FBQztRQUM3QixpQkFBaUIsQ0FBQyxJQUFJLENBQUMsVUFBVSxDQUFDLENBQUM7SUFDdkMsQ0FBQztJQUVNLHNCQUFzQixDQUFDLGNBQThCLEVBQUUsT0FBaUI7UUFDM0UsTUFBTSxpQkFBaUIsR0FBRyxjQUFjLENBQUMsaUJBQWlCLENBQUM7UUFDM0QsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLGlCQUFpQixDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ2hELE1BQU0sVUFBVSxHQUFHLGlCQUFpQixDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ3hDLElBQUksa0JBQWtCLENBQUMsVUFBVSxDQUFDLE9BQU8sRUFBRSxPQUFPLENBQUMsRUFBRSxDQUFDO2dCQUNsRCxpQkFBaUIsQ0FBQyxNQUFNLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDO2dCQUMvQixNQUFNO1lBQ1YsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQ7OztPQUdHO0lBQ0ksdUJBQXVCLENBQUMsSUFBVTtRQUNyQyxJQUFJLE1BQU0sR0FBRyxJQUFJLENBQUMsTUFBTSxDQUFDO1FBQ3pCLElBQUkscUJBQXFCLEdBQUcsS0FBSyxDQUFDO1FBQ2xDLE9BQU8sTUFBTSxFQUFFLENBQUM7WUFDWixvQ0FBb0M7WUFDcEMsSUFBSSxNQUFNLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxFQUFFLENBQUM7Z0JBQzlCLHFCQUFxQixHQUFHLElBQUksQ0FBQztnQkFDN0IsTUFBTTtZQUNWLENBQUM7WUFDRCxNQUFNLEdBQUcsTUFBTSxDQUFDLE1BQU0sQ0FBQztRQUMzQixDQUFDO1FBRUQsT0FBTyxxQkFBcUIsQ0FBQztJQUNqQyxDQUFDO0lBRU0sb0JBQW9CLENBQUMsSUFBVTtRQUNsQyxvQ0FBb0M7UUFDcEMsTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBRW5DLElBQUksQ0FBQyxVQUFVLElBQUksQ0FBQyxVQUFVLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDdEMsT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztRQUVELG9DQUFvQztRQUNwQyxJQUFJLENBQUMsVUFBVSxDQUFDLFFBQVEsQ0FBQyxjQUFjLElBQUksQ0FBQyxVQUFVLENBQUMsUUFBUSxDQUFDLGNBQWMsQ0FBQyxTQUFTLENBQUMsRUFBRSxRQUFRLEVBQUUsQ0FBQztZQUNsRyxPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBRUQsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVNLG9CQUFvQixDQUFDLElBQVU7UUFDbEMsb0NBQW9DO1FBQ3BDLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUVuQyxJQUFJLENBQUMsVUFBVSxFQUFFLENBQUM7WUFDZCxPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDO1FBRUQsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUMzQixJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDVixPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDO1FBRUQsb0NBQW9DO1FBQ3BDLE1BQU0sZ0JBQWdCLEdBQUcsTUFBTSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQzNDLElBQUksQ0FBQyxnQkFBZ0IsRUFBRSxDQUFDO1lBQ3BCLE9BQU8sS0FBSyxDQUFDO1FBQ2pCLENBQUM7UUFFRCxJQUFJLFVBQVUsQ0FBQyxJQUFJLEtBQUssZ0JBQWdCLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDNUMsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELGdCQUFnQjtRQUNoQixJQUFJLFVBQVUsQ0FBQyxRQUFRLEVBQUUsY0FBYyxLQUFLLGdCQUFnQixDQUFDLElBQUksRUFBRSxDQUFDO1lBQ2hFLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRU0sbUJBQW1CLENBQUMsSUFBVTtRQUNqQyxvQ0FBb0M7UUFDcEMsTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBRW5DLE1BQU0saUJBQWlCLEdBQUcsSUFBSSxDQUFDLDRCQUE0QixDQUFDLElBQUksQ0FBQyxDQUFDO1FBQ2xFLElBQUksVUFBVSxJQUFJLGlCQUFpQixDQUFDLHlCQUF5QixFQUFFLENBQUM7WUFDNUQsSUFBSSxJQUFJLENBQUMsZ0JBQWdCLENBQUMsaUJBQWlCLENBQUMseUJBQXlCLEVBQUUsSUFBSSxDQUFDLEVBQUUsQ0FBQztnQkFDM0UsT0FBTyxLQUFLLENBQUM7WUFDakIsQ0FBQztZQUVELE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRUQ7Ozs7T0FJRztJQUNJLHNCQUFzQixDQUFDLElBQVU7UUFDcEMsSUFBSSxNQUFNLEdBQWdCLElBQUksQ0FBQztRQUMvQixJQUFJLHFCQUFxQixHQUFHLEtBQUssQ0FBQztRQUNsQyxPQUFPLE1BQU0sRUFBRSxDQUFDO1lBQ1osb0NBQW9DO1lBQ3BDLElBQUksTUFBTSxDQUFDLFNBQVMsQ0FBQyxFQUFFLFFBQVEsRUFBRSxDQUFDO2dCQUM5QixxQkFBcUIsR0FBRyxJQUFJLENBQUM7Z0JBQzdCLE1BQU07WUFDVixDQUFDO1lBQ0QsTUFBTSxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUM7UUFDM0IsQ0FBQztRQUVELE9BQU8scUJBQXFCLENBQUM7SUFDakMsQ0FBQztJQUVNLDZCQUE2QixDQUFDLElBQVU7UUFDM0MsTUFBTSxnQkFBZ0IsR0FBRyxJQUFJLENBQUMsc0JBQXNCLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDM0QsSUFBSSxDQUFDLGdCQUFnQixFQUFFLENBQUM7WUFDcEIsT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztRQUVELE1BQU0sYUFBYSxHQUFHLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUNyRCxPQUFPLGFBQWEsQ0FBQztJQUN6QixDQUFDO0lBRUQ7Ozs7Ozs7OztPQVNHO0lBQ0ksNEJBQTRCLENBQUMsSUFBVTtRQUMxQyxNQUFNLFVBQVUsR0FBYSxFQUFFLENBQUM7UUFDaEMsSUFBSSx5QkFBeUIsR0FBZ0IsSUFBSSxDQUFDO1FBQ2xELElBQUksUUFBUSxHQUFnQixJQUFJLENBQUM7UUFFakMsT0FBTyxRQUFRLEVBQUUsQ0FBQztZQUNkLE1BQU0sY0FBYyxHQUE2QyxRQUFRLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFDO1lBQy9GLGdEQUFnRDtZQUNoRCxtRUFBbUU7WUFDbkUsSUFBSSxjQUFjLEVBQUUsQ0FBQztnQkFDakIsVUFBVSxDQUFDLE9BQU8sQ0FBQyxjQUFjLENBQUMsTUFBTSxDQUFDLENBQUM7Z0JBQzFDLHlCQUF5QixHQUFHLFFBQVEsQ0FBQztnQkFDckMsY0FBYztnQkFDZCxJQUFJLENBQUMsY0FBYyxDQUFDLGNBQWMsRUFBRSxDQUFDO29CQUNqQyxNQUFNO2dCQUNWLENBQUM7Z0JBQ0QsTUFBTSxVQUFVLEdBQUcsY0FBYyxDQUFDLGNBQWMsQ0FBQztnQkFDakQsTUFBTSxRQUFRLEdBQUcsY0FBTyxDQUFDLE1BQU0sQ0FBQyxXQUFXLEVBQVUsQ0FBQztnQkFDdEQsSUFBSSxVQUFVLElBQUksUUFBUSxJQUFJLFVBQVUsQ0FBQyxVQUFVLEVBQUUsUUFBUSxDQUFDLEVBQUUsQ0FBQztvQkFDN0QsTUFBTTtnQkFDVixDQUFDO3FCQUFNLENBQUM7b0JBQ0osaUNBQWlDO29CQUNqQyx5RUFBeUU7b0JBQ3pFLGdCQUFnQixDQUFDLFFBQVEsRUFBRSxjQUFjLENBQUMsY0FBYyxFQUFFLFVBQVUsQ0FBQyxDQUFDO29CQUN0RSxRQUFRO29CQUNSLElBQUksUUFBUSxLQUFLLGNBQWMsQ0FBQyxjQUFjLEVBQUUsQ0FBQzt3QkFDN0MsUUFBUSxHQUFHLGNBQWMsQ0FBQyxjQUFjLENBQUM7b0JBQzdDLENBQUM7eUJBQU0sQ0FBQzt3QkFDSixPQUFPLENBQUMsSUFBSSxDQUFDLHlFQUF5RSxDQUFDLENBQUM7d0JBQ3hGLE1BQU07b0JBQ1YsQ0FBQztvQkFDRCxTQUFTO2dCQUNiLENBQUM7WUFDTCxDQUFDO1lBQ0QsUUFBUSxHQUFHLFFBQVEsQ0FBQyxNQUFNLENBQUM7UUFDL0IsQ0FBQztRQUVELE9BQU8sRUFBRSx5QkFBeUIsRUFBRSxVQUFVLEVBQUUsQ0FBQztJQUNyRCxDQUFDO0lBRUQsV0FBVyxDQUFDLElBQVU7UUFDbEIsSUFBSSxJQUFJLFlBQVksVUFBSyxFQUFFLENBQUM7WUFDeEIsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELE9BQU8sS0FBSyxDQUFDO0lBQ2pCLENBQUM7SUFFRDs7OztPQUlHO0lBQ0ssY0FBYyxDQUFDLElBQVU7UUFDN0IsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQy9CLE1BQU0sU0FBUyxHQUFHLE1BQU0sRUFBRSxLQUFLLEVBQUUsSUFBSSxDQUFDO1FBQ3RDLElBQUksQ0FBQyxNQUFNLElBQUksQ0FBQyxTQUFTO1lBQUUsT0FBTyxLQUFLLENBQUM7UUFFeEMsSUFBSSxNQUFNLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUN6QixPQUFPLE1BQU0sRUFBRSxDQUFDO1lBQ1osVUFBVTtZQUNWLElBQUksTUFBTSxLQUFLLE1BQU0sQ0FBQyxLQUFLLEVBQUUsQ0FBQztnQkFDMUIsTUFBTTtZQUNWLENBQUM7WUFDRCxNQUFNLGdCQUFnQixHQUFHLE1BQU0sQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUMzQyxJQUFJLGdCQUFnQixJQUFJLFNBQVMsS0FBSyxnQkFBZ0IsQ0FBQyxLQUFLLEVBQUUsSUFBSSxFQUFFLENBQUM7Z0JBQ2pFLHlCQUF5QjtnQkFDekIsSUFBSSxNQUFNLENBQUMsUUFBUSxFQUFFLENBQUM7b0JBQ2xCLE9BQU8sSUFBSSxDQUFDO2dCQUNoQixDQUFDO2dCQUNELE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsTUFBTSxDQUFDLENBQUM7Z0JBQzdDLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztvQkFDWixPQUFPLElBQUksQ0FBQztnQkFDaEIsQ0FBQztZQUNMLENBQUM7WUFDRCxNQUFNLEdBQUcsTUFBTSxDQUFDLE1BQU0sQ0FBQztRQUMzQixDQUFDO1FBQ0QsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztJQUVNLGtCQUFrQixDQUFDLElBQVU7UUFDaEMsSUFBSSxXQUFXLEdBQUcsV0FBVyxDQUFDLFVBQVUsQ0FBQztRQUN6QyxJQUFJLGFBQWEsR0FBRyxLQUFLLENBQUM7UUFDMUIsSUFBSSxZQUFZLEdBQUcsS0FBSyxDQUFDO1FBQ3pCLElBQUksWUFBWSxHQUFHLEtBQUssQ0FBQztRQUN6QixJQUFJLFlBQVksR0FBRyxLQUFLLENBQUM7UUFDekIsSUFBSSxRQUFRLEdBQUcsS0FBSyxDQUFDO1FBQ3JCLElBQUksU0FBUyxHQUFHLEVBQUUsQ0FBQztRQUVuQixJQUFJLElBQUksQ0FBQyxXQUFXLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztZQUN6QixPQUFPLEVBQUUsS0FBSyxFQUFFLFdBQVcsRUFBRSxhQUFhLEVBQUUsWUFBWSxFQUFFLFlBQVksRUFBRSxZQUFZLEVBQUUsUUFBUSxFQUFFLFNBQVMsRUFBRSxDQUFDO1FBQ2hILENBQUM7UUFFRCxhQUFhO1FBQ2IsSUFBSSxJQUFJLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztZQUNsQixhQUFhO1lBQ2IsSUFBSSxJQUFJLENBQUMsU0FBUyxDQUFDLENBQUMsS0FBSyxFQUFFLENBQUM7Z0JBQ3hCLGFBQWE7Z0JBQ2IsU0FBUyxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQyxLQUFLLENBQUMsS0FBSyxDQUFDO1lBQzVDLENBQUM7WUFFRCxhQUFhO1lBQ2IsTUFBTSxjQUFjLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDLFFBQVEsQ0FBQztZQUVoRCxJQUFJLGNBQWMsRUFBRSxDQUFDO2dCQUNqQixhQUFhLEdBQUcsSUFBSSxDQUFDO2dCQUNyQixZQUFZLEdBQUcsSUFBSSxDQUFDO2dCQUNwQixZQUFZLEdBQUcsSUFBSSxDQUFDO2dCQUNwQixXQUFXLEdBQUcsV0FBVyxDQUFDLGNBQWMsQ0FBQztnQkFDekMsTUFBTSxFQUFFLHlCQUF5QixFQUFFLEdBQUcsSUFBSSxDQUFDLDRCQUE0QixDQUFDLElBQUksQ0FBQyxDQUFDO2dCQUM5RSxJQUFJLHlCQUF5QixLQUFLLElBQUksRUFBRSxDQUFDO29CQUNyQyxhQUFhLEdBQUcsS0FBSyxDQUFDO29CQUN0QixZQUFZLEdBQUcsS0FBSyxDQUFDO29CQUNyQixZQUFZLEdBQUcsS0FBSyxDQUFDO2dCQUN6QixDQUFDO1lBQ0wsQ0FBQztpQkFBTSxDQUFDO2dCQUNKLFdBQVcsR0FBRyxXQUFXLENBQUMsV0FBVyxDQUFDO1lBQzFDLENBQUM7WUFFRCxpQkFBaUI7WUFDakIsUUFBUSxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsSUFBSSxDQUFDLENBQUM7WUFFckMsYUFBYTtZQUNiLElBQUksQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLENBQUMsS0FBSyxJQUFJLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQyxLQUFLLENBQUMsU0FBUyxJQUFJLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQyxLQUFLLENBQUMsSUFBSSxLQUFLLEVBQUUsRUFBRSxDQUFDO2dCQUNqRyxXQUFXLEdBQUcsV0FBVyxDQUFDLGVBQWUsQ0FBQztnQkFDMUMsaUJBQWlCO2dCQUNqQixhQUFhLEdBQUcsSUFBSSxDQUFDO1lBQ3pCLENBQUM7WUFFRCxJQUFJLElBQUksQ0FBQyxVQUFVLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztnQkFDN0IsWUFBWSxHQUFHLEtBQUssQ0FBQztZQUN6QixDQUFDO1FBQ0wsQ0FBQztRQUVELElBQUksSUFBSSxDQUFDLE1BQU0sSUFBSSxDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUM7WUFDaEQsYUFBYTtZQUNiLE1BQU0sZ0JBQWdCLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUNoRCxJQUFJLGdCQUFnQixFQUFFLENBQUM7Z0JBQ25CLE1BQU0seUJBQXlCLEdBQUcsSUFBSSxDQUFDLDRCQUE0QixDQUFDLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQztnQkFDakYsSUFBSSx5QkFBeUIsSUFBSSx5QkFBeUIsQ0FBQyx5QkFBeUIsRUFBRSxDQUFDO29CQUNuRixJQUFJLElBQUksQ0FBQyxnQkFBZ0IsQ0FBQyx5QkFBeUIsQ0FBQyx5QkFBeUIsRUFBRSxJQUFJLENBQUMsRUFBRSxDQUFDO3dCQUNuRixZQUFZLEdBQUcsSUFBSSxDQUFDO29CQUN4QixDQUFDO2dCQUNMLENBQUM7WUFDTCxDQUFDO1FBRUwsQ0FBQztRQUVELE9BQU8sRUFBRSxLQUFLLEVBQUUsV0FBVyxFQUFFLGFBQWEsRUFBRSxZQUFZLEVBQUUsWUFBWSxFQUFFLFlBQVksRUFBRSxRQUFRLEVBQUUsU0FBUyxFQUFFLENBQUM7SUFDaEgsQ0FBQztJQUVNLGNBQWMsQ0FBQyxVQUE0QjtRQUM5QyxPQUFPLFVBQVUsQ0FBQyxvQkFBZSxDQUFDLEVBQUUsV0FBVyxDQUFDO0lBQ3BELENBQUM7SUFFTSxjQUFjLENBQUMsVUFBNEIsRUFBRSxXQUE2QjtRQUM3RSxJQUFJLENBQUMsVUFBVSxFQUFFLENBQUM7WUFDZCxPQUFPO1FBQ1gsQ0FBQztRQUVELElBQUksQ0FBQyxVQUFVLENBQUMsb0JBQWUsQ0FBQyxFQUFFLENBQUM7WUFDL0IsVUFBVSxDQUFDLG9CQUFlLENBQUMsR0FBRyxFQUFFLENBQUM7UUFDckMsQ0FBQztRQUNELFVBQVUsQ0FBQyxvQkFBZSxDQUFDLENBQUMsV0FBVyxHQUFHLFdBQVcsQ0FBQztJQUMxRCxDQUFDO0lBRUQsdUJBQXVCO0lBQ2YsZ0JBQWdCLENBQUMsa0JBQXdCLEVBQUUsSUFBVTtRQUN6RCxNQUFNLFdBQVcsR0FBRyxJQUFJLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQzlDLElBQUksV0FBVyxJQUFJLFdBQVcsS0FBSyxrQkFBa0IsRUFBRSxDQUFDO1lBQ3BELE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRU0sa0JBQWtCLENBQUMsU0FBb0I7UUFDMUMsTUFBTSxJQUFJLEdBQUcsU0FBUyxDQUFDLElBQUksQ0FBQztRQUU1QixJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDUixPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDO1FBRUQsTUFBTSx5QkFBeUIsR0FBRyxJQUFJLENBQUMsNEJBQTRCLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDMUUsTUFBTSx5QkFBeUIsR0FBZ0IseUJBQXlCLENBQUMseUJBQXlCLENBQUM7UUFDbkcsSUFBSSxDQUFDLHlCQUF5QixFQUFFLENBQUM7WUFDN0IsT0FBTyxLQUFLLENBQUM7UUFDakIsQ0FBQztRQUVELE1BQU0sV0FBVyxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsU0FBUyxDQUFDLENBQUM7UUFFbkQsSUFBSSxXQUFXLElBQUksV0FBVyxLQUFLLHlCQUF5QixFQUFFLENBQUM7WUFDM0QsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELE9BQU8sS0FBSyxDQUFDO0lBQ2pCLENBQUM7SUFFTSxvQkFBb0IsQ0FBQyxJQUFVO1FBQ2xDLE1BQU0sWUFBWSxHQUFnQixFQUFFLENBQUM7UUFDckMsYUFBYTtRQUNiLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUNuQyxJQUFJLENBQUMsVUFBVSxFQUFFLENBQUM7WUFDZCxPQUFPLFlBQVksQ0FBQztRQUN4QixDQUFDO1FBRUQsTUFBTSx5QkFBeUIsR0FBRyxJQUFJLENBQUMsNEJBQTRCLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDMUUsTUFBTSx5QkFBeUIsR0FBZ0IseUJBQXlCLENBQUMseUJBQXlCLENBQUM7UUFDbkcsSUFBSSxDQUFDLHlCQUF5QixFQUFFLENBQUM7WUFDN0IsT0FBTyxZQUFZLENBQUM7UUFDeEIsQ0FBQztRQUNELE1BQU0sVUFBVSxHQUFhLHlCQUF5QixDQUFDLFVBQVUsQ0FBQztRQUNsRSxhQUFhO1FBQ2IsTUFBTSxxQkFBcUIsR0FBNkMseUJBQXlCLENBQUMsU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFDO1FBRXZILGFBQWE7UUFDYixNQUFNLGlCQUFpQixHQUFHLHlCQUF5QixDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQy9ELElBQUkscUJBQXFCLElBQUksaUJBQWlCLElBQUksaUJBQWlCLENBQUMsS0FBSyxFQUFFLENBQUM7WUFFeEUsSUFBSSxxQkFBcUIsQ0FBQyxpQkFBaUIsQ0FBQyxNQUFNLElBQUksQ0FBQyxFQUFFLENBQUM7Z0JBQ3RELE9BQU8sWUFBWSxDQUFDO1lBQ3hCLENBQUM7WUFFRCxVQUFVLENBQUMsTUFBTSxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztZQUN4QixVQUFVLENBQUMsSUFBSSxDQUFDLFVBQVUsQ0FBQyxNQUFNLENBQUMsQ0FBQztZQUVuQyxNQUFNLGFBQWEsR0FBRyxJQUFJLENBQUMsMEJBQTBCLENBQUMsaUJBQWlCLENBQUMsQ0FBQztZQUN6RSxJQUFJLENBQUMsYUFBYSxFQUFFLENBQUM7Z0JBQ2pCLE9BQU8sWUFBWSxDQUFDO1lBQ3hCLENBQUM7WUFFRCxNQUFNLFNBQVMsR0FBRyxJQUFJLENBQUMsU0FBUyxDQUFDLFVBQVUsRUFBRSxhQUFhLEVBQUUsSUFBSSxDQUFTLENBQUM7WUFDMUUsSUFBSSxDQUFDLFNBQVMsRUFBRSxDQUFDO2dCQUNiLE9BQU8sWUFBWSxDQUFDO1lBQ3hCLENBQUM7WUFFRCxNQUFNLGNBQWMsR0FBRyxJQUFJLENBQUMsVUFBVSxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFLENBQUMsSUFBSSxDQUFDLFFBQVEsRUFBRSxNQUFNLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxFQUFFLEVBQUUsRUFBRSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQztZQUNqRyxLQUFLLE1BQU0sU0FBUyxJQUFJLFNBQVMsQ0FBQyxVQUFVLEVBQUUsQ0FBQztnQkFDM0MsSUFBSSxTQUFTLENBQUMsUUFBUSxFQUFFLENBQUM7b0JBQ3JCLElBQUksQ0FBQyxjQUFjLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQzt3QkFDdEQsWUFBWSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQztvQkFDakMsQ0FBQztnQkFDTCxDQUFDO1lBQ0wsQ0FBQztRQUNMLENBQUM7UUFFRCxPQUFPLFlBQVksQ0FBQztJQUN4QixDQUFDO0lBRU0sMkJBQTJCLENBQUMsTUFBd0IsRUFBRSxJQUF5QjtRQUNsRixJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDUixPQUFPO1FBQ1gsQ0FBQztRQUNELGFBQWE7UUFDYixJQUFJLElBQUksQ0FBQyw0QkFBNEIsQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLEVBQUUsTUFBTSxDQUFDLEVBQUUsQ0FBQztZQUM3RCxJQUFJLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQzdCLENBQUM7SUFDTCxDQUFDO0lBRU0sOEJBQThCLENBQUMsSUFBaUIsRUFBRSxhQUFxQjtRQUMxRSxJQUFJLENBQUMsSUFBSTtZQUFFLE9BQU87UUFFbEIsTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBRW5DLElBQUksVUFBVSxFQUFFLFFBQVEsRUFBRSxDQUFDO1lBQ3ZCLDBDQUEwQztZQUMxQyxhQUFhLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDO1lBRXpCLHlDQUF5QztZQUN6QyxJQUFJLFVBQVUsQ0FBQyx5QkFBeUIsRUFBRSxDQUFDO2dCQUN2QyxVQUFVLENBQUMseUJBQXlCLENBQUMsT0FBTyxDQUFDLENBQUMsVUFBZ0IsRUFBRSxFQUFFO29CQUM5RCxhQUFhO29CQUNiLElBQUksVUFBVSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUM7d0JBQ3hCLGFBQWE7d0JBQ2IsVUFBVSxDQUFDLFNBQVMsQ0FBQyxDQUFDLHlCQUF5QixHQUFHLFNBQVMsQ0FBQztvQkFDaEUsQ0FBQztnQkFDTCxDQUFDLENBQUMsQ0FBQztnQkFDSCxVQUFVLENBQUMseUJBQXlCLEdBQUcsU0FBUyxDQUFDO1lBQ3JELENBQUM7WUFFRCxVQUFVLENBQUMsUUFBUSxFQUFFLGVBQWUsRUFBRSxPQUFPLENBQUMsQ0FBQyxtQkFBd0IsRUFBRSxFQUFFO2dCQUN2RSxtQkFBbUIsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDLENBQUMsS0FBVSxFQUFFLEVBQUU7b0JBQzdDLElBQUksQ0FBQyw4QkFBOEIsQ0FBQyxLQUFLLEVBQUUsYUFBYSxDQUFDLENBQUM7Z0JBQzlELENBQUMsQ0FBQyxDQUFDO1lBQ1AsQ0FBQyxDQUFDLENBQUM7UUFDUCxDQUFDO2FBQU0sQ0FBQztZQUNKLFdBQVc7WUFDWCxJQUFJLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxDQUFDLEtBQVUsRUFBRSxFQUFFO2dCQUNqQyxJQUFJLENBQUMsOEJBQThCLENBQUMsS0FBSyxFQUFFLGFBQWEsQ0FBQyxDQUFDO1lBQzlELENBQUMsQ0FBQyxDQUFDO1FBQ1AsQ0FBQztJQUNMLENBQUM7SUFFRCx5QkFBeUIsQ0FBQyxRQUFzQjtRQUM1QyxrQ0FBa0M7UUFDbEMsTUFBTSxhQUFhLEdBQVcsRUFBRSxDQUFDO1FBQ2pDLFFBQVEsQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLENBQUMsS0FBVyxFQUFFLEVBQUU7WUFDdEMsSUFBSSxJQUFBLHlCQUFZLEVBQUMsS0FBYSxDQUFDLEVBQUUsQ0FBQztnQkFDOUIsT0FBTztZQUNYLENBQUM7WUFDRCxJQUFJLENBQUMsOEJBQThCLENBQUMsS0FBYSxFQUFFLGFBQWEsQ0FBQyxDQUFDO1FBQ3RFLENBQUMsQ0FBQyxDQUFDO1FBRUgsSUFBSSxhQUFhLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQzNCLElBQUksQ0FBQyxRQUFRLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztnQkFDdkIsUUFBUSxDQUFDLFNBQVMsQ0FBQyxHQUFHLElBQUksQ0FBQyxnQkFBZ0IsQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDL0QsQ0FBQztZQUNELE1BQU0sY0FBYyxHQUFHLFFBQVEsQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUMzQyxjQUFjLENBQUMseUJBQXlCLEdBQUcsYUFBYSxDQUFDO1FBQzdELENBQUM7YUFBTSxDQUFDO1lBQ0osTUFBTSxjQUFjLEdBQUcsUUFBUSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1lBQzNDLElBQUksY0FBYyxFQUFFLENBQUM7Z0JBQ2pCLGNBQWMsQ0FBQyx5QkFBeUIsR0FBRyxTQUFTLENBQUM7WUFDekQsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQsbURBQW1EO0lBQ25ELG1EQUFtRDtJQUNuRCwrREFBK0Q7SUFDL0QsK0NBQStDO0lBQy9DLDRDQUE0QztJQUM1QyxzQ0FBc0M7SUFDdEMsbURBQW1EO0lBQ25ELDBEQUEwRDtJQUMxRCw0Q0FBNEM7SUFDNUMseUNBQXlDO0lBQ3pDLDRDQUE0QztJQUM1Qyw4REFBOEQ7SUFDOUQsK0NBQStDO0lBQy9DLHdEQUF3RDtJQUN4RCw0QkFBNEI7SUFDNUIsMEJBQTBCO0lBQzFCLHNCQUFzQjtJQUN0Qiw4Q0FBOEM7SUFDOUMsaURBQWlEO0lBQ2pELG9CQUFvQjtJQUNwQiw0RUFBNEU7SUFDNUUsZ0JBQWdCO0lBQ2hCLGNBQWM7SUFDZCxRQUFRO0lBQ1IsSUFBSTtJQUVKLCtCQUErQjtJQUN4QixVQUFVLENBQUMsSUFBWTtRQUMxQixPQUFPLElBQUksQ0FBQyxRQUFRLENBQUMsR0FBRyxDQUFDLENBQUM7SUFDOUIsQ0FBQztJQUVNLGdCQUFnQixDQUFDLElBQVU7UUFDOUIsSUFBSSxDQUFDLG1CQUFtQixDQUFDLElBQUksQ0FBQyxDQUFDO1FBRS9CLDJCQUEyQjtRQUMzQixJQUFJLENBQUMsU0FBUyxDQUFDLEdBQUcsSUFBSSxDQUFDO1FBRXZCLDhCQUE4QjtRQUM5QixJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFO1lBQzdCLElBQUksQ0FBQyxRQUFRLEdBQUcsSUFBSSxDQUFDO1FBQ3pCLENBQUMsQ0FBQyxDQUFDO1FBRUgsSUFBSSxDQUFDLGFBQWEsQ0FBQyxJQUFJLENBQUMsQ0FBQztJQUM3QixDQUFDO0lBRUQsK0JBQStCO0lBQy9CLGdCQUFnQjtJQUNoQix3QkFBd0I7SUFDakIsb0JBQW9CLENBQUMsSUFBVSxFQUFFLFdBQW9CO1FBQ3hELE1BQU0sV0FBVyxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsSUFBSSxDQUFDLENBQUM7UUFFOUMsSUFBSSxXQUFXLEVBQUUsQ0FBQztZQUNkLElBQUksT0FBTyxHQUFHLEtBQUssQ0FBQztZQUNwQixhQUFhO1lBQ2IsTUFBTSxjQUFjLEdBQUcsV0FBVyxDQUFDLFNBQVMsQ0FBQyxFQUFFLFFBQVEsQ0FBQztZQUN4RCxJQUFJLGNBQWMsSUFBSSxjQUFjLENBQUMsZUFBZSxFQUFFLENBQUM7Z0JBQ25ELEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxjQUFjLENBQUMsZUFBZSxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO29CQUM3RCxNQUFNLFdBQVcsR0FBRyxjQUFjLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDO29CQUN0RCxJQUFJLFdBQVcsQ0FBQyxLQUFLLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7d0JBQ25DLE9BQU8sR0FBRyxJQUFJLENBQUM7d0JBQ2YsTUFBTTtvQkFDVixDQUFDO2dCQUNMLENBQUM7WUFDTCxDQUFDO1lBRUQsSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDO2dCQUNYLHdCQUF3QjtnQkFDeEIsSUFBSSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsU0FBUyxDQUFDLENBQUM7WUFDekMsQ0FBQztRQUNMLENBQUM7UUFFRCxJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxDQUFDLElBQUksRUFBRSxFQUFFO1lBQzdCLE1BQU0sZUFBZSxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDbEQsSUFBSSxlQUFlLEVBQUUsQ0FBQztnQkFDbEIsSUFBSSxPQUFPLEdBQUcsS0FBSyxDQUFDO2dCQUNwQixhQUFhO2dCQUNiLE1BQU0sY0FBYyxHQUFHLGVBQWUsQ0FBQyxTQUFTLENBQUMsRUFBRSxRQUFRLENBQUM7Z0JBQzVELElBQUksY0FBYyxJQUFJLGNBQWMsQ0FBQyxpQkFBaUIsRUFBRSxDQUFDO29CQUNyRCxLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsY0FBYyxDQUFDLGlCQUFpQixDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO3dCQUMvRCxNQUFNLFdBQVcsR0FBRyxjQUFjLENBQUMsaUJBQWlCLENBQUMsQ0FBQyxDQUFDLENBQUM7d0JBQ3hELElBQUksV0FBVyxDQUFDLFVBQVUsQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQzs0QkFDeEMsT0FBTyxHQUFHLElBQUksQ0FBQzs0QkFDZixNQUFNO3dCQUNWLENBQUM7b0JBQ0wsQ0FBQztnQkFDTCxDQUFDO2dCQUVELElBQUksQ0FBQyxPQUFPLEVBQUUsQ0FBQztvQkFDWCx3QkFBd0I7b0JBQ3hCLElBQUksQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLFNBQVMsQ0FBQyxDQUFDO2dCQUN6QyxDQUFDO1lBQ0wsQ0FBQztRQUNMLENBQUMsQ0FBQyxDQUFDO1FBRUgsSUFBSSxXQUFXLEVBQUUsQ0FBQztZQUNkLElBQUksQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLENBQUMsS0FBSyxFQUFFLEVBQUU7Z0JBQzVCLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxLQUFLLEVBQUUsSUFBSSxDQUFDLENBQUM7WUFDM0MsQ0FBQyxDQUFDLENBQUM7UUFDUCxDQUFDO0lBQ0wsQ0FBQztJQUVNLHlCQUF5QixDQUFDLFFBQXNCO1FBQ25ELE1BQU0sVUFBVSxHQUFHLFFBQVEsQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUN2QyxJQUFJLFVBQVUsRUFBRSxDQUFDO1lBQ2IsVUFBVSxDQUFDLHlCQUF5QixHQUFHLFNBQVMsQ0FBQztRQUNyRCxDQUFDO0lBQ0wsQ0FBQztJQUVELHNDQUFzQztJQUN0QyxPQUFPO0lBQ0Esd0JBQXdCLENBQUMsSUFBa0I7UUFDOUMsTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQ25DLElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztZQUNkLE9BQU87UUFDWCxDQUFDO1FBRUQsTUFBTSxlQUFlLEdBQUcsVUFBVSxDQUFDLGVBQWUsQ0FBQztRQUNuRCxJQUFJLENBQUMsZUFBZSxFQUFFLENBQUM7WUFDbkIsT0FBTztRQUNYLENBQUM7UUFFRCxLQUFLLElBQUksQ0FBQyxHQUFHLGVBQWUsQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUNuRCxNQUFNLGlCQUFpQixHQUFHLGVBQWUsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUM3QyxJQUFJLENBQUMsaUJBQWlCLElBQUksQ0FBQyxpQkFBaUIsQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDbEQsZUFBZSxDQUFDLE1BQU0sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUM7WUFDakMsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQ7Ozs7O09BS0c7SUFDSSxzQ0FBc0MsQ0FBQyxJQUFVO1FBQ3BELElBQUksUUFBUSxHQUFnQixJQUFJLENBQUM7UUFDakMsT0FBTyxRQUFRLEVBQUUsQ0FBQztZQUNkLE1BQU0sV0FBVyxHQUFHLElBQUksQ0FBQyxjQUFjLENBQUMsUUFBUSxDQUFDLENBQUM7WUFDbEQsSUFBSSxXQUFXLEVBQUUsQ0FBQztnQkFDZCxNQUFNLHlCQUF5QixHQUFHLElBQUksQ0FBQyw0QkFBNEIsQ0FBQyxXQUFXLENBQUMsQ0FBQztnQkFDakYsTUFBTSx5QkFBeUIsR0FBRyx5QkFBeUIsQ0FBQyx5QkFBeUIsQ0FBQztnQkFDdEYsMkNBQTJDO2dCQUMzQyxJQUFJLHlCQUF5QixLQUFLLFdBQVcsRUFBRSxDQUFDO29CQUM1QyxPQUFPLElBQUksQ0FBQztnQkFDaEIsQ0FBQztZQUNMLENBQUM7WUFDRCxRQUFRLEdBQUcsUUFBUSxDQUFDLE1BQU0sQ0FBQztZQUMzQixJQUFJLENBQUMsUUFBUSxJQUFJLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxRQUFRLENBQUMsRUFBRSxDQUFDO2dCQUNuRCxNQUFNO1lBQ1YsQ0FBQztRQUNMLENBQUM7UUFDRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRUQ7OztPQUdHO0lBQ0ksOEJBQThCLENBQUMsSUFBVTtRQUM1QyxNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsU0FBUyxDQUFDLENBQUM7UUFDbkMsSUFBSSxVQUFVLElBQUksVUFBVSxDQUFDLFFBQVEsRUFBRSxDQUFDO1lBQ3BDLE1BQU0sUUFBUSxHQUFHLFVBQVUsQ0FBQyxRQUFRLENBQUM7WUFDckMsTUFBTSxpQkFBaUIsR0FBRyxRQUFRLENBQUMsaUJBQWlCLENBQUM7WUFDckQsTUFBTSxJQUFJLEdBQUcsaUJBQWlCLENBQUMsTUFBTSxDQUFDO1lBQ3RDLE1BQU0sU0FBUyxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDMUMsSUFBSSxDQUFDLFNBQVMsSUFBSSxNQUFNLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztnQkFDcEQsT0FBTyxDQUFDLEtBQUssQ0FBQywwREFBMEQsRUFBRSxJQUFJLENBQUMsQ0FBQztnQkFDaEYsT0FBTztZQUNYLENBQUM7WUFDRCxLQUFLLElBQUksS0FBSyxHQUFHLElBQUksR0FBRyxDQUFDLEVBQUUsS0FBSyxJQUFJLENBQUMsRUFBRSxLQUFLLEVBQUUsRUFBRSxDQUFDO2dCQUM3QyxNQUFNLFlBQVksR0FBRyxpQkFBaUIsQ0FBQyxLQUFLLENBQUMsQ0FBQztnQkFDOUMsTUFBTSxVQUFVLEdBQUcsWUFBWSxDQUFDLFVBQVUsQ0FBQztnQkFDM0MsSUFBSSxVQUFVLEVBQUUsQ0FBQztvQkFDYiw4QkFBOEI7b0JBQzlCLE1BQU0sTUFBTSxHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUM7b0JBQ3RFLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQzt3QkFDVixpQkFBaUIsQ0FBQyxNQUFNLENBQUMsS0FBSyxFQUFFLENBQUMsQ0FBQyxDQUFDO3dCQUNuQyx5REFBeUQ7b0JBQzdELENBQUM7Z0JBQ0wsQ0FBQztZQUNMLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztJQUVEOzs7O09BSUc7SUFDSSw0QkFBNEIsQ0FBQyxJQUFVO1FBQzFDLE1BQU0sVUFBVSxHQUFHLElBQUksRUFBRSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQ3JDLElBQUksVUFBVSxFQUFFLENBQUM7WUFDYixNQUFNLGVBQWUsR0FBRyxVQUFVLENBQUMsZUFBZSxDQUFDO1lBQ25ELElBQUksQ0FBQyxlQUFlO2dCQUFFLE9BQU87WUFDN0IsS0FBSyxJQUFJLEtBQUssR0FBRyxlQUFlLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxLQUFLLElBQUksQ0FBQyxFQUFFLEtBQUssRUFBRSxFQUFFLENBQUM7Z0JBQy9ELE1BQU0sSUFBSSxHQUF1QixlQUFlLENBQUMsS0FBSyxDQUFDLENBQUM7Z0JBQ3hELGFBQWE7Z0JBQ2IsSUFBSSxNQUFNLEdBQTRCLElBQUksQ0FBQyxNQUFNLENBQUM7Z0JBQ2xELE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUM7Z0JBQ25DLElBQUksTUFBTSxHQUE0QixJQUFJLENBQUM7Z0JBQzNDLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUM7Z0JBQ25DLElBQUksVUFBVSxFQUFFLENBQUM7b0JBQ2IsSUFBSSxJQUFJLENBQUMsTUFBTSxZQUFZLFNBQUksRUFBRSxDQUFDO3dCQUM5QixNQUFNLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxFQUFFLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQztvQkFDN0QsQ0FBQztnQkFDTCxDQUFDO2dCQUVELG9CQUFvQjtnQkFDcEIsZ0NBQWdDO2dCQUNoQyw0Q0FBNEM7Z0JBRTVDLG9EQUFvRDtnQkFDcEQsSUFBSSxDQUFDLE1BQU0sSUFBSSxDQUFDLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztvQkFDMUIsZUFBZSxDQUFDLE1BQU0sQ0FBQyxLQUFLLEVBQUUsQ0FBQyxDQUFDLENBQUM7b0JBQ2pDLFNBQVM7Z0JBQ2IsQ0FBQztnQkFDRCwyRUFBMkU7Z0JBQzNFLElBQUksQ0FBQyxNQUFNLElBQUksSUFBSSxDQUFDLE1BQU0sSUFBSSxVQUFVLElBQUksVUFBVSxDQUFDLE9BQU8sRUFBRSxDQUFDO29CQUM3RCxNQUFNLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxFQUFFLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQztvQkFDekQsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO3dCQUNWLGVBQWUsQ0FBQyxNQUFNLENBQUMsS0FBSyxFQUFFLENBQUMsQ0FBQyxDQUFDO3dCQUNqQyxTQUFTO29CQUNiLENBQUM7Z0JBQ0wsQ0FBQztnQkFFRCxJQUFJLENBQUMsTUFBTSxJQUFJLENBQUMsVUFBVSxFQUFFLENBQUM7b0JBQ3pCLFNBQVM7Z0JBQ2IsQ0FBQztnQkFFRCxJQUFJLENBQUMsQ0FBQyxJQUFJLENBQUMsTUFBTSxZQUFZLFNBQUksQ0FBQyxFQUFFLENBQUM7b0JBQ2pDLFNBQVM7Z0JBQ2IsQ0FBQztnQkFFRCxNQUFNLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxFQUFFLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQztnQkFDekQsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO29CQUNWLFNBQVM7Z0JBQ2IsQ0FBQztnQkFFRCwwQkFBMEI7Z0JBQzFCLE1BQU0sWUFBWSxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxFQUFFLENBQUM7Z0JBQy9DLElBQUksZUFBZSxHQUFRLE1BQU0sQ0FBQztnQkFDbEMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLFlBQVksQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztvQkFDM0MsTUFBTSxRQUFRLEdBQUcsWUFBWSxDQUFDLENBQUMsQ0FBQyxDQUFDO29CQUNqQyxNQUFNLElBQUksR0FBRyxZQUFPLENBQUMsSUFBSSxDQUFDLGFBQWEsQ0FBQyxlQUFlLENBQUMsV0FBVyxDQUFDLENBQUM7b0JBQ3JFLGVBQWUsR0FBRyxlQUFlLENBQUMsUUFBUSxDQUFDLENBQUM7b0JBQzVDLDhCQUE4QjtvQkFDOUIsSUFBSSxDQUFDLGVBQWUsRUFBRSxDQUFDO3dCQUNuQixlQUFlLENBQUMsTUFBTSxDQUFDLEtBQUssRUFBRSxDQUFDLENBQUMsQ0FBQzt3QkFDakMsTUFBTTtvQkFDVixDQUFDO29CQUNELElBQUksQ0FBQyxLQUFLLFlBQVksQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7d0JBQ2hDLE1BQU0sT0FBTyxHQUFHLFFBQVEsR0FBRyxTQUFTLEdBQUcsTUFBTSxDQUFDO3dCQUM5QyxxQkFBcUI7d0JBQ3JCLHNDQUFzQzt3QkFDdEMsOEJBQThCO3dCQUM5Qix5QkFBeUI7d0JBQ3pCLDhCQUE4Qjt3QkFDOUIsb0RBQW9EO3dCQUNwRCxJQUFJLENBQUMsY0FBYyxDQUFDLGVBQWUsQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLFdBQVcsQ0FBQzsrQkFDN0QsQ0FBQyxJQUFJLElBQUksSUFBSSxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsY0FBYyxDQUFDLE1BQU0sQ0FBQyxXQUFXLEVBQUUsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDOzRCQUNuRixlQUFlLENBQUMsTUFBTSxDQUFDLEtBQUssRUFBRSxDQUFDLENBQUMsQ0FBQzt3QkFDckMsQ0FBQztvQkFDTCxDQUFDO2dCQUNMLENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7SUFDRDs7O09BR0c7SUFDSSx1QkFBdUIsQ0FBQyxJQUFVO1FBQ3JDLG9CQUFvQjtRQUNwQixJQUFJLENBQUMsNEJBQTRCLENBQUMsSUFBSSxDQUFDLENBQUM7UUFFeEMsc0JBQXNCO1FBQ3RCLE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsQ0FBQztRQUNuQyxNQUFNLGNBQWMsR0FBRyxVQUFVLEVBQUUseUJBQXlCLENBQUM7UUFDN0QsSUFBSSxjQUFjLEVBQUUsQ0FBQztZQUNqQixRQUFRO1lBQ1IsY0FBYyxDQUFDLE9BQU8sQ0FBQyxDQUFDLElBQVUsRUFBRSxFQUFFO2dCQUNsQyxJQUFJLENBQUMsOEJBQThCLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDOUMsQ0FBQyxDQUFDLENBQUM7UUFDUCxDQUFDO0lBQ0wsQ0FBQztJQUVEOzs7O09BSUc7SUFDSSxzQ0FBc0MsQ0FBQyxJQUFVO1FBQ3BELE1BQU0sVUFBVSxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDeEMsTUFBTSxHQUFHLEdBQUcsSUFBSSxHQUFHLEVBQUUsQ0FBQztRQUN0QixJQUFJLFVBQVUsRUFBRSxDQUFDO1lBQ2IsVUFBVSxDQUFDLHlCQUF5QixFQUFFLE9BQU8sQ0FBQyxDQUFDLGtCQUF3QixFQUFFLEVBQUU7Z0JBQ3ZFLE1BQU0sY0FBYyxHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsa0JBQWtCLENBQUMsQ0FBQztnQkFDMUQsTUFBTSxpQkFBaUIsR0FBRyxjQUFjLEVBQUUsUUFBUSxFQUFFLGlCQUFpQixDQUFDO2dCQUN0RSxJQUFJLGlCQUFpQixFQUFFLENBQUM7b0JBQ3BCLEtBQUssSUFBSSxLQUFLLEdBQUcsaUJBQWlCLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxLQUFLLElBQUksQ0FBQyxFQUFFLEtBQUssRUFBRSxFQUFFLENBQUM7d0JBQ2pFLE1BQU0sS0FBSyxHQUFHLGlCQUFpQixDQUFDLEtBQUssQ0FBQyxDQUFDO3dCQUN2QyxJQUFJLEdBQUcsR0FBUSxLQUFLLENBQUMsS0FBSyxDQUFDO3dCQUMzQixJQUFJLEdBQUcsWUFBWSxFQUFFLENBQUMsU0FBUyxDQUFDLFlBQVksRUFBRSxDQUFDOzRCQUMzQyxHQUFHLEdBQUcsR0FBRyxDQUFDLE1BQU0sQ0FBQzt3QkFDckIsQ0FBQzs2QkFBTSxJQUFJLEdBQUcsWUFBWSxFQUFFLENBQUMsU0FBUyxFQUFFLENBQUM7NEJBQ3JDLEdBQUcsR0FBRyxHQUFHLENBQUMsSUFBSSxDQUFDO3dCQUNuQixDQUFDO3dCQUNELElBQUksR0FBRyxJQUFJLEdBQUcsWUFBWSxFQUFFLENBQUMsSUFBSSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDOzRCQUN4RCxnRUFBZ0U7NEJBQ2hFLGlCQUFpQixDQUFDLE1BQU0sQ0FBQyxLQUFLLEVBQUUsQ0FBQyxDQUFDLENBQUM7NEJBQ25DLElBQUksTUFBTSxHQUFHLEdBQUcsQ0FBQyxHQUFHLENBQUMsa0JBQWtCLENBQUMsQ0FBQzs0QkFDekMsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO2dDQUNWLE1BQU0sR0FBRyxFQUFFLENBQUM7Z0NBQ1osR0FBRyxDQUFDLEdBQUcsQ0FBQyxrQkFBa0IsRUFBRSxNQUFNLENBQUMsQ0FBQzs0QkFDeEMsQ0FBQzs0QkFDRCxNQUFNLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxDQUFDO3dCQUN2QixDQUFDO29CQUNMLENBQUM7Z0JBRUwsQ0FBQztZQUNMLENBQUMsQ0FBQyxDQUFDO1FBQ1AsQ0FBQztRQUNELE9BQU8sR0FBRyxDQUFDO0lBQ2YsQ0FBQzs7QUFHUSxRQUFBLFdBQVcsR0FBRyxJQUFJLFVBQVUsRUFBRSxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBDb21wb25lbnQsIGVkaXRvckV4dHJhc1RhZywgaW5zdGFudGlhdGUsIE5vZGUsIFByZWZhYiwgQ0NDbGFzcywgU2NlbmUsIGlzVmFsaWQgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBpc0VkaXRvck5vZGUgfSBmcm9tICcuLi9ub2RlL25vZGUtdXRpbHMnO1xuaW1wb3J0IHsgU2VydmljZUV2ZW50cywgU2VydmljZSB9IGZyb20gJy4uL2NvcmUnO1xuaW1wb3J0IHsgSU5vZGVFdmVudHMsIE5vZGVFdmVudFR5cGUgfSBmcm9tICcuLi8uLi8uLi9jb21tb24nO1xuXG50eXBlIFByZWZhYkluZm8gPSBQcmVmYWIuX3V0aWxzLlByZWZhYkluZm87XG5jb25zdCBQcmVmYWJJbmZvID0gUHJlZmFiLl91dGlscy5QcmVmYWJJbmZvO1xudHlwZSBDb21wUHJlZmFiSW5mbyA9IFByZWZhYi5fdXRpbHMuQ29tcFByZWZhYkluZm87XG5jb25zdCBDb21wUHJlZmFiSW5mbyA9IFByZWZhYi5fdXRpbHMuQ29tcFByZWZhYkluZm87XG50eXBlIFByZWZhYkluc3RhbmNlID0gUHJlZmFiLl91dGlscy5QcmVmYWJJbnN0YW5jZTtcbmNvbnN0IFByZWZhYkluc3RhbmNlID0gUHJlZmFiLl91dGlscy5QcmVmYWJJbnN0YW5jZTtcbnR5cGUgVGFyZ2V0SW5mbyA9IFByZWZhYi5fdXRpbHMuVGFyZ2V0SW5mbztcbmNvbnN0IFRhcmdldEluZm8gPSBQcmVmYWIuX3V0aWxzLlRhcmdldEluZm87XG50eXBlIFByb3BlcnR5T3ZlcnJpZGVJbmZvID0gUHJlZmFiLl91dGlscy5Qcm9wZXJ0eU92ZXJyaWRlSW5mbztcbmNvbnN0IFByb3BlcnR5T3ZlcnJpZGVJbmZvID0gUHJlZmFiLl91dGlscy5Qcm9wZXJ0eU92ZXJyaWRlSW5mbztcbnR5cGUgTW91bnRlZENoaWxkcmVuSW5mbyA9IFByZWZhYi5fdXRpbHMuTW91bnRlZENoaWxkcmVuSW5mbztcbmNvbnN0IE1vdW50ZWRDaGlsZHJlbkluZm8gPSBQcmVmYWIuX3V0aWxzLk1vdW50ZWRDaGlsZHJlbkluZm87XG50eXBlIFRhcmdldE92ZXJyaWRlSW5mbyA9IFByZWZhYi5fdXRpbHMuVGFyZ2V0T3ZlcnJpZGVJbmZvO1xuY29uc3QgVGFyZ2V0T3ZlcnJpZGVJbmZvID0gUHJlZmFiLl91dGlscy5UYXJnZXRPdmVycmlkZUluZm87XG50eXBlIE1vdW50ZWRDb21wb25lbnRzSW5mbyA9IFByZWZhYi5fdXRpbHMuTW91bnRlZENvbXBvbmVudHNJbmZvO1xuY29uc3QgTW91bnRlZENvbXBvbmVudHNJbmZvID0gUHJlZmFiLl91dGlscy5Nb3VudGVkQ29tcG9uZW50c0luZm87XG5cbmV4cG9ydCBlbnVtIFByZWZhYlN0YXRlIHtcbiAgICBOb3RBUHJlZmFiID0gMCwgLy8g5pmu6YCa6IqC54K577yM6Z2eUHJlZmFiXG4gICAgUHJlZmFiQ2hpbGQgPSAxLCAvLyBQcmVmYWLlrZDoioLngrnvvIzkuI3lkKvmnIlQcmVmYWJJbnN0YW5jZVxuICAgIFByZWZhYkluc3RhbmNlID0gMiwgLy8gUHJlZmFi55qE5qC56IqC54K55ZCr5pyJUHJlZmFiSW5zdGFuY2XnmoToioLngrlcbiAgICBQcmVmYWJMb3N0QXNzZXQgPSAzLCAvLyDkuKLlpLHotYTmupDnmoRQcmVmYWLoioLngrlcbn1cblxuY29uc3QgY29tcEtleSA9ICdfY29tcG9uZW50cyc7XG5jb25zdCBERUxJTUVURVIgPSBDQ0NsYXNzLkF0dHIuREVMSU1FVEVSO1xuXG5mdW5jdGlvbiBjb21wYXJlU3RyaW5nQXJyYXkoYXJyYXkxOiBzdHJpbmdbXSB8IHVuZGVmaW5lZCwgYXJyYXkyOiBzdHJpbmdbXSB8IHVuZGVmaW5lZCkge1xuICAgIGlmICghYXJyYXkxIHx8ICFhcnJheTIpIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmIChhcnJheTEubGVuZ3RoICE9PSBhcnJheTIubGVuZ3RoKSB7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICByZXR1cm4gYXJyYXkxLmV2ZXJ5KCh2YWx1ZSwgaW5kZXgpID0+IHZhbHVlID09PSBhcnJheTJbaW5kZXhdKTtcbn1cblxuZnVuY3Rpb24gaXNJbkNsYXNzQ2hhaW4oc3JjQ3RvcjogYW55LCBkc3RDdG9yOiBhbnkpOiBib29sZWFuIHtcbiAgICBpZiAoc3JjQ3RvciAmJiBkc3RDdG9yKSB7XG4gICAgICAgIGNvbnN0IGNoaWFuID0gQ0NDbGFzcy5nZXRJbmhlcml0YW5jZUNoYWluKHNyY0N0b3IpO1xuICAgICAgICBjaGlhbi5wdXNoKHNyY0N0b3IpO1xuICAgICAgICByZXR1cm4gY2hpYW4uaW5jbHVkZXMoZHN0Q3Rvcik7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbn1cblxuZnVuY3Rpb24gaXNTYW1lTm9kZShzcmM6IE5vZGUsIGRzdDogTm9kZSkge1xuICAgIHJldHVybiBzcmMuZ2V0UGF0aEluSGllcmFyY2h5KCkgPT09IGRzdC5nZXRQYXRoSW5IaWVyYXJjaHkoKSAmJiBzcmMuZ2V0U2libGluZ0luZGV4KCkgPT09IGRzdC5nZXRTaWJsaW5nSW5kZXgoKTtcbn1cblxuZnVuY3Rpb24gcHVzaE5lc3RlZFByZWZhYihuZXN0ZWRQcmVmYWJOb2RlOiBOb2RlLCByb290OiBOb2RlLCBwYXRoczogc3RyaW5nW10pIHtcbiAgICBsZXQgcGFyZW50ID0gbmVzdGVkUHJlZmFiTm9kZS5wYXJlbnQgYXMgTm9kZTtcbiAgICB3aGlsZSAocGFyZW50ICYmIHBhcmVudCAhPT0gcm9vdCkge1xuICAgICAgICBpZiAocGFyZW50WydfcHJlZmFiJ10/Lmluc3RhbmNlKSB7XG4gICAgICAgICAgICBwYXRocy51bnNoaWZ0KHBhcmVudFsnX3ByZWZhYiddPy5pbnN0YW5jZS5maWxlSWQpO1xuICAgICAgICB9XG4gICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQgYXMgTm9kZTtcbiAgICB9XG59XG5cbmNsYXNzIFByZWZhYlV0aWwge1xuICAgIHB1YmxpYyBzdGF0aWMgUHJlZmFiU3RhdGUgPSBQcmVmYWJTdGF0ZTtcbiAgICBwcml2YXRlIGFzc2V0VGFyZ2V0TWFwQ2FjaGU6IE1hcDxOb2RlLCB7fT4gPSBuZXcgTWFwKCk7XG4gICAgcHJpdmF0ZSBwcmVmYWJBc3NldE5vZGVJbnN0YW5jZU1hcDogTWFwPFByZWZhYkluZm8sIE5vZGU+ID0gbmV3IE1hcCgpOyAvLyDnlKjkuo5QcmVmYWJBc3NldOagueiKgueCueWunuS+i+WMluaVsOaNrue8k+WtmO+8jOeUqOS6jmRpZmblr7nmr5RcblxuICAgIHB1YmxpYyBnZXRQcmVmYWIobm9kZTogTm9kZSk6IFByZWZhYkluZm8gfCBudWxsIHtcbiAgICAgICAgcmV0dXJuIG5vZGVbJ19wcmVmYWInXTtcbiAgICB9XG5cbiAgICAvLyDlj5HpgIHoioLngrnkv67mlLnliY3mtojmga9cbiAgICBwdWJsaWMgZmlyZUJlZm9yZUNoYW5nZU1zZyhub2RlOiBOb2RlKSB7XG4gICAgICAgIFNlcnZpY2VFdmVudHMuZW1pdDxJTm9kZUV2ZW50cz4oJ25vZGU6YmVmb3JlLWNoYW5nZScsIG5vZGUpO1xuICAgIH1cblxuICAgIC8vIOWPkemAgeiKgueCueS/ruaUuea2iOaBr1xuICAgIHB1YmxpYyBmaXJlQ2hhbmdlTXNnKG5vZGU6IE5vZGUgfCBTY2VuZSwgb3B0czogYW55ID0ge30pIHtcbiAgICAgICAgb3B0cy50eXBlID0gTm9kZUV2ZW50VHlwZS5QUkVGQUJfSU5GT19DSEFOR0VEO1xuICAgICAgICBTZXJ2aWNlRXZlbnRzLmVtaXQ8SU5vZGVFdmVudHM+KCdub2RlOmNoYW5nZScsIG5vZGUpO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXRQcmVmYWJBc3NldE5vZGVJbnN0YW5jZShwcmVmYWJJbmZvOiBQcmVmYWJJbmZvKSB7XG4gICAgICAgIGlmICh0aGlzLnByZWZhYkFzc2V0Tm9kZUluc3RhbmNlTWFwLmhhcyhwcmVmYWJJbmZvKSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMucHJlZmFiQXNzZXROb2RlSW5zdGFuY2VNYXAuZ2V0KHByZWZhYkluZm8pO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGFzc2V0Um9vdE5vZGU6IE5vZGUgfCB1bmRlZmluZWQgPSB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChwcmVmYWJJbmZvICYmIHByZWZhYkluZm8uYXNzZXQgJiYgaXNWYWxpZChwcmVmYWJJbmZvLmFzc2V0KSkge1xuICAgICAgICAgICAgYXNzZXRSb290Tm9kZSA9IGluc3RhbnRpYXRlKHByZWZhYkluZm8uYXNzZXQpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGFzc2V0Um9vdE5vZGUpIHtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGNvbnN0IHJvb3RQcmVmYWJJbmZvID0gYXNzZXRSb290Tm9kZVsnX3ByZWZhYiddO1xuICAgICAgICAgICAgaWYgKHJvb3RQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgcm9vdFByZWZhYkluZm8uaW5zdGFuY2UgPSBwcmVmYWJJbmZvLmluc3RhbmNlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICB0aGlzLnByZWZhYkFzc2V0Tm9kZUluc3RhbmNlTWFwLnNldChwcmVmYWJJbmZvLCBhc3NldFJvb3ROb2RlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBhc3NldFJvb3ROb2RlO1xuICAgIH1cblxuICAgIHB1YmxpYyBjbGVhckNhY2hlKCkge1xuICAgICAgICB0aGlzLmFzc2V0VGFyZ2V0TWFwQ2FjaGUuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5wcmVmYWJBc3NldE5vZGVJbnN0YW5jZU1hcC5jbGVhcigpO1xuICAgIH1cblxuICAgIHB1YmxpYyByZW1vdmVQcmVmYWJBc3NldE5vZGVJbnN0YW5jZUNhY2hlKHByZWZhYkluZm86IFByZWZhYkluZm8pIHtcbiAgICAgICAgaWYgKHRoaXMucHJlZmFiQXNzZXROb2RlSW5zdGFuY2VNYXAuaGFzKHByZWZhYkluZm8pKSB7XG4gICAgICAgICAgICB0aGlzLnByZWZhYkFzc2V0Tm9kZUluc3RhbmNlTWFwLmRlbGV0ZShwcmVmYWJJbmZvKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWcqOe8lui+keWZqOS4rSxub2RlLl9wcmVmYWIuaW5zdGFuY2UudGFyZ2V0TWFw5a2Y5Zyo5Lii5aSx55qE5oOF5Ya1LOavlOWmguaWsOW7uumihOWItuS9k+aXtlxuICAgICAqIOaJgOS7pee8lui+keWZqOS4reivt+S4jeimgemAmui/h+W8leaTjuWtl+auteiuv+mXrnRhcmdldE1hcO+8jOS7juiAjOWOu+iOt+WPlnRhcmdldFxuICAgICAqIOivt+S9v+eUqHByZWZhYlV0aWzmj5DkvpvnmoTmlrnms5XmnaXorr/pl65cbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0VGFyZ2V0TWFwKG5vZGU6IE5vZGUsIHVzZUNhY2hlID0gZmFsc2UpIHtcbiAgICAgICAgaWYgKHVzZUNhY2hlICYmIHRoaXMuYXNzZXRUYXJnZXRNYXBDYWNoZS5oYXMobm9kZSkpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmFzc2V0VGFyZ2V0TWFwQ2FjaGUuZ2V0KG5vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgYXNzZXRUYXJnZXRNYXAgPSB7fTtcbiAgICAgICAgdGhpcy5nZW5lcmF0ZVRhcmdldE1hcChub2RlLCBhc3NldFRhcmdldE1hcCwgdHJ1ZSk7XG5cbiAgICAgICAgdGhpcy5hc3NldFRhcmdldE1hcENhY2hlLnNldChub2RlLCBhc3NldFRhcmdldE1hcCk7XG5cbiAgICAgICAgcmV0dXJuIGFzc2V0VGFyZ2V0TWFwO1xuICAgIH1cblxuICAgIC8vIOmAmui/h2xvY2FsSUTojrflj5boioLngrlub2Rl5LiK55qE6IqC54K5XG4gICAgcHVibGljIGdldFRhcmdldChsb2NhbElEOiBzdHJpbmdbXSwgbm9kZTogTm9kZSwgdXNlQ2FjaGUgPSBmYWxzZSk6IE5vZGUgfCBDb21wb25lbnQgfCBudWxsIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0TWFwID0gdGhpcy5nZXRUYXJnZXRNYXAobm9kZSwgdXNlQ2FjaGUpO1xuICAgICAgICByZXR1cm4gUHJlZmFiLl91dGlscy5nZXRUYXJnZXQobG9jYWxJRCwgdGFyZ2V0TWFwKTtcbiAgICB9XG5cbiAgICAvLyDkuI5QcmVmYWIuX3V0aWxzLmdlbmVyYXRlVGFyZ2V0TWFw5LiN5ZCM55qE5piv77yM6L+Z5Liq6ZyA6KaB5bCGbW91bnRlZCBjaGlsZHJlbumDveiAg+iZkei/m+adpVxuICAgIHByaXZhdGUgZ2VuZXJhdGVUYXJnZXRNYXAobm9kZTogTm9kZSwgdGFyZ2V0TWFwOiBhbnksIGlzUm9vdDogYm9vbGVhbikge1xuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBsZXQgY3VyVGFyZ2V0TWFwID0gdGFyZ2V0TWFwO1xuXG4gICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gbm9kZVsnX3ByZWZhYiddPy5pbnN0YW5jZTtcbiAgICAgICAgaWYgKCFpc1Jvb3QgJiYgcHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHRhcmdldE1hcFtwcmVmYWJJbnN0YW5jZS5maWxlSWRdID0ge307XG4gICAgICAgICAgICBjdXJUYXJnZXRNYXAgPSB0YXJnZXRNYXBbcHJlZmFiSW5zdGFuY2UuZmlsZUlkXTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG4gICAgICAgIGlmIChwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICBjdXJUYXJnZXRNYXBbcHJlZmFiSW5mby5maWxlSWRdID0gbm9kZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGNvbXBvbmVudHMgPSBub2RlLmNvbXBvbmVudHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY29tcG9uZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY29tcCA9IGNvbXBvbmVudHNbaV07XG4gICAgICAgICAgICBpZiAoY29tcC5fX3ByZWZhYikge1xuICAgICAgICAgICAgICAgIGN1clRhcmdldE1hcFtjb21wLl9fcHJlZmFiLmZpbGVJZF0gPSBjb21wO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2RlLmNoaWxkcmVuLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBjaGlsZE5vZGUgPSBub2RlLmNoaWxkcmVuW2ldO1xuICAgICAgICAgICAgdGhpcy5nZW5lcmF0ZVRhcmdldE1hcChjaGlsZE5vZGUsIGN1clRhcmdldE1hcCwgZmFsc2UpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHByZWZhYkluc3RhbmNlICYmIHByZWZhYkluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbi5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHByZWZhYkluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbi5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkSW5mbyA9IHByZWZhYkluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbltpXTtcbiAgICAgICAgICAgICAgICBpZiAoY2hpbGRJbmZvICYmIGNoaWxkSW5mby50YXJnZXRJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIGxldCBtb3VudGVkVGFyZ2V0TWFwID0gY3VyVGFyZ2V0TWFwO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBsb2NhbElEID0gY2hpbGRJbmZvLnRhcmdldEluZm8ubG9jYWxJRDtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGxvY2FsSUQubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsb2NhbElELmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIG1vdW50ZWRUYXJnZXRNYXAgPSBtb3VudGVkVGFyZ2V0TWFwW2xvY2FsSURbaV1dO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIC8vIOWmguaenOebruagh+iKgueCueaYr+W1jOWll+mihOWItuS9k+aXtu+8jOWPr+iDveWHuueOsOaMgui9veeahOiKgueCueW3sue7j+S4jeWGjeaYr+mihOWItuS9k+WunuS+i+eahOaDheWGtSAjMTc0OTNcbiAgICAgICAgICAgICAgICAgICAgaWYgKGNoaWxkSW5mby5ub2RlcyAmJiBtb3VudGVkVGFyZ2V0TWFwKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNoaWxkSW5mby5ub2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkTm9kZSA9IGNoaWxkSW5mby5ub2Rlc1tpXTtcblxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmICghY2hpbGROb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIG1vdW50ZWQgbm9kZSBuZWVkIHRvIGFkZCB0byB0aGUgdGFyZ2V0IG1hcFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMuZ2VuZXJhdGVUYXJnZXRNYXAoY2hpbGROb2RlLCBtb3VudGVkVGFyZ2V0TWFwLCBmYWxzZSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0UHJvcGVydHlPdmVycmlkZUxvY2F0aW9uSW5mbyhub2RlOiBOb2RlLCBwYXRoS2V5czogc3RyaW5nW10pIHtcbiAgICAgICAgLy8g5ZCR5LiK5p+l5om+UHJlZmFiSW5zdGFuY2Xot6/lvoRcbiAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyA9IHRoaXMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhub2RlKTtcbiAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTogTm9kZSB8IG51bGwgPSBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvLm91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGU7XG4gICAgICAgIGlmICghb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdGFyZ2V0UGF0aDogc3RyaW5nW10gPSBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvLnRhcmdldFBhdGg7XG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlOiBQcmVmYWIuX3V0aWxzLlByZWZhYkluc3RhbmNlIHwgdW5kZWZpbmVkID0gb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZVsnX3ByZWZhYiddPy5pbnN0YW5jZTtcblxuICAgICAgICBsZXQgdGFyZ2V0ID0gbm9kZTtcbiAgICAgICAgaWYgKG91dE1vc3RQcmVmYWJJbnN0YW5jZSkge1xuICAgICAgICAgICAgdGFyZ2V0UGF0aC5zcGxpY2UoMCwgMSk7IC8vIOS4jemcgOimgeWtmOacgOWkluWxgueahFByZWZhYkluc3RhbmNl55qEZmlsZUlE77yM5pa55L6/b3ZlcnJpZGXlj6/ku6XlnKhQcmVmYWJJbnN0YW5jZeWkjeWItuWQjuWkjeeUqFxuICAgICAgICAgICAgbGV0IHJlbGF0aXZlUGF0aEtleXM6IHN0cmluZ1tdID0gW107IC8vIOebuOWvueS6juebruagh++8iG5vZGVcXGNvbXBvbmVudCnnmoTlsZ7mgKfmn6Xmib7ot6/lvoRcblxuICAgICAgICAgICAgaWYgKHBhdGhLZXlzLmxlbmd0aCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChwYXRoS2V5c1swXSA9PT0gY29tcEtleSkge1xuICAgICAgICAgICAgICAgIGlmIChwYXRoS2V5cy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gbW9kaWZ5IGNvbXBvbmVudFxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICBpZiAocGF0aEtleXMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIFRPRE/vvIzmlLnlj5hjb21wb25lbnRz5pWw57uEXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIGNvbXBvbmVudFxuICAgICAgICAgICAgICAgIGNvbnN0IGNvbXAgPSAobm9kZVtwYXRoS2V5c1swXV0gYXMgYW55KVtwYXRoS2V5c1sxXV07XG4gICAgICAgICAgICAgICAgaWYgKGNvbXAuX19wcmVmYWIpIHtcbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0UGF0aC5wdXNoKGNvbXAuX19wcmVmYWIuZmlsZUlkKTtcbiAgICAgICAgICAgICAgICAgICAgcmVsYXRpdmVQYXRoS2V5cyA9IHBhdGhLZXlzLnNsaWNlKDIpO1xuICAgICAgICAgICAgICAgICAgICB0YXJnZXQgPSBjb21wO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIGNvbnNvbGUuZXJyb3IoYGNvbXBvbmVudDogJHtjb21wLm5hbWV9IGRvZXNuJ3QgaGF2ZSBhIHByZWZhYkluZm9gKTtcbiAgICAgICAgICAgICAgICAgICAgLy8gbW91bnRlZCBjb21wb25lbnQgZG9lc24ndCBoYXZlIGEgcHJlZmFiSW5mb1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIC8vIG5vZGVcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IG5vZGVbJ19wcmVmYWInXTtcblxuICAgICAgICAgICAgICAgIGlmIChwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIHRhcmdldFBhdGgucHVzaChwcmVmYWJJbmZvLmZpbGVJZCk7XG4gICAgICAgICAgICAgICAgICAgIHJlbGF0aXZlUGF0aEtleXMgPSBwYXRoS2V5cztcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBub2RlOiAke25vZGUubmFtZX0gZG9lc24ndCBoYXZlIGEgcHJlZmFiSW5mb2ApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgcmV0dXJuIHsgb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSwgdGFyZ2V0UGF0aCwgcmVsYXRpdmVQYXRoS2V5cywgdGFyZ2V0IH07XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0UHJlZmFiRm9yU2VyaWFsaXplKG5vZGU6IE5vZGUsIHF1aWV0OiBib29sZWFuIHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkKSB7XG4gICAgICAgIC8vIGRlZXAgY2xvbmUsIHNpbmNlIHdlIGRvbid0IHdhbnQgdGhlIGdpdmVuIG5vZGUgY2hhbmdlZCBieSBjb2RlcyBiZWxvd1xuICAgICAgICBjb25zdCBjbG9uZU5vZGUgPSBpbnN0YW50aWF0ZShub2RlKTtcbiAgICAgICAgLy8g5Zyo5L+u5pS56IqC54K5cHJlZmFiSW5mb+aXtuWFiOWOu+aOiW1vdW50ZWRDaGlsZOeahOaMgui9veS/oeaBr1xuICAgICAgICB0aGlzLnJlbW92ZU1vdW50ZWRSb290SW5mbyhjbG9uZU5vZGUpO1xuXG4gICAgICAgIGNvbnN0IHByZWZhYiA9IG5ldyBjYy5QcmVmYWIoKTtcbiAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IHRoaXMuY3JlYXRlUHJlZmFiSW5mbyhub2RlLnV1aWQpO1xuICAgICAgICBwcmVmYWJJbmZvLmFzc2V0ID0gcHJlZmFiO1xuICAgICAgICBwcmVmYWJJbmZvLnJvb3QgPSBjbG9uZU5vZGU7XG5cbiAgICAgICAgLy8g5aSN5Yi26aKE5Yi25L2T5L+h5oGvXG4gICAgICAgIGNvbnN0IG9yaVByZWZhYkluZm8gPSB0aGlzLmdldFByZWZhYihjbG9uZU5vZGUpIGFzIFByZWZhYkluZm87XG4gICAgICAgIGlmIChvcmlQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICBwcmVmYWIub3B0aW1pemF0aW9uUG9saWN5ID0gb3JpUHJlZmFiSW5mby5hc3NldD8ub3B0aW1pemF0aW9uUG9saWN5O1xuICAgICAgICAgICAgcHJlZmFiLnBlcnNpc3RlbnQgPSBvcmlQcmVmYWJJbmZvLmFzc2V0Py5wZXJzaXN0ZW50O1xuICAgICAgICAgICAgcHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXMgPSBvcmlQcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcztcbiAgICAgICAgICAgIHByZWZhYkluZm8uZmlsZUlkID0gb3JpUHJlZmFiSW5mby5maWxlSWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjbG9uZU5vZGVbJ19wcmVmYWInXSA9IHByZWZhYkluZm87XG5cbiAgICAgICAgY29uc3QgbmVzdGVkSW5zdE5vZGVzOiBOb2RlW10gPSBbXTtcbiAgICAgICAgLy8g57uZ5a2Q6IqC54K56K6+572ucHJlZmFiSW5mby1hc3NldCzlpITnkIZuZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3Rz5ZKMcHJlZmFiUm9vdE5vZGVcbiAgICAgICAgdGhpcy53YWxrTm9kZShjbG9uZU5vZGUsIChjaGlsZDogTm9kZSwgaXNDaGlsZDogYm9vbGVhbikgPT4ge1xuICAgICAgICAgICAgLy8g56eB5pyJ6IqC54K55LiN6ZyA6KaB5re75YqgIHByZWZhYkluZm8g5pWw5o2uXG4gICAgICAgICAgICBpZiAoY2hpbGQub2JqRmxhZ3MgJiBjYy5PYmplY3QuRmxhZ3MuSGlkZUluSGllcmFyY2h5KSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgY2hpbGRQcmVmYWIgPSB0aGlzLmdldFByZWZhYihjaGlsZCk7XG4gICAgICAgICAgICBpZiAoY2hpbGRQcmVmYWIpIHtcbiAgICAgICAgICAgICAgICBpZiAoY2hpbGRQcmVmYWIuaW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8g5aSE55CG5bWM5aWX6aKE5Yi25L2T5L+h5oGvXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHsgb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSB9ID0gdGhpcy5nZXRPdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvKGNoaWxkKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUgPT09IGNoaWxkKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjaGlsZFByZWZhYi5uZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3RzID0gdW5kZWZpbmVkO1xuICAgICAgICAgICAgICAgICAgICAgICAgY2hpbGRQcmVmYWIuaW5zdGFuY2UucHJlZmFiUm9vdE5vZGUgPSBjbG9uZU5vZGU7XG4gICAgICAgICAgICAgICAgICAgICAgICBuZXN0ZWRJbnN0Tm9kZXMucHVzaChjaGlsZCk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBpZiAoY2hpbGRbJ19wcmVmYWInXSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgY2hpbGRbJ19wcmVmYWInXS5yb290ID0gcHJlZmFiSW5mby5yb290O1xuICAgICAgICAgICAgICAgICAgICAgICAgY2hpbGRbJ19wcmVmYWInXS5hc3NldCA9IHByZWZhYkluZm8uYXNzZXQ7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnN0IG5ld1ByZWZhYiA9IG5ldyBQcmVmYWJJbmZvKCk7XG4gICAgICAgICAgICAgICAgbmV3UHJlZmFiLnJvb3QgPSBwcmVmYWJJbmZvLnJvb3Q7XG4gICAgICAgICAgICAgICAgbmV3UHJlZmFiLmFzc2V0ID0gcHJlZmFiSW5mby5hc3NldDtcbiAgICAgICAgICAgICAgICBuZXdQcmVmYWIuZmlsZUlkID0gY2hpbGQudXVpZDtcblxuICAgICAgICAgICAgICAgIGNoaWxkWydfcHJlZmFiJ10gPSBuZXdQcmVmYWI7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIOe7hOS7tuS5n+a3u+WKoCBfX3ByZWZhYiBmaWxlSWQg5bGe5oCn77yM5Lul5L6/5aSN55SoXG4gICAgICAgICAgICBpZiAoY2hpbGQuY29tcG9uZW50cyAmJiBjaGlsZC5jb21wb25lbnRzLmxlbmd0aCkge1xuICAgICAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2hpbGQuY29tcG9uZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb21wID0gY2hpbGQuY29tcG9uZW50c1tpXTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFjb21wLl9fcHJlZmFiKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb21wLl9fcHJlZmFiID0gbmV3IENvbXBQcmVmYWJJbmZvKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb21wLl9fcHJlZmFiLmZpbGVJZCA9IGNvbXAudXVpZDtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHByZWZhYkluZm8ubmVzdGVkUHJlZmFiSW5zdGFuY2VSb290cyA9IG5lc3RlZEluc3ROb2Rlcy5sZW5ndGggPiAwID8gbmVzdGVkSW5zdE5vZGVzIDogdW5kZWZpbmVkO1xuXG4gICAgICAgIC8vIOa4heeQhuWklumDqOiKgueCueeahOW8leeUqCzov5nph4zkvJrmuIXmjoljb21wb25lbnTnmoRJRCzlv4XpobvlnKjkuIrov7DmraXpqqTmiafooYzlrozlkI7miY3lj6/ku6XmuIUoX19wcmVmYWIuZmlsZUlkKVxuICAgICAgICBjb25zdCBjbGVhcmVkUmVmZXJlbmNlID0gRWRpdG9yRXh0ZW5kcy5QcmVmYWJVdGlscy5jaGVja0FuZFN0cmlwTm9kZShjbG9uZU5vZGUsIHF1aWV0KTtcblxuICAgICAgICB0aGlzLnJlbW92ZUludmFsaWRQcmVmYWJEYXRhKGNsb25lTm9kZSk7XG4gICAgICAgIHRoaXMuc2V0TW91bnRlZFJvb3QoY2xvbmVOb2RlLCB1bmRlZmluZWQpO1xuICAgICAgICBwcmVmYWIuZGF0YSA9IGNsb25lTm9kZTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHByZWZhYjogcHJlZmFiLFxuICAgICAgICAgICAgY2xlYXJlZFJlZmVyZW5jZTogY2xlYXJlZFJlZmVyZW5jZSxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYWRkUHJlZmFiSW5mbyhub2RlOiBOb2RlLCByb290Tm9kZTogTm9kZSwgcHJlZmFiOiBQcmVmYWIgfCB1bmRlZmluZWQpIHtcbiAgICAgICAgcmV0dXJuIEVkaXRvckV4dGVuZHMuUHJlZmFiVXRpbHMuYWRkUHJlZmFiSW5mbyhub2RlLCByb290Tm9kZSwgcHJlZmFiKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgd2Fsa05vZGUobm9kZTogTm9kZSwgaGFuZGxlOiAobm9kZTogTm9kZSwgaXNDaGlsZDogYm9vbGVhbikgPT4gYm9vbGVhbiB8IHZvaWQsIGlzQ2hpbGQgPSBmYWxzZSkge1xuICAgICAgICBFZGl0b3JFeHRlbmRzLlByZWZhYlV0aWxzLndhbGtOb2RlKG5vZGUsIGhhbmRsZSwgaXNDaGlsZCk7XG4gICAgfVxuXG4gICAgcHVibGljIGFkZFByZWZhYkluZm9Ub0NvbXBvbmVudChjb21wOiBDb21wb25lbnQpIHtcbiAgICAgICAgaWYgKCFjb21wLl9fcHJlZmFiKSB7XG4gICAgICAgICAgICBjb21wLl9fcHJlZmFiID0gbmV3IENvbXBQcmVmYWJJbmZvKCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIWNvbXAuX19wcmVmYWIpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbXAuX19wcmVmYWIuZmlsZUlkID0gY29tcC5fX3ByZWZhYi5maWxlSWQgPyBjb21wLl9fcHJlZmFiLmZpbGVJZCA6IGNvbXAudXVpZDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDlhYvpmobkuIDkuKroioLngrnvvIzovazkuLrpooTliLbkvZPvvIzov5Tlm57pooTliLbkvZPluo/liJfljJbmlbDmja5cbiAgICAgKiDms6jmhI/ov5nkuKrkuI3kvJrlvbHlk43njrDmnInoioLngrnmlbDmja7vvIzkvYbnlJ/miJDnmoTpooTliLbkvZPvvIzkvJrmnInpg6jliIblpJbpg6jlvJXnlKjmlbDmja7ooqvmuIXnkIZcbiAgICAgKiBAcGFyYW0geyp9IG5vZGVVVUlEXG4gICAgICovXG4gICAgcHVibGljIGdlbmVyYXRlUHJlZmFiRGF0YUZyb21Ob2RlKG5vZGVVVUlEOiBzdHJpbmcgfCBOb2RlKSB7XG4gICAgICAgIGxldCBub2RlOiBOb2RlIHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGlmICh0eXBlb2Ygbm9kZVVVSUQgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBub2RlID0gRWRpdG9yRXh0ZW5kcy5Ob2RlLmdldE5vZGUobm9kZVVVSUQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbm9kZSA9IG5vZGVVVUlEO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB7IHByZWZhYiwgY2xlYXJlZFJlZmVyZW5jZSB9ID0gdGhpcy5nZXRQcmVmYWJGb3JTZXJpYWxpemUobm9kZSk7XG4gICAgICAgIGlmICghcHJlZmFiKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWFiOWOu+aOiXByZWZhYkluc3RhbmNl77yM562J5pSv5oyB5LqGVmFyaWFudOWGjeWunueOsOS4jeWJlOmZpOeahOaDheWGtVxuICAgICAgICBwcmVmYWIuZGF0YVsnX3ByZWZhYiddLmluc3RhbmNlID0gdW5kZWZpbmVkO1xuXG4gICAgICAgIC8vIOaLluaLveeUn+aIkHByZWZhYuaXtuimgea4heeQhmluc3RhbmNl5Lit5a+55aSW6YOo6IqC54K555qE5byV55So77yM5ZCm5YiZ5Lya5oqK5Zy65pmv5L+d5a2Y5YiwcHJlZmFi5LitXG4gICAgICAgIHRoaXMucmVtb3ZlSW52YWxpZFByb3BlcnR5T3ZlcnJpZGVSZWZlcmVuY2UocHJlZmFiLmRhdGEpO1xuXG4gICAgICAgIGNvbnN0IGRhdGEgPSBFZGl0b3JFeHRlbmRzLnNlcmlhbGl6ZShwcmVmYWIpO1xuXG4gICAgICAgIC8vIOaBouWkjWNsZWFyZWRSZWZlcmVuY2VcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHByZWZhYkRhdGE6IGRhdGEgYXMgc3RyaW5nLFxuICAgICAgICAgICAgY2xlYXJlZFJlZmVyZW5jZTogY2xlYXJlZFJlZmVyZW5jZSxcbiAgICAgICAgfTtcbiAgICAgICAgLy8gcmV0dXJuIGRhdGEgYXMgc3RyaW5nO1xuICAgIH1cblxuICAgIHB1YmxpYyByZW1vdmVNb3VudGVkUm9vdEluZm8obm9kZTogTm9kZSkge1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG4gICAgICAgIGlmICghcHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvLmluc3RhbmNlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBtb3VudGVkQ2hpbGRyZW4gPSBwcmVmYWJJbmZvLmluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbjtcbiAgICAgICAgbW91bnRlZENoaWxkcmVuLmZvckVhY2goKG1vdW50ZWRDaGlsZEluZm8pID0+IHtcbiAgICAgICAgICAgIG1vdW50ZWRDaGlsZEluZm8ubm9kZXMuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuc2V0TW91bnRlZFJvb3Qobm9kZSwgdW5kZWZpbmVkKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBtb3VudGVkQ29tcG9uZW50cyA9IHByZWZhYkluZm8uaW5zdGFuY2UubW91bnRlZENvbXBvbmVudHM7XG4gICAgICAgIG1vdW50ZWRDb21wb25lbnRzLmZvckVhY2goKG1vdW50ZWRDb21wSW5mbykgPT4ge1xuICAgICAgICAgICAgbW91bnRlZENvbXBJbmZvLmNvbXBvbmVudHMuZm9yRWFjaCgoY29tcCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuc2V0TW91bnRlZFJvb3QoY29tcCwgdW5kZWZpbmVkKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2VuZXJhdGVVVUlEKCkge1xuICAgICAgICByZXR1cm4gRWRpdG9yRXh0ZW5kcy5VdWlkVXRpbHMuZ2VuZXJhdGUodHJ1ZSk7XG4gICAgfVxuXG4gICAgcHVibGljIGNyZWF0ZVByZWZhYkluc3RhbmNlKCkge1xuICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IG5ldyBQcmVmYWJJbnN0YW5jZSgpO1xuICAgICAgICBwcmVmYWJJbnN0YW5jZS5maWxlSWQgPSB0aGlzLmdlbmVyYXRlVVVJRCgpO1xuXG4gICAgICAgIHJldHVybiBwcmVmYWJJbnN0YW5jZTtcbiAgICB9XG5cbiAgICBwdWJsaWMgY3JlYXRlUHJlZmFiSW5mbyhmaWxlSWQ6IHN0cmluZykge1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbmV3IFByZWZhYkluZm8oKTtcbiAgICAgICAgcHJlZmFiSW5mby5maWxlSWQgPSBmaWxlSWQ7XG4gICAgICAgIHJldHVybiBwcmVmYWJJbmZvO1xuICAgIH1cblxuICAgIHB1YmxpYyBjbG9uZUluc3RhbmNlV2l0aE5ld0ZpbGVJZChpbnN0YW5jZTogUHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgY29uc3QgbmV3SW5zdGFuY2UgPSB0aGlzLmNyZWF0ZVByZWZhYkluc3RhbmNlKCk7XG4gICAgICAgIC8vIOWkjeWItnByb3BlcnR5T3ZlcnJpZGVzXG4gICAgICAgIGNvbnN0IGNsb25lU291cmNlUHJvcE92ZXJyaWRlcyA9IGluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzO1xuICAgICAgICBuZXdJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcyA9IFtdO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNsb25lU291cmNlUHJvcE92ZXJyaWRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY2xvbmVTb3VyY2VQcm9wT3ZlcnJpZGUgPSBjbG9uZVNvdXJjZVByb3BPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBjb25zdCBwcm9wT3ZlcnJpZGUgPSBuZXcgUHJvcGVydHlPdmVycmlkZUluZm8oKTtcbiAgICAgICAgICAgIHByb3BPdmVycmlkZS50YXJnZXRJbmZvID0gY2xvbmVTb3VyY2VQcm9wT3ZlcnJpZGUudGFyZ2V0SW5mbztcbiAgICAgICAgICAgIHByb3BPdmVycmlkZS5wcm9wZXJ0eVBhdGggPSBjbG9uZVNvdXJjZVByb3BPdmVycmlkZS5wcm9wZXJ0eVBhdGg7XG4gICAgICAgICAgICBwcm9wT3ZlcnJpZGUudmFsdWUgPSBjbG9uZVNvdXJjZVByb3BPdmVycmlkZS52YWx1ZTtcbiAgICAgICAgICAgIG5ld0luc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzLnB1c2gocHJvcE92ZXJyaWRlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWkjeWItm1vdW50ZWRDaGlsZHJlblxuICAgICAgICBjb25zdCBjbG9uZU1vdW50ZWRDaGlsZHJlbiA9IGluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbjtcbiAgICAgICAgbmV3SW5zdGFuY2UubW91bnRlZENoaWxkcmVuID0gW107XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2xvbmVNb3VudGVkQ2hpbGRyZW4ubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IGNsb25lU291cmNlTW91bnRlZENoaWxkID0gY2xvbmVNb3VudGVkQ2hpbGRyZW5baV07XG4gICAgICAgICAgICBjb25zdCBtb3VudGVkQ2hpbGQgPSBuZXcgTW91bnRlZENoaWxkcmVuSW5mbygpO1xuICAgICAgICAgICAgbW91bnRlZENoaWxkLnRhcmdldEluZm8gPSBjbG9uZVNvdXJjZU1vdW50ZWRDaGlsZC50YXJnZXRJbmZvO1xuICAgICAgICAgICAgbW91bnRlZENoaWxkLm5vZGVzID0gY2xvbmVTb3VyY2VNb3VudGVkQ2hpbGQubm9kZXMuc2xpY2UoKTtcbiAgICAgICAgICAgIG5ld0luc3RhbmNlLm1vdW50ZWRDaGlsZHJlbi5wdXNoKG1vdW50ZWRDaGlsZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDlpI3liLZtb3VudGVkQ29tcG9uZW50c1xuICAgICAgICBjb25zdCBjbG9uZU1vdW50ZWRDb21wb25lbnRzID0gaW5zdGFuY2UubW91bnRlZENvbXBvbmVudHM7XG4gICAgICAgIG5ld0luc3RhbmNlLm1vdW50ZWRDb21wb25lbnRzID0gW107XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2xvbmVNb3VudGVkQ29tcG9uZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY2xvbmVTb3VyY2VNb3VudGVkQ29tcCA9IGNsb25lTW91bnRlZENvbXBvbmVudHNbaV07XG4gICAgICAgICAgICBjb25zdCBtb3VudGVkQ29tcCA9IG5ldyBNb3VudGVkQ29tcG9uZW50c0luZm8oKTtcbiAgICAgICAgICAgIG1vdW50ZWRDb21wLnRhcmdldEluZm8gPSBjbG9uZVNvdXJjZU1vdW50ZWRDb21wLnRhcmdldEluZm87XG4gICAgICAgICAgICBtb3VudGVkQ29tcC5jb21wb25lbnRzID0gY2xvbmVTb3VyY2VNb3VudGVkQ29tcC5jb21wb25lbnRzLnNsaWNlKCk7XG4gICAgICAgICAgICBuZXdJbnN0YW5jZS5tb3VudGVkQ29tcG9uZW50cy5wdXNoKG1vdW50ZWRDb21wKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWkjeWItnJlbW92ZWRDb21wb25lbnRzXG4gICAgICAgIG5ld0luc3RhbmNlLnJlbW92ZWRDb21wb25lbnRzID0gaW5zdGFuY2UucmVtb3ZlZENvbXBvbmVudHMuc2xpY2UoKTtcblxuICAgICAgICByZXR1cm4gbmV3SW5zdGFuY2U7XG4gICAgfVxuXG4gICAgcHVibGljIGdldFByZWZhYkluc3RhbmNlUm9vdChub2RlOiBOb2RlKSB7XG4gICAgICAgIGxldCBwYXJlbnQ6IE5vZGUgfCBudWxsID0gbm9kZTtcbiAgICAgICAgbGV0IHJvb3Q6IE5vZGUgfCBudWxsID0gbnVsbDtcbiAgICAgICAgd2hpbGUgKHBhcmVudCkge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgICAgICBpZiAocGFyZW50WydfcHJlZmFiJ10/Lmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgcm9vdCA9IHBhcmVudDtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcm9vdDtcbiAgICB9XG5cbiAgICBpc1NhbWVTb3VyY2VUYXJnZXRPdmVycmlkZSh0YXJnZXRPdmVycmlkZTogVGFyZ2V0T3ZlcnJpZGVJbmZvLCBzb3VyY2U6IENvbXBvbmVudCB8IE5vZGUsIHNvdXJjZUxvY2FsSUQ6IHN0cmluZ1tdIHwgdW5kZWZpbmVkLCBwcm9wUGF0aDogc3RyaW5nW10pIHtcbiAgICAgICAgaWYgKHRhcmdldE92ZXJyaWRlLnNvdXJjZSA9PT0gc291cmNlICYmXG4gICAgICAgICAgICAoKCFzb3VyY2VMb2NhbElEICYmICF0YXJnZXRPdmVycmlkZS5zb3VyY2VJbmZvKSB8fFxuICAgICAgICAgICAgICAgIGNvbXBhcmVTdHJpbmdBcnJheShzb3VyY2VMb2NhbElELCB0YXJnZXRPdmVycmlkZS5zb3VyY2VJbmZvPy5sb2NhbElEKSkgJiZcbiAgICAgICAgICAgIGNvbXBhcmVTdHJpbmdBcnJheSh0YXJnZXRPdmVycmlkZS5wcm9wZXJ0eVBhdGgsIHByb3BQYXRoKSkge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgZ2V0U291cmNlRGF0YShzb3VyY2U6IENvbXBvbmVudCkge1xuICAgICAgICAvLyDlpoLmnpxzb3VyY2XmmK/kuIDkuKrmma7pgJroioLngrnkuIvnmoRDb21wb25lbnTvvIzpgqPnm7TmjqXmjIflkJHlroPlsLHlj6/ku6VcbiAgICAgICAgLy8g5aaC5p6cc291cmNl5piv5LiA5LiqbW91bnRlZENvbXBvbmVudO+8jOebtOaOpeaMh+WQkeWug+WwseWPr+S7pVxuICAgICAgICAvLyDlpoLmnpxzb3VyY2XmmK/kuIDkuKpQcmVmYWLoioLngrnkuIvnmoTpnZ5tb3VudGVk55qEQ29tcG9uZW5077yM6YKj5bCx6ZyA6KaB6YCa6L+HW+agueiKgueCuStMb2NhbElEXeeahOaWueW8j+adpee0ouW8leOAglxuICAgICAgICBsZXQgc291cmNlVGFyZ2V0OiBDb21wb25lbnQgfCBOb2RlID0gc291cmNlO1xuICAgICAgICBsZXQgc291cmNlTG9jYWxJRDtcbiAgICAgICAgY29uc3Qgc291cmNlTm9kZSA9IHNvdXJjZS5ub2RlO1xuICAgICAgICBpZiAoIXNvdXJjZU5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBpZiAoc291cmNlTm9kZVsnX3ByZWZhYiddICYmICF0aGlzLmlzTW91bnRlZENvbXBvbmVudChzb3VyY2UpKSB7XG4gICAgICAgICAgICAvLyDlkJHkuIrmn6Xmib5QcmVmYWJJbnN0YW5jZei3r+W+hFxuICAgICAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyA9IHRoaXMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhzb3VyY2VOb2RlKTtcbiAgICAgICAgICAgIGNvbnN0IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGU6IE5vZGUgfCBudWxsID0gb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlO1xuXG4gICAgICAgICAgICBpZiAob3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSkge1xuICAgICAgICAgICAgICAgIHNvdXJjZVRhcmdldCA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGU7XG4gICAgICAgICAgICAgICAgc291cmNlTG9jYWxJRCA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8udGFyZ2V0UGF0aDtcbiAgICAgICAgICAgICAgICBzb3VyY2VMb2NhbElELnNwbGljZSgwLCAxKTsgLy8g5LiN6ZyA6KaB5a2Y5pyA5aSW5bGC55qEUHJlZmFiSW5zdGFuY2XnmoRmaWxlSURcbiAgICAgICAgICAgICAgICBpZiAoc291cmNlLl9fcHJlZmFiPy5maWxlSWQpIHtcbiAgICAgICAgICAgICAgICAgICAgc291cmNlTG9jYWxJRC5wdXNoKHNvdXJjZS5fX3ByZWZhYj8uZmlsZUlkKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBjYW4ndCBnZXQgZmlsZUlkIG9mIGNvbXBvbmVudDogJHtzb3VyY2UubmFtZX0gaW4gbm9kZTogJHtzb3VyY2Uubm9kZS5uYW1lfWApO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHsgc291cmNlVGFyZ2V0LCBzb3VyY2VMb2NhbElEIH07XG4gICAgfVxuXG4gICAgcHVibGljIHJlbW92ZVRhcmdldE92ZXJyaWRlQnlTb3VyY2UocHJlZmFiSW5mbzogUHJlZmFiSW5mbyB8IHVuZGVmaW5lZCwgc291cmNlOiBOb2RlIHwgQ29tcG9uZW50KSB7XG4gICAgICAgIGlmICghcHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGlzQW55UmVtb3ZlZCA9IGZhbHNlO1xuICAgICAgICBmb3IgKGxldCBpID0gcHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldE92ZXJyaWRlSXRyID0gcHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBpZiAodGFyZ2V0T3ZlcnJpZGVJdHIuc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBwcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICAgICAgaXNBbnlSZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBpc0FueVJlbW92ZWQ7XG4gICAgfVxuXG4gICAgcHVibGljIHJlbW92ZVRhcmdldE92ZXJyaWRlKHByZWZhYkluZm86IFByZWZhYkluZm8gfCB1bmRlZmluZWQgfCBudWxsLCBzb3VyY2U6IENvbXBvbmVudCwgcHJvcFBhdGg6IHN0cmluZ1tdKSB7XG4gICAgICAgIGlmICghcHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3Qgc291cmNlRGF0YSA9IHRoaXMuZ2V0U291cmNlRGF0YShzb3VyY2UpO1xuICAgICAgICBpZiAoIXNvdXJjZURhdGEpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHNvdXJjZVRhcmdldDogQ29tcG9uZW50IHwgTm9kZSA9IHNvdXJjZURhdGEuc291cmNlVGFyZ2V0O1xuICAgICAgICBjb25zdCBzb3VyY2VMb2NhbElEID0gc291cmNlRGF0YS5zb3VyY2VMb2NhbElEO1xuXG4gICAgICAgIGxldCByZXN1bHQgPSBmYWxzZTtcbiAgICAgICAgZm9yIChsZXQgaSA9IHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRPdmVycmlkZUl0ciA9IHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzW2ldO1xuICAgICAgICAgICAgaWYgKHRoaXMuaXNTYW1lU291cmNlVGFyZ2V0T3ZlcnJpZGUodGFyZ2V0T3ZlcnJpZGVJdHIsIHNvdXJjZVRhcmdldCwgc291cmNlTG9jYWxJRCwgcHJvcFBhdGgpKSB7XG4gICAgICAgICAgICAgICAgcHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICAgIHJlc3VsdCA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIHB1YmxpYyBpc0luVGFyZ2V0T3ZlcnJpZGVzKHRhcmdldE92ZXJyaWRlczogVGFyZ2V0T3ZlcnJpZGVJbmZvW10sIHNvdXJjZTogQ29tcG9uZW50LCBwcm9wUGF0aDogc3RyaW5nW10pIHtcbiAgICAgICAgY29uc3Qgc291cmNlRGF0YSA9IHRoaXMuZ2V0U291cmNlRGF0YShzb3VyY2UpO1xuICAgICAgICBpZiAoIXNvdXJjZURhdGEpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHNvdXJjZVRhcmdldDogQ29tcG9uZW50IHwgTm9kZSA9IHNvdXJjZURhdGEuc291cmNlVGFyZ2V0O1xuICAgICAgICBjb25zdCBzb3VyY2VMb2NhbElEID0gc291cmNlRGF0YS5zb3VyY2VMb2NhbElEO1xuXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGFyZ2V0T3ZlcnJpZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRPdmVycmlkZUl0ciA9IHRhcmdldE92ZXJyaWRlc1tpXTtcbiAgICAgICAgICAgIGlmICh0aGlzLmlzU2FtZVNvdXJjZVRhcmdldE92ZXJyaWRlKHRhcmdldE92ZXJyaWRlSXRyLCBzb3VyY2VUYXJnZXQsIHNvdXJjZUxvY2FsSUQsIHByb3BQYXRoKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXRUYXJnZXRPdmVycmlkZShwcmVmYWJJbmZvOiBQcmVmYWJJbmZvLCBzb3VyY2U6IENvbXBvbmVudCwgcHJvcFBhdGg6IHN0cmluZ1tdKSB7XG4gICAgICAgIGxldCB0YXJnZXRPdmVycmlkZTogVGFyZ2V0T3ZlcnJpZGVJbmZvIHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGlmICghcHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXMpIHtcbiAgICAgICAgICAgIHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzID0gW107XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBzb3VyY2VEYXRhID0gdGhpcy5nZXRTb3VyY2VEYXRhKHNvdXJjZSk7XG4gICAgICAgIGlmICghc291cmNlRGF0YSkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBzb3VyY2VUYXJnZXQ6IENvbXBvbmVudCB8IE5vZGUgPSBzb3VyY2VEYXRhLnNvdXJjZVRhcmdldDtcbiAgICAgICAgY29uc3Qgc291cmNlTG9jYWxJRCA9IHNvdXJjZURhdGEuc291cmNlTG9jYWxJRDtcblxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRPdmVycmlkZUl0ciA9IHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzW2ldO1xuICAgICAgICAgICAgaWYgKHRoaXMuaXNTYW1lU291cmNlVGFyZ2V0T3ZlcnJpZGUodGFyZ2V0T3ZlcnJpZGVJdHIsIHNvdXJjZVRhcmdldCwgc291cmNlTG9jYWxJRCwgcHJvcFBhdGgpKSB7XG4gICAgICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUgPSB0YXJnZXRPdmVycmlkZUl0cjtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghdGFyZ2V0T3ZlcnJpZGUpIHtcbiAgICAgICAgICAgIHRhcmdldE92ZXJyaWRlID0gbmV3IFRhcmdldE92ZXJyaWRlSW5mbygpO1xuICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUuc291cmNlID0gc291cmNlVGFyZ2V0O1xuICAgICAgICAgICAgaWYgKHNvdXJjZUxvY2FsSUQpIHtcbiAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZS5zb3VyY2VJbmZvID0gbmV3IFRhcmdldEluZm8oKTtcbiAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZS5zb3VyY2VJbmZvLmxvY2FsSUQgPSBzb3VyY2VMb2NhbElEO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUucHJvcGVydHlQYXRoID0gcHJvcFBhdGg7XG4gICAgICAgICAgICBwcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcy5wdXNoKHRhcmdldE92ZXJyaWRlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB0YXJnZXRPdmVycmlkZTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0UHJvcGVydHlPdmVycmlkZXNPZlRhcmdldChwcmVmYWJJbnN0YW5jZTogUHJlZmFiSW5zdGFuY2UsIGxvY2FsSUQ6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IHByb3BPdmVycmlkZXM6IFByb3BlcnR5T3ZlcnJpZGVJbmZvW10gPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlSXRyID0gcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBpZiAoY29tcGFyZVN0cmluZ0FycmF5KHByb3BPdmVycmlkZUl0ci50YXJnZXRJbmZvPy5sb2NhbElELCBsb2NhbElEKSkge1xuICAgICAgICAgICAgICAgIHByb3BPdmVycmlkZXMucHVzaChwcm9wT3ZlcnJpZGVJdHIpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHByb3BPdmVycmlkZXM7XG4gICAgfVxuXG4gICAgcHVibGljIGlzSW5Qcm9wZXJ0eU92ZXJyaWRlcyhwcm9wUGF0aDogc3RyaW5nW10sIHByb3BlcnR5T3ZlcnJpZGVzOiBQcm9wZXJ0eU92ZXJyaWRlSW5mb1tdKTogYm9vbGVhbiB7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJvcGVydHlPdmVycmlkZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IHByb3BPdmVycmlkZUl0ciA9IHByb3BlcnR5T3ZlcnJpZGVzW2ldO1xuICAgICAgICAgICAgaWYgKGNvbXBhcmVTdHJpbmdBcnJheShwcm9wT3ZlcnJpZGVJdHIucHJvcGVydHlQYXRoLCBwcm9wUGF0aCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0UHJvcGVydHlPdmVycmlkZShwcmVmYWJJbnN0YW5jZTogUHJlZmFiSW5zdGFuY2UsIGxvY2FsSUQ6IHN0cmluZ1tdLCBwcm9wUGF0aDogc3RyaW5nW10pIHtcbiAgICAgICAgbGV0IHByb3BPdmVycmlkZTogUHJvcGVydHlPdmVycmlkZUluZm8gfCBudWxsID0gbnVsbDtcbiAgICAgICAgbGV0IHRhcmdldEluZm86IFRhcmdldEluZm8gfCBudWxsID0gbnVsbDtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlSXRyID0gcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBpZiAoY29tcGFyZVN0cmluZ0FycmF5KHByb3BPdmVycmlkZUl0ci50YXJnZXRJbmZvPy5sb2NhbElELCBsb2NhbElEKSkge1xuICAgICAgICAgICAgICAgIC8vIOWkjeeUqOW3suacieeahHRhcmdldEluZm/vvIzlh4/lsJHmlbDmja7lhpfkvZlcbiAgICAgICAgICAgICAgICB0YXJnZXRJbmZvID0gcHJvcE92ZXJyaWRlSXRyLnRhcmdldEluZm87XG4gICAgICAgICAgICAgICAgaWYgKGNvbXBhcmVTdHJpbmdBcnJheShwcm9wT3ZlcnJpZGVJdHIucHJvcGVydHlQYXRoLCBwcm9wUGF0aCkpIHtcbiAgICAgICAgICAgICAgICAgICAgcHJvcE92ZXJyaWRlID0gcHJvcE92ZXJyaWRlSXRyO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIXByb3BPdmVycmlkZSkge1xuICAgICAgICAgICAgcHJvcE92ZXJyaWRlID0gbmV3IFByb3BlcnR5T3ZlcnJpZGVJbmZvKCk7XG5cbiAgICAgICAgICAgIGlmICghdGFyZ2V0SW5mbykge1xuICAgICAgICAgICAgICAgIHRhcmdldEluZm8gPSBuZXcgVGFyZ2V0SW5mbygpO1xuICAgICAgICAgICAgICAgIHRhcmdldEluZm8ubG9jYWxJRCA9IGxvY2FsSUQ7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHByb3BPdmVycmlkZS50YXJnZXRJbmZvID0gdGFyZ2V0SW5mbztcbiAgICAgICAgICAgIHByb3BPdmVycmlkZS5wcm9wZXJ0eVBhdGggPSBwcm9wUGF0aDtcbiAgICAgICAgICAgIHByZWZhYkluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzLnB1c2gocHJvcE92ZXJyaWRlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBwcm9wT3ZlcnJpZGU7XG4gICAgfVxuXG4gICAgcHVibGljIHJlbW92ZVByb3BlcnR5T3ZlcnJpZGUocHJlZmFiSW5zdGFuY2U6IFByZWZhYkluc3RhbmNlLCBsb2NhbElEOiBzdHJpbmdbXSwgcHJvcFBhdGg6IHN0cmluZ1tdKSB7XG4gICAgICAgIGZvciAobGV0IGkgPSBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlSXRyID0gcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBpZiAoY29tcGFyZVN0cmluZ0FycmF5KHByb3BPdmVycmlkZUl0ci50YXJnZXRJbmZvPy5sb2NhbElELCBsb2NhbElEKSAmJlxuICAgICAgICAgICAgICAgIGNvbXBhcmVTdHJpbmdBcnJheShwcm9wT3ZlcnJpZGVJdHIucHJvcGVydHlQYXRoLCBwcm9wUGF0aCkpIHtcbiAgICAgICAgICAgICAgICBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgZmluZFByZWZhYkluc3RhbmNlTW91bnRlZENoaWxkcmVuKHByZWZhYkluc3RhbmNlOiBQcmVmYWJJbnN0YW5jZSwgbG9jYWxJRDogc3RyaW5nW10pIHtcbiAgICAgICAgbGV0IG1vdW50ZWRDaGlsZCA9IG51bGw7XG4gICAgICAgIGNvbnN0IG1vdW50ZWRDaGlsZHJlbiA9IHByZWZhYkluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbjtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtb3VudGVkQ2hpbGRyZW4ubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkSW5mbyA9IG1vdW50ZWRDaGlsZHJlbltpXTtcbiAgICAgICAgICAgIGlmIChjaGlsZEluZm8uaXNUYXJnZXQobG9jYWxJRCkpIHtcbiAgICAgICAgICAgICAgICBtb3VudGVkQ2hpbGQgPSBjaGlsZEluZm87XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gbW91bnRlZENoaWxkO1xuICAgIH1cblxuICAgIHB1YmxpYyBjcmVhdGVNb3VudGVkQ2hpbGRyZW5JbmZvKGxvY2FsSUQ6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldEluZm8gPSBuZXcgVGFyZ2V0SW5mbygpO1xuICAgICAgICB0YXJnZXRJbmZvLmxvY2FsSUQgPSBsb2NhbElEO1xuICAgICAgICBjb25zdCBtb3VudGVkQ2hpbGRJbmZvID0gbmV3IE1vdW50ZWRDaGlsZHJlbkluZm8oKTtcbiAgICAgICAgbW91bnRlZENoaWxkSW5mby50YXJnZXRJbmZvID0gdGFyZ2V0SW5mbztcblxuICAgICAgICByZXR1cm4gbW91bnRlZENoaWxkSW5mbztcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0UHJlZmFiSW5zdGFuY2VNb3VudGVkQ2hpbGRyZW4ocHJlZmFiSW5zdGFuY2U6IFByZWZhYkluc3RhbmNlLCBsb2NhbElEOiBzdHJpbmdbXSkge1xuICAgICAgICBsZXQgbW91bnRlZENoaWxkID0gdGhpcy5maW5kUHJlZmFiSW5zdGFuY2VNb3VudGVkQ2hpbGRyZW4ocHJlZmFiSW5zdGFuY2UsIGxvY2FsSUQpO1xuXG4gICAgICAgIGlmICghbW91bnRlZENoaWxkKSB7XG4gICAgICAgICAgICBtb3VudGVkQ2hpbGQgPSB0aGlzLmNyZWF0ZU1vdW50ZWRDaGlsZHJlbkluZm8obG9jYWxJRCk7XG4gICAgICAgICAgICBwcmVmYWJJbnN0YW5jZS5tb3VudGVkQ2hpbGRyZW4ucHVzaChtb3VudGVkQ2hpbGQpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIG1vdW50ZWRDaGlsZDtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0UHJlZmFiSW5zdGFuY2VNb3VudGVkQ29tcG9uZW50cyhwcmVmYWJJbnN0YW5jZTogUHJlZmFiSW5zdGFuY2UsIGxvY2FsSUQ6IHN0cmluZ1tdKSB7XG4gICAgICAgIGxldCBtb3VudGVkQ29tcG9uZW50c0luZm8gPSBudWxsO1xuICAgICAgICBjb25zdCBtb3VudGVkQ29tcG9uZW50cyA9IHByZWZhYkluc3RhbmNlLm1vdW50ZWRDb21wb25lbnRzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG1vdW50ZWRDb21wb25lbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBjb21wb25lbnRzSW5mbyA9IG1vdW50ZWRDb21wb25lbnRzW2ldO1xuICAgICAgICAgICAgaWYgKGNvbXBvbmVudHNJbmZvLmlzVGFyZ2V0KGxvY2FsSUQpKSB7XG4gICAgICAgICAgICAgICAgbW91bnRlZENvbXBvbmVudHNJbmZvID0gY29tcG9uZW50c0luZm87XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIW1vdW50ZWRDb21wb25lbnRzSW5mbykge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IG5ldyBUYXJnZXRJbmZvKCk7XG4gICAgICAgICAgICB0YXJnZXRJbmZvLmxvY2FsSUQgPSBsb2NhbElEO1xuICAgICAgICAgICAgbW91bnRlZENvbXBvbmVudHNJbmZvID0gbmV3IE1vdW50ZWRDb21wb25lbnRzSW5mbygpO1xuICAgICAgICAgICAgbW91bnRlZENvbXBvbmVudHNJbmZvLnRhcmdldEluZm8gPSB0YXJnZXRJbmZvO1xuICAgICAgICAgICAgcHJlZmFiSW5zdGFuY2UubW91bnRlZENvbXBvbmVudHMucHVzaChtb3VudGVkQ29tcG9uZW50c0luZm8pO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIG1vdW50ZWRDb21wb25lbnRzSW5mbztcbiAgICB9XG5cbiAgICBwdWJsaWMgYWRkUmVtb3ZlZENvbXBvbmVudChwcmVmYWJJbnN0YW5jZTogUHJlZmFiSW5zdGFuY2UsIGxvY2FsSUQ6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IHJlbW92ZWRDb21wb25lbnRzID0gcHJlZmFiSW5zdGFuY2UucmVtb3ZlZENvbXBvbmVudHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmVtb3ZlZENvbXBvbmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldEluZm8gPSByZW1vdmVkQ29tcG9uZW50c1tpXTtcbiAgICAgICAgICAgIGlmIChjb21wYXJlU3RyaW5nQXJyYXkodGFyZ2V0SW5mby5sb2NhbElELCBsb2NhbElEKSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHRhcmdldEluZm8gPSBuZXcgVGFyZ2V0SW5mbygpO1xuICAgICAgICB0YXJnZXRJbmZvLmxvY2FsSUQgPSBsb2NhbElEO1xuICAgICAgICByZW1vdmVkQ29tcG9uZW50cy5wdXNoKHRhcmdldEluZm8pO1xuICAgIH1cblxuICAgIHB1YmxpYyBkZWxldGVSZW1vdmVkQ29tcG9uZW50KHByZWZhYkluc3RhbmNlOiBQcmVmYWJJbnN0YW5jZSwgbG9jYWxJRDogc3RyaW5nW10pIHtcbiAgICAgICAgY29uc3QgcmVtb3ZlZENvbXBvbmVudHMgPSBwcmVmYWJJbnN0YW5jZS5yZW1vdmVkQ29tcG9uZW50cztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCByZW1vdmVkQ29tcG9uZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IHJlbW92ZWRDb21wb25lbnRzW2ldO1xuICAgICAgICAgICAgaWYgKGNvbXBhcmVTdHJpbmdBcnJheSh0YXJnZXRJbmZvLmxvY2FsSUQsIGxvY2FsSUQpKSB7XG4gICAgICAgICAgICAgICAgcmVtb3ZlZENvbXBvbmVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICogd2hldGhlciB0aGUgbm9kZSBpcyBjaGlsZCBvZiBhIHByZWZhYlxuICAgICAqIEBwYXJhbSBub2RlIG5vZGVcbiAgICAgKi9cbiAgICBwdWJsaWMgaXNDaGlsZE9mUHJlZmFiSW5zdGFuY2Uobm9kZTogTm9kZSkge1xuICAgICAgICBsZXQgcGFyZW50ID0gbm9kZS5wYXJlbnQ7XG4gICAgICAgIGxldCBoYXNQcmVmYWJSb290SW5QYXJlbnQgPSBmYWxzZTtcbiAgICAgICAgd2hpbGUgKHBhcmVudCkge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZTogcHJpdmF0ZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgICAgICBpZiAocGFyZW50WydfcHJlZmFiJ10/Lmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgaGFzUHJlZmFiUm9vdEluUGFyZW50ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gaGFzUHJlZmFiUm9vdEluUGFyZW50O1xuICAgIH1cblxuICAgIHB1YmxpYyBpc1ByZWZhYkluc3RhbmNlUm9vdChub2RlOiBOb2RlKSB7XG4gICAgICAgIC8vIEB0cy1pZ25vcmU6IHByaXZhdGUgbWVtYmVyIGFjY2Vzc1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuXG4gICAgICAgIGlmICghcHJlZmFiSW5mbyB8fCAhcHJlZmFiSW5mby5pbnN0YW5jZSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZTogcHJpdmF0ZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgIGlmICghcHJlZmFiSW5mby5pbnN0YW5jZS5wcmVmYWJSb290Tm9kZSB8fCAhcHJlZmFiSW5mby5pbnN0YW5jZS5wcmVmYWJSb290Tm9kZVsnX3ByZWZhYiddPy5pbnN0YW5jZSkge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcHVibGljIGlzQ2hpbGRPZlByZWZhYkFzc2V0KG5vZGU6IE5vZGUpIHtcbiAgICAgICAgLy8gQHRzLWlnbm9yZTogcHJpdmF0ZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBwYXJlbnQgPSBub2RlLnBhcmVudDtcbiAgICAgICAgaWYgKCFwYXJlbnQpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEB0cy1pZ25vcmU6IHByaXZhdGUgbWVtYmVyIGFjY2Vzc1xuICAgICAgICBjb25zdCBwYXJlbnRQcmVmYWJJbmZvID0gcGFyZW50WydfcHJlZmFiJ107XG4gICAgICAgIGlmICghcGFyZW50UHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHByZWZhYkluZm8ucm9vdCA9PT0gcGFyZW50UHJlZmFiSW5mby5yb290KSB7XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOeUqOS6juW1jOWll+eahHByZWZhYuWIpOaWrVxuICAgICAgICBpZiAocHJlZmFiSW5mby5pbnN0YW5jZT8ucHJlZmFiUm9vdE5vZGUgPT09IHBhcmVudFByZWZhYkluZm8ucm9vdCkge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcHVibGljIGlzUGFydE9mUHJlZmFiQXNzZXQobm9kZTogTm9kZSkge1xuICAgICAgICAvLyBAdHMtaWdub3JlOiBwcml2YXRlIG1lbWJlciBhY2Nlc3NcbiAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IG5vZGVbJ19wcmVmYWInXTtcblxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5mbyA9IHRoaXMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhub2RlKTtcbiAgICAgICAgaWYgKHByZWZhYkluZm8gJiYgb3V0TW9zdFByZWZhYkluZm8ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSkge1xuICAgICAgICAgICAgaWYgKHRoaXMuaXNNb3VudGVkQ2hpbGRPZihvdXRNb3N0UHJlZmFiSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlLCBub2RlKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICogd2hldGhlciB0aGUgbm9kZSBpcyBwYXJ0IG9mIGEgcHJlZmFiLFxuICAgICAqIHJvb3Qgb2YgcHJlZmFiIGlzIGFsc28gcGFydCBvZiBwcmVmYWJcbiAgICAgKiBAcGFyYW0gbm9kZSBub2RlXG4gICAgICovXG4gICAgcHVibGljIGlzUGFydE9mUHJlZmFiSW5zdGFuY2Uobm9kZTogTm9kZSkge1xuICAgICAgICBsZXQgcGFyZW50OiBOb2RlIHwgbnVsbCA9IG5vZGU7XG4gICAgICAgIGxldCBoYXNQcmVmYWJSb290SW5QYXJlbnQgPSBmYWxzZTtcbiAgICAgICAgd2hpbGUgKHBhcmVudCkge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZTogcHJpdmF0ZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgICAgICBpZiAocGFyZW50WydfcHJlZmFiJ10/Lmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgaGFzUHJlZmFiUm9vdEluUGFyZW50ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gaGFzUHJlZmFiUm9vdEluUGFyZW50O1xuICAgIH1cblxuICAgIHB1YmxpYyBpc1BhcnRPZkFzc2V0SW5QcmVmYWJJbnN0YW5jZShub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IGlzUGFydE9mSW5zdGFuY2UgPSB0aGlzLmlzUGFydE9mUHJlZmFiSW5zdGFuY2Uobm9kZSk7XG4gICAgICAgIGlmICghaXNQYXJ0T2ZJbnN0YW5jZSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgaXNQYXJ0T2ZBc3NldCA9IHRoaXMuaXNQYXJ0T2ZQcmVmYWJBc3NldChub2RlKTtcbiAgICAgICAgcmV0dXJuIGlzUGFydE9mQXNzZXQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6ZyA6KaB6ICD6JmR5b6I5aSa56eN5bWM5aWX5oOF5Ya1LOmcgOimgeazqOaEj21vdW50ZWRDaGlsZOS4iuWPiOaMguWFtuWug3ByZWZhYueahOmXrumimFxuICAgICAqIDEuIHByZWZhYkEtPm5vZGUuLi5cbiAgICAgKiAyLiBwcmVmYWJBLT5tb3V0ZWROb2RlLT5wcmVmYWJCLT5ub2RlXG4gICAgICogMy4gcHJlZmFiQS0+bW91dGVkUHJlZmFiQi0+bm9kZVxuICAgICAqIDQuIHByZWZhYkEtPm1vdXRlZFByZWZhYkItPnByZWZhYkMtPm5vZGVcbiAgICAgKiA1LiBwcmVmYWJBLT5wcmVmYWJCLT5ub2RlXG4gICAgICogQHBhcmFtIG5vZGVcbiAgICAgKiBAcmV0dXJuc1xuICAgICAqL1xuICAgIHB1YmxpYyBnZXRPdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0UGF0aDogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgbGV0IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGU6IE5vZGUgfCBudWxsID0gbnVsbDtcbiAgICAgICAgbGV0IG5vZGVJdGVyOiBOb2RlIHwgbnVsbCA9IG5vZGU7XG5cbiAgICAgICAgd2hpbGUgKG5vZGVJdGVyKSB7XG4gICAgICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZTogUHJlZmFiLl91dGlscy5QcmVmYWJJbnN0YW5jZSB8IHVuZGVmaW5lZCA9IG5vZGVJdGVyWydfcHJlZmFiJ10/Lmluc3RhbmNlO1xuICAgICAgICAgICAgLy8g5ZCR5LiK5p+l5om+5Yiw56ys5LiA5Liq6aKE5Yi25L2T5a6e5L6L6IqC54K577yM5Yik5pat5pS55a6e5L6L5piv5ZCm5pyJcHJlZmFiUm9vdE5vZGUo5bWM5aWX6aKE5Yi25L2TKVxuICAgICAgICAgICAgLy8g5b2T6aKE5Yi25L2T5a6e5L6L5LiN5a2Y5ZyocHJlZmFiUm9vdE5vZGXml7Ys5oiW6ICFcHJlZmFiUm9vdE5vZGXmjIflkJHkuoblvZPliY3moLnoioLngrnml7bvvIzor7TmmI7mib7liLDkuobmnIDlpJblsYLpooTliLbkvZPlrp7kvotcbiAgICAgICAgICAgIGlmIChwcmVmYWJJbnN0YW5jZSkge1xuICAgICAgICAgICAgICAgIHRhcmdldFBhdGgudW5zaGlmdChwcmVmYWJJbnN0YW5jZS5maWxlSWQpO1xuICAgICAgICAgICAgICAgIG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUgPSBub2RlSXRlcjtcbiAgICAgICAgICAgICAgICAvLyDpnZ7ltYzlpZfpooTliLbkvZPvvIznm7TmjqXov5Tlm55cbiAgICAgICAgICAgICAgICBpZiAoIXByZWZhYkluc3RhbmNlLnByZWZhYlJvb3ROb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBwcmVmYWJSb290ID0gcHJlZmFiSW5zdGFuY2UucHJlZmFiUm9vdE5vZGU7XG4gICAgICAgICAgICAgICAgY29uc3Qgcm9vdE5vZGUgPSBTZXJ2aWNlLkVkaXRvci5nZXRSb290Tm9kZSgpIGFzIE5vZGU7XG4gICAgICAgICAgICAgICAgaWYgKHByZWZhYlJvb3QgJiYgcm9vdE5vZGUgJiYgaXNTYW1lTm9kZShwcmVmYWJSb290LCByb290Tm9kZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgLy8g5piv5bWM5aWX6aKE5Yi25L2T77yM55u05o6l5LuOcHJlZmFiUm9vdE5vZGXlvIDlp4vnu6fnu63mn6Xmib5cbiAgICAgICAgICAgICAgICAgICAgLy8g6ZyA6KaB5oqK6IqC54K55qCR5Lit55qEcHJlZmFiSW5zdGFuY2XnmoRmaWxlSWTliqDlhaXliLB0YXJnZXRQYXRo5Lit77yM5Zug5Li6Z2V0VGFyZ2V0TWFw55qE55Sf5oiQ5piv5oyJ54Wn6IqC54K55qCR55Sf5oiQ55qEXG4gICAgICAgICAgICAgICAgICAgIHB1c2hOZXN0ZWRQcmVmYWIobm9kZUl0ZXIsIHByZWZhYkluc3RhbmNlLnByZWZhYlJvb3ROb2RlLCB0YXJnZXRQYXRoKTtcbiAgICAgICAgICAgICAgICAgICAgLy8g6YG/5YWN5q275b6q546vXG4gICAgICAgICAgICAgICAgICAgIGlmIChub2RlSXRlciAhPT0gcHJlZmFiSW5zdGFuY2UucHJlZmFiUm9vdE5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIG5vZGVJdGVyID0gcHJlZmFiSW5zdGFuY2UucHJlZmFiUm9vdE5vZGU7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oJ2dldE91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8gZmFpbGVkOiBwcmVmYWIgaW5zdGFuY2Ugcm9vdCBub2RlIGhhcyBsb29wJyk7XG4gICAgICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBub2RlSXRlciA9IG5vZGVJdGVyLnBhcmVudDtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB7IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUsIHRhcmdldFBhdGggfTtcbiAgICB9XG5cbiAgICBpc1NjZW5lTm9kZShub2RlOiBOb2RlKSB7XG4gICAgICAgIGlmIChub2RlIGluc3RhbmNlb2YgU2NlbmUpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaYr+WQpuaYr+W1jOWll+eahOmihOWItuS9k1xuICAgICAqIEBwYXJhbSBub2RlXG4gICAgICogQHByaXZhdGVcbiAgICAgKi9cbiAgICBwcml2YXRlIGlzTmVzdGVkUHJlZmFiKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgY29uc3QgcHJlZmFiID0gbm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBjb25zdCBhc3NldFV1aWQgPSBwcmVmYWI/LmFzc2V0Py51dWlkO1xuICAgICAgICBpZiAoIXByZWZhYiB8fCAhYXNzZXRVdWlkKSByZXR1cm4gZmFsc2U7XG5cbiAgICAgICAgbGV0IHBhcmVudCA9IG5vZGUucGFyZW50O1xuICAgICAgICB3aGlsZSAocGFyZW50KSB7XG4gICAgICAgICAgICAvLyDlkJHkuIrpgY3ljobliLDlnLrmma9cbiAgICAgICAgICAgIGlmIChwYXJlbnQgPT09IHBhcmVudC5zY2VuZSkge1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgcGFyZW50UHJlZmFiSW5mbyA9IHBhcmVudFsnX3ByZWZhYiddO1xuICAgICAgICAgICAgaWYgKHBhcmVudFByZWZhYkluZm8gJiYgYXNzZXRVdWlkICE9PSBwYXJlbnRQcmVmYWJJbmZvLmFzc2V0Py51dWlkKSB7XG4gICAgICAgICAgICAgICAgLy8g5aaC5p6c5qOA5p+l55qE6IqC54K55piv6aKE5Yi25L2T5qC56IqC54K55bCx55u05o6lIHRydWVcbiAgICAgICAgICAgICAgICBpZiAocHJlZmFiLmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBpc05lc3RlZCA9IHRoaXMuaXNOZXN0ZWRQcmVmYWIocGFyZW50KTtcbiAgICAgICAgICAgICAgICBpZiAoIWlzTmVzdGVkKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXRQcmVmYWJTdGF0ZUluZm8obm9kZTogTm9kZSkge1xuICAgICAgICBsZXQgcHJlZmFiU3RhdGUgPSBQcmVmYWJTdGF0ZS5Ob3RBUHJlZmFiO1xuICAgICAgICBsZXQgaXNVbndyYXBwYWJsZSA9IGZhbHNlO1xuICAgICAgICBsZXQgaXNSZXZlcnRhYmxlID0gZmFsc2U7XG4gICAgICAgIGxldCBpc0FwcGxpY2FibGUgPSBmYWxzZTtcbiAgICAgICAgbGV0IGlzQWRkZWRDaGlsZCA9IGZhbHNlO1xuICAgICAgICBsZXQgaXNOZXN0ZWQgPSBmYWxzZTtcbiAgICAgICAgbGV0IGFzc2V0VXVpZCA9ICcnO1xuXG4gICAgICAgIGlmICh0aGlzLmlzU2NlbmVOb2RlKG5vZGUpKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogcHJlZmFiU3RhdGUsIGlzVW53cmFwcGFibGUsIGlzUmV2ZXJ0YWJsZSwgaXNBcHBsaWNhYmxlLCBpc0FkZGVkQ2hpbGQsIGlzTmVzdGVkLCBhc3NldFV1aWQgfTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgaWYgKG5vZGVbJ19wcmVmYWInXSkge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgaWYgKG5vZGVbJ19wcmVmYWInXS5hc3NldCkge1xuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICBhc3NldFV1aWQgPSBub2RlWydfcHJlZmFiJ10uYXNzZXQuX3V1aWQ7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gbm9kZVsnX3ByZWZhYiddLmluc3RhbmNlO1xuXG4gICAgICAgICAgICBpZiAocHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICBpc1Vud3JhcHBhYmxlID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBpc1JldmVydGFibGUgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGlzQXBwbGljYWJsZSA9IHRydWU7XG4gICAgICAgICAgICAgICAgcHJlZmFiU3RhdGUgPSBQcmVmYWJTdGF0ZS5QcmVmYWJJbnN0YW5jZTtcbiAgICAgICAgICAgICAgICBjb25zdCB7IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUgfSA9IHRoaXMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhub2RlKTtcbiAgICAgICAgICAgICAgICBpZiAob3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSAhPT0gbm9kZSkge1xuICAgICAgICAgICAgICAgICAgICBpc1Vud3JhcHBhYmxlID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgICAgIGlzUmV2ZXJ0YWJsZSA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgICBpc0FwcGxpY2FibGUgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHByZWZhYlN0YXRlID0gUHJlZmFiU3RhdGUuUHJlZmFiQ2hpbGQ7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIOajgOafpeaYr+WQpuaYr+W1jOWllyBwcmVmYWJcbiAgICAgICAgICAgIGlzTmVzdGVkID0gdGhpcy5pc05lc3RlZFByZWZhYihub2RlKTtcblxuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgaWYgKCFub2RlWydfcHJlZmFiJ10uYXNzZXQgfHwgbm9kZVsnX3ByZWZhYiddLmFzc2V0LmlzRGVmYXVsdCB8fCBub2RlWydfcHJlZmFiJ10uYXNzZXQudXVpZCA9PT0gJycpIHtcbiAgICAgICAgICAgICAgICBwcmVmYWJTdGF0ZSA9IFByZWZhYlN0YXRlLlByZWZhYkxvc3RBc3NldDtcbiAgICAgICAgICAgICAgICAvLyDotYTmupDkuKLlpLHml7bopoHlhYHorrh1bmxpbmtcbiAgICAgICAgICAgICAgICBpc1Vud3JhcHBhYmxlID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHRoaXMuaXNTdWJBc3NldChhc3NldFV1aWQpKSB7XG4gICAgICAgICAgICAgICAgaXNBcHBsaWNhYmxlID0gZmFsc2U7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAobm9kZS5wYXJlbnQgJiYgIXRoaXMuaXNTY2VuZU5vZGUobm9kZS5wYXJlbnQpKSB7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCBwYXJlbnRQcmVmYWJJbmZvID0gbm9kZS5wYXJlbnRbJ19wcmVmYWInXTtcbiAgICAgICAgICAgIGlmIChwYXJlbnRQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyA9IHRoaXMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhub2RlLnBhcmVudCk7XG4gICAgICAgICAgICAgICAgaWYgKG91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8gJiYgb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmICh0aGlzLmlzTW91bnRlZENoaWxkT2Yob3V0TW9zdFByZWZhYkluc3RhbmNlSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlLCBub2RlKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaXNBZGRlZENoaWxkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHsgc3RhdGU6IHByZWZhYlN0YXRlLCBpc1Vud3JhcHBhYmxlLCBpc1JldmVydGFibGUsIGlzQXBwbGljYWJsZSwgaXNBZGRlZENoaWxkLCBpc05lc3RlZCwgYXNzZXRVdWlkIH07XG4gICAgfVxuXG4gICAgcHVibGljIGdldE1vdW50ZWRSb290KG5vZGVPckNvbXA6IE5vZGUgfCBDb21wb25lbnQpIHtcbiAgICAgICAgcmV0dXJuIG5vZGVPckNvbXBbZWRpdG9yRXh0cmFzVGFnXT8ubW91bnRlZFJvb3Q7XG4gICAgfVxuXG4gICAgcHVibGljIHNldE1vdW50ZWRSb290KG5vZGVPckNvbXA6IE5vZGUgfCBDb21wb25lbnQsIG1vdW50ZWRSb290OiBOb2RlIHwgdW5kZWZpbmVkKSB7XG4gICAgICAgIGlmICghbm9kZU9yQ29tcCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFub2RlT3JDb21wW2VkaXRvckV4dHJhc1RhZ10pIHtcbiAgICAgICAgICAgIG5vZGVPckNvbXBbZWRpdG9yRXh0cmFzVGFnXSA9IHt9O1xuICAgICAgICB9XG4gICAgICAgIG5vZGVPckNvbXBbZWRpdG9yRXh0cmFzVGFnXS5tb3VudGVkUm9vdCA9IG1vdW50ZWRSb290O1xuICAgIH1cblxuICAgIC8vIOW+heS8mOWMlu+8jOi/memHjOimgeaYr+WinuWKoOeahOiKgueCueWkmuS6huS8muavlOi+g+i0ueaXtlxuICAgIHByaXZhdGUgaXNNb3VudGVkQ2hpbGRPZihwcmVmYWJJbnN0YW5jZU5vZGU6IE5vZGUsIG5vZGU6IE5vZGUpIHtcbiAgICAgICAgY29uc3QgbW91bnRlZFJvb3QgPSB0aGlzLmdldE1vdW50ZWRSb290KG5vZGUpO1xuICAgICAgICBpZiAobW91bnRlZFJvb3QgJiYgbW91bnRlZFJvb3QgPT09IHByZWZhYkluc3RhbmNlTm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcHVibGljIGlzTW91bnRlZENvbXBvbmVudChjb21wb25lbnQ6IENvbXBvbmVudCkge1xuICAgICAgICBjb25zdCBub2RlID0gY29tcG9uZW50Lm5vZGU7XG5cbiAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvID0gdGhpcy5nZXRPdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvKG5vZGUpO1xuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlOiBOb2RlIHwgbnVsbCA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgaWYgKCFvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBtb3VudGVkUm9vdCA9IHRoaXMuZ2V0TW91bnRlZFJvb3QoY29tcG9uZW50KTtcblxuICAgICAgICBpZiAobW91bnRlZFJvb3QgJiYgbW91bnRlZFJvb3QgPT09IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXRSZW1vdmVkQ29tcG9uZW50cyhub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IHJlbW92ZWRDb21wczogQ29tcG9uZW50W10gPSBbXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHJldHVybiByZW1vdmVkQ29tcHM7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvID0gdGhpcy5nZXRPdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvKG5vZGUpO1xuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlOiBOb2RlIHwgbnVsbCA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgaWYgKCFvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gcmVtb3ZlZENvbXBzO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHRhcmdldFBhdGg6IHN0cmluZ1tdID0gb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mby50YXJnZXRQYXRoO1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IG91dE1vc3RQcmVmYWJJbnN0YW5jZTogUHJlZmFiLl91dGlscy5QcmVmYWJJbnN0YW5jZSB8IHVuZGVmaW5lZCA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGVbJ19wcmVmYWInXT8uaW5zdGFuY2U7XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5mbyA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKG91dE1vc3RQcmVmYWJJbnN0YW5jZSAmJiBvdXRNb3N0UHJlZmFiSW5mbyAmJiBvdXRNb3N0UHJlZmFiSW5mby5hc3NldCkge1xuXG4gICAgICAgICAgICBpZiAob3V0TW9zdFByZWZhYkluc3RhbmNlLnJlbW92ZWRDb21wb25lbnRzLmxlbmd0aCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlbW92ZWRDb21wcztcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgdGFyZ2V0UGF0aC5zcGxpY2UoMCwgMSk7XG4gICAgICAgICAgICB0YXJnZXRQYXRoLnB1c2gocHJlZmFiSW5mby5maWxlSWQpO1xuXG4gICAgICAgICAgICBjb25zdCBhc3NldFJvb3ROb2RlID0gdGhpcy5nZXRQcmVmYWJBc3NldE5vZGVJbnN0YW5jZShvdXRNb3N0UHJlZmFiSW5mbyk7XG4gICAgICAgICAgICBpZiAoIWFzc2V0Um9vdE5vZGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVtb3ZlZENvbXBzO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBhc3NldE5vZGUgPSB0aGlzLmdldFRhcmdldCh0YXJnZXRQYXRoLCBhc3NldFJvb3ROb2RlLCB0cnVlKSBhcyBOb2RlO1xuICAgICAgICAgICAgaWYgKCFhc3NldE5vZGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVtb3ZlZENvbXBzO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBjdXJDb21wRmlsZUlEcyA9IG5vZGUuY29tcG9uZW50cy5tYXAoKGNvbXApID0+IGNvbXAuX19wcmVmYWI/LmZpbGVJZCkuZmlsdGVyKChpZCkgPT4gISFpZCk7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGFzc2V0Q29tcCBvZiBhc3NldE5vZGUuY29tcG9uZW50cykge1xuICAgICAgICAgICAgICAgIGlmIChhc3NldENvbXAuX19wcmVmYWIpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFjdXJDb21wRmlsZUlEcy5pbmNsdWRlcyhhc3NldENvbXAuX19wcmVmYWIuZmlsZUlkKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVtb3ZlZENvbXBzLnB1c2goYXNzZXRDb21wKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZW1vdmVkQ29tcHM7XG4gICAgfVxuXG4gICAgcHVibGljIGNoZWNrVG9SZW1vdmVUYXJnZXRPdmVycmlkZShzb3VyY2U6IE5vZGUgfCBDb21wb25lbnQsIHJvb3Q6IE5vZGUgfCBTY2VuZSB8IG51bGwpIHtcbiAgICAgICAgaWYgKCFyb290KSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBpZiAodGhpcy5yZW1vdmVUYXJnZXRPdmVycmlkZUJ5U291cmNlKHJvb3RbJ19wcmVmYWInXSwgc291cmNlKSkge1xuICAgICAgICAgICAgdGhpcy5maXJlQ2hhbmdlTXNnKHJvb3QpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHVibGljIGZpbmRPdXRtb3N0UHJlZmFiSW5zdGFuY2VOb2Rlcyhub2RlOiBOb2RlIHwgbnVsbCwgaW5zdGFuY2VSb290czogTm9kZVtdKSB7XG4gICAgICAgIGlmICghbm9kZSkgcmV0dXJuO1xuXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG5cbiAgICAgICAgaWYgKHByZWZhYkluZm8/Lmluc3RhbmNlKSB7XG4gICAgICAgICAgICAvLyDpgYfliLDpooTliLbkvZPml7bvvIzopoHlr7ltb3VudGVkY2hpbGRyZW7ov5vooYzpgJLlvZIs5LiN6IO95peg6ISR5a+55a2Q6IqC54K56YCS5b2SXG4gICAgICAgICAgICBpbnN0YW5jZVJvb3RzLnB1c2gobm9kZSk7XG5cbiAgICAgICAgICAgIC8vIOa4heepuumihOWItuS9k+WPiuWFtuW1jOWll+mihOWItuS9k+eahG5lc3RlZFByZWZhYkluc3RhbmNlUm9vdHNcbiAgICAgICAgICAgIGlmIChwcmVmYWJJbmZvLm5lc3RlZFByZWZhYkluc3RhbmNlUm9vdHMpIHtcbiAgICAgICAgICAgICAgICBwcmVmYWJJbmZvLm5lc3RlZFByZWZhYkluc3RhbmNlUm9vdHMuZm9yRWFjaCgocHJlZmFiTm9kZTogTm9kZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIGlmIChwcmVmYWJOb2RlWydfcHJlZmFiJ10pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgICAgIHByZWZhYk5vZGVbJ19wcmVmYWInXS5uZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3RzID0gdW5kZWZpbmVkO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgcHJlZmFiSW5mby5uZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3RzID0gdW5kZWZpbmVkO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBwcmVmYWJJbmZvLmluc3RhbmNlPy5tb3VudGVkQ2hpbGRyZW4/LmZvckVhY2goKG1vdW50ZWRDaGlsZHJlbkluZm86IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgIG1vdW50ZWRDaGlsZHJlbkluZm8ubm9kZXMuZm9yRWFjaCgoY2hpbGQ6IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmZpbmRPdXRtb3N0UHJlZmFiSW5zdGFuY2VOb2RlcyhjaGlsZCwgaW5zdGFuY2VSb290cyk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIOaZrumAmuiKgueCueS4gOebtOmAkuW9klxuICAgICAgICAgICAgbm9kZS5jaGlsZHJlbi5mb3JFYWNoKChjaGlsZDogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5maW5kT3V0bW9zdFByZWZhYkluc3RhbmNlTm9kZXMoY2hpbGQsIGluc3RhbmNlUm9vdHMpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBnYXRoZXJQcmVmYWJJbnN0YW5jZVJvb3RzKHJvb3ROb2RlOiBOb2RlIHwgU2NlbmUpIHtcbiAgICAgICAgLy8gZ2F0aGVyIHByZWZhYkluc3RhbmNlIG5vZGUgaW5mb1xuICAgICAgICBjb25zdCBpbnN0YW5jZVJvb3RzOiBOb2RlW10gPSBbXTtcbiAgICAgICAgcm9vdE5vZGUuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQ6IE5vZGUpID0+IHtcbiAgICAgICAgICAgIGlmIChpc0VkaXRvck5vZGUoY2hpbGQgYXMgTm9kZSkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmZpbmRPdXRtb3N0UHJlZmFiSW5zdGFuY2VOb2RlcyhjaGlsZCBhcyBOb2RlLCBpbnN0YW5jZVJvb3RzKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgaWYgKGluc3RhbmNlUm9vdHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgaWYgKCFyb290Tm9kZVsnX3ByZWZhYiddKSB7XG4gICAgICAgICAgICAgICAgcm9vdE5vZGVbJ19wcmVmYWInXSA9IHRoaXMuY3JlYXRlUHJlZmFiSW5mbyhyb290Tm9kZS51dWlkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHJvb3RQcmVmYWJJbmZvID0gcm9vdE5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgICAgIHJvb3RQcmVmYWJJbmZvLm5lc3RlZFByZWZhYkluc3RhbmNlUm9vdHMgPSBpbnN0YW5jZVJvb3RzO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3Qgcm9vdFByZWZhYkluZm8gPSByb290Tm9kZVsnX3ByZWZhYiddO1xuICAgICAgICAgICAgaWYgKHJvb3RQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgcm9vdFByZWZhYkluZm8ubmVzdGVkUHJlZmFiSW5zdGFuY2VSb290cyA9IHVuZGVmaW5lZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8vIHB1YmxpYyBjb2xsZWN0UHJlZmFiSW5zdGFuY2VJRHMocm9vdE5vZGU6IE5vZGUpe1xuICAgIC8vICAgICBjb25zdCBwcmVmYWJJbmZvID0gdGhpcy5nZXRQcmVmYWIocm9vdE5vZGUpO1xuICAgIC8vICAgICBjb25zdCBpbnN0YW5jZXMgPSBwcmVmYWJJbmZvPy5uZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3RzO1xuICAgIC8vICAgICBpZiAoaW5zdGFuY2VzICYmIGluc3RhbmNlcy5sZW5ndGggPiAwKSB7XG4gICAgLy8gICAgICAgICAvLyDpgY3ljoZpbnN0YW5jZeS4iuaJgOacieWtkOiKgueCue+8iOWMheaLrG1vdW50ZWTnmoToioLngrnvvIlcbiAgICAvLyAgICAgICAgIGluc3RhbmNlcy5mb3JFYWNoKG5vZGUgPT4ge1xuICAgIC8vICAgICAgICAgICAgIGNvbnN0IHByZWZhYiA9IHRoaXMuZ2V0UHJlZmFiKG5vZGUpO1xuICAgIC8vICAgICAgICAgICAgIGlmIChwcmVmYWIgJiYgIXRoaXMuZ2V0TW91bnRlZFJvb3Qobm9kZSkpIHtcbiAgICAvLyAgICAgICAgICAgICAgICAgY29uc3QgaWRzOiBzdHJpbmdbXSA9IFtdO1xuICAgIC8vICAgICAgICAgICAgICAgICBub2RlLndhbGsoKGNoaWxkKSA9PiB7XG4gICAgLy8gICAgICAgICAgICAgICAgICAgICBpZHMucHVzaChjaGlsZC51dWlkKTtcbiAgICAvLyAgICAgICAgICAgICAgICAgICAgIGNoaWxkLmNvbXBvbmVudHMuZm9yRWFjaChjb21wb25lbnQgPT4ge1xuICAgIC8vICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjb21wb25lbnQudXVpZCl7XG4gICAgLy8gICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlkcy5wdXNoKGNvbXBvbmVudC51dWlkKTtcbiAgICAvLyAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgLy8gICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAvLyAgICAgICAgICAgICAgICAgfSk7XG4gICAgLy8gICAgICAgICAgICAgICAgIGlmIChwcmVmYWIuaW5zdGFuY2U/Lmlkcykge1xuICAgIC8vICAgICAgICAgICAgICAgICAgICAgcHJlZmFiLmluc3RhbmNlLmlkcyA9IGlkcztcbiAgICAvLyAgICAgICAgICAgICAgICAgfVxuICAgIC8vICAgICAgICAgICAgICAgICAvLyBjb25zb2xlLmxvZygn5pS26ZuG5ZCO55qE6aKE5Yi25L2TaWQnLCBwcmVmYWIuaW5zdGFuY2U/Lmlkcy5sZW5ndGgpO1xuICAgIC8vICAgICAgICAgICAgIH1cbiAgICAvLyAgICAgICAgIH0pO1xuICAgIC8vICAgICB9XG4gICAgLy8gfVxuXG4gICAgLy8gcHJlZmFiIOaYr+WQpuaYr+WtkOi1hOa6kO+8jOavlOWmgkZCWOeUn+aIkOeahHByZWZhYlxuICAgIHB1YmxpYyBpc1N1YkFzc2V0KHV1aWQ6IHN0cmluZykge1xuICAgICAgICByZXR1cm4gdXVpZC5pbmNsdWRlcygnQCcpO1xuICAgIH1cblxuICAgIHB1YmxpYyByZW1vdmVQcmVmYWJJbmZvKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgdGhpcy5maXJlQmVmb3JlQ2hhbmdlTXNnKG5vZGUpO1xuXG4gICAgICAgIC8vIEB0cy1pZ25vcmUgbWVtYmVyIGFjY2Vzc1xuICAgICAgICBub2RlWydfcHJlZmFiJ10gPSBudWxsO1xuXG4gICAgICAgIC8vIHJlbW92ZSBjb21wb25lbnQgcHJlZmFiSW5mb1xuICAgICAgICBub2RlLmNvbXBvbmVudHMuZm9yRWFjaCgoY29tcCkgPT4ge1xuICAgICAgICAgICAgY29tcC5fX3ByZWZhYiA9IG51bGw7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHRoaXMuZmlyZUNoYW5nZU1zZyhub2RlKTtcbiAgICB9XG5cbiAgICAvLyDmnInlj6/og73kuIDkupvmhI/lpJbmg4XlhrXlr7zoh7TplJnor6/nmoRNb3VudGVkUm9vdOeahOW8leeUqFxuICAgIC8vIOWvvOiHtOW6j+WIl+WMluS6huS4gOS6m+aXoOaViOeahOaVsOaNrlxuICAgIC8vIOi/memHjOagoemqjE1vdW50ZWRSb29055qE5pWw5piv5ZCm5YeG56GuXG4gICAgcHVibGljIGNoZWNrTW91bnRlZFJvb3REYXRhKG5vZGU6IE5vZGUsIHJlY3Vyc2l2ZWx5OiBib29sZWFuKSB7XG4gICAgICAgIGNvbnN0IG1vdW50ZWRSb290ID0gdGhpcy5nZXRNb3VudGVkUm9vdChub2RlKTtcblxuICAgICAgICBpZiAobW91bnRlZFJvb3QpIHtcbiAgICAgICAgICAgIGxldCBpc1JpZ2h0ID0gZmFsc2U7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IG1vdW50ZWRSb290WydfcHJlZmFiJ10/Lmluc3RhbmNlO1xuICAgICAgICAgICAgaWYgKHByZWZhYkluc3RhbmNlICYmIHByZWZhYkluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbikge1xuICAgICAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IG1vdW50ZWRJbmZvID0gcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuW2ldO1xuICAgICAgICAgICAgICAgICAgICBpZiAobW91bnRlZEluZm8ubm9kZXMuaW5jbHVkZXMobm9kZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlzUmlnaHQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICghaXNSaWdodCkge1xuICAgICAgICAgICAgICAgIC8vIOagoemqjOS4jemAmui/h++8jOWIoOmZpE1vdW50ZWRSb2905pWw5o2uXG4gICAgICAgICAgICAgICAgdGhpcy5zZXRNb3VudGVkUm9vdChub2RlLCB1bmRlZmluZWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgbm9kZS5jb21wb25lbnRzLmZvckVhY2goKGNvbXApID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNvbXBNb3VudGVkUm9vdCA9IHRoaXMuZ2V0TW91bnRlZFJvb3QoY29tcCk7XG4gICAgICAgICAgICBpZiAoY29tcE1vdW50ZWRSb290KSB7XG4gICAgICAgICAgICAgICAgbGV0IGlzUmlnaHQgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29uc3QgcHJlZmFiSW5zdGFuY2UgPSBjb21wTW91bnRlZFJvb3RbJ19wcmVmYWInXT8uaW5zdGFuY2U7XG4gICAgICAgICAgICAgICAgaWYgKHByZWZhYkluc3RhbmNlICYmIHByZWZhYkluc3RhbmNlLm1vdW50ZWRDb21wb25lbnRzKSB7XG4gICAgICAgICAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJlZmFiSW5zdGFuY2UubW91bnRlZENvbXBvbmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IG1vdW50ZWRJbmZvID0gcHJlZmFiSW5zdGFuY2UubW91bnRlZENvbXBvbmVudHNbaV07XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAobW91bnRlZEluZm8uY29tcG9uZW50cy5pbmNsdWRlcyhjb21wKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlzUmlnaHQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgaWYgKCFpc1JpZ2h0KSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIOagoemqjOS4jemAmui/h++8jOWIoOmZpE1vdW50ZWRSb2905pWw5o2uXG4gICAgICAgICAgICAgICAgICAgIHRoaXMuc2V0TW91bnRlZFJvb3QoY29tcCwgdW5kZWZpbmVkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChyZWN1cnNpdmVseSkge1xuICAgICAgICAgICAgbm9kZS5jaGlsZHJlbi5mb3JFYWNoKChjaGlsZCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuY2hlY2tNb3VudGVkUm9vdERhdGEoY2hpbGQsIHRydWUpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgcmVtb3ZlUHJlZmFiSW5zdGFuY2VSb290cyhyb290Tm9kZTogTm9kZSB8IFNjZW5lKSB7XG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSByb290Tm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAocHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcHJlZmFiSW5mby5uZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3RzID0gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLy8g5pyJ5LqbdGFyZ2V0T3ZlcnJpZGXph4znmoRzb3VyY2Xpg73kuLrnqbrkuobvvIzpnIDopoHljrvmjonov5nkuptcbiAgICAvLyDlhpfkvZnmlbDmja5cbiAgICBwdWJsaWMgY2hlY2tUYXJnZXRPdmVycmlkZXNEYXRhKG5vZGU6IE5vZGUgfCBTY2VuZSkge1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHRhcmdldE92ZXJyaWRlcyA9IHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzO1xuICAgICAgICBpZiAoIXRhcmdldE92ZXJyaWRlcykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChsZXQgaSA9IHRhcmdldE92ZXJyaWRlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0T3ZlcnJpZGVJdHIgPSB0YXJnZXRPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBpZiAoIXRhcmdldE92ZXJyaWRlSXRyIHx8ICF0YXJnZXRPdmVycmlkZUl0ci5zb3VyY2UpIHtcbiAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yik5pat6IqC54K55piv5ZCm5piv5pyA5aSW5LiA5bGC55qEUHJlZmFiSW5zdGFuY2XnmoRNb3VudGVk6IqC54K5XG4gICAgICogbW91bnRlZENoaWxk55qE5pmu6YCa5a2Q6IqC54K55Lmf6ZyA6KaB5Yik5patXG4gICAgICogQHBhcmFtIG5vZGVcbiAgICAgKiBAcmV0dXJuc1xuICAgICAqL1xuICAgIHB1YmxpYyBpc091dG1vc3RQcmVmYWJJbnN0YW5jZU1vdW50ZWRDaGlsZHJlbihub2RlOiBOb2RlKSB7XG4gICAgICAgIGxldCBub2RlSXRlcjogTm9kZSB8IG51bGwgPSBub2RlO1xuICAgICAgICB3aGlsZSAobm9kZUl0ZXIpIHtcbiAgICAgICAgICAgIGNvbnN0IG1vdW50ZWRSb290ID0gdGhpcy5nZXRNb3VudGVkUm9vdChub2RlSXRlcik7XG4gICAgICAgICAgICBpZiAobW91bnRlZFJvb3QpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvID0gdGhpcy5nZXRPdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvKG1vdW50ZWRSb290KTtcbiAgICAgICAgICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlID0gb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlO1xuICAgICAgICAgICAgICAgIC8vIOiKgueCueaYr+aMguWcqOacgOWkluWxgueahFByZWZhYkluc3RhbmNl5LiL55qEbW91bnRlZENoaWxkcmVuXG4gICAgICAgICAgICAgICAgaWYgKG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUgPT09IG1vdW50ZWRSb290KSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIG5vZGVJdGVyID0gbm9kZUl0ZXIucGFyZW50O1xuICAgICAgICAgICAgaWYgKCFub2RlSXRlciB8fCB0aGlzLmlzUHJlZmFiSW5zdGFuY2VSb290KG5vZGVJdGVyKSkge1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnp7vpmaTml6DmlYjnmoRwcm9wZXJ0eU92ZXJyaWRlc+S/oeaBryznp7vpmaTnu4Tku7bml7bvvIzpnIDopoHnp7vpmaTlhbPkuo7or6Xnu4Tku7bnmoRwcm9wZXJ0eU92ZXJyaWRlc1xuICAgICAqIEBwYXJhbSByb290IOmihOWItuS9k+WunuS+i+iKgueCuVxuICAgICAqL1xuICAgIHB1YmxpYyByZW1vdmVJbnZhbGlkUHJvcGVydHlPdmVycmlkZXMocm9vdDogTm9kZSkge1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gcm9vdFsnX3ByZWZhYiddO1xuICAgICAgICBpZiAocHJlZmFiSW5mbyAmJiBwcmVmYWJJbmZvLmluc3RhbmNlKSB7XG4gICAgICAgICAgICBjb25zdCBpbnN0YW5jZSA9IHByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgICAgICBjb25zdCBwcm9wZXJ0eU92ZXJyaWRlcyA9IGluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzO1xuICAgICAgICAgICAgY29uc3Qgc2l6ZSA9IHByb3BlcnR5T3ZlcnJpZGVzLmxlbmd0aDtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldE1hcCA9IHRoaXMuZ2V0VGFyZ2V0TWFwKHJvb3QpO1xuICAgICAgICAgICAgaWYgKCF0YXJnZXRNYXAgfHwgT2JqZWN0LmtleXModGFyZ2V0TWFwKS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKCdyZW1vdmVJbnZhbGlkUHJvcGVydHlPdmVycmlkZXMgcmV0dXJuLHRhcmdldE1hcCBpcyBlbXB0eScsIHJvb3QpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGZvciAobGV0IGluZGV4ID0gc2l6ZSAtIDE7IGluZGV4ID49IDA7IGluZGV4LS0pIHtcbiAgICAgICAgICAgICAgICBjb25zdCBwcm9wT3ZlcnJpZGUgPSBwcm9wZXJ0eU92ZXJyaWRlc1tpbmRleF07XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IHByb3BPdmVycmlkZS50YXJnZXRJbmZvO1xuICAgICAgICAgICAgICAgIGlmICh0YXJnZXRJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIOWIpOaWrXRhcmdldEluZm/mmK/lkKblrZjlnKjvvIzkuI3lrZjlnKjnmoTor53vvIznp7vpmaTmlbDmja5cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0ID0gUHJlZmFiLl91dGlscy5nZXRUYXJnZXQodGFyZ2V0SW5mby5sb2NhbElELCB0YXJnZXRNYXApO1xuICAgICAgICAgICAgICAgICAgICBpZiAoIXRhcmdldCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgcHJvcGVydHlPdmVycmlkZXMuc3BsaWNlKGluZGV4LCAxKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIGNvbnNvbGUubG9nKCfnp7vpmaTml6DmlYjnmoRwcm9wZXJ0eU92ZXJyaWRlc+S/oeaBrycsIHByb3BPdmVycmlkZSk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDohJrmnKzlsZ7mgKfkuI3lrZjlnKjml7bvvIzmiJbogIXpooTliLbkvZPlhoXnmoTlrZDoioLngrkv57uE5Lu25Lii5aSx5pe2LOimgeenu+mZpOaVsOaNrlxuICAgICAqIEBwYXJhbSByb290XG4gICAgICogQHJldHVybnNcbiAgICAgKi9cbiAgICBwdWJsaWMgcmVtb3ZlSW52YWxpZFRhcmdldE92ZXJyaWRlcyhyb290OiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSByb290Py5bJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKHByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldE92ZXJyaWRlcyA9IHByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzO1xuICAgICAgICAgICAgaWYgKCF0YXJnZXRPdmVycmlkZXMpIHJldHVybjtcbiAgICAgICAgICAgIGZvciAobGV0IGluZGV4ID0gdGFyZ2V0T3ZlcnJpZGVzLmxlbmd0aCAtIDE7IGluZGV4ID49IDA7IGluZGV4LS0pIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmZvOiBUYXJnZXRPdmVycmlkZUluZm8gPSB0YXJnZXRPdmVycmlkZXNbaW5kZXhdO1xuICAgICAgICAgICAgICAgIC8vIOWIpOaWreW8leeUqOiKgueCueaYr+WQpuWtmOWcqFxuICAgICAgICAgICAgICAgIGxldCBzb3VyY2U6IE5vZGUgfCBDb21wb25lbnQgfCBudWxsID0gaW5mby5zb3VyY2U7XG4gICAgICAgICAgICAgICAgY29uc3Qgc291cmNlSW5mbyA9IGluZm8uc291cmNlSW5mbztcbiAgICAgICAgICAgICAgICBsZXQgdGFyZ2V0OiBOb2RlIHwgQ29tcG9uZW50IHwgbnVsbCA9IG51bGw7XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IGluZm8udGFyZ2V0SW5mbztcbiAgICAgICAgICAgICAgICBpZiAoc291cmNlSW5mbykge1xuICAgICAgICAgICAgICAgICAgICBpZiAoaW5mby5zb3VyY2UgaW5zdGFuY2VvZiBOb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBzb3VyY2UgPSB0aGlzLmdldFRhcmdldChzb3VyY2VJbmZvLmxvY2FsSUQsIGluZm8uc291cmNlKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIHNvdXJjZSAo5byV55So55qE6IqC54K55oiW57uE5Lu2KVxuICAgICAgICAgICAgICAgIC8vIGluZm8udGFyZ2V0ICjooqvlvJXnlKjnmoTnm67moIfoioLngrnnmoTpooTliLbkvZPmoLnoioLngrkpXG4gICAgICAgICAgICAgICAgLy8gdGFyZ2V0SW5mbyAo6KKr5byV55So55qEIFRhcmdldEluZm8g5L+h5oGv77yM55So5p2l5a6a5L2N5YW35L2T5Zyo5ZOq5LiqKVxuXG4gICAgICAgICAgICAgICAgLy8gMS7lpoLmnpwgc291cmNlIOS4jiBpbmZvLnRhcmdldCDpg73msqHmnInkuZ/lsLHmmK/mn6Xor6LkuI3liLAgdGFyZ2V0IOS5n+mcgOimgeWJlOmZpFxuICAgICAgICAgICAgICAgIGlmICghc291cmNlICYmICFpbmZvLnRhcmdldCkge1xuICAgICAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZXMuc3BsaWNlKGluZGV4LCAxKTtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIC8vIDIu5aaC5p6c5rKh5pyJIHNvdXJjZSDlrZjlnKggaW5mby50YXJnZXQg5Lmf5a2Y5ZyoIHRhcmdldEluZm/vvIzkvYbmmK/pnIDopoHmn6Xor6LkuIDkuIvmmK/lkKbmnIkgdGFyZ2V077yM5aaC5p6c5rKh5pyJ5bCx6L+b6KGM5YmU6ZmkXG4gICAgICAgICAgICAgICAgaWYgKCFzb3VyY2UgJiYgaW5mby50YXJnZXQgJiYgdGFyZ2V0SW5mbyAmJiB0YXJnZXRJbmZvLmxvY2FsSUQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0ID0gdGhpcy5nZXRUYXJnZXQodGFyZ2V0SW5mby5sb2NhbElELCBpbmZvLnRhcmdldCk7XG4gICAgICAgICAgICAgICAgICAgIGlmICghdGFyZ2V0KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZXMuc3BsaWNlKGluZGV4LCAxKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgaWYgKCFzb3VyY2UgfHwgIXRhcmdldEluZm8pIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgaWYgKCEoaW5mby50YXJnZXQgaW5zdGFuY2VvZiBOb2RlKSkge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICB0YXJnZXQgPSB0aGlzLmdldFRhcmdldCh0YXJnZXRJbmZvLmxvY2FsSUQsIGluZm8udGFyZ2V0KTtcbiAgICAgICAgICAgICAgICBpZiAoIXRhcmdldCkge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAvLyDlsZ7mgKfkuI3lrZjlnKjvvIznm67moIfkuI3lrZjlnKgs57G75Z6L5LiN5LiA6Ie077yM5YiZ56e76Zmk5bGe5oCnXG4gICAgICAgICAgICAgICAgY29uc3QgcHJvcGVydHlQYXRoID0gaW5mby5wcm9wZXJ0eVBhdGguc2xpY2UoKTtcbiAgICAgICAgICAgICAgICBsZXQgdGFyZ2V0UHJvcE93bmVyOiBhbnkgPSBzb3VyY2U7XG4gICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcm9wZXJ0eVBhdGgubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgcHJvcE5hbWUgPSBwcm9wZXJ0eVBhdGhbaV07XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGF0dHIgPSBDQ0NsYXNzLkF0dHIuZ2V0Q2xhc3NBdHRycyh0YXJnZXRQcm9wT3duZXIuY29uc3RydWN0b3IpO1xuICAgICAgICAgICAgICAgICAgICB0YXJnZXRQcm9wT3duZXIgPSB0YXJnZXRQcm9wT3duZXJbcHJvcE5hbWVdO1xuICAgICAgICAgICAgICAgICAgICAvLyBwcm9wZXJ0eVBhdGjkuK3pl7Tlj6/og73kvJrmlq3mjonvvIzmr5TlpoLmlbDnu4TooqvmuIXnqbpcbiAgICAgICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRQcm9wT3duZXIpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHRhcmdldE92ZXJyaWRlcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgaWYgKGkgPT09IHByb3BlcnR5UGF0aC5sZW5ndGggLSAxKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBhdHRyS2V5ID0gcHJvcE5hbWUgKyBERUxJTUVURVIgKyAnY3Rvcic7XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyDmnaHku7bkuIA6IOW9k+WJjeWAvOeahOWxnuaAp+ebruagh+WAvOexu+Wei+WMuemFjVxuICAgICAgICAgICAgICAgICAgICAgICAgLy8g5p2h5Lu25LqM77ya6ISa5pys5Lit55qE5bGe5oCn57G75Z6L77yIYXR0cueahGN0b3LvvInlupTor6XmmK90YXJnZXTnmoTniLbnsbtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vICMxNDE0MCAjMTQ5NDQgIzEzNjEyICMxNDAwN1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8g6L+Z6YeM55qE6YC76L6R57uP6L+H5Y+N5aSN5L+u5pS577yM5Zug5Li65Y+v6IO95oCn5a6e5Zyo5aSq5aSa5LqGXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyDpnIDopoHogIPomZHmlbDnu4Tlj5jljJbvvIznsbvlnovlj5jljJbvvIzlgLzmrovnlZnvvIzoh6rlrprkuYnnsbvlnovvvIzlrZDnsbvnrYlcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOWQjue7reW6lOivpeWwhua4heeQhueahOaTjeS9nOeUqOaIt+WPmOaIkOeUqOaIt+S4u+WKqOaTjeS9nCzlnKjpnaLmnb/kuK3mmL7npLrlrp7kvovkuIrnmoRvdmVycmlkZeS/oeaBr++8jOW5tuaPkOS+m+WIoOmZpOmAiemhuVxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCFpc0luQ2xhc3NDaGFpbih0YXJnZXRQcm9wT3duZXIuY29uc3RydWN0b3IsIHRhcmdldC5jb25zdHJ1Y3RvcilcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB8fCAoYXR0ciAmJiBhdHRyW2F0dHJLZXldICYmICFpc0luQ2xhc3NDaGFpbih0YXJnZXQuY29uc3RydWN0b3IsIGF0dHJbYXR0cktleV0pKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRhcmdldE92ZXJyaWRlcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIOa4heeQhumihOWItuS9k+WGl+S9meaVsOaNrlxuICAgICAqIEBwYXJhbSByb290XG4gICAgICovXG4gICAgcHVibGljIHJlbW92ZUludmFsaWRQcmVmYWJEYXRhKHJvb3Q6IE5vZGUpIHtcbiAgICAgICAgLy8g5riF55CGdGFyZ2V0T3ZlcnJpZGVzXG4gICAgICAgIHRoaXMucmVtb3ZlSW52YWxpZFRhcmdldE92ZXJyaWRlcyhyb290KTtcblxuICAgICAgICAvLyDmuIXnkIZwcm9wZXJ0eU92ZXJyaWRlc1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gcm9vdFsnX3ByZWZhYiddO1xuICAgICAgICBjb25zdCBuZXN0ZWRJbnN0YW5jZSA9IHByZWZhYkluZm8/Lm5lc3RlZFByZWZhYkluc3RhbmNlUm9vdHM7XG4gICAgICAgIGlmIChuZXN0ZWRJbnN0YW5jZSkge1xuICAgICAgICAgICAgLy8g5bWM5aWX6aKE5Yi25L2TXG4gICAgICAgICAgICBuZXN0ZWRJbnN0YW5jZS5mb3JFYWNoKChub2RlOiBOb2RlKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5yZW1vdmVJbnZhbGlkUHJvcGVydHlPdmVycmlkZXMobm9kZSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa4hemZpOmihOWItuS9k+S4re+8jOW1jOWll+mihOWItuS9k+eahHByb3BlcnRPdmVycmlkZXPlr7npnZ7pooTliLbkvZPlrZDoioLngrnnmoTlvJXnlKhcbiAgICAgKiBAcGFyYW0gcm9vdCDpooTliLbkvZPmoLnoioLngrlcbiAgICAgKiBAcmV0dXJuIHtuZXN0ZWRQcmVmYWJJbnN0YW5jZVJvb3RzOntpbGxlZ2FsUmVmZXJlbmNlfX1cbiAgICAgKi9cbiAgICBwdWJsaWMgcmVtb3ZlSW52YWxpZFByb3BlcnR5T3ZlcnJpZGVSZWZlcmVuY2Uocm9vdDogTm9kZSkge1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gdGhpcy5nZXRQcmVmYWIocm9vdCk7XG4gICAgICAgIGNvbnN0IHJldCA9IG5ldyBNYXAoKTtcbiAgICAgICAgaWYgKHByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHByZWZhYkluZm8ubmVzdGVkUHJlZmFiSW5zdGFuY2VSb290cz8uZm9yRWFjaCgocHJlZmFiSW5zdGFuY2VOb2RlOiBOb2RlKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgbmVzdFByZWZhYkluZm8gPSB0aGlzLmdldFByZWZhYihwcmVmYWJJbnN0YW5jZU5vZGUpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHByb3BlcnR5T3ZlcnJpZGVzID0gbmVzdFByZWZhYkluZm8/Lmluc3RhbmNlPy5wcm9wZXJ0eU92ZXJyaWRlcztcbiAgICAgICAgICAgICAgICBpZiAocHJvcGVydHlPdmVycmlkZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgZm9yIChsZXQgaW5kZXggPSBwcm9wZXJ0eU92ZXJyaWRlcy5sZW5ndGggLSAxOyBpbmRleCA+PSAwOyBpbmRleC0tKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBwcm9wcyA9IHByb3BlcnR5T3ZlcnJpZGVzW2luZGV4XTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxldCB2YWw6IGFueSA9IHByb3BzLnZhbHVlO1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHZhbCBpbnN0YW5jZW9mIGNjLkNvbXBvbmVudC5FdmVudEhhbmRsZXIpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB2YWwgPSB2YWwudGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmICh2YWwgaW5zdGFuY2VvZiBjYy5Db21wb25lbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB2YWwgPSB2YWwubm9kZTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIGlmICh2YWwgJiYgdmFsIGluc3RhbmNlb2YgY2MuTm9kZSAmJiAhdmFsLmlzQ2hpbGRPZihyb290KSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIGNvbnNvbGUud2FybignY2xlYW5JbGxlZ2FsUHJvcGVydHlPdmVycmlkZVJlZmVyZW5jZScsIHByb3BzKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwcm9wZXJ0eU92ZXJyaWRlcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxldCBiYWNrVXAgPSByZXQuZ2V0KHByZWZhYkluc3RhbmNlTm9kZSk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCFiYWNrVXApIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYmFja1VwID0gW107XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldC5zZXQocHJlZmFiSW5zdGFuY2VOb2RlLCBiYWNrVXApO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBiYWNrVXAucHVzaChwcm9wcyk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxufVxuXG5leHBvcnQgY29uc3QgcHJlZmFiVXRpbHMgPSBuZXcgUHJlZmFiVXRpbCgpO1xuIl19