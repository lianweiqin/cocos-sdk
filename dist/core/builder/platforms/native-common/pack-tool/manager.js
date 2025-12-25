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
exports.NativePackToolManager = void 0;
const platformPackToolMap = {
    windows: './platforms/windows',
};
class NativePackToolManager {
    PackToolMap = new Map();
    static platformToPackTool = new Map();
    static register(platform, tool) {
        NativePackToolManager.platformToPackTool.set(platform, tool);
    }
    async getTool(platform) {
        const handler = this.PackToolMap.get(platform);
        if (handler) {
            return handler;
        }
        const PackTool = await NativePackToolManager.getPackTool(platform);
        const tool = new PackTool();
        this.PackToolMap.set(platform, tool);
        return tool;
    }
    async register(params) {
        const tool = await this.getTool(params.platform);
        tool.init(params);
        return tool;
    }
    async destory(platform) {
        this.PackToolMap.delete(platform);
    }
    static async getPackTool(platform) {
        if (NativePackToolManager.platformToPackTool.has(platform)) {
            return NativePackToolManager.platformToPackTool.get(platform);
        }
        if (!platformPackToolMap[platform]) {
            throw new Error(`No pack tool for platform ${platform}}`);
        }
        const PackTool = (await Promise.resolve(`${platformPackToolMap[platform]}`).then(s => __importStar(require(s)))).default;
        NativePackToolManager.platformToPackTool.set(platform, PackTool);
        return PackTool;
    }
    async openWithIDE(platform, projectPath, IDEDir) {
        const PackTool = await NativePackToolManager.getPackTool(platform);
        await PackTool.openWithIDE(projectPath, IDEDir);
        return PackTool;
    }
    async create(params) {
        const tool = await this.register(params);
        await tool.create();
        return tool;
    }
    async generate(params) {
        const tool = await this.register(params);
        await tool.generate();
        return tool;
    }
    async make(params) {
        const tool = await this.register(params);
        await tool.make();
        return tool;
    }
    async run(params) {
        const tool = await this.register(params);
        await tool.run();
        return tool;
    }
}
exports.NativePackToolManager = NativePackToolManager;
const nativePackToolMg = new NativePackToolManager();
exports.default = nativePackToolMg;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibWFuYWdlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2J1aWxkZXIvcGxhdGZvcm1zL25hdGl2ZS1jb21tb24vcGFjay10b29sL21hbmFnZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBSUEsTUFBTSxtQkFBbUIsR0FBMkI7SUFDaEQsT0FBTyxFQUFFLHFCQUFxQjtDQUNqQyxDQUFDO0FBRUYsTUFBYSxxQkFBcUI7SUFDdEIsV0FBVyxHQUFnRCxJQUFJLEdBQUcsRUFBRSxDQUFDO0lBQzdFLE1BQU0sQ0FBQyxrQkFBa0IsR0FBdUQsSUFBSSxHQUFHLEVBQUUsQ0FBQztJQUUxRixNQUFNLENBQUMsUUFBUSxDQUFDLFFBQWdDLEVBQUUsSUFBMkI7UUFDekUscUJBQXFCLENBQUMsa0JBQWtCLENBQUMsR0FBRyxDQUFDLFFBQVEsRUFBRSxJQUFJLENBQUMsQ0FBQztJQUNqRSxDQUFDO0lBRU8sS0FBSyxDQUFDLE9BQU8sQ0FBQyxRQUFnQztRQUNsRCxNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsV0FBVyxDQUFDLEdBQUcsQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUMvQyxJQUFJLE9BQU8sRUFBRSxDQUFDO1lBQ1YsT0FBTyxPQUFPLENBQUM7UUFDbkIsQ0FBQztRQUNELE1BQU0sUUFBUSxHQUFHLE1BQU0scUJBQXFCLENBQUMsV0FBVyxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQ25FLE1BQU0sSUFBSSxHQUFHLElBQUssUUFBcUMsRUFBRSxDQUFDO1FBQzFELElBQUksQ0FBQyxXQUFXLENBQUMsR0FBRyxDQUFDLFFBQVEsRUFBRSxJQUFJLENBQUMsQ0FBQztRQUNyQyxPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0lBQ0QsS0FBSyxDQUFDLFFBQVEsQ0FBQyxNQUEwQjtRQUNyQyxNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQ2pELElBQUksQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDLENBQUM7UUFDbEIsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUVELEtBQUssQ0FBQyxPQUFPLENBQUMsUUFBZ0M7UUFDMUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLENBQUM7SUFDdEMsQ0FBQztJQUVELE1BQU0sQ0FBQyxLQUFLLENBQUMsV0FBVyxDQUFDLFFBQWdDO1FBQ3JELElBQUkscUJBQXFCLENBQUMsa0JBQWtCLENBQUMsR0FBRyxDQUFDLFFBQVEsQ0FBQyxFQUFFLENBQUM7WUFDekQsT0FBTyxxQkFBcUIsQ0FBQyxrQkFBa0IsQ0FBQyxHQUFHLENBQUMsUUFBUSxDQUFFLENBQUM7UUFDbkUsQ0FBQztRQUNELElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxRQUFRLENBQUMsRUFBRSxDQUFDO1lBQ2pDLE1BQU0sSUFBSSxLQUFLLENBQUMsNkJBQTZCLFFBQVEsR0FBRyxDQUFDLENBQUM7UUFDOUQsQ0FBQztRQUNELE1BQU0sUUFBUSxHQUFHLENBQUMseUJBQWEsbUJBQW1CLENBQUMsUUFBUSxDQUFDLHVDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUM7UUFDdkUscUJBQXFCLENBQUMsa0JBQWtCLENBQUMsR0FBRyxDQUFDLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQztRQUNqRSxPQUFPLFFBQVEsQ0FBQztJQUNwQixDQUFDO0lBRUQsS0FBSyxDQUFDLFdBQVcsQ0FBQyxRQUFnQyxFQUFFLFdBQW1CLEVBQUUsTUFBZTtRQUNwRixNQUFNLFFBQVEsR0FBRyxNQUFNLHFCQUFxQixDQUFDLFdBQVcsQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUNuRSxNQUFNLFFBQVEsQ0FBQyxXQUFZLENBQUMsV0FBVyxFQUFFLE1BQU0sQ0FBQyxDQUFDO1FBQ2pELE9BQU8sUUFBUSxDQUFDO0lBQ3BCLENBQUM7SUFFRCxLQUFLLENBQUMsTUFBTSxDQUFDLE1BQTBCO1FBQ25DLE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQztRQUN6QyxNQUFNLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztRQUNwQixPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0lBRUQsS0FBSyxDQUFDLFFBQVEsQ0FBQyxNQUEwQjtRQUNyQyxNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLENBQUM7UUFDekMsTUFBTSxJQUFJLENBQUMsUUFBUyxFQUFFLENBQUM7UUFDdkIsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUVELEtBQUssQ0FBQyxJQUFJLENBQUMsTUFBMEI7UUFDakMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQ3pDLE1BQU0sSUFBSSxDQUFDLElBQUssRUFBRSxDQUFDO1FBQ25CLE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFFRCxLQUFLLENBQUMsR0FBRyxDQUFDLE1BQTBCO1FBQ2hDLE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQztRQUN6QyxNQUFNLElBQUksQ0FBQyxHQUFJLEVBQUUsQ0FBQztRQUNsQixPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDOztBQXBFTCxzREFxRUM7QUFFRCxNQUFNLGdCQUFnQixHQUFHLElBQUkscUJBQXFCLEVBQUUsQ0FBQztBQUVyRCxrQkFBZSxnQkFBZ0IsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCBOYXRpdmVQYWNrVG9vbCwgeyBDb2Nvc1BhcmFtcywgSW50ZXJuYWxOYXRpdmVQbGF0Zm9ybSB9IGZyb20gJy4vYmFzZS9kZWZhdWx0JztcblxuZXhwb3J0IHR5cGUgSVN1cHBvcnRQbGF0Zm9ybSA9ICd3aW5kb3dzJztcblxuY29uc3QgcGxhdGZvcm1QYWNrVG9vbE1hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICB3aW5kb3dzOiAnLi9wbGF0Zm9ybXMvd2luZG93cycsXG59O1xuXG5leHBvcnQgY2xhc3MgTmF0aXZlUGFja1Rvb2xNYW5hZ2VyIHtcbiAgICBwcml2YXRlIFBhY2tUb29sTWFwOiBNYXA8SW50ZXJuYWxOYXRpdmVQbGF0Zm9ybSwgTmF0aXZlUGFja1Rvb2w+ID0gbmV3IE1hcCgpO1xuICAgIHN0YXRpYyBwbGF0Zm9ybVRvUGFja1Rvb2w6IE1hcDxJbnRlcm5hbE5hdGl2ZVBsYXRmb3JtLCB0eXBlb2YgTmF0aXZlUGFja1Rvb2w+ID0gbmV3IE1hcCgpO1xuXG4gICAgc3RhdGljIHJlZ2lzdGVyKHBsYXRmb3JtOiBJbnRlcm5hbE5hdGl2ZVBsYXRmb3JtLCB0b29sOiB0eXBlb2YgTmF0aXZlUGFja1Rvb2wpIHtcbiAgICAgICAgTmF0aXZlUGFja1Rvb2xNYW5hZ2VyLnBsYXRmb3JtVG9QYWNrVG9vbC5zZXQocGxhdGZvcm0sIHRvb2wpO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgZ2V0VG9vbChwbGF0Zm9ybTogSW50ZXJuYWxOYXRpdmVQbGF0Zm9ybSk6IFByb21pc2U8TmF0aXZlUGFja1Rvb2w+IHtcbiAgICAgICAgY29uc3QgaGFuZGxlciA9IHRoaXMuUGFja1Rvb2xNYXAuZ2V0KHBsYXRmb3JtKTtcbiAgICAgICAgaWYgKGhhbmRsZXIpIHtcbiAgICAgICAgICAgIHJldHVybiBoYW5kbGVyO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IFBhY2tUb29sID0gYXdhaXQgTmF0aXZlUGFja1Rvb2xNYW5hZ2VyLmdldFBhY2tUb29sKHBsYXRmb3JtKTtcbiAgICAgICAgY29uc3QgdG9vbCA9IG5ldyAoUGFja1Rvb2wgYXMgbmV3ICgpID0+IE5hdGl2ZVBhY2tUb29sKSgpO1xuICAgICAgICB0aGlzLlBhY2tUb29sTWFwLnNldChwbGF0Zm9ybSwgdG9vbCk7XG4gICAgICAgIHJldHVybiB0b29sO1xuICAgIH1cbiAgICBhc3luYyByZWdpc3RlcihwYXJhbXM6Q29jb3NQYXJhbXM8T2JqZWN0Pikge1xuICAgICAgICBjb25zdCB0b29sID0gYXdhaXQgdGhpcy5nZXRUb29sKHBhcmFtcy5wbGF0Zm9ybSk7XG4gICAgICAgIHRvb2wuaW5pdChwYXJhbXMpO1xuICAgICAgICByZXR1cm4gdG9vbDtcbiAgICB9XG5cbiAgICBhc3luYyBkZXN0b3J5KHBsYXRmb3JtOiBJbnRlcm5hbE5hdGl2ZVBsYXRmb3JtKSB7XG4gICAgICAgIHRoaXMuUGFja1Rvb2xNYXAuZGVsZXRlKHBsYXRmb3JtKTtcbiAgICB9XG5cbiAgICBzdGF0aWMgYXN5bmMgZ2V0UGFja1Rvb2wocGxhdGZvcm06IEludGVybmFsTmF0aXZlUGxhdGZvcm0pOiBQcm9taXNlPHR5cGVvZiBOYXRpdmVQYWNrVG9vbD4ge1xuICAgICAgICBpZiAoTmF0aXZlUGFja1Rvb2xNYW5hZ2VyLnBsYXRmb3JtVG9QYWNrVG9vbC5oYXMocGxhdGZvcm0pKSB7XG4gICAgICAgICAgICByZXR1cm4gTmF0aXZlUGFja1Rvb2xNYW5hZ2VyLnBsYXRmb3JtVG9QYWNrVG9vbC5nZXQocGxhdGZvcm0pITtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXBsYXRmb3JtUGFja1Rvb2xNYXBbcGxhdGZvcm1dKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYE5vIHBhY2sgdG9vbCBmb3IgcGxhdGZvcm0gJHtwbGF0Zm9ybX19YCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgUGFja1Rvb2wgPSAoYXdhaXQgaW1wb3J0KHBsYXRmb3JtUGFja1Rvb2xNYXBbcGxhdGZvcm1dKSkuZGVmYXVsdDtcbiAgICAgICAgTmF0aXZlUGFja1Rvb2xNYW5hZ2VyLnBsYXRmb3JtVG9QYWNrVG9vbC5zZXQocGxhdGZvcm0sIFBhY2tUb29sKTtcbiAgICAgICAgcmV0dXJuIFBhY2tUb29sO1xuICAgIH1cblxuICAgIGFzeW5jIG9wZW5XaXRoSURFKHBsYXRmb3JtOiBJbnRlcm5hbE5hdGl2ZVBsYXRmb3JtLCBwcm9qZWN0UGF0aDogc3RyaW5nLCBJREVEaXI/OiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgUGFja1Rvb2wgPSBhd2FpdCBOYXRpdmVQYWNrVG9vbE1hbmFnZXIuZ2V0UGFja1Rvb2wocGxhdGZvcm0pO1xuICAgICAgICBhd2FpdCBQYWNrVG9vbC5vcGVuV2l0aElERSEocHJvamVjdFBhdGgsIElERURpcik7XG4gICAgICAgIHJldHVybiBQYWNrVG9vbDtcbiAgICB9XG5cbiAgICBhc3luYyBjcmVhdGUocGFyYW1zOkNvY29zUGFyYW1zPE9iamVjdD4pOiBQcm9taXNlPE5hdGl2ZVBhY2tUb29sPiB7XG4gICAgICAgIGNvbnN0IHRvb2wgPSBhd2FpdCB0aGlzLnJlZ2lzdGVyKHBhcmFtcyk7XG4gICAgICAgIGF3YWl0IHRvb2wuY3JlYXRlKCk7XG4gICAgICAgIHJldHVybiB0b29sO1xuICAgIH1cblxuICAgIGFzeW5jIGdlbmVyYXRlKHBhcmFtczpDb2Nvc1BhcmFtczxPYmplY3Q+KTogUHJvbWlzZTxOYXRpdmVQYWNrVG9vbD4ge1xuICAgICAgICBjb25zdCB0b29sID0gYXdhaXQgdGhpcy5yZWdpc3RlcihwYXJhbXMpO1xuICAgICAgICBhd2FpdCB0b29sLmdlbmVyYXRlISgpO1xuICAgICAgICByZXR1cm4gdG9vbDtcbiAgICB9XG5cbiAgICBhc3luYyBtYWtlKHBhcmFtczpDb2Nvc1BhcmFtczxPYmplY3Q+KTogUHJvbWlzZTxOYXRpdmVQYWNrVG9vbD4ge1xuICAgICAgICBjb25zdCB0b29sID0gYXdhaXQgdGhpcy5yZWdpc3RlcihwYXJhbXMpO1xuICAgICAgICBhd2FpdCB0b29sLm1ha2UhKCk7XG4gICAgICAgIHJldHVybiB0b29sO1xuICAgIH1cblxuICAgIGFzeW5jIHJ1bihwYXJhbXM6Q29jb3NQYXJhbXM8T2JqZWN0Pik6IFByb21pc2U8TmF0aXZlUGFja1Rvb2w+IHtcbiAgICAgICAgY29uc3QgdG9vbCA9IGF3YWl0IHRoaXMucmVnaXN0ZXIocGFyYW1zKTtcbiAgICAgICAgYXdhaXQgdG9vbC5ydW4hKCk7XG4gICAgICAgIHJldHVybiB0b29sO1xuICAgIH1cbn1cblxuY29uc3QgbmF0aXZlUGFja1Rvb2xNZyA9IG5ldyBOYXRpdmVQYWNrVG9vbE1hbmFnZXIoKTtcblxuZXhwb3J0IGRlZmF1bHQgbmF0aXZlUGFja1Rvb2xNZztcbiJdfQ==