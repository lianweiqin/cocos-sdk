'use strict';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const events_1 = require("events");
const ObjectWalker = __importStar(require("../missing-reporter/object-walker"));
const utils_1 = __importDefault(require("../../../base/utils"));
const node_path_manager_1 = __importDefault(require("./node-path-manager"));
const lodash = require('lodash');
class NodeManager extends events_1.EventEmitter {
    // 当前在场景树中的节点集合,包括在层级管理器中隐藏的
    allow = false;
    _map = {};
    _parentChildren = new Map(); // 父节点UUID -> 子节点UUID集合
    // 被删除节点集合,为了undo，编辑器不会把Node删除
    // _recycle: { [index: string]: any } = {};
    /**
     * 新增一个节点，当引擎将一个节点添加到场景树中，同时会遍历子节点，递归的调用这个方法。
     * @param uuid
     * @param node
     */
    add(uuid, node) {
        if (!this.allow) {
            return;
        }
        this._map[uuid] = node;
        const parentUuid = node.parent ? node.parent.uuid : undefined;
        // 生成唯一路径
        node_path_manager_1.default.generateUniquePath(uuid, node.name, parentUuid);
        // 维护父子关系
        if (parentUuid) {
            if (!this._parentChildren.has(parentUuid)) {
                this._parentChildren.set(parentUuid, new Set());
            }
            this._parentChildren.get(parentUuid).add(uuid);
        }
        try {
            this.emit('add', uuid, node);
        }
        catch (error) {
            console.error(error);
        }
    }
    /**
     * 删除一个节点，当引擎将一个节点从场景树中移除，同时会遍历子节点，递归的调用这个方法。
     * @param uuid
     */
    remove(uuid) {
        if (!this.allow) {
            return;
        }
        if (!this._map[uuid]) {
            return;
        }
        const node = this._map[uuid];
        node_path_manager_1.default.remove(uuid);
        // 清理父子关系
        this._cleanupParentRelations(uuid);
        // this._recycle[uuid] = this._map[uuid];
        delete this._map[uuid];
        try {
            this.emit('remove', uuid, node);
        }
        catch (error) {
            console.error(error);
        }
    }
    /**
     * 清空所有数据
     */
    clear() {
        if (!this.allow) {
            return;
        }
        this._map = {};
        node_path_manager_1.default.clear();
        this._parentChildren.clear();
        // this._recycle = {};
    }
    /**
     * 更新节点名称和路径
     */
    updateNodeName(uuid, newName) {
        if (!this._map[uuid]) {
            return;
        }
        const node = this._map[uuid];
        // 获取父节点UUID
        const parentUuid = this._getParentUuid(uuid);
        node_path_manager_1.default.updateUuid(uuid, newName, parentUuid);
        // 更新节点名称计数
        if (parentUuid) {
            this._updateNameCount(parentUuid, node.name, newName);
        }
        // 更新节点对象的名称
        node.name = newName;
    }
    /**
     * 获取一个节点数据，查的范围包括被删除的节点
     * @param uuid
     */
    getNode(uuid) {
        return this._map[uuid] ?? null;
    }
    getNodeByPath(path) {
        const uuid = node_path_manager_1.default.getNodeUuid(path);
        if (uuid) {
            return this.getNode(uuid);
        }
        return null;
    }
    getNodePath(node) {
        return node_path_manager_1.default.getNodePath(node.uuid);
    }
    getNodeUuidByPath(path) {
        const uuid = node_path_manager_1.default.getNodeUuid(path);
        const node = uuid && this.getNode(uuid);
        return node ? node.uuid : null;
    }
    getNodeByPathOrThrow(path) {
        const node = this.getNodeByPath(path);
        if (!node) {
            throw new Error(`找不到路径为 '${path}' 的节点`);
        }
        return node;
    }
    getNodeUuidByPathOrThrow(nodePath) {
        const nodeUuid = this.getNodeUuidByPath(nodePath);
        if (!nodeUuid) {
            throw new Error(`找不到路径为 "${nodePath}" 的节点`);
        }
        return nodeUuid;
    }
    /**
     * 获取所有的节点数据
     */
    getNodes() {
        return this._map;
    }
    /**
     * 获取场景中使用了某个资源的节点
     * @param uuid asset uuid
     */
    getNodesByAsset(uuid) {
        const nodesUuid = [];
        if (!uuid) {
            return nodesUuid;
        }
        ObjectWalker.walkProperties(cc.director.getScene().children, (obj, key, value, parsedObjects) => {
            let isAsset = false;
            if (value._uuid) {
                isAsset = value._uuid.includes(uuid) || utils_1.default.UUID.compressUUID(value._uuid, true).includes(uuid);
            }
            let isScript = false;
            if (value.__scriptUuid) {
                isScript = value.__scriptUuid.includes(uuid) || utils_1.default.UUID.compressUUID(value.__scriptUuid, false).includes(uuid);
            }
            if (isAsset || isScript) {
                const node = lodash.findLast(parsedObjects, (item) => item instanceof cc.Node);
                if (node && !nodesUuid.includes(node.uuid)) {
                    nodesUuid.push(node.uuid);
                }
            }
        }, {
            dontSkipNull: false,
            ignoreSubPrefabHelper: true,
        });
        return nodesUuid;
    }
    /**
     * 获取所有在场景树中的节点数据
     */
    getNodesInScene() {
        return this._map;
    }
    changeNodeUUID(oldUUID, newUUID) {
        if (oldUUID === newUUID) {
            return;
        }
        const node = this._map[oldUUID];
        if (!node) {
            return;
        }
        node._id = newUUID;
        // 更新节点路径
        node_path_manager_1.default.changeUuid(oldUUID, newUUID);
        this._map[newUUID] = node;
        delete this._map[oldUUID];
    }
    /**
    * 获取节点的父节点UUID
    */
    _getParentUuid(uuid) {
        for (const [parentUuid, children] of this._parentChildren.entries()) {
            if (children.has(uuid)) {
                return parentUuid;
            }
        }
    }
    /**
     * 清理父子关系
     */
    _cleanupParentRelations(uuid) {
        // 从父节点中移除
        const parentUuid = this._getParentUuid(uuid);
        if (parentUuid) {
            this._parentChildren.get(parentUuid)?.delete(uuid);
            this._updateNameCount(parentUuid, this._map[uuid]?.name, null);
        }
        // 递归清理所有子节点
        const children = this._parentChildren.get(uuid);
        if (children) {
            for (const childUuid of children) {
                this.remove(childUuid);
            }
            this._parentChildren.delete(uuid);
        }
    }
    /**
     * 更新名称计数
     */
    _updateNameCount(parentUuid, oldName, newName) {
        const nameMap = node_path_manager_1.default.getNameMap(parentUuid);
        if (!nameMap) {
            return;
        }
        // 减少旧名称的计数
        if (oldName && nameMap.has(oldName)) {
            const count = nameMap.get(oldName);
            if (count > 1) {
                nameMap.set(oldName, count - 1);
            }
            else {
                nameMap.delete(oldName);
            }
        }
        // 增加新名称的计数
        if (newName) {
            if (!nameMap.has(newName)) {
                nameMap.set(newName, 1);
            }
            else {
                nameMap.set(newName, nameMap.get(newName) + 1);
            }
        }
    }
}
exports.default = NodeManager;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibm9kZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2VuZ2luZS9lZGl0b3ItZXh0ZW5kcy9tYW5hZ2VyL25vZGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUdiLG1DQUFzQztBQUV0QyxnRkFBa0U7QUFDbEUsZ0VBQXdDO0FBQ3hDLDRFQUE4QztBQUU5QyxNQUFNLE1BQU0sR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLENBQUM7QUFFakMsTUFBcUIsV0FBWSxTQUFRLHFCQUFZO0lBQ2pELDRCQUE0QjtJQUM1QixLQUFLLEdBQUcsS0FBSyxDQUFDO0lBRWQsSUFBSSxHQUE2QixFQUFFLENBQUM7SUFFNUIsZUFBZSxHQUE2QixJQUFJLEdBQUcsRUFBRSxDQUFDLENBQUMsdUJBQXVCO0lBRXRGLDhCQUE4QjtJQUM5QiwyQ0FBMkM7SUFFM0M7Ozs7T0FJRztJQUNILEdBQUcsQ0FBQyxJQUFZLEVBQUUsSUFBVTtRQUN4QixJQUFJLENBQUMsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ2QsT0FBTztRQUNYLENBQUM7UUFDRCxJQUFJLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLElBQUksQ0FBQztRQUV2QixNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsU0FBUyxDQUFDO1FBQzlELFNBQVM7UUFDVCwyQkFBVyxDQUFDLGtCQUFrQixDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsSUFBSSxFQUFFLFVBQVUsQ0FBQyxDQUFDO1FBRTVELFNBQVM7UUFDVCxJQUFJLFVBQVUsRUFBRSxDQUFDO1lBQ2IsSUFBSSxDQUFDLElBQUksQ0FBQyxlQUFlLENBQUMsR0FBRyxDQUFDLFVBQVUsQ0FBQyxFQUFFLENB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QUFDO1lBQ3BDLENBQUM7aUJBQU0sQ0FBQztnQkFDSixPQUFPLENBQUMsTUFBTSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQzVCLENBQUM7UUFDTCxDQUFDO1FBRUQsV0FBVztRQUNYLElBQUksT0FBTyxFQUFFLENBQUM7WUFDVixJQUFJLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO2dCQUN4QixPQUFPLENBQUMsR0FBRyxDQUFDLE9BQU8sRUFBRSxDQUFDLENBQUMsQ0FBQztZQUM1QixDQUFDO2lCQUFNLENBQUM7Z0JBQ0osT0FBTyxDQUFDLEdBQUcsQ0FBQyxPQUFPLEVBQUUsT0FBTyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUUsR0FBRyxDQUFDLENBQUMsQ0FBQztZQUNwRCxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7Q0FDSjtBQXpSRCw4QkF5UkMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB0eXBlIHsgTm9kZSB9IGZyb20gJ2NjJztcbmltcG9ydCB7IEV2ZW50RW1pdHRlciB9IGZyb20gJ2V2ZW50cyc7XG5cbmltcG9ydCAqIGFzIE9iamVjdFdhbGtlciBmcm9tICcuLi9taXNzaW5nLXJlcG9ydGVyL29iamVjdC13YWxrZXInO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IHBhdGhNYW5hZ2VyIGZyb20gJy4vbm9kZS1wYXRoLW1hbmFnZXInO1xuXG5jb25zdCBsb2Rhc2ggPSByZXF1aXJlKCdsb2Rhc2gnKTtcblxuZXhwb3J0IGRlZmF1bHQgY2xhc3MgTm9kZU1hbmFnZXIgZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICAgIC8vIOW9k+WJjeWcqOWcuuaZr+agkeS4reeahOiKgueCuembhuWQiCzljIXmi6zlnKjlsYLnuqfnrqHnkIblmajkuK3pmpDol4/nmoRcbiAgICBhbGxvdyA9IGZhbHNlO1xuXG4gICAgX21hcDogeyBbaW5kZXg6IHN0cmluZ106IGFueSB9ID0ge307XG5cbiAgICBwcml2YXRlIF9wYXJlbnRDaGlsZHJlbjogTWFwPHN0cmluZywgU2V0PHN0cmluZz4+ID0gbmV3IE1hcCgpOyAvLyDniLboioLngrlVVUlEIC0+IOWtkOiKgueCuVVVSUTpm4blkIhcblxuICAgIC8vIOiiq+WIoOmZpOiKgueCuembhuWQiCzkuLrkuoZ1bmRv77yM57yW6L6R5Zmo5LiN5Lya5oqKTm9kZeWIoOmZpFxuICAgIC8vIF9yZWN5Y2xlOiB7IFtpbmRleDogc3RyaW5nXTogYW55IH0gPSB7fTtcblxuICAgIC8qKlxuICAgICAqIOaWsOWinuS4gOS4quiKgueCue+8jOW9k+W8leaTjuWwhuS4gOS4quiKgueCuea3u+WKoOWIsOWcuuaZr+agkeS4re+8jOWQjOaXtuS8mumBjeWOhuWtkOiKgueCue+8jOmAkuW9kueahOiwg+eUqOi/meS4quaWueazleOAglxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICogQHBhcmFtIG5vZGVcbiAgICAgKi9cbiAgICBhZGQodXVpZDogc3RyaW5nLCBub2RlOiBOb2RlKSB7XG4gICAgICAgIGlmICghdGhpcy5hbGxvdykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuX21hcFt1dWlkXSA9IG5vZGU7XG5cbiAgICAgICAgY29uc3QgcGFyZW50VXVpZCA9IG5vZGUucGFyZW50ID8gbm9kZS5wYXJlbnQudXVpZCA6IHVuZGVmaW5lZDtcbiAgICAgICAgLy8g55Sf5oiQ5ZSv5LiA6Lev5b6EXG4gICAgICAgIHBhdGhNYW5hZ2VyLmdlbmVyYXRlVW5pcXVlUGF0aCh1dWlkLCBub2RlLm5hbWUsIHBhcmVudFV1aWQpO1xuXG4gICAgICAgIC8vIOe7tOaKpOeItuWtkOWFs+ezu1xuICAgICAgICBpZiAocGFyZW50VXVpZCkge1xuICAgICAgICAgICAgaWYgKCF0aGlzLl9wYXJlbnRDaGlsZHJlbi5oYXMocGFyZW50VXVpZCkpIHtcbiAgICAgICAgICAgICAgICB0aGlzLl9wYXJlbnRDaGlsZHJlbi5zZXQocGFyZW50VXVpZCwgbmV3IFNldCgpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuX3BhcmVudENoaWxkcmVuLmdldChwYXJlbnRVdWlkKSEuYWRkKHV1aWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnYWRkJywgdXVpZCwgbm9kZSk7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWIoOmZpOS4gOS4quiKgueCue+8jOW9k+W8leaTjuWwhuS4gOS4quiKgueCueS7juWcuuaZr+agkeS4reenu+mZpO+8jOWQjOaXtuS8mumBjeWOhuWtkOiKgueCue+8jOmAkuW9kueahOiwg+eUqOi/meS4quaWueazleOAglxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcmVtb3ZlKHV1aWQ6IHN0cmluZykge1xuICAgICAgICBpZiAoIXRoaXMuYWxsb3cpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXRoaXMuX21hcFt1dWlkXSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLl9tYXBbdXVpZF07XG5cbiAgICAgICAgcGF0aE1hbmFnZXIucmVtb3ZlKHV1aWQpO1xuXG4gICAgICAgIC8vIOa4heeQhueItuWtkOWFs+ezu1xuICAgICAgICB0aGlzLl9jbGVhbnVwUGFyZW50UmVsYXRpb25zKHV1aWQpO1xuXG4gICAgICAgIC8vIHRoaXMuX3JlY3ljbGVbdXVpZF0gPSB0aGlzLl9tYXBbdXVpZF07XG4gICAgICAgIGRlbGV0ZSB0aGlzLl9tYXBbdXVpZF07XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ3JlbW92ZScsIHV1aWQsIG5vZGUpO1xuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmuIXnqbrmiYDmnInmlbDmja5cbiAgICAgKi9cbiAgICBjbGVhcigpIHtcbiAgICAgICAgaWYgKCF0aGlzLmFsbG93KSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5fbWFwID0ge307XG4gICAgICAgIHBhdGhNYW5hZ2VyLmNsZWFyKCk7XG4gICAgICAgIHRoaXMuX3BhcmVudENoaWxkcmVuLmNsZWFyKCk7XG4gICAgICAgIC8vIHRoaXMuX3JlY3ljbGUgPSB7fTtcbiAgICB9XG5cblxuICAgIC8qKlxuICAgICAqIOabtOaWsOiKgueCueWQjeensOWSjOi3r+W+hFxuICAgICAqL1xuICAgIHVwZGF0ZU5vZGVOYW1lKHV1aWQ6IHN0cmluZywgbmV3TmFtZTogc3RyaW5nKSB7XG4gICAgICAgIGlmICghdGhpcy5fbWFwW3V1aWRdKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBub2RlID0gdGhpcy5fbWFwW3V1aWRdO1xuXG4gICAgICAgIC8vIOiOt+WPlueItuiKgueCuVVVSURcbiAgICAgICAgY29uc3QgcGFyZW50VXVpZCA9IHRoaXMuX2dldFBhcmVudFV1aWQodXVpZCk7XG4gICAgICAgIHBhdGhNYW5hZ2VyLnVwZGF0ZVV1aWQodXVpZCwgbmV3TmFtZSwgcGFyZW50VXVpZCk7XG4gICAgICAgIC8vIOabtOaWsOiKgueCueWQjeensOiuoeaVsFxuICAgICAgICBpZiAocGFyZW50VXVpZCkge1xuICAgICAgICAgICAgdGhpcy5fdXBkYXRlTmFtZUNvdW50KHBhcmVudFV1aWQsIG5vZGUubmFtZSwgbmV3TmFtZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDmm7TmlrDoioLngrnlr7nosaHnmoTlkI3np7BcbiAgICAgICAgbm9kZS5uYW1lID0gbmV3TmFtZTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bkuIDkuKroioLngrnmlbDmja7vvIzmn6XnmoTojIPlm7TljIXmi6zooqvliKDpmaTnmoToioLngrlcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqL1xuICAgIGdldE5vZGUodXVpZDogc3RyaW5nKTogTm9kZSB8IG51bGwge1xuICAgICAgICByZXR1cm4gdGhpcy5fbWFwW3V1aWRdID8/IG51bGw7XG4gICAgfVxuXG4gICAgZ2V0Tm9kZUJ5UGF0aChwYXRoOiBzdHJpbmcpOiBOb2RlIHwgbnVsbCB7XG4gICAgICAgIGNvbnN0IHV1aWQgPSBwYXRoTWFuYWdlci5nZXROb2RlVXVpZChwYXRoKTtcbiAgICAgICAgaWYgKHV1aWQpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmdldE5vZGUodXVpZCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgZ2V0Tm9kZVBhdGgobm9kZTogTm9kZSk6IHN0cmluZyB7XG4gICAgICAgIHJldHVybiBwYXRoTWFuYWdlci5nZXROb2RlUGF0aChub2RlLnV1aWQpO1xuICAgIH1cblxuICAgIGdldE5vZGVVdWlkQnlQYXRoKHBhdGg6IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICAgICAgICBjb25zdCB1dWlkID0gcGF0aE1hbmFnZXIuZ2V0Tm9kZVV1aWQocGF0aCk7XG4gICAgICAgIGNvbnN0IG5vZGUgPSB1dWlkICYmIHRoaXMuZ2V0Tm9kZSh1dWlkKTtcbiAgICAgICAgcmV0dXJuIG5vZGUgPyBub2RlLnV1aWQgOiBudWxsO1xuICAgIH1cblxuICAgIGdldE5vZGVCeVBhdGhPclRocm93KHBhdGg6IHN0cmluZyk6IE5vZGUge1xuICAgICAgICBjb25zdCBub2RlID0gdGhpcy5nZXROb2RlQnlQYXRoKHBhdGgpO1xuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihg5om+5LiN5Yiw6Lev5b6E5Li6ICcke3BhdGh9JyDnmoToioLngrlgKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbm9kZTtcbiAgICB9XG5cbiAgICBnZXROb2RlVXVpZEJ5UGF0aE9yVGhyb3cobm9kZVBhdGg6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgICAgIGNvbnN0IG5vZGVVdWlkID0gdGhpcy5nZXROb2RlVXVpZEJ5UGF0aChub2RlUGF0aCk7XG4gICAgICAgIGlmICghbm9kZVV1aWQpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihg5om+5LiN5Yiw6Lev5b6E5Li6IFwiJHtub2RlUGF0aH1cIiDnmoToioLngrlgKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbm9kZVV1aWQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W5omA5pyJ55qE6IqC54K55pWw5o2uXG4gICAgICovXG4gICAgZ2V0Tm9kZXMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9tYXA7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W5Zy65pmv5Lit5L2/55So5LqG5p+Q5Liq6LWE5rqQ55qE6IqC54K5XG4gICAgICogQHBhcmFtIHV1aWQgYXNzZXQgdXVpZFxuICAgICAqL1xuICAgIGdldE5vZGVzQnlBc3NldCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3Qgbm9kZXNVdWlkOiBzdHJpbmdbXSA9IFtdO1xuXG4gICAgICAgIGlmICghdXVpZCkge1xuICAgICAgICAgICAgcmV0dXJuIG5vZGVzVXVpZDtcbiAgICAgICAgfVxuXG4gICAgICAgIE9iamVjdFdhbGtlci53YWxrUHJvcGVydGllcyhcbiAgICAgICAgICAgIGNjLmRpcmVjdG9yLmdldFNjZW5lKCkuY2hpbGRyZW4sXG4gICAgICAgICAgICAob2JqOiBhbnksIGtleTogYW55LCB2YWx1ZTogYW55LCBwYXJzZWRPYmplY3RzOiBhbnkpID0+IHtcbiAgICAgICAgICAgICAgICBsZXQgaXNBc3NldCA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIGlmICh2YWx1ZS5fdXVpZCkge1xuICAgICAgICAgICAgICAgICAgICBpc0Fzc2V0ID0gdmFsdWUuX3V1aWQuaW5jbHVkZXModXVpZCkgfHwgdXRpbHMuVVVJRC5jb21wcmVzc1VVSUQodmFsdWUuX3V1aWQsIHRydWUpLmluY2x1ZGVzKHV1aWQpO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIGxldCBpc1NjcmlwdCA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIGlmICh2YWx1ZS5fX3NjcmlwdFV1aWQpIHtcbiAgICAgICAgICAgICAgICAgICAgaXNTY3JpcHQgPSB2YWx1ZS5fX3NjcmlwdFV1aWQuaW5jbHVkZXModXVpZCkgfHwgdXRpbHMuVVVJRC5jb21wcmVzc1VVSUQodmFsdWUuX19zY3JpcHRVdWlkLCBmYWxzZSkuaW5jbHVkZXModXVpZCk7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgaWYgKGlzQXNzZXQgfHwgaXNTY3JpcHQpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3Qgbm9kZSA9IGxvZGFzaC5maW5kTGFzdChwYXJzZWRPYmplY3RzLCAoaXRlbTogYW55KSA9PiBpdGVtIGluc3RhbmNlb2YgY2MuTm9kZSk7XG5cbiAgICAgICAgICAgICAgICAgICAgaWYgKG5vZGUgJiYgIW5vZGVzVXVpZC5pbmNsdWRlcyhub2RlLnV1aWQpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBub2Rlc1V1aWQucHVzaChub2RlLnV1aWQpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICBkb250U2tpcE51bGw6IGZhbHNlLFxuICAgICAgICAgICAgICAgIGlnbm9yZVN1YlByZWZhYkhlbHBlcjogdHJ1ZSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICk7XG5cbiAgICAgICAgcmV0dXJuIG5vZGVzVXVpZDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bmiYDmnInlnKjlnLrmma/moJHkuK3nmoToioLngrnmlbDmja5cbiAgICAgKi9cbiAgICBnZXROb2Rlc0luU2NlbmUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9tYXA7XG4gICAgfVxuXG4gICAgY2hhbmdlTm9kZVVVSUQob2xkVVVJRDogc3RyaW5nLCBuZXdVVUlEOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKG9sZFVVSUQgPT09IG5ld1VVSUQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLl9tYXBbb2xkVVVJRF07XG4gICAgICAgIGlmICghbm9kZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgbm9kZS5faWQgPSBuZXdVVUlEO1xuXG4gICAgICAgIC8vIOabtOaWsOiKgueCuei3r+W+hFxuICAgICAgICBwYXRoTWFuYWdlci5jaGFuZ2VVdWlkKG9sZFVVSUQsIG5ld1VVSUQpO1xuXG4gICAgICAgIHRoaXMuX21hcFtuZXdVVUlEXSA9IG5vZGU7XG4gICAgICAgIGRlbGV0ZSB0aGlzLl9tYXBbb2xkVVVJRF07XG4gICAgfVxuXG5cbiAgICAvKipcbiAgICAqIOiOt+WPluiKgueCueeahOeItuiKgueCuVVVSURcbiAgICAqL1xuICAgIHByaXZhdGUgX2dldFBhcmVudFV1aWQodXVpZDogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkIHtcbiAgICAgICAgZm9yIChjb25zdCBbcGFyZW50VXVpZCwgY2hpbGRyZW5dIG9mIHRoaXMuX3BhcmVudENoaWxkcmVuLmVudHJpZXMoKSkge1xuICAgICAgICAgICAgaWYgKGNoaWxkcmVuLmhhcyh1dWlkKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBwYXJlbnRVdWlkO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5riF55CG54i25a2Q5YWz57O7XG4gICAgICovXG4gICAgcHJpdmF0ZSBfY2xlYW51cFBhcmVudFJlbGF0aW9ucyh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgLy8g5LuO54i26IqC54K55Lit56e76ZmkXG4gICAgICAgIGNvbnN0IHBhcmVudFV1aWQgPSB0aGlzLl9nZXRQYXJlbnRVdWlkKHV1aWQpO1xuICAgICAgICBpZiAocGFyZW50VXVpZCkge1xuICAgICAgICAgICAgdGhpcy5fcGFyZW50Q2hpbGRyZW4uZ2V0KHBhcmVudFV1aWQpPy5kZWxldGUodXVpZCk7XG4gICAgICAgICAgICB0aGlzLl91cGRhdGVOYW1lQ291bnQocGFyZW50VXVpZCwgdGhpcy5fbWFwW3V1aWRdPy5uYW1lLCBudWxsKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOmAkuW9kua4heeQhuaJgOacieWtkOiKgueCuVxuICAgICAgICBjb25zdCBjaGlsZHJlbiA9IHRoaXMuX3BhcmVudENoaWxkcmVuLmdldCh1dWlkKTtcbiAgICAgICAgaWYgKGNoaWxkcmVuKSB7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkVXVpZCBvZiBjaGlsZHJlbikge1xuICAgICAgICAgICAgICAgIHRoaXMucmVtb3ZlKGNoaWxkVXVpZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLl9wYXJlbnRDaGlsZHJlbi5kZWxldGUodXVpZCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmm7TmlrDlkI3np7DorqHmlbBcbiAgICAgKi9cbiAgICBwcml2YXRlIF91cGRhdGVOYW1lQ291bnQocGFyZW50VXVpZDogc3RyaW5nLCBvbGROYW1lOiBzdHJpbmcgfCBudWxsLCBuZXdOYW1lOiBzdHJpbmcgfCBudWxsKSB7XG4gICAgICAgIGNvbnN0IG5hbWVNYXAgPSBwYXRoTWFuYWdlci5nZXROYW1lTWFwKHBhcmVudFV1aWQpO1xuICAgICAgICBpZiAoIW5hbWVNYXApIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWHj+WwkeaXp+WQjeensOeahOiuoeaVsFxuICAgICAgICBpZiAob2xkTmFtZSAmJiBuYW1lTWFwLmhhcyhvbGROYW1lKSkge1xuICAgICAgICAgICAgY29uc3QgY291bnQgPSBuYW1lTWFwLmdldChvbGROYW1lKSE7XG4gICAgICAgICAgICBpZiAoY291bnQgPiAxKSB7XG4gICAgICAgICAgICAgICAgbmFtZU1hcC5zZXQob2xkTmFtZSwgY291bnQgLSAxKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgbmFtZU1hcC5kZWxldGUob2xkTmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyDlop7liqDmlrDlkI3np7DnmoTorqHmlbBcbiAgICAgICAgaWYgKG5ld05hbWUpIHtcbiAgICAgICAgICAgIGlmICghbmFtZU1hcC5oYXMobmV3TmFtZSkpIHtcbiAgICAgICAgICAgICAgICBuYW1lTWFwLnNldChuZXdOYW1lLCAxKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgbmFtZU1hcC5zZXQobmV3TmFtZSwgbmFtZU1hcC5nZXQobmV3TmFtZSkhICsgMSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG59XG4iXX0=