"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nodeOperation = void 0;
const cc_1 = require("cc");
const utils_1 = require("./utils");
const component_1 = require("./component");
const util_1 = require("util");
const node_utils_1 = require("../node/node-utils");
const core_1 = require("../core");
const common_1 = require("../../../common");
const rpc_1 = require("../../rpc");
const timer_util_1 = require("./timer-util");
const nodeMgr = EditorExtends.Node;
const compMgr = EditorExtends.Component;
const PrefabInfo = cc_1.Prefab._utils.PrefabInfo;
const PropertyOverrideInfo = cc_1.Prefab._utils.PropertyOverrideInfo;
const CompPrefabInfo = cc_1.Prefab._utils.CompPrefabInfo;
const TargetInfo = cc_1.Prefab._utils.TargetInfo;
const TargetOverrideInfo = cc_1.Prefab._utils.TargetOverrideInfo;
// scale 默认不 override，因为模型往往缩放有问题，这样重导后就直接生效了
const RootReservedProperty = ['_name', '_lpos', '_lrot', '_euler'];
const compKey = '_components';
// 在 diff 比较剔除的一些属性
const diffExcludePropMap = {
    'cc.Node': ['_objFlags', '_parent', '_children', '_components', '_prefab', cc_1.editorExtrasTag],
    'cc.Component': ['node', '_objFlags', cc_1.editorExtrasTag],
};
function getDiffExcludeProps(ctor) {
    let props = [];
    Object.keys(diffExcludePropMap).forEach((key) => {
        const ccKls = cc_1.js.getClassByName(key);
        if (ccKls && cc_1.js.isChildClassOf(ctor, ccKls)) {
            props = props.concat(diffExcludePropMap[key]);
        }
    });
    return props;
}
// class ApplyPrefabCommand extends SceneUndoCommand {
//     public applyPrefabInfo: IApplyPrefabInfo | null = null;
//     private _undoFunc: Function;
//     private _redoFunc: Function;
//     constructor(undoFunc: Function, redoFunc: Function) {
//         super();
//         this._undoFunc = undoFunc;
//         this._redoFunc = redoFunc;
//     }
//
//     public async undo() {
//         if (this.applyPrefabInfo) {
//             await this._undoFunc(this.applyPrefabInfo);
//         }
//     }
//
//     public async redo() {
//         if (this.applyPrefabInfo) {
//             await this._redoFunc(this.applyPrefabInfo.nodeUUID);
//         }
//     }
// }
//
// // 创建预制体的自定义 undo
// // 创建前的节点 uuid 和创建后的节点 uuid 数据不一样
// class CreatePrefabCommand extends SceneUndoCommand {
//     public async undo() {
//         await this.applyData(this.undoData);
//     }
//
//     public async redo() {
//         await this.applyData(this.redoData);
//     }
// }
//
// class RevertPrefabCommand extends CreatePrefabCommand {
//     tag = 'RevertPrefabCommand';
// }
class NodeOperation {
    assetToNodesMap = new Map(); // 存储 prefab 资源和场景节点的关系表
    isRemovingMountedChildren = false;
    _timerUtil = new timer_util_1.TimerUtil();
    onSceneOpened() {
        this.assetToNodesMap.clear();
        component_1.componentOperation.clearCompCache();
        utils_1.prefabUtils.clearCache();
        for (const uuid in nodeMgr.getNodes()) {
            const node = nodeMgr.getNode(uuid);
            // 场景节点特殊处理
            if (node instanceof cc_1.Scene) {
                return;
            }
            if (node && !(0, node_utils_1.isEditorNode)(node)) {
                this.checkToAddPrefabAssetMap(node);
                node.components.forEach((comp) => {
                    component_1.componentOperation.cacheComp(comp);
                });
            }
        }
    }
    onNodeRemoved(node) {
        const prefabInfo = node['_prefab'];
        const prefabInstance = prefabInfo?.instance;
        if (prefabInstance && prefabInfo?.asset) {
            const nodes = this.assetToNodesMap.get(prefabInfo.asset._uuid);
            if (nodes) {
                const index = nodes.indexOf(node);
                if (index >= 0) {
                    nodes.splice(index, 1);
                }
            }
        }
    }
    // 修改 PrefabInstance 中节点数据，要保存在最外层的 PrefabInstance中
    checkToAddOverrides(node, inPropPath, root) {
        const prefabInfo = utils_1.prefabUtils.getPrefab(node);
        if (!node || !(0, cc_1.isValid)(node) || (prefabInfo && !(0, cc_1.isValid)(prefabInfo.asset))) {
            return;
        }
        if (!inPropPath) {
            return;
        }
        const propPath = inPropPath.replace(/^__comps__/, compKey);
        const pathKeys = (propPath || '').split('.');
        let comp = null;
        // 路径里有 __comps__ 就说明是组件
        if (inPropPath !== propPath && pathKeys[0] === compKey) {
            comp = node[pathKeys[0]][pathKeys[1]];
        }
        // 检测是否是 PrefabAsset 中的普通节点（非嵌套 Prefab 中的节点）
        const isNormalPrefabNode = prefabInfo && !prefabInfo.root?.['_prefab']?.instance;
        // 普通节点或者 mountedComponent，只需要判断是否要加 TargetOverride（在普通节点的 Component 引用到 Prefab 里的 Node 或 Component 时）
        if (!prefabInfo || isNormalPrefabNode || (comp && utils_1.prefabUtils.isMountedComponent(comp))) {
            if (root) {
                // 不能用 getDiffPropertyInfos 来判断引用，因为获取到的 differInfo 的属性路径是与修改的值不一样的，比如自定义类型数组 #13612
                // const comparedComp = componentOperation.getCachedComp(comp.uuid);
                // if (!comparedComp) {
                //     console.error(`can't get compared component of ${comp.name}`);
                //     return;
                // }
                // @ts-ignore
                // const diffInfos = this.getDiffPropertyInfos(comp, comparedComp, [],
                //          this.isInTargetOverrides.bind(this, comp, root._prefab?.targetOverrides)); // 利用偏函数传入预设参数
                // if (diffInfos && diffInfos.length > 0) {
                //     for (let i = 0; i < diffInfos.length; i++) {
                //         const info = diffInfos[i];
                //         this.checkToAddTargetOverride(comp, info, root);
                //     }
                // }
                this.addTargetOverrideWithModifyPath(node, pathKeys, root);
            }
        }
        // 如果改了组件，且 path 长度只有 2，则是设置了整个组件
        else if (comp && pathKeys.length === 2) {
            // @ts-ignore
            const props = comp.constructor.__props__;
            props.forEach((prop) => {
                const attr = cc.Class.attr(comp, prop);
                if (attr.visible !== false) {
                    this.checkToAddPropertyOverrides(node, [...pathKeys, prop], root);
                }
            });
        }
        else {
            this.checkToAddPropertyOverrides(node, pathKeys, root);
        }
    }
    /**
     * 一些组件，引擎内部会有数据更新操作，但没有统一处理，比如 lod\widget 的更新
     * 针对这些组件，需要在节点变化时，更新 override 数据
     * @param node
     * @param propPath
     * @param root
     */
    updateSpecialComponent(node, propPath, root) {
        // 有可能存在节点被删除了，但是还出发了 updateSpecialComponent
        if (!node.isValid)
            return;
        if (propPath === 'position') {
            // 更新一下 widget
            const widget = node.getComponent(cc_1.Widget);
            if (widget && !utils_1.prefabUtils.isMountedComponent(widget)) {
                const index = node.components.indexOf(widget);
                const props = {
                    isAlignLeft: 'left',
                    isAlignRight: 'right',
                    isAlignHorizontalCenter: 'horizontalCenter',
                    isAlignTop: 'top',
                    isAlignBottom: 'bottom',
                    isAbsoluteVerticalCenter: 'verticalCenter',
                };
                Object.keys(props).forEach((key) => {
                    // @ts-ignore
                    if (widget[key]) {
                        this.checkToAddPropertyOverrides(node, ['_components', `${index}`, props[key]], root);
                    }
                });
            }
        }
    }
    onAddNode(node) {
        const parentNode = node.parent;
        if (!parentNode) {
            return;
        }
        this.updateChildrenData(parentNode);
        this.createReservedPropertyOverrides(node);
    }
    onNodeAdded(node) {
        this.checkToAddPrefabAssetMap(node);
        if (core_1.Service.Editor.getCurrentEditorType() === 'prefab') {
            // prefab 模式下添加节点，需要都加 Prefab 相关的信息
            const prefabInfo = utils_1.prefabUtils.getPrefab(node);
            const rootNode = core_1.Service.Editor.getRootNode();
            if (!rootNode) {
                return;
            }
            const rootPrefabInfo = utils_1.prefabUtils.getPrefab(rootNode);
            if (!rootPrefabInfo) {
                return;
            }
            if (prefabInfo?.instance) {
                // 如果是嵌套预制体添加，它本身是有 prefabRootNode 的，不要去改变它
                prefabInfo.instance.prefabRootNode = prefabInfo.instance.prefabRootNode ?? rootPrefabInfo.root;
            }
            else {
                // 非 PrefabInstance 节点才需要添加或更新 PrefabInfo
                if (!prefabInfo || !prefabInfo.root?.['_prefab']?.instance) {
                    if (rootPrefabInfo.root) {
                        utils_1.prefabUtils.addPrefabInfo(node, rootPrefabInfo.root, rootPrefabInfo.asset);
                    }
                    else {
                        console.warn('root of PrefabInfo is null, set to root node');
                        // 将 root 指向自己
                        rootPrefabInfo.root = rootNode;
                        utils_1.prefabUtils.addPrefabInfo(node, rootPrefabInfo.root, rootPrefabInfo.asset);
                    }
                }
            }
        }
    }
    /**
     * 当一个组件需要引用到别的 PrefabInstance 中的
     * @param target 要检查的组件
     * @param diffInfo 差异数据
     * @param root 根节点
     * @returns
     */
    checkToAddTargetOverride(target, diffInfo, root) {
        if (!(target instanceof cc_1.Component)) {
            return false;
        }
        const propValue = diffInfo.value;
        // @ts-ignore
        const rootPrefabInfo = root['_prefab'];
        // 设置 Component 的某个属性为空，需要判断是否清除 TargetOverrides
        if ((propValue === null || propValue === undefined) && target) {
            utils_1.prefabUtils.removeTargetOverride(rootPrefabInfo, target, diffInfo.pathKeys);
            return false;
        }
        let checkNode = null;
        if (propValue instanceof cc_1.Node) {
            checkNode = propValue;
        }
        else if (propValue instanceof cc_1.Component) {
            checkNode = propValue.node;
        }
        if (!checkNode) {
            return false;
        }
        const checkPrefabInfo = utils_1.prefabUtils.getPrefab(checkNode);
        if (!checkPrefabInfo) {
            return false;
        }
        // 向上查找 PrefabInstance 路径
        const outMostPrefabInstanceInfo = utils_1.prefabUtils.getOutMostPrefabInstanceInfo(checkNode);
        const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
        if (!outMostPrefabInstanceNode) {
            return false;
        }
        if (propValue instanceof cc_1.Node && outMostPrefabInstanceNode === propValue) {
            // 最外的 Instance 根节点，不需要通过 TargetOverrides 来重新映射了，直接存场景索引就可以找到
            utils_1.prefabUtils.removeTargetOverride(rootPrefabInfo, target, diffInfo.pathKeys);
            return false;
        }
        const targetPath = outMostPrefabInstanceInfo.targetPath;
        // @ts-ignore
        const outMostPrefabInstance = outMostPrefabInstanceNode['_prefab']?.instance;
        if (outMostPrefabInstance) {
            targetPath.splice(0, 1); // 不需要存最外层的 PrefabInstance 的 fileID
            // 只处理component
            if (propValue instanceof cc_1.Node) {
                // @ts-ignore
                const prefabInfo = propValue['_prefab'];
                if (prefabInfo && prefabInfo.fileId) {
                    targetPath.push(prefabInfo.fileId);
                }
                else {
                    console.error(`can't get fileId of prefab node: ${propValue.name}`);
                    return false;
                }
            }
            else if (propValue instanceof cc_1.Component) {
                // @ts-ignore
                const compPrefabInfo = propValue.__prefab;
                if (compPrefabInfo && compPrefabInfo.fileId) {
                    targetPath.push(compPrefabInfo.fileId);
                }
                else {
                    // 非 mounted 的 component 才需要报错
                    if (!utils_1.prefabUtils.getMountedRoot(propValue)) {
                        console.error(`can't get fileId of prefab component: ${propValue.name} in node: ${propValue.node.name}`);
                    }
                    return false;
                }
            }
            // get root prefabInfo
            // scene or root in prefabAsset
            if (!root) {
                return false;
            }
            // @ts-ignore
            if (!root['_prefab']) {
                // @ts-ignore
                root['_prefab'] = utils_1.prefabUtils.createPrefabInfo(root.uuid);
            }
            // @ts-ignore
            const rootPrefabInfo = root['_prefab'];
            const targetOverride = utils_1.prefabUtils.getTargetOverride(rootPrefabInfo, target, diffInfo.pathKeys);
            if (targetOverride) {
                utils_1.prefabUtils.fireBeforeChangeMsg(root);
                targetOverride.target = outMostPrefabInstanceNode;
                const targetInfo = new TargetInfo();
                targetInfo.localID = targetPath;
                targetOverride.targetInfo = targetInfo;
                utils_1.prefabUtils.fireChangeMsg(root);
                return true;
            }
        }
        return false;
    }
    // 对比当前节点和对应预制体原始资源中的数据的差异
    checkToAddPropertyOverrides(node, pathKeys, root) {
        // 获取节点所属预制体的相关信息
        const propertyOverrideLocation = utils_1.prefabUtils.getPropertyOverrideLocationInfo(node, pathKeys);
        if (!propertyOverrideLocation) {
            return;
        }
        const outMostPrefabInstanceNode = propertyOverrideLocation.outMostPrefabInstanceNode;
        if (!outMostPrefabInstanceNode) {
            return;
        }
        // @ts-ignore
        const outMostPrefabInfo = outMostPrefabInstanceNode['_prefab'];
        if (!outMostPrefabInfo || !outMostPrefabInfo.asset) {
            return;
        }
        const outMostPrefabInstance = outMostPrefabInfo?.instance;
        if (!outMostPrefabInstance) {
            return;
        }
        const curTarget = propertyOverrideLocation.target;
        const mountedRoot = utils_1.prefabUtils.getMountedRoot(curTarget);
        // 如果修改的是一个在当前上下文下的 mounted 节点或组件，就不需要写 overrides，因为 mounted 的节点或组件本身就会被序列化
        if (mountedRoot && mountedRoot === outMostPrefabInstanceNode) {
            return;
        }
        const localID = propertyOverrideLocation.targetPath;
        const assetRootNode = utils_1.prefabUtils.getPrefabAssetNodeInstance(outMostPrefabInfo);
        if (!assetRootNode) {
            return;
        }
        const targetInAsset = utils_1.prefabUtils.getTarget(localID, assetRootNode);
        if (!targetInAsset) {
            console.debug(`can't find item: ${curTarget.name} in prefab asset ${outMostPrefabInfo.asset._uuid}`);
            return;
        }
        const propOverrides = utils_1.prefabUtils.getPropertyOverridesOfTarget(outMostPrefabInstance, localID);
        const diffInfos = this.getDiffPropertyInfos(curTarget, targetInAsset, [], this.isInPropertyOverrides.bind(this, propOverrides)); // 利用偏函数传入预设参数
        // 清除以前用 setter 记录下的数据
        // prefabUtil.removePropertyOverride(outMostPrefabInstance, localID, propertyOverrideLocation.relativePathKeys);
        if (diffInfos && diffInfos.length > 0) {
            utils_1.prefabUtils.fireBeforeChangeMsg(propertyOverrideLocation.outMostPrefabInstanceNode);
            for (let i = 0; i < diffInfos.length; i++) {
                const info = diffInfos[i];
                if (curTarget instanceof cc_1.Component && this.checkToAddTargetOverride(curTarget, info, root)) {
                    continue;
                }
                const propOverride = utils_1.prefabUtils.getPropertyOverride(outMostPrefabInstance, localID, info.pathKeys);
                propOverride.value = info.value;
            }
            if (root) {
                // diffPropertyInfos 获取到的差异信息,有些情况会漏掉，直接比较最准确
                this.addTargetOverrideWithModifyPath(node, pathKeys, root);
            }
            utils_1.prefabUtils.fireChangeMsg(propertyOverrideLocation.outMostPrefabInstanceNode);
        }
    }
    // 是否已经在 TargetOverride 记录中
    isInTargetOverrides(source, targetOverrides, pathKeys) {
        if (!targetOverrides) {
            return false;
        }
        return utils_1.prefabUtils.isInTargetOverrides(targetOverrides, source, pathKeys);
    }
    // 是否在 PropertyOverrides 中
    isInPropertyOverrides(propertyOverrides, pathKeys) {
        return utils_1.prefabUtils.isInPropertyOverrides(pathKeys, propertyOverrides);
    }
    /**
     * 对比得到两个 ccClass 的差异数据
     * @param curTarget 对比的对象
     * @param comparedTarget 被比较的对象
     * @param propPathKeys 当前对象的属性路径数组
     * @param isModifiedFunc 用于判断属性是否被修改的方法
     * @returns
     */
    getDiffPropertyInfos(curTarget, comparedTarget, propPathKeys, isModifiedFunc) {
        if (!curTarget) {
            return null;
        }
        const curTargetCtor = curTarget.constructor;
        const comparedTargetCtor = comparedTarget.constructor;
        if (!curTargetCtor || !comparedTargetCtor || curTargetCtor !== comparedTargetCtor) {
            return null;
        }
        // @ts-ignore
        const props = curTargetCtor.__values__; // 可序列化的属性都放在这里边
        const excludeProps = getDiffExcludeProps(curTargetCtor);
        let diffPropertyInfos = [];
        props.map((key) => {
            if (excludeProps.includes(key)) {
                return;
            }
            const attr = cc_1.CCClass.attr(curTargetCtor, key);
            if (attr.serializable === false) {
                return;
            }
            const curPropValue = curTarget[key];
            const comparedPropValue = comparedTarget[key];
            const infos = this.handleDiffPropertyInfos(curPropValue, comparedPropValue, key, propPathKeys, isModifiedFunc);
            diffPropertyInfos = diffPropertyInfos.concat(infos);
        });
        return diffPropertyInfos;
    }
    handleDiffPropertyInfos(curPropValue, comparedPropValue, propName, propPathKeys, isModifiedFunc) {
        let diffPropertyInfos = [];
        const pathKeys = propPathKeys.concat(propName);
        const diffProp = {
            pathKeys,
            value: curPropValue,
        };
        if (curPropValue === null || curPropValue === undefined) {
            if (curPropValue !== comparedPropValue || isModifiedFunc(pathKeys)) {
                diffPropertyInfos.push(diffProp);
            }
        }
        else {
            if (comparedPropValue === null || comparedPropValue === undefined || isModifiedFunc(pathKeys)) {
                diffPropertyInfos.push(diffProp);
            }
            else {
                // 两个需要对比的值都非空，需要进行更详细的对比
                if (Array.isArray(curPropValue)) {
                    // 数组长度发生变化，需要记录
                    const lengthPathKeys = pathKeys.concat('length');
                    if (curPropValue.length !== comparedPropValue.length || isModifiedFunc(lengthPathKeys)) {
                        const lengthDiffProp = {
                            pathKeys: lengthPathKeys,
                            value: curPropValue.length,
                        };
                        diffPropertyInfos.push(lengthDiffProp);
                    }
                    for (let i = 0; i < curPropValue.length; i++) {
                        const infos = this.handleDiffPropertyInfos(curPropValue[i], comparedPropValue[i], '' + i, pathKeys, isModifiedFunc);
                        if (infos && infos.length > 0) {
                            diffPropertyInfos = diffPropertyInfos.concat(infos);
                        }
                    }
                }
                else if (typeof curPropValue === 'object') {
                    if (curPropValue instanceof cc_1.Node) {
                        // @ts-ignore
                        const prefabInfo = curPropValue['_prefab'];
                        // 普通节点用 uuid 比较，prefab 用 fileId 比较（可能会有相同，之后再 fix）
                        if ((prefabInfo && prefabInfo.fileId !== comparedPropValue['_prefab']?.fileId) ||
                            curPropValue.uuid !== comparedPropValue.uuid) {
                            diffPropertyInfos.push(diffProp);
                        }
                    }
                    else if (curPropValue instanceof cc_1.Component) {
                        // 普通组件组件用 uuid 比较，prefab 用 fileId 比较（可能会有相同，之后再 fix）
                        if ((curPropValue.__prefab && curPropValue.__prefab.fileId !== comparedPropValue.__prefab?.filedId) ||
                            curPropValue.uuid !== comparedPropValue.uuid) {
                            diffPropertyInfos.push(diffProp);
                        }
                    }
                    else if (curPropValue instanceof cc_1.ValueType) {
                        if (!curPropValue.equals(comparedPropValue) || isModifiedFunc(pathKeys)) {
                            diffPropertyInfos.push(diffProp);
                        }
                    }
                    else if (curPropValue instanceof cc_1.Asset) {
                        if (curPropValue._uuid !== comparedPropValue._uuid || isModifiedFunc(pathKeys)) {
                            diffPropertyInfos.push(diffProp);
                        }
                    }
                    else if (cc_1.CCClass.isCCClassOrFastDefined(curPropValue.constructor)) {
                        const infos = this.getDiffPropertyInfos(curPropValue, comparedPropValue, pathKeys, isModifiedFunc);
                        if (infos && infos.length > 0) {
                            diffPropertyInfos = diffPropertyInfos.concat(infos);
                        }
                    }
                }
                else {
                    // primitive type
                    if (curPropValue !== comparedPropValue || isModifiedFunc(pathKeys)) {
                        diffPropertyInfos.push(diffProp);
                    }
                }
            }
        }
        return diffPropertyInfos;
    }
    /**
     * 直接通过修改节点路径来判断添加 targetOverride 信息
     * @param node 修改的节点
     * @param pathKeys 属性键值路径
     * @param root
     */
    addTargetOverrideWithModifyPath(node, pathKeys, root) {
        let value = node;
        let comp = null;
        for (let index = 0; index < pathKeys.length; index++) {
            const key = pathKeys[index];
            if (!value)
                break;
            // @ts-ignore
            value = value[key];
            if (index === 1 && pathKeys[0] === '_components') {
                // 组件必然是_components[x]开头
                // @ts-ignore
                comp = value;
            }
        }
        if (value !== node && comp) {
            // 必须移除掉组件的路径，因为targetOverrideInfo是存的comp而不是node
            pathKeys.shift();
            pathKeys.shift();
            this.checkToAddTargetOverride(comp, { pathKeys: pathKeys, value: value }, root);
        }
    }
    checkToAddPrefabAssetMap(node) {
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        const prefabInstance = prefabInfo?.instance;
        if (prefabInstance && prefabInfo?.asset) {
            let nodes = this.assetToNodesMap.get(prefabInfo.asset._uuid);
            if (!nodes) {
                nodes = [];
                this.assetToNodesMap.set(prefabInfo.asset._uuid, nodes);
            }
            if (!nodes.includes(node)) {
                nodes.push(node);
            }
        }
    }
    onNodeChangedInGeneralMode(node, opts, root) {
        if (!opts) {
            return;
        }
        if (opts.type === common_1.NodeEventType.CHILD_CHANGED) {
            this.updateChildrenData(node);
            return;
        }
        else if (opts.type === common_1.NodeEventType.PARENT_CHANGED) {
            if (core_1.Service.Editor.getCurrentEditorType() === 'prefab') {
                const prefabInstance = node['_prefab']?.instance;
                if (prefabInstance) {
                    prefabInstance.prefabRootNode = root;
                }
            }
        }
        if (opts.propPath === 'children' && opts.type === common_1.NodeEventType.MOVE_ARRAY_ELEMENT) {
            // 不记录 children 的变动值到 override 中
            return;
        }
        // 修改 PrefabInstance 中节点数据，要保存在最外层的 PrefabInstance中
        if (opts.propPath) {
            const key = node.uuid + '|' + opts.propPath;
            this._timerUtil.callFunctionLimit(key, this.checkToAddOverrides.bind(this), node, opts.propPath, root);
        }
        this._timerUtil.callFunctionLimit(node.uuid, this.updateSpecialComponent.bind(this), node, opts.propPath, root);
    }
    /**
     * 判断是否是需要保留的 PropertyOverride
     * @param propOverride Prefab 实例
     * @param prefabRootFileId prefab 根节点的 FileId
     */
    isReservedPropertyOverrides(propOverride, prefabRootFileId) {
        const targetInfo = propOverride.targetInfo;
        if (targetInfo?.localID.length === 1 && targetInfo.localID[0] === prefabRootFileId) {
            const propPath = propOverride.propertyPath;
            if (propPath.length === 1 && RootReservedProperty.includes(propPath[0])) {
                return true;
            }
        }
        return false;
    }
    /**
     * 移除实例的 PropertyOverrides，保留一些一般不需要和 PrefabAsset 自动同步的覆盖
     * @param prefabInstance Prefab 实例
     * @param prefabRootFileId prefab 根节点的 FileId
     */
    removeModifiedPropertyOverrides(prefabInstance, prefabRootFileId) {
        const reservedPropertyOverrides = [];
        for (let i = 0; i < prefabInstance.propertyOverrides.length; i++) {
            const propOverride = prefabInstance.propertyOverrides[i];
            if (this.isReservedPropertyOverrides(propOverride, prefabRootFileId)) {
                reservedPropertyOverrides.push(propOverride);
            }
        }
        prefabInstance.propertyOverrides = reservedPropertyOverrides;
    }
    // 处理嵌套节点的 Override，要从场景的 instance 写到 prefab 资源中的嵌套子节点上的 instance 的 override 中
    applyMountedChildren(node) {
        const rootNode = node;
        const prefabInfo = utils_1.prefabUtils.getPrefab(rootNode);
        if (!prefabInfo || !prefabInfo.instance)
            return;
        const prefabInstance = prefabInfo.instance;
        const mountedChildrenMap = new Map();
        const mountedChildren = prefabInstance.mountedChildren;
        for (let i = 0; i < mountedChildren.length; i++) {
            const mountedChildInfo = mountedChildren[i];
            const targetInfo = mountedChildInfo.targetInfo;
            if (!targetInfo) {
                continue;
            }
            // localID 长度大于1，表示是加到了嵌套的 PrefabInstance 节点中去了
            if (targetInfo.localID.length > 1) {
                // 需要将 mounted 的信息加到嵌套的那个 PrefabInstance 中去
                const target = utils_1.prefabUtils.getTarget(targetInfo.localID, rootNode);
                // 找下一级的 PrefabInstance
                prefabInfo.instance = undefined;
                const nestedInstPrefabInstanceInfo = utils_1.prefabUtils.getOutMostPrefabInstanceInfo(target);
                prefabInfo.instance = prefabInstance;
                const nestedInstNode = nestedInstPrefabInstanceInfo.outMostPrefabInstanceNode;
                if (!nestedInstNode) {
                    continue;
                }
                // @ts-ignore
                const nestedInstPrefabInfo = nestedInstNode['_prefab'];
                if (!nestedInstPrefabInfo) {
                    continue;
                }
                const nestedInstPrefabInstance = nestedInstPrefabInfo.instance;
                if (!nestedInstPrefabInstance) {
                    continue;
                }
                const targetPath = nestedInstPrefabInstanceInfo.targetPath.slice();
                const mountedParentPath = nestedInstPrefabInstanceInfo.targetPath.slice(1);
                const targetFileId = utils_1.prefabUtils.getPrefab(target)?.fileId;
                if (!targetFileId) {
                    continue;
                }
                mountedParentPath.push(targetFileId);
                const nestedMountedChildInfo = utils_1.prefabUtils.getPrefabInstanceMountedChildren(nestedInstPrefabInstance, mountedParentPath);
                mountedChildInfo.nodes.forEach((mountedNode) => {
                    // @ts-ignore
                    const oldPrefabInfo = mountedNode['_prefab'];
                    utils_1.prefabUtils.addPrefabInfo(mountedNode, nestedInstNode, nestedInstPrefabInfo.asset);
                    utils_1.prefabUtils.setMountedRoot(mountedNode, nestedInstNode);
                    // @ts-ignore
                    const mountedNodePrefabInfo = mountedNode['_prefab'];
                    if (!mountedNodePrefabInfo) {
                        return;
                    }
                    // 找到原来的 mounted 节点，在新的 Prefab 下的 LocalID，以便还原时候根据它来查找节点
                    targetPath.push(mountedNodePrefabInfo.fileId);
                    mountedChildrenMap.set(targetPath, { prefabInfo: oldPrefabInfo });
                });
                nestedMountedChildInfo.nodes = nestedMountedChildInfo.nodes.concat(mountedChildInfo.nodes);
            }
            else {
                // 没有嵌套的的 mounted 节点会直接成为 PrefabAsset 里的节点
                mountedChildInfo.nodes.forEach((mountedNode) => {
                    // @ts-ignore
                    let mountedNodePrefabInfo = utils_1.prefabUtils.getPrefab(mountedNode);
                    utils_1.prefabUtils.setMountedRoot(mountedNode, undefined);
                    if (!mountedNodePrefabInfo) {
                        utils_1.prefabUtils.addPrefabInfo(mountedNode, node, prefabInfo.asset);
                        mountedNodePrefabInfo = utils_1.prefabUtils.getPrefab(mountedNode);
                    }
                    else {
                        // 非 instance 才要换 asset
                        if (!mountedNodePrefabInfo.instance) {
                            utils_1.prefabUtils.addPrefabInfo(mountedNode, node, prefabInfo.asset);
                        }
                    }
                    mountedChildrenMap.set([mountedNodePrefabInfo.fileId], { prefabInfo: null });
                });
            }
        }
        prefabInstance.mountedChildren = [];
        return mountedChildrenMap;
    }
    applyPropertyOverrides(node) {
        const rootNode = node;
        // @ts-ignore
        const prefabInfo = rootNode['_prefab'];
        if (!prefabInfo) {
            return;
        }
        const prefabInstance = prefabInfo.instance;
        if (!prefabInstance) {
            return;
        }
        const propertyOverrides = prefabInstance.propertyOverrides;
        const reservedPropertyOverrides = [];
        for (let i = 0; i < propertyOverrides.length; i++) {
            const propOverride = propertyOverrides[i];
            // 保留一些一般不需要和 PrefabAsset 自动同步的 override
            if (this.isReservedPropertyOverrides(propOverride, prefabInfo.fileId)) {
                reservedPropertyOverrides.push(propOverride);
                continue;
            }
            const targetInfo = propOverride.targetInfo;
            if (!targetInfo) {
                continue;
            }
            // localID 长度大于1，表示是加到了嵌套的 PrefabInstance 节点中去了
            if (targetInfo.localID.length > 1) {
                // 需要将 mounted 的信息加到嵌套的那个 PrefabInstance 中去
                const target = utils_1.prefabUtils.getTarget(targetInfo.localID, rootNode);
                if (!target) {
                    continue;
                }
                let targetNode = target;
                if (targetNode instanceof cc_1.Component) {
                    targetNode = targetNode.node;
                }
                // 找下一级的 PrefabInstance
                prefabInfo.instance = undefined;
                const nestedInstPrefabInstanceInfo = utils_1.prefabUtils.getOutMostPrefabInstanceInfo(targetNode);
                prefabInfo.instance = prefabInstance;
                const nestedInstNode = nestedInstPrefabInstanceInfo.outMostPrefabInstanceNode;
                if (!nestedInstNode) {
                    continue;
                }
                // @ts-ignore
                const nestedInstPrefabInfo = nestedInstNode['_prefab'];
                if (!nestedInstPrefabInfo) {
                    continue;
                }
                const nestedInstPrefabInstance = nestedInstPrefabInfo.instance;
                if (!nestedInstPrefabInstance) {
                    continue;
                }
                const targetPath = nestedInstPrefabInstanceInfo.targetPath.slice();
                targetPath.splice(0, 1);
                // @ts-ignore
                const targetPrefabInfo = target instanceof cc_1.Node ? target['_prefab'] : target.__prefab;
                if (!targetPrefabInfo) {
                    continue;
                }
                targetPath.push(targetPrefabInfo.fileId);
                const nestedPropOverride = utils_1.prefabUtils.getPropertyOverride(nestedInstPrefabInstance, targetPath, propOverride.propertyPath);
                nestedPropOverride.value = propOverride.value;
            }
            else {
                // 没有嵌套的的 override 数据会直接存到 PrefabAsset 的节点上
            }
        }
        prefabInstance.propertyOverrides = reservedPropertyOverrides;
    }
    // 更新脚本中预制体 child 引用的值到预制体资源
    applyTargetOverrides(node) {
        const appliedTargetOverrides = [];
        // 场景节点或 prefab 资源中的根节点
        const sceneRootNode = core_1.Service.Editor.getRootNode();
        if (!sceneRootNode) {
            return appliedTargetOverrides;
        }
        const sceneRootNodePrefabInfo = utils_1.prefabUtils.getPrefab(sceneRootNode);
        if (!sceneRootNodePrefabInfo) {
            return appliedTargetOverrides;
        }
        const prefabInfo = utils_1.prefabUtils.getPrefab(node);
        if (!prefabInfo) {
            return appliedTargetOverrides;
        }
        const prefabInstance = prefabInfo.instance;
        if (!prefabInstance) {
            return appliedTargetOverrides;
        }
        if (sceneRootNodePrefabInfo.targetOverrides) {
            for (let i = sceneRootNodePrefabInfo.targetOverrides.length - 1; i >= 0; i--) {
                const targetOverride = sceneRootNodePrefabInfo.targetOverrides[i];
                let source = targetOverride.source;
                const sourceNode = source instanceof cc_1.Component ? source.node : source;
                const sourceInfo = targetOverride.sourceInfo;
                if (sourceInfo) {
                    if (source instanceof cc_1.Node) {
                        const node = utils_1.prefabUtils.getTarget(sourceInfo.localID, source);
                        source = node ? node : source;
                    }
                }
                const targetInfo = targetOverride.targetInfo;
                if (!targetInfo) {
                    continue;
                }
                const targetInstance = targetOverride.target?.['_prefab']?.instance;
                if (!targetInstance) {
                    continue;
                }
                const t = targetOverride.target;
                const target = t ? utils_1.prefabUtils.getTarget(targetInfo.localID, t) : null;
                if (!target) {
                    // Can't find target
                    continue;
                }
                const targetNode = target instanceof cc_1.Component ? target.node : target;
                if (!sourceNode || !targetNode) {
                    continue;
                }
                // 如果引用和被引用的节点都在 prefab 中，就要把 targetOverride 信息更新掉;
                if ((0, node_utils_1.isPartOfNode)(sourceNode, node) && (0, node_utils_1.isPartOfNode)(targetNode, node)) {
                    if (!prefabInfo.targetOverrides) {
                        prefabInfo.targetOverrides = [];
                    }
                    let sourceInAsset = source;
                    const assetTargetOverride = new TargetOverrideInfo();
                    assetTargetOverride.propertyPath = targetOverride.propertyPath;
                    // 更新 source 相关数据
                    const sourceLocalID = sourceInfo?.localID;
                    if (sourceLocalID) {
                        if (targetOverride.source instanceof cc_1.Node) {
                            const sourceComp = utils_1.prefabUtils.getTarget(sourceLocalID, targetOverride.source);
                            if (sourceComp) {
                                sourceInAsset = sourceComp;
                            }
                        }
                    }
                    let targetInAsset = targetOverride.target;
                    // 更新 target 相关数据
                    const assetTargetLocalID = targetInfo.localID;
                    if (assetTargetLocalID) {
                        // 这里和 source 不同的地方是，对 target 的索引是通过 PrefabInstance 的 FileId + 节点/组件的 FileId
                        // source 的索引可以没有 source 所在节点的 PrefabInstance 的 FileId
                        if (targetOverride.target instanceof cc_1.Node) {
                            const target = utils_1.prefabUtils.getTarget(assetTargetLocalID, targetOverride.target);
                            if (target) {
                                targetInAsset = target;
                            }
                        }
                    }
                    prefabInfo.instance = undefined;
                    this.checkToAddTargetOverride(sourceInAsset, {
                        pathKeys: targetOverride.propertyPath,
                        value: targetInAsset,
                    }, node);
                    prefabInfo.instance = prefabInstance;
                    // 清理掉 targetOverride 数据
                    sceneRootNodePrefabInfo.targetOverrides.splice(i, 1);
                }
                appliedTargetOverrides.push(targetOverride);
            }
        }
        return appliedTargetOverrides;
    }
    applyRemovedComponents(node) {
        const rootNode = node;
        // @ts-ignore
        const prefabInfo = rootNode['_prefab'];
        if (!prefabInfo) {
            return;
        }
        const prefabInstance = prefabInfo.instance;
        if (!prefabInstance) {
            return;
        }
        const assetRootNode = utils_1.prefabUtils.getPrefabAssetNodeInstance(prefabInfo);
        if (!assetRootNode) {
            return null;
        }
        const removedComponents = prefabInstance.removedComponents;
        for (let i = 0; i < removedComponents.length; i++) {
            const targetInfo = removedComponents[i];
            if (!targetInfo) {
                continue;
            }
            // localID 长度大于1，表示是加到了嵌套的 PrefabInstance 节点中去了
            if (targetInfo.localID.length > 1) {
                const targetCompInAsset = utils_1.prefabUtils.getTarget(targetInfo.localID, assetRootNode);
                if (!targetCompInAsset || !targetCompInAsset.__prefab) {
                    continue;
                }
                const targetNodeInAsset = targetCompInAsset.node;
                const targetNodeInAssetPrefabInfo = utils_1.prefabUtils.getPrefab(targetNodeInAsset);
                if (!targetCompInAsset || !targetNodeInAssetPrefabInfo) {
                    continue;
                }
                // 先在 PrefabAsset 找到删除的 component 所在的节点的 localID，因为删除的 component 在当前
                // PrefabInstance 中已经不在了，无法通过 component 的 FileId 来找了，所以要通过找 node，
                // 然后再找下一层级的 PrefabInstance
                const targetNodeLocalID = targetInfo.localID.slice();
                targetNodeLocalID.pop();
                targetNodeLocalID.push(targetNodeInAssetPrefabInfo.fileId);
                // 在当前 PrefabInstance 中查找节点
                const curTargetNode = utils_1.prefabUtils.getTarget(targetNodeLocalID, rootNode);
                // 找下一级的 PrefabInstance
                prefabInfo.instance = undefined;
                const nestedInstPrefabInstanceInfo = utils_1.prefabUtils.getOutMostPrefabInstanceInfo(curTargetNode);
                prefabInfo.instance = prefabInstance;
                const nestedInstNode = nestedInstPrefabInstanceInfo.outMostPrefabInstanceNode;
                if (!nestedInstNode) {
                    continue;
                }
                const nestedInstPrefabInfo = utils_1.prefabUtils.getPrefab(nestedInstNode);
                if (!nestedInstPrefabInfo) {
                    continue;
                }
                const nestedInstPrefabInstance = nestedInstPrefabInfo.instance;
                if (!nestedInstPrefabInstance) {
                    continue;
                }
                const targetPath = nestedInstPrefabInstanceInfo.targetPath.slice();
                targetPath.splice(0, 1);
                targetPath.push(targetCompInAsset.__prefab.fileId);
                const newTargetInfo = new TargetInfo();
                newTargetInfo.localID = targetPath;
                nestedInstPrefabInstance.removedComponents.push(newTargetInfo);
            }
        }
        prefabInstance.removedComponents = [];
    }
    async waitForSceneLoaded() {
        return new Promise((r, _) => {
            core_1.Service.Editor.reload({}).then(() => {
                r(true);
            });
        });
    }
    /**
     * 将一个 PrefabInstance 的数据应用到对应的 Asset 资源上
     * @param nodeUUID uuid
     */
    async applyPrefab(nodeUUID) {
        // const command = new ApplyPrefabCommand(this.undoApplyPrefab.bind(this), this.doApplyPrefab.bind(this));
        // const undoID = cce.SceneFacadeManager.beginRecording(nodeUUID, { customCommand: command });
        const appPrefabInfo = await this.doApplyPrefab(nodeUUID);
        if (appPrefabInfo) {
            // command.applyPrefabInfo = appPrefabInfo;
            // cce.SceneFacadeManager.endRecording(undoID);
            // cce.SceneFacadeManager.snapshot());
            // cce.SceneFacadeManager.abortSnapshot();
            // 因为 apply prefab 后一定会触发 soft reload ,要等场景加载完成
            // 防止在切换到 prefab 编辑模式之后才触发 soft reload
            return true;
        }
        else {
            // cce.SceneFacadeManager.cancelRecording(undoID);
        }
        return false;
    }
    async doApplyPrefab(nodeUUID) {
        const node = nodeMgr.getNode(nodeUUID);
        if (!node)
            return null;
        const prefabInfo = utils_1.prefabUtils.getPrefab(node);
        const prefabInstance = prefabInfo?.instance;
        if (!prefabInstance || !prefabInfo?.asset)
            return null;
        const asset = prefabInfo.asset;
        // 如果是子资源，则不能应用
        if (utils_1.prefabUtils.isSubAsset(asset._uuid)) {
            console.warn('can\'t apply data to SubAsset Prefab');
            return null;
        }
        const oldNodeData = asset.data;
        const info = await rpc_1.Rpc.getInstance().request('assetManager', 'queryAssetInfo', [asset._uuid]);
        if (!info)
            return null;
        // 把非预制体内的节点，更新到预制体信息中
        const mountedChildrenInfoMap = this.applyMountedChildren(node);
        if (!mountedChildrenInfoMap)
            return null;
        // 把非预制体内的组件，更新到预制体信息中
        const mountedComponentsInfoMap = component_1.componentOperation.applyMountedComponents(node);
        if (!mountedComponentsInfoMap)
            return null;
        const propertyOverrides = prefabInstance.propertyOverrides;
        this.applyPropertyOverrides(node);
        const removedComponents = prefabInstance.removedComponents;
        this.applyRemovedComponents(node);
        const appliedTargetOverrides = this.applyTargetOverrides(node);
        const ret = utils_1.prefabUtils.generatePrefabDataFromNode(node);
        if (!ret)
            return null;
        if (ret.clearedReference) {
            this.restoreClearedReference(node, ret.clearedReference);
        }
        return new Promise((resolve) => {
            let finished = false;
            const TIMEOUT_MS = 5000;
            const done = () => {
                if (finished)
                    return;
                finished = true;
                clearTimeout(timer);
                resolve({
                    nodeUUID,
                    mountedChildrenInfoMap,
                    mountedComponentsInfoMap,
                    propertyOverrides,
                    removedComponents,
                    oldPrefabNodeData: oldNodeData,
                    targetOverrides: appliedTargetOverrides,
                });
            };
            // 监听事件
            core_1.ServiceEvents.once('editor:reload', () => {
                done();
            });
            // 超时兜底
            const timer = setTimeout(() => {
                console.warn('[doApplyPrefab] editor:reload 未触发');
                done();
            }, TIMEOUT_MS);
            // 保存资源
            rpc_1.Rpc.getInstance().request('assetManager', 'saveAsset', [
                info.source, ret.prefabData,
            ]).then(() => {
                utils_1.prefabUtils.removePrefabAssetNodeInstanceCache(prefabInfo);
            });
        });
    }
    async undoApplyPrefab(applyPrefabInfo) {
        const node = nodeMgr.getNode(applyPrefabInfo.nodeUUID);
        if (!node) {
            return;
        }
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return;
        }
        const prefabInstance = prefabInfo.instance;
        if (!prefabInstance) {
            return;
        }
        const asset = prefabInfo.asset;
        if (!asset) {
            return;
        }
        const info = await rpc_1.Rpc.getInstance().request('assetManager', 'queryAssetInfo', [asset._uuid]);
        if (!info) {
            return;
        }
        asset.data = applyPrefabInfo.oldPrefabNodeData;
        const content = EditorExtends.serialize(asset);
        prefabInstance.mountedChildren = [];
        const targetMap = utils_1.prefabUtils.getTargetMap(node);
        applyPrefabInfo.mountedChildrenInfoMap.forEach((oldNodeData, localID) => {
            const target = cc_1.Prefab._utils.getTarget(localID, targetMap);
            if (!target) {
                return;
            }
            utils_1.prefabUtils.setMountedRoot(target, node);
            // @ts-ignore
            target['_prefab'] = oldNodeData.prefabInfo;
            if (target.parent) {
                this.updateChildrenData(target.parent);
            }
        });
        applyPrefabInfo.mountedComponentsInfoMap.forEach((oldCompData, localID) => {
            const target = cc_1.Prefab._utils.getTarget(localID, targetMap);
            if (!target) {
                return;
            }
            utils_1.prefabUtils.setMountedRoot(target, node);
            target.__prefab = oldCompData.prefabInfo;
            if (target.node) {
                component_1.componentOperation.updateMountedComponents(target.node);
            }
        });
        prefabInstance.propertyOverrides = applyPrefabInfo.propertyOverrides;
        prefabInstance.removedComponents = applyPrefabInfo.removedComponents;
        // 场景节点或 prefab 资源中的根节点
        const sceneRootNode = core_1.Service.Editor.getRootNode();
        if (sceneRootNode) {
            const sceneRootNodePrefabInfo = utils_1.prefabUtils.getPrefab(sceneRootNode);
            if (sceneRootNodePrefabInfo) {
                if (!sceneRootNodePrefabInfo.targetOverrides) {
                    sceneRootNodePrefabInfo.targetOverrides = [];
                }
                // 还原根节点的targetOverride
                applyPrefabInfo.targetOverrides?.forEach((overrideInfo) => {
                    const targetOverride = new TargetOverrideInfo();
                    if (overrideInfo.sourceUUID) {
                        const node = nodeMgr.getNode(overrideInfo.sourceUUID);
                        if (node) {
                            targetOverride.source = node;
                        }
                        else {
                            const comp = compMgr.getComponent(overrideInfo.sourceUUID);
                            if (comp) {
                                targetOverride.source = comp;
                            }
                        }
                    }
                    targetOverride.sourceInfo = overrideInfo.sourceInfo;
                    if (overrideInfo.targetUUID) {
                        const node = nodeMgr.getNode(overrideInfo.targetUUID);
                        if (node) {
                            targetOverride.target = node;
                        }
                        else {
                            const comp = compMgr.getComponent(overrideInfo.targetUUID);
                            if (comp) {
                                // TODO 这里不可能从组件管理器查找，是为什么这么写
                                // @ts-ignore
                                targetOverride.target = comp;
                            }
                        }
                    }
                    targetOverride.targetInfo = overrideInfo.targetInfo;
                    targetOverride.propertyPath = overrideInfo.propertyPath;
                    sceneRootNodePrefabInfo.targetOverrides?.push(targetOverride);
                });
                cc_1.Prefab._utils.applyTargetOverrides(sceneRootNode);
            }
        }
        // 场景中使用的 Prefab 节点的 PrefabAsset 变动会重新 load 场景，所以不需要单独去变动节点了。
        await rpc_1.Rpc.getInstance().request('assetManager', 'createAsset', [{
                target: info.source,
                content: content,
                overwrite: true
            }]);
        // cce.SceneFacadeManager.abortSnapshot();
    }
    updateChildrenData(node) {
        if (!node) {
            return;
        }
        // 如果当前正在移除 MountedChildren，则不需要更新这个数据了
        if (this.isRemovingMountedChildren) {
            return;
        }
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        // 如果节点不是一个Prefab就不用往下处理了
        if (!prefabInfo) {
            return;
        }
        // 如果最外层有一个 prefabInstance，就要记录到 prefabInstance 中成为一个 mountedChildren, 还需要保证顺序
        const outMostPrefabInstanceInfo = utils_1.prefabUtils.getOutMostPrefabInstanceInfo(node);
        const outMostPrefabInstanceNode = outMostPrefabInstanceInfo.outMostPrefabInstanceNode;
        if (!outMostPrefabInstanceNode) {
            return;
        }
        const targetPath = outMostPrefabInstanceInfo.targetPath;
        // @ts-ignore
        const outMostPrefabInfo = outMostPrefabInstanceNode['_prefab'];
        const outMostPrefabInstance = outMostPrefabInfo?.instance;
        if (!outMostPrefabInstanceNode || !outMostPrefabInfo || !outMostPrefabInstance) {
            return;
        }
        const assetRootNode = utils_1.prefabUtils.getPrefabAssetNodeInstance(outMostPrefabInfo);
        if (!assetRootNode) {
            return;
        }
        targetPath.splice(0, 1); // 不需要存最外层的 PrefabInstance 的 fileID，方便 override 可以在 PrefabInstance 复制后复用
        targetPath.push(prefabInfo.fileId);
        const nodeInAsset = utils_1.prefabUtils.getTarget(targetPath, assetRootNode);
        if (!nodeInAsset) {
            return;
        }
        const childrenFileIDs = nodeInAsset.children.map((child) => {
            // @ts-ignore
            const prefabInfo = child['_prefab'];
            if (!prefabInfo) {
                return;
            }
            if (prefabInfo.instance) {
                return prefabInfo.instance.fileId;
            }
            else {
                return prefabInfo.fileId;
            }
        });
        const addedChildren = [];
        for (let i = 0; i < node.children.length; i++) {
            const childNode = node.children[i];
            const childPrefabInfo = utils_1.prefabUtils.getPrefab(childNode);
            const childPrefabInstance = childPrefabInfo?.instance;
            // 可以写入 mountedChildren 的条件：
            // 1. 是一个普通节点
            // 2. 是一个不在别的 Prefab 资源里的新增节点
            if (!childPrefabInfo) {
                addedChildren.push(childNode);
            }
            else {
                const fileID = childPrefabInstance ? childPrefabInstance.fileId : childPrefabInfo.fileId;
                if (!childrenFileIDs.includes(fileID)) {
                    // 1. mountedRoot 为空表示为新加的节点
                    // 2. mountedRoot 不为空需要查看是不是挂在这个 PrefabInstance 节点下的，因为可能是挂在里层 PrefabInstance 里,这里就不应该重复添加
                    // 3. mountedRoot 不为空，并且 mountedRoot 不是 outMostPrefabInstanceNode 需要进行同步（fix: https://github.com/cocos/3d-tasks/issues/18516）
                    const mountedRoot = utils_1.prefabUtils.getMountedRoot(childNode);
                    if (!mountedRoot || mountedRoot === outMostPrefabInstanceNode || mountedRoot !== outMostPrefabInstanceNode) {
                        addedChildren.push(childNode);
                    }
                }
            }
        }
        utils_1.prefabUtils.fireBeforeChangeMsg(outMostPrefabInstanceNode);
        if (addedChildren.length > 0) {
            const addedChildInfo = utils_1.prefabUtils.getPrefabInstanceMountedChildren(outMostPrefabInstance, targetPath);
            addedChildInfo.nodes = addedChildren;
            addedChildInfo.nodes.forEach((childNode) => {
                utils_1.prefabUtils.setMountedRoot(childNode, outMostPrefabInstanceNode);
            });
        }
        else {
            for (let i = 0; i < outMostPrefabInstance.mountedChildren.length; i++) {
                const childInfo = outMostPrefabInstance.mountedChildren[i];
                if (childInfo.isTarget(targetPath)) {
                    childInfo.nodes.forEach((child) => {
                        utils_1.prefabUtils.setMountedRoot(child, undefined);
                    });
                    outMostPrefabInstance.mountedChildren.splice(i, 1);
                    break;
                }
            }
        }
        utils_1.prefabUtils.fireChangeMsg(outMostPrefabInstanceNode);
    }
    isCircularRefPrefabInstance(checkNode, root) {
        // @ts-ignore
        const checkPrefabInfo = checkNode['_prefab'];
        if (!checkPrefabInfo) {
            return false;
        }
        const checkPrefabInstance = checkPrefabInfo.instance;
        if (!checkPrefabInstance) {
            return false;
        }
        if (checkNode === root) {
            return false;
        }
        function checkPrefabAssetEqual(nodeA, nodeB) {
            // @ts-ignore
            const prefabInfoA = nodeA['_prefab'];
            const prefabInstanceA = prefabInfoA?.instance;
            // @ts-ignore
            const prefabInfoB = nodeB['_prefab'];
            const prefabInstanceB = prefabInfoB?.instance;
            if (prefabInstanceA && prefabInstanceB && prefabInfoA?.asset?._uuid === prefabInfoB?.asset?._uuid) {
                return true;
            }
            return false;
        }
        if (checkPrefabAssetEqual(checkNode, root)) {
            return true;
        }
        let parent = checkNode.parent;
        if (!parent) {
            return false;
        }
        while (parent && parent !== root) {
            if (checkPrefabAssetEqual(checkNode, parent)) {
                return true;
            }
            parent = parent.parent;
        }
        return false;
    }
    canBeMadeToPrefabAsset(node) {
        let hasTerrain = false;
        let hasNestedPrefab = false;
        node.walk((target) => {
            if (target.getComponent(cc_1.Terrain)) {
                hasTerrain = true;
            }
            if (this.isCircularRefPrefabInstance(target, node)) {
                console.warn(`Circular reference prefab checked: [${target.name}]`);
                hasNestedPrefab = true;
            }
        });
        if (hasTerrain) {
            console.warn('Can\'t create prefabAsset from a node that contains terrain');
            return false;
        }
        if (hasNestedPrefab) {
            console.warn('Can\'t create prefabAsset from a node that contains circular reference prefab');
            return false;
        }
        return true;
    }
    /**
     * 从一个节点生成一个 PrefabAsset
     * @param nodeUUID
     * @param url
     * @param options
     */
    async createPrefabAssetFromNode(nodeUUID, url, options = { undo: true, overwrite: true }) {
        const node = nodeMgr.getNode(nodeUUID);
        if (!node) {
            return null;
        }
        const prefabInfo = utils_1.prefabUtils.getPrefab(node);
        if (prefabInfo) {
            const { outMostPrefabInstanceNode } = utils_1.prefabUtils.getOutMostPrefabInstanceInfo(node);
            // 是一个 PrefabAsset 中的子节点并且 PrefabAsset 被实例化了
            if (outMostPrefabInstanceNode !== node && node.isChildOf(outMostPrefabInstanceNode) && !utils_1.prefabUtils.getMountedRoot(node)) {
                console.warn('can\'t create prefabAsset from a prefabNode inside a prefabInstance');
                return null;
            }
            // 拖拽预制体时，需要更新所有的 propertyOverrides #17622
            const prefabInstance = prefabInfo.instance;
            if (prefabInstance) {
                this.applyPropertyOverrides(node);
            }
        }
        if (!this.canBeMadeToPrefabAsset(node)) {
            return null;
        }
        const ret = utils_1.prefabUtils.generatePrefabDataFromNode(node);
        if (!ret)
            return null;
        // 如果本身就是一个 prefab了，那就先从自动监听变动的列表删除，等后面 link 完再 softReload
        if (prefabInfo && prefabInfo.asset) {
            this.assetToNodesMap.delete(prefabInfo.asset._uuid);
        }
        const asset = await rpc_1.Rpc.getInstance().request('assetManager', 'createAsset', [{
                target: url,
                content: ret.prefabData,
                overwrite: options.overwrite,
            }]);
        let assetRootNode = null;
        if (asset) {
            let undoID;
            let command;
            const parent = node.parent;
            if (options.undo && parent) {
                // command = new CreatePrefabCommand();
                // undoID = cce.SceneFacadeManager.beginRecording(nodeUUID, { customCommand: command });
                // command.undoData = new Map();
                // command.undoData.set(parent.uuid, cce.Dump.encode.encodeNode(parent));
                // command.undoData.set(nodeUUID, cce.Dump.encode.encodeNode(node));
            }
            assetRootNode = await this.replaceNewPrefabAssetWithClearedReference(node, asset.uuid, ret.clearedReference);
            if (undoID && command && parent) {
                // command.redoData = new Map();
                // command.redoData.set(parent.uuid, cce.Dump.encode.encodeNode(parent));
                // command.redoData.set(assetRootNode.uuid, cce.Dump.encode.encodeNode(assetRootNode));
                // cce.SceneFacadeManager.endRecording(undoID);
            }
        }
        return assetRootNode;
    }
    /**
     *  应用被清理掉的引用数据
     * @param node 预制体实例节点
     * @param clearedReference 被清理掉的引用数据
     */
    restoreClearedReference(node, clearedReference) {
        const targetMap = {};
        cc_1.Prefab._utils.generateTargetMap(node, targetMap, true);
        // 如果拖拽的是普通节点，还原引用后，要更新 propertyOverrides/targetOverride 信息
        // 如果拖拽的是预制体，由于数据已经存在，所以可以不用更新
        for (const fileID in clearedReference) {
            const data = clearedReference[fileID];
            const localIDs = [data.component];
            const comp = cc_1.Prefab._utils.getTarget(localIDs, targetMap);
            if (comp) {
                // @ts-ignore 重新赋值
                comp[data.path] = data.value;
                // 更新 node 数据
                const node = comp.node;
                const index = comp.node.components.indexOf(comp);
                const opt = {
                    propPath: `__comps__.${index}.${data.path}`,
                    type: common_1.NodeEventType.SET_PROPERTY,
                };
                // 这个方法会更新 propertyOverrides/targetOverride 信息
                this.onNodeChangedInGeneralMode(node, opt, core_1.Service.Editor.getRootNode());
            }
        }
    }
    /**
     * 更新预制体资源后,替换场景中的预制体实例,并还原被清理掉的引用数据
     * @param node 待替换的节点
     * @param prefabAsset 新的预制体资源 uuid
     * @param clearedReference 被清除的对外部节点的引用数据
     */
    async replaceNewPrefabAssetWithClearedReference(node, prefabAsset, clearedReference) {
        // 移除原来的 node,加载新的预制体作为子节点
        const parent = node.parent;
        if (parent) {
            utils_1.prefabUtils.fireBeforeChangeMsg(parent);
            const index = node.getSiblingIndex();
            const prefab = await (0, util_1.promisify)(cc_1.assetManager.loadAny)(prefabAsset);
            const assetRootNode = (0, cc_1.instantiate)(prefab);
            if (!assetRootNode['_prefab'].instance) {
                assetRootNode['_prefab'].instance = utils_1.prefabUtils.createPrefabInstance();
            }
            if (node['_prefab'] && node['_prefab'].instance) {
                assetRootNode['_prefab'].instance.fileId = node['_prefab'].instance.fileId;
            }
            this.createReservedPropertyOverrides(assetRootNode);
            // 同步 PropertyOverrides
            this.syncPropertyOverrides(assetRootNode, core_1.Service.Editor.getRootNode());
            this.restoreClearedReference(assetRootNode, clearedReference);
            node.parent = null;
            parent.insertChild(assetRootNode, index);
            utils_1.prefabUtils.fireChangeMsg(parent);
            return assetRootNode;
        }
    }
    /**
     * 将一个 node 与一个 prefab 关联到一起
     * @param nodeUUID
     * @param {*} assetUuid 关联的资源
     */
    async linkNodeWithPrefabAsset(nodeUUID, assetUuid) {
        let node = null;
        if (typeof nodeUUID === 'string') {
            node = nodeMgr.getNode(nodeUUID);
        }
        else {
            node = nodeUUID;
        }
        if (!node) {
            return false;
        }
        let asset = assetUuid;
        if (typeof assetUuid === 'string') {
            // asset = cce.prefabUtil.serialize.asAsset(assetUuid);
            asset = await (0, util_1.promisify)(cc_1.assetManager.loadAny)(assetUuid);
        }
        if (!asset) {
            console.error(`asset ${assetUuid} doesn't exist`);
            return false;
        }
        const assetRootNode = asset.data;
        if (!assetRootNode || !assetRootNode['_prefab']) {
            return;
        }
        utils_1.prefabUtils.fireBeforeChangeMsg(node);
        // @ts-ignore
        let prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            prefabInfo = new PrefabInfo();
            // @ts-ignore
            node['_prefab'] = prefabInfo;
        }
        utils_1.prefabUtils.removePrefabAssetNodeInstanceCache(prefabInfo);
        if (!prefabInfo.instance) {
            const prefabInstance = utils_1.prefabUtils.createPrefabInstance();
            // @ts-ignore
            const prefabInfo = node['_prefab'];
            if (prefabInfo) {
                // TBD 当 prefabInfo 是新建的时候，root 会为空
                prefabInstance.prefabRootNode = prefabInfo.root;
            }
            // @ts-ignore
            prefabInfo.instance = prefabInstance;
        }
        else {
            utils_1.prefabUtils.removeMountedRootInfo(node);
        }
        // 当前根节点的 fileId 同步为 PrefabAsset 根节点的 fileId 后，再创建默认根节点的 PropertyOverride
        prefabInfo.fileId = assetRootNode['_prefab'].fileId;
        prefabInfo.root = node;
        const prefabInstance = prefabInfo?.instance;
        if (prefabInfo && prefabInstance) {
            this.createReservedPropertyOverrides(node);
            // 去掉身上的各种 override,以便重新加载时完全用 PrefabAsset 的数据
            prefabInstance.mountedChildren = [];
            this.removeModifiedPropertyOverrides(prefabInstance, prefabInfo.fileId);
        }
        // @ts-ignore
        prefabInfo.asset = asset;
        utils_1.prefabUtils.fireChangeMsg(node);
        // 将 PrefabAsset 中的 PrefabInfo 同步到当前要 link 的节点上
        // 这里为了 Undo 能正常工作，不使用 softReload 的方式，需要注意处理好数据的一致性
        this.syncPrefabInfo(assetRootNode, node, node);
        this.checkToAddPrefabAssetMap(node);
        return true;
    }
    /**
     * 把嵌套预制体的 PropertyOverrides 信息更新到新的预制体实例上
     * @param prefabNode 待同步的预制体节点
     * @param rootNode 带有所有预制体实例信息的根节点
     */
    syncPropertyOverrides(prefabNode, rootNode) {
        // collectInstanceOfRoot
        const roots = [];
        utils_1.prefabUtils.findOutmostPrefabInstanceNodes(rootNode, roots);
        if (roots.length > 0) {
            // collectInstanceOfPrefab
            const instanceNodes = new Map();
            prefabNode.walk((child) => {
                if (child['_prefab'] && child['_prefab'].instance) {
                    instanceNodes.set(child['_prefab'].instance.fileId, child);
                }
            });
            // sync property overrides
            for (let index = roots.length - 1; index >= 0; index--) {
                // @ts-ignore
                const prefabInfo = roots[index]['_prefab'];
                const instanceFileId = prefabInfo?.instance?.fileId;
                // @ts-ignore
                const targetFileId = prefabNode['_prefab'].instance?.fileId;
                if (instanceNodes.has(instanceFileId) && prefabInfo?.instance && prefabInfo.instance.propertyOverrides) {
                    // @ts-ignore
                    const targetPropOverrides = prefabNode['_prefab'].instance.propertyOverrides;
                    prefabInfo.instance.propertyOverrides.forEach((props) => {
                        // 部分保留属性不需要重复处理
                        if (!this.isReservedPropertyOverrides(props, prefabInfo.fileId)) {
                            targetPropOverrides.push(props);
                            // @ts-ignore
                            if (instanceFileId !== targetFileId && instanceFileId && props.targetInfo?.localID[0] !== instanceFileId) {
                                props.targetInfo?.localID.unshift(instanceFileId);
                            }
                        }
                    });
                }
            }
            // 需要更新属性
            const targetMap = {};
            cc_1.Prefab._utils.generateTargetMap(prefabNode, targetMap, true);
            // @ts-ignore
            cc_1.Prefab._utils.applyPropertyOverrides(prefabNode, prefabNode['_prefab'].instance.propertyOverrides, targetMap);
        }
    }
    // 将 PrefabAsset 中的 Prefab 信息同步到当前的节点上
    syncPrefabInfo(assetNode, dstNode, rootNode) {
        if (!assetNode || !dstNode || !rootNode) {
            return;
        }
        // @ts-ignore member access
        const srcPrefabInfo = assetNode['_prefab'];
        if (!srcPrefabInfo) {
            return;
        }
        utils_1.prefabUtils.fireBeforeChangeMsg(dstNode);
        // @ts-ignore member access
        if (!dstNode['_prefab']) {
            // @ts-ignore member access
            dstNode['_prefab'] = new PrefabInfo();
        }
        // @ts-ignore member access
        const dstPrefabInfo = dstNode['_prefab'];
        if (!dstPrefabInfo) {
            return;
        }
        // 嵌套的 prefab 子节点只需要同步一下新的 asset 和 prefabRootNode 就好了
        if (dstPrefabInfo.instance && dstNode !== rootNode) {
            dstPrefabInfo.asset = srcPrefabInfo.asset;
            dstPrefabInfo.instance.prefabRootNode = rootNode;
            utils_1.prefabUtils.fireChangeMsg(dstNode);
            return;
        }
        dstPrefabInfo.fileId = srcPrefabInfo.fileId;
        dstPrefabInfo.asset = srcPrefabInfo.asset;
        dstPrefabInfo.root = rootNode;
        if (assetNode.components.length !== dstNode.components.length) {
            console.error('Prefab Component doesn\'t match');
            return;
        }
        // copy component fileID
        for (let i = 0; i < assetNode.components.length; i++) {
            const srcComp = assetNode.components[i];
            const dstComp = dstNode.components[i];
            if (srcComp && srcComp.__prefab && dstComp) {
                if (!dstComp.__prefab) {
                    dstComp.__prefab = new CompPrefabInfo();
                }
                dstComp.__prefab.fileId = srcComp.__prefab.fileId;
            }
        }
        utils_1.prefabUtils.fireChangeMsg(dstNode);
        // 需要剔除掉私有 Node 的影响
        // 并且假设除去私有节点后，children 顺序和原来一致
        const dstChildren = [];
        dstNode.children.forEach((child) => {
            // 去掉不显示的节点
            if (child.objFlags & cc_1.CCObject.Flags.HideInHierarchy) {
                return;
            }
            dstChildren.push(child);
        });
        if (assetNode.children.length !== dstChildren.length) {
            console.error('Prefab Node doesn\'t match');
            return;
        }
        for (let i = 0; i < assetNode.children.length; i++) {
            const srcChildNode = assetNode.children[i];
            const dstChildNode = dstChildren[i];
            this.syncPrefabInfo(srcChildNode, dstChildNode, rootNode);
        }
    }
    createReservedPropertyOverrides(node) {
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        const prefabInstance = prefabInfo?.instance;
        if (!prefabInfo || !prefabInstance) {
            return;
        }
        for (let i = 0; i < RootReservedProperty.length; i++) {
            const localID = [prefabInfo.fileId];
            const propPath = [RootReservedProperty[i]];
            const propValue = node[RootReservedProperty[i]];
            const propOverride = utils_1.prefabUtils.getPropertyOverride(prefabInstance, localID, propPath);
            propOverride.value = propValue;
        }
    }
    revertPropertyOverride(propOverride, curNodeTargetMap, assetTargetMap) {
        if (!propOverride || !propOverride.targetInfo) {
            return false;
        }
        const targetInfo = propOverride.targetInfo;
        const assetTarget = cc_1.Prefab._utils.getTarget(targetInfo.localID, assetTargetMap);
        const curTarget = cc_1.Prefab._utils.getTarget(targetInfo.localID, curNodeTargetMap);
        if (!assetTarget || !curTarget) {
            // Can't find target
            return false;
        }
        let node = null;
        if (curTarget instanceof cc_1.Node) {
            node = curTarget;
        }
        else if (curTarget instanceof cc_1.Component) {
            node = curTarget.node;
        }
        if (!node) {
            return false;
        }
        let assetTargetPropOwner = assetTarget;
        let curTargetPropOwner = curTarget;
        let curTargetPropOwnerParent = curTarget; // 用于记录最后数组所在的object
        let targetPropOwnerName = '';
        const propertyPath = propOverride.propertyPath.slice();
        if (propertyPath.length > 0) {
            const targetPropName = propertyPath.pop();
            if (!targetPropName) {
                return false;
            }
            for (let i = 0; i < propertyPath.length; i++) {
                const propName = propertyPath[i];
                targetPropOwnerName = propName;
                assetTargetPropOwner = assetTargetPropOwner[propName];
                curTargetPropOwnerParent = curTargetPropOwner;
                curTargetPropOwner = curTargetPropOwner[propName];
            }
            utils_1.prefabUtils.fireBeforeChangeMsg(node);
            curTargetPropOwner[targetPropName] = assetTargetPropOwner[targetPropName];
            // 如果是改数组元素，需要重新赋值一下自己以触发 setter
            if (Array.isArray(curTargetPropOwner) && curTargetPropOwnerParent && targetPropOwnerName) {
                curTargetPropOwnerParent[targetPropOwnerName] = curTargetPropOwner;
            }
            utils_1.prefabUtils.fireChangeMsg(node);
        }
        else {
            console.warn('property path is empty');
        }
        return true;
    }
    /**
     * 还原一个 PrefabInstance 的数据为它所关联的 PrefabAsset
     * @param nodeUUID node
     */
    async revertPrefab(nodeUUID) {
        let node = null;
        if (typeof nodeUUID === 'string') {
            node = nodeMgr.getNode(nodeUUID);
        }
        else {
            node = nodeUUID;
        }
        if (!node) {
            return false;
        }
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        const prefabInstance = prefabInfo?.instance;
        if (!prefabInstance || !prefabInfo?.asset) {
            return false;
        }
        const assetRootNode = (0, cc_1.instantiate)(prefabInfo.asset);
        if (!assetRootNode) {
            return false;
        }
        // @ts-ignore
        const curNodePrefabInfo = node['_prefab'];
        // @ts-ignore
        const assetRootNodePrefabInfo = assetRootNode['_prefab'];
        if (!curNodePrefabInfo || !assetRootNodePrefabInfo) {
            return false;
        }
        const assetTargetMap = {};
        const curNodeTargetMap = {};
        cc_1.Prefab._utils.generateTargetMap(assetRootNode, assetTargetMap, true);
        cc_1.Prefab._utils.generateTargetMap(node, curNodeTargetMap, true);
        utils_1.prefabUtils.fireBeforeChangeMsg(node);
        // const command = new RevertPrefabCommand();
        // const undoID = cce.SceneFacadeManager.beginRecording(node.uuid, { customCommand: command });
        // command.undoData = new Map();
        // command.undoData.set(node.uuid, cce.Dump.encode.encodeNode(node));
        // command.redoData = new Map();
        const reservedPropertyOverrides = [];
        for (let i = 0; i < prefabInstance.propertyOverrides.length; i++) {
            const propOverride = prefabInstance.propertyOverrides[i];
            if (this.isReservedPropertyOverrides(propOverride, prefabInfo.fileId)) {
                reservedPropertyOverrides.push(propOverride);
            }
            else {
                const target = utils_1.prefabUtils.getTarget(propOverride.targetInfo?.localID ?? [], node);
                // const node2 = target instanceof Node ? target : target?.node;
                // if (node2 && !command.undoData.has(node2.uuid)) {
                //     command.undoData.set(node2.uuid, cce.Dump.encode.encodeNode(node2));
                // }
                this.revertPropertyOverride(propOverride, curNodeTargetMap, assetTargetMap);
                // if (node2 && !command.redoData.has(node2.uuid)) {
                //     command.redoData.set(node2.uuid, cce.Dump.encode.encodeNode(node2));
                // }
            }
        }
        prefabInstance.propertyOverrides = reservedPropertyOverrides;
        // 去掉额外添加的节点
        this.isRemovingMountedChildren = true; // 用于防止下面移除子节点时去更新mountedChildren里的数据
        for (let i = 0; i < prefabInstance.mountedChildren.length; i++) {
            const addedChildInfo = prefabInstance.mountedChildren[i];
            for (let j = 0; j < addedChildInfo.nodes.length; j++) {
                addedChildInfo.nodes[j].setParent(null);
            }
        }
        prefabInstance.mountedChildren = [];
        this.isRemovingMountedChildren = false;
        component_1.componentOperation.isRemovingMountedComponents = true;
        for (let i = 0; i < prefabInstance.mountedComponents.length; i++) {
            const mountedCompInfo = prefabInstance.mountedComponents[i];
            // 逆序，避免组件间有依赖关系导致报错
            const length = mountedCompInfo.components.length;
            for (let j = length - 1; j >= 0; j--) {
                const comp = mountedCompInfo.components[j];
                if (comp && comp.node) {
                    comp.node.removeComponent(comp);
                }
            }
        }
        // 需要立刻执行 removeComponent 操作，否则会延迟到下一帧
        cc.Object._deferredDestroy();
        prefabInstance.mountedComponents = [];
        component_1.componentOperation.isRemovingMountedComponents = false;
        component_1.componentOperation.isRevertingRemovedComponents = true;
        for (let i = 0; i < prefabInstance.removedComponents.length; i++) {
            const targetInfo = prefabInstance.removedComponents[i];
            const targetCompInAsset = cc_1.Prefab._utils.getTarget(targetInfo.localID, assetTargetMap);
            if (!targetCompInAsset) {
                continue;
            }
            const nodeLocalID = targetInfo.localID.slice();
            nodeLocalID.pop();
            // @ts-ignore
            nodeLocalID.push(targetCompInAsset.node['_prefab']?.fileId);
            const compNode = cc_1.Prefab._utils.getTarget(nodeLocalID, curNodeTargetMap);
            await component_1.componentOperation.cloneComponentToNode(compNode, targetCompInAsset);
        }
        prefabInstance.removedComponents = [];
        component_1.componentOperation.isRevertingRemovedComponents = false;
        // command.redoData.set(node.uuid, cce.Dump.encode.encodeNode(node));
        // if (undoID) {
        //     cce.SceneFacadeManager.endRecording(undoID);
        // }
        utils_1.prefabUtils.fireChangeMsg(node);
        // 因为现在恢复的是私有变量，没有触发 setter，所以暂时只能 softReload 来保证效果正确
        await core_1.Service.Editor.reload({});
        return true;
    }
    removePrefabInfoFromNode(node, removeNested) {
        node.children.forEach((child) => {
            // @ts-ignore
            const childPrefabInstance = child['_prefab']?.instance;
            if (childPrefabInstance) {
                // 判断嵌套的 PrefabInstance 是否需要移除
                if (removeNested) {
                    this.removePrefabInfoFromNode(child, removeNested);
                }
            }
            else {
                this.removePrefabInfoFromNode(child, removeNested);
            }
        });
        utils_1.prefabUtils.removePrefabInfo(node);
    }
    removePrefabInfoFromInstanceNode(node, removeNested) {
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return false;
        }
        const prefabInstance = prefabInfo.instance;
        // 正常情况下只能在 PrefabInstance 上使用 unWrap
        // 如果资源丢失，也可以解除关系
        if (prefabInstance || !prefabInfo.asset) {
            // 移除 mountedRoot 信息
            utils_1.prefabUtils.removeMountedRootInfo(node);
            // remove prefabInfo
            utils_1.prefabUtils.walkNode(node, (target, isChild) => {
                // skip root
                if (!isChild) {
                    return false;
                }
                // @ts-ignore
                const targetPrefabInfo = target['_prefab'];
                if (!targetPrefabInfo) {
                    return true;
                }
                const targetPrefabInstance = targetPrefabInfo.instance;
                if (targetPrefabInstance || !targetPrefabInfo.asset) {
                    if (targetPrefabInstance && targetPrefabInstance.prefabRootNode === node) {
                        // 去掉子节点中的 PrefabInstance 的 prefabRootNode 对这个节点的指向
                        targetPrefabInstance.prefabRootNode = undefined;
                        utils_1.prefabUtils.fireChangeMsg(target);
                    }
                    if (removeNested) {
                        this.removePrefabInfoFromInstanceNode(target);
                    }
                    else {
                        return true;
                    }
                }
                else {
                    utils_1.prefabUtils.removePrefabInfo(target);
                }
                return false;
            });
            utils_1.prefabUtils.removePrefabInfo(node);
            return true;
        }
        return false;
    }
    removePrefabInstanceAndChangeRoot(node, rootNode, removeNested) {
        node.children.forEach((child) => {
            // @ts-ignore
            if (child['_prefab']?.instance) {
                // 判断嵌套的 PrefabInstance 是否需要移除
                if (removeNested) {
                    this.removePrefabInstanceAndChangeRoot(child, rootNode, removeNested);
                }
            }
            else {
                this.removePrefabInstanceAndChangeRoot(child, rootNode, removeNested);
            }
        });
        // @ts-ignore member access
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return;
        }
        utils_1.prefabUtils.fireBeforeChangeMsg(node);
        // @ts-ignore member access
        const rootPrefabInfo = rootNode['_prefab'];
        if (rootPrefabInfo) {
            prefabInfo.root = rootNode;
            prefabInfo.asset = rootPrefabInfo.asset;
        }
        if (prefabInfo.instance) {
            prefabInfo.instance = undefined;
        }
        // 解除嵌套的 Prefab 实例,内部节点退化为当前 Prefab 资源里的节点
        // 需要将它们的 PrefabInfo 中的 FileId 重新设置，否则由同一个资源
        // 实例化出来的多个 Prefab 实例，解除后它们的 FileId 会冲突
        prefabInfo.fileId = node.uuid;
        node.components.forEach((comp) => {
            if (comp.__prefab) {
                comp.__prefab.fileId = comp.uuid;
            }
        });
        utils_1.prefabUtils.fireChangeMsg(node);
    }
    /**
     * 解除 PrefabInstance 对 PrefabAsset 的关联
     * @param nodeUUID 节点或节点的 UUID
     * @param removeNested 是否递归的解除子节点 PrefabInstance
     */
    unWrapPrefabInstance(nodeUUID, removeNested) {
        let node = null;
        if (typeof nodeUUID === 'string') {
            node = nodeMgr.getNode(nodeUUID);
        }
        else {
            node = nodeUUID;
        }
        if (!node) {
            return false;
        }
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return false;
        }
        // 正常情况下只能在 PrefabInstance 上使用 unWrap
        // 如果资源丢失，也可以解除关系
        if (prefabInfo.instance || !prefabInfo.asset) {
            return this.removePrefabInfoFromInstanceNode(node, removeNested);
        }
        return false;
    }
    // 在 Prefab 编辑模式下不能移除 prefabInfo，只需要移除 instance
    unWrapPrefabInstanceInPrefabMode(nodeUUID, removeNested) {
        let node = null;
        if (typeof nodeUUID === 'string') {
            node = nodeMgr.getNode(nodeUUID);
        }
        else {
            node = nodeUUID;
        }
        if (!node) {
            return false;
        }
        // @ts-ignore
        const prefabInfo = node['_prefab'];
        if (!prefabInfo) {
            return false;
        }
        let rootNode = node;
        const mountedRoot = utils_1.prefabUtils.getMountedRoot(node);
        if (mountedRoot) {
            // mounted 的 prefab 节点需要把 root 设置为当前 prefab 的根节点
            rootNode = core_1.Service.Editor.getRootNode();
        }
        else {
            // @ts-ignore private member access
            if (node.parent && node.parent['_prefab']) {
                // @ts-ignore private member access
                rootNode = node.parent['_prefab'].root;
            }
        }
        if (!rootNode) {
            return false;
        }
        // @ts-ignore
        const rootPrefabInfo = rootNode['_prefab'];
        if (!rootPrefabInfo) {
            return false;
        }
        // 正常情况下只能在 PrefabInstance 上使用 unWrap
        // 如果资源丢失，也可以解除关系
        if (prefabInfo.instance || !prefabInfo.asset) {
            // this.removePrefabInstanceAndChangeRoot(node, rootNode, removeNested);
            this.removePrefabInfoFromInstanceNode(node, removeNested);
            utils_1.prefabUtils.addPrefabInfo(node, rootNode, rootPrefabInfo.asset);
            // 解决子节点中的 PrefabInstance 的 FileId 冲突
            // 子节点中的 PrefabInstance 的 FileId 可能和当前场景的其它解除 PrefabInstance 的子节点中
            // 的 PrefabInstance 的 FileId 冲突，所以需要重新生成一个
            const instanceRoots = [];
            utils_1.prefabUtils.findOutmostPrefabInstanceNodes(node, instanceRoots);
            instanceRoots.forEach((instanceRoot) => {
                const rootPrefabInstance = instanceRoot?.['_prefab']?.instance;
                if (rootPrefabInstance) {
                    rootPrefabInstance.fileId = utils_1.prefabUtils.generateUUID();
                    utils_1.prefabUtils.fireChangeMsg(instanceRoot);
                }
            });
            return true;
        }
        return false;
    }
}
const nodeOperation = new NodeOperation();
exports.nodeOperation = nodeOperation;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibm9kZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL3NjZW5lL3NjZW5lLXByb2Nlc3Mvc2VydmljZS9wcmVmYWIvbm9kZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFBQSwyQkFnQlk7QUFDWixtQ0FBc0M7QUFDdEMsMkNBQXVFO0FBQ3ZFLCtCQUFpQztBQUNqQyxtREFBZ0U7QUFDaEUsa0NBQWlEO0FBQ2pELDRDQUFtRjtBQUNuRixtQ0FBZ0M7QUFDaEMsNkNBQXlDO0FBRXpDLE1BQU0sT0FBTyxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUM7QUFDbkMsTUFBTSxPQUFPLEdBQUcsYUFBYSxDQUFDLFNBQVMsQ0FBQztBQUd4QyxNQUFNLFVBQVUsR0FBRyxXQUFNLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQztBQUU1QyxNQUFNLG9CQUFvQixHQUFHLFdBQU0sQ0FBQyxNQUFNLENBQUMsb0JBQW9CLENBQUM7QUFHaEUsTUFBTSxjQUFjLEdBQUcsV0FBTSxDQUFDLE1BQU0sQ0FBQyxjQUFjLENBQUM7QUFFcEQsTUFBTSxVQUFVLEdBQUcsV0FBTSxDQUFDLE1BQU0sQ0FBQyxVQUFVLENBQUM7QUFFNUMsTUFBTSxrQkFBa0IsR0FBRyxXQUFNLENBQUMsTUFBTSxDQUFDLGtCQUFrQixDQUFDO0FBRTVELDZDQUE2QztBQUM3QyxNQUFNLG9CQUFvQixHQUFHLENBQUMsT0FBTyxFQUFFLE9BQU8sRUFBRSxPQUFPLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFDbkUsTUFBTSxPQUFPLEdBQUcsYUFBYSxDQUFDO0FBTzlCLG1CQUFtQjtBQUNuQixNQUFNLGtCQUFrQixHQUFnQztJQUNwRCxTQUFTLEVBQUUsQ0FBQyxXQUFXLEVBQUUsU0FBUyxFQUFFLFdBQVcsRUFBRSxhQUFhLEVBQUUsU0FBUyxFQUFFLG9CQUFlLENBQUM7SUFDM0YsY0FBYyxFQUFFLENBQUMsTUFBTSxFQUFFLFdBQVcsRUFBRSxvQkFBZSxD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QUMsS0FBSyxDQUFDLENBQUM7WUFFaEUscUNBQXFDO1lBQ3JDLGtFQUFrRTtZQUNsRSwwQ0FBMEM7WUFDMUMsTUFBTSxhQUFhLEdBQVcsRUFBRSxDQUFDO1lBQ2pDLG1CQUFXLENBQUMsOEJBQThCLENBQUMsSUFBSSxFQUFFLGFBQWEsQ0FBQyxDQUFDO1lBQ2hFLGFBQWEsQ0FBQyxPQUFPLENBQUMsQ0FBQyxZQUFZLEVBQUUsRUFBRTtnQkFDbkMsTUFBTSxrQkFBa0IsR0FBRyxZQUFZLEVBQUUsQ0FBQyxTQUFTLENBQUMsRUFBRSxRQUFRLENBQUM7Z0JBQy9ELElBQUksa0JBQWtCLEVBQUUsQ0FBQztvQkFDckIsa0JBQWtCLENBQUMsTUFBTSxHQUFHLG1CQUFXLENBQUMsWUFBWSxFQUFFLENBQUM7b0JBQ3ZELG1CQUFXLENBQUMsYUFBYSxDQUFDLFlBQVksQ0FBQyxDQUFDO2dCQUM1QyxDQUFDO1lBQ0wsQ0FBQyxDQUFDLENBQUM7WUFDSCxPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBQ0QsT0FBTyxLQUFLLENBQUM7SUFDakIsQ0FBQztDQUNKO0FBRUQsTUFBTSxhQUFhLEdBQUcsSUFBSSxhQUFhLEVBQUUsQ0FBQztBQUVqQyxzQ0FBYSIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7XG4gICAgQXNzZXQsXG4gICAgYXNzZXRNYW5hZ2VyLFxuICAgIENDQ2xhc3MsXG4gICAgQ0NPYmplY3QsXG4gICAgQ29tcG9uZW50LFxuICAgIGVkaXRvckV4dHJhc1RhZyxcbiAgICBpbnN0YW50aWF0ZSxcbiAgICBqcyxcbiAgICBOb2RlLFxuICAgIFByZWZhYixcbiAgICBTY2VuZSxcbiAgICBUZXJyYWluLFxuICAgIFZhbHVlVHlwZSxcbiAgICBXaWRnZXQsXG4gICAgaXNWYWxpZCxcbn0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgcHJlZmFiVXRpbHMgfSBmcm9tICcuL3V0aWxzJztcbmltcG9ydCB7IGNvbXBvbmVudE9wZXJhdGlvbiwgSUNvbXBvbmVudFByZWZhYkRhdGEgfSBmcm9tICcuL2NvbXBvbmVudCc7XG5pbXBvcnQgeyBwcm9taXNpZnkgfSBmcm9tICd1dGlsJztcbmltcG9ydCB7IGlzRWRpdG9yTm9kZSwgaXNQYXJ0T2ZOb2RlIH0gZnJvbSAnLi4vbm9kZS9ub2RlLXV0aWxzJztcbmltcG9ydCB7IFNlcnZpY2UsIFNlcnZpY2VFdmVudHMgfSBmcm9tICcuLi9jb3JlJztcbmltcG9ydCB7IElDaGFuZ2VOb2RlT3B0aW9ucywgSUVkaXRvckV2ZW50cywgTm9kZUV2ZW50VHlwZSB9IGZyb20gJy4uLy4uLy4uL2NvbW1vbic7XG5pbXBvcnQgeyBScGMgfSBmcm9tICcuLi8uLi9ycGMnO1xuaW1wb3J0IHsgVGltZXJVdGlsIH0gZnJvbSAnLi90aW1lci11dGlsJztcblxuY29uc3Qgbm9kZU1nciA9IEVkaXRvckV4dGVuZHMuTm9kZTtcbmNvbnN0IGNvbXBNZ3IgPSBFZGl0b3JFeHRlbmRzLkNvbXBvbmVudDtcblxudHlwZSBQcmVmYWJJbmZvID0gUHJlZmFiLl91dGlscy5QcmVmYWJJbmZvO1xuY29uc3QgUHJlZmFiSW5mbyA9IFByZWZhYi5fdXRpbHMuUHJlZmFiSW5mbztcbnR5cGUgUHJvcGVydHlPdmVycmlkZUluZm8gPSBQcmVmYWIuX3V0aWxzLlByb3BlcnR5T3ZlcnJpZGVJbmZvO1xuY29uc3QgUHJvcGVydHlPdmVycmlkZUluZm8gPSBQcmVmYWIuX3V0aWxzLlByb3BlcnR5T3ZlcnJpZGVJbmZvO1xudHlwZSBQcmVmYWJJbnN0YW5jZSA9IFByZWZhYi5fdXRpbHMuUHJlZmFiSW5zdGFuY2U7XG50eXBlIENvbXBQcmVmYWJJbmZvID0gUHJlZmFiLl91dGlscy5Db21wUHJlZmFiSW5mbztcbmNvbnN0IENvbXBQcmVmYWJJbmZvID0gUHJlZmFiLl91dGlscy5Db21wUHJlZmFiSW5mbztcbnR5cGUgVGFyZ2V0SW5mbyA9IFByZWZhYi5fdXRpbHMuVGFyZ2V0SW5mbztcbmNvbnN0IFRhcmdldEluZm8gPSBQcmVmYWIuX3V0aWxzLlRhcmdldEluZm87XG50eXBlIFRhcmdldE92ZXJyaWRlSW5mbyA9IFByZWZhYi5fdXRpbHMuVGFyZ2V0T3ZlcnJpZGVJbmZvO1xuY29uc3QgVGFyZ2V0T3ZlcnJpZGVJbmZvID0gUHJlZmFiLl91dGlscy5UYXJnZXRPdmVycmlkZUluZm87XG5cbi8vIHNjYWxlIOm7mOiupOS4jSBvdmVycmlkZe+8jOWboOS4uuaooeWei+W+gOW+gOe8qeaUvuaciemXrumimO+8jOi/meagt+mHjeWvvOWQjuWwseebtOaOpeeUn+aViOS6hlxuY29uc3QgUm9vdFJlc2VydmVkUHJvcGVydHkgPSBbJ19uYW1lJywgJ19scG9zJywgJ19scm90JywgJ19ldWxlciddO1xuY29uc3QgY29tcEtleSA9ICdfY29tcG9uZW50cyc7XG5cbmludGVyZmFjZSBJRGlmZlByb3BlcnR5SW5mbyB7XG4gICAgcGF0aEtleXM6IHN0cmluZ1tdOyAvLyDnm7jlr7nkuo7oioLngrnmiJbnu4Tku7bnmoTlsZ7mgKfmn6Xmib7ot6/lvoRcbiAgICB2YWx1ZTogYW55OyAvLyDkv67mlLnlkI7nmoTlgLxcbn1cblxuLy8g5ZyoIGRpZmYg5q+U6L6D5YmU6Zmk55qE5LiA5Lqb5bGe5oCnXG5jb25zdCBkaWZmRXhjbHVkZVByb3BNYXA6IHsgW2tleTogc3RyaW5nXTogc3RyaW5nW10gfSA9IHtcbiAgICAnY2MuTm9kZSc6IFsnX29iakZsYWdzJywgJ19wYXJlbnQnLCAnX2NoaWxkcmVuJywgJ19jb21wb25lbnRzJywgJ19wcmVmYWInLCBlZGl0b3JFeHRyYXNUYWddLFxuICAgICdjYy5Db21wb25lbnQnOiBbJ25vZGUnLCAnX29iakZsYWdzJywgZWRpdG9yRXh0cmFzVGFnXSxcbn07XG5cbmZ1bmN0aW9uIGdldERpZmZFeGNsdWRlUHJvcHMoY3RvcjogRnVuY3Rpb24pIHtcbiAgICBsZXQgcHJvcHM6IHN0cmluZ1tdID0gW107XG4gICAgT2JqZWN0LmtleXMoZGlmZkV4Y2x1ZGVQcm9wTWFwKS5mb3JFYWNoKChrZXkpID0+IHtcbiAgICAgICAgY29uc3QgY2NLbHMgPSBqcy5nZXRDbGFzc0J5TmFtZShrZXkpO1xuICAgICAgICBpZiAoY2NLbHMgJiYganMuaXNDaGlsZENsYXNzT2YoY3RvciwgY2NLbHMpKSB7XG4gICAgICAgICAgICBwcm9wcyA9IHByb3BzLmNvbmNhdChkaWZmRXhjbHVkZVByb3BNYXBba2V5XSk7XG4gICAgICAgIH1cbiAgICB9KTtcblxuICAgIHJldHVybiBwcm9wcztcbn1cblxuaW50ZXJmYWNlIElOb2RlUHJlZmFiRGF0YSB7XG4gICAgcHJlZmFiSW5mbzogUHJlZmFiSW5mbyB8IG51bGw7XG59XG5cbmludGVyZmFjZSBJQXBwbGllZFRhcmdldE92ZXJyaWRlSW5mbyB7XG4gICAgc291cmNlVVVJRD86IHN0cmluZztcbiAgICBzb3VyY2VJbmZvOiBUYXJnZXRJbmZvIHwgbnVsbDtcbiAgICBwcm9wZXJ0eVBhdGg6IHN0cmluZ1tdO1xuICAgIHRhcmdldFVVSUQ/OiBzdHJpbmc7XG4gICAgdGFyZ2V0SW5mbzogVGFyZ2V0SW5mbyB8IG51bGw7XG59XG5cbmludGVyZmFjZSBJQXBwbHlQcmVmYWJJbmZvIHtcbiAgICBub2RlVVVJRDogc3RyaW5nO1xuICAgIG1vdW50ZWRDaGlsZHJlbkluZm9NYXA6IE1hcDxzdHJpbmdbXSwgSU5vZGVQcmVmYWJEYXRhPjtcbiAgICBtb3VudGVkQ29tcG9uZW50c0luZm9NYXA6IE1hcDxzdHJpbmdbXSwgSUNvbXBvbmVudFByZWZhYkRhdGE+O1xuICAgIHByb3BlcnR5T3ZlcnJpZGVzOiBQcm9wZXJ0eU92ZXJyaWRlSW5mb1tdO1xuICAgIHJlbW92ZWRDb21wb25lbnRzOiBUYXJnZXRJbmZvW107XG4gICAgb2xkUHJlZmFiTm9kZURhdGE6IGFueTtcbiAgICB0YXJnZXRPdmVycmlkZXM6IElBcHBsaWVkVGFyZ2V0T3ZlcnJpZGVJbmZvW107XG59XG5cbi8vIGNsYXNzIEFwcGx5UHJlZmFiQ29tbWFuZCBleHRlbmRzIFNjZW5lVW5kb0NvbW1hbmQge1xuLy8gICAgIHB1YmxpYyBhcHBseVByZWZhYkluZm86IElBcHBseVByZWZhYkluZm8gfCBudWxsID0gbnVsbDtcbi8vICAgICBwcml2YXRlIF91bmRvRnVuYzogRnVuY3Rpb247XG4vLyAgICAgcHJpdmF0ZSBfcmVkb0Z1bmM6IEZ1bmN0aW9uO1xuLy8gICAgIGNvbnN0cnVjdG9yKHVuZG9GdW5jOiBGdW5jdGlvbiwgcmVkb0Z1bmM6IEZ1bmN0aW9uKSB7XG4vLyAgICAgICAgIHN1cGVyKCk7XG4vLyAgICAgICAgIHRoaXMuX3VuZG9GdW5jID0gdW5kb0Z1bmM7XG4vLyAgICAgICAgIHRoaXMuX3JlZG9GdW5jID0gcmVkb0Z1bmM7XG4vLyAgICAgfVxuLy9cbi8vICAgICBwdWJsaWMgYXN5bmMgdW5kbygpIHtcbi8vICAgICAgICAgaWYgKHRoaXMuYXBwbHlQcmVmYWJJbmZvKSB7XG4vLyAgICAgICAgICAgICBhd2FpdCB0aGlzLl91bmRvRnVuYyh0aGlzLmFwcGx5UHJlZmFiSW5mbyk7XG4vLyAgICAgICAgIH1cbi8vICAgICB9XG4vL1xuLy8gICAgIHB1YmxpYyBhc3luYyByZWRvKCkge1xuLy8gICAgICAgICBpZiAodGhpcy5hcHBseVByZWZhYkluZm8pIHtcbi8vICAgICAgICAgICAgIGF3YWl0IHRoaXMuX3JlZG9GdW5jKHRoaXMuYXBwbHlQcmVmYWJJbmZvLm5vZGVVVUlEKTtcbi8vICAgICAgICAgfVxuLy8gICAgIH1cbi8vIH1cbi8vXG4vLyAvLyDliJvlu7rpooTliLbkvZPnmoToh6rlrprkuYkgdW5kb1xuLy8gLy8g5Yib5bu65YmN55qE6IqC54K5IHV1aWQg5ZKM5Yib5bu65ZCO55qE6IqC54K5IHV1aWQg5pWw5o2u5LiN5LiA5qC3XG4vLyBjbGFzcyBDcmVhdGVQcmVmYWJDb21tYW5kIGV4dGVuZHMgU2NlbmVVbmRvQ29tbWFuZCB7XG4vLyAgICAgcHVibGljIGFzeW5jIHVuZG8oKSB7XG4vLyAgICAgICAgIGF3YWl0IHRoaXMuYXBwbHlEYXRhKHRoaXMudW5kb0RhdGEpO1xuLy8gICAgIH1cbi8vXG4vLyAgICAgcHVibGljIGFzeW5jIHJlZG8oKSB7XG4vLyAgICAgICAgIGF3YWl0IHRoaXMuYXBwbHlEYXRhKHRoaXMucmVkb0RhdGEpO1xuLy8gICAgIH1cbi8vIH1cbi8vXG4vLyBjbGFzcyBSZXZlcnRQcmVmYWJDb21tYW5kIGV4dGVuZHMgQ3JlYXRlUHJlZmFiQ29tbWFuZCB7XG4vLyAgICAgdGFnID0gJ1JldmVydFByZWZhYkNvbW1hbmQnO1xuLy8gfVxuXG5cbmNsYXNzIE5vZGVPcGVyYXRpb24ge1xuICAgIHB1YmxpYyBhc3NldFRvTm9kZXNNYXA6IE1hcDxzdHJpbmcsIE5vZGVbXT4gPSBuZXcgTWFwKCk7IC8vIOWtmOWCqCBwcmVmYWIg6LWE5rqQ5ZKM5Zy65pmv6IqC54K555qE5YWz57O76KGoXG4gICAgcHVibGljIGlzUmVtb3ZpbmdNb3VudGVkQ2hpbGRyZW4gPSBmYWxzZTtcblxuICAgIF90aW1lclV0aWwgPSBuZXcgVGltZXJVdGlsKCk7XG5cbiAgICBwdWJsaWMgb25TY2VuZU9wZW5lZCgpIHtcbiAgICAgICAgdGhpcy5hc3NldFRvTm9kZXNNYXAuY2xlYXIoKTtcbiAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLmNsZWFyQ29tcENhY2hlKCk7XG4gICAgICAgIHByZWZhYlV0aWxzLmNsZWFyQ2FjaGUoKTtcbiAgICAgICAgZm9yIChjb25zdCB1dWlkIGluIG5vZGVNZ3IuZ2V0Tm9kZXMoKSkge1xuICAgICAgICAgICAgY29uc3Qgbm9kZSA9IG5vZGVNZ3IuZ2V0Tm9kZSh1dWlkKTtcblxuICAgICAgICAgICAgLy8g5Zy65pmv6IqC54K554m55q6K5aSE55CGXG4gICAgICAgICAgICBpZiAobm9kZSBpbnN0YW5jZW9mIFNjZW5lKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAobm9kZSAmJiAhaXNFZGl0b3JOb2RlKG5vZGUpKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5jaGVja1RvQWRkUHJlZmFiQXNzZXRNYXAobm9kZSk7XG4gICAgICAgICAgICAgICAgbm9kZS5jb21wb25lbnRzLmZvckVhY2goKGNvbXApID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLmNhY2hlQ29tcChjb21wKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBvbk5vZGVSZW1vdmVkKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IG5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgY29uc3QgcHJlZmFiSW5zdGFuY2UgPSBwcmVmYWJJbmZvPy5pbnN0YW5jZTtcbiAgICAgICAgaWYgKHByZWZhYkluc3RhbmNlICYmIHByZWZhYkluZm8/LmFzc2V0KSB7XG4gICAgICAgICAgICBjb25zdCBub2RlcyA9IHRoaXMuYXNzZXRUb05vZGVzTWFwLmdldChwcmVmYWJJbmZvLmFzc2V0Ll91dWlkKTtcbiAgICAgICAgICAgIGlmIChub2Rlcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gbm9kZXMuaW5kZXhPZihub2RlKTtcbiAgICAgICAgICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgICAgICAgICAgICBub2Rlcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8vIOS/ruaUuSBQcmVmYWJJbnN0YW5jZSDkuK3oioLngrnmlbDmja7vvIzopoHkv53lrZjlnKjmnIDlpJblsYLnmoQgUHJlZmFiSW5zdGFuY2XkuK1cbiAgICBwcml2YXRlIGNoZWNrVG9BZGRPdmVycmlkZXMobm9kZTogTm9kZSwgaW5Qcm9wUGF0aDogc3RyaW5nLCByb290OiBOb2RlIHwgbnVsbCkge1xuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gcHJlZmFiVXRpbHMuZ2V0UHJlZmFiKG5vZGUpO1xuICAgICAgICBpZiAoIW5vZGUgfHwgIWlzVmFsaWQobm9kZSkgfHwgKHByZWZhYkluZm8gJiYgIWlzVmFsaWQocHJlZmFiSW5mby5hc3NldCkpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIWluUHJvcFBhdGgpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHByb3BQYXRoID0gaW5Qcm9wUGF0aC5yZXBsYWNlKC9eX19jb21wc19fLywgY29tcEtleSk7XG4gICAgICAgIGNvbnN0IHBhdGhLZXlzOiBzdHJpbmdbXSA9IChwcm9wUGF0aCB8fCAnJykuc3BsaXQoJy4nKTtcblxuICAgICAgICBsZXQgY29tcDogQ29tcG9uZW50IHwgbnVsbCA9IG51bGw7XG5cbiAgICAgICAgLy8g6Lev5b6E6YeM5pyJIF9fY29tcHNfXyDlsLHor7TmmI7mmK/nu4Tku7ZcbiAgICAgICAgaWYgKGluUHJvcFBhdGggIT09IHByb3BQYXRoICYmIHBhdGhLZXlzWzBdID09PSBjb21wS2V5KSB7XG4gICAgICAgICAgICBjb21wID0gKG5vZGVbcGF0aEtleXNbMF1dIGFzIGFueSlbcGF0aEtleXNbMV1dO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5qOA5rWL5piv5ZCm5pivIFByZWZhYkFzc2V0IOS4reeahOaZrumAmuiKgueCue+8iOmdnuW1jOWllyBQcmVmYWIg5Lit55qE6IqC54K577yJXG4gICAgICAgIGNvbnN0IGlzTm9ybWFsUHJlZmFiTm9kZSA9IHByZWZhYkluZm8gJiYgIXByZWZhYkluZm8ucm9vdD8uWydfcHJlZmFiJ10/Lmluc3RhbmNlO1xuXG4gICAgICAgIC8vIOaZrumAmuiKgueCueaIluiAhSBtb3VudGVkQ29tcG9uZW5077yM5Y+q6ZyA6KaB5Yik5pat5piv5ZCm6KaB5YqgIFRhcmdldE92ZXJyaWRl77yI5Zyo5pmu6YCa6IqC54K555qEIENvbXBvbmVudCDlvJXnlKjliLAgUHJlZmFiIOmHjOeahCBOb2RlIOaIliBDb21wb25lbnQg5pe277yJXG4gICAgICAgIGlmICghcHJlZmFiSW5mbyB8fCBpc05vcm1hbFByZWZhYk5vZGUgfHwgKGNvbXAgJiYgcHJlZmFiVXRpbHMuaXNNb3VudGVkQ29tcG9uZW50KGNvbXApKSkge1xuICAgICAgICAgICAgaWYgKHJvb3QpIHtcbiAgICAgICAgICAgICAgICAvLyDkuI3og73nlKggZ2V0RGlmZlByb3BlcnR5SW5mb3Mg5p2l5Yik5pat5byV55So77yM5Zug5Li66I635Y+W5Yiw55qEIGRpZmZlckluZm8g55qE5bGe5oCn6Lev5b6E5piv5LiO5L+u5pS555qE5YC85LiN5LiA5qC355qE77yM5q+U5aaC6Ieq5a6a5LmJ57G75Z6L5pWw57uEICMxMzYxMlxuICAgICAgICAgICAgICAgIC8vIGNvbnN0IGNvbXBhcmVkQ29tcCA9IGNvbXBvbmVudE9wZXJhdGlvbi5nZXRDYWNoZWRDb21wKGNvbXAudXVpZCk7XG4gICAgICAgICAgICAgICAgLy8gaWYgKCFjb21wYXJlZENvbXApIHtcbiAgICAgICAgICAgICAgICAvLyAgICAgY29uc29sZS5lcnJvcihgY2FuJ3QgZ2V0IGNvbXBhcmVkIGNvbXBvbmVudCBvZiAke2NvbXAubmFtZX1gKTtcbiAgICAgICAgICAgICAgICAvLyAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgLy8gY29uc3QgZGlmZkluZm9zID0gdGhpcy5nZXREaWZmUHJvcGVydHlJbmZvcyhjb21wLCBjb21wYXJlZENvbXAsIFtdLFxuICAgICAgICAgICAgICAgIC8vICAgICAgICAgIHRoaXMuaXNJblRhcmdldE92ZXJyaWRlcy5iaW5kKHRoaXMsIGNvbXAsIHJvb3QuX3ByZWZhYj8udGFyZ2V0T3ZlcnJpZGVzKSk7IC8vIOWIqeeUqOWBj+WHveaVsOS8oOWFpemihOiuvuWPguaVsFxuICAgICAgICAgICAgICAgIC8vIGlmIChkaWZmSW5mb3MgJiYgZGlmZkluZm9zLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICAvLyAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkaWZmSW5mb3MubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAvLyAgICAgICAgIGNvbnN0IGluZm8gPSBkaWZmSW5mb3NbaV07XG4gICAgICAgICAgICAgICAgLy8gICAgICAgICB0aGlzLmNoZWNrVG9BZGRUYXJnZXRPdmVycmlkZShjb21wLCBpbmZvLCByb290KTtcbiAgICAgICAgICAgICAgICAvLyAgICAgfVxuICAgICAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgICAgICB0aGlzLmFkZFRhcmdldE92ZXJyaWRlV2l0aE1vZGlmeVBhdGgobm9kZSwgcGF0aEtleXMsIHJvb3QpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIOWmguaenOaUueS6hue7hOS7tu+8jOS4lCBwYXRoIOmVv+W6puWPquaciSAy77yM5YiZ5piv6K6+572u5LqG5pW05Liq57uE5Lu2XG4gICAgICAgIGVsc2UgaWYgKGNvbXAgJiYgcGF0aEtleXMubGVuZ3RoID09PSAyKSB7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCBwcm9wczogc3RyaW5nW10gPSBjb21wLmNvbnN0cnVjdG9yLl9fcHJvcHNfXztcbiAgICAgICAgICAgIHByb3BzLmZvckVhY2goKHByb3ApID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBhdHRyID0gY2MuQ2xhc3MuYXR0cihjb21wLCBwcm9wKTtcbiAgICAgICAgICAgICAgICBpZiAoYXR0ci52aXNpYmxlICE9PSBmYWxzZSkge1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmNoZWNrVG9BZGRQcm9wZXJ0eU92ZXJyaWRlcyhub2RlLCBbLi4ucGF0aEtleXMsIHByb3BdLCByb290KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuY2hlY2tUb0FkZFByb3BlcnR5T3ZlcnJpZGVzKG5vZGUsIHBhdGhLZXlzLCByb290KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS4gOS6m+e7hOS7tu+8jOW8leaTjuWGhemDqOS8muacieaVsOaNruabtOaWsOaTjeS9nO+8jOS9huayoeaciee7n+S4gOWkhOeQhu+8jOavlOWmgiBsb2RcXHdpZGdldCDnmoTmm7TmlrBcbiAgICAgKiDpkojlr7nov5nkupvnu4Tku7bvvIzpnIDopoHlnKjoioLngrnlj5jljJbml7bvvIzmm7TmlrAgb3ZlcnJpZGUg5pWw5o2uXG4gICAgICogQHBhcmFtIG5vZGVcbiAgICAgKiBAcGFyYW0gcHJvcFBhdGhcbiAgICAgKiBAcGFyYW0gcm9vdFxuICAgICAqL1xuICAgIHB1YmxpYyB1cGRhdGVTcGVjaWFsQ29tcG9uZW50KG5vZGU6IE5vZGUsIHByb3BQYXRoOiBzdHJpbmcsIHJvb3Q6IE5vZGUgfCBTY2VuZSB8IG51bGwpIHtcbiAgICAgICAgLy8g5pyJ5Y+v6IO95a2Y5Zyo6IqC54K56KKr5Yig6Zmk5LqG77yM5L2G5piv6L+Y5Ye65Y+R5LqGIHVwZGF0ZVNwZWNpYWxDb21wb25lbnRcbiAgICAgICAgaWYgKCFub2RlLmlzVmFsaWQpIHJldHVybjtcblxuICAgICAgICBpZiAocHJvcFBhdGggPT09ICdwb3NpdGlvbicpIHtcbiAgICAgICAgICAgIC8vIOabtOaWsOS4gOS4iyB3aWRnZXRcbiAgICAgICAgICAgIGNvbnN0IHdpZGdldCA9IG5vZGUuZ2V0Q29tcG9uZW50KFdpZGdldCk7XG4gICAgICAgICAgICBpZiAod2lkZ2V0ICYmICFwcmVmYWJVdGlscy5pc01vdW50ZWRDb21wb25lbnQod2lkZ2V0KSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gbm9kZS5jb21wb25lbnRzLmluZGV4T2Yod2lkZ2V0KTtcbiAgICAgICAgICAgICAgICBjb25zdCBwcm9wczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgICAgICAgICAgICAgICAgaXNBbGlnbkxlZnQ6ICdsZWZ0JyxcbiAgICAgICAgICAgICAgICAgICAgaXNBbGlnblJpZ2h0OiAncmlnaHQnLFxuICAgICAgICAgICAgICAgICAgICBpc0FsaWduSG9yaXpvbnRhbENlbnRlcjogJ2hvcml6b250YWxDZW50ZXInLFxuICAgICAgICAgICAgICAgICAgICBpc0FsaWduVG9wOiAndG9wJyxcbiAgICAgICAgICAgICAgICAgICAgaXNBbGlnbkJvdHRvbTogJ2JvdHRvbScsXG4gICAgICAgICAgICAgICAgICAgIGlzQWJzb2x1dGVWZXJ0aWNhbENlbnRlcjogJ3ZlcnRpY2FsQ2VudGVyJyxcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIE9iamVjdC5rZXlzKHByb3BzKS5mb3JFYWNoKChrZXk6IHN0cmluZykgPT4ge1xuICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIGlmICh3aWRnZXRba2V5XSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5jaGVja1RvQWRkUHJvcGVydHlPdmVycmlkZXMobm9kZSwgWydfY29tcG9uZW50cycsIGAke2luZGV4fWAsIHByb3BzW2tleV1dLCByb290KTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHVibGljIG9uQWRkTm9kZShub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IHBhcmVudE5vZGUgPSBub2RlLnBhcmVudDtcblxuICAgICAgICBpZiAoIXBhcmVudE5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMudXBkYXRlQ2hpbGRyZW5EYXRhKHBhcmVudE5vZGUpO1xuICAgICAgICB0aGlzLmNyZWF0ZVJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMobm9kZSk7XG4gICAgfVxuXG4gICAgcHVibGljIG9uTm9kZUFkZGVkKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgdGhpcy5jaGVja1RvQWRkUHJlZmFiQXNzZXRNYXAobm9kZSk7XG5cbiAgICAgICAgaWYgKFNlcnZpY2UuRWRpdG9yLmdldEN1cnJlbnRFZGl0b3JUeXBlKCkgPT09ICdwcmVmYWInKSB7XG4gICAgICAgICAgICAvLyBwcmVmYWIg5qih5byP5LiL5re75Yqg6IqC54K577yM6ZyA6KaB6YO95YqgIFByZWZhYiDnm7jlhbPnmoTkv6Hmga9cbiAgICAgICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIobm9kZSk7XG4gICAgICAgICAgICBjb25zdCByb290Tm9kZSA9IFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCkgYXMgTm9kZTtcbiAgICAgICAgICAgIGlmICghcm9vdE5vZGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCByb290UHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihyb290Tm9kZSk7XG4gICAgICAgICAgICBpZiAoIXJvb3RQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHByZWZhYkluZm8/Lmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgLy8g5aaC5p6c5piv5bWM5aWX6aKE5Yi25L2T5re75Yqg77yM5a6D5pys6Lqr5piv5pyJIHByZWZhYlJvb3ROb2RlIOeahO+8jOS4jeimgeWOu+aUueWPmOWug1xuICAgICAgICAgICAgICAgIHByZWZhYkluZm8uaW5zdGFuY2UucHJlZmFiUm9vdE5vZGUgPSBwcmVmYWJJbmZvLmluc3RhbmNlLnByZWZhYlJvb3ROb2RlID8/IHJvb3RQcmVmYWJJbmZvLnJvb3Q7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIC8vIOmdniBQcmVmYWJJbnN0YW5jZSDoioLngrnmiY3pnIDopoHmt7vliqDmiJbmm7TmlrAgUHJlZmFiSW5mb1xuICAgICAgICAgICAgICAgIGlmICghcHJlZmFiSW5mbyB8fCAhcHJlZmFiSW5mby5yb290Py5bJ19wcmVmYWInXT8uaW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHJvb3RQcmVmYWJJbmZvLnJvb3QpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLmFkZFByZWZhYkluZm8obm9kZSwgcm9vdFByZWZhYkluZm8ucm9vdCwgcm9vdFByZWZhYkluZm8uYXNzZXQpO1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS53YXJuKCdyb290IG9mIFByZWZhYkluZm8gaXMgbnVsbCwgc2V0IHRvIHJvb3Qgbm9kZScpO1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8g5bCGIHJvb3Qg5oyH5ZCR6Ieq5bexXG4gICAgICAgICAgICAgICAgICAgICAgICByb290UHJlZmFiSW5mby5yb290ID0gcm9vdE5vZGU7XG4gICAgICAgICAgICAgICAgICAgICAgICBwcmVmYWJVdGlscy5hZGRQcmVmYWJJbmZvKG5vZGUsIHJvb3RQcmVmYWJJbmZvLnJvb3QsIHJvb3RQcmVmYWJJbmZvLmFzc2V0KTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOW9k+S4gOS4que7hOS7tumcgOimgeW8leeUqOWIsOWIq+eahCBQcmVmYWJJbnN0YW5jZSDkuK3nmoRcbiAgICAgKiBAcGFyYW0gdGFyZ2V0IOimgeajgOafpeeahOe7hOS7tlxuICAgICAqIEBwYXJhbSBkaWZmSW5mbyDlt67lvILmlbDmja5cbiAgICAgKiBAcGFyYW0gcm9vdCDmoLnoioLngrlcbiAgICAgKiBAcmV0dXJuc1xuICAgICAqL1xuICAgIHB1YmxpYyBjaGVja1RvQWRkVGFyZ2V0T3ZlcnJpZGUodGFyZ2V0OiBDb21wb25lbnQsIGRpZmZJbmZvOiBJRGlmZlByb3BlcnR5SW5mbywgcm9vdDogTm9kZSB8IG51bGwpOiBib29sZWFuIHtcbiAgICAgICAgaWYgKCEodGFyZ2V0IGluc3RhbmNlb2YgQ29tcG9uZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcHJvcFZhbHVlID0gZGlmZkluZm8udmFsdWU7XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCByb290UHJlZmFiSW5mbyA9IHJvb3RbJ19wcmVmYWInXTtcbiAgICAgICAgLy8g6K6+572uIENvbXBvbmVudCDnmoTmn5DkuKrlsZ7mgKfkuLrnqbrvvIzpnIDopoHliKTmlq3mmK/lkKbmuIXpmaQgVGFyZ2V0T3ZlcnJpZGVzXG4gICAgICAgIGlmICgocHJvcFZhbHVlID09PSBudWxsIHx8IHByb3BWYWx1ZSA9PT0gdW5kZWZpbmVkKSAmJiB0YXJnZXQpIHtcbiAgICAgICAgICAgIHByZWZhYlV0aWxzLnJlbW92ZVRhcmdldE92ZXJyaWRlKHJvb3RQcmVmYWJJbmZvLCB0YXJnZXQsIGRpZmZJbmZvLnBhdGhLZXlzKTtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBjaGVja05vZGU6IE5vZGUgfCBudWxsID0gbnVsbDtcbiAgICAgICAgaWYgKHByb3BWYWx1ZSBpbnN0YW5jZW9mIE5vZGUpIHtcbiAgICAgICAgICAgIGNoZWNrTm9kZSA9IHByb3BWYWx1ZTtcbiAgICAgICAgfSBlbHNlIGlmIChwcm9wVmFsdWUgaW5zdGFuY2VvZiBDb21wb25lbnQpIHtcbiAgICAgICAgICAgIGNoZWNrTm9kZSA9IHByb3BWYWx1ZS5ub2RlO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFjaGVja05vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGNoZWNrUHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihjaGVja05vZGUpO1xuICAgICAgICBpZiAoIWNoZWNrUHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5ZCR5LiK5p+l5om+IFByZWZhYkluc3RhbmNlIOi3r+W+hFxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvID0gcHJlZmFiVXRpbHMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhjaGVja05vZGUpO1xuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlOiBOb2RlIHwgbnVsbCA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgaWYgKCFvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocHJvcFZhbHVlIGluc3RhbmNlb2YgTm9kZSAmJiBvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlID09PSBwcm9wVmFsdWUpIHtcbiAgICAgICAgICAgIC8vIOacgOWklueahCBJbnN0YW5jZSDmoLnoioLngrnvvIzkuI3pnIDopoHpgJrov4cgVGFyZ2V0T3ZlcnJpZGVzIOadpemHjeaWsOaYoOWwhOS6hu+8jOebtOaOpeWtmOWcuuaZr+e0ouW8leWwseWPr+S7peaJvuWIsFxuICAgICAgICAgICAgcHJlZmFiVXRpbHMucmVtb3ZlVGFyZ2V0T3ZlcnJpZGUocm9vdFByZWZhYkluZm8sIHRhcmdldCwgZGlmZkluZm8ucGF0aEtleXMpO1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgdGFyZ2V0UGF0aDogc3RyaW5nW10gPSBvdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvLnRhcmdldFBhdGg7XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5zdGFuY2U6IFByZWZhYi5fdXRpbHMuUHJlZmFiSW5zdGFuY2UgfCB1bmRlZmluZWQgPSBvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlWydfcHJlZmFiJ10/Lmluc3RhbmNlO1xuXG4gICAgICAgIGlmIChvdXRNb3N0UHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHRhcmdldFBhdGguc3BsaWNlKDAsIDEpOyAvLyDkuI3pnIDopoHlrZjmnIDlpJblsYLnmoQgUHJlZmFiSW5zdGFuY2Ug55qEIGZpbGVJRFxuICAgICAgICAgICAgLy8g5Y+q5aSE55CGY29tcG9uZW50XG4gICAgICAgICAgICBpZiAocHJvcFZhbHVlIGluc3RhbmNlb2YgTm9kZSkge1xuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gcHJvcFZhbHVlWydfcHJlZmFiJ107XG4gICAgICAgICAgICAgICAgaWYgKHByZWZhYkluZm8gJiYgcHJlZmFiSW5mby5maWxlSWQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0UGF0aC5wdXNoKHByZWZhYkluZm8uZmlsZUlkKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBjYW4ndCBnZXQgZmlsZUlkIG9mIHByZWZhYiBub2RlOiAke3Byb3BWYWx1ZS5uYW1lfWApO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmIChwcm9wVmFsdWUgaW5zdGFuY2VvZiBDb21wb25lbnQpIHtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29uc3QgY29tcFByZWZhYkluZm8gPSBwcm9wVmFsdWUuX19wcmVmYWI7XG4gICAgICAgICAgICAgICAgaWYgKGNvbXBQcmVmYWJJbmZvICYmIGNvbXBQcmVmYWJJbmZvLmZpbGVJZCkge1xuICAgICAgICAgICAgICAgICAgICB0YXJnZXRQYXRoLnB1c2goY29tcFByZWZhYkluZm8uZmlsZUlkKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAvLyDpnZ4gbW91bnRlZCDnmoQgY29tcG9uZW50IOaJjemcgOimgeaKpemUmVxuICAgICAgICAgICAgICAgICAgICBpZiAoIXByZWZhYlV0aWxzLmdldE1vdW50ZWRSb290KHByb3BWYWx1ZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYGNhbid0IGdldCBmaWxlSWQgb2YgcHJlZmFiIGNvbXBvbmVudDogJHtwcm9wVmFsdWUubmFtZX0gaW4gbm9kZTogJHtwcm9wVmFsdWUubm9kZS5uYW1lfWApO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIGdldCByb290IHByZWZhYkluZm9cbiAgICAgICAgICAgIC8vIHNjZW5lIG9yIHJvb3QgaW4gcHJlZmFiQXNzZXRcbiAgICAgICAgICAgIGlmICghcm9vdCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgaWYgKCFyb290WydfcHJlZmFiJ10pIHtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgcm9vdFsnX3ByZWZhYiddID0gcHJlZmFiVXRpbHMuY3JlYXRlUHJlZmFiSW5mbyhyb290LnV1aWQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCByb290UHJlZmFiSW5mbyA9IHJvb3RbJ19wcmVmYWInXSE7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRPdmVycmlkZSA9IHByZWZhYlV0aWxzLmdldFRhcmdldE92ZXJyaWRlKHJvb3RQcmVmYWJJbmZvLCB0YXJnZXQsIGRpZmZJbmZvLnBhdGhLZXlzKTtcbiAgICAgICAgICAgIGlmICh0YXJnZXRPdmVycmlkZSkge1xuICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLmZpcmVCZWZvcmVDaGFuZ2VNc2cocm9vdCk7XG4gICAgICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUudGFyZ2V0ID0gb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXRJbmZvID0gbmV3IFRhcmdldEluZm8oKTtcbiAgICAgICAgICAgICAgICB0YXJnZXRJbmZvLmxvY2FsSUQgPSB0YXJnZXRQYXRoO1xuICAgICAgICAgICAgICAgIHRhcmdldE92ZXJyaWRlLnRhcmdldEluZm8gPSB0YXJnZXRJbmZvO1xuICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLmZpcmVDaGFuZ2VNc2cocm9vdCk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8g5a+55q+U5b2T5YmN6IqC54K55ZKM5a+55bqU6aKE5Yi25L2T5Y6f5aeL6LWE5rqQ5Lit55qE5pWw5o2u55qE5beu5byCXG4gICAgcHJpdmF0ZSBjaGVja1RvQWRkUHJvcGVydHlPdmVycmlkZXMobm9kZTogTm9kZSwgcGF0aEtleXM6IHN0cmluZ1tdLCByb290OiBOb2RlIHwgbnVsbCkge1xuICAgICAgICAvLyDojrflj5boioLngrnmiYDlsZ7pooTliLbkvZPnmoTnm7jlhbPkv6Hmga9cbiAgICAgICAgY29uc3QgcHJvcGVydHlPdmVycmlkZUxvY2F0aW9uID0gcHJlZmFiVXRpbHMuZ2V0UHJvcGVydHlPdmVycmlkZUxvY2F0aW9uSW5mbyhub2RlLCBwYXRoS2V5cyk7XG5cbiAgICAgICAgaWYgKCFwcm9wZXJ0eU92ZXJyaWRlTG9jYXRpb24pIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUgPSBwcm9wZXJ0eU92ZXJyaWRlTG9jYXRpb24ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgaWYgKCFvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5mbyA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKCFvdXRNb3N0UHJlZmFiSW5mbyB8fCAhb3V0TW9zdFByZWZhYkluZm8uYXNzZXQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG91dE1vc3RQcmVmYWJJbnN0YW5jZSA9IG91dE1vc3RQcmVmYWJJbmZvPy5pbnN0YW5jZTtcbiAgICAgICAgaWYgKCFvdXRNb3N0UHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGN1clRhcmdldCA9IHByb3BlcnR5T3ZlcnJpZGVMb2NhdGlvbi50YXJnZXQ7XG5cbiAgICAgICAgY29uc3QgbW91bnRlZFJvb3QgPSBwcmVmYWJVdGlscy5nZXRNb3VudGVkUm9vdChjdXJUYXJnZXQpO1xuICAgICAgICAvLyDlpoLmnpzkv67mlLnnmoTmmK/kuIDkuKrlnKjlvZPliY3kuIrkuIvmlofkuIvnmoQgbW91bnRlZCDoioLngrnmiJbnu4Tku7bvvIzlsLHkuI3pnIDopoHlhpkgb3ZlcnJpZGVz77yM5Zug5Li6IG1vdW50ZWQg55qE6IqC54K55oiW57uE5Lu25pys6Lqr5bCx5Lya6KKr5bqP5YiX5YyWXG4gICAgICAgIGlmIChtb3VudGVkUm9vdCAmJiBtb3VudGVkUm9vdCA9PT0gb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgbG9jYWxJRCA9IHByb3BlcnR5T3ZlcnJpZGVMb2NhdGlvbi50YXJnZXRQYXRoO1xuICAgICAgICBjb25zdCBhc3NldFJvb3ROb2RlOiBOb2RlIHwgdW5kZWZpbmVkID0gcHJlZmFiVXRpbHMuZ2V0UHJlZmFiQXNzZXROb2RlSW5zdGFuY2Uob3V0TW9zdFByZWZhYkluZm8pO1xuICAgICAgICBpZiAoIWFzc2V0Um9vdE5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHRhcmdldEluQXNzZXQgPSBwcmVmYWJVdGlscy5nZXRUYXJnZXQobG9jYWxJRCwgYXNzZXRSb290Tm9kZSk7XG5cbiAgICAgICAgaWYgKCF0YXJnZXRJbkFzc2V0KSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBjYW4ndCBmaW5kIGl0ZW06ICR7Y3VyVGFyZ2V0Lm5hbWV9IGluIHByZWZhYiBhc3NldCAke291dE1vc3RQcmVmYWJJbmZvLmFzc2V0Ll91dWlkfWApO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlcyA9IHByZWZhYlV0aWxzLmdldFByb3BlcnR5T3ZlcnJpZGVzT2ZUYXJnZXQob3V0TW9zdFByZWZhYkluc3RhbmNlLCBsb2NhbElEKTtcbiAgICAgICAgY29uc3QgZGlmZkluZm9zID0gdGhpcy5nZXREaWZmUHJvcGVydHlJbmZvcyhjdXJUYXJnZXQsIHRhcmdldEluQXNzZXQsIFtdLCB0aGlzLmlzSW5Qcm9wZXJ0eU92ZXJyaWRlcy5iaW5kKHRoaXMsIHByb3BPdmVycmlkZXMpKTsgLy8g5Yip55So5YGP5Ye95pWw5Lyg5YWl6aKE6K6+5Y+C5pWwXG5cbiAgICAgICAgLy8g5riF6Zmk5Lul5YmN55SoIHNldHRlciDorrDlvZXkuIvnmoTmlbDmja5cbiAgICAgICAgLy8gcHJlZmFiVXRpbC5yZW1vdmVQcm9wZXJ0eU92ZXJyaWRlKG91dE1vc3RQcmVmYWJJbnN0YW5jZSwgbG9jYWxJRCwgcHJvcGVydHlPdmVycmlkZUxvY2F0aW9uLnJlbGF0aXZlUGF0aEtleXMpO1xuICAgICAgICBpZiAoZGlmZkluZm9zICYmIGRpZmZJbmZvcy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBwcmVmYWJVdGlscy5maXJlQmVmb3JlQ2hhbmdlTXNnKHByb3BlcnR5T3ZlcnJpZGVMb2NhdGlvbi5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKTtcblxuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkaWZmSW5mb3MubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmZvID0gZGlmZkluZm9zW2ldO1xuXG4gICAgICAgICAgICAgICAgaWYgKGN1clRhcmdldCBpbnN0YW5jZW9mIENvbXBvbmVudCAmJiB0aGlzLmNoZWNrVG9BZGRUYXJnZXRPdmVycmlkZShjdXJUYXJnZXQsIGluZm8sIHJvb3QpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBwcm9wT3ZlcnJpZGUgPSBwcmVmYWJVdGlscy5nZXRQcm9wZXJ0eU92ZXJyaWRlKG91dE1vc3RQcmVmYWJJbnN0YW5jZSwgbG9jYWxJRCwgaW5mby5wYXRoS2V5cyk7XG4gICAgICAgICAgICAgICAgcHJvcE92ZXJyaWRlLnZhbHVlID0gaW5mby52YWx1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChyb290KSB7XG4gICAgICAgICAgICAgICAgLy8gZGlmZlByb3BlcnR5SW5mb3Mg6I635Y+W5Yiw55qE5beu5byC5L+h5oGvLOacieS6m+aDheWGteS8mua8j+aOie+8jOebtOaOpeavlOi+g+acgOWHhuehrlxuICAgICAgICAgICAgICAgIHRoaXMuYWRkVGFyZ2V0T3ZlcnJpZGVXaXRoTW9kaWZ5UGF0aChub2RlLCBwYXRoS2V5cywgcm9vdCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwcmVmYWJVdGlscy5maXJlQ2hhbmdlTXNnKHByb3BlcnR5T3ZlcnJpZGVMb2NhdGlvbi5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8vIOaYr+WQpuW3sue7j+WcqCBUYXJnZXRPdmVycmlkZSDorrDlvZXkuK1cbiAgICBwcml2YXRlIGlzSW5UYXJnZXRPdmVycmlkZXMoc291cmNlOiBDb21wb25lbnQsIHRhcmdldE92ZXJyaWRlczogVGFyZ2V0T3ZlcnJpZGVJbmZvW10gfCBudWxsLCBwYXRoS2V5czogc3RyaW5nW10pIHtcbiAgICAgICAgaWYgKCF0YXJnZXRPdmVycmlkZXMpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcHJlZmFiVXRpbHMuaXNJblRhcmdldE92ZXJyaWRlcyh0YXJnZXRPdmVycmlkZXMsIHNvdXJjZSwgcGF0aEtleXMpO1xuICAgIH1cblxuICAgIC8vIOaYr+WQpuWcqCBQcm9wZXJ0eU92ZXJyaWRlcyDkuK1cbiAgICBwcml2YXRlIGlzSW5Qcm9wZXJ0eU92ZXJyaWRlcyhwcm9wZXJ0eU92ZXJyaWRlczogUHJvcGVydHlPdmVycmlkZUluZm9bXSwgcGF0aEtleXM6IHN0cmluZ1tdKSB7XG4gICAgICAgIHJldHVybiBwcmVmYWJVdGlscy5pc0luUHJvcGVydHlPdmVycmlkZXMocGF0aEtleXMsIHByb3BlcnR5T3ZlcnJpZGVzKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDlr7nmr5TlvpfliLDkuKTkuKogY2NDbGFzcyDnmoTlt67lvILmlbDmja5cbiAgICAgKiBAcGFyYW0gY3VyVGFyZ2V0IOWvueavlOeahOWvueixoVxuICAgICAqIEBwYXJhbSBjb21wYXJlZFRhcmdldCDooqvmr5TovoPnmoTlr7nosaFcbiAgICAgKiBAcGFyYW0gcHJvcFBhdGhLZXlzIOW9k+WJjeWvueixoeeahOWxnuaAp+i3r+W+hOaVsOe7hFxuICAgICAqIEBwYXJhbSBpc01vZGlmaWVkRnVuYyDnlKjkuo7liKTmlq3lsZ7mgKfmmK/lkKbooqvkv67mlLnnmoTmlrnms5VcbiAgICAgKiBAcmV0dXJuc1xuICAgICAqL1xuICAgIHByaXZhdGUgZ2V0RGlmZlByb3BlcnR5SW5mb3MoXG4gICAgICAgIGN1clRhcmdldDogYW55LFxuICAgICAgICBjb21wYXJlZFRhcmdldDogYW55LFxuICAgICAgICBwcm9wUGF0aEtleXM6IHN0cmluZ1tdLFxuICAgICAgICBpc01vZGlmaWVkRnVuYzogRnVuY3Rpb24sXG4gICAgKTogbnVsbCB8IElEaWZmUHJvcGVydHlJbmZvW10ge1xuICAgICAgICBpZiAoIWN1clRhcmdldCkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBjdXJUYXJnZXRDdG9yID0gY3VyVGFyZ2V0LmNvbnN0cnVjdG9yO1xuICAgICAgICBjb25zdCBjb21wYXJlZFRhcmdldEN0b3IgPSBjb21wYXJlZFRhcmdldC5jb25zdHJ1Y3RvcjtcblxuICAgICAgICBpZiAoIWN1clRhcmdldEN0b3IgfHwgIWNvbXBhcmVkVGFyZ2V0Q3RvciB8fCBjdXJUYXJnZXRDdG9yICE9PSBjb21wYXJlZFRhcmdldEN0b3IpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwcm9wcyA9IGN1clRhcmdldEN0b3IuX192YWx1ZXNfXzsgLy8g5Y+v5bqP5YiX5YyW55qE5bGe5oCn6YO95pS+5Zyo6L+Z6YeM6L65XG4gICAgICAgIGNvbnN0IGV4Y2x1ZGVQcm9wcyA9IGdldERpZmZFeGNsdWRlUHJvcHMoY3VyVGFyZ2V0Q3Rvcik7XG5cbiAgICAgICAgbGV0IGRpZmZQcm9wZXJ0eUluZm9zOiBJRGlmZlByb3BlcnR5SW5mb1tdID0gW107XG4gICAgICAgIHByb3BzLm1hcCgoa2V5OiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgIGlmIChleGNsdWRlUHJvcHMuaW5jbHVkZXMoa2V5KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgYXR0ciA9IENDQ2xhc3MuYXR0cihjdXJUYXJnZXRDdG9yLCBrZXkpO1xuICAgICAgICAgICAgaWYgKGF0dHIuc2VyaWFsaXphYmxlID09PSBmYWxzZSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgY3VyUHJvcFZhbHVlID0gY3VyVGFyZ2V0W2tleV07XG4gICAgICAgICAgICBjb25zdCBjb21wYXJlZFByb3BWYWx1ZSA9IGNvbXBhcmVkVGFyZ2V0W2tleV07XG5cbiAgICAgICAgICAgIGNvbnN0IGluZm9zID0gdGhpcy5oYW5kbGVEaWZmUHJvcGVydHlJbmZvcyhjdXJQcm9wVmFsdWUsIGNvbXBhcmVkUHJvcFZhbHVlLCBrZXksIHByb3BQYXRoS2V5cywgaXNNb2RpZmllZEZ1bmMpO1xuICAgICAgICAgICAgZGlmZlByb3BlcnR5SW5mb3MgPSBkaWZmUHJvcGVydHlJbmZvcy5jb25jYXQoaW5mb3MpO1xuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gZGlmZlByb3BlcnR5SW5mb3M7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBoYW5kbGVEaWZmUHJvcGVydHlJbmZvcyhcbiAgICAgICAgY3VyUHJvcFZhbHVlOiBhbnksXG4gICAgICAgIGNvbXBhcmVkUHJvcFZhbHVlOiBhbnksXG4gICAgICAgIHByb3BOYW1lOiBzdHJpbmcsXG4gICAgICAgIHByb3BQYXRoS2V5czogc3RyaW5nW10sXG4gICAgICAgIGlzTW9kaWZpZWRGdW5jOiBGdW5jdGlvbixcbiAgICApIHtcbiAgICAgICAgbGV0IGRpZmZQcm9wZXJ0eUluZm9zOiBJRGlmZlByb3BlcnR5SW5mb1tdID0gW107XG5cbiAgICAgICAgY29uc3QgcGF0aEtleXMgPSBwcm9wUGF0aEtleXMuY29uY2F0KHByb3BOYW1lKTtcbiAgICAgICAgY29uc3QgZGlmZlByb3A6IElEaWZmUHJvcGVydHlJbmZvID0ge1xuICAgICAgICAgICAgcGF0aEtleXMsXG4gICAgICAgICAgICB2YWx1ZTogY3VyUHJvcFZhbHVlLFxuICAgICAgICB9O1xuICAgICAgICBpZiAoY3VyUHJvcFZhbHVlID09PSBudWxsIHx8IGN1clByb3BWYWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBpZiAoY3VyUHJvcFZhbHVlICE9PSBjb21wYXJlZFByb3BWYWx1ZSB8fCBpc01vZGlmaWVkRnVuYyhwYXRoS2V5cykpIHtcbiAgICAgICAgICAgICAgICBkaWZmUHJvcGVydHlJbmZvcy5wdXNoKGRpZmZQcm9wKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlmIChjb21wYXJlZFByb3BWYWx1ZSA9PT0gbnVsbCB8fCBjb21wYXJlZFByb3BWYWx1ZSA9PT0gdW5kZWZpbmVkIHx8IGlzTW9kaWZpZWRGdW5jKHBhdGhLZXlzKSkge1xuICAgICAgICAgICAgICAgIGRpZmZQcm9wZXJ0eUluZm9zLnB1c2goZGlmZlByb3ApO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAvLyDkuKTkuKrpnIDopoHlr7nmr5TnmoTlgLzpg73pnZ7nqbrvvIzpnIDopoHov5vooYzmm7Tor6bnu4bnmoTlr7nmr5RcbiAgICAgICAgICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShjdXJQcm9wVmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIOaVsOe7hOmVv+W6puWPkeeUn+WPmOWMlu+8jOmcgOimgeiusOW9lVxuICAgICAgICAgICAgICAgICAgICBjb25zdCBsZW5ndGhQYXRoS2V5cyA9IHBhdGhLZXlzLmNvbmNhdCgnbGVuZ3RoJyk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChjdXJQcm9wVmFsdWUubGVuZ3RoICE9PSBjb21wYXJlZFByb3BWYWx1ZS5sZW5ndGggfHwgaXNNb2RpZmllZEZ1bmMobGVuZ3RoUGF0aEtleXMpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBsZW5ndGhEaWZmUHJvcDogSURpZmZQcm9wZXJ0eUluZm8gPSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcGF0aEtleXM6IGxlbmd0aFBhdGhLZXlzLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHZhbHVlOiBjdXJQcm9wVmFsdWUubGVuZ3RoLFxuICAgICAgICAgICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGRpZmZQcm9wZXJ0eUluZm9zLnB1c2gobGVuZ3RoRGlmZlByb3ApO1xuICAgICAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjdXJQcm9wVmFsdWUubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGluZm9zID0gdGhpcy5oYW5kbGVEaWZmUHJvcGVydHlJbmZvcyhjdXJQcm9wVmFsdWVbaV0sIGNvbXBhcmVkUHJvcFZhbHVlW2ldLCAnJyArIGksIHBhdGhLZXlzLCBpc01vZGlmaWVkRnVuYyk7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoaW5mb3MgJiYgaW5mb3MubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGRpZmZQcm9wZXJ0eUluZm9zID0gZGlmZlByb3BlcnR5SW5mb3MuY29uY2F0KGluZm9zKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAodHlwZW9mIGN1clByb3BWYWx1ZSA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGN1clByb3BWYWx1ZSBpbnN0YW5jZW9mIE5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBjdXJQcm9wVmFsdWVbJ19wcmVmYWInXTtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOaZrumAmuiKgueCueeUqCB1dWlkIOavlOi+g++8jHByZWZhYiDnlKggZmlsZUlkIOavlOi+g++8iOWPr+iDveS8muacieebuOWQjO+8jOS5i+WQjuWGjSBmaXjvvIlcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAocHJlZmFiSW5mbyAmJiBwcmVmYWJJbmZvLmZpbGVJZCAhPT0gY29tcGFyZWRQcm9wVmFsdWVbJ19wcmVmYWInXT8uZmlsZUlkKSB8fFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGN1clByb3BWYWx1ZS51dWlkICE9PSBjb21wYXJlZFByb3BWYWx1ZS51dWlkXG4gICAgICAgICAgICAgICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBkaWZmUHJvcGVydHlJbmZvcy5wdXNoKGRpZmZQcm9wKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmIChjdXJQcm9wVmFsdWUgaW5zdGFuY2VvZiBDb21wb25lbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOaZrumAmue7hOS7tue7hOS7tueUqCB1dWlkIOavlOi+g++8jHByZWZhYiDnlKggZmlsZUlkIOavlOi+g++8iOWPr+iDveS8muacieebuOWQjO+8jOS5i+WQjuWGjSBmaXjvvIlcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAoY3VyUHJvcFZhbHVlLl9fcHJlZmFiICYmIGN1clByb3BWYWx1ZS5fX3ByZWZhYi5maWxlSWQgIT09IGNvbXBhcmVkUHJvcFZhbHVlLl9fcHJlZmFiPy5maWxlZElkKSB8fFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGN1clByb3BWYWx1ZS51dWlkICE9PSBjb21wYXJlZFByb3BWYWx1ZS51dWlkXG4gICAgICAgICAgICAgICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBkaWZmUHJvcGVydHlJbmZvcy5wdXNoKGRpZmZQcm9wKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmIChjdXJQcm9wVmFsdWUgaW5zdGFuY2VvZiBWYWx1ZVR5cGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmICghY3VyUHJvcFZhbHVlLmVxdWFscyhjb21wYXJlZFByb3BWYWx1ZSkgfHwgaXNNb2RpZmllZEZ1bmMocGF0aEtleXMpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZGlmZlByb3BlcnR5SW5mb3MucHVzaChkaWZmUHJvcCk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAoY3VyUHJvcFZhbHVlIGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjdXJQcm9wVmFsdWUuX3V1aWQgIT09IGNvbXBhcmVkUHJvcFZhbHVlLl91dWlkIHx8IGlzTW9kaWZpZWRGdW5jKHBhdGhLZXlzKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGRpZmZQcm9wZXJ0eUluZm9zLnB1c2goZGlmZlByb3ApO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9IGVsc2UgaWYgKENDQ2xhc3MuaXNDQ0NsYXNzT3JGYXN0RGVmaW5lZChjdXJQcm9wVmFsdWUuY29uc3RydWN0b3IpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBpbmZvcyA9IHRoaXMuZ2V0RGlmZlByb3BlcnR5SW5mb3MoY3VyUHJvcFZhbHVlLCBjb21wYXJlZFByb3BWYWx1ZSwgcGF0aEtleXMsIGlzTW9kaWZpZWRGdW5jKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChpbmZvcyAmJiBpbmZvcy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZGlmZlByb3BlcnR5SW5mb3MgPSBkaWZmUHJvcGVydHlJbmZvcy5jb25jYXQoaW5mb3MpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gcHJpbWl0aXZlIHR5cGVcbiAgICAgICAgICAgICAgICAgICAgaWYgKGN1clByb3BWYWx1ZSAhPT0gY29tcGFyZWRQcm9wVmFsdWUgfHwgaXNNb2RpZmllZEZ1bmMocGF0aEtleXMpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBkaWZmUHJvcGVydHlJbmZvcy5wdXNoKGRpZmZQcm9wKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBkaWZmUHJvcGVydHlJbmZvcztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnm7TmjqXpgJrov4fkv67mlLnoioLngrnot6/lvoTmnaXliKTmlq3mt7vliqAgdGFyZ2V0T3ZlcnJpZGUg5L+h5oGvXG4gICAgICogQHBhcmFtIG5vZGUg5L+u5pS555qE6IqC54K5XG4gICAgICogQHBhcmFtIHBhdGhLZXlzIOWxnuaAp+mUruWAvOi3r+W+hFxuICAgICAqIEBwYXJhbSByb290XG4gICAgICovXG4gICAgcHJpdmF0ZSBhZGRUYXJnZXRPdmVycmlkZVdpdGhNb2RpZnlQYXRoKG5vZGU6IE5vZGUsIHBhdGhLZXlzOiBzdHJpbmdbXSwgcm9vdDogTm9kZSkge1xuICAgICAgICBsZXQgdmFsdWUgPSBub2RlO1xuICAgICAgICBsZXQgY29tcDogQ29tcG9uZW50IHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGZvciAobGV0IGluZGV4ID0gMDsgaW5kZXggPCBwYXRoS2V5cy5sZW5ndGg7IGluZGV4KyspIHtcbiAgICAgICAgICAgIGNvbnN0IGtleSA9IHBhdGhLZXlzW2luZGV4XTtcbiAgICAgICAgICAgIGlmICghdmFsdWUpIGJyZWFrO1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgdmFsdWUgPSB2YWx1ZVtrZXldO1xuICAgICAgICAgICAgaWYgKGluZGV4ID09PSAxICYmIHBhdGhLZXlzWzBdID09PSAnX2NvbXBvbmVudHMnKSB7XG4gICAgICAgICAgICAgICAgLy8g57uE5Lu25b+F54S25pivX2NvbXBvbmVudHNbeF3lvIDlpLRcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29tcCA9IHZhbHVlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmICh2YWx1ZSAhPT0gbm9kZSAmJiBjb21wKSB7XG4gICAgICAgICAgICAvLyDlv4Xpobvnp7vpmaTmjonnu4Tku7bnmoTot6/lvoTvvIzlm6DkuLp0YXJnZXRPdmVycmlkZUluZm/mmK/lrZjnmoRjb21w6ICM5LiN5pivbm9kZVxuICAgICAgICAgICAgcGF0aEtleXMuc2hpZnQoKTtcbiAgICAgICAgICAgIHBhdGhLZXlzLnNoaWZ0KCk7XG4gICAgICAgICAgICB0aGlzLmNoZWNrVG9BZGRUYXJnZXRPdmVycmlkZShjb21wLCB7IHBhdGhLZXlzOiBwYXRoS2V5cywgdmFsdWU6IHZhbHVlIH0sIHJvb3QpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBjaGVja1RvQWRkUHJlZmFiQXNzZXRNYXAobm9kZTogTm9kZSkge1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG4gICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gcHJlZmFiSW5mbz8uaW5zdGFuY2U7XG4gICAgICAgIGlmIChwcmVmYWJJbnN0YW5jZSAmJiBwcmVmYWJJbmZvPy5hc3NldCkge1xuICAgICAgICAgICAgbGV0IG5vZGVzID0gdGhpcy5hc3NldFRvTm9kZXNNYXAuZ2V0KHByZWZhYkluZm8uYXNzZXQuX3V1aWQpO1xuICAgICAgICAgICAgaWYgKCFub2Rlcykge1xuICAgICAgICAgICAgICAgIG5vZGVzID0gW107XG4gICAgICAgICAgICAgICAgdGhpcy5hc3NldFRvTm9kZXNNYXAuc2V0KHByZWZhYkluZm8uYXNzZXQuX3V1aWQsIG5vZGVzKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKCFub2Rlcy5pbmNsdWRlcyhub2RlKSkge1xuICAgICAgICAgICAgICAgIG5vZGVzLnB1c2gobm9kZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgb25Ob2RlQ2hhbmdlZEluR2VuZXJhbE1vZGUobm9kZTogTm9kZSwgb3B0czogSUNoYW5nZU5vZGVPcHRpb25zLCByb290OiBOb2RlIHwgU2NlbmUgfCBudWxsKSB7XG4gICAgICAgIGlmICghb3B0cykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG9wdHMudHlwZSA9PT0gTm9kZUV2ZW50VHlwZS5DSElMRF9DSEFOR0VEKSB7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZUNoaWxkcmVuRGF0YShub2RlKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfSBlbHNlIGlmIChvcHRzLnR5cGUgPT09IE5vZGVFdmVudFR5cGUuUEFSRU5UX0NIQU5HRUQpIHtcbiAgICAgICAgICAgIGlmIChTZXJ2aWNlLkVkaXRvci5nZXRDdXJyZW50RWRpdG9yVHlwZSgpID09PSAncHJlZmFiJykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gbm9kZVsnX3ByZWZhYiddPy5pbnN0YW5jZTtcbiAgICAgICAgICAgICAgICBpZiAocHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICAgICAgcHJlZmFiSW5zdGFuY2UucHJlZmFiUm9vdE5vZGUgPSByb290IGFzIE5vZGU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG9wdHMucHJvcFBhdGggPT09ICdjaGlsZHJlbicgJiYgb3B0cy50eXBlID09PSBOb2RlRXZlbnRUeXBlLk1PVkVfQVJSQVlfRUxFTUVOVCkge1xuICAgICAgICAgICAgLy8g5LiN6K6w5b2VIGNoaWxkcmVuIOeahOWPmOWKqOWAvOWIsCBvdmVycmlkZSDkuK1cbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOS/ruaUuSBQcmVmYWJJbnN0YW5jZSDkuK3oioLngrnmlbDmja7vvIzopoHkv53lrZjlnKjmnIDlpJblsYLnmoQgUHJlZmFiSW5zdGFuY2XkuK1cbiAgICAgICAgaWYgKG9wdHMucHJvcFBhdGgpIHtcbiAgICAgICAgICAgIGNvbnN0IGtleSA9IG5vZGUudXVpZCArICd8JyArIG9wdHMucHJvcFBhdGg7XG4gICAgICAgICAgICB0aGlzLl90aW1lclV0aWwuY2FsbEZ1bmN0aW9uTGltaXQoa2V5LCB0aGlzLmNoZWNrVG9BZGRPdmVycmlkZXMuYmluZCh0aGlzKSwgbm9kZSwgb3B0cy5wcm9wUGF0aCwgcm9vdCk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLl90aW1lclV0aWwuY2FsbEZ1bmN0aW9uTGltaXQobm9kZS51dWlkLCB0aGlzLnVwZGF0ZVNwZWNpYWxDb21wb25lbnQuYmluZCh0aGlzKSwgbm9kZSwgb3B0cy5wcm9wUGF0aCwgcm9vdCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yik5pat5piv5ZCm5piv6ZyA6KaB5L+d55WZ55qEIFByb3BlcnR5T3ZlcnJpZGVcbiAgICAgKiBAcGFyYW0gcHJvcE92ZXJyaWRlIFByZWZhYiDlrp7kvotcbiAgICAgKiBAcGFyYW0gcHJlZmFiUm9vdEZpbGVJZCBwcmVmYWIg5qC56IqC54K555qEIEZpbGVJZFxuICAgICAqL1xuICAgIHB1YmxpYyBpc1Jlc2VydmVkUHJvcGVydHlPdmVycmlkZXMocHJvcE92ZXJyaWRlOiBQcmVmYWIuX3V0aWxzLlByb3BlcnR5T3ZlcnJpZGVJbmZvLCBwcmVmYWJSb290RmlsZUlkOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IHByb3BPdmVycmlkZS50YXJnZXRJbmZvO1xuICAgICAgICBpZiAodGFyZ2V0SW5mbz8ubG9jYWxJRC5sZW5ndGggPT09IDEgJiYgdGFyZ2V0SW5mby5sb2NhbElEWzBdID09PSBwcmVmYWJSb290RmlsZUlkKSB7XG4gICAgICAgICAgICBjb25zdCBwcm9wUGF0aCA9IHByb3BPdmVycmlkZS5wcm9wZXJ0eVBhdGg7XG4gICAgICAgICAgICBpZiAocHJvcFBhdGgubGVuZ3RoID09PSAxICYmIFJvb3RSZXNlcnZlZFByb3BlcnR5LmluY2x1ZGVzKHByb3BQYXRoWzBdKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOenu+mZpOWunuS+i+eahCBQcm9wZXJ0eU92ZXJyaWRlc++8jOS/neeVmeS4gOS6m+S4gOiIrOS4jemcgOimgeWSjCBQcmVmYWJBc3NldCDoh6rliqjlkIzmraXnmoTopobnm5ZcbiAgICAgKiBAcGFyYW0gcHJlZmFiSW5zdGFuY2UgUHJlZmFiIOWunuS+i1xuICAgICAqIEBwYXJhbSBwcmVmYWJSb290RmlsZUlkIHByZWZhYiDmoLnoioLngrnnmoQgRmlsZUlkXG4gICAgICovXG4gICAgcHVibGljIHJlbW92ZU1vZGlmaWVkUHJvcGVydHlPdmVycmlkZXMocHJlZmFiSW5zdGFuY2U6IFByZWZhYkluc3RhbmNlLCBwcmVmYWJSb290RmlsZUlkOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgcmVzZXJ2ZWRQcm9wZXJ0eU92ZXJyaWRlcyA9IFtdO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHByZWZhYkluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBwcm9wT3ZlcnJpZGUgPSBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlc1tpXTtcbiAgICAgICAgICAgIGlmICh0aGlzLmlzUmVzZXJ2ZWRQcm9wZXJ0eU92ZXJyaWRlcyhwcm9wT3ZlcnJpZGUsIHByZWZhYlJvb3RGaWxlSWQpKSB7XG4gICAgICAgICAgICAgICAgcmVzZXJ2ZWRQcm9wZXJ0eU92ZXJyaWRlcy5wdXNoKHByb3BPdmVycmlkZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcyA9IHJlc2VydmVkUHJvcGVydHlPdmVycmlkZXM7XG4gICAgfVxuXG4gICAgLy8g5aSE55CG5bWM5aWX6IqC54K555qEIE92ZXJyaWRl77yM6KaB5LuO5Zy65pmv55qEIGluc3RhbmNlIOWGmeWIsCBwcmVmYWIg6LWE5rqQ5Lit55qE5bWM5aWX5a2Q6IqC54K55LiK55qEIGluc3RhbmNlIOeahCBvdmVycmlkZSDkuK1cbiAgICBwdWJsaWMgYXBwbHlNb3VudGVkQ2hpbGRyZW4obm9kZTogTm9kZSkge1xuICAgICAgICBjb25zdCByb290Tm9kZTogTm9kZSA9IG5vZGU7XG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIocm9vdE5vZGUpO1xuICAgICAgICBpZiAoIXByZWZhYkluZm8gfHwgIXByZWZhYkluZm8uaW5zdGFuY2UpIHJldHVybjtcblxuICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IHByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgIGNvbnN0IG1vdW50ZWRDaGlsZHJlbk1hcCA9IG5ldyBNYXA8c3RyaW5nW10sIElOb2RlUHJlZmFiRGF0YT4oKTtcbiAgICAgICAgY29uc3QgbW91bnRlZENoaWxkcmVuID0gcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuO1xuXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbW91bnRlZENoaWxkcmVuLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBtb3VudGVkQ2hpbGRJbmZvID0gbW91bnRlZENoaWxkcmVuW2ldO1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IG1vdW50ZWRDaGlsZEluZm8udGFyZ2V0SW5mbztcbiAgICAgICAgICAgIGlmICghdGFyZ2V0SW5mbykge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBsb2NhbElEIOmVv+W6puWkp+S6jjHvvIzooajnpLrmmK/liqDliLDkuobltYzlpZfnmoQgUHJlZmFiSW5zdGFuY2Ug6IqC54K55Lit5Y675LqGXG4gICAgICAgICAgICBpZiAodGFyZ2V0SW5mby5sb2NhbElELmxlbmd0aCA+IDEpIHtcbiAgICAgICAgICAgICAgICAvLyDpnIDopoHlsIYgbW91bnRlZCDnmoTkv6Hmga/liqDliLDltYzlpZfnmoTpgqPkuKogUHJlZmFiSW5zdGFuY2Ug5Lit5Y67XG5cbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXQgPSBwcmVmYWJVdGlscy5nZXRUYXJnZXQodGFyZ2V0SW5mby5sb2NhbElELCByb290Tm9kZSkgYXMgTm9kZTtcblxuICAgICAgICAgICAgICAgIC8vIOaJvuS4i+S4gOe6p+eahCBQcmVmYWJJbnN0YW5jZVxuICAgICAgICAgICAgICAgIHByZWZhYkluZm8uaW5zdGFuY2UgPSB1bmRlZmluZWQ7XG4gICAgICAgICAgICAgICAgY29uc3QgbmVzdGVkSW5zdFByZWZhYkluc3RhbmNlSW5mbyA9IHByZWZhYlV0aWxzLmdldE91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8odGFyZ2V0KTtcbiAgICAgICAgICAgICAgICBwcmVmYWJJbmZvLmluc3RhbmNlID0gcHJlZmFiSW5zdGFuY2U7XG5cbiAgICAgICAgICAgICAgICBjb25zdCBuZXN0ZWRJbnN0Tm9kZSA9IG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZUluZm8ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgICAgICAgICBpZiAoIW5lc3RlZEluc3ROb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICBjb25zdCBuZXN0ZWRJbnN0UHJlZmFiSW5mbyA9IG5lc3RlZEluc3ROb2RlWydfcHJlZmFiJ107XG4gICAgICAgICAgICAgICAgaWYgKCFuZXN0ZWRJbnN0UHJlZmFiSW5mbykge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgbmVzdGVkSW5zdFByZWZhYkluc3RhbmNlID0gbmVzdGVkSW5zdFByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgICAgICAgICAgaWYgKCFuZXN0ZWRJbnN0UHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0UGF0aCA9IG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZUluZm8udGFyZ2V0UGF0aC5zbGljZSgpO1xuICAgICAgICAgICAgICAgIGNvbnN0IG1vdW50ZWRQYXJlbnRQYXRoID0gbmVzdGVkSW5zdFByZWZhYkluc3RhbmNlSW5mby50YXJnZXRQYXRoLnNsaWNlKDEpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldEZpbGVJZCA9IHByZWZhYlV0aWxzLmdldFByZWZhYih0YXJnZXQpPy5maWxlSWQ7XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRGaWxlSWQpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIG1vdW50ZWRQYXJlbnRQYXRoLnB1c2godGFyZ2V0RmlsZUlkKTtcbiAgICAgICAgICAgICAgICBjb25zdCBuZXN0ZWRNb3VudGVkQ2hpbGRJbmZvID0gcHJlZmFiVXRpbHMuZ2V0UHJlZmFiSW5zdGFuY2VNb3VudGVkQ2hpbGRyZW4obmVzdGVkSW5zdFByZWZhYkluc3RhbmNlLCBtb3VudGVkUGFyZW50UGF0aCk7XG5cbiAgICAgICAgICAgICAgICBtb3VudGVkQ2hpbGRJbmZvLm5vZGVzLmZvckVhY2goKG1vdW50ZWROb2RlKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgY29uc3Qgb2xkUHJlZmFiSW5mbyA9IG1vdW50ZWROb2RlWydfcHJlZmFiJ107XG4gICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLmFkZFByZWZhYkluZm8obW91bnRlZE5vZGUsIG5lc3RlZEluc3ROb2RlLCBuZXN0ZWRJbnN0UHJlZmFiSW5mby5hc3NldCk7XG4gICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLnNldE1vdW50ZWRSb290KG1vdW50ZWROb2RlLCBuZXN0ZWRJbnN0Tm9kZSk7XG4gICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbW91bnRlZE5vZGVQcmVmYWJJbmZvID0gbW91bnRlZE5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFtb3VudGVkTm9kZVByZWZhYkluZm8pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAvLyDmib7liLDljp/mnaXnmoQgbW91bnRlZCDoioLngrnvvIzlnKjmlrDnmoQgUHJlZmFiIOS4i+eahCBMb2NhbElE77yM5Lul5L6/6L+Y5Y6f5pe25YCZ5qC55o2u5a6D5p2l5p+l5om+6IqC54K5XG4gICAgICAgICAgICAgICAgICAgIHRhcmdldFBhdGgucHVzaChtb3VudGVkTm9kZVByZWZhYkluZm8uZmlsZUlkKTtcbiAgICAgICAgICAgICAgICAgICAgbW91bnRlZENoaWxkcmVuTWFwLnNldCh0YXJnZXRQYXRoLCB7IHByZWZhYkluZm86IG9sZFByZWZhYkluZm8gfSk7XG4gICAgICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgICAgICBuZXN0ZWRNb3VudGVkQ2hpbGRJbmZvLm5vZGVzID0gbmVzdGVkTW91bnRlZENoaWxkSW5mby5ub2Rlcy5jb25jYXQobW91bnRlZENoaWxkSW5mby5ub2Rlcyk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIC8vIOayoeacieW1jOWll+eahOeahCBtb3VudGVkIOiKgueCueS8muebtOaOpeaIkOS4uiBQcmVmYWJBc3NldCDph4znmoToioLngrlcbiAgICAgICAgICAgICAgICBtb3VudGVkQ2hpbGRJbmZvLm5vZGVzLmZvckVhY2goKG1vdW50ZWROb2RlKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgbGV0IG1vdW50ZWROb2RlUHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihtb3VudGVkTm9kZSk7XG4gICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLnNldE1vdW50ZWRSb290KG1vdW50ZWROb2RlLCB1bmRlZmluZWQpO1xuXG4gICAgICAgICAgICAgICAgICAgIGlmICghbW91bnRlZE5vZGVQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBwcmVmYWJVdGlscy5hZGRQcmVmYWJJbmZvKG1vdW50ZWROb2RlLCBub2RlLCBwcmVmYWJJbmZvLmFzc2V0KTtcbiAgICAgICAgICAgICAgICAgICAgICAgIG1vdW50ZWROb2RlUHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihtb3VudGVkTm9kZSk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyDpnZ4gaW5zdGFuY2Ug5omN6KaB5o2iIGFzc2V0XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoIW1vdW50ZWROb2RlUHJlZmFiSW5mby5pbnN0YW5jZSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLmFkZFByZWZhYkluZm8obW91bnRlZE5vZGUsIG5vZGUsIHByZWZhYkluZm8uYXNzZXQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIG1vdW50ZWRDaGlsZHJlbk1hcC5zZXQoW21vdW50ZWROb2RlUHJlZmFiSW5mbyEuZmlsZUlkXSwgeyBwcmVmYWJJbmZvOiBudWxsIH0pO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuID0gW107XG5cbiAgICAgICAgcmV0dXJuIG1vdW50ZWRDaGlsZHJlbk1hcDtcbiAgICB9XG5cbiAgICBwdWJsaWMgYXBwbHlQcm9wZXJ0eU92ZXJyaWRlcyhub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IHJvb3ROb2RlOiBOb2RlID0gbm9kZTtcblxuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSByb290Tm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IHByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgIGlmICghcHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHByb3BlcnR5T3ZlcnJpZGVzID0gcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXM7XG4gICAgICAgIGNvbnN0IHJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMgPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcm9wZXJ0eU92ZXJyaWRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlID0gcHJvcGVydHlPdmVycmlkZXNbaV07XG5cbiAgICAgICAgICAgIC8vIOS/neeVmeS4gOS6m+S4gOiIrOS4jemcgOimgeWSjCBQcmVmYWJBc3NldCDoh6rliqjlkIzmraXnmoQgb3ZlcnJpZGVcbiAgICAgICAgICAgIGlmICh0aGlzLmlzUmVzZXJ2ZWRQcm9wZXJ0eU92ZXJyaWRlcyhwcm9wT3ZlcnJpZGUsIHByZWZhYkluZm8uZmlsZUlkKSkge1xuICAgICAgICAgICAgICAgIHJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMucHVzaChwcm9wT3ZlcnJpZGUpO1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCB0YXJnZXRJbmZvID0gcHJvcE92ZXJyaWRlLnRhcmdldEluZm87XG4gICAgICAgICAgICBpZiAoIXRhcmdldEluZm8pIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gbG9jYWxJRCDplb/luqblpKfkuo4x77yM6KGo56S65piv5Yqg5Yiw5LqG5bWM5aWX55qEIFByZWZhYkluc3RhbmNlIOiKgueCueS4reWOu+S6hlxuICAgICAgICAgICAgaWYgKHRhcmdldEluZm8ubG9jYWxJRC5sZW5ndGggPiAxKSB7XG4gICAgICAgICAgICAgICAgLy8g6ZyA6KaB5bCGIG1vdW50ZWQg55qE5L+h5oGv5Yqg5Yiw5bWM5aWX55qE6YKj5LiqIFByZWZhYkluc3RhbmNlIOS4reWOu1xuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldCA9IHByZWZhYlV0aWxzLmdldFRhcmdldCh0YXJnZXRJbmZvLmxvY2FsSUQsIHJvb3ROb2RlKTtcblxuICAgICAgICAgICAgICAgIGlmICghdGFyZ2V0KSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIGxldCB0YXJnZXROb2RlID0gdGFyZ2V0O1xuICAgICAgICAgICAgICAgIGlmICh0YXJnZXROb2RlIGluc3RhbmNlb2YgQ29tcG9uZW50KSB7XG4gICAgICAgICAgICAgICAgICAgIHRhcmdldE5vZGUgPSB0YXJnZXROb2RlLm5vZGU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgLy8g5om+5LiL5LiA57qn55qEIFByZWZhYkluc3RhbmNlXG4gICAgICAgICAgICAgICAgcHJlZmFiSW5mby5pbnN0YW5jZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgICAgICAgICBjb25zdCBuZXN0ZWRJbnN0UHJlZmFiSW5zdGFuY2VJbmZvID0gcHJlZmFiVXRpbHMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyh0YXJnZXROb2RlKTtcbiAgICAgICAgICAgICAgICBwcmVmYWJJbmZvLmluc3RhbmNlID0gcHJlZmFiSW5zdGFuY2U7XG5cbiAgICAgICAgICAgICAgICBjb25zdCBuZXN0ZWRJbnN0Tm9kZSA9IG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZUluZm8ub3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZTtcbiAgICAgICAgICAgICAgICBpZiAoIW5lc3RlZEluc3ROb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICBjb25zdCBuZXN0ZWRJbnN0UHJlZmFiSW5mbyA9IG5lc3RlZEluc3ROb2RlWydfcHJlZmFiJ107XG4gICAgICAgICAgICAgICAgaWYgKCFuZXN0ZWRJbnN0UHJlZmFiSW5mbykge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgbmVzdGVkSW5zdFByZWZhYkluc3RhbmNlID0gbmVzdGVkSW5zdFByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgICAgICAgICAgaWYgKCFuZXN0ZWRJbnN0UHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0UGF0aCA9IG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZUluZm8udGFyZ2V0UGF0aC5zbGljZSgpO1xuICAgICAgICAgICAgICAgIHRhcmdldFBhdGguc3BsaWNlKDAsIDEpO1xuXG4gICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldFByZWZhYkluZm8gPSB0YXJnZXQgaW5zdGFuY2VvZiBOb2RlID8gdGFyZ2V0WydfcHJlZmFiJ10gOiB0YXJnZXQuX19wcmVmYWI7XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB0YXJnZXRQYXRoLnB1c2godGFyZ2V0UHJlZmFiSW5mby5maWxlSWQpO1xuICAgICAgICAgICAgICAgIGNvbnN0IG5lc3RlZFByb3BPdmVycmlkZSA9IHByZWZhYlV0aWxzLmdldFByb3BlcnR5T3ZlcnJpZGUobmVzdGVkSW5zdFByZWZhYkluc3RhbmNlLCB0YXJnZXRQYXRoLCBwcm9wT3ZlcnJpZGUucHJvcGVydHlQYXRoKTtcbiAgICAgICAgICAgICAgICBuZXN0ZWRQcm9wT3ZlcnJpZGUudmFsdWUgPSBwcm9wT3ZlcnJpZGUudmFsdWU7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIC8vIOayoeacieW1jOWll+eahOeahCBvdmVycmlkZSDmlbDmja7kvJrnm7TmjqXlrZjliLAgUHJlZmFiQXNzZXQg55qE6IqC54K55LiKXG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcyA9IHJlc2VydmVkUHJvcGVydHlPdmVycmlkZXM7XG4gICAgfVxuXG4gICAgLy8g5pu05paw6ISa5pys5Lit6aKE5Yi25L2TIGNoaWxkIOW8leeUqOeahOWAvOWIsOmihOWItuS9k+i1hOa6kFxuICAgIHB1YmxpYyBhcHBseVRhcmdldE92ZXJyaWRlcyhub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IGFwcGxpZWRUYXJnZXRPdmVycmlkZXM6IFRhcmdldE92ZXJyaWRlSW5mb1tdID0gW107XG4gICAgICAgIC8vIOWcuuaZr+iKgueCueaIliBwcmVmYWIg6LWE5rqQ5Lit55qE5qC56IqC54K5XG4gICAgICAgIGNvbnN0IHNjZW5lUm9vdE5vZGUgPSBTZXJ2aWNlLkVkaXRvci5nZXRSb290Tm9kZSgpO1xuICAgICAgICBpZiAoIXNjZW5lUm9vdE5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBhcHBsaWVkVGFyZ2V0T3ZlcnJpZGVzO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3Qgc2NlbmVSb290Tm9kZVByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIoc2NlbmVSb290Tm9kZSk7XG4gICAgICAgIGlmICghc2NlbmVSb290Tm9kZVByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHJldHVybiBhcHBsaWVkVGFyZ2V0T3ZlcnJpZGVzO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihub2RlKTtcbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gYXBwbGllZFRhcmdldE92ZXJyaWRlcztcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IHByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgIGlmICghcHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHJldHVybiBhcHBsaWVkVGFyZ2V0T3ZlcnJpZGVzO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHNjZW5lUm9vdE5vZGVQcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcykge1xuICAgICAgICAgICAgZm9yIChsZXQgaSA9IHNjZW5lUm9vdE5vZGVQcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldE92ZXJyaWRlID0gc2NlbmVSb290Tm9kZVByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzW2ldO1xuICAgICAgICAgICAgICAgIGxldCBzb3VyY2UgPSB0YXJnZXRPdmVycmlkZS5zb3VyY2U7XG4gICAgICAgICAgICAgICAgY29uc3Qgc291cmNlTm9kZSA9IHNvdXJjZSBpbnN0YW5jZW9mIENvbXBvbmVudCA/IHNvdXJjZS5ub2RlIDogc291cmNlO1xuICAgICAgICAgICAgICAgIGNvbnN0IHNvdXJjZUluZm8gPSB0YXJnZXRPdmVycmlkZS5zb3VyY2VJbmZvO1xuICAgICAgICAgICAgICAgIGlmIChzb3VyY2VJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChzb3VyY2UgaW5zdGFuY2VvZiBOb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBub2RlID0gcHJlZmFiVXRpbHMuZ2V0VGFyZ2V0KHNvdXJjZUluZm8ubG9jYWxJRCwgc291cmNlKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHNvdXJjZSA9IG5vZGUgPyBub2RlIDogc291cmNlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0SW5mbyA9IHRhcmdldE92ZXJyaWRlLnRhcmdldEluZm87XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldEluc3RhbmNlID0gdGFyZ2V0T3ZlcnJpZGUudGFyZ2V0Py5bJ19wcmVmYWInXT8uaW5zdGFuY2U7XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRJbnN0YW5jZSkge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgdCA9IHRhcmdldE92ZXJyaWRlLnRhcmdldDtcbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXQgPSB0ID8gcHJlZmFiVXRpbHMuZ2V0VGFyZ2V0KHRhcmdldEluZm8ubG9jYWxJRCwgdCBhcyBOb2RlKSA6IG51bGw7XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gQ2FuJ3QgZmluZCB0YXJnZXRcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0Tm9kZSA9IHRhcmdldCBpbnN0YW5jZW9mIENvbXBvbmVudCA/IHRhcmdldC5ub2RlIDogdGFyZ2V0O1xuXG4gICAgICAgICAgICAgICAgaWYgKCFzb3VyY2VOb2RlIHx8ICF0YXJnZXROb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAvLyDlpoLmnpzlvJXnlKjlkozooqvlvJXnlKjnmoToioLngrnpg73lnKggcHJlZmFiIOS4re+8jOWwseimgeaKiiB0YXJnZXRPdmVycmlkZSDkv6Hmga/mm7TmlrDmjok7XG4gICAgICAgICAgICAgICAgaWYgKGlzUGFydE9mTm9kZShzb3VyY2VOb2RlLCBub2RlKSAmJiBpc1BhcnRPZk5vZGUodGFyZ2V0Tm9kZSwgbm9kZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFwcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcykge1xuICAgICAgICAgICAgICAgICAgICAgICAgcHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXMgPSBbXTtcbiAgICAgICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgICAgIGxldCBzb3VyY2VJbkFzc2V0ID0gc291cmNlO1xuXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGFzc2V0VGFyZ2V0T3ZlcnJpZGUgPSBuZXcgVGFyZ2V0T3ZlcnJpZGVJbmZvKCk7XG4gICAgICAgICAgICAgICAgICAgIGFzc2V0VGFyZ2V0T3ZlcnJpZGUucHJvcGVydHlQYXRoID0gdGFyZ2V0T3ZlcnJpZGUucHJvcGVydHlQYXRoO1xuXG4gICAgICAgICAgICAgICAgICAgIC8vIOabtOaWsCBzb3VyY2Ug55u45YWz5pWw5o2uXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHNvdXJjZUxvY2FsSUQgPSBzb3VyY2VJbmZvPy5sb2NhbElEO1xuICAgICAgICAgICAgICAgICAgICBpZiAoc291cmNlTG9jYWxJRCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHRhcmdldE92ZXJyaWRlLnNvdXJjZSBpbnN0YW5jZW9mIE5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBzb3VyY2VDb21wID0gcHJlZmFiVXRpbHMuZ2V0VGFyZ2V0KHNvdXJjZUxvY2FsSUQsIHRhcmdldE92ZXJyaWRlLnNvdXJjZSkgYXMgQ29tcG9uZW50O1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChzb3VyY2VDb21wKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHNvdXJjZUluQXNzZXQgPSBzb3VyY2VDb21wO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgICAgIGxldCB0YXJnZXRJbkFzc2V0ID0gdGFyZ2V0T3ZlcnJpZGUudGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgICAvLyDmm7TmlrAgdGFyZ2V0IOebuOWFs+aVsOaNrlxuICAgICAgICAgICAgICAgICAgICBjb25zdCBhc3NldFRhcmdldExvY2FsSUQgPSB0YXJnZXRJbmZvLmxvY2FsSUQ7XG4gICAgICAgICAgICAgICAgICAgIGlmIChhc3NldFRhcmdldExvY2FsSUQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOi/memHjOWSjCBzb3VyY2Ug5LiN5ZCM55qE5Zyw5pa55piv77yM5a+5IHRhcmdldCDnmoTntKLlvJXmmK/pgJrov4cgUHJlZmFiSW5zdGFuY2Ug55qEIEZpbGVJZCArIOiKgueCuS/nu4Tku7bnmoQgRmlsZUlkXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBzb3VyY2Ug55qE57Si5byV5Y+v5Lul5rKh5pyJIHNvdXJjZSDmiYDlnKjoioLngrnnmoQgUHJlZmFiSW5zdGFuY2Ug55qEIEZpbGVJZFxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHRhcmdldE92ZXJyaWRlLnRhcmdldCBpbnN0YW5jZW9mIE5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXQgPSBwcmVmYWJVdGlscy5nZXRUYXJnZXQoYXNzZXRUYXJnZXRMb2NhbElELCB0YXJnZXRPdmVycmlkZS50YXJnZXQpIGFzIE5vZGU7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXRJbkFzc2V0ID0gdGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgICAgIHByZWZhYkluZm8uaW5zdGFuY2UgPSB1bmRlZmluZWQ7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuY2hlY2tUb0FkZFRhcmdldE92ZXJyaWRlKFxuICAgICAgICAgICAgICAgICAgICAgICAgc291cmNlSW5Bc3NldCBhcyBDb21wb25lbnQsXG4gICAgICAgICAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcGF0aEtleXM6IHRhcmdldE92ZXJyaWRlLnByb3BlcnR5UGF0aCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB2YWx1ZTogdGFyZ2V0SW5Bc3NldCxcbiAgICAgICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICAgICAgICBub2RlLFxuICAgICAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgICAgICBwcmVmYWJJbmZvLmluc3RhbmNlID0gcHJlZmFiSW5zdGFuY2U7XG4gICAgICAgICAgICAgICAgICAgIC8vIOa4heeQhuaOiSB0YXJnZXRPdmVycmlkZSDmlbDmja5cbiAgICAgICAgICAgICAgICAgICAgc2NlbmVSb290Tm9kZVByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICBhcHBsaWVkVGFyZ2V0T3ZlcnJpZGVzLnB1c2godGFyZ2V0T3ZlcnJpZGUpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGFwcGxpZWRUYXJnZXRPdmVycmlkZXM7XG4gICAgfVxuXG4gICAgcHVibGljIGFwcGx5UmVtb3ZlZENvbXBvbmVudHMobm9kZTogTm9kZSkge1xuICAgICAgICBjb25zdCByb290Tm9kZTogTm9kZSA9IG5vZGU7XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gcm9vdE5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcHJlZmFiSW5zdGFuY2UgPSBwcmVmYWJJbmZvLmluc3RhbmNlO1xuICAgICAgICBpZiAoIXByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhc3NldFJvb3ROb2RlID0gcHJlZmFiVXRpbHMuZ2V0UHJlZmFiQXNzZXROb2RlSW5zdGFuY2UocHJlZmFiSW5mbyk7XG4gICAgICAgIGlmICghYXNzZXRSb290Tm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCByZW1vdmVkQ29tcG9uZW50cyA9IHByZWZhYkluc3RhbmNlLnJlbW92ZWRDb21wb25lbnRzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHJlbW92ZWRDb21wb25lbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRJbmZvID0gcmVtb3ZlZENvbXBvbmVudHNbaV07XG4gICAgICAgICAgICBpZiAoIXRhcmdldEluZm8pIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gbG9jYWxJRCDplb/luqblpKfkuo4x77yM6KGo56S65piv5Yqg5Yiw5LqG5bWM5aWX55qEIFByZWZhYkluc3RhbmNlIOiKgueCueS4reWOu+S6hlxuICAgICAgICAgICAgaWYgKHRhcmdldEluZm8ubG9jYWxJRC5sZW5ndGggPiAxKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0Q29tcEluQXNzZXQgPSBwcmVmYWJVdGlscy5nZXRUYXJnZXQodGFyZ2V0SW5mby5sb2NhbElELCBhc3NldFJvb3ROb2RlKSBhcyBDb21wb25lbnQ7XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRDb21wSW5Bc3NldCB8fCAhdGFyZ2V0Q29tcEluQXNzZXQuX19wcmVmYWIpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0Tm9kZUluQXNzZXQgPSB0YXJnZXRDb21wSW5Bc3NldC5ub2RlO1xuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldE5vZGVJbkFzc2V0UHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYih0YXJnZXROb2RlSW5Bc3NldCk7XG4gICAgICAgICAgICAgICAgaWYgKCF0YXJnZXRDb21wSW5Bc3NldCB8fCAhdGFyZ2V0Tm9kZUluQXNzZXRQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIOWFiOWcqCBQcmVmYWJBc3NldCDmib7liLDliKDpmaTnmoQgY29tcG9uZW50IOaJgOWcqOeahOiKgueCueeahCBsb2NhbElE77yM5Zug5Li65Yig6Zmk55qEIGNvbXBvbmVudCDlnKjlvZPliY1cbiAgICAgICAgICAgICAgICAvLyBQcmVmYWJJbnN0YW5jZSDkuK3lt7Lnu4/kuI3lnKjkuobvvIzml6Dms5XpgJrov4cgY29tcG9uZW50IOeahCBGaWxlSWQg5p2l5om+5LqG77yM5omA5Lul6KaB6YCa6L+H5om+IG5vZGXvvIxcbiAgICAgICAgICAgICAgICAvLyDnhLblkI7lho3mib7kuIvkuIDlsYLnuqfnmoQgUHJlZmFiSW5zdGFuY2VcbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXROb2RlTG9jYWxJRCA9IHRhcmdldEluZm8ubG9jYWxJRC5zbGljZSgpO1xuICAgICAgICAgICAgICAgIHRhcmdldE5vZGVMb2NhbElELnBvcCgpO1xuICAgICAgICAgICAgICAgIHRhcmdldE5vZGVMb2NhbElELnB1c2godGFyZ2V0Tm9kZUluQXNzZXRQcmVmYWJJbmZvLmZpbGVJZCk7XG5cbiAgICAgICAgICAgICAgICAvLyDlnKjlvZPliY0gUHJlZmFiSW5zdGFuY2Ug5Lit5p+l5om+6IqC54K5XG4gICAgICAgICAgICAgICAgY29uc3QgY3VyVGFyZ2V0Tm9kZSA9IHByZWZhYlV0aWxzLmdldFRhcmdldCh0YXJnZXROb2RlTG9jYWxJRCwgcm9vdE5vZGUpIGFzIE5vZGU7XG5cbiAgICAgICAgICAgICAgICAvLyDmib7kuIvkuIDnuqfnmoQgUHJlZmFiSW5zdGFuY2VcbiAgICAgICAgICAgICAgICBwcmVmYWJJbmZvLmluc3RhbmNlID0gdW5kZWZpbmVkO1xuICAgICAgICAgICAgICAgIGNvbnN0IG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZUluZm8gPSBwcmVmYWJVdGlscy5nZXRPdXRNb3N0UHJlZmFiSW5zdGFuY2VJbmZvKGN1clRhcmdldE5vZGUpO1xuICAgICAgICAgICAgICAgIHByZWZhYkluZm8uaW5zdGFuY2UgPSBwcmVmYWJJbnN0YW5jZTtcblxuICAgICAgICAgICAgICAgIGNvbnN0IG5lc3RlZEluc3ROb2RlID0gbmVzdGVkSW5zdFByZWZhYkluc3RhbmNlSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlO1xuICAgICAgICAgICAgICAgIGlmICghbmVzdGVkSW5zdE5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgY29uc3QgbmVzdGVkSW5zdFByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIobmVzdGVkSW5zdE5vZGUpO1xuICAgICAgICAgICAgICAgIGlmICghbmVzdGVkSW5zdFByZWZhYkluZm8pIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNvbnN0IG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZSA9IG5lc3RlZEluc3RQcmVmYWJJbmZvLmluc3RhbmNlO1xuICAgICAgICAgICAgICAgIGlmICghbmVzdGVkSW5zdFByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldFBhdGggPSBuZXN0ZWRJbnN0UHJlZmFiSW5zdGFuY2VJbmZvLnRhcmdldFBhdGguc2xpY2UoKTtcbiAgICAgICAgICAgICAgICB0YXJnZXRQYXRoLnNwbGljZSgwLCAxKTtcbiAgICAgICAgICAgICAgICB0YXJnZXRQYXRoLnB1c2godGFyZ2V0Q29tcEluQXNzZXQuX19wcmVmYWIuZmlsZUlkKTtcbiAgICAgICAgICAgICAgICBjb25zdCBuZXdUYXJnZXRJbmZvID0gbmV3IFRhcmdldEluZm8oKTtcbiAgICAgICAgICAgICAgICBuZXdUYXJnZXRJbmZvLmxvY2FsSUQgPSB0YXJnZXRQYXRoO1xuICAgICAgICAgICAgICAgIG5lc3RlZEluc3RQcmVmYWJJbnN0YW5jZS5yZW1vdmVkQ29tcG9uZW50cy5wdXNoKG5ld1RhcmdldEluZm8pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcHJlZmFiSW5zdGFuY2UucmVtb3ZlZENvbXBvbmVudHMgPSBbXTtcbiAgICB9XG4gICAgcHJvdGVjdGVkIGFzeW5jIHdhaXRGb3JTY2VuZUxvYWRlZCgpIHtcbiAgICAgICAgcmV0dXJuIG5ldyBQcm9taXNlPGJvb2xlYW4+KChyLCBfKSA9PiB7XG4gICAgICAgICAgICBTZXJ2aWNlLkVkaXRvci5yZWxvYWQoe30pLnRoZW4oKCkgPT4ge1xuICAgICAgICAgICAgICAgIHIodHJ1ZSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIOWwhuS4gOS4qiBQcmVmYWJJbnN0YW5jZSDnmoTmlbDmja7lupTnlKjliLDlr7nlupTnmoQgQXNzZXQg6LWE5rqQ5LiKXG4gICAgICogQHBhcmFtIG5vZGVVVUlEIHV1aWRcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgYXBwbHlQcmVmYWIobm9kZVVVSUQ6IHN0cmluZykge1xuICAgICAgICAvLyBjb25zdCBjb21tYW5kID0gbmV3IEFwcGx5UHJlZmFiQ29tbWFuZCh0aGlzLnVuZG9BcHBseVByZWZhYi5iaW5kKHRoaXMpLCB0aGlzLmRvQXBwbHlQcmVmYWIuYmluZCh0aGlzKSk7XG4gICAgICAgIC8vIGNvbnN0IHVuZG9JRCA9IGNjZS5TY2VuZUZhY2FkZU1hbmFnZXIuYmVnaW5SZWNvcmRpbmcobm9kZVVVSUQsIHsgY3VzdG9tQ29tbWFuZDogY29tbWFuZCB9KTtcbiAgICAgICAgY29uc3QgYXBwUHJlZmFiSW5mbyA9IGF3YWl0IHRoaXMuZG9BcHBseVByZWZhYihub2RlVVVJRCk7XG4gICAgICAgIGlmIChhcHBQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAvLyBjb21tYW5kLmFwcGx5UHJlZmFiSW5mbyA9IGFwcFByZWZhYkluZm87XG4gICAgICAgICAgICAvLyBjY2UuU2NlbmVGYWNhZGVNYW5hZ2VyLmVuZFJlY29yZGluZyh1bmRvSUQpO1xuICAgICAgICAgICAgLy8gY2NlLlNjZW5lRmFjYWRlTWFuYWdlci5zbmFwc2hvdCgpKTtcbiAgICAgICAgICAgIC8vIGNjZS5TY2VuZUZhY2FkZU1hbmFnZXIuYWJvcnRTbmFwc2hvdCgpO1xuICAgICAgICAgICAgLy8g5Zug5Li6IGFwcGx5IHByZWZhYiDlkI7kuIDlrprkvJrop6blj5Egc29mdCByZWxvYWQgLOimgeetieWcuuaZr+WKoOi9veWujOaIkFxuICAgICAgICAgICAgLy8g6Ziy5q2i5Zyo5YiH5o2i5YiwIHByZWZhYiDnvJbovpHmqKHlvI/kuYvlkI7miY3op6blj5Egc29mdCByZWxvYWRcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgLy8gY2NlLlNjZW5lRmFjYWRlTWFuYWdlci5jYW5jZWxSZWNvcmRpbmcodW5kb0lEKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgZG9BcHBseVByZWZhYihub2RlVVVJRDogc3RyaW5nKTogUHJvbWlzZTxJQXBwbHlQcmVmYWJJbmZvIHwgbnVsbD4ge1xuICAgICAgICBjb25zdCBub2RlID0gbm9kZU1nci5nZXROb2RlKG5vZGVVVUlEKTtcbiAgICAgICAgaWYgKCFub2RlKSByZXR1cm4gbnVsbDtcblxuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gcHJlZmFiVXRpbHMuZ2V0UHJlZmFiKG5vZGUpO1xuXG4gICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gcHJlZmFiSW5mbz8uaW5zdGFuY2U7XG4gICAgICAgIGlmICghcHJlZmFiSW5zdGFuY2UgfHwgIXByZWZhYkluZm8/LmFzc2V0KSByZXR1cm4gbnVsbDtcblxuICAgICAgICBjb25zdCBhc3NldCA9IHByZWZhYkluZm8uYXNzZXQ7XG5cbiAgICAgICAgLy8g5aaC5p6c5piv5a2Q6LWE5rqQ77yM5YiZ5LiN6IO95bqU55SoXG4gICAgICAgIGlmIChwcmVmYWJVdGlscy5pc1N1YkFzc2V0KGFzc2V0Ll91dWlkKSkge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKCdjYW5cXCd0IGFwcGx5IGRhdGEgdG8gU3ViQXNzZXQgUHJlZmFiJyk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG9sZE5vZGVEYXRhID0gYXNzZXQuZGF0YTtcblxuICAgICAgICBjb25zdCBpbmZvID0gYXdhaXQgUnBjLmdldEluc3RhbmNlKCkucmVxdWVzdCgnYXNzZXRNYW5hZ2VyJywgJ3F1ZXJ5QXNzZXRJbmZvJywgW2Fzc2V0Ll91dWlkXSk7XG4gICAgICAgIGlmICghaW5mbykgcmV0dXJuIG51bGw7XG5cbiAgICAgICAgLy8g5oqK6Z2e6aKE5Yi25L2T5YaF55qE6IqC54K577yM5pu05paw5Yiw6aKE5Yi25L2T5L+h5oGv5LitXG4gICAgICAgIGNvbnN0IG1vdW50ZWRDaGlsZHJlbkluZm9NYXAgPSB0aGlzLmFwcGx5TW91bnRlZENoaWxkcmVuKG5vZGUpO1xuICAgICAgICBpZiAoIW1vdW50ZWRDaGlsZHJlbkluZm9NYXApIHJldHVybiBudWxsO1xuXG4gICAgICAgIC8vIOaKiumdnumihOWItuS9k+WGheeahOe7hOS7tu+8jOabtOaWsOWIsOmihOWItuS9k+S/oeaBr+S4rVxuICAgICAgICBjb25zdCBtb3VudGVkQ29tcG9uZW50c0luZm9NYXAgPSBjb21wb25lbnRPcGVyYXRpb24uYXBwbHlNb3VudGVkQ29tcG9uZW50cyhub2RlKTtcbiAgICAgICAgaWYgKCFtb3VudGVkQ29tcG9uZW50c0luZm9NYXApIHJldHVybiBudWxsO1xuXG4gICAgICAgIGNvbnN0IHByb3BlcnR5T3ZlcnJpZGVzID0gcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXM7XG4gICAgICAgIHRoaXMuYXBwbHlQcm9wZXJ0eU92ZXJyaWRlcyhub2RlKTtcbiAgICAgICAgY29uc3QgcmVtb3ZlZENvbXBvbmVudHMgPSBwcmVmYWJJbnN0YW5jZS5yZW1vdmVkQ29tcG9uZW50cztcbiAgICAgICAgdGhpcy5hcHBseVJlbW92ZWRDb21wb25lbnRzKG5vZGUpO1xuICAgICAgICBjb25zdCBhcHBsaWVkVGFyZ2V0T3ZlcnJpZGVzID0gdGhpcy5hcHBseVRhcmdldE92ZXJyaWRlcyhub2RlKTtcbiAgICAgICAgY29uc3QgcmV0ID0gcHJlZmFiVXRpbHMuZ2VuZXJhdGVQcmVmYWJEYXRhRnJvbU5vZGUobm9kZSk7XG4gICAgICAgIGlmICghcmV0KSByZXR1cm4gbnVsbDtcbiAgICAgICAgaWYgKHJldC5jbGVhcmVkUmVmZXJlbmNlKSB7XG4gICAgICAgICAgICB0aGlzLnJlc3RvcmVDbGVhcmVkUmVmZXJlbmNlKG5vZGUsIHJldC5jbGVhcmVkUmVmZXJlbmNlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgICAgICAgbGV0IGZpbmlzaGVkID0gZmFsc2U7XG4gICAgICAgICAgICBjb25zdCBUSU1FT1VUX01TID0gNTAwMDtcblxuICAgICAgICAgICAgY29uc3QgZG9uZSA9ICgpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoZmluaXNoZWQpIHJldHVybjtcbiAgICAgICAgICAgICAgICBmaW5pc2hlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcblxuICAgICAgICAgICAgICAgIHJlc29sdmUoe1xuICAgICAgICAgICAgICAgICAgICBub2RlVVVJRCxcbiAgICAgICAgICAgICAgICAgICAgbW91bnRlZENoaWxkcmVuSW5mb01hcCxcbiAgICAgICAgICAgICAgICAgICAgbW91bnRlZENvbXBvbmVudHNJbmZvTWFwLFxuICAgICAgICAgICAgICAgICAgICBwcm9wZXJ0eU92ZXJyaWRlcyxcbiAgICAgICAgICAgICAgICAgICAgcmVtb3ZlZENvbXBvbmVudHMsXG4gICAgICAgICAgICAgICAgICAgIG9sZFByZWZhYk5vZGVEYXRhOiBvbGROb2RlRGF0YSxcbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGVzOiBhcHBsaWVkVGFyZ2V0T3ZlcnJpZGVzLFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfTtcblxuICAgICAgICAgICAgLy8g55uR5ZCs5LqL5Lu2XG4gICAgICAgICAgICBTZXJ2aWNlRXZlbnRzLm9uY2U8SUVkaXRvckV2ZW50cz4oJ2VkaXRvcjpyZWxvYWQnLCAoKSA9PiB7XG4gICAgICAgICAgICAgICAgZG9uZSgpO1xuICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgIC8vIOi2heaXtuWFnOW6lVxuICAgICAgICAgICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oJ1tkb0FwcGx5UHJlZmFiXSBlZGl0b3I6cmVsb2FkIOacquinpuWPkScpO1xuICAgICAgICAgICAgICAgIGRvbmUoKTtcbiAgICAgICAgICAgIH0sIFRJTUVPVVRfTVMpO1xuXG4gICAgICAgICAgICAvLyDkv53lrZjotYTmupBcbiAgICAgICAgICAgIFJwYy5nZXRJbnN0YW5jZSgpLnJlcXVlc3QoJ2Fzc2V0TWFuYWdlcicsICdzYXZlQXNzZXQnLCBbXG4gICAgICAgICAgICAgICAgaW5mby5zb3VyY2UsIHJldC5wcmVmYWJEYXRhLFxuICAgICAgICAgICAgXSkudGhlbigoKSA9PiB7XG4gICAgICAgICAgICAgICAgcHJlZmFiVXRpbHMucmVtb3ZlUHJlZmFiQXNzZXROb2RlSW5zdGFuY2VDYWNoZShwcmVmYWJJbmZvKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgdW5kb0FwcGx5UHJlZmFiKGFwcGx5UHJlZmFiSW5mbzogSUFwcGx5UHJlZmFiSW5mbykge1xuICAgICAgICBjb25zdCBub2RlID0gbm9kZU1nci5nZXROb2RlKGFwcGx5UHJlZmFiSW5mby5ub2RlVVVJRCk7XG4gICAgICAgIGlmICghbm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IG5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcHJlZmFiSW5zdGFuY2UgPSBwcmVmYWJJbmZvLmluc3RhbmNlO1xuICAgICAgICBpZiAoIXByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhc3NldCA9IHByZWZhYkluZm8uYXNzZXQ7XG5cbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgaW5mbyA9IGF3YWl0IFJwYy5nZXRJbnN0YW5jZSgpLnJlcXVlc3QoJ2Fzc2V0TWFuYWdlcicsICdxdWVyeUFzc2V0SW5mbycsIFthc3NldC5fdXVpZF0pO1xuICAgICAgICBpZiAoIWluZm8pIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGFzc2V0LmRhdGEgPSBhcHBseVByZWZhYkluZm8ub2xkUHJlZmFiTm9kZURhdGE7XG4gICAgICAgIGNvbnN0IGNvbnRlbnQgPSBFZGl0b3JFeHRlbmRzLnNlcmlhbGl6ZShhc3NldCk7XG5cbiAgICAgICAgcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuID0gW107XG5cbiAgICAgICAgY29uc3QgdGFyZ2V0TWFwID0gcHJlZmFiVXRpbHMuZ2V0VGFyZ2V0TWFwKG5vZGUpO1xuXG4gICAgICAgIGFwcGx5UHJlZmFiSW5mby5tb3VudGVkQ2hpbGRyZW5JbmZvTWFwLmZvckVhY2goKG9sZE5vZGVEYXRhOiBJTm9kZVByZWZhYkRhdGEsIGxvY2FsSUQ6IHN0cmluZ1tdKSA9PiB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXQgPSBQcmVmYWIuX3V0aWxzLmdldFRhcmdldChsb2NhbElELCB0YXJnZXRNYXApIGFzIE5vZGU7XG4gICAgICAgICAgICBpZiAoIXRhcmdldCkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgcHJlZmFiVXRpbHMuc2V0TW91bnRlZFJvb3QodGFyZ2V0LCBub2RlKTtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIHRhcmdldFsnX3ByZWZhYiddID0gb2xkTm9kZURhdGEucHJlZmFiSW5mbztcblxuICAgICAgICAgICAgaWYgKHRhcmdldC5wYXJlbnQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZUNoaWxkcmVuRGF0YSh0YXJnZXQucGFyZW50KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgYXBwbHlQcmVmYWJJbmZvLm1vdW50ZWRDb21wb25lbnRzSW5mb01hcC5mb3JFYWNoKChvbGRDb21wRGF0YTogSUNvbXBvbmVudFByZWZhYkRhdGEsIGxvY2FsSUQ6IHN0cmluZ1tdKSA9PiB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXQgPSBQcmVmYWIuX3V0aWxzLmdldFRhcmdldChsb2NhbElELCB0YXJnZXRNYXApIGFzIENvbXBvbmVudDtcbiAgICAgICAgICAgIGlmICghdGFyZ2V0KSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBwcmVmYWJVdGlscy5zZXRNb3VudGVkUm9vdCh0YXJnZXQsIG5vZGUpO1xuICAgICAgICAgICAgdGFyZ2V0Ll9fcHJlZmFiID0gb2xkQ29tcERhdGEucHJlZmFiSW5mbztcblxuICAgICAgICAgICAgaWYgKHRhcmdldC5ub2RlKSB7XG4gICAgICAgICAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLnVwZGF0ZU1vdW50ZWRDb21wb25lbnRzKHRhcmdldC5ub2RlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXMgPSBhcHBseVByZWZhYkluZm8ucHJvcGVydHlPdmVycmlkZXM7XG4gICAgICAgIHByZWZhYkluc3RhbmNlLnJlbW92ZWRDb21wb25lbnRzID0gYXBwbHlQcmVmYWJJbmZvLnJlbW92ZWRDb21wb25lbnRzO1xuICAgICAgICAvLyDlnLrmma/oioLngrnmiJYgcHJlZmFiIOi1hOa6kOS4reeahOagueiKgueCuVxuICAgICAgICBjb25zdCBzY2VuZVJvb3ROb2RlID0gU2VydmljZS5FZGl0b3IuZ2V0Um9vdE5vZGUoKTtcbiAgICAgICAgaWYgKHNjZW5lUm9vdE5vZGUpIHtcbiAgICAgICAgICAgIGNvbnN0IHNjZW5lUm9vdE5vZGVQcmVmYWJJbmZvID0gcHJlZmFiVXRpbHMuZ2V0UHJlZmFiKHNjZW5lUm9vdE5vZGUpO1xuICAgICAgICAgICAgaWYgKHNjZW5lUm9vdE5vZGVQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICAgICAgaWYgKCFzY2VuZVJvb3ROb2RlUHJlZmFiSW5mby50YXJnZXRPdmVycmlkZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgc2NlbmVSb290Tm9kZVByZWZhYkluZm8udGFyZ2V0T3ZlcnJpZGVzID0gW107XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIC8vIOi/mOWOn+agueiKgueCueeahHRhcmdldE92ZXJyaWRlXG4gICAgICAgICAgICAgICAgYXBwbHlQcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcz8uZm9yRWFjaCgob3ZlcnJpZGVJbmZvKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldE92ZXJyaWRlID0gbmV3IFRhcmdldE92ZXJyaWRlSW5mbygpO1xuICAgICAgICAgICAgICAgICAgICBpZiAob3ZlcnJpZGVJbmZvLnNvdXJjZVVVSUQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IG5vZGUgPSBub2RlTWdyLmdldE5vZGUob3ZlcnJpZGVJbmZvLnNvdXJjZVVVSUQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKG5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZS5zb3VyY2UgPSBub2RlO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBjb21wID0gY29tcE1nci5nZXRDb21wb25lbnQob3ZlcnJpZGVJbmZvLnNvdXJjZVVVSUQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjb21wKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRhcmdldE92ZXJyaWRlLnNvdXJjZSA9IGNvbXA7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUuc291cmNlSW5mbyA9IG92ZXJyaWRlSW5mby5zb3VyY2VJbmZvO1xuICAgICAgICAgICAgICAgICAgICBpZiAob3ZlcnJpZGVJbmZvLnRhcmdldFVVSUQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IG5vZGUgPSBub2RlTWdyLmdldE5vZGUob3ZlcnJpZGVJbmZvLnRhcmdldFVVSUQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKG5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZS50YXJnZXQgPSBub2RlO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBjb21wID0gY29tcE1nci5nZXRDb21wb25lbnQob3ZlcnJpZGVJbmZvLnRhcmdldFVVSUQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjb21wKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIFRPRE8g6L+Z6YeM5LiN5Y+v6IO95LuO57uE5Lu2566h55CG5Zmo5p+l5om+77yM5piv5Li65LuA5LmI6L+Z5LmI5YaZXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUudGFyZ2V0ID0gY29tcDtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0T3ZlcnJpZGUudGFyZ2V0SW5mbyA9IG92ZXJyaWRlSW5mby50YXJnZXRJbmZvO1xuICAgICAgICAgICAgICAgICAgICB0YXJnZXRPdmVycmlkZS5wcm9wZXJ0eVBhdGggPSBvdmVycmlkZUluZm8ucHJvcGVydHlQYXRoO1xuXG4gICAgICAgICAgICAgICAgICAgIHNjZW5lUm9vdE5vZGVQcmVmYWJJbmZvLnRhcmdldE92ZXJyaWRlcz8ucHVzaCh0YXJnZXRPdmVycmlkZSk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgUHJlZmFiLl91dGlscy5hcHBseVRhcmdldE92ZXJyaWRlcyhzY2VuZVJvb3ROb2RlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyDlnLrmma/kuK3kvb/nlKjnmoQgUHJlZmFiIOiKgueCueeahCBQcmVmYWJBc3NldCDlj5jliqjkvJrph43mlrAgbG9hZCDlnLrmma/vvIzmiYDku6XkuI3pnIDopoHljZXni6zljrvlj5jliqjoioLngrnkuobjgIJcbiAgICAgICAgYXdhaXQgUnBjLmdldEluc3RhbmNlKCkucmVxdWVzdCgnYXNzZXRNYW5hZ2VyJywgJ2NyZWF0ZUFzc2V0JywgW3tcbiAgICAgICAgICAgIHRhcmdldDogaW5mby5zb3VyY2UsXG4gICAgICAgICAgICBjb250ZW50OiBjb250ZW50IGFzIHN0cmluZyxcbiAgICAgICAgICAgIG92ZXJ3cml0ZTogdHJ1ZVxuICAgICAgICB9XSk7XG4gICAgICAgIC8vIGNjZS5TY2VuZUZhY2FkZU1hbmFnZXIuYWJvcnRTbmFwc2hvdCgpO1xuICAgIH1cblxuICAgIHB1YmxpYyB1cGRhdGVDaGlsZHJlbkRhdGEobm9kZTogTm9kZSkge1xuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWmguaenOW9k+WJjeato+WcqOenu+mZpCBNb3VudGVkQ2hpbGRyZW7vvIzliJnkuI3pnIDopoHmm7TmlrDov5nkuKrmlbDmja7kuoZcbiAgICAgICAgaWYgKHRoaXMuaXNSZW1vdmluZ01vdW50ZWRDaGlsZHJlbikge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuXG4gICAgICAgIC8vIOWmguaenOiKgueCueS4jeaYr+S4gOS4qlByZWZhYuWwseS4jeeUqOW+gOS4i+WkhOeQhuS6hlxuICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWmguaenOacgOWkluWxguacieS4gOS4qiBwcmVmYWJJbnN0YW5jZe+8jOWwseimgeiusOW9leWIsCBwcmVmYWJJbnN0YW5jZSDkuK3miJDkuLrkuIDkuKogbW91bnRlZENoaWxkcmVuLCDov5jpnIDopoHkv53or4Hpobrluo9cbiAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyA9IHByZWZhYlV0aWxzLmdldE91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8obm9kZSk7XG4gICAgICAgIGNvbnN0IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGU6IE5vZGUgfCBudWxsID0gb3V0TW9zdFByZWZhYkluc3RhbmNlSW5mby5vdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlO1xuICAgICAgICBpZiAoIW91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB0YXJnZXRQYXRoOiBzdHJpbmdbXSA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZUluZm8udGFyZ2V0UGF0aDtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBvdXRNb3N0UHJlZmFiSW5mbyA9IG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgY29uc3Qgb3V0TW9zdFByZWZhYkluc3RhbmNlOiBQcmVmYWJJbnN0YW5jZSB8IHVuZGVmaW5lZCA9IG91dE1vc3RQcmVmYWJJbmZvPy5pbnN0YW5jZTtcblxuICAgICAgICBpZiAoIW91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUgfHwgIW91dE1vc3RQcmVmYWJJbmZvIHx8ICFvdXRNb3N0UHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGFzc2V0Um9vdE5vZGUgPSBwcmVmYWJVdGlscy5nZXRQcmVmYWJBc3NldE5vZGVJbnN0YW5jZShvdXRNb3N0UHJlZmFiSW5mbyk7XG4gICAgICAgIGlmICghYXNzZXRSb290Tm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdGFyZ2V0UGF0aC5zcGxpY2UoMCwgMSk7IC8vIOS4jemcgOimgeWtmOacgOWkluWxgueahCBQcmVmYWJJbnN0YW5jZSDnmoQgZmlsZUlE77yM5pa55L6/IG92ZXJyaWRlIOWPr+S7peWcqCBQcmVmYWJJbnN0YW5jZSDlpI3liLblkI7lpI3nlKhcbiAgICAgICAgdGFyZ2V0UGF0aC5wdXNoKHByZWZhYkluZm8uZmlsZUlkKTtcbiAgICAgICAgY29uc3Qgbm9kZUluQXNzZXQ6IE5vZGUgfCBudWxsID0gcHJlZmFiVXRpbHMuZ2V0VGFyZ2V0KHRhcmdldFBhdGgsIGFzc2V0Um9vdE5vZGUpIGFzIE5vZGU7XG5cbiAgICAgICAgaWYgKCFub2RlSW5Bc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY2hpbGRyZW5GaWxlSURzID0gbm9kZUluQXNzZXQuY2hpbGRyZW4ubWFwKChjaGlsZCkgPT4ge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IGNoaWxkWydfcHJlZmFiJ107XG4gICAgICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChwcmVmYWJJbmZvLmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHByZWZhYkluZm8uaW5zdGFuY2UuZmlsZUlkO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcHJlZmFiSW5mby5maWxlSWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnN0IGFkZGVkQ2hpbGRyZW46IE5vZGVbXSA9IFtdO1xuXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbm9kZS5jaGlsZHJlbi5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY2hpbGROb2RlID0gbm9kZS5jaGlsZHJlbltpXTtcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkUHJlZmFiSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYihjaGlsZE5vZGUpO1xuICAgICAgICAgICAgY29uc3QgY2hpbGRQcmVmYWJJbnN0YW5jZSA9IGNoaWxkUHJlZmFiSW5mbz8uaW5zdGFuY2U7XG5cbiAgICAgICAgICAgIC8vIOWPr+S7peWGmeWFpSBtb3VudGVkQ2hpbGRyZW4g55qE5p2h5Lu277yaXG4gICAgICAgICAgICAvLyAxLiDmmK/kuIDkuKrmma7pgJroioLngrlcbiAgICAgICAgICAgIC8vIDIuIOaYr+S4gOS4quS4jeWcqOWIq+eahCBQcmVmYWIg6LWE5rqQ6YeM55qE5paw5aKe6IqC54K5XG4gICAgICAgICAgICBpZiAoIWNoaWxkUHJlZmFiSW5mbykge1xuICAgICAgICAgICAgICAgIGFkZGVkQ2hpbGRyZW4ucHVzaChjaGlsZE5vZGUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zdCBmaWxlSUQgPSBjaGlsZFByZWZhYkluc3RhbmNlID8gY2hpbGRQcmVmYWJJbnN0YW5jZS5maWxlSWQgOiBjaGlsZFByZWZhYkluZm8uZmlsZUlkO1xuICAgICAgICAgICAgICAgIGlmICghY2hpbGRyZW5GaWxlSURzLmluY2x1ZGVzKGZpbGVJRCkpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gMS4gbW91bnRlZFJvb3Qg5Li656m66KGo56S65Li65paw5Yqg55qE6IqC54K5XG4gICAgICAgICAgICAgICAgICAgIC8vIDIuIG1vdW50ZWRSb290IOS4jeS4uuepuumcgOimgeafpeeci+aYr+S4jeaYr+aMguWcqOi/meS4qiBQcmVmYWJJbnN0YW5jZSDoioLngrnkuIvnmoTvvIzlm6DkuLrlj6/og73mmK/mjILlnKjph4zlsYIgUHJlZmFiSW5zdGFuY2Ug6YeMLOi/memHjOWwseS4jeW6lOivpemHjeWkjea3u+WKoFxuICAgICAgICAgICAgICAgICAgICAvLyAzLiBtb3VudGVkUm9vdCDkuI3kuLrnqbrvvIzlubbkuJQgbW91bnRlZFJvb3Qg5LiN5pivIG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUg6ZyA6KaB6L+b6KGM5ZCM5q2l77yIZml4OiBodHRwczovL2dpdGh1Yi5jb20vY29jb3MvM2QtdGFza3MvaXNzdWVzLzE4NTE277yJXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IG1vdW50ZWRSb290ID0gcHJlZmFiVXRpbHMuZ2V0TW91bnRlZFJvb3QoY2hpbGROb2RlKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFtb3VudGVkUm9vdCB8fCBtb3VudGVkUm9vdCA9PT0gb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSB8fCBtb3VudGVkUm9vdCAhPT0gb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgYWRkZWRDaGlsZHJlbi5wdXNoKGNoaWxkTm9kZSk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBwcmVmYWJVdGlscy5maXJlQmVmb3JlQ2hhbmdlTXNnKG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUpO1xuICAgICAgICBpZiAoYWRkZWRDaGlsZHJlbi5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBjb25zdCBhZGRlZENoaWxkSW5mbyA9IHByZWZhYlV0aWxzLmdldFByZWZhYkluc3RhbmNlTW91bnRlZENoaWxkcmVuKG91dE1vc3RQcmVmYWJJbnN0YW5jZSwgdGFyZ2V0UGF0aCk7XG4gICAgICAgICAgICBhZGRlZENoaWxkSW5mby5ub2RlcyA9IGFkZGVkQ2hpbGRyZW47XG4gICAgICAgICAgICBhZGRlZENoaWxkSW5mby5ub2Rlcy5mb3JFYWNoKChjaGlsZE5vZGUpID0+IHtcbiAgICAgICAgICAgICAgICBwcmVmYWJVdGlscy5zZXRNb3VudGVkUm9vdChjaGlsZE5vZGUsIG91dE1vc3RQcmVmYWJJbnN0YW5jZU5vZGUpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG91dE1vc3RQcmVmYWJJbnN0YW5jZS5tb3VudGVkQ2hpbGRyZW4ubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICBjb25zdCBjaGlsZEluZm8gPSBvdXRNb3N0UHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuW2ldO1xuICAgICAgICAgICAgICAgIGlmIChjaGlsZEluZm8uaXNUYXJnZXQodGFyZ2V0UGF0aCkpIHtcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRJbmZvLm5vZGVzLmZvckVhY2goKGNoaWxkKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBwcmVmYWJVdGlscy5zZXRNb3VudGVkUm9vdChjaGlsZCwgdW5kZWZpbmVkKTtcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgICAgIG91dE1vc3RQcmVmYWJJbnN0YW5jZS5tb3VudGVkQ2hpbGRyZW4uc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUNoYW5nZU1zZyhvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGlzQ2lyY3VsYXJSZWZQcmVmYWJJbnN0YW5jZShjaGVja05vZGU6IE5vZGUsIHJvb3Q6IE5vZGUpIHtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBjaGVja1ByZWZhYkluZm8gPSBjaGVja05vZGVbJ19wcmVmYWInXTtcblxuICAgICAgICBpZiAoIWNoZWNrUHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY2hlY2tQcmVmYWJJbnN0YW5jZSA9IGNoZWNrUHJlZmFiSW5mby5pbnN0YW5jZTtcbiAgICAgICAgaWYgKCFjaGVja1ByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoY2hlY2tOb2RlID09PSByb290KSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBmdW5jdGlvbiBjaGVja1ByZWZhYkFzc2V0RXF1YWwobm9kZUE6IE5vZGUsIG5vZGVCOiBOb2RlKSB7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCBwcmVmYWJJbmZvQSA9IG5vZGVBWydfcHJlZmFiJ107XG4gICAgICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZUEgPSBwcmVmYWJJbmZvQT8uaW5zdGFuY2U7XG5cbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGNvbnN0IHByZWZhYkluZm9CID0gbm9kZUJbJ19wcmVmYWInXTtcbiAgICAgICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlQiA9IHByZWZhYkluZm9CPy5pbnN0YW5jZTtcblxuICAgICAgICAgICAgaWYgKHByZWZhYkluc3RhbmNlQSAmJiBwcmVmYWJJbnN0YW5jZUIgJiYgcHJlZmFiSW5mb0E/LmFzc2V0Py5fdXVpZCA9PT0gcHJlZmFiSW5mb0I/LmFzc2V0Py5fdXVpZCkge1xuICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoY2hlY2tQcmVmYWJBc3NldEVxdWFsKGNoZWNrTm9kZSwgcm9vdCkpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IHBhcmVudCA9IGNoZWNrTm9kZS5wYXJlbnQ7XG4gICAgICAgIGlmICghcGFyZW50KSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICB3aGlsZSAocGFyZW50ICYmIHBhcmVudCAhPT0gcm9vdCkge1xuICAgICAgICAgICAgaWYgKGNoZWNrUHJlZmFiQXNzZXRFcXVhbChjaGVja05vZGUsIHBhcmVudCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcHVibGljIGNhbkJlTWFkZVRvUHJlZmFiQXNzZXQobm9kZTogTm9kZSk6IGJvb2xlYW4ge1xuICAgICAgICBsZXQgaGFzVGVycmFpbiA9IGZhbHNlO1xuICAgICAgICBsZXQgaGFzTmVzdGVkUHJlZmFiID0gZmFsc2U7XG4gICAgICAgIG5vZGUud2FsaygodGFyZ2V0OiBOb2RlKSA9PiB7XG4gICAgICAgICAgICBpZiAodGFyZ2V0LmdldENvbXBvbmVudChUZXJyYWluKSkge1xuICAgICAgICAgICAgICAgIGhhc1RlcnJhaW4gPSB0cnVlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodGhpcy5pc0NpcmN1bGFyUmVmUHJlZmFiSW5zdGFuY2UodGFyZ2V0LCBub2RlKSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihgQ2lyY3VsYXIgcmVmZXJlbmNlIHByZWZhYiBjaGVja2VkOiBbJHt0YXJnZXQubmFtZX1dYCk7XG4gICAgICAgICAgICAgICAgaGFzTmVzdGVkUHJlZmFiID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgaWYgKGhhc1RlcnJhaW4pIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybignQ2FuXFwndCBjcmVhdGUgcHJlZmFiQXNzZXQgZnJvbSBhIG5vZGUgdGhhdCBjb250YWlucyB0ZXJyYWluJyk7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoaGFzTmVzdGVkUHJlZmFiKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oJ0NhblxcJ3QgY3JlYXRlIHByZWZhYkFzc2V0IGZyb20gYSBub2RlIHRoYXQgY29udGFpbnMgY2lyY3VsYXIgcmVmZXJlbmNlIHByZWZhYicpO1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5LuO5LiA5Liq6IqC54K555Sf5oiQ5LiA5LiqIFByZWZhYkFzc2V0XG4gICAgICogQHBhcmFtIG5vZGVVVUlEXG4gICAgICogQHBhcmFtIHVybFxuICAgICAqIEBwYXJhbSBvcHRpb25zXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGNyZWF0ZVByZWZhYkFzc2V0RnJvbU5vZGUobm9kZVVVSUQ6IHN0cmluZywgdXJsOiBzdHJpbmcsIG9wdGlvbnMgPSB7IHVuZG86IHRydWUsIG92ZXJ3cml0ZTogdHJ1ZSB9KSB7XG4gICAgICAgIGNvbnN0IG5vZGUgPSBub2RlTWdyLmdldE5vZGUobm9kZVVVSUQpO1xuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBwcmVmYWJVdGlscy5nZXRQcmVmYWIobm9kZSk7XG5cbiAgICAgICAgaWYgKHByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIGNvbnN0IHsgb3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSB9ID0gcHJlZmFiVXRpbHMuZ2V0T3V0TW9zdFByZWZhYkluc3RhbmNlSW5mbyhub2RlKTtcbiAgICAgICAgICAgIC8vIOaYr+S4gOS4qiBQcmVmYWJBc3NldCDkuK3nmoTlrZDoioLngrnlubbkuJQgUHJlZmFiQXNzZXQg6KKr5a6e5L6L5YyW5LqGXG4gICAgICAgICAgICBpZiAob3V0TW9zdFByZWZhYkluc3RhbmNlTm9kZSAhPT0gbm9kZSAmJiBub2RlLmlzQ2hpbGRPZihvdXRNb3N0UHJlZmFiSW5zdGFuY2VOb2RlKSAmJiAhcHJlZmFiVXRpbHMuZ2V0TW91bnRlZFJvb3Qobm9kZSkpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oJ2NhblxcJ3QgY3JlYXRlIHByZWZhYkFzc2V0IGZyb20gYSBwcmVmYWJOb2RlIGluc2lkZSBhIHByZWZhYkluc3RhbmNlJyk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyDmi5bmi73pooTliLbkvZPml7bvvIzpnIDopoHmm7TmlrDmiYDmnInnmoQgcHJvcGVydHlPdmVycmlkZXMgIzE3NjIyXG4gICAgICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IHByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgICAgICBpZiAocHJlZmFiSW5zdGFuY2UpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmFwcGx5UHJvcGVydHlPdmVycmlkZXMobm9kZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIXRoaXMuY2FuQmVNYWRlVG9QcmVmYWJBc3NldChub2RlKSkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCByZXQgPSBwcmVmYWJVdGlscy5nZW5lcmF0ZVByZWZhYkRhdGFGcm9tTm9kZShub2RlKTtcbiAgICAgICAgaWYgKCFyZXQpIHJldHVybiBudWxsO1xuXG4gICAgICAgIC8vIOWmguaenOacrOi6q+WwseaYr+S4gOS4qiBwcmVmYWLkuobvvIzpgqPlsLHlhYjku47oh6rliqjnm5HlkKzlj5jliqjnmoTliJfooajliKDpmaTvvIznrYnlkI7pnaIgbGluayDlrozlho0gc29mdFJlbG9hZFxuICAgICAgICBpZiAocHJlZmFiSW5mbyAmJiBwcmVmYWJJbmZvLmFzc2V0KSB7XG4gICAgICAgICAgICB0aGlzLmFzc2V0VG9Ob2Rlc01hcC5kZWxldGUocHJlZmFiSW5mby5hc3NldC5fdXVpZCk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhc3NldCA9IGF3YWl0IFJwYy5nZXRJbnN0YW5jZSgpLnJlcXVlc3QoJ2Fzc2V0TWFuYWdlcicsICdjcmVhdGVBc3NldCcsIFt7XG4gICAgICAgICAgICB0YXJnZXQ6IHVybCxcbiAgICAgICAgICAgIGNvbnRlbnQ6IHJldC5wcmVmYWJEYXRhLFxuICAgICAgICAgICAgb3ZlcndyaXRlOiBvcHRpb25zLm92ZXJ3cml0ZSxcbiAgICAgICAgfV0pO1xuICAgICAgICBsZXQgYXNzZXRSb290Tm9kZTogTm9kZSB8IG51bGwgPSBudWxsO1xuICAgICAgICBpZiAoYXNzZXQpIHtcbiAgICAgICAgICAgIGxldCB1bmRvSUQ7XG4gICAgICAgICAgICBsZXQgY29tbWFuZDtcbiAgICAgICAgICAgIGNvbnN0IHBhcmVudCA9IG5vZGUucGFyZW50O1xuICAgICAgICAgICAgaWYgKG9wdGlvbnMudW5kbyAmJiBwYXJlbnQpIHtcbiAgICAgICAgICAgICAgICAvLyBjb21tYW5kID0gbmV3IENyZWF0ZVByZWZhYkNvbW1hbmQoKTtcbiAgICAgICAgICAgICAgICAvLyB1bmRvSUQgPSBjY2UuU2NlbmVGYWNhZGVNYW5hZ2VyLmJlZ2luUmVjb3JkaW5nKG5vZGVVVUlELCB7IGN1c3RvbUNvbW1hbmQ6IGNvbW1hbmQgfSk7XG4gICAgICAgICAgICAgICAgLy8gY29tbWFuZC51bmRvRGF0YSA9IG5ldyBNYXAoKTtcbiAgICAgICAgICAgICAgICAvLyBjb21tYW5kLnVuZG9EYXRhLnNldChwYXJlbnQudXVpZCwgY2NlLkR1bXAuZW5jb2RlLmVuY29kZU5vZGUocGFyZW50KSk7XG4gICAgICAgICAgICAgICAgLy8gY29tbWFuZC51bmRvRGF0YS5zZXQobm9kZVVVSUQsIGNjZS5EdW1wLmVuY29kZS5lbmNvZGVOb2RlKG5vZGUpKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgYXNzZXRSb290Tm9kZSA9IGF3YWl0IHRoaXMucmVwbGFjZU5ld1ByZWZhYkFzc2V0V2l0aENsZWFyZWRSZWZlcmVuY2Uobm9kZSwgYXNzZXQudXVpZCwgcmV0LmNsZWFyZWRSZWZlcmVuY2UpO1xuXG4gICAgICAgICAgICBpZiAodW5kb0lEICYmIGNvbW1hbmQgJiYgcGFyZW50KSB7XG4gICAgICAgICAgICAgICAgLy8gY29tbWFuZC5yZWRvRGF0YSA9IG5ldyBNYXAoKTtcbiAgICAgICAgICAgICAgICAvLyBjb21tYW5kLnJlZG9EYXRhLnNldChwYXJlbnQudXVpZCwgY2NlLkR1bXAuZW5jb2RlLmVuY29kZU5vZGUocGFyZW50KSk7XG4gICAgICAgICAgICAgICAgLy8gY29tbWFuZC5yZWRvRGF0YS5zZXQoYXNzZXRSb290Tm9kZS51dWlkLCBjY2UuRHVtcC5lbmNvZGUuZW5jb2RlTm9kZShhc3NldFJvb3ROb2RlKSk7XG4gICAgICAgICAgICAgICAgLy8gY2NlLlNjZW5lRmFjYWRlTWFuYWdlci5lbmRSZWNvcmRpbmcodW5kb0lEKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBhc3NldFJvb3ROb2RlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqICDlupTnlKjooqvmuIXnkIbmjonnmoTlvJXnlKjmlbDmja5cbiAgICAgKiBAcGFyYW0gbm9kZSDpooTliLbkvZPlrp7kvovoioLngrlcbiAgICAgKiBAcGFyYW0gY2xlYXJlZFJlZmVyZW5jZSDooqvmuIXnkIbmjonnmoTlvJXnlKjmlbDmja5cbiAgICAgKi9cbiAgICBwdWJsaWMgcmVzdG9yZUNsZWFyZWRSZWZlcmVuY2Uobm9kZTogTm9kZSwgY2xlYXJlZFJlZmVyZW5jZTogUmVjb3JkPHN0cmluZywgYW55Pikge1xuICAgICAgICBjb25zdCB0YXJnZXRNYXAgPSB7fTtcbiAgICAgICAgUHJlZmFiLl91dGlscy5nZW5lcmF0ZVRhcmdldE1hcChub2RlLCB0YXJnZXRNYXAsIHRydWUpO1xuXG4gICAgICAgIC8vIOWmguaenOaLluaLveeahOaYr+aZrumAmuiKgueCue+8jOi/mOWOn+W8leeUqOWQju+8jOimgeabtOaWsCBwcm9wZXJ0eU92ZXJyaWRlcy90YXJnZXRPdmVycmlkZSDkv6Hmga9cbiAgICAgICAgLy8g5aaC5p6c5ouW5ou955qE5piv6aKE5Yi25L2T77yM55Sx5LqO5pWw5o2u5bey57uP5a2Y5Zyo77yM5omA5Lul5Y+v5Lul5LiN55So5pu05pawXG4gICAgICAgIGZvciAoY29uc3QgZmlsZUlEIGluIGNsZWFyZWRSZWZlcmVuY2UpIHtcbiAgICAgICAgICAgIGNvbnN0IGRhdGEgPSBjbGVhcmVkUmVmZXJlbmNlW2ZpbGVJRF07XG4gICAgICAgICAgICBjb25zdCBsb2NhbElEcyA9IFtkYXRhLmNvbXBvbmVudF07XG4gICAgICAgICAgICBjb25zdCBjb21wID0gUHJlZmFiLl91dGlscy5nZXRUYXJnZXQobG9jYWxJRHMsIHRhcmdldE1hcCkgYXMgQ29tcG9uZW50O1xuICAgICAgICAgICAgaWYgKGNvbXApIHtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlIOmHjeaWsOi1i+WAvFxuICAgICAgICAgICAgICAgIGNvbXBbZGF0YS5wYXRoXSA9IGRhdGEudmFsdWU7XG4gICAgICAgICAgICAgICAgLy8g5pu05pawIG5vZGUg5pWw5o2uXG4gICAgICAgICAgICAgICAgY29uc3Qgbm9kZSA9IGNvbXAubm9kZTtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmRleCA9IGNvbXAubm9kZS5jb21wb25lbnRzLmluZGV4T2YoY29tcCk7XG4gICAgICAgICAgICAgICAgY29uc3Qgb3B0OiBJQ2hhbmdlTm9kZU9wdGlvbnMgPSB7XG4gICAgICAgICAgICAgICAgICAgIHByb3BQYXRoOiBgX19jb21wc19fLiR7aW5kZXh9LiR7ZGF0YS5wYXRofWAsXG4gICAgICAgICAgICAgICAgICAgIHR5cGU6IE5vZGVFdmVudFR5cGUuU0VUX1BST1BFUlRZLFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgLy8g6L+Z5Liq5pa55rOV5Lya5pu05pawIHByb3BlcnR5T3ZlcnJpZGVzL3RhcmdldE92ZXJyaWRlIOS/oeaBr1xuICAgICAgICAgICAgICAgIHRoaXMub25Ob2RlQ2hhbmdlZEluR2VuZXJhbE1vZGUobm9kZSwgb3B0LCBTZXJ2aWNlLkVkaXRvci5nZXRSb290Tm9kZSgpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiDmm7TmlrDpooTliLbkvZPotYTmupDlkI4s5pu/5o2i5Zy65pmv5Lit55qE6aKE5Yi25L2T5a6e5L6LLOW5tui/mOWOn+iiq+a4heeQhuaOieeahOW8leeUqOaVsOaNrlxuICAgICAqIEBwYXJhbSBub2RlIOW+heabv+aNoueahOiKgueCuVxuICAgICAqIEBwYXJhbSBwcmVmYWJBc3NldCDmlrDnmoTpooTliLbkvZPotYTmupAgdXVpZFxuICAgICAqIEBwYXJhbSBjbGVhcmVkUmVmZXJlbmNlIOiiq+a4hemZpOeahOWvueWklumDqOiKgueCueeahOW8leeUqOaVsOaNrlxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyByZXBsYWNlTmV3UHJlZmFiQXNzZXRXaXRoQ2xlYXJlZFJlZmVyZW5jZShub2RlOiBOb2RlLCBwcmVmYWJBc3NldDogc3RyaW5nLCBjbGVhcmVkUmVmZXJlbmNlOiBSZWNvcmQ8c3RyaW5nLCBhbnk+KSB7XG4gICAgICAgIC8vIOenu+mZpOWOn+adpeeahCBub2RlLOWKoOi9veaWsOeahOmihOWItuS9k+S9nOS4uuWtkOiKgueCuVxuICAgICAgICBjb25zdCBwYXJlbnQgPSBub2RlLnBhcmVudDtcbiAgICAgICAgaWYgKHBhcmVudCkge1xuICAgICAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUJlZm9yZUNoYW5nZU1zZyhwYXJlbnQpO1xuICAgICAgICAgICAgY29uc3QgaW5kZXggPSBub2RlLmdldFNpYmxpbmdJbmRleCgpO1xuICAgICAgICAgICAgY29uc3QgcHJlZmFiID0gYXdhaXQgcHJvbWlzaWZ5KGFzc2V0TWFuYWdlci5sb2FkQW55KShwcmVmYWJBc3NldCk7XG4gICAgICAgICAgICBjb25zdCBhc3NldFJvb3ROb2RlID0gaW5zdGFudGlhdGUocHJlZmFiKTtcbiAgICAgICAgICAgIGlmICghYXNzZXRSb290Tm9kZVsnX3ByZWZhYiddLmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgYXNzZXRSb290Tm9kZVsnX3ByZWZhYiddLmluc3RhbmNlID0gcHJlZmFiVXRpbHMuY3JlYXRlUHJlZmFiSW5zdGFuY2UoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChub2RlWydfcHJlZmFiJ10gJiYgbm9kZVsnX3ByZWZhYiddLmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgYXNzZXRSb290Tm9kZVsnX3ByZWZhYiddLmluc3RhbmNlLmZpbGVJZCA9IG5vZGVbJ19wcmVmYWInXS5pbnN0YW5jZS5maWxlSWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmNyZWF0ZVJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMoYXNzZXRSb290Tm9kZSk7XG4gICAgICAgICAgICAvLyDlkIzmraUgUHJvcGVydHlPdmVycmlkZXNcbiAgICAgICAgICAgIHRoaXMuc3luY1Byb3BlcnR5T3ZlcnJpZGVzKGFzc2V0Um9vdE5vZGUsIFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCkgYXMgTm9kZSk7XG5cbiAgICAgICAgICAgIHRoaXMucmVzdG9yZUNsZWFyZWRSZWZlcmVuY2UoYXNzZXRSb290Tm9kZSwgY2xlYXJlZFJlZmVyZW5jZSk7XG5cbiAgICAgICAgICAgIG5vZGUucGFyZW50ID0gbnVsbDtcbiAgICAgICAgICAgIHBhcmVudC5pbnNlcnRDaGlsZChhc3NldFJvb3ROb2RlLCBpbmRleCk7XG4gICAgICAgICAgICBwcmVmYWJVdGlscy5maXJlQ2hhbmdlTXNnKHBhcmVudCk7XG4gICAgICAgICAgICByZXR1cm4gYXNzZXRSb290Tm9kZTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWwhuS4gOS4qiBub2RlIOS4juS4gOS4qiBwcmVmYWIg5YWz6IGU5Yiw5LiA6LW3XG4gICAgICogQHBhcmFtIG5vZGVVVUlEXG4gICAgICogQHBhcmFtIHsqfSBhc3NldFV1aWQg5YWz6IGU55qE6LWE5rqQXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGxpbmtOb2RlV2l0aFByZWZhYkFzc2V0KG5vZGVVVUlEOiBzdHJpbmcgfCBOb2RlLCBhc3NldFV1aWQ6IHN0cmluZyB8IGFueSkge1xuICAgICAgICBsZXQgbm9kZTogTm9kZSB8IG51bGwgPSBudWxsO1xuICAgICAgICBpZiAodHlwZW9mIG5vZGVVVUlEID09PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgbm9kZSA9IG5vZGVNZ3IuZ2V0Tm9kZShub2RlVVVJRCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBub2RlID0gbm9kZVVVSUQ7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBhc3NldDogYW55ID0gYXNzZXRVdWlkO1xuICAgICAgICBpZiAodHlwZW9mIGFzc2V0VXVpZCA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIC8vIGFzc2V0ID0gY2NlLnByZWZhYlV0aWwuc2VyaWFsaXplLmFzQXNzZXQoYXNzZXRVdWlkKTtcbiAgICAgICAgICAgIGFzc2V0ID0gYXdhaXQgcHJvbWlzaWZ5KGFzc2V0TWFuYWdlci5sb2FkQW55KShhc3NldFV1aWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgYXNzZXQgJHthc3NldFV1aWR9IGRvZXNuJ3QgZXhpc3RgKTtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGFzc2V0Um9vdE5vZGUgPSBhc3NldC5kYXRhO1xuICAgICAgICBpZiAoIWFzc2V0Um9vdE5vZGUgfHwgIWFzc2V0Um9vdE5vZGVbJ19wcmVmYWInXSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUJlZm9yZUNoYW5nZU1zZyhub2RlKTtcblxuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGxldCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHByZWZhYkluZm8gPSBuZXcgUHJlZmFiSW5mbygpO1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgbm9kZVsnX3ByZWZhYiddID0gcHJlZmFiSW5mbztcbiAgICAgICAgfVxuXG4gICAgICAgIHByZWZhYlV0aWxzLnJlbW92ZVByZWZhYkFzc2V0Tm9kZUluc3RhbmNlQ2FjaGUocHJlZmFiSW5mbyk7XG4gICAgICAgIGlmICghcHJlZmFiSW5mby5pbnN0YW5jZSkge1xuICAgICAgICAgICAgY29uc3QgcHJlZmFiSW5zdGFuY2UgPSBwcmVmYWJVdGlscy5jcmVhdGVQcmVmYWJJbnN0YW5jZSgpO1xuXG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuICAgICAgICAgICAgaWYgKHByZWZhYkluZm8pIHtcbiAgICAgICAgICAgICAgICAvLyBUQkQg5b2TIHByZWZhYkluZm8g5piv5paw5bu655qE5pe25YCZ77yMcm9vdCDkvJrkuLrnqbpcbiAgICAgICAgICAgICAgICBwcmVmYWJJbnN0YW5jZS5wcmVmYWJSb290Tm9kZSA9IHByZWZhYkluZm8ucm9vdDtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgcHJlZmFiSW5mby5pbnN0YW5jZSA9IHByZWZhYkluc3RhbmNlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcHJlZmFiVXRpbHMucmVtb3ZlTW91bnRlZFJvb3RJbmZvKG5vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5b2T5YmN5qC56IqC54K555qEIGZpbGVJZCDlkIzmraXkuLogUHJlZmFiQXNzZXQg5qC56IqC54K555qEIGZpbGVJZCDlkI7vvIzlho3liJvlu7rpu5jorqTmoLnoioLngrnnmoQgUHJvcGVydHlPdmVycmlkZVxuICAgICAgICBwcmVmYWJJbmZvLmZpbGVJZCA9IGFzc2V0Um9vdE5vZGVbJ19wcmVmYWInXS5maWxlSWQ7XG4gICAgICAgIHByZWZhYkluZm8ucm9vdCA9IG5vZGU7XG4gICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gcHJlZmFiSW5mbz8uaW5zdGFuY2U7XG4gICAgICAgIGlmIChwcmVmYWJJbmZvICYmIHByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICB0aGlzLmNyZWF0ZVJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMobm9kZSk7XG4gICAgICAgICAgICAvLyDljrvmjonouqvkuIrnmoTlkITnp40gb3ZlcnJpZGUs5Lul5L6/6YeN5paw5Yqg6L295pe25a6M5YWo55SoIFByZWZhYkFzc2V0IOeahOaVsOaNrlxuICAgICAgICAgICAgcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuID0gW107XG4gICAgICAgICAgICB0aGlzLnJlbW92ZU1vZGlmaWVkUHJvcGVydHlPdmVycmlkZXMocHJlZmFiSW5zdGFuY2UsIHByZWZhYkluZm8uZmlsZUlkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgcHJlZmFiSW5mby5hc3NldCA9IGFzc2V0O1xuXG4gICAgICAgIHByZWZhYlV0aWxzLmZpcmVDaGFuZ2VNc2cobm9kZSk7XG5cbiAgICAgICAgLy8g5bCGIFByZWZhYkFzc2V0IOS4reeahCBQcmVmYWJJbmZvIOWQjOatpeWIsOW9k+WJjeimgSBsaW5rIOeahOiKgueCueS4ilxuICAgICAgICAvLyDov5nph4zkuLrkuoYgVW5kbyDog73mraPluLjlt6XkvZzvvIzkuI3kvb/nlKggc29mdFJlbG9hZCDnmoTmlrnlvI/vvIzpnIDopoHms6jmhI/lpITnkIblpb3mlbDmja7nmoTkuIDoh7TmgKdcbiAgICAgICAgdGhpcy5zeW5jUHJlZmFiSW5mbyhhc3NldFJvb3ROb2RlLCBub2RlLCBub2RlKTtcblxuICAgICAgICB0aGlzLmNoZWNrVG9BZGRQcmVmYWJBc3NldE1hcChub2RlKTtcblxuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmiorltYzlpZfpooTliLbkvZPnmoQgUHJvcGVydHlPdmVycmlkZXMg5L+h5oGv5pu05paw5Yiw5paw55qE6aKE5Yi25L2T5a6e5L6L5LiKXG4gICAgICogQHBhcmFtIHByZWZhYk5vZGUg5b6F5ZCM5q2l55qE6aKE5Yi25L2T6IqC54K5XG4gICAgICogQHBhcmFtIHJvb3ROb2RlIOW4puacieaJgOaciemihOWItuS9k+WunuS+i+S/oeaBr+eahOagueiKgueCuVxuICAgICAqL1xuICAgIHB1YmxpYyBzeW5jUHJvcGVydHlPdmVycmlkZXMocHJlZmFiTm9kZTogTm9kZSwgcm9vdE5vZGU6IE5vZGUpIHtcbiAgICAgICAgLy8gY29sbGVjdEluc3RhbmNlT2ZSb290XG4gICAgICAgIGNvbnN0IHJvb3RzOiBOb2RlW10gPSBbXTtcbiAgICAgICAgcHJlZmFiVXRpbHMuZmluZE91dG1vc3RQcmVmYWJJbnN0YW5jZU5vZGVzKHJvb3ROb2RlIGFzIE5vZGUsIHJvb3RzKTtcblxuICAgICAgICBpZiAocm9vdHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgLy8gY29sbGVjdEluc3RhbmNlT2ZQcmVmYWJcbiAgICAgICAgICAgIGNvbnN0IGluc3RhbmNlTm9kZXMgPSBuZXcgTWFwKCk7XG4gICAgICAgICAgICBwcmVmYWJOb2RlLndhbGsoKGNoaWxkOiBhbnkpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoY2hpbGRbJ19wcmVmYWInXSAmJiBjaGlsZFsnX3ByZWZhYiddLmluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgICAgIGluc3RhbmNlTm9kZXMuc2V0KGNoaWxkWydfcHJlZmFiJ10uaW5zdGFuY2UuZmlsZUlkLCBjaGlsZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgIC8vIHN5bmMgcHJvcGVydHkgb3ZlcnJpZGVzXG4gICAgICAgICAgICBmb3IgKGxldCBpbmRleCA9IHJvb3RzLmxlbmd0aCAtIDE7IGluZGV4ID49IDA7IGluZGV4LS0pIHtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IHJvb3RzW2luZGV4XVsnX3ByZWZhYiddO1xuICAgICAgICAgICAgICAgIGNvbnN0IGluc3RhbmNlRmlsZUlkID0gcHJlZmFiSW5mbz8uaW5zdGFuY2U/LmZpbGVJZDtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0RmlsZUlkID0gcHJlZmFiTm9kZVsnX3ByZWZhYiddLmluc3RhbmNlPy5maWxlSWQ7XG4gICAgICAgICAgICAgICAgaWYgKGluc3RhbmNlTm9kZXMuaGFzKGluc3RhbmNlRmlsZUlkKSAmJiBwcmVmYWJJbmZvPy5pbnN0YW5jZSAmJiBwcmVmYWJJbmZvLmluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0UHJvcE92ZXJyaWRlcyA9IHByZWZhYk5vZGVbJ19wcmVmYWInXS5pbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcztcbiAgICAgICAgICAgICAgICAgICAgcHJlZmFiSW5mby5pbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcy5mb3JFYWNoKChwcm9wczogUHJvcGVydHlPdmVycmlkZUluZm8pID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOmDqOWIhuS/neeVmeWxnuaAp+S4jemcgOimgemHjeWkjeWkhOeQhlxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCF0aGlzLmlzUmVzZXJ2ZWRQcm9wZXJ0eU92ZXJyaWRlcyhwcm9wcywgcHJlZmFiSW5mby5maWxlSWQpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdGFyZ2V0UHJvcE92ZXJyaWRlcy5wdXNoKHByb3BzKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGluc3RhbmNlRmlsZUlkICE9PSB0YXJnZXRGaWxlSWQgJiYgaW5zdGFuY2VGaWxlSWQgJiYgcHJvcHMudGFyZ2V0SW5mbz8ubG9jYWxJRFswXSAhPT0gaW5zdGFuY2VGaWxlSWQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcHJvcHMudGFyZ2V0SW5mbz8ubG9jYWxJRC51bnNoaWZ0KGluc3RhbmNlRmlsZUlkKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIOmcgOimgeabtOaWsOWxnuaAp1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0TWFwID0ge307XG4gICAgICAgICAgICBQcmVmYWIuX3V0aWxzLmdlbmVyYXRlVGFyZ2V0TWFwKHByZWZhYk5vZGUsIHRhcmdldE1hcCwgdHJ1ZSk7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBQcmVmYWIuX3V0aWxzLmFwcGx5UHJvcGVydHlPdmVycmlkZXMocHJlZmFiTm9kZSwgcHJlZmFiTm9kZVsnX3ByZWZhYiddLmluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzLCB0YXJnZXRNYXApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLy8g5bCGIFByZWZhYkFzc2V0IOS4reeahCBQcmVmYWIg5L+h5oGv5ZCM5q2l5Yiw5b2T5YmN55qE6IqC54K55LiKXG4gICAgcHVibGljIHN5bmNQcmVmYWJJbmZvKGFzc2V0Tm9kZTogTm9kZSwgZHN0Tm9kZTogTm9kZSwgcm9vdE5vZGU6IE5vZGUpIHtcbiAgICAgICAgaWYgKCFhc3NldE5vZGUgfHwgIWRzdE5vZGUgfHwgIXJvb3ROb2RlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICAvLyBAdHMtaWdub3JlIG1lbWJlciBhY2Nlc3NcbiAgICAgICAgY29uc3Qgc3JjUHJlZmFiSW5mbyA9IGFzc2V0Tm9kZVsnX3ByZWZhYiddO1xuXG4gICAgICAgIGlmICghc3JjUHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUJlZm9yZUNoYW5nZU1zZyhkc3ROb2RlKTtcblxuICAgICAgICAvLyBAdHMtaWdub3JlIG1lbWJlciBhY2Nlc3NcbiAgICAgICAgaWYgKCFkc3ROb2RlWydfcHJlZmFiJ10pIHtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmUgbWVtYmVyIGFjY2Vzc1xuICAgICAgICAgICAgZHN0Tm9kZVsnX3ByZWZhYiddID0gbmV3IFByZWZhYkluZm8oKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEB0cy1pZ25vcmUgbWVtYmVyIGFjY2Vzc1xuICAgICAgICBjb25zdCBkc3RQcmVmYWJJbmZvID0gZHN0Tm9kZVsnX3ByZWZhYiddO1xuXG4gICAgICAgIGlmICghZHN0UHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5bWM5aWX55qEIHByZWZhYiDlrZDoioLngrnlj6rpnIDopoHlkIzmraXkuIDkuIvmlrDnmoQgYXNzZXQg5ZKMIHByZWZhYlJvb3ROb2RlIOWwseWlveS6hlxuICAgICAgICBpZiAoZHN0UHJlZmFiSW5mby5pbnN0YW5jZSAmJiBkc3ROb2RlICE9PSByb290Tm9kZSkge1xuICAgICAgICAgICAgZHN0UHJlZmFiSW5mby5hc3NldCA9IHNyY1ByZWZhYkluZm8uYXNzZXQ7XG4gICAgICAgICAgICBkc3RQcmVmYWJJbmZvLmluc3RhbmNlLnByZWZhYlJvb3ROb2RlID0gcm9vdE5vZGU7XG4gICAgICAgICAgICBwcmVmYWJVdGlscy5maXJlQ2hhbmdlTXNnKGRzdE5vZGUpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgZHN0UHJlZmFiSW5mby5maWxlSWQgPSBzcmNQcmVmYWJJbmZvLmZpbGVJZDtcbiAgICAgICAgZHN0UHJlZmFiSW5mby5hc3NldCA9IHNyY1ByZWZhYkluZm8uYXNzZXQ7XG4gICAgICAgIGRzdFByZWZhYkluZm8ucm9vdCA9IHJvb3ROb2RlO1xuXG4gICAgICAgIGlmIChhc3NldE5vZGUuY29tcG9uZW50cy5sZW5ndGggIT09IGRzdE5vZGUuY29tcG9uZW50cy5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ1ByZWZhYiBDb21wb25lbnQgZG9lc25cXCd0IG1hdGNoJyk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICAvLyBjb3B5IGNvbXBvbmVudCBmaWxlSURcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhc3NldE5vZGUuY29tcG9uZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3Qgc3JjQ29tcCA9IGFzc2V0Tm9kZS5jb21wb25lbnRzW2ldO1xuICAgICAgICAgICAgY29uc3QgZHN0Q29tcCA9IGRzdE5vZGUuY29tcG9uZW50c1tpXTtcbiAgICAgICAgICAgIGlmIChzcmNDb21wICYmIHNyY0NvbXAuX19wcmVmYWIgJiYgZHN0Q29tcCkge1xuICAgICAgICAgICAgICAgIGlmICghZHN0Q29tcC5fX3ByZWZhYikge1xuICAgICAgICAgICAgICAgICAgICBkc3RDb21wLl9fcHJlZmFiID0gbmV3IENvbXBQcmVmYWJJbmZvKCk7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgZHN0Q29tcC5fX3ByZWZhYiEuZmlsZUlkID0gc3JjQ29tcC5fX3ByZWZhYi5maWxlSWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBwcmVmYWJVdGlscy5maXJlQ2hhbmdlTXNnKGRzdE5vZGUpO1xuXG4gICAgICAgIC8vIOmcgOimgeWJlOmZpOaOieengeaciSBOb2RlIOeahOW9seWTjVxuICAgICAgICAvLyDlubbkuJTlgYforr7pmaTljrvnp4HmnInoioLngrnlkI7vvIxjaGlsZHJlbiDpobrluo/lkozljp/mnaXkuIDoh7RcbiAgICAgICAgY29uc3QgZHN0Q2hpbGRyZW46IE5vZGVbXSA9IFtdO1xuICAgICAgICBkc3ROb2RlLmNoaWxkcmVuLmZvckVhY2goKGNoaWxkKSA9PiB7XG4gICAgICAgICAgICAvLyDljrvmjonkuI3mmL7npLrnmoToioLngrlcbiAgICAgICAgICAgIGlmIChjaGlsZC5vYmpGbGFncyAmIENDT2JqZWN0LkZsYWdzLkhpZGVJbkhpZXJhcmNoeSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgZHN0Q2hpbGRyZW4ucHVzaChjaGlsZCk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChhc3NldE5vZGUuY2hpbGRyZW4ubGVuZ3RoICE9PSBkc3RDaGlsZHJlbi5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ1ByZWZhYiBOb2RlIGRvZXNuXFwndCBtYXRjaCcpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhc3NldE5vZGUuY2hpbGRyZW4ubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IHNyY0NoaWxkTm9kZSA9IGFzc2V0Tm9kZS5jaGlsZHJlbltpXTtcbiAgICAgICAgICAgIGNvbnN0IGRzdENoaWxkTm9kZSA9IGRzdENoaWxkcmVuW2ldO1xuICAgICAgICAgICAgdGhpcy5zeW5jUHJlZmFiSW5mbyhzcmNDaGlsZE5vZGUsIGRzdENoaWxkTm9kZSwgcm9vdE5vZGUpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHVibGljIGNyZWF0ZVJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMobm9kZTogTm9kZSkge1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG5cbiAgICAgICAgY29uc3QgcHJlZmFiSW5zdGFuY2UgPSBwcmVmYWJJbmZvPy5pbnN0YW5jZTtcblxuICAgICAgICBpZiAoIXByZWZhYkluZm8gfHwgIXByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IFJvb3RSZXNlcnZlZFByb3BlcnR5Lmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBsb2NhbElEID0gW3ByZWZhYkluZm8uZmlsZUlkXTtcbiAgICAgICAgICAgIGNvbnN0IHByb3BQYXRoID0gW1Jvb3RSZXNlcnZlZFByb3BlcnR5W2ldXTtcbiAgICAgICAgICAgIGNvbnN0IHByb3BWYWx1ZSA9IChub2RlIGFzIGFueSlbUm9vdFJlc2VydmVkUHJvcGVydHlbaV1dO1xuICAgICAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlID0gcHJlZmFiVXRpbHMuZ2V0UHJvcGVydHlPdmVycmlkZShwcmVmYWJJbnN0YW5jZSwgbG9jYWxJRCwgcHJvcFBhdGgpO1xuICAgICAgICAgICAgcHJvcE92ZXJyaWRlLnZhbHVlID0gcHJvcFZhbHVlO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHVibGljIHJldmVydFByb3BlcnR5T3ZlcnJpZGUocHJvcE92ZXJyaWRlOiBQcmVmYWIuX3V0aWxzLlByb3BlcnR5T3ZlcnJpZGVJbmZvLCBjdXJOb2RlVGFyZ2V0TWFwOiBhbnksIGFzc2V0VGFyZ2V0TWFwOiBhbnkpIHtcbiAgICAgICAgaWYgKCFwcm9wT3ZlcnJpZGUgfHwgIXByb3BPdmVycmlkZS50YXJnZXRJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB0YXJnZXRJbmZvID0gcHJvcE92ZXJyaWRlLnRhcmdldEluZm87XG4gICAgICAgIGNvbnN0IGFzc2V0VGFyZ2V0ID0gUHJlZmFiLl91dGlscy5nZXRUYXJnZXQodGFyZ2V0SW5mby5sb2NhbElELCBhc3NldFRhcmdldE1hcCk7XG4gICAgICAgIGNvbnN0IGN1clRhcmdldCA9IFByZWZhYi5fdXRpbHMuZ2V0VGFyZ2V0KHRhcmdldEluZm8ubG9jYWxJRCwgY3VyTm9kZVRhcmdldE1hcCk7XG4gICAgICAgIGlmICghYXNzZXRUYXJnZXQgfHwgIWN1clRhcmdldCkge1xuICAgICAgICAgICAgLy8gQ2FuJ3QgZmluZCB0YXJnZXRcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBub2RlOiBOb2RlIHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGlmIChjdXJUYXJnZXQgaW5zdGFuY2VvZiBOb2RlKSB7XG4gICAgICAgICAgICBub2RlID0gY3VyVGFyZ2V0O1xuICAgICAgICB9IGVsc2UgaWYgKGN1clRhcmdldCBpbnN0YW5jZW9mIENvbXBvbmVudCkge1xuICAgICAgICAgICAgbm9kZSA9IGN1clRhcmdldC5ub2RlO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgYXNzZXRUYXJnZXRQcm9wT3duZXI6IGFueSA9IGFzc2V0VGFyZ2V0O1xuXG4gICAgICAgIGxldCBjdXJUYXJnZXRQcm9wT3duZXI6IGFueSA9IGN1clRhcmdldDtcbiAgICAgICAgbGV0IGN1clRhcmdldFByb3BPd25lclBhcmVudDogYW55ID0gY3VyVGFyZ2V0OyAvLyDnlKjkuo7orrDlvZXmnIDlkI7mlbDnu4TmiYDlnKjnmoRvYmplY3RcbiAgICAgICAgbGV0IHRhcmdldFByb3BPd25lck5hbWUgPSAnJztcbiAgICAgICAgY29uc3QgcHJvcGVydHlQYXRoID0gcHJvcE92ZXJyaWRlLnByb3BlcnR5UGF0aC5zbGljZSgpO1xuICAgICAgICBpZiAocHJvcGVydHlQYXRoLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldFByb3BOYW1lID0gcHJvcGVydHlQYXRoLnBvcCgpO1xuXG4gICAgICAgICAgICBpZiAoIXRhcmdldFByb3BOYW1lKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHByb3BlcnR5UGF0aC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHByb3BOYW1lID0gcHJvcGVydHlQYXRoW2ldO1xuICAgICAgICAgICAgICAgIHRhcmdldFByb3BPd25lck5hbWUgPSBwcm9wTmFtZTtcbiAgICAgICAgICAgICAgICBhc3NldFRhcmdldFByb3BPd25lciA9IGFzc2V0VGFyZ2V0UHJvcE93bmVyW3Byb3BOYW1lXTtcblxuICAgICAgICAgICAgICAgIGN1clRhcmdldFByb3BPd25lclBhcmVudCA9IGN1clRhcmdldFByb3BPd25lcjtcbiAgICAgICAgICAgICAgICBjdXJUYXJnZXRQcm9wT3duZXIgPSBjdXJUYXJnZXRQcm9wT3duZXJbcHJvcE5hbWVdO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBwcmVmYWJVdGlscy5maXJlQmVmb3JlQ2hhbmdlTXNnKG5vZGUpO1xuXG4gICAgICAgICAgICBjdXJUYXJnZXRQcm9wT3duZXJbdGFyZ2V0UHJvcE5hbWVdID0gYXNzZXRUYXJnZXRQcm9wT3duZXJbdGFyZ2V0UHJvcE5hbWVdO1xuXG4gICAgICAgICAgICAvLyDlpoLmnpzmmK/mlLnmlbDnu4TlhYPntKDvvIzpnIDopoHph43mlrDotYvlgLzkuIDkuIvoh6rlt7Hku6Xop6blj5Egc2V0dGVyXG4gICAgICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShjdXJUYXJnZXRQcm9wT3duZXIpICYmIGN1clRhcmdldFByb3BPd25lclBhcmVudCAmJiB0YXJnZXRQcm9wT3duZXJOYW1lKSB7XG4gICAgICAgICAgICAgICAgY3VyVGFyZ2V0UHJvcE93bmVyUGFyZW50W3RhcmdldFByb3BPd25lck5hbWVdID0gY3VyVGFyZ2V0UHJvcE93bmVyO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBwcmVmYWJVdGlscy5maXJlQ2hhbmdlTXNnKG5vZGUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKCdwcm9wZXJ0eSBwYXRoIGlzIGVtcHR5Jyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDov5jljp/kuIDkuKogUHJlZmFiSW5zdGFuY2Ug55qE5pWw5o2u5Li65a6D5omA5YWz6IGU55qEIFByZWZhYkFzc2V0XG4gICAgICogQHBhcmFtIG5vZGVVVUlEIG5vZGVcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgcmV2ZXJ0UHJlZmFiKG5vZGVVVUlEOiBOb2RlIHwgc3RyaW5nKSB7XG4gICAgICAgIGxldCBub2RlOiBOb2RlIHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGlmICh0eXBlb2Ygbm9kZVVVSUQgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBub2RlID0gbm9kZU1nci5nZXROb2RlKG5vZGVVVUlEKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIG5vZGUgPSBub2RlVVVJRDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghbm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuXG4gICAgICAgIGNvbnN0IHByZWZhYkluc3RhbmNlID0gcHJlZmFiSW5mbz8uaW5zdGFuY2U7XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbnN0YW5jZSB8fCAhcHJlZmFiSW5mbz8uYXNzZXQpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGFzc2V0Um9vdE5vZGUgPSBpbnN0YW50aWF0ZShwcmVmYWJJbmZvLmFzc2V0KTtcblxuICAgICAgICBpZiAoIWFzc2V0Um9vdE5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgY29uc3QgY3VyTm9kZVByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgY29uc3QgYXNzZXRSb290Tm9kZVByZWZhYkluZm8gPSBhc3NldFJvb3ROb2RlWydfcHJlZmFiJ107XG4gICAgICAgIGlmICghY3VyTm9kZVByZWZhYkluZm8gfHwgIWFzc2V0Um9vdE5vZGVQcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhc3NldFRhcmdldE1hcCA9IHt9O1xuICAgICAgICBjb25zdCBjdXJOb2RlVGFyZ2V0TWFwID0ge307XG5cbiAgICAgICAgUHJlZmFiLl91dGlscy5nZW5lcmF0ZVRhcmdldE1hcChhc3NldFJvb3ROb2RlLCBhc3NldFRhcmdldE1hcCwgdHJ1ZSk7XG4gICAgICAgIFByZWZhYi5fdXRpbHMuZ2VuZXJhdGVUYXJnZXRNYXAobm9kZSwgY3VyTm9kZVRhcmdldE1hcCwgdHJ1ZSk7XG5cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUJlZm9yZUNoYW5nZU1zZyhub2RlKTtcblxuICAgICAgICAvLyBjb25zdCBjb21tYW5kID0gbmV3IFJldmVydFByZWZhYkNvbW1hbmQoKTtcbiAgICAgICAgLy8gY29uc3QgdW5kb0lEID0gY2NlLlNjZW5lRmFjYWRlTWFuYWdlci5iZWdpblJlY29yZGluZyhub2RlLnV1aWQsIHsgY3VzdG9tQ29tbWFuZDogY29tbWFuZCB9KTtcbiAgICAgICAgLy8gY29tbWFuZC51bmRvRGF0YSA9IG5ldyBNYXAoKTtcbiAgICAgICAgLy8gY29tbWFuZC51bmRvRGF0YS5zZXQobm9kZS51dWlkLCBjY2UuRHVtcC5lbmNvZGUuZW5jb2RlTm9kZShub2RlKSk7XG4gICAgICAgIC8vIGNvbW1hbmQucmVkb0RhdGEgPSBuZXcgTWFwKCk7XG4gICAgICAgIGNvbnN0IHJlc2VydmVkUHJvcGVydHlPdmVycmlkZXMgPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcmVmYWJJbnN0YW5jZS5wcm9wZXJ0eU92ZXJyaWRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgcHJvcE92ZXJyaWRlID0gcHJlZmFiSW5zdGFuY2UucHJvcGVydHlPdmVycmlkZXNbaV07XG4gICAgICAgICAgICBpZiAodGhpcy5pc1Jlc2VydmVkUHJvcGVydHlPdmVycmlkZXMocHJvcE92ZXJyaWRlLCBwcmVmYWJJbmZvLmZpbGVJZCkpIHtcbiAgICAgICAgICAgICAgICByZXNlcnZlZFByb3BlcnR5T3ZlcnJpZGVzLnB1c2gocHJvcE92ZXJyaWRlKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0ID0gcHJlZmFiVXRpbHMuZ2V0VGFyZ2V0KHByb3BPdmVycmlkZS50YXJnZXRJbmZvPy5sb2NhbElEID8/IFtdLCBub2RlKTtcbiAgICAgICAgICAgICAgICAvLyBjb25zdCBub2RlMiA9IHRhcmdldCBpbnN0YW5jZW9mIE5vZGUgPyB0YXJnZXQgOiB0YXJnZXQ/Lm5vZGU7XG4gICAgICAgICAgICAgICAgLy8gaWYgKG5vZGUyICYmICFjb21tYW5kLnVuZG9EYXRhLmhhcyhub2RlMi51dWlkKSkge1xuICAgICAgICAgICAgICAgIC8vICAgICBjb21tYW5kLnVuZG9EYXRhLnNldChub2RlMi51dWlkLCBjY2UuRHVtcC5lbmNvZGUuZW5jb2RlTm9kZShub2RlMikpO1xuICAgICAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgICAgICB0aGlzLnJldmVydFByb3BlcnR5T3ZlcnJpZGUocHJvcE92ZXJyaWRlLCBjdXJOb2RlVGFyZ2V0TWFwLCBhc3NldFRhcmdldE1hcCk7XG4gICAgICAgICAgICAgICAgLy8gaWYgKG5vZGUyICYmICFjb21tYW5kLnJlZG9EYXRhLmhhcyhub2RlMi51dWlkKSkge1xuICAgICAgICAgICAgICAgIC8vICAgICBjb21tYW5kLnJlZG9EYXRhLnNldChub2RlMi51dWlkLCBjY2UuRHVtcC5lbmNvZGUuZW5jb2RlTm9kZShub2RlMikpO1xuICAgICAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHByZWZhYkluc3RhbmNlLnByb3BlcnR5T3ZlcnJpZGVzID0gcmVzZXJ2ZWRQcm9wZXJ0eU92ZXJyaWRlcztcblxuICAgICAgICAvLyDljrvmjonpop3lpJbmt7vliqDnmoToioLngrlcbiAgICAgICAgdGhpcy5pc1JlbW92aW5nTW91bnRlZENoaWxkcmVuID0gdHJ1ZTsgLy8g55So5LqO6Ziy5q2i5LiL6Z2i56e76Zmk5a2Q6IqC54K55pe25Y675pu05pawbW91bnRlZENoaWxkcmVu6YeM55qE5pWw5o2uXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBhZGRlZENoaWxkSW5mbyA9IHByZWZhYkluc3RhbmNlLm1vdW50ZWRDaGlsZHJlbltpXTtcbiAgICAgICAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgYWRkZWRDaGlsZEluZm8ubm9kZXMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgICBhZGRlZENoaWxkSW5mby5ub2Rlc1tqXS5zZXRQYXJlbnQobnVsbCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcHJlZmFiSW5zdGFuY2UubW91bnRlZENoaWxkcmVuID0gW107XG4gICAgICAgIHRoaXMuaXNSZW1vdmluZ01vdW50ZWRDaGlsZHJlbiA9IGZhbHNlO1xuXG4gICAgICAgIGNvbXBvbmVudE9wZXJhdGlvbi5pc1JlbW92aW5nTW91bnRlZENvbXBvbmVudHMgPSB0cnVlO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHByZWZhYkluc3RhbmNlLm1vdW50ZWRDb21wb25lbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBtb3VudGVkQ29tcEluZm8gPSBwcmVmYWJJbnN0YW5jZS5tb3VudGVkQ29tcG9uZW50c1tpXTtcbiAgICAgICAgICAgIC8vIOmAhuW6j++8jOmBv+WFjee7hOS7tumXtOacieS+nei1luWFs+ezu+WvvOiHtOaKpemUmVxuICAgICAgICAgICAgY29uc3QgbGVuZ3RoID0gbW91bnRlZENvbXBJbmZvLmNvbXBvbmVudHMubGVuZ3RoO1xuICAgICAgICAgICAgZm9yIChsZXQgaiA9IGxlbmd0aCAtIDE7IGogPj0gMDsgai0tKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY29tcCA9IG1vdW50ZWRDb21wSW5mby5jb21wb25lbnRzW2pdO1xuICAgICAgICAgICAgICAgIGlmIChjb21wICYmIGNvbXAubm9kZSkge1xuICAgICAgICAgICAgICAgICAgICBjb21wLm5vZGUucmVtb3ZlQ29tcG9uZW50KGNvbXApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyDpnIDopoHnq4vliLvmiafooYwgcmVtb3ZlQ29tcG9uZW50IOaTjeS9nO+8jOWQpuWImeS8muW7tui/n+WIsOS4i+S4gOW4p1xuICAgICAgICBjYy5PYmplY3QuX2RlZmVycmVkRGVzdHJveSgpO1xuICAgICAgICBwcmVmYWJJbnN0YW5jZS5tb3VudGVkQ29tcG9uZW50cyA9IFtdO1xuICAgICAgICBjb21wb25lbnRPcGVyYXRpb24uaXNSZW1vdmluZ01vdW50ZWRDb21wb25lbnRzID0gZmFsc2U7XG5cbiAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLmlzUmV2ZXJ0aW5nUmVtb3ZlZENvbXBvbmVudHMgPSB0cnVlO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHByZWZhYkluc3RhbmNlLnJlbW92ZWRDb21wb25lbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRJbmZvID0gcHJlZmFiSW5zdGFuY2UucmVtb3ZlZENvbXBvbmVudHNbaV07XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRDb21wSW5Bc3NldCA9IFByZWZhYi5fdXRpbHMuZ2V0VGFyZ2V0KHRhcmdldEluZm8ubG9jYWxJRCwgYXNzZXRUYXJnZXRNYXApIGFzIENvbXBvbmVudDtcbiAgICAgICAgICAgIGlmICghdGFyZ2V0Q29tcEluQXNzZXQpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3Qgbm9kZUxvY2FsSUQgPSB0YXJnZXRJbmZvLmxvY2FsSUQuc2xpY2UoKTtcbiAgICAgICAgICAgIG5vZGVMb2NhbElELnBvcCgpO1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgbm9kZUxvY2FsSUQucHVzaCh0YXJnZXRDb21wSW5Bc3NldC5ub2RlWydfcHJlZmFiJ10/LmZpbGVJZCk7XG4gICAgICAgICAgICBjb25zdCBjb21wTm9kZSA9IFByZWZhYi5fdXRpbHMuZ2V0VGFyZ2V0KG5vZGVMb2NhbElELCBjdXJOb2RlVGFyZ2V0TWFwKSBhcyBOb2RlO1xuICAgICAgICAgICAgYXdhaXQgY29tcG9uZW50T3BlcmF0aW9uLmNsb25lQ29tcG9uZW50VG9Ob2RlKGNvbXBOb2RlLCB0YXJnZXRDb21wSW5Bc3NldCk7XG4gICAgICAgIH1cbiAgICAgICAgcHJlZmFiSW5zdGFuY2UucmVtb3ZlZENvbXBvbmVudHMgPSBbXTtcbiAgICAgICAgY29tcG9uZW50T3BlcmF0aW9uLmlzUmV2ZXJ0aW5nUmVtb3ZlZENvbXBvbmVudHMgPSBmYWxzZTtcbiAgICAgICAgLy8gY29tbWFuZC5yZWRvRGF0YS5zZXQobm9kZS51dWlkLCBjY2UuRHVtcC5lbmNvZGUuZW5jb2RlTm9kZShub2RlKSk7XG4gICAgICAgIC8vIGlmICh1bmRvSUQpIHtcbiAgICAgICAgLy8gICAgIGNjZS5TY2VuZUZhY2FkZU1hbmFnZXIuZW5kUmVjb3JkaW5nKHVuZG9JRCk7XG4gICAgICAgIC8vIH1cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUNoYW5nZU1zZyhub2RlKTtcblxuICAgICAgICAvLyDlm6DkuLrnjrDlnKjmgaLlpI3nmoTmmK/np4HmnInlj5jph4/vvIzmsqHmnInop6blj5Egc2V0dGVy77yM5omA5Lul5pqC5pe25Y+q6IO9IHNvZnRSZWxvYWQg5p2l5L+d6K+B5pWI5p6c5q2j56GuXG4gICAgICAgIGF3YWl0IFNlcnZpY2UuRWRpdG9yLnJlbG9hZCh7fSk7XG5cbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgcHVibGljIHJlbW92ZVByZWZhYkluZm9Gcm9tTm9kZShub2RlOiBOb2RlLCByZW1vdmVOZXN0ZWQ/OiBib29sZWFuKSB7XG4gICAgICAgIG5vZGUuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQ6IE5vZGUpID0+IHtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkUHJlZmFiSW5zdGFuY2UgPSBjaGlsZFsnX3ByZWZhYiddPy5pbnN0YW5jZTtcbiAgICAgICAgICAgIGlmIChjaGlsZFByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgLy8g5Yik5pat5bWM5aWX55qEIFByZWZhYkluc3RhbmNlIOaYr+WQpumcgOimgeenu+mZpFxuICAgICAgICAgICAgICAgIGlmIChyZW1vdmVOZXN0ZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5yZW1vdmVQcmVmYWJJbmZvRnJvbU5vZGUoY2hpbGQsIHJlbW92ZU5lc3RlZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICB0aGlzLnJlbW92ZVByZWZhYkluZm9Gcm9tTm9kZShjaGlsZCwgcmVtb3ZlTmVzdGVkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcHJlZmFiVXRpbHMucmVtb3ZlUHJlZmFiSW5mbyhub2RlKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgcmVtb3ZlUHJlZmFiSW5mb0Zyb21JbnN0YW5jZU5vZGUobm9kZTogTm9kZSwgcmVtb3ZlTmVzdGVkPzogYm9vbGVhbik6IGJvb2xlYW4ge1xuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG5cbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBwcmVmYWJJbnN0YW5jZSA9IHByZWZhYkluZm8uaW5zdGFuY2U7XG4gICAgICAgIC8vIOato+W4uOaDheWGteS4i+WPquiDveWcqCBQcmVmYWJJbnN0YW5jZSDkuIrkvb/nlKggdW5XcmFwXG4gICAgICAgIC8vIOWmguaenOi1hOa6kOS4ouWkse+8jOS5n+WPr+S7peino+mZpOWFs+ezu1xuICAgICAgICBpZiAocHJlZmFiSW5zdGFuY2UgfHwgIXByZWZhYkluZm8uYXNzZXQpIHtcbiAgICAgICAgICAgIC8vIOenu+mZpCBtb3VudGVkUm9vdCDkv6Hmga9cbiAgICAgICAgICAgIHByZWZhYlV0aWxzLnJlbW92ZU1vdW50ZWRSb290SW5mbyhub2RlKTtcblxuICAgICAgICAgICAgLy8gcmVtb3ZlIHByZWZhYkluZm9cbiAgICAgICAgICAgIHByZWZhYlV0aWxzLndhbGtOb2RlKG5vZGUsICh0YXJnZXQsIGlzQ2hpbGQpID0+IHtcbiAgICAgICAgICAgICAgICAvLyBza2lwIHJvb3RcbiAgICAgICAgICAgICAgICBpZiAoIWlzQ2hpbGQpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0UHJlZmFiSW5mbyA9IHRhcmdldFsnX3ByZWZhYiddO1xuICAgICAgICAgICAgICAgIGlmICghdGFyZ2V0UHJlZmFiSW5mbykge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0UHJlZmFiSW5zdGFuY2UgPSB0YXJnZXRQcmVmYWJJbmZvLmluc3RhbmNlO1xuICAgICAgICAgICAgICAgIGlmICh0YXJnZXRQcmVmYWJJbnN0YW5jZSB8fCAhdGFyZ2V0UHJlZmFiSW5mby5hc3NldCkge1xuICAgICAgICAgICAgICAgICAgICBpZiAodGFyZ2V0UHJlZmFiSW5zdGFuY2UgJiYgdGFyZ2V0UHJlZmFiSW5zdGFuY2UucHJlZmFiUm9vdE5vZGUgPT09IG5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIOWOu+aOieWtkOiKgueCueS4reeahCBQcmVmYWJJbnN0YW5jZSDnmoQgcHJlZmFiUm9vdE5vZGUg5a+56L+Z5Liq6IqC54K555qE5oyH5ZCRXG4gICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXRQcmVmYWJJbnN0YW5jZS5wcmVmYWJSb290Tm9kZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLmZpcmVDaGFuZ2VNc2codGFyZ2V0KTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBpZiAocmVtb3ZlTmVzdGVkKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLnJlbW92ZVByZWZhYkluZm9Gcm9tSW5zdGFuY2VOb2RlKHRhcmdldCk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHByZWZhYlV0aWxzLnJlbW92ZVByZWZhYkluZm8odGFyZ2V0KTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICB9KTtcblxuICAgICAgICAgICAgcHJlZmFiVXRpbHMucmVtb3ZlUHJlZmFiSW5mbyhub2RlKTtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBwdWJsaWMgcmVtb3ZlUHJlZmFiSW5zdGFuY2VBbmRDaGFuZ2VSb290KG5vZGU6IE5vZGUsIHJvb3ROb2RlOiBOb2RlLCByZW1vdmVOZXN0ZWQ/OiBib29sZWFuKSB7XG4gICAgICAgIG5vZGUuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQ6IE5vZGUpID0+IHtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGlmIChjaGlsZFsnX3ByZWZhYiddPy5pbnN0YW5jZSkge1xuICAgICAgICAgICAgICAgIC8vIOWIpOaWreW1jOWll+eahCBQcmVmYWJJbnN0YW5jZSDmmK/lkKbpnIDopoHnp7vpmaRcbiAgICAgICAgICAgICAgICBpZiAocmVtb3ZlTmVzdGVkKSB7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMucmVtb3ZlUHJlZmFiSW5zdGFuY2VBbmRDaGFuZ2VSb290KGNoaWxkLCByb290Tm9kZSwgcmVtb3ZlTmVzdGVkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHRoaXMucmVtb3ZlUHJlZmFiSW5zdGFuY2VBbmRDaGFuZ2VSb290KGNoaWxkLCByb290Tm9kZSwgcmVtb3ZlTmVzdGVkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgIGNvbnN0IHByZWZhYkluZm8gPSBub2RlWydfcHJlZmFiJ107XG4gICAgICAgIGlmICghcHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUJlZm9yZUNoYW5nZU1zZyhub2RlKTtcblxuICAgICAgICAvLyBAdHMtaWdub3JlIG1lbWJlciBhY2Nlc3NcbiAgICAgICAgY29uc3Qgcm9vdFByZWZhYkluZm8gPSByb290Tm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAocm9vdFByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHByZWZhYkluZm8ucm9vdCA9IHJvb3ROb2RlO1xuICAgICAgICAgICAgcHJlZmFiSW5mby5hc3NldCA9IHJvb3RQcmVmYWJJbmZvLmFzc2V0O1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHByZWZhYkluZm8uaW5zdGFuY2UpIHtcbiAgICAgICAgICAgIHByZWZhYkluZm8uaW5zdGFuY2UgPSB1bmRlZmluZWQ7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDop6PpmaTltYzlpZfnmoQgUHJlZmFiIOWunuS+iyzlhoXpg6joioLngrnpgIDljJbkuLrlvZPliY0gUHJlZmFiIOi1hOa6kOmHjOeahOiKgueCuVxuICAgICAgICAvLyDpnIDopoHlsIblroPku6znmoQgUHJlZmFiSW5mbyDkuK3nmoQgRmlsZUlkIOmHjeaWsOiuvue9ru+8jOWQpuWImeeUseWQjOS4gOS4qui1hOa6kFxuICAgICAgICAvLyDlrp7kvovljJblh7rmnaXnmoTlpJrkuKogUHJlZmFiIOWunuS+i++8jOino+mZpOWQjuWug+S7rOeahCBGaWxlSWQg5Lya5Yay56qBXG4gICAgICAgIHByZWZhYkluZm8uZmlsZUlkID0gbm9kZS51dWlkO1xuICAgICAgICBub2RlLmNvbXBvbmVudHMuZm9yRWFjaCgoY29tcCkgPT4ge1xuICAgICAgICAgICAgaWYgKGNvbXAuX19wcmVmYWIpIHtcbiAgICAgICAgICAgICAgICBjb21wLl9fcHJlZmFiLmZpbGVJZCA9IGNvbXAudXVpZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUNoYW5nZU1zZyhub2RlKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDop6PpmaQgUHJlZmFiSW5zdGFuY2Ug5a+5IFByZWZhYkFzc2V0IOeahOWFs+iBlFxuICAgICAqIEBwYXJhbSBub2RlVVVJRCDoioLngrnmiJboioLngrnnmoQgVVVJRFxuICAgICAqIEBwYXJhbSByZW1vdmVOZXN0ZWQg5piv5ZCm6YCS5b2S55qE6Kej6Zmk5a2Q6IqC54K5IFByZWZhYkluc3RhbmNlXG4gICAgICovXG4gICAgcHVibGljIHVuV3JhcFByZWZhYkluc3RhbmNlKG5vZGVVVUlEOiBzdHJpbmcgfCBOb2RlLCByZW1vdmVOZXN0ZWQ/OiBib29sZWFuKTogYm9vbGVhbiB7XG4gICAgICAgIGxldCBub2RlOiBOb2RlIHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGlmICh0eXBlb2Ygbm9kZVVVSUQgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBub2RlID0gbm9kZU1nci5nZXROb2RlKG5vZGVVVUlEKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIG5vZGUgPSBub2RlVVVJRDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghbm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwcmVmYWJJbmZvID0gbm9kZVsnX3ByZWZhYiddO1xuICAgICAgICBpZiAoIXByZWZhYkluZm8pIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOato+W4uOaDheWGteS4i+WPquiDveWcqCBQcmVmYWJJbnN0YW5jZSDkuIrkvb/nlKggdW5XcmFwXG4gICAgICAgIC8vIOWmguaenOi1hOa6kOS4ouWkse+8jOS5n+WPr+S7peino+mZpOWFs+ezu1xuICAgICAgICBpZiAocHJlZmFiSW5mby5pbnN0YW5jZSB8fCAhcHJlZmFiSW5mby5hc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMucmVtb3ZlUHJlZmFiSW5mb0Zyb21JbnN0YW5jZU5vZGUobm9kZSwgcmVtb3ZlTmVzdGVkKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8g5ZyoIFByZWZhYiDnvJbovpHmqKHlvI/kuIvkuI3og73np7vpmaQgcHJlZmFiSW5mb++8jOWPqumcgOimgeenu+mZpCBpbnN0YW5jZVxuICAgIHB1YmxpYyB1bldyYXBQcmVmYWJJbnN0YW5jZUluUHJlZmFiTW9kZShub2RlVVVJRDogc3RyaW5nIHwgTm9kZSwgcmVtb3ZlTmVzdGVkPzogYm9vbGVhbik6IGJvb2xlYW4ge1xuICAgICAgICBsZXQgbm9kZTogTm9kZSB8IG51bGwgPSBudWxsO1xuICAgICAgICBpZiAodHlwZW9mIG5vZGVVVUlEID09PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgbm9kZSA9IG5vZGVNZ3IuZ2V0Tm9kZShub2RlVVVJRCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBub2RlID0gbm9kZVVVSUQ7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgY29uc3QgcHJlZmFiSW5mbyA9IG5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKCFwcmVmYWJJbmZvKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgcm9vdE5vZGU6IE5vZGUgfCB1bmRlZmluZWQgPSBub2RlO1xuXG4gICAgICAgIGNvbnN0IG1vdW50ZWRSb290ID0gcHJlZmFiVXRpbHMuZ2V0TW91bnRlZFJvb3Qobm9kZSk7XG4gICAgICAgIGlmIChtb3VudGVkUm9vdCkge1xuICAgICAgICAgICAgLy8gbW91bnRlZCDnmoQgcHJlZmFiIOiKgueCuemcgOimgeaKiiByb290IOiuvue9ruS4uuW9k+WJjSBwcmVmYWIg55qE5qC56IqC54K5XG4gICAgICAgICAgICByb290Tm9kZSA9IFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCkgYXMgTm9kZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmUgcHJpdmF0ZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgICAgICBpZiAobm9kZS5wYXJlbnQgJiYgbm9kZS5wYXJlbnRbJ19wcmVmYWInXSkge1xuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmUgcHJpdmF0ZSBtZW1iZXIgYWNjZXNzXG4gICAgICAgICAgICAgICAgcm9vdE5vZGUgPSBub2RlLnBhcmVudFsnX3ByZWZhYiddLnJvb3Q7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIXJvb3ROb2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGNvbnN0IHJvb3RQcmVmYWJJbmZvID0gcm9vdE5vZGVbJ19wcmVmYWInXTtcbiAgICAgICAgaWYgKCFyb290UHJlZmFiSW5mbykge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5q2j5bi45oOF5Ya15LiL5Y+q6IO95ZyoIFByZWZhYkluc3RhbmNlIOS4iuS9v+eUqCB1bldyYXBcbiAgICAgICAgLy8g5aaC5p6c6LWE5rqQ5Lii5aSx77yM5Lmf5Y+v5Lul6Kej6Zmk5YWz57O7XG4gICAgICAgIGlmIChwcmVmYWJJbmZvLmluc3RhbmNlIHx8ICFwcmVmYWJJbmZvLmFzc2V0KSB7XG4gICAgICAgICAgICAvLyB0aGlzLnJlbW92ZVByZWZhYkluc3RhbmNlQW5kQ2hhbmdlUm9vdChub2RlLCByb290Tm9kZSwgcmVtb3ZlTmVzdGVkKTtcbiAgICAgICAgICAgIHRoaXMucmVtb3ZlUHJlZmFiSW5mb0Zyb21JbnN0YW5jZU5vZGUobm9kZSwgcmVtb3ZlTmVzdGVkKTtcbiAgICAgICAgICAgIHByZWZhYlV0aWxzLmFkZFByZWZhYkluZm8obm9kZSwgcm9vdE5vZGUsIHJvb3RQcmVmYWJJbmZvLmFzc2V0KTtcblxuICAgICAgICAgICAgLy8g6Kej5Yaz5a2Q6IqC54K55Lit55qEIFByZWZhYkluc3RhbmNlIOeahCBGaWxlSWQg5Yay56qBXG4gICAgICAgICAgICAvLyDlrZDoioLngrnkuK3nmoQgUHJlZmFiSW5zdGFuY2Ug55qEIEZpbGVJZCDlj6/og73lkozlvZPliY3lnLrmma/nmoTlhbblroPop6PpmaQgUHJlZmFiSW5zdGFuY2Ug55qE5a2Q6IqC54K55LitXG4gICAgICAgICAgICAvLyDnmoQgUHJlZmFiSW5zdGFuY2Ug55qEIEZpbGVJZCDlhrLnqoHvvIzmiYDku6XpnIDopoHph43mlrDnlJ/miJDkuIDkuKpcbiAgICAgICAgICAgIGNvbnN0IGluc3RhbmNlUm9vdHM6IE5vZGVbXSA9IFtdO1xuICAgICAgICAgICAgcHJlZmFiVXRpbHMuZmluZE91dG1vc3RQcmVmYWJJbnN0YW5jZU5vZGVzKG5vZGUsIGluc3RhbmNlUm9vdHMpO1xuICAgICAgICAgICAgaW5zdGFuY2VSb290cy5mb3JFYWNoKChpbnN0YW5jZVJvb3QpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCByb290UHJlZmFiSW5zdGFuY2UgPSBpbnN0YW5jZVJvb3Q/LlsnX3ByZWZhYiddPy5pbnN0YW5jZTtcbiAgICAgICAgICAgICAgICBpZiAocm9vdFByZWZhYkluc3RhbmNlKSB7XG4gICAgICAgICAgICAgICAgICAgIHJvb3RQcmVmYWJJbnN0YW5jZS5maWxlSWQgPSBwcmVmYWJVdGlscy5nZW5lcmF0ZVVVSUQoKTtcbiAgICAgICAgICAgICAgICAgICAgcHJlZmFiVXRpbHMuZmlyZUNoYW5nZU1zZyhpbnN0YW5jZVJvb3QpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbn1cblxuY29uc3Qgbm9kZU9wZXJhdGlvbiA9IG5ldyBOb2RlT3BlcmF0aW9uKCk7XG5cbmV4cG9ydCB7IG5vZGVPcGVyYXRpb24sIElOb2RlUHJlZmFiRGF0YSwgSUFwcGx5UHJlZmFiSW5mbyB9O1xuIl19