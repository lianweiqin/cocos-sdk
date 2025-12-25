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
Object.defineProperty(exports, "__esModule", { value: true });
exports.run = exports.make = exports.onBeforeMake = exports.onAfterBuild = exports.onAfterCompressSettings = exports.onAfterBundleDataTask = exports.onBeforeBuild = void 0;
exports.onAfterInit = onAfterInit;
exports.onAfterBundleInit = onAfterBundleInit;
const utils_1 = require("./utils");
const nativeCommonHook = __importStar(require("../native-common/hooks"));
exports.onBeforeBuild = nativeCommonHook.onBeforeBuild;
exports.onAfterBundleDataTask = nativeCommonHook.onAfterBundleDataTask;
exports.onAfterCompressSettings = nativeCommonHook.onAfterCompressSettings;
exports.onAfterBuild = nativeCommonHook.onAfterBuild;
exports.onBeforeMake = nativeCommonHook.onBeforeMake;
exports.make = nativeCommonHook.make;
exports.run = nativeCommonHook.run;
async function onAfterInit(options, result, cache) {
    await nativeCommonHook.onAfterInit.call(this, options, result);
    const renderBackEnd = options.packages.windows.renderBackEnd;
    // 补充一些平台必须的参数
    const params = options.cocosParams;
    params.platformParams.targetPlatform = 'x64';
    params.platformParams.vsVersion = options.packages.windows.vsData || '';
    // TODO 仅部分平台支持的选项，需要放在平台插件里自行注册
    params.cMakeConfig.USE_SERVER_MODE = `set(USE_SERVER_MODE ${options.packages.windows.serverMode ? 'ON' : 'OFF'})`;
    const netMode = Number(options.packages.windows.netMode);
    params.cMakeConfig.NET_MODE = `set(NET_MODE ${(isNaN(netMode) || netMode > 2 || netMode < 0) ? 0 : netMode})`;
    // @ts-ignore
    options.buildScriptParam.flags.NET_MODE = (isNaN(netMode) || netMode > 2 || netMode < 0) ? 0 : netMode;
    params.cMakeConfig.NET_MODE = `set(NET_MODE ${(isNaN(netMode) || netMode > 2 || netMode < 0) ? 0 : netMode})`;
    params.executableName = (0, utils_1.executableNameOrDefault)(params.projectName, options.packages.windows.executableName);
    if (params.executableName === 'CocosGame') {
        console.warn(`The provided project name "${params.projectName}" is not suitable for use as an executable name. 'CocosGame' is applied instead.`);
    }
    params.cMakeConfig.CC_EXECUTABLE_NAME = `set(CC_EXECUTABLE_NAME "${params.executableName}")`;
    if (renderBackEnd) {
        Object.keys(renderBackEnd).forEach((backend) => {
            // @ts-ignore
            params.cMakeConfig[`CC_USE_${backend.toUpperCase()}`] = renderBackEnd[backend];
        });
    }
}
async function onAfterBundleInit(options) {
    await nativeCommonHook.onAfterBundleInit(options);
    const renderBackEnd = options.packages.windows.renderBackEnd;
    options.assetSerializeOptions['cc.EffectAsset'].glsl1 = renderBackEnd.gles2 ?? true;
    options.assetSerializeOptions['cc.EffectAsset'].glsl3 = renderBackEnd.gles3 ?? true;
    options.assetSerializeOptions['cc.EffectAsset'].glsl4 = renderBackEnd.vulkan ?? true;
    const netMode = Number(options.packages.windows.netMode);
    options.buildScriptParam.flags.NET_MODE = (isNaN(netMode) || netMode > 2 || netMode < 0) ? 0 : netMode;
    options.buildScriptParam.flags.SERVER_MODE = !!options.packages.windows.serverMode;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaG9va3MuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy93aW5kb3dzL2hvb2tzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBZWIsa0NBMEJDO0FBRUQsOENBVUM7QUFqREQsbUNBQWtEO0FBQ2xELHlFQUEyRDtBQUU5QyxRQUFBLGFBQWEsR0FBRyxnQkFBZ0IsQ0FBQyxhQUFhLENBQUM7QUFDL0MsUUFBQSxxQkFBcUIsR0FBRyxnQkFBZ0IsQ0FBQyxxQkFBcUIsQ0FBQztBQUMvRCxRQUFBLHVCQUF1QixHQUFHLGdCQUFnQixDQUFDLHVCQUF1QixDQUFDO0FBQ25FLFFBQUEsWUFBWSxHQUFHLGdCQUFnQixDQUFDLFlBQVksQ0FBQztBQUM3QyxRQUFBLFlBQVksR0FBRyxnQkFBZ0IsQ0FBQyxZQUFZLENBQUM7QUFDN0MsUUFBQSxJQUFJLEdBQUcsZ0JBQWdCLENBQUMsSUFBSSxDQUFDO0FBQzdCLFFBQUEsR0FBRyxHQUFHLGdCQUFnQixDQUFDLEdBQUcsQ0FBQztBQUVqQyxLQUFLLFVBQVUsV0FBVyxDQUFpQixPQUFxQyxFQUFFLE1BQW9CLEVBQUUsS0FBbUI7SUFDOUgsTUFBTSxnQkFBZ0IsQ0FBQyxXQUFXLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxPQUFPLEVBQUUsTUFBTSxDQUFDLENBQUM7SUFDL0QsTUFBTSxhQUFhLEdBQUcsT0FBTyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsYUFBYSxDQUFDO0lBQzdELGNBQWM7SUFDZCxNQUFNLE1BQU0sR0FBRyxPQUFPLENBQUMsV0FBVyxDQUFDO0lBQ25DLE1BQU0sQ0FBQyxjQUFjLENBQUMsY0FBYyxHQUFHLEtBQUssQ0FBQztJQUM3QyxNQUFNLENBQUMsY0FBYyxDQUFDLFNBQVMsR0FBRyxPQUFPLENBQUMsUUFBUSxDQUFDLE9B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R0FBRyxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQUMsSUFBSSxPQUFPLEdBQUcsQ0FBQyxJQUFJLE9BQU8sR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUM7SUFDdkcsT0FBTyxDQUFDLGdCQUFnQixDQUFDLEtBQUssQ0FBQyxXQUFXLEdBQUcsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLFVBQVUsQ0FBQztBQUN2RixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBJQnVpbGRSZXN1bHQsIElXaW5kb3dzSW50ZXJuYWxCdWlsZE9wdGlvbnMgfSBmcm9tICcuL3R5cGUnO1xuaW1wb3J0IHsgQnVpbGRlckNhY2hlLCBJQnVpbGRlciB9IGZyb20gJy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgZXhlY3V0YWJsZU5hbWVPckRlZmF1bHQgfSBmcm9tICcuL3V0aWxzJztcbmltcG9ydCAqIGFzIG5hdGl2ZUNvbW1vbkhvb2sgZnJvbSAnLi4vbmF0aXZlLWNvbW1vbi9ob29rcyc7XG5cbmV4cG9ydCBjb25zdCBvbkJlZm9yZUJ1aWxkID0gbmF0aXZlQ29tbW9uSG9vay5vbkJlZm9yZUJ1aWxkO1xuZXhwb3J0IGNvbnN0IG9uQWZ0ZXJCdW5kbGVEYXRhVGFzayA9IG5hdGl2ZUNvbW1vbkhvb2sub25BZnRlckJ1bmRsZURhdGFUYXNrO1xuZXhwb3J0IGNvbnN0IG9uQWZ0ZXJDb21wcmVzc1NldHRpbmdzID0gbmF0aXZlQ29tbW9uSG9vay5vbkFmdGVyQ29tcHJlc3NTZXR0aW5ncztcbmV4cG9ydCBjb25zdCBvbkFmdGVyQnVpbGQgPSBuYXRpdmVDb21tb25Ib29rLm9uQWZ0ZXJCdWlsZDtcbmV4cG9ydCBjb25zdCBvbkJlZm9yZU1ha2UgPSBuYXRpdmVDb21tb25Ib29rLm9uQmVmb3JlTWFrZTtcbmV4cG9ydCBjb25zdCBtYWtlID0gbmF0aXZlQ29tbW9uSG9vay5tYWtlO1xuZXhwb3J0IGNvbnN0IHJ1biA9IG5hdGl2ZUNvbW1vbkhvb2sucnVuO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gb25BZnRlckluaXQodGhpczogSUJ1aWxkZXIsIG9wdGlvbnM6IElXaW5kb3dzSW50ZXJuYWxCdWlsZE9wdGlvbnMsIHJlc3VsdDogSUJ1aWxkUmVzdWx0LCBjYWNoZTogQnVpbGRlckNhY2hlKSB7XG4gICAgYXdhaXQgbmF0aXZlQ29tbW9uSG9vay5vbkFmdGVySW5pdC5jYWxsKHRoaXMsIG9wdGlvbnMsIHJlc3VsdCk7XG4gICAgY29uc3QgcmVuZGVyQmFja0VuZCA9IG9wdGlvbnMucGFja2FnZXMud2luZG93cy5yZW5kZXJCYWNrRW5kO1xuICAgIC8vIOihpeWFheS4gOS6m+W5s+WPsOW/hemhu+eahOWPguaVsFxuICAgIGNvbnN0IHBhcmFtcyA9IG9wdGlvbnMuY29jb3NQYXJhbXM7XG4gICAgcGFyYW1zLnBsYXRmb3JtUGFyYW1zLnRhcmdldFBsYXRmb3JtID0gJ3g2NCc7XG4gICAgcGFyYW1zLnBsYXRmb3JtUGFyYW1zLnZzVmVyc2lvbiA9IG9wdGlvbnMucGFja2FnZXMud2luZG93cy52c0RhdGEgfHwgJyc7XG4gICAgLy8gVE9ETyDku4Xpg6jliIblubPlj7DmlK/mjIHnmoTpgInpobnvvIzpnIDopoHmlL7lnKjlubPlj7Dmj5Lku7bph4zoh6rooYzms6jlhoxcbiAgICBwYXJhbXMuY01ha2VDb25maWcuVVNFX1NFUlZFUl9NT0RFID0gYHNldChVU0VfU0VSVkVSX01PREUgJHtvcHRpb25zLnBhY2thZ2VzLndpbmRvd3Muc2VydmVyTW9kZSA/ICdPTicgOiAnT0ZGJ30pYDtcbiAgICBjb25zdCBuZXRNb2RlID0gTnVtYmVyKG9wdGlvbnMucGFja2FnZXMud2luZG93cy5uZXRNb2RlKTtcbiAgICBwYXJhbXMuY01ha2VDb25maWcuTkVUX01PREUgPSBgc2V0KE5FVF9NT0RFICR7KGlzTmFOKG5ldE1vZGUpIHx8IG5ldE1vZGUgPiAyIHx8IG5ldE1vZGUgPCAwKSA/IDAgOiBuZXRNb2RlfSlgO1xuICAgIC8vIEB0cy1pZ25vcmVcbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uZmxhZ3MuTkVUX01PREUgPSAoaXNOYU4obmV0TW9kZSkgfHwgbmV0TW9kZSA+IDIgfHwgbmV0TW9kZSA8IDApID8gMCA6IG5ldE1vZGU7XG4gICAgcGFyYW1zLmNNYWtlQ29uZmlnLk5FVF9NT0RFID0gYHNldChORVRfTU9ERSAkeyhpc05hTihuZXRNb2RlKSB8fCBuZXRNb2RlID4gMiB8fCBuZXRNb2RlIDwgMCkgPyAwIDogbmV0TW9kZX0pYDtcbiAgICBwYXJhbXMuZXhlY3V0YWJsZU5hbWUgPSBleGVjdXRhYmxlTmFtZU9yRGVmYXVsdChwYXJhbXMucHJvamVjdE5hbWUsIG9wdGlvbnMucGFja2FnZXMud2luZG93cy5leGVjdXRhYmxlTmFtZSk7XG4gICAgaWYgKHBhcmFtcy5leGVjdXRhYmxlTmFtZSA9PT0gJ0NvY29zR2FtZScpIHtcbiAgICAgICAgY29uc29sZS53YXJuKGBUaGUgcHJvdmlkZWQgcHJvamVjdCBuYW1lIFwiJHtwYXJhbXMucHJvamVjdE5hbWV9XCIgaXMgbm90IHN1aXRhYmxlIGZvciB1c2UgYXMgYW4gZXhlY3V0YWJsZSBuYW1lLiAnQ29jb3NHYW1lJyBpcyBhcHBsaWVkIGluc3RlYWQuYCk7XG4gICAgfVxuICAgIHBhcmFtcy5jTWFrZUNvbmZpZy5DQ19FWEVDVVRBQkxFX05BTUUgPSBgc2V0KENDX0VYRUNVVEFCTEVfTkFNRSBcIiR7cGFyYW1zLmV4ZWN1dGFibGVOYW1lfVwiKWA7XG5cbiAgICBpZiAocmVuZGVyQmFja0VuZCkge1xuICAgICAgICBPYmplY3Qua2V5cyhyZW5kZXJCYWNrRW5kKS5mb3JFYWNoKChiYWNrZW5kKSA9PiB7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBwYXJhbXMuY01ha2VDb25maWdbYENDX1VTRV8ke2JhY2tlbmQudG9VcHBlckNhc2UoKX1gXSA9IHJlbmRlckJhY2tFbmRbYmFja2VuZF07XG4gICAgICAgIH0pO1xuICAgIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIG9uQWZ0ZXJCdW5kbGVJbml0KG9wdGlvbnM6IElXaW5kb3dzSW50ZXJuYWxCdWlsZE9wdGlvbnMpIHtcbiAgICBhd2FpdCBuYXRpdmVDb21tb25Ib29rLm9uQWZ0ZXJCdW5kbGVJbml0KG9wdGlvbnMpO1xuICAgIGNvbnN0IHJlbmRlckJhY2tFbmQgPSBvcHRpb25zLnBhY2thZ2VzLndpbmRvd3MucmVuZGVyQmFja0VuZDtcblxuICAgIG9wdGlvbnMuYXNzZXRTZXJpYWxpemVPcHRpb25zIVsnY2MuRWZmZWN0QXNzZXQnXS5nbHNsMSA9IHJlbmRlckJhY2tFbmQuZ2xlczIgPz8gdHJ1ZTtcbiAgICBvcHRpb25zLmFzc2V0U2VyaWFsaXplT3B0aW9ucyFbJ2NjLkVmZmVjdEFzc2V0J10uZ2xzbDMgPSByZW5kZXJCYWNrRW5kLmdsZXMzID8/IHRydWU7XG4gICAgb3B0aW9ucy5hc3NldFNlcmlhbGl6ZU9wdGlvbnMhWydjYy5FZmZlY3RBc3NldCddLmdsc2w0ID0gcmVuZGVyQmFja0VuZC52dWxrYW4gPz8gdHJ1ZTtcbiAgICBjb25zdCBuZXRNb2RlID0gTnVtYmVyKG9wdGlvbnMucGFja2FnZXMud2luZG93cy5uZXRNb2RlKTtcbiAgICBvcHRpb25zLmJ1aWxkU2NyaXB0UGFyYW0uZmxhZ3MuTkVUX01PREUgPSAoaXNOYU4obmV0TW9kZSkgfHwgbmV0TW9kZSA+IDIgfHwgbmV0TW9kZSA8IDApID8gMCA6IG5ldE1vZGU7XG4gICAgb3B0aW9ucy5idWlsZFNjcmlwdFBhcmFtLmZsYWdzLlNFUlZFUl9NT0RFID0gISFvcHRpb25zLnBhY2thZ2VzLndpbmRvd3Muc2VydmVyTW9kZTtcbn1cbiJdfQ==