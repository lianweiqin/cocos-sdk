"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.componentDump = void 0;
const index_1 = __importDefault(require("../../component/index"));
// valueType直接使用引擎序列化
class ComponentDump {
    encode(object, data, opts) {
        data.value = {
            uuid: object ? object.uuid || '' : '',
        };
    }
    decode(data, info, dump, opts) {
        data[info.key] = index_1.default.query(dump.value.uuid);
    }
}
exports.componentDump = new ComponentDump();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcG9uZW50LWR1bXAuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9zY2VuZS1wcm9jZXNzL3NlcnZpY2UvZHVtcC90eXBlcy9jb21wb25lbnQtZHVtcC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7QUFLQSxrRUFBcUQ7QUFFckQscUJBQXFCO0FBQ3JCLE1BQU0sYUFBYTtJQUNSLE1BQU0sQ0FBQyxNQUFXLEVBQUUsSUFBZSxFQUFFLElBQVU7UUFDbEQsSUFBSSxDQUFDLEtBQUssR0FBRztZQUNULElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDLENBQUMsQ0FBQyxFQUFFO1NBQ3hDLENBQUM7SUFDTixDQUFDO0lBRU0sTUFBTSxDQUFDLElBQVMsRUFBRSxJQUFTLEVBQUUsSUFBUyxFQUFFLElBQVU7UUFDckQsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsR0FBRyxlQUFnQixDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDLElBQUksQ0FBQyxDQUFDO0lBQzdELENBQUM7Q0FDSjtBQUVZLFFBQUEsYUFBYSxHQUFHLElBQUksYUFBYSxFQUFFLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICAgIElQcm9wZXJ0eSxcbn0gZnJvbSAnLi4vLi4vLi4vLi4vQHR5cGVzL3B1YmxpYyc7XG5cbmltcG9ydCB7IER1bXBJbnRlcmZhY2UgfSBmcm9tICcuL2R1bXAtaW50ZXJmYWNlJztcbmltcG9ydCBDb21wb25lbnRNYW5hZ2VyIGZyb20gJy4uLy4uL2NvbXBvbmVudC9pbmRleCc7XG5cbi8vIHZhbHVlVHlwZeebtOaOpeS9v+eUqOW8leaTjuW6j+WIl+WMllxuY2xhc3MgQ29tcG9uZW50RHVtcCBpbXBsZW1lbnRzIER1bXBJbnRlcmZhY2Uge1xuICAgIHB1YmxpYyBlbmNvZGUob2JqZWN0OiBhbnksIGRhdGE6IElQcm9wZXJ0eSwgb3B0cz86IGFueSk6IHZvaWQge1xuICAgICAgICBkYXRhLnZhbHVlID0ge1xuICAgICAgICAgICAgdXVpZDogb2JqZWN0ID8gb2JqZWN0LnV1aWQgfHwgJycgOiAnJyxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZGVjb2RlKGRhdGE6IGFueSwgaW5mbzogYW55LCBkdW1wOiBhbnksIG9wdHM/OiBhbnkpOiB2b2lkIHtcbiAgICAgICAgZGF0YVtpbmZvLmtleV0gPSBDb21wb25lbnRNYW5hZ2VyLnF1ZXJ5KGR1bXAudmFsdWUudXVpZCk7XG4gICAgfVxufVxuXG5leHBvcnQgY29uc3QgY29tcG9uZW50RHVtcCA9IG5ldyBDb21wb25lbnREdW1wKCk7XG4iXX0=