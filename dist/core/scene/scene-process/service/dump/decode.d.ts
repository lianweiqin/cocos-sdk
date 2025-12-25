import { Component, Node } from 'cc';
export declare function decodeMountedRoot(compOrNode: Node | Component, mountedRoot?: string): null | undefined;
/**
 * 解码一个 dump 补丁到指定的 node 上
 * @param path
 * @param dump
 * @param node
 */
export declare function decodePatch(path: string, dump: any, node: any): Promise<any>;
export declare function resetProperty(node: any, path: string): void;
export declare function updatePropertyFromNull(node: any, path: string): void;
declare const _default: {
    decodePatch: typeof decodePatch;
    resetProperty: typeof resetProperty;
    updatePropertyFromNull: typeof updatePropertyFromNull;
    decodeMountedRoot: typeof decodeMountedRoot;
};
export default _default;
