"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assetWatcherManager = void 0;
const cc_1 = require("cc");
const callbacks_invoker_1 = require("./callbacks-invoker");
const core_1 = require("../core");
const rpc_1 = require("../../rpc");
const ASSET_PROPS = 'A$$ETprops';
const DELIMETER = cc_1.CCClass.Attr.DELIMETER;
const ASSET_PROPS_KEY = ASSET_PROPS + DELIMETER + ASSET_PROPS;
// the asset changed listener
// 这里的回调需要完全由使用者自己维护，AssetLibrary只负责调用。
const assetListener = (cc_1.assetManager.assetListener = new callbacks_invoker_1.CallbacksInvoker());
function removeCaches(uuid) {
    if (cc_1.assetManager.assets.has(uuid)) {
        cc_1.assetManager.releaseAsset(cc_1.assetManager.assets.get(uuid));
    }
}
function getPropertyDescriptorAndOwner(obj, name) {
    while (obj) {
        const pd = Object.getOwnPropertyDescriptor(obj, name);
        if (pd) {
            return { owner: obj, pd };
        }
        obj = Object.getPrototypeOf(obj);
    }
    return null;
}
/**
 * 替换资源属性的setter，加入事件监听
 * @param ctor 构造函数
 * @param name 属性名
 */
function forceSetterNotify(ctor, name) {
    const data = getPropertyDescriptorAndOwner(ctor.prototype, name);
    if (!data) {
        console.warn('Failed to get property descriptor of %s.%s', cc_1.js.getClassName(ctor), name);
        return;
    }
    if (data.owner._modifiedSetters && data.owner._modifiedSetters.includes(name)) {
        return;
    }
    const pd = data.pd;
    if (pd.configurable === false) {
        console.warn('Failed to register notifier for %s.%s', cc_1.js.getClassName(ctor), name);
        return;
    }
    if ('value' in pd) {
        console.warn('Cannot watch instance variable of %s.%s', cc_1.js.getClassName(ctor), name);
        return;
    }
    const setter = pd.set;
    pd.set = function (value, forceRefresh) {
        // forceRefresh 如果为 true，那么哪怕资源的引用不变，也应该强制更新资源
        // @ts-ignore
        setter.call(this, value, forceRefresh);
        // this指向当前调用set的component
        // @ts-ignore
        if (this._watcherHandle) {
            // 实际保存后的值（鬼知道 setter 里面会做什么）
            // @ts-ignore
            const realUsedValue = this[name];
            const uuids = getUuidsOfPropValue(realUsedValue);
            // @ts-ignore
            this._watcherHandle.changeWatchAsset(name, uuids);
        }
    };
    Object.defineProperty(data.owner, name, pd);
    // 修改过setter后打个标记，防止重复修改setter造成多层嵌套
    if (data.owner._modifiedSetters) {
        data.owner._modifiedSetters.push(name);
    }
    else {
        data.owner._modifiedSetters = [name];
    }
}
function invokeAssetSetter(obj, propName, assetOrUrl) {
    obj = obj.deref();
    if (!obj)
        return;
    const pd = cc_1.js.getPropertyDescriptor(obj, propName);
    let newData = assetOrUrl;
    if (pd && pd.get) {
        const data = pd.get.call(obj);
        if (Array.isArray(data)) {
            for (let i = 0; i < data.length; i++) {
                if (data[i] && assetOrUrl && data[i]._uuid === assetOrUrl._uuid) {
                    data[i] = assetOrUrl;
                }
            }
            newData = data;
        }
        if (pd.set) {
            const forceRefresh = true;
            try {
                // 如果是数组，需要清空该数组，防止数组内判断资源是否修改的判断阻止更新
                if (Array.isArray(data)) {
                    // @ts-ignore
                    pd.set.call(obj, new Array(newData.length).fill(null), 
                    // @ts-ignore
                    forceRefresh);
                }
            }
            catch (e) {
                console.error(e);
            }
            // @ts-ignore
            pd.set.call(obj, newData, forceRefresh);
            // 发出 asset-refresh的消息
            if (assetOrUrl._uuid) {
                core_1.ServiceEvents.emit('asset-refresh', assetOrUrl._uuid);
            }
        }
    }
    else {
        // animation graph 问题先绕过
        if (obj && obj.constructor && obj.constructor.name === 'AnimationController' && propName === 'graph') {
            obj[propName] = newData;
        }
    }
}
function getUuidsOfPropValue(val) {
    const uuids = [];
    if (Array.isArray(val)) {
        for (const data of val) {
            if (data instanceof cc_1.Asset && data._uuid) {
                uuids.push(data._uuid);
            }
        }
    }
    else if (val instanceof cc_1.Asset && val._uuid) {
        uuids.push(val._uuid);
    }
    return uuids;
}
class AssetWatcher {
    owner = null;
    watchingInfos = Object.create(null);
    constructor(owner) {
        this.owner = owner;
    }
    start() {
        const owner = this.owner;
        const ctor = owner.constructor;
        const assetPropsData = cc_1.CCClass.Attr.getClassAttrs(ctor)[ASSET_PROPS_KEY];
        for (const propPath of assetPropsData.assetProps) {
            const propName = propPath[0];
            forceSetterNotify(ctor, propName);
            const val = owner[propName];
            const uuids = getUuidsOfPropValue(val);
            this.registerListener(uuids, owner, propName);
        }
    }
    stop() {
        for (const name in this.watchingInfos) {
            if (!(name in this.watchingInfos)) {
                continue;
            }
            const info = this.watchingInfos[name];
            if (info) {
                for (const uuid of info.uuids) {
                    assetListener.off(uuid, info.callback);
                }
            }
        }
        this.watchingInfos = Object.create(null);
    }
    changeWatchAsset(propName, newUuids) {
        // unRegister old
        this.unRegisterListener(propName);
        // register new
        if (newUuids.length > 0) {
            this.registerListener(newUuids, this.owner, propName);
        }
    }
    registerListener(uuids, owner, propName) {
        this.unRegisterListener(propName);
        const onDirty = invokeAssetSetter.bind(null, new WeakRef(owner), propName);
        for (const uuid of uuids) {
            assetListener.on(uuid, onDirty);
        }
        this.watchingInfos[propName] = {
            uuids,
            callback: onDirty,
        };
    }
    unRegisterListener(propName) {
        const info = this.watchingInfos[propName];
        if (info) {
            for (const uuid of info.uuids) {
                // @ts-ignore
                assetListener.off(uuid, info.callback);
            }
            this.watchingInfos[propName] = undefined;
        }
    }
}
/**
 * 递归遍历一个ccClass，找出所有可编辑的cc.Asset属性路径
 * @param ctor ccClass的构造函数
 * @param propPath 属性路径数组
 * @param parentTypes 已经遍历过的类型，防止循环引用
 */
function parseAssetProps(ctor, propPath, parentTypes) {
    let assetProps = null;
    // const ctor = obj.constructor;
    // 防止循环引用
    const type = cc_1.js.getClassName(ctor);
    if (parentTypes.includes(type)) {
        return null;
    }
    // TODO：目前数组的元素如果是一个自定义的ccClass，此处会为空
    if (!ctor.__props__) {
        return null;
    }
    const attrs = cc_1.CCClass.Attr.getClassAttrs(ctor);
    parentTypes = parentTypes.concat(type);
    for (let i = 0, props = ctor.__props__; i < props.length; i++) {
        const propName = props[i];
        const attrKey = propName + DELIMETER;
        // 需要筛选出是引擎内可编辑的属性
        if ((attrs[attrKey + 'hasSetter'] && attrs[attrKey + 'hasGetter']) ||
            // animation graph 问题先绕过
            (ctor.name === 'AnimationController' && propName === 'graph')) {
            const propCtor = attrs[attrKey + 'ctor'];
            const isAssetType = /*propValue instanceof Asset || */ cc_1.js.isChildClassOf(propCtor, cc_1.Asset);
            const fullPath = propPath.concat(propName);
            if (isAssetType) {
                if (assetProps) {
                    assetProps.push(fullPath);
                }
                else {
                    assetProps = [fullPath];
                }
            }
            else if (cc_1.CCClass._isCCClass(propCtor)) {
                // 递归处理非asset的ccClass
                const props = parseAssetProps(propCtor, fullPath, parentTypes);
                if (props) {
                    if (assetProps) {
                        assetProps = assetProps.concat(props);
                    }
                    else {
                        assetProps = props;
                    }
                }
            }
        }
    }
    return assetProps;
}
function getAssetPropsData(obj) {
    let assetPropsData = cc_1.CCClass.Attr.getClassAttrs(obj.constructor)[ASSET_PROPS_KEY];
    if (assetPropsData === undefined) {
        const assetProps = parseAssetProps(obj.constructor, [], []);
        assetPropsData = {};
        if (assetProps) {
            for (const propPath of assetProps) {
                if (propPath.length > 1) {
                    if (assetPropsData.nestedAssetProps) {
                        assetPropsData.nestedAssetProps.push(propPath);
                    }
                    else {
                        assetPropsData.nestedAssetProps = [propPath];
                    }
                }
                else if (propPath.length === 1) {
                    if (assetPropsData.assetProps) {
                        assetPropsData.assetProps.push(propPath);
                    }
                    else {
                        assetPropsData.assetProps = [propPath];
                    }
                }
            }
        }
        cc_1.CCClass.Attr.setClassAttr(obj.constructor, ASSET_PROPS, ASSET_PROPS, assetPropsData);
    }
    return assetPropsData;
}
/**
 * 根据一个path数组，获得一个属性的值
 * @param obj 对象
 * @param propPath 路径数组
 */
function getPropObj(obj, propPath) {
    let propObj = obj;
    for (let i = 0; i < propPath.length; i++) {
        const path = propPath[i];
        if (propObj) {
            propObj = propObj[path];
        }
        if (!propObj) {
            return null;
        }
    }
    return propObj;
}
/**
 * 遍历第二级的CCAsset
 * @param obj 对象
 * @param callback 回调
 */
function walkNestedAssetProp(obj, callback) {
    const assetPropsData = getAssetPropsData(obj);
    if (assetPropsData && assetPropsData.nestedAssetProps) {
        for (const propPath of assetPropsData.nestedAssetProps) {
            const pathKeys = propPath.concat();
            const propName = pathKeys.pop();
            let owner = obj;
            if (pathKeys.length > 0) {
                owner = getPropObj(owner, pathKeys);
                if (owner) {
                    callback(owner);
                }
            }
        }
    }
}
/**
 * 更新所有引用该资源的资源
 * @param uuid
 * @param asset
 * @param processedAssets 保存处理过的资源，防止循环引用
 */
function updateAsset(uuid, asset, processedAssets = []) {
    if (cc_1.assetManager.references.has(uuid)) {
        const references = cc_1.assetManager.references.get(uuid);
        for (let i = 0, l = references.length; i < l; i++) {
            const reference = references[i];
            const owner_asset = reference[0].deref();
            const owner = reference[1].deref();
            const prop = reference[2];
            if (!owner || !owner_asset) {
                continue;
            }
            if (processedAssets.includes(owner_asset)) {
                continue;
            }
            if (!(0, cc_1.isValid)(owner_asset, true)) {
                continue;
            }
            if (owner_asset instanceof cc_1.Material && (asset instanceof cc_1.Texture2D || asset instanceof cc_1.TextureCube)) {
                owner_asset.setProperty(prop, asset);
            }
            else {
                owner[prop] = asset;
                owner_asset.onLoaded && owner_asset.onLoaded();
            }
            assetListener.emit(owner_asset._uuid, owner_asset, asset?.uuid);
            processedAssets.push(owner_asset);
            // 引用的资源修改了，需要递归调用
            updateAsset(owner_asset._uuid, owner_asset, processedAssets);
        }
    }
}
class AssetUpdater {
    lockNum = 0;
    timer = null;
    lock() {
        this.lockNum++;
        clearTimeout(this.timer);
    }
    unlock() {
        this.lockNum--;
        if (this.lockNum === 0) {
            this.timer = setTimeout(() => {
                this.update();
            }, 400);
        }
    }
    update() {
        this.queue.forEach((asset, uuid) => {
            // console.log(`更新资源 ${uuid}`);
            if (asset) {
                assetListener.emit(uuid, asset);
            }
            else {
                assetListener.emit(uuid, null);
                assetListener.off(uuid);
            }
            updateAsset(uuid, asset);
        });
        this.queue.clear();
    }
    queue = new Map();
    add(uuid, asset) {
        this.queue.set(uuid, asset);
    }
    remove(uuid) {
        this.queue.delete(uuid);
    }
}
class AssetWatcherManager {
    updater = new AssetUpdater();
    initHandle(obj) {
        const assetPropsData = getAssetPropsData(obj);
        obj._watcherHandle = assetPropsData && assetPropsData.assetProps ? new AssetWatcher(obj) : undefined;
        walkNestedAssetProp(obj, (owner) => {
            this.initHandle(owner);
        });
    }
    startWatch(obj) {
        if (!obj._watcherHandle) {
            this.initHandle(obj);
        }
        if (obj._watcherHandle) {
            obj._watcherHandle.start();
        }
        walkNestedAssetProp(obj, (owner) => {
            this.startWatch(owner);
        });
    }
    stopWatch(obj) {
        if (obj._watcherHandle) {
            obj._watcherHandle.stop();
        }
        walkNestedAssetProp(obj, (owner) => {
            this.stopWatch(owner);
        });
    }
    isTextureCubeSubImageAsset(uuid) {
        return uuid.endsWith('@74afd')
            || uuid.endsWith('@8fd34')
            || uuid.endsWith('@bb97f')
            || uuid.endsWith('@7d38f')
            || uuid.endsWith('@e9a6d')
            || uuid.endsWith('@40c10');
    }
    async onAssetChanged(uuid) {
        const info = await rpc_1.Rpc.getInstance().request('assetManager', 'queryAssetInfo', [uuid]);
        if (!info) {
            return;
        }
        // 如果是 texture，则 release 掉所依赖的 ImageAsset
        // TODO: 目前这是个 Hack 方式， 在此issue讨论：https://github.com/cocos-creator/3d-tasks/issues/4503
        if (uuid.endsWith('@6c48a')) {
            const end = uuid.indexOf('@');
            const imageAssetUuid = uuid.substring(0, end);
            removeCaches(imageAssetUuid);
        }
        // 清除textureCube依赖的imageAsset缓存，临时解决方案，相关issue：https://github.com/cocos/3d-tasks/issues/12569
        if (!assetListener.hasEventListener(uuid) && !cc_1.assetManager.references.has(uuid) && !this.isTextureCubeSubImageAsset(uuid)) {
            return;
        }
        const oldAsset = cc_1.assetManager.assets.get(uuid);
        removeCaches(uuid);
        this.updater.lock();
        // console.log(`开始加载 ${uuid} ${info?.name}`);
        cc_1.assetManager.loadAny(uuid, (err, asset) => {
            // console.log(`加载结束 ${uuid} ${info?.name}`);
            if (err) {
                this.updater.unlock();
                console.error(err);
                return;
            }
            if (oldAsset && asset && oldAsset.constructor.name !== asset.constructor.name) {
                this.updater.add(uuid, null);
                // assetListener.emit(uuid, null);
                // assetListener.off(uuid);
                // tslint:disable-next-line: max-line-length
                console.warn('The asset type has been modified, and emptied the original reference in the scene.');
            }
            else {
                this.updater.add(uuid, asset);
                // assetListener.emit(uuid, asset);
            }
            this.updater.unlock();
            // updateAsset(uuid, asset);
        });
    }
    onAssetDeleted(uuid) {
        const oldAsset = cc_1.assetManager.assets.get(uuid);
        if (oldAsset) {
            const placeHolder = new oldAsset.constructor();
            placeHolder.initDefault(uuid);
            assetListener.emit(uuid, placeHolder);
        }
        removeCaches(uuid);
    }
}
const assetWatcherManager = new AssetWatcherManager();
exports.assetWatcherManager = assetWatcherManager;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXNzZXQtd2F0Y2hlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL3NjZW5lL3NjZW5lLXByb2Nlc3Mvc2VydmljZS9hc3NldC9hc3NldC13YXRjaGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7OztBQUFBLDJCQUE4RztBQUM5RywyREFBdUQ7QUFDdkQsa0NBQXdDO0FBRXhDLG1DQUFnQztBQUVoQyxNQUFNLFdBQVcsR0FBRyxZQUFZLENBQUM7QUFDakMsTUFBTSxTQUFTLEdBQUcsWUFBTyxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUM7QUFDekMsTUFBTSxlQUFlLEdBQUcsV0FBVyxHQUFHLFNBQVMsR0FBRyxXQUFXLENBQUM7QUFZOUQsNkJBQTZCO0FBQzdCLHVDQUF1QztBQUN2QyxNQUFNLGFBQWEsR0FBRyxDQUFDLGlCQUFZLENBQUMsYUFBYSxHQUFHLElBQUksb0NBQWdCLEVBQUUsQ0FBQyxDQUFDO0FBRTVFLFNBQVMsWUFBWSxDQUFDLElBQVk7SUFDOUIsSUFBSSxpQkFBWSxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztRQUNoQyxpQkFBWSxDQUFDLFlBQVksQ0FBQyxpQkFBWSxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFFLENBQUMsQ0FBQztJQUM5RCxDQUFDO0FBQ0wsQ0FBQztBQUVELFNBQVMsNkJBQTZCLENBQUMsR0FBUSxFQUFFLElBQVM7SUFDdEQsT0FBTyxHQUFHLEVBQUUsQ0FBQztRQUNULE1BQU0sRUFBRSxHQUFHLE1BQU0sQ0FBQyx3QkFBd0IsQ0FBQyxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDdEQsSUFBSSxFQUFFLEVBQUUsQ0FBQztZQUNMLE9BQU8sRUFBRSxLQUFLLEVBQUUsR0FBRyxFQUFFLEVBQUUsRUFBRSxDQUFDO1FBQzlCLENBQUM7UUFDRCxHQUFHLEdBQUcsTUFBTSxDQUFDLGNBQWMsQ0FBQyxHQUFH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QyxDQUFDO1lBQ3ZHLENBQUM7aUJBQU0sQ0FBQztnQkFDSixJQUFJLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxDQUFDLENBQUM7Z0JBQzlCLG1DQUFtQztZQUN2QyxDQUFDO1lBQ0QsSUFBSSxDQUFDLE9BQU8sQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUN0Qiw0QkFBNEI7UUFDaEMsQ0FBQyxDQUFDLENBQUM7SUFDUCxDQUFDO0lBRU0sY0FBYyxDQUFDLElBQVk7UUFDOUIsTUFBTSxRQUFRLEdBQUcsaUJBQVksQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxDQUFDO1FBQy9DLElBQUksUUFBUSxFQUFFLENBQUM7WUFDWCxNQUFNLFdBQVcsR0FBRyxJQUFLLFFBQVEsQ0FBQyxXQUFrQyxFQUFFLENBQUM7WUFDdkUsV0FBVyxDQUFDLFdBQVcsQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUM5QixhQUFhLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxXQUFXLENBQUMsQ0FBQztRQUMxQyxDQUFDO1FBQ0QsWUFBWSxDQUFDLElBQUksQ0FBQyxDQUFDO0lBQ3ZCLENBQUM7Q0FDSjtBQUVELE1BQU0sbUJBQW1CLEdBQUcsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO0FBRTdDLGtEQUFtQiIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFzc2V0LCBhc3NldE1hbmFnZXIsIENDQ2xhc3MsIENvbnN0cnVjdG9yLCBpc1ZhbGlkLCBqcywgTWF0ZXJpYWwsIFRleHR1cmUyRCwgVGV4dHVyZUN1YmUgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBDYWxsYmFja3NJbnZva2VyIH0gZnJvbSAnLi9jYWxsYmFja3MtaW52b2tlcic7XG5pbXBvcnQgeyBTZXJ2aWNlRXZlbnRzIH0gZnJvbSAnLi4vY29yZSc7XG5pbXBvcnQgeyBJQXNzZXRFdmVudHMgfSBmcm9tICcuLi8uLi8uLi9jb21tb24nO1xuaW1wb3J0IHsgUnBjIH0gZnJvbSAnLi4vLi4vcnBjJztcblxuY29uc3QgQVNTRVRfUFJPUFMgPSAnQSQkRVRwcm9wcyc7XG5jb25zdCBERUxJTUVURVIgPSBDQ0NsYXNzLkF0dHIuREVMSU1FVEVSO1xuY29uc3QgQVNTRVRfUFJPUFNfS0VZID0gQVNTRVRfUFJPUFMgKyBERUxJTUVURVIgKyBBU1NFVF9QUk9QUztcblxuZGVjbGFyZSBjbGFzcyBXZWFrUmVmIHtcbiAgICBjb25zdHJ1Y3RvciAob2JqOiBhbnkpO1xufVxuXG5kZWNsYXJlIG1vZHVsZSAnY2MnIHtcbiAgICBleHBvcnQgaW50ZXJmYWNlIEFzc2V0TWFuYWdlciB7XG4gICAgICAgIGFzc2V0TGlzdGVuZXI6IENhbGxiYWNrc0ludm9rZXI7XG4gICAgfVxufVxuXG4vLyB0aGUgYXNzZXQgY2hhbmdlZCBsaXN0ZW5lclxuLy8g6L+Z6YeM55qE5Zue6LCD6ZyA6KaB5a6M5YWo55Sx5L2/55So6ICF6Ieq5bex57u05oqk77yMQXNzZXRMaWJyYXJ55Y+q6LSf6LSj6LCD55So44CCXG5jb25zdCBhc3NldExpc3RlbmVyID0gKGFzc2V0TWFuYWdlci5hc3NldExpc3RlbmVyID0gbmV3IENhbGxiYWNrc0ludm9rZXIoKSk7XG5cbmZ1bmN0aW9uIHJlbW92ZUNhY2hlcyh1dWlkOiBzdHJpbmcpIHtcbiAgICBpZiAoYXNzZXRNYW5hZ2VyLmFzc2V0cy5oYXModXVpZCkpIHtcbiAgICAgICAgYXNzZXRNYW5hZ2VyLnJlbGVhc2VBc3NldChhc3NldE1hbmFnZXIuYXNzZXRzLmdldCh1dWlkKSEpO1xuICAgIH1cbn1cblxuZnVuY3Rpb24gZ2V0UHJvcGVydHlEZXNjcmlwdG9yQW5kT3duZXIob2JqOiBhbnksIG5hbWU6IGFueSkge1xuICAgIHdoaWxlIChvYmopIHtcbiAgICAgICAgY29uc3QgcGQgPSBPYmplY3QuZ2V0T3duUHJvcGVydHlEZXNjcmlwdG9yKG9iaiwgbmFtZSk7XG4gICAgICAgIGlmIChwZCkge1xuICAgICAgICAgICAgcmV0dXJuIHsgb3duZXI6IG9iaiwgcGQgfTtcbiAgICAgICAgfVxuICAgICAgICBvYmogPSBPYmplY3QuZ2V0UHJvdG90eXBlT2Yob2JqKTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG59XG5cbi8qKlxuICog5pu/5o2i6LWE5rqQ5bGe5oCn55qEc2V0dGVy77yM5Yqg5YWl5LqL5Lu255uR5ZCsXG4gKiBAcGFyYW0gY3RvciDmnoTpgKDlh73mlbBcbiAqIEBwYXJhbSBuYW1lIOWxnuaAp+WQjVxuICovXG5mdW5jdGlvbiBmb3JjZVNldHRlck5vdGlmeShjdG9yOiBGdW5jdGlvbiwgbmFtZTogc3RyaW5nKSB7XG4gICAgY29uc3QgZGF0YSA9IGdldFByb3BlcnR5RGVzY3JpcHRvckFuZE93bmVyKGN0b3IucHJvdG90eXBlLCBuYW1lKTtcbiAgICBpZiAoIWRhdGEpIHtcbiAgICAgICAgY29uc29sZS53YXJuKCdGYWlsZWQgdG8gZ2V0IHByb3BlcnR5IGRlc2NyaXB0b3Igb2YgJXMuJXMnLCBqcy5nZXRDbGFzc05hbWUoY3RvciksIG5hbWUpO1xuICAgICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGRhdGEub3duZXIuX21vZGlmaWVkU2V0dGVycyAmJiBkYXRhLm93bmVyLl9tb2RpZmllZFNldHRlcnMuaW5jbHVkZXMobmFtZSkpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwZCA9IGRhdGEucGQ7XG4gICAgaWYgKHBkLmNvbmZpZ3VyYWJsZSA9PT0gZmFsc2UpIHtcbiAgICAgICAgY29uc29sZS53YXJuKCdGYWlsZWQgdG8gcmVnaXN0ZXIgbm90aWZpZXIgZm9yICVzLiVzJywganMuZ2V0Q2xhc3NOYW1lKGN0b3IpLCBuYW1lKTtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoJ3ZhbHVlJyBpbiBwZCkge1xuICAgICAgICBjb25zb2xlLndhcm4oJ0Nhbm5vdCB3YXRjaCBpbnN0YW5jZSB2YXJpYWJsZSBvZiAlcy4lcycsIGpzLmdldENsYXNzTmFtZShjdG9yKSwgbmFtZSk7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzZXR0ZXIgPSBwZC5zZXQ7XG4gICAgcGQuc2V0ID0gZnVuY3Rpb24odmFsdWU6IGFueSwgZm9yY2VSZWZyZXNoPzogYm9vbGVhbikge1xuICAgICAgICAvLyBmb3JjZVJlZnJlc2gg5aaC5p6c5Li6IHRydWXvvIzpgqPkuYjlk6rmgJXotYTmupDnmoTlvJXnlKjkuI3lj5jvvIzkuZ/lupTor6XlvLrliLbmm7TmlrDotYTmupBcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBzZXR0ZXIuY2FsbCh0aGlzLCB2YWx1ZSwgZm9yY2VSZWZyZXNoKTtcblxuICAgICAgICAvLyB0aGlz5oyH5ZCR5b2T5YmN6LCD55Soc2V055qEY29tcG9uZW50XG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgaWYgKHRoaXMuX3dhdGNoZXJIYW5kbGUpIHtcbiAgICAgICAgICAgIC8vIOWunumZheS/neWtmOWQjueahOWAvO+8iOmsvOefpemBkyBzZXR0ZXIg6YeM6Z2i5Lya5YGa5LuA5LmI77yJXG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBjb25zdCByZWFsVXNlZFZhbHVlID0gdGhpc1tuYW1lXTtcbiAgICAgICAgICAgIGNvbnN0IHV1aWRzID0gZ2V0VXVpZHNPZlByb3BWYWx1ZShyZWFsVXNlZFZhbHVlKTtcblxuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgdGhpcy5fd2F0Y2hlckhhbmRsZS5jaGFuZ2VXYXRjaEFzc2V0KG5hbWUsIHV1aWRzKTtcbiAgICAgICAgfVxuICAgIH07XG4gICAgT2JqZWN0LmRlZmluZVByb3BlcnR5KGRhdGEub3duZXIsIG5hbWUsIHBkKTtcblxuICAgIC8vIOS/ruaUuei/h3NldHRlcuWQjuaJk+S4quagh+iusO+8jOmYsuatoumHjeWkjeS/ruaUuXNldHRlcumAoOaIkOWkmuWxguW1jOWll1xuICAgIGlmIChkYXRhLm93bmVyLl9tb2RpZmllZFNldHRlcnMpIHtcbiAgICAgICAgZGF0YS5vd25lci5fbW9kaWZpZWRTZXR0ZXJzLnB1c2gobmFtZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgICAgZGF0YS5vd25lci5fbW9kaWZpZWRTZXR0ZXJzID0gW25hbWVdO1xuICAgIH1cbn1cblxuZnVuY3Rpb24gaW52b2tlQXNzZXRTZXR0ZXIob2JqOiBhbnksIHByb3BOYW1lOiBzdHJpbmcsIGFzc2V0T3JVcmw6IGFueSkge1xuICAgIG9iaiA9IG9iai5kZXJlZigpO1xuICAgIGlmICghb2JqKSByZXR1cm47XG4gICAgY29uc3QgcGQgPSBqcy5nZXRQcm9wZXJ0eURlc2NyaXB0b3Iob2JqLCBwcm9wTmFtZSk7XG4gICAgbGV0IG5ld0RhdGEgPSBhc3NldE9yVXJsO1xuXG4gICAgaWYgKHBkICYmIHBkLmdldCkge1xuICAgICAgICBjb25zdCBkYXRhID0gcGQuZ2V0LmNhbGwob2JqKTtcbiAgICAgICAgaWYgKEFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZGF0YS5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGlmIChkYXRhW2ldICYmIGFzc2V0T3JVcmwgJiYgZGF0YVtpXS5fdXVpZCA9PT0gYXNzZXRPclVybC5fdXVpZCkge1xuICAgICAgICAgICAgICAgICAgICBkYXRhW2ldID0gYXNzZXRPclVybDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIG5ld0RhdGEgPSBkYXRhO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHBkLnNldCkge1xuICAgICAgICAgICAgY29uc3QgZm9yY2VSZWZyZXNoID0gdHJ1ZTtcblxuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAvLyDlpoLmnpzmmK/mlbDnu4TvvIzpnIDopoHmuIXnqbror6XmlbDnu4TvvIzpmLLmraLmlbDnu4TlhoXliKTmlq3otYTmupDmmK/lkKbkv67mlLnnmoTliKTmlq3pmLvmraLmm7TmlrBcbiAgICAgICAgICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIHBkLnNldC5jYWxsKFxuICAgICAgICAgICAgICAgICAgICAgICAgb2JqLFxuICAgICAgICAgICAgICAgICAgICAgICAgbmV3IEFycmF5KG5ld0RhdGEubGVuZ3RoKS5maWxsKG51bGwpLFxuICAgICAgICAgICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgICAgICAgICAgICAgZm9yY2VSZWZyZXNoLFxuICAgICAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgcGQuc2V0LmNhbGwob2JqLCBuZXdEYXRhLCBmb3JjZVJlZnJlc2gpO1xuXG4gICAgICAgICAgICAvLyDlj5Hlh7ogYXNzZXQtcmVmcmVzaOeahOa2iOaBr1xuICAgICAgICAgICAgaWYgKGFzc2V0T3JVcmwuX3V1aWQpIHtcbiAgICAgICAgICAgICAgICBTZXJ2aWNlRXZlbnRzLmVtaXQ8SUFzc2V0RXZlbnRzPignYXNzZXQtcmVmcmVzaCcsIGFzc2V0T3JVcmwuX3V1aWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgICAgLy8gYW5pbWF0aW9uIGdyYXBoIOmXrumimOWFiOe7lei/h1xuICAgICAgICBpZiAob2JqICYmIG9iai5jb25zdHJ1Y3RvciAmJiBvYmouY29uc3RydWN0b3IubmFtZSA9PT0gJ0FuaW1hdGlvbkNvbnRyb2xsZXInICYmIHByb3BOYW1lID09PSAnZ3JhcGgnKSB7XG4gICAgICAgICAgICBvYmpbcHJvcE5hbWVdID0gbmV3RGF0YTtcbiAgICAgICAgfVxuICAgIH1cbn1cblxuZnVuY3Rpb24gZ2V0VXVpZHNPZlByb3BWYWx1ZSh2YWw6IGFueSk6IGFueVtdIHtcbiAgICBjb25zdCB1dWlkczogYW55W10gPSBbXTtcbiAgICBpZiAoQXJyYXkuaXNBcnJheSh2YWwpKSB7XG4gICAgICAgIGZvciAoY29uc3QgZGF0YSBvZiB2YWwpIHtcbiAgICAgICAgICAgIGlmIChkYXRhIGluc3RhbmNlb2YgQXNzZXQgJiYgZGF0YS5fdXVpZCkge1xuICAgICAgICAgICAgICAgIHV1aWRzLnB1c2goZGF0YS5fdXVpZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHZhbCBpbnN0YW5jZW9mIEFzc2V0ICYmIHZhbC5fdXVpZCkge1xuICAgICAgICB1dWlkcy5wdXNoKHZhbC5fdXVpZCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHV1aWRzO1xufVxuXG5jbGFzcyBBc3NldFdhdGNoZXIge1xuICAgIHB1YmxpYyBvd25lcjogYW55ID0gbnVsbDtcbiAgICBwdWJsaWMgd2F0Y2hpbmdJbmZvczogeyBbaW5kZXg6IHN0cmluZ106IGFueSB9ID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAgIGNvbnN0cnVjdG9yKG93bmVyOiBhbnkpIHtcbiAgICAgICAgdGhpcy5vd25lciA9IG93bmVyO1xuICAgIH1cblxuICAgIHB1YmxpYyBzdGFydCgpIHtcbiAgICAgICAgY29uc3Qgb3duZXIgPSB0aGlzLm93bmVyO1xuICAgICAgICBjb25zdCBjdG9yID0gb3duZXIuY29uc3RydWN0b3I7XG4gICAgICAgIGNvbnN0IGFzc2V0UHJvcHNEYXRhID0gQ0NDbGFzcy5BdHRyLmdldENsYXNzQXR0cnMoY3RvcilbQVNTRVRfUFJPUFNfS0VZXTtcblxuICAgICAgICBmb3IgKGNvbnN0IHByb3BQYXRoIG9mIGFzc2V0UHJvcHNEYXRhLmFzc2V0UHJvcHMpIHtcbiAgICAgICAgICAgIGNvbnN0IHByb3BOYW1lID0gcHJvcFBhdGhbMF07XG5cbiAgICAgICAgICAgIGZvcmNlU2V0dGVyTm90aWZ5KGN0b3IsIHByb3BOYW1lKTtcblxuICAgICAgICAgICAgY29uc3QgdmFsID0gb3duZXJbcHJvcE5hbWVdO1xuICAgICAgICAgICAgY29uc3QgdXVpZHMgPSBnZXRVdWlkc09mUHJvcFZhbHVlKHZhbCk7XG4gICAgICAgICAgICB0aGlzLnJlZ2lzdGVyTGlzdGVuZXIodXVpZHMsIG93bmVyLCBwcm9wTmFtZSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgc3RvcCgpIHtcbiAgICAgICAgZm9yIChjb25zdCBuYW1lIGluIHRoaXMud2F0Y2hpbmdJbmZvcykge1xuICAgICAgICAgICAgaWYgKCEobmFtZSBpbiB0aGlzLndhdGNoaW5nSW5mb3MpKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBpbmZvID0gdGhpcy53YXRjaGluZ0luZm9zW25hbWVdO1xuICAgICAgICAgICAgaWYgKGluZm8pIHtcbiAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IHV1aWQgb2YgaW5mby51dWlkcykge1xuICAgICAgICAgICAgICAgICAgICBhc3NldExpc3RlbmVyLm9mZih1dWlkLCBpbmZvLmNhbGxiYWNrKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy53YXRjaGluZ0luZm9zID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgY2hhbmdlV2F0Y2hBc3NldChwcm9wTmFtZTogc3RyaW5nLCBuZXdVdWlkczogW10pIHtcbiAgICAgICAgLy8gdW5SZWdpc3RlciBvbGRcbiAgICAgICAgdGhpcy51blJlZ2lzdGVyTGlzdGVuZXIocHJvcE5hbWUpO1xuXG4gICAgICAgIC8vIHJlZ2lzdGVyIG5ld1xuICAgICAgICBpZiAobmV3VXVpZHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgdGhpcy5yZWdpc3Rlckxpc3RlbmVyKG5ld1V1aWRzLCB0aGlzLm93bmVyLCBwcm9wTmFtZSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIHJlZ2lzdGVyTGlzdGVuZXIodXVpZHM6IGFueVtdLCBvd25lcjogYW55LCBwcm9wTmFtZTogc3RyaW5nKSB7XG4gICAgICAgIHRoaXMudW5SZWdpc3Rlckxpc3RlbmVyKHByb3BOYW1lKTtcblxuICAgICAgICBjb25zdCBvbkRpcnR5ID0gaW52b2tlQXNzZXRTZXR0ZXIuYmluZChudWxsLCBuZXcgV2Vha1JlZihvd25lciksIHByb3BOYW1lKTtcbiAgICAgICAgZm9yIChjb25zdCB1dWlkIG9mIHV1aWRzKSB7XG4gICAgICAgICAgICBhc3NldExpc3RlbmVyLm9uKHV1aWQsIG9uRGlydHkpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy53YXRjaGluZ0luZm9zW3Byb3BOYW1lXSA9IHtcbiAgICAgICAgICAgIHV1aWRzLFxuICAgICAgICAgICAgY2FsbGJhY2s6IG9uRGlydHksXG4gICAgICAgIH07XG4gICAgfVxuXG4gICAgcHJpdmF0ZSB1blJlZ2lzdGVyTGlzdGVuZXIocHJvcE5hbWU6IHN0cmluZykge1xuICAgICAgICBjb25zdCBpbmZvID0gdGhpcy53YXRjaGluZ0luZm9zW3Byb3BOYW1lXTtcblxuICAgICAgICBpZiAoaW5mbykge1xuICAgICAgICAgICAgZm9yIChjb25zdCB1dWlkIG9mIGluZm8udXVpZHMpIHtcbiAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgYXNzZXRMaXN0ZW5lci5vZmYodXVpZCwgaW5mby5jYWxsYmFjayk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHRoaXMud2F0Y2hpbmdJbmZvc1twcm9wTmFtZV0gPSB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICB9XG59XG5cbi8qKlxuICog6YCS5b2S6YGN5Y6G5LiA5LiqY2NDbGFzc++8jOaJvuWHuuaJgOacieWPr+e8lui+keeahGNjLkFzc2V05bGe5oCn6Lev5b6EXG4gKiBAcGFyYW0gY3RvciBjY0NsYXNz55qE5p6E6YCg5Ye95pWwXG4gKiBAcGFyYW0gcHJvcFBhdGgg5bGe5oCn6Lev5b6E5pWw57uEXG4gKiBAcGFyYW0gcGFyZW50VHlwZXMg5bey57uP6YGN5Y6G6L+H55qE57G75Z6L77yM6Ziy5q2i5b6q546v5byV55SoXG4gKi9cbmZ1bmN0aW9uIHBhcnNlQXNzZXRQcm9wcyhjdG9yOiBhbnksIHByb3BQYXRoOiBzdHJpbmdbXSwgcGFyZW50VHlwZXM6IHN0cmluZ1tdKTogc3RyaW5nW11bXSB8IG51bGwge1xuICAgIGxldCBhc3NldFByb3BzOiBzdHJpbmdbXVtdIHwgbnVsbCA9IG51bGw7XG4gICAgLy8gY29uc3QgY3RvciA9IG9iai5jb25zdHJ1Y3RvcjtcbiAgICAvLyDpmLLmraLlvqrnjq/lvJXnlKhcbiAgICBjb25zdCB0eXBlID0ganMuZ2V0Q2xhc3NOYW1lKGN0b3IpO1xuICAgIGlmIChwYXJlbnRUeXBlcy5pbmNsdWRlcyh0eXBlKSkge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICAvLyBUT0RP77ya55uu5YmN5pWw57uE55qE5YWD57Sg5aaC5p6c5piv5LiA5Liq6Ieq5a6a5LmJ55qEY2NDbGFzc++8jOatpOWkhOS8muS4uuepulxuICAgIGlmICghY3Rvci5fX3Byb3BzX18pIHtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgYXR0cnMgPSBDQ0NsYXNzLkF0dHIuZ2V0Q2xhc3NBdHRycyhjdG9yKTtcbiAgICBwYXJlbnRUeXBlcyA9IHBhcmVudFR5cGVzLmNvbmNhdCh0eXBlKTtcbiAgICBmb3IgKGxldCBpID0gMCwgcHJvcHMgPSBjdG9yLl9fcHJvcHNfXzsgaSA8IHByb3BzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHByb3BOYW1lID0gcHJvcHNbaV07XG4gICAgICAgIGNvbnN0IGF0dHJLZXkgPSBwcm9wTmFtZSArIERFTElNRVRFUjtcblxuICAgICAgICAvLyDpnIDopoHnrZvpgInlh7rmmK/lvJXmk47lhoXlj6/nvJbovpHnmoTlsZ7mgKdcbiAgICAgICAgaWYgKFxuICAgICAgICAgICAgKGF0dHJzW2F0dHJLZXkgKyAnaGFzU2V0dGVyJ10gJiYgYXR0cnNbYXR0cktleSArICdoYXNHZXR0ZXInXSkgfHxcbiAgICAgICAgICAgIC8vIGFuaW1hdGlvbiBncmFwaCDpl67popjlhYjnu5Xov4dcbiAgICAgICAgICAgIChjdG9yLm5hbWUgPT09ICdBbmltYXRpb25Db250cm9sbGVyJyAmJiBwcm9wTmFtZSA9PT0gJ2dyYXBoJylcbiAgICAgICAgKSB7XG4gICAgICAgICAgICBjb25zdCBwcm9wQ3RvciA9IGF0dHJzW2F0dHJLZXkgKyAnY3RvciddO1xuICAgICAgICAgICAgY29uc3QgaXNBc3NldFR5cGUgPSAvKnByb3BWYWx1ZSBpbnN0YW5jZW9mIEFzc2V0IHx8ICovanMuaXNDaGlsZENsYXNzT2YocHJvcEN0b3IsIEFzc2V0KTtcblxuICAgICAgICAgICAgY29uc3QgZnVsbFBhdGggPSBwcm9wUGF0aC5jb25jYXQocHJvcE5hbWUpO1xuICAgICAgICAgICAgaWYgKGlzQXNzZXRUeXBlKSB7XG4gICAgICAgICAgICAgICAgaWYgKGFzc2V0UHJvcHMpIHtcbiAgICAgICAgICAgICAgICAgICAgYXNzZXRQcm9wcy5wdXNoKGZ1bGxQYXRoKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBhc3NldFByb3BzID0gW2Z1bGxQYXRoXTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2UgaWYgKENDQ2xhc3MuX2lzQ0NDbGFzcyhwcm9wQ3RvcikpIHtcbiAgICAgICAgICAgICAgICAvLyDpgJLlvZLlpITnkIbpnZ5hc3NldOeahGNjQ2xhc3NcblxuICAgICAgICAgICAgICAgIGNvbnN0IHByb3BzID0gcGFyc2VBc3NldFByb3BzKHByb3BDdG9yLCBmdWxsUGF0aCwgcGFyZW50VHlwZXMpO1xuICAgICAgICAgICAgICAgIGlmIChwcm9wcykge1xuICAgICAgICAgICAgICAgICAgICBpZiAoYXNzZXRQcm9wcykge1xuICAgICAgICAgICAgICAgICAgICAgICAgYXNzZXRQcm9wcyA9IGFzc2V0UHJvcHMuY29uY2F0KHByb3BzKTtcbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGFzc2V0UHJvcHMgPSBwcm9wcztcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBhc3NldFByb3BzO1xufVxuXG5pbnRlcmZhY2UgSUFzc2V0UHJvcHNEYXRhIHtcbiAgICBhc3NldFByb3BzPzogc3RyaW5nW11bXTsgLy8g5b2T5YmNT2JqZWN05Lit55qE6LWE5rqQXG4gICAgbmVzdGVkQXNzZXRQcm9wcz86IHN0cmluZ1tdW107IC8vIOW1jOWll+WcqOWxnuaAp+S4reeahOi1hOa6kFxufVxuXG5mdW5jdGlvbiBnZXRBc3NldFByb3BzRGF0YShvYmo6IGFueSkge1xuICAgIGxldCBhc3NldFByb3BzRGF0YTogSUFzc2V0UHJvcHNEYXRhID0gQ0NDbGFzcy5BdHRyLmdldENsYXNzQXR0cnMob2JqLmNvbnN0cnVjdG9yKVtBU1NFVF9QUk9QU19LRVldO1xuICAgIGlmIChhc3NldFByb3BzRGF0YSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0UHJvcHMgPSBwYXJzZUFzc2V0UHJvcHMob2JqLmNvbnN0cnVjdG9yLCBbXSwgW10pO1xuICAgICAgICBhc3NldFByb3BzRGF0YSA9IHt9O1xuICAgICAgICBpZiAoYXNzZXRQcm9wcykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBwcm9wUGF0aCBvZiBhc3NldFByb3BzKSB7XG4gICAgICAgICAgICAgICAgaWYgKHByb3BQYXRoLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGFzc2V0UHJvcHNEYXRhLm5lc3RlZEFzc2V0UHJvcHMpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGFzc2V0UHJvcHNEYXRhLm5lc3RlZEFzc2V0UHJvcHMucHVzaChwcm9wUGF0aCk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBhc3NldFByb3BzRGF0YS5uZXN0ZWRBc3NldFByb3BzID0gW3Byb3BQYXRoXTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAocHJvcFBhdGgubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChhc3NldFByb3BzRGF0YS5hc3NldFByb3BzKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBhc3NldFByb3BzRGF0YS5hc3NldFByb3BzLnB1c2gocHJvcFBhdGgpO1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgYXNzZXRQcm9wc0RhdGEuYXNzZXRQcm9wcyA9IFtwcm9wUGF0aF07XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBDQ0NsYXNzLkF0dHIuc2V0Q2xhc3NBdHRyKG9iai5jb25zdHJ1Y3RvciwgQVNTRVRfUFJPUFMsIEFTU0VUX1BST1BTLCBhc3NldFByb3BzRGF0YSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGFzc2V0UHJvcHNEYXRhO1xufVxuXG4vKipcbiAqIOagueaNruS4gOS4qnBhdGjmlbDnu4TvvIzojrflvpfkuIDkuKrlsZ7mgKfnmoTlgLxcbiAqIEBwYXJhbSBvYmog5a+56LGhXG4gKiBAcGFyYW0gcHJvcFBhdGgg6Lev5b6E5pWw57uEXG4gKi9cbmZ1bmN0aW9uIGdldFByb3BPYmoob2JqOiBhbnksIHByb3BQYXRoOiBzdHJpbmdbXSkge1xuICAgIGxldCBwcm9wT2JqID0gb2JqO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJvcFBhdGgubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcGF0aCA9IHByb3BQYXRoW2ldO1xuICAgICAgICBpZiAocHJvcE9iaikge1xuICAgICAgICAgICAgcHJvcE9iaiA9IHByb3BPYmpbcGF0aF07XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIXByb3BPYmopIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHByb3BPYmo7XG59XG5cbi8qKlxuICog6YGN5Y6G56ys5LqM57qn55qEQ0NBc3NldFxuICogQHBhcmFtIG9iaiDlr7nosaFcbiAqIEBwYXJhbSBjYWxsYmFjayDlm57osINcbiAqL1xuZnVuY3Rpb24gd2Fsa05lc3RlZEFzc2V0UHJvcChvYmo6IGFueSwgY2FsbGJhY2s6IEZ1bmN0aW9uKSB7XG4gICAgY29uc3QgYXNzZXRQcm9wc0RhdGEgPSBnZXRBc3NldFByb3BzRGF0YShvYmopO1xuICAgIGlmIChhc3NldFByb3BzRGF0YSAmJiBhc3NldFByb3BzRGF0YS5uZXN0ZWRBc3NldFByb3BzKSB7XG4gICAgICAgIGZvciAoY29uc3QgcHJvcFBhdGggb2YgYXNzZXRQcm9wc0RhdGEubmVzdGVkQXNzZXRQcm9wcykge1xuICAgICAgICAgICAgY29uc3QgcGF0aEtleXMgPSBwcm9wUGF0aC5jb25jYXQoKTtcbiAgICAgICAgICAgIGNvbnN0IHByb3BOYW1lID0gcGF0aEtleXMucG9wKCk7XG4gICAgICAgICAgICBsZXQgb3duZXIgPSBvYmo7XG4gICAgICAgICAgICBpZiAocGF0aEtleXMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgIG93bmVyID0gZ2V0UHJvcE9iaihvd25lciwgcGF0aEtleXMpO1xuICAgICAgICAgICAgICAgIGlmIChvd25lcikge1xuICAgICAgICAgICAgICAgICAgICBjYWxsYmFjayhvd25lcik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxufVxuXG4vKipcbiAqIOabtOaWsOaJgOacieW8leeUqOivpei1hOa6kOeahOi1hOa6kFxuICogQHBhcmFtIHV1aWQgXG4gKiBAcGFyYW0gYXNzZXQgXG4gKiBAcGFyYW0gcHJvY2Vzc2VkQXNzZXRzIOS/neWtmOWkhOeQhui/h+eahOi1hOa6kO+8jOmYsuatouW+queOr+W8leeUqFxuICovXG5mdW5jdGlvbiB1cGRhdGVBc3NldCh1dWlkOiBzdHJpbmcsIGFzc2V0OiBBc3NldCB8IG51bGwsIHByb2Nlc3NlZEFzc2V0czogQXNzZXRbXSA9IFtdKSB7XG4gICAgaWYgKGFzc2V0TWFuYWdlci5yZWZlcmVuY2VzIS5oYXModXVpZCkpIHtcbiAgICAgICAgY29uc3QgcmVmZXJlbmNlcyA9IGFzc2V0TWFuYWdlci5yZWZlcmVuY2VzIS5nZXQodXVpZCkhO1xuICAgICAgICBmb3IgKGxldCBpID0gMCwgbCA9IHJlZmVyZW5jZXMubGVuZ3RoOyBpIDwgbDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCByZWZlcmVuY2UgPSByZWZlcmVuY2VzW2ldO1xuICAgICAgICAgICAgY29uc3Qgb3duZXJfYXNzZXQgPSByZWZlcmVuY2VbMF0uZGVyZWYoKTtcbiAgICAgICAgICAgIGNvbnN0IG93bmVyID0gcmVmZXJlbmNlWzFdLmRlcmVmKCk7XG4gICAgICAgICAgICBjb25zdCBwcm9wID0gcmVmZXJlbmNlWzJdO1xuICAgICAgICAgICAgaWYgKCFvd25lciB8fCAhb3duZXJfYXNzZXQpIHsgY29udGludWU7IH1cbiAgICAgICAgICAgIGlmIChwcm9jZXNzZWRBc3NldHMuaW5jbHVkZXMob3duZXJfYXNzZXQpKSB7IGNvbnRpbnVlOyB9XG4gICAgICAgICAgICBpZiAoIWlzVmFsaWQob3duZXJfYXNzZXQsIHRydWUpKSB7IGNvbnRpbnVlOyB9XG4gICAgICAgICAgICBpZiAob3duZXJfYXNzZXQgaW5zdGFuY2VvZiBNYXRlcmlhbCAmJiAoYXNzZXQgaW5zdGFuY2VvZiBUZXh0dXJlMkQgfHwgYXNzZXQgaW5zdGFuY2VvZiBUZXh0dXJlQ3ViZSkpIHtcbiAgICAgICAgICAgICAgICBvd25lcl9hc3NldC5zZXRQcm9wZXJ0eShwcm9wLCBhc3NldCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIG93bmVyW3Byb3BdID0gYXNzZXQ7XG4gICAgICAgICAgICAgICAgb3duZXJfYXNzZXQub25Mb2FkZWQgJiYgb3duZXJfYXNzZXQub25Mb2FkZWQoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGFzc2V0TGlzdGVuZXIuZW1pdChvd25lcl9hc3NldC5fdXVpZCwgb3duZXJfYXNzZXQsIGFzc2V0Py51dWlkKTtcbiAgICAgICAgICAgIHByb2Nlc3NlZEFzc2V0cy5wdXNoKG93bmVyX2Fzc2V0KTtcbiAgICAgICAgICAgIC8vIOW8leeUqOeahOi1hOa6kOS/ruaUueS6hu+8jOmcgOimgemAkuW9kuiwg+eUqFxuICAgICAgICAgICAgdXBkYXRlQXNzZXQob3duZXJfYXNzZXQuX3V1aWQsIG93bmVyX2Fzc2V0LCBwcm9jZXNzZWRBc3NldHMpO1xuICAgICAgICB9XG4gICAgfVxufVxuXG5jbGFzcyBBc3NldFVwZGF0ZXIge1xuXG4gICAgbG9ja051bSA9IDA7XG4gICAgdGltZXI6IGFueSA9IG51bGw7XG5cbiAgICBsb2NrKCkge1xuICAgICAgICB0aGlzLmxvY2tOdW0rKztcbiAgICAgICAgY2xlYXJUaW1lb3V0KHRoaXMudGltZXIpO1xuICAgIH1cbiAgICB1bmxvY2soKSB7XG4gICAgICAgIHRoaXMubG9ja051bS0tO1xuICAgICAgICBpZiAodGhpcy5sb2NrTnVtID09PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy51cGRhdGUoKTtcbiAgICAgICAgICAgIH0sIDQwMCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIHVwZGF0ZSgpIHtcbiAgICAgICAgdGhpcy5xdWV1ZS5mb3JFYWNoKChhc3NldCwgdXVpZCkgPT4ge1xuICAgICAgICAgICAgLy8gY29uc29sZS5sb2coYOabtOaWsOi1hOa6kCAke3V1aWR9YCk7XG4gICAgICAgICAgICBpZiAoYXNzZXQpIHtcbiAgICAgICAgICAgICAgICBhc3NldExpc3RlbmVyLmVtaXQodXVpZCwgYXNzZXQpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBhc3NldExpc3RlbmVyLmVtaXQodXVpZCwgbnVsbCk7XG4gICAgICAgICAgICAgICAgYXNzZXRMaXN0ZW5lci5vZmYodXVpZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB1cGRhdGVBc3NldCh1dWlkLCBhc3NldCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnF1ZXVlLmNsZWFyKCk7XG4gICAgfVxuXG4gICAgcXVldWU6IE1hcDxzdHJpbmcsIEFzc2V0IHwgbnVsbD4gPSBuZXcgTWFwKCk7XG5cbiAgICBhZGQodXVpZDogc3RyaW5nLCBhc3NldDogQXNzZXQgfCBudWxsKSB7XG4gICAgICAgIHRoaXMucXVldWUuc2V0KHV1aWQsIGFzc2V0KTtcbiAgICB9XG4gICAgcmVtb3ZlKHV1aWQ6IHN0cmluZykge1xuICAgICAgICB0aGlzLnF1ZXVlLmRlbGV0ZSh1dWlkKTtcbiAgICB9XG5cbn1cblxuY2xhc3MgQXNzZXRXYXRjaGVyTWFuYWdlciB7XG4gICAgdXBkYXRlcjogQXNzZXRVcGRhdGVyID0gbmV3IEFzc2V0VXBkYXRlcigpO1xuXG4gICAgcHVibGljIGluaXRIYW5kbGUob2JqOiBhbnkpIHtcbiAgICAgICAgY29uc3QgYXNzZXRQcm9wc0RhdGEgPSBnZXRBc3NldFByb3BzRGF0YShvYmopO1xuXG4gICAgICAgIG9iai5fd2F0Y2hlckhhbmRsZSA9IGFzc2V0UHJvcHNEYXRhICYmIGFzc2V0UHJvcHNEYXRhLmFzc2V0UHJvcHMgPyBuZXcgQXNzZXRXYXRjaGVyKG9iaikgOiB1bmRlZmluZWQ7XG5cbiAgICAgICAgd2Fsa05lc3RlZEFzc2V0UHJvcChvYmosIChvd25lcjogYW55KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmluaXRIYW5kbGUob3duZXIpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgc3RhcnRXYXRjaChvYmo6IGFueSkge1xuICAgICAgICBpZiAoIW9iai5fd2F0Y2hlckhhbmRsZSkge1xuICAgICAgICAgICAgdGhpcy5pbml0SGFuZGxlKG9iaik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAob2JqLl93YXRjaGVySGFuZGxlKSB7XG4gICAgICAgICAgICBvYmouX3dhdGNoZXJIYW5kbGUuc3RhcnQoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHdhbGtOZXN0ZWRBc3NldFByb3Aob2JqLCAob3duZXI6IGFueSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5zdGFydFdhdGNoKG93bmVyKTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgcHVibGljIHN0b3BXYXRjaChvYmo6IGFueSkge1xuICAgICAgICBpZiAob2JqLl93YXRjaGVySGFuZGxlKSB7XG4gICAgICAgICAgICBvYmouX3dhdGNoZXJIYW5kbGUuc3RvcCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgd2Fsa05lc3RlZEFzc2V0UHJvcChvYmosIChvd25lcjogYW55KSA9PiB7XG4gICAgICAgICAgICB0aGlzLnN0b3BXYXRjaChvd25lcik7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBwcm90ZWN0ZWQgaXNUZXh0dXJlQ3ViZVN1YkltYWdlQXNzZXQodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiB1dWlkLmVuZHNXaXRoKCdANzRhZmQnKVxuICAgICAgICAgICAgfHwgdXVpZC5lbmRzV2l0aCgnQDhmZDM0JylcbiAgICAgICAgICAgIHx8IHV1aWQuZW5kc1dpdGgoJ0BiYjk3ZicpXG4gICAgICAgICAgICB8fCB1dWlkLmVuZHNXaXRoKCdAN2QzOGYnKVxuICAgICAgICAgICAgfHwgdXVpZC5lbmRzV2l0aCgnQGU5YTZkJylcbiAgICAgICAgICAgIHx8IHV1aWQuZW5kc1dpdGgoJ0A0MGMxMCcpO1xuICAgIH1cbiAgICBwdWJsaWMgYXN5bmMgb25Bc3NldENoYW5nZWQodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IGluZm8gPSBhd2FpdCBScGMuZ2V0SW5zdGFuY2UoKS5yZXF1ZXN0KCdhc3NldE1hbmFnZXInLCAncXVlcnlBc3NldEluZm8nLCBbdXVpZF0pO1xuICAgICAgICBpZiAoIWluZm8pIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWmguaenOaYryB0ZXh0dXJl77yM5YiZIHJlbGVhc2Ug5o6J5omA5L6d6LWW55qEIEltYWdlQXNzZXRcbiAgICAgICAgLy8gVE9ETzog55uu5YmN6L+Z5piv5LiqIEhhY2sg5pa55byP77yMIOWcqOatpGlzc3Vl6K6o6K6677yaaHR0cHM6Ly9naXRodWIuY29tL2NvY29zLWNyZWF0b3IvM2QtdGFza3MvaXNzdWVzLzQ1MDNcbiAgICAgICAgaWYgKHV1aWQuZW5kc1dpdGgoJ0A2YzQ4YScpKSB7XG4gICAgICAgICAgICBjb25zdCBlbmQgPSB1dWlkLmluZGV4T2YoJ0AnKTtcbiAgICAgICAgICAgIGNvbnN0IGltYWdlQXNzZXRVdWlkID0gdXVpZC5zdWJzdHJpbmcoMCwgZW5kKTtcbiAgICAgICAgICAgIHJlbW92ZUNhY2hlcyhpbWFnZUFzc2V0VXVpZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyDmuIXpmaR0ZXh0dXJlQ3ViZeS+nei1lueahGltYWdlQXNzZXTnvJPlrZjvvIzkuLTml7bop6PlhrPmlrnmoYjvvIznm7jlhbNpc3N1Ze+8mmh0dHBzOi8vZ2l0aHViLmNvbS9jb2Nvcy8zZC10YXNrcy9pc3N1ZXMvMTI1NjlcblxuICAgICAgICBpZiAoIWFzc2V0TGlzdGVuZXIuaGFzRXZlbnRMaXN0ZW5lcih1dWlkKSAmJiAhYXNzZXRNYW5hZ2VyLnJlZmVyZW5jZXMhLmhhcyh1dWlkKSAmJiAhdGhpcy5pc1RleHR1cmVDdWJlU3ViSW1hZ2VBc3NldCh1dWlkKSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3Qgb2xkQXNzZXQgPSBhc3NldE1hbmFnZXIuYXNzZXRzLmdldCh1dWlkKTtcbiAgICAgICAgcmVtb3ZlQ2FjaGVzKHV1aWQpO1xuXG4gICAgICAgIHRoaXMudXBkYXRlci5sb2NrKCk7XG4gICAgICAgIC8vIGNvbnNvbGUubG9nKGDlvIDlp4vliqDovb0gJHt1dWlkfSAke2luZm8/Lm5hbWV9YCk7XG4gICAgICAgIGFzc2V0TWFuYWdlci5sb2FkQW55KHV1aWQsIChlcnI6IGFueSwgYXNzZXQ6IGFueSkgPT4ge1xuICAgICAgICAgICAgLy8gY29uc29sZS5sb2coYOWKoOi9vee7k+adnyAke3V1aWR9ICR7aW5mbz8ubmFtZX1gKTtcbiAgICAgICAgICAgIGlmIChlcnIpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZXIudW5sb2NrKCk7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnIpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKG9sZEFzc2V0ICYmIGFzc2V0ICYmIG9sZEFzc2V0LmNvbnN0cnVjdG9yLm5hbWUgIT09IGFzc2V0LmNvbnN0cnVjdG9yLm5hbWUpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZXIuYWRkKHV1aWQsIG51bGwpO1xuICAgICAgICAgICAgICAgIC8vIGFzc2V0TGlzdGVuZXIuZW1pdCh1dWlkLCBudWxsKTtcbiAgICAgICAgICAgICAgICAvLyBhc3NldExpc3RlbmVyLm9mZih1dWlkKTtcbiAgICAgICAgICAgICAgICAvLyB0c2xpbnQ6ZGlzYWJsZS1uZXh0LWxpbmU6IG1heC1saW5lLWxlbmd0aFxuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybignVGhlIGFzc2V0IHR5cGUgaGFzIGJlZW4gbW9kaWZpZWQsIGFuZCBlbXB0aWVkIHRoZSBvcmlnaW5hbCByZWZlcmVuY2UgaW4gdGhlIHNjZW5lLicpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZXIuYWRkKHV1aWQsIGFzc2V0KTtcbiAgICAgICAgICAgICAgICAvLyBhc3NldExpc3RlbmVyLmVtaXQodXVpZCwgYXNzZXQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy51cGRhdGVyLnVubG9jaygpO1xuICAgICAgICAgICAgLy8gdXBkYXRlQXNzZXQodXVpZCwgYXNzZXQpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgb25Bc3NldERlbGV0ZWQodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IG9sZEFzc2V0ID0gYXNzZXRNYW5hZ2VyLmFzc2V0cy5nZXQodXVpZCk7XG4gICAgICAgIGlmIChvbGRBc3NldCkge1xuICAgICAgICAgICAgY29uc3QgcGxhY2VIb2xkZXIgPSBuZXcgKG9sZEFzc2V0LmNvbnN0cnVjdG9yIGFzIENvbnN0cnVjdG9yPEFzc2V0PikoKTtcbiAgICAgICAgICAgIHBsYWNlSG9sZGVyLmluaXREZWZhdWx0KHV1aWQpO1xuICAgICAgICAgICAgYXNzZXRMaXN0ZW5lci5lbWl0KHV1aWQsIHBsYWNlSG9sZGVyKTtcbiAgICAgICAgfVxuICAgICAgICByZW1vdmVDYWNoZXModXVpZCk7XG4gICAgfVxufVxuXG5jb25zdCBhc3NldFdhdGNoZXJNYW5hZ2VyID0gbmV3IEFzc2V0V2F0Y2hlck1hbmFnZXIoKTtcblxuZXhwb3J0IHsgYXNzZXRXYXRjaGVyTWFuYWdlciB9O1xuIl19