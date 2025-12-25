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
exports.throwError = void 0;
exports.onAfterInit = onAfterInit;
exports.onAfterBundleInit = onAfterBundleInit;
exports.onBeforeCompressSettings = onBeforeCompressSettings;
exports.onBeforeCopyBuildTemplate = onBeforeCopyBuildTemplate;
exports.onAfterBuild = onAfterBuild;
exports.run = run;
const ejs_1 = __importDefault(require("ejs"));
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const utils_1 = require("../../worker/builder/utils");
const commonUtils = __importStar(require("../web-common/utils"));
exports.throwError = true;
async function onAfterInit(options, result, cache) {
    // 添加统计信息
    options.buildEngineParam.split = false;
    options.buildEngineParam.assetURLFormat = 'runtime-resolved';
    if (options.server && !options.server.endsWith('/')) {
        options.server += '/';
    }
}
function onAfterBundleInit(options) {
    options.buildScriptParam.system = { preset: 'web' };
    const useWebGPU = options.packages['web-mobile'].useWebGPU;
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
    const packageOptions = options.packages['web-mobile'];
    result.settings.screen.orientation = packageOptions.orientation;
}
async function onBeforeCopyBuildTemplate(options, result) {
    const staticDir = (0, path_1.join)(options.engineInfo.typescript.builtin, 'templates/web-mobile');
    const packageOptions = options.packages['web-mobile'];
    // 拷贝内部提供的模板文件
    const cssFilePath = (0, path_1.join)(result.paths.dir, 'style.css');
    options.md5CacheOptions.includes.push('style.css');
    if (!this.buildTemplate.findFile('style.css')) {
        // 生成 style.css
        (0, fs_extra_1.copyFileSync)((0, path_1.join)(staticDir, 'style.css'), cssFilePath);
    }
    let webDebuggerSrc = '';
    if (packageOptions.embedWebDebugger) {
        const webDebuggerPath = (0, path_1.join)(result.paths.dir, 'vconsole.min.js');
        if (!this.buildTemplate.findFile('vconsole.min.js')) {
            // 生成 vconsole
            (0, fs_extra_1.copyFileSync)((0, path_1.join)(staticDir, 'vconsole.min.js'), webDebuggerPath);
            options.md5CacheOptions.excludes.push('vconsole.min.js');
        }
        webDebuggerSrc = './vconsole.min.js';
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
    // 处理平台模板
    const data = {
        polyfillsBundleFile: result.paths.polyfillsJs && (0, utils_1.relativeUrl)(result.paths.dir, result.paths.polyfillsJs) || false,
        systemJsBundleFile: (0, utils_1.relativeUrl)(result.paths.dir, result.paths.systemJs),
        projectName: options.name,
        engineName: options.buildEngineParam.engineName,
        webDebuggerSrc: webDebuggerSrc,
        cocosTemplate: (0, path_1.join)(staticDir, 'index-plugin.ejs'),
        importMapFile: (0, utils_1.relativeUrl)(result.paths.dir, result.paths.importMap),
        indexJsName: (0, path_1.basename)(indexJsDest),
        cssUrl: (0, path_1.basename)(cssFilePath),
    };
    const content = await ejs_1.default.renderFile(indexEjsTemplate, data);
    result.paths.indexHTML = (0, path_1.join)(result.paths.dir, 'index.html');
    (0, fs_extra_1.outputFileSync)(result.paths.indexHTML, content, 'utf8');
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaG9va3MuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy93ZWItbW9iaWxlL2hvb2tzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBV2Isa0NBUUM7QUFFRCw4Q0FhQztBQU9ELDREQU1DO0FBRUQsOERBMkRDO0FBRUQsb0NBVUM7QUFFRCxrQkFLQztBQTdIRCw4Q0FBc0I7QUFDdEIsdUNBQXdEO0FBQ3hELCtCQUFzQztBQUV0QyxzREFBd0U7QUFFeEUsaUVBQW1EO0FBQ3RDLFFBQUEsVUFBVSxHQUFHLElBQUksQ0FBQztBQUV4QixLQUFLLFVBQVUsV0FBVyxDQUFDLE9BQTRDLEVBQUUsTUFBMkIsRUFBRSxLQUFtQjtJQUU1SCxTQUFTO0lBQ1QsT0FBTyxDQUFDLGdCQUFnQixDQUFDLEtBQUssR0FBRyxLQUFLLENBQUM7SUFDdkMsT0FBTyxDQUFDLGdCQUFnQixDQUFDLGNBQWMsR0FBRyxrQkFBa0IsQ0FBQztJQUM3RCxJQUFJLE9BQU8sQ0FBQyxNQUFNLElBQUksQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDO1FBQ2xELE9BQU8sQ0FBQyxNQUFNLElBQUksR0FBRyxDQUFDO0lBQzFCLENBQUM7QUFDTCxDQUFDO0FBRUQsU0FBZ0IsaUJBQWlCLENBQUMsT0FBNEM7SUFDMUUsT0FBTyxDQUFDLGdCQUFnQixDQUFDLE1BQU0sR0FBRyxFQUFFLE1BQU0sRUFBRSxLQUFLLEVBQUUsQ0FBQztJQUNwRCxNQUFNLFNBQVMsR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLFlBQVksQ0FBQyxDQUFDLFNBQVMsQ0FBQztJQUMzRCxPQUFPLENBQUMsZ0JBQWdCLENBQUMsS0FBSyxDQUFDLFFBQVEsQ0FBQyxHQUFHLFNBQVMsQ0FBQztJQUNyRCxJQUFJLFNBQVMsRUFBRSxDQUFDO1FBQ1osSUFBSSxDQUFDLE9BQU8sQ0FBQyxjQUFjLENBQUMsUUFBUSxDQUFDLFlBQVksQ0FBQyxFQUFFLENBQUM7WUFDakQsT0FBTyxDQUFDLGNBQWMsQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUM7UUFDOUMsQ0FBQztRQUNELE9BQU8sQ0FBQyxxQkFBcUIsQ0FBQyxnQkFBZ0IsQ0FBRSxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUM7SUFDbEUsQ0FBQztTQUFNLElBQUksT0FBTyxDQUFDLGNBQWMsQ0FBQyxRQUFRLENBQUMsWUFBWSxDQUFDLEVBQUUsQ0FBQztRQUN2RCxNQUFNLEtBQUssR0FBRyxPQUFPLENBQUMsY0FBYyxDQUFDLE9BQU8sQ0FBQyxZQUFZLENBQUMsQ0FBQztRQUMzRCxPQUFPLENBQUMsY0FBYyxDQUFDLE1BQU0sQ0FBQyxLQUFLLEVBQUUsQ0FBQyxDQUFDLENBQUM7SUFDNUMsQ0FBQztBQUNMLENBQUM7QUFFRDs7OztHQUlHO0FBQ0ksS0FBSyxVQUFVLHdCQUF3QixDQUFDLE9BQTRDLEVBQUUsTUFBMkIsRUFBRSxLQUFtQjtJQUN6SSxJQUFJLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxHQUFHLEVBQUUsQ0FBQztRQUNwQixPQUFPO0lBQ1gsQ0FBQztJQUNELE1BQU0sY0FBYyxHQUFHLE9BQU8sQ0FBQyxRQUFRLENBQUMsWUFBWSxDQUFDLENBQUM7SUFDdEQsTUFBTSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsV0FBVyxHQUFHLGNBQWMsQ0FBQyxXQUFXLENBQUM7QUFDcEUsQ0FBQztBQUVNLEtBQUssVUFBVSx5QkFBeUIsQ0FBaUIsT0FBNEMsRUFBRSxNQUFvQjtJQUM5SCxNQUFNLFNBQVMsR0FBRyxJQUFBLFdBQUksRUFBQyxPQUFPLENBQUMsVUFBVSxDQUFDLFVBQVUsQ0FBQyxPQUFPLEVBQUUsc0JBQXNCLENBQUMsQ0FBQztJQUN0RixNQUFNLGNBQWMsR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLFlBQVksQ0FBQyxDQUFDO0lBRXRELGNBQWM7SUFDZCxNQUFNLFdBQVcsR0FBRyxJQUFBLFdBQUksRUFBQyxNQUFNLENBQUMsS0FBSyxDQUFDLEdBQUcsRUFBRSxXQUFXLENBQUMsQ0FBQztJQUN4RCxPQUFPLENBQUMsZUFBZSxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLENBQUM7SUFDbkQsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsUUFBUSxDQUFDLFdBQVcsQ0FBQyxFQUFFLENBQUM7UUFDNUMsZUFBZTtRQUNmLElBQUEsdUJBQVksRUFBQyxJQUFBLFdBQUksRUFBQyxTQUFTLEVBQUUsV0FBVyxDQUFDLEVBQUUsV0FBVyxDQUFDLENBQUM7SUFDNUQsQ0FBQztJQUVELElBQUksY0FBYyxHQUFHLEVBQUUsQ0FBQztJQUN4QixJQUFJLGNBQWMsQ0FBQyxnQkFBZ0IsRUFBRSxDQUFDO1FBQ2xDLE1BQU0sZUFBZSxHQUFHLElBQUEsV0FBSSxFQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsR0FBRyxFQUFFLGlCQUFpQixDQUFDLENBQUM7UUFDbEUsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsUUFBUSxDQUFDLGlCQUFpQixDQUFDLEVBQUUsQ0FBQztZQUNsRCxjQUFjO1lBQ2QsSUFBQSx1QkFBWSxFQUFDLElBQUEsV0FBSSxFQUFDLFNBQVMsRUFBRSxpQkFBaUIsQ0FBQyxFQUFFLGVBQWUsQ0FBQyxDQUFDO1lBQ2xFLE9BQU8sQ0FBQyxlQUFlLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxpQkFBaUIsQ0FBQyxDQUFDO1FBQzdELENBQUM7UUFDRCxjQUFjLEdBQUcsbUJBQW1CLENBQUM7SUFDekMsQ0FBQztJQUVELGdCQUFnQjtJQUNoQixNQUFNLGVBQWUsR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLE9BQU8sQ0FBQyxjQUFjLEVBQUUsU0FBUyxDQUFDLElBQUksSUFBQSxXQUFJLEVBQUMsU0FBUyxFQUFFLGNBQWMsQ0FBQyxDQUFDO0lBQ2pILE1BQU0sY0FBYyxHQUFXLE1BQU0sYUFBRyxDQUFDLFVBQVUsQ0FBQyxlQUFlLEVBQUU7UUFDakUsYUFBYSxFQUFFLElBQUksR0FBRyxJQUFBLG1CQUFXLEVBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxHQUFHLEVBQUUsTUFBTSxDQUFDLEtBQUssQ0FBQyxhQUFhLENBQUM7S0FDbEYsQ0FBQyxDQUFDO0lBQ0gsdUJBQXVCO0lBQ3ZCLE1BQU0sNEJBQTRCLEdBQUcsTUFBTSxJQUFBLHFCQUFhLEVBQUMsY0FBYyxFQUFFO1FBQ3JFLGVBQWUsRUFBRSxVQUFVO0tBQzlCLENBQUMsQ0FBQztJQUNILElBQUksQ0FBQyw0QkFBNEIsRUFBRSxDQUFDO1FBQ2hDLE1BQU0sSUFBSSxLQUFLLENBQUMsMEJBQTBCLENBQUMsQ0FBQztJQUNoRCxDQUFDO0lBQ0QsTUFBTSxXQUFXLEdBQUcsSUFBQSxXQUFJLEVBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxHQUFHLEVBQUUsVUFBVSxDQUFDLENBQUM7SUFDdkQsTUFBTSxDQUFDLEtBQUssQ0FBQyxPQUFPLEdBQUcsV0FBVyxDQUFDO0lBQ25DLE9BQU8sQ0FBQyxlQUFlLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUMsQ0FBQztJQUVsRCxJQUFBLHlCQUFjLEVBQUMsV0FBVyxFQUFFLDRCQUE0QixFQUFFLE1BQU0sQ0FBQyxDQUFDO0lBRWxFLGtCQUFrQjtJQUNsQixNQUFNLGdCQUFnQixHQUFHLElBQUksQ0FBQyxhQUFhLENBQUMsT0FBTyxDQUFDLFdBQVcsQ0FBQyxJQUFJLElBQUEsV0FBSSxFQUFDLFNBQVMsRUFBRSxXQUFXLENBQUMsQ0FBQztJQUNqRyxTQUFTO0lBQ1QsTUFBTSxJQUFJLEdBQUc7UUFDVCxtQkFBbUIsRUFBRSxNQUFNLENBQUMsS0FBSyxDQUFDLFdBQVcsSUFBSSxJQUFBLG1CQUFXLEVBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxHQUFHLEVBQUUsTUFBTSxDQUFDLEtBQUssQ0FBQyxXQUFXLENBQUMsSUFBSSxLQUFLO1FBQ2pILGtCQUFrQixFQUFFLElBQUEsbUJBQVcsRUFBQyxNQUFNLENBQUMsS0FBSyxDQUFDLEdBQUcsRUFBRSxNQUFNLENBQUMsS0FBSyxDQUFDLFFBQVMsQ0FBQztRQUN6RSxXQUFXLEVBQUUsT0FBTyxDQUFDLElBQUk7UUFDekIsVUFBVSxFQUFFLE9BQU8sQ0FBQyxnQkFBZ0IsQ0FBQyxVQUFVO1FBQy9DLGNBQWMsRUFBRSxjQUFjO1FBQzlCLGFBQWEsRUFBRSxJQUFBLFdBQUksRUFBQyxTQUFTLEVBQUUsa0JBQWtCLENBQUM7UUFDbEQsYUFBYSxFQUFFLElBQUEsbUJBQVcsRUFBQyxNQUFNLENBQUMsS0FBSyxDQUFDLEdBQUcsRUFBRSxNQUFNLENBQUMsS0FBSyxDQUFDLFNBQVMsQ0FBQztRQUNwRSxXQUFXLEVBQUUsSUFBQSxlQUFRLEVBQUMsV0FBVyxDQUFDO1FBQ2xDLE1BQU0sRUFBRSxJQUFBLGVBQVEsRUFBQyxXQUFXLENBQUM7S0FDaEMsQ0FBQztJQUNGLE1BQU0sT0FBTyxHQUFHLE1BQU0sYUFBRyxDQUFDLFVBQVUsQ0FBQyxnQkFBZ0IsRUFBRSxJQUFJLENBQUMsQ0FBQztJQUM3RCxNQUFNLENBQUMsS0FBSyxDQUFDLFNBQVMsR0FBRyxJQUFBLFdBQUksRUFBQyxNQUFNLENBQUMsS0FBSyxDQUFDLEdBQUcsRUFBRSxZQUFZLENBQUMsQ0FBQztJQUM5RCxJQUFBLHlCQUFjLEVBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxTQUFTLEVBQUUsT0FBTyxFQUFFLE1BQU0sQ0FBQyxDQUFDO0lBQ3hELE9BQU8sQ0FBQyxlQUFlLENBQUMsV0FBVyxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsQ0FBQztBQUMzRCxDQUFDO0FBRU0sS0FBSyxVQUFVLFlBQVksQ0FBaUIsT0FBNEMsRUFBRSxNQUEyQjtJQUN4SCw0QkFBNEI7SUFDNUIsTUFBTSxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDLE9BQU8sQ0FBQyxDQUFDLEdBQVcsRUFBRSxDQUFTLEVBQUUsRUFBRTtRQUM5RCxNQUFNLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLEdBQUcsR0FBRyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsa0JBQWtCLENBQUMsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUM7SUFDekYsQ0FBQyxDQUFDLENBQUM7SUFDSCxJQUFBLHlCQUFjLEVBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxRQUFRLEVBQUUsSUFBSSxDQUFDLFNBQVMsQ0FBQyxNQUFNLENBQUMsUUFBUSxFQUFFLElBQUksRUFBRSxPQUFPLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7SUFDcEcsTUFBTSxVQUFVLEdBQUcsTUFBTSxXQUFXLENBQUMsYUFBYSxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7SUFDckUsSUFBSSxDQUFDLFlBQVksQ0FBQyxNQUFNLEdBQUc7UUFDdkIsVUFBVTtLQUNiLENBQUM7QUFDTixDQUFDO0FBRU0sS0FBSyxVQUFVLEdBQUcsQ0FBd0IsSUFBWTtJQUN6RCxNQUFNLFVBQVUsR0FBRyxNQUFNLFdBQVcsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDL0MsSUFBSSxDQUFDLFlBQVksQ0FBQyxNQUFNLEdBQUc7UUFDdkIsVUFBVTtLQUNiLENBQUM7QUFDTixDQUFDO0FBQUEsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IEVqcyBmcm9tICdlanMnO1xuaW1wb3J0IHsgY29weUZpbGVTeW5jLCBvdXRwdXRGaWxlU3luYyB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGJhc2VuYW1lLCBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBJbnRlcm5hbEJ1aWxkUmVzdWx0LCBCdWlsZGVyQ2FjaGUsIElCdWlsZGVyLCBJSW50ZXJCdWlsZFRhc2tPcHRpb24sIElCdWlsZFN0YWdlLCBJQnVpbGRTdGFnZVRhc2sgfSBmcm9tICcuLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IHJlbGF0aXZlVXJsLCB0cmFuc2Zvcm1Db2RlIH0gZnJvbSAnLi4vLi4vd29ya2VyL2J1aWxkZXIvdXRpbHMnO1xuaW1wb3J0IHsgSUJ1aWxkUmVzdWx0IH0gZnJvbSAnLi90eXBlJztcbmltcG9ydCAqIGFzIGNvbW1vblV0aWxzIGZyb20gJy4uL3dlYi1jb21tb24vdXRpbHMnO1xuZXhwb3J0IGNvbnN0IHRocm93RXJyb3IgPSB0cnVlO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25BZnRlckluaXQob3B0aW9uczogSUludGVyQnVpbGRUYXNrT3B0aW9uPCd3ZWItbW9iaWxlJz4sIHJlc3VsdDogSW50ZXJuYWxCdWlsZFJlc3VsdCwgY2FjaGU6IEJ1aWxkZXJDYWNoZSkge1xuXG4gICAgLy8g5re75Yqg57uf6K6h5L+h5oGvXG4gICAgb3B0aW9ucy5idWlsZEVuZ2luZVBhcmFtLnNwbGl0ID0gZmFsc2U7XG4gICAgb3B0aW9ucy5idWlsZEVuZ2luZVBhcmFtLmFzc2V0VVJMRm9ybWF0ID0gJ3J1bnRpbWUtcmVzb2x2ZWQnO1xuICAgIGlmIChvcHRpb25zLnNlcnZlciAmJiAhb3B0aW9ucy5zZXJ2ZXIuZW5kc1dpdGgoJy8nKSkge1xuICAgICAgICBvcHRpb25zLnNlcnZlciArPSAnLyc7XG4gICAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gb25BZnRlckJ1bmRsZUluaXQob3B0aW9uczogSUludGVyQnVpbGRUYXNrT3B0aW9uPCd3ZWItbW9iaWxlJz4pIHtcbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uc3lzdGVtID0geyBwcmVzZXQ6ICd3ZWInIH07XG4gICAgY29uc3QgdXNlV2ViR1BVID0gb3B0aW9ucy5wYWNrYWdlc1snd2ViLW1vYmlsZSddLnVzZVdlYkdQVTtcbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uZmxhZ3NbJ1dFQkdQVSddID0gdXNlV2ViR1BVO1xuICAgIGlmICh1c2VXZWJHUFUpIHtcbiAgICAgICAgaWYgKCFvcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdnZngtd2ViZ3B1JykpIHtcbiAgICAgICAgICAgIG9wdGlvbnMuaW5jbHVkZU1vZHVsZXMucHVzaCgnZ2Z4LXdlYmdwdScpO1xuICAgICAgICB9XG4gICAgICAgIG9wdGlvbnMuYXNzZXRTZXJpYWxpemVPcHRpb25zWydjYy5FZmZlY3RBc3NldCddIS5nbHNsNCA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChvcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluY2x1ZGVzKCdnZngtd2ViZ3B1JykpIHtcbiAgICAgICAgY29uc3QgaW5kZXggPSBvcHRpb25zLmluY2x1ZGVNb2R1bGVzLmluZGV4T2YoJ2dmeC13ZWJncHUnKTtcbiAgICAgICAgb3B0aW9ucy5pbmNsdWRlTW9kdWxlcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgIH1cbn1cblxuLyoqXG4gKiDliZTpmaTkuI3pnIDopoHlj4LkuI7mnoTlu7rnmoTotYTmupBcbiAqIEBwYXJhbSBvcHRpb25zXG4gKiBAcGFyYW0gc2V0dGluZ3NcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIG9uQmVmb3JlQ29tcHJlc3NTZXR0aW5ncyhvcHRpb25zOiBJSW50ZXJCdWlsZFRhc2tPcHRpb248J3dlYi1tb2JpbGUnPiwgcmVzdWx0OiBJbnRlcm5hbEJ1aWxkUmVzdWx0LCBjYWNoZTogQnVpbGRlckNhY2hlKSB7XG4gICAgaWYgKCFyZXN1bHQucGF0aHMuZGlyKSB7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcGFja2FnZU9wdGlvbnMgPSBvcHRpb25zLnBhY2thZ2VzWyd3ZWItbW9iaWxlJ107XG4gICAgcmVzdWx0LnNldHRpbmdzLnNjcmVlbi5vcmllbnRhdGlvbiA9IHBhY2thZ2VPcHRpb25zLm9yaWVudGF0aW9uO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25CZWZvcmVDb3B5QnVpbGRUZW1wbGF0ZSh0aGlzOiBJQnVpbGRlciwgb3B0aW9uczogSUludGVyQnVpbGRUYXNrT3B0aW9uPCd3ZWItbW9iaWxlJz4sIHJlc3VsdDogSUJ1aWxkUmVzdWx0KSB7XG4gICAgY29uc3Qgc3RhdGljRGlyID0gam9pbihvcHRpb25zLmVuZ2luZUluZm8udHlwZXNjcmlwdC5idWlsdGluLCAndGVtcGxhdGVzL3dlYi1tb2JpbGUnKTtcbiAgICBjb25zdCBwYWNrYWdlT3B0aW9ucyA9IG9wdGlvbnMucGFja2FnZXNbJ3dlYi1tb2JpbGUnXTtcblxuICAgIC8vIOaLt+i0neWGhemDqOaPkOS+m+eahOaooeadv+aWh+S7tlxuICAgIGNvbnN0IGNzc0ZpbGVQYXRoID0gam9pbihyZXN1bHQucGF0aHMuZGlyLCAnc3R5bGUuY3NzJyk7XG4gICAgb3B0aW9ucy5tZDVDYWNoZU9wdGlvbnMuaW5jbHVkZXMucHVzaCgnc3R5bGUuY3NzJyk7XG4gICAgaWYgKCF0aGlzLmJ1aWxkVGVtcGxhdGUuZmluZEZpbGUoJ3N0eWxlLmNzcycpKSB7XG4gICAgICAgIC8vIOeUn+aIkCBzdHlsZS5jc3NcbiAgICAgICAgY29weUZpbGVTeW5jKGpvaW4oc3RhdGljRGlyLCAnc3R5bGUuY3NzJyksIGNzc0ZpbGVQYXRoKTtcbiAgICB9XG5cbiAgICBsZXQgd2ViRGVidWdnZXJTcmMgPSAnJztcbiAgICBpZiAocGFja2FnZU9wdGlvbnMuZW1iZWRXZWJEZWJ1Z2dlcikge1xuICAgICAgICBjb25zdCB3ZWJEZWJ1Z2dlclBhdGggPSBqb2luKHJlc3VsdC5wYXRocy5kaXIsICd2Y29uc29sZS5taW4uanMnKTtcbiAgICAgICAgaWYgKCF0aGlzLmJ1aWxkVGVtcGxhdGUuZmluZEZpbGUoJ3Zjb25zb2xlLm1pbi5qcycpKSB7XG4gICAgICAgICAgICAvLyDnlJ/miJAgdmNvbnNvbGVcbiAgICAgICAgICAgIGNvcHlGaWxlU3luYyhqb2luKHN0YXRpY0RpciwgJ3Zjb25zb2xlLm1pbi5qcycpLCB3ZWJEZWJ1Z2dlclBhdGgpO1xuICAgICAgICAgICAgb3B0aW9ucy5tZDVDYWNoZU9wdGlvbnMuZXhjbHVkZXMucHVzaCgndmNvbnNvbGUubWluLmpzJyk7XG4gICAgICAgIH1cbiAgICAgICAgd2ViRGVidWdnZXJTcmMgPSAnLi92Y29uc29sZS5taW4uanMnO1xuICAgIH1cblxuICAgIC8vIGluZGV4LmpzIOaooeadv+eUn+aIkFxuICAgIGNvbnN0IGluZGV4SnNUZW1wbGF0ZSA9IHRoaXMuYnVpbGRUZW1wbGF0ZS5pbml0VXJsKCdpbmRleC5qcy5lanMnLCAnaW5kZXhKcycpIHx8IGpvaW4oc3RhdGljRGlyLCAnaW5kZXguanMuZWpzJyk7XG4gICAgY29uc3QgaW5kZXhKc0NvbnRlbnQ6IHN0cmluZyA9IGF3YWl0IEVqcy5yZW5kZXJGaWxlKGluZGV4SnNUZW1wbGF0ZSwge1xuICAgICAgICBhcHBsaWNhdGlvbkpTOiAnLi8nICsgcmVsYXRpdmVVcmwocmVzdWx0LnBhdGhzLmRpciwgcmVzdWx0LnBhdGhzLmFwcGxpY2F0aW9uSlMpLFxuICAgIH0pO1xuICAgIC8vIFRPRE8g6ZyA6KaB5LyY5YyW77yM5LiN5bqU6K+l55u05o6l6K+75Yiw5YaF5a2Y6YeMXG4gICAgY29uc3QgaW5kZXhKc1NvdXJjZVRyYW5zZm9ybWVkQ29kZSA9IGF3YWl0IHRyYW5zZm9ybUNvZGUoaW5kZXhKc0NvbnRlbnQsIHtcbiAgICAgICAgaW1wb3J0TWFwRm9ybWF0OiAnc3lzdGVtanMnLFxuICAgIH0pO1xuICAgIGlmICghaW5kZXhKc1NvdXJjZVRyYW5zZm9ybWVkQ29kZSkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ0Nhbm5vdCBnZW5lcmF0ZSBpbmRleC5qcycpO1xuICAgIH1cbiAgICBjb25zdCBpbmRleEpzRGVzdCA9IGpvaW4ocmVzdWx0LnBhdGhzLmRpciwgYGluZGV4LmpzYCk7XG4gICAgcmVzdWx0LnBhdGhzLmluZGV4SnMgPSBpbmRleEpzRGVzdDtcbiAgICBvcHRpb25zLm1kNUNhY2hlT3B0aW9ucy5pbmNsdWRlcy5wdXNoKGBpbmRleC5qc2ApO1xuXG4gICAgb3V0cHV0RmlsZVN5bmMoaW5kZXhKc0Rlc3QsIGluZGV4SnNTb3VyY2VUcmFuc2Zvcm1lZENvZGUsICd1dGY4Jyk7XG5cbiAgICAvLyBpbmRleC5odG1sIOaooeadv+eUn+aIkFxuICAgIGNvbnN0IGluZGV4RWpzVGVtcGxhdGUgPSB0aGlzLmJ1aWxkVGVtcGxhdGUuaW5pdFVybCgnaW5kZXguZWpzJykgfHwgam9pbihzdGF0aWNEaXIsICdpbmRleC5lanMnKTtcbiAgICAvLyDlpITnkIblubPlj7DmqKHmnb9cbiAgICBjb25zdCBkYXRhID0ge1xuICAgICAgICBwb2x5ZmlsbHNCdW5kbGVGaWxlOiByZXN1bHQucGF0aHMucG9seWZpbGxzSnMgJiYgcmVsYXRpdmVVcmwocmVzdWx0LnBhdGhzLmRpciwgcmVzdWx0LnBhdGhzLnBvbHlmaWxsc0pzKSB8fCBmYWxzZSxcbiAgICAgICAgc3lzdGVtSnNCdW5kbGVGaWxlOiByZWxhdGl2ZVVybChyZXN1bHQucGF0aHMuZGlyLCByZXN1bHQucGF0aHMuc3lzdGVtSnMhKSxcbiAgICAgICAgcHJvamVjdE5hbWU6IG9wdGlvbnMubmFtZSxcbiAgICAgICAgZW5naW5lTmFtZTogb3B0aW9ucy5idWlsZEVuZ2luZVBhcmFtLmVuZ2luZU5hbWUsXG4gICAgICAgIHdlYkRlYnVnZ2VyU3JjOiB3ZWJEZWJ1Z2dlclNyYyxcbiAgICAgICAgY29jb3NUZW1wbGF0ZTogam9pbihzdGF0aWNEaXIsICdpbmRleC1wbHVnaW4uZWpzJyksXG4gICAgICAgIGltcG9ydE1hcEZpbGU6IHJlbGF0aXZlVXJsKHJlc3VsdC5wYXRocy5kaXIsIHJlc3VsdC5wYXRocy5pbXBvcnRNYXApLFxuICAgICAgICBpbmRleEpzTmFtZTogYmFzZW5hbWUoaW5kZXhKc0Rlc3QpLFxuICAgICAgICBjc3NVcmw6IGJhc2VuYW1lKGNzc0ZpbGVQYXRoKSxcbiAgICB9O1xuICAgIGNvbnN0IGNvbnRlbnQgPSBhd2FpdCBFanMucmVuZGVyRmlsZShpbmRleEVqc1RlbXBsYXRlLCBkYXRhKTtcbiAgICByZXN1bHQucGF0aHMuaW5kZXhIVE1MID0gam9pbihyZXN1bHQucGF0aHMuZGlyLCAnaW5kZXguaHRtbCcpO1xuICAgIG91dHB1dEZpbGVTeW5jKHJlc3VsdC5wYXRocy5pbmRleEhUTUwsIGNvbnRlbnQsICd1dGY4Jyk7XG4gICAgb3B0aW9ucy5tZDVDYWNoZU9wdGlvbnMucmVwbGFjZU9ubHkucHVzaCgnaW5kZXguaHRtbCcpO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25BZnRlckJ1aWxkKHRoaXM6IElCdWlsZGVyLCBvcHRpb25zOiBJSW50ZXJCdWlsZFRhc2tPcHRpb248J3dlYi1tb2JpbGUnPiwgcmVzdWx0OiBJbnRlcm5hbEJ1aWxkUmVzdWx0KSB7XG4gICAgLy8g5pS+5Zyo5pyA5ZCO5aSE55CGIHVybCDvvIzlkKbliJnkvJrnoLTlnY8gbWQ1IOeahOWkhOeQhlxuICAgIHJlc3VsdC5zZXR0aW5ncy5wbHVnaW5zLmpzTGlzdC5mb3JFYWNoKCh1cmw6IHN0cmluZywgaTogbnVtYmVyKSA9PiB7XG4gICAgICAgIHJlc3VsdC5zZXR0aW5ncy5wbHVnaW5zLmpzTGlzdFtpXSA9IHVybC5zcGxpdCgnLycpLm1hcChlbmNvZGVVUklDb21wb25lbnQpLmpvaW4oJy8nKTtcbiAgICB9KTtcbiAgICBvdXRwdXRGaWxlU3luYyhyZXN1bHQucGF0aHMuc2V0dGluZ3MsIEpTT04uc3RyaW5naWZ5KHJlc3VsdC5zZXR0aW5ncywgbnVsbCwgb3B0aW9ucy5kZWJ1ZyA/IDQgOiAwKSk7XG4gICAgY29uc3QgcHJldmlld1VybCA9IGF3YWl0IGNvbW1vblV0aWxzLmdldFByZXZpZXdVcmwocmVzdWx0LnBhdGhzLmRpcik7XG4gICAgdGhpcy5idWlsZEV4aXRSZXMuY3VzdG9tID0ge1xuICAgICAgICBwcmV2aWV3VXJsLFxuICAgIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBydW4odGhpczogSUJ1aWxkU3RhZ2VUYXNrLCByb290OiBzdHJpbmcpIHtcbiAgICBjb25zdCBwcmV2aWV3VXJsID0gYXdhaXQgY29tbW9uVXRpbHMucnVuKHJvb3QpO1xuICAgIHRoaXMuYnVpbGRFeGl0UmVzLmN1c3RvbSA9IHtcbiAgICAgICAgcHJldmlld1VybCxcbiAgICB9O1xufTtcbiJdfQ==