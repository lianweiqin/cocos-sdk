import { IDisplayOptions } from '../../@types';
import { IInternalBuildPluginConfig, IPlatformBuildPluginConfig } from '../../@types/protected';
export declare const baseNativeCommonOptions: IDisplayOptions;
export declare const commonOptions: IInternalBuildPluginConfig & Pick<IPlatformBuildPluginConfig, 'assetBundleConfig' | 'buildTemplateConfig'>;
