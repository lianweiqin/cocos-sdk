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
exports.PROMISE_STATE = void 0;
exports.url2path = url2path;
exports.getCurrentLocalTime = getCurrentLocalTime;
exports.getMemorySize = getMemorySize;
exports.url2uuid = url2uuid;
exports.libArr2Obj = libArr2Obj;
exports.getExtendsFromCCType = getExtendsFromCCType;
exports.tranAssetInfo = tranAssetInfo;
exports.decidePromiseState = decidePromiseState;
exports.removeFile = removeFile;
exports.serializeCompiledWithInstance = serializeCompiledWithInstance;
exports.getRawInstanceFromImportFile = getRawInstanceFromImportFile;
exports.serializeCompiled = serializeCompiled;
exports.ensureOutputData = ensureOutputData;
const index_1 = require("@cocos/asset-db/index");
const path_1 = require("path");
const fs_extra_1 = require("fs-extra");
const i18n_1 = __importDefault(require("../base/i18n"));
const utils_1 = __importDefault(require("../base/utils"));
const missing_class_reporter_1 = require("../engine/editor-extends/missing-reporter/missing-class-reporter");
function url2path(url) {
    if ((0, path_1.isAbsolute)(url)) {
        return url;
    }
    // 数据库地址转换
    if (url.startsWith('db://')) {
        return (0, index_1.queryPath)(url);
    }
    return utils_1.default.Path.resolveToRaw(url);
}
/**
* 将时间戳转为可阅读的时间信息
*/
function getCurrentLocalTime() {
    const time = new Date();
    return time.toLocaleDateString().replace(/\//g, '-') + ' ' + time.toTimeString().slice(0, 5).replace(/:/g, '-');
}
/**
 * 获取当前内存占用
 */
function getMemorySize() {
    const memory = process.memoryUsage();
    function format(bytes) {
        return (bytes / 1024 / 1024).toFixed(2) + 'MB';
    }
    return 'Process: heapTotal ' + format(memory.heapTotal) + ' heapUsed ' + format(memory.heapUsed) + ' rss ' + format(memory.rss);
}
/**
 * 将 url 转成 uuid
 * @param url
 */
function url2uuid(url) {
    const subAssetName = [];
    let uuid = url;
    let wUUID = '';
    while (!(wUUID = (0, index_1.queryUUID)(uuid)) && uuid !== 'db:/') {
        uuid = uuid.replace(/\/([^/]*)$/, (all, name) => {
            subAssetName.splice(0, 0, index_1.Utils.nameToId(name));
            return '';
        });
    }
    if (wUUID) {
        const asset = (0, index_1.queryAsset)(uuid);
        if (!asset || (asset.isDirectory() && subAssetName.length > 0)) {
            uuid = '';
        }
        else {
            uuid = asset.uuid;
            if (subAssetName.length > 0) {
                uuid += '@' + subAssetName.join('@');
            }
        }
    }
    else {
        uuid = '';
    }
    return uuid;
}
// 检查是否是扩展名的正则判断
const extnameRex = /^\./;
/**
 * 检查一个输入文件名是否是扩展名
 * @param extOrFile
 */
function isExtname(extOrFile) {
    return extOrFile === '' || extnameRex.test(extOrFile);
}
/**
 * assetDB 内 asset 资源自带的 library 是一个数组，需要转成对象
 * @param asset
 */
function libArr2Obj(asset) {
    const result = {};
    for (const extname of asset.meta.files) {
        if (isExtname(extname)) {
            result[extname] = asset.library + extname;
        }
        else {
            result[extname] = (0, path_1.resolve)(asset.library, extname);
        }
    }
    return result;
}
function getExtendsFromCCType(ccType) {
    if (!ccType || ccType === 'cc.Asset') {
        return [];
    }
    let superClass = cc.js.getSuper(cc.js.getClassByName(ccType));
    const extendClass = [];
    let superClassName = cc.js.getClassName(superClass);
    while (superClassName && (extendClass[extendClass.length - 1] !== 'cc.Asset')) {
        extendClass.push(superClassName);
        superClass = cc.js.getSuper(superClass);
        superClassName = cc.js.getClassName(superClass);
    }
    return extendClass;
}
// 整理出需要在删除资源后传播的主要信息
function tranAssetInfo(asset) {
    const info = {
        file: asset.source,
        uuid: asset.uuid,
        library: libArr2Obj(asset),
        importer: asset.meta.importer,
    };
    return info;
}
exports.PROMISE_STATE = {
    PENDING: 'pending',
    FULFILLED: 'fulfilled',
    REJECTED: 'rejected',
};
function decidePromiseState(promise) {
    const t = { name: 'test' };
    return Promise.race([promise, t])
        .then(v => {
        return (v === t) ? exports.PROMISE_STATE.PENDING : exports.PROMISE_STATE.FULFILLED;
    })
        .catch(() => exports.PROMISE_STATE.REJECTED);
}
/**
 * 删除文件
 * @param file
 */
async function removeFile(file) {
    if (!(0, fs_extra_1.existsSync)(file)) {
        return true;
    }
    try {
        await utils_1.default.File.trashItem(file);
    }
    catch (error) {
        console.error(error);
        throw new Error(`asset db removeFile ${file} fail!`);
    }
    // 这个 try 是容错，目的是吐掉报错，报错的原因是重复操作了，db 在刷新的时候也会处理主文件配套的 meta 文件
    try {
        const metaFile = file + '.meta';
        if ((0, fs_extra_1.existsSync)(metaFile)) {
            await utils_1.default.File.trashItem(metaFile);
        }
    }
    catch (error) {
        // do nothing
    }
    return true;
}
// 默认的序列化选项
const defaultSerializeOptions = {
    compressUuid: true, // 是否是作为正式打包导出的序列化操作
    stringify: false, // 序列化出来的以 json 字符串形式还是 json 对象显示，这个要写死统一，否则对 json 做处理的时候都需要做类型判断
    dontStripDefault: false,
    useCCON: false,
    keepNodeUuid: false, // 序列化后是否保留节点组件的 uuid 数据
};
function serializeCompiledWithInstance(instance, options) {
    if (!instance) {
        return null;
    }
    // 重新反序列化并保存
    return serializeCompiled(instance, Object.assign(defaultSerializeOptions, {
        compressUuid: !options.debug,
        debug: options.debug,
        useCCON: options.useCCONB,
        noNativeDep: !instance._native, // 表明该资源是否存在原生依赖，这个字段在运行时会影响 preload 相关接口的表现
    }));
}
async function getRawInstanceFromImportFile(path, assetInfo) {
    const data = path.endsWith('.json') ? await (0, fs_extra_1.readJSON)(path) : await transformCCON(path);
    const result = {
        asset: null,
        detail: null,
    };
    const { deserialize } = await Promise.resolve().then(() => __importStar(require('cc')));
    const deserializeDetails = new deserialize.Details();
    // detail 里面的数组分别一一对应，并且指向 asset 依赖资源的对象，不可随意更改 / 排序
    deserializeDetails.reset();
    missing_class_reporter_1.MissingClass.hasMissingClass = false;
    const deserializedAsset = deserialize(data, deserializeDetails, {
        createAssetRefs: true,
        ignoreEditorOnly: true,
        classFinder: missing_class_reporter_1.MissingClass.classFinder,
    });
    if (!deserializedAsset) {
        console.error(i18n_1.default.t('builder.error.deserialize_failed', {
            url: `{asset(${assetInfo.url})}`,
        }));
        return result;
    }
    // reportMissingClass 会根据 _uuid 来做判断，需要在调用 reportMissingClass 之前赋值
    deserializedAsset._uuid = assetInfo.uuid;
    // if (MissingClass.hasMissingClass && !this.hasMissingClassUuids.has(asset.uuid)) {
    //     MissingClass.reportMissingClass(deserializedAsset);
    //     this.hasMissingClassUuids.add(asset.uuid);
    // }
    // 清空缓存，防止内存泄漏
    missing_class_reporter_1.MissingClass.reset();
    // 预览时只需找出依赖的资源，无需缓存 asset
    // 检查以及查找对应资源，并返回给对应 asset 数据
    // const missingAssets: string[] = [];
    // 根据这个方法分配假的资源对象, 确保序列化时资源能被重新序列化成 uuid
    // const test = this;
    // let missingAssetReporter: any = null;
    // deserializeDetails.assignAssetsBy(function(uuid: string, options: { owner: object; prop: string; type: Function }) {
    // const asset = test.getAsset(uuid);
    // if (asset) {
    //     return EditorExtends.serialize.asAsset(uuid);
    // } else {
    //     // if (!missingAssets.includes(uuid)) {
    //     //     missingAssets.push(uuid);
    //     // test.hasMissingAssetsUuids.add(uuid);
    //     if (options && options.owner) {
    //         missingAssetReporter = missingAssetReporter || new EditorExtends.MissingReporter.object(deserializedAsset);
    //         missingAssetReporter.outputLevel = 'warn';
    //         missingAssetReporter.stashByOwner(options.owner, options.prop, EditorExtends.serialize.asAsset(uuid, options.type));
    //     }
    //     // }
    //     // remove deleted asset reference
    //     return null;
    // }
    // });
    // if (missingAssetReporter) {
    //     missingAssetReporter.reportByOwner();
    // }
    // if (missingAssets.length > 0) {
    //     console.warn(
    //         i18n.t('builder.error.required_asset_missing', {
    //             url: `{asset(${asset.url})}`,
    //             uuid: missingAssets.join('\n '),
    //         }),
    //     );
    // }
    // https://github.com/cocos-creator/3d-tasks/issues/6042 处理 prefab 与 scene 名称同步问题
    // if (['cc.SceneAsset', 'cc.Prefab'].includes(Manager.assetManager.queryAssetProperty(asset, 'type'))) {
    //     deserializedAsset.name = basename(asset.source, extname(asset.source));
    // }
    result.asset = deserializedAsset;
    result.detail = deserializeDetails;
    // this.depend[asset.uuid] = [...new Set(deserializeDetails.uuidList)] as string[];
}
async function transformCCON(path) {
    const buffer = await (0, fs_extra_1.readFile)(path);
    const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const { decodeCCONBinary } = await Promise.resolve().then(() => __importStar(require('cc/editor/serialization')));
    return decodeCCONBinary(bytes);
}
async function serializeCompiled(asset, options) {
    const outputData = ensureOutputData(asset);
    const result = await getRawInstanceFromImportFile(outputData.import.path, {
        uuid: asset.uuid,
        url: asset.url,
    });
    if (!result?.asset) {
        return null;
    }
    return serializeCompiledWithInstance(result.asset, options);
}
function ensureOutputData(asset) {
    // 3.8.3 以上版本，资源导入后的数据将会记录在 outputData 字段内部
    let outputData = asset.getData('output');
    if (outputData) {
        return outputData;
    }
    outputData = {
        import: {
            type: 'json',
            path: asset.library + '.json',
        },
    };
    let importPath;
    // 生成默认的 debug 版本导出数据
    const nativePath = {};
    asset.meta.files.forEach((extName) => {
        if (['.json', '.cconb'].includes(extName)) {
            outputData.import.path = asset.library + extName;
            if (extName === '.cconb') {
                outputData.import.type = 'buffer';
            }
            return;
        }
        // 旧规则，__ 开头的资源不在运行时使用
        if (extName.startsWith('.___')) {
            return;
        }
        nativePath[extName] = asset.library + extName;
    });
    if (Object.keys(nativePath).length) {
        outputData.native = nativePath;
    }
    asset.setData('output', outputData);
    return outputData;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXRpbHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvdXRpbHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFZYiw0QkFVQztBQUtELGtEQUdDO0FBSUQsc0NBTUM7QUFNRCw0QkF3QkM7QUFpQkQsZ0NBVUM7QUFFRCxvREFnQkM7QUFHRCxzQ0FRQztBQVFELGdEQU9DO0FBTUQsZ0NBc0JDO0FBWUQsc0VBaUJDO0FBRUQsb0VBZ0ZDO0FBU0QsOENBVUM7QUFFRCw0Q0FvQ0M7QUEvVUQsaURBQWdJO0FBQ2hJLCtCQUEyRDtBQUMzRCx1Q0FBd0U7QUFHeEUsd0RBQWdDO0FBQ2hDLDBEQUFrQztBQUVsQyw2R0FBZ0c7QUFFaEcsU0FBZ0IsUUFBUSxDQUFDLEdBQVc7SUFDaEMsSUFBSSxJQUFBLGlCQUFVLEVBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQztRQUNsQixPQUFPLEdBQUcsQ0FBQztJQUNmLENBQUM7SUFDRCxVQUFVO0lBQ1YsSUFBSSxHQUFHLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7UUFDMUIsT0FBTyxJQUFBLGlCQUFTLEVBQUMsR0FBRyxDQUFDLENBQUM7SUFDMUIsQ0FBQztJQUVELE9BQU8sZUFBSyxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDeEMsQ0FBQztBQUVEOztFQUVFO0FBQ0YsU0FBZ0IsbUJBQW1CO0lBQy9CLE1BQU0sSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLENBQUM7SUFDeEIsT0FBTyxJQUFJLENBQUMsa0JBQWtCLEVBQUUsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxHQUFHLEdBQUcsR0FBRyxJQUFJLENBQUMsWUFBWSxFQUFFLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQyxPQUFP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QUMsR0FBRyxLQUFLLENBQUMsT0FBTyxHQUFHLE9BQU8sQ0FBQztJQUNsRCxDQUFDLENBQUMsQ0FBQztJQUVILElBQUksTUFBTSxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQztRQUNqQyxVQUFVLENBQUMsTUFBTSxHQUFHLFVBQVUsQ0FBQztJQUNuQyxDQUFDO0lBQ0QsS0FBSyxDQUFDLE9BQU8sQ0FBQyxRQUFRLEVBQUUsVUFBVSxDQUFDLENBQUM7SUFDcEMsT0FBTyxVQUFVLENBQUM7QUFDdEIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IHsgQXNzZXQsIFZpcnR1YWxBc3NldCwgcXVlcnlVVUlELCBVdGlscyBhcyBkYlV0aWxzLCBxdWVyeUFzc2V0IGFzIGRiUXVlcnlBc3NldCwgcXVlcnlQYXRoIH0gZnJvbSAnQGNvY29zL2Fzc2V0LWRiL2luZGV4JztcbmltcG9ydCB7IGlzQWJzb2x1dGUsIGpvaW4sIHJlbGF0aXZlLCByZXNvbHZlIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBleGlzdHNTeW5jLCBtb3ZlLCByZWFkRmlsZSwgcmVhZEpTT04sIHJlbW92ZSB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB0eXBlIHsgQXNzZXQgYXMgQ0NBc3NldCwgRGV0YWlscyB9IGZyb20gJ2NjJztcbmltcG9ydCB0eXBlIHsgQ0NPTiB9IGZyb20gJ2NjL2VkaXRvci9zZXJpYWxpemF0aW9uJztcbmltcG9ydCBpMThuIGZyb20gJy4uL2Jhc2UvaTE4bic7XG5pbXBvcnQgVXRpbHMgZnJvbSAnLi4vYmFzZS91dGlscyc7XG5pbXBvcnQgeyBJQXNzZXQsIElFeHBvcnREYXRhLCBJU2VyaWFsaXplZE9wdGlvbnMsIFNlcmlhbGl6ZWRBc3NldCB9IGZyb20gJy4vQHR5cGVzL3ByaXZhdGUnO1xuaW1wb3J0IHsgTWlzc2luZ0NsYXNzIH0gZnJvbSAnLi4vZW5naW5lL2VkaXRvci1leHRlbmRzL21pc3NpbmctcmVwb3J0ZXIvbWlzc2luZy1jbGFzcy1yZXBvcnRlcic7XG5cbmV4cG9ydCBmdW5jdGlvbiB1cmwycGF0aCh1cmw6IHN0cmluZykge1xuICAgIGlmIChpc0Fic29sdXRlKHVybCkpIHtcbiAgICAgICAgcmV0dXJuIHVybDtcbiAgICB9XG4gICAgLy8g5pWw5o2u5bqT5Zyw5Z2A6L2s5o2iXG4gICAgaWYgKHVybC5zdGFydHNXaXRoKCdkYjovLycpKSB7XG4gICAgICAgIHJldHVybiBxdWVyeVBhdGgodXJsKTtcbiAgICB9XG5cbiAgICByZXR1cm4gVXRpbHMuUGF0aC5yZXNvbHZlVG9SYXcodXJsKTtcbn1cblxuLyoqXG4qIOWwhuaXtumXtOaIs+i9rOS4uuWPr+mYheivu+eahOaXtumXtOS/oeaBr1xuKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRDdXJyZW50TG9jYWxUaW1lKCkge1xuICAgIGNvbnN0IHRpbWUgPSBuZXcgRGF0ZSgpO1xuICAgIHJldHVybiB0aW1lLnRvTG9jYWxlRGF0ZVN0cmluZygpLnJlcGxhY2UoL1xcLy9nLCAnLScpICsgJyAnICsgdGltZS50b1RpbWVTdHJpbmcoKS5zbGljZSgwLCA1KS5yZXBsYWNlKC86L2csICctJyk7XG59XG4vKipcbiAqIOiOt+WPluW9k+WJjeWGheWtmOWNoOeUqFxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0TWVtb3J5U2l6ZSgpIHtcbiAgICBjb25zdCBtZW1vcnkgPSBwcm9jZXNzLm1lbW9yeVVzYWdlKCk7XG4gICAgZnVuY3Rpb24gZm9ybWF0KGJ5dGVzOiBudW1iZXIpIHtcbiAgICAgICAgcmV0dXJuIChieXRlcyAvIDEwMjQgLyAxMDI0KS50b0ZpeGVkKDIpICsgJ01CJztcbiAgICB9XG4gICAgcmV0dXJuICdQcm9jZXNzOiBoZWFwVG90YWwgJyArIGZvcm1hdChtZW1vcnkuaGVhcFRvdGFsKSArICcgaGVhcFVzZWQgJyArIGZvcm1hdChtZW1vcnkuaGVhcFVzZWQpICsgJyByc3MgJyArIGZvcm1hdChtZW1vcnkucnNzKTtcbn1cblxuLyoqXG4gKiDlsIYgdXJsIOi9rOaIkCB1dWlkXG4gKiBAcGFyYW0gdXJsIFxuICovXG5leHBvcnQgZnVuY3Rpb24gdXJsMnV1aWQodXJsOiBzdHJpbmcpIHtcbiAgICBjb25zdCBzdWJBc3NldE5hbWU6IHN0cmluZ1tdID0gW107XG4gICAgbGV0IHV1aWQgPSB1cmw7XG4gICAgbGV0IHdVVUlEID0gJyc7XG4gICAgd2hpbGUgKCEod1VVSUQgPSBxdWVyeVVVSUQodXVpZCkpICYmIHV1aWQgIT09ICdkYjovJykge1xuICAgICAgICB1dWlkID0gdXVpZC5yZXBsYWNlKC9cXC8oW14vXSopJC8sIChhbGw6IHN0cmluZywgbmFtZTogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICBzdWJBc3NldE5hbWUuc3BsaWNlKDAsIDAsIGRiVXRpbHMubmFtZVRvSWQobmFtZSkpO1xuICAgICAgICAgICAgcmV0dXJuICcnO1xuICAgICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHdVVUlEKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0ID0gZGJRdWVyeUFzc2V0KHV1aWQpO1xuICAgICAgICBpZiAoIWFzc2V0IHx8IChhc3NldC5pc0RpcmVjdG9yeSgpICYmIHN1YkFzc2V0TmFtZS5sZW5ndGggPiAwKSkge1xuICAgICAgICAgICAgdXVpZCA9ICcnO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdXVpZCA9IGFzc2V0LnV1aWQ7XG4gICAgICAgICAgICBpZiAoc3ViQXNzZXROYW1lLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICB1dWlkICs9ICdAJyArIHN1YkFzc2V0TmFtZS5qb2luKCdAJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgICB1dWlkID0gJyc7XG4gICAgfVxuICAgIHJldHVybiB1dWlkO1xufVxuXG4vLyDmo4Dmn6XmmK/lkKbmmK/mianlsZXlkI3nmoTmraPliJnliKTmlq1cbmNvbnN0IGV4dG5hbWVSZXggPSAvXlxcLi87XG5cbi8qKlxuICog5qOA5p+l5LiA5Liq6L6T5YWl5paH5Lu25ZCN5piv5ZCm5piv5omp5bGV5ZCNXG4gKiBAcGFyYW0gZXh0T3JGaWxlXG4gKi9cbmZ1bmN0aW9uIGlzRXh0bmFtZShleHRPckZpbGU6IHN0cmluZykge1xuICAgIHJldHVybiBleHRPckZpbGUgPT09ICcnIHx8IGV4dG5hbWVSZXgudGVzdChleHRPckZpbGUpO1xufVxuXG4vKipcbiAqIGFzc2V0REIg5YaFIGFzc2V0IOi1hOa6kOiHquW4pueahCBsaWJyYXJ5IOaYr+S4gOS4quaVsOe7hO+8jOmcgOimgei9rOaIkOWvueixoVxuICogQHBhcmFtIGFzc2V0XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBsaWJBcnIyT2JqKGFzc2V0OiBJQXNzZXQpIHtcbiAgICBjb25zdCByZXN1bHQ6IHsgW2tleTogc3RyaW5nXTogc3RyaW5nIH0gPSB7fTtcbiAgICBmb3IgKGNvbnN0IGV4dG5hbWUgb2YgYXNzZXQubWV0YS5maWxlcykge1xuICAgICAgICBpZiAoaXNFeHRuYW1lKGV4dG5hbWUpKSB7XG4gICAgICAgICAgICByZXN1bHRbZXh0bmFtZV0gPSBhc3NldC5saWJyYXJ5ICsgZXh0bmFtZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHJlc3VsdFtleHRuYW1lXSA9IHJlc29sdmUoYXNzZXQubGlicmFyeSwgZXh0bmFtZSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHJlc3VsdDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldEV4dGVuZHNGcm9tQ0NUeXBlKGNjVHlwZTogc3RyaW5nKSB7XG4gICAgaWYgKCFjY1R5cGUgfHwgY2NUeXBlID09PSAnY2MuQXNzZXQnKSB7XG4gICAgICAgIHJldHVybiBbXTtcbiAgICB9XG5cbiAgICBsZXQgc3VwZXJDbGFzcyA9IGNjLmpzLmdldFN1cGVyKGNjLmpzLmdldENsYXNzQnlOYW1lKGNjVHlwZSkpO1xuICAgIGNvbnN0IGV4dGVuZENsYXNzID0gW107XG4gICAgbGV0IHN1cGVyQ2xhc3NOYW1lID0gY2MuanMuZ2V0Q2xhc3NOYW1lKHN1cGVyQ2xhc3MpO1xuXG4gICAgd2hpbGUgKHN1cGVyQ2xhc3NOYW1lICYmIChleHRlbmRDbGFzc1tleHRlbmRDbGFzcy5sZW5ndGggLSAxXSAhPT0gJ2NjLkFzc2V0JykpIHtcbiAgICAgICAgZXh0ZW5kQ2xhc3MucHVzaChzdXBlckNsYXNzTmFtZSk7XG4gICAgICAgIHN1cGVyQ2xhc3MgPSBjYy5qcy5nZXRTdXBlcihzdXBlckNsYXNzKTtcbiAgICAgICAgc3VwZXJDbGFzc05hbWUgPSBjYy5qcy5nZXRDbGFzc05hbWUoc3VwZXJDbGFzcyk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGV4dGVuZENsYXNzO1xufVxuXG4vLyDmlbTnkIblh7rpnIDopoHlnKjliKDpmaTotYTmupDlkI7kvKDmkq3nmoTkuLvopoHkv6Hmga9cbmV4cG9ydCBmdW5jdGlvbiB0cmFuQXNzZXRJbmZvKGFzc2V0OiBBc3NldCB8IFZpcnR1YWxBc3NldCkge1xuICAgIGNvbnN0IGluZm8gPSB7XG4gICAgICAgIGZpbGU6IGFzc2V0LnNvdXJjZSxcbiAgICAgICAgdXVpZDogYXNzZXQudXVpZCxcbiAgICAgICAgbGlicmFyeTogbGliQXJyMk9iaihhc3NldCksXG4gICAgICAgIGltcG9ydGVyOiBhc3NldC5tZXRhLmltcG9ydGVyLFxuICAgIH07XG4gICAgcmV0dXJuIGluZm87XG59XG5cbmV4cG9ydCBjb25zdCBQUk9NSVNFX1NUQVRFID0ge1xuICAgIFBFTkRJTkc6ICdwZW5kaW5nJyxcbiAgICBGVUxGSUxMRUQ6ICdmdWxmaWxsZWQnLFxuICAgIFJFSkVDVEVEOiAncmVqZWN0ZWQnLFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGRlY2lkZVByb21pc2VTdGF0ZShwcm9taXNlOiBQcm9taXNlPGFueT4pIHtcbiAgICBjb25zdCB0ID0geyBuYW1lOiAndGVzdCcgfTtcbiAgICByZXR1cm4gUHJvbWlzZS5yYWNlKFtwcm9taXNlLCB0XSlcbiAgICAgICAgLnRoZW4odiA9PiB7XG4gICAgICAgICAgICByZXR1cm4gKHYgPT09IHQpID8gUFJPTUlTRV9TVEFURS5QRU5ESU5HIDogUFJPTUlTRV9TVEFURS5GVUxGSUxMRUQ7XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiBQUk9NSVNFX1NUQVRFLlJFSkVDVEVEKTtcbn1cblxuLyoqXG4gKiDliKDpmaTmlofku7ZcbiAqIEBwYXJhbSBmaWxlXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZW1vdmVGaWxlKGZpbGU6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgIGlmICghZXhpc3RzU3luYyhmaWxlKSkge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICB0cnkge1xuICAgICAgICBhd2FpdCBVdGlscy5GaWxlLnRyYXNoSXRlbShmaWxlKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBhc3NldCBkYiByZW1vdmVGaWxlICR7ZmlsZX0gZmFpbCFgKTtcbiAgICB9XG5cbiAgICAvLyDov5nkuKogdHJ5IOaYr+WuuemUme+8jOebrueahOaYr+WQkOaOieaKpemUme+8jOaKpemUmeeahOWOn+WboOaYr+mHjeWkjeaTjeS9nOS6hu+8jGRiIOWcqOWIt+aWsOeahOaXtuWAmeS5n+S8muWkhOeQhuS4u+aWh+S7tumFjeWll+eahCBtZXRhIOaWh+S7tlxuICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IG1ldGFGaWxlID0gZmlsZSArICcubWV0YSc7XG4gICAgICAgIGlmIChleGlzdHNTeW5jKG1ldGFGaWxlKSkge1xuICAgICAgICAgICAgYXdhaXQgVXRpbHMuRmlsZS50cmFzaEl0ZW0obWV0YUZpbGUpO1xuICAgICAgICB9XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgLy8gZG8gbm90aGluZ1xuICAgIH1cbiAgICByZXR1cm4gdHJ1ZTtcbn1cblxuXG4vLyDpu5jorqTnmoTluo/liJfljJbpgInpoblcbmNvbnN0IGRlZmF1bHRTZXJpYWxpemVPcHRpb25zID0ge1xuICAgIGNvbXByZXNzVXVpZDogdHJ1ZSwgLy8g5piv5ZCm5piv5L2c5Li65q2j5byP5omT5YyF5a+85Ye655qE5bqP5YiX5YyW5pON5L2cXG4gICAgc3RyaW5naWZ5OiBmYWxzZSwgLy8g5bqP5YiX5YyW5Ye65p2l55qE5LulIGpzb24g5a2X56ym5Liy5b2i5byP6L+Y5pivIGpzb24g5a+56LGh5pi+56S677yM6L+Z5Liq6KaB5YaZ5q2757uf5LiA77yM5ZCm5YiZ5a+5IGpzb24g5YGa5aSE55CG55qE5pe25YCZ6YO96ZyA6KaB5YGa57G75Z6L5Yik5patXG4gICAgZG9udFN0cmlwRGVmYXVsdDogZmFsc2UsXG4gICAgdXNlQ0NPTjogZmFsc2UsXG4gICAga2VlcE5vZGVVdWlkOiBmYWxzZSwgLy8g5bqP5YiX5YyW5ZCO5piv5ZCm5L+d55WZ6IqC54K557uE5Lu255qEIHV1aWQg5pWw5o2uXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gc2VyaWFsaXplQ29tcGlsZWRXaXRoSW5zdGFuY2UoaW5zdGFuY2U6IGFueSwgb3B0aW9uczogSVNlcmlhbGl6ZWRPcHRpb25zICYge1xuICAgIHVzZUNDT05CPzogYm9vbGVhbjtcbiAgICB1c2VDQ09OPzogYm9vbGVhbjtcbn0pOiBTZXJpYWxpemVkQXNzZXQgfCBudWxsIHtcbiAgICBpZiAoIWluc3RhbmNlKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICAvLyDph43mlrDlj43luo/liJfljJblubbkv53lrZhcbiAgICByZXR1cm4gc2VyaWFsaXplQ29tcGlsZWQoXG4gICAgICAgIGluc3RhbmNlLFxuICAgICAgICBPYmplY3QuYXNzaWduKGRlZmF1bHRTZXJpYWxpemVPcHRpb25zLCB7XG4gICAgICAgICAgICBjb21wcmVzc1V1aWQ6ICFvcHRpb25zLmRlYnVnLFxuICAgICAgICAgICAgZGVidWc6IG9wdGlvbnMuZGVidWcsXG4gICAgICAgICAgICB1c2VDQ09OOiBvcHRpb25zLnVzZUNDT05CLFxuICAgICAgICAgICAgbm9OYXRpdmVEZXA6ICFpbnN0YW5jZS5fbmF0aXZlLCAvLyDooajmmI7or6XotYTmupDmmK/lkKblrZjlnKjljp/nlJ/kvp3otZbvvIzov5nkuKrlrZfmrrXlnKjov5DooYzml7bkvJrlvbHlk40gcHJlbG9hZCDnm7jlhbPmjqXlj6PnmoTooajnjrBcbiAgICAgICAgfSksXG4gICAgKSBhcyAoc3RyaW5nIHwgQ0NPTiB8IG9iamVjdCk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBnZXRSYXdJbnN0YW5jZUZyb21JbXBvcnRGaWxlKHBhdGg6IHN0cmluZywgYXNzZXRJbmZvOiB7IHV1aWQ6IHN0cmluZywgdXJsOiBzdHJpbmcgfSkge1xuICAgIGNvbnN0IGRhdGEgPSBwYXRoLmVuZHNXaXRoKCcuanNvbicpID8gYXdhaXQgcmVhZEpTT04ocGF0aCkgOiBhd2FpdCB0cmFuc2Zvcm1DQ09OKHBhdGghKTtcbiAgICBjb25zdCByZXN1bHQ6IHtcbiAgICAgICAgYXNzZXQ6IENDQXNzZXQgfCBudWxsO1xuICAgICAgICBkZXRhaWw6IERldGFpbHMgfCBudWxsO1xuICAgIH0gPSB7XG4gICAgICAgIGFzc2V0OiBudWxsLFxuICAgICAgICBkZXRhaWw6IG51bGwsXG4gICAgfTtcbiAgICBjb25zdCB7IGRlc2VyaWFsaXplIH0gPSBhd2FpdCBpbXBvcnQoJ2NjJyk7XG4gICAgY29uc3QgZGVzZXJpYWxpemVEZXRhaWxzID0gbmV3IGRlc2VyaWFsaXplLkRldGFpbHMoKTtcbiAgICAvLyBkZXRhaWwg6YeM6Z2i55qE5pWw57uE5YiG5Yir5LiA5LiA5a+55bqU77yM5bm25LiU5oyH5ZCRIGFzc2V0IOS+nei1lui1hOa6kOeahOWvueixoe+8jOS4jeWPr+maj+aEj+abtOaUuSAvIOaOkuW6j1xuICAgIGRlc2VyaWFsaXplRGV0YWlscy5yZXNldCgpO1xuICAgIE1pc3NpbmdDbGFzcy5oYXNNaXNzaW5nQ2xhc3MgPSBmYWxzZTtcbiAgICBjb25zdCBkZXNlcmlhbGl6ZWRBc3NldCA9IGRlc2VyaWFsaXplKGRhdGEsIGRlc2VyaWFsaXplRGV0YWlscywge1xuICAgICAgICBjcmVhdGVBc3NldFJlZnM6IHRydWUsXG4gICAgICAgIGlnbm9yZUVkaXRvck9ubHk6IHRydWUsXG4gICAgICAgIGNsYXNzRmluZGVyOiBNaXNzaW5nQ2xhc3MuY2xhc3NGaW5kZXIsXG4gICAgfSkgYXMgQ0NBc3NldDtcbiAgICBpZiAoIWRlc2VyaWFsaXplZEFzc2V0KSB7XG4gICAgICAgIGNvbnNvbGUuZXJyb3IoXG4gICAgICAgICAgICBpMThuLnQoJ2J1aWxkZXIuZXJyb3IuZGVzZXJpYWxpemVfZmFpbGVkJywge1xuICAgICAgICAgICAgICAgIHVybDogYHthc3NldCgke2Fzc2V0SW5mby51cmx9KX1gLFxuICAgICAgICAgICAgfSksXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuICAgIC8vIHJlcG9ydE1pc3NpbmdDbGFzcyDkvJrmoLnmja4gX3V1aWQg5p2l5YGa5Yik5pat77yM6ZyA6KaB5Zyo6LCD55SoIHJlcG9ydE1pc3NpbmdDbGFzcyDkuYvliY3otYvlgLxcbiAgICBkZXNlcmlhbGl6ZWRBc3NldC5fdXVpZCA9IGFzc2V0SW5mby51dWlkO1xuXG4gICAgLy8gaWYgKE1pc3NpbmdDbGFzcy5oYXNNaXNzaW5nQ2xhc3MgJiYgIXRoaXMuaGFzTWlzc2luZ0NsYXNzVXVpZHMuaGFzKGFzc2V0LnV1aWQpKSB7XG4gICAgLy8gICAgIE1pc3NpbmdDbGFzcy5yZXBvcnRNaXNzaW5nQ2xhc3MoZGVzZXJpYWxpemVkQXNzZXQpO1xuICAgIC8vICAgICB0aGlzLmhhc01pc3NpbmdDbGFzc1V1aWRzLmFkZChhc3NldC51dWlkKTtcbiAgICAvLyB9XG4gICAgLy8g5riF56m657yT5a2Y77yM6Ziy5q2i5YaF5a2Y5rOE5ryPXG4gICAgTWlzc2luZ0NsYXNzLnJlc2V0KCk7XG4gICAgLy8g6aKE6KeI5pe25Y+q6ZyA5om+5Ye65L6d6LWW55qE6LWE5rqQ77yM5peg6ZyA57yT5a2YIGFzc2V0XG4gICAgLy8g5qOA5p+l5Lul5Y+K5p+l5om+5a+55bqU6LWE5rqQ77yM5bm26L+U5Zue57uZ5a+55bqUIGFzc2V0IOaVsOaNrlxuICAgIC8vIGNvbnN0IG1pc3NpbmdBc3NldHM6IHN0cmluZ1tdID0gW107XG4gICAgLy8g5qC55o2u6L+Z5Liq5pa55rOV5YiG6YWN5YGH55qE6LWE5rqQ5a+56LGhLCDnoa7kv53luo/liJfljJbml7botYTmupDog73ooqvph43mlrDluo/liJfljJbmiJAgdXVpZFxuICAgIC8vIGNvbnN0IHRlc3QgPSB0aGlzO1xuICAgIC8vIGxldCBtaXNzaW5nQXNzZXRSZXBvcnRlcjogYW55ID0gbnVsbDtcbiAgICAvLyBkZXNlcmlhbGl6ZURldGFpbHMuYXNzaWduQXNzZXRzQnkoZnVuY3Rpb24odXVpZDogc3RyaW5nLCBvcHRpb25zOiB7IG93bmVyOiBvYmplY3Q7IHByb3A6IHN0cmluZzsgdHlwZTogRnVuY3Rpb24gfSkge1xuICAgIC8vIGNvbnN0IGFzc2V0ID0gdGVzdC5nZXRBc3NldCh1dWlkKTtcbiAgICAvLyBpZiAoYXNzZXQpIHtcbiAgICAvLyAgICAgcmV0dXJuIEVkaXRvckV4dGVuZHMuc2VyaWFsaXplLmFzQXNzZXQodXVpZCk7XG4gICAgLy8gfSBlbHNlIHtcbiAgICAvLyAgICAgLy8gaWYgKCFtaXNzaW5nQXNzZXRzLmluY2x1ZGVzKHV1aWQpKSB7XG4gICAgLy8gICAgIC8vICAgICBtaXNzaW5nQXNzZXRzLnB1c2godXVpZCk7XG4gICAgLy8gICAgIC8vIHRlc3QuaGFzTWlzc2luZ0Fzc2V0c1V1aWRzLmFkZCh1dWlkKTtcbiAgICAvLyAgICAgaWYgKG9wdGlvbnMgJiYgb3B0aW9ucy5vd25lcikge1xuICAgIC8vICAgICAgICAgbWlzc2luZ0Fzc2V0UmVwb3J0ZXIgPSBtaXNzaW5nQXNzZXRSZXBvcnRlciB8fCBuZXcgRWRpdG9yRXh0ZW5kcy5NaXNzaW5nUmVwb3J0ZXIub2JqZWN0KGRlc2VyaWFsaXplZEFzc2V0KTtcbiAgICAvLyAgICAgICAgIG1pc3NpbmdBc3NldFJlcG9ydGVyLm91dHB1dExldmVsID0gJ3dhcm4nO1xuICAgIC8vICAgICAgICAgbWlzc2luZ0Fzc2V0UmVwb3J0ZXIuc3Rhc2hCeU93bmVyKG9wdGlvbnMub3duZXIsIG9wdGlvbnMucHJvcCwgRWRpdG9yRXh0ZW5kcy5zZXJpYWxpemUuYXNBc3NldCh1dWlkLCBvcHRpb25zLnR5cGUpKTtcbiAgICAvLyAgICAgfVxuICAgIC8vICAgICAvLyB9XG4gICAgLy8gICAgIC8vIHJlbW92ZSBkZWxldGVkIGFzc2V0IHJlZmVyZW5jZVxuICAgIC8vICAgICByZXR1cm4gbnVsbDtcbiAgICAvLyB9XG4gICAgLy8gfSk7XG4gICAgLy8gaWYgKG1pc3NpbmdBc3NldFJlcG9ydGVyKSB7XG4gICAgLy8gICAgIG1pc3NpbmdBc3NldFJlcG9ydGVyLnJlcG9ydEJ5T3duZXIoKTtcbiAgICAvLyB9XG4gICAgLy8gaWYgKG1pc3NpbmdBc3NldHMubGVuZ3RoID4gMCkge1xuICAgIC8vICAgICBjb25zb2xlLndhcm4oXG4gICAgLy8gICAgICAgICBpMThuLnQoJ2J1aWxkZXIuZXJyb3IucmVxdWlyZWRfYXNzZXRfbWlzc2luZycsIHtcbiAgICAvLyAgICAgICAgICAgICB1cmw6IGB7YXNzZXQoJHthc3NldC51cmx9KX1gLFxuICAgIC8vICAgICAgICAgICAgIHV1aWQ6IG1pc3NpbmdBc3NldHMuam9pbignXFxuICcpLFxuICAgIC8vICAgICAgICAgfSksXG4gICAgLy8gICAgICk7XG4gICAgLy8gfVxuXG4gICAgLy8gaHR0cHM6Ly9naXRodWIuY29tL2NvY29zLWNyZWF0b3IvM2QtdGFza3MvaXNzdWVzLzYwNDIg5aSE55CGIHByZWZhYiDkuI4gc2NlbmUg5ZCN56ew5ZCM5q2l6Zeu6aKYXG4gICAgLy8gaWYgKFsnY2MuU2NlbmVBc3NldCcsICdjYy5QcmVmYWInXS5pbmNsdWRlcyhNYW5hZ2VyLmFzc2V0TWFuYWdlci5xdWVyeUFzc2V0UHJvcGVydHkoYXNzZXQsICd0eXBlJykpKSB7XG4gICAgLy8gICAgIGRlc2VyaWFsaXplZEFzc2V0Lm5hbWUgPSBiYXNlbmFtZShhc3NldC5zb3VyY2UsIGV4dG5hbWUoYXNzZXQuc291cmNlKSk7XG4gICAgLy8gfVxuXG4gICAgcmVzdWx0LmFzc2V0ID0gZGVzZXJpYWxpemVkQXNzZXQ7XG4gICAgcmVzdWx0LmRldGFpbCA9IGRlc2VyaWFsaXplRGV0YWlscztcbiAgICAvLyB0aGlzLmRlcGVuZFthc3NldC51dWlkXSA9IFsuLi5uZXcgU2V0KGRlc2VyaWFsaXplRGV0YWlscy51dWlkTGlzdCldIGFzIHN0cmluZ1tdO1xufVxuXG5hc3luYyBmdW5jdGlvbiB0cmFuc2Zvcm1DQ09OKHBhdGg6IHN0cmluZykge1xuICAgIGNvbnN0IGJ1ZmZlciA9IGF3YWl0IHJlYWRGaWxlKHBhdGgpO1xuICAgIGNvbnN0IGJ5dGVzID0gbmV3IFVpbnQ4QXJyYXkoYnVmZmVyLmJ1ZmZlciwgYnVmZmVyLmJ5dGVPZmZzZXQsIGJ1ZmZlci5ieXRlTGVuZ3RoKTtcbiAgICBjb25zdCB7IGRlY29kZUNDT05CaW5hcnkgfSA9IGF3YWl0IGltcG9ydCgnY2MvZWRpdG9yL3NlcmlhbGl6YXRpb24nKTtcbiAgICByZXR1cm4gZGVjb2RlQ0NPTkJpbmFyeShieXRlcyk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzZXJpYWxpemVDb21waWxlZChhc3NldDogSUFzc2V0LCBvcHRpb25zOiBJU2VyaWFsaXplZE9wdGlvbnMpIHtcbiAgICBjb25zdCBvdXRwdXREYXRhID0gZW5zdXJlT3V0cHV0RGF0YShhc3NldCk7XG4gICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgZ2V0UmF3SW5zdGFuY2VGcm9tSW1wb3J0RmlsZShvdXRwdXREYXRhLmltcG9ydCEucGF0aCwge1xuICAgICAgICB1dWlkOiBhc3NldC51dWlkLFxuICAgICAgICB1cmw6IGFzc2V0LnVybCxcbiAgICB9KTtcbiAgICBpZiAoIXJlc3VsdD8uYXNzZXQpIHtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIHJldHVybiBzZXJpYWxpemVDb21waWxlZFdpdGhJbnN0YW5jZShyZXN1bHQuYXNzZXQsIG9wdGlvbnMpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZW5zdXJlT3V0cHV0RGF0YShhc3NldDogSUFzc2V0KSB7XG4gICAgLy8gMy44LjMg5Lul5LiK54mI5pys77yM6LWE5rqQ5a+85YWl5ZCO55qE5pWw5o2u5bCG5Lya6K6w5b2V5ZyoIG91dHB1dERhdGEg5a2X5q615YaF6YOoXG4gICAgbGV0IG91dHB1dERhdGE6IElFeHBvcnREYXRhID0gYXNzZXQuZ2V0RGF0YSgnb3V0cHV0Jyk7XG4gICAgaWYgKG91dHB1dERhdGEpIHtcbiAgICAgICAgcmV0dXJuIG91dHB1dERhdGE7XG4gICAgfVxuICAgIG91dHB1dERhdGEgPSB7XG4gICAgICAgIGltcG9ydDoge1xuICAgICAgICAgICAgdHlwZTogJ2pzb24nLFxuICAgICAgICAgICAgcGF0aDogYXNzZXQubGlicmFyeSArICcuanNvbicsXG4gICAgICAgIH0sXG4gICAgfTtcbiAgICBsZXQgaW1wb3J0UGF0aDogc3RyaW5nO1xuICAgIC8vIOeUn+aIkOm7mOiupOeahCBkZWJ1ZyDniYjmnKzlr7zlh7rmlbDmja5cbiAgICBjb25zdCBuYXRpdmVQYXRoOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG4gICAgYXNzZXQubWV0YS5maWxlcy5mb3JFYWNoKChleHROYW1lOiBzdHJpbmcpID0+IHtcbiAgICAgICAgaWYgKFsnLmpzb24nLCAnLmNjb25iJ10uaW5jbHVkZXMoZXh0TmFtZSkpIHtcbiAgICAgICAgICAgIG91dHB1dERhdGEuaW1wb3J0LnBhdGggPSBhc3NldC5saWJyYXJ5ICsgZXh0TmFtZTtcbiAgICAgICAgICAgIGlmIChleHROYW1lID09PSAnLmNjb25iJykge1xuICAgICAgICAgICAgICAgIG91dHB1dERhdGEuaW1wb3J0LnR5cGUgPSAnYnVmZmVyJztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOaXp+inhOWIme+8jF9fIOW8gOWktOeahOi1hOa6kOS4jeWcqOi/kOihjOaXtuS9v+eUqFxuICAgICAgICBpZiAoZXh0TmFtZS5zdGFydHNXaXRoKCcuX19fJykpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBuYXRpdmVQYXRoW2V4dE5hbWVdID0gYXNzZXQubGlicmFyeSArIGV4dE5hbWU7XG4gICAgfSk7XG5cbiAgICBpZiAoT2JqZWN0LmtleXMobmF0aXZlUGF0aCkubGVuZ3RoKSB7XG4gICAgICAgIG91dHB1dERhdGEubmF0aXZlID0gbmF0aXZlUGF0aDtcbiAgICB9XG4gICAgYXNzZXQuc2V0RGF0YSgnb3V0cHV0Jywgb3V0cHV0RGF0YSk7XG4gICAgcmV0dXJuIG91dHB1dERhdGE7XG59XG4iXX0=