"use strict";
/**
 * 资源操作类，会调用 assetManager/assetDB/assetHandler 等模块
 */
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
exports.assetOperation = void 0;
exports.moveFile = moveFile;
const asset_db_1 = require("@cocos/asset-db");
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const asset_config_1 = __importDefault(require("../asset-config"));
const utils_1 = require("../utils");
const asset_db_2 = __importDefault(require("./asset-db"));
const asset_handler_1 = __importDefault(require("./asset-handler"));
const i18n_1 = __importDefault(require("../../base/i18n"));
const query_1 = __importDefault(require("./query"));
const utils_2 = __importDefault(require("../../base/utils"));
const events_1 = __importDefault(require("events"));
const utils_3 = require("../asset-handler/utils");
const lodash = __importStar(require("lodash"));
class AssetOperation extends events_1.default {
    /**
     * 检查一个资源文件夹是否为只读
     */
    _checkReadonly(asset) {
        if (asset._assetDB.options.readonly) {
            throw new Error(`${i18n_1.default.t('assets.operation.readonly')} \n  url: ${asset.url}`);
        }
    }
    _checkExists(path) {
        if (!(0, fs_extra_1.existsSync)(path)) {
            throw new Error(`file ${path} not exists`);
        }
    }
    /**
     * 检查是否存在文件，如果存在则根据选项决定是否覆盖或重命名
     * @param path
     * @param option
     * @returns 返回新的文件路径
     */
    _checkOverwrite(path, option) {
        if ((0, fs_extra_1.existsSync)(path) && !option?.overwrite) {
            if (option?.rename) {
                return utils_2.default.File.getName(path);
            }
            throw new Error(`file ${path} already exists, please use overwrite option to overwrite it or use rename option to auto rename it first.`);
        }
        return path;
    }
    async saveAssetMeta(uuid, meta, asset) {
        // 不能为数组
        if (typeof meta !== 'object'
            || Array.isArray(meta)) {
            throw new Error(`Save meta failed(${uuid}): The meta must be an Object string`);
        }
        asset = asset || query_1.default.queryAsset(uuid);
        (0, utils_3.mergeMeta)(asset.meta, meta);
        await asset.save(); // 这里才是将数据保存到 .meta 文件
        await asset._assetDB.reimport(asset.uuid);
    }
    async updateUserData(uuidOrURLOrPath, path, value) {
        const asset = query_1.default.queryAsset(uuidOrURLOrPath);
        if (!asset) {
            console.error(`can not find asset ${uuidOrURLOrPath}`);
            return;
        }
        lodash.set(asset?.meta.userData, path, value);
        await asset.save();
        return asset?.meta.userData;
    }
    async saveAsset(uuidOrURLOrPath, content) {
        const asset = query_1.default.queryAsset(uuidOrURLOrPath);
        if (!asset) {
            throw new Error(`${i18n_1.default.t('assets.save_asset.fail.asset')}`);
        }
        if (asset._assetDB.options.readonly) {
            throw new Error(`${i18n_1.default.t('assets.operation.readonly')} \n  url: ${asset.url}`);
        }
        if (content === undefined) {
            throw new Error(`${i18n_1.default.t('assets.save_asset.fail.content')}`);
        }
        if (!asset.source) {
            // 不存在源文件的资源无法保存
            throw new Error(`${i18n_1.default.t('assets.save_asset.fail.uuid')}`);
        }
        const res = await asset_handler_1.default.saveAsset(asset, content);
        if (res) {
            await asset._assetDB.reimport(asset.uuid);
        }
        if (asset && (!asset.imported || asset.invalid)) {
            throw asset.importError || new Error(`Save asset ${asset.source} failed`);
        }
        return query_1.default.encodeAsset(asset);
    }
    checkValidUrl(urlOrPath) {
        if (!urlOrPath.startsWith('db://')) {
            urlOrPath = query_1.default.queryUrl(urlOrPath);
            if (!urlOrPath) {
                throw new Error(`${i18n_1.default.t('assets.operation.invalid_url')} \n  url: ${urlOrPath}`);
            }
        }
        const dbName = urlOrPath.split('/').filter(Boolean)[1];
        const dbInfo = asset_db_2.default.assetDBInfo[dbName];
        if (!dbInfo || dbInfo.readonly) {
            throw new Error(`${i18n_1.default.t('assets.operation.readonly')} \n  url: ${urlOrPath}`);
        }
        return true;
    }
    async createAsset(options) {
        if (!options.target || typeof options.target !== 'string') {
            throw new Error(`Cannot create asset because options.target is required.`);
        }
        // 判断目标路径是否为只读
        this.checkValidUrl(options.target);
        if (!(0, path_1.isAbsolute)(options.target)) {
            options.target = (0, utils_1.url2path)(options.target);
        }
        options.target = this._checkOverwrite(options.target, options);
        const assetPath = await asset_handler_1.default.createAsset(options);
        await this.refreshAsset(assetPath);
        const asset = query_1.default.queryAsset(assetPath);
        if (!asset) {
            throw new Error(`Create asset in ${options.target} failed`);
        }
        if (asset && (!asset.imported || asset.invalid)) {
            throw asset.importError || new Error(`Create asset in ${options.target} failed`);
        }
        return query_1.default.encodeAsset(asset);
    }
    /**
     * 根据类型创建资源
     * @param type
     * @param dirOrUrl 目标目录
     * @param baseName 基础名称
     * @param options
     * @returns
     */
    async createAssetByType(type, dirOrUrl, baseName, options) {
        const createMenus = await asset_handler_1.default.getCreateMenuByName(type);
        if (!createMenus.length) {
            throw new Error(`Can not support create type: ${type}`);
        }
        let dir = dirOrUrl;
        if (dirOrUrl.startsWith('db://')) {
            dir = (0, utils_1.url2path)(dirOrUrl);
        }
        let createInfo = createMenus[0];
        if (createMenus.length > 1 && options?.templateName) {
            createInfo = createMenus.find((menu) => menu.name === options.templateName);
            if (!createInfo) {
                throw new Error(`Can not find template: ${options.templateName}`);
            }
        }
        const extName = (0, path_1.extname)(createInfo.fullFileName);
        const target = (0, path_1.join)(dir, baseName + extName);
        return await this.createAsset({
            handler: createInfo.handler,
            target,
            overwrite: options?.overwrite ?? false,
            template: createInfo.template,
            content: options?.content,
        });
    }
    /**
     * 从项目外拷贝导入资源进来
     * @param source
     * @param target
     * @param options
     */
    async importAsset(source, target, options) {
        if (target.startsWith('db://')) {
            target = (0, utils_1.url2path)(target);
        }
        await (0, fs_extra_1.copy)(source, target, options);
        await this.refreshAsset(target);
        const assetInfo = query_1.default.queryAssetInfo(target);
        if (!assetInfo) {
            return [];
        }
        if (!assetInfo.isDirectory) {
            return [assetInfo];
        }
        return query_1.default.queryAssetInfos({
            pattern: `${assetInfo.url}/**/*`
        });
    }
    /**
     * 生成导出数据接口，主要用于：预览、构建阶段
     * @param asset
     * @param options
     * @returns
     */
    async generateExportData(asset, options) {
        // 3.8.3 以上版本，资源导入后的数据将会记录在 asset.outputData 字段内部
        let outputData = asset.getData('output');
        if (outputData && !options) {
            return outputData;
        }
        // 1.优先调用资源处理器内的导出逻辑
        // 需要注意，由于有类似的用法，因而 assetManager 只能在构建阶段使用，无法在给资源处理器内调用
        const data = await asset_handler_1.default.generateExportData(asset, options);
        if (data) {
            return data;
        }
        // 2. 默认的导出流程
        // 2.1 无序列化数据的，视为引擎运行时无法支持的资源，不导出
        if (!asset.meta.files.includes('.json') && !asset.meta.files.includes('.cconb')) {
            return null;
        }
        outputData = (0, utils_1.ensureOutputData)(asset);
        // 2.2 无具体的导出选项或者导出信息内不包含序列化数据，则使用默认的导出信息即可
        if (!options || !outputData.native) {
            return outputData;
        }
        // 2.3 TODO 根据不同的 options 条件生成不同的序列化结果
        // const cachePath = assetOutputPathCache.query(asset.uuid, options);
        // if (!cachePath) {
        //     const assetData = await serializeCompiled(asset, options);
        //     await outputFile(outputData.import.path, assetData);
        //     await assetOutputPathCache.add(asset, options, outputData.import.path);
        // } else {
        //     outputData.import.path = cachePath;
        // }
        // asset.setData('output', outputData);
        return outputData;
    }
    /**
     * 拷贝生成导入文件到最终目标地址，主要用于：构建阶段
     * @param handler
     * @param src
     * @param dest
     * @returns
     */
    async outputExportData(handler, src, dest) {
        const res = await asset_handler_1.default.outputExportData(handler, src, dest);
        if (!res) {
            await (0, fs_extra_1.copy)(src.import.path, dest.import.path);
            if (src.native && dest.native) {
                const nativeSrc = Object.values(src.native);
                const nativeDest = Object.values(dest.native);
                await Promise.all(nativeSrc.map((path, i) => (0, fs_extra_1.copy)(path, nativeDest[i])));
            }
        }
    }
    /**
     * 刷新某个资源或是资源目录
     * @param pathOrUrlOrUUID
     * @returns boolean
     */
    async refreshAsset(pathOrUrlOrUUID) {
        // 将实际的刷新任务塞到 db 管理器的队列内等待执行
        return await asset_db_2.default.addTask(this._refreshAsset.bind(this), [pathOrUrlOrUUID]);
    }
    async _refreshAsset(pathOrUrlOrUUID, autoRefreshDir = true) {
        const result = await (0, asset_db_1.refresh)(pathOrUrlOrUUID);
        if (result === undefined) {
            throw new Error(`can not find asset ${pathOrUrlOrUUID}`);
        }
        if (autoRefreshDir) {
            // HACK 某些情况下导入原始资源后，文件夹的 mtime 会发生变化，导致资源量大的情况下下次获得焦点自动刷新时会有第二次的文件夹大批量刷新
            // 用进入队列的方式才能保障 pause 等机制不会被影响
            asset_db_2.default.addTask(asset_db_2.default.autoRefreshAssetLazy.bind(asset_db_2.default), [(0, path_1.dirname)(pathOrUrlOrUUID)]);
        }
        // this.autoRefreshAssetLazy(dirname(pathOrUrlOrUUID));
        console.debug(`refresh asset ${(0, path_1.dirname)(pathOrUrlOrUUID)} success`);
        return result;
    }
    /**
     * 重新导入某个资源
     * @param pathOrUrlOrUUID
     * @returns
     */
    async reimportAsset(pathOrUrlOrUUID) {
        return await asset_db_2.default.addTask(this._reimportAsset.bind(this), [pathOrUrlOrUUID]);
    }
    async _reimportAsset(pathOrUrlOrUUID) {
        // 底层的 reimport 不支持子资源的 url 改为使用 uuid 重新导入
        if (pathOrUrlOrUUID.startsWith('db://')) {
            pathOrUrlOrUUID = (0, utils_1.url2uuid)(pathOrUrlOrUUID);
        }
        const asset = await (0, asset_db_1.reimport)(pathOrUrlOrUUID);
        if (!asset) {
            throw new Error(`无法找到资源 ${pathOrUrlOrUUID}, 请检查参数是否正确`);
        }
        if (asset && (!asset.imported || asset.invalid)) {
            throw asset.importError || new Error(`Reimport asset ${asset.source} failed`);
        }
        return query_1.default.encodeAsset(asset);
    }
    /**
     * 移动资源
     * @param source 源文件的 url 或者绝对路径 db://assets/abc.txt
     * @param target 目标 url 或者绝对路径 db://assets/a.txt
     * @param option 导入资源的参数 { overwrite, xxx, rename }
     * @returns {Promise<IAssetInfo | null>}
     */
    async moveAsset(source, target, option) {
        return await asset_db_2.default.addTask(this._moveAsset.bind(this), [source, target, option]);
    }
    async _moveAsset(source, target, option) {
        console.debug(`start move asset from ${source} -> ${target}...`);
        if (target.startsWith('db://')) {
            target = (0, utils_1.url2path)(target);
        }
        const asset = query_1.default.queryAsset(source);
        if (!asset) {
            throw new Error(`asset in source file ${source} not exists`);
        }
        this._checkReadonly(asset);
        source = asset.source;
        target = this._checkOverwrite(target, option);
        await moveFile(source, target, option);
        const url = (0, asset_db_1.queryUrl)(target);
        const reg = /db:\/\/[^/]+/.exec(url);
        // 常规的资源移动：期望只有 change 消息
        if (reg && reg[0] && url.startsWith(reg[0])) {
            await this.refreshAsset(target);
            // 因为文件被移走之后，文件夹的 mtime 会变化，所以要主动刷新一次被移走文件的文件夹
            // 必须在目标位置文件刷新完成后再刷新，如果放到前面，会导致先识别到文件被删除，触发 delete 后再发送 add
            await this.refreshAsset((0, path_1.dirname)(source));
        }
        else {
            // 跨数据库移动资源或者覆盖操作时需要先刷目标文件，触发 delete 后再发送 add
            await this.refreshAsset(source);
            await this.refreshAsset(target);
        }
        console.debug(`move asset from ${source} -> ${target} success`);
    }
    /**
     * 重命名某个资源
     * @param source
     * @param target
     */
    async renameAsset(source, target, option) {
        return await asset_db_2.default.addTask(this._renameAsset.bind(this), [source, target, option]);
    }
    async _renameAsset(source, target, option) {
        console.debug(`start rename asset from ${source} -> ${target}...`);
        const asset = query_1.default.queryAsset(source);
        if (!asset) {
            throw new Error(`asset in source file ${source} not exists`);
        }
        this._checkReadonly(asset);
        source = asset.source;
        this._checkExists(source);
        if (target.startsWith('db://')) {
            target = (0, utils_1.url2path)(target);
        }
        target = this._checkOverwrite(target, option);
        // 源地址不能被目标地址包含，也不能相等
        if (target.startsWith((0, path_1.join)(source, '/'))) {
            throw new Error(`${i18n_1.default.t('assets.rename_asset.fail.parent')} \nsource: ${source}\ntarget: ${target}`);
        }
        const uri = {
            basename: (0, path_1.basename)(target),
            dirname: (0, path_1.dirname)(target),
        };
        const temp = (0, path_1.join)(uri.dirname, '.rename_temp');
        // 改到临时路径，然后刷新，删除原来的缓存
        await (0, fs_extra_1.rename)(source + '.meta', temp + '.meta');
        await (0, fs_extra_1.rename)(source, temp);
        await this._refreshAsset(source, false);
        // 改为真正的路径，然后刷新，用新名字重新导入
        await (0, fs_extra_1.rename)(temp + '.meta', target + '.meta');
        await (0, fs_extra_1.rename)(temp, target);
        await this._refreshAsset(target);
        // TODO 返回资源信息
        console.debug(`rename asset from ${source} -> ${target} success`);
    }
    /**
     * 移除资源
     * @param path
     * @returns
     */
    async removeAsset(uuidOrURLOrPath) {
        const asset = query_1.default.queryAsset(uuidOrURLOrPath);
        if (!asset) {
            throw new Error(`${i18n_1.default.t('assets.delete_asset.fail.unexist')} \nsource: ${uuidOrURLOrPath}`);
        }
        this._checkReadonly(asset);
        if (asset._parent) {
            throw new Error(`子资源无法单独删除，请传递父资源的 URL 地址`);
        }
        const path = asset.source;
        const res = await asset_db_2.default.addTask(this._removeAsset.bind(this), [path]);
        return res ? query_1.default.encodeAsset(asset) : null;
    }
    async _removeAsset(path) {
        let res = false;
        await (0, utils_1.removeFile)(path);
        await this.refreshAsset(path);
        res = true;
        console.debug(`remove asset ${path} success`);
        return res;
    }
}
exports.assetOperation = new AssetOperation();
exports.default = exports.assetOperation;
/**
 * 移动文件
 * @param file
 */
async function moveFile(source, target, options) {
    if (!options || !options.overwrite) {
        options = { overwrite: false }; // fs move 要求实参 options 要有值
    }
    const tempDir = (0, path_1.join)(asset_config_1.default.data.tempRoot, 'asset-db', 'move-temp');
    const relativePath = (0, path_1.relative)(asset_config_1.default.data.root, target);
    try {
        if (!utils_2.default.Path.contains(source, target)) {
            await (0, fs_extra_1.move)(source + '.meta', target + '.meta', { overwrite: true }); // meta 先移动
            await (0, fs_extra_1.move)(source, target, options);
            return;
        }
        // assets/scripts/scripts -> assets/scripts 直接操作会报错，需要分次执行
        // 清空临时目录
        await (0, fs_extra_1.remove)((0, path_1.join)(tempDir, relativePath));
        await (0, fs_extra_1.remove)((0, path_1.join)(tempDir, relativePath) + '.meta');
        // 先移动到临时目录
        await (0, fs_extra_1.move)(source + '.meta', (0, path_1.join)(tempDir, relativePath) + '.meta', { overwrite: true }); // meta 先移动
        await (0, fs_extra_1.move)(source, (0, path_1.join)(tempDir, relativePath), { overwrite: true });
        // 再移动到目标目录
        await (0, fs_extra_1.move)((0, path_1.join)(tempDir, relativePath) + '.meta', target + '.meta', { overwrite: true }); // meta 先移动
        await (0, fs_extra_1.move)((0, path_1.join)(tempDir, relativePath), target, options);
    }
    catch (error) {
        console.error(`asset db moveFile from ${source} -> ${target} fail!`);
        console.error(error);
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoib3BlcmF0aW9uLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvYXNzZXRzL21hbmFnZXIvb3BlcmF0aW9uLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7QUFBQTs7R0FFRzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBdWJILDRCQTZCQztBQWxkRCw4Q0FBcUU7QUFDckUsdUNBQWtFO0FBQ2xFLCtCQUE4RTtBQUk5RSxtRUFBMEM7QUFDMUMsb0NBQTRFO0FBQzVFLDBEQUF3QztBQUN4QyxvRUFBa0Q7QUFDbEQsMkRBQW1DO0FBQ25DLG9EQUFpQztBQUNqQyw2REFBcUM7QUFDckMsb0RBQWtDO0FBQ2xDLGtEQUFtRDtBQUNuRCwrQ0FBaUM7QUFFakMsTUFBTSxjQUFlLFNBQVEsZ0JBQVk7SUFFckM7O09BRUc7SUFDSCxjQUFjLENBQUMsS0FBYTtRQUN4QixJQUFJLEtBQUssQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLFFBQVEsRUFBRSxDQUFDO1lBQ2xDLE1BQU0sSUFBSSxLQUFLLENBQUMsR0FBRyxjQUFJLENBQUMsQ0FBQyxDQUFDLDJCQUEyQixDQUFDLGFBQWEsS0FBSyxDQUFDLEdBQUcsRUFBRSxDQUFDLENBQUM7UUFDcEYsQ0FBQztJQUNMLENBQUM7SUFFRCxZQUFZLENBQUMsSUFBWTtRQUNyQixJQUFJLENBQUMsSUFBQSxxQkFBVSxFQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDcEIsTUFBTSxJQUFJLEtBQUssQ0FBQyxRQUFRLElBQUksYUFBYSxDQUFDLENBQUM7UUFDL0MsQ0FBQztJQUNMLENBQUM7SUFDRDs7Ozs7T0FLRztJQUNILGVBQWUsQ0FBQyxJQUFZLEVBQUUsTUFBNkI7UUFDdkQsSUFBSSxJQUFBLHFCQUFVLEVBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFLENBQUM7WUFDekMsSUFBSSxNQUFNLEVBQUUsTUFBTSxFQUFFLENBQUM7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g+eUqCBhc3NldE1hbmFnZXIvYXNzZXREQi9hc3NldEhhbmRsZXIg562J5qih5Z2XXG4gKi9cblxuaW1wb3J0IHsgcmVmcmVzaCwgcmVpbXBvcnQsIHF1ZXJ5VXJsLCBBc3NldCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYic7XG5pbXBvcnQgeyBjb3B5LCBtb3ZlLCByZW1vdmUsIHJlbmFtZSwgZXhpc3RzU3luYyB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGlzQWJzb2x1dGUsIGRpcm5hbWUsIGJhc2VuYW1lLCBqb2luLCByZWxhdGl2ZSwgZXh0bmFtZSB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgSU1vdmVPcHRpb25zIH0gZnJvbSAnLi4vQHR5cGVzL3ByaXZhdGUnO1xuaW1wb3J0IHsgSUFzc2V0LCBDcmVhdGVBc3NldE9wdGlvbnMsIElFeHBvcnRPcHRpb25zLCBJRXhwb3J0RGF0YSwgQ3JlYXRlQXNzZXRCeVR5cGVPcHRpb25zLCBJQ3JlYXRlTWVudUluZm8gfSBmcm9tICcuLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IEFzc2V0T3BlcmF0aW9uT3B0aW9uLCBBc3NldFVzZXJEYXRhTWFwLCBJQXNzZXRJbmZvLCBJQXNzZXRNZXRhLCBJU3VwcG9ydENyZWF0ZVR5cGUgfSBmcm9tICcuLi9AdHlwZXMvcHVibGljJztcbmltcG9ydCBhc3NldENvbmZpZyBmcm9tICcuLi9hc3NldC1jb25maWcnO1xuaW1wb3J0IHsgdXJsMnBhdGgsIGVuc3VyZU91dHB1dERhdGEsIHVybDJ1dWlkLCByZW1vdmVGaWxlIH0gZnJvbSAnLi4vdXRpbHMnO1xuaW1wb3J0IGFzc2V0REJNYW5hZ2VyIGZyb20gJy4vYXNzZXQtZGInO1xuaW1wb3J0IGFzc2V0SGFuZGxlck1hbmFnZXIgZnJvbSAnLi9hc3NldC1oYW5kbGVyJztcbmltcG9ydCBpMThuIGZyb20gJy4uLy4uL2Jhc2UvaTE4bic7XG5pbXBvcnQgYXNzZXRRdWVyeSBmcm9tICcuL3F1ZXJ5JztcbmltcG9ydCB1dGlscyBmcm9tICcuLi8uLi9iYXNlL3V0aWxzJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRzJztcbmltcG9ydCB7IG1lcmdlTWV0YSB9IGZyb20gJy4uL2Fzc2V0LWhhbmRsZXIvdXRpbHMnO1xuaW1wb3J0ICogYXMgbG9kYXNoIGZyb20gJ2xvZGFzaCc7XG5cbmNsYXNzIEFzc2V0T3BlcmF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyIHtcblxuICAgIC8qKlxuICAgICAqIOajgOafpeS4gOS4qui1hOa6kOaWh+S7tuWkueaYr+WQpuS4uuWPquivu1xuICAgICAqL1xuICAgIF9jaGVja1JlYWRvbmx5KGFzc2V0OiBJQXNzZXQpIHtcbiAgICAgICAgaWYgKGFzc2V0Ll9hc3NldERCLm9wdGlvbnMucmVhZG9ubHkpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgJHtpMThuLnQoJ2Fzc2V0cy5vcGVyYXRpb24ucmVhZG9ubHknKX0gXFxuICB1cmw6ICR7YXNzZXQudXJsfWApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgX2NoZWNrRXhpc3RzKHBhdGg6IHN0cmluZykge1xuICAgICAgICBpZiAoIWV4aXN0c1N5bmMocGF0aCkpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgZmlsZSAke3BhdGh9IG5vdCBleGlzdHNgKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiDmo4Dmn6XmmK/lkKblrZjlnKjmlofku7bvvIzlpoLmnpzlrZjlnKjliJnmoLnmja7pgInpobnlhrPlrprmmK/lkKbopobnm5bmiJbph43lkb3lkI1cbiAgICAgKiBAcGFyYW0gcGF0aCBcbiAgICAgKiBAcGFyYW0gb3B0aW9uIFxuICAgICAqIEByZXR1cm5zIOi/lOWbnuaWsOeahOaWh+S7tui3r+W+hFxuICAgICAqL1xuICAgIF9jaGVja092ZXJ3cml0ZShwYXRoOiBzdHJpbmcsIG9wdGlvbj86IEFzc2V0T3BlcmF0aW9uT3B0aW9uKSB7XG4gICAgICAgIGlmIChleGlzdHNTeW5jKHBhdGgpICYmICFvcHRpb24/Lm92ZXJ3cml0ZSkge1xuICAgICAgICAgICAgaWYgKG9wdGlvbj8ucmVuYW1lKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHV0aWxzLkZpbGUuZ2V0TmFtZShwYXRoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgZmlsZSAke3BhdGh9IGFscmVhZHkgZXhpc3RzLCBwbGVhc2UgdXNlIG92ZXJ3cml0ZSBvcHRpb24gdG8gb3ZlcndyaXRlIGl0IG9yIHVzZSByZW5hbWUgb3B0aW9uIHRvIGF1dG8gcmVuYW1lIGl0IGZpcnN0LmApO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBwYXRoO1xuICAgIH1cblxuICAgIGFzeW5jIHNhdmVBc3NldE1ldGEodXVpZDogc3RyaW5nLCBtZXRhOiBJQXNzZXRNZXRhLCBhc3NldD86IElBc3NldCkge1xuICAgICAgICAvLyDkuI3og73kuLrmlbDnu4RcbiAgICAgICAgaWYgKFxuICAgICAgICAgICAgdHlwZW9mIG1ldGEgIT09ICdvYmplY3QnXG4gICAgICAgICAgICB8fCBBcnJheS5pc0FycmF5KG1ldGEpXG4gICAgICAgICkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBTYXZlIG1ldGEgZmFpbGVkKCR7dXVpZH0pOiBUaGUgbWV0YSBtdXN0IGJlIGFuIE9iamVjdCBzdHJpbmdgKTtcbiAgICAgICAgfVxuICAgICAgICBhc3NldCA9IGFzc2V0IHx8IGFzc2V0UXVlcnkucXVlcnlBc3NldCh1dWlkKSE7XG4gICAgICAgIG1lcmdlTWV0YShhc3NldC5tZXRhLCBtZXRhKTtcbiAgICAgICAgYXdhaXQgYXNzZXQuc2F2ZSgpOyAvLyDov5nph4zmiY3mmK/lsIbmlbDmja7kv53lrZjliLAgLm1ldGEg5paH5Lu2XG4gICAgICAgIGF3YWl0IGFzc2V0Ll9hc3NldERCLnJlaW1wb3J0KGFzc2V0LnV1aWQpO1xuICAgIH1cblxuICAgIGFzeW5jIHVwZGF0ZVVzZXJEYXRhPFQgZXh0ZW5kcyBrZXlvZiBBc3NldFVzZXJEYXRhTWFwID0gJ3Vua25vd24nPih1dWlkT3JVUkxPclBhdGg6IHN0cmluZywgcGF0aDogc3RyaW5nLCB2YWx1ZTogYW55KTogUHJvbWlzZTxBc3NldFVzZXJEYXRhTWFwW1RdPiB7XG4gICAgICAgIGNvbnN0IGFzc2V0ID0gYXNzZXRRdWVyeS5xdWVyeUFzc2V0KHV1aWRPclVSTE9yUGF0aCk7XG4gICAgICAgIGlmICghYXNzZXQpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYGNhbiBub3QgZmluZCBhc3NldCAke3V1aWRPclVSTE9yUGF0aH1gKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBsb2Rhc2guc2V0KGFzc2V0Py5tZXRhLnVzZXJEYXRhLCBwYXRoLCB2YWx1ZSk7XG4gICAgICAgIGF3YWl0IGFzc2V0LnNhdmUoKTtcbiAgICAgICAgcmV0dXJuIGFzc2V0Py5tZXRhLnVzZXJEYXRhO1xuICAgIH1cblxuICAgIGFzeW5jIHNhdmVBc3NldCh1dWlkT3JVUkxPclBhdGg6IHN0cmluZywgY29udGVudDogc3RyaW5nIHwgQnVmZmVyKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0ID0gYXNzZXRRdWVyeS5xdWVyeUFzc2V0KHV1aWRPclVSTE9yUGF0aCk7XG4gICAgICAgIGlmICghYXNzZXQpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgJHtpMThuLnQoJ2Fzc2V0cy5zYXZlX2Fzc2V0LmZhaWwuYXNzZXQnKX1gKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoYXNzZXQuX2Fzc2V0REIub3B0aW9ucy5yZWFkb25seSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLm9wZXJhdGlvbi5yZWFkb25seScpfSBcXG4gIHVybDogJHthc3NldC51cmx9YCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNvbnRlbnQgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLnNhdmVfYXNzZXQuZmFpbC5jb250ZW50Jyl9YCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFhc3NldC5zb3VyY2UpIHtcbiAgICAgICAgICAgIC8vIOS4jeWtmOWcqOa6kOaWh+S7tueahOi1hOa6kOaXoOazleS/neWtmFxuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLnNhdmVfYXNzZXQuZmFpbC51dWlkJyl9YCk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCByZXMgPSBhd2FpdCBhc3NldEhhbmRsZXJNYW5hZ2VyLnNhdmVBc3NldChhc3NldCwgY29udGVudCk7XG4gICAgICAgIGlmIChyZXMpIHtcbiAgICAgICAgICAgIGF3YWl0IGFzc2V0Ll9hc3NldERCLnJlaW1wb3J0KGFzc2V0LnV1aWQpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChhc3NldCAmJiAoIWFzc2V0LmltcG9ydGVkIHx8IGFzc2V0LmludmFsaWQpKSB7XG4gICAgICAgICAgICB0aHJvdyBhc3NldC5pbXBvcnRFcnJvciB8fCBuZXcgRXJyb3IoYFNhdmUgYXNzZXQgJHthc3NldC5zb3VyY2V9IGZhaWxlZGApO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBhc3NldFF1ZXJ5LmVuY29kZUFzc2V0KGFzc2V0KTtcbiAgICB9XG5cbiAgICBjaGVja1ZhbGlkVXJsKHVybE9yUGF0aDogc3RyaW5nKSB7XG4gICAgICAgIGlmICghdXJsT3JQYXRoLnN0YXJ0c1dpdGgoJ2RiOi8vJykpIHtcbiAgICAgICAgICAgIHVybE9yUGF0aCA9IGFzc2V0UXVlcnkucXVlcnlVcmwodXJsT3JQYXRoKTtcbiAgICAgICAgICAgIGlmICghdXJsT3JQYXRoKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLm9wZXJhdGlvbi5pbnZhbGlkX3VybCcpfSBcXG4gIHVybDogJHt1cmxPclBhdGh9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBkYk5hbWUgPSB1cmxPclBhdGguc3BsaXQoJy8nKS5maWx0ZXIoQm9vbGVhbilbMV07XG4gICAgICAgIGNvbnN0IGRiSW5mbyA9IGFzc2V0REJNYW5hZ2VyLmFzc2V0REJJbmZvW2RiTmFtZV07XG5cbiAgICAgICAgaWYgKCFkYkluZm8gfHwgZGJJbmZvLnJlYWRvbmx5KSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYCR7aTE4bi50KCdhc3NldHMub3BlcmF0aW9uLnJlYWRvbmx5Jyl9IFxcbiAgdXJsOiAke3VybE9yUGF0aH1gKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGFzeW5jIGNyZWF0ZUFzc2V0KG9wdGlvbnM6IENyZWF0ZUFzc2V0T3B0aW9ucykge1xuICAgICAgICBpZiAoIW9wdGlvbnMudGFyZ2V0IHx8IHR5cGVvZiBvcHRpb25zLnRhcmdldCAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgQ2Fubm90IGNyZWF0ZSBhc3NldCBiZWNhdXNlIG9wdGlvbnMudGFyZ2V0IGlzIHJlcXVpcmVkLmApO1xuICAgICAgICB9XG4gICAgICAgIC8vIOWIpOaWreebruagh+i3r+W+hOaYr+WQpuS4uuWPquivu1xuICAgICAgICB0aGlzLmNoZWNrVmFsaWRVcmwob3B0aW9ucy50YXJnZXQpO1xuICAgICAgICBpZiAoIWlzQWJzb2x1dGUob3B0aW9ucy50YXJnZXQpKSB7XG4gICAgICAgICAgICBvcHRpb25zLnRhcmdldCA9IHVybDJwYXRoKG9wdGlvbnMudGFyZ2V0KTtcbiAgICAgICAgfVxuICAgICAgICBvcHRpb25zLnRhcmdldCA9IHRoaXMuX2NoZWNrT3ZlcndyaXRlKG9wdGlvbnMudGFyZ2V0LCBvcHRpb25zKTtcbiAgICAgICAgY29uc3QgYXNzZXRQYXRoID0gYXdhaXQgYXNzZXRIYW5kbGVyTWFuYWdlci5jcmVhdGVBc3NldChvcHRpb25zKTtcbiAgICAgICAgYXdhaXQgdGhpcy5yZWZyZXNoQXNzZXQoYXNzZXRQYXRoKTtcbiAgICAgICAgY29uc3QgYXNzZXQgPSBhc3NldFF1ZXJ5LnF1ZXJ5QXNzZXQoYXNzZXRQYXRoKTtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBDcmVhdGUgYXNzZXQgaW4gJHtvcHRpb25zLnRhcmdldH0gZmFpbGVkYCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGFzc2V0ICYmICghYXNzZXQuaW1wb3J0ZWQgfHwgYXNzZXQuaW52YWxpZCkpIHtcbiAgICAgICAgICAgIHRocm93IGFzc2V0LmltcG9ydEVycm9yIHx8IG5ldyBFcnJvcihgQ3JlYXRlIGFzc2V0IGluICR7b3B0aW9ucy50YXJnZXR9IGZhaWxlZGApO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBhc3NldFF1ZXJ5LmVuY29kZUFzc2V0KGFzc2V0KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmoLnmja7nsbvlnovliJvlu7rotYTmupBcbiAgICAgKiBAcGFyYW0gdHlwZSBcbiAgICAgKiBAcGFyYW0gZGlyT3JVcmwg55uu5qCH55uu5b2VXG4gICAgICogQHBhcmFtIGJhc2VOYW1lIOWfuuehgOWQjeensFxuICAgICAqIEBwYXJhbSBvcHRpb25zIFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIGFzeW5jIGNyZWF0ZUFzc2V0QnlUeXBlKHR5cGU6IElTdXBwb3J0Q3JlYXRlVHlwZSwgZGlyT3JVcmw6IHN0cmluZywgYmFzZU5hbWU6IHN0cmluZywgb3B0aW9ucz86IENyZWF0ZUFzc2V0QnlUeXBlT3B0aW9ucykge1xuICAgICAgICBjb25zdCBjcmVhdGVNZW51cyA9IGF3YWl0IGFzc2V0SGFuZGxlck1hbmFnZXIuZ2V0Q3JlYXRlTWVudUJ5TmFtZSh0eXBlKTtcbiAgICAgICAgaWYgKCFjcmVhdGVNZW51cy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgQ2FuIG5vdCBzdXBwb3J0IGNyZWF0ZSB0eXBlOiAke3R5cGV9YCk7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IGRpciA9IGRpck9yVXJsO1xuICAgICAgICBpZiAoZGlyT3JVcmwuc3RhcnRzV2l0aCgnZGI6Ly8nKSkge1xuICAgICAgICAgICAgZGlyID0gdXJsMnBhdGgoZGlyT3JVcmwpO1xuICAgICAgICB9XG4gICAgICAgIGxldCBjcmVhdGVJbmZvOiB1bmRlZmluZWQgfCBJQ3JlYXRlTWVudUluZm8gPSBjcmVhdGVNZW51c1swXTtcbiAgICAgICAgaWYgKGNyZWF0ZU1lbnVzLmxlbmd0aCA+IDEgJiYgb3B0aW9ucz8udGVtcGxhdGVOYW1lKSB7XG4gICAgICAgICAgICBjcmVhdGVJbmZvID0gY3JlYXRlTWVudXMuZmluZCgobWVudSkgPT4gbWVudS5uYW1lID09PSBvcHRpb25zLnRlbXBsYXRlTmFtZSk7XG4gICAgICAgICAgICBpZiAoIWNyZWF0ZUluZm8pIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYENhbiBub3QgZmluZCB0ZW1wbGF0ZTogJHtvcHRpb25zLnRlbXBsYXRlTmFtZX1gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb25zdCBleHROYW1lID0gZXh0bmFtZShjcmVhdGVJbmZvLmZ1bGxGaWxlTmFtZSk7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IGpvaW4oZGlyLCBiYXNlTmFtZSArIGV4dE5hbWUpO1xuXG4gICAgICAgIHJldHVybiBhd2FpdCB0aGlzLmNyZWF0ZUFzc2V0KHtcbiAgICAgICAgICAgIGhhbmRsZXI6IGNyZWF0ZUluZm8uaGFuZGxlcixcbiAgICAgICAgICAgIHRhcmdldCxcbiAgICAgICAgICAgIG92ZXJ3cml0ZTogb3B0aW9ucz8ub3ZlcndyaXRlID8/IGZhbHNlLFxuICAgICAgICAgICAgdGVtcGxhdGU6IGNyZWF0ZUluZm8udGVtcGxhdGUsXG4gICAgICAgICAgICBjb250ZW50OiBvcHRpb25zPy5jb250ZW50LFxuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDku47pobnnm67lpJbmi7fotJ3lr7zlhaXotYTmupDov5vmnaVcbiAgICAgKiBAcGFyYW0gc291cmNlIFxuICAgICAqIEBwYXJhbSB0YXJnZXQgXG4gICAgICogQHBhcmFtIG9wdGlvbnMgXG4gICAgICovXG4gICAgYXN5bmMgaW1wb3J0QXNzZXQoc291cmNlOiBzdHJpbmcsIHRhcmdldDogc3RyaW5nLCBvcHRpb25zPzogQXNzZXRPcGVyYXRpb25PcHRpb24pOiBQcm9taXNlPElBc3NldEluZm9bXT4ge1xuICAgICAgICBpZiAodGFyZ2V0LnN0YXJ0c1dpdGgoJ2RiOi8vJykpIHtcbiAgICAgICAgICAgIHRhcmdldCA9IHVybDJwYXRoKHRhcmdldCk7XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgY29weShzb3VyY2UsIHRhcmdldCwgb3B0aW9ucyk7XG4gICAgICAgIGF3YWl0IHRoaXMucmVmcmVzaEFzc2V0KHRhcmdldCk7XG4gICAgICAgIGNvbnN0IGFzc2V0SW5mbyA9IGFzc2V0UXVlcnkucXVlcnlBc3NldEluZm8odGFyZ2V0KTtcbiAgICAgICAgaWYgKCFhc3NldEluZm8pIHtcbiAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIWFzc2V0SW5mby5pc0RpcmVjdG9yeSkge1xuICAgICAgICAgICAgcmV0dXJuIFthc3NldEluZm9dO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBhc3NldFF1ZXJ5LnF1ZXJ5QXNzZXRJbmZvcyh7XG4gICAgICAgICAgICBwYXR0ZXJuOiBgJHthc3NldEluZm8udXJsfS8qKi8qYFxuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnlJ/miJDlr7zlh7rmlbDmja7mjqXlj6PvvIzkuLvopoHnlKjkuo7vvJrpooTop4jjgIHmnoTlu7rpmLbmrrVcbiAgICAgKiBAcGFyYW0gYXNzZXQgXG4gICAgICogQHBhcmFtIG9wdGlvbnMgXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYXN5bmMgZ2VuZXJhdGVFeHBvcnREYXRhKGFzc2V0OiBBc3NldCwgb3B0aW9ucz86IElFeHBvcnRPcHRpb25zKTogUHJvbWlzZTxJRXhwb3J0RGF0YSB8IG51bGw+IHtcbiAgICAgICAgLy8gMy44LjMg5Lul5LiK54mI5pys77yM6LWE5rqQ5a+85YWl5ZCO55qE5pWw5o2u5bCG5Lya6K6w5b2V5ZyoIGFzc2V0Lm91dHB1dERhdGEg5a2X5q615YaF6YOoXG4gICAgICAgIGxldCBvdXRwdXREYXRhOiBJRXhwb3J0RGF0YSA9IGFzc2V0LmdldERhdGEoJ291dHB1dCcpO1xuICAgICAgICBpZiAob3V0cHV0RGF0YSAmJiAhb3B0aW9ucykge1xuICAgICAgICAgICAgcmV0dXJuIG91dHB1dERhdGE7XG4gICAgICAgIH1cbiAgICAgICAgLy8gMS7kvJjlhYjosIPnlKjotYTmupDlpITnkIblmajlhoXnmoTlr7zlh7rpgLvovpFcbiAgICAgICAgLy8g6ZyA6KaB5rOo5oSP77yM55Sx5LqO5pyJ57G75Ly855qE55So5rOV77yM5Zug6ICMIGFzc2V0TWFuYWdlciDlj6rog73lnKjmnoTlu7rpmLbmrrXkvb/nlKjvvIzml6Dms5XlnKjnu5notYTmupDlpITnkIblmajlhoXosIPnlKhcbiAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGFzc2V0SGFuZGxlck1hbmFnZXIuZ2VuZXJhdGVFeHBvcnREYXRhKGFzc2V0LCBvcHRpb25zKTtcbiAgICAgICAgaWYgKGRhdGEpIHtcbiAgICAgICAgICAgIHJldHVybiBkYXRhO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gMi4g6buY6K6k55qE5a+85Ye65rWB56iLXG4gICAgICAgIC8vIDIuMSDml6Dluo/liJfljJbmlbDmja7nmoTvvIzop4bkuLrlvJXmk47ov5DooYzml7bml6Dms5XmlK/mjIHnmoTotYTmupDvvIzkuI3lr7zlh7pcbiAgICAgICAgaWYgKCFhc3NldC5tZXRhLmZpbGVzLmluY2x1ZGVzKCcuanNvbicpICYmICFhc3NldC5tZXRhLmZpbGVzLmluY2x1ZGVzKCcuY2NvbmInKSkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgb3V0cHV0RGF0YSA9IGVuc3VyZU91dHB1dERhdGEoYXNzZXQpO1xuXG4gICAgICAgIC8vIDIuMiDml6DlhbfkvZPnmoTlr7zlh7rpgInpobnmiJbogIXlr7zlh7rkv6Hmga/lhoXkuI3ljIXlkKvluo/liJfljJbmlbDmja7vvIzliJnkvb/nlKjpu5jorqTnmoTlr7zlh7rkv6Hmga/ljbPlj69cbiAgICAgICAgaWYgKCFvcHRpb25zIHx8ICFvdXRwdXREYXRhLm5hdGl2ZSkge1xuICAgICAgICAgICAgcmV0dXJuIG91dHB1dERhdGE7XG4gICAgICAgIH1cblxuICAgICAgICAvLyAyLjMgVE9ETyDmoLnmja7kuI3lkIznmoQgb3B0aW9ucyDmnaHku7bnlJ/miJDkuI3lkIznmoTluo/liJfljJbnu5PmnpxcbiAgICAgICAgLy8gY29uc3QgY2FjaGVQYXRoID0gYXNzZXRPdXRwdXRQYXRoQ2FjaGUucXVlcnkoYXNzZXQudXVpZCwgb3B0aW9ucyk7XG4gICAgICAgIC8vIGlmICghY2FjaGVQYXRoKSB7XG4gICAgICAgIC8vICAgICBjb25zdCBhc3NldERhdGEgPSBhd2FpdCBzZXJpYWxpemVDb21waWxlZChhc3NldCwgb3B0aW9ucyk7XG4gICAgICAgIC8vICAgICBhd2FpdCBvdXRwdXRGaWxlKG91dHB1dERhdGEuaW1wb3J0LnBhdGgsIGFzc2V0RGF0YSk7XG4gICAgICAgIC8vICAgICBhd2FpdCBhc3NldE91dHB1dFBhdGhDYWNoZS5hZGQoYXNzZXQsIG9wdGlvbnMsIG91dHB1dERhdGEuaW1wb3J0LnBhdGgpO1xuICAgICAgICAvLyB9IGVsc2Uge1xuICAgICAgICAvLyAgICAgb3V0cHV0RGF0YS5pbXBvcnQucGF0aCA9IGNhY2hlUGF0aDtcbiAgICAgICAgLy8gfVxuXG4gICAgICAgIC8vIGFzc2V0LnNldERhdGEoJ291dHB1dCcsIG91dHB1dERhdGEpO1xuICAgICAgICByZXR1cm4gb3V0cHV0RGF0YTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmi7fotJ3nlJ/miJDlr7zlhaXmlofku7bliLDmnIDnu4jnm67moIflnLDlnYDvvIzkuLvopoHnlKjkuo7vvJrmnoTlu7rpmLbmrrVcbiAgICAgKiBAcGFyYW0gaGFuZGxlclxuICAgICAqIEBwYXJhbSBzcmNcbiAgICAgKiBAcGFyYW0gZGVzdFxuICAgICAqIEByZXR1cm5zXG4gICAgICovXG4gICAgYXN5bmMgb3V0cHV0RXhwb3J0RGF0YShoYW5kbGVyOiBzdHJpbmcsIHNyYzogSUV4cG9ydERhdGEsIGRlc3Q6IElFeHBvcnREYXRhKSB7XG4gICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGFzc2V0SGFuZGxlck1hbmFnZXIub3V0cHV0RXhwb3J0RGF0YShoYW5kbGVyLCBzcmMsIGRlc3QpO1xuICAgICAgICBpZiAoIXJlcykge1xuICAgICAgICAgICAgYXdhaXQgY29weShzcmMuaW1wb3J0LnBhdGgsIGRlc3QuaW1wb3J0LnBhdGgpO1xuICAgICAgICAgICAgaWYgKHNyYy5uYXRpdmUgJiYgZGVzdC5uYXRpdmUpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBuYXRpdmVTcmM6IHN0cmluZ1tdID0gT2JqZWN0LnZhbHVlcyhzcmMubmF0aXZlKTtcbiAgICAgICAgICAgICAgICBjb25zdCBuYXRpdmVEZXN0OiBzdHJpbmdbXSA9IE9iamVjdC52YWx1ZXMoZGVzdC5uYXRpdmUpO1xuICAgICAgICAgICAgICAgIGF3YWl0IFByb21pc2UuYWxsKG5hdGl2ZVNyYy5tYXAoKHBhdGgsIGkpID0+IGNvcHkocGF0aCwgbmF0aXZlRGVzdFtpXSkpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOWIt+aWsOafkOS4qui1hOa6kOaIluaYr+i1hOa6kOebruW9lVxuICAgICAqIEBwYXJhbSBwYXRoT3JVcmxPclVVSUQgXG4gICAgICogQHJldHVybnMgYm9vbGVhblxuICAgICAqL1xuICAgIGFzeW5jIHJlZnJlc2hBc3NldChwYXRoT3JVcmxPclVVSUQ6IHN0cmluZyk6IFByb21pc2U8bnVtYmVyPiB7XG4gICAgICAgIC8vIOWwhuWunumZheeahOWIt+aWsOS7u+WKoeWhnuWIsCBkYiDnrqHnkIblmajnmoTpmJ/liJflhoXnrYnlvoXmiafooYxcbiAgICAgICAgcmV0dXJuIGF3YWl0IGFzc2V0REJNYW5hZ2VyLmFkZFRhc2sodGhpcy5fcmVmcmVzaEFzc2V0LmJpbmQodGhpcyksIFtwYXRoT3JVcmxPclVVSURdKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIF9yZWZyZXNoQXNzZXQocGF0aE9yVXJsT3JVVUlEOiBzdHJpbmcsIGF1dG9SZWZyZXNoRGlyID0gdHJ1ZSk6IFByb21pc2U8bnVtYmVyPiB7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IHJlZnJlc2gocGF0aE9yVXJsT3JVVUlEKTtcbiAgICAgICAgaWYgKHJlc3VsdCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYGNhbiBub3QgZmluZCBhc3NldCAke3BhdGhPclVybE9yVVVJRH1gKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoYXV0b1JlZnJlc2hEaXIpIHtcbiAgICAgICAgICAgIC8vIEhBQ0sg5p+Q5Lqb5oOF5Ya15LiL5a+85YWl5Y6f5aeL6LWE5rqQ5ZCO77yM5paH5Lu25aS555qEIG10aW1lIOS8muWPkeeUn+WPmOWMlu+8jOWvvOiHtOi1hOa6kOmHj+Wkp+eahOaDheWGteS4i+S4i+asoeiOt+W+l+eEpueCueiHquWKqOWIt+aWsOaXtuS8muacieesrOS6jOasoeeahOaWh+S7tuWkueWkp+aJuemHj+WIt+aWsFxuICAgICAgICAgICAgLy8g55So6L+b5YWl6Zif5YiX55qE5pa55byP5omN6IO95L+d6ZqcIHBhdXNlIOetieacuuWItuS4jeS8muiiq+W9seWTjVxuICAgICAgICAgICAgYXNzZXREQk1hbmFnZXIuYWRkVGFzayhhc3NldERCTWFuYWdlci5hdXRvUmVmcmVzaEFzc2V0TGF6eS5iaW5kKGFzc2V0REJNYW5hZ2VyKSwgW2Rpcm5hbWUocGF0aE9yVXJsT3JVVUlEKV0pO1xuICAgICAgICB9XG4gICAgICAgIC8vIHRoaXMuYXV0b1JlZnJlc2hBc3NldExhenkoZGlybmFtZShwYXRoT3JVcmxPclVVSUQpKTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgcmVmcmVzaCBhc3NldCAke2Rpcm5hbWUocGF0aE9yVXJsT3JVVUlEKX0gc3VjY2Vzc2ApO1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOmHjeaWsOWvvOWFpeafkOS4qui1hOa6kFxuICAgICAqIEBwYXJhbSBwYXRoT3JVcmxPclVVSUQgXG4gICAgICogQHJldHVybnMgXG4gICAgICovXG4gICAgYXN5bmMgcmVpbXBvcnRBc3NldChwYXRoT3JVcmxPclVVSUQ6IHN0cmluZyk6IFByb21pc2U8SUFzc2V0SW5mbz4ge1xuICAgICAgICByZXR1cm4gYXdhaXQgYXNzZXREQk1hbmFnZXIuYWRkVGFzayh0aGlzLl9yZWltcG9ydEFzc2V0LmJpbmQodGhpcyksIFtwYXRoT3JVcmxPclVVSURdKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIF9yZWltcG9ydEFzc2V0KHBhdGhPclVybE9yVVVJRDogc3RyaW5nKTogUHJvbWlzZTxJQXNzZXRJbmZvPiB7XG4gICAgICAgIC8vIOW6leWxgueahCByZWltcG9ydCDkuI3mlK/mjIHlrZDotYTmupDnmoQgdXJsIOaUueS4uuS9v+eUqCB1dWlkIOmHjeaWsOWvvOWFpVxuICAgICAgICBpZiAocGF0aE9yVXJsT3JVVUlELnN0YXJ0c1dpdGgoJ2RiOi8vJykpIHtcbiAgICAgICAgICAgIHBhdGhPclVybE9yVVVJRCA9IHVybDJ1dWlkKHBhdGhPclVybE9yVVVJRCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXNzZXQgPSBhd2FpdCByZWltcG9ydChwYXRoT3JVcmxPclVVSUQpO1xuICAgICAgICBpZiAoIWFzc2V0KSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYOaXoOazleaJvuWIsOi1hOa6kCAke3BhdGhPclVybE9yVVVJRH0sIOivt+ajgOafpeWPguaVsOaYr+WQpuato+ehrmApO1xuICAgICAgICB9XG4gICAgICAgIGlmIChhc3NldCAmJiAoIWFzc2V0LmltcG9ydGVkIHx8IGFzc2V0LmludmFsaWQpKSB7XG4gICAgICAgICAgICB0aHJvdyBhc3NldC5pbXBvcnRFcnJvciB8fCBuZXcgRXJyb3IoYFJlaW1wb3J0IGFzc2V0ICR7YXNzZXQuc291cmNlfSBmYWlsZWRgKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gYXNzZXRRdWVyeS5lbmNvZGVBc3NldChhc3NldCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog56e75Yqo6LWE5rqQXG4gICAgICogQHBhcmFtIHNvdXJjZSDmupDmlofku7bnmoQgdXJsIOaIluiAhee7neWvuei3r+W+hCBkYjovL2Fzc2V0cy9hYmMudHh0XG4gICAgICogQHBhcmFtIHRhcmdldCDnm67moIcgdXJsIOaIluiAhee7neWvuei3r+W+hCBkYjovL2Fzc2V0cy9hLnR4dFxuICAgICAqIEBwYXJhbSBvcHRpb24g5a+85YWl6LWE5rqQ55qE5Y+C5pWwIHsgb3ZlcndyaXRlLCB4eHgsIHJlbmFtZSB9XG4gICAgICogQHJldHVybnMge1Byb21pc2U8SUFzc2V0SW5mbyB8IG51bGw+fVxuICAgICAqL1xuICAgIGFzeW5jIG1vdmVBc3NldChzb3VyY2U6IHN0cmluZywgdGFyZ2V0OiBzdHJpbmcsIG9wdGlvbj86IEFzc2V0T3BlcmF0aW9uT3B0aW9uKSB7XG4gICAgICAgIHJldHVybiBhd2FpdCBhc3NldERCTWFuYWdlci5hZGRUYXNrKHRoaXMuX21vdmVBc3NldC5iaW5kKHRoaXMpLCBbc291cmNlLCB0YXJnZXQsIG9wdGlvbl0pO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgX21vdmVBc3NldChzb3VyY2U6IHN0cmluZywgdGFyZ2V0OiBzdHJpbmcsIG9wdGlvbj86IEFzc2V0T3BlcmF0aW9uT3B0aW9uKSB7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYHN0YXJ0IG1vdmUgYXNzZXQgZnJvbSAke3NvdXJjZX0gLT4gJHt0YXJnZXR9Li4uYCk7XG4gICAgICAgIGlmICh0YXJnZXQuc3RhcnRzV2l0aCgnZGI6Ly8nKSkge1xuICAgICAgICAgICAgdGFyZ2V0ID0gdXJsMnBhdGgodGFyZ2V0KTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhc3NldCA9IGFzc2V0UXVlcnkucXVlcnlBc3NldChzb3VyY2UpO1xuICAgICAgICBpZiAoIWFzc2V0KSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYGFzc2V0IGluIHNvdXJjZSBmaWxlICR7c291cmNlfSBub3QgZXhpc3RzYCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5fY2hlY2tSZWFkb25seShhc3NldCk7XG4gICAgICAgIHNvdXJjZSA9IGFzc2V0LnNvdXJjZTtcbiAgICAgICAgdGFyZ2V0ID0gdGhpcy5fY2hlY2tPdmVyd3JpdGUodGFyZ2V0LCBvcHRpb24pO1xuICAgICAgICBhd2FpdCBtb3ZlRmlsZShzb3VyY2UsIHRhcmdldCwgb3B0aW9uKTtcblxuICAgICAgICBjb25zdCB1cmwgPSBxdWVyeVVybCh0YXJnZXQpO1xuICAgICAgICBjb25zdCByZWcgPSAvZGI6XFwvXFwvW14vXSsvLmV4ZWModXJsKTtcbiAgICAgICAgLy8g5bi46KeE55qE6LWE5rqQ56e75Yqo77ya5pyf5pyb5Y+q5pyJIGNoYW5nZSDmtojmga9cbiAgICAgICAgaWYgKHJlZyAmJiByZWdbMF0gJiYgdXJsLnN0YXJ0c1dpdGgocmVnWzBdKSkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5yZWZyZXNoQXNzZXQodGFyZ2V0KTtcbiAgICAgICAgICAgIC8vIOWboOS4uuaWh+S7tuiiq+enu+i1sOS5i+WQju+8jOaWh+S7tuWkueeahCBtdGltZSDkvJrlj5jljJbvvIzmiYDku6XopoHkuLvliqjliLfmlrDkuIDmrKHooqvnp7votbDmlofku7bnmoTmlofku7blpLlcbiAgICAgICAgICAgIC8vIOW/hemhu+WcqOebruagh+S9jee9ruaWh+S7tuWIt+aWsOWujOaIkOWQjuWGjeWIt+aWsO+8jOWmguaenOaUvuWIsOWJjemdou+8jOS8muWvvOiHtOWFiOivhuWIq+WIsOaWh+S7tuiiq+WIoOmZpO+8jOinpuWPkSBkZWxldGUg5ZCO5YaN5Y+R6YCBIGFkZFxuICAgICAgICAgICAgYXdhaXQgdGhpcy5yZWZyZXNoQXNzZXQoZGlybmFtZShzb3VyY2UpKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIOi3qOaVsOaNruW6k+enu+WKqOi1hOa6kOaIluiAheimhuebluaTjeS9nOaXtumcgOimgeWFiOWIt+ebruagh+aWh+S7tu+8jOinpuWPkSBkZWxldGUg5ZCO5YaN5Y+R6YCBIGFkZFxuICAgICAgICAgICAgYXdhaXQgdGhpcy5yZWZyZXNoQXNzZXQoc291cmNlKTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMucmVmcmVzaEFzc2V0KHRhcmdldCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgbW92ZSBhc3NldCBmcm9tICR7c291cmNlfSAtPiAke3RhcmdldH0gc3VjY2Vzc2ApO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOmHjeWRveWQjeafkOS4qui1hOa6kFxuICAgICAqIEBwYXJhbSBzb3VyY2UgXG4gICAgICogQHBhcmFtIHRhcmdldCBcbiAgICAgKi9cbiAgICBhc3luYyByZW5hbWVBc3NldChzb3VyY2U6IHN0cmluZywgdGFyZ2V0OiBzdHJpbmcsIG9wdGlvbj86IEFzc2V0T3BlcmF0aW9uT3B0aW9uKSB7XG4gICAgICAgIHJldHVybiBhd2FpdCBhc3NldERCTWFuYWdlci5hZGRUYXNrKHRoaXMuX3JlbmFtZUFzc2V0LmJpbmQodGhpcyksIFtzb3VyY2UsIHRhcmdldCwgb3B0aW9uXSk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhc3luYyBfcmVuYW1lQXNzZXQoc291cmNlOiBzdHJpbmcsIHRhcmdldDogc3RyaW5nLCBvcHRpb24/OiBBc3NldE9wZXJhdGlvbk9wdGlvbikge1xuICAgICAgICBjb25zb2xlLmRlYnVnKGBzdGFydCByZW5hbWUgYXNzZXQgZnJvbSAke3NvdXJjZX0gLT4gJHt0YXJnZXR9Li4uYCk7XG4gICAgICAgIGNvbnN0IGFzc2V0ID0gYXNzZXRRdWVyeS5xdWVyeUFzc2V0KHNvdXJjZSk7XG4gICAgICAgIGlmICghYXNzZXQpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgYXNzZXQgaW4gc291cmNlIGZpbGUgJHtzb3VyY2V9IG5vdCBleGlzdHNgKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLl9jaGVja1JlYWRvbmx5KGFzc2V0KTtcbiAgICAgICAgc291cmNlID0gYXNzZXQuc291cmNlO1xuICAgICAgICB0aGlzLl9jaGVja0V4aXN0cyhzb3VyY2UpO1xuICAgICAgICBpZiAodGFyZ2V0LnN0YXJ0c1dpdGgoJ2RiOi8vJykpIHtcbiAgICAgICAgICAgIHRhcmdldCA9IHVybDJwYXRoKHRhcmdldCk7XG4gICAgICAgIH1cbiAgICAgICAgdGFyZ2V0ID0gdGhpcy5fY2hlY2tPdmVyd3JpdGUodGFyZ2V0LCBvcHRpb24pO1xuICAgICAgICAvLyDmupDlnLDlnYDkuI3og73ooqvnm67moIflnLDlnYDljIXlkKvvvIzkuZ/kuI3og73nm7jnrYlcbiAgICAgICAgaWYgKHRhcmdldC5zdGFydHNXaXRoKGpvaW4oc291cmNlLCAnLycpKSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLnJlbmFtZV9hc3NldC5mYWlsLnBhcmVudCcpfSBcXG5zb3VyY2U6ICR7c291cmNlfVxcbnRhcmdldDogJHt0YXJnZXR9YCk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB1cmkgPSB7XG4gICAgICAgICAgICBiYXNlbmFtZTogYmFzZW5hbWUodGFyZ2V0KSxcbiAgICAgICAgICAgIGRpcm5hbWU6IGRpcm5hbWUodGFyZ2V0KSxcbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgdGVtcCA9IGpvaW4odXJpLmRpcm5hbWUsICcucmVuYW1lX3RlbXAnKTtcblxuICAgICAgICAvLyDmlLnliLDkuLTml7bot6/lvoTvvIznhLblkI7liLfmlrDvvIzliKDpmaTljp/mnaXnmoTnvJPlrZhcbiAgICAgICAgYXdhaXQgcmVuYW1lKHNvdXJjZSArICcubWV0YScsIHRlbXAgKyAnLm1ldGEnKTtcbiAgICAgICAgYXdhaXQgcmVuYW1lKHNvdXJjZSwgdGVtcCk7XG4gICAgICAgIGF3YWl0IHRoaXMuX3JlZnJlc2hBc3NldChzb3VyY2UsIGZhbHNlKTtcblxuICAgICAgICAvLyDmlLnkuLrnnJ/mraPnmoTot6/lvoTvvIznhLblkI7liLfmlrDvvIznlKjmlrDlkI3lrZfph43mlrDlr7zlhaVcbiAgICAgICAgYXdhaXQgcmVuYW1lKHRlbXAgKyAnLm1ldGEnLCB0YXJnZXQgKyAnLm1ldGEnKTtcbiAgICAgICAgYXdhaXQgcmVuYW1lKHRlbXAsIHRhcmdldCk7XG4gICAgICAgIGF3YWl0IHRoaXMuX3JlZnJlc2hBc3NldCh0YXJnZXQpO1xuICAgICAgICAvLyBUT0RPIOi/lOWbnui1hOa6kOS/oeaBr1xuICAgICAgICBjb25zb2xlLmRlYnVnKGByZW5hbWUgYXNzZXQgZnJvbSAke3NvdXJjZX0gLT4gJHt0YXJnZXR9IHN1Y2Nlc3NgKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnp7vpmaTotYTmupBcbiAgICAgKiBAcGFyYW0gcGF0aCBcbiAgICAgKiBAcmV0dXJucyBcbiAgICAgKi9cbiAgICBhc3luYyByZW1vdmVBc3NldCh1dWlkT3JVUkxPclBhdGg6IHN0cmluZyk6IFByb21pc2U8SUFzc2V0SW5mbyB8IG51bGw+IHtcbiAgICAgICAgY29uc3QgYXNzZXQgPSBhc3NldFF1ZXJ5LnF1ZXJ5QXNzZXQodXVpZE9yVVJMT3JQYXRoKTtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGAke2kxOG4udCgnYXNzZXRzLmRlbGV0ZV9hc3NldC5mYWlsLnVuZXhpc3QnKX0gXFxuc291cmNlOiAke3V1aWRPclVSTE9yUGF0aH1gKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLl9jaGVja1JlYWRvbmx5KGFzc2V0KTtcblxuICAgICAgICBpZiAoYXNzZXQuX3BhcmVudCkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGDlrZDotYTmupDml6Dms5XljZXni6zliKDpmaTvvIzor7fkvKDpgJLniLbotYTmupDnmoQgVVJMIOWcsOWdgGApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHBhdGggPSBhc3NldC5zb3VyY2U7XG4gICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGFzc2V0REJNYW5hZ2VyLmFkZFRhc2sodGhpcy5fcmVtb3ZlQXNzZXQuYmluZCh0aGlzKSwgW3BhdGhdKTtcbiAgICAgICAgcmV0dXJuIHJlcyA/IGFzc2V0UXVlcnkuZW5jb2RlQXNzZXQoYXNzZXQpIDogbnVsbDtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIF9yZW1vdmVBc3NldChwYXRoOiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgICAgICAgbGV0IHJlcyA9IGZhbHNlO1xuICAgICAgICBhd2FpdCByZW1vdmVGaWxlKHBhdGgpO1xuICAgICAgICBhd2FpdCB0aGlzLnJlZnJlc2hBc3NldChwYXRoKTtcbiAgICAgICAgcmVzID0gdHJ1ZTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgcmVtb3ZlIGFzc2V0ICR7cGF0aH0gc3VjY2Vzc2ApO1xuICAgICAgICByZXR1cm4gcmVzO1xuICAgIH1cbn1cblxuZXhwb3J0IGNvbnN0IGFzc2V0T3BlcmF0aW9uID0gbmV3IEFzc2V0T3BlcmF0aW9uKCk7XG5leHBvcnQgZGVmYXVsdCBhc3NldE9wZXJhdGlvbjtcblxuLyoqXG4gKiDnp7vliqjmlofku7ZcbiAqIEBwYXJhbSBmaWxlXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBtb3ZlRmlsZShzb3VyY2U6IHN0cmluZywgdGFyZ2V0OiBzdHJpbmcsIG9wdGlvbnM/OiBJTW92ZU9wdGlvbnMpIHtcblxuICAgIGlmICghb3B0aW9ucyB8fCAhb3B0aW9ucy5vdmVyd3JpdGUpIHtcbiAgICAgICAgb3B0aW9ucyA9IHsgb3ZlcndyaXRlOiBmYWxzZSB9OyAvLyBmcyBtb3ZlIOimgeaxguWunuWPgiBvcHRpb25zIOimgeacieWAvFxuICAgIH1cbiAgICBjb25zdCB0ZW1wRGlyID0gam9pbihhc3NldENvbmZpZy5kYXRhLnRlbXBSb290LCAnYXNzZXQtZGInLCAnbW92ZS10ZW1wJyk7XG4gICAgY29uc3QgcmVsYXRpdmVQYXRoID0gcmVsYXRpdmUoYXNzZXRDb25maWcuZGF0YS5yb290LCB0YXJnZXQpO1xuICAgIHRyeSB7XG4gICAgICAgIGlmICghdXRpbHMuUGF0aC5jb250YWlucyhzb3VyY2UsIHRhcmdldCkpIHtcbiAgICAgICAgICAgIGF3YWl0IG1vdmUoc291cmNlICsgJy5tZXRhJywgdGFyZ2V0ICsgJy5tZXRhJywgeyBvdmVyd3JpdGU6IHRydWUgfSk7IC8vIG1ldGEg5YWI56e75YqoXG4gICAgICAgICAgICBhd2FpdCBtb3ZlKHNvdXJjZSwgdGFyZ2V0LCBvcHRpb25zKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyBhc3NldHMvc2NyaXB0cy9zY3JpcHRzIC0+IGFzc2V0cy9zY3JpcHRzIOebtOaOpeaTjeS9nOS8muaKpemUme+8jOmcgOimgeWIhuasoeaJp+ihjFxuICAgICAgICAvLyDmuIXnqbrkuLTml7bnm67lvZVcbiAgICAgICAgYXdhaXQgcmVtb3ZlKGpvaW4odGVtcERpciwgcmVsYXRpdmVQYXRoKSk7XG4gICAgICAgIGF3YWl0IHJlbW92ZShqb2luKHRlbXBEaXIsIHJlbGF0aXZlUGF0aCkgKyAnLm1ldGEnKTtcblxuICAgICAgICAvLyDlhYjnp7vliqjliLDkuLTml7bnm67lvZVcbiAgICAgICAgYXdhaXQgbW92ZShzb3VyY2UgKyAnLm1ldGEnLCBqb2luKHRlbXBEaXIsIHJlbGF0aXZlUGF0aCkgKyAnLm1ldGEnLCB7IG92ZXJ3cml0ZTogdHJ1ZSB9KTsgLy8gbWV0YSDlhYjnp7vliqhcbiAgICAgICAgYXdhaXQgbW92ZShzb3VyY2UsIGpvaW4odGVtcERpciwgcmVsYXRpdmVQYXRoKSwgeyBvdmVyd3JpdGU6IHRydWUgfSk7XG5cbiAgICAgICAgLy8g5YaN56e75Yqo5Yiw55uu5qCH55uu5b2VXG4gICAgICAgIGF3YWl0IG1vdmUoam9pbih0ZW1wRGlyLCByZWxhdGl2ZVBhdGgpICsgJy5tZXRhJywgdGFyZ2V0ICsgJy5tZXRhJywgeyBvdmVyd3JpdGU6IHRydWUgfSk7IC8vIG1ldGEg5YWI56e75YqoXG4gICAgICAgIGF3YWl0IG1vdmUoam9pbih0ZW1wRGlyLCByZWxhdGl2ZVBhdGgpLCB0YXJnZXQsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgIGNvbnNvbGUuZXJyb3IoYGFzc2V0IGRiIG1vdmVGaWxlIGZyb20gJHtzb3VyY2V9IC0+ICR7dGFyZ2V0fSBmYWlsIWApO1xuICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICB9XG59XG4iXX0=