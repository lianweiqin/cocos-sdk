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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigurationApi = void 0;
const decorator_1 = require("../decorator/decorator");
const zod_1 = require("zod");
const schema_base_1 = require("../base/schema-base");
// Schema 定义
const SchemaProjectPath = zod_1.z.string().min(1).describe('项目路径');
// TODO 接口定义？
const SchemaMigrateResult = zod_1.z.record(zod_1.z.string(), zod_1.z.any()).describe('迁移结果');
const SchemaReloadResult = zod_1.z.object({
    success: zod_1.z.boolean().describe('重新加载是否成功'),
    message: zod_1.z.string().describe('操作结果消息')
}).describe('重新加载配置结果');
class ConfigurationApi {
    // @tool('configuration-migrate-from-project')
    async migrateFromProject(projectPath) {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: {},
        };
        try {
            const { configurationManager } = await Promise.resolve().then(() => __importStar(require('../../core/configuration/index')));
            const result = await configurationManager.migrateFromProject(projectPath);
            ret.data = result;
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            console.error('配置迁移失败:', e instanceof Error ? e.message : String(e));
            ret.reason = e instanceof Error ? e.message : String(e);
        }
        return ret;
    }
    // @tool('configuration-reload')
    async reload() {
        const code = schema_base_1.COMMON_STATUS.SUCCESS;
        const ret = {
            code: code,
            data: {
                success: false,
                message: ''
            },
        };
        try {
            const { configurationManager } = await Promise.resolve().then(() => __importStar(require('../../core/configuration/index')));
            await configurationManager.reload();
            ret.data = {
                success: true,
                message: '配置重新加载成功'
            };
        }
        catch (e) {
            ret.code = schema_base_1.COMMON_STATUS.FAIL;
            const errorMessage = e instanceof Error ? e.message : String(e);
            console.error('配置重新加载失败:', errorMessage);
            ret.data = {
                success: false,
                message: `配置重新加载失败: ${errorMessage}`
            };
            ret.reason = errorMessage;
        }
        return ret;
    }
}
exports.ConfigurationApi = ConfigurationApi;
__decorate([
    (0, decorator_1.title)('配置迁移'),
    (0, decorator_1.description)('从指定项目路径迁移配置到当前项目'),
    (0, decorator_1.result)(SchemaMigrateResult),
    __param(0, (0, decorator_1.param)(SchemaProjectPath)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ConfigurationApi.prototype, "migrateFromProject", null);
__decorate([
    (0, decorator_1.title)('重新加载配置'),
    (0, decorator_1.description)('从硬盘的配置文件重新加载配置，用于刷新配置状态'),
    (0, decorator_1.result)(SchemaReloadResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ConfigurationApi.prototype, "reload", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uZmlndXJhdGlvbi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9hcGkvY29uZmlndXJhdGlvbi9jb25maWd1cmF0aW9uLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHNEQUEyRTtBQUMzRSw2QkFBd0I7QUFDeEIscURBQXNGO0FBRXRGLFlBQVk7QUFDWixNQUFNLGlCQUFpQixHQUFHLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO0FBRzdELGFBQWE7QUFDYixNQUFNLG1CQUFtQixHQUFHLE9BQUMsQ0FBQyxNQUFNLENBQUMsT0FBQyxDQUFDLE1BQU0sRUFBRSxFQUFFLE9BQUMsQ0FBQyxHQUFHLEVBQUUsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQztBQUczRSxNQUFNLGtCQUFrQixHQUFHLE9BQUMsQ0FBQyxNQUFNLENBQUM7SUFDaEMsT0FBTyxFQUFFLE9BQUMsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxRQUFRLENBQUMsVUFBVSxDQUFDO0lBQ3pDLE9BQU8sRUFBRSxPQUFDLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxDQUFDLFFBQVEsQ0FBQztDQUN6QyxDQUFDLENBQUMsUUFBUSxDQUFDLFVBQVUsQ0FBQyxDQUFDO0FBR3hCLE1BQWEsZ0JBQWdCO0lBRXpCLDhDQUE4QztJQUl4QyxBQUFOLEtBQUssQ0FBQyxrQkFBa0IsQ0FBMkIsV0FBeUI7UUFDeEUsTUFBTSxJQUFJLEdBQW1CLDJCQUFhLENBQUMsT0FBTyxDQUFDO1FBQ25ELE1BQU0sR0FBRyxHQUFxQztZQUMxQyxJQUFJLEVBQUUsSUFBSTtZQUNWLElBQUksRUFBRSxFQUFFO1NBQ1gsQ0FBQztRQUVGLElBQUksQ0FBQztZQUNELE1BQU0sRUFBRSxvQkFBb0IsRUFBRSxHQUFHLHdEQUFhLGdDQUFnQyxHQUFDLENBQUM7WUFDaEYsTUFBTSxNQUFNLEdBQUcsTUFBTSxvQkFBb0IsQ0FBQyxrQkFBa0IsQ0FBQyxXQUFXLENBQUMsQ0FBQztZQUMxRSxHQUFHLENBQUMsSUFBSSxHQUFHLE1BQU0sQ0FBQztRQUN0QixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULEdBQUcsQ0FBQyxJQUFJLEdBQUcsMkJBQWEsQ0FBQyxJQUFJLENBQUM7WUFDOUIsT0FBTyxDQUFDLEtBQUssQ0FBQyxTQUFTLEVBQUUsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDckUsR0FBRyxDQUFDLE1BQU0sR0FBRyxDQUFDLFlBQVksS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLENBQUM7UUFDNUQsQ0FBQztRQUVELE9BQU8sR0FBRyxDQUFDO0lBQ2YsQ0FBQztJQUVELGdDQUFnQztJQUkxQixBQUFOLEtBQUssQ0FBQyxNQUFNO1FBQ1IsTUFBTSxJQUFJLEdBQW1CLDJCQUFhLENBQUMsT0FBTyxDQUFDO1FBQ25ELE1BQU0sR0FBRyxHQUFvQztZQUN6QyxJQUFJLEVBQUUsSUFBSTtZQUNWLElBQUksRUFBRTtnQkFDRixPQUFPLEVBQUUsS0FBSztnQkFDZCxPQUFPLEVBQUUsRUFBRTthQUNkO1NBQ0osQ0FBQztRQUVGLElBQUksQ0FBQztZQUNELE1BQU0sRUFBRSxvQkFBb0IsRUFBRSxHQUFHLHdEQUFhLGdDQUFnQyxHQUFDLENBQUM7WUFDaEYsTUFBTSxvQkFBb0IsQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUNwQyxHQUFHLENBQUMsSUFBSSxHQUFHO2dCQUNQLE9BQU8sRUFBRSxJQUFJO2dCQUNiLE9BQU8sRUFBRSxVQUFVO2FBQ3RCLENBQUM7UUFDTixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULEdBQUcsQ0FBQyxJQUFJLEdBQUcsMkJBQWEsQ0FBQyxJQUFJLENBQUM7WUFDOUIsTUFBTSxZQUFZLEdBQUcsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ2hFLE9BQU8sQ0FBQyxLQUFLLENBQUMsV0FBVyxFQUFFLFlBQVksQ0FBQyxDQUFDO1lBQ3pDLEdBQUcsQ0FBQyxJQUFJLEdBQUc7Z0JBQ1AsT0FBTyxFQUFFLEtBQUs7Z0JBQ2QsT0FBTyxFQUFFLGFBQWEsWUFBWSxFQUFFO2FBQ3ZDLENBQUM7WUFDRixHQUFHLENBQUMsTUFBTSxHQUFHLFlBQVksQ0FBQztRQUM5QixDQUFDO1FBRUQsT0FBTyxHQUFHLENBQUM7SUFDZixDQUFDO0NBQ0o7QUE1REQsNENBNERDO0FBdERTO0lBSEwsSUFBQSxpQkFBSyxFQUFDLE1BQU0sQ0FBQztJQUNiLElBQUEsdUJBQVcsRUFBQyxrQkFBa0IsQ0FBQztJQUMvQixJQUFBLGtCQUFNLEVBQUMsbUJBQW1CLENBQUM7SUFDRixXQUFBLElBQUEsaUJBQUssRUFBQyxpQkFBaUIsQ0FBQyxDQUFBOzs7OzBEQWtCakQ7QUFNSztJQUhMLElBQUEsaUJBQUssRUFBQyxRQUFRLENBQUM7SUFDZixJQUFBLHVCQUFXLEVBQUMseUJBQXlCLENBQUM7SUFDdEMsSUFBQSxrQkFBTSxFQUFDLGtCQUFrQixDQUFDOzs7OzhDQThCMUIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBkZXNjcmlwdGlvbiwgcGFyYW0sIHJlc3VsdCwgdGl0bGUgfSBmcm9tICcuLi9kZWNvcmF0b3IvZGVjb3JhdG9yJztcbmltcG9ydCB7IHogfSBmcm9tICd6b2QnO1xuaW1wb3J0IHsgQ09NTU9OX1NUQVRVUywgQ29tbW9uUmVzdWx0VHlwZSwgSHR0cFN0YXR1c0NvZGUgfSBmcm9tICcuLi9iYXNlL3NjaGVtYS1iYXNlJztcblxuLy8gU2NoZW1hIOWumuS5iVxuY29uc3QgU2NoZW1hUHJvamVjdFBhdGggPSB6LnN0cmluZygpLm1pbigxKS5kZXNjcmliZSgn6aG555uu6Lev5b6EJyk7XG5leHBvcnQgdHlwZSBUUHJvamVjdFBhdGggPSB6LmluZmVyPHR5cGVvZiBTY2hlbWFQcm9qZWN0UGF0aD47XG5cbi8vIFRPRE8g5o6l5Y+j5a6a5LmJ77yfXG5jb25zdCBTY2hlbWFNaWdyYXRlUmVzdWx0ID0gei5yZWNvcmQoei5zdHJpbmcoKSwgei5hbnkoKSkuZGVzY3JpYmUoJ+i/geenu+e7k+aenCcpO1xuZXhwb3J0IHR5cGUgVE1pZ3JhdGVSZXN1bHQgPSB6LmluZmVyPHR5cGVvZiBTY2hlbWFNaWdyYXRlUmVzdWx0PjtcblxuY29uc3QgU2NoZW1hUmVsb2FkUmVzdWx0ID0gei5vYmplY3Qoe1xuICAgIHN1Y2Nlc3M6IHouYm9vbGVhbigpLmRlc2NyaWJlKCfph43mlrDliqDovb3mmK/lkKbmiJDlip8nKSxcbiAgICBtZXNzYWdlOiB6LnN0cmluZygpLmRlc2NyaWJlKCfmk43kvZznu5Pmnpzmtojmga8nKVxufSkuZGVzY3JpYmUoJ+mHjeaWsOWKoOi9vemFjee9rue7k+aenCcpO1xuZXhwb3J0IHR5cGUgVFJlbG9hZFJlc3VsdCA9IHouaW5mZXI8dHlwZW9mIFNjaGVtYVJlbG9hZFJlc3VsdD47XG5cbmV4cG9ydCBjbGFzcyBDb25maWd1cmF0aW9uQXBpIHtcblxuICAgIC8vIEB0b29sKCdjb25maWd1cmF0aW9uLW1pZ3JhdGUtZnJvbS1wcm9qZWN0JylcbiAgICBAdGl0bGUoJ+mFjee9rui/geenuycpXG4gICAgQGRlc2NyaXB0aW9uKCfku47mjIflrprpobnnm67ot6/lvoTov4Hnp7vphY3nva7liLDlvZPliY3pobnnm64nKVxuICAgIEByZXN1bHQoU2NoZW1hTWlncmF0ZVJlc3VsdClcbiAgICBhc3luYyBtaWdyYXRlRnJvbVByb2plY3QoQHBhcmFtKFNjaGVtYVByb2plY3RQYXRoKSBwcm9qZWN0UGF0aDogVFByb2plY3RQYXRoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRNaWdyYXRlUmVzdWx0Pj4ge1xuICAgICAgICBjb25zdCBjb2RlOiBIdHRwU3RhdHVzQ29kZSA9IENPTU1PTl9TVEFUVVMuU1VDQ0VTUztcbiAgICAgICAgY29uc3QgcmV0OiBDb21tb25SZXN1bHRUeXBlPFRNaWdyYXRlUmVzdWx0PiA9IHtcbiAgICAgICAgICAgIGNvZGU6IGNvZGUsXG4gICAgICAgICAgICBkYXRhOiB7fSxcbiAgICAgICAgfTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBjb25maWd1cmF0aW9uTWFuYWdlciB9ID0gYXdhaXQgaW1wb3J0KCcuLi8uLi9jb3JlL2NvbmZpZ3VyYXRpb24vaW5kZXgnKTtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNvbmZpZ3VyYXRpb25NYW5hZ2VyLm1pZ3JhdGVGcm9tUHJvamVjdChwcm9qZWN0UGF0aCk7XG4gICAgICAgICAgICByZXQuZGF0YSA9IHJlc3VsdDtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0LmNvZGUgPSBDT01NT05fU1RBVFVTLkZBSUw7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCfphY3nva7ov4Hnp7vlpLHotKU6JywgZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpKTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8vIEB0b29sKCdjb25maWd1cmF0aW9uLXJlbG9hZCcpXG4gICAgQHRpdGxlKCfph43mlrDliqDovb3phY3nva4nKVxuICAgIEBkZXNjcmlwdGlvbign5LuO56Gs55uY55qE6YWN572u5paH5Lu26YeN5paw5Yqg6L296YWN572u77yM55So5LqO5Yi35paw6YWN572u54q25oCBJylcbiAgICBAcmVzdWx0KFNjaGVtYVJlbG9hZFJlc3VsdClcbiAgICBhc3luYyByZWxvYWQoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRSZWxvYWRSZXN1bHQ+PiB7XG4gICAgICAgIGNvbnN0IGNvZGU6IEh0dHBTdGF0dXNDb2RlID0gQ09NTU9OX1NUQVRVUy5TVUNDRVNTO1xuICAgICAgICBjb25zdCByZXQ6IENvbW1vblJlc3VsdFR5cGU8VFJlbG9hZFJlc3VsdD4gPSB7XG4gICAgICAgICAgICBjb2RlOiBjb2RlLFxuICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICAgICAgICAgIG1lc3NhZ2U6ICcnXG4gICAgICAgICAgICB9LFxuICAgICAgICB9O1xuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGNvbmZpZ3VyYXRpb25NYW5hZ2VyIH0gPSBhd2FpdCBpbXBvcnQoJy4uLy4uL2NvcmUvY29uZmlndXJhdGlvbi9pbmRleCcpO1xuICAgICAgICAgICAgYXdhaXQgY29uZmlndXJhdGlvbk1hbmFnZXIucmVsb2FkKCk7XG4gICAgICAgICAgICByZXQuZGF0YSA9IHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgICAgICAgIG1lc3NhZ2U6ICfphY3nva7ph43mlrDliqDovb3miJDlip8nXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXQuY29kZSA9IENPTU1PTl9TVEFUVVMuRkFJTDtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKTtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ+mFjee9rumHjeaWsOWKoOi9veWksei0pTonLCBlcnJvck1lc3NhZ2UpO1xuICAgICAgICAgICAgcmV0LmRhdGEgPSB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgICAgICAgICAgbWVzc2FnZTogYOmFjee9rumHjeaWsOWKoOi9veWksei0pTogJHtlcnJvck1lc3NhZ2V9YFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIHJldC5yZWFzb24gPSBlcnJvck1lc3NhZ2U7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cbn1cbiJdfQ==