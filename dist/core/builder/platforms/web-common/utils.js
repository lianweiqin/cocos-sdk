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
exports.getPreviewUrl = getPreviewUrl;
exports.run = run;
const fs_1 = require("fs");
const path_1 = require("path");
const utils_1 = __importDefault(require("../../../base/utils"));
const builder_config_1 = require("../../share/builder-config");
const global_1 = require("../../../../global");
async function getPreviewUrl(dest) {
    const rawPath = utils_1.default.Path.resolveToRaw(dest);
    if (!(0, fs_1.existsSync)(rawPath)) {
        throw new Error(`Build path not found: ${dest}`);
    }
    const serverService = (await Promise.resolve().then(() => __importStar(require('../../../../server/server')))).serverService;
    const buildRoot = (0, path_1.join)(builder_config_1.BuildGlobalInfo.projectRoot, 'build');
    const relativePath = (0, path_1.relative)(buildRoot, rawPath);
    return serverService.url + '/build/' + relativePath + '/index.html';
}
async function run(dest) {
    if (global_1.GlobalConfig.mode === 'simple') {
        // TODO simple 模式需要单独开启服务器来启动项目，需要改造服务器的启动流程
        throw new Error('Can not support run web platform in simple mode');
    }
    const url = await getPreviewUrl(dest);
    // 打开浏览器
    try {
        const { exec } = require('child_process');
        const platform = process.platform;
        let command;
        switch (platform) {
            case 'win32':
                command = `start ${url}`;
                break;
            case 'darwin':
                command = `open ${url}`;
                break;
            case 'linux':
                command = `xdg-open ${url}`;
                break;
            default:
                console.log(`请手动打开浏览器访问: ${url}`);
                return url;
        }
        //@ts-expect-error
        //hack: when run on pink use simple browser instead of default browser
        if (process && process.addGlobalOpenUrl) {
            //@ts-expect-error
            return process.addGlobalOpenUrl(url);
        }
        exec(command, (error) => {
            if (error) {
                console.error('打开浏览器失败:', error.message);
                console.log(`请手动打开浏览器访问: ${url}`);
            }
            else {
                console.log(`正在浏览器中打开: ${url}`);
            }
        });
    }
    catch (error) {
        console.error('打开浏览器时发生错误:', error);
        console.log(`请手动打开浏览器访问: ${url}`);
    }
    return url;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXRpbHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy93ZWItY29tbW9uL3V0aWxzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBTUEsc0NBU0M7QUFFRCxrQkE2Q0M7QUE5REQsMkJBQWdDO0FBQ2hDLCtCQUFzQztBQUN0QyxnRUFBd0M7QUFDeEMsK0RBQTZEO0FBQzdELCtDQUFrRDtBQUUzQyxLQUFLLFVBQVUsYUFBYSxDQUFDLElBQVk7SUFDNUMsTUFBTSxPQUFPLEdBQUcsZUFBSyxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDOUMsSUFBSSxDQUFDLElBQUEsZUFBVSxFQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7UUFDdkIsTUFBTSxJQUFJLEtBQUssQ0FBQyx5QkFBeUIsSUFBSSxFQUFFLENBQUMsQ0FBQztJQUNyRCxDQUFDO0lBQ0QsTUFBTSxhQUFhLEdBQUcsQ0FBQyx3REFBYSwyQkFBMkIsR0FBQyxDQUFDLENBQUMsYUFBYSxDQUFDO0lBQ2hGLE1BQU0sU0FBUyxHQUFHLElBQUEsV0FBSSxFQUFDLGdDQUFlLENBQUMsV0FBVyxFQUFFLE9BQU8sQ0FBQyxDQUFDO0lBQzdELE1BQU0sWUFBWSxHQUFHLElBQUEsZUFBUSxFQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsQ0FBQztJQUNsRCxPQUFPLGFBQWEsQ0FBQyxHQUFHLEdBQUcsU0FBUyxHQUFHLFlBQVksR0FBRyxhQUFhLENBQUM7QUFDeEUsQ0FBQztBQUVNLEtBQUssVUFBVSxHQUFHLENBQUMsSUFBWTtJQUNsQyxJQUFJLHFCQUFZLENBQUMsSUFBSSxLQUFLLFFBQVEsRUFBRSxDQUFDO1FBQ2pDLDRDQUE0QztRQUM1QyxNQUFNLElBQUksS0FBSyxDQUFDLGlEQUFpRCxDQUFDLENBQUM7SUFDdkUsQ0FBQztJQUNELE1BQU0sR0FBRyxHQUFHLE1BQU0sYUFBYSxDQUFDLElBQUksQ0FBQyxDQUFDO0lBQ3RDLFFBQVE7SUFDUixJQUFJLENBQUM7UUFDRCxNQUFNLEVBQUUsSUFBSSxFQUFFLEdBQUcsT0FBTyxDQUFDLGVBQWUsQ0FBQyxDQUFDO1FBQzFDLE1BQU0sUUFBUSxHQUFHLE9BQU8sQ0FBQyxRQUFRLENBQUM7UUFFbEMsSUFBSSxPQUFlLENBQUM7UUFDcEIsUUFBUSxRQUFRLEVBQUUsQ0FBQztZQUNmLEtBQUssT0FBTztnQkFDUixPQUFPLEdBQUcsU0FBUyxHQUFHLEVBQUUsQ0FBQztnQkFDekIsTUFBTTtZQUNWLEtBQUssUUFBUTtnQkFDVCxPQUFPLEdBQUcsUUFBUSxHQUFHLEVBQUUsQ0FBQztnQkFDeEIsTUFBTTtZQUNWLEtBQUssT0FBTztnQkFDUixPQUFPLEdBQUcsWUFBWSxHQUFHLEVBQUUsQ0FBQztnQkFDNUIsTUFBTTtZQUNWO2dCQUNJLE9BQU8sQ0FBQyxHQUFHLENBQUMsZUFBZSxHQUFHLEVBQUUsQ0FBQyxDQUFDO2dCQUNsQyxPQUFPLEdBQUcsQ0FBQztRQUNuQixDQUFDO1FBQ0Qsa0JBQWtCO1FBQ2xCLHNFQUFzRTtRQUN0RSxJQUFHLE9BQU8sSUFBSSxPQUFPLENBQUMsZ0JBQWdCLEVBQUUsQ0FBQztZQUNyQyxrQkFBa0I7WUFDbEIsT0FBTyxPQUFPLENBQUMsZ0JBQWdCLENBQUMsR0FBRyxDQUFDLENBQUM7UUFDekMsQ0FBQztRQUNELElBQUksQ0FBQyxPQUFPLEVBQUUsQ0FBQyxLQUFVLEVBQUUsRUFBRTtZQUN6QixJQUFJLEtBQUssRUFBRSxDQUFDO2dCQUNSLE9BQU8sQ0FBQyxLQUFLLENBQUMsVUFBVSxFQUFFLEtBQUssQ0FBQyxPQUFPLENBQUMsQ0FBQztnQkFDekMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxlQUFlLEdBQUcsRUFBRSxDQUFDLENBQUM7WUFDdEMsQ0FBQztpQkFBTSxDQUFDO2dCQUNKLE9BQU8sQ0FBQyxHQUFHLENBQUMsYUFBYSxHQUFHLEVBQUUsQ0FBQyxDQUFDO1lBQ3BDLENBQUM7UUFDTCxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1FBQ2IsT0FBTyxDQUFDLEtBQUssQ0FBQyxhQUFhLEVBQUUsS0FBSyxDQUFDLENBQUM7UUFDcEMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxlQUFlLEdBQUcsRUFBRSxDQUFDLENBQUM7SUFDdEMsQ0FBQztJQUNELE9BQU8sR0FBRyxDQUFDO0FBQ2YsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGV4aXN0c1N5bmMgfSBmcm9tICdmcyc7XG5pbXBvcnQgeyBqb2luLCByZWxhdGl2ZSB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IHsgQnVpbGRHbG9iYWxJbmZvIH0gZnJvbSAnLi4vLi4vc2hhcmUvYnVpbGRlci1jb25maWcnO1xuaW1wb3J0IHsgR2xvYmFsQ29uZmlnIH0gZnJvbSAnLi4vLi4vLi4vLi4vZ2xvYmFsJztcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldFByZXZpZXdVcmwoZGVzdDogc3RyaW5nKSB7XG4gICAgY29uc3QgcmF3UGF0aCA9IHV0aWxzLlBhdGgucmVzb2x2ZVRvUmF3KGRlc3QpO1xuICAgIGlmICghZXhpc3RzU3luYyhyYXdQYXRoKSkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEJ1aWxkIHBhdGggbm90IGZvdW5kOiAke2Rlc3R9YCk7XG4gICAgfVxuICAgIGNvbnN0IHNlcnZlclNlcnZpY2UgPSAoYXdhaXQgaW1wb3J0KCcuLi8uLi8uLi8uLi9zZXJ2ZXIvc2VydmVyJykpLnNlcnZlclNlcnZpY2U7XG4gICAgY29uc3QgYnVpbGRSb290ID0gam9pbihCdWlsZEdsb2JhbEluZm8ucHJvamVjdFJvb3QsICdidWlsZCcpO1xuICAgIGNvbnN0IHJlbGF0aXZlUGF0aCA9IHJlbGF0aXZlKGJ1aWxkUm9vdCwgcmF3UGF0aCk7XG4gICAgcmV0dXJuIHNlcnZlclNlcnZpY2UudXJsICsgJy9idWlsZC8nICsgcmVsYXRpdmVQYXRoICsgJy9pbmRleC5odG1sJztcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHJ1bihkZXN0OiBzdHJpbmcpIHtcbiAgICBpZiAoR2xvYmFsQ29uZmlnLm1vZGUgPT09ICdzaW1wbGUnKSB7XG4gICAgICAgIC8vIFRPRE8gc2ltcGxlIOaooeW8j+mcgOimgeWNleeLrOW8gOWQr+acjeWKoeWZqOadpeWQr+WKqOmhueebru+8jOmcgOimgeaUuemAoOacjeWKoeWZqOeahOWQr+WKqOa1geeoi1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NhbiBub3Qgc3VwcG9ydCBydW4gd2ViIHBsYXRmb3JtIGluIHNpbXBsZSBtb2RlJyk7XG4gICAgfVxuICAgIGNvbnN0IHVybCA9IGF3YWl0IGdldFByZXZpZXdVcmwoZGVzdCk7XG4gICAgLy8g5omT5byA5rWP6KeI5ZmoXG4gICAgdHJ5IHtcbiAgICAgICAgY29uc3QgeyBleGVjIH0gPSByZXF1aXJlKCdjaGlsZF9wcm9jZXNzJyk7XG4gICAgICAgIGNvbnN0IHBsYXRmb3JtID0gcHJvY2Vzcy5wbGF0Zm9ybTtcblxuICAgICAgICBsZXQgY29tbWFuZDogc3RyaW5nO1xuICAgICAgICBzd2l0Y2ggKHBsYXRmb3JtKSB7XG4gICAgICAgICAgICBjYXNlICd3aW4zMic6XG4gICAgICAgICAgICAgICAgY29tbWFuZCA9IGBzdGFydCAke3VybH1gO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSAnZGFyd2luJzpcbiAgICAgICAgICAgICAgICBjb21tYW5kID0gYG9wZW4gJHt1cmx9YDtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgJ2xpbnV4JzpcbiAgICAgICAgICAgICAgICBjb21tYW5kID0gYHhkZy1vcGVuICR7dXJsfWA7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGDor7fmiYvliqjmiZPlvIDmtY/op4jlmajorr/pl646ICR7dXJsfWApO1xuICAgICAgICAgICAgICAgIHJldHVybiB1cmw7XG4gICAgICAgIH1cbiAgICAgICAgLy9AdHMtZXhwZWN0LWVycm9yXG4gICAgICAgIC8vaGFjazogd2hlbiBydW4gb24gcGluayB1c2Ugc2ltcGxlIGJyb3dzZXIgaW5zdGVhZCBvZiBkZWZhdWx0IGJyb3dzZXJcbiAgICAgICAgaWYocHJvY2VzcyAmJiBwcm9jZXNzLmFkZEdsb2JhbE9wZW5VcmwpIHtcbiAgICAgICAgICAgIC8vQHRzLWV4cGVjdC1lcnJvclxuICAgICAgICAgICAgcmV0dXJuIHByb2Nlc3MuYWRkR2xvYmFsT3BlblVybCh1cmwpO1xuICAgICAgICB9XG4gICAgICAgIGV4ZWMoY29tbWFuZCwgKGVycm9yOiBhbnkpID0+IHtcbiAgICAgICAgICAgIGlmIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ+aJk+W8gOa1j+iniOWZqOWksei0pTonLCBlcnJvci5tZXNzYWdlKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhg6K+35omL5Yqo5omT5byA5rWP6KeI5Zmo6K6/6ZeuOiAke3VybH1gKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coYOato+WcqOa1j+iniOWZqOS4reaJk+W8gDogJHt1cmx9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgIGNvbnNvbGUuZXJyb3IoJ+aJk+W8gOa1j+iniOWZqOaXtuWPkeeUn+mUmeivrzonLCBlcnJvcik7XG4gICAgICAgIGNvbnNvbGUubG9nKGDor7fmiYvliqjmiZPlvIDmtY/op4jlmajorr/pl646ICR7dXJsfWApO1xuICAgIH1cbiAgICByZXR1cm4gdXJsO1xufSJdfQ==