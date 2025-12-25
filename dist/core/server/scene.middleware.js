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
const path_1 = __importDefault(require("path"));
const fs_extra_1 = __importDefault(require("fs-extra"));
exports.default = {
    get: [
        {
            // TODO 这里后续需要改引擎 wasm/wasm-nodejs.ts 的写法，改成向服务器请求数据
            url: '/engine_external/',
            async handler(req, res) {
                const url = req.query.url;
                const externalProtocol = 'external:';
                if (typeof url === 'string' && url.startsWith(externalProtocol)) {
                    const { Engine } = await Promise.resolve().then(() => __importStar(require('../engine')));
                    const nativeEnginePath = Engine.getInfo().native.path;
                    const externalFilePath = url.replace(externalProtocol, path_1.default.join(nativeEnginePath, 'external/'));
                    const arrayBuffer = await fs_extra_1.default.readFile(externalFilePath);
                    res.status(200).send(arrayBuffer);
                }
                else {
                    res.status(404).send(`请求 external 资源失败，请使用 external 协议: ${req.url}`);
                }
            },
        },
        {
            url: '/query-extname/:uuid',
            async handler(req, res) {
                const uuid = req.params.uuid;
                const { assetManager } = await Promise.resolve().then(() => __importStar(require('../assets')));
                const assetInfo = assetManager.queryAssetInfo(uuid);
                if (assetInfo && assetInfo.library['.bin'] && Object.keys(assetInfo.library).length === 1) {
                    res.status(200).send('.cconb');
                }
                else {
                    res.status(200).send('');
                }
            },
        },
        {
            url: '/:dir/:uuid/:nativeName.:ext',
            async handler(req, res, next) {
                if (req.params.dir === 'build' || req.params.dir === 'mcp') {
                    return next();
                }
                const { uuid, ext, nativeName } = req.params;
                const { assetManager } = await Promise.resolve().then(() => __importStar(require('../assets')));
                const assetInfo = assetManager.queryAssetInfo(uuid);
                const filePath = assetInfo && assetInfo.library[`${nativeName}.${ext}`];
                if (!filePath) {
                    console.warn(`Asset not found: ${req.url}`);
                    return res.status(404).json({
                        error: 'Asset not found',
                        requested: req.url,
                        uuid,
                        file: `${nativeName}.${ext}`
                    });
                }
                res.status(200).send(filePath || req.url);
            },
        },
        {
            url: '/:dir/:uuid.:ext',
            async handler(req, res) {
                const { uuid, ext } = req.params;
                const { assetManager } = await Promise.resolve().then(() => __importStar(require('../assets')));
                const assetInfo = assetManager.queryAssetInfo(uuid);
                const filePath = assetInfo && assetInfo.library[`.${ext}`];
                if (!filePath) {
                    console.warn(`Asset not found: ${req.url}`);
                    return res.status(404).json({
                        error: 'Asset not found',
                        requested: req.url,
                        uuid,
                    });
                }
                res.status(200).send(filePath || req.url);
            },
        }
    ],
    post: [],
    staticFiles: [],
    socket: {
        connection: (socket) => { },
        disconnect: (socket) => { }
    },
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2NlbmUubWlkZGxld2FyZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9jb3JlL3NlcnZlci9zY2VuZS5taWRkbGV3YXJlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBRUEsZ0RBQXdCO0FBQ3hCLHdEQUEyQjtBQUUzQixrQkFBZTtJQUNYLEdBQUcsRUFBRTtRQUNEO1lBQ0ksb0RBQW9EO1lBQ3BELEdBQUcsRUFBRSxtQkFBbUI7WUFDeEIsS0FBSyxDQUFDLE9BQU8sQ0FBQyxHQUFZLEVBQUUsR0FBYTtnQkFDckMsTUFBTSxHQUFHLEdBQUcsR0FBRyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUM7Z0JBQzFCLE1BQU0sZ0JBQWdCLEdBQUcsV0FBVyxDQUFDO2dCQUNyQyxJQUFJLE9BQU8sR0FBRyxLQUFLLFFBQVEsSUFBSSxHQUFHLENBQUMsVUFBVSxDQUFDLGdCQUFnQixDQUFDLEVBQUUsQ0FBQztvQkFDOUQsTUFBTSxFQUFFLE1BQU0sRUFBRSxHQUFHLHdEQUFhLFdBQVcsR0FBQyxDQUFDO29CQUM3QyxNQUFNLGdCQUFnQixHQUFHLE1BQU0sQ0FBQyxPQUFPLEVBQUUsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDO29CQUN0RCxNQUFNLGdCQUFnQixHQUFHLEdBQUcsQ0FBQyxPQUFPLENBQUMsZ0JBQWdCLEVBQUUsY0FBSSxDQUFDLElBQUksQ0FBQyxnQkFBZ0IsRUFBRSxXQUFXLENBQUMsQ0FBQyxDQUFDO29CQUNqRyxNQUFNLFdBQVcsR0FBRyxNQUFNLGtCQUFHLENBQUMsUUFBUSxDQUFDLGdCQUFnQixDQUFDLENBQUM7b0JBQ3pELEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxDQUFDO2dCQUN0QyxDQUFDO3FCQUFNLENBQUM7b0JBQ0osR0FBRyxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FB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QyxDQUFDO2dCQUMzRCxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7b0JBQ1osT0FBTyxDQUFDLElBQUksQ0FBQyxvQkFBb0IsR0FBRyxDQUFDLEdBQUcsRUFBRSxDQUFDLENBQUM7b0JBQzVDLE9BQU8sR0FBRyxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLENBQUM7d0JBQ3hCLEtBQUssRUFBRSxpQkFBaUI7d0JBQ3hCLFNBQVMsRUFBRSxHQUFHLENBQUMsR0FBRzt3QkFDbEIsSUFBSTtxQkFDUCxDQUFDLENBQUM7Z0JBQ1AsQ0FBQztnQkFDRCxHQUFHLENBQUMsTUFBTSxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQUksQ0FBQyxRQUFRLElBQUksR0FBRyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1lBQzlDLENBQUM7U0FDSjtLQUNKO0lBQ0QsSUFBSSxFQUFFLEVBQUU7SUFDUixXQUFXLEVBQUUsRUFBRTtJQUNmLE1BQU0sRUFBRTtRQUNKLFVBQVUsRUFBRSxDQUFDLE1BQVcsRUFBRSxFQUFFLEdBQUcsQ0FBQztRQUNoQyxVQUFVLEVBQUUsQ0FBQyxNQUFXLEVBQUUsRUFBRSxHQUFHLENBQUM7S0FDbkM7Q0FDdUIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgSU1pZGRsZXdhcmVDb250cmlidXRpb24gfSBmcm9tICcuLi8uLi9zZXJ2ZXIvaW50ZXJmYWNlcyc7XG5pbXBvcnQgeyBSZXF1ZXN0LCBSZXNwb25zZSwgTmV4dEZ1bmN0aW9uIH0gZnJvbSAnZXhwcmVzcyc7XG5pbXBvcnQgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCBmc2UgZnJvbSAnZnMtZXh0cmEnO1xuXG5leHBvcnQgZGVmYXVsdCB7XG4gICAgZ2V0OiBbXG4gICAgICAgIHtcbiAgICAgICAgICAgIC8vIFRPRE8g6L+Z6YeM5ZCO57ut6ZyA6KaB5pS55byV5pOOIHdhc20vd2FzbS1ub2RlanMudHMg55qE5YaZ5rOV77yM5pS55oiQ5ZCR5pyN5Yqh5Zmo6K+35rGC5pWw5o2uXG4gICAgICAgICAgICB1cmw6ICcvZW5naW5lX2V4dGVybmFsLycsXG4gICAgICAgICAgICBhc3luYyBoYW5kbGVyKHJlcTogUmVxdWVzdCwgcmVzOiBSZXNwb25zZSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHVybCA9IHJlcS5xdWVyeS51cmw7XG4gICAgICAgICAgICAgICAgY29uc3QgZXh0ZXJuYWxQcm90b2NvbCA9ICdleHRlcm5hbDonO1xuICAgICAgICAgICAgICAgIGlmICh0eXBlb2YgdXJsID09PSAnc3RyaW5nJyAmJiB1cmwuc3RhcnRzV2l0aChleHRlcm5hbFByb3RvY29sKSkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCB7IEVuZ2luZSB9ID0gYXdhaXQgaW1wb3J0KCcuLi9lbmdpbmUnKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbmF0aXZlRW5naW5lUGF0aCA9IEVuZ2luZS5nZXRJbmZvKCkubmF0aXZlLnBhdGg7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGV4dGVybmFsRmlsZVBhdGggPSB1cmwucmVwbGFjZShleHRlcm5hbFByb3RvY29sLCBwYXRoLmpvaW4obmF0aXZlRW5naW5lUGF0aCwgJ2V4dGVybmFsLycpKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgYXJyYXlCdWZmZXIgPSBhd2FpdCBmc2UucmVhZEZpbGUoZXh0ZXJuYWxGaWxlUGF0aCk7XG4gICAgICAgICAgICAgICAgICAgIHJlcy5zdGF0dXMoMjAwKS5zZW5kKGFycmF5QnVmZmVyKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICByZXMuc3RhdHVzKDQwNCkuc2VuZChg6K+35rGCIGV4dGVybmFsIOi1hOa6kOWksei0pe+8jOivt+S9v+eUqCBleHRlcm5hbCDljY/orq46ICR7cmVxLnVybH1gKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgICB1cmw6ICcvcXVlcnktZXh0bmFtZS86dXVpZCcsXG4gICAgICAgICAgICBhc3luYyBoYW5kbGVyKHJlcTogUmVxdWVzdCwgcmVzOiBSZXNwb25zZSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHV1aWQgPSByZXEucGFyYW1zLnV1aWQ7XG4gICAgICAgICAgICAgICAgY29uc3QgeyBhc3NldE1hbmFnZXIgfSA9IGF3YWl0IGltcG9ydCgnLi4vYXNzZXRzJyk7XG4gICAgICAgICAgICAgICAgY29uc3QgYXNzZXRJbmZvID0gYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRJbmZvKHV1aWQpO1xuICAgICAgICAgICAgICAgIGlmIChhc3NldEluZm8gJiYgYXNzZXRJbmZvLmxpYnJhcnlbJy5iaW4nXSAmJiBPYmplY3Qua2V5cyhhc3NldEluZm8ubGlicmFyeSkubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlcy5zdGF0dXMoMjAwKS5zZW5kKCcuY2NvbmInKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICByZXMuc3RhdHVzKDIwMCkuc2VuZCgnJyk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgICAgdXJsOiAnLzpkaXIvOnV1aWQvOm5hdGl2ZU5hbWUuOmV4dCcsXG4gICAgICAgICAgICBhc3luYyBoYW5kbGVyKHJlcTogUmVxdWVzdCwgcmVzOiBSZXNwb25zZSwgbmV4dDogTmV4dEZ1bmN0aW9uKSB7XG4gICAgICAgICAgICAgICAgaWYgKHJlcS5wYXJhbXMuZGlyID09PSAnYnVpbGQnIHx8IHJlcS5wYXJhbXMuZGlyID09PSAnbWNwJykge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gbmV4dCgpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCB7IHV1aWQsIGV4dCwgbmF0aXZlTmFtZSB9ID0gcmVxLnBhcmFtcztcbiAgICAgICAgICAgICAgICBjb25zdCB7IGFzc2V0TWFuYWdlciB9ID0gYXdhaXQgaW1wb3J0KCcuLi9hc3NldHMnKTtcbiAgICAgICAgICAgICAgICBjb25zdCBhc3NldEluZm8gPSBhc3NldE1hbmFnZXIucXVlcnlBc3NldEluZm8odXVpZCk7XG4gICAgICAgICAgICAgICAgY29uc3QgZmlsZVBhdGggPSBhc3NldEluZm8gJiYgYXNzZXRJbmZvLmxpYnJhcnlbYCR7bmF0aXZlTmFtZX0uJHtleHR9YF07XG4gICAgICAgICAgICAgICAgaWYgKCFmaWxlUGF0aCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oYEFzc2V0IG5vdCBmb3VuZDogJHtyZXEudXJsfWApO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gcmVzLnN0YXR1cyg0MDQpLmpzb24oe1xuICAgICAgICAgICAgICAgICAgICAgICAgZXJyb3I6ICdBc3NldCBub3QgZm91bmQnLFxuICAgICAgICAgICAgICAgICAgICAgICAgcmVxdWVzdGVkOiByZXEudXJsLFxuICAgICAgICAgICAgICAgICAgICAgICAgdXVpZCxcbiAgICAgICAgICAgICAgICAgICAgICAgIGZpbGU6IGAke25hdGl2ZU5hbWV9LiR7ZXh0fWBcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJlcy5zdGF0dXMoMjAwKS5zZW5kKGZpbGVQYXRoIHx8IHJlcS51cmwpO1xuICAgICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgICAgdXJsOiAnLzpkaXIvOnV1aWQuOmV4dCcsXG4gICAgICAgICAgICBhc3luYyBoYW5kbGVyKHJlcTogUmVxdWVzdCwgcmVzOiBSZXNwb25zZSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHsgdXVpZCwgZXh0IH0gPSByZXEucGFyYW1zO1xuICAgICAgICAgICAgICAgIGNvbnN0IHsgYXNzZXRNYW5hZ2VyIH0gPSBhd2FpdCBpbXBvcnQoJy4uL2Fzc2V0cycpO1xuICAgICAgICAgICAgICAgIGNvbnN0IGFzc2V0SW5mbyA9IGFzc2V0TWFuYWdlci5xdWVyeUFzc2V0SW5mbyh1dWlkKTtcbiAgICAgICAgICAgICAgICBjb25zdCBmaWxlUGF0aCA9IGFzc2V0SW5mbyAmJiBhc3NldEluZm8ubGlicmFyeVtgLiR7ZXh0fWBdO1xuICAgICAgICAgICAgICAgIGlmICghZmlsZVBhdGgpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS53YXJuKGBBc3NldCBub3QgZm91bmQ6ICR7cmVxLnVybH1gKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHJlcy5zdGF0dXMoNDA0KS5qc29uKHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGVycm9yOiAnQXNzZXQgbm90IGZvdW5kJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlcXVlc3RlZDogcmVxLnVybCxcbiAgICAgICAgICAgICAgICAgICAgICAgIHV1aWQsXG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXMuc3RhdHVzKDIwMCkuc2VuZChmaWxlUGF0aCB8fCByZXEudXJsKTtcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH1cbiAgICBdLFxuICAgIHBvc3Q6IFtdLFxuICAgIHN0YXRpY0ZpbGVzOiBbXSxcbiAgICBzb2NrZXQ6IHtcbiAgICAgICAgY29ubmVjdGlvbjogKHNvY2tldDogYW55KSA9PiB7IH0sXG4gICAgICAgIGRpc2Nvbm5lY3Q6IChzb2NrZXQ6IGFueSkgPT4geyB9XG4gICAgfSxcbn0gYXMgSU1pZGRsZXdhcmVDb250cmlidXRpb247XG4iXX0=