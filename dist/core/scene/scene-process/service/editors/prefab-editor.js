"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrefabEditor = void 0;
const cc_1 = require("cc");
const rpc_1 = require("../../rpc");
const prefab_editor_utils_1 = require("../prefab/prefab-editor-utils");
const base_editor_1 = require("./base-editor");
const utils_1 = require("../scene/utils");
/**
 * PrefabEditor - 预制体编辑器
 * 继承 BaseEditor，实现预制体相关的具体操作
 */
class PrefabEditor extends base_editor_1.BaseEditor {
    virtualScene = null;
    async encode(entity) {
        entity = entity ?? this.entity;
        if (!entity) {
            throw new Error('encode 失败，没有打开预制体');
        }
        return utils_1.sceneUtils.generateNodeInfo(entity.instance, true);
    }
    async open(asset) {
        // 获取预制体标识符
        const identifier = this.getIdentifier(asset);
        // 加载预制体资源
        this.virtualScene = await utils_1.sceneUtils.runScene(new cc_1.Scene(`virtual-scene-${asset.uuid}`));
        const prefabAsset = await utils_1.sceneUtils.loadAny(identifier.assetUuid);
        // 实例化预制体
        const instance = (0, cc_1.instantiate)(prefabAsset);
        this.virtualScene.addChild(instance);
        // 设置当前打开的预制体
        this.setCurrentOpen({
            identifier,
            instance
        });
        return this.encode();
    }
    async close() {
        if (!this.entity) {
            throw new Error('没有打开预制体');
        }
        await this.save();
        await utils_1.sceneUtils.runScene(new cc_1.Scene(''));
        this.setCurrentOpen(null);
        return true;
    }
    async save() {
        if (!this.entity) {
            throw new Error('没有打开预制体');
        }
        // 序列化预制体数据
        const serializedData = prefab_editor_utils_1.editorPrefabUtils.serialize(this.entity.instance);
        // 保存到磁盘
        return await rpc_1.Rpc.getInstance().request('assetManager', 'saveAsset', [this.entity.identifier.assetUuid, serializedData]);
    }
    async _doReload() {
        if (!this.entity || !this.virtualScene) {
            throw new Error('没有打开预制体');
        }
        const prefabName = this.entity.instance.name;
        const prefabUUIDMap = prefab_editor_utils_1.editorPrefabUtils.storePrefabUUID(this.virtualScene);
        const sceneAsset = prefab_editor_utils_1.editorPrefabUtils.generateSceneAsset(this.virtualScene, this.getRootNode());
        const json = EditorExtends.serialize(sceneAsset);
        this.virtualScene = await utils_1.sceneUtils.runSceneImmediateByJson(json);
        prefab_editor_utils_1.editorPrefabUtils.removePrefabInstanceRoots(this.virtualScene);
        prefab_editor_utils_1.editorPrefabUtils.restorePrefabUUID(this.virtualScene, prefabUUIDMap);
        this.entity.instance = (0, cc_1.find)(prefabName);
        cc_1.Prefab._utils.applyTargetOverrides(this.entity.instance);
        return this.encode();
    }
    async create(params) {
        const { targetDirectory, baseName } = params;
        try {
            const assetInfo = await rpc_1.Rpc.getInstance().request('assetManager', 'createAssetByType', [
                'prefab',
                targetDirectory,
                baseName
            ]);
            if (!assetInfo) {
                throw new Error('创建预制体资源失败');
            }
            return this.getIdentifier(assetInfo);
        }
        catch (error) {
            console.error('创建预制体失败:', error);
            throw error;
        }
    }
}
exports.PrefabEditor = PrefabEditor;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJlZmFiLWVkaXRvci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL3NjZW5lL3NjZW5lLXByb2Nlc3Mvc2VydmljZS9lZGl0b3JzL3ByZWZhYi1lZGl0b3IudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBQUEsMkJBQTREO0FBRTVELG1DQUFnQztBQUNoQyx1RUFBa0U7QUFDbEUsK0NBQTJDO0FBQzNDLDBDQUE0QztBQUk1Qzs7O0dBR0c7QUFDSCxNQUFhLFlBQWEsU0FBUSx3QkFBVTtJQUVoQyxZQUFZLEdBQWlCLElBQUksQ0FBQztJQUUxQyxLQUFLLENBQUMsTUFBTSxDQUFDLE1BQTZCO1FBQ3RDLE1BQU0sR0FBRyxNQUFNLElBQUksSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUMvQixJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDVixNQUFNLElBQUksS0FBSyxDQUFDLG1CQUFtQixDQUFDLENBQUM7UUFDekMsQ0FBQztRQUNELE9BQU8sa0JBQVUsQ0FBQyxnQkFBZ0IsQ0FBQyxNQUFNLENBQUMsUUFBUSxFQUFFLElBQUksQ0FBQyxDQUFDO0lBQzlELENBQUM7SUFFRCxLQUFLLENBQUMsSUFBSSxDQUFDLEtBQWlCO1FBQ3hCLFdBQVc7UUFDWCxNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLEtBQUssQ0FBQyxDQUFDO1FBQzdDLFVBQVU7UUFDVixJQUFJLENBQUMsWUFBWSxHQUFHLE1BQU0sa0JBQVUsQ0FBQyxRQUFRLENBQUMsSUFBSSxVQUFLLENBQUMsaUJBQWlCLEtBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDLENBQUM7UUFDeEYsTUFBTSxXQUFXLEdBQUcsTUFBTSxrQkFBVSxDQUFDLE9BQU8sQ0FBUyxVQUFVLENBQUMsU0FBUyxDQUFDLENBQUM7UUFFM0UsU0FBUztRQUNULE1BQU0sUUFBUSxHQUFHLElBQUEsZ0JBQVcsRUFBQyxXQUFXLENBQUMsQ0FBQztRQUMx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O2dCQUNmLFFBQVE7YUFDWCxDQUFDLENBQUM7WUFDSCxJQUFJLENBQUMsU0FBUyxFQUFFLENBQUM7Z0JBQ2IsTUFBTSxJQUFJLEtBQUssQ0FBQyxXQUFXLENBQUMsQ0FBQztZQUNqQyxDQUFDO1lBRUQsT0FBTyxJQUFJLENBQUMsYUFBYSxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQ3pDLENBQUM7UUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1lBQ2IsT0FBTyxDQUFDLEtBQUssQ0FBQyxVQUFVLEVBQUUsS0FBSyxDQUFDLENBQUM7WUFDakMsTUFBTSxLQUFLLENBQUM7UUFDaEIsQ0FBQztJQUNMLENBQUM7Q0FDSjtBQXZGRCxvQ0F1RkMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBmaW5kLCBpbnN0YW50aWF0ZSwgTm9kZSwgUHJlZmFiLCBTY2VuZSB9IGZyb20gJ2NjJztcbmltcG9ydCB7IHR5cGUgSUJhc2VJZGVudGlmaWVyLCBJQ3JlYXRlT3B0aW9ucywgSUVkaXRvclRhcmdldCwgSU5vZGUgfSBmcm9tICcuLi8uLi8uLi9jb21tb24nO1xuaW1wb3J0IHsgUnBjIH0gZnJvbSAnLi4vLi4vcnBjJztcbmltcG9ydCB7IGVkaXRvclByZWZhYlV0aWxzIH0gZnJvbSAnLi4vcHJlZmFiL3ByZWZhYi1lZGl0b3ItdXRpbHMnO1xuaW1wb3J0IHsgQmFzZUVkaXRvciB9IGZyb20gJy4vYmFzZS1lZGl0b3InO1xuaW1wb3J0IHsgc2NlbmVVdGlscyB9IGZyb20gJy4uL3NjZW5lL3V0aWxzJztcblxuaW1wb3J0IHR5cGUgeyBJQXNzZXRJbmZvIH0gZnJvbSAnLi4vLi4vLi4vLi4vYXNzZXRzL0B0eXBlcy9wdWJsaWMnO1xuXG4vKipcbiAqIFByZWZhYkVkaXRvciAtIOmihOWItuS9k+e8lui+keWZqFxuICog57un5om/IEJhc2VFZGl0b3LvvIzlrp7njrDpooTliLbkvZPnm7jlhbPnmoTlhbfkvZPmk43kvZxcbiAqL1xuZXhwb3J0IGNsYXNzIFByZWZhYkVkaXRvciBleHRlbmRzIEJhc2VFZGl0b3Ige1xuXG4gICAgcHJpdmF0ZSB2aXJ0dWFsU2NlbmU6IFNjZW5lIHwgbnVsbCA9IG51bGw7XG5cbiAgICBhc3luYyBlbmNvZGUoZW50aXR5PzogSUVkaXRvclRhcmdldCB8IG51bGwpOiBQcm9taXNlPElOb2RlPiB7XG4gICAgICAgIGVudGl0eSA9IGVudGl0eSA/PyB0aGlzLmVudGl0eTtcbiAgICAgICAgaWYgKCFlbnRpdHkpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignZW5jb2RlIOWksei0pe+8jOayoeacieaJk+W8gOmihOWItuS9kycpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBzY2VuZVV0aWxzLmdlbmVyYXRlTm9kZUluZm8oZW50aXR5Lmluc3RhbmNlLCB0cnVlKTtcbiAgICB9XG5cbiAgICBhc3luYyBvcGVuKGFzc2V0OiBJQXNzZXRJbmZvKTogUHJvbWlzZTxJTm9kZT4ge1xuICAgICAgICAvLyDojrflj5bpooTliLbkvZPmoIfor4bnrKZcbiAgICAgICAgY29uc3QgaWRlbnRpZmllciA9IHRoaXMuZ2V0SWRlbnRpZmllcihhc3NldCk7XG4gICAgICAgIC8vIOWKoOi9vemihOWItuS9k+i1hOa6kFxuICAgICAgICB0aGlzLnZpcnR1YWxTY2VuZSA9IGF3YWl0IHNjZW5lVXRpbHMucnVuU2NlbmUobmV3IFNjZW5lKGB2aXJ0dWFsLXNjZW5lLSR7YXNzZXQudXVpZH1gKSk7XG4gICAgICAgIGNvbnN0IHByZWZhYkFzc2V0ID0gYXdhaXQgc2NlbmVVdGlscy5sb2FkQW55PFByZWZhYj4oaWRlbnRpZmllci5hc3NldFV1aWQpO1xuXG4gICAgICAgIC8vIOWunuS+i+WMlumihOWItuS9k1xuICAgICAgICBjb25zdCBpbnN0YW5jZSA9IGluc3RhbnRpYXRlKHByZWZhYkFzc2V0KTtcbiAgICAgICAgdGhpcy52aXJ0dWFsU2NlbmUuYWRkQ2hpbGQoaW5zdGFuY2UpO1xuXG4gICAgICAgIC8vIOiuvue9ruW9k+WJjeaJk+W8gOeahOmihOWItuS9k1xuICAgICAgICB0aGlzLnNldEN1cnJlbnRPcGVuKHtcbiAgICAgICAgICAgIGlkZW50aWZpZXIsXG4gICAgICAgICAgICBpbnN0YW5jZVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gdGhpcy5lbmNvZGUoKTtcbiAgICB9XG5cbiAgICBhc3luYyBjbG9zZSgpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgICAgICAgaWYgKCF0aGlzLmVudGl0eSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCfmsqHmnInmiZPlvIDpooTliLbkvZMnKTtcbiAgICAgICAgfVxuICAgICAgICBhd2FpdCB0aGlzLnNhdmUoKTtcbiAgICAgICAgYXdhaXQgc2NlbmVVdGlscy5ydW5TY2VuZShuZXcgU2NlbmUoJycpKTtcbiAgICAgICAgdGhpcy5zZXRDdXJyZW50T3BlbihudWxsKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgYXN5bmMgc2F2ZSgpOiBQcm9taXNlPElBc3NldEluZm8+IHtcbiAgICAgICAgaWYgKCF0aGlzLmVudGl0eSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCfmsqHmnInmiZPlvIDpooTliLbkvZMnKTtcbiAgICAgICAgfVxuICAgICAgICAvLyDluo/liJfljJbpooTliLbkvZPmlbDmja5cbiAgICAgICAgY29uc3Qgc2VyaWFsaXplZERhdGEgPSBlZGl0b3JQcmVmYWJVdGlscy5zZXJpYWxpemUodGhpcy5lbnRpdHkuaW5zdGFuY2UpO1xuICAgICAgICAvLyDkv53lrZjliLDno4Hnm5hcbiAgICAgICAgcmV0dXJuIGF3YWl0IFJwYy5nZXRJbnN0YW5jZSgpLnJlcXVlc3QoJ2Fzc2V0TWFuYWdlcicsICdzYXZlQXNzZXQnLCBbdGhpcy5lbnRpdHkuaWRlbnRpZmllci5hc3NldFV1aWQsIHNlcmlhbGl6ZWREYXRhXSk7XG4gICAgfVxuXG4gICAgcHJvdGVjdGVkIGFzeW5jIF9kb1JlbG9hZCgpOiBQcm9taXNlPElOb2RlPiB7XG4gICAgICAgIGlmICghdGhpcy5lbnRpdHkgfHwgIXRoaXMudmlydHVhbFNjZW5lKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ+ayoeacieaJk+W8gOmihOWItuS9kycpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcHJlZmFiTmFtZSA9IHRoaXMuZW50aXR5Lmluc3RhbmNlLm5hbWU7XG4gICAgICAgIGNvbnN0IHByZWZhYlVVSURNYXAgPSBlZGl0b3JQcmVmYWJVdGlscy5zdG9yZVByZWZhYlVVSUQodGhpcy52aXJ0dWFsU2NlbmUpO1xuICAgICAgICBjb25zdCBzY2VuZUFzc2V0ID0gZWRpdG9yUHJlZmFiVXRpbHMuZ2VuZXJhdGVTY2VuZUFzc2V0KHRoaXMudmlydHVhbFNjZW5lLCB0aGlzLmdldFJvb3ROb2RlKCkpO1xuICAgICAgICBjb25zdCBqc29uID0gRWRpdG9yRXh0ZW5kcy5zZXJpYWxpemUoc2NlbmVBc3NldCk7XG4gICAgICAgIHRoaXMudmlydHVhbFNjZW5lID0gYXdhaXQgc2NlbmVVdGlscy5ydW5TY2VuZUltbWVkaWF0ZUJ5SnNvbihqc29uKTtcbiAgICAgICAgZWRpdG9yUHJlZmFiVXRpbHMucmVtb3ZlUHJlZmFiSW5zdGFuY2VSb290cyh0aGlzLnZpcnR1YWxTY2VuZSk7XG4gICAgICAgIGVkaXRvclByZWZhYlV0aWxzLnJlc3RvcmVQcmVmYWJVVUlEKHRoaXMudmlydHVhbFNjZW5lLCBwcmVmYWJVVUlETWFwKTtcbiAgICAgICAgdGhpcy5lbnRpdHkuaW5zdGFuY2UgPSBmaW5kKHByZWZhYk5hbWUpIGFzIE5vZGU7XG4gICAgICAgIFByZWZhYi5fdXRpbHMuYXBwbHlUYXJnZXRPdmVycmlkZXModGhpcy5lbnRpdHkuaW5zdGFuY2UpO1xuICAgICAgICByZXR1cm4gdGhpcy5lbmNvZGUoKTtcbiAgICB9XG5cbiAgICBhc3luYyBjcmVhdGUocGFyYW1zOiBJQ3JlYXRlT3B0aW9ucyk6IFByb21pc2U8SUJhc2VJZGVudGlmaWVyPiB7XG4gICAgICAgIGNvbnN0IHsgdGFyZ2V0RGlyZWN0b3J5LCBiYXNlTmFtZSB9ID0gcGFyYW1zO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgYXNzZXRJbmZvID0gYXdhaXQgUnBjLmdldEluc3RhbmNlKCkucmVxdWVzdCgnYXNzZXRNYW5hZ2VyJywgJ2NyZWF0ZUFzc2V0QnlUeXBlJywgW1xuICAgICAgICAgICAgICAgICdwcmVmYWInLFxuICAgICAgICAgICAgICAgIHRhcmdldERpcmVjdG9yeSxcbiAgICAgICAgICAgICAgICBiYXNlTmFtZVxuICAgICAgICAgICAgXSk7XG4gICAgICAgICAgICBpZiAoIWFzc2V0SW5mbykge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcign5Yib5bu66aKE5Yi25L2T6LWE5rqQ5aSx6LSlJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHJldHVybiB0aGlzLmdldElkZW50aWZpZXIoYXNzZXRJbmZvKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ+WIm+W7uumihOWItuS9k+Wksei0pTonLCBlcnJvcik7XG4gICAgICAgICAgICB0aHJvdyBlcnJvcjtcbiAgICAgICAgfVxuICAgIH1cbn0iXX0=