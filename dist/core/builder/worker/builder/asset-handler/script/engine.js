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
exports.buildEngineX = buildEngineX;
exports.buildSplitEngine = buildSplitEngine;
exports.queryEngineImportMap = queryEngineImportMap;
const crypto_1 = require("crypto");
const path_1 = require("path");
const fs_extra_1 = require("fs-extra");
const ccBuild = __importStar(require("@cocos/ccbuild"));
const fs_extra_2 = __importDefault(require("fs-extra"));
const path_2 = __importDefault(require("path"));
const sub_process_manager_1 = require("../../../worker-pools/sub-process-manager");
const fast_glob_1 = __importDefault(require("fast-glob"));
const mangle_config_parser_1 = require("./mangle-config-parser");
const default_mangle_config_1 = require("./default-mangle-config");
const utils_1 = __importDefault(require("../../../../../base/utils"));
const utils_2 = require("../../utils");
const builder_config_1 = require("../../../../share/builder-config");
// 存储引擎复用参数的文件
const EngineCacheName = 'engine-cache';
/**
 * 见：https://github.com/cocos-creator/engine/pull/6735 中 build-engine 接口返回的注释
 *
 * 补充一下：
 * - 这个文件本来是为多模块设计的，里面记录了类似这样的映射：
 * ```js
 * {
 *   // 暴露给用户的模块名和实际模块文件
 *   "cc.core": "./cc.core.js",
 *   "cc.audio": "./cc.audio.js",
 * }
 * ```
 * - 如果分割了引擎，里面就是记录了如上的映射；
 * - 现在只有在微信下面分割了引擎。其它里面没有分割所以这个文件只记录了模块 `cc` 的映射：
 * ```js
 * {
 *   "cc": "./cc.js",
 * }
 * ```
 */
const exportsMetaFile = 'meta.json';
/**
 * 引擎构建
 * @param options
 * @param settings
 */
async function buildEngineX(options, ccEnvConstants) {
    const { output, metaFile } = await buildEngine(options, ccEnvConstants);
    await (0, fs_extra_1.emptyDir)(options.output);
    await (0, fs_extra_1.copy)(`${output}`, options.output, {
        recursive: true,
    });
    return { metaFile };
}
const fixedMd5Keys = [
    'debug',
    'sourceMaps',
    'includeModules',
    'engineVersion',
    'platformType',
    'split',
    'nativeCodeBundleMode',
    'targets',
    'entry',
    'noDeprecatedFeatures',
    'loose',
    'assetURLFormat',
    'flags',
    'preserveType',
    'wasmCompressionMode',
    'enableNamedRegisterForSystemJSModuleFormat',
    'mangleProperties',
    'inlineEnum',
];
async function buildEngine(options, ccEnvConstants) {
    // TODO
    const noDeprecatedFeaturesConfig = { value: false, version: '' };
    const loose = options.loose || false;
    const noDeprecatedFeatures = noDeprecatedFeaturesConfig.value ?
        (!noDeprecatedFeaturesConfig.version ? true : noDeprecatedFeaturesConfig.version) :
        undefined;
    const profileOptions = {
        noDeprecatedFeatures,
        loose,
    };
    const mangleConfigJsonPath = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'engine-mangle-config.json');
    if (options.mangleProperties && !await fs_extra_2.default.pathExists(mangleConfigJsonPath)) {
        console.debug(`mangleProperties is enabled, but engine-mangle-config.json not found, create default mangle configuration`);
        default_mangle_config_1.defaultMangleConfig.__doc_url__ = utils_1.default.Url.getDocUrl('advanced-topics/mangle-properties.html');
        await fs_extra_2.default.writeJson(mangleConfigJsonPath, default_mangle_config_1.defaultMangleConfig, { spaces: 2 });
    }
    else {
        console.debug(`mangleProperties is enabled, found engine-mangle-config.json, use it`);
    }
    // 计算缓存名字，并检查状态
    const md5Keys = options.md5Map.length === 0 ?
        fixedMd5Keys : options.md5Map.concat(fixedMd5Keys);
    let md5String = calcMd5String(Object.assign(profileOptions, options), md5Keys);
    if (options.mangleProperties) {
        md5String += `projectPath=${builder_config_1.BuildGlobalInfo.projectRoot},`;
        console.debug(`Found mangle config, append projectPath to md5String: ${md5String.split(',').join(',\n')}`);
    }
    const md5 = (0, crypto_1.createHash)('md5');
    const name = md5.update(md5String).digest('hex');
    // TODO 缓存引擎目录确认
    const output = (0, path_1.join)(options.entry, 'bin/temp', name);
    const metaDir = (0, path_1.join)((0, path_1.dirname)(output), `${name}.meta`);
    const watchFilesRecordFile = `${output}.watch-files.json`;
    const metaFile = (0, path_1.join)(metaDir, exportsMetaFile);
    if (options.useCache && await validateCache(output, watchFilesRecordFile) && await isValidMeta(metaFile)) {
        console.debug(`Use cache engine: {link(${output})}`);
        console.debug(`Use cache, md5String: ${md5String.split(',').join(',\n')}`);
        console.debug(`Use cache, options: ` + JSON.stringify(options, null, 2));
        return {
            output,
            metaFile,
        };
    }
    let mangleConfigJsonMtime = 0;
    let mangleProperties = false;
    if (options.mangleProperties) {
        if (ccEnvConstants.NATIVE) {
            // 原生平台由于某些类使用 .jsb.ts 替代 .ts，比如 node.jsb.ts 替代 node.ts，暂时无法支持属性压缩功能
            console.warn(`Currently, mangling internal properties is not supported on native platforms, current platform: ${options.platformType}`);
        }
        else {
            mangleProperties = (0, mangle_config_parser_1.parseMangleConfig)(mangleConfigJsonPath, options.platformType);
            if (mangleProperties === undefined) {
                console.debug(`engine-mangle-config.json not found, but mangleProperties is enabled, so enable mangleProperties with default mangle configuration`);
                mangleProperties = true;
            }
            else {
                mangleConfigJsonMtime = (await fs_extra_2.default.stat(mangleConfigJsonPath)).mtimeMs;
                console.debug(`mangleProperties: ${JSON.stringify(mangleProperties, null, 2)}`);
            }
        }
    }
    else {
        console.debug(`mangleProperties is disabled, platform: ${options.platformType}`);
    }
    const buildOptions = {
        incremental: watchFilesRecordFile,
        engine: options.entry,
        out: output,
        moduleFormat: 'system',
        compress: !options.debug,
        nativeCodeBundleMode: options.nativeCodeBundleMode,
        assetURLFormat: options.assetURLFormat,
        noDeprecatedFeatures,
        sourceMap: options.sourceMaps,
        targets: options.targets,
        loose,
        features: options.includeModules,
        platform: options.platformType,
        flags: options.flags,
        mode: 'BUILD',
        metaFile,
        preserveType: options.preserveType,
        wasmCompressionMode: options.wasmCompressionMode,
        enableNamedRegisterForSystemJSModuleFormat: options.enableNamedRegisterForSystemJSModuleFormat,
        inlineEnum: options.inlineEnum,
        mangleProperties,
        mangleConfigJsonMtime,
    };
    // 引擎编译目前编译内存占用较大，需要独立进程管理
    await sub_process_manager_1.workerManager.registerTask({
        name: 'build-engine',
        path: (0, path_1.join)(__dirname, './build-engine'),
        options: {
            cwd: options.entry,
        },
    });
    console.debug(`Cache is invalid, start build engine with options: ${JSON.stringify(buildOptions, null, 2)}`);
    console.debug(`md5String: ${md5String.split(',').join(',\n')}`);
    await sub_process_manager_1.workerManager.runTask('build-engine', 'buildEngineCommand', [buildOptions]);
    // await buildEngineCommand(buildOptions);
    await outputCacheJson(options, output);
    sub_process_manager_1.workerManager.kill('build-engine');
    console.debug(`build engine done: output: ${output}`);
    return {
        output,
        metaFile,
    };
}
async function buildSplitEngine(options) {
    // 引擎编译目前编译内存占用较大，需要独立进程管理
    await sub_process_manager_1.workerManager.registerTask({
        name: 'build-engine',
        path: (0, path_1.join)(__dirname, './build-engine'),
    });
    return await sub_process_manager_1.workerManager.runTask('build-engine', 'buildSeparateEngine', [options]);
    // return await buildSeparateEngine(options);
}
/**
 * 验证缓存引擎的有效性。
 * @param cache 引擎缓存路径。
 * @param incrementalFile 增量文件。
 */
async function validateCache(cache, incrementalFile) {
    if (!await fs_extra_2.default.pathExists(cache)) {
        console.debug(`Engine cache (${cache}) does not exist.`);
        return false;
    }
    let zeroCheck = false;
    try {
        const files = await (0, fast_glob_1.default)('**/*.js', {
            cwd: cache,
        });
        if (files.length !== 0) {
            zeroCheck = true;
        }
    }
    catch { }
    if (!zeroCheck) {
        console.warn(`Engine cache directory({link(${cache})}) exists but has empty content. It's abnormal.`);
        return false;
    }
    if (await ccBuild.buildEngine.isSourceChanged(incrementalFile)) {
        return false;
    }
    return true;
}
async function isValidMeta(metaFile) {
    if (!await (0, fs_extra_1.pathExists)(metaFile)) {
        return false;
    }
    let exportMeta;
    try {
        exportMeta = await fs_extra_2.default.readJson(metaFile);
    }
    catch (err) {
        return false;
    }
    if (typeof exportMeta !== 'object' || exportMeta === null) {
        return false;
    }
    const exports = exportMeta.exports;
    if (typeof exports !== 'object') {
        return false;
    }
    const mangleConfigJsonPath = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'engine-mangle-config.json');
    if (await fs_extra_2.default.pathExists(mangleConfigJsonPath)) {
        const currentMangleConfigJsonMtime = (await fs_extra_2.default.stat(mangleConfigJsonPath)).mtimeMs;
        const currentMangleConfigJsonReadableTime = new Date(currentMangleConfigJsonMtime).toLocaleString();
        const oldMangleConfigJsonMtime = exportMeta.mangleConfigJsonMtime;
        const oldMangleConfigJsonReadableTime = oldMangleConfigJsonMtime !== undefined ? new Date(oldMangleConfigJsonMtime).toLocaleString() : 0;
        if (currentMangleConfigJsonMtime !== oldMangleConfigJsonMtime) {
            console.debug(`engine-mangle-config.json mtime changed: now: ${currentMangleConfigJsonReadableTime} !== old: ${oldMangleConfigJsonReadableTime}`);
            return false;
        }
        else {
            console.debug(`engine-mangle-config.json mtime isn't changed: now: ${currentMangleConfigJsonReadableTime} === old: ${oldMangleConfigJsonReadableTime}`);
        }
    }
    return true;
}
function calcMd5String(config, keys) {
    let str = '';
    for (const key of keys) {
        str += `${key}=${JSON.stringify(config[key])},`;
    }
    return str;
}
/**
 * 生成引擎文件和对应的 map 文件
 * @param options
 * @param output
 */
async function outputCacheJson(options, output) {
    const dest = (0, path_1.join)((0, path_1.dirname)(output), `${EngineCacheName}.json`);
    let data = {};
    if (await (0, fs_extra_1.pathExists)(dest)) {
        data = await (0, fs_extra_1.readJson)(dest);
    }
    data = data || {};
    const hashName = (0, path_1.basename)(output);
    data[hashName] = options;
    await (0, fs_extra_1.outputJSON)(dest, data);
}
async function queryEngineImportMap(metaPath, enginePath, importMapDir, baseUrl) {
    let exportMeta;
    try {
        exportMeta = await fs_extra_2.default.readJson(metaPath);
    }
    catch (err) {
        throw new Error(`Failed to read engine export meta, engine might not have been build correctly: ${err}`);
    }
    const baseUrlObj = baseUrl ? new URL(baseUrl) : undefined;
    const getImportURL = (moduleFile) => {
        let importUrl;
        if (baseUrlObj) {
            importUrl = new URL(moduleFile, baseUrlObj).href;
        }
        else {
            importUrl = `./${(0, utils_2.relativeUrl)(importMapDir, path_2.default.join(enginePath, moduleFile))}`;
        }
        return importUrl;
    };
    const importMap = {};
    for (const [moduleName, moduleFile] of Object.entries(exportMeta.exports)) {
        // importMap.imports[moduleName] = getImportURL(moduleFile);
        importMap[moduleName] = getImportURL(moduleFile);
    }
    for (const [alias, moduleFile] of Object.entries(exportMeta.chunkAliases)) {
        // importMap.imports[alias] = getImportURL(moduleFile);
        importMap[alias] = getImportURL(moduleFile);
    }
    return importMap;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZW5naW5lLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci93b3JrZXIvYnVpbGRlci9hc3NldC1oYW5kbGVyL3NjcmlwdC9lbmdpbmUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQXdEYixvQ0FhQztBQXVKRCw0Q0FRQztBQWlHRCxvREFrQ0M7QUFyV0QsbUNBQW9DO0FBQ3BDLCtCQUErQztBQUMvQyx1Q0FNa0I7QUFDbEIsd0RBQTBDO0FBQzFDLHdEQUEwQjtBQUMxQixnREFBc0I7QUFDdEIsbUZBQTBFO0FBRTFFLDBEQUEyQjtBQUUzQixpRUFBMkQ7QUFDM0QsbUVBQThEO0FBRzlELHNFQUE4QztBQUM5Qyx1Q0FBMEM7QUFDMUMscUVBQW1FO0FBRW5FLGNBQWM7QUFDZCxNQUFNLGVBQWUsR0FBRyxjQUFjLENBQUM7QUFFdkM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7R0FtQkc7QUFDSCxNQUFNLGVBQWUsR0FBRyxXQUFXLENBQUM7QUFFcEM7Ozs7R0FJRztBQUNJLEtBQUssVUFBVSxZQUFZLENBQzlCLE9BQTBCLEVBQzFCLGNBQXlEO0lBRXpELE1BQU0sRUFBRSxNQUFNLEVBQUUsUUFBUSxFQUFFLEdBQUcsTUFBTSxXQUFXLENBQUMsT0FBTyxFQUFFLGNBQWMsQ0FBQyxDQUFDO0lBRXhFLE1BQU0sSUFBQSxtQkFBUSxFQUFDLE9BQU8sQ0FBQyxNQUFPLENBQUMsQ0FBQztJQUVoQyxNQUFNLElBQUEsZUFBSSxFQUFDLEdBQUcsTUFBTSxFQUFFLEVBQUUsT0FBTyxDQUFDLE1BQU8sRUFBRTtRQUNyQyxTQUFTLEVBQUUsSUFBSTtLQUNsQixDQUFDLENBQUM7SUFFSCxPQUFPLEVBQUUsUUFBUSxFQUFFLENBQUM7QUFDeEIsQ0FBQztBQVVELE1BQU0sWUFBWSxHQUF3RjtJQUN0RyxPQUFPO0lBQ1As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SyxNQUFNLENBQUMsS0FBSyxFQUFFLFVBQVUsQ0FBQyxJQUFJLE1BQU0sQ0FBQyxPQUFPLENBQUMsVUFBVSxDQUFDLFlBQVksQ0FBQyxFQUFFLENBQUM7UUFDeEUsdURBQXVEO1FBQ3ZELFNBQVMsQ0FBQyxLQUFLLENBQUMsR0FBRyxZQUFZLENBQUMsVUFBVSxDQUFDLENBQUM7SUFDaEQsQ0FBQztJQUNELE9BQU8sU0FBUyxDQUFDO0FBQ3JCLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB7IGNyZWF0ZUhhc2ggfSBmcm9tICdjcnlwdG8nO1xuaW1wb3J0IHsgYmFzZW5hbWUsIGRpcm5hbWUsIGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCB7XG4gICAgb3V0cHV0SlNPTixcbiAgICBwYXRoRXhpc3RzLFxuICAgIHJlYWRKc29uLFxuICAgIGVtcHR5RGlyLFxuICAgIGNvcHksXG59IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCAqIGFzIGNjQnVpbGQgZnJvbSAnQGNvY29zL2NjYnVpbGQnO1xuaW1wb3J0IGZzIGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCBwcyBmcm9tICdwYXRoJztcbmltcG9ydCB7IHdvcmtlck1hbmFnZXIgfSBmcm9tICcuLi8uLi8uLi93b3JrZXItcG9vbHMvc3ViLXByb2Nlc3MtbWFuYWdlcic7XG5pbXBvcnQgeyBidWlsZEVuZ2luZU9wdGlvbnMsIGJ1aWxkU2VwYXJhdGVFbmdpbmUgfSBmcm9tICcuL2J1aWxkLWVuZ2luZSc7XG5pbXBvcnQgZmcgZnJvbSAnZmFzdC1nbG9iJztcblxuaW1wb3J0IHsgcGFyc2VNYW5nbGVDb25maWcgfSBmcm9tICcuL21hbmdsZS1jb25maWctcGFyc2VyJztcbmltcG9ydCB7IGRlZmF1bHRNYW5nbGVDb25maWcgfSBmcm9tICcuL2RlZmF1bHQtbWFuZ2xlLWNvbmZpZyc7XG5pbXBvcnQgeyBTdGF0c1F1ZXJ5IH0gZnJvbSAnQGNvY29zL2NjYnVpbGQnO1xuaW1wb3J0IHsgSUJ1aWxkRW5naW5lUGFyYW0sIElJbnRlcm5hbEJ1aWxkT3B0aW9ucywgSUJ1aWxkU2VwYXJhdGVFbmdpbmVPcHRpb25zLCBJQnVpbGRTZXBhcmF0ZUVuZ2luZVJlc3VsdCB9IGZyb20gJy4uLy4uLy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IHsgcmVsYXRpdmVVcmwgfSBmcm9tICcuLi8uLi91dGlscyc7XG5pbXBvcnQgeyBCdWlsZEdsb2JhbEluZm8gfSBmcm9tICcuLi8uLi8uLi8uLi9zaGFyZS9idWlsZGVyLWNvbmZpZyc7XG5cbi8vIOWtmOWCqOW8leaTjuWkjeeUqOWPguaVsOeahOaWh+S7tlxuY29uc3QgRW5naW5lQ2FjaGVOYW1lID0gJ2VuZ2luZS1jYWNoZSc7XG5cbi8qKlxuICog6KeB77yaaHR0cHM6Ly9naXRodWIuY29tL2NvY29zLWNyZWF0b3IvZW5naW5lL3B1bGwvNjczNSDkuK0gYnVpbGQtZW5naW5lIOaOpeWPo+i/lOWbnueahOazqOmHilxuICpcbiAqIOihpeWFheS4gOS4i++8mlxuICogLSDov5nkuKrmlofku7bmnKzmnaXmmK/kuLrlpJrmqKHlnZforr7orqHnmoTvvIzph4zpnaLorrDlvZXkuobnsbvkvLzov5nmoLfnmoTmmKDlsITvvJpcbiAqIGBgYGpzXG4gKiB7XG4gKiAgIC8vIOaatOmcsue7meeUqOaIt+eahOaooeWdl+WQjeWSjOWunumZheaooeWdl+aWh+S7tlxuICogICBcImNjLmNvcmVcIjogXCIuL2NjLmNvcmUuanNcIixcbiAqICAgXCJjYy5hdWRpb1wiOiBcIi4vY2MuYXVkaW8uanNcIixcbiAqIH1cbiAqIGBgYFxuICogLSDlpoLmnpzliIblibLkuoblvJXmk47vvIzph4zpnaLlsLHmmK/orrDlvZXkuoblpoLkuIrnmoTmmKDlsITvvJtcbiAqIC0g546w5Zyo5Y+q5pyJ5Zyo5b6u5L+h5LiL6Z2i5YiG5Ymy5LqG5byV5pOO44CC5YW25a6D6YeM6Z2i5rKh5pyJ5YiG5Ymy5omA5Lul6L+Z5Liq5paH5Lu25Y+q6K6w5b2V5LqG5qih5Z2XIGBjY2Ag55qE5pig5bCE77yaXG4gKiBgYGBqc1xuICoge1xuICogICBcImNjXCI6IFwiLi9jYy5qc1wiLFxuICogfVxuICogYGBgXG4gKi9cbmNvbnN0IGV4cG9ydHNNZXRhRmlsZSA9ICdtZXRhLmpzb24nO1xuXG4vKipcbiAqIOW8leaTjuaehOW7ulxuICogQHBhcmFtIG9wdGlvbnNcbiAqIEBwYXJhbSBzZXR0aW5nc1xuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gYnVpbGRFbmdpbmVYKFxuICAgIG9wdGlvbnM6IElCdWlsZEVuZ2luZVBhcmFtLFxuICAgIGNjRW52Q29uc3RhbnRzOiBTdGF0c1F1ZXJ5LkNvbnN0YW50TWFuYWdlci5DQ0VudkNvbnN0YW50cyxcbikge1xuICAgIGNvbnN0IHsgb3V0cHV0LCBtZXRhRmlsZSB9ID0gYXdhaXQgYnVpbGRFbmdpbmUob3B0aW9ucywgY2NFbnZDb25zdGFudHMpO1xuXG4gICAgYXdhaXQgZW1wdHlEaXIob3B0aW9ucy5vdXRwdXQhKTtcblxuICAgIGF3YWl0IGNvcHkoYCR7b3V0cHV0fWAsIG9wdGlvbnMub3V0cHV0ISwge1xuICAgICAgICByZWN1cnNpdmU6IHRydWUsXG4gICAgfSk7XG5cbiAgICByZXR1cm4geyBtZXRhRmlsZSB9O1xufVxuXG4vKipcbiAqIOi/meS6m+mAiemhueaYr+adpeiHquS6juiuvue9rueahO+8jOS5n+WKoOWFpee8k+WtmOajgOa1i+OAglxuICovXG5pbnRlcmZhY2UgUHJvZmlsZU9wdGlvbnMge1xuICAgIG5vRGVwcmVjYXRlZEZlYXR1cmVzOiBzdHJpbmcgfCBib29sZWFuIHwgdW5kZWZpbmVkO1xuICAgIGxvb3NlOiBib29sZWFuO1xufVxuXG5jb25zdCBmaXhlZE1kNUtleXM6IHJlYWRvbmx5IChrZXlvZiBJSW50ZXJuYWxCdWlsZE9wdGlvbnNbJ2J1aWxkRW5naW5lUGFyYW0nXSB8IGtleW9mIFByb2ZpbGVPcHRpb25zKVtdID0gW1xuICAgICdkZWJ1ZycsXG4gICAgJ3NvdXJjZU1hcHMnLFxuICAgICdpbmNsdWRlTW9kdWxlcycsXG4gICAgJ2VuZ2luZVZlcnNpb24nLFxuICAgICdwbGF0Zm9ybVR5cGUnLFxuICAgICdzcGxpdCcsXG4gICAgJ25hdGl2ZUNvZGVCdW5kbGVNb2RlJyxcbiAgICAndGFyZ2V0cycsXG4gICAgJ2VudHJ5JyxcbiAgICAnbm9EZXByZWNhdGVkRmVhdHVyZXMnLFxuICAgICdsb29zZScsXG4gICAgJ2Fzc2V0VVJMRm9ybWF0JyxcbiAgICAnZmxhZ3MnLFxuICAgICdwcmVzZXJ2ZVR5cGUnLFxuICAgICd3YXNtQ29tcHJlc3Npb25Nb2RlJyxcbiAgICAnZW5hYmxlTmFtZWRSZWdpc3RlckZvclN5c3RlbUpTTW9kdWxlRm9ybWF0JyxcbiAgICAnbWFuZ2xlUHJvcGVydGllcycsXG4gICAgJ2lubGluZUVudW0nLFxuXTtcblxuYXN5bmMgZnVuY3Rpb24gYnVpbGRFbmdpbmUob3B0aW9uczogSUJ1aWxkRW5naW5lUGFyYW0sIGNjRW52Q29uc3RhbnRzOiBTdGF0c1F1ZXJ5LkNvbnN0YW50TWFuYWdlci5DQ0VudkNvbnN0YW50cykge1xuICAgIC8vIFRPRE9cbiAgICBjb25zdCBub0RlcHJlY2F0ZWRGZWF0dXJlc0NvbmZpZzogeyB2YWx1ZTogYm9vbGVhbiwgdmVyc2lvbjogc3RyaW5nIH0gPSB7IHZhbHVlOiBmYWxzZSwgdmVyc2lvbjogJycgfTtcbiAgICBjb25zdCBsb29zZTogYm9vbGVhbiA9IG9wdGlvbnMubG9vc2UgfHwgZmFsc2U7XG5cbiAgICBjb25zdCBub0RlcHJlY2F0ZWRGZWF0dXJlcyA9IG5vRGVwcmVjYXRlZEZlYXR1cmVzQ29uZmlnLnZhbHVlID9cbiAgICAgICAgKCFub0RlcHJlY2F0ZWRGZWF0dXJlc0NvbmZpZy52ZXJzaW9uID8gdHJ1ZSA6IG5vRGVwcmVjYXRlZEZlYXR1cmVzQ29uZmlnLnZlcnNpb24pIDpcbiAgICAgICAgdW5kZWZpbmVkO1xuXG4gICAgY29uc3QgcHJvZmlsZU9wdGlvbnM6IFByb2ZpbGVPcHRpb25zID0ge1xuICAgICAgICBub0RlcHJlY2F0ZWRGZWF0dXJlcyxcbiAgICAgICAgbG9vc2UsXG4gICAgfTtcblxuICAgIGNvbnN0IG1hbmdsZUNvbmZpZ0pzb25QYXRoID0gam9pbihCdWlsZEdsb2JhbEluZm8ucHJvamVjdFJvb3QsICdlbmdpbmUtbWFuZ2xlLWNvbmZpZy5qc29uJyk7XG4gICAgaWYgKG9wdGlvbnMubWFuZ2xlUHJvcGVydGllcyAmJiAhYXdhaXQgZnMucGF0aEV4aXN0cyhtYW5nbGVDb25maWdKc29uUGF0aCkpIHtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgbWFuZ2xlUHJvcGVydGllcyBpcyBlbmFibGVkLCBidXQgZW5naW5lLW1hbmdsZS1jb25maWcuanNvbiBub3QgZm91bmQsIGNyZWF0ZSBkZWZhdWx0IG1hbmdsZSBjb25maWd1cmF0aW9uYCk7XG4gICAgICAgIGRlZmF1bHRNYW5nbGVDb25maWcuX19kb2NfdXJsX18gPSB1dGlscy5VcmwuZ2V0RG9jVXJsKCdhZHZhbmNlZC10b3BpY3MvbWFuZ2xlLXByb3BlcnRpZXMuaHRtbCcpO1xuICAgICAgICBhd2FpdCBmcy53cml0ZUpzb24obWFuZ2xlQ29uZmlnSnNvblBhdGgsIGRlZmF1bHRNYW5nbGVDb25maWcsIHsgc3BhY2VzOiAyIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYG1hbmdsZVByb3BlcnRpZXMgaXMgZW5hYmxlZCwgZm91bmQgZW5naW5lLW1hbmdsZS1jb25maWcuanNvbiwgdXNlIGl0YCk7XG4gICAgfVxuXG4gICAgLy8g6K6h566X57yT5a2Y5ZCN5a2X77yM5bm25qOA5p+l54q25oCBXG4gICAgY29uc3QgbWQ1S2V5cyA9IG9wdGlvbnMubWQ1TWFwLmxlbmd0aCA9PT0gMCA/XG4gICAgICAgIGZpeGVkTWQ1S2V5cyA6IG9wdGlvbnMubWQ1TWFwLmNvbmNhdChmaXhlZE1kNUtleXMpO1xuICAgIGxldCBtZDVTdHJpbmcgPSBjYWxjTWQ1U3RyaW5nKE9iamVjdC5hc3NpZ24ocHJvZmlsZU9wdGlvbnMsIG9wdGlvbnMpLCBtZDVLZXlzKTtcblxuICAgIGlmIChvcHRpb25zLm1hbmdsZVByb3BlcnRpZXMpIHtcbiAgICAgICAgbWQ1U3RyaW5nICs9IGBwcm9qZWN0UGF0aD0ke0J1aWxkR2xvYmFsSW5mby5wcm9qZWN0Um9vdH0sYDtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgRm91bmQgbWFuZ2xlIGNvbmZpZywgYXBwZW5kIHByb2plY3RQYXRoIHRvIG1kNVN0cmluZzogJHttZDVTdHJpbmcuc3BsaXQoJywnKS5qb2luKCcsXFxuJyl9YCk7XG4gICAgfVxuXG4gICAgY29uc3QgbWQ1ID0gY3JlYXRlSGFzaCgnbWQ1Jyk7XG4gICAgY29uc3QgbmFtZSA9IG1kNS51cGRhdGUobWQ1U3RyaW5nKS5kaWdlc3QoJ2hleCcpO1xuICAgIC8vIFRPRE8g57yT5a2Y5byV5pOO55uu5b2V56Gu6K6kXG4gICAgY29uc3Qgb3V0cHV0ID0gam9pbihvcHRpb25zLmVudHJ5LCAnYmluL3RlbXAnLCBuYW1lKTtcbiAgICBjb25zdCBtZXRhRGlyID0gam9pbihkaXJuYW1lKG91dHB1dCksIGAke25hbWV9Lm1ldGFgKTtcbiAgICBjb25zdCB3YXRjaEZpbGVzUmVjb3JkRmlsZSA9IGAke291dHB1dH0ud2F0Y2gtZmlsZXMuanNvbmA7XG4gICAgY29uc3QgbWV0YUZpbGUgPSBqb2luKG1ldGFEaXIsIGV4cG9ydHNNZXRhRmlsZSk7XG5cbiAgICBpZiAob3B0aW9ucy51c2VDYWNoZSAmJiBhd2FpdCB2YWxpZGF0ZUNhY2hlKG91dHB1dCwgd2F0Y2hGaWxlc1JlY29yZEZpbGUpICYmIGF3YWl0IGlzVmFsaWRNZXRhKG1ldGFGaWxlKSkge1xuICAgICAgICBjb25zb2xlLmRlYnVnKGBVc2UgY2FjaGUgZW5naW5lOiB7bGluaygke291dHB1dH0pfWApO1xuICAgICAgICBjb25zb2xlLmRlYnVnKGBVc2UgY2FjaGUsIG1kNVN0cmluZzogJHttZDVTdHJpbmcuc3BsaXQoJywnKS5qb2luKCcsXFxuJyl9YCk7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYFVzZSBjYWNoZSwgb3B0aW9uczogYCArIEpTT04uc3RyaW5naWZ5KG9wdGlvbnMsIG51bGwsIDIpKTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIG91dHB1dCxcbiAgICAgICAgICAgIG1ldGFGaWxlLFxuICAgICAgICB9O1xuICAgIH1cblxuICAgIGxldCBtYW5nbGVDb25maWdKc29uTXRpbWUgPSAwO1xuICAgIGxldCBtYW5nbGVQcm9wZXJ0aWVzOiBidWlsZEVuZ2luZU9wdGlvbnNbJ21hbmdsZVByb3BlcnRpZXMnXSA9IGZhbHNlO1xuICAgIGlmIChvcHRpb25zLm1hbmdsZVByb3BlcnRpZXMpIHtcbiAgICAgICAgaWYgKGNjRW52Q29uc3RhbnRzLk5BVElWRSkge1xuICAgICAgICAgICAgLy8g5Y6f55Sf5bmz5Y+w55Sx5LqO5p+Q5Lqb57G75L2/55SoIC5qc2IudHMg5pu/5LujIC50c++8jOavlOWmgiBub2RlLmpzYi50cyDmm7/ku6Mgbm9kZS50c++8jOaaguaXtuaXoOazleaUr+aMgeWxnuaAp+WOi+e8qeWKn+iDvVxuICAgICAgICAgICAgY29uc29sZS53YXJuKGBDdXJyZW50bHksIG1hbmdsaW5nIGludGVybmFsIHByb3BlcnRpZXMgaXMgbm90IHN1cHBvcnRlZCBvbiBuYXRpdmUgcGxhdGZvcm1zLCBjdXJyZW50IHBsYXRmb3JtOiAke29wdGlvbnMucGxhdGZvcm1UeXBlfWApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbWFuZ2xlUHJvcGVydGllcyA9IHBhcnNlTWFuZ2xlQ29uZmlnKG1hbmdsZUNvbmZpZ0pzb25QYXRoLCBvcHRpb25zLnBsYXRmb3JtVHlwZSk7XG4gICAgICAgICAgICBpZiAobWFuZ2xlUHJvcGVydGllcyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgZW5naW5lLW1hbmdsZS1jb25maWcuanNvbiBub3QgZm91bmQsIGJ1dCBtYW5nbGVQcm9wZXJ0aWVzIGlzIGVuYWJsZWQsIHNvIGVuYWJsZSBtYW5nbGVQcm9wZXJ0aWVzIHdpdGggZGVmYXVsdCBtYW5nbGUgY29uZmlndXJhdGlvbmApO1xuICAgICAgICAgICAgICAgIG1hbmdsZVByb3BlcnRpZXMgPSB0cnVlO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBtYW5nbGVDb25maWdKc29uTXRpbWUgPSAoYXdhaXQgZnMuc3RhdChtYW5nbGVDb25maWdKc29uUGF0aCkpLm10aW1lTXM7XG4gICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgbWFuZ2xlUHJvcGVydGllczogJHtKU09OLnN0cmluZ2lmeShtYW5nbGVQcm9wZXJ0aWVzLCBudWxsLCAyKX1gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoYG1hbmdsZVByb3BlcnRpZXMgaXMgZGlzYWJsZWQsIHBsYXRmb3JtOiAke29wdGlvbnMucGxhdGZvcm1UeXBlfWApO1xuICAgIH1cblxuICAgIGNvbnN0IGJ1aWxkT3B0aW9uczogYnVpbGRFbmdpbmVPcHRpb25zID0ge1xuICAgICAgICBpbmNyZW1lbnRhbDogd2F0Y2hGaWxlc1JlY29yZEZpbGUsXG4gICAgICAgIGVuZ2luZTogb3B0aW9ucy5lbnRyeSxcbiAgICAgICAgb3V0OiBvdXRwdXQsXG4gICAgICAgIG1vZHVsZUZvcm1hdDogJ3N5c3RlbScsXG4gICAgICAgIGNvbXByZXNzOiAhb3B0aW9ucy5kZWJ1ZyxcbiAgICAgICAgbmF0aXZlQ29kZUJ1bmRsZU1vZGU6IG9wdGlvbnMubmF0aXZlQ29kZUJ1bmRsZU1vZGUsXG4gICAgICAgIGFzc2V0VVJMRm9ybWF0OiBvcHRpb25zLmFzc2V0VVJMRm9ybWF0LFxuICAgICAgICBub0RlcHJlY2F0ZWRGZWF0dXJlcyxcbiAgICAgICAgc291cmNlTWFwOiBvcHRpb25zLnNvdXJjZU1hcHMsXG4gICAgICAgIHRhcmdldHM6IG9wdGlvbnMudGFyZ2V0cyxcbiAgICAgICAgbG9vc2UsXG4gICAgICAgIGZlYXR1cmVzOiBvcHRpb25zLmluY2x1ZGVNb2R1bGVzLFxuICAgICAgICBwbGF0Zm9ybTogb3B0aW9ucy5wbGF0Zm9ybVR5cGUsXG4gICAgICAgIGZsYWdzOiBvcHRpb25zLmZsYWdzLFxuICAgICAgICBtb2RlOiAnQlVJTEQnLFxuICAgICAgICBtZXRhRmlsZSxcbiAgICAgICAgcHJlc2VydmVUeXBlOiBvcHRpb25zLnByZXNlcnZlVHlwZSxcbiAgICAgICAgd2FzbUNvbXByZXNzaW9uTW9kZTogb3B0aW9ucy53YXNtQ29tcHJlc3Npb25Nb2RlLFxuICAgICAgICBlbmFibGVOYW1lZFJlZ2lzdGVyRm9yU3lzdGVtSlNNb2R1bGVGb3JtYXQ6IG9wdGlvbnMuZW5hYmxlTmFtZWRSZWdpc3RlckZvclN5c3RlbUpTTW9kdWxlRm9ybWF0LFxuICAgICAgICBpbmxpbmVFbnVtOiBvcHRpb25zLmlubGluZUVudW0sXG4gICAgICAgIG1hbmdsZVByb3BlcnRpZXMsXG4gICAgICAgIG1hbmdsZUNvbmZpZ0pzb25NdGltZSxcbiAgICB9O1xuXG4gICAgLy8g5byV5pOO57yW6K+R55uu5YmN57yW6K+R5YaF5a2Y5Y2g55So6L6D5aSn77yM6ZyA6KaB54us56uL6L+b56iL566h55CGXG4gICAgYXdhaXQgd29ya2VyTWFuYWdlci5yZWdpc3RlclRhc2soe1xuICAgICAgICBuYW1lOiAnYnVpbGQtZW5naW5lJyxcbiAgICAgICAgcGF0aDogam9pbihfX2Rpcm5hbWUsICcuL2J1aWxkLWVuZ2luZScpLFxuICAgICAgICBvcHRpb25zOiB7XG4gICAgICAgICAgICBjd2Q6IG9wdGlvbnMuZW50cnksXG4gICAgICAgIH0sXG4gICAgfSk7XG4gICAgY29uc29sZS5kZWJ1ZyhgQ2FjaGUgaXMgaW52YWxpZCwgc3RhcnQgYnVpbGQgZW5naW5lIHdpdGggb3B0aW9uczogJHtKU09OLnN0cmluZ2lmeShidWlsZE9wdGlvbnMsIG51bGwsIDIpfWApO1xuICAgIGNvbnNvbGUuZGVidWcoYG1kNVN0cmluZzogJHttZDVTdHJpbmcuc3BsaXQoJywnKS5qb2luKCcsXFxuJyl9YCk7XG4gICAgYXdhaXQgd29ya2VyTWFuYWdlci5ydW5UYXNrKCdidWlsZC1lbmdpbmUnLCAnYnVpbGRFbmdpbmVDb21tYW5kJywgW2J1aWxkT3B0aW9uc10pO1xuICAgIC8vIGF3YWl0IGJ1aWxkRW5naW5lQ29tbWFuZChidWlsZE9wdGlvbnMpO1xuXG4gICAgYXdhaXQgb3V0cHV0Q2FjaGVKc29uKG9wdGlvbnMsIG91dHB1dCk7XG4gICAgd29ya2VyTWFuYWdlci5raWxsKCdidWlsZC1lbmdpbmUnKTtcblxuICAgIGNvbnNvbGUuZGVidWcoYGJ1aWxkIGVuZ2luZSBkb25lOiBvdXRwdXQ6ICR7b3V0cHV0fWApO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgICAgb3V0cHV0LFxuICAgICAgICBtZXRhRmlsZSxcbiAgICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gYnVpbGRTcGxpdEVuZ2luZShvcHRpb25zOiBJQnVpbGRTZXBhcmF0ZUVuZ2luZU9wdGlvbnMpOiBQcm9taXNlPElCdWlsZFNlcGFyYXRlRW5naW5lUmVzdWx0PiB7XG4gICAgLy8g5byV5pOO57yW6K+R55uu5YmN57yW6K+R5YaF5a2Y5Y2g55So6L6D5aSn77yM6ZyA6KaB54us56uL6L+b56iL566h55CGXG4gICAgYXdhaXQgd29ya2VyTWFuYWdlci5yZWdpc3RlclRhc2soe1xuICAgICAgICBuYW1lOiAnYnVpbGQtZW5naW5lJyxcbiAgICAgICAgcGF0aDogam9pbihfX2Rpcm5hbWUsICcuL2J1aWxkLWVuZ2luZScpLFxuICAgIH0pO1xuICAgIHJldHVybiBhd2FpdCB3b3JrZXJNYW5hZ2VyLnJ1blRhc2soJ2J1aWxkLWVuZ2luZScsICdidWlsZFNlcGFyYXRlRW5naW5lJywgW29wdGlvbnNdKTtcbiAgICAvLyByZXR1cm4gYXdhaXQgYnVpbGRTZXBhcmF0ZUVuZ2luZShvcHRpb25zKTtcbn1cbi8qKlxuICog6aqM6K+B57yT5a2Y5byV5pOO55qE5pyJ5pWI5oCn44CCXG4gKiBAcGFyYW0gY2FjaGUg5byV5pOO57yT5a2Y6Lev5b6E44CCXG4gKiBAcGFyYW0gaW5jcmVtZW50YWxGaWxlIOWinumHj+aWh+S7tuOAglxuICovXG5hc3luYyBmdW5jdGlvbiB2YWxpZGF0ZUNhY2hlKGNhY2hlOiBzdHJpbmcsIGluY3JlbWVudGFsRmlsZTogc3RyaW5nKSB7XG4gICAgaWYgKCFhd2FpdCBmcy5wYXRoRXhpc3RzKGNhY2hlKSkge1xuICAgICAgICBjb25zb2xlLmRlYnVnKGBFbmdpbmUgY2FjaGUgKCR7Y2FjaGV9KSBkb2VzIG5vdCBleGlzdC5gKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGxldCB6ZXJvQ2hlY2sgPSBmYWxzZTtcbiAgICB0cnkge1xuICAgICAgICBjb25zdCBmaWxlcyA9IGF3YWl0IGZnKCcqKi8qLmpzJywge1xuICAgICAgICAgICAgY3dkOiBjYWNoZSxcbiAgICAgICAgfSk7XG4gICAgICAgIGlmIChmaWxlcy5sZW5ndGggIT09IDApIHtcbiAgICAgICAgICAgIHplcm9DaGVjayA9IHRydWU7XG4gICAgICAgIH1cbiAgICB9IGNhdGNoIHsgfVxuXG4gICAgaWYgKCF6ZXJvQ2hlY2spIHtcbiAgICAgICAgY29uc29sZS53YXJuKGBFbmdpbmUgY2FjaGUgZGlyZWN0b3J5KHtsaW5rKCR7Y2FjaGV9KX0pIGV4aXN0cyBidXQgaGFzIGVtcHR5IGNvbnRlbnQuIEl0J3MgYWJub3JtYWwuYCk7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAoYXdhaXQgY2NCdWlsZC5idWlsZEVuZ2luZS5pc1NvdXJjZUNoYW5nZWQoaW5jcmVtZW50YWxGaWxlKSkge1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcmV0dXJuIHRydWU7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGlzVmFsaWRNZXRhKG1ldGFGaWxlOiBzdHJpbmcpIHtcbiAgICBpZiAoIWF3YWl0IHBhdGhFeGlzdHMobWV0YUZpbGUpKSB7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBsZXQgZXhwb3J0TWV0YTogdW5rbm93bjtcbiAgICB0cnkge1xuICAgICAgICBleHBvcnRNZXRhID0gYXdhaXQgZnMucmVhZEpzb24obWV0YUZpbGUpO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgaWYgKHR5cGVvZiBleHBvcnRNZXRhICE9PSAnb2JqZWN0JyB8fCBleHBvcnRNZXRhID09PSBudWxsKSB7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBleHBvcnRzID0gKGV4cG9ydE1ldGEgYXMgeyBleHBvcnRzPzogdW5rbm93biB9KS5leHBvcnRzO1xuICAgIGlmICh0eXBlb2YgZXhwb3J0cyAhPT0gJ29iamVjdCcpIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IG1hbmdsZUNvbmZpZ0pzb25QYXRoID0gam9pbihCdWlsZEdsb2JhbEluZm8ucHJvamVjdFJvb3QsICdlbmdpbmUtbWFuZ2xlLWNvbmZpZy5qc29uJyk7XG4gICAgaWYgKGF3YWl0IGZzLnBhdGhFeGlzdHMobWFuZ2xlQ29uZmlnSnNvblBhdGgpKSB7XG4gICAgICAgIGNvbnN0IGN1cnJlbnRNYW5nbGVDb25maWdKc29uTXRpbWUgPSAoYXdhaXQgZnMuc3RhdChtYW5nbGVDb25maWdKc29uUGF0aCkpLm10aW1lTXM7XG4gICAgICAgIGNvbnN0IGN1cnJlbnRNYW5nbGVDb25maWdKc29uUmVhZGFibGVUaW1lID0gbmV3IERhdGUoY3VycmVudE1hbmdsZUNvbmZpZ0pzb25NdGltZSkudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICAgICAgY29uc3Qgb2xkTWFuZ2xlQ29uZmlnSnNvbk10aW1lID0gKGV4cG9ydE1ldGEgYXMgeyBtYW5nbGVDb25maWdKc29uTXRpbWU/OiBudW1iZXIgfSkubWFuZ2xlQ29uZmlnSnNvbk10aW1lO1xuICAgICAgICBjb25zdCBvbGRNYW5nbGVDb25maWdKc29uUmVhZGFibGVUaW1lID0gb2xkTWFuZ2xlQ29uZmlnSnNvbk10aW1lICE9PSB1bmRlZmluZWQgPyBuZXcgRGF0ZShvbGRNYW5nbGVDb25maWdKc29uTXRpbWUpLnRvTG9jYWxlU3RyaW5nKCkgOiAwO1xuICAgICAgICBpZiAoY3VycmVudE1hbmdsZUNvbmZpZ0pzb25NdGltZSAhPT0gb2xkTWFuZ2xlQ29uZmlnSnNvbk10aW1lKSB7XG4gICAgICAgICAgICBjb25zb2xlLmRlYnVnKGBlbmdpbmUtbWFuZ2xlLWNvbmZpZy5qc29uIG10aW1lIGNoYW5nZWQ6IG5vdzogJHtjdXJyZW50TWFuZ2xlQ29uZmlnSnNvblJlYWRhYmxlVGltZX0gIT09IG9sZDogJHtvbGRNYW5nbGVDb25maWdKc29uUmVhZGFibGVUaW1lfWApO1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgZW5naW5lLW1hbmdsZS1jb25maWcuanNvbiBtdGltZSBpc24ndCBjaGFuZ2VkOiBub3c6ICR7Y3VycmVudE1hbmdsZUNvbmZpZ0pzb25SZWFkYWJsZVRpbWV9ID09PSBvbGQ6ICR7b2xkTWFuZ2xlQ29uZmlnSnNvblJlYWRhYmxlVGltZX1gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB0cnVlO1xufVxuXG5mdW5jdGlvbiBjYWxjTWQ1U3RyaW5nKGNvbmZpZzogSUJ1aWxkRW5naW5lUGFyYW0sIGtleXM6IHJlYWRvbmx5IHN0cmluZ1tdKSB7XG4gICAgbGV0IHN0ciA9ICcnO1xuICAgIGZvciAoY29uc3Qga2V5IG9mIGtleXMgYXMgKGtleW9mIElCdWlsZEVuZ2luZVBhcmFtKVtdKSB7XG4gICAgICAgIHN0ciArPSBgJHtrZXl9PSR7SlNPTi5zdHJpbmdpZnkoY29uZmlnW2tleV0pfSxgO1xuICAgIH1cbiAgICByZXR1cm4gc3RyO1xufVxuXG4vKipcbiAqIOeUn+aIkOW8leaTjuaWh+S7tuWSjOWvueW6lOeahCBtYXAg5paH5Lu2XG4gKiBAcGFyYW0gb3B0aW9uc1xuICogQHBhcmFtIG91dHB1dFxuICovXG5hc3luYyBmdW5jdGlvbiBvdXRwdXRDYWNoZUpzb24ob3B0aW9uczogSUJ1aWxkRW5naW5lUGFyYW0sIG91dHB1dDogc3RyaW5nKSB7XG4gICAgY29uc3QgZGVzdCA9IGpvaW4oZGlybmFtZShvdXRwdXQpLCBgJHtFbmdpbmVDYWNoZU5hbWV9Lmpzb25gKTtcbiAgICBsZXQgZGF0YTogYW55ID0ge307XG4gICAgaWYgKGF3YWl0IHBhdGhFeGlzdHMoZGVzdCkpIHtcbiAgICAgICAgZGF0YSA9IGF3YWl0IHJlYWRKc29uKGRlc3QpO1xuICAgIH1cbiAgICBkYXRhID0gZGF0YSB8fCB7fTtcbiAgICBjb25zdCBoYXNoTmFtZSA9IGJhc2VuYW1lKG91dHB1dCk7XG4gICAgZGF0YVtoYXNoTmFtZV0gPSBvcHRpb25zO1xuICAgIGF3YWl0IG91dHB1dEpTT04oZGVzdCwgZGF0YSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBxdWVyeUVuZ2luZUltcG9ydE1hcChcbiAgICBtZXRhUGF0aDogc3RyaW5nLCBlbmdpbmVQYXRoOiBzdHJpbmcsXG4gICAgaW1wb3J0TWFwRGlyOiBzdHJpbmcsXG4gICAgYmFzZVVybD86IHN0cmluZykge1xuICAgIGxldCBleHBvcnRNZXRhOiBjY0J1aWxkLmJ1aWxkRW5naW5lLlJlc3VsdDtcbiAgICB0cnkge1xuICAgICAgICBleHBvcnRNZXRhID0gYXdhaXQgZnMucmVhZEpzb24obWV0YVBhdGgpO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEZhaWxlZCB0byByZWFkIGVuZ2luZSBleHBvcnQgbWV0YSwgZW5naW5lIG1pZ2h0IG5vdCBoYXZlIGJlZW4gYnVpbGQgY29ycmVjdGx5OiAke2Vycn1gKTtcbiAgICB9XG5cbiAgICBjb25zdCBiYXNlVXJsT2JqID0gYmFzZVVybCA/IG5ldyBVUkwoYmFzZVVybCkgOiB1bmRlZmluZWQ7XG5cbiAgICBjb25zdCBnZXRJbXBvcnRVUkwgPSAobW9kdWxlRmlsZTogc3RyaW5nKSA9PiB7XG4gICAgICAgIGxldCBpbXBvcnRVcmw6IHN0cmluZztcbiAgICAgICAgaWYgKGJhc2VVcmxPYmopIHtcbiAgICAgICAgICAgIGltcG9ydFVybCA9IG5ldyBVUkwobW9kdWxlRmlsZSwgYmFzZVVybE9iaikuaHJlZjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGltcG9ydFVybCA9IGAuLyR7cmVsYXRpdmVVcmwoaW1wb3J0TWFwRGlyLCBwcy5qb2luKGVuZ2luZVBhdGgsIG1vZHVsZUZpbGUpKX1gO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBpbXBvcnRVcmw7XG4gICAgfTtcblxuICAgIGNvbnN0IGltcG9ydE1hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9O1xuICAgIGZvciAoY29uc3QgW21vZHVsZU5hbWUsIG1vZHVsZUZpbGVdIG9mIE9iamVjdC5lbnRyaWVzKGV4cG9ydE1ldGEuZXhwb3J0cykpIHtcbiAgICAgICAgLy8gaW1wb3J0TWFwLmltcG9ydHNbbW9kdWxlTmFtZV0gPSBnZXRJbXBvcnRVUkwobW9kdWxlRmlsZSk7XG4gICAgICAgIGltcG9ydE1hcFttb2R1bGVOYW1lXSA9IGdldEltcG9ydFVSTChtb2R1bGVGaWxlKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IFthbGlhcywgbW9kdWxlRmlsZV0gb2YgT2JqZWN0LmVudHJpZXMoZXhwb3J0TWV0YS5jaHVua0FsaWFzZXMpKSB7XG4gICAgICAgIC8vIGltcG9ydE1hcC5pbXBvcnRzW2FsaWFzXSA9IGdldEltcG9ydFVSTChtb2R1bGVGaWxlKTtcbiAgICAgICAgaW1wb3J0TWFwW2FsaWFzXSA9IGdldEltcG9ydFVSTChtb2R1bGVGaWxlKTtcbiAgICB9XG4gICAgcmV0dXJuIGltcG9ydE1hcDtcbn1cbiJdfQ==