import { StatsQuery } from '@cocos/ccbuild';
import { IBuildEngineParam, IBuildSeparateEngineOptions, IBuildSeparateEngineResult } from '../../../../@types/protected';
/**
 * 引擎构建
 * @param options
 * @param settings
 */
export declare function buildEngineX(options: IBuildEngineParam, ccEnvConstants: StatsQuery.ConstantManager.CCEnvConstants): Promise<{
    metaFile: string;
}>;
export declare function buildSplitEngine(options: IBuildSeparateEngineOptions): Promise<IBuildSeparateEngineResult>;
export declare function queryEngineImportMap(metaPath: string, enginePath: string, importMapDir: string, baseUrl?: string): Promise<Record<string, string>>;
