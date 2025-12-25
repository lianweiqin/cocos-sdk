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
exports.FileEditorApi = void 0;
const file_editor_schema_1 = require("./file-editor-schema");
const decorator_js_1 = require("../decorator/decorator.js");
const schema_base_1 = require("../base/schema-base");
const file_edit_1 = require("../../core/filesystem/file-edit");
class FileEditorApi {
    async insertTextAtLine(param) {
        try {
            const result = await (0, file_edit_1.insertTextAtLine)(param.dbURL, param.fileType, param.lineNumber, param.text);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: result,
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async eraseLinesInRange(param) {
        try {
            const result = await (0, file_edit_1.eraseLinesInRange)(param.dbURL, param.fileType, param.startLine, param.endLine);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: result,
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async replaceTextInFile(param) {
        try {
            const result = await (0, file_edit_1.replaceTextInFile)(param.dbURL, param.fileType, param.targetText, param.replacementText, param.regex);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: result,
            };
        }
        catch (e) {
            return {
                code: schema_base_1.COMMON_STATUS.FAIL,
                reason: e instanceof Error ? e.message : String(e)
            };
        }
    }
    async queryFileText(param) {
        try {
            const result = await (0, file_edit_1.queryLinesInFile)(param.dbURL, param.fileType, param.startLine, param.lineCount);
            return {
                code: schema_base_1.COMMON_STATUS.SUCCESS,
                data: result,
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
exports.FileEditorApi = FileEditorApi;
__decorate([
    (0, decorator_js_1.tool)('file-insert-text'),
    (0, decorator_js_1.title)('在文件第n行前插入内容'),
    (0, decorator_js_1.description)('在文件第 n 行前插入内容，返回成功或者失败。行号大于文件总行数时，插入到文件末尾'),
    (0, decorator_js_1.result)(file_editor_schema_1.SchemaFileEditorResult),
    __param(0, (0, decorator_js_1.param)(file_editor_schema_1.SchemaInsertTextAtLineInfo)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FileEditorApi.prototype, "insertTextAtLine", null);
__decorate([
    (0, decorator_js_1.tool)('file-delete-text'),
    (0, decorator_js_1.title)('删除文件第 startLine 到 endLine 之间的内容'),
    (0, decorator_js_1.description)('删除文件第 startLine 到 endLine 之间的内容，返回成功或者失败'),
    (0, decorator_js_1.result)(file_editor_schema_1.SchemaFileEditorResult),
    __param(0, (0, decorator_js_1.param)(file_editor_schema_1.SchemaEraseLinesInRangeInfo)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FileEditorApi.prototype, "eraseLinesInRange", null);
__decorate([
    (0, decorator_js_1.tool)('file-replace-text'),
    (0, decorator_js_1.title)('替换文件中的 目标文本 为 替换文本'),
    (0, decorator_js_1.description)('替换文件中的 目标文本(含正则表达式) 为 替换文本，只替换唯一出现的目标文本（如果有多个视为失败），返回成功或者失败'),
    (0, decorator_js_1.result)(file_editor_schema_1.SchemaFileEditorResult),
    __param(0, (0, decorator_js_1.param)(file_editor_schema_1.SchemaReplaceTextInFileInfo)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FileEditorApi.prototype, "replaceTextInFile", null);
__decorate([
    (0, decorator_js_1.tool)('file-query-text'),
    (0, decorator_js_1.title)('查询文件指定行数的内容'),
    (0, decorator_js_1.description)('查询文件从 startLine 行开始的指定行数内容，返回查询到的内容数组'),
    (0, decorator_js_1.result)(file_editor_schema_1.SchemaFileQueryTextResult),
    __param(0, (0, decorator_js_1.param)(file_editor_schema_1.SchemaQueryFileTextInfo)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FileEditorApi.prototype, "queryFileText", null);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZmlsZS1lZGl0b3IuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvYXBpL3N5c3RlbS9maWxlLWVkaXRvci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFDQSw2REFjOEI7QUFFOUIsNERBQW9GO0FBQ3BGLHFEQUFzRTtBQUN0RSwrREFBMkg7QUFFM0gsTUFBYSxhQUFhO0lBS2hCLEFBQU4sS0FBSyxDQUFDLGdCQUFnQixDQUFvQyxLQUE0QjtRQUNsRixJQUFJLENBQUM7WUFDRCxNQUFNLE1BQU0sR0FBRyxNQUFNLElBQUEsNEJBQWdCLEVBQUMsS0FBSyxDQUFDLEtBQUssRUFBRSxLQUFLLENBQUMsUUFBUSxFQUFFLEtBQUssQ0FBQyxVQUFVLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxDQUFDO1lBQ2pHLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLDJCQUFhLENBQUMsT0FBTztnQkFDM0IsSUFBSSxFQUFFLE1BQU07YUFDZixDQUFDO1FBQ04sQ0FBQztRQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDVCxPQUFPO2dCQUNILElBQUksRUFBRSwyQkFBYSxDQUFDLElBQUk7Z0JBQ3hCLE1BQU0sRUFBRSxDQUFDLFlBQVksS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO2FBQ3JELENBQUM7UUFDTixDQUFDO0lBQ0wsQ0FBQztJQU1LLEFBQU4sS0FBSyxDQUFDLGlCQUFpQixDQUFxQyxLQUE2QjtRQUNyRixJQUFJLENBQUM7WUFDRCxNQUFNLE1BQU0sR0FBRyxNQUFNLElBQUEsNkJBQWlCLEVBQUMsS0FBSyxDQUFDLEtBQUssRUFBRSxLQUFLLENBQUMsUUFBUSxFQUFFLEtBQUssQ0FBQyxTQUFTLEVBQUUsS0FBSyxDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQ3BHLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLDJCQUFhLENBQUMsT0FBTztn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aUJBQWlCLENBQUM7SUFDdkIsSUFBQSxvQkFBSyxFQUFDLGFBQWEsQ0FBQztJQUNwQixJQUFBLDBCQUFXLEVBQUMsdUNBQXVDLENBQUM7SUFDcEQsSUFBQSxxQkFBTSxFQUFDLDhDQUF5QixDQUFDO0lBQ2IsV0FBQSxJQUFBLG9CQUFLLEVBQUMsNENBQXVCLENBQUMsQ0FBQTs7OztrREFhbEQiLCJzb3VyY2VzQ29udGVudCI6WyJcbmltcG9ydCB7XG4gICAgU2NoZW1hSW5zZXJ0VGV4dEF0TGluZUluZm8sXG4gICAgU2NoZW1hRXJhc2VMaW5lc0luUmFuZ2VJbmZvLFxuICAgIFNjaGVtYVJlcGxhY2VUZXh0SW5GaWxlSW5mbyxcbiAgICBTY2hlbWFGaWxlRWRpdG9yUmVzdWx0LFxuXG4gICAgVEluc2VydFRleHRBdExpbmVJbmZvLFxuICAgIFRGaWxlRWRpdG9yUmVzdWx0LFxuICAgIFRFcmFzZUxpbmVzSW5SYW5nZUluZm8sXG4gICAgVFJlcGxhY2VUZXh0SW5GaWxlSW5mbyxcbiAgICBTY2hlbWFRdWVyeUZpbGVUZXh0SW5mbyxcbiAgICBUUXVlcnlGaWxlVGV4dEluZm8sXG4gICAgVEZpbGVRdWVyeVRleHRSZXN1bHQsXG4gICAgU2NoZW1hRmlsZVF1ZXJ5VGV4dFJlc3VsdCxcbn0gZnJvbSAnLi9maWxlLWVkaXRvci1zY2hlbWEnO1xuXG5pbXBvcnQgeyBkZXNjcmlwdGlvbiwgcGFyYW0sIHJlc3VsdCwgdGl0bGUsIHRvb2wgfSBmcm9tICcuLi9kZWNvcmF0b3IvZGVjb3JhdG9yLmpzJztcbmltcG9ydCB7IENPTU1PTl9TVEFUVVMsIENvbW1vblJlc3VsdFR5cGUgfSBmcm9tICcuLi9iYXNlL3NjaGVtYS1iYXNlJztcbmltcG9ydCB7IGluc2VydFRleHRBdExpbmUsIGVyYXNlTGluZXNJblJhbmdlLCByZXBsYWNlVGV4dEluRmlsZSwgcXVlcnlMaW5lc0luRmlsZSB9IGZyb20gJy4uLy4uL2NvcmUvZmlsZXN5c3RlbS9maWxlLWVkaXQnO1xuXG5leHBvcnQgY2xhc3MgRmlsZUVkaXRvckFwaSB7XG4gICAgQHRvb2woJ2ZpbGUtaW5zZXJ0LXRleHQnKVxuICAgIEB0aXRsZSgn5Zyo5paH5Lu256ysbuihjOWJjeaPkuWFpeWGheWuuScpXG4gICAgQGRlc2NyaXB0aW9uKCflnKjmlofku7bnrKwgbiDooYzliY3mj5LlhaXlhoXlrrnvvIzov5Tlm57miJDlip/miJbogIXlpLHotKXjgILooYzlj7flpKfkuo7mlofku7bmgLvooYzmlbDml7bvvIzmj5LlhaXliLDmlofku7bmnKvlsL4nKVxuICAgIEByZXN1bHQoU2NoZW1hRmlsZUVkaXRvclJlc3VsdClcbiAgICBhc3luYyBpbnNlcnRUZXh0QXRMaW5lKEBwYXJhbShTY2hlbWFJbnNlcnRUZXh0QXRMaW5lSW5mbykgcGFyYW06IFRJbnNlcnRUZXh0QXRMaW5lSW5mbyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxURmlsZUVkaXRvclJlc3VsdD4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGluc2VydFRleHRBdExpbmUocGFyYW0uZGJVUkwsIHBhcmFtLmZpbGVUeXBlLCBwYXJhbS5saW5lTnVtYmVyLCBwYXJhbS50ZXh0KTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgICAgIGRhdGE6IHJlc3VsdCxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgQHRvb2woJ2ZpbGUtZGVsZXRlLXRleHQnKVxuICAgIEB0aXRsZSgn5Yig6Zmk5paH5Lu256ysIHN0YXJ0TGluZSDliLAgZW5kTGluZSDkuYvpl7TnmoTlhoXlrrknKVxuICAgIEBkZXNjcmlwdGlvbign5Yig6Zmk5paH5Lu256ysIHN0YXJ0TGluZSDliLAgZW5kTGluZSDkuYvpl7TnmoTlhoXlrrnvvIzov5Tlm57miJDlip/miJbogIXlpLHotKUnKVxuICAgIEByZXN1bHQoU2NoZW1hRmlsZUVkaXRvclJlc3VsdClcbiAgICBhc3luYyBlcmFzZUxpbmVzSW5SYW5nZShAcGFyYW0oU2NoZW1hRXJhc2VMaW5lc0luUmFuZ2VJbmZvKSBwYXJhbTogVEVyYXNlTGluZXNJblJhbmdlSW5mbyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxURmlsZUVkaXRvclJlc3VsdD4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGVyYXNlTGluZXNJblJhbmdlKHBhcmFtLmRiVVJMLCBwYXJhbS5maWxlVHlwZSwgcGFyYW0uc3RhcnRMaW5lLCBwYXJhbS5lbmRMaW5lKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgICAgIGRhdGE6IHJlc3VsdCxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgQHRvb2woJ2ZpbGUtcmVwbGFjZS10ZXh0JylcbiAgICBAdGl0bGUoJ+abv+aNouaWh+S7tuS4reeahCDnm67moIfmlofmnKwg5Li6IOabv+aNouaWh+acrCcpXG4gICAgQGRlc2NyaXB0aW9uKCfmm7/mjaLmlofku7bkuK3nmoQg55uu5qCH5paH5pysKOWQq+ato+WImeihqOi+vuW8jykg5Li6IOabv+aNouaWh+acrO+8jOWPquabv+aNouWUr+S4gOWHuueOsOeahOebruagh+aWh+acrO+8iOWmguaenOacieWkmuS4quinhuS4uuWksei0pe+8ie+8jOi/lOWbnuaIkOWKn+aIluiAheWksei0pScpXG4gICAgQHJlc3VsdChTY2hlbWFGaWxlRWRpdG9yUmVzdWx0KVxuICAgIGFzeW5jIHJlcGxhY2VUZXh0SW5GaWxlKEBwYXJhbShTY2hlbWFSZXBsYWNlVGV4dEluRmlsZUluZm8pIHBhcmFtOiBUUmVwbGFjZVRleHRJbkZpbGVJbmZvKTogUHJvbWlzZTxDb21tb25SZXN1bHRUeXBlPFRGaWxlRWRpdG9yUmVzdWx0Pj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgcmVwbGFjZVRleHRJbkZpbGUocGFyYW0uZGJVUkwsIHBhcmFtLmZpbGVUeXBlLCBwYXJhbS50YXJnZXRUZXh0LCBwYXJhbS5yZXBsYWNlbWVudFRleHQsIHBhcmFtLnJlZ2V4KTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5TVUNDRVNTLFxuICAgICAgICAgICAgICAgIGRhdGE6IHJlc3VsdCxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgY29kZTogQ09NTU9OX1NUQVRVUy5GQUlMLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogZSBpbnN0YW5jZW9mIEVycm9yID8gZS5tZXNzYWdlIDogU3RyaW5nKGUpXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgQHRvb2woJ2ZpbGUtcXVlcnktdGV4dCcpXG4gICAgQHRpdGxlKCfmn6Xor6Lmlofku7bmjIflrprooYzmlbDnmoTlhoXlrrknKVxuICAgIEBkZXNjcmlwdGlvbign5p+l6K+i5paH5Lu25LuOIHN0YXJ0TGluZSDooYzlvIDlp4vnmoTmjIflrprooYzmlbDlhoXlrrnvvIzov5Tlm57mn6Xor6LliLDnmoTlhoXlrrnmlbDnu4QnKVxuICAgIEByZXN1bHQoU2NoZW1hRmlsZVF1ZXJ5VGV4dFJlc3VsdClcbiAgICBhc3luYyBxdWVyeUZpbGVUZXh0KEBwYXJhbShTY2hlbWFRdWVyeUZpbGVUZXh0SW5mbykgcGFyYW06IFRRdWVyeUZpbGVUZXh0SW5mbyk6IFByb21pc2U8Q29tbW9uUmVzdWx0VHlwZTxURmlsZVF1ZXJ5VGV4dFJlc3VsdD4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IHF1ZXJ5TGluZXNJbkZpbGUocGFyYW0uZGJVUkwsIHBhcmFtLmZpbGVUeXBlLCBwYXJhbS5zdGFydExpbmUsIHBhcmFtLmxpbmVDb3VudCk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuU1VDQ0VTUyxcbiAgICAgICAgICAgICAgICBkYXRhOiByZXN1bHQsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGNvZGU6IENPTU1PTl9TVEFUVVMuRkFJTCxcbiAgICAgICAgICAgICAgICByZWFzb246IGUgaW5zdGFuY2VvZiBFcnJvciA/IGUubWVzc2FnZSA6IFN0cmluZyhlKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiJdfQ==