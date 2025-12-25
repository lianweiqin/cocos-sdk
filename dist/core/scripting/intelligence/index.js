"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TypeScriptConfigBuilder = void 0;
const typescript_1 = __importDefault(require("typescript"));
const path_1 = __importDefault(require("path"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const db_module_url_1 = require("../utils/db-module-url");
const ccbuild_1 = require("@cocos/ccbuild");
const engine_1 = require("../../engine");
class TypeScriptConfigBuilder {
    _realTsConfigPath;
    _tempDirPath;
    _configFilePath;
    _declarationHomePath;
    _engineTsPath;
    _projectPath;
    _dbInfos = [];
    internalTsConfig = {};
    internalDbURLInfos = [];
    constructor(projectPath, engineTsPath) {
        this._engineTsPath = engineTsPath;
        this._projectPath = projectPath;
        this._realTsConfigPath = path_1.default.join(projectPath, 'tsconfig.json');
        this._tempDirPath = path_1.default.join(projectPath, 'temp');
        this._configFilePath = path_1.default.join(this._tempDirPath, 'tsconfig.cocos.json');
        this._declarationHomePath = path_1.default.join(this._tempDirPath, 'declarations');
    }
    setDbURLInfos(dbInfos) {
        this._dbInfos = dbInfos;
    }
    getTempPath() {
        return this._tempDirPath;
    }
    getProjectPath() {
        return this._projectPath;
    }
    getRealTsConfigPath() {
        return this._realTsConfigPath;
    }
    async getInternalDbURLInfos() {
        if (this.internalDbURLInfos.length === 0) {
            const infos = await this.getDbURLInfos();
            this.internalDbURLInfos.length = 0;
            this.internalDbURLInfos.push(...infos);
        }
        return this.internalDbURLInfos;
    }
    async getCompilerOptions() {
        if (Object.keys(this.internalTsConfig).length === 0) {
            this.buildCommonConfig();
        }
        return this.internalTsConfig;
    }
    async buildCommonConfig() {
        const types = [];
        const libs = buildLibs();
        const paths = {};
        await Promise.all([
            this.addEngineDeclarations(types),
            this.addEnvDeclarations(types),
            this.addCustomMacroDeclarations(types),
            this.addJsbDeclarations(types),
            this.addDbPathMappings(paths),
        ]);
        await this.updateCustomMacroJS();
        const compilerOptions = {
            // Based on ES2015, but may be extended.
            target: 'ES2015',
            module: 'ES2015',
            // True by default.
            strict: true,
            types,
            libs,
            paths,
            // We support legacy decorator proposal.
            experimentalDecorators: true,
            // Most of transpilers are in "isolated modules" mode since they
            // do not analyze type info. So our babel does.
            isolatedModules: true,
            // Our module resolution is close to Node.js one.
            moduleResolution: 'node',
            // Creator do take over the compilation.
            noEmit: true,
            // To avoid case problem on Windows.
            forceConsistentCasingInFileNames: true,
        };
        const tsConfig = {
            // Considering Visual Studio Code identifies tsconfig from schema.
            $schema: 'https://json.schemastore.org/tsconfig',
            compilerOptions,
        };
        for (const key in compilerOptions) {
            this.internalTsConfig[key] = compilerOptions[key];
        }
        this.internalTsConfig.target = typescript_1.default.ScriptTarget.ES2015;
        this.internalTsConfig.module = typescript_1.default.ModuleKind.ES2015;
        this.internalTsConfig.moduleResolution = typescript_1.default.ModuleResolutionKind.NodeJs;
        await fs_extra_1.default.outputJson(this._configFilePath, tsConfig, {
            spaces: 2,
        });
        function buildLibs() {
            const libs = [];
            // TODO: add libs
            return libs.length === 0 ? undefined : libs;
        }
    }
    async addEngineDeclarations(types) {
        const engineDeclarationFilePath = path_1.default.join(this._declarationHomePath, 'cc.d.ts');
        await fs_extra_1.default.outputFile(engineDeclarationFilePath, generateEngineDeclarationFile(this._engineTsPath), { encoding: 'utf8' });
        types.push(this.tsConfigTypePath(engineDeclarationFilePath));
    }
    async addJsbDeclarations(types) {
        const jsbDeclarationFilePath = path_1.default.join(this._declarationHomePath, 'jsb.d.ts');
        await fs_extra_1.default.outputFile(jsbDeclarationFilePath, generateJsbDeclarationFile(this._engineTsPath), { encoding: 'utf8' });
        types.push(this.tsConfigTypePath(jsbDeclarationFilePath));
    }
    async addEnvDeclarations(types) {
        const envDeclarationFilePath = path_1.default.join(this._declarationHomePath, 'cc.env.d.ts');
        await fs_extra_1.default.outputFile(envDeclarationFilePath, await generateEnvDeclarationFile(this._engineTsPath), { encoding: 'utf8' });
        types.push(this.tsConfigTypePath(envDeclarationFilePath));
    }
    async addCustomMacroDeclarations(types) {
        const customMacroDeclarationFilePath = path_1.default.join(this._declarationHomePath, 'cc.custom-macro.d.ts');
        await fs_extra_1.default.outputFile(customMacroDeclarationFilePath, await generateCustomMacroDeclarationFile(), { encoding: 'utf8' });
        types.push(this.tsConfigTypePath(customMacroDeclarationFilePath));
    }
    async addDbPathMappings(paths) {
        const infos = await this.getDbURLInfos();
        this.internalDbURLInfos.length = 0;
        this.internalDbURLInfos.push(...infos);
        for (const { dbURL, target } of infos) {
            paths[`${dbURL}*`] = [path_1.default.join(target, '*')];
        }
    }
    tsConfigTypePath(path) {
        // Path is relative from dir of "real" tsconfig.json, not extending tsconfig.json.
        const rel = path_1.default.relative(path_1.default.dirname(this._realTsConfigPath), path);
        // No `.d.ts` is allowed
        const extensionLess = rel.endsWith('.d.ts') ? rel.substr(0, rel.length - 5) : rel;
        // Let's convert it to slash for generic
        const unix = extensionLess.replace(/\\/g, '/');
        // "./" is needed for type field, at least for TS 4.2.3
        return unix.startsWith('./') || unix.startsWith('../') ? unix : `./${unix}`;
    }
    /**
     * 在收到 custom-macro-changed 消息后，更新相关自定义宏配置
     * 包括 cc.custom-macro.d.ts 和 custom-macro.js
     */
    async updateCustomMacro() {
        // 更新 cc.custom-macro.d.ts
        const customMacroDeclarationFilePath = path_1.default.join(this._declarationHomePath, 'cc.custom-macro.d.ts');
        await fs_extra_1.default.outputFile(customMacroDeclarationFilePath, await generateCustomMacroDeclarationFile(), { encoding: 'utf8' });
        // 更新 custom-macro.js
        await this.updateCustomMacroJS();
    }
    /**
     * 更新 custom-macro.js 文件，用于 Web 运行时判断
     */
    async updateCustomMacroJS() {
        const customMacroJSFilePath = path_1.default.join(this._tempDirPath, 'programming/custom-macro.js');
        await fs_extra_1.default.outputFile(customMacroJSFilePath, await generateCustomMacroJSFile(), { encoding: 'utf8' });
    }
    async getDbURLInfos() {
        const infos = [];
        for (const dbInfo of this._dbInfos) {
            const dbURL = (0, db_module_url_1.getDatabaseModuleRootURL)(dbInfo.dbID);
            infos.push({
                dbURL,
                target: dbInfo.target,
            });
        }
        return infos;
    }
}
exports.TypeScriptConfigBuilder = TypeScriptConfigBuilder;
function generateEngineDeclarationFile(engineRoot) {
    const editorExportDir = path_1.default.join(__dirname, '../../editor-export/');
    const dtsFiles = fs_extra_1.default.existsSync(editorExportDir) ? fs_extra_1.default.readdirSync(editorExportDir) : [];
    const dtsReferences = dtsFiles.map(file => `/// <reference path="${path_1.default.join(editorExportDir, file)}"/>`).join('\n');
    const code = `
    /// <reference path="${path_1.default.join(engineRoot, 'bin/.declarations/cc.d.ts')}"/>
    ${dtsReferences}
    /**
     * @deprecated Global variable \`cc\` was dropped since 3.0. Use ES6 module syntax to import Cocos Creator APIs.
     */
    declare const cc: never;
    `;
    return code;
}
function generateJsbDeclarationFile(engineRoot) {
    const code = `/// <reference path="${path_1.default.join(engineRoot, './@types/jsb.d.ts')}"/>\n`;
    return code;
}
async function generateEnvDeclarationFile(engineRoot) {
    const statsQuery = await ccbuild_1.StatsQuery.create(engineRoot);
    return statsQuery.constantManager.genCCEnv();
}
async function generateCustomMacroDeclarationFile() {
    const customMacroList = engine_1.Engine.getConfig().macroCustom;
    const code = `\
declare module "cc/userland/macro" {
${customMacroList.map((item) => `\texport const ${item.key}: boolean;`).join('\n')}
}
`;
    return code;
}
async function generateCustomMacroJSFile() {
    const customMacroList = engine_1.Engine.getConfig().macroCustom;
    const code = `\
System.register([], function (_export, _context) {      
    return {
        setters: [],
        execute: function () {
${customMacroList.map((item) => `_export("${item.key}", ${item.value});`).join('\n')}
        }
    };
});
`;
    return code;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9zY3JpcHRpbmcvaW50ZWxsaWdlbmNlL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7OztBQUFBLDREQUE0QjtBQUM1QixnREFBc0I7QUFDdEIsd0RBQTBCO0FBQzFCLDBEQUFrRTtBQUNsRSw0Q0FBNEM7QUFDNUMseUNBQXNDO0FBTXRDLE1BQWEsdUJBQXVCO0lBQ3hCLGlCQUFpQixDQUFTO0lBQzFCLFlBQVksQ0FBUztJQUNyQixlQUFlLENBQVM7SUFDeEIsb0JBQW9CLENBQVM7SUFDN0IsYUFBYSxDQUFTO0lBQ3RCLFlBQVksQ0FBUztJQUNyQixRQUFRLEdBQWEsRUFBRSxDQUFDO0lBRXhCLGdCQUFnQixHQUF1QixFQUFFLENBQUM7SUFDMUMsa0JBQWtCLEdBQWdCLEVBQUUsQ0FBQztJQUU3QyxZQUFZLFdBQW1CLEVBQUUsWUFBb0I7UUFDakQsSUFBSSxDQUFDLGFBQWEsR0FBRyxZQUFZLENBQUM7UUFDbEMsSUFBSSxDQUFDLFlBQVksR0FBRyxXQUFXLENBQUM7UUFDaEMsSUFBSSxDQUFDLGlCQUFpQixHQUFHLGNBQUUsQ0FBQyxJQUFJLENBQUMsV0FBVyxFQUFFLGVBQWUsQ0FBQyxDQUFDO1FBQy9ELElBQUksQ0FBQyxZQUFZLEdBQUcsY0FBRSxDQUFDLElBQUksQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLENBQUM7UUFDakQsSUFBSSxDQUFDLGVBQWUsR0FBRyxjQUFFLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxZQUFZLEVBQUUscUJBQXFCLENBQUMsQ0FBQztRQUN6RSxJQUFJLENBQUMsb0JBQW9CLEdBQUcsY0FBRSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsWUFBWSxFQUFFLGNBQWMsQ0FBQyxDQUFDO0lBQzNFLENBQUM7SUFFRCxhQUFhLENBQUMsT0FBaUI7UUFDM0IsSUFBSSxDQUFDLFFBQVEsR0FBRyxPQUFPLENBQUM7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QU8sSUFBSSxDQUFDO0FBQ2hCLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHMgZnJvbSAndHlwZXNjcmlwdCc7XG5pbXBvcnQgcHMgZnJvbSAncGF0aCc7XG5pbXBvcnQgZnMgZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgZ2V0RGF0YWJhc2VNb2R1bGVSb290VVJMIH0gZnJvbSAnLi4vdXRpbHMvZGItbW9kdWxlLXVybCc7XG5pbXBvcnQgeyBTdGF0c1F1ZXJ5IH0gZnJvbSAnQGNvY29zL2NjYnVpbGQnO1xuaW1wb3J0IHsgRW5naW5lIH0gZnJvbSAnLi4vLi4vZW5naW5lJztcbmltcG9ydCB7IERCSW5mbyB9IGZyb20gJy4uL0B0eXBlcy9jb25maWctZXhwb3J0JztcblxuZXhwb3J0IGludGVyZmFjZSBEYlVSTEluZm8geyBkYlVSTDogc3RyaW5nLCB0YXJnZXQ6IHN0cmluZyB9XG5cbnR5cGUgVHNDb25maWdQYXRocyA9IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPjtcbmV4cG9ydCBjbGFzcyBUeXBlU2NyaXB0Q29uZmlnQnVpbGRlciB7XG4gICAgcHJpdmF0ZSBfcmVhbFRzQ29uZmlnUGF0aDogc3RyaW5nO1xuICAgIHByaXZhdGUgX3RlbXBEaXJQYXRoOiBzdHJpbmc7XG4gICAgcHJpdmF0ZSBfY29uZmlnRmlsZVBhdGg6IHN0cmluZztcbiAgICBwcml2YXRlIF9kZWNsYXJhdGlvbkhvbWVQYXRoOiBzdHJpbmc7XG4gICAgcHJpdmF0ZSBfZW5naW5lVHNQYXRoOiBzdHJpbmc7XG4gICAgcHJpdmF0ZSBfcHJvamVjdFBhdGg6IHN0cmluZztcbiAgICBwcml2YXRlIF9kYkluZm9zOiBEQkluZm9bXSA9IFtdO1xuXG4gICAgcHJpdmF0ZSBpbnRlcm5hbFRzQ29uZmlnOiB0cy5Db21waWxlck9wdGlvbnMgPSB7fTtcbiAgICBwcml2YXRlIGludGVybmFsRGJVUkxJbmZvczogRGJVUkxJbmZvW10gPSBbXTtcblxuICAgIGNvbnN0cnVjdG9yKHByb2plY3RQYXRoOiBzdHJpbmcsIGVuZ2luZVRzUGF0aDogc3RyaW5nKSB7XG4gICAgICAgIHRoaXMuX2VuZ2luZVRzUGF0aCA9IGVuZ2luZVRzUGF0aDtcbiAgICAgICAgdGhpcy5fcHJvamVjdFBhdGggPSBwcm9qZWN0UGF0aDtcbiAgICAgICAgdGhpcy5fcmVhbFRzQ29uZmlnUGF0aCA9IHBzLmpvaW4ocHJvamVjdFBhdGgsICd0c2NvbmZpZy5qc29uJyk7XG4gICAgICAgIHRoaXMuX3RlbXBEaXJQYXRoID0gcHMuam9pbihwcm9qZWN0UGF0aCwgJ3RlbXAnKTtcbiAgICAgICAgdGhpcy5fY29uZmlnRmlsZVBhdGggPSBwcy5qb2luKHRoaXMuX3RlbXBEaXJQYXRoLCAndHNjb25maWcuY29jb3MuanNvbicpO1xuICAgICAgICB0aGlzLl9kZWNsYXJhdGlvbkhvbWVQYXRoID0gcHMuam9pbih0aGlzLl90ZW1wRGlyUGF0aCwgJ2RlY2xhcmF0aW9ucycpO1xuICAgIH1cblxuICAgIHNldERiVVJMSW5mb3MoZGJJbmZvczogREJJbmZvW10pIHtcbiAgICAgICAgdGhpcy5fZGJJbmZvcyA9IGRiSW5mb3M7XG4gICAgfVxuXG4gICAgZ2V0VGVtcFBhdGgoKTogc3RyaW5nIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX3RlbXBEaXJQYXRoO1xuICAgIH1cblxuICAgIGdldFByb2plY3RQYXRoKCk6IHN0cmluZyB7XG4gICAgICAgIHJldHVybiB0aGlzLl9wcm9qZWN0UGF0aDtcbiAgICB9XG5cbiAgICBnZXRSZWFsVHNDb25maWdQYXRoKCk6IHN0cmluZyB7XG4gICAgICAgIHJldHVybiB0aGlzLl9yZWFsVHNDb25maWdQYXRoO1xuICAgIH1cblxuICAgIGFzeW5jIGdldEludGVybmFsRGJVUkxJbmZvcygpOiBQcm9taXNlPFJlYWRvbmx5PERiVVJMSW5mbz5bXT4ge1xuICAgICAgICBpZiAodGhpcy5pbnRlcm5hbERiVVJMSW5mb3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICBjb25zdCBpbmZvcyA9IGF3YWl0IHRoaXMuZ2V0RGJVUkxJbmZvcygpO1xuICAgICAgICAgICAgdGhpcy5pbnRlcm5hbERiVVJMSW5mb3MubGVuZ3RoID0gMDtcbiAgICAgICAgICAgIHRoaXMuaW50ZXJuYWxEYlVSTEluZm9zLnB1c2goLi4uaW5mb3MpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLmludGVybmFsRGJVUkxJbmZvcztcbiAgICB9XG5cbiAgICBhc3luYyBnZXRDb21waWxlck9wdGlvbnMoKTogUHJvbWlzZTxSZWFkb25seTx0cy5Db21waWxlck9wdGlvbnM+PiB7XG4gICAgICAgIGlmIChPYmplY3Qua2V5cyh0aGlzLmludGVybmFsVHNDb25maWcpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgdGhpcy5idWlsZENvbW1vbkNvbmZpZygpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLmludGVybmFsVHNDb25maWc7XG4gICAgfVxuXG4gICAgYXN5bmMgYnVpbGRDb21tb25Db25maWcoKSB7XG4gICAgICAgIGNvbnN0IHR5cGVzOiBzdHJpbmdbXSA9IFtdO1xuXG4gICAgICAgIGNvbnN0IGxpYnMgPSBidWlsZExpYnMoKTtcblxuICAgICAgICBjb25zdCBwYXRoczogVHNDb25maWdQYXRocyA9IHt9O1xuXG4gICAgICAgIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgICAgICAgIHRoaXMuYWRkRW5naW5lRGVjbGFyYXRpb25zKHR5cGVzKSxcbiAgICAgICAgICAgIHRoaXMuYWRkRW52RGVjbGFyYXRpb25zKHR5cGVzKSxcbiAgICAgICAgICAgIHRoaXMuYWRkQ3VzdG9tTWFjcm9EZWNsYXJhdGlvbnModHlwZXMpLFxuICAgICAgICAgICAgdGhpcy5hZGRKc2JEZWNsYXJhdGlvbnModHlwZXMpLFxuICAgICAgICAgICAgdGhpcy5hZGREYlBhdGhNYXBwaW5ncyhwYXRocyksXG4gICAgICAgIF0pO1xuXG4gICAgICAgIGF3YWl0IHRoaXMudXBkYXRlQ3VzdG9tTWFjcm9KUygpO1xuXG4gICAgICAgIGNvbnN0IGNvbXBpbGVyT3B0aW9uczogUmVjb3JkPHN0cmluZywgdHMuQ29tcGlsZXJPcHRpb25zVmFsdWU+ID0ge1xuICAgICAgICAgICAgLy8gQmFzZWQgb24gRVMyMDE1LCBidXQgbWF5IGJlIGV4dGVuZGVkLlxuICAgICAgICAgICAgdGFyZ2V0OiAnRVMyMDE1JyxcbiAgICAgICAgICAgIG1vZHVsZTogJ0VTMjAxNScsXG5cbiAgICAgICAgICAgIC8vIFRydWUgYnkgZGVmYXVsdC5cbiAgICAgICAgICAgIHN0cmljdDogdHJ1ZSxcblxuICAgICAgICAgICAgdHlwZXMsXG5cbiAgICAgICAgICAgIGxpYnMsXG5cbiAgICAgICAgICAgIHBhdGhzLFxuXG4gICAgICAgICAgICAvLyBXZSBzdXBwb3J0IGxlZ2FjeSBkZWNvcmF0b3IgcHJvcG9zYWwuXG4gICAgICAgICAgICBleHBlcmltZW50YWxEZWNvcmF0b3JzOiB0cnVlLFxuXG4gICAgICAgICAgICAvLyBNb3N0IG9mIHRyYW5zcGlsZXJzIGFyZSBpbiBcImlzb2xhdGVkIG1vZHVsZXNcIiBtb2RlIHNpbmNlIHRoZXlcbiAgICAgICAgICAgIC8vIGRvIG5vdCBhbmFseXplIHR5cGUgaW5mby4gU28gb3VyIGJhYmVsIGRvZXMuXG4gICAgICAgICAgICBpc29sYXRlZE1vZHVsZXM6IHRydWUsXG5cbiAgICAgICAgICAgIC8vIE91ciBtb2R1bGUgcmVzb2x1dGlvbiBpcyBjbG9zZSB0byBOb2RlLmpzIG9uZS5cbiAgICAgICAgICAgIG1vZHVsZVJlc29sdXRpb246ICdub2RlJyxcblxuICAgICAgICAgICAgLy8gQ3JlYXRvciBkbyB0YWtlIG92ZXIgdGhlIGNvbXBpbGF0aW9uLlxuICAgICAgICAgICAgbm9FbWl0OiB0cnVlLFxuXG4gICAgICAgICAgICAvLyBUbyBhdm9pZCBjYXNlIHByb2JsZW0gb24gV2luZG93cy5cbiAgICAgICAgICAgIGZvcmNlQ29uc2lzdGVudENhc2luZ0luRmlsZU5hbWVzOiB0cnVlLFxuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IHRzQ29uZmlnID0ge1xuICAgICAgICAgICAgLy8gQ29uc2lkZXJpbmcgVmlzdWFsIFN0dWRpbyBDb2RlIGlkZW50aWZpZXMgdHNjb25maWcgZnJvbSBzY2hlbWEuXG4gICAgICAgICAgICAkc2NoZW1hOiAnaHR0cHM6Ly9qc29uLnNjaGVtYXN0b3JlLm9yZy90c2NvbmZpZycsXG5cbiAgICAgICAgICAgIGNvbXBpbGVyT3B0aW9ucyxcbiAgICAgICAgfTtcblxuICAgICAgICBmb3IgKGNvbnN0IGtleSBpbiBjb21waWxlck9wdGlvbnMpIHtcbiAgICAgICAgICAgIHRoaXMuaW50ZXJuYWxUc0NvbmZpZ1trZXldID0gY29tcGlsZXJPcHRpb25zW2tleV07XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5pbnRlcm5hbFRzQ29uZmlnLnRhcmdldCA9IHRzLlNjcmlwdFRhcmdldC5FUzIwMTU7XG4gICAgICAgIHRoaXMuaW50ZXJuYWxUc0NvbmZpZy5tb2R1bGUgPSB0cy5Nb2R1bGVLaW5kLkVTMjAxNTtcbiAgICAgICAgdGhpcy5pbnRlcm5hbFRzQ29uZmlnLm1vZHVsZVJlc29sdXRpb24gPSB0cy5Nb2R1bGVSZXNvbHV0aW9uS2luZC5Ob2RlSnM7XG5cbiAgICAgICAgYXdhaXQgZnMub3V0cHV0SnNvbih0aGlzLl9jb25maWdGaWxlUGF0aCwgdHNDb25maWcsIHtcbiAgICAgICAgICAgIHNwYWNlczogMixcbiAgICAgICAgfSk7XG5cbiAgICAgICAgZnVuY3Rpb24gYnVpbGRMaWJzKCk6IHN0cmluZ1tdIHwgdW5kZWZpbmVkIHtcbiAgICAgICAgICAgIGNvbnN0IGxpYnM6IHN0cmluZ1tdID0gW107XG4gICAgICAgICAgICAvLyBUT0RPOiBhZGQgbGlic1xuICAgICAgICAgICAgcmV0dXJuIGxpYnMubGVuZ3RoID09PSAwID8gdW5kZWZpbmVkIDogbGlicztcbiAgICAgICAgfVxuICAgIH1cblxuXG4gICAgcHJpdmF0ZSBhc3luYyBhZGRFbmdpbmVEZWNsYXJhdGlvbnModHlwZXM6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IGVuZ2luZURlY2xhcmF0aW9uRmlsZVBhdGggPSBwcy5qb2luKHRoaXMuX2RlY2xhcmF0aW9uSG9tZVBhdGgsICdjYy5kLnRzJyk7XG4gICAgICAgIGF3YWl0IGZzLm91dHB1dEZpbGUoXG4gICAgICAgICAgICBlbmdpbmVEZWNsYXJhdGlvbkZpbGVQYXRoLFxuICAgICAgICAgICAgZ2VuZXJhdGVFbmdpbmVEZWNsYXJhdGlvbkZpbGUodGhpcy5fZW5naW5lVHNQYXRoKSxcbiAgICAgICAgICAgIHsgZW5jb2Rpbmc6ICd1dGY4JyB9LFxuICAgICAgICApO1xuICAgICAgICB0eXBlcy5wdXNoKHRoaXMudHNDb25maWdUeXBlUGF0aChlbmdpbmVEZWNsYXJhdGlvbkZpbGVQYXRoKSk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhc3luYyBhZGRKc2JEZWNsYXJhdGlvbnModHlwZXM6IHN0cmluZ1tdKSB7XG4gICAgICAgIGNvbnN0IGpzYkRlY2xhcmF0aW9uRmlsZVBhdGggPSBwcy5qb2luKHRoaXMuX2RlY2xhcmF0aW9uSG9tZVBhdGgsICdqc2IuZC50cycpO1xuICAgICAgICBhd2FpdCBmcy5vdXRwdXRGaWxlKFxuICAgICAgICAgICAganNiRGVjbGFyYXRpb25GaWxlUGF0aCxcbiAgICAgICAgICAgIGdlbmVyYXRlSnNiRGVjbGFyYXRpb25GaWxlKHRoaXMuX2VuZ2luZVRzUGF0aCksXG4gICAgICAgICAgICB7IGVuY29kaW5nOiAndXRmOCcgfSxcbiAgICAgICAgKTtcbiAgICAgICAgdHlwZXMucHVzaCh0aGlzLnRzQ29uZmlnVHlwZVBhdGgoanNiRGVjbGFyYXRpb25GaWxlUGF0aCkpO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgYWRkRW52RGVjbGFyYXRpb25zKHR5cGVzOiBzdHJpbmdbXSkge1xuICAgICAgICBjb25zdCBlbnZEZWNsYXJhdGlvbkZpbGVQYXRoID0gcHMuam9pbih0aGlzLl9kZWNsYXJhdGlvbkhvbWVQYXRoLCAnY2MuZW52LmQudHMnKTtcbiAgICAgICAgYXdhaXQgZnMub3V0cHV0RmlsZShcbiAgICAgICAgICAgIGVudkRlY2xhcmF0aW9uRmlsZVBhdGgsXG4gICAgICAgICAgICBhd2FpdCBnZW5lcmF0ZUVudkRlY2xhcmF0aW9uRmlsZSh0aGlzLl9lbmdpbmVUc1BhdGgpLFxuICAgICAgICAgICAgeyBlbmNvZGluZzogJ3V0ZjgnIH0sXG4gICAgICAgICk7XG4gICAgICAgIHR5cGVzLnB1c2godGhpcy50c0NvbmZpZ1R5cGVQYXRoKGVudkRlY2xhcmF0aW9uRmlsZVBhdGgpKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIGFkZEN1c3RvbU1hY3JvRGVjbGFyYXRpb25zKHR5cGVzOiBzdHJpbmdbXSkge1xuICAgICAgICBjb25zdCBjdXN0b21NYWNyb0RlY2xhcmF0aW9uRmlsZVBhdGggPSBwcy5qb2luKHRoaXMuX2RlY2xhcmF0aW9uSG9tZVBhdGgsICdjYy5jdXN0b20tbWFjcm8uZC50cycpO1xuICAgICAgICBhd2FpdCBmcy5vdXRwdXRGaWxlKFxuICAgICAgICAgICAgY3VzdG9tTWFjcm9EZWNsYXJhdGlvbkZpbGVQYXRoLFxuICAgICAgICAgICAgYXdhaXQgZ2VuZXJhdGVDdXN0b21NYWNyb0RlY2xhcmF0aW9uRmlsZSgpLFxuICAgICAgICAgICAgeyBlbmNvZGluZzogJ3V0ZjgnIH0sXG4gICAgICAgICk7XG4gICAgICAgIHR5cGVzLnB1c2godGhpcy50c0NvbmZpZ1R5cGVQYXRoKGN1c3RvbU1hY3JvRGVjbGFyYXRpb25GaWxlUGF0aCkpO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgYWRkRGJQYXRoTWFwcGluZ3MocGF0aHM6IFRzQ29uZmlnUGF0aHMpIHtcbiAgICAgICAgY29uc3QgaW5mb3MgPSBhd2FpdCB0aGlzLmdldERiVVJMSW5mb3MoKTtcbiAgICAgICAgdGhpcy5pbnRlcm5hbERiVVJMSW5mb3MubGVuZ3RoID0gMDtcbiAgICAgICAgdGhpcy5pbnRlcm5hbERiVVJMSW5mb3MucHVzaCguLi5pbmZvcyk7XG4gICAgICAgIGZvciAoY29uc3QgeyBkYlVSTCwgdGFyZ2V0IH0gb2YgaW5mb3MpIHtcbiAgICAgICAgICAgIHBhdGhzW2Ake2RiVVJMfSpgXSA9IFtwcy5qb2luKHRhcmdldCwgJyonKV07XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIHRzQ29uZmlnVHlwZVBhdGgocGF0aDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICAgICAgLy8gUGF0aCBpcyByZWxhdGl2ZSBmcm9tIGRpciBvZiBcInJlYWxcIiB0c2NvbmZpZy5qc29uLCBub3QgZXh0ZW5kaW5nIHRzY29uZmlnLmpzb24uXG4gICAgICAgIGNvbnN0IHJlbCA9IHBzLnJlbGF0aXZlKHBzLmRpcm5hbWUodGhpcy5fcmVhbFRzQ29uZmlnUGF0aCksIHBhdGgpO1xuICAgICAgICAvLyBObyBgLmQudHNgIGlzIGFsbG93ZWRcbiAgICAgICAgY29uc3QgZXh0ZW5zaW9uTGVzcyA9IHJlbC5lbmRzV2l0aCgnLmQudHMnKSA/IHJlbC5zdWJzdHIoMCwgcmVsLmxlbmd0aCAtIDUpIDogcmVsO1xuICAgICAgICAvLyBMZXQncyBjb252ZXJ0IGl0IHRvIHNsYXNoIGZvciBnZW5lcmljXG4gICAgICAgIGNvbnN0IHVuaXggPSBleHRlbnNpb25MZXNzLnJlcGxhY2UoL1xcXFwvZywgJy8nKTtcbiAgICAgICAgLy8gXCIuL1wiIGlzIG5lZWRlZCBmb3IgdHlwZSBmaWVsZCwgYXQgbGVhc3QgZm9yIFRTIDQuMi4zXG4gICAgICAgIHJldHVybiB1bml4LnN0YXJ0c1dpdGgoJy4vJykgfHwgdW5peC5zdGFydHNXaXRoKCcuLi8nKSA/IHVuaXggOiBgLi8ke3VuaXh9YDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDlnKjmlLbliLAgY3VzdG9tLW1hY3JvLWNoYW5nZWQg5raI5oGv5ZCO77yM5pu05paw55u45YWz6Ieq5a6a5LmJ5a6P6YWN572uXG4gICAgICog5YyF5ousIGNjLmN1c3RvbS1tYWNyby5kLnRzIOWSjCBjdXN0b20tbWFjcm8uanNcbiAgICAgKi9cbiAgICBhc3luYyB1cGRhdGVDdXN0b21NYWNybygpIHtcbiAgICAgICAgLy8g5pu05pawIGNjLmN1c3RvbS1tYWNyby5kLnRzXG4gICAgICAgIGNvbnN0IGN1c3RvbU1hY3JvRGVjbGFyYXRpb25GaWxlUGF0aCA9IHBzLmpvaW4odGhpcy5fZGVjbGFyYXRpb25Ib21lUGF0aCwgJ2NjLmN1c3RvbS1tYWNyby5kLnRzJyk7XG4gICAgICAgIGF3YWl0IGZzLm91dHB1dEZpbGUoXG4gICAgICAgICAgICBjdXN0b21NYWNyb0RlY2xhcmF0aW9uRmlsZVBhdGgsXG4gICAgICAgICAgICBhd2FpdCBnZW5lcmF0ZUN1c3RvbU1hY3JvRGVjbGFyYXRpb25GaWxlKCksXG4gICAgICAgICAgICB7IGVuY29kaW5nOiAndXRmOCcgfSxcbiAgICAgICAgKTtcblxuICAgICAgICAvLyDmm7TmlrAgY3VzdG9tLW1hY3JvLmpzXG4gICAgICAgIGF3YWl0IHRoaXMudXBkYXRlQ3VzdG9tTWFjcm9KUygpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOabtOaWsCBjdXN0b20tbWFjcm8uanMg5paH5Lu277yM55So5LqOIFdlYiDov5DooYzml7bliKTmlq1cbiAgICAgKi9cbiAgICBhc3luYyB1cGRhdGVDdXN0b21NYWNyb0pTKCkge1xuICAgICAgICBjb25zdCBjdXN0b21NYWNyb0pTRmlsZVBhdGggPSBwcy5qb2luKHRoaXMuX3RlbXBEaXJQYXRoLCAncHJvZ3JhbW1pbmcvY3VzdG9tLW1hY3JvLmpzJyk7XG4gICAgICAgIGF3YWl0IGZzLm91dHB1dEZpbGUoXG4gICAgICAgICAgICBjdXN0b21NYWNyb0pTRmlsZVBhdGgsXG4gICAgICAgICAgICBhd2FpdCBnZW5lcmF0ZUN1c3RvbU1hY3JvSlNGaWxlKCksXG4gICAgICAgICAgICB7IGVuY29kaW5nOiAndXRmOCcgfSxcbiAgICAgICAgKTtcbiAgICB9XG5cblxuICAgIGFzeW5jIGdldERiVVJMSW5mb3MoKTogUHJvbWlzZTxEYlVSTEluZm9bXT4ge1xuICAgICAgICBjb25zdCBpbmZvczogRGJVUkxJbmZvW10gPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBkYkluZm8gb2YgdGhpcy5fZGJJbmZvcykge1xuICAgICAgICAgICAgY29uc3QgZGJVUkwgPSBnZXREYXRhYmFzZU1vZHVsZVJvb3RVUkwoZGJJbmZvLmRiSUQpO1xuICAgICAgICAgICAgaW5mb3MucHVzaCh7XG4gICAgICAgICAgICAgICAgZGJVUkwsXG4gICAgICAgICAgICAgICAgdGFyZ2V0OiBkYkluZm8udGFyZ2V0LFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGluZm9zO1xuICAgIH1cbn1cblxuXG5mdW5jdGlvbiBnZW5lcmF0ZUVuZ2luZURlY2xhcmF0aW9uRmlsZShlbmdpbmVSb290OiBzdHJpbmcpIHtcbiAgICBjb25zdCBlZGl0b3JFeHBvcnREaXIgPSBwcy5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2VkaXRvci1leHBvcnQvJyk7XG4gICAgY29uc3QgZHRzRmlsZXMgPSBmcy5leGlzdHNTeW5jKGVkaXRvckV4cG9ydERpcikgPyBmcy5yZWFkZGlyU3luYyhlZGl0b3JFeHBvcnREaXIpIDogW107XG4gICAgY29uc3QgZHRzUmVmZXJlbmNlcyA9IGR0c0ZpbGVzLm1hcChmaWxlID0+IGAvLy8gPHJlZmVyZW5jZSBwYXRoPVwiJHtwcy5qb2luKGVkaXRvckV4cG9ydERpciwgZmlsZSl9XCIvPmApLmpvaW4oJ1xcbicpO1xuXG4gICAgY29uc3QgY29kZSA9IGBcbiAgICAvLy8gPHJlZmVyZW5jZSBwYXRoPVwiJHtwcy5qb2luKGVuZ2luZVJvb3QsICdiaW4vLmRlY2xhcmF0aW9ucy9jYy5kLnRzJyl9XCIvPlxuICAgICR7ZHRzUmVmZXJlbmNlc31cbiAgICAvKipcbiAgICAgKiBAZGVwcmVjYXRlZCBHbG9iYWwgdmFyaWFibGUgXFxgY2NcXGAgd2FzIGRyb3BwZWQgc2luY2UgMy4wLiBVc2UgRVM2IG1vZHVsZSBzeW50YXggdG8gaW1wb3J0IENvY29zIENyZWF0b3IgQVBJcy5cbiAgICAgKi9cbiAgICBkZWNsYXJlIGNvbnN0IGNjOiBuZXZlcjtcbiAgICBgO1xuXG4gICAgcmV0dXJuIGNvZGU7XG59XG5cbmZ1bmN0aW9uIGdlbmVyYXRlSnNiRGVjbGFyYXRpb25GaWxlKGVuZ2luZVJvb3Q6IHN0cmluZykge1xuICAgIGNvbnN0IGNvZGUgPSBgLy8vIDxyZWZlcmVuY2UgcGF0aD1cIiR7cHMuam9pbihlbmdpbmVSb290LCAnLi9AdHlwZXMvanNiLmQudHMnKX1cIi8+XFxuYDtcblxuICAgIHJldHVybiBjb2RlO1xufVxuXG5hc3luYyBmdW5jdGlvbiBnZW5lcmF0ZUVudkRlY2xhcmF0aW9uRmlsZShlbmdpbmVSb290OiBzdHJpbmcpIHtcbiAgICBjb25zdCBzdGF0c1F1ZXJ5ID0gYXdhaXQgU3RhdHNRdWVyeS5jcmVhdGUoZW5naW5lUm9vdCk7XG4gICAgcmV0dXJuIHN0YXRzUXVlcnkuY29uc3RhbnRNYW5hZ2VyLmdlbkNDRW52KCk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGdlbmVyYXRlQ3VzdG9tTWFjcm9EZWNsYXJhdGlvbkZpbGUoKSB7XG5cbiAgICBjb25zdCBjdXN0b21NYWNyb0xpc3QgPSBFbmdpbmUuZ2V0Q29uZmlnKCkubWFjcm9DdXN0b207XG4gICAgY29uc3QgY29kZSA9IGBcXFxuZGVjbGFyZSBtb2R1bGUgXCJjYy91c2VybGFuZC9tYWNyb1wiIHtcbiR7Y3VzdG9tTWFjcm9MaXN0Lm1hcCgoaXRlbTogYW55KSA9PiBgXFx0ZXhwb3J0IGNvbnN0ICR7aXRlbS5rZXl9OiBib29sZWFuO2ApLmpvaW4oJ1xcbicpfVxufVxuYDtcbiAgICByZXR1cm4gY29kZTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gZ2VuZXJhdGVDdXN0b21NYWNyb0pTRmlsZSgpIHtcbiAgICBjb25zdCBjdXN0b21NYWNyb0xpc3QgPSBFbmdpbmUuZ2V0Q29uZmlnKCkubWFjcm9DdXN0b207XG4gICAgY29uc3QgY29kZSA9IGBcXFxuU3lzdGVtLnJlZ2lzdGVyKFtdLCBmdW5jdGlvbiAoX2V4cG9ydCwgX2NvbnRleHQpIHsgICAgICBcbiAgICByZXR1cm4ge1xuICAgICAgICBzZXR0ZXJzOiBbXSxcbiAgICAgICAgZXhlY3V0ZTogZnVuY3Rpb24gKCkge1xuJHtjdXN0b21NYWNyb0xpc3QubWFwKChpdGVtOiBhbnkpID0+IGBfZXhwb3J0KFwiJHtpdGVtLmtleX1cIiwgJHtpdGVtLnZhbHVlfSk7YCkuam9pbignXFxuJyl9XG4gICAgICAgIH1cbiAgICB9O1xufSk7XG5gO1xuICAgIHJldHVybiBjb2RlO1xufSJdfQ==