"use strict";
'use-strict';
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
exports.throwError = void 0;
exports.onAfterInit = onAfterInit;
exports.onAfterBundleInit = onAfterBundleInit;
exports.onBeforeCompressSettings = onBeforeCompressSettings;
exports.onBeforeCopyBuildTemplate = onBeforeCopyBuildTemplate;
exports.onAfterBuild = onAfterBuild;
exports.run = run;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const ejs_1 = __importDefault(require("ejs"));
const utils_1 = require("../../worker/builder/utils");
const commonUtils = __importStar(require("../web-common/utils"));
exports.throwError = true;
function onAfterInit(options, result, cache) {
    options.buildEngineParam.assetURLFormat = 'runtime-resolved';
    if (options.server && !options.server.endsWith('/')) {
        options.server += '/';
    }
}
function onAfterBundleInit(options) {
    options.buildScriptParam.system = { preset: 'web' };
    const useWebGPU = options.packages['web-desktop'].useWebGPU;
    options.buildScriptParam.flags['WEBGPU'] = useWebGPU;
    if (useWebGPU) {
        if (!options.includeModules.includes('gfx-webgpu')) {
            options.includeModules.push('gfx-webgpu');
        }
        options.assetSerializeOptions['cc.EffectAsset'].glsl4 = true;
    }
    else if (options.includeModules.includes('gfx-webgpu')) {
        const index = options.includeModules.indexOf('gfx-webgpu');
        options.includeModules.splice(index, 1);
    }
}
/**
 * 剔除不需要参与构建的资源
 * @param options
 * @param settings
 */
async function onBeforeCompressSettings(options, result, cache) {
    if (!result.paths.dir) {
        return;
    }
    const settings = result.settings;
    settings.screen.exactFitScreen = false;
}
async function onBeforeCopyBuildTemplate(options, result) {
    const staticDir = (0, path_1.join)(options.engineInfo.typescript.path, 'templates/web-desktop');
    const packageOptions = options.packages['web-desktop'];
    // 拷贝内部提供的模板文件
    const cssFilePath = (0, path_1.join)(result.paths.dir, 'style.css');
    options.md5CacheOptions.includes.push('style.css');
    if (!this.buildTemplate.findFile('style.css')) {
        // 生成 style.css
        (0, fs_extra_1.copyFileSync)((0, path_1.join)(staticDir, 'style.css'), cssFilePath);
    }
    if (!this.buildTemplate.findFile('favicon.ico')) {
        (0, fs_extra_1.copyFileSync)((0, path_1.join)(staticDir, 'favicon.ico'), (0, path_1.join)(result.paths.dir, 'favicon.ico'));
    }
    // index.js 模板生成
    const indexJsTemplate = this.buildTemplate.initUrl('index.js.ejs', 'indexJs') || (0, path_1.join)(staticDir, 'index.js.ejs');
    const indexJsContent = await ejs_1.default.renderFile(indexJsTemplate, {
        applicationJS: './' + (0, utils_1.relativeUrl)(result.paths.dir, result.paths.applicationJS),
    });
    // TODO 需要优化，不应该直接读到内存里
    const indexJsSourceTransformedCode = await (0, utils_1.transformCode)(indexJsContent, {
        importMapFormat: 'systemjs',
    });
    if (!indexJsSourceTransformedCode) {
        throw new Error('Cannot generate index.js');
    }
    const indexJsDest = (0, path_1.join)(result.paths.dir, `index.js`);
    result.paths.indexJs = indexJsDest;
    options.md5CacheOptions.includes.push(`index.js`);
    (0, fs_extra_1.outputFileSync)(indexJsDest, indexJsSourceTransformedCode, 'utf8');
    // index.html 模板生成
    const indexEjsTemplate = this.buildTemplate.initUrl('index.ejs') || (0, path_1.join)(staticDir, 'index.ejs');
    const data = {
        polyfillsBundleFile: (result.paths.polyfillsJs && (0, utils_1.relativeUrl)(result.paths.dir, result.paths.polyfillsJs)) || false,
        systemJsBundleFile: (0, utils_1.relativeUrl)(result.paths.dir, result.paths.systemJs),
        projectName: options.name,
        engineName: options.buildEngineParam.engineName,
        previewWidth: packageOptions.resolution.designWidth,
        previewHeight: packageOptions.resolution.designHeight,
        cocosTemplate: (0, path_1.join)(staticDir, 'index-plugin.ejs'),
        importMapFile: (0, utils_1.relativeUrl)(result.paths.dir, result.paths.importMap),
        indexJsName: './index.js',
        cssUrl: './style.css',
    };
    const content = await ejs_1.default.renderFile(indexEjsTemplate, data);
    result.paths.indexHTML = (0, path_1.join)(result.paths.dir, 'index.html');
    (0, fs_extra_1.outputFileSync)(result.paths.indexHTML, content, 'utf8');
    // 入口文件排除 md5 写入
    options.md5CacheOptions.replaceOnly.push('index.html');
}
async function onAfterBuild(options, result) {
    // 放在最后处理 url ，否则会破坏 md5 的处理
    result.settings.plugins.jsList.forEach((url, i) => {
        result.settings.plugins.jsList[i] = url.split('/').map(encodeURIComponent).join('/');
    });
    (0, fs_extra_1.outputFileSync)(result.paths.settings, JSON.stringify(result.settings, null, options.debug ? 4 : 0));
    const previewUrl = await commonUtils.getPreviewUrl(result.paths.dir);
    this.buildExitRes.custom = {
        previewUrl,
    };
}
async function run(root) {
    const previewUrl = await commonUtils.run(root);
    this.buildExitRes.custom = {
        previewUrl,
    };
}
;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaG9va3MuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy93ZWItZGVza3RvcC9ob29rcy50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiO0FBQUEsWUFBWSxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFZYixrQ0FLQztBQUVELDhDQWFDO0FBTUQsNERBTUM7QUFFRCw4REFvREM7QUFDRCxvQ0FVQztBQUVELGtCQUtDO0FBbEhELHVDQUFvRTtBQUNwRSwrQkFBZ0Q7QUFDaEQsOENBQXNCO0FBR3RCLHNEQUF3RTtBQUN4RSxpRUFBbUQ7QUFFdEMsUUFBQSxVQUFVLEdBQUcsSUFBSSxDQUFDO0FBRS9CLFNBQWdCLFdBQVcsQ0FBQyxPQUE2QyxFQUFFLE1BQTJCLEVBQUUsS0FBbUI7SUFDdkgsT0FBTyxDQUFDLGdCQUFnQixDQUFDLGNBQWMsR0FBRyxrQkFBa0IsQ0FBQztJQUM3RCxJQUFJLE9BQU8sQ0FBQyxNQUFNLElBQUksQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDO1FBQ2xELE9BQU8sQ0FBQyxNQUFNLElBQUksR0FBRyxDQUFDO0lBQzFCLENBQUM7QUFDTCxDQUFDO0FBRUQsU0FBZ0IsaUJBQWlCLENBQUMsT0FBNkM7SUFDM0UsT0FBTyxDQUFDLGdCQUFnQixDQUFDLE1BQU0sR0FBRyxFQUFFLE1BQU0sRUFBRSxLQUFLLEVBQUUsQ0FBQztJQUNwRCxNQUFNLFNBQVMsR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLGFBQWEsQ0FBQyxDQUFDLFNBQVMsQ0FBQztJQUM1RCxPQUFPLENBQUMsZ0JBQWdCLENBQUMsS0FBSyxDQUFDLFFBQVEsQ0FBQyxHQUFHLFNBQVMsQ0FBQztJQUNyRCxJQUFJLFNBQVMsRUFBRSxDQUFDO1FBQ1osSUFBSSxDQUFDLE9BQU8sQ0FBQyxjQUFjLENBQUMsUUFBUSxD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O0lBQ3BHLE1BQU0sVUFBVSxHQUFHLE1BQU0sV0FBVyxDQUFDLGFBQWEsQ0FBQyxNQUFNLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDO0lBQ3JFLElBQUksQ0FBQyxZQUFZLENBQUMsTUFBTSxHQUFHO1FBQ3ZCLFVBQVU7S0FDYixDQUFDO0FBQ04sQ0FBQztBQUVNLEtBQUssVUFBVSxHQUFHLENBQXdCLElBQVk7SUFDekQsTUFBTSxVQUFVLEdBQUcsTUFBTSxXQUFXLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxDQUFDO0lBQy9DLElBQUksQ0FBQyxZQUFZLENBQUMsTUFBTSxHQUFHO1FBQ3ZCLFVBQVU7S0FDYixDQUFDO0FBQ04sQ0FBQztBQUFBLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlLXN0cmljdCc7XG5cbmltcG9ydCB7IGNvcHlGaWxlU3luYywgZXhpc3RzU3luYywgb3V0cHV0RmlsZVN5bmMgfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyBiYXNlbmFtZSwgam9pbiwgcmVsYXRpdmUgfSBmcm9tICdwYXRoJztcbmltcG9ydCBFanMgZnJvbSAnZWpzJztcbmltcG9ydCB7IEludGVybmFsQnVpbGRSZXN1bHQsIEJ1aWxkZXJDYWNoZSwgSUJ1aWxkZXIsIElCdWlsZFRhc2tPcHRpb24sIElCdWlsZFN0YWdlVGFzaywgSUludGVyQnVpbGRUYXNrT3B0aW9uIH0gZnJvbSAnLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBJQnVpbGRSZXN1bHQgfSBmcm9tICcuL3R5cGUnO1xuaW1wb3J0IHsgcmVsYXRpdmVVcmwsIHRyYW5zZm9ybUNvZGUgfSBmcm9tICcuLi8uLi93b3JrZXIvYnVpbGRlci91dGlscyc7XG5pbXBvcnQgKiBhcyBjb21tb25VdGlscyBmcm9tICcuLi93ZWItY29tbW9uL3V0aWxzJztcblxuZXhwb3J0IGNvbnN0IHRocm93RXJyb3IgPSB0cnVlO1xuXG5leHBvcnQgZnVuY3Rpb24gb25BZnRlckluaXQob3B0aW9uczogSUludGVyQnVpbGRUYXNrT3B0aW9uPCd3ZWItZGVza3RvcCc+LCByZXN1bHQ6IEludGVybmFsQnVpbGRSZXN1bHQsIGNhY2hlOiBCdWlsZGVyQ2FjaGUpIHtcbiAgICBvcHRpb25zLmJ1aWxkRW5naW5lUGFyYW0uYXNzZXRVUkxGb3JtYXQgPSAncnVudGltZS1yZXNvbHZlZCc7XG4gICAgaWYgKG9wdGlvbnMuc2VydmVyICYmICFvcHRpb25zLnNlcnZlci5lbmRzV2l0aCgnLycpKSB7XG4gICAgICAgIG9wdGlvbnMuc2VydmVyICs9ICcvJztcbiAgICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBvbkFmdGVyQnVuZGxlSW5pdChvcHRpb25zOiBJSW50ZXJCdWlsZFRhc2tPcHRpb248J3dlYi1kZXNrdG9wJz4pIHtcbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uc3lzdGVtID0geyBwcmVzZXQ6ICd3ZWInIH07XG4gICAgY29uc3QgdXNlV2ViR1BVID0gb3B0aW9ucy5wYWNrYWdlc1snd2ViLWRlc2t0b3AnXS51c2VXZWJHUFU7XG4gICAgb3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLmZsYWdzWydXRUJHUFUnXSA9IHVzZVdlYkdQVTtcbiAgICBpZiAodXNlV2ViR1BVKSB7XG4gICAgICAgIGlmICghb3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5pbmNsdWRlcygnZ2Z4LXdlYmdwdScpKSB7XG4gICAgICAgICAgICBvcHRpb25zLmluY2x1ZGVNb2R1bGVzLnB1c2goJ2dmeC13ZWJncHUnKTtcbiAgICAgICAgfVxuICAgICAgICBvcHRpb25zLmFzc2V0U2VyaWFsaXplT3B0aW9uc1snY2MuRWZmZWN0QXNzZXQnXSEuZ2xzbDQgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAob3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5pbmNsdWRlcygnZ2Z4LXdlYmdwdScpKSB7XG4gICAgICAgIGNvbnN0IGluZGV4ID0gb3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5pbmRleE9mKCdnZngtd2ViZ3B1Jyk7XG4gICAgICAgIG9wdGlvbnMuaW5jbHVkZU1vZHVsZXMuc3BsaWNlKGluZGV4LCAxKTtcbiAgICB9XG59XG4vKipcbiAqIOWJlOmZpOS4jemcgOimgeWPguS4juaehOW7uueahOi1hOa6kFxuICogQHBhcmFtIG9wdGlvbnNcbiAqIEBwYXJhbSBzZXR0aW5nc1xuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25CZWZvcmVDb21wcmVzc1NldHRpbmdzKG9wdGlvbnM6IElJbnRlckJ1aWxkVGFza09wdGlvbjwnd2ViLWRlc2t0b3AnPiwgcmVzdWx0OiBJbnRlcm5hbEJ1aWxkUmVzdWx0LCBjYWNoZTogQnVpbGRlckNhY2hlKSB7XG4gICAgaWYgKCFyZXN1bHQucGF0aHMuZGlyKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2V0dGluZ3MgPSByZXN1bHQuc2V0dGluZ3M7XG4gICAgc2V0dGluZ3Muc2NyZWVuLmV4YWN0Rml0U2NyZWVuID0gZmFsc2U7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBvbkJlZm9yZUNvcHlCdWlsZFRlbXBsYXRlKHRoaXM6IElCdWlsZGVyLCBvcHRpb25zOiBJSW50ZXJCdWlsZFRhc2tPcHRpb248J3dlYi1kZXNrdG9wJz4sIHJlc3VsdDogSUJ1aWxkUmVzdWx0KSB7XG4gICAgY29uc3Qgc3RhdGljRGlyID0gam9pbihvcHRpb25zLmVuZ2luZUluZm8udHlwZXNjcmlwdC5wYXRoLCAndGVtcGxhdGVzL3dlYi1kZXNrdG9wJyk7XG4gICAgY29uc3QgcGFja2FnZU9wdGlvbnMgPSBvcHRpb25zLnBhY2thZ2VzWyd3ZWItZGVza3RvcCddO1xuXG4gICAgLy8g5ou36LSd5YaF6YOo5o+Q5L6b55qE5qih5p2/5paH5Lu2XG4gICAgY29uc3QgY3NzRmlsZVBhdGggPSBqb2luKHJlc3VsdC5wYXRocy5kaXIsICdzdHlsZS5jc3MnKTtcbiAgICBvcHRpb25zLm1kNUNhY2hlT3B0aW9ucy5pbmNsdWRlcy5wdXNoKCdzdHlsZS5jc3MnKTtcbiAgICBpZiAoIXRoaXMuYnVpbGRUZW1wbGF0ZS5maW5kRmlsZSgnc3R5bGUuY3NzJykpIHtcbiAgICAgICAgLy8g55Sf5oiQIHN0eWxlLmNzc1xuICAgICAgICBjb3B5RmlsZVN5bmMoam9pbihzdGF0aWNEaXIsICdzdHlsZS5jc3MnKSwgY3NzRmlsZVBhdGgpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYnVpbGRUZW1wbGF0ZS5maW5kRmlsZSgnZmF2aWNvbi5pY28nKSkge1xuICAgICAgICBjb3B5RmlsZVN5bmMoam9pbihzdGF0aWNEaXIsICdmYXZpY29uLmljbycpLCBqb2luKHJlc3VsdC5wYXRocy5kaXIsICdmYXZpY29uLmljbycpKTtcbiAgICB9XG5cbiAgICAvLyBpbmRleC5qcyDmqKHmnb/nlJ/miJBcbiAgICBjb25zdCBpbmRleEpzVGVtcGxhdGUgPSB0aGlzLmJ1aWxkVGVtcGxhdGUuaW5pdFVybCgnaW5kZXguanMuZWpzJywgJ2luZGV4SnMnKSB8fCBqb2luKHN0YXRpY0RpciwgJ2luZGV4LmpzLmVqcycpO1xuICAgIGNvbnN0IGluZGV4SnNDb250ZW50OiBzdHJpbmcgPSBhd2FpdCBFanMucmVuZGVyRmlsZShpbmRleEpzVGVtcGxhdGUsIHtcbiAgICAgICAgYXBwbGljYXRpb25KUzogJy4vJyArIHJlbGF0aXZlVXJsKHJlc3VsdC5wYXRocy5kaXIsIHJlc3VsdC5wYXRocy5hcHBsaWNhdGlvbkpTKSxcbiAgICB9KTtcbiAgICAvLyBUT0RPIOmcgOimgeS8mOWMlu+8jOS4jeW6lOivpeebtOaOpeivu+WIsOWGheWtmOmHjFxuICAgIGNvbnN0IGluZGV4SnNTb3VyY2VUcmFuc2Zvcm1lZENvZGUgPSBhd2FpdCB0cmFuc2Zvcm1Db2RlKGluZGV4SnNDb250ZW50LCB7XG4gICAgICAgIGltcG9ydE1hcEZvcm1hdDogJ3N5c3RlbWpzJyxcbiAgICB9KTtcbiAgICBpZiAoIWluZGV4SnNTb3VyY2VUcmFuc2Zvcm1lZENvZGUpIHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdDYW5ub3QgZ2VuZXJhdGUgaW5kZXguanMnKTtcbiAgICB9XG4gICAgY29uc3QgaW5kZXhKc0Rlc3QgPSBqb2luKHJlc3VsdC5wYXRocy5kaXIsIGBpbmRleC5qc2ApO1xuICAgIHJlc3VsdC5wYXRocy5pbmRleEpzID0gaW5kZXhKc0Rlc3Q7XG4gICAgb3B0aW9ucy5tZDVDYWNoZU9wdGlvbnMuaW5jbHVkZXMucHVzaChgaW5kZXguanNgKTtcblxuICAgIG91dHB1dEZpbGVTeW5jKGluZGV4SnNEZXN0LCBpbmRleEpzU291cmNlVHJhbnNmb3JtZWRDb2RlLCAndXRmOCcpO1xuXG4gICAgLy8gaW5kZXguaHRtbCDmqKHmnb/nlJ/miJBcbiAgICBjb25zdCBpbmRleEVqc1RlbXBsYXRlID0gdGhpcy5idWlsZFRlbXBsYXRlLmluaXRVcmwoJ2luZGV4LmVqcycpIHx8IGpvaW4oc3RhdGljRGlyLCAnaW5kZXguZWpzJyk7XG4gICAgY29uc3QgZGF0YSA9IHtcbiAgICAgICAgcG9seWZpbGxzQnVuZGxlRmlsZTogKHJlc3VsdC5wYXRocy5wb2x5ZmlsbHNKcyAmJiByZWxhdGl2ZVVybChyZXN1bHQucGF0aHMuZGlyLCByZXN1bHQucGF0aHMucG9seWZpbGxzSnMpKSB8fCBmYWxzZSxcbiAgICAgICAgc3lzdGVtSnNCdW5kbGVGaWxlOiByZWxhdGl2ZVVybChyZXN1bHQucGF0aHMuZGlyLCByZXN1bHQucGF0aHMuc3lzdGVtSnMhKSxcbiAgICAgICAgcHJvamVjdE5hbWU6IG9wdGlvbnMubmFtZSxcbiAgICAgICAgZW5naW5lTmFtZTogb3B0aW9ucy5idWlsZEVuZ2luZVBhcmFtLmVuZ2luZU5hbWUsXG4gICAgICAgIHByZXZpZXdXaWR0aDogcGFja2FnZU9wdGlvbnMucmVzb2x1dGlvbi5kZXNpZ25XaWR0aCxcbiAgICAgICAgcHJldmlld0hlaWdodDogcGFja2FnZU9wdGlvbnMucmVzb2x1dGlvbi5kZXNpZ25IZWlnaHQsXG4gICAgICAgIGNvY29zVGVtcGxhdGU6IGpvaW4oc3RhdGljRGlyLCAnaW5kZXgtcGx1Z2luLmVqcycpLFxuICAgICAgICBpbXBvcnRNYXBGaWxlOiByZWxhdGl2ZVVybChyZXN1bHQucGF0aHMuZGlyLCByZXN1bHQucGF0aHMuaW1wb3J0TWFwKSxcbiAgICAgICAgaW5kZXhKc05hbWU6ICcuL2luZGV4LmpzJyxcbiAgICAgICAgY3NzVXJsOiAnLi9zdHlsZS5jc3MnLFxuICAgIH07XG4gICAgY29uc3QgY29udGVudCA9IGF3YWl0IEVqcy5yZW5kZXJGaWxlKGluZGV4RWpzVGVtcGxhdGUsIGRhdGEpO1xuICAgIHJlc3VsdC5wYXRocy5pbmRleEhUTUwgPSBqb2luKHJlc3VsdC5wYXRocy5kaXIsICdpbmRleC5odG1sJyk7XG4gICAgb3V0cHV0RmlsZVN5bmMocmVzdWx0LnBhdGhzLmluZGV4SFRNTCwgY29udGVudCwgJ3V0ZjgnKTtcbiAgICAvLyDlhaXlj6Pmlofku7bmjpLpmaQgbWQ1IOWGmeWFpVxuICAgIG9wdGlvbnMubWQ1Q2FjaGVPcHRpb25zLnJlcGxhY2VPbmx5LnB1c2goJ2luZGV4Lmh0bWwnKTtcbn1cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBvbkFmdGVyQnVpbGQodGhpczogSUJ1aWxkZXIsIG9wdGlvbnM6IElJbnRlckJ1aWxkVGFza09wdGlvbjwnd2ViLWRlc2t0b3AnPiwgcmVzdWx0OiBJbnRlcm5hbEJ1aWxkUmVzdWx0KSB7XG4gICAgLy8g5pS+5Zyo5pyA5ZCO5aSE55CGIHVybCDvvIzlkKbliJnkvJrnoLTlnY8gbWQ1IOeahOWkhOeQhlxuICAgIHJlc3VsdC5zZXR0aW5ncy5wbHVnaW5zLmpzTGlzdC5mb3JFYWNoKCh1cmw6IHN0cmluZywgaTogbnVtYmVyKSA9PiB7XG4gICAgICAgIHJlc3VsdC5zZXR0aW5ncy5wbHVnaW5zLmpzTGlzdFtpXSA9IHVybC5zcGxpdCgnLycpLm1hcChlbmNvZGVVUklDb21wb25lbnQpLmpvaW4oJy8nKTtcbiAgICB9KTtcbiAgICBvdXRwdXRGaWxlU3luYyhyZXN1bHQucGF0aHMuc2V0dGluZ3MsIEpTT04uc3RyaW5naWZ5KHJlc3VsdC5zZXR0aW5ncywgbnVsbCwgb3B0aW9ucy5kZWJ1ZyA/IDQgOiAwKSk7XG4gICAgY29uc3QgcHJldmlld1VybCA9IGF3YWl0IGNvbW1vblV0aWxzLmdldFByZXZpZXdVcmwocmVzdWx0LnBhdGhzLmRpcik7XG4gICAgdGhpcy5idWlsZEV4aXRSZXMuY3VzdG9tID0ge1xuICAgICAgICBwcmV2aWV3VXJsLFxuICAgIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBydW4odGhpczogSUJ1aWxkU3RhZ2VUYXNrLCByb290OiBzdHJpbmcpIHtcbiAgICBjb25zdCBwcmV2aWV3VXJsID0gYXdhaXQgY29tbW9uVXRpbHMucnVuKHJvb3QpO1xuICAgIHRoaXMuYnVpbGRFeGl0UmVzLmN1c3RvbSA9IHtcbiAgICAgICAgcHJldmlld1VybCxcbiAgICB9O1xufTtcbiJdfQ==