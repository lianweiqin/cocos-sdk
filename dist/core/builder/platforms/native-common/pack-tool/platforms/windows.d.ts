import NativePackTool, { CocosParams } from '../base/default';
export interface IWindowsParam {
    targetPlatform: 'x64';
    vsVersion: string;
}
export default class WindowsPackTool extends NativePackTool {
    params: CocosParams<IWindowsParam>;
    create(): Promise<boolean>;
    generate(): Promise<boolean>;
    make(): Promise<boolean>;
    static openWithIDE(nativePrjDir: string): Promise<boolean>;
    windowsSelectCmakeGeneratorArgs(): Promise<string[]>;
    getCmakeGenerator(): string;
    getExecutableFile(): Promise<string>;
    run(): Promise<boolean>;
}
