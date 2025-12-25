import { IBundle, BuilderCache, IBuilder, IBuildStageTask, InternalBuildResult } from '../../@types/protected';
import { ITaskOption } from './type';
export declare const throwError = true;
export declare function onBeforeBuild(options: ITaskOption): void;
export declare function onAfterInit(this: IBuilder, options: ITaskOption, result: InternalBuildResult): Promise<void>;
export declare function onAfterBundleInit(options: ITaskOption): Promise<void>;
export declare function onAfterBundleDataTask(options: ITaskOption, bundles: IBundle[], cache: BuilderCache): Promise<void>;
/**
 * !! service 插件依赖了此时序内的 create 行为，需要在 onAfterCompressSettings 之前处理好内置模板拷贝
 * onAfterCompressSettings -> onBeforeCopyBuildTemplate 符合构建模板拷贝时序问题
 * @param this
 * @param options
 * @param result
 */
export declare function onAfterCompressSettings(this: IBuilder, options: ITaskOption, result: InternalBuildResult): Promise<void>;
/**
 * 生成原生工程以及相关链接等
 * @param options
 * @param result
 */
export declare function onAfterBuild(this: IBuilder, options: ITaskOption, result: InternalBuildResult): Promise<void>;
export declare function onBeforeMake(this: IBuildStageTask, root: string, options: ITaskOption): Promise<void>;
/**
 * 编译
 * @param root
 * @param options
 */
export declare function make(this: IBuildStageTask, root: string, options: ITaskOption): Promise<void>;
/**
 * 运行方法
 * @param root
 * @param options
 */
export declare function run(root: string, options: ITaskOption): Promise<void>;
