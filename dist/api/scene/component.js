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
exports.ComponentApi = void 0;
const component_schema_1 = require("./component-schema");
const decorator_js_1 = require("../decorator/decorator.js");
const schema_base_1 = require("../base/schema-base");
const scene_1 = require("../../core/scene");
class ComponentApi {
    /**
     * 添加组件
     */
    async addComponent(addComponentInfo) {
        try {
            const component = await scene_1.Scene.addComponent({ nodePath: addComponentInfo.nodePath, component: addComponentInfo.component });
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: component
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    /**
     * 移除组件
     */
    async removeComponent(component) {
        try {
            const result = await scene_1.Scene.removeComponent(component);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: result
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    /**
     * 查询组件
     */
    async queryComponent(component) {
        try {
            const componentInfo = await scene_1.Scene.queryComponent(component);
            if (!componentInfo) {
                throw new Error(`component not fount at path ${component.path}`);
            }
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: componentInfo
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    /**
     * 设置组件属性
     */
    async setProperty(setPropertyOptions) {
        try {
            const result = await scene_1.Scene.setProperty(setPropertyOptions);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: result
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    /**
     * 查询所有组件
     */
    async queryAllComponent() {
        try {
            const components = await scene_1.Scene.queryAllComponent();
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: components,
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
}
exports.ComponentApi = ComponentApi;
__decorate([
    (0, decorator_js_1.tool)('scene-add-component'),
    (0, decorator_js_1.title)('添加组件'),
    (0, decorator_js_1.description)('添加组件到节点中，输入节点名，组件类型，内置组件或自定义组件, 成功返回所有的组件详细信息，可以通过 scene-query-all-component 查询到所有组件的名称'),
    (0, decorator_js_1.result)(component_schema_1.SchemaComponentResult),
    __param(0, (0, decorator_js_1.param)(component_schema_1.SchemaAddComponentInfo)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComponentApi.prototype, "addComponent", null);
__decorate([
    (0, decorator_js_1.tool)('scene-delete-component'),
    (0, decorator_js_1.title)('删除组件'),
    (0, decorator_js_1.description)('删除节点组件，移除成功返回 true， 移除失败返回 false'),
    (0, decorator_js_1.result)(component_schema_1.SchemaBooleanResult),
    __param(0, (0, decorator_js_1.param)(component_schema_1.SchemaRemoveComponent)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComponentApi.prototype, "removeComponent", null);
__decorate([
    (0, decorator_js_1.tool)('scene-query-component'),
    (0, decorator_js_1.title)('查询组件'),
    (0, decorator_js_1.description)('查询组件信息，返回组件的所有属性'),
    (0, decorator_js_1.result)(component_schema_1.SchemaComponentResult),
    __param(0, (0, decorator_js_1.param)(component_schema_1.SchemaQueryComponent)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComponentApi.prototype, "queryComponent", null);
__decorate([
    (0, decorator_js_1.tool)('scene-set-component-property'),
    (0, decorator_js_1.title)('设置组件属性'),
    (0, decorator_js_1.description)('设置组件属性，输入组件path（唯一索引的组件）、属性名称、属性值，修改对应属性的信息，属性的类型可以通过 scene-query-component 查询到'),
    (0, decorator_js_1.result)(component_schema_1.SchemaBooleanResult),
    __param(0, (0, decorator_js_1.param)(component_schema_1.SchemaSetPropertyOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComponentApi.prototype, "setProperty", null);
__decorate([
    (0, decorator_js_1.tool)('scene-query-all-component'),
    (0, decorator_js_1.title)('查询所有组件'),
    (0, decorator_js_1.description)('查询所有组件，可以查询到所有组件的信息的组件名称'),
    (0, decorator_js_1.result)(component_schema_1.SchemaQueryAllComponentResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ComponentApi.prototype, "queryAllComponent", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcG9uZW50LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vc3JjL2FwaS9zY2VuZS9jb21wb25lbnQudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEseURBZTRCO0FBRTVCLDREQUFvRjtBQUNwRixxREFBc0U7QUFDdEUsNENBQThEO0FBRTlELE1BQWEsWUFBWTtJQUVyQjs7T0FFRztJQUtHLEFBQU4sS0FBSyxDQUFDLFlBQVksQ0FBZ0MsZ0JBQW1DO1FBQ2pGLElBQUksQ0FBQztZQUNELE1BQU0sU0FBUyxHQUFHLE1BQU0sYUFBSyxDQUFDLFlBQVksQ0FBQyxFQUFFLFFBQVEsRUFBRSxnQkFBZ0IsQ0FBQyxRQUFRLEVBQUUsU0FBUyxFQUFFLGdCQUFnQixDQUFDLFNBQVMsRUFBRSxDQUFDLENBQUM7WUFDM0gsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxPQUFPO2dCQUMzQixJQUFJLEVBQUUsU0FBUzthQUNsQixDQUFDO1FBQ04sQ0FBQztRQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDVCxPQUFPO2dCQUNILElBQUksRUFBRSwyQkFBYSxDQUFDLElBQUk7Z0JBQ3hCLE1BQU0sRUFBRSxDQUFDLFlBQVksS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO2FBQ3JELENBQUM7UUFDTixDQUFDO0lBQ0wsQ0FBQztJQUVEOztPQUVHO0lBS0csQUFBTixLQUFLLENBQUMsZUFBZSxDQUErQixTQUFrQztRQUNsRixJQUFJLENBQUM7WUFDRCxNQUFNLE1BQU0sR0FBRyxNQUFNLGFBQUssQ0FBQyxlQUFlLENBQUMsU0FBUyxDQUFDLENBQUM7WUFDdEQsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxPQUFPO2dCQUMzQixJQUFJLEVBQUUsTUFBTTthQUNmLENBQUM7UUFDTixDQUFDO1FBQUMsT0FBTyxDQUFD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L0MsSUFBQSxxQkFBTSxFQUFDLHNDQUFtQixDQUFDO0lBQ0wsV0FBQSxJQUFBLG9CQUFLLEVBQUMsd0NBQXFCLENBQUMsQ0FBQTs7OzttREFhbEQ7QUFTSztJQUpMLElBQUEsbUJBQUksRUFBQyx1QkFBdUIsQ0FBQztJQUM3QixJQUFBLG9CQUFLLEVBQUMsTUFBTSxDQUFDO0lBQ2IsSUFBQSwwQkFBVyxFQUFDLGtCQUFrQixDQUFDO0lBQy9CLElBQUEscUJBQU0sRUFBQyx3Q0FBcUIsQ0FBQztJQUNSLFdBQUEsSUFBQSxvQkFBSyxFQUFDLHVDQUFvQixDQUFDLENBQUE7Ozs7a0RBZ0JoRDtBQVNLO0lBSkwsSUFBQSxtQkFBSSxFQUFDLDhCQUE4QixDQUFDO0lBQ3BDLElBQUEsb0JBQUssRUFBQyxRQUFRLENBQUM7SUFDZixJQUFBLDBCQUFXLEVBQUMsaUZBQWlGLENBQUM7SUFDOUYsSUFBQSxxQkFBTSxFQUFDLHNDQUFtQixDQUFDO0lBQ1QsV0FBQSxJQUFBLG9CQUFLLEVBQUMsMkNBQXdCLENBQUMsQ0FBQTs7OzsrQ0FhakQ7QUFTSztJQUpMLElBQUEsbUJBQUksRUFBQywyQkFBMkIsQ0FBQztJQUNqQyxJQUFBLG9CQUFLLEVBQUMsUUFBUSxDQUFDO0lBQ2YsSUFBQSwwQkFBVyxFQUFDLDBCQUEwQixDQUFDO0lBQ3ZDLElBQUEscUJBQU0sRUFBQyxnREFBNkIsQ0FBQzs7OztxREFjckMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICAgIFNjaGVtYUFkZENvbXBvbmVudEluZm8sXG4gICAgU2NoZW1hU2V0UHJvcGVydHlPcHRpb25zLFxuICAgIFNjaGVtYUNvbXBvbmVudFJlc3VsdCxcbiAgICBTY2hlbWFCb29sZWFuUmVzdWx0LFxuICAgIFNjaGVtYVF1ZXJ5QWxsQ29tcG9uZW50UmVzdWx0LFxuICAgIFNjaGVtYVF1ZXJ5Q29tcG9uZW50LFxuICAgIFNjaGVtYVJlbW92ZUNvbXBvbmVudCxcblxuICAgIFRBZGRDb21wb25lbnRJbmZvLFxuICAgIFRTZXRQcm9wZXJ0eU9wdGlvbnMsXG4gICAgVENvbXBvbmVudFJlc3VsdCxcbiAgICBUUXVlcnlBbGxDb21wb25lbnRSZXN1bHQsXG4gICAgVFJlbW92ZUNvbXBvbmVudE9wdGlvbnMsXG4gICAgVFF1ZXJ5Q29tcG9uZW50T3B0aW9ucyxcbn0gZnJvbSAnLi9jb21wb25lbnQtc2NoZW1hJztcblxuaW1wb3J0IHsgZGVzY3JpcHRpb24sIHBhcmFtLCByZXN1bHQsIHRpdGxlLCB0b29sIH0gZnJvbSAnLi4vZGVjb3JhdG9yL2RlY29yYXRvci5qcyc7XG5pbXBvcnQgeyBDT01NT05fU1RBVFVTLCBDb21tb25SZXN1bHRUeXBlIH0gZnJvbSAnLi4vYmFzZS9zY2hlbWEtYmFzZSc7XG5pbXBvcnQgeyBTY2VuZSwgSVNldFByb3BlcnR5T3B0aW9ucyB9IGZyb20gJy4uLy4uL2NvcmUvc2NlbmUnO1xuXG5leHBvcnQgY2xhc3MgQ29tcG9uZW50QXBpIHtcblxuICAgIC8qKlxuICAgICAqIOa3u+WKoOe7hOS7tlxuICAgICAqL1xuICAgIEB0b29sKCdzY2VuZS1hZGQtY29tcG9uZW50JylcbiAgICBAdGl0bGUoJ+a3u+WKoOe7hOS7ticpXG4gICAgQGRlc2NyaXB0aW9uKCfmt7vliqDnu4Tku7bliLDoioLngrnkuK3vvIzovpPlhaXoioLngrnlkI3vvIznu4Tku7bnsbvlnovvvIzlhoXnva7nu4Tku7bmiJboh6rlrprkuYnnu4Tku7YsIOaIkOWKn+i/lOWbnuaJgOacieeahOe7hOS7tuivpue7huS/oeaBr++8jOWPr+S7pemAmui/hyBzY2VuZS1xdWVyeS1hbGwtY29tcG9uZW50IOafpeivouWIsOaJgOaciee7hOS7tueahOWQjeensCcpXG4gICAgQHJlc3VsdChTY2hlbWFDb21wb25lbnRSZXN1bHQpXG4gICAgYXN5bmMgYWRkQ29tcG9uZW50KEBwYXJhbShTY2hlbWFBZGRDb21wb25lbnRJbmZvKSBhZGRDb21wb25lbnRJbmZvOiBUQWRkQ29tcG9uZW50SW5mbyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUQ29tcG9uZW50UmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgY29tcG9uZW50ID0gYXdhaXQgU2NlbmUuYWRkQ29tcG9uZW50KHsgbm9kZVBhdGg6IGFkZENvbXBvbmVudEluZm8ubm9kZVBhdGgsIGNvbXBvbmVudDogYWRkQ29tcG9uZW50SW5mby5jb21wb25lbnQgfSk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgICAgICBkYXRhOiBjb21wb25lbnRcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog56e76Zmk57uE5Lu2XG4gICAgICovXG4gICAgQHRvb2woJ3NjZW5lLWRlbGV0ZS1jb21wb25lbnQnKVxuICAgIEB0aXRsZSgn5Yig6Zmk57uE5Lu2JylcbiAgICBAZGVzY3JpcHRpb24oJ+WIoOmZpOiKgueCuee7hOS7tu+8jOenu+mZpOaIkOWKn+i/lOWbniB0cnVl77yMIOenu+mZpOWksei0pei/lOWbniBmYWxzZScpXG4gICAgQHJlc3VsdChTY2hlbWFCb29sZWFuUmVzdWx0KVxuICAgIGFzeW5jIHJlbW92ZUNvbXBvbmVudChAcGFyYW0oU2NoZW1hUmVtb3ZlQ29tcG9uZW50KSBjb21wb25lbnQ6IFRSZW1vdmVDb21wb25lbnRPcHRpb25zKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPGJvb2xlYW4+PiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBTY2VuZS5yZW1vdmVDb21wb25lbnQoY29tcG9uZW50KTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgICAgIGRhdGE6IHJlc3VsdFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmn6Xor6Lnu4Tku7ZcbiAgICAgKi9cbiAgICBAdG9vbCgnc2NlbmUtcXVlcnktY29tcG9uZW50JylcbiAgICBAdGl0bGUoJ+afpeivoue7hOS7ticpXG4gICAgQGRlc2NyaXB0aW9uKCfmn6Xor6Lnu4Tku7bkv6Hmga/vvIzov5Tlm57nu4Tku7bnmoTmiYDmnInlsZ7mgKcnKVxuICAgIEByZXN1bHQoU2NoZW1hQ29tcG9uZW50UmVzdWx0KVxuICAgIGFzeW5jIHF1ZXJ5Q29tcG9uZW50KEBwYXJhbShTY2hlbWFRdWVyeUNvbXBvbmVudCkgY29tcG9uZW50OiBUUXVlcnlDb21wb25lbnRPcHRpb25zKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRDb21wb25lbnRSZXN1bHQgfCBudWxsPj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgY29tcG9uZW50SW5mbyA9IGF3YWl0IFNjZW5lLnF1ZXJ5Q29tcG9uZW50KGNvbXBvbmVudCk7XG4gICAgICAgICAgICBpZiAoIWNvbXBvbmVudEluZm8pIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYGNvbXBvbmVudCBub3QgZm91bnQgYXQgcGF0aCAke2NvbXBvbmVudC5wYXRofWApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICAgICAgZGF0YTogY29tcG9uZW50SW5mb1xuICAgICAgICAgICAgfTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDorr7nva7nu4Tku7blsZ7mgKdcbiAgICAgKi9cbiAgICBAdG9vbCgnc2NlbmUtc2V0LWNvbXBvbmVudC1wcm9wZXJ0eScpXG4gICAgQHRpdGxlKCforr7nva7nu4Tku7blsZ7mgKcnKVxuICAgIEBkZXNjcmlwdGlvbign6K6+572u57uE5Lu25bGe5oCn77yM6L6T5YWl57uE5Lu2cGF0aO+8iOWUr+S4gOe0ouW8leeahOe7hOS7tu+8ieOAgeWxnuaAp+WQjeensOOAgeWxnuaAp+WAvO+8jOS/ruaUueWvueW6lOWxnuaAp+eahOS/oeaBr++8jOWxnuaAp+eahOexu+Wei+WPr+S7pemAmui/hyBzY2VuZS1xdWVyeS1jb21wb25lbnQg5p+l6K+i5YiwJylcbiAgICBAcmVzdWx0KFNjaGVtYUJvb2xlYW5SZXN1bHQpXG4gICAgYXN5bmMgc2V0UHJvcGVydHkoQHBhcmFtKFNjaGVtYVNldFByb3BlcnR5T3B0aW9ucykgc2V0UHJvcGVydHlPcHRpb25zPzogVFNldFByb3BlcnR5T3B0aW9ucyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxib29sZWFuPj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgU2NlbmUuc2V0UHJvcGVydHkoc2V0UHJvcGVydHlPcHRpb25zIGFzIElTZXRQcm9wZXJ0eU9wdGlvbnMpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICAgICAgZGF0YTogcmVzdWx0XG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOafpeivouaJgOaciee7hOS7tlxuICAgICAqL1xuICAgIEB0b29sKCdzY2VuZS1xdWVyeS1hbGwtY29tcG9uZW50JylcbiAgICBAdGl0bGUoJ+afpeivouaJgOaciee7hOS7ticpXG4gICAgQGRlc2NyaXB0aW9uKCfmn6Xor6LmiYDmnInnu4Tku7bvvIzlj6/ku6Xmn6Xor6LliLDmiYDmnInnu4Tku7bnmoTkv6Hmga/nmoTnu4Tku7blkI3np7AnKVxuICAgIEByZXN1bHQoU2NoZW1hUXVlcnlBbGxDb21wb25lbnRSZXN1bHQpXG4gICAgYXN5bmMgcXVlcnlBbGxDb21wb25lbnQoKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRRdWVyeUFsbENvbXBvbmVudFJlc3VsdD4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGNvbXBvbmVudHMgPSBhd2FpdCBTY2VuZS5xdWVyeUFsbENvbXBvbmVudCgpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICAgICAgZGF0YTogY29tcG9uZW50cyxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxufVxuIl19