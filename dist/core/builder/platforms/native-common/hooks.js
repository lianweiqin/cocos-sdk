'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.throwError = void 0;
exports.onBeforeBuild = onBeforeBuild;
exports.onAfterInit = onAfterInit;
exports.onAfterBundleInit = onAfterBundleInit;
exports.onAfterBundleDataTask = onAfterBundleDataTask;
exports.onAfterCompressSettings = onAfterCompressSettings;
exports.onAfterBuild = onAfterBuild;
exports.onBeforeMake = onBeforeMake;
exports.make = make;
exports.run = run;
const os_1 = __importDefault(require("os"));
const ejs_1 = __importDefault(require("ejs"));
const path_1 = require("path");
const fs_extra_1 = require("fs-extra");
const native_utils_1 = require("./native-utils");
const i18n_1 = __importDefault(require("../../../base/i18n"));
const builder_config_1 = require("../../share/builder-config");
const engine_1 = require("../../../engine");
const utils_1 = require("../../worker/builder/utils");
const manager_1 = __importDefault(require("./pack-tool/manager"));
exports.throwError = true;
function fixPath(p) {
    if (os_1.default.platform() === 'win32') {
        return p.replace(/\\/g, '/').replace(/\/+/, '/');
    }
    return p;
}
async function genCocosParams(options, result) {
    const name = options.name;
    const engineInfo = options.engineInfo;
    const pkgOptions = options.packages[options.platform];
    const params = {
        buildDir: (0, path_1.dirname)(result.paths.dir),
        buildAssetsDir: result.paths.dir,
        projDir: builder_config_1.BuildGlobalInfo.projectRoot,
        cmakePath: await (0, native_utils_1.getCmakePath)(),
        nativeEnginePath: engineInfo.native.path,
        enginePath: engineInfo.typescript.path,
        projectName: name,
        debug: options.debug,
        encrypted: pkgOptions.encrypted,
        xxteaKey: pkgOptions.xxteaKey,
        compressZip: pkgOptions.compressZip,
        // @ts-ignore
        cMakeConfig: {
            APP_NAME: `set(APP_NAME "${name}")`,
            // 路径类的字段需要加 “” 否则当路径存在空格将会报错
            COCOS_X_PATH: `set(COCOS_X_PATH "${fixPath(engineInfo.native.path)}")`,
            USE_JOB_SYSTEM_TASKFLOW: pkgOptions.JobSystem === 'taskFlow',
            USE_JOB_SYSTEM_TBB: pkgOptions.JobSystem === 'tbb',
            ENABLE_FLOAT_OUTPUT: options.macroConfig.ENABLE_FLOAT_OUTPUT,
        },
        platformParams: {},
        platform: options.platform,
        // @ts-ignore TODO 需要和 native pack tool 的参数 init 一起转移到各个平台插件内，Linux 没有构建配置信息
        packageName: (options.packages[options.platform] && options.packages[options.platform].packageName) || '',
    };
    // 调试模式下，加密脚本功能无效
    if (options.debug && params.encrypted) {
        console.warn(i18n_1.default.t('builder.platforms.native.encrypt.disable_tips'));
        params.encrypted = false;
    }
    if (engineInfo.native.type === 'custom') {
        params.cMakeConfig.BUILTIN_COCOS_X_PATH = `set(BUILTIN_COCOS_X_PATH "${fixPath(engineInfo.native.builtin)}")`;
    }
    const moduleConfig = engine_1.Engine.queryModuleConfig().moduleCmakeConfig;
    Object.keys(moduleConfig).forEach((module) => {
        if (moduleConfig[module].native) {
            params.cMakeConfig[moduleConfig[module].native] = `set(${moduleConfig[module].native} ${options.includeModules.includes(module) ? 'ON' : 'OFF'})`;
        }
    });
    if (!(0, fs_extra_1.existsSync)(params.buildDir)) {
        await (0, fs_extra_1.mkdir)(params.buildDir);
    }
    return params;
}
/**
 * 获取适配于指定 Lite 的 browserslist 查询。
 *
 * @param repo Lite 的仓库地址。
 */
async function getBrowserslistQuery(repo) {
    const browserslistrcPath = (0, path_1.join)(repo, '.browserslistrc');
    let browserslistrcSource;
    try {
        browserslistrcSource = await (0, fs_extra_1.readFile)(browserslistrcPath, 'utf8');
    }
    catch (err) {
        return;
    }
    const queries = parseBrowserslistQueries(browserslistrcSource);
    if (queries.length === 0) {
        return;
    }
    return queries.join(' or ');
    function parseBrowserslistQueries(source) {
        const queries = [];
        for (const line of source.split('\n')) {
            const iSharp = line.indexOf('#');
            const lineTrimmed = (iSharp < 0 ? line : line.substr(0, iSharp)).trim();
            if (lineTrimmed.length !== 0) {
                queries.push(lineTrimmed);
            }
        }
        return queries;
    }
}
class ShareData {
    _map = {};
    _platform;
    constructor(platform) {
        this._platform = platform;
    }
    set(key, data) {
        this._map[key] = data;
    }
    get(key) {
        return this._map[key];
    }
    clear() {
        this._map = {};
    }
}
class ShareDataInHooks {
    static _map = new Map();
}
// ******************* 钩子函数入口 ******************
function onBeforeBuild(options) {
    // 修改此参数以避免构建时清空原目录
    options.useCache = true;
}
async function onAfterInit(options, result) {
    // 3.4 在 m1 支持了 physx，这部分代码保留一个版本，3.5 后再移除这部分代码和对应 i18n
    // if (options.platform === 'mac' && options.packages.mac!.supportM1 && options.includeModules.includes('physics-physx')) {
    //     throw new Error(i18n.t('builder.platforms.mac.error.m1_with_physic_x'));
    // }
    if (options.server && !options.server.endsWith('/')) {
        options.server += '/';
    }
    // 初始化 2DX 路径
    const { native: { path: nativeRoot }, typescript: { path: engineRoot }, } = options.engineInfo;
    // 后续要支持命令行传参的自定义引擎，因而 native pack tool 管理器的初始化不能放在 load 钩子里
    console.debug('Native engine root:' + nativeRoot);
    this.buildExitRes.dest = result.paths.dir;
    const assetsLink = (0, path_1.join)(result.paths.dir, 'assets');
    result.paths.dir = (0, path_1.join)(result.paths.dir, 'data');
    const output = result.paths.dir;
    if (options.buildMode === 'normal') {
        // 清空并创建 output 文件夹，后续才能添加软链接
        await (0, fs_extra_1.emptyDirSync)(output);
    }
    // 注入一些改变引擎编译的参数，需要在 result.paths.dir 修改过后
    Object.assign(options.buildEngineParam, {
        output: (0, path_1.join)(result.paths.dir, 'src/cocos-js'),
    });
    result.paths.engineDir = options.buildEngineParam.output;
    // To support build-plugins before v3.5.0, need link `assets` to `data/`
    try {
        if (!(0, fs_extra_1.existsSync)(assetsLink)) {
            (0, fs_extra_1.symlinkSync)(output, assetsLink, 'junction');
        }
    }
    catch (e) {
        console.error(`Failed to create symbolic link ${assetsLink}`);
        console.error(e);
    }
    const params = await genCocosParams(options, result);
    options.cocosParams = params;
    options.generateCompileConfig = true;
    // 拷贝 adapter 文件
    for (const name of ['web-adapter', 'engine-adapter']) {
        await (0, fs_extra_1.copy)((0, path_1.join)(params.enginePath, 'bin/adapter/native', `${name}.${options.debug ? '' : 'min.'}js`), (0, path_1.join)(result.paths.dir, 'jsb-adapter', `${name}.js`));
    }
}
async function onAfterBundleInit(options) {
    // Note: 独立 bundle 构建没有 options.engineInfo 需要自行查询
    const { native: { path: nativeRoot }, } = options.engineInfo;
    options.buildScriptParam.hotModuleReload = options.packages[options.platform].hotModuleReload;
    if (options.polyfills) {
        options.polyfills.asyncFunctions = false;
    }
    let targets;
    const browserslistQueries = await getBrowserslistQuery(nativeRoot);
    if (browserslistQueries) {
        targets = browserslistQueries;
    }
    if (targets) {
        options.buildScriptParam.targets = targets;
        if (!options.buildScriptParam.polyfills) {
            options.buildScriptParam.polyfills = {};
        }
        options.buildScriptParam.polyfills.targets = targets;
        if ('asyncFunctions' in options.buildScriptParam.polyfills) {
            delete options.buildScriptParam.polyfills.asyncFunctions;
        }
    }
    options.buildScriptParam.system = { preset: 'commonjs-like' };
}
async function onAfterBundleDataTask(options, bundles, cache) {
    for (const bundle of bundles) {
        bundle.configOutPutName = 'cc.config';
    }
}
/**
 * !! service 插件依赖了此时序内的 create 行为，需要在 onAfterCompressSettings 之前处理好内置模板拷贝
 * onAfterCompressSettings -> onBeforeCopyBuildTemplate 符合构建模板拷贝时序问题
 * @param this
 * @param options
 * @param result
 */
async function onAfterCompressSettings(options, result) {
    // const output = result.paths.dir;
    // const args = ['compile', '-p', 'mac', '-m', 'debug', '--compile-script', '0'];
    // await cocos(args, {
    //     cwd: output,
    // });
    // 支持自定义模板 index.ejs
    const buildTemplateDir = (0, path_1.join)(options.engineInfo.typescript.path, 'templates/native');
    const indexJsTemplateRenderData = {
        polyfillsBundleFile: (result.paths.polyfillsJs && (0, utils_1.relativeUrl)(result.paths.dir, result.paths.polyfillsJs)) || false,
        systemJsBundleFile: (0, utils_1.relativeUrl)(result.paths.dir, result.paths.systemJs),
        importMapFile: (0, utils_1.relativeUrl)(result.paths.dir, result.paths.importMap),
        applicationJs: './' + (0, utils_1.relativeUrl)(result.paths.dir, result.paths.applicationJS),
    };
    // index.ejs 模板文件单独支持在 native 里，其他自定义模板文件加在具体平台模板目录下
    const indexJsTemplatePath = this.buildTemplate.initUrl('index.ejs') || (0, path_1.join)(buildTemplateDir, 'index.ejs');
    const indexJsSource = (await ejs_1.default.renderFile(indexJsTemplatePath, indexJsTemplateRenderData)).toString();
    await (0, fs_extra_1.writeFile)((0, path_1.join)(result.paths.dir, 'main.js'), indexJsSource, 'utf8');
    options.md5CacheOptions.replaceOnly.push('main.js');
    // 【注意时序】
    // 1. 原生工程模板要尽早生成方便后续其他构建插件（service）做一些原生工程的调整或者 sdk 接入等等
    // 2. create 里还包含了脚本加密，为了给用户预留能在 onAfterBuildAssets 修改脚本的时序，需要在 onAfterBuildAssets 钩子之后再执行
    // 3. 在 create 之前要准备几乎所有的项目工程文件，包括 main.js
    const packTools = await manager_1.default.create(options.cocosParams);
    options.packages[options.platform].projectDistPath = packTools.paths.nativePrjDir;
    this.buildExitRes.custom.nativePrjDir = packTools.paths.nativePrjDir;
    // 加密后再更改 remote 目录，否则 remote 目录可能会没有加密到
    const server = options.server || '';
    const remoteDir = (0, path_1.resolve)(result.paths.dir, '../remote');
    // 目前原生平台构建主流程不会清理 data 目录外的文件夹，需要平台插件自行清理旧数据
    (0, fs_extra_1.removeSync)(remoteDir);
    if (server && (0, fs_extra_1.existsSync)(result.paths.remote)) {
        try {
            // moveSync 默认不会覆盖已存在的同名文件，在移动之前需要确认目标文件夹已被清空
            (0, fs_extra_1.moveSync)(result.paths.remote, remoteDir);
            result.paths.remote = remoteDir;
        }
        catch (error) {
            // HACK 自动化偶然会遇到这个问题，原因未知，先不影响构建流程，直接报错也可
            console.error(error);
        }
    }
}
/**
 * 生成原生工程以及相关链接等
 * @param options
 * @param result
 */
async function onAfterBuild(options, result) {
    const tool = await manager_1.default.generate(options.cocosParams);
    this.buildExitRes.custom.nativePrjDir = tool.paths.nativePrjDir;
}
async function onBeforeMake(root, options) {
    if (options.cocosParams) {
        return;
    }
    // @ts-ignore
    if (!options.cMakeConfig || !this.buildTaskOptions) {
        // 如果当前 options 数据不是 cocos param 的数据，需要让用户重新构建
        throw new Error('Get cache build options form cocos.compile.json failed! Please recompile the build task again.');
    }
    // 自 3.8.4 起，移除 native 平台对 cocos.compile 的 HACK，此兼容代码保留两三个大版本即可
    // 由于要兼容命令行生成的行为，不做迁移，在运行时兼容处理
    this.options = this.buildTaskOptions;
    // @ts-ignore
    this.options.cocosParams = JSON.parse(JSON.stringify(options));
    // 遇到就修改原来的 cocos.compile.json 文件
    await this.saveOptions();
}
/**
 * 编译
 * @param root
 * @param options
 */
async function make(root, options) {
    const tool = await manager_1.default.make(options.cocosParams);
    this.buildExitRes.custom.nativePrjDir = tool.paths.nativePrjDir;
    this.buildExitRes.custom.executableFile = await tool.getExecutableFile();
}
/**
 * 运行方法
 * @param root
 * @param options
 */
async function run(root, options) {
    await manager_1.default.run(options.cocosParams);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaG9va3MuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy9uYXRpdmUtY29tbW9uL2hvb2tzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7O0FBcUpiLHNDQUdDO0FBRUQsa0NBaURDO0FBRUQsOENBK0JDO0FBRUQsc0RBSUM7QUFTRCwwREEyQ0M7QUFPRCxvQ0FJQztBQUVELG9DQWdCQztBQU9ELG9CQUlDO0FBT0Qsa0JBRUM7QUFyVkQsNENBQW9CO0FBQ3BCLDhDQUFzQjtBQUN0QiwrQkFBOEM7QUFDOUMsdUNBVWtCO0FBQ2xCLGlEQUE4QztBQUc5Qyw4REFBc0M7QUFDdEMsK0RBQTZEO0FBQzdELDRDQUF5QztBQUN6QyxzREFBeUQ7QUFFekQsa0VBQW1EO0FBRXRDLFFBQUEsVUFBVSxHQUFHLElBQUksQ0FBQztBQUUvQixTQUFTLE9BQU8sQ0FBQyxDQUFTO0lBQ3RCLElBQUksWUFBRSxDQUFDLFFBQVEsRUFBRSxLQUFLLE9BQU8sRUFBRSxDQUFDO1FBQzVCLE9BQU8sQ0FBQyxDQUFDLE9BQU8sQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLENBQUMsT0FBTyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsQ0FBQztJQUNyRCxDQUFDO0lBQ0QsT0FBTyxDQUFDLENBQUM7QUFDYixDQUFDO0FBR0QsS0FBSyxVQUFVLGNBQWMsQ0FBQyxPQUFvQixFQUFFLE1BQTJCO0lBQzNFLE1BQU0sSUFBSSxHQUFHLE9BQU8sQ0FBQyxJQUFJLENBQUM7SUFDMUIsTUFBTSxVQUFVLEdBQUcsT0FBTyxDQUFDLFVBQVUsQ0FBQztJQUN0QyxNQUFNLFVBQVUsR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUMsQ0FBQztJQUV0RCxNQUFNLE1BQU0sR0FBd0I7UUFDaEMsUUFBUSxFQUFFLElBQUEsY0FBTyxFQUFDLE1BQU0sQ0FBQyxLQUFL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QUFNLGlCQUFnQixDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsV0FBVyxDQUFDLENBQUM7QUFDcEQsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IG9zIGZyb20gJ29zJztcbmltcG9ydCBFanMgZnJvbSAnZWpzJztcbmltcG9ydCB7IGRpcm5hbWUsIGpvaW4sIHJlc29sdmUgfSBmcm9tICdwYXRoJztcbmltcG9ydCB7XG4gICAgZXhpc3RzU3luYyxcbiAgICBta2RpcixcbiAgICBtb3ZlU3luYyxcbiAgICByZWFkRmlsZSxcbiAgICByZW1vdmVTeW5jLFxuICAgIHdyaXRlRmlsZSxcbiAgICBzeW1saW5rU3luYyxcbiAgICBjb3B5LFxuICAgIGVtcHR5RGlyU3luYyxcbn0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgZ2V0Q21ha2VQYXRoIH0gZnJvbSAnLi9uYXRpdmUtdXRpbHMnO1xuaW1wb3J0IHsgSUJ1bmRsZSwgQnVpbGRlckNhY2hlLCBJQnVpbGRlciwgSUJ1aWxkU3RhZ2VUYXNrLCBJbnRlcm5hbEJ1aWxkUmVzdWx0LCBQbGF0Zm9ybSB9IGZyb20gJy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgQ29jb3NQYXJhbXMgfSBmcm9tICcuL3BhY2stdG9vbC9iYXNlL2RlZmF1bHQnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vLi4vYmFzZS9pMThuJztcbmltcG9ydCB7IEJ1aWxkR2xvYmFsSW5mbyB9IGZyb20gJy4uLy4uL3NoYXJlL2J1aWxkZXItY29uZmlnJztcbmltcG9ydCB7IEVuZ2luZSB9IGZyb20gJy4uLy4uLy4uL2VuZ2luZSc7XG5pbXBvcnQgeyByZWxhdGl2ZVVybCB9IGZyb20gJy4uLy4uL3dvcmtlci9idWlsZGVyL3V0aWxzJztcbmltcG9ydCB7IElUYXNrT3B0aW9uIH0gZnJvbSAnLi90eXBlJztcbmltcG9ydCBuYXRpdmVQYWNrVG9vbE1nIGZyb20gJy4vcGFjay10b29sL21hbmFnZXInO1xuXG5leHBvcnQgY29uc3QgdGhyb3dFcnJvciA9IHRydWU7XG5cbmZ1bmN0aW9uIGZpeFBhdGgocDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBpZiAob3MucGxhdGZvcm0oKSA9PT0gJ3dpbjMyJykge1xuICAgICAgICByZXR1cm4gcC5yZXBsYWNlKC9cXFxcL2csICcvJykucmVwbGFjZSgvXFwvKy8sICcvJyk7XG4gICAgfVxuICAgIHJldHVybiBwO1xufVxuXG5cbmFzeW5jIGZ1bmN0aW9uIGdlbkNvY29zUGFyYW1zKG9wdGlvbnM6IElUYXNrT3B0aW9uLCByZXN1bHQ6IEludGVybmFsQnVpbGRSZXN1bHQpOiBQcm9taXNlPENvY29zUGFyYW1zPE9iamVjdD4+IHtcbiAgICBjb25zdCBuYW1lID0gb3B0aW9ucy5uYW1lO1xuICAgIGNvbnN0IGVuZ2luZUluZm8gPSBvcHRpb25zLmVuZ2luZUluZm87XG4gICAgY29uc3QgcGtnT3B0aW9ucyA9IG9wdGlvbnMucGFja2FnZXNbb3B0aW9ucy5wbGF0Zm9ybV07XG5cbiAgICBjb25zdCBwYXJhbXM6IENvY29zUGFyYW1zPE9iamVjdD4gPSB7XG4gICAgICAgIGJ1aWxkRGlyOiBkaXJuYW1lKHJlc3VsdC5wYXRocy5kaXIpLFxuICAgICAgICBidWlsZEFzc2V0c0RpcjogcmVzdWx0LnBhdGhzLmRpcixcbiAgICAgICAgcHJvakRpcjogQnVpbGRHbG9iYWxJbmZvLnByb2plY3RSb290LFxuICAgICAgICBjbWFrZVBhdGg6IGF3YWl0IGdldENtYWtlUGF0aCgpLFxuICAgICAgICBuYXRpdmVFbmdpbmVQYXRoOiBlbmdpbmVJbmZvLm5hdGl2ZS5wYXRoLFxuICAgICAgICBlbmdpbmVQYXRoOiBlbmdpbmVJbmZvLnR5cGVzY3JpcHQucGF0aCxcbiAgICAgICAgcHJvamVjdE5hbWU6IG5hbWUsXG4gICAgICAgIGRlYnVnOiBvcHRpb25zLmRlYnVnLFxuICAgICAgICBlbmNyeXB0ZWQ6IHBrZ09wdGlvbnMuZW5jcnlwdGVkLFxuICAgICAgICB4eHRlYUtleTogcGtnT3B0aW9ucy54eHRlYUtleSxcbiAgICAgICAgY29tcHJlc3NaaXA6IHBrZ09wdGlvbnMuY29tcHJlc3NaaXAsXG4gICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgY01ha2VDb25maWc6IHtcbiAgICAgICAgICAgIEFQUF9OQU1FOiBgc2V0KEFQUF9OQU1FIFwiJHtuYW1lfVwiKWAsXG4gICAgICAgICAgICAvLyDot6/lvoTnsbvnmoTlrZfmrrXpnIDopoHliqAg4oCc4oCdIOWQpuWImeW9k+i3r+W+hOWtmOWcqOepuuagvOWwhuS8muaKpemUmVxuICAgICAgICAgICAgQ09DT1NfWF9QQVRIOiBgc2V0KENPQ09TX1hfUEFUSCBcIiR7Zml4UGF0aChlbmdpbmVJbmZvLm5hdGl2ZS5wYXRoKX1cIilgLFxuICAgICAgICAgICAgVVNFX0pPQl9TWVNURU1fVEFTS0ZMT1c6IHBrZ09wdGlvbnMuSm9iU3lzdGVtID09PSAndGFza0Zsb3cnLFxuICAgICAgICAgICAgVVNFX0pPQl9TWVNURU1fVEJCOiBwa2dPcHRpb25zLkpvYlN5c3RlbSA9PT0gJ3RiYicsXG4gICAgICAgICAgICBFTkFCTEVfRkxPQVRfT1VUUFVUOiBvcHRpb25zLm1hY3JvQ29uZmlnLkVOQUJMRV9GTE9BVF9PVVRQVVQsXG4gICAgICAgIH0sXG4gICAgICAgIHBsYXRmb3JtUGFyYW1zOiB7fSxcbiAgICAgICAgcGxhdGZvcm06IG9wdGlvbnMucGxhdGZvcm0sXG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVE9ETyDpnIDopoHlkowgbmF0aXZlIHBhY2sgdG9vbCDnmoTlj4LmlbAgaW5pdCDkuIDotbfovaznp7vliLDlkITkuKrlubPlj7Dmj5Lku7blhoXvvIxMaW51eCDmsqHmnInmnoTlu7rphY3nva7kv6Hmga9cbiAgICAgICAgcGFja2FnZU5hbWU6IChvcHRpb25zLnBhY2thZ2VzW29wdGlvbnMucGxhdGZvcm1dICYmIG9wdGlvbnMucGFja2FnZXNbb3B0aW9ucy5wbGF0Zm9ybV0ucGFja2FnZU5hbWUpIHx8ICcnLFxuICAgIH07XG5cbiAgICAvLyDosIPor5XmqKHlvI/kuIvvvIzliqDlr4bohJrmnKzlip/og73ml6DmlYhcbiAgICBpZiAob3B0aW9ucy5kZWJ1ZyAmJiBwYXJhbXMuZW5jcnlwdGVkKSB7XG4gICAgICAgIGNvbnNvbGUud2FybihpMThuLnQoJ2J1aWxkZXIucGxhdGZvcm1zLm5hdGl2ZS5lbmNyeXB0LmRpc2FibGVfdGlwcycpKTtcbiAgICAgICAgcGFyYW1zLmVuY3J5cHRlZCA9IGZhbHNlO1xuICAgIH1cblxuICAgIGlmIChlbmdpbmVJbmZvLm5hdGl2ZS50eXBlID09PSAnY3VzdG9tJykge1xuICAgICAgICBwYXJhbXMuY01ha2VDb25maWcuQlVJTFRJTl9DT0NPU19YX1BBVEggPSBgc2V0KEJVSUxUSU5fQ09DT1NfWF9QQVRIIFwiJHtmaXhQYXRoKGVuZ2luZUluZm8ubmF0aXZlLmJ1aWx0aW4pfVwiKWA7XG4gICAgfVxuXG4gICAgY29uc3QgbW9kdWxlQ29uZmlnID0gRW5naW5lLnF1ZXJ5TW9kdWxlQ29uZmlnKCkubW9kdWxlQ21ha2VDb25maWc7XG4gICAgT2JqZWN0LmtleXMobW9kdWxlQ29uZmlnKS5mb3JFYWNoKChtb2R1bGUpID0+IHtcbiAgICAgICAgaWYgKG1vZHVsZUNvbmZpZ1ttb2R1bGVdLm5hdGl2ZSkge1xuICAgICAgICAgICAgcGFyYW1zLmNNYWtlQ29uZmlnW21vZHVsZUNvbmZpZ1ttb2R1bGVdLm5hdGl2ZV0gPSBgc2V0KCR7bW9kdWxlQ29uZmlnW21vZHVsZV0ubmF0aXZlfSAke29wdGlvbnMuaW5jbHVkZU1vZHVsZXMuaW5jbHVkZXMobW9kdWxlKSA/ICdPTicgOiAnT0ZGJ30pYDtcbiAgICAgICAgfVxuICAgIH0pO1xuXG4gICAgaWYgKCFleGlzdHNTeW5jKHBhcmFtcy5idWlsZERpcikpIHtcbiAgICAgICAgYXdhaXQgbWtkaXIocGFyYW1zLmJ1aWxkRGlyKTtcbiAgICB9XG5cbiAgICByZXR1cm4gcGFyYW1zO1xufVxuXG4vKipcbiAqIOiOt+WPlumAgumFjeS6juaMh+WumiBMaXRlIOeahCBicm93c2Vyc2xpc3Qg5p+l6K+i44CCXG4gKlxuICogQHBhcmFtIHJlcG8gTGl0ZSDnmoTku5PlupPlnLDlnYDjgIJcbiAqL1xuYXN5bmMgZnVuY3Rpb24gZ2V0QnJvd3NlcnNsaXN0UXVlcnkocmVwbzogc3RyaW5nKSB7XG4gICAgY29uc3QgYnJvd3NlcnNsaXN0cmNQYXRoID0gam9pbihyZXBvLCAnLmJyb3dzZXJzbGlzdHJjJyk7XG4gICAgbGV0IGJyb3dzZXJzbGlzdHJjU291cmNlOiBzdHJpbmc7XG4gICAgdHJ5IHtcbiAgICAgICAgYnJvd3NlcnNsaXN0cmNTb3VyY2UgPSBhd2FpdCByZWFkRmlsZShicm93c2Vyc2xpc3RyY1BhdGgsICd1dGY4Jyk7XG4gICAgfSBjYXRjaCAoZXJyOiBhbnkpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHF1ZXJpZXMgPSBwYXJzZUJyb3dzZXJzbGlzdFF1ZXJpZXMoYnJvd3NlcnNsaXN0cmNTb3VyY2UpO1xuICAgIGlmIChxdWVyaWVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICByZXR1cm47XG4gICAgfVxuXG5cbiAgICByZXR1cm4gcXVlcmllcy5qb2luKCcgb3IgJyk7XG5cbiAgICBmdW5jdGlvbiBwYXJzZUJyb3dzZXJzbGlzdFF1ZXJpZXMoc291cmNlOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgcXVlcmllczogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBsaW5lIG9mIHNvdXJjZS5zcGxpdCgnXFxuJykpIHtcbiAgICAgICAgICAgIGNvbnN0IGlTaGFycCA9IGxpbmUuaW5kZXhPZignIycpO1xuICAgICAgICAgICAgY29uc3QgbGluZVRyaW1tZWQgPSAoaVNoYXJwIDwgMCA/IGxpbmUgOiBsaW5lLnN1YnN0cigwLCBpU2hhcnApKS50cmltKCk7XG4gICAgICAgICAgICBpZiAobGluZVRyaW1tZWQubGVuZ3RoICE9PSAwKSB7XG4gICAgICAgICAgICAgICAgcXVlcmllcy5wdXNoKGxpbmVUcmltbWVkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcXVlcmllcztcbiAgICB9XG59XG5cbmNsYXNzIFNoYXJlRGF0YSB7XG4gICAgX21hcDogUmVjb3JkPHN0cmluZywgYW55PiA9IHt9O1xuICAgIF9wbGF0Zm9ybTogUGxhdGZvcm07XG4gICAgY29uc3RydWN0b3IocGxhdGZvcm06IFBsYXRmb3JtKSB7XG4gICAgICAgIHRoaXMuX3BsYXRmb3JtID0gcGxhdGZvcm07XG4gICAgfVxuICAgIHNldDxUPihrZXk6IHN0cmluZywgZGF0YTogVCkge1xuICAgICAgICB0aGlzLl9tYXBba2V5XSA9IGRhdGE7XG4gICAgfVxuICAgIGdldDxUPihrZXk6IHN0cmluZyk6IFQge1xuICAgICAgICByZXR1cm4gdGhpcy5fbWFwW2tleV07XG4gICAgfVxuICAgIGNsZWFyKCkge1xuICAgICAgICB0aGlzLl9tYXAgPSB7fTtcbiAgICB9XG59XG5cbmNsYXNzIFNoYXJlRGF0YUluSG9va3Mge1xuICAgIHN0YXRpYyBfbWFwOiBNYXA8UGxhdGZvcm0sIFNoYXJlRGF0YT4gPSBuZXcgTWFwKCk7XG59XG5cbi8vICoqKioqKioqKioqKioqKioqKiog6ZKp5a2Q5Ye95pWw5YWl5Y+jICoqKioqKioqKioqKioqKioqKlxuZXhwb3J0IGZ1bmN0aW9uIG9uQmVmb3JlQnVpbGQob3B0aW9uczogSVRhc2tPcHRpb24pIHtcbiAgICAvLyDkv67mlLnmraTlj4LmlbDku6Xpgb/lhY3mnoTlu7rml7bmuIXnqbrljp/nm67lvZVcbiAgICBvcHRpb25zLnVzZUNhY2hlID0gdHJ1ZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIG9uQWZ0ZXJJbml0KHRoaXM6IElCdWlsZGVyLCBvcHRpb25zOiBJVGFza09wdGlvbiwgcmVzdWx0OiBJbnRlcm5hbEJ1aWxkUmVzdWx0KSB7XG4gICAgLy8gMy40IOWcqCBtMSDmlK/mjIHkuoYgcGh5c3jvvIzov5npg6jliIbku6PnoIHkv53nlZnkuIDkuKrniYjmnKzvvIwzLjUg5ZCO5YaN56e76Zmk6L+Z6YOo5YiG5Luj56CB5ZKM5a+55bqUIGkxOG5cbiAgICAvLyBpZiAob3B0aW9ucy5wbGF0Zm9ybSA9PT0gJ21hYycgJiYgb3B0aW9ucy5wYWNrYWdlcy5tYWMhLnN1cHBvcnRNMSAmJiBvcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdwaHlzaWNzLXBoeXN4JykpIHtcbiAgICAvLyAgICAgdGhyb3cgbmV3IEVycm9yKGkxOG4udCgnYnVpbGRlci5wbGF0Zm9ybXMubWFjLmVycm9yLm0xX3dpdGhfcGh5c2ljX3gnKSk7XG4gICAgLy8gfVxuICAgIGlmIChvcHRpb25zLnNlcnZlciAmJiAhb3B0aW9ucy5zZXJ2ZXIuZW5kc1dpdGgoJy8nKSkge1xuICAgICAgICBvcHRpb25zLnNlcnZlciArPSAnLyc7XG4gICAgfVxuXG4gICAgLy8g5Yid5aeL5YyWIDJEWCDot6/lvoRcbiAgICBjb25zdCB7XG4gICAgICAgIG5hdGl2ZTogeyBwYXRoOiBuYXRpdmVSb290IH0sXG4gICAgICAgIHR5cGVzY3JpcHQ6IHsgcGF0aDogZW5naW5lUm9vdCB9LFxuICAgIH0gPSBvcHRpb25zLmVuZ2luZUluZm87XG4gICAgLy8g5ZCO57ut6KaB5pSv5oyB5ZG95Luk6KGM5Lyg5Y+C55qE6Ieq5a6a5LmJ5byV5pOO77yM5Zug6ICMIG5hdGl2ZSBwYWNrIHRvb2wg566h55CG5Zmo55qE5Yid5aeL5YyW5LiN6IO95pS+5ZyoIGxvYWQg6ZKp5a2Q6YeMXG4gICAgY29uc29sZS5kZWJ1ZygnTmF0aXZlIGVuZ2luZSByb290OicgKyBuYXRpdmVSb290KTtcbiAgICB0aGlzLmJ1aWxkRXhpdFJlcy5kZXN0ID0gcmVzdWx0LnBhdGhzLmRpcjtcbiAgICBjb25zdCBhc3NldHNMaW5rID0gam9pbihyZXN1bHQucGF0aHMuZGlyLCAnYXNzZXRzJyk7XG4gICAgcmVzdWx0LnBhdGhzLmRpciA9IGpvaW4ocmVzdWx0LnBhdGhzLmRpciwgJ2RhdGEnKTtcbiAgICBjb25zdCBvdXRwdXQgPSByZXN1bHQucGF0aHMuZGlyO1xuICAgIGlmIChvcHRpb25zLmJ1aWxkTW9kZSA9PT0gJ25vcm1hbCcpIHtcbiAgICAgICAgLy8g5riF56m65bm25Yib5bu6IG91dHB1dCDmlofku7blpLnvvIzlkI7nu63miY3og73mt7vliqDova/pk77mjqVcbiAgICAgICAgYXdhaXQgZW1wdHlEaXJTeW5jKG91dHB1dCk7XG4gICAgfVxuICAgIC8vIOazqOWFpeS4gOS6m+aUueWPmOW8leaTjue8luivkeeahOWPguaVsO+8jOmcgOimgeWcqCByZXN1bHQucGF0aHMuZGlyIOS/ruaUuei/h+WQjlxuICAgIE9iamVjdC5hc3NpZ24ob3B0aW9ucy5idWlsZEVuZ2luZVBhcmFtLCB7XG4gICAgICAgIG91dHB1dDogam9pbihyZXN1bHQucGF0aHMuZGlyLCAnc3JjL2NvY29zLWpzJyksXG4gICAgfSk7XG4gICAgcmVzdWx0LnBhdGhzLmVuZ2luZURpciA9IG9wdGlvbnMuYnVpbGRFbmdpbmVQYXJhbS5vdXRwdXQ7XG4gICAgLy8gVG8gc3VwcG9ydCBidWlsZC1wbHVnaW5zIGJlZm9yZSB2My41LjAsIG5lZWQgbGluayBgYXNzZXRzYCB0byBgZGF0YS9gXG4gICAgdHJ5IHtcbiAgICAgICAgaWYgKCFleGlzdHNTeW5jKGFzc2V0c0xpbmspKSB7XG4gICAgICAgICAgICBzeW1saW5rU3luYyhvdXRwdXQsIGFzc2V0c0xpbmssICdqdW5jdGlvbicpO1xuICAgICAgICB9XG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgICBjb25zb2xlLmVycm9yKGBGYWlsZWQgdG8gY3JlYXRlIHN5bWJvbGljIGxpbmsgJHthc3NldHNMaW5rfWApO1xuICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgIH1cbiAgICBjb25zdCBwYXJhbXMgPSBhd2FpdCBnZW5Db2Nvc1BhcmFtcyhvcHRpb25zLCByZXN1bHQpO1xuICAgIG9wdGlvbnMuY29jb3NQYXJhbXMgPSBwYXJhbXM7XG4gICAgb3B0aW9ucy5nZW5lcmF0ZUNvbXBpbGVDb25maWcgPSB0cnVlO1xuXG4gICAgLy8g5ou36LSdIGFkYXB0ZXIg5paH5Lu2XG4gICAgZm9yIChjb25zdCBuYW1lIG9mIFsnd2ViLWFkYXB0ZXInLCAnZW5naW5lLWFkYXB0ZXInXSkge1xuICAgICAgICBhd2FpdCBjb3B5KFxuICAgICAgICAgICAgam9pbihwYXJhbXMuZW5naW5lUGF0aCwgJ2Jpbi9hZGFwdGVyL25hdGl2ZScsIGAke25hbWV9LiR7b3B0aW9ucy5kZWJ1ZyA/ICcnIDogJ21pbi4nfWpzYCksXG4gICAgICAgICAgICBqb2luKHJlc3VsdC5wYXRocy5kaXIsICdqc2ItYWRhcHRlcicsIGAke25hbWV9LmpzYCksXG4gICAgICAgICk7XG4gICAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25BZnRlckJ1bmRsZUluaXQob3B0aW9uczogSVRhc2tPcHRpb24pIHtcbiAgICAvLyBOb3RlOiDni6znq4sgYnVuZGxlIOaehOW7uuayoeaciSBvcHRpb25zLmVuZ2luZUluZm8g6ZyA6KaB6Ieq6KGM5p+l6K+iXG4gICAgY29uc3Qge1xuICAgICAgICBuYXRpdmU6IHsgcGF0aDogbmF0aXZlUm9vdCB9LFxuICAgIH0gPSBvcHRpb25zLmVuZ2luZUluZm87XG5cbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uaG90TW9kdWxlUmVsb2FkID0gb3B0aW9ucy5wYWNrYWdlc1tvcHRpb25zLnBsYXRmb3JtXS5ob3RNb2R1bGVSZWxvYWQ7XG5cbiAgICBpZiAob3B0aW9ucy5wb2x5ZmlsbHMpIHtcbiAgICAgICAgb3B0aW9ucy5wb2x5ZmlsbHMuYXN5bmNGdW5jdGlvbnMgPSBmYWxzZTtcbiAgICB9XG5cbiAgICBsZXQgdGFyZ2V0czogc3RyaW5nIHwgdW5kZWZpbmVkO1xuXG4gICAgY29uc3QgYnJvd3NlcnNsaXN0UXVlcmllcyA9IGF3YWl0IGdldEJyb3dzZXJzbGlzdFF1ZXJ5KG5hdGl2ZVJvb3QpO1xuICAgIGlmIChicm93c2Vyc2xpc3RRdWVyaWVzKSB7XG4gICAgICAgIHRhcmdldHMgPSBicm93c2Vyc2xpc3RRdWVyaWVzO1xuICAgIH1cblxuICAgIGlmICh0YXJnZXRzKSB7XG4gICAgICAgIG9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbS50YXJnZXRzID0gdGFyZ2V0cztcbiAgICAgICAgaWYgKCFvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0ucG9seWZpbGxzKSB7XG4gICAgICAgICAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0ucG9seWZpbGxzID0ge307XG4gICAgICAgIH1cbiAgICAgICAgb3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLnBvbHlmaWxscy50YXJnZXRzID0gdGFyZ2V0cztcbiAgICAgICAgaWYgKCdhc3luY0Z1bmN0aW9ucycgaW4gb3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLnBvbHlmaWxscykge1xuICAgICAgICAgICAgZGVsZXRlIG9wdGlvbnMuYnVpbGRTY3JpcHRQYXJhbS5wb2x5ZmlsbHMuYXN5bmNGdW5jdGlvbnM7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uc3lzdGVtID0geyBwcmVzZXQ6ICdjb21tb25qcy1saWtlJyB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25BZnRlckJ1bmRsZURhdGFUYXNrKG9wdGlvbnM6IElUYXNrT3B0aW9uLCBidW5kbGVzOiBJQnVuZGxlW10sIGNhY2hlOiBCdWlsZGVyQ2FjaGUpIHtcbiAgICBmb3IgKGNvbnN0IGJ1bmRsZSBvZiBidW5kbGVzKSB7XG4gICAgICAgIGJ1bmRsZS5jb25maWdPdXRQdXROYW1lID0gJ2NjLmNvbmZpZyc7XG4gICAgfVxufVxuXG4vKipcbiAqICEhIHNlcnZpY2Ug5o+S5Lu25L6d6LWW5LqG5q2k5pe25bqP5YaF55qEIGNyZWF0ZSDooYzkuLrvvIzpnIDopoHlnKggb25BZnRlckNvbXByZXNzU2V0dGluZ3Mg5LmL5YmN5aSE55CG5aW95YaF572u5qih5p2/5ou36LSdXG4gKiBvbkFmdGVyQ29tcHJlc3NTZXR0aW5ncyAtPiBvbkJlZm9yZUNvcHlCdWlsZFRlbXBsYXRlIOespuWQiOaehOW7uuaooeadv+aLt+i0neaXtuW6j+mXrumimFxuICogQHBhcmFtIHRoaXNcbiAqIEBwYXJhbSBvcHRpb25zXG4gKiBAcGFyYW0gcmVzdWx0XG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBvbkFmdGVyQ29tcHJlc3NTZXR0aW5ncyh0aGlzOiBJQnVpbGRlciwgb3B0aW9uczogSVRhc2tPcHRpb24sIHJlc3VsdDogSW50ZXJuYWxCdWlsZFJlc3VsdCkge1xuICAgIC8vIGNvbnN0IG91dHB1dCA9IHJlc3VsdC5wYXRocy5kaXI7XG4gICAgLy8gY29uc3QgYXJncyA9IFsnY29tcGlsZScsICctcCcsICdtYWMnLCAnLW0nLCAnZGVidWcnLCAnLS1jb21waWxlLXNjcmlwdCcsICcwJ107XG4gICAgLy8gYXdhaXQgY29jb3MoYXJncywge1xuICAgIC8vICAgICBjd2Q6IG91dHB1dCxcbiAgICAvLyB9KTtcblxuICAgIC8vIOaUr+aMgeiHquWumuS5ieaooeadvyBpbmRleC5lanNcbiAgICBjb25zdCBidWlsZFRlbXBsYXRlRGlyID0gam9pbihvcHRpb25zLmVuZ2luZUluZm8udHlwZXNjcmlwdC5wYXRoLCAndGVtcGxhdGVzL25hdGl2ZScpO1xuICAgIGNvbnN0IGluZGV4SnNUZW1wbGF0ZVJlbmRlckRhdGEgPSB7XG4gICAgICAgIHBvbHlmaWxsc0J1bmRsZUZpbGU6IChyZXN1bHQucGF0aHMucG9seWZpbGxzSnMgJiYgcmVsYXRpdmVVcmwocmVzdWx0LnBhdGhzLmRpciwgcmVzdWx0LnBhdGhzLnBvbHlmaWxsc0pzKSkgfHwgZmFsc2UsXG4gICAgICAgIHN5c3RlbUpzQnVuZGxlRmlsZTogcmVsYXRpdmVVcmwocmVzdWx0LnBhdGhzLmRpciwgcmVzdWx0LnBhdGhzLnN5c3RlbUpzISksXG4gICAgICAgIGltcG9ydE1hcEZpbGU6IHJlbGF0aXZlVXJsKHJlc3VsdC5wYXRocy5kaXIsIHJlc3VsdC5wYXRocy5pbXBvcnRNYXApLFxuICAgICAgICBhcHBsaWNhdGlvbkpzOiAnLi8nICsgcmVsYXRpdmVVcmwocmVzdWx0LnBhdGhzLmRpciwgcmVzdWx0LnBhdGhzLmFwcGxpY2F0aW9uSlMpLFxuICAgIH07XG4gICAgLy8gaW5kZXguZWpzIOaooeadv+aWh+S7tuWNleeLrOaUr+aMgeWcqCBuYXRpdmUg6YeM77yM5YW25LuW6Ieq5a6a5LmJ5qih5p2/5paH5Lu25Yqg5Zyo5YW35L2T5bmz5Y+w5qih5p2/55uu5b2V5LiLXG4gICAgY29uc3QgaW5kZXhKc1RlbXBsYXRlUGF0aCA9IHRoaXMuYnVpbGRUZW1wbGF0ZS5pbml0VXJsKCdpbmRleC5lanMnKSB8fCBqb2luKGJ1aWxkVGVtcGxhdGVEaXIsICdpbmRleC5lanMnKTtcbiAgICBjb25zdCBpbmRleEpzU291cmNlOiBzdHJpbmcgPSAoKGF3YWl0IEVqcy5yZW5kZXJGaWxlKGluZGV4SnNUZW1wbGF0ZVBhdGgsIGluZGV4SnNUZW1wbGF0ZVJlbmRlckRhdGEpKSBhcyBzdHJpbmcpLnRvU3RyaW5nKCk7XG4gICAgYXdhaXQgd3JpdGVGaWxlKGpvaW4ocmVzdWx0LnBhdGhzLmRpciwgJ21haW4uanMnKSwgaW5kZXhKc1NvdXJjZSwgJ3V0ZjgnKTtcbiAgICBvcHRpb25zLm1kNUNhY2hlT3B0aW9ucy5yZXBsYWNlT25seS5wdXNoKCdtYWluLmpzJyk7XG5cbiAgICAvLyDjgJDms6jmhI/ml7bluo/jgJFcbiAgICAvLyAxLiDljp/nlJ/lt6XnqIvmqKHmnb/opoHlsL3ml6nnlJ/miJDmlrnkvr/lkI7nu63lhbbku5bmnoTlu7rmj5Lku7bvvIhzZXJ2aWNl77yJ5YGa5LiA5Lqb5Y6f55Sf5bel56iL55qE6LCD5pW05oiW6ICFIHNkayDmjqXlhaXnrYnnrYlcbiAgICAvLyAyLiBjcmVhdGUg6YeM6L+Y5YyF5ZCr5LqG6ISa5pys5Yqg5a+G77yM5Li65LqG57uZ55So5oi36aKE55WZ6IO95ZyoIG9uQWZ0ZXJCdWlsZEFzc2V0cyDkv67mlLnohJrmnKznmoTml7bluo/vvIzpnIDopoHlnKggb25BZnRlckJ1aWxkQXNzZXRzIOmSqeWtkOS5i+WQjuWGjeaJp+ihjFxuICAgIC8vIDMuIOWcqCBjcmVhdGUg5LmL5YmN6KaB5YeG5aSH5Yeg5LmO5omA5pyJ55qE6aG555uu5bel56iL5paH5Lu277yM5YyF5ousIG1haW4uanNcbiAgICBjb25zdCBwYWNrVG9vbHMgPSBhd2FpdCBuYXRpdmVQYWNrVG9vbE1nLmNyZWF0ZShvcHRpb25zLmNvY29zUGFyYW1zKTtcbiAgICBvcHRpb25zLnBhY2thZ2VzW29wdGlvbnMucGxhdGZvcm1dLnByb2plY3REaXN0UGF0aCA9IHBhY2tUb29scy5wYXRocy5uYXRpdmVQcmpEaXI7XG4gICAgdGhpcy5idWlsZEV4aXRSZXMuY3VzdG9tLm5hdGl2ZVByakRpciA9IHBhY2tUb29scy5wYXRocy5uYXRpdmVQcmpEaXI7XG4gICAgLy8g5Yqg5a+G5ZCO5YaN5pu05pS5IHJlbW90ZSDnm67lvZXvvIzlkKbliJkgcmVtb3RlIOebruW9leWPr+iDveS8muayoeacieWKoOWvhuWIsFxuICAgIGNvbnN0IHNlcnZlciA9IG9wdGlvbnMuc2VydmVyIHx8ICcnO1xuICAgIGNvbnN0IHJlbW90ZURpciA9IHJlc29sdmUocmVzdWx0LnBhdGhzLmRpciwgJy4uL3JlbW90ZScpO1xuICAgIC8vIOebruWJjeWOn+eUn+W5s+WPsOaehOW7uuS4u+a1geeoi+S4jeS8mua4heeQhiBkYXRhIOebruW9leWklueahOaWh+S7tuWkue+8jOmcgOimgeW5s+WPsOaPkuS7tuiHquihjOa4heeQhuaXp+aVsOaNrlxuICAgIHJlbW92ZVN5bmMocmVtb3RlRGlyKTtcbiAgICBpZiAoc2VydmVyICYmIGV4aXN0c1N5bmMocmVzdWx0LnBhdGhzLnJlbW90ZSkpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIG1vdmVTeW5jIOm7mOiupOS4jeS8muimhuebluW3suWtmOWcqOeahOWQjOWQjeaWh+S7tu+8jOWcqOenu+WKqOS5i+WJjemcgOimgeehruiupOebruagh+aWh+S7tuWkueW3suiiq+a4heepulxuICAgICAgICAgICAgbW92ZVN5bmMocmVzdWx0LnBhdGhzLnJlbW90ZSwgcmVtb3RlRGlyKTtcbiAgICAgICAgICAgIHJlc3VsdC5wYXRocy5yZW1vdGUgPSByZW1vdGVEaXI7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBIQUNLIOiHquWKqOWMluWBtueEtuS8mumBh+WIsOi/meS4qumXrumimO+8jOWOn+WboOacquefpe+8jOWFiOS4jeW9seWTjeaehOW7uua1geeoi++8jOebtOaOpeaKpemUmeS5n+WPr1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG59XG5cbi8qKlxuICog55Sf5oiQ5Y6f55Sf5bel56iL5Lul5Y+K55u45YWz6ZO+5o6l562JXG4gKiBAcGFyYW0gb3B0aW9uc1xuICogQHBhcmFtIHJlc3VsdFxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25BZnRlckJ1aWxkKHRoaXM6IElCdWlsZGVyLCBvcHRpb25zOiBJVGFza09wdGlvbiwgcmVzdWx0OiBJbnRlcm5hbEJ1aWxkUmVzdWx0KSB7XG4gICAgY29uc3QgdG9vbCA9IGF3YWl0IG5hdGl2ZVBhY2tUb29sTWcuZ2VuZXJhdGUob3B0aW9ucy5jb2Nvc1BhcmFtcyk7XG4gICAgdGhpcy5idWlsZEV4aXRSZXMuY3VzdG9tLm5hdGl2ZVByakRpciA9IHRvb2wucGF0aHMubmF0aXZlUHJqRGlyO1xuXG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBvbkJlZm9yZU1ha2UodGhpczogSUJ1aWxkU3RhZ2VUYXNrLCByb290OiBzdHJpbmcsIG9wdGlvbnM6IElUYXNrT3B0aW9uKSB7XG4gICAgaWYgKG9wdGlvbnMuY29jb3NQYXJhbXMpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICAvLyBAdHMtaWdub3JlXG4gICAgaWYgKCEob3B0aW9ucyBhcyBDb2Nvc1BhcmFtczxPYmplY3Q+KS5jTWFrZUNvbmZpZyB8fCAhdGhpcy5idWlsZFRhc2tPcHRpb25zKSB7XG4gICAgICAgIC8vIOWmguaenOW9k+WJjSBvcHRpb25zIOaVsOaNruS4jeaYryBjb2NvcyBwYXJhbSDnmoTmlbDmja7vvIzpnIDopoHorqnnlKjmiLfph43mlrDmnoTlu7pcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdHZXQgY2FjaGUgYnVpbGQgb3B0aW9ucyBmb3JtIGNvY29zLmNvbXBpbGUuanNvbiBmYWlsZWQhIFBsZWFzZSByZWNvbXBpbGUgdGhlIGJ1aWxkIHRhc2sgYWdhaW4uJyk7XG4gICAgfVxuICAgIC8vIOiHqiAzLjguNCDotbfvvIznp7vpmaQgbmF0aXZlIOW5s+WPsOWvuSBjb2Nvcy5jb21waWxlIOeahCBIQUNL77yM5q2k5YW85a655Luj56CB5L+d55WZ5Lik5LiJ5Liq5aSn54mI5pys5Y2z5Y+vXG4gICAgLy8g55Sx5LqO6KaB5YW85a655ZG95Luk6KGM55Sf5oiQ55qE6KGM5Li677yM5LiN5YGa6L+B56e777yM5Zyo6L+Q6KGM5pe25YW85a655aSE55CGXG4gICAgdGhpcy5vcHRpb25zID0gdGhpcy5idWlsZFRhc2tPcHRpb25zO1xuICAgIC8vIEB0cy1pZ25vcmVcbiAgICB0aGlzLm9wdGlvbnMuY29jb3NQYXJhbXMgPSBKU09OLnBhcnNlKEpTT04uc3RyaW5naWZ5KG9wdGlvbnMpKTtcbiAgICAvLyDpgYfliLDlsLHkv67mlLnljp/mnaXnmoQgY29jb3MuY29tcGlsZS5qc29uIOaWh+S7tlxuICAgIGF3YWl0IHRoaXMuc2F2ZU9wdGlvbnMoKTtcbn1cblxuLyoqXG4gKiDnvJbor5FcbiAqIEBwYXJhbSByb290XG4gKiBAcGFyYW0gb3B0aW9uc1xuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbWFrZSh0aGlzOiBJQnVpbGRTdGFnZVRhc2ssIHJvb3Q6IHN0cmluZywgb3B0aW9uczogSVRhc2tPcHRpb24pIHtcbiAgICBjb25zdCB0b29sID0gYXdhaXQgbmF0aXZlUGFja1Rvb2xNZy5tYWtlKG9wdGlvbnMuY29jb3NQYXJhbXMpO1xuICAgIHRoaXMuYnVpbGRFeGl0UmVzLmN1c3RvbS5uYXRpdmVQcmpEaXIgPSB0b29sLnBhdGhzLm5hdGl2ZVByakRpcjtcbiAgICB0aGlzLmJ1aWxkRXhpdFJlcy5jdXN0b20uZXhlY3V0YWJsZUZpbGUgPSBhd2FpdCB0b29sLmdldEV4ZWN1dGFibGVGaWxlKCk7XG59XG5cbi8qKlxuICog6L+Q6KGM5pa55rOVXG4gKiBAcGFyYW0gcm9vdFxuICogQHBhcmFtIG9wdGlvbnNcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHJ1bihyb290OiBzdHJpbmcsIG9wdGlvbnM6IElUYXNrT3B0aW9uKSB7XG4gICAgYXdhaXQgbmF0aXZlUGFja1Rvb2xNZy5ydW4ob3B0aW9ucy5jb2Nvc1BhcmFtcyk7XG59XG4iXX0=