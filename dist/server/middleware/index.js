"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.middlewareService = void 0;
const core_1 = require("./core");
Object.defineProperty(exports, "middlewareService", { enumerable: true, get: function () { return core_1.middlewareService; } });
const scene_middleware_1 = __importDefault(require("../../core/server/scene.middleware"));
const build_middleware_1 = __importDefault(require("../../core/server/build.middleware"));
// TODO 注册中间件，后续可以写成自动，这里的顺序很重要，哪个路由先处理
core_1.middlewareService.register('Build', build_middleware_1.default);
core_1.middlewareService.register('Scene', scene_middleware_1.default);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvc2VydmVyL21pZGRsZXdhcmUvaW5kZXgudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBQUEsaUNBQTJDO0FBUWxDLGtHQVJBLHdCQUFpQixPQVFBO0FBUDFCLDBGQUFpRTtBQUNqRSwwRkFBaUU7QUFFakUsdUNBQXVDO0FBQ3ZDLHdCQUFpQixDQUFDLFFBQVEsQ0FBQyxPQUFPLEVBQUUsMEJBQWUsQ0FBQyxDQUFDO0FBQ3JELHdCQUFpQixDQUFDLFFBQVEsQ0FBQyxPQUFPLEVBQUUsMEJBQWUsQ0FBQyxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgbWlkZGxld2FyZVNlcnZpY2UgfSBmcm9tICcuL2NvcmUnO1xuaW1wb3J0IFNjZW5lTWlkZGxld2FyZSBmcm9tICcuLi8uLi9jb3JlL3NlcnZlci9zY2VuZS5taWRkbGV3YXJlJztcbmltcG9ydCBCdWlsZE1pZGRsZXdhcmUgZnJvbSAnLi4vLi4vY29yZS9zZXJ2ZXIvYnVpbGQubWlkZGxld2FyZSc7XG5cbi8vIFRPRE8g5rOo5YaM5Lit6Ze05Lu277yM5ZCO57ut5Y+v5Lul5YaZ5oiQ6Ieq5Yqo77yM6L+Z6YeM55qE6aG65bqP5b6I6YeN6KaB77yM5ZOq5Liq6Lev55Sx5YWI5aSE55CGXG5taWRkbGV3YXJlU2VydmljZS5yZWdpc3RlcignQnVpbGQnLCBCdWlsZE1pZGRsZXdhcmUpO1xubWlkZGxld2FyZVNlcnZpY2UucmVnaXN0ZXIoJ1NjZW5lJywgU2NlbmVNaWRkbGV3YXJlKTtcblxuZXhwb3J0IHsgbWlkZGxld2FyZVNlcnZpY2UgfTtcbiJdfQ==