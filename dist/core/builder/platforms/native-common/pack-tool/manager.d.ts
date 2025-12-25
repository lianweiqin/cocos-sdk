import NativePackTool, { CocosParams, InternalNativePlatform } from './base/default';
export type ISupportPlatform = 'windows';
export declare class NativePackToolManager {
    private PackToolMap;
    static platformToPackTool: Map<InternalNativePlatform, typeof NativePackTool>;
    static register(platform: InternalNativePlatform, tool: typeof NativePackTool): void;
    private getTool;
    register(params: CocosParams<Object>): Promise<NativePackTool>;
    destory(platform: InternalNativePlatform): Promise<void>;
    static getPackTool(platform: InternalNativePlatform): Promise<typeof NativePackTool>;
    openWithIDE(platform: InternalNativePlatform, projectPath: string, IDEDir?: string): Promise<typeof NativePackTool>;
    create(params: CocosParams<Object>): Promise<NativePackTool>;
    generate(params: CocosParams<Object>): Promise<NativePackTool>;
    make(params: CocosParams<Object>): Promise<NativePackTool>;
    run(params: CocosParams<Object>): Promise<NativePackTool>;
}
declare const nativePackToolMg: NativePackToolManager;
export default nativePackToolMg;
