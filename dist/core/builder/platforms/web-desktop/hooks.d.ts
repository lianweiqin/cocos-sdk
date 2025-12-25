import { InternalBuildResult, BuilderCache, IBuilder, IBuildStageTask, IInterBuildTaskOption } from '../../@types/protected';
import { IBuildResult } from './type';
export declare const throwError = true;
export declare function onAfterInit(options: IInterBuildTaskOption<'web-desktop'>, result: InternalBuildResult, cache: BuilderCache): void;
export declare function onAfterBundleInit(options: IInterBuildTaskOption<'web-desktop'>): void;
/**
 * 剔除不需要参与构建的资源
 * @param options
 * @param settings
 */
export declare function onBeforeCompressSettings(options: IInterBuildTaskOption<'web-desktop'>, result: InternalBuildResult, cache: BuilderCache): Promise<void>;
export declare function onBeforeCopyBuildTemplate(this: IBuilder, options: IInterBuildTaskOption<'web-desktop'>, result: IBuildResult): Promise<void>;
export declare function onAfterBuild(this: IBuilder, options: IInterBuildTaskOption<'web-desktop'>, result: InternalBuildResult): Promise<void>;
export declare function run(this: IBuildStageTask, root: string): Promise<void>;
