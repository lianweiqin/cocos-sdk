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
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const fs_1 = require("fs");
exports.default = {
    get: [
        {
            /**
             * http://localhost:xxxx/build/web-desktop/index.html
             */
            url: '/build{/*path}',
            async handler(req, res) {
                const { default: Project } = await Promise.resolve().then(() => __importStar(require('../project')));
                const path = (0, path_1.join)(Project.path, req.path);
                if ((0, fs_1.existsSync)(path)) {
                    res.sendFile(path);
                }
                else {
                    return res.status(404).send(`${req.url} 资源不存在`);
                }
            },
        }
    ]
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVpbGQubWlkZGxld2FyZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9jb3JlL3NlcnZlci9idWlsZC5taWRkbGV3YXJlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBRUEsK0JBQTRCO0FBQzVCLDJCQUFnQztBQUVoQyxrQkFBZTtJQUNYLEdBQUcsRUFBRTtRQUNEO1lBQ0k7O2VBRUc7WUFDSCxHQUFHLEVBQUUsZ0JBQWdCO1lBQ3JCLEtBQUssQ0FBQyxPQUFPLENBQUMsR0FBWSxFQUFFLEdBQWE7Z0JBQ3JDLE1BQU0sRUFBRSxPQUFPLEVBQUUsT0FBTyxFQUFFLEdBQUcsd0RBQWEsWUFBWSxHQUFDLENBQUM7Z0JBQ3hELE1BQU0sSUFBSSxHQUFHLElBQUEsV0FBSSxFQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLElBQUksQ0FBQyxDQUFDO2dCQUMxQyxJQUFJLElBQUEsZUFBVSxFQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7b0JBQ25CLEdBQUcsQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDLENBQUM7Z0JBQ3ZCLENBQUM7cUJBQU0sQ0FBQztvQkFDSixPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsR0FBRyxDQUFDLEdBQUcsUUFBUSxDQUFDLENBQUM7Z0JBQ3BELENBQUM7WUFDTCxDQUFDO1NBQ0o7S0FDSjtDQUN1QixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBJTWlkZGxld2FyZUNvbnRyaWJ1dGlvbiB9IGZyb20gJy4uLy4uL3NlcnZlci9pbnRlcmZhY2VzJztcbmltcG9ydCB7IFJlcXVlc3QsIFJlc3BvbnNlIH0gZnJvbSAnZXhwcmVzcyc7XG5pbXBvcnQgeyBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBleGlzdHNTeW5jIH0gZnJvbSAnZnMnO1xuXG5leHBvcnQgZGVmYXVsdCB7XG4gICAgZ2V0OiBbXG4gICAgICAgIHtcbiAgICAgICAgICAgIC8qKlxuICAgICAgICAgICAgICogaHR0cDovL2xvY2FsaG9zdDp4eHh4L2J1aWxkL3dlYi1kZXNrdG9wL2luZGV4Lmh0bWxcbiAgICAgICAgICAgICAqL1xuICAgICAgICAgICAgdXJsOiAnL2J1aWxkey8qcGF0aH0nLFxuICAgICAgICAgICAgYXN5bmMgaGFuZGxlcihyZXE6IFJlcXVlc3QsIHJlczogUmVzcG9uc2UpIHtcbiAgICAgICAgICAgICAgICBjb25zdCB7IGRlZmF1bHQ6IFByb2plY3QgfSA9IGF3YWl0IGltcG9ydCgnLi4vcHJvamVjdCcpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHBhdGggPSBqb2luKFByb2plY3QucGF0aCwgcmVxLnBhdGgpO1xuICAgICAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKHBhdGgpKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlcy5zZW5kRmlsZShwYXRoKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDQpLnNlbmQoYCR7cmVxLnVybH0g6LWE5rqQ5LiN5a2Y5ZyoYCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSxcbiAgICAgICAgfVxuICAgIF1cbn0gYXMgSU1pZGRsZXdhcmVDb250cmlidXRpb247XG4iXX0=