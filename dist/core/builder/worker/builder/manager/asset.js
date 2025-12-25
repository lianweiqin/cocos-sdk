'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuilderAssetCache = void 0;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const index_1 = require("../utils/index");
const asset_library_1 = require("./asset-library");
const cconb_1 = require("../utils/cconb");
const asset_1 = __importDefault(require("../../../../assets/manager/asset"));
const builder_config_1 = require("../../../share/builder-config");
/**
 * 资源管理器，主要负责资源的缓存查询缓存等
 * 所有 __ 开头的属性方法都不对外公开
 */
class BuilderAssetCache {
    // 场景资源信息
    scenes = [];
    // 脚本资源信息缓存
    scriptUuids = [];
    // 其他资源信息缓存，不包含场景和脚本
    assetUuids = [];
    // 资源反序列化之后的结果
    instanceMap = {};
    _task;
    constructor(task) {
        this._task = task;
    }
    /**
     * 初始化
     */
    async init() {
        await asset_library_1.buildAssetLibrary.init();
    }
    /**
     * 查询某个 uuid 是否存在
     * @param uuid
     * @returns
     */
    async hasAsset(uuid) {
        return !!(this.assetUuids.includes(uuid) || this.scriptUuids.includes(uuid) || this.scenes.find(item => item.uuid === uuid));
    }
    /**
     * 添加一个资源到缓存
     * @param asset
     */
    addAsset(asset, type) {
        // @ts-ignore
        if (asset.invalid || asset.url.startsWith('db://internal/default_file_content')) {
            return;
        }
        // HACK 3.9.0 此接口入参接收参数格式有变动，暂时先兼容
        if (!asset._assetDB) {
            console.warn('The addAsset method no longer supports the AssetInfo type, so please pass parameters that conform to the IAsset interface definition.');
            asset = asset_library_1.buildAssetLibrary.getAsset(asset.uuid);
        }
        const ccType = type || asset_1.default.queryAssetProperty(asset, 'type');
        // 分类到指定的位置
        switch (ccType) {
            case 'cc.SceneAsset':
                this.scenes.push({
                    uuid: asset.uuid,
                    url: asset.url,
                });
                break;
            case 'cc.Script':
                // hack 过滤特殊的声明文件，过滤资源模板内的脚本
                if (asset.url.toLowerCase().endsWith('.d.ts')) {
                    break;
                }
                this.scriptUuids.push(asset.uuid);
                break;
            default:
                if (asset.meta.files.includes('.json') || (0, cconb_1.hasCCONFormatAssetInLibrary)(asset)) {
                    this.assetUuids.push(asset.uuid);
                }
        }
    }
    /**
     * 删除一个资源的缓存
     */
    removeAsset(uuid, type) {
        const asset = asset_library_1.buildAssetLibrary.getAsset(uuid);
        if (!asset) {
            return;
        }
        const assetType = type || asset_1.default.queryAssetProperty(asset, 'type');
        switch (assetType) {
            case 'cc.SceneAsset':
                for (let i = 0; i < this.scenes.length; i++) {
                    if (this.scenes[i].uuid === uuid) {
                        this.scenes.splice(i, 1);
                        return;
                    }
                }
                break;
            case 'cc.Script':
                for (let i = 0; i < this.scriptUuids.length; i++) {
                    if (this.scriptUuids[i] === uuid) {
                        this.scriptUuids.splice(i, 1);
                        return;
                    }
                }
                break;
            default:
                (0, index_1.recursively)(asset, (asset) => {
                    if (asset.meta.files.includes('.json') || (0, cconb_1.hasCCONFormatAssetInLibrary)(asset)) {
                        for (let i = 0; i < this.assetUuids.length; i++) {
                            if (this.assetUuids[i] === asset.uuid) {
                                this.assetUuids.splice(i, 1);
                                return;
                            }
                        }
                    }
                });
        }
    }
    /**
     * 查询指定 uuid 的资源信息
     * @param uuid
     */
    getAssetInfo(uuid) {
        return asset_library_1.buildAssetLibrary.getAssetInfo(uuid);
    }
    /**
     * 添加或修改一个实例化对象到缓存
     * @param instance
     */
    addInstance(instance) {
        if (!instance || !instance._uuid) {
            return;
        }
        this.instanceMap[instance._uuid] = instance;
    }
    /**
     * 删除一个资源的缓存
     * @param uuid
     */
    clearAsset(uuid) {
        this.scenes.length = 0;
        this.scriptUuids.length = 0;
        this.assetUuids.length = 0;
        delete this.instanceMap[uuid];
    }
    /**
     * 查询一个资源的 meta 数据
     * @param uuid
     */
    getMeta(uuid) {
        return asset_library_1.buildAssetLibrary.getMeta(uuid);
    }
    async addMeta(uuid, meta) {
        asset_library_1.buildAssetLibrary.addMeta(uuid, meta);
    }
    /**
     * 获取指定 uuid 资源的依赖资源 uuid 列表
     * @param uuid
     */
    async getDependUuids(uuid) {
        return await asset_library_1.buildAssetLibrary.getDependUuids(uuid);
    }
    /**
     * 深度获取指定 uuid 资源的依赖资源 uuid 列表
     * @param uuid
     */
    async getDependUuidsDeep(uuid) {
        return await asset_library_1.buildAssetLibrary.getDependUuidsDeep(uuid);
    }
    /**
     *
     * 获取指定 uuid 资源在 library 内的序列化 JSON 内容
     * @param uuid
     */
    async getLibraryJSON(uuid) {
        const asset = asset_library_1.buildAssetLibrary.getAsset(uuid);
        if (!asset || !asset.meta.files.includes('.json')) {
            return null;
        }
        // 不需要缓存 json 数据
        return await (0, fs_extra_1.readJSON)(asset.library + '.json');
    }
    /**
     * 获取指定 uuid 资源的重新序列化后的 JSON 内容（最终输出）
     * @param uuid
     * @param options
     */
    async getSerializedJSON(uuid, options) {
        const instance = this.instanceMap[uuid];
        let jsonObject;
        // 优先使用 cache 中的缓存数据生成序列化文件
        if (instance) {
            jsonObject = asset_library_1.buildAssetLibrary.serialize(instance, options);
        }
        else {
            jsonObject = await asset_library_1.buildAssetLibrary.getSerializedJSON(uuid, options);
        }
        return jsonObject ? jsonObject : null;
    }
    /**
     * 直接输出某个资源序列化 JSON 到指定包内
     * @param uuid
     * @param destDir
     * @param options
     */
    async outputAssetJson(uuid, destDir, options) {
        const asset = asset_library_1.buildAssetLibrary.getAsset(uuid);
        const instance = this.instanceMap[uuid];
        if (!instance && !asset) {
            return;
        }
        if (!instance) {
            const dest = (0, path_1.join)(destDir, uuid.substr(0, 2), uuid + '.json');
            await asset_library_1.buildAssetLibrary.outputAssets(uuid, dest, options.debug);
        }
        else {
            // 正常资源的输出路径需要以 library 内的输出路径为准，不可直接拼接，比如 ttf 字体类的生成路径
            const dest = (0, path_1.join)(destDir, asset.library.replace((0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'library'), '') + '.json');
            const jsonObject = asset_library_1.buildAssetLibrary.serialize(instance, {
                debug: options.debug,
            });
            await (0, fs_extra_1.outputJSON)(dest, jsonObject);
        }
    }
    /**
     * 循环一种数据
     * @param type
     * @param handle
     */
    async forEach(type, handle) {
        // @ts-ignore
        if (!this[type]) {
            return;
        }
        // @ts-ignore
        const uuids = Object.keys(this[type]);
        if (!uuids) {
            return;
        }
        for (let i = 0; i < uuids.length; i++) {
            const uuid = uuids[i];
            handle && (await handle(uuid, i));
        }
    }
    /**
     * 查询一个资源反序列化后的实例
     * @param uuid
     */
    async getInstance(uuid) {
        if (this.instanceMap[uuid]) {
            return this.instanceMap[uuid];
        }
        const asset = await asset_library_1.buildAssetLibrary.getAsset(uuid);
        return asset_library_1.buildAssetLibrary.getInstance(asset);
    }
}
exports.BuilderAssetCache = BuilderAssetCache;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXNzZXQuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL21hbmFnZXIvYXNzZXQudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOzs7Ozs7QUFFYix1Q0FBZ0Q7QUFDaEQsK0JBQTRCO0FBQzVCLDBDQUE2QztBQUM3QyxtREFBb0Q7QUFDcEQsMENBQTZEO0FBSTdELDZFQUE0RDtBQUM1RCxrRUFBZ0U7QUFFaEU7OztHQUdHO0FBQ0gsTUFBYSxpQkFBaUI7SUFFMUIsU0FBUztJQUNPLE1BQU0sR0FBMkIsRUFBRSxDQUFDO0lBRXBELFdBQVc7SUFDSyxXQUFXLEdBQWtCLEVBQUUsQ0FBQztJQUVoRCxvQkFBb0I7SUFDYixVQUFVLEdBQWtCLEVBQUUsQ0FBQztJQUV0QyxjQUFjO0lBQ0csV0FBVyxHQUFpQixFQUFFLENBQUM7SUFFL0IsS0FBSyxDQUFZO0lBRWxDLFlBQVksSUFBZTtRQUN2QixJQUFJLENBQUMsS0FBSyxHQUFHLElBQUksQ0FBQztJQUN0QixDQUFDO0lBRUQ7O09BRUc7SUFDSCxLQUFLLENBQUMsSUFBSTtRQUNOLE1BQU0saUNBQWlCLENBQUMsSUFBSSxFQUFFLENBQUM7SUFDbkMsQ0FBQztJQUVEOzs7O09BSUc7SUFDSCxLQUFLLENBQUMsUUFBUSxDQUFDLElBQVk7UUFDdkIsT0FBTyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsVUFBVSxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsSUFBSSxJQUFJLENBQUMsV0FBVyxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsSUFBSSxJQUFJLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDLElBQUksQ0FBQyxJQUFJLEtBQUssSUFBSSxDQUFDLENBQUMsQ0FBQztJQUNqSSxDQUFDO0lBRUQ7OztPQUdHO0lBQ0ksUUFBUSxDQUFDLEtBQWEsRUFBRSxJQUFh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Q3JELE9BQU8saUNBQWlCLENBQUMsV0FBVyxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQ2hELENBQUM7Q0FDSjtBQXBRRCw4Q0FvUUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB7IG91dHB1dEpTT04sIHJlYWRKU09OIH0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgam9pbiB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgcmVjdXJzaXZlbHkgfSBmcm9tICcuLi91dGlscy9pbmRleCc7XG5pbXBvcnQgeyBidWlsZEFzc2V0TGlicmFyeSB9IGZyb20gJy4vYXNzZXQtbGlicmFyeSc7XG5pbXBvcnQgeyBoYXNDQ09ORm9ybWF0QXNzZXRJbkxpYnJhcnkgfSBmcm9tICcuLi91dGlscy9jY29uYic7XG5pbXBvcnQgeyBJQXNzZXQgfSBmcm9tICcuLi8uLi8uLi8uLi9hc3NldHMvQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBJQnVpbGRTY2VuZUl0ZW0gfSBmcm9tICcuLi8uLi8uLi9AdHlwZXMnO1xuaW1wb3J0IHsgSUluc3RhbmNlTWFwLCBJQnVpbGRlciwgSVNlcmlhbGl6ZWRPcHRpb25zLCBJSW50ZXJuYWxCdWlsZE9wdGlvbnMsIEJ1aWxkZXJDYWNoZSBhcyBJQnVpbGRlckNhY2hlIH0gZnJvbSAnLi4vLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgYXNzZXRNYW5hZ2VyIGZyb20gJy4uLy4uLy4uLy4uL2Fzc2V0cy9tYW5hZ2VyL2Fzc2V0JztcbmltcG9ydCB7IEJ1aWxkR2xvYmFsSW5mbyB9IGZyb20gJy4uLy4uLy4uL3NoYXJlL2J1aWxkZXItY29uZmlnJztcblxuLyoqXG4gKiDotYTmupDnrqHnkIblmajvvIzkuLvopoHotJ/otKPotYTmupDnmoTnvJPlrZjmn6Xor6LnvJPlrZjnrYlcbiAqIOaJgOaciSBfXyDlvIDlpLTnmoTlsZ7mgKfmlrnms5Xpg73kuI3lr7nlpJblhazlvIBcbiAqL1xuZXhwb3J0IGNsYXNzIEJ1aWxkZXJBc3NldENhY2hlIGltcGxlbWVudHMgSUJ1aWxkZXJDYWNoZSB7XG5cbiAgICAvLyDlnLrmma/otYTmupDkv6Hmga9cbiAgICBwdWJsaWMgcmVhZG9ubHkgc2NlbmVzOiBBcnJheTxJQnVpbGRTY2VuZUl0ZW0+ID0gW107XG5cbiAgICAvLyDohJrmnKzotYTmupDkv6Hmga/nvJPlrZhcbiAgICBwdWJsaWMgcmVhZG9ubHkgc2NyaXB0VXVpZHM6IEFycmF5PHN0cmluZz4gPSBbXTtcblxuICAgIC8vIOWFtuS7lui1hOa6kOS/oeaBr+e8k+WtmO+8jOS4jeWMheWQq+WcuuaZr+WSjOiEmuacrFxuICAgIHB1YmxpYyBhc3NldFV1aWRzOiBBcnJheTxzdHJpbmc+ID0gW107XG5cbiAgICAvLyDotYTmupDlj43luo/liJfljJbkuYvlkI7nmoTnu5PmnpxcbiAgICBwcml2YXRlIHJlYWRvbmx5IGluc3RhbmNlTWFwOiBJSW5zdGFuY2VNYXAgPSB7fTtcblxuICAgIHByaXZhdGUgcmVhZG9ubHkgX3Rhc2s/OiBJQnVpbGRlcjtcblxuICAgIGNvbnN0cnVjdG9yKHRhc2s/OiBJQnVpbGRlcikge1xuICAgICAgICB0aGlzLl90YXNrID0gdGFzaztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDliJ3lp4vljJZcbiAgICAgKi9cbiAgICBhc3luYyBpbml0KCkge1xuICAgICAgICBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5pbml0KCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i5p+Q5LiqIHV1aWQg5piv5ZCm5a2Y5ZyoXG4gICAgICogQHBhcmFtIHV1aWQgXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYXN5bmMgaGFzQXNzZXQodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiAhISh0aGlzLmFzc2V0VXVpZHMuaW5jbHVkZXModXVpZCkgfHwgdGhpcy5zY3JpcHRVdWlkcy5pbmNsdWRlcyh1dWlkKSB8fCB0aGlzLnNjZW5lcy5maW5kKGl0ZW0gPT4gaXRlbS51dWlkID09PSB1dWlkKSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5re75Yqg5LiA5Liq6LWE5rqQ5Yiw57yT5a2YXG4gICAgICogQHBhcmFtIGFzc2V0XG4gICAgICovXG4gICAgcHVibGljIGFkZEFzc2V0KGFzc2V0OiBJQXNzZXQsIHR5cGU/OiBzdHJpbmcpIHtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBpZiAoYXNzZXQuaW52YWxpZCB8fCBhc3NldC51cmwuc3RhcnRzV2l0aCgnZGI6Ly9pbnRlcm5hbC9kZWZhdWx0X2ZpbGVfY29udGVudCcpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gSEFDSyAzLjkuMCDmraTmjqXlj6PlhaXlj4LmjqXmlLblj4LmlbDmoLzlvI/mnInlj5jliqjvvIzmmoLml7blhYjlhbzlrrlcbiAgICAgICAgaWYgKCFhc3NldC5fYXNzZXREQikge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKCdUaGUgYWRkQXNzZXQgbWV0aG9kIG5vIGxvbmdlciBzdXBwb3J0cyB0aGUgQXNzZXRJbmZvIHR5cGUsIHNvIHBsZWFzZSBwYXNzIHBhcmFtZXRlcnMgdGhhdCBjb25mb3JtIHRvIHRoZSBJQXNzZXQgaW50ZXJmYWNlIGRlZmluaXRpb24uJyk7XG4gICAgICAgICAgICBhc3NldCA9IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KGFzc2V0LnV1aWQpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNjVHlwZSA9IHR5cGUgfHwgYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRQcm9wZXJ0eShhc3NldCwgJ3R5cGUnKTtcbiAgICAgICAgLy8g5YiG57G75Yiw5oyH5a6a55qE5L2N572uXG4gICAgICAgIHN3aXRjaCAoY2NUeXBlKSB7XG4gICAgICAgICAgICBjYXNlICdjYy5TY2VuZUFzc2V0JzpcbiAgICAgICAgICAgICAgICB0aGlzLnNjZW5lcy5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgdXVpZDogYXNzZXQudXVpZCxcbiAgICAgICAgICAgICAgICAgICAgdXJsOiBhc3NldC51cmwsXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlICdjYy5TY3JpcHQnOlxuICAgICAgICAgICAgICAgIC8vIGhhY2sg6L+H5ruk54m55q6K55qE5aOw5piO5paH5Lu277yM6L+H5ruk6LWE5rqQ5qih5p2/5YaF55qE6ISa5pysXG4gICAgICAgICAgICAgICAgaWYgKGFzc2V0LnVybC50b0xvd2VyQ2FzZSgpLmVuZHNXaXRoKCcuZC50cycpKSB7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB0aGlzLnNjcmlwdFV1aWRzLnB1c2goYXNzZXQudXVpZCk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIGlmIChhc3NldC5tZXRhLmZpbGVzLmluY2x1ZGVzKCcuanNvbicpIHx8IGhhc0NDT05Gb3JtYXRBc3NldEluTGlicmFyeShhc3NldCkpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5hc3NldFV1aWRzLnB1c2goYXNzZXQudXVpZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yig6Zmk5LiA5Liq6LWE5rqQ55qE57yT5a2YXG4gICAgICovXG4gICAgcHVibGljIHJlbW92ZUFzc2V0KHV1aWQ6IHN0cmluZywgdHlwZT86IHN0cmluZykge1xuICAgICAgICBjb25zdCBhc3NldCA9IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpO1xuICAgICAgICBpZiAoIWFzc2V0KSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXNzZXRUeXBlID0gdHlwZSB8fCBhc3NldE1hbmFnZXIucXVlcnlBc3NldFByb3BlcnR5KGFzc2V0LCAndHlwZScpO1xuICAgICAgICBzd2l0Y2ggKGFzc2V0VHlwZSkge1xuICAgICAgICAgICAgY2FzZSAnY2MuU2NlbmVBc3NldCc6XG4gICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNjZW5lcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5zY2VuZXNbaV0udXVpZCA9PT0gdXVpZCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5zY2VuZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSAnY2MuU2NyaXB0JzpcbiAgICAgICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc2NyaXB0VXVpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHRoaXMuc2NyaXB0VXVpZHNbaV0gPT09IHV1aWQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMuc2NyaXB0VXVpZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICAgICAgICByZWN1cnNpdmVseShhc3NldCwgKGFzc2V0OiBJQXNzZXQpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGFzc2V0Lm1ldGEuZmlsZXMuaW5jbHVkZXMoJy5qc29uJykgfHwgaGFzQ0NPTkZvcm1hdEFzc2V0SW5MaWJyYXJ5KGFzc2V0KSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmFzc2V0VXVpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5hc3NldFV1aWRzW2ldID09PSBhc3NldC51dWlkKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMuYXNzZXRVdWlkcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivouaMh+WumiB1dWlkIOeahOi1hOa6kOS/oeaBr1xuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGdldEFzc2V0SW5mbyh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgcmV0dXJuIGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0SW5mbyh1dWlkKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmt7vliqDmiJbkv67mlLnkuIDkuKrlrp7kvovljJblr7nosaHliLDnvJPlrZhcbiAgICAgKiBAcGFyYW0gaW5zdGFuY2VcbiAgICAgKi9cbiAgICBwdWJsaWMgYWRkSW5zdGFuY2UoaW5zdGFuY2U6IGFueSkge1xuICAgICAgICBpZiAoIWluc3RhbmNlIHx8ICFpbnN0YW5jZS5fdXVpZCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuaW5zdGFuY2VNYXBbaW5zdGFuY2UuX3V1aWRdID0gaW5zdGFuY2U7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yig6Zmk5LiA5Liq6LWE5rqQ55qE57yT5a2YXG4gICAgICogQHBhcmFtIHV1aWRcbiAgICAgKi9cbiAgICBwdWJsaWMgY2xlYXJBc3NldCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5zY2VuZXMubGVuZ3RoID0gMDtcbiAgICAgICAgdGhpcy5zY3JpcHRVdWlkcy5sZW5ndGggPSAwO1xuICAgICAgICB0aGlzLmFzc2V0VXVpZHMubGVuZ3RoID0gMDtcbiAgICAgICAgZGVsZXRlIHRoaXMuaW5zdGFuY2VNYXBbdXVpZF07XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i5LiA5Liq6LWE5rqQ55qEIG1ldGEg5pWw5o2uXG4gICAgICogQHBhcmFtIHV1aWRcbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0TWV0YSh1dWlkOiBzdHJpbmcpOiBQcm9taXNlPGFueT4ge1xuICAgICAgICByZXR1cm4gYnVpbGRBc3NldExpYnJhcnkuZ2V0TWV0YSh1dWlkKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgYXN5bmMgYWRkTWV0YSh1dWlkOiBzdHJpbmcsIG1ldGE6IGFueSkge1xuICAgICAgICBidWlsZEFzc2V0TGlicmFyeS5hZGRNZXRhKHV1aWQsIG1ldGEpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPluaMh+WumiB1dWlkIOi1hOa6kOeahOS+nei1lui1hOa6kCB1dWlkIOWIl+ihqFxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGdldERlcGVuZFV1aWRzKHV1aWQ6IHN0cmluZyk6IFByb21pc2U8cmVhZG9ubHkgc3RyaW5nW10+IHtcbiAgICAgICAgcmV0dXJuIGF3YWl0IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldERlcGVuZFV1aWRzKHV1aWQpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa3seW6puiOt+WPluaMh+WumiB1dWlkIOi1hOa6kOeahOS+nei1lui1hOa6kCB1dWlkIOWIl+ihqFxuICAgICAqIEBwYXJhbSB1dWlkXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGdldERlcGVuZFV1aWRzRGVlcCh1dWlkOiBzdHJpbmcpOiBQcm9taXNlPHN0cmluZ1tdPiB7XG4gICAgICAgIHJldHVybiBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5nZXREZXBlbmRVdWlkc0RlZXAodXVpZCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICpcbiAgICAgKiDojrflj5bmjIflrpogdXVpZCDotYTmupDlnKggbGlicmFyeSDlhoXnmoTluo/liJfljJYgSlNPTiDlhoXlrrlcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBnZXRMaWJyYXJ5SlNPTih1dWlkOiBzdHJpbmcpOiBQcm9taXNlPGFueT4ge1xuICAgICAgICBjb25zdCBhc3NldCA9IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpO1xuICAgICAgICBpZiAoIWFzc2V0IHx8ICFhc3NldC5tZXRhLmZpbGVzLmluY2x1ZGVzKCcuanNvbicpKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICAvLyDkuI3pnIDopoHnvJPlrZgganNvbiDmlbDmja5cbiAgICAgICAgcmV0dXJuIGF3YWl0IHJlYWRKU09OKGFzc2V0LmxpYnJhcnkgKyAnLmpzb24nKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bmjIflrpogdXVpZCDotYTmupDnmoTph43mlrDluo/liJfljJblkI7nmoQgSlNPTiDlhoXlrrnvvIjmnIDnu4jovpPlh7rvvIlcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqIEBwYXJhbSBvcHRpb25zXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGdldFNlcmlhbGl6ZWRKU09OKHV1aWQ6IHN0cmluZywgb3B0aW9uczogSVNlcmlhbGl6ZWRPcHRpb25zKTogUHJvbWlzZTxhbnk+IHtcbiAgICAgICAgY29uc3QgaW5zdGFuY2UgPSB0aGlzLmluc3RhbmNlTWFwW3V1aWRdO1xuICAgICAgICBsZXQganNvbk9iamVjdDtcbiAgICAgICAgLy8g5LyY5YWI5L2/55SoIGNhY2hlIOS4reeahOe8k+WtmOaVsOaNrueUn+aIkOW6j+WIl+WMluaWh+S7tlxuICAgICAgICBpZiAoaW5zdGFuY2UpIHtcbiAgICAgICAgICAgIGpzb25PYmplY3QgPSBidWlsZEFzc2V0TGlicmFyeS5zZXJpYWxpemUoaW5zdGFuY2UsIG9wdGlvbnMpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAganNvbk9iamVjdCA9IGF3YWl0IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldFNlcmlhbGl6ZWRKU09OKHV1aWQsIG9wdGlvbnMpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBqc29uT2JqZWN0ID8ganNvbk9iamVjdCA6IG51bGw7XG5cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnm7TmjqXovpPlh7rmn5DkuKrotYTmupDluo/liJfljJYgSlNPTiDliLDmjIflrprljIXlhoVcbiAgICAgKiBAcGFyYW0gdXVpZFxuICAgICAqIEBwYXJhbSBkZXN0RGlyXG4gICAgICogQHBhcmFtIG9wdGlvbnNcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgb3V0cHV0QXNzZXRKc29uKHV1aWQ6IHN0cmluZywgZGVzdERpcjogc3RyaW5nLCBvcHRpb25zOiBJSW50ZXJuYWxCdWlsZE9wdGlvbnMpIHtcbiAgICAgICAgY29uc3QgYXNzZXQgPSBidWlsZEFzc2V0TGlicmFyeS5nZXRBc3NldCh1dWlkKTtcbiAgICAgICAgY29uc3QgaW5zdGFuY2UgPSB0aGlzLmluc3RhbmNlTWFwW3V1aWRdO1xuICAgICAgICBpZiAoIWluc3RhbmNlICYmICFhc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICghaW5zdGFuY2UpIHtcbiAgICAgICAgICAgIGNvbnN0IGRlc3QgPSBqb2luKGRlc3REaXIsIHV1aWQuc3Vic3RyKDAsIDIpLCB1dWlkICsgJy5qc29uJyk7XG4gICAgICAgICAgICBhd2FpdCBidWlsZEFzc2V0TGlicmFyeS5vdXRwdXRBc3NldHModXVpZCwgZGVzdCwgb3B0aW9ucy5kZWJ1Zyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyDmraPluLjotYTmupDnmoTovpPlh7rot6/lvoTpnIDopoHku6UgbGlicmFyeSDlhoXnmoTovpPlh7rot6/lvoTkuLrlh4bvvIzkuI3lj6/nm7TmjqXmi7zmjqXvvIzmr5TlpoIgdHRmIOWtl+S9k+exu+eahOeUn+aIkOi3r+W+hFxuICAgICAgICAgICAgY29uc3QgZGVzdCA9IGpvaW4oZGVzdERpciwgYXNzZXQubGlicmFyeS5yZXBsYWNlKGpvaW4oQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LCAnbGlicmFyeScpLCAnJykgKyAnLmpzb24nKTtcbiAgICAgICAgICAgIGNvbnN0IGpzb25PYmplY3QgPSBidWlsZEFzc2V0TGlicmFyeS5zZXJpYWxpemUoaW5zdGFuY2UsIHtcbiAgICAgICAgICAgICAgICBkZWJ1Zzogb3B0aW9ucy5kZWJ1ZyxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgYXdhaXQgb3V0cHV0SlNPTihkZXN0LCBqc29uT2JqZWN0KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOW+queOr+S4gOenjeaVsOaNrlxuICAgICAqIEBwYXJhbSB0eXBlXG4gICAgICogQHBhcmFtIGhhbmRsZVxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBmb3JFYWNoKHR5cGU6IHN0cmluZywgaGFuZGxlOiBGdW5jdGlvbik6IFByb21pc2U8dW5kZWZpbmVkPiB7XG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgaWYgKCF0aGlzW3R5cGVdKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCB1dWlkcyA9IE9iamVjdC5rZXlzKHRoaXNbdHlwZV0pO1xuICAgICAgICBpZiAoIXV1aWRzKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB1dWlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgdXVpZCA9IHV1aWRzW2ldO1xuICAgICAgICAgICAgaGFuZGxlICYmIChhd2FpdCBoYW5kbGUodXVpZCwgaSkpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+i5LiA5Liq6LWE5rqQ5Y+N5bqP5YiX5YyW5ZCO55qE5a6e5L6LXG4gICAgICogQHBhcmFtIHV1aWRcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgZ2V0SW5zdGFuY2UodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIGlmICh0aGlzLmluc3RhbmNlTWFwW3V1aWRdKSB7XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5pbnN0YW5jZU1hcFt1dWlkXTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhc3NldCA9IGF3YWl0IGJ1aWxkQXNzZXRMaWJyYXJ5LmdldEFzc2V0KHV1aWQpO1xuICAgICAgICByZXR1cm4gYnVpbGRBc3NldExpYnJhcnkuZ2V0SW5zdGFuY2UoYXNzZXQpO1xuICAgIH1cbn1cbiJdfQ==