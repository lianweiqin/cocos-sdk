'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cc_1 = require("cc");
const utils_1 = require("./utils");
const asset_1 = __importDefault(require("./asset"));
const decode_1 = require("./decode");
const encode_1 = require("./encode");
// import * as dumpDecode from './decode';
const { get } = require('lodash');
// dump接口,统一下全局引用
class DumpUtil {
    // 获取节点的某个属性
    dumpProperty(node, path) {
        if (path === '') {
            //return this.dumpNode(node);
        }
        // 通过路径找到对象，然后dump这个对象
        const info = (0, utils_1.parsingPath)(path, node);
        // 获取需要修改的数据
        const data = info.search ? get(node, info.search) : node;
        const attr = cc_1.CCClass.Attr.getClassAttrs(data.constructor);
        const ret = (0, encode_1.encodeObject)(data, attr);
        return ret;
    }
    dumpComponent(comp) {
        if (!comp) {
            return null;
        }
        return (0, encode_1.encodeComponent)(comp);
    }
    /**
     * 恢复一个 dump 数据到 property
     * @param node
     * @param path
     * @param dump
     */
    async restoreProperty(node, path, dump) {
        // 还原整个 component
        if (/^__comps__\.\d+$/.test(path)) {
            if (typeof dump.value === 'object') {
                for (const key in dump.value) {
                    // @ts-ignore
                    await (0, decode_1.decodePatch)(`${path}.${key}`, dump.value[key], node);
                }
            }
        }
        else {
            // 还原单个属性
            return (0, decode_1.decodePatch)(path, dump, node);
        }
    }
    /**
     * 恢复某个属性的默认数据
     * @param node
     * @param path
     */
    resetProperty(node, path) {
        return (0, decode_1.resetProperty)(node, path);
    }
    /**
     * 将一个属性其现存值与定义类型值不匹配，或者为 null 默认值，改为一个可编辑的值
     * @param node
     * @param path
     */
    updatePropertyFromNull(node, path) {
        return (0, decode_1.updatePropertyFromNull)(node, path);
    }
    /**
     * 解析节点的访问路径
     * @param path
     * @returns
     */
    parsingPath(path, data) {
        return (0, utils_1.parsingPath)(path, data);
    }
    /**
     * encodeObject
     */
    encodeObject(object, attributes, owner = null, objectKey) {
        return (0, encode_1.encodeObject)(object, attributes, owner, objectKey);
    }
    /**
     * 获取类型的默认dump数据
     * @param type
     * @returns
     */
    getDefaultValue(type) {
        if (!type) {
            return null;
        }
        let value = asset_1.default.getDefaultValue(type, null);
        if (!value) {
            const ccType = cc_1.js.getClassByName(type);
            value = ccType ? new ccType() : null;
        }
        return value;
    }
}
exports.default = new DumpUtil();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9zY2VuZS1wcm9jZXNzL3NlcnZpY2UvZHVtcC9pbmRleC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxZQUFZLENBQUM7Ozs7O0FBQ2IsMkJBQWtEO0FBQ2xELG1DQUFzQztBQUN0QyxvREFBZ0M7QUFDaEMscUNBQThFO0FBQzlFLHFDQUF5RDtBQUd6RCwwQ0FBMEM7QUFDMUMsTUFBTSxFQUFFLEdBQUcsRUFBRSxHQUFHLE9BQU8sQ0FBQyxRQUFRLENBQUMsQ0FBQztBQUVsQyxpQkFBaUI7QUFDakIsTUFBTSxRQUFRO0lBQ1YsWUFBWTtJQUNaLFlBQVksQ0FBQyxJQUFVLEVBQUUsSUFBWTtRQUNqQyxJQUFJLElBQUksS0FBSyxFQUFFLEVBQUUsQ0FBQztZQUNkLDZCQUE2QjtRQUNqQyxDQUFDO1FBQ0Qsc0JBQXNCO1FBQ3RCLE1BQU0sSUFBSSxHQUFHLElBQUEsbUJBQVcsRUFBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDckMsWUFBWTtRQUNaLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUM7UUFDekQsTUFBTSxJQUFJLEdBQUcsWUFBTyxDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxDQUFDO1FBQzFELE1BQU0sR0FBRyxHQUFHLElBQUEscUJBQVksRUFBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDckMsT0FBTyxHQUFHLENBQUM7SUFDZixDQUFDO0lBS0QsYUFBYSxDQUFDLElBQWtDO1FBQzVDLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUNSLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFDRCxPQUFPLElBQUEsd0JBQWUsRUFBQyxJQUFJLENBQUMsQ0FBQztJQUNqQyxDQUFDO0lBRUQ7Ozs7O09BS0c7SUFDSCxLQUFLLENBQUMsZUFBZSxDQUFDLElBQXNCLEVBQUUsSUFBWSxFQUFFLElBQVM7UUFDakUsaUJBQWlCO1FBQ2pCLElBQUksa0JBQWtCLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDaEMsSUFBSSxPQUFPLElBQUksQ0FBQyxLQUFLLEtBQUssUUFBUSxFQUFFLENBQUM7Z0JBQ2pDLEtBQUssTUFBTSxHQUFHLElBQUksSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO29CQUMzQixhQUFhO29CQUNiLE1BQU0sSUFBQSxvQkFBVyxFQUFDLEdBQUcsSUFBSSxJQUFJLEdBQUcsRUFBRSxFQUFFLElBQUksQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUM7Z0JBQy9ELENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQzthQUFNLENBQUM7WUFDSixTQUFTO1lBQ1QsT0FBTyxJQUFBLG9CQUFXLEVBQUMsSUFBSSxFQUFFLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQztRQUN6QyxDQUFDO0lBQ0wsQ0FBQztJQUVEOzs7O09BSUc7SUFDSCxhQUFhLENBQUMsSUFBc0IsRUFBRSxJQUFZO1FBQzlDLE9BQU8sSUFBQSxzQkFBYSxFQUFDLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQztJQUNyQyxDQUFDO0lBRUQ7Ozs7T0FJRztJQUNILHNCQUFzQixDQUFDLElBQXNCLEVBQUUsSUFBWTtRQUN2RCxPQUFPLElBQUEsK0JBQXNCLEVBQUMsSUFBSSxFQUFFLElBQUksQ0FBQyxDQUFDO0lBQzlDLENBQUM7SUFFRDs7OztPQUlHO0lBQ0gsV0FBVyxDQUFDLElBQVksRUFBRSxJQUFTO1FBQy9CLE9BQU8sSUFBQSxtQkFBVyxFQUFDLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQztJQUNuQyxDQUFDO0lBRUQ7O09BRUc7SUFDSCxZQUFZLENBQUMsTUFBVyxFQUFFLFVBQWUsRUFBRSxRQUFhLElBQUksRUFBRSxTQUFrQjtRQUM1RSxPQUFPLElBQUEscUJBQVksRUFBQyxNQUFNLEVBQUUsVUFBVSxFQUFFLEtBQUssRUFBRSxTQUFTLENBQUMsQ0FBQztJQUM5RCxDQUFDO0lBRUQ7Ozs7T0FJRztJQUNILGVBQWUsQ0FBQyxJQUF3QjtRQUNwQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDUixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBQ0QsSUFBSSxLQUFLLEdBQUcsZUFBUyxDQUFDLGVBQWUsQ0FBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDbEQsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ1QsTUFBTSxNQUFNLEdBQUcsT0FBRSxDQUFDLGNBQWMsQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUN2QyxLQUFLLEdBQUcsTUFBTSxDQUFDLENBQUMsQ0FBQyxJQUFJLE1BQU0sRUFBRSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUM7UUFDekMsQ0FBQztRQUNELE9BQU8sS0FBSyxDQUFDO0lBQ2pCLENBQUM7Q0FFSjtBQUVELGtCQUFlLElBQUksUUFBUSxFQUFFLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5pbXBvcnQgeyBOb2RlLCBDb21wb25lbnQsIGpzLCBDQ0NsYXNzIH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgcGFyc2luZ1BhdGggfSBmcm9tICcuL3V0aWxzJztcbmltcG9ydCBBc3NldFV0aWwgZnJvbSAnLi9hc3NldCc7XG5pbXBvcnQgeyBkZWNvZGVQYXRjaCwgcmVzZXRQcm9wZXJ0eSwgdXBkYXRlUHJvcGVydHlGcm9tTnVsbCB9IGZyb20gJy4vZGVjb2RlJztcbmltcG9ydCB7IGVuY29kZU9iamVjdCwgZW5jb2RlQ29tcG9uZW50IH0gZnJvbSAnLi9lbmNvZGUnO1xuaW1wb3J0IHsgSUNvbXBvbmVudCB9IGZyb20gJy4uLy4uLy4uL2NvbW1vbic7XG5cbi8vIGltcG9ydCAqIGFzIGR1bXBEZWNvZGUgZnJvbSAnLi9kZWNvZGUnO1xuY29uc3QgeyBnZXQgfSA9IHJlcXVpcmUoJ2xvZGFzaCcpO1xuXG4vLyBkdW1w5o6l5Y+jLOe7n+S4gOS4i+WFqOWxgOW8leeUqFxuY2xhc3MgRHVtcFV0aWwge1xuICAgIC8vIOiOt+WPluiKgueCueeahOafkOS4quWxnuaAp1xuICAgIGR1bXBQcm9wZXJ0eShub2RlOiBOb2RlLCBwYXRoOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKHBhdGggPT09ICcnKSB7XG4gICAgICAgICAgICAvL3JldHVybiB0aGlzLmR1bXBOb2RlKG5vZGUpO1xuICAgICAgICB9XG4gICAgICAgIC8vIOmAmui/h+i3r+W+hOaJvuWIsOWvueixoe+8jOeEtuWQjmR1bXDov5nkuKrlr7nosaFcbiAgICAgICAgY29uc3QgaW5mbyA9IHBhcnNpbmdQYXRoKHBhdGgsIG5vZGUpO1xuICAgICAgICAvLyDojrflj5bpnIDopoHkv67mlLnnmoTmlbDmja5cbiAgICAgICAgY29uc3QgZGF0YSA9IGluZm8uc2VhcmNoID8gZ2V0KG5vZGUsIGluZm8uc2VhcmNoKSA6IG5vZGU7XG4gICAgICAgIGNvbnN0IGF0dHIgPSBDQ0NsYXNzLkF0dHIuZ2V0Q2xhc3NBdHRycyhkYXRhLmNvbnN0cnVjdG9yKTtcbiAgICAgICAgY29uc3QgcmV0ID0gZW5jb2RlT2JqZWN0KGRhdGEsIGF0dHIpO1xuICAgICAgICByZXR1cm4gcmV0O1xuICAgIH1cblxuICAgIC8vIOeUn+aIkOS4gOS4qmNvbXBvbmVudOeahGR1bXDmlbDmja5cbiAgICBkdW1wQ29tcG9uZW50KGNvbXA6IENvbXBvbmVudCk6IElDb21wb25lbnQ7XG4gICAgZHVtcENvbXBvbmVudChjb21wOiBudWxsIHwgdW5kZWZpbmVkKTogbnVsbDtcbiAgICBkdW1wQ29tcG9uZW50KGNvbXA6IENvbXBvbmVudCB8IG51bGwgfCB1bmRlZmluZWQpIHtcbiAgICAgICAgaWYgKCFjb21wKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZW5jb2RlQ29tcG9uZW50KGNvbXApO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaBouWkjeS4gOS4qiBkdW1wIOaVsOaNruWIsCBwcm9wZXJ0eVxuICAgICAqIEBwYXJhbSBub2RlXG4gICAgICogQHBhcmFtIHBhdGhcbiAgICAgKiBAcGFyYW0gZHVtcFxuICAgICAqL1xuICAgIGFzeW5jIHJlc3RvcmVQcm9wZXJ0eShub2RlOiBOb2RlIHwgQ29tcG9uZW50LCBwYXRoOiBzdHJpbmcsIGR1bXA6IGFueSkge1xuICAgICAgICAvLyDov5jljp/mlbTkuKogY29tcG9uZW50XG4gICAgICAgIGlmICgvXl9fY29tcHNfX1xcLlxcZCskLy50ZXN0KHBhdGgpKSB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGR1bXAudmFsdWUgPT09ICdvYmplY3QnKSB7XG4gICAgICAgICAgICAgICAgZm9yIChjb25zdCBrZXkgaW4gZHVtcC52YWx1ZSkge1xuICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IGRlY29kZVBhdGNoKGAke3BhdGh9LiR7a2V5fWAsIGR1bXAudmFsdWVba2V5XSwgbm9kZSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgLy8g6L+Y5Y6f5Y2V5Liq5bGe5oCnXG4gICAgICAgICAgICByZXR1cm4gZGVjb2RlUGF0Y2gocGF0aCwgZHVtcCwgbm9kZSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmgaLlpI3mn5DkuKrlsZ7mgKfnmoTpu5jorqTmlbDmja5cbiAgICAgKiBAcGFyYW0gbm9kZVxuICAgICAqIEBwYXJhbSBwYXRoXG4gICAgICovXG4gICAgcmVzZXRQcm9wZXJ0eShub2RlOiBOb2RlIHwgQ29tcG9uZW50LCBwYXRoOiBzdHJpbmcpIHtcbiAgICAgICAgcmV0dXJuIHJlc2V0UHJvcGVydHkobm9kZSwgcGF0aCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5bCG5LiA5Liq5bGe5oCn5YW2546w5a2Y5YC85LiO5a6a5LmJ57G75Z6L5YC85LiN5Yy56YWN77yM5oiW6ICF5Li6IG51bGwg6buY6K6k5YC877yM5pS55Li65LiA5Liq5Y+v57yW6L6R55qE5YC8XG4gICAgICogQHBhcmFtIG5vZGVcbiAgICAgKiBAcGFyYW0gcGF0aFxuICAgICAqL1xuICAgIHVwZGF0ZVByb3BlcnR5RnJvbU51bGwobm9kZTogTm9kZSB8IENvbXBvbmVudCwgcGF0aDogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiB1cGRhdGVQcm9wZXJ0eUZyb21OdWxsKG5vZGUsIHBhdGgpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOino+aekOiKgueCueeahOiuv+mXrui3r+W+hFxuICAgICAqIEBwYXJhbSBwYXRoIFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIHBhcnNpbmdQYXRoKHBhdGg6IHN0cmluZywgZGF0YTogYW55KSB7XG4gICAgICAgIHJldHVybiBwYXJzaW5nUGF0aChwYXRoLCBkYXRhKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBlbmNvZGVPYmplY3RcbiAgICAgKi9cbiAgICBlbmNvZGVPYmplY3Qob2JqZWN0OiBhbnksIGF0dHJpYnV0ZXM6IGFueSwgb3duZXI6IGFueSA9IG51bGwsIG9iamVjdEtleT86IHN0cmluZykge1xuICAgICAgICByZXR1cm4gZW5jb2RlT2JqZWN0KG9iamVjdCwgYXR0cmlidXRlcywgb3duZXIsIG9iamVjdEtleSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W57G75Z6L55qE6buY6K6kZHVtcOaVsOaNrlxuICAgICAqIEBwYXJhbSB0eXBlIFxuICAgICAqIEByZXR1cm5zIFxuICAgICAqL1xuICAgIGdldERlZmF1bHRWYWx1ZSh0eXBlOiBzdHJpbmcgfCB1bmRlZmluZWQpOiBhbnkge1xuICAgICAgICBpZiAoIXR5cGUpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGxldCB2YWx1ZSA9IEFzc2V0VXRpbC5nZXREZWZhdWx0VmFsdWUodHlwZSwgbnVsbCk7XG4gICAgICAgIGlmICghdmFsdWUpIHtcbiAgICAgICAgICAgIGNvbnN0IGNjVHlwZSA9IGpzLmdldENsYXNzQnlOYW1lKHR5cGUpO1xuICAgICAgICAgICAgdmFsdWUgPSBjY1R5cGUgPyBuZXcgY2NUeXBlKCkgOiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB2YWx1ZTtcbiAgICB9XG5cbn1cblxuZXhwb3J0IGRlZmF1bHQgbmV3IER1bXBVdGlsKCk7XG4iXX0=