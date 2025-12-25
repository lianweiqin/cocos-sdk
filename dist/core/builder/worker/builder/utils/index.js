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
exports.quickSpawn = exports.getBuildPath = void 0;
exports.compareOptions = compareOptions;
exports.pickDifferentOptions = pickDifferentOptions;
exports.copyPaths = copyPaths;
exports.recursively = recursively;
exports.removeDbHeader = removeDbHeader;
exports.dbUrlToRawPath = dbUrlToRawPath;
exports.relativeUrl = relativeUrl;
exports.isInstallNodeJs = isInstallNodeJs;
exports.getFileSizeDeep = getFileSizeDeep;
exports.copyDirSync = copyDirSync;
exports.compressUuid = compressUuid;
exports.decompressUuid = decompressUuid;
exports.getUuidFromPath = getUuidFromPath;
exports.nameToSubId = nameToSubId;
exports.getResImportPath = getResImportPath;
exports.getResRawAssetsPath = getResRawAssetsPath;
exports.toBabelModules = toBabelModules;
exports.transformCode = transformCode;
exports.compileJS = compileJS;
exports.createBundle = createBundle;
exports.appendMd5ToPaths = appendMd5ToPaths;
exports.calcMd5 = calcMd5;
exports.patchMd5ToPath = patchMd5ToPath;
exports.getLibraryDir = getLibraryDir;
exports.queryImageAssetFromSubAssetByUuid = queryImageAssetFromSubAssetByUuid;
const path_1 = require("path");
const child_process_1 = require("child_process");
const fs_1 = require("fs");
const fs_extra_1 = require("fs-extra");
const babel = __importStar(require("@babel/core"));
const preset_env_1 = __importDefault(require("@babel/preset-env"));
const sub_process_manager_1 = require("../../worker-pools/sub-process-manager");
const utils_1 = __importDefault(require("../../../../base/utils"));
const builder_config_1 = require("../../../share/builder-config");
var utils_2 = require("../../../share/utils");
Object.defineProperty(exports, "getBuildPath", { enumerable: true, get: function () { return utils_2.getBuildPath; } });
// 当前文件对外暴露的接口是直接对用户公开的，对内使用的工具接口请在其他文件夹内放置
/**
 * 比对两个 options 选项是否一致，不一致的数据需要打印出来
 * @param oldOptions 旧选项
 * @param newOptions 新选项
 * @returns 如果两个选项一致返回 true，否则返回 false
 */
function compareOptions(oldOptions, newOptions) {
    const res = pickDifferentOptions(oldOptions, newOptions);
    if (res.isEqual) {
        return true;
    }
    console.log(`different options: ${Object.keys(res.diff).map((key) => `${key}: ${res.diff[key].old} -> ${res.diff[key].new}`)}`);
    return false;
}
function pickDifferentOptions(oldOptions, newOptions, path = '', diff = {}) {
    let isEqual = true;
    // Helper function to log differences
    const collectDifference = (key, oldValue, newValue) => {
        diff[path ? `${path}.${key}` : key] = {
            new: newValue,
            old: oldValue,
        };
        isEqual = false;
    };
    // Check if both inputs are objects
    if (typeof oldOptions !== 'object' || typeof newOptions !== 'object') {
        if (oldOptions !== newOptions) {
            collectDifference('', oldOptions, newOptions);
        }
        return {
            diff,
            isEqual,
        };
    }
    // Get all keys from both objects
    const allKeys = new Set([...Object.keys(oldOptions), ...Object.keys(newOptions)]);
    for (const key of allKeys) {
        const oldValue = oldOptions[key];
        const newValue = newOptions[key];
        // If both values are objects, recursively compare them
        if (typeof oldValue === 'object' && typeof newValue === 'object' && oldValue !== null && newValue !== null) {
            if (!pickDifferentOptions(oldValue, newValue, path ? `${path}.${key}` : key, diff).isEqual) {
                isEqual = false;
            }
        }
        else if (oldValue !== newValue) {
            collectDifference(key, oldValue, newValue);
        }
    }
    return {
        diff,
        isEqual,
    };
}
function copyPaths(paths) {
    return Promise.all(paths.map((path) => (0, fs_extra_1.copy)(path.src, path.dest)));
}
/**
 * 递归遍历这个资源上的所有子资源
 * @param asset
 * @param handle
 */
function recursively(asset, handle) {
    if (!asset.subAssets) {
        return;
    }
    handle && handle(asset);
    Object.keys(asset.subAssets).forEach((name) => {
        const subAsset = asset.subAssets[name];
        recursively(subAsset, handle);
    });
}
const DB_PROTOCOL_HEADER = 'db://';
// 去除 db:// 的路径
function removeDbHeader(path) {
    if (!path) {
        return '';
    }
    if (!path.startsWith(DB_PROTOCOL_HEADER)) {
        console.error('unknown path to build: ' + path);
        return path;
    }
    // 获取剔除 db:// 后的文件目录
    const mountPoint = path.slice(DB_PROTOCOL_HEADER.length);
    return mountPoint;
}
/**
 * 将 db 开头的 url 转为项目里的实际 url
 * @param url db://
 */
function dbUrlToRawPath(url) {
    return (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, removeDbHeader(url));
}
/**
 * 获取相对路径，并且路径分隔符做转换处理
 * @param from
 * @param to
 */
function relativeUrl(from, to) {
    return (0, path_1.relative)(from, to).replace(/\\/g, '/');
}
/**
 * 检查是否安装了 node.js
 */
function isInstallNodeJs() {
    return new Promise((resolve, reject) => {
        (0, child_process_1.exec)('node -v', {
            env: process.env,
        }, (error) => {
            if (!error) {
                // 检查成功
                resolve(true);
                return;
            }
            console.error(error);
            resolve(false);
        });
    });
}
/**
 * 获取文件夹或者文件大小
 */
function getFileSizeDeep(path) {
    if (!(0, fs_1.existsSync)(path)) {
        return 0;
    }
    const stat = (0, fs_1.statSync)(path);
    if (!stat.isDirectory()) {
        return stat.size;
    }
    let result = 0;
    // 文件夹
    const files = (0, fs_1.readdirSync)(path);
    files.forEach((fileName) => {
        result += getFileSizeDeep((0, path_1.join)(path, fileName));
    });
    return result;
}
/**
 * 拷贝文件夹
 * @param path
 * @param dest
 */
function copyDirSync(path, dest) {
    if (!(0, fs_1.existsSync)(path)) {
        return 0;
    }
    const stat = (0, fs_1.statSync)(path);
    if (!stat.isDirectory()) {
        (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(dest));
        return (0, fs_1.copyFileSync)(path, dest);
    }
    // 文件夹
    const files = (0, fs_1.readdirSync)(path);
    (0, fs_extra_1.ensureDirSync)(dest);
    files.forEach((fileName) => {
        const file = (0, path_1.join)(path, fileName);
        const fileDest = (0, path_1.join)(dest, fileName);
        copyDirSync(file, fileDest);
    });
}
// 注意：目前 utils 用的是 UUID，EditorExtends 用的是 Uuid 
function compressUuid(uuid, min = true) {
    return utils_1.default.UUID.compressUUID(uuid, min);
}
function decompressUuid(uuid) {
    return utils_1.default.UUID.decompressUUID(uuid);
}
/**
 * 从 library 路径获取 uuid
 * @param path
 */
function getUuidFromPath(path) {
    return utils_1.default.UUID.getUuidFromLibPath(path);
}
/**
 * 获取某个名字对应的短 uuid
 * @param name
 * @returns
 */
function nameToSubId(name) {
    return utils_1.default.UUID.nameToSubId(name);
}
/**
 * 拼接成 import 路径
 * @param dest
 * @param uuid
 * @param extName 指定 import 的文件格式，默认 .json
 */
function getResImportPath(dest, uuid, extName = '.json') {
    return (0, path_1.join)(dest, builder_config_1.BuildGlobalInfo.IMPORT_HEADER, uuid.substr(0, 2), uuid + extName);
}
/**
 * 拼接成 raw-assets 路径
 * @param dest
 * @param uuid
 * @param extName 路径后缀
 */
function getResRawAssetsPath(dest, uuid, extName) {
    return (0, path_1.join)(dest, builder_config_1.BuildGlobalInfo.NATIVE_HEADER, uuid.substr(0, 2), uuid + extName);
}
function toBabelModules(modules) {
    return modules === 'esm' ? false : modules;
}
/**
 * 脚本编译
 * TODO 此类编译脚本相关逻辑，后续需要迁移到进程管理器内调用
 * @param code
 * @param options
 */
async function transformCode(code, options) {
    const { loose, importMapFormat } = options;
    const babelFileResult = await babel.transformAsync(code, {
        presets: [[preset_env_1.default, {
                    modules: importMapFormat ? toBabelModules(importMapFormat) : undefined,
                    loose: loose !== null && loose !== void 0 ? loose : true,
                }]],
    });
    if (!babelFileResult || !babelFileResult.code) {
        throw new Error('Failed to transform!');
    }
    return babelFileResult.code;
}
/**
 * 编译脚本
 * @param contents
 * @param path
 */
function compileJS(contents, path) {
    let result;
    try {
        const Babel = require('@babel/core');
        result = Babel.transform(contents, {
            ast: false,
            highlightCode: false,
            sourceMaps: false,
            compact: false,
            filename: path, // search path for babelrc
            presets: [
                require('@babel/preset-env'),
            ],
            plugins: [
                // make sure that transform-decorators-legacy comes before transform-class-properties.
                [
                    require('@babel/plugin-proposal-decorators'),
                    { legacy: true },
                ],
                [
                    require('@babel/plugin-proposal-class-properties'),
                    { loose: true },
                ],
                [
                    require('babel-plugin-add-module-exports'),
                ],
                [
                    require('@babel/plugin-proposal-export-default-from'),
                ],
            ],
        });
    }
    catch (err) {
        err.stack = `Compile ${path} error: ${err.stack}`;
        throw err;
    }
    return result.code;
}
async function createBundle(src, dest, options) {
    return new Promise((resolve, reject) => {
        const babelify = require('babelify');
        const browserify = require('browserify');
        const bundler = browserify(src);
        if (options && options.excludes) {
            options.excludes.forEach(function (path) {
                bundler.exclude(path);
            });
        }
        (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(dest));
        bundler.transform(babelify, {
            presets: [require('@babel/preset-env')],
            plugins: [require('@babel/plugin-proposal-class-properties')],
        })
            .bundle((err, buffer) => {
            if (err) {
                console.error(err);
                reject(err);
                return;
            }
            (0, fs_1.writeFileSync)(dest, new Uint8Array(buffer), 'utf8');
            resolve();
        });
    });
}
const HASH_LEN = 5;
/**
 * 给某些路径文件添加 md5 后缀
 * @param paths
 */
async function appendMd5ToPaths(paths) {
    if (!Array.isArray(paths)) {
        return null;
    }
    // 参与 md5 计算的数据需要排序，且不能并发否则会影响数据计算
    paths = paths.sort();
    const dataArr = [];
    for (const path of paths) {
        let data;
        try {
            data = await (0, fs_extra_1.readFile)(path);
            dataArr.push(data);
        }
        catch (error) {
            console.error(error);
            console.error(`readFile {link(${path})}`);
            continue;
        }
    }
    const hash = calcMd5(dataArr);
    const resultPaths = [];
    await Promise.all(paths.map((path, i) => {
        // 非资源类替换名字
        resultPaths[i] = patchMd5ToPath(path, hash);
        // 计算完 hash 值之后进行改名
        return (0, fs_extra_1.rename)(path, resultPaths[i]);
    }));
    return {
        paths: resultPaths,
        hash,
    };
}
/**
 * 计算某个数据的 md5 值
 * @param data
 */
function calcMd5(data) {
    data = Array.isArray(data) ? data : [data];
    const { createHash } = require('crypto');
    const cryptoHash = createHash('md5');
    data.forEach((dataItem) => {
        cryptoHash.update(dataItem);
    });
    return cryptoHash.digest('hex').slice(0, HASH_LEN);
}
/**
 * 将某个 hash 值添加到某个路径上
 * @param targetPath
 * @param hash
 * @returns
 */
function patchMd5ToPath(targetPath, hash) {
    const parseObj = (0, path_1.parse)(targetPath);
    parseObj.base = '';
    parseObj.name += `.${hash}`;
    return (0, path_1.format)(parseObj);
}
/**
 * 获取一个资源 library 地址里的 library 文件夹绝对路径
 * @param libraryPath
 * @returns
 */
function getLibraryDir(libraryPath) {
    // library 地址可能在项目内也可能在其他任何位置
    // 此处参考了 uuid 模块的 getUuidFromLibPath 所用正则来获取 library 以及之前的路径
    const matchInfo = libraryPath.match(/(.*)[/\\][0-9a-fA-F]{2}[/\\][0-9a-fA-F-]{8,}((@[0-9a-fA-F]{5,})+)?.*/);
    return matchInfo[1];
}
// 此工具方法走 workerManager 管理，方便对开启的进程做中断
exports.quickSpawn = sub_process_manager_1.workerManager.quickSpawn.bind(sub_process_manager_1.workerManager);
function queryImageAssetFromSubAssetByUuid(subAssetUuid) {
    return subAssetUuid.split('@')[0];
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL3V0aWxzL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBd0JiLHdDQU9DO0FBRUQsb0RBOENDO0FBRUQsOEJBRUM7QUFPRCxrQ0FTQztBQUlELHdDQVdDO0FBTUQsd0NBRUM7QUFPRCxrQ0FFQztBQUtELDBDQWtCQztBQUtELDBDQWVDO0FBT0Qsa0NBaUJDO0FBR0Qsb0NBRUM7QUFFRCx3Q0FFQztBQU1ELDBDQUVDO0FBT0Qsa0NBRUM7QUFRRCw0Q0FFQztBQVFELGtEQUVDO0FBRUQsd0NBRUM7QUFRRCxzQ0FZQztBQU9ELDhCQW9DQztBQXFCRCxvQ0F5QkM7QUFXRCw0Q0FrQ0M7QUFNRCwwQkFRQztBQVFELHdDQUtDO0FBT0Qsc0NBS0M7QUFLRCw4RUFFQztBQTliRCwrQkFBOEQ7QUFDOUQsaURBQXFDO0FBQ3JDLDJCQUFvRjtBQUNwRix1Q0FBaUU7QUFDakUsbURBQXFDO0FBQ3JDLG1FQUErQztBQUMvQyxnRkFBdUU7QUFFdkUsbUVBQTJDO0FBQzNDLGtFQUFnRTtBQUdoRSw4Q0FBb0Q7QUFBM0MscUdBQUEsWUFBWSxPQUFBO0FBRXJCLDJDQUEyQztBQUUzQzs7Ozs7R0FLRztBQUNILFNBQWdCLGNBQWMsQ0FBQyxVQUErQixFQUFFLFVBQStCO0lBQzNGLE1BQU0sR0FBRyxHQUFHLG9CQUFvQixDQUFDLFVBQVUsRUFBRSxVQUFVLENBQUMsQ0FBQztJQUN6RCxJQUFJLEdBQUcsQ0FBQyxPQUFPLEVBQUUsQ0FBQztRQUNkLE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFDRCxPQUFPLENBQUMsR0FBRyxDQUFDLHNCQUFzQixNQUFNLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMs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SCxTQUFnQixjQUFjLENBQUMsVUFBa0IsRUFBRSxJQUFZO0lBQzNELE1BQU0sUUFBUSxHQUFHLElBQUEsWUFBSyxFQUFDLFVBQVUsQ0FBQyxDQUFDO0lBQ25DLFFBQVEsQ0FBQyxJQUFJLEdBQUcsRUFBRSxDQUFDO0lBQ25CLFFBQVEsQ0FBQyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsQ0FBQztJQUM1QixPQUFPLElBQUEsYUFBTSxFQUFDLFFBQVEsQ0FBQyxDQUFDO0FBQzVCLENBQUM7QUFFRDs7OztHQUlHO0FBQ0gsU0FBZ0IsYUFBYSxDQUFDLFdBQW1CO0lBQzdDLDZCQUE2QjtJQUM3Qiw0REFBNEQ7SUFDNUQsTUFBTSxTQUFTLEdBQUcsV0FBVyxDQUFDLEtBQUssQ0FBQyxzRUFBc0UsQ0FBQyxDQUFDO0lBQzVHLE9BQU8sU0FBVSxDQUFDLENBQUMsQ0FBQyxDQUFDO0FBQ3pCLENBQUM7QUFFRCxzQ0FBc0M7QUFDekIsUUFBQSxVQUFVLEdBQUcsbUNBQWEsQ0FBQyxVQUFVLENBQUMsSUFBSSxDQUFDLG1DQUFhLENBQUMsQ0FBQztBQUV2RSxTQUFnQixpQ0FBaUMsQ0FBQyxZQUFvQjtJQUNsRSxPQUFPLFlBQVksQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7QUFDdEMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IHsgam9pbiwgcmVsYXRpdmUsIGRpcm5hbWUsIGZvcm1hdCwgcGFyc2UgfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IGV4ZWMgfSBmcm9tICdjaGlsZF9wcm9jZXNzJztcbmltcG9ydCB7IHN0YXRTeW5jLCByZWFkZGlyU3luYywgZXhpc3RzU3luYywgY29weUZpbGVTeW5jLCB3cml0ZUZpbGVTeW5jIH0gZnJvbSAnZnMnO1xuaW1wb3J0IHsgY29weSwgZW5zdXJlRGlyU3luYywgcmVhZEZpbGUsIHJlbmFtZSB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCAqIGFzIGJhYmVsIGZyb20gJ0BiYWJlbC9jb3JlJztcbmltcG9ydCBiYWJlbFByZXNldEVudiBmcm9tICdAYmFiZWwvcHJlc2V0LWVudic7XG5pbXBvcnQgeyB3b3JrZXJNYW5hZ2VyIH0gZnJvbSAnLi4vLi4vd29ya2VyLXBvb2xzL3N1Yi1wcm9jZXNzLW1hbmFnZXInO1xuaW1wb3J0IHsgSUFzc2V0IH0gZnJvbSAnLi4vLi4vLi4vLi4vYXNzZXRzL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IHsgQnVpbGRHbG9iYWxJbmZvIH0gZnJvbSAnLi4vLi4vLi4vc2hhcmUvYnVpbGRlci1jb25maWcnO1xuaW1wb3J0IHsgSU1vZHVsZXMsIElUcmFuc2Zvcm1PcHRpb25zIH0gZnJvbSAnLi4vLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5cbmV4cG9ydCB7IGdldEJ1aWxkUGF0aCB9IGZyb20gJy4uLy4uLy4uL3NoYXJlL3V0aWxzJztcblxuLy8g5b2T5YmN5paH5Lu25a+55aSW5pq06Zyy55qE5o6l5Y+j5piv55u05o6l5a+555So5oi35YWs5byA55qE77yM5a+55YaF5L2/55So55qE5bel5YW35o6l5Y+j6K+35Zyo5YW25LuW5paH5Lu25aS55YaF5pS+572uXG5cbi8qKlxuICog5q+U5a+55Lik5LiqIG9wdGlvbnMg6YCJ6aG55piv5ZCm5LiA6Ie077yM5LiN5LiA6Ie055qE5pWw5o2u6ZyA6KaB5omT5Y2w5Ye65p2lXG4gKiBAcGFyYW0gb2xkT3B0aW9ucyDml6fpgInpoblcbiAqIEBwYXJhbSBuZXdPcHRpb25zIOaWsOmAiemhuVxuICogQHJldHVybnMg5aaC5p6c5Lik5Liq6YCJ6aG55LiA6Ie06L+U5ZueIHRydWXvvIzlkKbliJnov5Tlm54gZmFsc2VcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBhcmVPcHRpb25zKG9sZE9wdGlvbnM6IFJlY29yZDxzdHJpbmcsIGFueT4sIG5ld09wdGlvbnM6IFJlY29yZDxzdHJpbmcsIGFueT4pOiBib29sZWFuIHtcbiAgICBjb25zdCByZXMgPSBwaWNrRGlmZmVyZW50T3B0aW9ucyhvbGRPcHRpb25zLCBuZXdPcHRpb25zKTtcbiAgICBpZiAocmVzLmlzRXF1YWwpIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIGNvbnNvbGUubG9nKGBkaWZmZXJlbnQgb3B0aW9uczogJHtPYmplY3Qua2V5cyhyZXMuZGlmZikubWFwKChrZXkpID0+IGAke2tleX06ICR7cmVzLmRpZmZba2V5XS5vbGR9IC0+ICR7cmVzLmRpZmZba2V5XS5uZXd9YCl9YCk7XG4gICAgcmV0dXJuIGZhbHNlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGlja0RpZmZlcmVudE9wdGlvbnMob2xkT3B0aW9uczogUmVjb3JkPHN0cmluZywgYW55PiwgbmV3T3B0aW9uczogUmVjb3JkPHN0cmluZywgYW55PiwgcGF0aCA9ICcnLCBkaWZmOiBSZWNvcmQ8c3RyaW5nLCB7IG5ldzogYW55LCBvbGQ6IGFueSB9PiA9IHt9KToge1xuICAgIGlzRXF1YWw6IGJvb2xlYW47XG4gICAgZGlmZjogUmVjb3JkPHN0cmluZywgeyBuZXc6IGFueSwgb2xkOiBhbnkgfT4sXG59IHtcbiAgICBsZXQgaXNFcXVhbCA9IHRydWU7XG4gICAgLy8gSGVscGVyIGZ1bmN0aW9uIHRvIGxvZyBkaWZmZXJlbmNlc1xuICAgIGNvbnN0IGNvbGxlY3REaWZmZXJlbmNlID0gKGtleTogc3RyaW5nLCBvbGRWYWx1ZTogYW55LCBuZXdWYWx1ZTogYW55KSA9PiB7XG4gICAgICAgIGRpZmZbcGF0aCA/IGAke3BhdGh9LiR7a2V5fWAgOiBrZXldID0ge1xuICAgICAgICAgICAgbmV3OiBuZXdWYWx1ZSxcbiAgICAgICAgICAgIG9sZDogb2xkVmFsdWUsXG4gICAgICAgIH07XG4gICAgICAgIGlzRXF1YWwgPSBmYWxzZTtcbiAgICB9O1xuXG4gICAgLy8gQ2hlY2sgaWYgYm90aCBpbnB1dHMgYXJlIG9iamVjdHNcbiAgICBpZiAodHlwZW9mIG9sZE9wdGlvbnMgIT09ICdvYmplY3QnIHx8IHR5cGVvZiBuZXdPcHRpb25zICE9PSAnb2JqZWN0Jykge1xuICAgICAgICBpZiAob2xkT3B0aW9ucyAhPT0gbmV3T3B0aW9ucykge1xuICAgICAgICAgICAgY29sbGVjdERpZmZlcmVuY2UoJycsIG9sZE9wdGlvbnMsIG5ld09wdGlvbnMpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBkaWZmLFxuICAgICAgICAgICAgaXNFcXVhbCxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICAvLyBHZXQgYWxsIGtleXMgZnJvbSBib3RoIG9iamVjdHNcbiAgICBjb25zdCBhbGxLZXlzID0gbmV3IFNldChbLi4uT2JqZWN0LmtleXMob2xkT3B0aW9ucyksIC4uLk9iamVjdC5rZXlzKG5ld09wdGlvbnMpXSk7XG5cbiAgICBmb3IgKGNvbnN0IGtleSBvZiBhbGxLZXlzKSB7XG4gICAgICAgIGNvbnN0IG9sZFZhbHVlID0gb2xkT3B0aW9uc1trZXldO1xuICAgICAgICBjb25zdCBuZXdWYWx1ZSA9IG5ld09wdGlvbnNba2V5XTtcblxuICAgICAgICAvLyBJZiBib3RoIHZhbHVlcyBhcmUgb2JqZWN0cywgcmVjdXJzaXZlbHkgY29tcGFyZSB0aGVtXG4gICAgICAgIGlmICh0eXBlb2Ygb2xkVmFsdWUgPT09ICdvYmplY3QnICYmIHR5cGVvZiBuZXdWYWx1ZSA9PT0gJ29iamVjdCcgJiYgb2xkVmFsdWUgIT09IG51bGwgJiYgbmV3VmFsdWUgIT09IG51bGwpIHtcbiAgICAgICAgICAgIGlmICghcGlja0RpZmZlcmVudE9wdGlvbnMob2xkVmFsdWUsIG5ld1ZhbHVlLCBwYXRoID8gYCR7cGF0aH0uJHtrZXl9YCA6IGtleSwgZGlmZikuaXNFcXVhbCkge1xuICAgICAgICAgICAgICAgIGlzRXF1YWwgPSBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChvbGRWYWx1ZSAhPT0gbmV3VmFsdWUpIHtcbiAgICAgICAgICAgIGNvbGxlY3REaWZmZXJlbmNlKGtleSwgb2xkVmFsdWUsIG5ld1ZhbHVlKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICAgIGRpZmYsXG4gICAgICAgIGlzRXF1YWwsXG4gICAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvcHlQYXRocyhwYXRoczogeyBzcmM6IHN0cmluZywgZGVzdDogc3RyaW5nIH1bXSkge1xuICAgIHJldHVybiBQcm9taXNlLmFsbChwYXRocy5tYXAoKHBhdGgpID0+IGNvcHkocGF0aC5zcmMsIHBhdGguZGVzdCkpKTtcbn1cblxuLyoqXG4gKiDpgJLlvZLpgY3ljobov5nkuKrotYTmupDkuIrnmoTmiYDmnInlrZDotYTmupBcbiAqIEBwYXJhbSBhc3NldFxuICogQHBhcmFtIGhhbmRsZVxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVjdXJzaXZlbHkoYXNzZXQ6IElBc3NldCwgaGFuZGxlOiBGdW5jdGlvbikge1xuICAgIGlmICghYXNzZXQuc3ViQXNzZXRzKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaGFuZGxlICYmIGhhbmRsZShhc3NldCk7XG4gICAgT2JqZWN0LmtleXMoYXNzZXQuc3ViQXNzZXRzKS5mb3JFYWNoKChuYW1lOiBzdHJpbmcpID0+IHtcbiAgICAgICAgY29uc3Qgc3ViQXNzZXQgPSBhc3NldC5zdWJBc3NldHNbbmFtZV07XG4gICAgICAgIHJlY3Vyc2l2ZWx5KHN1YkFzc2V0LCBoYW5kbGUpO1xuICAgIH0pO1xufVxuXG5jb25zdCBEQl9QUk9UT0NPTF9IRUFERVIgPSAnZGI6Ly8nO1xuLy8g5Y676ZmkIGRiOi8vIOeahOi3r+W+hFxuZXhwb3J0IGZ1bmN0aW9uIHJlbW92ZURiSGVhZGVyKHBhdGg6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgaWYgKCFwYXRoKSB7XG4gICAgICAgIHJldHVybiAnJztcbiAgICB9XG4gICAgaWYgKCFwYXRoLnN0YXJ0c1dpdGgoREJfUFJPVE9DT0xfSEVBREVSKSkge1xuICAgICAgICBjb25zb2xlLmVycm9yKCd1bmtub3duIHBhdGggdG8gYnVpbGQ6ICcgKyBwYXRoKTtcbiAgICAgICAgcmV0dXJuIHBhdGg7XG4gICAgfVxuICAgIC8vIOiOt+WPluWJlOmZpCBkYjovLyDlkI7nmoTmlofku7bnm67lvZVcbiAgICBjb25zdCBtb3VudFBvaW50ID0gcGF0aC5zbGljZShEQl9QUk9UT0NPTF9IRUFERVIubGVuZ3RoKTtcbiAgICByZXR1cm4gbW91bnRQb2ludDtcbn1cblxuLyoqXG4gKiDlsIYgZGIg5byA5aS055qEIHVybCDovazkuLrpobnnm67ph4znmoTlrp7pmYUgdXJsXG4gKiBAcGFyYW0gdXJsIGRiOi8vXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkYlVybFRvUmF3UGF0aCh1cmw6IHN0cmluZykge1xuICAgIHJldHVybiBqb2luKEJ1aWxkR2xvYmFsSW5mby5wcm9qZWN0Um9vdCwgcmVtb3ZlRGJIZWFkZXIodXJsKSk7XG59XG5cbi8qKlxuICog6I635Y+W55u45a+56Lev5b6E77yM5bm25LiU6Lev5b6E5YiG6ZqU56ym5YGa6L2s5o2i5aSE55CGXG4gKiBAcGFyYW0gZnJvbVxuICogQHBhcmFtIHRvXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWxhdGl2ZVVybChmcm9tOiBzdHJpbmcsIHRvOiBzdHJpbmcpIHtcbiAgICByZXR1cm4gcmVsYXRpdmUoZnJvbSwgdG8pLnJlcGxhY2UoL1xcXFwvZywgJy8nKTtcbn1cblxuLyoqXG4gKiDmo4Dmn6XmmK/lkKblronoo4XkuoYgbm9kZS5qc1xuICovXG5leHBvcnQgZnVuY3Rpb24gaXNJbnN0YWxsTm9kZUpzKCk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgIGV4ZWMoXG4gICAgICAgICAgICAnbm9kZSAtdicsXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgZW52OiBwcm9jZXNzLmVudixcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAoZXJyb3I6IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgIGlmICghZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8g5qOA5p+l5oiQ5YqfXG4gICAgICAgICAgICAgICAgICAgIHJlc29sdmUodHJ1ZSk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICAgICAgcmVzb2x2ZShmYWxzZSk7XG4gICAgICAgICAgICB9LFxuICAgICAgICApO1xuICAgIH0pO1xufVxuXG4vKipcbiAqIOiOt+WPluaWh+S7tuWkueaIluiAheaWh+S7tuWkp+Wwj1xuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0RmlsZVNpemVEZWVwKHBhdGg6IHN0cmluZykge1xuICAgIGlmICghZXhpc3RzU3luYyhwYXRoKSkge1xuICAgICAgICByZXR1cm4gMDtcbiAgICB9XG4gICAgY29uc3Qgc3RhdCA9IHN0YXRTeW5jKHBhdGgpO1xuICAgIGlmICghc3RhdC5pc0RpcmVjdG9yeSgpKSB7XG4gICAgICAgIHJldHVybiBzdGF0LnNpemU7XG4gICAgfVxuICAgIGxldCByZXN1bHQgPSAwO1xuICAgIC8vIOaWh+S7tuWkuVxuICAgIGNvbnN0IGZpbGVzID0gcmVhZGRpclN5bmMocGF0aCk7XG4gICAgZmlsZXMuZm9yRWFjaCgoZmlsZU5hbWUpID0+IHtcbiAgICAgICAgcmVzdWx0ICs9IGdldEZpbGVTaXplRGVlcChqb2luKHBhdGgsIGZpbGVOYW1lKSk7XG4gICAgfSk7XG4gICAgcmV0dXJuIHJlc3VsdDtcbn1cblxuLyoqXG4gKiDmi7fotJ3mlofku7blpLlcbiAqIEBwYXJhbSBwYXRoXG4gKiBAcGFyYW0gZGVzdFxuICovXG5leHBvcnQgZnVuY3Rpb24gY29weURpclN5bmMocGF0aDogc3RyaW5nLCBkZXN0OiBzdHJpbmcpIHtcbiAgICBpZiAoIWV4aXN0c1N5bmMocGF0aCkpIHtcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgfVxuICAgIGNvbnN0IHN0YXQgPSBzdGF0U3luYyhwYXRoKTtcbiAgICBpZiAoIXN0YXQuaXNEaXJlY3RvcnkoKSkge1xuICAgICAgICBlbnN1cmVEaXJTeW5jKGRpcm5hbWUoZGVzdCkpO1xuICAgICAgICByZXR1cm4gY29weUZpbGVTeW5jKHBhdGgsIGRlc3QpO1xuICAgIH1cbiAgICAvLyDmlofku7blpLlcbiAgICBjb25zdCBmaWxlcyA9IHJlYWRkaXJTeW5jKHBhdGgpO1xuICAgIGVuc3VyZURpclN5bmMoZGVzdCk7XG4gICAgZmlsZXMuZm9yRWFjaCgoZmlsZU5hbWUpID0+IHtcbiAgICAgICAgY29uc3QgZmlsZSA9IGpvaW4ocGF0aCwgZmlsZU5hbWUpO1xuICAgICAgICBjb25zdCBmaWxlRGVzdCA9IGpvaW4oZGVzdCwgZmlsZU5hbWUpO1xuICAgICAgICBjb3B5RGlyU3luYyhmaWxlLCBmaWxlRGVzdCk7XG4gICAgfSk7XG59XG5cbi8vIOazqOaEj++8muebruWJjSB1dGlscyDnlKjnmoTmmK8gVVVJRO+8jEVkaXRvckV4dGVuZHMg55So55qE5pivIFV1aWQgXG5leHBvcnQgZnVuY3Rpb24gY29tcHJlc3NVdWlkKHV1aWQ6IHN0cmluZywgbWluID0gdHJ1ZSkge1xuICAgIHJldHVybiB1dGlscy5VVUlELmNvbXByZXNzVVVJRCh1dWlkLCBtaW4pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZGVjb21wcmVzc1V1aWQodXVpZDogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHV0aWxzLlVVSUQuZGVjb21wcmVzc1VVSUQodXVpZCk7XG59XG5cbi8qKlxuICog5LuOIGxpYnJhcnkg6Lev5b6E6I635Y+WIHV1aWRcbiAqIEBwYXJhbSBwYXRoXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRVdWlkRnJvbVBhdGgocGF0aDogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHV0aWxzLlVVSUQuZ2V0VXVpZEZyb21MaWJQYXRoKHBhdGgpO1xufVxuXG4vKipcbiAqIOiOt+WPluafkOS4quWQjeWtl+WvueW6lOeahOefrSB1dWlkXG4gKiBAcGFyYW0gbmFtZSBcbiAqIEByZXR1cm5zIFxuICovXG5leHBvcnQgZnVuY3Rpb24gbmFtZVRvU3ViSWQobmFtZTogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHV0aWxzLlVVSUQubmFtZVRvU3ViSWQobmFtZSk7XG59XG5cbi8qKlxuICog5ou85o6l5oiQIGltcG9ydCDot6/lvoRcbiAqIEBwYXJhbSBkZXN0XG4gKiBAcGFyYW0gdXVpZFxuICogQHBhcmFtIGV4dE5hbWUg5oyH5a6aIGltcG9ydCDnmoTmlofku7bmoLzlvI/vvIzpu5jorqQgLmpzb25cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldFJlc0ltcG9ydFBhdGgoZGVzdDogc3RyaW5nLCB1dWlkOiBzdHJpbmcsIGV4dE5hbWUgPSAnLmpzb24nKSB7XG4gICAgcmV0dXJuIGpvaW4oZGVzdCwgQnVpbGRHbG9iYWxJbmZvLklNUE9SVF9IRUFERVIsIHV1aWQuc3Vic3RyKDAsIDIpLCB1dWlkICsgZXh0TmFtZSk7XG59XG5cbi8qKlxuICog5ou85o6l5oiQIHJhdy1hc3NldHMg6Lev5b6EXG4gKiBAcGFyYW0gZGVzdFxuICogQHBhcmFtIHV1aWRcbiAqIEBwYXJhbSBleHROYW1lIOi3r+W+hOWQjue8gFxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmVzUmF3QXNzZXRzUGF0aChkZXN0OiBzdHJpbmcsIHV1aWQ6IHN0cmluZywgZXh0TmFtZTogc3RyaW5nKSB7XG4gICAgcmV0dXJuIGpvaW4oZGVzdCwgQnVpbGRHbG9iYWxJbmZvLk5BVElWRV9IRUFERVIsIHV1aWQuc3Vic3RyKDAsIDIpLCB1dWlkICsgZXh0TmFtZSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b0JhYmVsTW9kdWxlcyhtb2R1bGVzOiBJTW9kdWxlcyk6IHN0cmluZyB8IGZhbHNlIHtcbiAgICByZXR1cm4gbW9kdWxlcyA9PT0gJ2VzbScgPyBmYWxzZSA6IG1vZHVsZXM7XG59XG5cbi8qKlxuICog6ISa5pys57yW6K+RXG4gKiBUT0RPIOatpOexu+e8luivkeiEmuacrOebuOWFs+mAu+i+ke+8jOWQjue7remcgOimgei/geenu+WIsOi/m+eoi+euoeeQhuWZqOWGheiwg+eUqFxuICogQHBhcmFtIGNvZGVcbiAqIEBwYXJhbSBvcHRpb25zXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB0cmFuc2Zvcm1Db2RlKGNvZGU6IHN0cmluZywgb3B0aW9uczogSVRyYW5zZm9ybU9wdGlvbnMpOiBQcm9taXNlPHN0cmluZz4ge1xuICAgIGNvbnN0IHsgbG9vc2UsIGltcG9ydE1hcEZvcm1hdCB9ID0gb3B0aW9ucztcbiAgICBjb25zdCBiYWJlbEZpbGVSZXN1bHQgPSBhd2FpdCBiYWJlbC50cmFuc2Zvcm1Bc3luYyhjb2RlLCB7XG4gICAgICAgIHByZXNldHM6IFtbYmFiZWxQcmVzZXRFbnYsIHtcbiAgICAgICAgICAgIG1vZHVsZXM6IGltcG9ydE1hcEZvcm1hdCA/IHRvQmFiZWxNb2R1bGVzKGltcG9ydE1hcEZvcm1hdCkgOiB1bmRlZmluZWQsXG4gICAgICAgICAgICBsb29zZTogbG9vc2UgIT09IG51bGwgJiYgbG9vc2UgIT09IHZvaWQgMCA/IGxvb3NlIDogdHJ1ZSxcbiAgICAgICAgfV1dLFxuICAgIH0pO1xuICAgIGlmICghYmFiZWxGaWxlUmVzdWx0IHx8ICFiYWJlbEZpbGVSZXN1bHQuY29kZSkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ0ZhaWxlZCB0byB0cmFuc2Zvcm0hJyk7XG4gICAgfVxuICAgIHJldHVybiBiYWJlbEZpbGVSZXN1bHQuY29kZTtcbn1cblxuLyoqXG4gKiDnvJbor5HohJrmnKxcbiAqIEBwYXJhbSBjb250ZW50c1xuICogQHBhcmFtIHBhdGhcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBpbGVKUyhjb250ZW50czogQnVmZmVyLCBwYXRoOiBzdHJpbmcpIHtcbiAgICBsZXQgcmVzdWx0O1xuICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IEJhYmVsID0gcmVxdWlyZSgnQGJhYmVsL2NvcmUnKTtcbiAgICAgICAgcmVzdWx0ID0gQmFiZWwudHJhbnNmb3JtKGNvbnRlbnRzLCB7XG4gICAgICAgICAgICBhc3Q6IGZhbHNlLFxuICAgICAgICAgICAgaGlnaGxpZ2h0Q29kZTogZmFsc2UsXG4gICAgICAgICAgICBzb3VyY2VNYXBzOiBmYWxzZSxcbiAgICAgICAgICAgIGNvbXBhY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmlsZW5hbWU6IHBhdGgsIC8vIHNlYXJjaCBwYXRoIGZvciBiYWJlbHJjXG4gICAgICAgICAgICBwcmVzZXRzOiBbXG4gICAgICAgICAgICAgICAgcmVxdWlyZSgnQGJhYmVsL3ByZXNldC1lbnYnKSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBwbHVnaW5zOiBbXG4gICAgICAgICAgICAgICAgLy8gbWFrZSBzdXJlIHRoYXQgdHJhbnNmb3JtLWRlY29yYXRvcnMtbGVnYWN5IGNvbWVzIGJlZm9yZSB0cmFuc2Zvcm0tY2xhc3MtcHJvcGVydGllcy5cbiAgICAgICAgICAgICAgICBbXG4gICAgICAgICAgICAgICAgICAgIHJlcXVpcmUoJ0BiYWJlbC9wbHVnaW4tcHJvcG9zYWwtZGVjb3JhdG9ycycpLFxuICAgICAgICAgICAgICAgICAgICB7IGxlZ2FjeTogdHJ1ZSB9LFxuICAgICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgICAgW1xuICAgICAgICAgICAgICAgICAgICByZXF1aXJlKCdAYmFiZWwvcGx1Z2luLXByb3Bvc2FsLWNsYXNzLXByb3BlcnRpZXMnKSxcbiAgICAgICAgICAgICAgICAgICAgeyBsb29zZTogdHJ1ZSB9LFxuICAgICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgICAgW1xuICAgICAgICAgICAgICAgICAgICByZXF1aXJlKCdiYWJlbC1wbHVnaW4tYWRkLW1vZHVsZS1leHBvcnRzJyksXG4gICAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgICAgICBbXG4gICAgICAgICAgICAgICAgICAgIHJlcXVpcmUoJ0BiYWJlbC9wbHVnaW4tcHJvcG9zYWwtZXhwb3J0LWRlZmF1bHQtZnJvbScpLFxuICAgICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBdLFxuICAgICAgICB9KTtcbiAgICB9IGNhdGNoIChlcnI6IGFueSkge1xuICAgICAgICBlcnIuc3RhY2sgPSBgQ29tcGlsZSAke3BhdGh9IGVycm9yOiAke2Vyci5zdGFja31gO1xuICAgICAgICB0aHJvdyBlcnI7XG4gICAgfVxuICAgIHJldHVybiByZXN1bHQuY29kZTtcbn1cblxuLy8gZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldE1vZHVsZUZpbGVzKHJlc3VsdDogSW50ZXJuYWxCdWlsZFJlc3VsdCkge1xuLy8gICAgIGNvbnN0IGdsb2JieU9wdGlvbnM6IEdsb2JieU9wdGlvbnMgPSB7IC8qIG5vZGlyOiB0cnVlKi8gfTtcbi8vICAgICByZXR1cm4gKFtdIGFzIHN0cmluZ1tdKS5jb25jYXQoLi4uYXdhaXQgUHJvbWlzZS5hbGwoW1xuLy8gICAgICAgICAvLyBFbmdpbmUgbW9kdWxlIGZpbGVzXG4vLyAgICAgICAgIHJlc3VsdC5wYXRocy5lbmdpbmVEaXIgPyBnbG9iYnkoam9pbihyZXN1bHQucGF0aHMuZW5naW5lRGlyLCAnKiovKi5qcycpLCBnbG9iYnlPcHRpb25zKSA6IFtdLFxuLy8gICAgICAgICAvLyBhcHBsaWNhdGlvbi5qc1xuLy8gICAgICAgICByZXN1bHQucGF0aHMuYXBwbGljYXRpb25KUyxcbi8vICAgICAgICAgLy8gUHJvamVjdCBzaGFyZWQgbW9kdWxlIGZpbGVzXG4vLyAgICAgICAgIGdsb2JieShqb2luKHJlc3VsdC5wYXRocy5kaXIsICdzcmMvY2h1bmtzLyoqLyouanMnKSwgZ2xvYmJ5T3B0aW9ucyksXG4vLyAgICAgICAgIC8vIFNjcmlwdCBtb2R1bGVzIGluIGJ1bmRsZVxuLy8gICAgICAgICByZXN1bHQuYnVuZGxlTWFuYWdlci5idW5kbGVzLm1hcCgoYnVuZGxlKSA9PiBidW5kbGUuc2NyaXB0RGVzdCksXG4vLyAgICAgXSkpO1xuLy8gfVxuXG5pbnRlcmZhY2UgSUNyZWF0ZUJ1bmRsZU9wdGlvbnMge1xuICAgIGV4Y2x1ZGVzPzogc3RyaW5nW107XG4gICAgZGVidWc/OiBib29sZWFuO1xuICAgIHNvdXJjZU1hcD86IGJvb2xlYW47XG59XG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY3JlYXRlQnVuZGxlKHNyYzogc3RyaW5nLCBkZXN0OiBzdHJpbmcsIG9wdGlvbnM/OiBJQ3JlYXRlQnVuZGxlT3B0aW9ucykge1xuICAgIHJldHVybiBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgIGNvbnN0IGJhYmVsaWZ5ID0gcmVxdWlyZSgnYmFiZWxpZnknKTtcbiAgICAgICAgY29uc3QgYnJvd3NlcmlmeSA9IHJlcXVpcmUoJ2Jyb3dzZXJpZnknKTtcbiAgICAgICAgY29uc3QgYnVuZGxlciA9IGJyb3dzZXJpZnkoc3JjKTtcbiAgICAgICAgaWYgKG9wdGlvbnMgJiYgb3B0aW9ucy5leGNsdWRlcykge1xuICAgICAgICAgICAgb3B0aW9ucy5leGNsdWRlcy5mb3JFYWNoKGZ1bmN0aW9uIChwYXRoKSB7XG4gICAgICAgICAgICAgICAgYnVuZGxlci5leGNsdWRlKHBhdGgpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgZW5zdXJlRGlyU3luYyhkaXJuYW1lKGRlc3QpKTtcbiAgICAgICAgYnVuZGxlci50cmFuc2Zvcm0oYmFiZWxpZnksIHtcbiAgICAgICAgICAgIHByZXNldHM6IFtyZXF1aXJlKCdAYmFiZWwvcHJlc2V0LWVudicpXSxcbiAgICAgICAgICAgIHBsdWdpbnM6IFtyZXF1aXJlKCdAYmFiZWwvcGx1Z2luLXByb3Bvc2FsLWNsYXNzLXByb3BlcnRpZXMnKV0sXG4gICAgICAgIH0pXG4gICAgICAgICAgICAuYnVuZGxlKChlcnI6IEVycm9yLCBidWZmZXI6IEJ1ZmZlcikgPT4ge1xuICAgICAgICAgICAgICAgIGlmIChlcnIpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnIpO1xuICAgICAgICAgICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB3cml0ZUZpbGVTeW5jKGRlc3QsIG5ldyBVaW50OEFycmF5KGJ1ZmZlciksICd1dGY4Jyk7XG4gICAgICAgICAgICAgICAgcmVzb2x2ZSgpO1xuICAgICAgICAgICAgfSk7XG4gICAgfSk7XG59XG5cbmNvbnN0IEhBU0hfTEVOID0gNTtcbmludGVyZmFjZSBJQXBwZW5kUmVzIHtcbiAgICBoYXNoOiBzdHJpbmc7XG4gICAgcGF0aHM6IHN0cmluZ1tdO1xufVxuLyoqXG4gKiDnu5nmn5Dkupvot6/lvoTmlofku7bmt7vliqAgbWQ1IOWQjue8gFxuICogQHBhcmFtIHBhdGhzXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBhcHBlbmRNZDVUb1BhdGhzKHBhdGhzOiBzdHJpbmdbXSk6IFByb21pc2U8SUFwcGVuZFJlcyB8IG51bGw+IHtcbiAgICBpZiAoIUFycmF5LmlzQXJyYXkocGF0aHMpKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICAvLyDlj4LkuI4gbWQ1IOiuoeeul+eahOaVsOaNrumcgOimgeaOkuW6j++8jOS4lOS4jeiDveW5tuWPkeWQpuWImeS8muW9seWTjeaVsOaNruiuoeeul1xuICAgIHBhdGhzID0gcGF0aHMuc29ydCgpO1xuICAgIGNvbnN0IGRhdGFBcnIgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHBhdGggb2YgcGF0aHMpIHtcbiAgICAgICAgbGV0IGRhdGE7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBkYXRhID0gYXdhaXQgcmVhZEZpbGUocGF0aCk7XG4gICAgICAgICAgICBkYXRhQXJyLnB1c2goZGF0YSk7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYHJlYWRGaWxlIHtsaW5rKCR7cGF0aH0pfWApO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBoYXNoID0gY2FsY01kNShkYXRhQXJyKTtcbiAgICBjb25zdCByZXN1bHRQYXRoczogc3RyaW5nW10gPSBbXTtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgcGF0aHMubWFwKChwYXRoLCBpKSA9PiB7XG4gICAgICAgICAgICAvLyDpnZ7otYTmupDnsbvmm7/mjaLlkI3lrZdcbiAgICAgICAgICAgIHJlc3VsdFBhdGhzW2ldID0gcGF0Y2hNZDVUb1BhdGgocGF0aCwgaGFzaCk7XG4gICAgICAgICAgICAvLyDorqHnrpflrowgaGFzaCDlgLzkuYvlkI7ov5vooYzmlLnlkI1cbiAgICAgICAgICAgIHJldHVybiByZW5hbWUocGF0aCwgcmVzdWx0UGF0aHNbaV0pO1xuICAgICAgICB9KSxcbiAgICApO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgICAgcGF0aHM6IHJlc3VsdFBhdGhzLFxuICAgICAgICBoYXNoLFxuICAgIH07XG59XG5cbi8qKlxuICog6K6h566X5p+Q5Liq5pWw5o2u55qEIG1kNSDlgLxcbiAqIEBwYXJhbSBkYXRhXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjYWxjTWQ1KGRhdGE6IChCdWZmZXIgfCBzdHJpbmcpIHwgQXJyYXk8QnVmZmVyIHwgc3RyaW5nPik6IHN0cmluZyB7XG4gICAgZGF0YSA9IEFycmF5LmlzQXJyYXkoZGF0YSkgPyBkYXRhIDogW2RhdGFdO1xuICAgIGNvbnN0IHsgY3JlYXRlSGFzaCB9ID0gcmVxdWlyZSgnY3J5cHRvJyk7XG4gICAgY29uc3QgY3J5cHRvSGFzaCA9IGNyZWF0ZUhhc2goJ21kNScpO1xuICAgIGRhdGEuZm9yRWFjaCgoZGF0YUl0ZW0pID0+IHtcbiAgICAgICAgY3J5cHRvSGFzaC51cGRhdGUoZGF0YUl0ZW0pO1xuICAgIH0pO1xuICAgIHJldHVybiBjcnlwdG9IYXNoLmRpZ2VzdCgnaGV4Jykuc2xpY2UoMCwgSEFTSF9MRU4pO1xufVxuXG4vKipcbiAqIOWwhuafkOS4qiBoYXNoIOWAvOa3u+WKoOWIsOafkOS4qui3r+W+hOS4ilxuICogQHBhcmFtIHRhcmdldFBhdGggXG4gKiBAcGFyYW0gaGFzaCBcbiAqIEByZXR1cm5zIFxuICovXG5leHBvcnQgZnVuY3Rpb24gcGF0Y2hNZDVUb1BhdGgodGFyZ2V0UGF0aDogc3RyaW5nLCBoYXNoOiBzdHJpbmcpIHtcbiAgICBjb25zdCBwYXJzZU9iaiA9IHBhcnNlKHRhcmdldFBhdGgpO1xuICAgIHBhcnNlT2JqLmJhc2UgPSAnJztcbiAgICBwYXJzZU9iai5uYW1lICs9IGAuJHtoYXNofWA7XG4gICAgcmV0dXJuIGZvcm1hdChwYXJzZU9iaik7XG59XG5cbi8qKlxuICog6I635Y+W5LiA5Liq6LWE5rqQIGxpYnJhcnkg5Zyw5Z2A6YeM55qEIGxpYnJhcnkg5paH5Lu25aS557ud5a+56Lev5b6EXG4gKiBAcGFyYW0gbGlicmFyeVBhdGggXG4gKiBAcmV0dXJucyBcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldExpYnJhcnlEaXIobGlicmFyeVBhdGg6IHN0cmluZykge1xuICAgIC8vIGxpYnJhcnkg5Zyw5Z2A5Y+v6IO95Zyo6aG555uu5YaF5Lmf5Y+v6IO95Zyo5YW25LuW5Lu75L2V5L2N572uXG4gICAgLy8g5q2k5aSE5Y+C6ICD5LqGIHV1aWQg5qih5Z2X55qEIGdldFV1aWRGcm9tTGliUGF0aCDmiYDnlKjmraPliJnmnaXojrflj5YgbGlicmFyeSDku6Xlj4rkuYvliY3nmoTot6/lvoRcbiAgICBjb25zdCBtYXRjaEluZm8gPSBsaWJyYXJ5UGF0aC5tYXRjaCgvKC4qKVsvXFxcXF1bMC05YS1mQS1GXXsyfVsvXFxcXF1bMC05YS1mQS1GLV17OCx9KChAWzAtOWEtZkEtRl17NSx9KSspPy4qLyk7XG4gICAgcmV0dXJuIG1hdGNoSW5mbyFbMV07XG59XG5cbi8vIOatpOW3peWFt+aWueazlei1sCB3b3JrZXJNYW5hZ2VyIOeuoeeQhu+8jOaWueS+v+WvueW8gOWQr+eahOi/m+eoi+WBmuS4reaWrVxuZXhwb3J0IGNvbnN0IHF1aWNrU3Bhd24gPSB3b3JrZXJNYW5hZ2VyLnF1aWNrU3Bhd24uYmluZCh3b3JrZXJNYW5hZ2VyKTtcblxuZXhwb3J0IGZ1bmN0aW9uIHF1ZXJ5SW1hZ2VBc3NldEZyb21TdWJBc3NldEJ5VXVpZChzdWJBc3NldFV1aWQ6IHN0cmluZykge1xuICAgIHJldHVybiBzdWJBc3NldFV1aWQuc3BsaXQoJ0AnKVswXTtcbn1cbiJdfQ==