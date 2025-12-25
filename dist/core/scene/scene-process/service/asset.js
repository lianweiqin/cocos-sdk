"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssetService = void 0;
const core_1 = require("./core");
const cc_1 = require("cc");
const asset_watcher_1 = require("./asset/asset-watcher");
const node_utils_1 = require("./node/node-utils");
let AssetService = class AssetService extends core_1.BaseService {
    /**
     * 主进程监听 asset 事件，所触发事件
     * @param uuid
     */
    async assetChanged(uuid) {
        this.releaseAsset(uuid);
        await asset_watcher_1.assetWatcherManager.onAssetChanged(uuid);
        this.emit('asset:change', uuid);
    }
    /**
     * 主进程监听 asset 事件，所触发事件
     * @param uuid
     */
    async assetDeleted(uuid) {
        asset_watcher_1.assetWatcherManager.onAssetDeleted(uuid);
        this.emit('asset:deleted', uuid);
    }
    onEditorOpened() {
        cc_1.assetManager.assetListener.removeAllListeners();
        // iterate all component
        const nodeObject = EditorExtends.Node.getNodes();
        for (const key in nodeObject) {
            const node = nodeObject[key];
            // 场景节点特殊处理
            if (node instanceof cc.Scene) {
                asset_watcher_1.assetWatcherManager.startWatch(node.globals);
            }
            else {
                if (node && !(0, node_utils_1.isEditorNode)(node)) {
                    node.components.forEach((component) => {
                        asset_watcher_1.assetWatcherManager.startWatch(component);
                    });
                }
            }
        }
    }
    onNodeChanged(node) {
        node.components.forEach((component) => {
            asset_watcher_1.assetWatcherManager.stopWatch(component);
            asset_watcher_1.assetWatcherManager.startWatch(component);
        });
    }
    onComponentAdded(comp) {
        asset_watcher_1.assetWatcherManager.startWatch(comp);
    }
    onComponentRemoved(comp) {
        asset_watcher_1.assetWatcherManager.stopWatch(comp);
    }
    releaseAsset(assetUUID) {
        const asset = cc_1.assetManager.assets.get(assetUUID);
        if (asset) {
            // Hack: Prefab 需要把引用它的资源一起清除缓存，否则嵌套的 Prefab 不会及时更新
            if (asset instanceof cc_1.Prefab) {
                // 不可以先释放，会影响后续数据查询，比如 A->B->C，先释放B，那么A依赖查询就会失败
                const list = [];
                cc_1.assetManager.assets.forEach((cachedAsset, uuid) => {
                    const depsUUIDs = cc_1.assetManager.dependUtil.getDepsRecursively(uuid);
                    if (asset && depsUUIDs.includes(asset.uuid)) {
                        list.push(cachedAsset);
                    }
                });
                list.forEach((cachedAsset) => {
                    cc_1.assetManager.releaseAsset(cachedAsset);
                });
            }
            cc_1.assetManager.releaseAsset(asset);
        }
    }
};
exports.AssetService = AssetService;
exports.AssetService = AssetService = __decorate([
    (0, core_1.register)('Asset')
], AssetService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXNzZXQuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9zY2VuZS1wcm9jZXNzL3NlcnZpY2UvYXNzZXQudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7O0FBQUEsaUNBQStDO0FBRS9DLDJCQUFrRTtBQUNsRSx5REFBNEQ7QUFDNUQsa0RBQWlEO0FBRzFDLElBQU0sWUFBWSxHQUFsQixNQUFNLFlBQWEsU0FBUSxrQkFBeUI7SUFDdkQ7OztPQUdHO0lBQ0ksS0FBSyxDQUFDLFlBQVksQ0FBQyxJQUFZO1FBQ2xDLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDeEIsTUFBTSxtQ0FBbUIsQ0FBQyxjQUFjLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDL0MsSUFBSSxDQUFDLElBQUksQ0FBQyxjQUFjLEVBQUUsSUFBSSxDQUFDLENBQUM7SUFDcEMsQ0FBQztJQUVEOzs7T0FHRztJQUNJLEtBQUssQ0FBQyxZQUFZLENBQUMsSUFBWTtRQUNsQyxtQ0FBbUIsQ0FBQyxjQUFjLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDekMsSUFBSSxDQUFDLElBQUksQ0FBQyxlQUFlLEVBQUUsSUFBSSxDQUFDLENBQUM7SUFDckMsQ0FBQztJQUVNLGNBQWM7UUFDakIsaUJBQVksQ0FBQyxhQUFhLENBQUMsa0JBQWtCLEVBQUUsQ0FBQztRQUNoRCx3QkFBd0I7UUFDeEIsTUFBTSxVQUFVLEdBQUcsYUFBYSxDQUFDLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztRQUNqRCxLQUFLLE1BQU0sR0FBRyxJQUFJLFVBQVUsRUFBRSxDQUFDO1lBQzNCLE1BQU0sSUFBSSxHQUFHLFVBQVUsQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUU3QixXQUFXO1lBQ1gsSUFBSSxJQUFJLFlBQVksRUFBRSxDQUFDLEtBQUssRUFBRSxDQUFDO2dCQUMzQixtQ0FBbUIsQ0FBQyxVQUFVLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQ2pELENBQUM7aUJBQU0sQ0FBQztnQkFDSixJQUFJLElBQUksSUFBSSxDQUFDLElBQUEseUJBQVksRUFBQyxJQUFJLENBQUMsRUFBRSxDQUFDO29CQUM5QixJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxDQUFDLFNBQWMsRUFBRSxFQUFFO3dCQUN2QyxtQ0FBbUIsQ0FBQyxVQUFVLENBQUMsU0FBUyxDQUFDLENBQUM7b0JBQzlDLENBQUMsQ0FBQyxDQUFDO2dCQUNQLENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7SUFFTSxhQUFhLENBQUMsSUFBVTtRQUMzQixJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxDQUFDLFNBQVMsRUFBRSxFQUFFO1lBQ2xDLG1DQUFtQixDQUFDLFNBQVMsQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUN6QyxtQ0FBbUIsQ0FBQyxVQUFVLENBQUMsU0FBUyxDQUFDLENBQUM7UUFDOUMsQ0FBQyxDQUFDLENBQUM7SUFDUCxDQUFDO0lBRU0sZ0JBQWdCLENBQUMsSUFBZTtRQUNuQyxtQ0FBbUIsQ0FBQyxVQUFVLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDekMsQ0FBQztJQUVNLGtCQUFrQixDQUFDLElBQWU7UUFDckMsbUNBQW1CLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxDQUFDO0lBQ3hDLENBQUM7SUFFTSxZQUFZLENBQUMsU0FBaUI7UUFDakMsTUFBTSxLQUFLLEdBQUcsaUJBQVksQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQ2pELElBQUksS0FBSyxFQUFFLENBQUM7WUFDUixtREFBbUQ7WUFDbkQsSUFBSSxLQUFLLFlBQVksV0FBTSxFQUFFLENBQUM7Z0JBQzFCLCtDQUErQztnQkFDL0MsTUFBTSxJQUFJLEdBQVksRUFBRSxDQUFDO2dCQUN6QixpQkFBWSxDQUFDLE1BQU0sQ0FBQyxPQUFPLENBQUMsQ0FBQyxXQUFXLEVBQUUsSUFBSSxFQUFFLEVBQUU7b0JBQzlDLE1BQU0sU0FBUyxHQUFHLGlCQUFZLENBQUMsVUFBVSxDQUFDLGtCQUFrQixDQUFDLElBQUksQ0FBQyxDQUFDO29CQUNuRSxJQUFJLEtBQUssSUFBSSxTQUFTLENBQUMsUUFBUSxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsRUFBQyxDQUFDO3dCQUN6QyxJQUFJLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxDQUFDO29CQUMzQixDQUFDO2dCQUNMLENBQUMsQ0FBQyxDQUFDO2dCQUNILElBQUksQ0FBQyxPQUFPLENBQUMsQ0FBQyxXQUFXLEVBQUUsRUFBRTtvQkFDekIsaUJBQVksQ0FBQyxZQUFZLENBQUMsV0FBVyxDQUFDLENBQUM7Z0JBQzNDLENBQUMsQ0FBQyxDQUFDO1lBQ1AsQ0FBQztZQUNELGlCQUFZLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FBQyxDQUFDO1FBQ3JDLENBQUM7SUFDTCxDQUFDO0NBQ0osQ0FBQTtBQTNFWSxvQ0FBWTt1QkFBWixZQUFZO0lBRHhCLElBQUEsZUFBUSxFQUFDLE9BQU8sQ0FBQztHQUNMLFlBQVksQ0EyRXhCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQmFzZVNlcnZpY2UsIHJlZ2lzdGVyIH0gZnJvbSAnLi9jb3JlJztcbmltcG9ydCB7IElBc3NldEV2ZW50cywgSUFzc2V0U2VydmljZSB9IGZyb20gJy4uLy4uL2NvbW1vbic7XG5pbXBvcnQgeyBBc3NldCwgYXNzZXRNYW5hZ2VyLCBDb21wb25lbnQsIE5vZGUsIFByZWZhYiB9IGZyb20gJ2NjJztcbmltcG9ydCB7IGFzc2V0V2F0Y2hlck1hbmFnZXIgfSBmcm9tICcuL2Fzc2V0L2Fzc2V0LXdhdGNoZXInO1xuaW1wb3J0IHsgaXNFZGl0b3JOb2RlIH0gZnJvbSAnLi9ub2RlL25vZGUtdXRpbHMnO1xuXG5AcmVnaXN0ZXIoJ0Fzc2V0JylcbmV4cG9ydCBjbGFzcyBBc3NldFNlcnZpY2UgZXh0ZW5kcyBCYXNlU2VydmljZTxJQXNzZXRFdmVudHM+IGltcGxlbWVudHMgSUFzc2V0U2VydmljZSB7XG4gICAgLyoqXG4gICAgICog5Li76L+b56iL55uR5ZCsIGFzc2V0IOS6i+S7tu+8jOaJgOinpuWPkeS6i+S7tlxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGFzc2V0Q2hhbmdlZCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5yZWxlYXNlQXNzZXQodXVpZCk7XG4gICAgICAgIGF3YWl0IGFzc2V0V2F0Y2hlck1hbmFnZXIub25Bc3NldENoYW5nZWQodXVpZCk7XG4gICAgICAgIHRoaXMuZW1pdCgnYXNzZXQ6Y2hhbmdlJywgdXVpZCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Li76L+b56iL55uR5ZCsIGFzc2V0IOS6i+S7tu+8jOaJgOinpuWPkeS6i+S7tlxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGFzc2V0RGVsZXRlZCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgYXNzZXRXYXRjaGVyTWFuYWdlci5vbkFzc2V0RGVsZXRlZCh1dWlkKTtcbiAgICAgICAgdGhpcy5lbWl0KCdhc3NldDpkZWxldGVkJywgdXVpZCk7XG4gICAgfVxuXG4gICAgcHVibGljIG9uRWRpdG9yT3BlbmVkKCkge1xuICAgICAgICBhc3NldE1hbmFnZXIuYXNzZXRMaXN0ZW5lci5yZW1vdmVBbGxMaXN0ZW5lcnMoKTtcbiAgICAgICAgLy8gaXRlcmF0ZSBhbGwgY29tcG9uZW50XG4gICAgICAgIGNvbnN0IG5vZGVPYmplY3QgPSBFZGl0b3JFeHRlbmRzLk5vZGUuZ2V0Tm9kZXMoKTtcbiAgICAgICAgZm9yIChjb25zdCBrZXkgaW4gbm9kZU9iamVjdCkge1xuICAgICAgICAgICAgY29uc3Qgbm9kZSA9IG5vZGVPYmplY3Rba2V5XTtcblxuICAgICAgICAgICAgLy8g5Zy65pmv6IqC54K554m55q6K5aSE55CGXG4gICAgICAgICAgICBpZiAobm9kZSBpbnN0YW5jZW9mIGNjLlNjZW5lKSB7XG4gICAgICAgICAgICAgICAgYXNzZXRXYXRjaGVyTWFuYWdlci5zdGFydFdhdGNoKG5vZGUuZ2xvYmFscyk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGlmIChub2RlICYmICFpc0VkaXRvck5vZGUobm9kZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgbm9kZS5jb21wb25lbnRzLmZvckVhY2goKGNvbXBvbmVudDogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBhc3NldFdhdGNoZXJNYW5hZ2VyLnN0YXJ0V2F0Y2goY29tcG9uZW50KTtcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHVibGljIG9uTm9kZUNoYW5nZWQobm9kZTogTm9kZSkge1xuICAgICAgICBub2RlLmNvbXBvbmVudHMuZm9yRWFjaCgoY29tcG9uZW50KSA9PiB7XG4gICAgICAgICAgICBhc3NldFdhdGNoZXJNYW5hZ2VyLnN0b3BXYXRjaChjb21wb25lbnQpO1xuICAgICAgICAgICAgYXNzZXRXYXRjaGVyTWFuYWdlci5zdGFydFdhdGNoKGNvbXBvbmVudCk7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIHB1YmxpYyBvbkNvbXBvbmVudEFkZGVkKGNvbXA6IENvbXBvbmVudCkge1xuICAgICAgICBhc3NldFdhdGNoZXJNYW5hZ2VyLnN0YXJ0V2F0Y2goY29tcCk7XG4gICAgfVxuXG4gICAgcHVibGljIG9uQ29tcG9uZW50UmVtb3ZlZChjb21wOiBDb21wb25lbnQpIHtcbiAgICAgICAgYXNzZXRXYXRjaGVyTWFuYWdlci5zdG9wV2F0Y2goY29tcCk7XG4gICAgfVxuXG4gICAgcHVibGljIHJlbGVhc2VBc3NldChhc3NldFVVSUQ6IHN0cmluZykge1xuICAgICAgICBjb25zdCBhc3NldCA9IGFzc2V0TWFuYWdlci5hc3NldHMuZ2V0KGFzc2V0VVVJRCk7XG4gICAgICAgIGlmIChhc3NldCkge1xuICAgICAgICAgICAgLy8gSGFjazogUHJlZmFiIOmcgOimgeaKiuW8leeUqOWug+eahOi1hOa6kOS4gOi1t+a4hemZpOe8k+WtmO+8jOWQpuWImeW1jOWll+eahCBQcmVmYWIg5LiN5Lya5Y+K5pe25pu05pawXG4gICAgICAgICAgICBpZiAoYXNzZXQgaW5zdGFuY2VvZiBQcmVmYWIpIHtcbiAgICAgICAgICAgICAgICAvLyDkuI3lj6/ku6XlhYjph4rmlL7vvIzkvJrlvbHlk43lkI7nu63mlbDmja7mn6Xor6LvvIzmr5TlpoIgQS0+Qi0+Q++8jOWFiOmHiuaUvkLvvIzpgqPkuYhB5L6d6LWW5p+l6K+i5bCx5Lya5aSx6LSlXG4gICAgICAgICAgICAgICAgY29uc3QgbGlzdDogQXNzZXRbXSA9IFtdO1xuICAgICAgICAgICAgICAgIGFzc2V0TWFuYWdlci5hc3NldHMuZm9yRWFjaCgoY2FjaGVkQXNzZXQsIHV1aWQpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZGVwc1VVSURzID0gYXNzZXRNYW5hZ2VyLmRlcGVuZFV0aWwuZ2V0RGVwc1JlY3Vyc2l2ZWx5KHV1aWQpO1xuICAgICAgICAgICAgICAgICAgICBpZiAoYXNzZXQgJiYgZGVwc1VVSURzLmluY2x1ZGVzKGFzc2V0LnV1aWQpKXtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxpc3QucHVzaChjYWNoZWRBc3NldCk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICBsaXN0LmZvckVhY2goKGNhY2hlZEFzc2V0KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGFzc2V0TWFuYWdlci5yZWxlYXNlQXNzZXQoY2FjaGVkQXNzZXQpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXNzZXRNYW5hZ2VyLnJlbGVhc2VBc3NldChhc3NldCk7XG4gICAgICAgIH1cbiAgICB9XG59Il19