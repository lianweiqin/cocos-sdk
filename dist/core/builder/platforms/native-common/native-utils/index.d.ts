import { IBuildTaskOption } from '../../../@types';
/**
 * 清空项目相关的资源和脚本
 * @param projectPath
 */
export declare function clearDest(projectPath: string): Promise<void>;
export declare function getCmakePath(): Promise<string>;
export declare function acceptChineseName(options: IBuildTaskOption): boolean;
export declare function checkName(value: string, options: IBuildTaskOption): boolean;
