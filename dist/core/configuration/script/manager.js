"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.configurationManager = exports.ConfigurationManager = void 0;
const semver_1 = require("semver");
const path_1 = __importStar(require("path"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const console_1 = require("../../base/console");
const utils = __importStar(require("./utils"));
const interface_1 = require("./interface");
const migration_1 = require("../migration");
const registry_1 = require("./registry");
const events_1 = __importDefault(require("events"));
class ConfigurationManager extends events_1.default {
    static VERSION = '1.0.0';
    static name = 'cocos.config.json';
    static SchemaPathSource = (0, path_1.join)(__dirname, '../../../../dist/cocos.config.schema.json');
    static relativeSchemaPath = `./temp/${path_1.default.basename(ConfigurationManager.SchemaPathSource)}`;
    initialized = false;
    projectPath = '';
    configPath = '';
    projectConfig = {};
    _version = '0.0.0';
    get version() {
        return this._version;
    }
    set version(value) {
        this._version = value;
    }
    configurationMap = new Map();
    onRegistryConfigurationBind = this.onRegistryConfiguration.bind(this);
    onUnRegistryConfigurationBind = this.onUnRegistryConfiguration.bind(this);
    /**
     * 初始化配置管理器
     */
    async initialize(projectPath) {
        if (this.initialized) {
            return;
        }
        registry_1.configurationRegistry.on(interface_1.MessageType.Registry, this.onRegistryConfigurationBind);
        registry_1.configurationRegistry.on(interface_1.MessageType.UnRegistry, this.onUnRegistryConfigurationBind);
        this.projectPath = projectPath;
        this.configPath = path_1.default.join(projectPath, ConfigurationManager.name);
        const schemaPath = path_1.default.join(projectPath, ConfigurationManager.relativeSchemaPath);
        await this.load();
        try {
            await fs_extra_1.default.copy(ConfigurationManager.SchemaPathSource, schemaPath);
            // 迁移不能影响正常的配置初始化流程
            await this.migrate();
        }
        catch (error) {
            console.error(error);
        }
        this.initialized = true;
    }
    /**
     * 从硬盘重新加载项目配置，将会丢弃内存中现有的配置
     */
    async reload() {
        await this.load();
        this.emit(interface_1.MessageType.Reload, this.projectConfig);
    }
    onRegistryConfiguration(instance) {
        if (!this.configurationMap.has(instance.moduleName)) {
            // 从 projectConfig 中获取现有配置并初始化到配置实例中
            const existingConfig = this.projectConfig[instance.moduleName];
            if (existingConfig && typeof existingConfig === 'object') {
                // 将现有配置设置到配置实例的 configs 中
                this.initializeConfigFromProject(instance, existingConfig);
            }
            const bind = async (configInstance) => {
                this.projectConfig[configInstance.moduleName] = configInstance.getAll();
                await this.save();
            };
            instance.on(interface_1.MessageType.Save, bind);
            this.configurationMap.set(instance.moduleName, bind);
        }
    }
    onUnRegistryConfiguration(instances) {
        const bind = this.configurationMap.get(instances.moduleName);
        if (bind) {
            // TODO 是否需要删除
            instances.off(interface_1.MessageType.Save, bind);
            this.configurationMap.delete(instances.moduleName);
        }
    }
    /**
     * 从项目配置中初始化配置实例
     * @param instance 配置实例
     * @param existingConfig 现有的项目配置
     * @private
     */
    initializeConfigFromProject(instance, existingConfig) {
        // 必须是 BaseConfiguration 类型，否则抛出错误
        if (!('configs' in instance) || typeof instance.configs !== 'object') {
            const instanceType = instance.constructor?.name || 'Unknown';
            throw new Error(`配置实例必须是 BaseConfiguration 类型，但收到的是 ${instanceType}`);
        }
        // 直接设置 configs 属性
        instance.configs = utils.deepMerge({}, existingConfig);
    }
    /**
     * 迁移，包含了 3x 迁移，允许外部单独触发
     */
    async migrate() {
        const upgrade = (0, semver_1.gt)(ConfigurationManager.VERSION, this.version);
        if (upgrade) {
            // TODO 新版本迁移
            // 3.x 迁移
            await this.migrateFromProject(this.projectPath);
        }
        else {
            console.debug('[Configuration] 项目配置已是最新版本，无需迁移');
        }
    }
    /**
     * 从指定项目路径迁移配置到当前项目
     * @param projectPath 项目路径
     * @returns 迁移后的项目配置
     */
    async migrateFromProject(projectPath) {
        const list = await migration_1.CocosMigrationManager.migrate(projectPath);
        this.projectConfig = utils.deepMerge(this.projectConfig, list.project);
        await this.save();
        return this.projectConfig;
    }
    /**
     * 解析配置键，提取模块名和实际键名
     * @param key 配置键名，如 'test.x.x'
     * @private
     */
    parseKey(key) {
        if (!utils.isValidConfigKey(key)) {
            throw new Error('配置键名不能为空');
        }
        const parts = key.split('.');
        if (parts.length < 2) {
            throw new Error('配置键名格式错误，必须包含模块名，如 "module.key"');
        }
        const moduleName = parts[0];
        const actualKey = parts.slice(1).join('.');
        if (!actualKey || actualKey.trim() === '') {
            throw new Error('配置键名不能为空');
        }
        return { moduleName, actualKey };
    }
    /**
     * 获取模块配置实例
     * @param moduleName 模块名
     * @private
     */
    getInstance(moduleName) {
        const instance = registry_1.configurationRegistry.getInstance(moduleName);
        if (!instance) {
            throw new Error(`[Configuration] 设置配置错误，${moduleName} 未注册`);
        }
        return instance;
    }
    /**
     * 获取配置值
     * 读取规则：优先读项目配置，如果没有再读默认配置，默认配置也没定义的话，就打印警告日志
     * @param key 配置键名，支持点号分隔的嵌套路径，如 'test.x.x'，第一位作为模块名
     * @param scope 配置作用域，不指定时按优先级查找
     */
    async get(key, scope) {
        try {
            await this.ensureInitialized();
            const { moduleName, actualKey } = this.parseKey(key);
            return await this.getInstance(moduleName).get(actualKey, scope);
        }
        catch (error) {
            throw new Error(`[Configuration] 获取配置失败：${error}`);
        }
    }
    /**
     * 更新配置值
     * @param key 配置键名，支持点号分隔的嵌套路径，如 'test.x.x'，第一位作为模块名
     * @param value 新的配置值
     * @param scope 配置作用域，默认为 'project'
     */
    async set(key, value, scope = 'project') {
        try {
            await this.ensureInitialized();
            const { moduleName, actualKey } = this.parseKey(key);
            await this.getInstance(moduleName).set(actualKey, value, scope);
            this.emit(interface_1.MessageType.Update, key, value, scope);
            return true;
        }
        catch (error) {
            throw new Error(`[Configuration] 更新配置失败：${error}`);
        }
    }
    /**
     * 移除配置值
     * @param key 配置键名，支持点号分隔的嵌套路径，如 'test.x.x'，第一位作为模块名
     * @param scope 配置作用域，默认为 'project'
     */
    async remove(key, scope = 'project') {
        try {
            await this.ensureInitialized();
            const { moduleName, actualKey } = this.parseKey(key);
            this.emit(interface_1.MessageType.Remove, key, scope);
            return await this.getInstance(moduleName).remove(actualKey, scope);
        }
        catch (error) {
            throw new Error(`[Configuration] 移除配置失败：${error}`);
        }
    }
    /**
     * 确保配置管理器已初始化
     */
    async ensureInitialized() {
        if (!this.initialized) {
            throw new Error('[Configuration] 未初始化');
        }
    }
    /**
     * 加载项目配置
     */
    async load() {
        try {
            if (await fs_extra_1.default.pathExists(this.configPath)) {
                this.projectConfig = await fs_extra_1.default.readJSON(this.configPath);
                this.projectConfig.version && (this.version = this.projectConfig.version);
                console_1.newConsole.debug(`[Configuration] 已加载项目配置: ${this.configPath}`, this.projectConfig);
            }
            else {
                console_1.newConsole.debug(`[Configuration] 项目配置文件不存在，将创建新文件: ${this.configPath}`);
                // 创建默认配置文件
                await this.save();
            }
        }
        catch (error) {
            console_1.newConsole.error(`[Configuration] 加载项目配置失败: ${this.configPath} - ${error}`);
        }
    }
    /**
     * 保存项目配置
     */
    async save(force = false) {
        if (!force && !Object.keys(this.projectConfig).length) {
            return;
        }
        try {
            this.version = ConfigurationManager.VERSION;
            // 确保目录存在
            await fs_extra_1.default.ensureDir(path_1.default.dirname(this.configPath));
            this.projectConfig.version = this.version;
            this.projectConfig.$schema = ConfigurationManager.relativeSchemaPath;
            // 保存配置文件
            await fs_extra_1.default.writeJSON(this.configPath, this.projectConfig, { spaces: 4 });
            this.emit(interface_1.MessageType.Save, this.projectConfig);
            console_1.newConsole.debug(`[Configuration] 已保存项目配置: ${this.configPath}`);
        }
        catch (error) {
            console_1.newConsole.error(`[Configuration] 保存项目配置失败: ${this.configPath} - ${error}`);
            throw error;
        }
    }
    reset() {
        this.initialized = false;
        this.projectPath = '';
        this.configPath = '';
        this.projectConfig = {};
        this.version = '0.0.0';
        this.configurationMap.clear();
    }
}
exports.ConfigurationManager = ConfigurationManager;
exports.configurationManager = new ConfigurationManager();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibWFuYWdlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uL3NyYy9jb3JlL2NvbmZpZ3VyYXRpb24vc2NyaXB0L21hbmFnZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsbUNBQTRCO0FBQzVCLDZDQUE0QztBQUM1Qyx3REFBMkI7QUFDM0IsZ0RBQWdEO0FBQ2hELCtDQUFpQztBQUNqQywyQ0FBOEU7QUFDOUUsNENBQXFEO0FBQ3JELHlDQUFtRDtBQUVuRCxvREFBa0M7QUErQmxDLE1BQWEsb0JBQXFCLFNBQVEsZ0JBQVk7SUFFbEQsTUFBTSxDQUFDLE9BQU8sR0FBVyxPQUFPLENBQUM7SUFDakMsTUFBTSxDQUFDLElBQUksR0FBRyxtQkFBbUIsQ0FBQztJQUNsQyxNQUFNLENBQUMsZ0JBQWdCLEdBQUcsSUFBQSxXQUFJLEVBQUMsU0FBUyxFQUFFLDJDQUEyQyxDQUFDLENBQUM7SUFDdkYsTUFBTSxDQUFDLGtCQUFrQixHQUFHLFVBQVUsY0FBSSxDQUFDLFFBQVEsQ0FBQyxvQkFBb0IsQ0FBQyxnQkFBZ0IsQ0FBQyxFQUFFLENBQUM7SUFFckYsV0FBVyxHQUFZLEtBQUssQ0FBQztJQUM3QixXQUFXLEdBQVcsRUFBRSxDQUFDO0lBQ3pCLFVBQVUsR0FBVyxFQUFFLENBQUM7SUFDeEIsYUFBYSxHQUFtQixFQUFFLENBQUM7SUFFbkMsUUFBUSxHQUFXLE9BQU8sQ0FBQztJQUNuQyxJQUFJLE9BQU87UUFDUCxPQUFPLElBQUksQ0FBQyxRQUFRLENBQUM7SUFDekIsQ0FBQztJQUNELElBQUksT0FBTyxDQUFDLEtBQWE7UUFDckIsSUFBSSxDQUFDLFFBQVEsR0FBRyxLQUFLLENBQUM7SUFDMUIsQ0FBQztJQUVPLGdCQUFnQixHQUEwQyxJQUFJLEdBQUcsRUFBRSxDQUFDO0lBQ3BFLDJCQUEyQixHQUFHLElBQUksQ0FBQyx1QkFBdUIsQ0FBQyxJQUFJLENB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LE1BQU0sRUFBRSxDQUFDLEVBQUUsQ0FBQyxDQUFDO1lBQ3hFLElBQUksQ0FBQyxJQUFJLENBQUMsdUJBQVcsQ0FBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLGFBQWEsQ0FBQyxDQUFDO1lBQ2hELG9CQUFVLENBQUMsS0FBSyxDQUFDLDRCQUE0QixJQUFJLENBQUMsVUFBVSxFQUFFLENBQUMsQ0FBQztRQUNwRSxDQUFDO1FBQUMsT0FBTyxLQUFLLEVBQUUsQ0FBQztZQUNiLG9CQUFVLENBQUMsS0FBSyxDQUFDLDZCQUE2QixJQUFJLENBQUMsVUFBVSxNQUFNLEtBQUssRUFBRSxDQUFDLENBQUM7WUFDNUUsTUFBTSxLQUFLLENBQUM7UUFDaEIsQ0FBQztJQUNMLENBQUM7SUFFRCxLQUFLO1FBQ0QsSUFBSSxDQUFDLFdBQVcsR0FBRyxLQUFLLENBQUM7UUFDekIsSUFBSSxDQUFDLFdBQVcsR0FBRyxFQUFFLENBQUM7UUFDdEIsSUFBSSxDQUFDLFVBQVUsR0FBRyxFQUFFLENBQUM7UUFDckIsSUFBSSxDQUFDLGFBQWEsR0FBRyxFQUFFLENBQUM7UUFDeEIsSUFBSSxDQUFDLE9BQU8sR0FBRyxPQUFPLENBQUM7UUFDdkIsSUFBSSxDQUFDLGdCQUFnQixDQUFDLEtBQUssRUFBRSxDQUFDO0lBQ2xDLENBQUM7O0FBaFJMLG9EQWlSQztBQUVZLFFBQUEsb0JBQW9CLEdBQUcsSUFBSSxvQkFBb0IsRUFBRSxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgZ3QgfSBmcm9tICdzZW12ZXInO1xuaW1wb3J0IHBhdGgsIHsgam9pbiwgcmVsYXRpdmUgfSBmcm9tICdwYXRoJztcbmltcG9ydCBmc2UgZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgbmV3Q29uc29sZSB9IGZyb20gJy4uLy4uL2Jhc2UvY29uc29sZSc7XG5pbXBvcnQgKiBhcyB1dGlscyBmcm9tICcuL3V0aWxzJztcbmltcG9ydCB7IElDb25maWd1cmF0aW9uLCBDb25maWd1cmF0aW9uU2NvcGUsIE1lc3NhZ2VUeXBlIH0gZnJvbSAnLi9pbnRlcmZhY2UnO1xuaW1wb3J0IHsgQ29jb3NNaWdyYXRpb25NYW5hZ2VyIH0gZnJvbSAnLi4vbWlncmF0aW9uJztcbmltcG9ydCB7IGNvbmZpZ3VyYXRpb25SZWdpc3RyeSB9IGZyb20gJy4vcmVnaXN0cnknO1xuaW1wb3J0IHsgSUJhc2VDb25maWd1cmF0aW9uIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIElDb25maWd1cmF0aW9uTWFuYWdlciB7XG4gICAgLyoqXG4gICAgICog5Yid5aeL5YyW6YWN572u566h55CG5ZmoXG4gICAgICovXG4gICAgaW5pdGlhbGl6ZShwcm9qZWN0UGF0aDogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcblxuICAgIC8qKlxuICAgICAqIOiOt+WPlumFjee9rlxuICAgICAqIEBwYXJhbSBrZXkg6YWN572u6ZSu5ZCN77yM5pSv5oyB54K55Y+35YiG6ZqU55qE5bWM5aWX6Lev5b6E77yM5aaCICd0ZXN0LngueCfvvIznrKzkuIDkvY3kvZzkuLrmqKHlnZflkI1cbiAgICAgKiBAcGFyYW0gc2NvcGUg6YWN572u5L2c55So5Z+f77yM5LiN5oyH5a6a5pe25oyJ5LyY5YWI57qn5p+l5om+XG4gICAgICovXG4gICAgZ2V0PFQ+KGtleTogc3RyaW5nLCBzY29wZT86IENvbmZpZ3VyYXRpb25TY29wZSk6IFByb21pc2U8VD47XG5cbiAgICAvKipcbiAgICAgKiDorr7nva7phY3nva5cbiAgICAgKiBAcGFyYW0ga2V5IOmFjee9rumUruWQje+8jOaUr+aMgeeCueWPt+WIhumalOeahOW1jOWll+i3r+W+hO+8jOWmgiAndGVzdC54Lngn77yM56ys5LiA5L2N5L2c5Li65qih5Z2X5ZCNXG4gICAgICogQHBhcmFtIHZhbHVlIOaWsOeahOmFjee9ruWAvFxuICAgICAqIEBwYXJhbSBzY29wZSDphY3nva7kvZznlKjln5/vvIzpu5jorqTkuLogJ3Byb2plY3QnXG4gICAgICovXG4gICAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCwgc2NvcGU/OiBDb25maWd1cmF0aW9uU2NvcGUpOiBQcm9taXNlPGJvb2xlYW4+O1xuXG4gICAgLyoqXG4gICAgICog56e76Zmk6YWN572uXG4gICAgICogQHBhcmFtIGtleSDphY3nva7plK7lkI3vvIzmlK/mjIHngrnlj7fliIbpmpTnmoTltYzlpZfot6/lvoTvvIzlpoIgJ3Rlc3QueC54J++8jOesrOS4gOS9jeS9nOS4uuaooeWdl+WQjVxuICAgICAqIEBwYXJhbSBzY29wZSDphY3nva7kvZznlKjln5/vvIzpu5jorqTkuLogJ3Byb2plY3QnXG4gICAgICovXG4gICAgcmVtb3ZlKGtleTogc3RyaW5nLCBzY29wZT86IENvbmZpZ3VyYXRpb25TY29wZSk6IFByb21pc2U8Ym9vbGVhbj47XG59XG5cbmV4cG9ydCBjbGFzcyBDb25maWd1cmF0aW9uTWFuYWdlciBleHRlbmRzIEV2ZW50RW1pdHRlciBpbXBsZW1lbnRzIElDb25maWd1cmF0aW9uTWFuYWdlciB7XG5cbiAgICBzdGF0aWMgVkVSU0lPTjogc3RyaW5nID0gJzEuMC4wJztcbiAgICBzdGF0aWMgbmFtZSA9ICdjb2Nvcy5jb25maWcuanNvbic7XG4gICAgc3RhdGljIFNjaGVtYVBhdGhTb3VyY2UgPSBqb2luKF9fZGlybmFtZSwgJy4uLy4uLy4uLy4uL2Rpc3QvY29jb3MuY29uZmlnLnNjaGVtYS5qc29uJyk7XG4gICAgc3RhdGljIHJlbGF0aXZlU2NoZW1hUGF0aCA9IGAuL3RlbXAvJHtwYXRoLmJhc2VuYW1lKENvbmZpZ3VyYXRpb25NYW5hZ2VyLlNjaGVtYVBhdGhTb3VyY2UpfWA7XG5cbiAgICBwcml2YXRlIGluaXRpYWxpemVkOiBib29sZWFuID0gZmFsc2U7XG4gICAgcHJpdmF0ZSBwcm9qZWN0UGF0aDogc3RyaW5nID0gJyc7XG4gICAgcHJpdmF0ZSBjb25maWdQYXRoOiBzdHJpbmcgPSAnJztcbiAgICBwcml2YXRlIHByb2plY3RDb25maWc6IElDb25maWd1cmF0aW9uID0ge307XG5cbiAgICBwcml2YXRlIF92ZXJzaW9uOiBzdHJpbmcgPSAnMC4wLjAnO1xuICAgIGdldCB2ZXJzaW9uKCk6IHN0cmluZyB7XG4gICAgICAgIHJldHVybiB0aGlzLl92ZXJzaW9uO1xuICAgIH1cbiAgICBzZXQgdmVyc2lvbih2YWx1ZTogc3RyaW5nKSB7XG4gICAgICAgIHRoaXMuX3ZlcnNpb24gPSB2YWx1ZTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGNvbmZpZ3VyYXRpb25NYXA6IE1hcDxzdHJpbmcsICguLi5hcmdzOiBhbnlbXSkgPT4gdm9pZD4gPSBuZXcgTWFwKCk7XG4gICAgcHJpdmF0ZSBvblJlZ2lzdHJ5Q29uZmlndXJhdGlvbkJpbmQgPSB0aGlzLm9uUmVnaXN0cnlDb25maWd1cmF0aW9uLmJpbmQodGhpcyk7XG4gICAgcHJpdmF0ZSBvblVuUmVnaXN0cnlDb25maWd1cmF0aW9uQmluZCA9IHRoaXMub25VblJlZ2lzdHJ5Q29uZmlndXJhdGlvbi5iaW5kKHRoaXMpO1xuXG4gICAgLyoqXG4gICAgICog5Yid5aeL5YyW6YWN572u566h55CG5ZmoXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIGluaXRpYWxpemUocHJvamVjdFBhdGg6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICAgICAgICBpZiAodGhpcy5pbml0aWFsaXplZCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uZmlndXJhdGlvblJlZ2lzdHJ5Lm9uKE1lc3NhZ2VUeXBlLlJlZ2lzdHJ5LCB0aGlzLm9uUmVnaXN0cnlDb25maWd1cmF0aW9uQmluZCk7XG4gICAgICAgIGNvbmZpZ3VyYXRpb25SZWdpc3RyeS5vbihNZXNzYWdlVHlwZS5VblJlZ2lzdHJ5LCB0aGlzLm9uVW5SZWdpc3RyeUNvbmZpZ3VyYXRpb25CaW5kKTtcblxuICAgICAgICB0aGlzLnByb2plY3RQYXRoID0gcHJvamVjdFBhdGg7XG4gICAgICAgIHRoaXMuY29uZmlnUGF0aCA9IHBhdGguam9pbihwcm9qZWN0UGF0aCwgQ29uZmlndXJhdGlvbk1hbmFnZXIubmFtZSk7XG4gICAgICAgIGNvbnN0IHNjaGVtYVBhdGggPSBwYXRoLmpvaW4ocHJvamVjdFBhdGgsIENvbmZpZ3VyYXRpb25NYW5hZ2VyLnJlbGF0aXZlU2NoZW1hUGF0aCk7XG4gICAgICAgIGF3YWl0IHRoaXMubG9hZCgpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgZnNlLmNvcHkoQ29uZmlndXJhdGlvbk1hbmFnZXIuU2NoZW1hUGF0aFNvdXJjZSwgc2NoZW1hUGF0aCk7XG4gICAgICAgICAgICAvLyDov4Hnp7vkuI3og73lvbHlk43mraPluLjnmoTphY3nva7liJ3lp4vljJbmtYHnqItcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubWlncmF0ZSgpO1xuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5pbml0aWFsaXplZCA9IHRydWU7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5LuO56Gs55uY6YeN5paw5Yqg6L296aG555uu6YWN572u77yM5bCG5Lya5Lii5byD5YaF5a2Y5Lit546w5pyJ55qE6YWN572uXG4gICAgICovXG4gICAgcHVibGljIGFzeW5jIHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkKCk7XG4gICAgICAgIHRoaXMuZW1pdChNZXNzYWdlVHlwZS5SZWxvYWQsIHRoaXMucHJvamVjdENvbmZpZyk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBvblJlZ2lzdHJ5Q29uZmlndXJhdGlvbihpbnN0YW5jZTogSUJhc2VDb25maWd1cmF0aW9uKTogdm9pZCB7XG4gICAgICAgIGlmICghdGhpcy5jb25maWd1cmF0aW9uTWFwLmhhcyhpbnN0YW5jZS5tb2R1bGVOYW1lKSkge1xuICAgICAgICAgICAgLy8g5LuOIHByb2plY3RDb25maWcg5Lit6I635Y+W546w5pyJ6YWN572u5bm25Yid5aeL5YyW5Yiw6YWN572u5a6e5L6L5LitXG4gICAgICAgICAgICBjb25zdCBleGlzdGluZ0NvbmZpZyA9IHRoaXMucHJvamVjdENvbmZpZ1tpbnN0YW5jZS5tb2R1bGVOYW1lXTtcbiAgICAgICAgICAgIGlmIChleGlzdGluZ0NvbmZpZyAmJiB0eXBlb2YgZXhpc3RpbmdDb25maWcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgICAgICAgICAgLy8g5bCG546w5pyJ6YWN572u6K6+572u5Yiw6YWN572u5a6e5L6L55qEIGNvbmZpZ3Mg5LitXG4gICAgICAgICAgICAgICAgdGhpcy5pbml0aWFsaXplQ29uZmlnRnJvbVByb2plY3QoaW5zdGFuY2UsIGV4aXN0aW5nQ29uZmlnKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgYmluZCA9IGFzeW5jIChjb25maWdJbnN0YW5jZTogSUJhc2VDb25maWd1cmF0aW9uKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5wcm9qZWN0Q29uZmlnW2NvbmZpZ0luc3RhbmNlLm1vZHVsZU5hbWVdID0gY29uZmlnSW5zdGFuY2UuZ2V0QWxsKCk7XG4gICAgICAgICAgICAgICAgYXdhaXQgdGhpcy5zYXZlKCk7XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgaW5zdGFuY2Uub24oTWVzc2FnZVR5cGUuU2F2ZSwgYmluZCk7XG4gICAgICAgICAgICB0aGlzLmNvbmZpZ3VyYXRpb25NYXAuc2V0KGluc3RhbmNlLm1vZHVsZU5hbWUsIGJpbmQpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBvblVuUmVnaXN0cnlDb25maWd1cmF0aW9uKGluc3RhbmNlczogSUJhc2VDb25maWd1cmF0aW9uKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IGJpbmQgPSB0aGlzLmNvbmZpZ3VyYXRpb25NYXAuZ2V0KGluc3RhbmNlcy5tb2R1bGVOYW1lKTtcbiAgICAgICAgaWYgKGJpbmQpIHtcbiAgICAgICAgICAgIC8vIFRPRE8g5piv5ZCm6ZyA6KaB5Yig6ZmkXG4gICAgICAgICAgICBpbnN0YW5jZXMub2ZmKE1lc3NhZ2VUeXBlLlNhdmUsIGJpbmQpO1xuICAgICAgICAgICAgdGhpcy5jb25maWd1cmF0aW9uTWFwLmRlbGV0ZShpbnN0YW5jZXMubW9kdWxlTmFtZSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDku47pobnnm67phY3nva7kuK3liJ3lp4vljJbphY3nva7lrp7kvotcbiAgICAgKiBAcGFyYW0gaW5zdGFuY2Ug6YWN572u5a6e5L6LXG4gICAgICogQHBhcmFtIGV4aXN0aW5nQ29uZmlnIOeOsOacieeahOmhueebrumFjee9rlxuICAgICAqIEBwcml2YXRlXG4gICAgICovXG4gICAgcHJpdmF0ZSBpbml0aWFsaXplQ29uZmlnRnJvbVByb2plY3QoaW5zdGFuY2U6IElCYXNlQ29uZmlndXJhdGlvbiwgZXhpc3RpbmdDb25maWc6IFJlY29yZDxzdHJpbmcsIGFueT4pOiB2b2lkIHtcbiAgICAgICAgLy8g5b+F6aG75pivIEJhc2VDb25maWd1cmF0aW9uIOexu+Wei++8jOWQpuWImeaKm+WHuumUmeivr1xuICAgICAgICBpZiAoISgnY29uZmlncycgaW4gaW5zdGFuY2UpIHx8IHR5cGVvZiBpbnN0YW5jZS5jb25maWdzICE9PSAnb2JqZWN0Jykge1xuICAgICAgICAgICAgY29uc3QgaW5zdGFuY2VUeXBlID0gaW5zdGFuY2UuY29uc3RydWN0b3I/Lm5hbWUgfHwgJ1Vua25vd24nO1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGDphY3nva7lrp7kvovlv4XpobvmmK8gQmFzZUNvbmZpZ3VyYXRpb24g57G75Z6L77yM5L2G5pS25Yiw55qE5pivICR7aW5zdGFuY2VUeXBlfWApO1xuICAgICAgICB9XG4gICAgICAgIC8vIOebtOaOpeiuvue9riBjb25maWdzIOWxnuaAp1xuICAgICAgICBpbnN0YW5jZS5jb25maWdzID0gdXRpbHMuZGVlcE1lcmdlKHt9LCBleGlzdGluZ0NvbmZpZyk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6L+B56e777yM5YyF5ZCr5LqGIDN4IOi/geenu++8jOWFgeiuuOWklumDqOWNleeLrOinpuWPkVxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBtaWdyYXRlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgICAgICBjb25zdCB1cGdyYWRlID0gZ3QoQ29uZmlndXJhdGlvbk1hbmFnZXIuVkVSU0lPTiwgdGhpcy52ZXJzaW9uKTtcbiAgICAgICAgaWYgKHVwZ3JhZGUpIHtcbiAgICAgICAgICAgIC8vIFRPRE8g5paw54mI5pys6L+B56e7XG4gICAgICAgICAgICAvLyAzLngg6L+B56e7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLm1pZ3JhdGVGcm9tUHJvamVjdCh0aGlzLnByb2plY3RQYXRoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ1tDb25maWd1cmF0aW9uXSDpobnnm67phY3nva7lt7LmmK/mnIDmlrDniYjmnKzvvIzml6DpnIDov4Hnp7snKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS7juaMh+Wumumhueebrui3r+W+hOi/geenu+mFjee9ruWIsOW9k+WJjemhueebrlxuICAgICAqIEBwYXJhbSBwcm9qZWN0UGF0aCDpobnnm67ot6/lvoRcbiAgICAgKiBAcmV0dXJucyDov4Hnp7vlkI7nmoTpobnnm67phY3nva5cbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgbWlncmF0ZUZyb21Qcm9qZWN0KHByb2plY3RQYXRoOiBzdHJpbmcpOiBQcm9taXNlPElDb25maWd1cmF0aW9uPiB7XG4gICAgICAgIGNvbnN0IGxpc3QgPSBhd2FpdCBDb2Nvc01pZ3JhdGlvbk1hbmFnZXIubWlncmF0ZShwcm9qZWN0UGF0aCk7XG4gICAgICAgIHRoaXMucHJvamVjdENvbmZpZyA9IHV0aWxzLmRlZXBNZXJnZSh0aGlzLnByb2plY3RDb25maWcsIGxpc3QucHJvamVjdCkgYXMgSUNvbmZpZ3VyYXRpb247XG4gICAgICAgIGF3YWl0IHRoaXMuc2F2ZSgpO1xuICAgICAgICByZXR1cm4gdGhpcy5wcm9qZWN0Q29uZmlnO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOino+aekOmFjee9rumUru+8jOaPkOWPluaooeWdl+WQjeWSjOWunumZhemUruWQjVxuICAgICAqIEBwYXJhbSBrZXkg6YWN572u6ZSu5ZCN77yM5aaCICd0ZXN0LngueCdcbiAgICAgKiBAcHJpdmF0ZVxuICAgICAqL1xuICAgIHByaXZhdGUgcGFyc2VLZXkoa2V5OiBzdHJpbmcpOiB7IG1vZHVsZU5hbWU6IHN0cmluZzsgYWN0dWFsS2V5OiBzdHJpbmcgfSB7XG4gICAgICAgIGlmICghdXRpbHMuaXNWYWxpZENvbmZpZ0tleShrZXkpKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ+mFjee9rumUruWQjeS4jeiDveS4uuepuicpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcGFydHMgPSBrZXkuc3BsaXQoJy4nKTtcbiAgICAgICAgaWYgKHBhcnRzLmxlbmd0aCA8IDIpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcign6YWN572u6ZSu5ZCN5qC85byP6ZSZ6K+v77yM5b+F6aG75YyF5ZCr5qih5Z2X5ZCN77yM5aaCIFwibW9kdWxlLmtleVwiJyk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBtb2R1bGVOYW1lID0gcGFydHNbMF07XG4gICAgICAgIGNvbnN0IGFjdHVhbEtleSA9IHBhcnRzLnNsaWNlKDEpLmpvaW4oJy4nKTtcblxuICAgICAgICBpZiAoIWFjdHVhbEtleSB8fCBhY3R1YWxLZXkudHJpbSgpID09PSAnJykge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCfphY3nva7plK7lkI3kuI3og73kuLrnqbonKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB7IG1vZHVsZU5hbWUsIGFjdHVhbEtleSB9O1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPluaooeWdl+mFjee9ruWunuS+i1xuICAgICAqIEBwYXJhbSBtb2R1bGVOYW1lIOaooeWdl+WQjVxuICAgICAqIEBwcml2YXRlXG4gICAgICovXG4gICAgcHJpdmF0ZSBnZXRJbnN0YW5jZShtb2R1bGVOYW1lOiBzdHJpbmcpOiBJQmFzZUNvbmZpZ3VyYXRpb24ge1xuICAgICAgICBjb25zdCBpbnN0YW5jZSA9IGNvbmZpZ3VyYXRpb25SZWdpc3RyeS5nZXRJbnN0YW5jZShtb2R1bGVOYW1lKTtcbiAgICAgICAgaWYgKCFpbnN0YW5jZSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBbQ29uZmlndXJhdGlvbl0g6K6+572u6YWN572u6ZSZ6K+v77yMJHttb2R1bGVOYW1lfSDmnKrms6jlhoxgKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gaW5zdGFuY2U7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6I635Y+W6YWN572u5YC8XG4gICAgICog6K+75Y+W6KeE5YiZ77ya5LyY5YWI6K+76aG555uu6YWN572u77yM5aaC5p6c5rKh5pyJ5YaN6K+76buY6K6k6YWN572u77yM6buY6K6k6YWN572u5Lmf5rKh5a6a5LmJ55qE6K+d77yM5bCx5omT5Y2w6K2m5ZGK5pel5b+XXG4gICAgICogQHBhcmFtIGtleSDphY3nva7plK7lkI3vvIzmlK/mjIHngrnlj7fliIbpmpTnmoTltYzlpZfot6/lvoTvvIzlpoIgJ3Rlc3QueC54J++8jOesrOS4gOS9jeS9nOS4uuaooeWdl+WQjVxuICAgICAqIEBwYXJhbSBzY29wZSDphY3nva7kvZznlKjln5/vvIzkuI3mjIflrprml7bmjInkvJjlhYjnuqfmn6Xmib5cbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgZ2V0PFQ+KGtleTogc3RyaW5nLCBzY29wZT86IENvbmZpZ3VyYXRpb25TY29wZSk6IFByb21pc2U8VD4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5lbnN1cmVJbml0aWFsaXplZCgpO1xuICAgICAgICAgICAgY29uc3QgeyBtb2R1bGVOYW1lLCBhY3R1YWxLZXkgfSA9IHRoaXMucGFyc2VLZXkoa2V5KTtcbiAgICAgICAgICAgIHJldHVybiBhd2FpdCB0aGlzLmdldEluc3RhbmNlKG1vZHVsZU5hbWUpLmdldChhY3R1YWxLZXksIHNjb3BlKSBhcyBUO1xuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBbQ29uZmlndXJhdGlvbl0g6I635Y+W6YWN572u5aSx6LSl77yaJHtlcnJvcn1gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOabtOaWsOmFjee9ruWAvFxuICAgICAqIEBwYXJhbSBrZXkg6YWN572u6ZSu5ZCN77yM5pSv5oyB54K55Y+35YiG6ZqU55qE5bWM5aWX6Lev5b6E77yM5aaCICd0ZXN0LngueCfvvIznrKzkuIDkvY3kvZzkuLrmqKHlnZflkI1cbiAgICAgKiBAcGFyYW0gdmFsdWUg5paw55qE6YWN572u5YC8XG4gICAgICogQHBhcmFtIHNjb3BlIOmFjee9ruS9nOeUqOWfn++8jOm7mOiupOS4uiAncHJvamVjdCdcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCwgc2NvcGU6IENvbmZpZ3VyYXRpb25TY29wZSA9ICdwcm9qZWN0Jyk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5lbnN1cmVJbml0aWFsaXplZCgpO1xuICAgICAgICAgICAgY29uc3QgeyBtb2R1bGVOYW1lLCBhY3R1YWxLZXkgfSA9IHRoaXMucGFyc2VLZXkoa2V5KTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuZ2V0SW5zdGFuY2UobW9kdWxlTmFtZSkuc2V0KGFjdHVhbEtleSwgdmFsdWUsIHNjb3BlKTtcbiAgICAgICAgICAgIHRoaXMuZW1pdChNZXNzYWdlVHlwZS5VcGRhdGUsIGtleSwgdmFsdWUsIHNjb3BlKTtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBbQ29uZmlndXJhdGlvbl0g5pu05paw6YWN572u5aSx6LSl77yaJHtlcnJvcn1gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOenu+mZpOmFjee9ruWAvFxuICAgICAqIEBwYXJhbSBrZXkg6YWN572u6ZSu5ZCN77yM5pSv5oyB54K55Y+35YiG6ZqU55qE5bWM5aWX6Lev5b6E77yM5aaCICd0ZXN0LngueCfvvIznrKzkuIDkvY3kvZzkuLrmqKHlnZflkI1cbiAgICAgKiBAcGFyYW0gc2NvcGUg6YWN572u5L2c55So5Z+f77yM6buY6K6k5Li6ICdwcm9qZWN0J1xuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyByZW1vdmUoa2V5OiBzdHJpbmcsIHNjb3BlOiBDb25maWd1cmF0aW9uU2NvcGUgPSAncHJvamVjdCcpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuZW5zdXJlSW5pdGlhbGl6ZWQoKTtcbiAgICAgICAgICAgIGNvbnN0IHsgbW9kdWxlTmFtZSwgYWN0dWFsS2V5IH0gPSB0aGlzLnBhcnNlS2V5KGtleSk7XG4gICAgICAgICAgICB0aGlzLmVtaXQoTWVzc2FnZVR5cGUuUmVtb3ZlLCBrZXksIHNjb3BlKTtcbiAgICAgICAgICAgIHJldHVybiBhd2FpdCB0aGlzLmdldEluc3RhbmNlKG1vZHVsZU5hbWUpLnJlbW92ZShhY3R1YWxLZXksIHNjb3BlKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgW0NvbmZpZ3VyYXRpb25dIOenu+mZpOmFjee9ruWksei0pe+8miR7ZXJyb3J9YCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnoa7kv53phY3nva7nrqHnkIblmajlt7LliJ3lp4vljJZcbiAgICAgKi9cbiAgICBwcml2YXRlIGFzeW5jIGVuc3VyZUluaXRpYWxpemVkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgICAgICBpZiAoIXRoaXMuaW5pdGlhbGl6ZWQpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignW0NvbmZpZ3VyYXRpb25dIOacquWIneWni+WMlicpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yqg6L296aG555uu6YWN572uXG4gICAgICovXG4gICAgcHJpdmF0ZSBhc3luYyBsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgaWYgKGF3YWl0IGZzZS5wYXRoRXhpc3RzKHRoaXMuY29uZmlnUGF0aCkpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnByb2plY3RDb25maWcgPSBhd2FpdCBmc2UucmVhZEpTT04odGhpcy5jb25maWdQYXRoKTtcbiAgICAgICAgICAgICAgICB0aGlzLnByb2plY3RDb25maWcudmVyc2lvbiAmJiAodGhpcy52ZXJzaW9uID0gdGhpcy5wcm9qZWN0Q29uZmlnLnZlcnNpb24pO1xuICAgICAgICAgICAgICAgIG5ld0NvbnNvbGUuZGVidWcoYFtDb25maWd1cmF0aW9uXSDlt7LliqDovb3pobnnm67phY3nva46ICR7dGhpcy5jb25maWdQYXRofWAsIHRoaXMucHJvamVjdENvbmZpZyk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIG5ld0NvbnNvbGUuZGVidWcoYFtDb25maWd1cmF0aW9uXSDpobnnm67phY3nva7mlofku7bkuI3lrZjlnKjvvIzlsIbliJvlu7rmlrDmlofku7Y6ICR7dGhpcy5jb25maWdQYXRofWApO1xuICAgICAgICAgICAgICAgIC8vIOWIm+W7uum7mOiupOmFjee9ruaWh+S7tlxuICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMuc2F2ZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgbmV3Q29uc29sZS5lcnJvcihgW0NvbmZpZ3VyYXRpb25dIOWKoOi9vemhueebrumFjee9ruWksei0pTogJHt0aGlzLmNvbmZpZ1BhdGh9IC0gJHtlcnJvcn1gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOS/neWtmOmhueebrumFjee9rlxuICAgICAqL1xuICAgIHByaXZhdGUgYXN5bmMgc2F2ZShmb3JjZTogYm9vbGVhbiA9IGZhbHNlKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgICAgIGlmICghZm9yY2UgJiYgIU9iamVjdC5rZXlzKHRoaXMucHJvamVjdENvbmZpZykubGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHRoaXMudmVyc2lvbiA9IENvbmZpZ3VyYXRpb25NYW5hZ2VyLlZFUlNJT047XG4gICAgICAgICAgICAvLyDnoa7kv53nm67lvZXlrZjlnKhcbiAgICAgICAgICAgIGF3YWl0IGZzZS5lbnN1cmVEaXIocGF0aC5kaXJuYW1lKHRoaXMuY29uZmlnUGF0aCkpO1xuICAgICAgICAgICAgdGhpcy5wcm9qZWN0Q29uZmlnLnZlcnNpb24gPSB0aGlzLnZlcnNpb247XG4gICAgICAgICAgICB0aGlzLnByb2plY3RDb25maWcuJHNjaGVtYSA9IENvbmZpZ3VyYXRpb25NYW5hZ2VyLnJlbGF0aXZlU2NoZW1hUGF0aDtcbiAgICAgICAgICAgIC8vIOS/neWtmOmFjee9ruaWh+S7tlxuICAgICAgICAgICAgYXdhaXQgZnNlLndyaXRlSlNPTih0aGlzLmNvbmZpZ1BhdGgsIHRoaXMucHJvamVjdENvbmZpZywgeyBzcGFjZXM6IDQgfSk7XG4gICAgICAgICAgICB0aGlzLmVtaXQoTWVzc2FnZVR5cGUuU2F2ZSwgdGhpcy5wcm9qZWN0Q29uZmlnKTtcbiAgICAgICAgICAgIG5ld0NvbnNvbGUuZGVidWcoYFtDb25maWd1cmF0aW9uXSDlt7Lkv53lrZjpobnnm67phY3nva46ICR7dGhpcy5jb25maWdQYXRofWApO1xuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgbmV3Q29uc29sZS5lcnJvcihgW0NvbmZpZ3VyYXRpb25dIOS/neWtmOmhueebrumFjee9ruWksei0pTogJHt0aGlzLmNvbmZpZ1BhdGh9IC0gJHtlcnJvcn1gKTtcbiAgICAgICAgICAgIHRocm93IGVycm9yO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcmVzZXQoKSB7XG4gICAgICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5wcm9qZWN0UGF0aCA9ICcnO1xuICAgICAgICB0aGlzLmNvbmZpZ1BhdGggPSAnJztcbiAgICAgICAgdGhpcy5wcm9qZWN0Q29uZmlnID0ge307XG4gICAgICAgIHRoaXMudmVyc2lvbiA9ICcwLjAuMCc7XG4gICAgICAgIHRoaXMuY29uZmlndXJhdGlvbk1hcC5jbGVhcigpO1xuICAgIH1cbn1cblxuZXhwb3J0IGNvbnN0IGNvbmZpZ3VyYXRpb25NYW5hZ2VyID0gbmV3IENvbmZpZ3VyYXRpb25NYW5hZ2VyKCk7XG4iXX0=