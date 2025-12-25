"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SceneApi = void 0;
const schema_1 = require("./schema");
const schema_identifier_1 = require("../base/schema-identifier");
const decorator_js_1 = require("../decorator/decorator.js");
const schema_base_1 = require("../base/schema-base");
const scene_1 = require("../../core/scene");
const component_1 = require("./component");
const node_1 = require("./node");
const prefab_1 = require("./prefab");
class SceneApi {
    component;
    node;
    prefab;
    constructor() {
        this.component = new component_1.ComponentApi();
        this.node = new node_1.NodeApi();
        this.prefab = new prefab_1.PrefabApi();
    }
    async queryCurrent() {
        try {
            const data = await scene_1.Scene.queryCurrent();
            return {
                data: data,
                code: schema_base_1.COMMON_STATUS.SUCCESS,
            };
        }
        catch (e) {
            console.error(e);
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async open(dbURLOrUUID) {
        try {
            const data = await scene_1.Scene.open({ urlOrUUID: dbURLOrUUID });
            return {
                data: data,
                code: schema_base_1.COMMON_STATUS.SUCCESS,
            };
        }
        catch (e) {
            console.error(e);
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async close() {
        try {
            const data = await scene_1.Scene.close({});
            return {
                data,
                code: schema_base_1.COMMON_STATUS.SUCCESS,
            };
        }
        catch (e) {
            console.error(e);
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async save() {
        try {
            const data = await scene_1.Scene.save({});
            return {
                data,
                code: schema_base_1.COMMON_STATUS.SUCCESS,
            };
        }
        catch (e) {
            console.error(e);
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async createScene(options) {
        try {
            const data = await scene_1.Scene.create({
                type: 'scene',
                baseName: options.baseName,
                targetDirectory: options.dbURL,
                templateType: options.templateType,
            });
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: data,
            };
        }
        catch (e) {
            console.error(e);
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async reloadScene() {
        try {
            const data = await scene_1.Scene.reload({});
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: data,
            };
        }
        catch (e) {
            console.error(e);
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
}
exports.SceneApi = SceneApi;
__decorate([
    (0, decorator_js_1.tool)('scene-query-current'),
    (0, decorator_js_1.title)('获取当前打开的场景/预制体信息'),
    (0, decorator_js_1.description)('获取当前打开场景/预制体信息，如果没有打开，返回 null'),
    (0, decorator_js_1.result)(schema_1.SchemaCurrentResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SceneApi.prototype, "queryCurrent", null);
__decorate([
    (0, decorator_js_1.tool)('scene-open'),
    (0, decorator_js_1.title)('打开场景/预制体'),
    (0, decorator_js_1.description)('打开指定场景/预制体资源。'),
    (0, decorator_js_1.result)(schema_1.SchemaOpenResult),
    __param(0, (0, decorator_js_1.param)(schema_identifier_1.SchemaAssetUrlOrUUID)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SceneApi.prototype, "open", null);
__decorate([
    (0, decorator_js_1.tool)('scene-close'),
    (0, decorator_js_1.title)('关闭场景/预制体'),
    (0, decorator_js_1.description)('关闭当前打开的场景/预制体。'),
    (0, decorator_js_1.result)(schema_1.SchemaCloseResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SceneApi.prototype, "close", null);
__decorate([
    (0, decorator_js_1.tool)('scene-save'),
    (0, decorator_js_1.title)('保存场景/预制体'),
    (0, decorator_js_1.description)('保存当前打开的场景/预制体到资源，包括场景节点结构、组件数据、资源引用等信息。保存后会更新场景的 .meta 文件。'),
    (0, decorator_js_1.result)(schema_1.SchemaSaveResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SceneApi.prototype, "save", null);
__decorate([
    (0, decorator_js_1.tool)('scene-create'),
    (0, decorator_js_1.title)('创建场景'),
    (0, decorator_js_1.description)('在项目中创建新的场景资源'),
    (0, decorator_js_1.result)(schema_1.SchemaCreateResult),
    __param(0, (0, decorator_js_1.param)(schema_1.SchemaCreateOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SceneApi.prototype, "createScene", null);
__decorate([
    (0, decorator_js_1.tool)('scene-reload'),
    (0, decorator_js_1.title)('重新加载场景/预制体'),
    (0, decorator_js_1.description)('重新加载场景/预制体'),
    (0, decorator_js_1.result)(schema_1.SchemaReload),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SceneApi.prototype, "reloadScene", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2NlbmUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvYXBpL3NjZW5lL3NjZW5lLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHFDQWdCa0I7QUFDbEIsaUVBQWlFO0FBQ2pFLDREQUFvRjtBQUNwRixxREFBc0U7QUFDdEUsNENBQTZEO0FBQzdELDJDQUEyQztBQUMzQyxpQ0FBaUM7QUFDakMscUNBQXFDO0FBRXJDLE1BQWEsUUFBUTtJQUNWLFNBQVMsQ0FBZTtJQUN4QixJQUFJLENBQVU7SUFDZCxNQUFNLENBQVk7SUFFekI7UUFDSSxJQUFJLENBQUMsU0FBUyxHQUFHLElBQUksd0JBQVksRUFBRSxDQUFDO1FBQ3BDLElBQUksQ0FBQyxJQUFJLEdBQUcsSUFBSSxjQUFPLEVBQUUsQ0FBQztRQUMxQixJQUFJLENBQUMsTUFBTSxHQUFHLElBQUksa0JBQVMsRUFBRSxDQUFDO0lBQ2xDLENBQUM7SUFNSyxBQUFOLEtBQUssQ0FBQyxZQUFZO1FBQ2QsSUFBSSxDQUFDO1lBQ0QsTUFBTSxJQUFJLEdBQUcsTUFBTSxhQUFLLENBQUMsWUFBWSxFQUFFLENBQUM7WUFDeEMsT0FBTztnQkFDSCxJQUFJLEVBQUUsSUFBc0I7Z0JBQzVCLElBQUksRUFBRSwyQkFBYSxDQUFDLE9BQU87YUFDOUIsQ0FBQztRQUNOLENBQUM7UUFBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ1QsT0FBTyxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUNqQixPQUFPO2dCQUNILElBQUksRUFBRSwyQkFBYSxDQUFDLElBQUk7Z0JBQ3hCLE1BQU0sRUFBRSxDQUFDLFlBQVksS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO2FBQ3JELENBQUM7UUFDTixDQUFDO0lBQ0wsQ0FBQztJQU1LLEFBQU4sS0FBSyxDQUFDLElBQUksQ0FBOEIsV0FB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MEJBQWlCLENBQUM7Ozs7cUNBZXpCO0FBTUs7SUFKTCxJQUFBLG1CQUFJLEVBQUMsWUFBWSxDQUFDO0lBQ2xCLElBQUEsb0JBQUssRUFBQyxVQUFVLENBQUM7SUFDakIsSUFBQSwwQkFBVyxFQUFDLDREQUE0RCxDQUFDO0lBQ3pFLElBQUEscUJBQU0sRUFBQyx5QkFBZ0IsQ0FBQzs7OztvQ0FleEI7QUFNSztJQUpMLElBQUEsbUJBQUksRUFBQyxjQUFjLENBQUM7SUFDcEIsSUFBQSxvQkFBSyxFQUFDLE1BQU0sQ0FBQztJQUNiLElBQUEsMEJBQVcsRUFBQyxjQUFjLENBQUM7SUFDM0IsSUFBQSxxQkFBTSxFQUFDLDJCQUFrQixDQUFDO0lBQ1IsV0FBQSxJQUFBLG9CQUFLLEVBQUMsNEJBQW1CLENBQUMsQ0FBQTs7OzsyQ0FvQjVDO0FBTUs7SUFKTCxJQUFBLG1CQUFJLEVBQUMsY0FBYyxDQUFDO0lBQ3BCLElBQUEsb0JBQUssRUFBQyxZQUFZLENBQUM7SUFDbkIsSUFBQSwwQkFBVyxFQUFDLFlBQVksQ0FBQztJQUN6QixJQUFBLHFCQUFNLEVBQUMscUJBQVksQ0FBQzs7OzsyQ0FlcEIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICAgIFNjaGVtYUNsb3NlUmVzdWx0LFxuICAgIFNjaGVtYUNyZWF0ZU9wdGlvbnMsXG4gICAgU2NoZW1hQ3JlYXRlUmVzdWx0LFxuICAgIFNjaGVtYUN1cnJlbnRSZXN1bHQsXG4gICAgU2NoZW1hT3BlblJlc3VsdCxcbiAgICBTY2hlbWFSZWxvYWQsXG4gICAgU2NoZW1hU2F2ZVJlc3VsdCxcbiAgICBUQXNzZXRVcmxPclVVSUQsXG4gICAgVENsb3NlUmVzdWx0LFxuICAgIFRDcmVhdGVPcHRpb25zLFxuICAgIFRDcmVhdGVSZXN1bHQsXG4gICAgVEN1cnJlbnRSZXN1bHQsXG4gICAgVE9wZW5SZXN1bHQsXG4gICAgVFJlbG9hZCxcbiAgICBUU2F2ZVJlc3VsdCxcbn0gZnJvbSAnLi9zY2hlbWEnO1xuaW1wb3J0IHsgU2NoZW1hQXNzZXRVcmxPclVVSUQgfSBmcm9tICcuLi9iYXNlL3NjaGVtYS1pZGVudGlmaWVyJztcbmltcG9ydCB7IGRlc2NyaXB0aW9uLCBwYXJhbSwgcmVzdWx0LCB0aXRsZSwgdG9vbCB9IGZyb20gJy4uL2RlY29yYXRvci9kZWNvcmF0b3IuanMnO1xuaW1wb3J0IHsgQ09NTU9OX1NUQVRVUywgQ29tbW9uUmVzdWx0VHlwZSB9IGZyb20gJy4uL2Jhc2Uvc2NoZW1hLWJhc2UnO1xuaW1wb3J0IHsgU2NlbmUsIFRTY2VuZVRlbXBsYXRlVHlwZSB9IGZyb20gJy4uLy4uL2NvcmUvc2NlbmUnO1xuaW1wb3J0IHsgQ29tcG9uZW50QXBpIH0gZnJvbSAnLi9jb21wb25lbnQnO1xuaW1wb3J0IHsgTm9kZUFwaSB9IGZyb20gJy4vbm9kZSc7XG5pbXBvcnQgeyBQcmVmYWJBcGkgfSBmcm9tICcuL3ByZWZhYic7XG5cbmV4cG9ydCBjbGFzcyBTY2VuZUFwaSB7XG4gICAgcHVibGljIGNvbXBvbmVudDogQ29tcG9uZW50QXBpO1xuICAgIHB1YmxpYyBub2RlOiBOb2RlQXBpO1xuICAgIHB1YmxpYyBwcmVmYWI6IFByZWZhYkFwaTtcblxuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmNvbXBvbmVudCA9IG5ldyBDb21wb25lbnRBcGkoKTtcbiAgICAgICAgdGhpcy5ub2RlID0gbmV3IE5vZGVBcGkoKTtcbiAgICAgICAgdGhpcy5wcmVmYWIgPSBuZXcgUHJlZmFiQXBpKCk7XG4gICAgfVxuXG4gICAgQHRvb2woJ3NjZW5lLXF1ZXJ5LWN1cnJlbnQnKVxuICAgIEB0aXRsZSgn6I635Y+W5b2T5YmN5omT5byA55qE5Zy65pmvL+mihOWItuS9k+S/oeaBrycpXG4gICAgQGRlc2NyaXB0aW9uKCfojrflj5blvZPliY3miZPlvIDlnLrmma8v6aKE5Yi25L2T5L+h5oGv77yM5aaC5p6c5rKh5pyJ5omT5byA77yM6L+U5ZueIG51bGwnKVxuICAgIEByZXN1bHQoU2NoZW1hQ3VycmVudFJlc3VsdClcbiAgICBhc3luYyBxdWVyeUN1cnJlbnQoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRDdXJyZW50UmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLnF1ZXJ5Q3VycmVudCgpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYXRhOiBkYXRhIGFzIFRDdXJyZW50UmVzdWx0LFxuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHsgXG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBAdG9vbCgnc2NlbmUtb3BlbicpXG4gICAgQHRpdGxlKCfmiZPlvIDlnLrmma8v6aKE5Yi25L2TJylcbiAgICBAZGVzY3JpcHRpb24oJ+aJk+W8gOaMh+WumuWcuuaZry/pooTliLbkvZPotYTmupDjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hT3BlblJlc3VsdClcbiAgICBhc3luYyBvcGVuKEBwYXJhbShTY2hlbWFBc3NldFVybE9yVVVJRCkgZGJVUkxPclVVSUQ6IFRBc3NldFVybE9yVVVJRCk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUT3BlblJlc3VsdD4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBTY2VuZS5vcGVuKHsgdXJsT3JVVUlEOiBkYlVSTE9yVVVJRCB9KTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGF0YTogZGF0YSBhcyBUT3BlblJlc3VsdCxcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBAdG9vbCgnc2NlbmUtY2xvc2UnKVxuICAgIEB0aXRsZSgn5YWz6Zet5Zy65pmvL+mihOWItuS9kycpXG4gICAgQGRlc2NyaXB0aW9uKCflhbPpl63lvZPliY3miZPlvIDnmoTlnLrmma8v6aKE5Yi25L2T44CCJylcbiAgICBAcmVzdWx0KFNjaGVtYUNsb3NlUmVzdWx0KVxuICAgIGFzeW5jIGNsb3NlKCk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUQ2xvc2VSZXN1bHQ+PiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBkYXRhID0gYXdhaXQgU2NlbmUuY2xvc2Uoe30pO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYXRhLFxuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZSk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIEB0b29sKCdzY2VuZS1zYXZlJylcbiAgICBAdGl0bGUoJ+S/neWtmOWcuuaZry/pooTliLbkvZMnKVxuICAgIEBkZXNjcmlwdGlvbign5L+d5a2Y5b2T5YmN5omT5byA55qE5Zy65pmvL+mihOWItuS9k+WIsOi1hOa6kO+8jOWMheaLrOWcuuaZr+iKgueCuee7k+aehOOAgee7hOS7tuaVsOaNruOAgei1hOa6kOW8leeUqOetieS/oeaBr+OAguS/neWtmOWQjuS8muabtOaWsOWcuuaZr+eahCAubWV0YSDmlofku7bjgIInKVxuICAgIEByZXN1bHQoU2NoZW1hU2F2ZVJlc3VsdClcbiAgICBhc3luYyBzYXZlKCk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUU2F2ZVJlc3VsdD4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBTY2VuZS5zYXZlKHt9KTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGF0YSxcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBAdG9vbCgnc2NlbmUtY3JlYXRlJylcbiAgICBAdGl0bGUoJ+WIm+W7uuWcuuaZrycpXG4gICAgQGRlc2NyaXB0aW9uKCflnKjpobnnm67kuK3liJvlu7rmlrDnmoTlnLrmma/otYTmupAnKVxuICAgIEByZXN1bHQoU2NoZW1hQ3JlYXRlUmVzdWx0KVxuICAgIGFzeW5jIGNyZWF0ZVNjZW5lKEBwYXJhbShTY2hlbWFDcmVhdGVPcHRpb25zKSBvcHRpb25zOiBUQ3JlYXRlT3B0aW9ucyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUQ3JlYXRlUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLmNyZWF0ZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogJ3NjZW5lJyxcbiAgICAgICAgICAgICAgICBiYXNlTmFtZTogb3B0aW9ucy5iYXNlTmFtZSxcbiAgICAgICAgICAgICAgICB0YXJnZXREaXJlY3Rvcnk6IG9wdGlvbnMuZGJVUkwsXG4gICAgICAgICAgICAgICAgdGVtcGxhdGVUeXBlOiBvcHRpb25zLnRlbXBsYXRlVHlwZSBhcyBUU2NlbmVUZW1wbGF0ZVR5cGUsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICAgICAgZGF0YTogZGF0YSBhcyBUQ3JlYXRlUmVzdWx0LFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgQHRvb2woJ3NjZW5lLXJlbG9hZCcpXG4gICAgQHRpdGxlKCfph43mlrDliqDovb3lnLrmma8v6aKE5Yi25L2TJylcbiAgICBAZGVzY3JpcHRpb24oJ+mHjeaWsOWKoOi9veWcuuaZry/pooTliLbkvZMnKVxuICAgIEByZXN1bHQoU2NoZW1hUmVsb2FkKVxuICAgIGFzeW5jIHJlbG9hZFNjZW5lKCk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUUmVsb2FkPj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLnJlbG9hZCh7fSk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgICAgICBkYXRhOiBkYXRhIGFzIFRSZWxvYWQsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG59XG4iXX0=