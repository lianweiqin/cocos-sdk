"use strict";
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
exports.init = init;
exports.startup = startup;
exports.build = build;
exports.buildBundleOnly = buildBundleOnly;
exports.executeBuildStageTask = executeBuildStageTask;
exports.getPreviewSettings = getPreviewSettings;
exports.queryBuildConfig = queryBuildConfig;
exports.queryDefaultBuildConfigByPlatform = queryDefaultBuildConfigByPlatform;
const fs_extra_1 = require("fs-extra");
const i18n_1 = __importDefault(require("../base/i18n"));
const plugin_1 = require("./manager/plugin");
const utils_1 = require("./share/utils");
const console_1 = require("../base/console");
const path_1 = require("path");
const asset_1 = __importDefault(require("../assets/manager/asset"));
const utils_2 = require("./worker/builder/utils");
const builder_config_1 = __importStar(require("./share/builder-config"));
const utils_3 = __importDefault(require("../base/utils"));
async function init(platform) {
    await builder_config_1.default.init();
    await plugin_1.pluginManager.init();
    platform && plugin_1.pluginManager.register(platform);
}
async function startup() {
    await plugin_1.pluginManager.registerAllPlatform();
}
async function build(platform, options) {
    if (!options) {
        options = await plugin_1.pluginManager.getOptionsByPlatform(platform);
    }
    options.platform = platform;
    options.taskId = options.taskId || String(new Date().getTime());
    options.taskName = options.taskName || platform;
    // 不支持的构建平台不执行构建
    if (!plugin_1.pluginManager.checkPlatform(platform)) {
        console.error(i18n_1.default.t('builder.tips.disable_platform_for_build_command', {
            platform: platform,
        }));
        return { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: `Unsupported platform ${platform} for build command!` };
    }
    // 命令行构建前，补全项目配置数据
    // await checkProjectSettingsBeforeCommand(options);
    // @ts-ignore
    let realOptions = options;
    if (!options.skipCheck) {
        try {
            // 校验插件选项
            // @ts-ignore
            const rightOptions = await plugin_1.pluginManager.checkOptions(options);
            if (!rightOptions) {
                console.error(i18n_1.default.t('builder.error.check_options_failed'));
                return { code: 32 /* BuildExitCode.PARAM_ERROR */, reason: 'Check options failed!' };
            }
            realOptions = rightOptions;
            console.log(JSON.stringify(realOptions, null, 2));
        }
        catch (error) {
            console.error(error);
            return { code: 32 /* BuildExitCode.PARAM_ERROR */, reason: 'Check options failed! ' + String(error) };
        }
    }
    let buildSuccess = true;
    const startTime = Date.now();
    // 显示构建开始信息
    console_1.newConsole.buildStart(platform);
    try {
        const { BuildTask } = await Promise.resolve().then(() => __importStar(require('./worker/builder')));
        const builder = new BuildTask(options.taskId, realOptions);
        // 监听构建进度
        builder.on('update', (message, progress) => {
            console_1.newConsole.progress(message, Math.round(progress * 100), 100);
        });
        await builder.run();
        buildSuccess = !builder.error;
        const duration = (0, utils_1.formatMSTime)(Date.now() - startTime);
        console_1.newConsole.buildComplete(platform, duration, buildSuccess);
        builder.buildExitRes.dest = utils_3.default.Path.resolveToUrl(builder.buildExitRes.dest, 'project');
        console.debug(JSON.stringify(builder.buildExitRes));
        return buildSuccess ? builder.buildExitRes : { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: 'Build failed!' };
    }
    catch (error) {
        buildSuccess = false;
        const duration = (0, utils_1.formatMSTime)(Date.now() - startTime);
        console_1.newConsole.error(error);
        console_1.newConsole.buildComplete(platform, duration, false);
        return { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: 'Build failed! ' + String(error) };
    }
}
async function buildBundleOnly(bundleOptions) {
    const { BundleManager } = await Promise.resolve().then(() => __importStar(require('./worker/builder/asset-handler/bundle')));
    const startTime = Date.now();
    const options = bundleOptions.buildTaskOptions;
    const tasksLabel = bundleOptions.taskName || 'bundle Build';
    const taskStartTime = Date.now();
    try {
        console_1.newConsole.stage('BUNDLE', `${tasksLabel} (${options.platform}) starting...`);
        console.debug('Start build task, options:', options);
        console_1.newConsole.trackMemoryStart(`builder:build-bundle-total`);
        const builder = await BundleManager.create(options);
        builder.on('update', (message, progress) => {
            console_1.newConsole.progress(`${options.platform}: ${message}`, Math.round(progress * 100), 100);
        });
        await builder.run();
        console_1.newConsole.trackMemoryEnd(`builder:build-bundle-total`);
        const totalDuration = (0, utils_1.formatMSTime)(Date.now() - startTime);
        console_1.newConsole.taskComplete('Bundle Build', !!builder.error, totalDuration);
        if (builder.error) {
            const errorMsg = typeof builder.error == 'object' ? (builder.error.stack || builder.error.message) : builder.error;
            console_1.newConsole.error(`${tasksLabel} (${options.platform}) failed: ${errorMsg}`);
            return { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: errorMsg };
        }
        else {
            const duration = (0, utils_1.formatMSTime)(Date.now() - taskStartTime);
            console_1.newConsole.success(`${tasksLabel} (${options.platform}) completed in ${duration}`);
            return builder.buildExitRes;
        }
    }
    catch (error) {
        const errMsg = `${tasksLabel} (${options.platform}) error: ${String(error)}`;
        console_1.newConsole.error(errMsg);
        const totalDuration = (0, utils_1.formatMSTime)(Date.now() - startTime);
        console_1.newConsole.taskComplete('Bundle Build', false, totalDuration);
        return { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: errMsg };
    }
}
async function executeBuildStageTask(taskId, stageName, options) {
    if (!options.taskName) {
        options.taskName = stageName + ' build';
    }
    options.dest = utils_3.default.Path.resolveToRaw(options.dest);
    let buildOptions;
    if (!options.platform.startsWith('web')) {
        try {
            buildOptions = readBuildTaskOptions(options.dest);
        }
        catch (error) {
            console.error(error);
            if (!buildOptions) {
                return { code: 32 /* BuildExitCode.PARAM_ERROR */, reason: 'Build options is not exist!' };
            }
        }
    }
    let buildSuccess = true;
    const BuildStageTask = (await Promise.resolve().then(() => __importStar(require('./worker/builder/stage-task-manager')))).BuildStageTask;
    const stageConfig = plugin_1.pluginManager.getBuildStageWithHookTasks(options.platform, stageName);
    if (!stageConfig) {
        console.error(`No Build stage ${stageName}`);
        return { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: `No Build stage ${stageName}!` };
    }
    console_1.newConsole.trackMemoryStart(`builder:build-stage-total ${stageName}`);
    const buildStageTask = new BuildStageTask(taskId, {
        hooksInfo: plugin_1.pluginManager.getHooksInfo(options.platform),
        root: options.dest,
        buildTaskOptions: buildOptions,
        ...stageConfig,
    });
    const stageLabel = stageConfig.name;
    buildSuccess = await buildStageTask.run();
    console_1.newConsole.trackMemoryEnd(`builder:build-stage-total ${stageName}`);
    if (!buildStageTask.error) {
        console.log(`[task:${stageLabel}]: success!`);
    }
    else {
        console.error(`${stageLabel} package ${options.dest} failed!`);
        console.log(`[task:${stageLabel}]: failed!`);
        buildSuccess = false;
    }
    buildStageTask.buildExitRes.dest = utils_3.default.Path.resolveToUrl(buildStageTask.buildExitRes.dest, 'project');
    console.log(JSON.stringify(buildStageTask.buildExitRes));
    return buildSuccess ? buildStageTask.buildExitRes : { code: 34 /* BuildExitCode.BUILD_FAILED */, reason: 'Build stage task failed!' };
}
function readBuildTaskOptions(root) {
    const configFile = (0, path_1.join)(root, builder_config_1.BuildGlobalInfo.buildOptionsFileName);
    return (0, fs_extra_1.readJSONSync)(configFile);
}
async function getPreviewSettings(options) {
    const buildOptions = options || (await plugin_1.pluginManager.getOptionsByPlatform('web-desktop'));
    buildOptions.preview = true;
    // TODO 预览 settings 的排队之类的
    const { BuildTask } = await Promise.resolve().then(() => __importStar(require('./worker/builder/index')));
    const buildTask = new BuildTask(buildOptions.taskId || 'v', buildOptions);
    console.time('Get settings.js in preview');
    // 拿出 settings 信息
    const settings = await buildTask.getPreviewSettings();
    // 拼接脚本对应文件的 map
    const script2library = {};
    for (const uuid of buildTask.cache.scriptUuids) {
        const asset = asset_1.default.queryAsset(uuid);
        if (!asset) {
            console.error('unknown script uuid: ' + uuid);
            continue;
        }
        script2library[(0, utils_2.removeDbHeader)(asset.url).replace(/.ts$/, '.js')] = asset.library + '.js';
    }
    console.timeEnd('Get settings.js in preview');
    // 返回数据
    return {
        settings,
        script2library,
        bundleConfigs: buildTask.bundleManager.bundles.map((x) => x.config),
    };
}
function queryBuildConfig() {
    return builder_config_1.default.getProject();
}
async function queryDefaultBuildConfigByPlatform(platform) {
    return await plugin_1.pluginManager.getOptionsByPlatform(platform);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBYUEsb0JBSUM7QUFFRCwwQkFFQztBQUVELHNCQWlFQztBQUVELDBDQXNDQztBQUVELHNEQStDQztBQU9ELGdEQTRCQztBQUVELDRDQUVDO0FBRUQsOEVBRUM7QUE1TkQsdUNBQXdDO0FBQ3hDLHdEQUFnQztBQUVoQyw2Q0FBaUQ7QUFDakQseUNBQTZDO0FBQzdDLDZDQUE2QztBQUM3QywrQkFBNEI7QUFDNUIsb0VBQW1EO0FBQ25ELGtEQUF3RDtBQUN4RCx5RUFBd0U7QUFFeEUsMERBQWtDO0FBRTNCLEtBQUssVUFBVSxJQUFJLENBQUMsUUFBaUI7SUFDeEMsTUFBTSx3QkFBYSxDQUFDLElBQUksRUFBRSxDQUFDO0lBQzNCLE1BQU0sc0JBQWEsQ0FBQyxJQUFJLEVBQUUsQ0FBQztJQUMzQixRQUFRLElBQUksc0JBQWEsQ0FBQyxRQUFRLENBQUMsUUFBUSxDQUFDLENBQUM7QUFDakQsQ0FBQztBQUVNLEtBQUssVUFBVSxPQUFPO0lBQ3pCLE1BQU0sc0JBQWEsQ0FBQyxtQkFBbUIsRUFBRSxDQUFDO0FBQzlDLENBQUM7QUFFTSxLQUFLLFVBQVUsS0FBSyxDQUFxQixRQUFXLEVBQUUsT0FBNkI7SUFDdEYsSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDO1FBQ1gsT0FBTyxHQUFHLE1BQU0sc0JBQWEsQ0FBQyxvQkFBb0IsQ0FBQyxRQUFRLENBQUMsQ0FBQztJQUNqRSxDQUFDO0lBQ0QsT0FBTyxDQUFDLFFBQVEsR0FBRyxRQUFRLENBQUM7SUFDNUIsT0FBTyxDQUFDLE1BQU0sR0FBRyxPQUFPLENBQUMsTUFBTSxJQUFJLE1BQU0sQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDLE9BQU8sRUFBRSxDQUFDLENBQUM7SUFDaEUsT0FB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R0FBRyxDQUFDLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDO0tBQ3RFLENBQUM7QUFDTixDQUFDO0FBRUQsU0FBZ0IsZ0JBQWdCO0lBQzVCLE9BQU8sd0JBQWEsQ0FBQyxVQUFVLEVBQXNCLENBQUM7QUFDMUQsQ0FBQztBQUVNLEtBQUssVUFBVSxpQ0FBaUMsQ0FBQyxRQUFrQjtJQUN0RSxPQUFPLE1BQU0sc0JBQWEsQ0FBQyxvQkFBb0IsQ0FBQyxRQUFRLENBQUMsQ0FBQztBQUM5RCxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgcmVhZEpTT05TeW5jIH0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vYmFzZS9pMThuJztcbmltcG9ydCB7IEJ1aWxkRXhpdENvZGUsIElCdWlsZENvbW1hbmRPcHRpb24sIElCdWlsZFJlc3VsdERhdGEsIElCdWlsZFN0YWdlT3B0aW9ucywgSUJ1aWxkVGFza09wdGlvbiwgSUJ1bmRsZUJ1aWxkT3B0aW9ucywgSVByZXZpZXdTZXR0aW5nc1Jlc3VsdCwgUGxhdGZvcm0gfSBmcm9tICcuL0B0eXBlcy9wcml2YXRlJztcbmltcG9ydCB7IHBsdWdpbk1hbmFnZXIgfSBmcm9tICcuL21hbmFnZXIvcGx1Z2luJztcbmltcG9ydCB7IGZvcm1hdE1TVGltZSB9IGZyb20gJy4vc2hhcmUvdXRpbHMnO1xuaW1wb3J0IHsgbmV3Q29uc29sZSB9IGZyb20gJy4uL2Jhc2UvY29uc29sZSc7XG5pbXBvcnQgeyBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgYXNzZXRNYW5hZ2VyIGZyb20gJy4uL2Fzc2V0cy9tYW5hZ2VyL2Fzc2V0JztcbmltcG9ydCB7IHJlbW92ZURiSGVhZGVyIH0gZnJvbSAnLi93b3JrZXIvYnVpbGRlci91dGlscyc7XG5pbXBvcnQgYnVpbGRlckNvbmZpZywgeyBCdWlsZEdsb2JhbEluZm8gfSBmcm9tICcuL3NoYXJlL2J1aWxkZXItY29uZmlnJztcbmltcG9ydCB7IEJ1aWxkQ29uZmlndXJhdGlvbiB9IGZyb20gJy4vQHR5cGVzL2NvbmZpZy1leHBvcnQnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uL2Jhc2UvdXRpbHMnO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaW5pdChwbGF0Zm9ybT86IHN0cmluZykge1xuICAgIGF3YWl0IGJ1aWxkZXJDb25maWcuaW5pdCgpO1xuICAgIGF3YWl0IHBsdWdpbk1hbmFnZXIuaW5pdCgpO1xuICAgIHBsYXRmb3JtICYmIHBsdWdpbk1hbmFnZXIucmVnaXN0ZXIocGxhdGZvcm0pO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc3RhcnR1cCgpIHtcbiAgICBhd2FpdCBwbHVnaW5NYW5hZ2VyLnJlZ2lzdGVyQWxsUGxhdGZvcm0oKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGJ1aWxkPFAgZXh0ZW5kcyBQbGF0Zm9ybT4ocGxhdGZvcm06IFAsIG9wdGlvbnM/OiBJQnVpbGRDb21tYW5kT3B0aW9uKTogUHJvbWlzZTxJQnVpbGRSZXN1bHREYXRhPiB7XG4gICAgaWYgKCFvcHRpb25zKSB7XG4gICAgICAgIG9wdGlvbnMgPSBhd2FpdCBwbHVnaW5NYW5hZ2VyLmdldE9wdGlvbnNCeVBsYXRmb3JtKHBsYXRmb3JtKTtcbiAgICB9XG4gICAgb3B0aW9ucy5wbGF0Zm9ybSA9IHBsYXRmb3JtO1xuICAgIG9wdGlvbnMudGFza0lkID0gb3B0aW9ucy50YXNrSWQgfHwgU3RyaW5nKG5ldyBEYXRlKCkuZ2V0VGltZSgpKTtcbiAgICBvcHRpb25zLnRhc2tOYW1lID0gb3B0aW9ucy50YXNrTmFtZSB8fCBwbGF0Zm9ybTtcblxuICAgIC8vIOS4jeaUr+aMgeeahOaehOW7uuW5s+WPsOS4jeaJp+ihjOaehOW7ulxuICAgIGlmICghcGx1Z2luTWFuYWdlci5jaGVja1BsYXRmb3JtKHBsYXRmb3JtKSkge1xuICAgICAgICBjb25zb2xlLmVycm9yKGkxOG4udCgnYnVpbGRlci50aXBzLmRpc2FibGVfcGxhdGZvcm1fZm9yX2J1aWxkX2NvbW1hbmQnLCB7XG4gICAgICAgICAgICBwbGF0Zm9ybTogcGxhdGZvcm0sXG4gICAgICAgIH0pKTtcbiAgICAgICAgcmV0dXJuIHsgY29kZTogQnVpbGRFeGl0Q29kZS5CVUlMRF9GQUlMRUQsIHJlYXNvbjogYFVuc3VwcG9ydGVkIHBsYXRmb3JtICR7cGxhdGZvcm19IGZvciBidWlsZCBjb21tYW5kIWAgfTtcbiAgICB9XG5cbiAgICAvLyDlkb3ku6TooYzmnoTlu7rliY3vvIzooaXlhajpobnnm67phY3nva7mlbDmja5cbiAgICAvLyBhd2FpdCBjaGVja1Byb2plY3RTZXR0aW5nc0JlZm9yZUNvbW1hbmQob3B0aW9ucyk7XG4gICAgLy8gQHRzLWlnbm9yZVxuICAgIGxldCByZWFsT3B0aW9uczogSUJ1aWxkVGFza09wdGlvbjxhbnk+ID0gb3B0aW9ucztcbiAgICBpZiAoIW9wdGlvbnMuc2tpcENoZWNrKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICAvLyDmoKHpqozmj5Lku7bpgInpoblcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGNvbnN0IHJpZ2h0T3B0aW9ucyA9IGF3YWl0IHBsdWdpbk1hbmFnZXIuY2hlY2tPcHRpb25zKG9wdGlvbnMpO1xuICAgICAgICAgICAgaWYgKCFyaWdodE9wdGlvbnMpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGkxOG4udCgnYnVpbGRlci5lcnJvci5jaGVja19vcHRpb25zX2ZhaWxlZCcpKTtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBjb2RlOiBCdWlsZEV4aXRDb2RlLlBBUkFNX0VSUk9SLCByZWFzb246ICdDaGVjayBvcHRpb25zIGZhaWxlZCEnIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZWFsT3B0aW9ucyA9IHJpZ2h0T3B0aW9ucztcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKEpTT04uc3RyaW5naWZ5KHJlYWxPcHRpb25zLCBudWxsLCAyKSk7XG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7IGNvZGU6IEJ1aWxkRXhpdENvZGUuUEFSQU1fRVJST1IsIHJlYXNvbjogJ0NoZWNrIG9wdGlvbnMgZmFpbGVkISAnICsgU3RyaW5nKGVycm9yKSB9O1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgbGV0IGJ1aWxkU3VjY2VzcyA9IHRydWU7XG4gICAgY29uc3Qgc3RhcnRUaW1lID0gRGF0ZS5ub3coKTtcblxuICAgIC8vIOaYvuekuuaehOW7uuW8gOWni+S/oeaBr1xuICAgIG5ld0NvbnNvbGUuYnVpbGRTdGFydChwbGF0Zm9ybSk7XG4gICAgdHJ5IHtcbiAgICAgICAgY29uc3QgeyBCdWlsZFRhc2sgfSA9IGF3YWl0IGltcG9ydCgnLi93b3JrZXIvYnVpbGRlcicpO1xuICAgICAgICBjb25zdCBidWlsZGVyID0gbmV3IEJ1aWxkVGFzayhvcHRpb25zLnRhc2tJZCwgcmVhbE9wdGlvbnMpO1xuXG4gICAgICAgIC8vIOebkeWQrOaehOW7uui/m+W6plxuICAgICAgICBidWlsZGVyLm9uKCd1cGRhdGUnLCAobWVzc2FnZTogc3RyaW5nLCBwcm9ncmVzczogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICBuZXdDb25zb2xlLnByb2dyZXNzKG1lc3NhZ2UsIE1hdGgucm91bmQocHJvZ3Jlc3MgKiAxMDApLCAxMDApO1xuICAgICAgICB9KTtcblxuICAgICAgICBhd2FpdCBidWlsZGVyLnJ1bigpO1xuICAgICAgICBidWlsZFN1Y2Nlc3MgPSAhYnVpbGRlci5lcnJvcjtcbiAgICAgICAgY29uc3QgZHVyYXRpb24gPSBmb3JtYXRNU1RpbWUoRGF0ZS5ub3coKSAtIHN0YXJ0VGltZSk7XG4gICAgICAgIG5ld0NvbnNvbGUuYnVpbGRDb21wbGV0ZShwbGF0Zm9ybSwgZHVyYXRpb24sIGJ1aWxkU3VjY2Vzcyk7XG4gICAgICAgIGJ1aWxkZXIuYnVpbGRFeGl0UmVzLmRlc3QgPSB1dGlscy5QYXRoLnJlc29sdmVUb1VybChidWlsZGVyLmJ1aWxkRXhpdFJlcy5kZXN0LCAncHJvamVjdCcpO1xuICAgICAgICBjb25zb2xlLmRlYnVnKEpTT04uc3RyaW5naWZ5KGJ1aWxkZXIuYnVpbGRFeGl0UmVzKSk7XG4gICAgICAgIHJldHVybiBidWlsZFN1Y2Nlc3MgPyBidWlsZGVyLmJ1aWxkRXhpdFJlcyA6IHsgY29kZTogQnVpbGRFeGl0Q29kZS5CVUlMRF9GQUlMRUQsIHJlYXNvbjogJ0J1aWxkIGZhaWxlZCEnIH07XG4gICAgfSBjYXRjaCAoZXJyb3I6IGFueSkge1xuICAgICAgICBidWlsZFN1Y2Nlc3MgPSBmYWxzZTtcbiAgICAgICAgY29uc3QgZHVyYXRpb24gPSBmb3JtYXRNU1RpbWUoRGF0ZS5ub3coKSAtIHN0YXJ0VGltZSk7XG4gICAgICAgIG5ld0NvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICBuZXdDb25zb2xlLmJ1aWxkQ29tcGxldGUocGxhdGZvcm0sIGR1cmF0aW9uLCBmYWxzZSk7XG4gICAgICAgIHJldHVybiB7IGNvZGU6IEJ1aWxkRXhpdENvZGUuQlVJTERfRkFJTEVELCByZWFzb246ICdCdWlsZCBmYWlsZWQhICcgKyBTdHJpbmcoZXJyb3IpIH07XG4gICAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gYnVpbGRCdW5kbGVPbmx5KGJ1bmRsZU9wdGlvbnM6IElCdW5kbGVCdWlsZE9wdGlvbnMpOiBQcm9taXNlPElCdWlsZFJlc3VsdERhdGE+IHtcbiAgICBjb25zdCB7IEJ1bmRsZU1hbmFnZXIgfSA9IGF3YWl0IGltcG9ydCgnLi93b3JrZXIvYnVpbGRlci9hc3NldC1oYW5kbGVyL2J1bmRsZScpO1xuICAgIGNvbnN0IHN0YXJ0VGltZSA9IERhdGUubm93KCk7XG5cbiAgICBjb25zdCBvcHRpb25zID0gYnVuZGxlT3B0aW9ucy5idWlsZFRhc2tPcHRpb25zO1xuICAgIGNvbnN0IHRhc2tzTGFiZWwgPSBidW5kbGVPcHRpb25zLnRhc2tOYW1lIHx8ICdidW5kbGUgQnVpbGQnO1xuICAgIGNvbnN0IHRhc2tTdGFydFRpbWUgPSBEYXRlLm5vdygpO1xuXG4gICAgdHJ5IHtcbiAgICAgICAgbmV3Q29uc29sZS5zdGFnZSgnQlVORExFJywgYCR7dGFza3NMYWJlbH0gKCR7b3B0aW9ucy5wbGF0Zm9ybX0pIHN0YXJ0aW5nLi4uYCk7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoJ1N0YXJ0IGJ1aWxkIHRhc2ssIG9wdGlvbnM6Jywgb3B0aW9ucyk7XG4gICAgICAgIG5ld0NvbnNvbGUudHJhY2tNZW1vcnlTdGFydChgYnVpbGRlcjpidWlsZC1idW5kbGUtdG90YWxgKTtcblxuICAgICAgICBjb25zdCBidWlsZGVyID0gYXdhaXQgQnVuZGxlTWFuYWdlci5jcmVhdGUob3B0aW9ucyk7XG4gICAgICAgIGJ1aWxkZXIub24oJ3VwZGF0ZScsIChtZXNzYWdlOiBzdHJpbmcsIHByb2dyZXNzOiBudW1iZXIpID0+IHtcbiAgICAgICAgICAgIG5ld0NvbnNvbGUucHJvZ3Jlc3MoYCR7b3B0aW9ucy5wbGF0Zm9ybX06ICR7bWVzc2FnZX1gLCBNYXRoLnJvdW5kKHByb2dyZXNzICogMTAwKSwgMTAwKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgYXdhaXQgYnVpbGRlci5ydW4oKTtcbiAgICAgICAgbmV3Q29uc29sZS50cmFja01lbW9yeUVuZChgYnVpbGRlcjpidWlsZC1idW5kbGUtdG90YWxgKTtcbiAgICAgICAgY29uc3QgdG90YWxEdXJhdGlvbiA9IGZvcm1hdE1TVGltZShEYXRlLm5vdygpIC0gc3RhcnRUaW1lKTtcbiAgICAgICAgbmV3Q29uc29sZS50YXNrQ29tcGxldGUoJ0J1bmRsZSBCdWlsZCcsICEhYnVpbGRlci5lcnJvciwgdG90YWxEdXJhdGlvbik7XG4gICAgICAgIGlmIChidWlsZGVyLmVycm9yKSB7XG4gICAgICAgICAgICBjb25zdCBlcnJvck1zZyA9IHR5cGVvZiBidWlsZGVyLmVycm9yID09ICdvYmplY3QnID8gKGJ1aWxkZXIuZXJyb3Iuc3RhY2sgfHwgYnVpbGRlci5lcnJvci5tZXNzYWdlKSA6IGJ1aWxkZXIuZXJyb3I7XG4gICAgICAgICAgICBuZXdDb25zb2xlLmVycm9yKGAke3Rhc2tzTGFiZWx9ICgke29wdGlvbnMucGxhdGZvcm19KSBmYWlsZWQ6ICR7ZXJyb3JNc2d9YCk7XG4gICAgICAgICAgICByZXR1cm4geyBjb2RlOiBCdWlsZEV4aXRDb2RlLkJVSUxEX0ZBSUxFRCwgcmVhc29uOmVycm9yTXNnIH07XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zdCBkdXJhdGlvbiA9IGZvcm1hdE1TVGltZShEYXRlLm5vdygpIC0gdGFza1N0YXJ0VGltZSk7XG4gICAgICAgICAgICBuZXdDb25zb2xlLnN1Y2Nlc3MoYCR7dGFza3NMYWJlbH0gKCR7b3B0aW9ucy5wbGF0Zm9ybX0pIGNvbXBsZXRlZCBpbiAke2R1cmF0aW9ufWApO1xuICAgICAgICAgICAgcmV0dXJuIGJ1aWxkZXIuYnVpbGRFeGl0UmVzO1xuICAgICAgICB9XG4gICAgfSBjYXRjaCAoZXJyb3I6IGFueSkge1xuICAgICAgICBjb25zdCBlcnJNc2cgPSBgJHt0YXNrc0xhYmVsfSAoJHtvcHRpb25zLnBsYXRmb3JtfSkgZXJyb3I6ICR7U3RyaW5nKGVycm9yKX1gO1xuICAgICAgICBuZXdDb25zb2xlLmVycm9yKGVyck1zZyk7XG4gICAgICAgIGNvbnN0IHRvdGFsRHVyYXRpb24gPSBmb3JtYXRNU1RpbWUoRGF0ZS5ub3coKSAtIHN0YXJ0VGltZSk7XG4gICAgICAgIG5ld0NvbnNvbGUudGFza0NvbXBsZXRlKCdCdW5kbGUgQnVpbGQnLCBmYWxzZSwgdG90YWxEdXJhdGlvbik7XG4gICAgICAgIHJldHVybiB7IGNvZGU6IEJ1aWxkRXhpdENvZGUuQlVJTERfRkFJTEVELCByZWFzb246ZXJyTXNnIH07XG4gICAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZXhlY3V0ZUJ1aWxkU3RhZ2VUYXNrKHRhc2tJZDogc3RyaW5nLCBzdGFnZU5hbWU6IHN0cmluZywgb3B0aW9uczogSUJ1aWxkU3RhZ2VPcHRpb25zKTogUHJvbWlzZTxJQnVpbGRSZXN1bHREYXRhPiB7XG4gICAgaWYgKCFvcHRpb25zLnRhc2tOYW1lKSB7XG4gICAgICAgIG9wdGlvbnMudGFza05hbWUgPSBzdGFnZU5hbWUgKyAnIGJ1aWxkJztcbiAgICB9XG4gICAgb3B0aW9ucy5kZXN0ID0gdXRpbHMuUGF0aC5yZXNvbHZlVG9SYXcob3B0aW9ucy5kZXN0KTtcbiAgICBsZXQgYnVpbGRPcHRpb25zO1xuICAgIGlmICghb3B0aW9ucy5wbGF0Zm9ybS5zdGFydHNXaXRoKCd3ZWInKSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYnVpbGRPcHRpb25zID0gcmVhZEJ1aWxkVGFza09wdGlvbnMob3B0aW9ucy5kZXN0KTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICAgICAgaWYgKCFidWlsZE9wdGlvbnMpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBjb2RlOiBCdWlsZEV4aXRDb2RlLlBBUkFNX0VSUk9SLCByZWFzb246ICdCdWlsZCBvcHRpb25zIGlzIG5vdCBleGlzdCEnIH07XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBsZXQgYnVpbGRTdWNjZXNzID0gdHJ1ZTtcbiAgICBjb25zdCBCdWlsZFN0YWdlVGFzayA9IChhd2FpdCBpbXBvcnQoJy4vd29ya2VyL2J1aWxkZXIvc3RhZ2UtdGFzay1tYW5hZ2VyJykpLkJ1aWxkU3RhZ2VUYXNrO1xuXG4gICAgY29uc3Qgc3RhZ2VDb25maWcgPSBwbHVnaW5NYW5hZ2VyLmdldEJ1aWxkU3RhZ2VXaXRoSG9va1Rhc2tzKG9wdGlvbnMucGxhdGZvcm0sIHN0YWdlTmFtZSk7XG4gICAgaWYgKCFzdGFnZUNvbmZpZykge1xuICAgICAgICBjb25zb2xlLmVycm9yKGBObyBCdWlsZCBzdGFnZSAke3N0YWdlTmFtZX1gKTtcbiAgICAgICAgcmV0dXJuIHsgY29kZTogQnVpbGRFeGl0Q29kZS5CVUlMRF9GQUlMRUQsIHJlYXNvbjogYE5vIEJ1aWxkIHN0YWdlICR7c3RhZ2VOYW1lfSFgIH07XG4gICAgfVxuXG4gICAgbmV3Q29uc29sZS50cmFja01lbW9yeVN0YXJ0KGBidWlsZGVyOmJ1aWxkLXN0YWdlLXRvdGFsICR7c3RhZ2VOYW1lfWApO1xuICAgIGNvbnN0IGJ1aWxkU3RhZ2VUYXNrID0gbmV3IEJ1aWxkU3RhZ2VUYXNrKHRhc2tJZCwge1xuICAgICAgICBob29rc0luZm86IHBsdWdpbk1hbmFnZXIuZ2V0SG9va3NJbmZvKG9wdGlvbnMucGxhdGZvcm0pLFxuICAgICAgICByb290OiBvcHRpb25zLmRlc3QsXG4gICAgICAgIGJ1aWxkVGFza09wdGlvbnM6IGJ1aWxkT3B0aW9ucyEsXG4gICAgICAgIC4uLnN0YWdlQ29uZmlnLFxuICAgIH0pO1xuICAgIGNvbnN0IHN0YWdlTGFiZWwgPSBzdGFnZUNvbmZpZy5uYW1lO1xuICAgIGJ1aWxkU3VjY2VzcyA9IGF3YWl0IGJ1aWxkU3RhZ2VUYXNrLnJ1bigpO1xuICAgIG5ld0NvbnNvbGUudHJhY2tNZW1vcnlFbmQoYGJ1aWxkZXI6YnVpbGQtc3RhZ2UtdG90YWwgJHtzdGFnZU5hbWV9YCk7XG5cbiAgICBpZiAoIWJ1aWxkU3RhZ2VUYXNrLmVycm9yKSB7XG4gICAgICAgIGNvbnNvbGUubG9nKGBbdGFzazoke3N0YWdlTGFiZWx9XTogc3VjY2VzcyFgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgICBjb25zb2xlLmVycm9yKGAke3N0YWdlTGFiZWx9IHBhY2thZ2UgJHtvcHRpb25zLmRlc3R9IGZhaWxlZCFgKTtcbiAgICAgICAgY29uc29sZS5sb2coYFt0YXNrOiR7c3RhZ2VMYWJlbH1dOiBmYWlsZWQhYCk7XG4gICAgICAgIGJ1aWxkU3VjY2VzcyA9IGZhbHNlO1xuICAgIH1cbiAgICBidWlsZFN0YWdlVGFzay5idWlsZEV4aXRSZXMuZGVzdCA9IHV0aWxzLlBhdGgucmVzb2x2ZVRvVXJsKGJ1aWxkU3RhZ2VUYXNrLmJ1aWxkRXhpdFJlcy5kZXN0LCAncHJvamVjdCcpO1xuICAgIGNvbnNvbGUubG9nKEpTT04uc3RyaW5naWZ5KGJ1aWxkU3RhZ2VUYXNrLmJ1aWxkRXhpdFJlcykpO1xuICAgIHJldHVybiBidWlsZFN1Y2Nlc3MgPyBidWlsZFN0YWdlVGFzay5idWlsZEV4aXRSZXMgOiB7IGNvZGU6IEJ1aWxkRXhpdENvZGUuQlVJTERfRkFJTEVELCByZWFzb246ICdCdWlsZCBzdGFnZSB0YXNrIGZhaWxlZCEnIH07XG59XG5cbmZ1bmN0aW9uIHJlYWRCdWlsZFRhc2tPcHRpb25zKHJvb3Q6IHN0cmluZyk6IElCdWlsZFRhc2tPcHRpb248YW55PiB7XG4gICAgY29uc3QgY29uZmlnRmlsZSA9IGpvaW4ocm9vdCwgQnVpbGRHbG9iYWxJbmZvLmJ1aWxkT3B0aW9uc0ZpbGVOYW1lKTtcbiAgICByZXR1cm4gcmVhZEpTT05TeW5jKGNvbmZpZ0ZpbGUpO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZ2V0UHJldmlld1NldHRpbmdzPFAgZXh0ZW5kcyBQbGF0Zm9ybT4ob3B0aW9ucz86IElCdWlsZFRhc2tPcHRpb248UD4pOiBQcm9taXNlPElQcmV2aWV3U2V0dGluZ3NSZXN1bHQ+IHtcbiAgICBjb25zdCBidWlsZE9wdGlvbnMgPSBvcHRpb25zIHx8IChhd2FpdCBwbHVnaW5NYW5hZ2VyLmdldE9wdGlvbnNCeVBsYXRmb3JtKCd3ZWItZGVza3RvcCcpKTtcbiAgICBidWlsZE9wdGlvbnMucHJldmlldyA9IHRydWU7XG4gICAgLy8gVE9ETyDpooTop4ggc2V0dGluZ3Mg55qE5o6S6Zif5LmL57G755qEXG4gICAgY29uc3QgeyBCdWlsZFRhc2sgfSA9IGF3YWl0IGltcG9ydCgnLi93b3JrZXIvYnVpbGRlci9pbmRleCcpO1xuICAgIGNvbnN0IGJ1aWxkVGFzayA9IG5ldyBCdWlsZFRhc2soYnVpbGRPcHRpb25zLnRhc2tJZCB8fCAndicsIGJ1aWxkT3B0aW9ucyBhcyB1bmtub3duIGFzIElCdWlsZFRhc2tPcHRpb248UGxhdGZvcm0+KTtcbiAgICBjb25zb2xlLnRpbWUoJ0dldCBzZXR0aW5ncy5qcyBpbiBwcmV2aWV3Jyk7XG5cbiAgICAvLyDmi7/lh7ogc2V0dGluZ3Mg5L+h5oGvXG4gICAgY29uc3Qgc2V0dGluZ3MgPSBhd2FpdCBidWlsZFRhc2suZ2V0UHJldmlld1NldHRpbmdzKCk7XG5cbiAgICAvLyDmi7zmjqXohJrmnKzlr7nlupTmlofku7bnmoQgbWFwXG4gICAgY29uc3Qgc2NyaXB0MmxpYnJhcnk6IHsgW2luZGV4OiBzdHJpbmddOiBzdHJpbmcgfSA9IHt9O1xuICAgIGZvciAoY29uc3QgdXVpZCBvZiBidWlsZFRhc2suY2FjaGUuc2NyaXB0VXVpZHMpIHtcbiAgICAgICAgY29uc3QgYXNzZXQgPSBhc3NldE1hbmFnZXIucXVlcnlBc3NldCh1dWlkKTtcbiAgICAgICAgaWYgKCFhc3NldCkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcigndW5rbm93biBzY3JpcHQgdXVpZDogJyArIHV1aWQpO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgc2NyaXB0MmxpYnJhcnlbcmVtb3ZlRGJIZWFkZXIoYXNzZXQudXJsKS5yZXBsYWNlKC8udHMkLywgJy5qcycpXSA9IGFzc2V0LmxpYnJhcnkgKyAnLmpzJztcbiAgICB9XG4gICAgY29uc29sZS50aW1lRW5kKCdHZXQgc2V0dGluZ3MuanMgaW4gcHJldmlldycpO1xuICAgIC8vIOi/lOWbnuaVsOaNrlxuICAgIHJldHVybiB7XG4gICAgICAgIHNldHRpbmdzLFxuICAgICAgICBzY3JpcHQybGlicmFyeSxcbiAgICAgICAgYnVuZGxlQ29uZmlnczogYnVpbGRUYXNrLmJ1bmRsZU1hbmFnZXIuYnVuZGxlcy5tYXAoKHgpID0+IHguY29uZmlnKSxcbiAgICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcXVlcnlCdWlsZENvbmZpZygpIHtcbiAgICByZXR1cm4gYnVpbGRlckNvbmZpZy5nZXRQcm9qZWN0PEJ1aWxkQ29uZmlndXJhdGlvbj4oKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHF1ZXJ5RGVmYXVsdEJ1aWxkQ29uZmlnQnlQbGF0Zm9ybShwbGF0Zm9ybTogUGxhdGZvcm0pIHtcbiAgICByZXR1cm4gYXdhaXQgcGx1Z2luTWFuYWdlci5nZXRPcHRpb25zQnlQbGF0Zm9ybShwbGF0Zm9ybSk7XG59Il19