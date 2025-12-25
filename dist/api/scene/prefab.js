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
exports.PrefabApi = void 0;
const decorator_1 = require("../decorator/decorator");
const schema_base_1 = require("../base/schema-base");
const node_schema_1 = require("./node-schema");
const scene_1 = require("../../core/scene");
const prefab_schema_1 = require("./prefab-schema");
class PrefabApi {
    async createPrefabFromNode(options) {
        try {
            const data = await scene_1.Scene.createPrefabFromNode(options);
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
    async applyPrefabChanges(options) {
        try {
            const data = await scene_1.Scene.applyPrefabChanges(options);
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
    async revertToPrefab(options) {
        try {
            const data = await scene_1.Scene.revertToPrefab(options);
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
    async unpackPrefabInstance(options) {
        try {
            const data = await scene_1.Scene.unpackPrefabInstance(options);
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
    async isPrefabInstance(options) {
        try {
            const data = await scene_1.Scene.isPrefabInstance(options);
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
    // @tool('get-prefab-info')
    async getPrefabInfo(options) {
        try {
            const data = await scene_1.Scene.getPrefabInfo(options);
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
}
exports.PrefabApi = PrefabApi;
__decorate([
    (0, decorator_1.tool)('create-prefab-from-node'),
    (0, decorator_1.title)('将节点转换为预制体资源'),
    (0, decorator_1.description)('将指定节点及其子节点转换为预制体资源，并保存到指定路径'),
    (0, decorator_1.result)(node_schema_1.SchemaNode),
    __param(0, (0, decorator_1.param)(prefab_schema_1.SchemaCreatePrefabFromNodeOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PrefabApi.prototype, "createPrefabFromNode", null);
__decorate([
    (0, decorator_1.tool)('apply-prefab-changes'),
    (0, decorator_1.title)('应用预制体修改'),
    (0, decorator_1.description)('将预制体实例的修改应用回预制体资源'),
    (0, decorator_1.result)(prefab_schema_1.SchemaApplyPrefabChangesResult),
    __param(0, (0, decorator_1.param)(prefab_schema_1.SchemaApplyPrefabChangesOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PrefabApi.prototype, "applyPrefabChanges", null);
__decorate([
    (0, decorator_1.tool)('revert-prefab'),
    (0, decorator_1.title)('重置预制体实例'),
    (0, decorator_1.description)('将预制体实例重置到预制体资源的原始状态'),
    (0, decorator_1.result)(prefab_schema_1.SchemaRevertToPrefabResult),
    __param(0, (0, decorator_1.param)(prefab_schema_1.SchemaRevertToPrefabOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PrefabApi.prototype, "revertToPrefab", null);
__decorate([
    (0, decorator_1.tool)('unpack-prefab'),
    (0, decorator_1.title)('解耦预制体实例'),
    (0, decorator_1.description)('将预制体实例解耦，使其成为普通节点，不再与预制体资源关联'),
    (0, decorator_1.result)(node_schema_1.SchemaNode),
    __param(0, (0, decorator_1.param)(prefab_schema_1.SchemaUnpackPrefabInstanceOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PrefabApi.prototype, "unpackPrefabInstance", null);
__decorate([
    (0, decorator_1.tool)('is-prefab-instance'),
    (0, decorator_1.title)('检查是否为预制体实例'),
    (0, decorator_1.description)('检查指定节点是否为预制体实例'),
    (0, decorator_1.result)(prefab_schema_1.SchemaIsPrefabInstanceResult),
    __param(0, (0, decorator_1.param)(prefab_schema_1.SchemaIsPrefabInstanceOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PrefabApi.prototype, "isPrefabInstance", null);
__decorate([
    (0, decorator_1.title)('获取预制体信息'),
    (0, decorator_1.description)('获取指定节点的预制体相关信息'),
    (0, decorator_1.result)(prefab_schema_1.SchemaGetPrefabResult),
    __param(0, (0, decorator_1.param)(prefab_schema_1.SchemaGetPrefabInfoOptions)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PrefabApi.prototype, "getPrefabInfo", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJlZmFiLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vc3JjL2FwaS9zY2VuZS9wcmVmYWIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsc0RBQWlGO0FBQ2pGLHFEQUFzRTtBQUN0RSwrQ0FBa0Q7QUFDbEQsNENBQXlDO0FBQ3pDLG1EQXFCeUI7QUFFekIsTUFBYSxTQUFTO0lBTVosQUFBTixLQUFLLENBQUMsb0JBQW9CLENBQTJDLE9BQXFDO1FBQ3RHLElBQUksQ0FBQztZQUNELE1BQU0sSUFBSSxHQUFHLE1BQU0sYUFBSyxDQUFDLG9CQUFvQixDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQ3ZELE9BQU87Z0JBQ0gsSUFBSSxFQUFFLElBQUk7Z0JBQ1YsSUFBSSxFQUFFLDJCQUFhLENBQUMsT0FBTzthQUM5QixDQUFDO1FBQ04sQ0FBQztRQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDVCxPQUFPLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ2pCLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLDJCQUFhLENBQUMsSUFBSTtnQkFDeEIsTUFBTSxFQUFFLENBQUMsWUFBWSxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUM7YUFDckQsQ0FBQztRQUNOLENBQUM7SUFDTCxDQUFDO0lBTUssQUFBTixLQUFLLENBQUMsa0JBQWtCLENBQXlDLE9BQW1DO1FBQ2hHLElBQUksQ0FBQztZQUNELE1BQU0sSUFBSSxHQUFHLE1BQU0sYUFBSyxDQUFDLGtCQUFrQixDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQ3JELE9BQU87Z0JBQ0gsSUFBSSxFQUFFLElBQUk7Z0JBQ1YsSUFBSSxFQUFFLDJCQUFhLENBQUMsT0FBTzthQUM5QixDQUFDO1FBQ04sQ0FBQztRQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDVCxPQUFPLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ2pCLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLDJCQUFhLENBQUMsSUFBSTtnQkFDeEIsTUFBTSxFQUFFLENBQUMsWUFBWSxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUM7YUFDckQsQ0FBQztRQUNOLENBQUM7SUFDTCxDQUFDO0lBTUssQUFBTixLQUFLLENBQUMsY0FBYyxDQUFxQyxPQUErQjtRQUNwRixJQUFJLENBQUM7WUFDRCxNQUFNLElBQUksR0FBRyxNQUFNLGFBQUssQ0FBQyxjQUFjLENBQUMsT0FBTyxDQUFDLENBQUM7WUFDakQsT0FBTztnQkFDSCxJQUFJLEVBQUUsSUFBSTtnQkFDVixJQUFJLEVBQUUsMkJBQWEsQ0FBQyxPQUFPO2FBQzlCLENBQUM7UUFDTixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULE9BQU8sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDakIsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxJQUFJO2dCQUN4QixNQUFNLEVBQUUsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQzthQUNyRCxDQUFDO1FBQ04sQ0FBQztJQUNMLENBQUM7SUFNSyxBQUFOLEtBQUssQ0FBQyxvQkFBb0IsQ0FBMkMsT0FBcUM7UUFDdEcsSUFBSSxDQUFDO1lBQ0QsTUFBTSxJQUFJLEdBQUcsTUFBTSxhQUFLLENBQUMsb0JBQW9CLENBQUMsT0FBTyxDQUFDLENBQUM7WUFDdkQsT0FBTztnQkFDSCxJQUFJLEVBQUUsSUFBSTtnQkFDVixJQUFJLEVBQUUsMkJBQWEsQ0FBQyxPQUFPO2FBQzlCLENBQUM7UUFDTixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULE9BQU8sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDakIsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxJQUFJO2dCQUN4QixNQUFNLEVBQUUsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQzthQUNyRCxDQUFDO1FBQ04sQ0FBQztJQUNMLENBQUM7SUFNSyxBQUFOLEtBQUssQ0FBQyxnQkFBZ0IsQ0FBdUMsT0FBaUM7UUFDMUYsSUFBSSxDQUFDO1lBQ0QsTUFBTSxJQUFJLEdBQUcsTUFBTSxhQUFLLENBQUMsZ0JBQWdCLENBQUMsT0FBTyxDQUFDLENBQUM7WUFDbkQsT0FBTztnQkFDSCxJQUFJLEVBQUUsSUFBSTtnQkFDVixJQUFJLEVBQUUsMkJBQWEsQ0FBQyxPQUFPO2FBQzlCLENBQUM7UUFDTixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULE9BQU8sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDakIsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxJQUFJO2dCQUN4QixNQUFNLEVBQUUsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQzthQUNyRCxDQUFDO1FBQ04sQ0FBQztJQUNMLENBQUM7SUFFRCwyQkFBMkI7SUFJckIsQUFBTixLQUFLLENBQUMsYUFBYSxDQUFvQyxPQUE2QjtRQUNoRixJQUFJLENBQUM7WUFDRCxNQUFNLElBQUksR0FBRyxNQUFNLGFBQUssQ0FBQyxhQUFhLENBQUMsT0FBTyxDQUFDLENBQUM7WUFDaEQsT0FBTztnQkFDSCxJQUFJLEVBQUUsSUFBSTtnQkFDVixJQUFJLEVBQUUsMkJBQWEsQ0FBQyxPQUFPO2FBQzlCLENBQUM7UUFDTixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUNULE9BQU8sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDakIsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxJQUFJO2dCQUN4QixNQUFNLEVBQUUsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQzthQUNyRCxDQUFDO1FBQ04sQ0FBQztJQUNMLENBQUM7Q0FDSjtBQXpIRCw4QkF5SEM7QUFuSFM7SUFKTCxJQUFBLGdCQUFJLEVBQUMseUJBQXlCLENBQUM7SUFDL0IsSUFBQSxpQkFBSyxFQUFDLGFBQWEsQ0FBQztJQUNwQixJQUFBLHVCQUFXLEVBQUMsNkJBQTZCLENBQUM7SUFDMUMsSUFBQSxrQkFBTSxFQUFDLHdCQUFVLENBQUM7SUFDUyxXQUFBLElBQUEsaUJBQUssRUFBQyxpREFBaUMsQ0FBQyxDQUFBOzs7O3FEQWNuRTtBQU1LO0lBSkwsSUFBQSxnQkFBSSxFQUFDLHNCQUFzQixDQUFDO0lBQzVCLElBQUEsaUJBQUssRUFBQyxTQUFTLENBQUM7SUFDaEIsSUFBQSx1QkFBVyxFQUFDLG1CQUFtQixDQUFDO0lBQ2hDLElBQUEsa0JBQU0sRUFBQyw4Q0FBOEIsQ0FBQztJQUNiLFdBQUEsSUFBQSxpQkFBSyxFQUFDLCtDQUErQixDQUFDLENBQUE7Ozs7bURBYy9EO0FBTUs7SUFKTCxJQUFBLGdCQUFJLEVBQUMsZUFBZSxDQUFDO0lBQ3JCLElBQUEsaUJBQUssRUFBQyxTQUFTLENBQUM7SUFDaEIsSUFBQSx1QkFBVyxFQUFDLHFCQUFxQixDQUFDO0lBQ2xDLElBQUEsa0JBQU0sRUFBQywwQ0FBMEIsQ0FBQztJQUNiLFdBQUEsSUFBQSxpQkFBSyxFQUFDLDJDQUEyQixDQUFDLENBQUE7Ozs7K0NBY3ZEO0FBTUs7SUFKTCxJQUFBLGdCQUFJLEVBQUMsZUFBZSxDQUFDO0lBQ3JCLElBQUEsaUJBQUssRUFBQyxTQUFTLENBQUM7SUFDaEIsSUFBQSx1QkFBVyxFQUFDLDhCQUE4QixDQUFDO0lBQzNDLElBQUEsa0JBQU0sRUFBQyx3QkFBVSxDQUFDO0lBQ1MsV0FBQSxJQUFBLGlCQUFLLEVBQUMsaURBQWlDLENBQUMsQ0FBQTs7OztxREFjbkU7QUFNSztJQUpMLElBQUEsZ0JBQUksRUFBQyxvQkFBb0IsQ0FBQztJQUMxQixJQUFBLGlCQUFLLEVBQUMsWUFBWSxDQUFDO0lBQ25CLElBQUEsdUJBQVcsRUFBQyxnQkFBZ0IsQ0FBQztJQUM3QixJQUFBLGtCQUFNLEVBQUMsNENBQTRCLENBQUM7SUFDYixXQUFBLElBQUEsaUJBQUssRUFBQyw2Q0FBNkIsQ0FBQyxDQUFBOzs7O2lEQWMzRDtBQU1LO0lBSEwsSUFBQSxpQkFBSyxFQUFDLFNBQVMsQ0FBQztJQUNoQixJQUFBLHVCQUFXLEVBQUMsZ0JBQWdCLENBQUM7SUFDN0IsSUFBQSxrQkFBTSxFQUFDLHFDQUFxQixDQUFDO0lBQ1QsV0FBQSxJQUFBLGlCQUFLLEVBQUMsMENBQTBCLENBQUMsQ0FBQTs7Ozs4Q0FjckQiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBkZXNjcmlwdGlvbiwgcGFyYW0sIHJlc3VsdCwgdGl0bGUsIHRvb2wgfSBmcm9tICcuLi9kZWNvcmF0b3IvZGVjb3JhdG9yJztcbmltcG9ydCB7IENPTU1PTl9TVEFUVVMsIENvbW1vblJlc3VsdFR5cGUgfSBmcm9tICcuLi9iYXNlL3NjaGVtYS1iYXNlJztcbmltcG9ydCB7IFNjaGVtYU5vZGUsIFROb2RlIH0gZnJvbSAnLi9ub2RlLXNjaGVtYSc7XG5pbXBvcnQgeyBTY2VuZSB9IGZyb20gJy4uLy4uL2NvcmUvc2NlbmUnO1xuaW1wb3J0IHtcbiAgICBTY2hlbWFBcHBseVByZWZhYkNoYW5nZXNPcHRpb25zLFxuICAgIFNjaGVtYUFwcGx5UHJlZmFiQ2hhbmdlc1Jlc3VsdCxcbiAgICBTY2hlbWFDcmVhdGVQcmVmYWJGcm9tTm9kZU9wdGlvbnMsXG4gICAgU2NoZW1hR2V0UHJlZmFiSW5mb09wdGlvbnMsXG4gICAgU2NoZW1hR2V0UHJlZmFiUmVzdWx0LFxuICAgIFNjaGVtYUlzUHJlZmFiSW5zdGFuY2VPcHRpb25zLFxuICAgIFNjaGVtYUlzUHJlZmFiSW5zdGFuY2VSZXN1bHQsXG4gICAgU2NoZW1hUmV2ZXJ0VG9QcmVmYWJPcHRpb25zLFxuICAgIFNjaGVtYVJldmVydFRvUHJlZmFiUmVzdWx0LFxuICAgIFNjaGVtYVVucGFja1ByZWZhYkluc3RhbmNlT3B0aW9ucyxcbiAgICBUQXBwbHlQcmVmYWJDaGFuZ2VzT3B0aW9ucyxcbiAgICBUQXBwbHlQcmVmYWJDaGFuZ2VzUmVzdWx0LFxuICAgIFRDcmVhdGVQcmVmYWJGcm9tTm9kZU9wdGlvbnMsXG4gICAgVEdldFByZWZhYkluZm9QYXJhbXMsXG4gICAgVEdldFByZWZhYlJlc3VsdCxcbiAgICBUSXNQcmVmYWJJbnN0YW5jZU9wdGlvbnMsXG4gICAgVElzUHJlZmFiSW5zdGFuY2VSZXN1bHQsXG4gICAgVFJldmVydFRvUHJlZmFiT3B0aW9ucyxcbiAgICBUUmV2ZXJ0VG9QcmVmYWJSZXN1bHQsXG4gICAgVFVucGFja1ByZWZhYkluc3RhbmNlT3B0aW9uc1xufSBmcm9tICcuL3ByZWZhYi1zY2hlbWEnO1xuXG5leHBvcnQgY2xhc3MgUHJlZmFiQXBpIHtcblxuICAgIEB0b29sKCdjcmVhdGUtcHJlZmFiLWZyb20tbm9kZScpXG4gICAgQHRpdGxlKCflsIboioLngrnovazmjaLkuLrpooTliLbkvZPotYTmupAnKVxuICAgIEBkZXNjcmlwdGlvbign5bCG5oyH5a6a6IqC54K55Y+K5YW25a2Q6IqC54K56L2s5o2i5Li66aKE5Yi25L2T6LWE5rqQ77yM5bm25L+d5a2Y5Yiw5oyH5a6a6Lev5b6EJylcbiAgICBAcmVzdWx0KFNjaGVtYU5vZGUpXG4gICAgYXN5bmMgY3JlYXRlUHJlZmFiRnJvbU5vZGUoQHBhcmFtKFNjaGVtYUNyZWF0ZVByZWZhYkZyb21Ob2RlT3B0aW9ucykgb3B0aW9uczogVENyZWF0ZVByZWZhYkZyb21Ob2RlT3B0aW9ucyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUTm9kZT4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBTY2VuZS5jcmVhdGVQcmVmYWJGcm9tTm9kZShvcHRpb25zKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGF0YTogZGF0YSxcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBAdG9vbCgnYXBwbHktcHJlZmFiLWNoYW5nZXMnKVxuICAgIEB0aXRsZSgn5bqU55So6aKE5Yi25L2T5L+u5pS5JylcbiAgICBAZGVzY3JpcHRpb24oJ+WwhumihOWItuS9k+WunuS+i+eahOS/ruaUueW6lOeUqOWbnumihOWItuS9k+i1hOa6kCcpXG4gICAgQHJlc3VsdChTY2hlbWFBcHBseVByZWZhYkNoYW5nZXNSZXN1bHQpXG4gICAgYXN5bmMgYXBwbHlQcmVmYWJDaGFuZ2VzKEBwYXJhbShTY2hlbWFBcHBseVByZWZhYkNoYW5nZXNPcHRpb25zKSBvcHRpb25zOiBUQXBwbHlQcmVmYWJDaGFuZ2VzT3B0aW9ucyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUQXBwbHlQcmVmYWJDaGFuZ2VzUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLmFwcGx5UHJlZmFiQ2hhbmdlcyhvcHRpb25zKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGF0YTogZGF0YSxcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBAdG9vbCgncmV2ZXJ0LXByZWZhYicpXG4gICAgQHRpdGxlKCfph43nva7pooTliLbkvZPlrp7kvosnKVxuICAgIEBkZXNjcmlwdGlvbign5bCG6aKE5Yi25L2T5a6e5L6L6YeN572u5Yiw6aKE5Yi25L2T6LWE5rqQ55qE5Y6f5aeL54q25oCBJylcbiAgICBAcmVzdWx0KFNjaGVtYVJldmVydFRvUHJlZmFiUmVzdWx0KVxuICAgIGFzeW5jIHJldmVydFRvUHJlZmFiKEBwYXJhbShTY2hlbWFSZXZlcnRUb1ByZWZhYk9wdGlvbnMpIG9wdGlvbnM6IFRSZXZlcnRUb1ByZWZhYk9wdGlvbnMpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VFJldmVydFRvUHJlZmFiUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLnJldmVydFRvUHJlZmFiKG9wdGlvbnMpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYXRhOiBkYXRhLFxuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZSk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIEB0b29sKCd1bnBhY2stcHJlZmFiJylcbiAgICBAdGl0bGUoJ+ino+iApumihOWItuS9k+WunuS+iycpXG4gICAgQGRlc2NyaXB0aW9uKCflsIbpooTliLbkvZPlrp7kvovop6PogKbvvIzkvb/lhbbmiJDkuLrmma7pgJroioLngrnvvIzkuI3lho3kuI7pooTliLbkvZPotYTmupDlhbPogZQnKVxuICAgIEByZXN1bHQoU2NoZW1hTm9kZSlcbiAgICBhc3luYyB1bnBhY2tQcmVmYWJJbnN0YW5jZShAcGFyYW0oU2NoZW1hVW5wYWNrUHJlZmFiSW5zdGFuY2VPcHRpb25zKSBvcHRpb25zOiBUVW5wYWNrUHJlZmFiSW5zdGFuY2VPcHRpb25zKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFROb2RlPj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLnVucGFja1ByZWZhYkluc3RhbmNlKG9wdGlvbnMpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYXRhOiBkYXRhLFxuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZSk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIEB0b29sKCdpcy1wcmVmYWItaW5zdGFuY2UnKVxuICAgIEB0aXRsZSgn5qOA5p+l5piv5ZCm5Li66aKE5Yi25L2T5a6e5L6LJylcbiAgICBAZGVzY3JpcHRpb24oJ+ajgOafpeaMh+WumuiKgueCueaYr+WQpuS4uumihOWItuS9k+WunuS+iycpXG4gICAgQHJlc3VsdChTY2hlbWFJc1ByZWZhYkluc3RhbmNlUmVzdWx0KVxuICAgIGFzeW5jIGlzUHJlZmFiSW5zdGFuY2UoQHBhcmFtKFNjaGVtYUlzUHJlZmFiSW5zdGFuY2VPcHRpb25zKSBvcHRpb25zOiBUSXNQcmVmYWJJbnN0YW5jZU9wdGlvbnMpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VElzUHJlZmFiSW5zdGFuY2VSZXN1bHQ+PiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBkYXRhID0gYXdhaXQgU2NlbmUuaXNQcmVmYWJJbnN0YW5jZShvcHRpb25zKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGF0YTogZGF0YSxcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLlNVQ0NFU1MsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBjb2RlOiBDT01NT05fU1RBVFVTLkZBSUwsXG4gICAgICAgICAgICAgICAgcmVhc29uOiBlIGluc3RhbmNlb2YgRXJyb3IgPyBlLm1lc3NhZ2UgOiBTdHJpbmcoZSlcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBAdG9vbCgnZ2V0LXByZWZhYi1pbmZvJylcbiAgICBAdGl0bGUoJ+iOt+WPlumihOWItuS9k+S/oeaBrycpXG4gICAgQGRlc2NyaXB0aW9uKCfojrflj5bmjIflrproioLngrnnmoTpooTliLbkvZPnm7jlhbPkv6Hmga8nKVxuICAgIEByZXN1bHQoU2NoZW1hR2V0UHJlZmFiUmVzdWx0KVxuICAgIGFzeW5jIGdldFByZWZhYkluZm8oQHBhcmFtKFNjaGVtYUdldFByZWZhYkluZm9PcHRpb25zKSBvcHRpb25zOiBUR2V0UHJlZmFiSW5mb1BhcmFtcyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxUR2V0UHJlZmFiUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFNjZW5lLmdldFByZWZhYkluZm8ob3B0aW9ucyk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGRhdGE6IGRhdGEsXG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxufSJdfQ==