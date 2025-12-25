"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NodeService = void 0;
const core_1 = require("./core");
const common_1 = require("../../common");
const rpc_1 = require("../rpc");
const cc_1 = require("cc");
const node_create_1 = require("./node/node-create");
const node_utils_1 = require("./node/node-utils");
const utils_1 = require("./scene/utils");
const node_type_config_1 = __importDefault(require("./node/node-type-config"));
const NodeMgr = EditorExtends.Node;
/**
 * 子进程节点处理器
 * 在子进程中处理所有节点相关操作
 */
let NodeService = class NodeService extends core_1.BaseService {
    async createNodeByType(params) {
        let canvasNeeded = params.canvasRequired || false;
        const nodeType = params.nodeType;
        const paramsArray = node_type_config_1.default[nodeType];
        if (!paramsArray || paramsArray.length < 0) {
            throw new Error(`Node type '${nodeType}' is not implemented`);
        }
        let assetUuid = paramsArray[0].assetUuid || null;
        canvasNeeded = paramsArray[0].canvasRequired ? true : false;
        const projectType = paramsArray[0]['project-type'];
        const workMode = params.workMode;
        if (projectType && workMode && projectType !== workMode && paramsArray.length > 1) {
            assetUuid = paramsArray[1]['assetUuid'] || null;
            canvasNeeded = paramsArray[1].canvasRequired ? true : false;
        }
        return await this._createNode(assetUuid, canvasNeeded, params.nodeType == common_1.NodeType.EMPTY, params);
    }
    async createNodeByAsset(params) {
        const assetUuid = await rpc_1.Rpc.getInstance().request('assetManager', 'queryUUID', [params.dbURL]);
        if (!assetUuid) {
            throw new Error(`Asset not found for dbURL: ${params.dbURL}`);
        }
        const canvasNeeded = params.canvasRequired || false;
        return await this._createNode(assetUuid, canvasNeeded, false, params);
    }
    async _createNode(assetUuid, canvasNeeded, checkUITransform, params) {
        const currentScene = core_1.Service.Editor.getRootNode();
        if (!currentScene) {
            throw new Error('Failed to create node: the scene is not opened.');
        }
        const workMode = params.workMode || '2d';
        // 使用增强的路径处理方法
        let parent = await this._getOrCreateNodeByPath(params.path);
        if (!parent) {
            parent = currentScene;
        }
        let resultNode;
        if (assetUuid) {
            const { node, canvasRequired } = await (0, node_create_1.createNodeByAsset)({
                uuid: assetUuid,
                canvasRequired: canvasNeeded
            });
            resultNode = node;
            parent = await this.checkCanvasRequired(workMode, Boolean(canvasRequired), parent, params.position);
        }
        if (!resultNode) {
            resultNode = new cc.Node();
        }
        if (!resultNode) {
            return null;
        }
        /**
         * 默认创建节点是从 prefab 模板，所以初始是 prefab 节点
         * 是否要 unlink 为普通节点
         * 有 nodeType 说明是内置资源创建的，需要移除 prefab info
         */
        if ('nodeType' in params) {
            core_1.Service.Prefab.removePrefabInfoFromNode(resultNode, true);
        }
        if (params.name) {
            resultNode.name = params.name;
        }
        this.emit('node:before-add', resultNode);
        if (parent) {
            this.emit('node:before-change', parent);
        }
        /**
         * 新节点的 layer 跟随父级节点，但父级节点为场景根节点除外
         * parent.layer 可能为 0 （界面下拉框为 None），此情况下新节点不跟随
         */
        if (parent && parent.layer && parent !== core_1.Service.Editor.getRootNode()) {
            (0, node_utils_1.setLayer)(resultNode, parent.layer, true);
        }
        if (params.position) {
            resultNode.setWorldPosition(params.position);
        }
        resultNode.setParent(parent, params.keepWorldTransform);
        // setParent 后，node的path可能会变，node的name需要同步path中对应的name
        const path = NodeMgr.getNodePath(resultNode);
        const name = path.split('/').pop();
        if (name && resultNode.name !== name) {
            resultNode.name = name;
        }
        if (checkUITransform) {
            this.ensureUITransformComponent(resultNode);
        }
        // 发送添加节点事件，添加节点中的根节点
        this.emit('node:add', resultNode);
        // 发送节点修改消息
        if (parent) {
            this.emit('node:change', parent, { type: common_1.NodeEventType.CHILD_CHANGED });
        }
        return utils_1.sceneUtils.generateNodeInfo(resultNode, true);
    }
    /**
     * 获取或创建路径节点
     */
    async _getOrCreateNodeByPath(path) {
        if (!path) {
            return null;
        }
        // 先尝试获取现有节点
        const parent = NodeMgr.getNodeByPath(path);
        if (parent) {
            return parent;
        }
        // 如果不存在，则创建路径
        return await this._ensurePathExists(path);
    }
    /**
     * 确保路径存在，如果不存在则创建空节点
     */
    async _ensurePathExists(path) {
        if (!path) {
            return null;
        }
        const currentScene = core_1.Service.Editor.getRootNode();
        if (!currentScene) {
            return null;
        }
        // 分割路径
        const pathParts = path.split('/').filter(part => part.trim() !== '');
        if (pathParts.length === 0) {
            return null;
        }
        let currentParent = currentScene;
        // 逐级检查并创建路径
        for (let i = 0; i < pathParts.length; i++) {
            const pathPart = pathParts[i];
            let nextNode = currentParent.getChildByName(pathPart);
            if (!nextNode) {
                if (pathPart === 'Canvas') {
                    nextNode = await this.checkCanvasRequired('2d', true, currentParent, undefined);
                }
                else {
                    // 创建空节点
                    nextNode = new cc_1.Node(pathPart);
                    // 设置父级
                    nextNode.setParent(currentParent);
                    // 确保新创建的节点有必要的组件
                    this.ensureUITransformComponent(nextNode);
                    // 发送节点创建事件
                    this.emit('node:add', nextNode);
                }
            }
            if (!nextNode) {
                throw new Error(`Failed to create node: the path ${path} is not valid.`);
            }
            currentParent = nextNode;
        }
        return currentParent;
    }
    async deleteNode(params) {
        const path = params.path;
        const node = NodeMgr.getNodeByPath(path);
        if (!node) {
            return null;
        }
        // 发送节点修改消息
        const parent = node.parent;
        this.emit('node:before-remove', node);
        if (parent) {
            this.emit('node:before-change', parent);
        }
        node.setParent(null, params.keepWorldTransform);
        node._objFlags |= cc_1.CCObject.Flags.Destroyed;
        // 3.6.1 特殊 hack，请在后续版本移除
        // 相关修复 pr: https://github.com/cocos/cocos-editor/pull/890
        try {
            this._walkNode(node, (child) => {
                child._objFlags |= cc_1.CCObject.Flags.Destroyed;
            });
        }
        catch (error) {
            console.warn(error);
        }
        this.emit('node:remove', node);
        return {
            path: path,
        };
    }
    _walkNode(node, func) {
        node && node.children && node.children.forEach((child) => {
            func(child);
            this._walkNode(child, func);
        });
    }
    async updateNode(params) {
        const node = NodeMgr.getNodeByPath(params.path);
        if (!node) {
            throw new Error(`更新节点失败，无法通过 ${params.path} 查询到节点`);
        }
        this.emit('node:before-change', node);
        // TODO 少了 parent 属性的设置
        // if (path === 'parent' && node.parent) {
        //   // 发送节点修改消息
        //   // this.emit('before-change', node.parent);
        // }
        if (params.name && params.name !== node.name) {
            NodeMgr.updateNodeName(node.uuid, params.name);
        }
        // TODO 这里需要按照 3x 用 setProperty 的方式去赋值，因为 prefab 那边需要 path
        const paths = [];
        if (params.properties) {
            const options = params.properties;
            if (options.active !== undefined) {
                node.active = options.active;
                paths.push('active');
            }
            if (options.position) {
                node.setPosition(options.position);
                paths.push('position');
            }
            // if (options.worldPosition) {
            //     node.setWorldPosition(options.worldPosition as Vec3);
            // }
            if (options.rotation) {
                node.rotation = options.rotation;
                paths.push('rotation');
            }
            // if (options.worldRotation) {
            //     node.worldRotation = options.worldRotation as Quat;
            // }
            if (options.eulerAngles) {
                node.eulerAngles = options.eulerAngles;
                paths.push('eulerAngles');
            }
            // if (options.angle) {
            //     node.angle = options.angle;
            // }
            if (options.scale) {
                node.scale = options.scale;
                paths.push('scale');
            }
            // if (options.worldScale) {
            //     node.worldScale = options.worldScale as Vec3;
            // }
            // if (options.forward) {
            //     node.forward = options.forward as Vec3;
            // }
            if (options.mobility) {
                node.mobility = options.mobility;
                paths.push('mobility');
            }
            if (options.layer) {
                node.layer = options.layer;
                paths.push('layer');
            }
            // if (options.hasChangedFlags) {
            //     node.hasChangedFlags = options.hasChangedFlags;
            // }
        }
        const info = {
            path: NodeMgr.getNodePath(node),
        };
        for (const path of paths) {
            this.emit('node:change', node, { type: common_1.NodeEventType.SET_PROPERTY, propPath: path });
        }
        // TODO 少了 parent 属性的设置
        // 改变父子关系
        // if (path === 'parent' && node.parent) {
        //     // 发送节点修改消息
        //     this.emit('change', node.parent, { type: NodeOperationType.SET_PROPERTY, propPath: 'children', record: record });
        // }
        return info;
    }
    async queryNode(params) {
        const node = NodeMgr.getNodeByPath(params.path);
        if (!node) {
            return null;
        }
        return utils_1.sceneUtils.generateNodeInfo(node, params.queryChildren || false);
    }
    /**
     * 确保节点有 UITransform 组件
     * 目前只需保障在创建空节点的时候检查任意上级是否为 canvas
     */
    ensureUITransformComponent(node) {
        if (node instanceof cc.Node && node.children.length === 0) {
            // 空节点
            let inside = false;
            let parent = node.parent;
            while (parent) {
                const components = parent.components.map((comp) => cc.js.getClassName(comp.constructor));
                if (components.includes('cc.Canvas')) {
                    inside = true;
                    break;
                }
                parent = parent.parent;
            }
            if (inside) {
                try {
                    node.addComponent('cc.UITransform');
                }
                catch (error) {
                    console.error(error);
                }
            }
        }
    }
    /**
     * 检查并根据需要创建 canvas节点或为父级添加UITransform组件，返回父级节点，如果需要canvas节点，则父级节点会是canvas节点
     * @param workMode
     * @param canvasRequiredParam
     * @param parent
     * @param position
     * @returns
     */
    async checkCanvasRequired(workMode, canvasRequiredParam, parent, position) {
        if (canvasRequiredParam && parent?.isValid) {
            let canvasNode;
            canvasNode = (0, node_utils_1.getUICanvasNode)(parent);
            if (canvasNode) {
                parent = canvasNode;
            }
            // 自动创建一个 canvas 节点
            if (!canvasNode) {
                // TODO 这里会导致如果在 3D 场景下创建 2d canvas 摄像机的优先级跟主摄像机一样，
                //  导致显示不出 UI 来，先都用 ui canvas
                const canvasAssetUuid = 'f773db21-62b8-4540-956a-29bacf5ddbf5';
                // // 2d 项目创建的 ui 节点，canvas 下的 camera 的 visibility 默认勾上 default
                // if (workMode === '2d') {
                //     canvasAssetUuid = '4c33600e-9ca9-483b-b734-946008261697';
                // }
                const canvasAsset = await (0, node_create_1.loadAny)(canvasAssetUuid);
                canvasNode = cc.instantiate(canvasAsset);
                core_1.Service.Prefab.removePrefabInfoFromNode(canvasNode);
                if (parent) {
                    parent.addChild(canvasNode);
                }
                parent = canvasNode;
            }
            // 目前 canvas 默认 z 为 1，而拖放到 Canvas 的控件因为检测的是 z 为 0 的平面，所以这边先强制把 z 设置为和 canvas 的一样
            if (position) {
                position.z = canvasNode.position.z;
            }
        }
        return parent;
    }
    onEditorOpened() {
        const nodeMap = NodeMgr.getNodesInScene();
        // 场景载入后要将现有节点监听所需事件
        Object.keys(nodeMap).forEach((key) => {
            this.registerEventListeners(nodeMap[key]);
        });
        this.registerNodeMgrEvents();
        core_1.Service.Component.init();
    }
    onEditorClosed() {
        core_1.Service.Component.unregisterCompMgrEvents();
        this.unregisterNodeMgrEvents();
        const nodeMap = NodeMgr.getNodes();
        Object.keys(nodeMap).forEach((key) => {
            this.unregisterEventListeners(nodeMap[key]);
        });
        NodeMgr.clear();
        EditorExtends.Component.clear();
    }
    // ----------
    NodeHandlers = {
        [cc_1.Node.EventType.TRANSFORM_CHANGED]: 'onNodeTransformChanged',
        [cc_1.Node.EventType.SIZE_CHANGED]: 'onNodeSizeChanged',
        [cc_1.Node.EventType.ANCHOR_CHANGED]: 'onNodeAnchorChanged',
        [cc_1.Node.EventType.CHILD_ADDED]: 'onNodeParentChanged',
        [cc_1.Node.EventType.CHILD_REMOVED]: 'onNodeParentChanged',
        [cc_1.Node.EventType.LIGHT_PROBE_CHANGED]: 'onLightProbeChanged',
    };
    nodeHandlers = new Map();
    /**
     * 监听引擎发出的 node 事件
     * @param {*} node
     */
    registerEventListeners(node) {
        if (!node || !node.isValid || (0, node_utils_1.isEditorNode)(node)) {
            return;
        }
        // 遍历事件映射表，统一注册事件
        Object.entries(this.NodeHandlers).forEach(([eventType, handlerName]) => {
            const boundHandler = this[handlerName].bind(this, node);
            node.on(eventType, boundHandler, this);
            this.nodeHandlers.set(`${eventType}_${node.uuid}`, boundHandler);
        });
    }
    /**
     * 取消监听引擎发出的node事件
     * @param {*} node
     */
    unregisterEventListeners(node) {
        if (!node || !node.isValid || (0, node_utils_1.isEditorNode)(node)) {
            return;
        }
        // 遍历事件映射表，统一取消事件
        Object.keys(this.NodeHandlers).forEach(eventType => {
            const key = `${eventType}_${node.uuid}`;
            const handler = this.nodeHandlers.get(key);
            if (handler) {
                node.off(eventType, handler);
                this.nodeHandlers.delete(key);
            }
        });
    }
    NodeMgrEventHandlers = {
        ['add']: 'add',
        ['change']: 'change',
        ['remove']: 'remove',
    };
    nodeMgrEventHandlers = new Map();
    /**
     * 注册引擎 Node 管理相关事件的监听
     */
    registerNodeMgrEvents() {
        this.unregisterNodeMgrEvents();
        Object.entries(this.NodeMgrEventHandlers).forEach(([eventType, handlerName]) => {
            const handler = this[handlerName].bind(this);
            NodeMgr.on(eventType, handler);
            this.nodeMgrEventHandlers.set(eventType, handler);
            // console.log(`NodeMgr on ${eventType}`);
        });
    }
    unregisterNodeMgrEvents() {
        for (const eventType of this.nodeMgrEventHandlers.keys()) {
            const handler = this.nodeMgrEventHandlers.get(eventType);
            if (handler) {
                NodeMgr.off(eventType, handler);
                this.nodeMgrEventHandlers.delete(eventType);
                // console.log(`NodeMgr off ${eventType}`);
            }
        }
    }
    onNodeTransformChanged(node, transformBit) {
        const changeOpts = { type: common_1.NodeEventType.TRANSFORM_CHANGED, source: common_1.EventSourceType.ENGINE };
        switch (transformBit) {
            case cc_1.Node.TransformBit.POSITION:
                changeOpts.propPath = 'position';
                break;
            case cc_1.Node.TransformBit.ROTATION:
                changeOpts.propPath = 'rotation';
                break;
            case cc_1.Node.TransformBit.SCALE:
                changeOpts.propPath = 'scale';
                break;
        }
        this.emit('node:change', node, changeOpts);
    }
    onNodeSizeChanged(node) {
        const changeOpts = { type: common_1.NodeEventType.SIZE_CHANGED, source: common_1.EventSourceType.ENGINE };
        const uiTransform = node.getComponent(cc_1.UITransform);
        if (uiTransform) {
            const index = node.components.indexOf(uiTransform);
            changeOpts.propPath = `_components.${index}.contentSize`;
        }
        this.emit('node:change', node, changeOpts);
    }
    onNodeAnchorChanged(node) {
        const changeOpts = { type: common_1.NodeEventType.ANCHOR_CHANGED, source: common_1.EventSourceType.ENGINE };
        const uiTransform = node.getComponent(cc_1.UITransform);
        if (uiTransform) {
            const index = node.components.indexOf(uiTransform);
            changeOpts.propPath = `_components.${index}.anchorPoint`;
        }
        this.emit('node:change', node, changeOpts);
    }
    onNodeParentChanged(parent, child) {
        if ((0, node_utils_1.isEditorNode)(child)) {
            return;
        }
        this.emit('node:change', parent, { type: common_1.NodeEventType.CHILD_CHANGED });
        // 自身 parent = null 为删除，最后会有 deleted 消息，所以不需要再发 changed 消息
        if (child.parent) {
            this.emit('node:change', child, { type: common_1.NodeEventType.PARENT_CHANGED });
        }
    }
    onLightProbeChanged(node) {
        const changeOpts = { type: common_1.NodeEventType.LIGHT_PROBE_CHANGED, source: common_1.EventSourceType.ENGINE };
        this.emit('node:change', node, changeOpts);
    }
    /**
     * 添加一个节点到管理器内
     * @param uuid
     * @param {*} node
     */
    add(uuid, node) {
        this.registerEventListeners(node);
        if (!(0, node_utils_1.isEditorNode)(node)) {
            this.emit('node:added', node);
        }
    }
    /**
     * 一个节点被修改,由 EditorExtends.Node.emit('change') 触发
     * @param uuid
     * @param node
     */
    change(uuid, node) {
        if (!(0, node_utils_1.isEditorNode)(node)) {
            // 这里是因为 LOD 组件在挂到场景的时候，修改了自己的数据，但编辑器暂时无法知道修改了哪些数据
            // 所以针对 LOD 部分，增加了 propPath, prefab 才能正常修改
            let path = '';
            const lodGroup = node.getComponent(cc_1.LODGroup);
            if (lodGroup) {
                const index = node.components.indexOf(lodGroup);
                path = `__comps__.${index}`;
            }
            this.emit('node:change', node, { type: common_1.NodeEventType.SET_PROPERTY, propPath: path });
        }
    }
    /**
     * 从管理器内移除一个指定的节点
     * @param uuid
     * @param {*} node
     */
    remove(uuid, node) {
        this.unregisterEventListeners(node);
        if (!(0, node_utils_1.isEditorNode)(node)) {
            this.emit('node:removed', node, { source: common_1.EventSourceType.ENGINE });
        }
    }
};
exports.NodeService = NodeService;
exports.NodeService = NodeService = __decorate([
    (0, core_1.register)('Node')
], NodeService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibm9kZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL3NjZW5lL3NjZW5lLXByb2Nlc3Mvc2VydmljZS9ub2RlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLGlDQUF3RDtBQUN4RCx5Q0Flc0I7QUFDdEIsZ0NBQTZCO0FBQzdCLDJCQUE2RjtBQUM3RixvREFBZ0U7QUFDaEUsa0RBQTRFO0FBQzVFLHlDQUEyQztBQUMzQywrRUFBaUQ7QUFFakQsTUFBTSxPQUFPLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQztBQUVuQzs7O0dBR0c7QUFFSSxJQUFNLFdBQVcsR0FBakIsTUFBTSxXQUFZLFNBQVEsa0JBQXdCO0lBQ3JELEtBQUssQ0FBQyxnQkFBZ0IsQ0FBQyxNQUErQjtRQUNsRCxJQUFJLFlBQVksR0FBRyxNQUFNLENBQUMsY0FBYyxJQUFJLEtBQUssQ0FBQztRQUNsRCxNQUFNLFFBQVEsR0FBRyxNQUFNLENBQUMsUUFBa0IsQ0FBQztRQUMzQyxNQUFNLFdBQVcsR0FBRywwQkFBVSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQ3pDLElBQUksQ0FBQyxXQUFXLElBQUksV0FBVyxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUN6QyxNQUFNLElBQUksS0FBSyxDQUFDLGNBQWMsUUFBUSxzQkFBc0IsQ0FBQyxDQUFDO1FBQ2xFLENBQUM7UUFDRCxJQUFJLFNBQVMsR0FBRyxXQUFXLENBQUMsQ0FBQyxDQUFDLENBQUMsU0FBUyxJQUFJLElBQUksQ0FBQztRQUNqRCxZQUFZLEdBQUcsV0FBVyxDQUFDLENBQUMsQ0FBQyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUM7UUFDNUQsTUFBTSxXQUFXLEdBQUcsV0FBVyxDQUFDLENBQUMsQ0FBQyxDQUFDLGNBQWMsQ0FBQyxDQUFDO1FBQ25ELE1BQU0sUUFBUSxHQUFHLE1BQU0sQ0FBQyxRQUFRLENBQUM7UUFDakMsSUFBSSxXQUFXLElBQUksUUFBUSxJQUFJLFdBQVcsS0FBSyxRQUFRLElBQUksV0FBVyxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUNoRixTQUFTLEdBQUcsV0FBVyxDQUFDLENBQUMsQ0FBQyxDQUFDLFdBQVcsQ0FBQyxJQUFJLElBQUksQ0FBQztZQUNoRCxZQUFZLEdBQUcsV0FBVyxDQUFDLENBQUMsQ0FBQyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUM7UUFDaEUsQ0FBQztRQUVELE9BQU8sTUFBTSxJQUFJLENBQUMsV0FBVyxDQUFDLFNBQVMsRUFBRSxZQUFZLEVBQUUsTUFBTSxDQUFDLFFBQVEsSUFBSSxpQkFBUSxDQUFDLEtBQUssRUFBRSxNQUFNLENBQUMsQ0FBQztJQUN0RyxDQUFDO0lBRUQsS0FBSyxDQUFDLGlCQUFpQixDQUFDLE1BQTRCO1FBQ2hELE1BQU0sU0FBUyxHQUFHLE1BQU0sU0FBRyxDQUFDLFdBQVcsRUFBRSxDQUFDLE9BQU8sQ0FBQyxjQUFjLEVBQUUsV0FBVyxFQUFFLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUM7UUFDL0YsSUFBSSxDQUFDLFNBQVMsRUFBRSxDQUFDO1lBQ2IsTUFBTSxJQUFJLEtBQUssQ0FBQyw4QkFBOEIsTUFBTSxDQUFDLEtBQUssRUFBRSxDQUFDLENBQUM7UUFDbEUsQ0FBQztRQUNELE1BQU0sWUFBWSxHQUFHLE1BQU0sQ0FBQyxjQUFjLElBQUksS0FBSyxDQUFDO1FBQ3BELE9BQU8sTUFBTSxJQUFJLENBQUMsV0FBVyxDQUFDLFNBQVMsRUFBRSxZQUFZLEVBQUUsS0FBSyxFQUFFLE1BQU0sQ0FBQyxDQUFDO0lBQzFFLENBQUM7SUFFRCxLQUFLLENBQUMsV0FBVyxDQUFDLFNBQXdCLEVBQUUsWUFBcUIsRUFBRSxnQkFBeUIsRUFBRSxNQUFzRDtRQUNoSixNQUFNLFlBQVksR0FBRyxjQUFPLENBQUMsTUFBTSxDQUFDLFdBQVcsRUFBRSxDQUFDO1FBQ2xELElBQUksQ0FBQyxZQUFZLEVBQUUsQ0FBQztZQUNoQixNQUFNLElBQUksS0FBSyxDQUFDLGlEQUFpRCxDQUFDLENBQUM7UUFDdkUsQ0FBQztRQUVELE1BQU0sUUFBUSxHQUFHLE1BQU0sQ0FBQyxRQUFRLElBQUksSUFBSSxDQUFDO1FBQ3pDLGNBQWM7UUFDZCxJQUFJLE1BQU0sR0FBRyxNQUFNLElBQUksQ0FBQyxzQkFBc0IsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDNUQsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO1lBQ1YsTUFBTSxHQUFHLFlBQVksQ0FBQztRQUMxQixDQUFDO1FBRUQsSUFBSSxVQUFVLENBQUM7UUFDZixJQUFJLFNBQVMsRUFBRSxDQUFDO1lBQ1osTUFBTSxFQUFFLElBQUksRUFBRSxjQUFjLEVBQUUsR0FBRyxNQUFNLElBQUEsK0JBQWlCLEVBQUM7Z0JBQ3JELElBQUksRUFBRSxTQUFTO2dCQUNmLGNBQWMsRUFBRSxZQUFZO2FBQy9CLENBQUMsQ0FBQztZQUNILFVBQVUsR0FBRyxJQUFJLENBQUM7WUFDbEIsTUFBTSxHQUFHLE1BQU0sSUFBSSxDQUFDLG1CQUFtQixDQUFDLFFBQVEsRUFBRSxPQUFPLENBQUMsY0FBYyxDQUFDLEVBQUUsTUFBTSxFQUFFLE1BQU0sQ0FBQyxRQUFnQixDQUFTLENBQUM7UUFDeEgsQ0FBQztRQUNELElBQUksQ0FBQyxVQUFVLEVBQUUsQ0FBQztZQUNkLFVBQVUsR0FBRyxJQUFJLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUMvQixDQUFDO1FBRUQsSUFBSSxDQUFDLFVBQVUsRUFBRSxDQUFDO1lBQ2QsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVEOzs7O1dBSUc7UUFDSCxJQUFJLFVBQVUsSUFBSSxNQUFNLEVBQUUsQ0FBQztZQUN2QixjQUFPLENBQUMsTUFBTSxDQUFDLHdCQUF3QixDQUFDLFVBQVUsRUFBRSxJQUFJLENBQUMsQ0FBQztRQUM5RCxDQUFDO1FBRUQsSUFBSSxNQUFNLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDZCxVQUFVLENBQUMsSUFBSSxHQUFHLE1BQU0sQ0FBQyxJQUFJLENBQUM7UUFDbEMsQ0FBQztRQUVELElBQUksQ0FBQyxJQUFJLENBQUMsaUJBQWlCLEVBQUUsVUFBVSxDQUFDLENBQUM7UUFDekMsSUFBSSxNQUFNLEVBQUUsQ0FBQztZQUNULElBQUksQ0FBQyxJQUFJLENBQUMsb0JBQW9CLEVBQUUsTUFBTSxDQUFDLENBQUM7UUFDNUMsQ0FBQztRQUVEOzs7V0FHRztRQUNILElBQUksTUFBTSxJQUFJLE1BQU0sQ0FBQyxLQUFLLElBQUksTUFBTSxLQUFLLGNBQU8sQ0FBQyxNQUFNLENBQUMsV0FBVyxFQUFFLEVBQUUsQ0FBQztZQUNwRSxJQUFBLHFCQUFRLEVBQUMsVUFBVSxFQUFFLE1BQU0sQ0FBQyxLQUFLLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDN0MsQ0FBQztRQUVELElBQUksTUFBTSxDQUFDLFFBQVEsRUFBRSxDQUFDO1lBQ2xCLFVBQVUsQ0FBQyxnQkFBZ0IsQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDakQsQ0FBQztRQUVELFVBQVUsQ0FBQyxTQUFTLENBQUMsTUFBTSxFQUFFLE1BQU0sQ0FBQyxrQkFBa0IsQ0FBQyxDQUFDO1FBQ3hELHNEQUFzRDtRQUN0RCxNQUFNLElBQUksR0FBRyxPQUFPLENBQUMsV0FBVyxDQUFDLFVBQVUsQ0FBQyxDQUFDO1FBQzdDLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUMsR0FBRyxFQUFFLENBQUM7UUFDbkMsSUFBSSxJQUFJLElBQUksVUFBVSxDQUFDLElBQUksS0FBSyxJQUFJLEVBQUUsQ0FBQztZQUNuQyxVQUFVLENBQUMsSUFBSSxHQUFHLElBQUksQ0FBQztRQUMzQixDQUFDO1FBQ0QsSUFBSSxnQkFBZ0IsRUFBRSxDQUFDO1lBQ25CLElBQUksQ0FBQywwQkFBMEIsQ0FBQyxVQUFVLENBQUMsQ0FBQztRQUNoRCxDQUFDO1FBRUQscUJBQXFCO1FBQ3JCLElBQUksQ0FBQyxJQUFJLENBQUMsVUFBVSxFQUFFLFVBQVUsQ0FBQyxDQUFDO1FBRWxDLFdBQVc7UUFDWCxJQUFJLE1BQU0sRUFBRSxDQUFDO1lBQ1QsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsTUFBTSxFQUFFLEVBQUUsSUFBSSxFQUFFLHNCQUFhLENBQUMsYUFBYSxFQUFFLENBQUMsQ0FBQztRQUM1RSxDQUFDO1FBRUQsT0FBTyxrQkFBVSxDQUFDLGdCQUFnQixDQUFDLFVBQVUsRUFBRSxJQUFJLENBQUMsQ0FBQztJQUN6RCxDQUFDO0lBRUQ7O09BRUc7SUFDSyxLQUFLLENBQUMsc0JBQXNCLENBQUMsSUFBd0I7UUFDekQsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO1lBQ1IsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUVELFlBQVk7UUFDWixNQUFNLE1BQU0sR0FBRyxPQUFPLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQzNDLElBQUksTUFBTSxFQUFFLENBQUM7WUFDVCxPQUFPLE1BQU0sQ0FBQztRQUNsQixDQUFDO1FBRUQsY0FBYztRQUNkLE9BQU8sTUFBTSxJQUFJLENBQUMsaUJBQWlCLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDOUMsQ0FBQztJQUVEOztPQUVHO0lBQ0ssS0FBSyxDQUFDLGlCQUFpQixDQUFDLElBQXdCO1FBQ3BELElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUNSLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxNQUFNLFlBQVksR0FBRyxjQUFPLENBQUMsTUFBTSxDQUFDLFdBQVcsRUFBRSxDQUFDO1FBQ2xELElBQUksQ0FBQyxZQUFZLEVBQUUsQ0FBQztZQUNoQixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBRUQsT0FBTztRQUNQLE1BQU0sU0FBUyxHQUFHLElBQUksQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxLQUFLLEVBQUUsQ0FBQyxDQUFDO1FBQ3JFLElBQUksU0FBUyxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztZQUN6QixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBRUQsSUFBSSxhQUFhLEdBQVMsWUFBWSxDQUFDO1FBRXZDLFlBQVk7UUFDWixLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsU0FBUyxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRSxDQUFDO1lBQ3hDLE1BQU0sUUFBUSxHQUFHLFNBQVMsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUM5QixJQUFJLFFBQVEsR0FBRyxhQUFhLENBQUMsY0FBYyxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBRXRELElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztnQkFDWixJQUFJLFFBQVEsS0FBSyxRQUFRLEVBQUUsQ0FBQztvQkFDeEIsUUFBUSxHQUFHLE1BQU0sSUFBSSxDQUFDLG1CQUFtQixDQUFDLElBQUksRUFBRSxJQUFJLEVBQUUsYUFBYSxFQUFFLFNBQVMsQ0FBQyxDQUFDO2dCQUNwRixDQUFDO3FCQUFNLENBQUM7b0JBQ0osUUFBUTtvQkFDUixRQUFRLEdBQUcsSUFBSSxTQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7b0JBQzlCLE9BQU87b0JBQ1AsUUFBUSxDQUFDLFNBQVMsQ0FBQyxhQUFhLENBQUMsQ0FBQztvQkFDbEMsaUJBQWlCO29CQUNqQixJQUFJLENBQUMsMEJBQTBCLENBQUMsUUFBUSxDQUFDLENBQUM7b0JBRTFDLFdBQVc7b0JBQ1gsSUFBSSxDQUFDLElBQUksQ0FBQyxVQUFVLEVBQUUsUUFBUSxDQUFDLENBQUM7Z0JBQ3BDLENBQUM7WUFDTCxDQUFDO1lBQ0QsSUFBSSxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNaLE1BQU0sSUFBSSxLQUFLLENBQUMsbUNBQW1DLElBQUksZ0JBQWdCLENBQUMsQ0FBQztZQUM3RSxDQUFDO1lBQ0QsYUFBYSxHQUFHLFFBQVEsQ0FBQztRQUM3QixDQUFDO1FBRUQsT0FBTyxhQUFhLENBQUM7SUFDekIsQ0FBQztJQUVELEtBQUssQ0FBQyxVQUFVLENBQUMsTUFBeUI7UUFDdEMsTUFBTSxJQUFJLEdBQUcsTUFBTSxDQUFDLElBQUksQ0FBQztRQUN6QixNQUFNLElBQUksR0FBRyxPQUFPLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQ3pDLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUNSLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFFRCxXQUFXO1FBQ1gsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUMzQixJQUFJLENBQUMsSUFBSSxDQUFDLG9CQUFvQixFQUFFLElBQUksQ0FBQyxDQUFDO1FBQ3RDLElBQUksTUFBTSxFQUFFLENBQUM7WUFDVCxJQUFJLENBQUMsSUFBSSxDQUFDLG9CQUFvQixFQUFFLE1BQU0sQ0FBQyxDQUFDO1FBQzVDLENBQUM7UUFFRCxJQUFJLENBQUMsU0FBUyxDQUFDLElBQUksRUFBRSxNQUFNLENBQUMsa0JBQWtCLENBQUMsQ0FBQztRQUNoRCxJQUFJLENBQUMsU0FBUyxJQUFJLGFBQVEsQ0FBQyxLQUFLLENBQUMsU0FBUyxDQUFDO1FBQzNDLHlCQUF5QjtRQUN6QiwwREFBMEQ7UUFDMUQsSUFBSSxDQUFDO1lBQ0QsSUFBSSxDQUFDLFNBQVMsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxLQUFVLEVBQUUsRUFBRTtnQkFDaEMsS0FBSyxDQUFDLFNBQVMsSUFBSSxhQUFRLENBQUMsS0FBSyxDQUFDLFNBQVMsQ0FBQztZQUNoRCxDQUFDLENBQUMsQ0FBQztRQUNQLENBQUM7UUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1lBQ2IsT0FBTyxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUN4QixDQUFDO1FBRUQsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFFL0IsT0FBTztZQUNILElBQUksRUFBRSxJQUFJO1NBQ2IsQ0FBQztJQUNOLENBQUM7SUFFTyxTQUFTLENBQUMsSUFBVSxFQUFFLElBQWM7UUFDeEMsSUFBSSxJQUFJLElBQUksQ0FBQyxRQUFRLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQyxLQUFLLEVBQUUsRUFBRTtZQUNyRCxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDWixJQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssRUFBRSxJQUFJLENBQUMsQ0FBQztRQUNoQyxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFRCxLQUFLLENBQUMsVUFBVSxDQUFDLE1BQXlCO1FBQ3RDLE1BQU0sSUFBSSxHQUFHLE9BQU8sQ0FBQyxhQUFhLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQ2hELElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUNSLE1BQU0sSUFBSSxLQUFLLENBQUMsZUFBZSxNQUFNLENBQUMsSUFBSSxRQUFRLENBQUMsQ0FBQztRQUN4RCxDQUFDO1FBRUQsSUFBSSxDQUFDLElBQUksQ0FBQyxvQkFBb0IsRUFBRSxJQUFJLENBQUMsQ0FBQztRQUN0Qyx1QkFBdUI7UUFDdkIsMENBQTBDO1FBQzFDLGdCQUFnQjtRQUNoQixnREFBZ0Q7UUFDaEQsSUFBSTtRQUVKLElBQUksTUFBTSxDQUFDLElBQUksSUFBSSxNQUFNLENBQUMsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUMzQyxPQUFPLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxJQUFJLEVBQUUsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQ25ELENBQUM7UUFDRCwwREFBMEQ7UUFDMUQsTUFBTSxLQUFLLEdBQWEsRUFBRSxDQUFDO1FBQzNCLElBQUksTUFBTSxDQUFDLFVBQVUsRUFBRSxDQUFDO1lBQ3BCLE1BQU0sT0FBTyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUM7WUFDbEMsSUFBSSxPQUFPLENBQUMsTUFBTSxLQUFLLFNBQVMsRUFBRSxDQUFDO2dCQUMvQixJQUFJLENBQUMsTUFBTSxHQUFHLE9BQU8sQ0FBQyxNQUFNLENBQUM7Z0JBQzdCLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7WUFDekIsQ0FBQztZQUNELElBQUksT0FBTyxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNuQixJQUFJLENBQUMsV0FBVyxDQUFDLE9BQU8sQ0FBQyxRQUFnQixDQUFDLENBQUM7Z0JBQzNDLEtBQUssQ0FBQyxJQUFJLENBQUMsVUFBVSxDQUFDLENBQUM7WUFDM0IsQ0FBQztZQUNELCtCQUErQjtZQUMvQiw0REFBNEQ7WUFDNUQsSUFBSTtZQUNKLElBQUksT0FBTyxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNuQixJQUFJLENBQUMsUUFBUSxHQUFHLE9BQU8sQ0FBQyxRQUFnQixDQUFDO2dCQUN6QyxLQUFLLENBQUMsSUFBSSxDQUFDLFVBQVUsQ0FBQyxDQUFDO1lBQzNCLENBQUM7WUFDRCwrQkFBK0I7WUFDL0IsMERBQTBEO1lBQzFELElBQUk7WUFDSixJQUFJLE9BQU8sQ0FBQyxXQUFXLEVBQUUsQ0FBQztnQkFDdEIsSUFBSSxDQUFDLFdBQVcsR0FBRyxPQUFPLENBQUMsV0FBbUIsQ0FBQztnQkFDL0MsS0FBSyxDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsQ0FBQztZQUM5QixDQUFDO1lBQ0QsdUJBQXVCO1lBQ3ZCLGtDQUFrQztZQUNsQyxJQUFJO1lBQ0osSUFBSSxPQUFPLENBQUMsS0FBSyxFQUFFLENBQUM7Z0JBQ2hCLElBQUksQ0FBQyxLQUFLLEdBQUcsT0FBTyxDQUFDLEtBQWEsQ0FBQztnQkFDbkMsS0FBSyxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUN4QixDQUFDO1lBQ0QsNEJBQTRCO1lBQzVCLG9EQUFvRDtZQUNwRCxJQUFJO1lBQ0oseUJBQXlCO1lBQ3pCLDhDQUE4QztZQUM5QyxJQUFJO1lBQ0osSUFBSSxPQUFPLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ25CLElBQUksQ0FBQyxRQUFRLEdBQUcsT0FBTyxDQUFDLFFBQVEsQ0FBQztnQkFDakMsS0FBSyxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUMsQ0FBQztZQUMzQixDQUFDO1lBQ0QsSUFBSSxPQUFPLENBQUMsS0FBSyxFQUFFLENBQUM7Z0JBQ2hCLElBQUksQ0FBQyxLQUFLLEdBQUcsT0FBTyxDQUFDLEtBQUssQ0FBQztnQkFDM0IsS0FBSyxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUN4QixDQUFDO1lBQ0QsaUNBQWlDO1lBQ2pDLHNEQUFzRDtZQUN0RCxJQUFJO1FBQ1IsQ0FBQztRQUVELE1BQU0sSUFBSSxHQUFHO1lBQ1QsSUFBSSxFQUFFLE9BQU8sQ0FBQyxXQUFXLENBQUMsSUFBSSxDQUFDO1NBQ2xDLENBQUM7UUFFRixLQUFLLE1BQU0sSUFBSSxJQUFJLEtBQUssRUFBRSxDQUFDO1lBQ3ZCLElBQUksQ0FBQyxJQUFJLENBQUMsYUFBYSxFQUFFLElBQUksRUFBRSxFQUFFLElBQUksRUFBRSxzQkFBYSxDQUFDLFlBQVksRUFBRSxRQUFRLEVBQUUsSUFBSSxFQUFFLENBQUMsQ0FBQztRQUN6RixDQUFDO1FBRUQsdUJBQXVCO1FBQ3ZCLFNBQVM7UUFDVCwwQ0FBMEM7UUFDMUMsa0JBQWtCO1FBQ2xCLHdIQUF3SDtRQUN4SCxJQUFJO1FBQ0osT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUVELEtBQUssQ0FBQyxTQUFTLENBQUMsTUFBd0I7UUFDcEMsTUFBTSxJQUFJLEdBQUcsT0FBTyxDQUFDLGFBQWEsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDaEQsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO1lBQ1IsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUNELE9BQU8sa0JBQVUsQ0FBQyxnQkFBZ0IsQ0FBQyxJQUFJLEVBQUUsTUFBTSxDQUFDLGFBQWEsSUFBSSxLQUFLLENBQUMsQ0FBQztJQUM1RSxDQUFDO0lBRUQ7OztPQUdHO0lBQ0gsMEJBQTBCLENBQUMsSUFBVTtRQUNqQyxJQUFJLElBQUksWUFBWSxFQUFFLENBQUMsSUFBSSxJQUFJLElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxLQUFLLENBQUMsRUFBRSxDQUFDO1lBQ3hELE1BQU07WUFDTixJQUFJLE1BQU0sR0FBRyxLQUFLLENBQUM7WUFDbkIsSUFBSSxNQUFNLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQztZQUV6QixPQUFPLE1BQU0sRUFBRSxDQUFDO2dCQUNaLE1BQU0sVUFBVSxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxFQUFFLEVBQUUsQ0FBQyxFQUFFLENBQUMsRUFBRSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLENBQUMsQ0FBQztnQkFDekYsSUFBSSxVQUFVLENBQUMsUUFBUSxDQUFDLFdBQVcsQ0FBQyxFQUFFLENBQUM7b0JBQ25DLE1BQU0sR0FBRyxJQUFJLENBQUM7b0JBQ2QsTUFBTTtnQkFDVixDQUFDO2dCQUNELE1BQU0sR0FBRyxNQUFNLENBQUMsTUFBTSxDQUFDO1lBQzNCLENBQUM7WUFFRCxJQUFJLE1BQU0sRUFBRSxDQUFDO2dCQUNULElBQUksQ0FBQztvQkFDRCxJQUFJLENBQUMsWUFBWSxDQUFDLGdCQUFnQixDQUFDLENBQUM7Z0JBQ3hDLENBQUM7Z0JBQUMsT0FBTyxLQUFLLEVBQUUsQ0FBQztvQkFDYixPQUFPLENBQUMsS0FBSyxDQUFDLEtBQUssQ0FBQyxDQUFDO2dCQUN6QixDQUFDO1lBQ0wsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQ7Ozs7Ozs7T0FPRztJQUNILEtBQUssQ0FBQyxtQkFBbUIsQ0FBQyxRQUFnQixFQUFFLG1CQUF3QyxFQUFFLE1BQW1CLEVBQUUsUUFBMEI7UUFFakksSUFBSSxtQkFBbUIsSUFBSSxNQUFNLEVBQUUsT0FBTyxFQUFFLENBQUM7WUFDekMsSUFBSSxVQUF1QixDQUFDO1lBRTVCLFVBQVUsR0FBRyxJQUFBLDRCQUFlLEVBQUMsTUFBTSxDQUFDLENBQUM7WUFDckMsSUFBSSxVQUFVLEVBQUUsQ0FBQztnQkFDYixNQUFNLEdBQUcsVUFBVSxDQUFDO1lBQ3hCLENBQUM7WUFFRCxtQkFBbUI7WUFDbkIsSUFBSSxDQUFDLFVBQVUsRUFBRSxDQUFDO2dCQUNkLG1EQUFtRDtnQkFDbkQsNkJBQTZCO2dCQUM3QixNQUFNLGVBQWUsR0FBRyxzQ0FBc0MsQ0FBQztnQkFFL0QsK0RBQStEO2dCQUMvRCwyQkFBMkI7Z0JBQzNCLGdFQUFnRTtnQkFDaEUsSUFBSTtnQkFFSixNQUFNLFdBQVcsR0FBRyxNQUFNLElBQUEscUJBQU8sRUFBUyxlQUFlLENBQUMsQ0FBQztnQkFDM0QsVUFBVSxHQUFHLEVBQUUsQ0FBQyxXQUFXLENBQUMsV0FBVyxDQUFTLENBQUM7Z0JBQ2pELGNBQU8sQ0FBQyxNQUFNLENBQUMsd0JBQXdCLENBQUMsVUFBVSxDQUFDLENBQUM7Z0JBRXBELElBQUksTUFBTSxFQUFFLENBQUM7b0JBQ1QsTUFBTSxDQUFDLFFBQVEsQ0FBQyxVQUFVLENBQUMsQ0FBQztnQkFDaEMsQ0FBQztnQkFDRCxNQUFNLEdBQUcsVUFBVSxDQUFDO1lBQ3hCLENBQUM7WUFFRCxnRkFBZ0Y7WUFDaEYsSUFBSSxRQUFRLEVBQUUsQ0FBQztnQkFDWCxRQUFRLENBQUMsQ0FBQyxHQUFHLFVBQVUsQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDO1lBQ3ZDLENBQUM7UUFDTCxDQUFDO1FBQ0QsT0FBTyxNQUFNLENBQUM7SUFDbEIsQ0FBQztJQUVNLGNBQWM7UUFDakIsTUFBTSxPQUFPLEdBQUcsT0FBTyxDQUFDLGVBQWUsRUFBRSxDQUFDO1FBQzFDLG9CQUFvQjtRQUNwQixNQUFNLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLEdBQUcsRUFBRSxFQUFFO1lBQ2pDLElBQUksQ0FBQyxzQkFBc0IsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQztRQUM5QyxDQUFDLENBQUMsQ0FBQztRQUNILElBQUksQ0FBQyxxQkFBcUIsRUFBRSxDQUFDO1FBQzdCLGNBQU8sQ0FBQyxTQUFTLENBQUMsSUFBSSxFQUFFLENBQUM7SUFDN0IsQ0FBQztJQUVNLGNBQWM7UUFDakIsY0FBTyxDQUFDLFNBQVMsQ0FBQyx1QkFBdUIsRUFBRSxDQUFDO1FBQzVDLElBQUksQ0FBQyx1QkFBdUIsRUFBRSxDQUFDO1FBQy9CLE1BQU0sT0FBTyxHQUFHLE9BQU8sQ0FBQyxRQUFRLEVBQUUsQ0FBQztRQUNuQyxNQUFNLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLEdBQUcsRUFBRSxFQUFFO1lBQ2pDLElBQUksQ0FBQyx3QkFBd0IsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQztRQUNoRCxDQUFDLENBQUMsQ0FBQztRQUNILE9BQU8sQ0FBQyxLQUFLLEVBQUUsQ0FBQztRQUNoQixhQUFhLENBQUMsU0FBUyxDQUFDLEtBQUssRUFBRSxDQUFDO0lBQ3BDLENBQUM7SUFFRCxhQUFhO0lBRUksWUFBWSxHQUFHO1FBQzVCLENBQUMsU0FBSSxDQUFDLFNBQVMsQ0FBQyxpQkFBaUIsQ0FBQyxFQUFFLHdCQUF3QjtRQUM1RCxDQUFDLFNBQUksQ0FBQyxTQUFTLENBQUMsWUFBWSxDQUFDLEVBQUUsbUJBQW1CO1FBQ2xELENBQUMsU0FBSSxDQUFDLFNBQVMsQ0FBQyxjQUFjLENBQUMsRUFBRSxxQkFBcUI7UUFDdEQsQ0FBQyxTQUFJLENBQUMsU0FBUyxDQUFDLFdBQVcsQ0FBQyxFQUFFLHFCQUFxQjtRQUNuRCxDQUFDLFNBQUksQ0FBQyxTQUFTLENBQUMsYUFBYSxDQUFDLEVBQUUscUJBQXFCO1FBQ3JELENBQUMsU0FBSSxDQUFDLFNBQVMsQ0FBQyxtQkFBbUIsQ0FBQyxFQUFFLHFCQUFxQjtLQUNyRCxDQUFDO0lBQ0gsWUFBWSxHQUFHLElBQUksR0FBRyxFQUFvQixDQUFDO0lBRW5EOzs7T0FHRztJQUNILHNCQUFzQixDQUFDLElBQVU7UUFDN0IsSUFBSSxDQUFDLElBQUksSUFBSSxDQUFDLElBQUksQ0FBQyxPQUFPLElBQUksSUFBQSx5QkFBWSxFQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDL0MsT0FBTztRQUNYLENBQUM7UUFFRCxpQkFBaUI7UUFDakIsTUFBTSxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxTQUFTLEVBQUUsV0FBVyxDQUFDLEVBQUUsRUFBRTtZQUNuRSxNQUFNLFlBQVksR0FBSSxJQUFZLENBQUMsV0FBVyxDQUFDLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQztZQUNqRSxJQUFJLENBQUMsRUFBRSxDQUFDLFNBQVMsRUFBRSxZQUFZLEVBQUUsSUFBSSxDQUFDLENBQUM7WUFDdkMsSUFBSSxDQUFDLFlBQVksQ0FBQyxHQUFHLENBQUMsR0FBRyxTQUFTLElBQUksSUFBSSxDQUFDLElBQUksRUFBRSxFQUFFLFlBQVksQ0FBQyxDQUFDO1FBQ3JFLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVEOzs7T0FHRztJQUNILHdCQUF3QixDQUFDLElBQVU7UUFDL0IsSUFBSSxDQUFDLElBQUksSUFBSSxDQUFDLElBQUksQ0FBQyxPQUFPLElBQUksSUFBQSx5QkFBWSxFQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDL0MsT0FBTztRQUNYLENBQUM7UUFFRCxpQkFBaUI7UUFDakIsTUFBTSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUMsT0FBTyxDQUFDLFNBQVMsQ0FBQyxFQUFFO1lBQy9DLE1BQU0sR0FBRyxHQUFHLEdBQUcsU0FBUyxJQUFJLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUN4QyxNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsWUFBWSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUMzQyxJQUFJLE9BQU8sRUFBRSxDQUFDO2dCQUNWLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxFQUFFLE9BQU8sQ0FBQyxDQUFDO2dCQUM3QixJQUFJLENBQUMsWUFBWSxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUNsQyxDQUFDO1FBQ0wsQ0FBQyxDQUFDLENBQUM7SUFDUCxDQUFDO0lBRWdCLG9CQUFvQixHQUFHO1FBQ3BDLENBQUMsS0FBSyxDQUFDLEVBQUUsS0FBSztRQUNkLENBQUMsUUFBUSxDQUFDLEVBQUUsUUFBUTtRQUNwQixDQUFDLFFBQVEsQ0FBQyxFQUFFLFFBQVE7S0FDZCxDQUFDO0lBQ0gsb0JBQW9CLEdBQUcsSUFBSSxHQUFHLEVBQWlDLENBQUM7SUFDeEU7O09BRUc7SUFDSCxxQkFBcUI7UUFDakIsSUFBSSxDQUFDLHVCQUF1QixFQUFFLENBQUM7UUFDL0IsTUFBTSxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsb0JBQW9CLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLFNBQVMsRUFBRSxXQUFXLENBQUMsRUFBRSxFQUFFO1lBQzNFLE1BQU0sT0FBTyxHQUFJLElBQVksQ0FBQyxXQUFXLENBQUMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUM7WUFDdEQsT0FBTyxDQUFDLEVBQUUsQ0FBQyxTQUFTLEVBQUUsT0FBTyxDQUFDLENBQUM7WUFDL0IsSUFBSSxDQUFDLG9CQUFvQixDQUFDLEdBQUcsQ0FBQyxTQUFTLEVBQUUsT0FBTyxDQUFDLENBQUM7WUFDbEQsMENBQTBDO1FBQzlDLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVELHVCQUF1QjtRQUNuQixLQUFLLE1BQU0sU0FBUyxJQUFJLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxJQUFJLEVBQUUsRUFBRSxDQUFDO1lBQ3ZELE1BQU0sT0FBTyxHQUFHLElBQUksQ0FBQyxvQkFBb0IsQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7WUFDekQsSUFBSSxPQUFPLEVBQUUsQ0FBQztnQkFDVixPQUFPLENBQUMsR0FBRyxDQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsQ0FBQztnQkFDaEMsSUFBSSxDQUFDLG9CQUFvQixDQUFDLE1BQU0sQ0FBQyxTQUFTLENBQUMsQ0FBQztnQkFDNUMsMkNBQTJDO1lBQy9DLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztJQUVELHNCQUFzQixDQUFFLElBQVUsRUFBRSxZQUEwQjtRQUMxRCxNQUFNLFVBQVUsR0FBdUIsRUFBRSxJQUFJLEVBQUUsc0JBQWEsQ0FBQyxpQkFBaUIsRUFBRSxNQUFNLEVBQUUsd0JBQWUsQ0FBQyxNQUFNLEVBQUUsQ0FBQztRQUVqSCxRQUFRLFlBQVksRUFBRSxDQUFDO1lBQ25CLEtBQUssU0FBSSxDQUFDLFlBQVksQ0FBQyxRQUFRO2dCQUMzQixVQUFVLENBQUMsUUFBUSxHQUFHLFVBQVUsQ0FBQztnQkFDakMsTUFBTTtZQUNWLEtBQUssU0FBSSxDQUFDLFlBQVksQ0FBQyxRQUFRO2dCQUMzQixVQUFVLENBQUMsUUFBUSxHQUFHLFVBQVUsQ0FBQztnQkFDakMsTUFBTTtZQUNWLEtBQUssU0FBSSxDQUFDLFlBQVksQ0FBQyxLQUFLO2dCQUN4QixVQUFVLENBQUMsUUFBUSxHQUFHLE9BQU8sQ0FBQztnQkFDOUIsTUFBTTtRQUNkLENBQUM7UUFFRCxJQUFJLENBQUMsSUFBSSxDQUFDLGFBQWEsRUFBRSxJQUFJLEVBQUUsVUFBVSxDQUFDLENBQUM7SUFDL0MsQ0FBQztJQUVELGlCQUFpQixDQUFFLElBQVU7UUFDekIsTUFBTSxVQUFVLEdBQXVCLEVBQUUsSUFBSSxFQUFFLHNCQUFhLENBQUMsWUFBWSxFQUFFLE1BQU0sRUFBRSx3QkFBZSxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQzVHLE1BQU0sV0FBVyxHQUFHLElBQUksQ0FBQyxZQUFZLENBQUMsZ0JBQVcsQ0FBQyxDQUFDO1FBQ25ELElBQUksV0FBVyxFQUFFLENBQUM7WUFDZCxNQUFNLEtBQUssR0FBRyxJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxXQUFXLENBQUMsQ0FBQztZQUNuRCxVQUFVLENBQUMsUUFBUSxHQUFHLGVBQWUsS0FBSyxjQUFjLENBQUM7UUFDN0QsQ0FBQztRQUNELElBQUksQ0FBQyxJQUFJLENBQUMsYUFBYSxFQUFFLElBQUksRUFBRSxVQUFVLENBQUMsQ0FBQztJQUMvQyxDQUFDO0lBRUQsbUJBQW1CLENBQUUsSUFBVTtRQUMzQixNQUFNLFVBQVUsR0FBdUIsRUFBRSxJQUFJLEVBQUUsc0JBQWEsQ0FBQyxjQUFjLEVBQUUsTUFBTSxFQUFFLHdCQUFlLENBQUMsTUFBTSxFQUFFLENBQUM7UUFDOUcsTUFBTSxXQUFXLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxnQkFBVyxDQUFDLENBQUM7UUFDbkQsSUFBSSxXQUFXLEVBQUUsQ0FBQztZQUNkLE1BQU0sS0FBSyxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFdBQVcsQ0FBQyxDQUFDO1lBQ25ELFVBQVUsQ0FBQyxRQUFRLEdBQUcsZUFBZSxLQUFLLGNBQWMsQ0FBQztRQUM3RCxDQUFDO1FBQ0QsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsSUFBSSxFQUFFLFVBQVUsQ0FBQyxDQUFDO0lBQy9DLENBQUM7SUFFRCxtQkFBbUIsQ0FBRSxNQUFZLEVBQUUsS0FBVztRQUMxQyxJQUFJLElBQUEseUJBQVksRUFBQyxLQUFLLENBQUMsRUFBRSxDQUFDO1lBQ3RCLE9BQU87UUFDWCxDQUFDO1FBRUQsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsTUFBTSxFQUFFLEVBQUUsSUFBSSxFQUFFLHNCQUFhLENBQUMsYUFBYSxFQUFFLENBQUMsQ0FBQztRQUV4RSwwREFBMEQ7UUFDMUQsSUFBSSxLQUFLLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDZixJQUFJLENBQUMsSUFBSSxDQUFDLGFBQWEsRUFBRSxLQUFLLEVBQUUsRUFBRSxJQUFJLEVBQUUsc0JBQWEsQ0FBQyxjQUFjLEVBQUUsQ0FBQyxDQUFDO1FBQzVFLENBQUM7SUFDTCxDQUFDO0lBRUQsbUJBQW1CLENBQUMsSUFBVTtRQUMxQixNQUFNLFVBQVUsR0FBdUIsRUFBRSxJQUFJLEVBQUUsc0JBQWEsQ0FBQyxtQkFBbUIsRUFBRSxNQUFNLEVBQUUsd0JBQWUsQ0FBQyxNQUFNLEVBQUUsQ0FBQztRQUNuSCxJQUFJLENBQUMsSUFBSSxDQUFDLGFBQWEsRUFBRSxJQUFJLEVBQUUsVUFBVSxDQUFDLENBQUM7SUFDL0MsQ0FBQztJQUVEOzs7O09BSUc7SUFDSCxHQUFHLENBQUMsSUFBWSxFQUFFLElBQVU7UUFDeEIsSUFBSSxDQUFDLHNCQUFzQixDQUFDLElBQUksQ0FBQyxDQUFDO1FBRWxDLElBQUksQ0FBQyxJQUFBLHlCQUFZLEVBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztZQUN0QixJQUFJLENBQUMsSUFBSSxDQUFDLFlBQVksRUFBRSxJQUFJLENBQUMsQ0FBQztRQUNsQyxDQUFDO0lBQ0wsQ0FBQztJQUVEOzs7O09BSUc7SUFDSCxNQUFNLENBQUMsSUFBWSxFQUFFLElBQVU7UUFDM0IsSUFBSSxDQUFDLElBQUEseUJBQVksRUFBQyxJQUFJLENBQUMsRUFBRSxDQUFDO1lBQ3RCLGtEQUFrRDtZQUNsRCwwQ0FBMEM7WUFDMUMsSUFBSSxJQUFJLEdBQUcsRUFBRSxDQUFDO1lBQ2QsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLFlBQVksQ0FBQyxhQUFRLENBQUMsQ0FBQztZQUM3QyxJQUFJLFFBQVEsRUFBRSxDQUFDO2dCQUNYLE1BQU0sS0FBSyxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVEsQ0FBQyxDQUFDO2dCQUNoRCxJQUFJLEdBQUcsYUFBYSxLQUFLLEVBQUUsQ0FBQztZQUNoQyxDQUFDO1lBQ0QsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsSUFBSSxFQUFFLEVBQUUsSUFBSSxFQUFFLHNCQUFhLENBQUMsWUFBWSxFQUFFLFFBQVEsRUFBRSxJQUFJLEVBQUUsQ0FBQyxDQUFDO1FBQ3pGLENBQUM7SUFDTCxDQUFDO0lBRUQ7Ozs7T0FJRztJQUNILE1BQU0sQ0FBQyxJQUFZLEVBQUUsSUFBVTtRQUMzQixJQUFJLENBQUMsd0JBQXdCLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDcEMsSUFBSSxDQUFDLElBQUEseUJBQVksRUFBQyxJQUFJLENBQUMsRUFBRSxDQUFDO1lBQ3RCLElBQUksQ0FBQyxJQUFJLENBQUMsY0FBYyxFQUFFLElBQUksRUFBRSxFQUFFLE1BQU0sRUFBRSx3QkFBZSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUM7UUFDeEUsQ0FBQztJQUNMLENBQUM7Q0FDSixDQUFBO0FBM2tCWSxrQ0FBVztzQkFBWCxXQUFXO0lBRHZCLElBQUEsZUFBUSxFQUFDLE1BQU0sQ0FBQztHQUNKLFdBQVcsQ0Eya0J2QiIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IHJlZ2lzdGVyLCBCYXNlU2VydmljZSwgU2VydmljZSB9IGZyb20gJy4vY29yZSc7XG5pbXBvcnQge1xuICAgIHR5cGUgSUNyZWF0ZUJ5QXNzZXRQYXJhbXMsXG4gICAgdHlwZSBJQ3JlYXRlQnlOb2RlVHlwZVBhcmFtcyxcbiAgICB0eXBlIElEZWxldGVOb2RlUGFyYW1zLFxuICAgIHR5cGUgSURlbGV0ZU5vZGVSZXN1bHQsXG4gICAgdHlwZSBJTm9kZSxcbiAgICB0eXBlIElOb2RlU2VydmljZSxcbiAgICB0eXBlIElRdWVyeU5vZGVQYXJhbXMsXG4gICAgdHlwZSBJTm9kZUV2ZW50cyxcbiAgICB0eXBlIElVcGRhdGVOb2RlUGFyYW1zLFxuICAgIHR5cGUgSVVwZGF0ZU5vZGVSZXN1bHQsXG4gICAgTm9kZVR5cGUsXG4gICAgTm9kZUV2ZW50VHlwZSxcbiAgICBFdmVudFNvdXJjZVR5cGUsXG4gICAgSUNoYW5nZU5vZGVPcHRpb25zXG59IGZyb20gJy4uLy4uL2NvbW1vbic7XG5pbXBvcnQgeyBScGMgfSBmcm9tICcuLi9ycGMnO1xuaW1wb3J0IHsgQ0NPYmplY3QsIE5vZGUsIFByZWZhYiwgUXVhdCwgVmVjMywgVHJhbnNmb3JtQml0LCBVSVRyYW5zZm9ybSwgTE9ER3JvdXAgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBjcmVhdGVOb2RlQnlBc3NldCwgbG9hZEFueSB9IGZyb20gJy4vbm9kZS9ub2RlLWNyZWF0ZSc7XG5pbXBvcnQgeyBnZXRVSUNhbnZhc05vZGUsIGlzRWRpdG9yTm9kZSwgc2V0TGF5ZXIgfSBmcm9tICcuL25vZGUvbm9kZS11dGlscyc7XG5pbXBvcnQgeyBzY2VuZVV0aWxzIH0gZnJvbSAnLi9zY2VuZS91dGlscyc7XG5pbXBvcnQgTm9kZUNvbmZpZyBmcm9tICcuL25vZGUvbm9kZS10eXBlLWNvbmZpZyc7XG5cbmNvbnN0IE5vZGVNZ3IgPSBFZGl0b3JFeHRlbmRzLk5vZGU7XG5cbi8qKlxuICog5a2Q6L+b56iL6IqC54K55aSE55CG5ZmoXG4gKiDlnKjlrZDov5vnqIvkuK3lpITnkIbmiYDmnInoioLngrnnm7jlhbPmk43kvZxcbiAqL1xuQHJlZ2lzdGVyKCdOb2RlJylcbmV4cG9ydCBjbGFzcyBOb2RlU2VydmljZSBleHRlbmRzIEJhc2VTZXJ2aWNlPElOb2RlRXZlbnRzPiBpbXBsZW1lbnRzIElOb2RlU2VydmljZSB7XG4gICAgYXN5bmMgY3JlYXRlTm9kZUJ5VHlwZShwYXJhbXM6IElDcmVhdGVCeU5vZGVUeXBlUGFyYW1zKTogUHJvbWlzZTxJTm9kZSB8IG51bGw+IHtcbiAgICAgICAgbGV0IGNhbnZhc05lZWRlZCA9IHBhcmFtcy5jYW52YXNSZXF1aXJlZCB8fCBmYWxzZTtcbiAgICAgICAgY29uc3Qgbm9kZVR5cGUgPSBwYXJhbXMubm9kZVR5cGUgYXMgc3RyaW5nO1xuICAgICAgICBjb25zdCBwYXJhbXNBcnJheSA9IE5vZGVDb25maWdbbm9kZVR5cGVdO1xuICAgICAgICBpZiAoIXBhcmFtc0FycmF5IHx8IHBhcmFtc0FycmF5Lmxlbmd0aCA8IDApIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgTm9kZSB0eXBlICcke25vZGVUeXBlfScgaXMgbm90IGltcGxlbWVudGVkYCk7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IGFzc2V0VXVpZCA9IHBhcmFtc0FycmF5WzBdLmFzc2V0VXVpZCB8fCBudWxsO1xuICAgICAgICBjYW52YXNOZWVkZWQgPSBwYXJhbXNBcnJheVswXS5jYW52YXNSZXF1aXJlZCA/IHRydWUgOiBmYWxzZTtcbiAgICAgICAgY29uc3QgcHJvamVjdFR5cGUgPSBwYXJhbXNBcnJheVswXVsncHJvamVjdC10eXBlJ107XG4gICAgICAgIGNvbnN0IHdvcmtNb2RlID0gcGFyYW1zLndvcmtNb2RlO1xuICAgICAgICBpZiAocHJvamVjdFR5cGUgJiYgd29ya01vZGUgJiYgcHJvamVjdFR5cGUgIT09IHdvcmtNb2RlICYmIHBhcmFtc0FycmF5Lmxlbmd0aCA+IDEpIHtcbiAgICAgICAgICAgIGFzc2V0VXVpZCA9IHBhcmFtc0FycmF5WzFdWydhc3NldFV1aWQnXSB8fCBudWxsO1xuICAgICAgICAgICAgY2FudmFzTmVlZGVkID0gcGFyYW1zQXJyYXlbMV0uY2FudmFzUmVxdWlyZWQgPyB0cnVlIDogZmFsc2U7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gYXdhaXQgdGhpcy5fY3JlYXRlTm9kZShhc3NldFV1aWQsIGNhbnZhc05lZWRlZCwgcGFyYW1zLm5vZGVUeXBlID09IE5vZGVUeXBlLkVNUFRZLCBwYXJhbXMpO1xuICAgIH1cblxuICAgIGFzeW5jIGNyZWF0ZU5vZGVCeUFzc2V0KHBhcmFtczogSUNyZWF0ZUJ5QXNzZXRQYXJhbXMpOiBQcm9taXNlPElOb2RlIHwgbnVsbD4ge1xuICAgICAgICBjb25zdCBhc3NldFV1aWQgPSBhd2FpdCBScGMuZ2V0SW5zdGFuY2UoKS5yZXF1ZXN0KCdhc3NldE1hbmFnZXInLCAncXVlcnlVVUlEJywgW3BhcmFtcy5kYlVSTF0pO1xuICAgICAgICBpZiAoIWFzc2V0VXVpZCkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBBc3NldCBub3QgZm91bmQgZm9yIGRiVVJMOiAke3BhcmFtcy5kYlVSTH1gKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjYW52YXNOZWVkZWQgPSBwYXJhbXMuY2FudmFzUmVxdWlyZWQgfHwgZmFsc2U7XG4gICAgICAgIHJldHVybiBhd2FpdCB0aGlzLl9jcmVhdGVOb2RlKGFzc2V0VXVpZCwgY2FudmFzTmVlZGVkLCBmYWxzZSwgcGFyYW1zKTtcbiAgICB9XG5cbiAgICBhc3luYyBfY3JlYXRlTm9kZShhc3NldFV1aWQ6IHN0cmluZyB8IG51bGwsIGNhbnZhc05lZWRlZDogYm9vbGVhbiwgY2hlY2tVSVRyYW5zZm9ybTogYm9vbGVhbiwgcGFyYW1zOiBJQ3JlYXRlQnlOb2RlVHlwZVBhcmFtcyB8IElDcmVhdGVCeUFzc2V0UGFyYW1zKTogUHJvbWlzZTxJTm9kZSB8IG51bGw+IHtcbiAgICAgICAgY29uc3QgY3VycmVudFNjZW5lID0gU2VydmljZS5FZGl0b3IuZ2V0Um9vdE5vZGUoKTtcbiAgICAgICAgaWYgKCFjdXJyZW50U2NlbmUpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignRmFpbGVkIHRvIGNyZWF0ZSBub2RlOiB0aGUgc2NlbmUgaXMgbm90IG9wZW5lZC4nKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHdvcmtNb2RlID0gcGFyYW1zLndvcmtNb2RlIHx8ICcyZCc7XG4gICAgICAgIC8vIOS9v+eUqOWinuW8uueahOi3r+W+hOWkhOeQhuaWueazlVxuICAgICAgICBsZXQgcGFyZW50ID0gYXdhaXQgdGhpcy5fZ2V0T3JDcmVhdGVOb2RlQnlQYXRoKHBhcmFtcy5wYXRoKTtcbiAgICAgICAgaWYgKCFwYXJlbnQpIHtcbiAgICAgICAgICAgIHBhcmVudCA9IGN1cnJlbnRTY2VuZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCByZXN1bHROb2RlO1xuICAgICAgICBpZiAoYXNzZXRVdWlkKSB7XG4gICAgICAgICAgICBjb25zdCB7IG5vZGUsIGNhbnZhc1JlcXVpcmVkIH0gPSBhd2FpdCBjcmVhdGVOb2RlQnlBc3NldCh7XG4gICAgICAgICAgICAgICAgdXVpZDogYXNzZXRVdWlkLFxuICAgICAgICAgICAgICAgIGNhbnZhc1JlcXVpcmVkOiBjYW52YXNOZWVkZWRcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmVzdWx0Tm9kZSA9IG5vZGU7XG4gICAgICAgICAgICBwYXJlbnQgPSBhd2FpdCB0aGlzLmNoZWNrQ2FudmFzUmVxdWlyZWQod29ya01vZGUsIEJvb2xlYW4oY2FudmFzUmVxdWlyZWQpLCBwYXJlbnQsIHBhcmFtcy5wb3NpdGlvbiBhcyBWZWMzKSBhcyBOb2RlO1xuICAgICAgICB9XG4gICAgICAgIGlmICghcmVzdWx0Tm9kZSkge1xuICAgICAgICAgICAgcmVzdWx0Tm9kZSA9IG5ldyBjYy5Ob2RlKCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIXJlc3VsdE5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIOm7mOiupOWIm+W7uuiKgueCueaYr+S7jiBwcmVmYWIg5qih5p2/77yM5omA5Lul5Yid5aeL5pivIHByZWZhYiDoioLngrlcbiAgICAgICAgICog5piv5ZCm6KaBIHVubGluayDkuLrmma7pgJroioLngrlcbiAgICAgICAgICog5pyJIG5vZGVUeXBlIOivtOaYjuaYr+WGhee9rui1hOa6kOWIm+W7uueahO+8jOmcgOimgeenu+mZpCBwcmVmYWIgaW5mb1xuICAgICAgICAgKi9cbiAgICAgICAgaWYgKCdub2RlVHlwZScgaW4gcGFyYW1zKSB7XG4gICAgICAgICAgICBTZXJ2aWNlLlByZWZhYi5yZW1vdmVQcmVmYWJJbmZvRnJvbU5vZGUocmVzdWx0Tm9kZSwgdHJ1ZSk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocGFyYW1zLm5hbWUpIHtcbiAgICAgICAgICAgIHJlc3VsdE5vZGUubmFtZSA9IHBhcmFtcy5uYW1lO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5lbWl0KCdub2RlOmJlZm9yZS1hZGQnLCByZXN1bHROb2RlKTtcbiAgICAgICAgaWYgKHBhcmVudCkge1xuICAgICAgICAgICAgdGhpcy5lbWl0KCdub2RlOmJlZm9yZS1jaGFuZ2UnLCBwYXJlbnQpO1xuICAgICAgICB9XG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIOaWsOiKgueCueeahCBsYXllciDot5/pmo/niLbnuqfoioLngrnvvIzkvYbniLbnuqfoioLngrnkuLrlnLrmma/moLnoioLngrnpmaTlpJZcbiAgICAgICAgICogcGFyZW50LmxheWVyIOWPr+iDveS4uiAwIO+8iOeVjOmdouS4i+aLieahhuS4uiBOb25l77yJ77yM5q2k5oOF5Ya15LiL5paw6IqC54K55LiN6Lef6ZqPXG4gICAgICAgICAqL1xuICAgICAgICBpZiAocGFyZW50ICYmIHBhcmVudC5sYXllciAmJiBwYXJlbnQgIT09IFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCkpIHtcbiAgICAgICAgICAgIHNldExheWVyKHJlc3VsdE5vZGUsIHBhcmVudC5sYXllciwgdHJ1ZSk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocGFyYW1zLnBvc2l0aW9uKSB7XG4gICAgICAgICAgICByZXN1bHROb2RlLnNldFdvcmxkUG9zaXRpb24ocGFyYW1zLnBvc2l0aW9uKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJlc3VsdE5vZGUuc2V0UGFyZW50KHBhcmVudCwgcGFyYW1zLmtlZXBXb3JsZFRyYW5zZm9ybSk7XG4gICAgICAgIC8vIHNldFBhcmVudCDlkI7vvIxub2Rl55qEcGF0aOWPr+iDveS8muWPmO+8jG5vZGXnmoRuYW1l6ZyA6KaB5ZCM5q2lcGF0aOS4reWvueW6lOeahG5hbWVcbiAgICAgICAgY29uc3QgcGF0aCA9IE5vZGVNZ3IuZ2V0Tm9kZVBhdGgocmVzdWx0Tm9kZSk7XG4gICAgICAgIGNvbnN0IG5hbWUgPSBwYXRoLnNwbGl0KCcvJykucG9wKCk7XG4gICAgICAgIGlmIChuYW1lICYmIHJlc3VsdE5vZGUubmFtZSAhPT0gbmFtZSkge1xuICAgICAgICAgICAgcmVzdWx0Tm9kZS5uYW1lID0gbmFtZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY2hlY2tVSVRyYW5zZm9ybSkge1xuICAgICAgICAgICAgdGhpcy5lbnN1cmVVSVRyYW5zZm9ybUNvbXBvbmVudChyZXN1bHROb2RlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWPkemAgea3u+WKoOiKgueCueS6i+S7tu+8jOa3u+WKoOiKgueCueS4reeahOagueiKgueCuVxuICAgICAgICB0aGlzLmVtaXQoJ25vZGU6YWRkJywgcmVzdWx0Tm9kZSk7XG5cbiAgICAgICAgLy8g5Y+R6YCB6IqC54K55L+u5pS55raI5oGvXG4gICAgICAgIGlmIChwYXJlbnQpIHtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnbm9kZTpjaGFuZ2UnLCBwYXJlbnQsIHsgdHlwZTogTm9kZUV2ZW50VHlwZS5DSElMRF9DSEFOR0VEIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNjZW5lVXRpbHMuZ2VuZXJhdGVOb2RlSW5mbyhyZXN1bHROb2RlLCB0cnVlKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bmiJbliJvlu7rot6/lvoToioLngrlcbiAgICAgKi9cbiAgICBwcml2YXRlIGFzeW5jIF9nZXRPckNyZWF0ZU5vZGVCeVBhdGgocGF0aDogc3RyaW5nIHwgdW5kZWZpbmVkKTogUHJvbWlzZTxOb2RlIHwgbnVsbD4ge1xuICAgICAgICBpZiAoIXBhdGgpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5YWI5bCd6K+V6I635Y+W546w5pyJ6IqC54K5XG4gICAgICAgIGNvbnN0IHBhcmVudCA9IE5vZGVNZ3IuZ2V0Tm9kZUJ5UGF0aChwYXRoKTtcbiAgICAgICAgaWYgKHBhcmVudCkge1xuICAgICAgICAgICAgcmV0dXJuIHBhcmVudDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWmguaenOS4jeWtmOWcqO+8jOWImeWIm+W7uui3r+W+hFxuICAgICAgICByZXR1cm4gYXdhaXQgdGhpcy5fZW5zdXJlUGF0aEV4aXN0cyhwYXRoKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnoa7kv53ot6/lvoTlrZjlnKjvvIzlpoLmnpzkuI3lrZjlnKjliJnliJvlu7rnqbroioLngrlcbiAgICAgKi9cbiAgICBwcml2YXRlIGFzeW5jIF9lbnN1cmVQYXRoRXhpc3RzKHBhdGg6IHN0cmluZyB8IHVuZGVmaW5lZCk6IFByb21pc2U8Tm9kZSB8IG51bGw+IHtcbiAgICAgICAgaWYgKCFwYXRoKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGN1cnJlbnRTY2VuZSA9IFNlcnZpY2UuRWRpdG9yLmdldFJvb3ROb2RlKCk7XG4gICAgICAgIGlmICghY3VycmVudFNjZW5lKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWIhuWJsui3r+W+hFxuICAgICAgICBjb25zdCBwYXRoUGFydHMgPSBwYXRoLnNwbGl0KCcvJykuZmlsdGVyKHBhcnQgPT4gcGFydC50cmltKCkgIT09ICcnKTtcbiAgICAgICAgaWYgKHBhdGhQYXJ0cy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGN1cnJlbnRQYXJlbnQ6IE5vZGUgPSBjdXJyZW50U2NlbmU7XG5cbiAgICAgICAgLy8g6YCQ57qn5qOA5p+l5bm25Yib5bu66Lev5b6EXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGF0aFBhcnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBwYXRoUGFydCA9IHBhdGhQYXJ0c1tpXTtcbiAgICAgICAgICAgIGxldCBuZXh0Tm9kZSA9IGN1cnJlbnRQYXJlbnQuZ2V0Q2hpbGRCeU5hbWUocGF0aFBhcnQpO1xuXG4gICAgICAgICAgICBpZiAoIW5leHROb2RlKSB7XG4gICAgICAgICAgICAgICAgaWYgKHBhdGhQYXJ0ID09PSAnQ2FudmFzJykge1xuICAgICAgICAgICAgICAgICAgICBuZXh0Tm9kZSA9IGF3YWl0IHRoaXMuY2hlY2tDYW52YXNSZXF1aXJlZCgnMmQnLCB0cnVlLCBjdXJyZW50UGFyZW50LCB1bmRlZmluZWQpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIOWIm+W7uuepuuiKgueCuVxuICAgICAgICAgICAgICAgICAgICBuZXh0Tm9kZSA9IG5ldyBOb2RlKHBhdGhQYXJ0KTtcbiAgICAgICAgICAgICAgICAgICAgLy8g6K6+572u54i257qnXG4gICAgICAgICAgICAgICAgICAgIG5leHROb2RlLnNldFBhcmVudChjdXJyZW50UGFyZW50KTtcbiAgICAgICAgICAgICAgICAgICAgLy8g56Gu5L+d5paw5Yib5bu655qE6IqC54K55pyJ5b+F6KaB55qE57uE5Lu2XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuZW5zdXJlVUlUcmFuc2Zvcm1Db21wb25lbnQobmV4dE5vZGUpO1xuXG4gICAgICAgICAgICAgICAgICAgIC8vIOWPkemAgeiKgueCueWIm+W7uuS6i+S7tlxuICAgICAgICAgICAgICAgICAgICB0aGlzLmVtaXQoJ25vZGU6YWRkJywgbmV4dE5vZGUpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICghbmV4dE5vZGUpIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEZhaWxlZCB0byBjcmVhdGUgbm9kZTogdGhlIHBhdGggJHtwYXRofSBpcyBub3QgdmFsaWQuYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjdXJyZW50UGFyZW50ID0gbmV4dE5vZGU7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gY3VycmVudFBhcmVudDtcbiAgICB9XG5cbiAgICBhc3luYyBkZWxldGVOb2RlKHBhcmFtczogSURlbGV0ZU5vZGVQYXJhbXMpOiBQcm9taXNlPElEZWxldGVOb2RlUmVzdWx0IHwgbnVsbD4ge1xuICAgICAgICBjb25zdCBwYXRoID0gcGFyYW1zLnBhdGg7XG4gICAgICAgIGNvbnN0IG5vZGUgPSBOb2RlTWdyLmdldE5vZGVCeVBhdGgocGF0aCk7XG4gICAgICAgIGlmICghbm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDlj5HpgIHoioLngrnkv67mlLnmtojmga9cbiAgICAgICAgY29uc3QgcGFyZW50ID0gbm9kZS5wYXJlbnQ7XG4gICAgICAgIHRoaXMuZW1pdCgnbm9kZTpiZWZvcmUtcmVtb3ZlJywgbm9kZSk7XG4gICAgICAgIGlmIChwYXJlbnQpIHtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnbm9kZTpiZWZvcmUtY2hhbmdlJywgcGFyZW50KTtcbiAgICAgICAgfVxuXG4gICAgICAgIG5vZGUuc2V0UGFyZW50KG51bGwsIHBhcmFtcy5rZWVwV29ybGRUcmFuc2Zvcm0pO1xuICAgICAgICBub2RlLl9vYmpGbGFncyB8PSBDQ09iamVjdC5GbGFncy5EZXN0cm95ZWQ7XG4gICAgICAgIC8vIDMuNi4xIOeJueauiiBoYWNr77yM6K+35Zyo5ZCO57ut54mI5pys56e76ZmkXG4gICAgICAgIC8vIOebuOWFs+S/ruWkjSBwcjogaHR0cHM6Ly9naXRodWIuY29tL2NvY29zL2NvY29zLWVkaXRvci9wdWxsLzg5MFxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgdGhpcy5fd2Fsa05vZGUobm9kZSwgKGNoaWxkOiBhbnkpID0+IHtcbiAgICAgICAgICAgICAgICBjaGlsZC5fb2JqRmxhZ3MgfD0gQ0NPYmplY3QuRmxhZ3MuRGVzdHJveWVkO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oZXJyb3IpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5lbWl0KCdub2RlOnJlbW92ZScsIG5vZGUpO1xuXG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBwYXRoOiBwYXRoLFxuICAgICAgICB9O1xuICAgIH1cblxuICAgIHByaXZhdGUgX3dhbGtOb2RlKG5vZGU6IE5vZGUsIGZ1bmM6IEZ1bmN0aW9uKSB7XG4gICAgICAgIG5vZGUgJiYgbm9kZS5jaGlsZHJlbiAmJiBub2RlLmNoaWxkcmVuLmZvckVhY2goKGNoaWxkKSA9PiB7XG4gICAgICAgICAgICBmdW5jKGNoaWxkKTtcbiAgICAgICAgICAgIHRoaXMuX3dhbGtOb2RlKGNoaWxkLCBmdW5jKTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgYXN5bmMgdXBkYXRlTm9kZShwYXJhbXM6IElVcGRhdGVOb2RlUGFyYW1zKTogUHJvbWlzZTxJVXBkYXRlTm9kZVJlc3VsdD4ge1xuICAgICAgICBjb25zdCBub2RlID0gTm9kZU1nci5nZXROb2RlQnlQYXRoKHBhcmFtcy5wYXRoKTtcbiAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYOabtOaWsOiKgueCueWksei0pe+8jOaXoOazlemAmui/hyAke3BhcmFtcy5wYXRofSDmn6Xor6LliLDoioLngrlgKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuZW1pdCgnbm9kZTpiZWZvcmUtY2hhbmdlJywgbm9kZSk7XG4gICAgICAgIC8vIFRPRE8g5bCR5LqGIHBhcmVudCDlsZ7mgKfnmoTorr7nva5cbiAgICAgICAgLy8gaWYgKHBhdGggPT09ICdwYXJlbnQnICYmIG5vZGUucGFyZW50KSB7XG4gICAgICAgIC8vICAgLy8g5Y+R6YCB6IqC54K55L+u5pS55raI5oGvXG4gICAgICAgIC8vICAgLy8gdGhpcy5lbWl0KCdiZWZvcmUtY2hhbmdlJywgbm9kZS5wYXJlbnQpO1xuICAgICAgICAvLyB9XG5cbiAgICAgICAgaWYgKHBhcmFtcy5uYW1lICYmIHBhcmFtcy5uYW1lICE9PSBub2RlLm5hbWUpIHtcbiAgICAgICAgICAgIE5vZGVNZ3IudXBkYXRlTm9kZU5hbWUobm9kZS51dWlkLCBwYXJhbXMubmFtZSk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVE9ETyDov5nph4zpnIDopoHmjInnhacgM3gg55SoIHNldFByb3BlcnR5IOeahOaWueW8j+WOu+i1i+WAvO+8jOWboOS4uiBwcmVmYWIg6YKj6L656ZyA6KaBIHBhdGhcbiAgICAgICAgY29uc3QgcGF0aHM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGlmIChwYXJhbXMucHJvcGVydGllcykge1xuICAgICAgICAgICAgY29uc3Qgb3B0aW9ucyA9IHBhcmFtcy5wcm9wZXJ0aWVzO1xuICAgICAgICAgICAgaWYgKG9wdGlvbnMuYWN0aXZlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBub2RlLmFjdGl2ZSA9IG9wdGlvbnMuYWN0aXZlO1xuICAgICAgICAgICAgICAgIHBhdGhzLnB1c2goJ2FjdGl2ZScpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKG9wdGlvbnMucG9zaXRpb24pIHtcbiAgICAgICAgICAgICAgICBub2RlLnNldFBvc2l0aW9uKG9wdGlvbnMucG9zaXRpb24gYXMgVmVjMyk7XG4gICAgICAgICAgICAgICAgcGF0aHMucHVzaCgncG9zaXRpb24nKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIGlmIChvcHRpb25zLndvcmxkUG9zaXRpb24pIHtcbiAgICAgICAgICAgIC8vICAgICBub2RlLnNldFdvcmxkUG9zaXRpb24ob3B0aW9ucy53b3JsZFBvc2l0aW9uIGFzIFZlYzMpO1xuICAgICAgICAgICAgLy8gfVxuICAgICAgICAgICAgaWYgKG9wdGlvbnMucm90YXRpb24pIHtcbiAgICAgICAgICAgICAgICBub2RlLnJvdGF0aW9uID0gb3B0aW9ucy5yb3RhdGlvbiBhcyBRdWF0O1xuICAgICAgICAgICAgICAgIHBhdGhzLnB1c2goJ3JvdGF0aW9uJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBpZiAob3B0aW9ucy53b3JsZFJvdGF0aW9uKSB7XG4gICAgICAgICAgICAvLyAgICAgbm9kZS53b3JsZFJvdGF0aW9uID0gb3B0aW9ucy53b3JsZFJvdGF0aW9uIGFzIFF1YXQ7XG4gICAgICAgICAgICAvLyB9XG4gICAgICAgICAgICBpZiAob3B0aW9ucy5ldWxlckFuZ2xlcykge1xuICAgICAgICAgICAgICAgIG5vZGUuZXVsZXJBbmdsZXMgPSBvcHRpb25zLmV1bGVyQW5nbGVzIGFzIFZlYzM7XG4gICAgICAgICAgICAgICAgcGF0aHMucHVzaCgnZXVsZXJBbmdsZXMnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIGlmIChvcHRpb25zLmFuZ2xlKSB7XG4gICAgICAgICAgICAvLyAgICAgbm9kZS5hbmdsZSA9IG9wdGlvbnMuYW5nbGU7XG4gICAgICAgICAgICAvLyB9XG4gICAgICAgICAgICBpZiAob3B0aW9ucy5zY2FsZSkge1xuICAgICAgICAgICAgICAgIG5vZGUuc2NhbGUgPSBvcHRpb25zLnNjYWxlIGFzIFZlYzM7XG4gICAgICAgICAgICAgICAgcGF0aHMucHVzaCgnc2NhbGUnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIGlmIChvcHRpb25zLndvcmxkU2NhbGUpIHtcbiAgICAgICAgICAgIC8vICAgICBub2RlLndvcmxkU2NhbGUgPSBvcHRpb25zLndvcmxkU2NhbGUgYXMgVmVjMztcbiAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgIC8vIGlmIChvcHRpb25zLmZvcndhcmQpIHtcbiAgICAgICAgICAgIC8vICAgICBub2RlLmZvcndhcmQgPSBvcHRpb25zLmZvcndhcmQgYXMgVmVjMztcbiAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgIGlmIChvcHRpb25zLm1vYmlsaXR5KSB7XG4gICAgICAgICAgICAgICAgbm9kZS5tb2JpbGl0eSA9IG9wdGlvbnMubW9iaWxpdHk7XG4gICAgICAgICAgICAgICAgcGF0aHMucHVzaCgnbW9iaWxpdHknKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChvcHRpb25zLmxheWVyKSB7XG4gICAgICAgICAgICAgICAgbm9kZS5sYXllciA9IG9wdGlvbnMubGF5ZXI7XG4gICAgICAgICAgICAgICAgcGF0aHMucHVzaCgnbGF5ZXInKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIGlmIChvcHRpb25zLmhhc0NoYW5nZWRGbGFncykge1xuICAgICAgICAgICAgLy8gICAgIG5vZGUuaGFzQ2hhbmdlZEZsYWdzID0gb3B0aW9ucy5oYXNDaGFuZ2VkRmxhZ3M7XG4gICAgICAgICAgICAvLyB9XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBpbmZvID0ge1xuICAgICAgICAgICAgcGF0aDogTm9kZU1nci5nZXROb2RlUGF0aChub2RlKSxcbiAgICAgICAgfTtcblxuICAgICAgICBmb3IgKGNvbnN0IHBhdGggb2YgcGF0aHMpIHtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnbm9kZTpjaGFuZ2UnLCBub2RlLCB7IHR5cGU6IE5vZGVFdmVudFR5cGUuU0VUX1BST1BFUlRZLCBwcm9wUGF0aDogcGF0aCB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFRPRE8g5bCR5LqGIHBhcmVudCDlsZ7mgKfnmoTorr7nva5cbiAgICAgICAgLy8g5pS55Y+Y54i25a2Q5YWz57O7XG4gICAgICAgIC8vIGlmIChwYXRoID09PSAncGFyZW50JyAmJiBub2RlLnBhcmVudCkge1xuICAgICAgICAvLyAgICAgLy8g5Y+R6YCB6IqC54K55L+u5pS55raI5oGvXG4gICAgICAgIC8vICAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIG5vZGUucGFyZW50LCB7IHR5cGU6IE5vZGVPcGVyYXRpb25UeXBlLlNFVF9QUk9QRVJUWSwgcHJvcFBhdGg6ICdjaGlsZHJlbicsIHJlY29yZDogcmVjb3JkIH0pO1xuICAgICAgICAvLyB9XG4gICAgICAgIHJldHVybiBpbmZvO1xuICAgIH1cblxuICAgIGFzeW5jIHF1ZXJ5Tm9kZShwYXJhbXM6IElRdWVyeU5vZGVQYXJhbXMpOiBQcm9taXNlPElOb2RlIHwgbnVsbD4ge1xuICAgICAgICBjb25zdCBub2RlID0gTm9kZU1nci5nZXROb2RlQnlQYXRoKHBhcmFtcy5wYXRoKTtcbiAgICAgICAgaWYgKCFub2RlKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gc2NlbmVVdGlscy5nZW5lcmF0ZU5vZGVJbmZvKG5vZGUsIHBhcmFtcy5xdWVyeUNoaWxkcmVuIHx8IGZhbHNlKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnoa7kv53oioLngrnmnIkgVUlUcmFuc2Zvcm0g57uE5Lu2XG4gICAgICog55uu5YmN5Y+q6ZyA5L+d6Zqc5Zyo5Yib5bu656m66IqC54K555qE5pe25YCZ5qOA5p+l5Lu75oSP5LiK57qn5piv5ZCm5Li6IGNhbnZhc1xuICAgICAqL1xuICAgIGVuc3VyZVVJVHJhbnNmb3JtQ29tcG9uZW50KG5vZGU6IE5vZGUpIHtcbiAgICAgICAgaWYgKG5vZGUgaW5zdGFuY2VvZiBjYy5Ob2RlICYmIG5vZGUuY2hpbGRyZW4ubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICAvLyDnqbroioLngrlcbiAgICAgICAgICAgIGxldCBpbnNpZGUgPSBmYWxzZTtcbiAgICAgICAgICAgIGxldCBwYXJlbnQgPSBub2RlLnBhcmVudDtcblxuICAgICAgICAgICAgd2hpbGUgKHBhcmVudCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNvbXBvbmVudHMgPSBwYXJlbnQuY29tcG9uZW50cy5tYXAoKGNvbXApID0+IGNjLmpzLmdldENsYXNzTmFtZShjb21wLmNvbnN0cnVjdG9yKSk7XG4gICAgICAgICAgICAgICAgaWYgKGNvbXBvbmVudHMuaW5jbHVkZXMoJ2NjLkNhbnZhcycpKSB7XG4gICAgICAgICAgICAgICAgICAgIGluc2lkZSA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBwYXJlbnQgPSBwYXJlbnQucGFyZW50O1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoaW5zaWRlKSB7XG4gICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgbm9kZS5hZGRDb21wb25lbnQoJ2NjLlVJVHJhbnNmb3JtJyk7XG4gICAgICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5qOA5p+l5bm25qC55o2u6ZyA6KaB5Yib5bu6IGNhbnZhc+iKgueCueaIluS4uueItue6p+a3u+WKoFVJVHJhbnNmb3Jt57uE5Lu277yM6L+U5Zue54i257qn6IqC54K577yM5aaC5p6c6ZyA6KaBY2FudmFz6IqC54K577yM5YiZ54i257qn6IqC54K55Lya5pivY2FudmFz6IqC54K5XG4gICAgICogQHBhcmFtIHdvcmtNb2RlXG4gICAgICogQHBhcmFtIGNhbnZhc1JlcXVpcmVkUGFyYW1cbiAgICAgKiBAcGFyYW0gcGFyZW50XG4gICAgICogQHBhcmFtIHBvc2l0aW9uXG4gICAgICogQHJldHVybnNcbiAgICAgKi9cbiAgICBhc3luYyBjaGVja0NhbnZhc1JlcXVpcmVkKHdvcmtNb2RlOiBzdHJpbmcsIGNhbnZhc1JlcXVpcmVkUGFyYW06IGJvb2xlYW4gfCB1bmRlZmluZWQsIHBhcmVudDogTm9kZSB8IG51bGwsIHBvc2l0aW9uOiBWZWMzIHwgdW5kZWZpbmVkKTogUHJvbWlzZTxOb2RlIHwgbnVsbD4ge1xuXG4gICAgICAgIGlmIChjYW52YXNSZXF1aXJlZFBhcmFtICYmIHBhcmVudD8uaXNWYWxpZCkge1xuICAgICAgICAgICAgbGV0IGNhbnZhc05vZGU6IE5vZGUgfCBudWxsO1xuXG4gICAgICAgICAgICBjYW52YXNOb2RlID0gZ2V0VUlDYW52YXNOb2RlKHBhcmVudCk7XG4gICAgICAgICAgICBpZiAoY2FudmFzTm9kZSkge1xuICAgICAgICAgICAgICAgIHBhcmVudCA9IGNhbnZhc05vZGU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIOiHquWKqOWIm+W7uuS4gOS4qiBjYW52YXMg6IqC54K5XG4gICAgICAgICAgICBpZiAoIWNhbnZhc05vZGUpIHtcbiAgICAgICAgICAgICAgICAvLyBUT0RPIOi/memHjOS8muWvvOiHtOWmguaenOWcqCAzRCDlnLrmma/kuIvliJvlu7ogMmQgY2FudmFzIOaRhOWDj+acuueahOS8mOWFiOe6p+i3n+S4u+aRhOWDj+acuuS4gOagt++8jFxuICAgICAgICAgICAgICAgIC8vICDlr7zoh7TmmL7npLrkuI3lh7ogVUkg5p2l77yM5YWI6YO955SoIHVpIGNhbnZhc1xuICAgICAgICAgICAgICAgIGNvbnN0IGNhbnZhc0Fzc2V0VXVpZCA9ICdmNzczZGIyMS02MmI4LTQ1NDAtOTU2YS0yOWJhY2Y1ZGRiZjUnO1xuXG4gICAgICAgICAgICAgICAgLy8gLy8gMmQg6aG555uu5Yib5bu655qEIHVpIOiKgueCue+8jGNhbnZhcyDkuIvnmoQgY2FtZXJhIOeahCB2aXNpYmlsaXR5IOm7mOiupOWLvuS4iiBkZWZhdWx0XG4gICAgICAgICAgICAgICAgLy8gaWYgKHdvcmtNb2RlID09PSAnMmQnKSB7XG4gICAgICAgICAgICAgICAgLy8gICAgIGNhbnZhc0Fzc2V0VXVpZCA9ICc0YzMzNjAwZS05Y2E5LTQ4M2ItYjczNC05NDYwMDgyNjE2OTcnO1xuICAgICAgICAgICAgICAgIC8vIH1cblxuICAgICAgICAgICAgICAgIGNvbnN0IGNhbnZhc0Fzc2V0ID0gYXdhaXQgbG9hZEFueTxQcmVmYWI+KGNhbnZhc0Fzc2V0VXVpZCk7XG4gICAgICAgICAgICAgICAgY2FudmFzTm9kZSA9IGNjLmluc3RhbnRpYXRlKGNhbnZhc0Fzc2V0KSBhcyBOb2RlO1xuICAgICAgICAgICAgICAgIFNlcnZpY2UuUHJlZmFiLnJlbW92ZVByZWZhYkluZm9Gcm9tTm9kZShjYW52YXNOb2RlKTtcblxuICAgICAgICAgICAgICAgIGlmIChwYXJlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgcGFyZW50LmFkZENoaWxkKGNhbnZhc05vZGUpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBwYXJlbnQgPSBjYW52YXNOb2RlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyDnm67liY0gY2FudmFzIOm7mOiupCB6IOS4uiAx77yM6ICM5ouW5pS+5YiwIENhbnZhcyDnmoTmjqfku7blm6DkuLrmo4DmtYvnmoTmmK8geiDkuLogMCDnmoTlubPpnaLvvIzmiYDku6Xov5novrnlhYjlvLrliLbmioogeiDorr7nva7kuLrlkowgY2FudmFzIOeahOS4gOagt1xuICAgICAgICAgICAgaWYgKHBvc2l0aW9uKSB7XG4gICAgICAgICAgICAgICAgcG9zaXRpb24ueiA9IGNhbnZhc05vZGUucG9zaXRpb24uejtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcGFyZW50O1xuICAgIH1cblxuICAgIHB1YmxpYyBvbkVkaXRvck9wZW5lZCgpIHtcbiAgICAgICAgY29uc3Qgbm9kZU1hcCA9IE5vZGVNZ3IuZ2V0Tm9kZXNJblNjZW5lKCk7XG4gICAgICAgIC8vIOWcuuaZr+i9veWFpeWQjuimgeWwhueOsOacieiKgueCueebkeWQrOaJgOmcgOS6i+S7tlxuICAgICAgICBPYmplY3Qua2V5cyhub2RlTWFwKS5mb3JFYWNoKChrZXkpID0+IHtcbiAgICAgICAgICAgIHRoaXMucmVnaXN0ZXJFdmVudExpc3RlbmVycyhub2RlTWFwW2tleV0pO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5yZWdpc3Rlck5vZGVNZ3JFdmVudHMoKTtcbiAgICAgICAgU2VydmljZS5Db21wb25lbnQuaW5pdCgpO1xuICAgIH1cblxuICAgIHB1YmxpYyBvbkVkaXRvckNsb3NlZCgpIHtcbiAgICAgICAgU2VydmljZS5Db21wb25lbnQudW5yZWdpc3RlckNvbXBNZ3JFdmVudHMoKTtcbiAgICAgICAgdGhpcy51bnJlZ2lzdGVyTm9kZU1nckV2ZW50cygpO1xuICAgICAgICBjb25zdCBub2RlTWFwID0gTm9kZU1nci5nZXROb2RlcygpO1xuICAgICAgICBPYmplY3Qua2V5cyhub2RlTWFwKS5mb3JFYWNoKChrZXkpID0+IHtcbiAgICAgICAgICAgIHRoaXMudW5yZWdpc3RlckV2ZW50TGlzdGVuZXJzKG5vZGVNYXBba2V5XSk7XG4gICAgICAgIH0pO1xuICAgICAgICBOb2RlTWdyLmNsZWFyKCk7XG4gICAgICAgIEVkaXRvckV4dGVuZHMuQ29tcG9uZW50LmNsZWFyKCk7XG4gICAgfVxuXG4gICAgLy8gLS0tLS0tLS0tLVxuXG4gICAgcHJpdmF0ZSByZWFkb25seSBOb2RlSGFuZGxlcnMgPSB7XG4gICAgICAgIFtOb2RlLkV2ZW50VHlwZS5UUkFOU0ZPUk1fQ0hBTkdFRF06ICdvbk5vZGVUcmFuc2Zvcm1DaGFuZ2VkJyxcbiAgICAgICAgW05vZGUuRXZlbnRUeXBlLlNJWkVfQ0hBTkdFRF06ICdvbk5vZGVTaXplQ2hhbmdlZCcsXG4gICAgICAgIFtOb2RlLkV2ZW50VHlwZS5BTkNIT1JfQ0hBTkdFRF06ICdvbk5vZGVBbmNob3JDaGFuZ2VkJyxcbiAgICAgICAgW05vZGUuRXZlbnRUeXBlLkNISUxEX0FEREVEXTogJ29uTm9kZVBhcmVudENoYW5nZWQnLFxuICAgICAgICBbTm9kZS5FdmVudFR5cGUuQ0hJTERfUkVNT1ZFRF06ICdvbk5vZGVQYXJlbnRDaGFuZ2VkJyxcbiAgICAgICAgW05vZGUuRXZlbnRUeXBlLkxJR0hUX1BST0JFX0NIQU5HRURdOiAnb25MaWdodFByb2JlQ2hhbmdlZCcsXG4gICAgfSBhcyBjb25zdDtcbiAgICBwcml2YXRlIG5vZGVIYW5kbGVycyA9IG5ldyBNYXA8c3RyaW5nLCBGdW5jdGlvbj4oKTtcblxuICAgIC8qKlxuICAgICAqIOebkeWQrOW8leaTjuWPkeWHuueahCBub2RlIOS6i+S7tlxuICAgICAqIEBwYXJhbSB7Kn0gbm9kZVxuICAgICAqL1xuICAgIHJlZ2lzdGVyRXZlbnRMaXN0ZW5lcnMobm9kZTogTm9kZSkge1xuICAgICAgICBpZiAoIW5vZGUgfHwgIW5vZGUuaXNWYWxpZCB8fCBpc0VkaXRvck5vZGUobm9kZSkpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOmBjeWOhuS6i+S7tuaYoOWwhOihqO+8jOe7n+S4gOazqOWGjOS6i+S7tlxuICAgICAgICBPYmplY3QuZW50cmllcyh0aGlzLk5vZGVIYW5kbGVycykuZm9yRWFjaCgoW2V2ZW50VHlwZSwgaGFuZGxlck5hbWVdKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBib3VuZEhhbmRsZXIgPSAodGhpcyBhcyBhbnkpW2hhbmRsZXJOYW1lXS5iaW5kKHRoaXMsIG5vZGUpO1xuICAgICAgICAgICAgbm9kZS5vbihldmVudFR5cGUsIGJvdW5kSGFuZGxlciwgdGhpcyk7XG4gICAgICAgICAgICB0aGlzLm5vZGVIYW5kbGVycy5zZXQoYCR7ZXZlbnRUeXBlfV8ke25vZGUudXVpZH1gLCBib3VuZEhhbmRsZXIpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDlj5bmtojnm5HlkKzlvJXmk47lj5Hlh7rnmoRub2Rl5LqL5Lu2XG4gICAgICogQHBhcmFtIHsqfSBub2RlXG4gICAgICovXG4gICAgdW5yZWdpc3RlckV2ZW50TGlzdGVuZXJzKG5vZGU6IE5vZGUpIHtcbiAgICAgICAgaWYgKCFub2RlIHx8ICFub2RlLmlzVmFsaWQgfHwgaXNFZGl0b3JOb2RlKG5vZGUpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICAvLyDpgY3ljobkuovku7bmmKDlsITooajvvIznu5/kuIDlj5bmtojkuovku7ZcbiAgICAgICAgT2JqZWN0LmtleXModGhpcy5Ob2RlSGFuZGxlcnMpLmZvckVhY2goZXZlbnRUeXBlID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGtleSA9IGAke2V2ZW50VHlwZX1fJHtub2RlLnV1aWR9YDtcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSB0aGlzLm5vZGVIYW5kbGVycy5nZXQoa2V5KTtcbiAgICAgICAgICAgIGlmIChoYW5kbGVyKSB7XG4gICAgICAgICAgICAgICAgbm9kZS5vZmYoZXZlbnRUeXBlLCBoYW5kbGVyKTtcbiAgICAgICAgICAgICAgICB0aGlzLm5vZGVIYW5kbGVycy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSByZWFkb25seSBOb2RlTWdyRXZlbnRIYW5kbGVycyA9IHtcbiAgICAgICAgWydhZGQnXTogJ2FkZCcsXG4gICAgICAgIFsnY2hhbmdlJ106ICdjaGFuZ2UnLFxuICAgICAgICBbJ3JlbW92ZSddOiAncmVtb3ZlJyxcbiAgICB9IGFzIGNvbnN0O1xuICAgIHByaXZhdGUgbm9kZU1nckV2ZW50SGFuZGxlcnMgPSBuZXcgTWFwPHN0cmluZywgKC4uLmFyZ3M6IFtdKSA9PiB2b2lkPigpO1xuICAgIC8qKlxuICAgICAqIOazqOWGjOW8leaTjiBOb2RlIOeuoeeQhuebuOWFs+S6i+S7tueahOebkeWQrFxuICAgICAqL1xuICAgIHJlZ2lzdGVyTm9kZU1nckV2ZW50cygpIHtcbiAgICAgICAgdGhpcy51bnJlZ2lzdGVyTm9kZU1nckV2ZW50cygpO1xuICAgICAgICBPYmplY3QuZW50cmllcyh0aGlzLk5vZGVNZ3JFdmVudEhhbmRsZXJzKS5mb3JFYWNoKChbZXZlbnRUeXBlLCBoYW5kbGVyTmFtZV0pID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSAodGhpcyBhcyBhbnkpW2hhbmRsZXJOYW1lXS5iaW5kKHRoaXMpO1xuICAgICAgICAgICAgTm9kZU1nci5vbihldmVudFR5cGUsIGhhbmRsZXIpO1xuICAgICAgICAgICAgdGhpcy5ub2RlTWdyRXZlbnRIYW5kbGVycy5zZXQoZXZlbnRUeXBlLCBoYW5kbGVyKTtcbiAgICAgICAgICAgIC8vIGNvbnNvbGUubG9nKGBOb2RlTWdyIG9uICR7ZXZlbnRUeXBlfWApO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICB1bnJlZ2lzdGVyTm9kZU1nckV2ZW50cygpIHtcbiAgICAgICAgZm9yIChjb25zdCBldmVudFR5cGUgb2YgdGhpcy5ub2RlTWdyRXZlbnRIYW5kbGVycy5rZXlzKCkpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSB0aGlzLm5vZGVNZ3JFdmVudEhhbmRsZXJzLmdldChldmVudFR5cGUpO1xuICAgICAgICAgICAgaWYgKGhhbmRsZXIpIHtcbiAgICAgICAgICAgICAgICBOb2RlTWdyLm9mZihldmVudFR5cGUsIGhhbmRsZXIpO1xuICAgICAgICAgICAgICAgIHRoaXMubm9kZU1nckV2ZW50SGFuZGxlcnMuZGVsZXRlKGV2ZW50VHlwZSk7XG4gICAgICAgICAgICAgICAgLy8gY29uc29sZS5sb2coYE5vZGVNZ3Igb2ZmICR7ZXZlbnRUeXBlfWApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgb25Ob2RlVHJhbnNmb3JtQ2hhbmdlZCAobm9kZTogTm9kZSwgdHJhbnNmb3JtQml0OiBUcmFuc2Zvcm1CaXQpIHtcbiAgICAgICAgY29uc3QgY2hhbmdlT3B0czogSUNoYW5nZU5vZGVPcHRpb25zID0geyB0eXBlOiBOb2RlRXZlbnRUeXBlLlRSQU5TRk9STV9DSEFOR0VELCBzb3VyY2U6IEV2ZW50U291cmNlVHlwZS5FTkdJTkUgfTtcblxuICAgICAgICBzd2l0Y2ggKHRyYW5zZm9ybUJpdCkge1xuICAgICAgICAgICAgY2FzZSBOb2RlLlRyYW5zZm9ybUJpdC5QT1NJVElPTjpcbiAgICAgICAgICAgICAgICBjaGFuZ2VPcHRzLnByb3BQYXRoID0gJ3Bvc2l0aW9uJztcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgTm9kZS5UcmFuc2Zvcm1CaXQuUk9UQVRJT046XG4gICAgICAgICAgICAgICAgY2hhbmdlT3B0cy5wcm9wUGF0aCA9ICdyb3RhdGlvbic7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE5vZGUuVHJhbnNmb3JtQml0LlNDQUxFOlxuICAgICAgICAgICAgICAgIGNoYW5nZU9wdHMucHJvcFBhdGggPSAnc2NhbGUnO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5lbWl0KCdub2RlOmNoYW5nZScsIG5vZGUsIGNoYW5nZU9wdHMpO1xuICAgIH1cblxuICAgIG9uTm9kZVNpemVDaGFuZ2VkIChub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IGNoYW5nZU9wdHM6IElDaGFuZ2VOb2RlT3B0aW9ucyA9IHsgdHlwZTogTm9kZUV2ZW50VHlwZS5TSVpFX0NIQU5HRUQsIHNvdXJjZTogRXZlbnRTb3VyY2VUeXBlLkVOR0lORSB9O1xuICAgICAgICBjb25zdCB1aVRyYW5zZm9ybSA9IG5vZGUuZ2V0Q29tcG9uZW50KFVJVHJhbnNmb3JtKTtcbiAgICAgICAgaWYgKHVpVHJhbnNmb3JtKSB7XG4gICAgICAgICAgICBjb25zdCBpbmRleCA9IG5vZGUuY29tcG9uZW50cy5pbmRleE9mKHVpVHJhbnNmb3JtKTtcbiAgICAgICAgICAgIGNoYW5nZU9wdHMucHJvcFBhdGggPSBgX2NvbXBvbmVudHMuJHtpbmRleH0uY29udGVudFNpemVgO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZW1pdCgnbm9kZTpjaGFuZ2UnLCBub2RlLCBjaGFuZ2VPcHRzKTtcbiAgICB9XG5cbiAgICBvbk5vZGVBbmNob3JDaGFuZ2VkIChub2RlOiBOb2RlKSB7XG4gICAgICAgIGNvbnN0IGNoYW5nZU9wdHM6IElDaGFuZ2VOb2RlT3B0aW9ucyA9IHsgdHlwZTogTm9kZUV2ZW50VHlwZS5BTkNIT1JfQ0hBTkdFRCwgc291cmNlOiBFdmVudFNvdXJjZVR5cGUuRU5HSU5FIH07XG4gICAgICAgIGNvbnN0IHVpVHJhbnNmb3JtID0gbm9kZS5nZXRDb21wb25lbnQoVUlUcmFuc2Zvcm0pO1xuICAgICAgICBpZiAodWlUcmFuc2Zvcm0pIHtcbiAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gbm9kZS5jb21wb25lbnRzLmluZGV4T2YodWlUcmFuc2Zvcm0pO1xuICAgICAgICAgICAgY2hhbmdlT3B0cy5wcm9wUGF0aCA9IGBfY29tcG9uZW50cy4ke2luZGV4fS5hbmNob3JQb2ludGA7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0KCdub2RlOmNoYW5nZScsIG5vZGUsIGNoYW5nZU9wdHMpO1xuICAgIH1cblxuICAgIG9uTm9kZVBhcmVudENoYW5nZWQgKHBhcmVudDogTm9kZSwgY2hpbGQ6IE5vZGUpIHtcbiAgICAgICAgaWYgKGlzRWRpdG9yTm9kZShjaGlsZCkpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuZW1pdCgnbm9kZTpjaGFuZ2UnLCBwYXJlbnQsIHsgdHlwZTogTm9kZUV2ZW50VHlwZS5DSElMRF9DSEFOR0VEIH0pO1xuXG4gICAgICAgIC8vIOiHqui6qyBwYXJlbnQgPSBudWxsIOS4uuWIoOmZpO+8jOacgOWQjuS8muaciSBkZWxldGVkIOa2iOaBr++8jOaJgOS7peS4jemcgOimgeWGjeWPkSBjaGFuZ2VkIOa2iOaBr1xuICAgICAgICBpZiAoY2hpbGQucGFyZW50KSB7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ25vZGU6Y2hhbmdlJywgY2hpbGQsIHsgdHlwZTogTm9kZUV2ZW50VHlwZS5QQVJFTlRfQ0hBTkdFRCB9KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIG9uTGlnaHRQcm9iZUNoYW5nZWQobm9kZTogTm9kZSkge1xuICAgICAgICBjb25zdCBjaGFuZ2VPcHRzOiBJQ2hhbmdlTm9kZU9wdGlvbnMgPSB7IHR5cGU6IE5vZGVFdmVudFR5cGUuTElHSFRfUFJPQkVfQ0hBTkdFRCwgc291cmNlOiBFdmVudFNvdXJjZVR5cGUuRU5HSU5FIH07XG4gICAgICAgIHRoaXMuZW1pdCgnbm9kZTpjaGFuZ2UnLCBub2RlLCBjaGFuZ2VPcHRzKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmt7vliqDkuIDkuKroioLngrnliLDnrqHnkIblmajlhoVcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqIEBwYXJhbSB7Kn0gbm9kZVxuICAgICAqL1xuICAgIGFkZCh1dWlkOiBzdHJpbmcsIG5vZGU6IE5vZGUpIHtcbiAgICAgICAgdGhpcy5yZWdpc3RlckV2ZW50TGlzdGVuZXJzKG5vZGUpO1xuXG4gICAgICAgIGlmICghaXNFZGl0b3JOb2RlKG5vZGUpKSB7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ25vZGU6YWRkZWQnLCBub2RlKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS4gOS4quiKgueCueiiq+S/ruaUuSznlLEgRWRpdG9yRXh0ZW5kcy5Ob2RlLmVtaXQoJ2NoYW5nZScpIOinpuWPkVxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICogQHBhcmFtIG5vZGVcbiAgICAgKi9cbiAgICBjaGFuZ2UodXVpZDogc3RyaW5nLCBub2RlOiBOb2RlKSB7XG4gICAgICAgIGlmICghaXNFZGl0b3JOb2RlKG5vZGUpKSB7XG4gICAgICAgICAgICAvLyDov5nph4zmmK/lm6DkuLogTE9EIOe7hOS7tuWcqOaMguWIsOWcuuaZr+eahOaXtuWAme+8jOS/ruaUueS6huiHquW3seeahOaVsOaNru+8jOS9hue8lui+keWZqOaaguaXtuaXoOazleefpemBk+S/ruaUueS6huWTquS6m+aVsOaNrlxuICAgICAgICAgICAgLy8g5omA5Lul6ZKI5a+5IExPRCDpg6jliIbvvIzlop7liqDkuoYgcHJvcFBhdGgsIHByZWZhYiDmiY3og73mraPluLjkv67mlLlcbiAgICAgICAgICAgIGxldCBwYXRoID0gJyc7XG4gICAgICAgICAgICBjb25zdCBsb2RHcm91cCA9IG5vZGUuZ2V0Q29tcG9uZW50KExPREdyb3VwKTtcbiAgICAgICAgICAgIGlmIChsb2RHcm91cCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gbm9kZS5jb21wb25lbnRzLmluZGV4T2YobG9kR3JvdXApO1xuICAgICAgICAgICAgICAgIHBhdGggPSBgX19jb21wc19fLiR7aW5kZXh9YDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuZW1pdCgnbm9kZTpjaGFuZ2UnLCBub2RlLCB7IHR5cGU6IE5vZGVFdmVudFR5cGUuU0VUX1BST1BFUlRZLCBwcm9wUGF0aDogcGF0aCB9KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS7jueuoeeQhuWZqOWGheenu+mZpOS4gOS4quaMh+WumueahOiKgueCuVxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICogQHBhcmFtIHsqfSBub2RlXG4gICAgICovXG4gICAgcmVtb3ZlKHV1aWQ6IHN0cmluZywgbm9kZTogTm9kZSkge1xuICAgICAgICB0aGlzLnVucmVnaXN0ZXJFdmVudExpc3RlbmVycyhub2RlKTtcbiAgICAgICAgaWYgKCFpc0VkaXRvck5vZGUobm9kZSkpIHtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnbm9kZTpyZW1vdmVkJywgbm9kZSwgeyBzb3VyY2U6IEV2ZW50U291cmNlVHlwZS5FTkdJTkUgfSk7XG4gICAgICAgIH1cbiAgICB9XG59XG5cbiJdfQ==