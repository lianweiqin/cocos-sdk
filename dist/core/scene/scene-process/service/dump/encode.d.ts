import { IProperty } from '../../../@types/public';
import { IComponent } from '../../../common';
/**
 * 编码一个 component
 * @param component
 */
export declare function encodeComponent(component: any): IComponent;
/**
 * 编码一个对象
 * @param object 编码对象
 * @param attributes 属性描述
 * @param owner 编码对象所属的对象
 * @param objectKey 输出有效信息，当前数据 key，以便问题排查
 */
export declare function encodeObject(object: any, attributes: any, owner?: any, objectKey?: string): IProperty;
declare const _default: {
    encodeComponent: typeof encodeComponent;
    encodeObject: typeof encodeObject;
};
export default _default;
