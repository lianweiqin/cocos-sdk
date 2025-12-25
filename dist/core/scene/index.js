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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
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
exports.sceneConfigInstance = void 0;
exports.startupScene = startupScene;
const scene_configs_1 = require("./scene-configs");
Object.defineProperty(exports, "sceneConfigInstance", { enumerable: true, get: function () { return scene_configs_1.sceneConfigInstance; } });
// 接口类型
__exportStar(require("./common"), exports);
// 主进程
__exportStar(require("./main-process"), exports);
/**
 * 启动场景
 * @param enginePath 引擎目录
 * @param projectPath 项目目录
 */
async function startupScene(enginePath, projectPath) {
    // 场景配置初始化
    await scene_configs_1.sceneConfigInstance.init();
    // 启动场景进程
    const { sceneWorker } = await Promise.resolve().then(() => __importStar(require('./main-process/scene-worker')));
    await sceneWorker.start(enginePath, projectPath);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9pbmRleC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFZQSxvQ0FNQztBQWxCRCxtREFBc0Q7QUFLN0Msb0dBTEEsbUNBQW1CLE9BS0E7QUFKNUIsT0FBTztBQUNQLDJDQUF5QjtBQUN6QixNQUFNO0FBQ04saURBQStCO0FBRy9COzs7O0dBSUc7QUFDSSxLQUFLLFVBQVUsWUFBWSxDQUFDLFVBQWtCLEVBQUUsV0FBbUI7SUFDdEUsVUFBVTtJQUNWLE1BQU0sbUNBQW1CLENBQUMsSUFBSSxFQUFFLENBQUM7SUFDakMsU0FBUztJQUNULE1BQU0sRUFBRSxXQUFXLEVBQUUsR0FBRyx3REFBYSw2QkFBNkIsR0FBQyxDQUFDO0lBQ3BFLE1BQU0sV0FBVyxDQUFDLEtBQUssQ0FBQyxVQUFVLEVBQUUsV0FBVyxDQUFDLENBQUM7QUFDckQsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IHNjZW5lQ29uZmlnSW5zdGFuY2UgfSBmcm9tICcuL3NjZW5lLWNvbmZpZ3MnO1xuLy8g5o6l5Y+j57G75Z6LXG5leHBvcnQgKiBmcm9tICcuL2NvbW1vbic7XG4vLyDkuLvov5vnqItcbmV4cG9ydCAqIGZyb20gJy4vbWFpbi1wcm9jZXNzJztcbmV4cG9ydCB7IHNjZW5lQ29uZmlnSW5zdGFuY2UgfTtcblxuLyoqXG4gKiDlkK/liqjlnLrmma9cbiAqIEBwYXJhbSBlbmdpbmVQYXRoIOW8leaTjuebruW9lVxuICogQHBhcmFtIHByb2plY3RQYXRoIOmhueebruebruW9lVxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc3RhcnR1cFNjZW5lKGVuZ2luZVBhdGg6IHN0cmluZywgcHJvamVjdFBhdGg6IHN0cmluZykge1xuICAgIC8vIOWcuuaZr+mFjee9ruWIneWni+WMllxuICAgIGF3YWl0IHNjZW5lQ29uZmlnSW5zdGFuY2UuaW5pdCgpO1xuICAgIC8vIOWQr+WKqOWcuuaZr+i/m+eoi1xuICAgIGNvbnN0IHsgc2NlbmVXb3JrZXIgfSA9IGF3YWl0IGltcG9ydCgnLi9tYWluLXByb2Nlc3Mvc2NlbmUtd29ya2VyJyk7XG4gICAgYXdhaXQgc2NlbmVXb3JrZXIuc3RhcnQoZW5naW5lUGF0aCwgcHJvamVjdFBhdGgpO1xufVxuIl19