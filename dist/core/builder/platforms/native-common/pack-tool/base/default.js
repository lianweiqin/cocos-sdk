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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CocosParams = void 0;
const ps = __importStar(require("path"));
const fs = __importStar(require("fs-extra"));
const utils_1 = require("../utils");
const zlib_1 = require("zlib");
const globby_1 = require("globby");
const xxtea = require('xxtea-node');
const PackageNewConfig = 'cocos-project-template.json';
const ErrorCodeIncompatible = 15004;
class NativePackTool {
    // 收集初始化的一些路径信息
    paths;
    // 存储调用 cmake 的命令行参数
    cmakeArgs = [];
    // 设置命令行调用时的环境参数
    setEnv(key, value) {
        process.env[key] = value;
    }
    init(params) {
        this.params = new CocosParams(params);
        this.paths = new utils_1.Paths(params);
        this.setEnv('NATIVE_DIR', this.paths.platformTemplateDirInPrj);
        this.setEnv('COMMON_DIR', this.paths.commonDirInPrj);
        this.setEnv('PROJECT_NAME', this.params.projectName);
    }
    parseVersion(content, key, def) {
        const regexp = new RegExp(`${key}=(.*)`);
        const r = content.match(regexp);
        if (!r) {
            return def;
        }
        const v = Number.parseInt(r[1], 10);
        return Number.isNaN(v) ? def : v;
    }
    async copyCommonTemplate() {
        if (!fs.existsSync(ps.join(this.paths.commonDirInPrj, 'CMakeLists.txt'))) {
            await fs.copy(this.paths.commonDirInCocos, this.paths.commonDirInPrj, { overwrite: false });
        }
    }
    get projEngineVersionPath() {
        return ps.join(this.paths.commonDirInPrj, 'cocos-version.json');
    }
    _debugInfo = null;
    get DebugInfos() {
        if (!this._debugInfo) {
            this._debugInfo = require(ps.join(utils_1.Paths.enginePath, 'DebugInfos.json'));
            if (!this._debugInfo) {
                console.error(`Failed to load DebugInfos.json`);
            }
        }
        return this._debugInfo;
    }
    _versionParser = null;
    get versionParser() {
        if (!this._versionParser) {
            const scriptPath = ps.join(utils_1.Paths.enginePath, 'native/cmake/scripts/plugin_support/plugin_cfg.js');
            this._versionParser = require(scriptPath);
        }
        return this._versionParser;
    }
    /**
     * Debug / Release
     */
    get buildType() {
        return this.params.debug ? 'Debug' : 'Release';
    }
    /**
     * Read version number from cocos-version.json
     */
    tryReadProjectTemplateVersion() {
        const versionJsonPath = this.projEngineVersionPath;
        if (!fs.existsSync(versionJsonPath)) {
            console.log(`warning: ${versionJsonPath} not exists`);
            return null;
        }
        try {
            const content = fs.readJsonSync(versionJsonPath);
            if (content.version === undefined) {
                console.error(`Field 'version' missing in ${versionJsonPath}`);
                return null;
            }
            return content;
        }
        catch (e) {
            console.error(`Failed to read json file ${versionJsonPath}`);
            console.error(e);
        }
        return null;
    }
    /**
     * Read package.json file in the root folder and return the version field.
     */
    tryGetEngineVersion() {
        const pkgJSON = ps.join(utils_1.Paths.enginePath, 'package.json');
        if (!fs.existsSync(pkgJSON)) {
            console.error(`Failed to read file ${pkgJSON}`);
            return null;
        }
        return fs.readJsonSync(pkgJSON).version || '3.6.0';
    }
    /**
     * Version condition from compatibility-info.json for current platform.
     */
    tryGetCompatibilityInfo() {
        const compInfo = ps.join(utils_1.Paths.enginePath, 'templates/compatibility-info.json');
        if (!fs.existsSync(compInfo)) {
            console.error(`${compInfo} does not exist`);
            return null;
        }
        const json = fs.readJsonSync(compInfo);
        if (!json.native) {
            console.error(`${compInfo} does not contain "native" field`);
            return null;
        }
        const native = json.native;
        const defaultCfg = native.default;
        if (!defaultCfg) {
            console.error(`${compInfo} does not contain "native.default" field`);
            return null;
        }
        const plt = this.params.platform;
        if (!native[plt]) {
            return defaultCfg;
        }
        return native[plt];
    }
    commonDirAreIdentical() {
        const commonSrc = this.paths.commonDirInCocos;
        const commonDst = this.paths.commonDirInPrj;
        const compFile = (src, dst) => {
            const linesSrc = fs.readFileSync(src).toString('utf8').split('\n').map((line) => line.trim());
            const linesDst = fs.readFileSync(dst).toString('utf8').split('\n').map((line) => line.trim());
            return linesSrc.length === linesDst.length && linesSrc.every((line, index) => line === linesDst[index]);
        };
        const compFiles = ['Classes/Game.h', 'Classes/Game.cpp'];
        for (const f of compFiles) {
            const srcFile = ps.join(commonSrc, f);
            const dstFile = ps.join(commonDst, f);
            if (!fs.existsSync(dstFile)) {
                return false;
            }
            if (!fs.existsSync(srcFile)) {
                console.warn(`${f} not exists in ${commonSrc}`);
                return false;
            }
            if (!compFile(srcFile, dstFile)) {
                console.log(`File ${dstFile} differs from ${srcFile}`);
                return false;
            }
        }
        return true;
    }
    skipVersionCheck = false;
    /**
     * The engine version used to generate the 'native/' folder should match the
     * condition written in the 'compatibility-info.json' file.
     */
    validateTemplateVersion() {
        console.log(`Checking template version...`);
        const engineVersion = this.tryGetEngineVersion();
        const projEngineVersionObj = this.tryReadProjectTemplateVersion();
        if (projEngineVersionObj === null) {
            if (this.commonDirAreIdentical()) {
                console.log(`The files under common/Classes directory are identical with the ones in the template. Append version file to the project.`);
                this.writeEngineVersion();
                return true;
            }
            console.error(`Error code ${ErrorCodeIncompatible}, ${this.DebugInfos[ErrorCodeIncompatible]}`);
            return false;
        }
        const versionRange = this.tryGetCompatibilityInfo();
        const projEngineVersion = projEngineVersionObj?.version;
        if (!versionRange) {
            console.warn(`Ignore version range check`);
            return true;
        }
        if (projEngineVersionObj.skipCheck === true) {
            console.log(`Skip version range check by project`);
            this.skipVersionCheck = true;
            return true;
        }
        const cond = this.versionParser.parse(versionRange);
        if (!cond) {
            return true;
        }
        if (cond.match(projEngineVersion)) {
            const newerThanEngineVersion = this.versionParser.parse(`>${engineVersion}`);
            if (newerThanEngineVersion.match(projEngineVersion)) {
                console.log(`warning: ${projEngineVersion} is newer than engine version ${engineVersion}`);
            }
            return true;
        }
        console.error(`'native/' folder was generated by ${projEngineVersion} which is incompatible with ${engineVersion}, condition: '${versionRange}'`);
        console.error(`${this.DebugInfos[ErrorCodeIncompatible]}`);
        return false;
    }
    /**
     * Utility function to check if a file exists dst as in src.
     */
    validateDirectory(src, dst, missingDirs) {
        if (!fs.existsSync(dst)) {
            missingDirs.push(dst);
            return;
        }
        const st = fs.statSync(src);
        if (!st.isDirectory()) {
            return;
        }
        const list = fs.readdirSync(src);
        for (const f of list) {
            if (f.startsWith('.'))
                continue;
            this.validateDirectory(ps.join(src, f), ps.join(dst, f), missingDirs);
        }
    }
    /**
     *  Check files under `native/engine/platform` folder
     */
    validatePlatformDirectory(missing) {
        console.log(`Validating platform source code directories...`);
        const srcDir = ps.join(this.paths.nativeTemplateDirInCocos, this.params.platform);
        const dstDir = this.paths.platformTemplateDirInPrj;
        this.validateDirectory(srcDir, dstDir, missing);
    }
    /**
     * Check if any file removed from the 'native/' folder
     */
    validateTemplateConsistency() {
        console.log(`Validating template consistency...`);
        const commonSrc = this.paths.commonDirInCocos;
        const commonDst = this.paths.commonDirInPrj;
        const missingDirs = [];
        // validate common directory
        this.validateDirectory(commonSrc, commonDst, missingDirs);
        this.validatePlatformDirectory(missingDirs);
        if (missingDirs.length > 0) {
            console.log(`Following files are missing`);
            for (const f of missingDirs) {
                console.log(`  ${f}`);
            }
            console.log(`Consider fix the problem or remove the directory`);
            console.log('To avoid this warning, set field \'skipCheck\' in cocos-version.json to true.');
            return false;
        }
        return true;
    }
    /**
     * - Ensure the engine version used to generete 'native/' folder is compatible
     *   with the current engine version.
     * - Check if any file under the 'native/' folder is removed.
     */
    validateNativeDir() {
        try {
            if (this.validateTemplateVersion()) {
                if (!this.skipVersionCheck && !this.validateTemplateConsistency()) {
                    console.log(`Failed to validate "native" directory`);
                }
            }
        }
        catch (e) {
            console.warn(`Failed to validate native directory`);
            console.warn(e);
        }
    }
    /**
     * Write cocos-version.json into native/common/cocos-version.json
     */
    writeEngineVersion() {
        if (!fs.existsSync(this.projEngineVersionPath)) {
            fs.writeJSON(this.projEngineVersionPath, {
                version: this.tryGetEngineVersion(),
                skipCheck: false,
            });
        }
    }
    async copyPlatformTemplate() {
        if (!fs.existsSync(this.paths.platformTemplateDirInPrj)) {
            // 拷贝 templates/平台/ 文件到 "native" 目录
            await fs.copy(ps.join(this.paths.nativeTemplateDirInCocos, this.params.platform), this.paths.platformTemplateDirInPrj, { overwrite: false });
            this.writeEngineVersion();
        }
        else {
            this.validateNativeDir();
        }
    }
    projectNameASCII() {
        return /^[0-9a-zA-Z_-]+$/.test(this.params.projectName) ? this.params.projectName : 'CocosGame';
    }
    getExecutableNameOrDefault() {
        const en = this.params.executableName;
        return en ? en : this.projectNameASCII();
    }
    async executeTemplateTask(tasks) {
        if (tasks.appendFile) {
            await Promise.all(tasks.appendFile.map((task) => {
                const dest = utils_1.cchelper.replaceEnvVariables(task.to);
                fs.ensureDirSync(ps.dirname(dest));
                return fs.copy(ps.join(utils_1.Paths.nativeRoot, task.from), dest);
            }));
            delete tasks.appendFile;
        }
        const replaceFilesDelay = {};
        if (tasks.projectReplaceProjectName) {
            const cmd = tasks.projectReplaceProjectName;
            cmd.files.forEach((file) => {
                const fp = utils_1.cchelper.join(this.paths.buildDir, file);
                replaceFilesDelay[fp] = replaceFilesDelay[fp] || [];
                replaceFilesDelay[fp].push({
                    reg: cmd.srcProjectName,
                    content: this.params.projectName,
                });
            });
            delete tasks.projectReplaceProjectName;
        }
        if (tasks.projectReplaceProjectNameASCII) {
            const cmd = tasks.projectReplaceProjectNameASCII;
            if (cmd.srcProjectName !== this.projectNameASCII()) {
                cmd.files.forEach((file) => {
                    const fp = utils_1.cchelper.join(this.paths.buildDir, file);
                    replaceFilesDelay[fp] = replaceFilesDelay[fp] || [];
                    replaceFilesDelay[fp].push({
                        reg: cmd.srcProjectName,
                        content: this.projectNameASCII(),
                    });
                });
            }
            delete tasks.projectReplaceProjectNameASCII;
        }
        if (tasks.projectReplacePackageName) {
            const cmd = tasks.projectReplacePackageName;
            const name = cmd.srcPackageName.replace(/\./g, '\\.');
            cmd.files.forEach((file) => {
                const fp = utils_1.cchelper.join(this.paths.buildDir, file);
                replaceFilesDelay[fp] = replaceFilesDelay[fp] || [];
                replaceFilesDelay[fp].push({
                    reg: name,
                    content: this.params.platformParams.packageName,
                });
            });
            delete tasks.projectReplacePackageName;
        }
        for (const fullpath in replaceFilesDelay) {
            const cfg = replaceFilesDelay[fullpath];
            await utils_1.cchelper.replaceInFile(cfg.map((x) => {
                return { reg: x.reg, text: x.content };
            }), fullpath);
        }
        if (Object.keys(tasks).length > 0) {
            for (const f in tasks) {
                console.error(`command "${f}" is not parsed in ${PackageNewConfig}`);
            }
        }
    }
    async generateCMakeConfig() {
        // 添加一些 cmake 配置到 cfg.cmake
        const file = ps.join(this.paths.nativePrjDir, 'cfg.cmake');
        let content = '';
        const config = this.params.cMakeConfig;
        Object.keys(config).forEach((key) => {
            // convert boolean to CMake option.
            if (typeof config[key] === 'boolean') {
                config[key] = `set(${key} ${config[key] ? 'ON' : 'OFF'})`;
            }
        });
        Object.keys(config).forEach((key) => {
            if (typeof config[key] !== 'string') {
                console.error(`cMakeConfig.${key} is not a string, "${config[key]}"`);
            }
            else {
                content += config[key] + '\n';
            }
        });
        console.debug(`generateCMakeConfig, ${JSON.stringify(config)}`);
        await fs.outputFile(file, content);
    }
    appendCmakeCommonArgs(args) {
        args.push(`-DRES_DIR="${utils_1.cchelper.fixPath(this.paths.buildDir)}"`);
        args.push(`-DAPP_NAME="${this.params.projectName}"`);
        args.push(`-DLAUNCH_TYPE="${this.buildType}"`);
        if (this.params.platformParams.skipUpdateXcodeProject) {
            args.push(`-DCMAKE_SUPPRESS_REGENERATION=ON`);
        }
    }
    /**
     * 加密脚本，加密后，会修改 cmake 参数，因而需要再次执行 cmake 配置文件的生成
     * @returns
     */
    async encryptScripts() {
        if (!this.params.encrypted) {
            return;
        }
        if (!this.params.xxteaKey) {
            throw new Error('Encryption Key can not be empty');
        }
        console.debug('Start encrypte scripts...');
        // native 加密步骤(1/3)：生成完工程所有文件添加 cmake 配置
        if (this.params.encrypted) {
            this.params.cMakeConfig.XXTEAKEY = `set(XXTEAKEY "${this.params.xxteaKey}")`;
        }
        const backupPath = ps.join(this.paths.buildDir, 'script-backup');
        fs.ensureDirSync(backupPath);
        fs.emptyDirSync(backupPath);
        const allBundleConfigs = await (0, globby_1.globby)([
            ps.join(this.paths.buildAssetsDir, 'assets/*/cc.config*.json'),
            ps.join(this.paths.buildAssetsDir, 'remote/*/cc.config*.json'),
        ]);
        for (const configPath of allBundleConfigs) {
            const config = await fs.readJSON(configPath);
            // native 加密步骤(2/3)：加密的标志位，需要写入到 bundle 的 config.json 内运行时需要
            const version = configPath.match(/\/cc.config(.*).json/)[1];
            const scriptDest = ps.join(ps.dirname(configPath), `index${version}.js`);
            let content = fs.readFileSync(scriptDest, 'utf8');
            if (this.params.compressZip) {
                content = (0, zlib_1.gzipSync)(content);
                content = xxtea.encrypt(content, xxtea.toBytes(this.params.xxteaKey));
            }
            else {
                content = xxtea.encrypt(xxtea.toBytes(content), xxtea.toBytes(this.params.xxteaKey));
            }
            const newScriptDest = ps.join(ps.dirname(scriptDest), ps.basename(scriptDest, ps.extname(scriptDest)) + '.jsc');
            fs.writeFileSync(newScriptDest, content);
            config.encrypted = true;
            fs.writeJSONSync(configPath, config);
            fs.copySync(scriptDest, ps.join(backupPath, ps.relative(this.paths.buildAssetsDir, scriptDest)));
            fs.removeSync(scriptDest);
        }
        await this.generateCMakeConfig();
        console.debug('Encrypt scripts success');
    }
    /**
     * 解析、执行 cocos-template.json 模板任务
     */
    async executeCocosTemplateTask() {
        const templateTaskMap = await fs.readJSON(ps.join(this.paths.nativeTemplateDirInCocos, PackageNewConfig));
        for (const templateTask of Object.values(templateTaskMap)) {
            await this.executeTemplateTask(templateTask);
        }
    }
}
exports.default = NativePackTool;
// cocos.compile.json 
class CocosParams {
    platformParams;
    debug;
    projectName;
    cmakePath;
    platform;
    platformName;
    executableName;
    /**
     * engine root
     */
    enginePath;
    /**
     * native engine root
     */
    nativeEnginePath;
    /**
     * project path
     */
    projDir;
    /**
     * build/[platform]
     */
    buildDir;
    /**
     * @zh 构建资源路径
     * @en /build/[platform]/data
     */
    buildAssetsDir;
    /**
     * @zh 是否加密脚本
     * @en is encrypted
     */
    encrypted;
    /**
     * @zh 是否压缩脚本
     * @en is compress script
     */
    compressZip;
    /**
     * @zh 加密密钥
     * @en encrypt Key
     */
    xxteaKey;
    /**
     * @zh 是否为模拟器
     * @en is simulator
     */
    simulator;
    cMakeConfig = {
        CC_USE_GLES3: false,
        CC_USE_GLES2: true,
        USE_SERVER_MODE: 'set(USE_SERVER_MODE OFF)',
        NET_MODE: 'set(NET_MODE 0)',
        XXTEAKEY: '',
        CC_ENABLE_SWAPPY: false,
    };
    constructor(params) {
        this.buildAssetsDir = params.buildAssetsDir;
        this.projectName = params.projectName;
        this.debug = params.debug;
        this.cmakePath = params.cmakePath;
        this.platform = params.platform;
        this.platformName = params.platformName;
        this.enginePath = params.enginePath;
        this.nativeEnginePath = params.nativeEnginePath;
        this.projDir = params.projDir;
        this.buildDir = params.buildDir;
        this.xxteaKey = params.xxteaKey;
        this.encrypted = params.encrypted;
        this.compressZip = params.compressZip;
        this.executableName = params.executableName;
        Object.assign(this.cMakeConfig, params.cMakeConfig);
        this.platformParams = params.platformParams;
    }
}
exports.CocosParams = CocosParams;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGVmYXVsdC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2J1aWxkZXIvcGxhdGZvcm1zL25hdGl2ZS1jb21tb24vcGFjay10b29sL2Jhc2UvZGVmYXVsdC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBMkI7QUFDM0IsNkNBQStCO0FBQy9CLG9DQUEyQztBQUUzQywrQkFBZ0M7QUFFaEMsbUNBQWdDO0FBQ2hDLE1BQU0sS0FBSyxHQUFHLE9BQU8sQ0FBQyxZQUFZLENBQUMsQ0FBQztBQUVwQyxNQUFNLGdCQUFnQixHQUFHLDZCQUE2QixDQUFDO0FBSXZELE1BQU0scUJBQXFCLEdBQUcsS0FBSyxDQUFDO0FBWXBDLE1BQThCLGNBQWM7SUFHeEMsZUFBZTtJQUNmLEtBQUssQ0FBUztJQUNkLG9CQUFvQjtJQUNwQixTQUFTLEdBQWEsRUFBRSxDQUFDO0lBRXpCLGdCQUFnQjtJQUNoQixNQUFNLENBQUMsR0FBVyxFQUFFLEtBQVU7UUFDMUIsT0FBTyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsR0FBRyxLQUFLLENBQUM7SUFDN0IsQ0FBQztJQUVELElBQUksQ0FBQyxNQUEyQjtRQUM1QixJQUFJLENBQUMsTUFBTSxHQUFHLElBQUksV0FBVyxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQ3RDLElBQUksQ0FBQyxLQUFLLEdBQUcsSUFBSSxhQUFLLENBQUMsTUFBTSxDQUFDLENBQUM7UUFFL0IsSUFBSSxDQUFDLE1BQU0sQ0FBQyxZQUFZLEVBQUUsSUFBSSxDQUFDLEtBQUssQ0FBQyx3QkFBd0IsQ0FBQyxDQUFDO1FBQy9ELElBQUksQ0FBQyxNQUFNLENBQUMsWUFBWSxFQUFFLElBQUksQ0FBQyxLQUFLLENBQUMsY0FBYyxDQUFDLENBQUM7UUFDckQsSUFBSSxDQUFDLE1BQU0sQ0FBQyxjQUFjLEVBQUUsSUFBSSxDQUFDLE1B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LE1BQU0sQ0FBQyxPQUFPLENBQUM7UUFDOUIsSUFBSSxDQUFDLFFBQVEsR0FBRyxNQUFNLENBQUMsUUFBUSxDQUFDO1FBQ2hDLElBQUksQ0FBQyxRQUFRLEdBQUcsTUFBTSxDQUFDLFFBQVEsQ0FBQztRQUNoQyxJQUFJLENBQUMsU0FBUyxHQUFHLE1BQU0sQ0FBQyxTQUFTLENBQUM7UUFDbEMsSUFBSSxDQUFDLFdBQVcsR0FBRyxNQUFNLENBQUMsV0FBVyxDQUFDO1FBQ3RDLElBQUksQ0FBQyxjQUFjLEdBQUcsTUFBTSxDQUFDLGNBQWMsQ0FBQztRQUM1QyxNQUFNLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLFdBQVcsQ0FBQyxDQUFDO1FBQ3BELElBQUksQ0FBQyxjQUFjLEdBQUcsTUFBTSxDQUFDLGNBQWMsQ0FBQztJQUNoRCxDQUFDO0NBQ0o7QUEvRUQsa0NBK0VDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0ICogYXMgcHMgZnJvbSAncGF0aCc7XG5pbXBvcnQgKiBhcyBmcyBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyBjY2hlbHBlciwgUGF0aHMgfSBmcm9tICcuLi91dGlscyc7XG5pbXBvcnQgeyBDb2Nvc1Byb2plY3RUYXNrcyB9IGZyb20gJy4vY29jb3NQcm9qZWN0VHlwZXMnO1xuaW1wb3J0IHsgZ3ppcFN5bmMgfSBmcm9tICd6bGliJztcbmltcG9ydCB7IElDTWFrZUNvbmZpZyB9IGZyb20gJy4uLy4uL3R5cGUnO1xuaW1wb3J0IHsgZ2xvYmJ5IH0gZnJvbSAnZ2xvYmJ5JztcbmNvbnN0IHh4dGVhID0gcmVxdWlyZSgneHh0ZWEtbm9kZScpO1xuXG5jb25zdCBQYWNrYWdlTmV3Q29uZmlnID0gJ2NvY29zLXByb2plY3QtdGVtcGxhdGUuanNvbic7XG5cbmV4cG9ydCB0eXBlIEludGVybmFsTmF0aXZlUGxhdGZvcm0gPSAnbWFjJyB8ICdhbmRyb2lkJyB8ICd3aW5kb3dzJyB8ICdpb3MnO1xuXG5jb25zdCBFcnJvckNvZGVJbmNvbXBhdGlibGUgPSAxNTAwNDtcblxuZXhwb3J0IGludGVyZmFjZSBJTmF0aXZlUGxhdGZvcm1PcHRpb25zIHtcbiAgICBleHRlbmRzPzogSW50ZXJuYWxOYXRpdmVQbGF0Zm9ybSwgLy/kvKDlhaXnu6fmib/nmoTlubPlj7DvvIzlsIbkvJrnu6fmib/lt7LmnInlubPlj7Dms6jlhoznmoTkuIDkupvku6PnoIFcbiAgICBvdmVyd3JpdGU/OiBJbnRlcm5hbE5hdGl2ZVBsYXRmb3JtLCAvL+S8oOWFpee7p+aJv+S9huWmguaenOacieWQjOWQjeeahOaWueazleetieS8muWkjeWGmeW5s+WPsO+8jOWwhuS8mue7p+aJv+W3suacieW5s+WPsOazqOWGjOeahOS4gOS6m+S7o+eggVxuICAgIGNyZWF0ZTogKCkgPT4gUHJvbWlzZTxib29sZWFuPjtcbiAgICBnZW5yYXRlOiAoKSA9PiBQcm9taXNlPGJvb2xlYW4+O1xuICAgIG1ha2U/OiAoKSA9PiBQcm9taXNlPGJvb2xlYW4+O1xuICAgIHJ1bj86ICgpID0+IFByb21pc2U8Ym9vbGVhbj47XG4gICAgaW5pdDogKHBhcmFtczogQ29jb3NQYXJhbXM8T2JqZWN0PikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGRlZmF1bHQgYWJzdHJhY3QgY2xhc3MgTmF0aXZlUGFja1Rvb2wge1xuICAgIC8vIOS8oOWFpeeahOaJk+WMheWPguaVsFxuICAgIGRlY2xhcmUgcGFyYW1zOiBDb2Nvc1BhcmFtczxPYmplY3Q+O1xuICAgIC8vIOaUtumbhuWIneWni+WMlueahOS4gOS6m+i3r+W+hOS/oeaBr1xuICAgIHBhdGhzITogUGF0aHM7XG4gICAgLy8g5a2Y5YKo6LCD55SoIGNtYWtlIOeahOWRveS7pOihjOWPguaVsFxuICAgIGNtYWtlQXJnczogc3RyaW5nW10gPSBbXTtcblxuICAgIC8vIOiuvue9ruWRveS7pOihjOiwg+eUqOaXtueahOeOr+Wig+WPguaVsFxuICAgIHNldEVudihrZXk6IHN0cmluZywgdmFsdWU6IGFueSkge1xuICAgICAgICBwcm9jZXNzLmVudltrZXldID0gdmFsdWU7XG4gICAgfVxuXG4gICAgaW5pdChwYXJhbXM6IENvY29zUGFyYW1zPE9iamVjdD4pIHtcbiAgICAgICAgdGhpcy5wYXJhbXMgPSBuZXcgQ29jb3NQYXJhbXMocGFyYW1zKTtcbiAgICAgICAgdGhpcy5wYXRocyA9IG5ldyBQYXRocyhwYXJhbXMpO1xuXG4gICAgICAgIHRoaXMuc2V0RW52KCdOQVRJVkVfRElSJywgdGhpcy5wYXRocy5wbGF0Zm9ybVRlbXBsYXRlRGlySW5QcmopO1xuICAgICAgICB0aGlzLnNldEVudignQ09NTU9OX0RJUicsIHRoaXMucGF0aHMuY29tbW9uRGlySW5QcmopO1xuICAgICAgICB0aGlzLnNldEVudignUFJPSkVDVF9OQU1FJywgdGhpcy5wYXJhbXMucHJvamVjdE5hbWUpO1xuICAgIH1cblxuICAgIHByb3RlY3RlZCBwYXJzZVZlcnNpb24oY29udGVudDogc3RyaW5nLCBrZXk6IHN0cmluZywgZGVmOiBudW1iZXIpOiBudW1iZXIge1xuICAgICAgICBjb25zdCByZWdleHAgPSBuZXcgUmVnRXhwKGAke2tleX09KC4qKWApO1xuICAgICAgICBjb25zdCByID0gY29udGVudC5tYXRjaChyZWdleHApO1xuICAgICAgICBpZiAoIXIpIHsgcmV0dXJuIGRlZjsgfVxuICAgICAgICBjb25zdCB2ID0gTnVtYmVyLnBhcnNlSW50KHJbMV0sIDEwKTtcbiAgICAgICAgcmV0dXJuIE51bWJlci5pc05hTih2KSA/IGRlZiA6IHY7XG4gICAgfVxuXG4gICAgcHJvdGVjdGVkIGFzeW5jIGNvcHlDb21tb25UZW1wbGF0ZSgpIHtcbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKHBzLmpvaW4odGhpcy5wYXRocy5jb21tb25EaXJJblByaiwgJ0NNYWtlTGlzdHMudHh0JykpKSB7XG4gICAgICAgICAgICBhd2FpdCBmcy5jb3B5KHRoaXMucGF0aHMuY29tbW9uRGlySW5Db2NvcywgdGhpcy5wYXRocy5jb21tb25EaXJJblByaiwgeyBvdmVyd3JpdGU6IGZhbHNlIH0pO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBnZXQgcHJvakVuZ2luZVZlcnNpb25QYXRoKCkge1xuICAgICAgICByZXR1cm4gcHMuam9pbih0aGlzLnBhdGhzLmNvbW1vbkRpckluUHJqLCAnY29jb3MtdmVyc2lvbi5qc29uJyk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfZGVidWdJbmZvOiBhbnkgPSBudWxsO1xuICAgIHByaXZhdGUgZ2V0IERlYnVnSW5mb3MoKTogeyBba2V5OiBudW1iZXJdOiBzdHJpbmcgfSB7XG4gICAgICAgIGlmICghdGhpcy5fZGVidWdJbmZvKSB7XG4gICAgICAgICAgICB0aGlzLl9kZWJ1Z0luZm8gPSByZXF1aXJlKHBzLmpvaW4oUGF0aHMuZW5naW5lUGF0aCwgJ0RlYnVnSW5mb3MuanNvbicpKTtcbiAgICAgICAgICAgIGlmICghdGhpcy5fZGVidWdJbmZvKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgRmFpbGVkIHRvIGxvYWQgRGVidWdJbmZvcy5qc29uYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHRoaXMuX2RlYnVnSW5mbztcbiAgICB9XG5cbiAgICBwcml2YXRlIF92ZXJzaW9uUGFyc2VyOiBhbnkgPSBudWxsO1xuICAgIHByaXZhdGUgZ2V0IHZlcnNpb25QYXJzZXIoKSB7XG4gICAgICAgIGlmICghdGhpcy5fdmVyc2lvblBhcnNlcikge1xuICAgICAgICAgICAgY29uc3Qgc2NyaXB0UGF0aCA9IHBzLmpvaW4oUGF0aHMuZW5naW5lUGF0aCwgJ25hdGl2ZS9jbWFrZS9zY3JpcHRzL3BsdWdpbl9zdXBwb3J0L3BsdWdpbl9jZmcuanMnKTtcbiAgICAgICAgICAgIHRoaXMuX3ZlcnNpb25QYXJzZXIgPSByZXF1aXJlKHNjcmlwdFBhdGgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLl92ZXJzaW9uUGFyc2VyO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIERlYnVnIC8gUmVsZWFzZVxuICAgICAqL1xuICAgIHByb3RlY3RlZCBnZXQgYnVpbGRUeXBlKCk6IHN0cmluZyB7XG4gICAgICAgIHJldHVybiB0aGlzLnBhcmFtcy5kZWJ1ZyA/ICdEZWJ1ZycgOiAnUmVsZWFzZSc7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICogUmVhZCB2ZXJzaW9uIG51bWJlciBmcm9tIGNvY29zLXZlcnNpb24uanNvblxuICAgICAqL1xuICAgIHByb3RlY3RlZCB0cnlSZWFkUHJvamVjdFRlbXBsYXRlVmVyc2lvbigpOiB7IHZlcnNpb246IHN0cmluZywgc2tpcENoZWNrOiBib29sZWFuIHwgdW5kZWZpbmVkIH0gfCBudWxsIHtcbiAgICAgICAgY29uc3QgdmVyc2lvbkpzb25QYXRoID0gdGhpcy5wcm9qRW5naW5lVmVyc2lvblBhdGg7XG4gICAgICAgIGlmICghZnMuZXhpc3RzU3luYyh2ZXJzaW9uSnNvblBhdGgpKSB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgd2FybmluZzogJHt2ZXJzaW9uSnNvblBhdGh9IG5vdCBleGlzdHNgKTtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBjb250ZW50ID0gZnMucmVhZEpzb25TeW5jKHZlcnNpb25Kc29uUGF0aCk7XG4gICAgICAgICAgICBpZiAoY29udGVudC52ZXJzaW9uID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBGaWVsZCAndmVyc2lvbicgbWlzc2luZyBpbiAke3ZlcnNpb25Kc29uUGF0aH1gKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiBjb250ZW50O1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGBGYWlsZWQgdG8gcmVhZCBqc29uIGZpbGUgJHt2ZXJzaW9uSnNvblBhdGh9YCk7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIFJlYWQgcGFja2FnZS5qc29uIGZpbGUgaW4gdGhlIHJvb3QgZm9sZGVyIGFuZCByZXR1cm4gdGhlIHZlcnNpb24gZmllbGQuIFxuICAgICAqL1xuICAgIHByb3RlY3RlZCB0cnlHZXRFbmdpbmVWZXJzaW9uKCk6IHN0cmluZyB8IG51bGwge1xuICAgICAgICBjb25zdCBwa2dKU09OID0gcHMuam9pbihQYXRocy5lbmdpbmVQYXRoLCAncGFja2FnZS5qc29uJyk7XG4gICAgICAgIGlmICghZnMuZXhpc3RzU3luYyhwa2dKU09OKSkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgRmFpbGVkIHRvIHJlYWQgZmlsZSAke3BrZ0pTT059YCk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZnMucmVhZEpzb25TeW5jKHBrZ0pTT04pLnZlcnNpb24gfHwgJzMuNi4wJztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBWZXJzaW9uIGNvbmRpdGlvbiBmcm9tIGNvbXBhdGliaWxpdHktaW5mby5qc29uIGZvciBjdXJyZW50IHBsYXRmb3JtLlxuICAgICAqL1xuICAgIHByb3RlY3RlZCB0cnlHZXRDb21wYXRpYmlsaXR5SW5mbygpOiBzdHJpbmcgfCBudWxsIHtcbiAgICAgICAgY29uc3QgY29tcEluZm8gPSBwcy5qb2luKFBhdGhzLmVuZ2luZVBhdGgsICd0ZW1wbGF0ZXMvY29tcGF0aWJpbGl0eS1pbmZvLmpzb24nKTtcbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKGNvbXBJbmZvKSkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgJHtjb21wSW5mb30gZG9lcyBub3QgZXhpc3RgKTtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGpzb24gPSBmcy5yZWFkSnNvblN5bmMoY29tcEluZm8pO1xuICAgICAgICBpZiAoIWpzb24ubmF0aXZlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGAke2NvbXBJbmZvfSBkb2VzIG5vdCBjb250YWluIFwibmF0aXZlXCIgZmllbGRgKTtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG5hdGl2ZSA9IGpzb24ubmF0aXZlO1xuICAgICAgICBjb25zdCBkZWZhdWx0Q2ZnID0gbmF0aXZlLmRlZmF1bHQ7XG4gICAgICAgIGlmICghZGVmYXVsdENmZykge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgJHtjb21wSW5mb30gZG9lcyBub3QgY29udGFpbiBcIm5hdGl2ZS5kZWZhdWx0XCIgZmllbGRgKTtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHBsdCA9IHRoaXMucGFyYW1zLnBsYXRmb3JtO1xuICAgICAgICBpZiAoIW5hdGl2ZVtwbHRdKSB7XG4gICAgICAgICAgICByZXR1cm4gZGVmYXVsdENmZztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbmF0aXZlW3BsdF07XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBjb21tb25EaXJBcmVJZGVudGljYWwoKTogYm9vbGVhbiB7XG4gICAgICAgIGNvbnN0IGNvbW1vblNyYyA9IHRoaXMucGF0aHMuY29tbW9uRGlySW5Db2NvcztcbiAgICAgICAgY29uc3QgY29tbW9uRHN0ID0gdGhpcy5wYXRocy5jb21tb25EaXJJblByajtcbiAgICAgICAgY29uc3QgY29tcEZpbGUgPSAoc3JjOiBzdHJpbmcsIGRzdDogc3RyaW5nKTogYm9vbGVhbiA9PiB7XG4gICAgICAgICAgICBjb25zdCBsaW5lc1NyYzogc3RyaW5nW10gPSBmcy5yZWFkRmlsZVN5bmMoc3JjKS50b1N0cmluZygndXRmOCcpLnNwbGl0KCdcXG4nKS5tYXAoKGxpbmUpID0+IGxpbmUudHJpbSgpKTtcbiAgICAgICAgICAgIGNvbnN0IGxpbmVzRHN0OiBzdHJpbmdbXSA9IGZzLnJlYWRGaWxlU3luYyhkc3QpLnRvU3RyaW5nKCd1dGY4Jykuc3BsaXQoJ1xcbicpLm1hcCgobGluZSkgPT4gbGluZS50cmltKCkpO1xuICAgICAgICAgICAgcmV0dXJuIGxpbmVzU3JjLmxlbmd0aCA9PT0gbGluZXNEc3QubGVuZ3RoICYmIGxpbmVzU3JjLmV2ZXJ5KChsaW5lLCBpbmRleCkgPT4gbGluZSA9PT0gbGluZXNEc3RbaW5kZXhdKTtcbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgY29tcEZpbGVzID0gWydDbGFzc2VzL0dhbWUuaCcsICdDbGFzc2VzL0dhbWUuY3BwJ107XG4gICAgICAgIGZvciAoY29uc3QgZiBvZiBjb21wRmlsZXMpIHtcbiAgICAgICAgICAgIGNvbnN0IHNyY0ZpbGUgPSBwcy5qb2luKGNvbW1vblNyYywgZik7XG4gICAgICAgICAgICBjb25zdCBkc3RGaWxlID0gcHMuam9pbihjb21tb25Ec3QsIGYpO1xuICAgICAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKGRzdEZpbGUpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoIWZzLmV4aXN0c1N5bmMoc3JjRmlsZSkpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oYCR7Zn0gbm90IGV4aXN0cyBpbiAke2NvbW1vblNyY31gKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICghY29tcEZpbGUoc3JjRmlsZSwgZHN0RmlsZSkpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgRmlsZSAke2RzdEZpbGV9IGRpZmZlcnMgZnJvbSAke3NyY0ZpbGV9YCk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHByaXZhdGUgc2tpcFZlcnNpb25DaGVjayA9IGZhbHNlO1xuICAgIC8qKlxuICAgICAqIFRoZSBlbmdpbmUgdmVyc2lvbiB1c2VkIHRvIGdlbmVyYXRlIHRoZSAnbmF0aXZlLycgZm9sZGVyIHNob3VsZCBtYXRjaCB0aGUgXG4gICAgICogY29uZGl0aW9uIHdyaXR0ZW4gaW4gdGhlICdjb21wYXRpYmlsaXR5LWluZm8uanNvbicgZmlsZS5cbiAgICAgKi9cbiAgICBwcml2YXRlIHZhbGlkYXRlVGVtcGxhdGVWZXJzaW9uKCk6IGJvb2xlYW4ge1xuICAgICAgICBjb25zb2xlLmxvZyhgQ2hlY2tpbmcgdGVtcGxhdGUgdmVyc2lvbi4uLmApO1xuICAgICAgICBjb25zdCBlbmdpbmVWZXJzaW9uID0gdGhpcy50cnlHZXRFbmdpbmVWZXJzaW9uKCk7XG4gICAgICAgIGNvbnN0IHByb2pFbmdpbmVWZXJzaW9uT2JqID0gdGhpcy50cnlSZWFkUHJvamVjdFRlbXBsYXRlVmVyc2lvbigpO1xuICAgICAgICBpZiAocHJvakVuZ2luZVZlcnNpb25PYmogPT09IG51bGwpIHtcbiAgICAgICAgICAgIGlmICh0aGlzLmNvbW1vbkRpckFyZUlkZW50aWNhbCgpKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coYFRoZSBmaWxlcyB1bmRlciBjb21tb24vQ2xhc3NlcyBkaXJlY3RvcnkgYXJlIGlkZW50aWNhbCB3aXRoIHRoZSBvbmVzIGluIHRoZSB0ZW1wbGF0ZS4gQXBwZW5kIHZlcnNpb24gZmlsZSB0byB0aGUgcHJvamVjdC5gKTtcbiAgICAgICAgICAgICAgICB0aGlzLndyaXRlRW5naW5lVmVyc2lvbigpO1xuICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgRXJyb3IgY29kZSAke0Vycm9yQ29kZUluY29tcGF0aWJsZX0sICR7dGhpcy5EZWJ1Z0luZm9zW0Vycm9yQ29kZUluY29tcGF0aWJsZV19YCk7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdmVyc2lvblJhbmdlID0gdGhpcy50cnlHZXRDb21wYXRpYmlsaXR5SW5mbygpO1xuICAgICAgICBjb25zdCBwcm9qRW5naW5lVmVyc2lvbiA9IHByb2pFbmdpbmVWZXJzaW9uT2JqPy52ZXJzaW9uO1xuICAgICAgICBpZiAoIXZlcnNpb25SYW5nZSkge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKGBJZ25vcmUgdmVyc2lvbiByYW5nZSBjaGVja2ApO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHByb2pFbmdpbmVWZXJzaW9uT2JqLnNraXBDaGVjayA9PT0gdHJ1ZSkge1xuICAgICAgICAgICAgY29uc29sZS5sb2coYFNraXAgdmVyc2lvbiByYW5nZSBjaGVjayBieSBwcm9qZWN0YCk7XG4gICAgICAgICAgICB0aGlzLnNraXBWZXJzaW9uQ2hlY2sgPSB0cnVlO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY29uZCA9IHRoaXMudmVyc2lvblBhcnNlci5wYXJzZSh2ZXJzaW9uUmFuZ2UpO1xuICAgICAgICBpZiAoIWNvbmQpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjb25kLm1hdGNoKHByb2pFbmdpbmVWZXJzaW9uKSkge1xuXG4gICAgICAgICAgICBjb25zdCBuZXdlclRoYW5FbmdpbmVWZXJzaW9uID0gdGhpcy52ZXJzaW9uUGFyc2VyLnBhcnNlKGA+JHtlbmdpbmVWZXJzaW9ufWApO1xuICAgICAgICAgICAgaWYgKG5ld2VyVGhhbkVuZ2luZVZlcnNpb24ubWF0Y2gocHJvakVuZ2luZVZlcnNpb24pKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coYHdhcm5pbmc6ICR7cHJvakVuZ2luZVZlcnNpb259IGlzIG5ld2VyIHRoYW4gZW5naW5lIHZlcnNpb24gJHtlbmdpbmVWZXJzaW9ufWApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgY29uc29sZS5lcnJvcihgJ25hdGl2ZS8nIGZvbGRlciB3YXMgZ2VuZXJhdGVkIGJ5ICR7cHJvakVuZ2luZVZlcnNpb259IHdoaWNoIGlzIGluY29tcGF0aWJsZSB3aXRoICR7ZW5naW5lVmVyc2lvbn0sIGNvbmRpdGlvbjogJyR7dmVyc2lvblJhbmdlfSdgKTtcbiAgICAgICAgY29uc29sZS5lcnJvcihgJHt0aGlzLkRlYnVnSW5mb3NbRXJyb3JDb2RlSW5jb21wYXRpYmxlXX1gKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIFV0aWxpdHkgZnVuY3Rpb24gdG8gY2hlY2sgaWYgYSBmaWxlIGV4aXN0cyBkc3QgYXMgaW4gc3JjLlxuICAgICAqL1xuICAgIHByb3RlY3RlZCB2YWxpZGF0ZURpcmVjdG9yeShzcmM6IHN0cmluZywgZHN0OiBzdHJpbmcsIG1pc3NpbmdEaXJzOiBzdHJpbmdbXSkge1xuICAgICAgICBpZiAoIWZzLmV4aXN0c1N5bmMoZHN0KSkge1xuICAgICAgICAgICAgbWlzc2luZ0RpcnMucHVzaChkc3QpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHN0ID0gZnMuc3RhdFN5bmMoc3JjKTtcbiAgICAgICAgaWYgKCFzdC5pc0RpcmVjdG9yeSgpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbGlzdCA9IGZzLnJlYWRkaXJTeW5jKHNyYyk7XG4gICAgICAgIGZvciAoY29uc3QgZiBvZiBsaXN0KSB7XG4gICAgICAgICAgICBpZiAoZi5zdGFydHNXaXRoKCcuJykpIGNvbnRpbnVlO1xuICAgICAgICAgICAgdGhpcy52YWxpZGF0ZURpcmVjdG9yeShwcy5qb2luKHNyYywgZiksIHBzLmpvaW4oZHN0LCBmKSwgbWlzc2luZ0RpcnMpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICogIENoZWNrIGZpbGVzIHVuZGVyIGBuYXRpdmUvZW5naW5lL3BsYXRmb3JtYCBmb2xkZXJcbiAgICAgKi9cbiAgICBwcm90ZWN0ZWQgdmFsaWRhdGVQbGF0Zm9ybURpcmVjdG9yeShtaXNzaW5nOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgICAgICBjb25zb2xlLmxvZyhgVmFsaWRhdGluZyBwbGF0Zm9ybSBzb3VyY2UgY29kZSBkaXJlY3Rvcmllcy4uLmApO1xuICAgICAgICBjb25zdCBzcmNEaXIgPSBwcy5qb2luKHRoaXMucGF0aHMubmF0aXZlVGVtcGxhdGVEaXJJbkNvY29zLCB0aGlzLnBhcmFtcy5wbGF0Zm9ybSk7XG4gICAgICAgIGNvbnN0IGRzdERpciA9IHRoaXMucGF0aHMucGxhdGZvcm1UZW1wbGF0ZURpckluUHJqO1xuICAgICAgICB0aGlzLnZhbGlkYXRlRGlyZWN0b3J5KHNyY0RpciwgZHN0RGlyLCBtaXNzaW5nKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBhbnkgZmlsZSByZW1vdmVkIGZyb20gdGhlICduYXRpdmUvJyBmb2xkZXJcbiAgICAgKi9cbiAgICBwcml2YXRlIHZhbGlkYXRlVGVtcGxhdGVDb25zaXN0ZW5jeSgpIHtcbiAgICAgICAgY29uc29sZS5sb2coYFZhbGlkYXRpbmcgdGVtcGxhdGUgY29uc2lzdGVuY3kuLi5gKTtcbiAgICAgICAgY29uc3QgY29tbW9uU3JjID0gdGhpcy5wYXRocy5jb21tb25EaXJJbkNvY29zO1xuICAgICAgICBjb25zdCBjb21tb25Ec3QgPSB0aGlzLnBhdGhzLmNvbW1vbkRpckluUHJqO1xuICAgICAgICBjb25zdCBtaXNzaW5nRGlyczogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgLy8gdmFsaWRhdGUgY29tbW9uIGRpcmVjdG9yeVxuICAgICAgICB0aGlzLnZhbGlkYXRlRGlyZWN0b3J5KGNvbW1vblNyYywgY29tbW9uRHN0LCBtaXNzaW5nRGlycyk7XG4gICAgICAgIHRoaXMudmFsaWRhdGVQbGF0Zm9ybURpcmVjdG9yeShtaXNzaW5nRGlycyk7XG4gICAgICAgIGlmIChtaXNzaW5nRGlycy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgRm9sbG93aW5nIGZpbGVzIGFyZSBtaXNzaW5nYCk7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGYgb2YgbWlzc2luZ0RpcnMpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgICAke2Z9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgQ29uc2lkZXIgZml4IHRoZSBwcm9ibGVtIG9yIHJlbW92ZSB0aGUgZGlyZWN0b3J5YCk7XG4gICAgICAgICAgICBjb25zb2xlLmxvZygnVG8gYXZvaWQgdGhpcyB3YXJuaW5nLCBzZXQgZmllbGQgXFwnc2tpcENoZWNrXFwnIGluIGNvY29zLXZlcnNpb24uanNvbiB0byB0cnVlLicpO1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIC0gRW5zdXJlIHRoZSBlbmdpbmUgdmVyc2lvbiB1c2VkIHRvIGdlbmVyZXRlICduYXRpdmUvJyBmb2xkZXIgaXMgY29tcGF0aWJsZVxuICAgICAqICAgd2l0aCB0aGUgY3VycmVudCBlbmdpbmUgdmVyc2lvbi5cbiAgICAgKiAtIENoZWNrIGlmIGFueSBmaWxlIHVuZGVyIHRoZSAnbmF0aXZlLycgZm9sZGVyIGlzIHJlbW92ZWQuXG4gICAgICovXG4gICAgcHJvdGVjdGVkIHZhbGlkYXRlTmF0aXZlRGlyKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgaWYgKHRoaXMudmFsaWRhdGVUZW1wbGF0ZVZlcnNpb24oKSkge1xuICAgICAgICAgICAgICAgIGlmICghdGhpcy5za2lwVmVyc2lvbkNoZWNrICYmICF0aGlzLnZhbGlkYXRlVGVtcGxhdGVDb25zaXN0ZW5jeSgpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGBGYWlsZWQgdG8gdmFsaWRhdGUgXCJuYXRpdmVcIiBkaXJlY3RvcnlgKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihgRmFpbGVkIHRvIHZhbGlkYXRlIG5hdGl2ZSBkaXJlY3RvcnlgKTtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihlKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqIFdyaXRlIGNvY29zLXZlcnNpb24uanNvbiBpbnRvIG5hdGl2ZS9jb21tb24vY29jb3MtdmVyc2lvbi5qc29uXG4gICAgICovXG4gICAgcHJvdGVjdGVkIHdyaXRlRW5naW5lVmVyc2lvbigpIHtcbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKHRoaXMucHJvakVuZ2luZVZlcnNpb25QYXRoKSkge1xuICAgICAgICAgICAgZnMud3JpdGVKU09OKHRoaXMucHJvakVuZ2luZVZlcnNpb25QYXRoLCB7XG4gICAgICAgICAgICAgICAgdmVyc2lvbjogdGhpcy50cnlHZXRFbmdpbmVWZXJzaW9uKCksXG4gICAgICAgICAgICAgICAgc2tpcENoZWNrOiBmYWxzZSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJvdGVjdGVkIGFzeW5jIGNvcHlQbGF0Zm9ybVRlbXBsYXRlKCkge1xuICAgICAgICBpZiAoIWZzLmV4aXN0c1N5bmModGhpcy5wYXRocy5wbGF0Zm9ybVRlbXBsYXRlRGlySW5QcmopKSB7XG4gICAgICAgICAgICAvLyDmi7fotJ0gdGVtcGxhdGVzL+W5s+WPsC8g5paH5Lu25YiwIFwibmF0aXZlXCIg55uu5b2VXG4gICAgICAgICAgICBhd2FpdCBmcy5jb3B5KHBzLmpvaW4odGhpcy5wYXRocy5uYXRpdmVUZW1wbGF0ZURpckluQ29jb3MsIHRoaXMucGFyYW1zLnBsYXRmb3JtKSwgdGhpcy5wYXRocy5wbGF0Zm9ybVRlbXBsYXRlRGlySW5QcmosIHsgb3ZlcndyaXRlOiBmYWxzZSB9KTtcbiAgICAgICAgICAgIHRoaXMud3JpdGVFbmdpbmVWZXJzaW9uKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnZhbGlkYXRlTmF0aXZlRGlyKCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcm90ZWN0ZWQgcHJvamVjdE5hbWVBU0NJSSgpOiBzdHJpbmcge1xuICAgICAgICByZXR1cm4gL15bMC05YS16QS1aXy1dKyQvLnRlc3QodGhpcy5wYXJhbXMucHJvamVjdE5hbWUpID8gdGhpcy5wYXJhbXMucHJvamVjdE5hbWUgOiAnQ29jb3NHYW1lJztcbiAgICB9XG5cbiAgICBwcm90ZWN0ZWQgZ2V0RXhlY3V0YWJsZU5hbWVPckRlZmF1bHQoKTogc3RyaW5nIHtcbiAgICAgICAgY29uc3QgZW4gPSB0aGlzLnBhcmFtcy5leGVjdXRhYmxlTmFtZTtcbiAgICAgICAgcmV0dXJuIGVuID8gZW4gOiB0aGlzLnByb2plY3ROYW1lQVNDSUkoKTtcbiAgICB9XG5cbiAgICBwcm90ZWN0ZWQgYXN5bmMgZXhlY3V0ZVRlbXBsYXRlVGFzayh0YXNrczogQ29jb3NQcm9qZWN0VGFza3MpIHtcbiAgICAgICAgaWYgKHRhc2tzLmFwcGVuZEZpbGUpIHtcbiAgICAgICAgICAgIGF3YWl0IFByb21pc2UuYWxsKHRhc2tzLmFwcGVuZEZpbGUubWFwKCh0YXNrKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgZGVzdCA9IGNjaGVscGVyLnJlcGxhY2VFbnZWYXJpYWJsZXModGFzay50byk7XG4gICAgICAgICAgICAgICAgZnMuZW5zdXJlRGlyU3luYyhwcy5kaXJuYW1lKGRlc3QpKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gZnMuY29weShwcy5qb2luKFBhdGhzLm5hdGl2ZVJvb3QsIHRhc2suZnJvbSksIGRlc3QpO1xuICAgICAgICAgICAgfSkpO1xuICAgICAgICAgICAgZGVsZXRlIHRhc2tzLmFwcGVuZEZpbGU7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCByZXBsYWNlRmlsZXNEZWxheTogeyBba2V5OiBzdHJpbmddOiB7IHJlZzogc3RyaW5nLCBjb250ZW50OiBzdHJpbmcgfVtdIH0gPSB7fTtcblxuICAgICAgICBpZiAodGFza3MucHJvamVjdFJlcGxhY2VQcm9qZWN0TmFtZSkge1xuICAgICAgICAgICAgY29uc3QgY21kID0gdGFza3MucHJvamVjdFJlcGxhY2VQcm9qZWN0TmFtZTtcblxuICAgICAgICAgICAgY21kLmZpbGVzLmZvckVhY2goKGZpbGUpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBmcCA9IGNjaGVscGVyLmpvaW4odGhpcy5wYXRocy5idWlsZERpciwgZmlsZSk7XG4gICAgICAgICAgICAgICAgcmVwbGFjZUZpbGVzRGVsYXlbZnBdID0gcmVwbGFjZUZpbGVzRGVsYXlbZnBdIHx8IFtdO1xuICAgICAgICAgICAgICAgIHJlcGxhY2VGaWxlc0RlbGF5W2ZwXS5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgcmVnOiBjbWQuc3JjUHJvamVjdE5hbWUsXG4gICAgICAgICAgICAgICAgICAgIGNvbnRlbnQ6IHRoaXMucGFyYW1zLnByb2plY3ROYW1lLFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBkZWxldGUgdGFza3MucHJvamVjdFJlcGxhY2VQcm9qZWN0TmFtZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0YXNrcy5wcm9qZWN0UmVwbGFjZVByb2plY3ROYW1lQVNDSUkpIHtcbiAgICAgICAgICAgIGNvbnN0IGNtZCA9IHRhc2tzLnByb2plY3RSZXBsYWNlUHJvamVjdE5hbWVBU0NJSTtcbiAgICAgICAgICAgIGlmIChjbWQuc3JjUHJvamVjdE5hbWUgIT09IHRoaXMucHJvamVjdE5hbWVBU0NJSSgpKSB7XG4gICAgICAgICAgICAgICAgY21kLmZpbGVzLmZvckVhY2goKGZpbGUpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZnAgPSBjY2hlbHBlci5qb2luKHRoaXMucGF0aHMuYnVpbGREaXIsIGZpbGUpO1xuICAgICAgICAgICAgICAgICAgICByZXBsYWNlRmlsZXNEZWxheVtmcF0gPSByZXBsYWNlRmlsZXNEZWxheVtmcF0gfHwgW107XG4gICAgICAgICAgICAgICAgICAgIHJlcGxhY2VGaWxlc0RlbGF5W2ZwXS5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlZzogY21kLnNyY1Byb2plY3ROYW1lLFxuICAgICAgICAgICAgICAgICAgICAgICAgY29udGVudDogdGhpcy5wcm9qZWN0TmFtZUFTQ0lJKCksXG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZGVsZXRlIHRhc2tzLnByb2plY3RSZXBsYWNlUHJvamVjdE5hbWVBU0NJSTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0YXNrcy5wcm9qZWN0UmVwbGFjZVBhY2thZ2VOYW1lKSB7XG4gICAgICAgICAgICBjb25zdCBjbWQgPSB0YXNrcy5wcm9qZWN0UmVwbGFjZVBhY2thZ2VOYW1lO1xuICAgICAgICAgICAgY29uc3QgbmFtZSA9IGNtZC5zcmNQYWNrYWdlTmFtZS5yZXBsYWNlKC9cXC4vZywgJ1xcXFwuJyk7XG4gICAgICAgICAgICBjbWQuZmlsZXMuZm9yRWFjaCgoZmlsZSkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGZwID0gY2NoZWxwZXIuam9pbih0aGlzLnBhdGhzLmJ1aWxkRGlyLCBmaWxlKTtcbiAgICAgICAgICAgICAgICByZXBsYWNlRmlsZXNEZWxheVtmcF0gPSByZXBsYWNlRmlsZXNEZWxheVtmcF0gfHwgW107XG4gICAgICAgICAgICAgICAgcmVwbGFjZUZpbGVzRGVsYXlbZnBdLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICByZWc6IG5hbWUsXG4gICAgICAgICAgICAgICAgICAgIGNvbnRlbnQ6ICh0aGlzLnBhcmFtcy5wbGF0Zm9ybVBhcmFtcyBhcyBhbnkpLnBhY2thZ2VOYW1lISxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgZGVsZXRlIHRhc2tzLnByb2plY3RSZXBsYWNlUGFja2FnZU5hbWU7XG4gICAgICAgIH1cblxuICAgICAgICBmb3IgKGNvbnN0IGZ1bGxwYXRoIGluIHJlcGxhY2VGaWxlc0RlbGF5KSB7XG4gICAgICAgICAgICBjb25zdCBjZmcgPSByZXBsYWNlRmlsZXNEZWxheVtmdWxscGF0aF07XG4gICAgICAgICAgICBhd2FpdCBjY2hlbHBlci5yZXBsYWNlSW5GaWxlKGNmZy5tYXAoKHgpID0+IHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyByZWc6IHgucmVnLCB0ZXh0OiB4LmNvbnRlbnQgfTtcbiAgICAgICAgICAgIH0pLCBmdWxscGF0aCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoT2JqZWN0LmtleXModGFza3MpLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIGZvciAoY29uc3QgZiBpbiB0YXNrcykge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYGNvbW1hbmQgXCIke2Z9XCIgaXMgbm90IHBhcnNlZCBpbiAke1BhY2thZ2VOZXdDb25maWd9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcm90ZWN0ZWQgYXN5bmMgZ2VuZXJhdGVDTWFrZUNvbmZpZygpIHtcbiAgICAgICAgLy8g5re75Yqg5LiA5LqbIGNtYWtlIOmFjee9ruWIsCBjZmcuY21ha2VcbiAgICAgICAgY29uc3QgZmlsZSA9IHBzLmpvaW4odGhpcy5wYXRocy5uYXRpdmVQcmpEaXIsICdjZmcuY21ha2UnKTtcbiAgICAgICAgbGV0IGNvbnRlbnQgPSAnJztcbiAgICAgICAgY29uc3QgY29uZmlnID0gdGhpcy5wYXJhbXMuY01ha2VDb25maWc7XG4gICAgICAgIE9iamVjdC5rZXlzKGNvbmZpZykuZm9yRWFjaCgoa2V5OiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgIC8vIGNvbnZlcnQgYm9vbGVhbiB0byBDTWFrZSBvcHRpb24uXG4gICAgICAgICAgICBpZiAodHlwZW9mIGNvbmZpZ1trZXldID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICAgICAgICBjb25maWdba2V5XSA9IGBzZXQoJHtrZXl9ICR7Y29uZmlnW2tleV0gPyAnT04nIDogJ09GRid9KWA7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICBPYmplY3Qua2V5cyhjb25maWcpLmZvckVhY2goKGtleTogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGNvbmZpZ1trZXldICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYGNNYWtlQ29uZmlnLiR7a2V5fSBpcyBub3QgYSBzdHJpbmcsIFwiJHtjb25maWdba2V5XX1cImApO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb250ZW50ICs9IGNvbmZpZ1trZXldICsgJ1xcbic7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICBjb25zb2xlLmRlYnVnKGBnZW5lcmF0ZUNNYWtlQ29uZmlnLCAke0pTT04uc3RyaW5naWZ5KGNvbmZpZyl9YCk7XG4gICAgICAgIGF3YWl0IGZzLm91dHB1dEZpbGUoZmlsZSwgY29udGVudCk7XG4gICAgfVxuXG4gICAgcHJvdGVjdGVkIGFwcGVuZENtYWtlQ29tbW9uQXJncyhhcmdzOiBzdHJpbmdbXSkge1xuICAgICAgICBhcmdzLnB1c2goYC1EUkVTX0RJUj1cIiR7Y2NoZWxwZXIuZml4UGF0aCh0aGlzLnBhdGhzLmJ1aWxkRGlyKX1cImApO1xuICAgICAgICBhcmdzLnB1c2goYC1EQVBQX05BTUU9XCIke3RoaXMucGFyYW1zLnByb2plY3ROYW1lfVwiYCk7XG4gICAgICAgIGFyZ3MucHVzaChgLURMQVVOQ0hfVFlQRT1cIiR7dGhpcy5idWlsZFR5cGV9XCJgKTtcbiAgICAgICAgaWYgKCh0aGlzLnBhcmFtcy5wbGF0Zm9ybVBhcmFtcyBhcyBhbnkpLnNraXBVcGRhdGVYY29kZVByb2plY3QpIHtcbiAgICAgICAgICAgIGFyZ3MucHVzaChgLURDTUFLRV9TVVBQUkVTU19SRUdFTkVSQVRJT049T05gKTtcbiAgICAgICAgfVxuICAgIH1cblxuXG4gICAgLyoqXG4gICAgICog5Yqg5a+G6ISa5pys77yM5Yqg5a+G5ZCO77yM5Lya5L+u5pS5IGNtYWtlIOWPguaVsO+8jOWboOiAjOmcgOimgeWGjeasoeaJp+ihjCBjbWFrZSDphY3nva7mlofku7bnmoTnlJ/miJBcbiAgICAgKiBAcmV0dXJucyBcbiAgICAgKi9cbiAgICBwcm90ZWN0ZWQgYXN5bmMgZW5jcnlwdFNjcmlwdHMoKSB7XG4gICAgICAgIGlmICghdGhpcy5wYXJhbXMuZW5jcnlwdGVkKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoIXRoaXMucGFyYW1zLnh4dGVhS2V5KSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ0VuY3J5cHRpb24gS2V5IGNhbiBub3QgYmUgZW1wdHknKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zb2xlLmRlYnVnKCdTdGFydCBlbmNyeXB0ZSBzY3JpcHRzLi4uJyk7XG4gICAgICAgIC8vIG5hdGl2ZSDliqDlr4bmraXpqqQoMS8zKe+8mueUn+aIkOWujOW3peeoi+aJgOacieaWh+S7tua3u+WKoCBjbWFrZSDphY3nva5cbiAgICAgICAgaWYgKHRoaXMucGFyYW1zLmVuY3J5cHRlZCkge1xuICAgICAgICAgICAgdGhpcy5wYXJhbXMuY01ha2VDb25maWcuWFhURUFLRVkgPSBgc2V0KFhYVEVBS0VZIFwiJHt0aGlzLnBhcmFtcy54eHRlYUtleX1cIilgO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGJhY2t1cFBhdGggPSBwcy5qb2luKHRoaXMucGF0aHMuYnVpbGREaXIsICdzY3JpcHQtYmFja3VwJyk7XG4gICAgICAgIGZzLmVuc3VyZURpclN5bmMoYmFja3VwUGF0aCk7XG4gICAgICAgIGZzLmVtcHR5RGlyU3luYyhiYWNrdXBQYXRoKTtcblxuICAgICAgICBjb25zdCBhbGxCdW5kbGVDb25maWdzOiBzdHJpbmdbXSA9IGF3YWl0IGdsb2JieShbXG4gICAgICAgICAgICBwcy5qb2luKHRoaXMucGF0aHMuYnVpbGRBc3NldHNEaXIsICdhc3NldHMvKi9jYy5jb25maWcqLmpzb24nKSxcbiAgICAgICAgICAgIHBzLmpvaW4odGhpcy5wYXRocy5idWlsZEFzc2V0c0RpciwgJ3JlbW90ZS8qL2NjLmNvbmZpZyouanNvbicpLFxuICAgICAgICBdKTtcbiAgICAgICAgZm9yIChjb25zdCBjb25maWdQYXRoIG9mIGFsbEJ1bmRsZUNvbmZpZ3MpIHtcbiAgICAgICAgICAgIGNvbnN0IGNvbmZpZyA9IGF3YWl0IGZzLnJlYWRKU09OKGNvbmZpZ1BhdGgpO1xuXG4gICAgICAgICAgICAvLyBuYXRpdmUg5Yqg5a+G5q2l6aqkKDIvMynvvJrliqDlr4bnmoTmoIflv5fkvY3vvIzpnIDopoHlhpnlhaXliLAgYnVuZGxlIOeahCBjb25maWcuanNvbiDlhoXov5DooYzml7bpnIDopoFcbiAgICAgICAgICAgIGNvbnN0IHZlcnNpb24gPSBjb25maWdQYXRoLm1hdGNoKC9cXC9jYy5jb25maWcoLiopLmpzb24vKSFbMV07XG4gICAgICAgICAgICBjb25zdCBzY3JpcHREZXN0ID0gcHMuam9pbihwcy5kaXJuYW1lKGNvbmZpZ1BhdGgpLCBgaW5kZXgke3ZlcnNpb259LmpzYCk7XG4gICAgICAgICAgICBsZXQgY29udGVudDogYW55ID0gZnMucmVhZEZpbGVTeW5jKHNjcmlwdERlc3QsICd1dGY4Jyk7XG4gICAgICAgICAgICBpZiAodGhpcy5wYXJhbXMuY29tcHJlc3NaaXApIHtcbiAgICAgICAgICAgICAgICBjb250ZW50ID0gZ3ppcFN5bmMoY29udGVudCk7XG4gICAgICAgICAgICAgICAgY29udGVudCA9IHh4dGVhLmVuY3J5cHQoY29udGVudCwgeHh0ZWEudG9CeXRlcyh0aGlzLnBhcmFtcy54eHRlYUtleSkpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb250ZW50ID0geHh0ZWEuZW5jcnlwdCh4eHRlYS50b0J5dGVzKGNvbnRlbnQpLCB4eHRlYS50b0J5dGVzKHRoaXMucGFyYW1zLnh4dGVhS2V5KSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBuZXdTY3JpcHREZXN0ID0gcHMuam9pbihwcy5kaXJuYW1lKHNjcmlwdERlc3QpLCBwcy5iYXNlbmFtZShzY3JpcHREZXN0LCBwcy5leHRuYW1lKHNjcmlwdERlc3QpKSArICcuanNjJyk7XG4gICAgICAgICAgICBmcy53cml0ZUZpbGVTeW5jKG5ld1NjcmlwdERlc3QsIGNvbnRlbnQpO1xuXG4gICAgICAgICAgICBjb25maWcuZW5jcnlwdGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIGZzLndyaXRlSlNPTlN5bmMoY29uZmlnUGF0aCwgY29uZmlnKTtcblxuICAgICAgICAgICAgZnMuY29weVN5bmMoc2NyaXB0RGVzdCwgcHMuam9pbihiYWNrdXBQYXRoLCBwcy5yZWxhdGl2ZSh0aGlzLnBhdGhzLmJ1aWxkQXNzZXRzRGlyLCBzY3JpcHREZXN0KSkpO1xuICAgICAgICAgICAgZnMucmVtb3ZlU3luYyhzY3JpcHREZXN0KTtcbiAgICAgICAgfVxuICAgICAgICBhd2FpdCB0aGlzLmdlbmVyYXRlQ01ha2VDb25maWcoKTtcbiAgICAgICAgY29uc29sZS5kZWJ1ZygnRW5jcnlwdCBzY3JpcHRzIHN1Y2Nlc3MnKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDop6PmnpDjgIHmiafooYwgY29jb3MtdGVtcGxhdGUuanNvbiDmqKHmnb/ku7vliqFcbiAgICAgKi9cbiAgICBwcm90ZWN0ZWQgYXN5bmMgZXhlY3V0ZUNvY29zVGVtcGxhdGVUYXNrKCkge1xuICAgICAgICBjb25zdCB0ZW1wbGF0ZVRhc2tNYXA6IFJlY29yZDxzdHJpbmcsIENvY29zUHJvamVjdFRhc2tzPiA9IGF3YWl0IGZzLnJlYWRKU09OKHBzLmpvaW4odGhpcy5wYXRocy5uYXRpdmVUZW1wbGF0ZURpckluQ29jb3MsIFBhY2thZ2VOZXdDb25maWcpKTtcbiAgICAgICAgZm9yIChjb25zdCB0ZW1wbGF0ZVRhc2sgb2YgT2JqZWN0LnZhbHVlcyh0ZW1wbGF0ZVRhc2tNYXApKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmV4ZWN1dGVUZW1wbGF0ZVRhc2sodGVtcGxhdGVUYXNrKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGFic3RyYWN0IGNyZWF0ZSgpOiBQcm9taXNlPGJvb2xlYW4+O1xuICAgIGFic3RyYWN0IGdldEV4ZWN1dGFibGVGaWxlKCk6IFByb21pc2U8c3RyaW5nPjtcbiAgICBnZW5lcmF0ZT8oKTogUHJvbWlzZTxib29sZWFuPjtcbiAgICBtYWtlPygpOiBQcm9taXNlPGJvb2xlYW4+O1xuICAgIHJ1bj8oKTogUHJvbWlzZTxib29sZWFuPjtcbiAgICBzdGF0aWMgb3BlbldpdGhJREU/KHByb2pQYXRoOiBzdHJpbmcsIElERT86IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbj47XG59XG5cbi8vIGNvY29zLmNvbXBpbGUuanNvbiBcbmV4cG9ydCBjbGFzcyBDb2Nvc1BhcmFtczxUPiB7XG4gICAgcGxhdGZvcm1QYXJhbXM6IFQ7XG4gICAgcHVibGljIGRlYnVnOiBib29sZWFuO1xuICAgIHB1YmxpYyBwcm9qZWN0TmFtZTogc3RyaW5nO1xuICAgIHB1YmxpYyBjbWFrZVBhdGg6IHN0cmluZztcbiAgICBwdWJsaWMgcGxhdGZvcm06IEludGVybmFsTmF0aXZlUGxhdGZvcm07XG4gICAgcHVibGljIHBsYXRmb3JtTmFtZTogc3RyaW5nO1xuICAgIHB1YmxpYyBleGVjdXRhYmxlTmFtZTogc3RyaW5nO1xuXG4gICAgLyoqXG4gICAgICogZW5naW5lIHJvb3RcbiAgICAgKi9cbiAgICBwdWJsaWMgZW5naW5lUGF0aDogc3RyaW5nO1xuICAgIC8qKlxuICAgICAqIG5hdGl2ZSBlbmdpbmUgcm9vdFxuICAgICAqL1xuICAgIHB1YmxpYyBuYXRpdmVFbmdpbmVQYXRoOiBzdHJpbmc7XG4gICAgLyoqXG4gICAgICogcHJvamVjdCBwYXRoXG4gICAgICovXG4gICAgcHVibGljIHByb2pEaXI6IHN0cmluZztcbiAgICAvKipcbiAgICAgKiBidWlsZC9bcGxhdGZvcm1dXG4gICAgICovXG4gICAgcHVibGljIGJ1aWxkRGlyOiBzdHJpbmc7XG4gICAgLyoqXG4gICAgICogQHpoIOaehOW7uui1hOa6kOi3r+W+hFxuICAgICAqIEBlbiAvYnVpbGQvW3BsYXRmb3JtXS9kYXRhXG4gICAgICovXG4gICAgcHVibGljIGJ1aWxkQXNzZXRzRGlyOiBzdHJpbmc7XG4gICAgLyoqXG4gICAgICogQHpoIOaYr+WQpuWKoOWvhuiEmuacrFxuICAgICAqIEBlbiBpcyBlbmNyeXB0ZWRcbiAgICAgKi9cbiAgICBlbmNyeXB0ZWQ/OiBib29sZWFuO1xuICAgIC8qKlxuICAgICAqIEB6aCDmmK/lkKbljovnvKnohJrmnKxcbiAgICAgKiBAZW4gaXMgY29tcHJlc3Mgc2NyaXB0XG4gICAgICovXG4gICAgY29tcHJlc3NaaXA/OiBib29sZWFuO1xuICAgIC8qKlxuICAgICAqIEB6aCDliqDlr4blr4bpkqVcbiAgICAgKiBAZW4gZW5jcnlwdCBLZXlcbiAgICAgKi9cbiAgICB4eHRlYUtleT86IHN0cmluZztcbiAgICAvKipcbiAgICAgKiBAemgg5piv5ZCm5Li65qih5ouf5ZmoXG4gICAgICogQGVuIGlzIHNpbXVsYXRvclxuICAgICAqL1xuICAgIHNpbXVsYXRvcj86IGJvb2xlYW47XG5cblxuICAgIHB1YmxpYyBjTWFrZUNvbmZpZzogSUNNYWtlQ29uZmlnID0ge1xuICAgICAgICBDQ19VU0VfR0xFUzM6IGZhbHNlLFxuICAgICAgICBDQ19VU0VfR0xFUzI6IHRydWUsXG4gICAgICAgIFVTRV9TRVJWRVJfTU9ERTogJ3NldChVU0VfU0VSVkVSX01PREUgT0ZGKScsXG4gICAgICAgIE5FVF9NT0RFOiAnc2V0KE5FVF9NT0RFIDApJyxcbiAgICAgICAgWFhURUFLRVk6ICcnLFxuICAgICAgICBDQ19FTkFCTEVfU1dBUFBZOiBmYWxzZSxcbiAgICB9O1xuXG4gICAgY29uc3RydWN0b3IocGFyYW1zOiBDb2Nvc1BhcmFtczxUPikge1xuICAgICAgICB0aGlzLmJ1aWxkQXNzZXRzRGlyID0gcGFyYW1zLmJ1aWxkQXNzZXRzRGlyO1xuICAgICAgICB0aGlzLnByb2plY3ROYW1lID0gcGFyYW1zLnByb2plY3ROYW1lO1xuICAgICAgICB0aGlzLmRlYnVnID0gcGFyYW1zLmRlYnVnO1xuICAgICAgICB0aGlzLmNtYWtlUGF0aCA9IHBhcmFtcy5jbWFrZVBhdGg7XG4gICAgICAgIHRoaXMucGxhdGZvcm0gPSBwYXJhbXMucGxhdGZvcm07XG4gICAgICAgIHRoaXMucGxhdGZvcm1OYW1lID0gcGFyYW1zLnBsYXRmb3JtTmFtZTtcbiAgICAgICAgdGhpcy5lbmdpbmVQYXRoID0gcGFyYW1zLmVuZ2luZVBhdGg7XG4gICAgICAgIHRoaXMubmF0aXZlRW5naW5lUGF0aCA9IHBhcmFtcy5uYXRpdmVFbmdpbmVQYXRoO1xuICAgICAgICB0aGlzLnByb2pEaXIgPSBwYXJhbXMucHJvakRpcjtcbiAgICAgICAgdGhpcy5idWlsZERpciA9IHBhcmFtcy5idWlsZERpcjtcbiAgICAgICAgdGhpcy54eHRlYUtleSA9IHBhcmFtcy54eHRlYUtleTtcbiAgICAgICAgdGhpcy5lbmNyeXB0ZWQgPSBwYXJhbXMuZW5jcnlwdGVkO1xuICAgICAgICB0aGlzLmNvbXByZXNzWmlwID0gcGFyYW1zLmNvbXByZXNzWmlwO1xuICAgICAgICB0aGlzLmV4ZWN1dGFibGVOYW1lID0gcGFyYW1zLmV4ZWN1dGFibGVOYW1lO1xuICAgICAgICBPYmplY3QuYXNzaWduKHRoaXMuY01ha2VDb25maWcsIHBhcmFtcy5jTWFrZUNvbmZpZyk7XG4gICAgICAgIHRoaXMucGxhdGZvcm1QYXJhbXMgPSBwYXJhbXMucGxhdGZvcm1QYXJhbXM7XG4gICAgfVxufVxuIl19