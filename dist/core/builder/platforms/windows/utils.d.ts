/**
 * 查询当前设备上安装的 visual studio
 * @returns {name: 用于显示,  value: 用于存储}[]
 */
export declare function queryVisualStudioVersion(): Promise<{
    name: string;
    value: string;
}[]>;
export declare function executableNameOrDefault(projectName: string, executableName?: string): string;
