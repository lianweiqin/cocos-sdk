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
exports.SystemApi = void 0;
const system_schema_1 = require("./system-schema");
const decorator_js_1 = require("../decorator/decorator.js");
const schema_base_1 = require("../base/schema-base");
const console_1 = require("../../core/base/console");
const file_editor_1 = require("./file-editor");
class SystemApi {
    fileEditor;
    constructor() {
        this.fileEditor = new file_editor_1.FileEditorApi();
    }
    /**
     * 查询 cli 日志信息
     */
    async queryLogs(queryParam) {
        try {
            const logs = console_1.newConsole.queryLogs(queryParam.number, queryParam.logLevel);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: logs,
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
     * 清除 cli 日志信息
     */
    async clearLogs() {
        try {
            console_1.newConsole.clearLogs();
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: true,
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
exports.SystemApi = SystemApi;
__decorate([
    (0, decorator_js_1.tool)('system-query-logs'),
    (0, decorator_js_1.title)('查询 cli 日志'),
    (0, decorator_js_1.description)('返回执行 cli 后产生的日志信息。第一个参数是指返回最后前 n 行的日志信息，loglevel需要查询的日志级别，例如Error，Warning，Info，Debug等'),
    (0, decorator_js_1.result)(system_schema_1.SchemaQueryLogResult),
    __param(0, (0, decorator_js_1.param)(system_schema_1.SchemaQueryLogParamInfo)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SystemApi.prototype, "queryLogs", null);
__decorate([
    (0, decorator_js_1.tool)('system-clear-logs'),
    (0, decorator_js_1.title)('清除 cli 日志'),
    (0, decorator_js_1.description)('清除 cli 日志信息'),
    (0, decorator_js_1.result)(system_schema_1.SchemaClearLogResult),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SystemApi.prototype, "clearLogs", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic3lzdGVtLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vc3JjL2FwaS9zeXN0ZW0vc3lzdGVtLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUNBLG1EQU95QjtBQUV6Qiw0REFBb0Y7QUFDcEYscURBQXNFO0FBQ3RFLHFEQUFxRDtBQUNyRCwrQ0FBOEM7QUFFOUMsTUFBYSxTQUFTO0lBQ1gsVUFBVSxDQUFnQjtJQUVqQztRQUNJLElBQUksQ0FBQyxVQUFVLEdBQUcsSUFBSSwyQkFBYSxFQUFFLENBQUM7SUFDMUMsQ0FBQztJQUVEOztPQUVHO0lBS0csQUFBTixLQUFLLENBQUMsU0FBUyxDQUFpQyxVQUE4QjtRQUMxRSxJQUFJLENBQUM7WUFDRCxNQUFNLElBQUksR0FBRyxvQkFBVSxDQUFDLFNBQVMsQ0FBQyxVQUFVLENBQUMsTUFBTSxFQUFFLFVBQVUsQ0FBQyxRQUFRLENBQUMsQ0FBQztZQUMxRSxPQUFPO2dCQUNILElBQUksRUFBRSwyQkFBYSxDQUFDLE9BQU87Z0JBQzNCLElBQUksRUFBRSxJQUFJO2FBQ2IsQ0FBQztRQUNOLENBQUM7UUFBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ1QsT0FBTztnQkFDSCxJQUFJLEVBQUUsMkJBQWEsQ0FBQyxJQUFJO2dCQUN4QixNQUFNLEVBQUUsQ0FBQyxZQUFZLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQzthQUNyRCxDQUFDO1FBQ04sQ0FBQztJQUNMLENBQUM7SUFFRDs7T0FFRztJQUtHLEFBQU4sS0FBSyxDQUFDLFNBQVM7UUFDWCxJQUFJLENBQUM7WUFDRCxvQkFBVSxDQUFDLFNBQVMsRUFBRSxDQUFDO1lBQ3ZCLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLDJCQUFhLENBQUMsT0FBTztnQkFDM0IsSUFBSSxFQUFFLElBQUk7YUFDYixDQUFDO1FBQ04sQ0FBQztRQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDVCxPQUFPO2dCQUNILElBQUksRUFBRSwyQkFBYSxDQUFDLElBQUk7Z0JBQ3hCLE1BQU0sRUFBRSxDQUFDLFlBQVksS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO2FBQ3JELENBQUM7UUFDTixDQUFDO0lBQ0wsQ0FBQztDQUNKO0FBbERELDhCQWtEQztBQXBDUztJQUpMLElBQUEsbUJBQUksRUFBQyxtQkFBbUIsQ0FBQztJQUN6QixJQUFBLG9CQUFLLEVBQUMsV0FBVyxDQUFDO0lBQ2xCLElBQUEsMEJBQVcsRUFBQyx1RkFBdUYsQ0FBQztJQUNwRyxJQUFBLHFCQUFNLEVBQUMsb0NBQW9CLENBQUM7SUFDWixXQUFBLElBQUEsb0JBQUssRUFBQyx1Q0FBdUIsQ0FBQyxDQUFBOzs7OzBDQWE5QztBQVNLO0lBSkwsSUFBQSxtQkFBSSxFQUFDLG1CQUFtQixDQUFDO0lBQ3pCLElBQUEsb0JBQUssRUFBQyxXQUFXLENBQUM7SUFDbEIsSUFBQSwwQkFBVyxFQUFDLGFBQWEsQ0FBQztJQUMxQixJQUFBLHFCQUFNLEVBQUMsb0NBQW9CLENBQUM7Ozs7MENBYzVCIiwic291cmNlc0NvbnRlbnQiOlsiXG5pbXBvcnQge1xuICAgIFNjaGVtYUNsZWFyTG9nUmVzdWx0LFxuICAgIFNjaGVtYVF1ZXJ5TG9nUGFyYW1JbmZvLFxuICAgIFNjaGVtYVF1ZXJ5TG9nUmVzdWx0LFxuICAgIFRDbGVhckxvZ1Jlc3VsdCxcbiAgICBUUXVlcnlMb2dQYXJhbUluZm8sXG4gICAgVFF1ZXJ5TG9nUmVzdWx0XG59IGZyb20gJy4vc3lzdGVtLXNjaGVtYSc7XG5cbmltcG9ydCB7IGRlc2NyaXB0aW9uLCBwYXJhbSwgcmVzdWx0LCB0aXRsZSwgdG9vbCB9IGZyb20gJy4uL2RlY29yYXRvci9kZWNvcmF0b3IuanMnO1xuaW1wb3J0IHsgQ09NTU9OX1NUQVRVUywgQ29tbW9uUmVzdWx0VHlwZSB9IGZyb20gJy4uL2Jhc2Uvc2NoZW1hLWJhc2UnO1xuaW1wb3J0IHsgbmV3Q29uc29sZSB9IGZyb20gJy4uLy4uL2NvcmUvYmFzZS9jb25zb2xlJztcbmltcG9ydCB7IEZpbGVFZGl0b3JBcGkgfSBmcm9tICcuL2ZpbGUtZWRpdG9yJztcblxuZXhwb3J0IGNsYXNzIFN5c3RlbUFwaSB7XG4gICAgcHVibGljIGZpbGVFZGl0b3I6IEZpbGVFZGl0b3JBcGk7XG4gICAgXG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuZmlsZUVkaXRvciA9IG5ldyBGaWxlRWRpdG9yQXBpKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5p+l6K+iIGNsaSDml6Xlv5fkv6Hmga9cbiAgICAgKi9cbiAgICBAdG9vbCgnc3lzdGVtLXF1ZXJ5LWxvZ3MnKVxuICAgIEB0aXRsZSgn5p+l6K+iIGNsaSDml6Xlv5cnKVxuICAgIEBkZXNjcmlwdGlvbign6L+U5Zue5omn6KGMIGNsaSDlkI7kuqfnlJ/nmoTml6Xlv5fkv6Hmga/jgILnrKzkuIDkuKrlj4LmlbDmmK/mjIfov5Tlm57mnIDlkI7liY0gbiDooYznmoTml6Xlv5fkv6Hmga/vvIxsb2dsZXZlbOmcgOimgeafpeivoueahOaXpeW/l+e6p+WIq++8jOS+i+WmgkVycm9y77yMV2FybmluZ++8jEluZm/vvIxEZWJ1Z+etiScpXG4gICAgQHJlc3VsdChTY2hlbWFRdWVyeUxvZ1Jlc3VsdClcbiAgICBhc3luYyBxdWVyeUxvZ3MoQHBhcmFtKFNjaGVtYVF1ZXJ5TG9nUGFyYW1JbmZvKSBxdWVyeVBhcmFtOiBUUXVlcnlMb2dQYXJhbUluZm8pOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VFF1ZXJ5TG9nUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgbG9ncyA9IG5ld0NvbnNvbGUucXVlcnlMb2dzKHF1ZXJ5UGFyYW0ubnVtYmVyLCBxdWVyeVBhcmFtLmxvZ0xldmVsKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgICAgIGRhdGE6IGxvZ3MsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa4hemZpCBjbGkg5pel5b+X5L+h5oGvXG4gICAgICovXG4gICAgQHRvb2woJ3N5c3RlbS1jbGVhci1sb2dzJylcbiAgICBAdGl0bGUoJ+a4hemZpCBjbGkg5pel5b+XJylcbiAgICBAZGVzY3JpcHRpb24oJ+a4hemZpCBjbGkg5pel5b+X5L+h5oGvJylcbiAgICBAcmVzdWx0KFNjaGVtYUNsZWFyTG9nUmVzdWx0KVxuICAgIGFzeW5jIGNsZWFyTG9ncygpOiBQcm9taXNlPENvbW1vblJlc3VsdFR5cGU8VENsZWFyTG9nUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgbmV3Q29uc29sZS5jbGVhckxvZ3MoKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgICAgIGRhdGE6IHRydWUsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiJdfQ==