import { ConfigurationScope } from '../../configuration';
import { IBuildCommonOptions } from '../@types';
import { IBuilderConfigItem } from '../@types/protected';
import { BuildConfiguration } from '../@types/config-export';
export declare const BuildGlobalInfo: {
    LIBRARY_NAME: string;
    IMPORT_HEADER: string;
    RESOURCES: string;
    SUBPACKAGES_HEADER: string;
    ASSETS_HEADER: string;
    REMOTE_HEADER: string;
    NATIVE_HEADER: string;
    BUNDLE_SCRIPTS_HEADER: string;
    SCRIPT_NAME: string;
    CONFIG_NAME: string;
    BUNDLE_ZIP_NAME: string;
    projectRoot: string;
    buildTemplateDir: string;
    projectTempDir: string;
    projectName: string;
    debugMode: boolean;
    isCommand: boolean;
    buildOptionsFileName: string;
};
export declare function getBuildCommonOptions(): IBuildCommonOptions;
export declare function getDefaultConfig(): BuildConfiguration;
declare class BuilderConfig {
    /**
     * 持有的可双向绑定的配置管理实例
     */
    private _configInstance;
    getProject<T>(path?: string, scope?: ConfigurationScope): Promise<T>;
    setProject(path: string, value: any, scope?: ConfigurationScope): Promise<boolean>;
    constructor();
    _init: boolean;
    init(): Promise<void>;
}
declare const _default: BuilderConfig;
export default _default;
export declare const commonOptionConfigs: Record<string, IBuilderConfigItem>;
