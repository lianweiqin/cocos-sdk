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
exports.Paths = exports.toolHelper = exports.cchelper = exports.EXT_LIST = void 0;
const ps = __importStar(require("path"));
const fs = __importStar(require("fs-extra"));
const child_process_1 = require("child_process");
const os = __importStar(require("os"));
const iconv = require('iconv-lite');
// 因为加密后有多个后缀
exports.EXT_LIST = ['.js', '.ccc', '.ccd', '.jsg', '.jsc'];
class cchelper {
    static replaceEnvVariables(str) {
        return str.replace(/\$\{([^}]*)\}/g, (_, n) => process.env[n] === undefined ? _ : process.env[n])
            .replace(/(~)/g, (_, n) => process.env.HOME);
    }
    static fixPath(p) {
        p = this.replaceEnvVariables(p);
        if (os.platform() === 'win32') {
            // 目前未限制空格，无需报错
            // if (p.indexOf(' ') >= 0) {
            //     console.error(`space found in path "${p}"`);
            // }
            return p.replace(/\\/g, '/').replace(/\/+/, '/');
        }
        return p;
    }
    static async delay(ms) {
        return new Promise((resolve, reject) => {
            setTimeout(async () => {
                resolve();
            }, ms);
        });
    }
    static join(p1, ...p2) {
        const l = p2.map((x) => this.replaceEnvVariables(x));
        if (ps.isAbsolute(l[l.length - 1])) {
            return l[l.length - 1];
        }
        return ps.join(this.replaceEnvVariables(p1), ...p2);
    }
    static copyFileSync(srcRoot, srcFile, dstRoot, dstFile) {
        // console.log(`copyFileSync args: ${JSON.stringify(arguments)}`);
        srcRoot = this.replaceEnvVariables(srcRoot);
        srcFile = this.replaceEnvVariables(srcFile);
        dstRoot = this.replaceEnvVariables(dstRoot);
        dstFile = this.replaceEnvVariables(dstFile);
        const src = ps.isAbsolute(srcFile) ? srcFile : ps.join(srcRoot, srcFile);
        const dst = ps.isAbsolute(dstFile) ? dstFile : ps.join(dstRoot, dstFile);
        // console.error(`copyFileSync ${src} -> ${dst}`);
        this.makeDirectoryRecursive(ps.dirname(dst));
        fs.copyFileSync(src, dst);
    }
    static async copyFileAsync(src, dst) {
        // console.log(`[async] copyFile ${src} -> ${dst}`);
        this.makeDirectoryRecursive(ps.parse(dst).dir);
        await fs.copyFile(src, dst);
    }
    static async copyRecursiveAsync(srcDir, dst) {
        srcDir = this.replaceEnvVariables(srcDir);
        dst = this.replaceEnvVariables(dst);
        const tasks = [];
        const srcStat = await fs.stat(srcDir);
        if (!srcStat) {
            console.error(`failed to stat ${srcDir}`);
            return;
        }
        if (srcStat.isDirectory()) {
            this.makeDirectoryRecursive(dst);
            const files = await fs.readdir(srcDir);
            for (const f of files) {
                if (f === '.' || f === '..') {
                    continue;
                }
                const fp = ps.join(srcDir, f);
                const tsk = this.copyRecursiveAsync(fp, ps.join(dst, f));
                tasks.push(tsk);
            }
            await Promise.all(tasks);
        }
        else if (srcStat.isFile()) {
            try {
                await this.copyFileAsync(srcDir, dst);
            }
            catch (e) {
                await this.delay(10);
                // console.log(`error: retry copying ${srcDir} -> to ${dst} ... ${e}`);
                await this.copyFileAsync(srcDir, dst);
            }
        }
    }
    static prepareDirsForFiles(srcRoot, files, dstDir) {
        const tree = {};
        for (const f of files) {
            const parts = f.split('/');
            let p = tree;
            for (const i of parts) {
                if (i in p) {
                    p = p[i];
                }
                else {
                    p = p[i] = {};
                }
            }
        }
        const mkdirs = (srcDir, attrs, dstDir) => {
            const srcStat = fs.statSync(srcDir);
            if (!srcStat.isDirectory()) {
                return;
            }
            if (!fs.existsSync(dstDir)) {
                // console.log(`prepereDir ${dstDir}`);
                fs.mkdirSync(dstDir);
            }
            for (const i in attrs) {
                if (i !== '.' && i !== '..') {
                    mkdirs(ps.join(srcDir, i), attrs[i], ps.join(dstDir, i));
                }
            }
        };
        mkdirs(srcRoot, tree, dstDir);
    }
    static parallelCopyFiles(par, srcRoot, files, dstDir) {
        let runningTasks = 0;
        dstDir = this.replaceEnvVariables(dstDir);
        cchelper.prepareDirsForFiles(srcRoot, files, dstDir);
        return new Promise((resolve, reject) => {
            const copyAsync = async (src, dst) => {
                runningTasks += 1;
                await this.copyRecursiveAsync(src, dst);
                runningTasks -= 1;
                scheduleCopy();
            };
            const scheduleCopy = () => {
                if (files.length > 0 && runningTasks < par) {
                    const f = files.shift();
                    const srcFile = ps.join(srcRoot, f);
                    if (fs.existsSync(srcFile)) {
                        copyAsync(srcFile, ps.join(dstDir, f));
                    }
                    else {
                        console.log(`warning: copyFile: ${srcFile} not exists!`);
                    }
                }
                if (files.length === 0 && runningTasks === 0) {
                    resolve();
                }
            };
            for (let i = 0; i < par; i++) {
                scheduleCopy();
            }
        });
    }
    static makeDirectoryRecursive(dir) {
        if (dir.length === 0) {
            return;
        }
        const dirs = [];
        let p = dir;
        while (!fs.existsSync(p)) {
            dirs.push(p);
            p = ps.join(p, '..');
        }
        while (dirs.length > 0) {
            fs.mkdirSync(dirs[dirs.length - 1]);
            dirs.length = dirs.length - 1;
        }
    }
    static async removeDirectoryRecursive(dir) {
        const stat = await fs.stat(dir);
        if (stat.isFile()) {
            await fs.unlink(dir);
        }
        else if (stat.isDirectory()) {
            const list = await fs.readdir(dir);
            const tasks = [];
            for (const f of list) {
                if (f === '.' || f === '..') {
                    continue;
                }
                const fp = ps.join(dir, f);
                tasks.push(this.removeDirectoryRecursive(fp));
            }
            await Promise.all(tasks);
            await fs.rmdir(dir);
        }
    }
    static async copyFilesWithConfig(cfg, srcRoot, dstRoot) {
        if (!fs.existsSync(srcRoot)) {
            console.error(`copy file srcRoot ${srcRoot} is not exists!`);
            return;
        }
        srcRoot = this.replaceEnvVariables(srcRoot);
        dstRoot = this.replaceEnvVariables(dstRoot);
        let from = this.replaceEnvVariables(cfg.from);
        let to = this.replaceEnvVariables(cfg.to);
        if (ps.isAbsolute(from)) {
            srcRoot = from;
            from = '.';
        }
        if (ps.isAbsolute(to)) {
            dstRoot = to;
            to = '.';
        }
        // console.log(`copy ${JSON.stringify(cfg)}, ${from} -> ${to} from ${srcRoot} -> ${dstRoot}`);
        const buildPrefixTree = (list0) => {
            const tree = {};
            const list = list0.map((x) => Array.from(x));
            while (list.length > 0) {
                const t = list.shift();
                let p = tree;
                while (t.length > 0) {
                    const c = t.shift();
                    if (!(c in p)) {
                        p[c] = {};
                    }
                    p = p[c];
                }
            }
            return tree;
        };
        const matchPrefixTree = (str, tree) => {
            if (tree === null) {
                return false;
            }
            const arr = Array.from(str);
            let i = 0;
            let p = tree;
            while (arr[i] in p) {
                p = p[arr[i]];
                i++;
            }
            return i === arr.length && Object.keys(p).length === 0;
        };
        const includePrefix = cfg.include ? buildPrefixTree(cfg.include) : null;
        const excludePrefix = cfg.exclude ? buildPrefixTree(cfg.exclude) : null;
        const cpRAsync = async (srcRoot, srcDir, dstRoot) => {
            const currFullDir = ps.join(srcRoot, srcDir);
            const stat = await fs.stat(currFullDir);
            if (stat.isDirectory()) {
                const files = await fs.readdir(currFullDir);
                const subCopies = [];
                for (const f of files) {
                    if (f === '.' || f === '..') {
                        continue;
                    }
                    const pathInSrcRoot = ps.join(srcDir, f);
                    if (excludePrefix && matchPrefixTree(pathInSrcRoot, excludePrefix)) {
                        if (includePrefix && matchPrefixTree(pathInSrcRoot, includePrefix)) {
                            // include
                        }
                        else {
                            console.log(` - skip copy ${srcRoot} ${pathInSrcRoot} to ${dstRoot}`);
                            continue;
                        }
                    }
                    subCopies.push(cpRAsync(srcRoot, pathInSrcRoot, dstRoot));
                }
                await Promise.all(subCopies);
            }
            else if (stat.isFile()) {
                // let dstFileAbs = ps.isAbsolute(srcDir) ? srcDir : ps.join(dstRoot, srcDir);
                await this.copyFileAsync(currFullDir, ps.join(dstRoot, srcDir));
            }
        };
        const copyFrom = this.replaceEnvVariables(ps.normalize(ps.join(srcRoot, from)));
        const copyTo = this.replaceEnvVariables(ps.normalize(ps.join(dstRoot, to)));
        await cpRAsync(srcRoot, from, copyTo);
    }
    static async replaceInFile(patterns, filepath) {
        filepath = this.replaceEnvVariables(filepath);
        if (!fs.existsSync(filepath)) {
            console.log(`While replace template content, file ${filepath}`);
            return;
        }
        // console.log(`replace ${filepath} with ${JSON.stringify(patterns)}`);
        const lines = (await fs.readFile(filepath)).toString('utf8').split('\n');
        const newContent = lines.map((l) => {
            patterns.forEach((p) => {
                l = l.replace(new RegExp(p.reg), this.replaceEnvVariables(p.text));
            });
            return l;
        }).join('\n');
        await fs.writeFile(filepath, newContent);
    }
    static exactValueFromFile(regexp, filename, idx) {
        if (!(fs.existsSync(filename))) {
            console.error(`file ${filename} not exist!`);
            return;
        }
        const lines = fs.readFileSync(filename).toString('utf-8').split('\n');
        for (const l of lines) {
            const r = l.match(regexp);
            if (r) {
                return r[idx];
            }
        }
    }
    static async runCmd(cmd, args, slient, cwd) {
        return new Promise((resolve, reject) => {
            console.log(`[runCmd]: ${cmd} ${args.join(' ')}`);
            const cp = (0, child_process_1.spawn)(cmd, args, {
                shell: true,
                env: process.env,
                cwd: cwd || process.cwd(),
            });
            if (!slient) {
                cp.stdout.on(`data`, (chunk) => {
                    console.log(`[runCmd ${cmd}] ${chunk}`);
                });
                cp.stderr.on(`data`, (chunk) => {
                    console.log(`[runCmd ${cmd} - error] ${chunk}`);
                });
            }
            cp.on('exit', (code, signal) => {
                if (code !== 0 && !slient) {
                    reject(`failed to exec ${cmd} ${args.join(' ')}`);
                }
                else {
                    resolve();
                }
            });
            cp.on('error', (err) => {
                reject(err);
            });
            cp.on('close', (code, signal) => {
                if (code !== 0 && !slient) {
                    reject(`failed to exec ${cmd} ${args.join(' ')}`);
                }
                else {
                    resolve();
                }
            });
        });
    }
    static existsSync(filePath) {
        const extName = ps.extname(filePath);
        const filePathNotExt = ps.basename(filePath, extName);
        filePath = ps.join(ps.dirname(filePath), filePathNotExt);
        return !!exports.EXT_LIST.find((ext) => {
            return fs.existsSync(filePath + ext);
        });
    }
    static checkJavaHome() {
        if (!process.env.JAVA_HOME) {
            console.log('warning: $JAVA_HOME is not set!');
        }
        const javaPath = cchelper.which('java');
        if (!javaPath) {
            console.error(`'java' is not found in PATH`);
        }
        else {
            try {
                const version = (0, child_process_1.execSync)(`"${cchelper.fixPath(javaPath)}" -version`).toString();
                if (/Java\(TM\)/.test(version)) {
                    return true;
                }
                else {
                    console.error(`Oracle JDK is expected.`);
                }
            }
            catch (e) {
                console.error(`Error checking java runtime...`);
                console.error(e);
            }
        }
        return false;
    }
    static accessSync(file, mode) {
        try {
            fs.accessSync(file, mode);
            return true;
        }
        catch (e) { }
        return false;
    }
    static which(executable) {
        // possible executable names
        const execs = [executable];
        const IS_WINDOWS = os.platform() === 'win32';
        if (IS_WINDOWS) {
            execs.push(executable + '.exe');
        }
        // seprate PATH environment variable
        const pathList = IS_WINDOWS ? process.env.PATH?.split(';') : process.env.PATH?.split(':');
        if (!pathList || pathList.length === 0) {
            return null;
        }
        // search for executable in each PATH segment
        for (const dir of pathList) {
            for (const execName of execs) {
                const testFile = ps.join(dir, execName);
                if (fs.existsSync(testFile)) {
                    if (IS_WINDOWS || cchelper.accessSync(testFile, fs.constants.X_OK)) {
                        return testFile;
                    }
                }
            }
        }
        return null;
    }
}
exports.cchelper = cchelper;
exports.toolHelper = {
    getXcodeMajorVerion() {
        try {
            const output = (0, child_process_1.execSync)('xcrun xcodebuild -version').toString('utf8');
            return Number.parseInt(output.match(/Xcode\s(\d+)\.\d+/)[1]);
        }
        catch (e) {
            console.error(e);
            // fallback to default Xcode version
            return 11;
        }
    },
    async runCommand(cmd, args, cb) {
        return new Promise((resolve, reject) => {
            const cp = (0, child_process_1.spawn)(cmd, args);
            const stdErr = [];
            const stdOut = [];
            cp.stderr.on('data', (d) => stdErr.push(d));
            cp.stdout.on('data', (d) => stdOut.push(d));
            cp.on('close', (code, signal) => {
                if (cb) {
                    cb(code, Buffer.concat(stdOut).toString('utf8'), Buffer.concat(stdErr).toString('utf8'));
                }
                resolve(code === 0);
            });
        });
    },
    runCmake(args, workDir) {
        let cmakePath = Paths.cmakePath;
        if (process.platform === 'win32' && cmakePath.indexOf(' ') > -1) {
            cmakePath = `"${cmakePath}"`;
        }
        else {
            cmakePath = cmakePath.replace(/ /g, '\\ ');
        }
        // Delete environment variables start with `npm_`, which may cause compile error on windows
        const newEnv = {};
        Object.assign(newEnv, process.env);
        Object.keys(newEnv).filter(x => x.toLowerCase().startsWith('npm_')).forEach(e => delete newEnv[e]);
        return new Promise((resolve, reject) => {
            console.log(`run ${cmakePath} ${args.join(' ')}`);
            const cp = (0, child_process_1.spawn)(cmakePath, args, {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: newEnv,
                shell: true,
                cwd: workDir,
            });
            cp.stdout.on('data', (data) => {
                const msg = iconv.decode(data, 'gbk').toString();
                if (/warning/i.test(msg)) {
                    console.log(`[cmake-warn] ${msg}`);
                }
                else {
                    console.log(`[cmake] ${msg}`);
                }
            });
            cp.stderr.on('data', (data) => {
                const msg = iconv.decode(data, 'gbk').toString();
                if (/CMake Warning/.test(msg) || /warning/i.test(msg)) {
                    console.log(`[cmake-warn] ${msg}`);
                }
                else {
                    console.error(`[cmake-err] ${msg}`);
                }
            });
            cp.on('close', (code, sig) => {
                if (code !== 0) {
                    reject(new Error(`run cmake failed "cmake ${args.join(' ')}", code: ${code}, signal: ${sig}`));
                    return;
                }
                resolve();
            });
        });
    },
    runXcodeBuild(args) {
        // only runs on mac os, run with `xcodebuild` directly
        // Delete environment variables start with `npm_`, which may cause compile error on windows
        const newEnv = {};
        Object.assign(newEnv, process.env);
        Object.keys(newEnv).filter(x => x.toLowerCase().startsWith('npm_')).forEach(e => delete newEnv[e]);
        return new Promise((resolve, reject) => {
            console.log(`run xcodebuild with ${args.join(' ')}`);
            const xcodebuildPath = cchelper.which('xcodebuild');
            if (!xcodebuildPath) {
                console.error(`'xcodebuild' is not in the path`);
            }
            else {
                console.log(`run xcodebuild with ${args.join(' ')}`);
                const cp = (0, child_process_1.spawn)(xcodebuildPath, args, {
                    stdio: ['pipe', 'pipe', 'pipe'],
                    env: newEnv,
                    shell: true,
                });
                cp.stdout.on('data', (data) => {
                    console.log(`[xcodebuild] ${iconv.decode(data, 'gbk').toString()}`);
                });
                cp.stderr.on('data', (data) => {
                    console.error(`[xcodebuild] ${iconv.decode(data, 'gbk').toString()}`);
                });
                cp.on('close', (code, sig) => {
                    if (code !== 0) {
                        reject(new Error(`run xcodebuild failed "xcodebuild ${args.join(' ')}", code: ${code}, signal: ${sig}`));
                        return;
                    }
                    resolve();
                });
            }
        });
    }
};
class Paths {
    static enginePath; // [engine]
    static nativeRoot; // [engine-native]
    static projectDir; // [project]
    static cmakePath;
    /**
     * ios/mac/windows/android
     */
    platform;
    /**
     * ios/mac/win64/win32/android
     */
    platformTemplateDirName;
    /**
     * build/[platform]
     */
    buildDir;
    /**
     * build/[platform]/data
     */
    buildAssetsDir;
    constructor(params) {
        Paths.enginePath = params.enginePath;
        Paths.projectDir = params.projDir;
        Paths.nativeRoot = params.nativeEnginePath;
        Paths.cmakePath = params.cmakePath;
        this.platform = params.platform;
        this.buildDir = params.buildDir;
        this.buildAssetsDir = params.buildAssetsDir;
        if (params.platform === 'windows') {
            this.platformTemplateDirName = params.platformParams.targetPlatform === 'win32' ? 'win32' : 'win64';
        }
        else {
            this.platformTemplateDirName = params.platformName ? params.platformName : this.platform;
        }
    }
    /**
     * [project]/native/engine/common
     */
    get commonDirInPrj() {
        return ps.join(Paths.projectDir, 'native', 'engine', 'common');
    }
    /**
     * [engine]/templates/common
     */
    get commonDirInCocos() {
        return ps.join(this.nativeTemplateDirInCocos, 'common');
    }
    /**
     * [project]/native/engine
     */
    get nativeTemplateDirInPrj() {
        return ps.join(Paths.projectDir, 'native', 'engine');
    }
    /**
     * [engine]/templates
     */
    get nativeTemplateDirInCocos() {
        return ps.join(Paths.enginePath, 'templates');
    }
    /**
     * [project]/native/engine/[platformTemplateDirName]
     */
    get platformTemplateDirInPrj() {
        return ps.join(this.nativeTemplateDirInPrj, this.platformTemplateDirName);
    }
    /**
     * [engine]/templates/[platformTemplateDirName]
     */
    get platformTemplateDirInCocos() {
        return ps.join(this.nativeTemplateDirInCocos, this.platform);
    }
    /**
     * build/[platform]/proj
     */
    get nativePrjDir() {
        return ps.join(this.buildDir, 'proj');
    }
}
exports.Paths = Paths;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXRpbHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy9uYXRpdmUtY29tbW9uL3BhY2stdG9vbC91dGlscy50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBMkI7QUFDM0IsNkNBQStCO0FBQy9CLGlEQUFnRDtBQUNoRCx1Q0FBeUI7QUFFekIsTUFBTSxLQUFLLEdBQUcsT0FBTyxDQUFDLFlBQVksQ0FBQyxDQUFDO0FBR3BDLGFBQWE7QUFDQSxRQUFBLFFBQVEsR0FBRyxDQUFDLEtBQUssRUFBRSxNQUFNLEVBQUUsTUFBTSxFQUFFLE1BQU0sRUFBRSxNQUFNLENBQUMsQ0FBQztBQUVoRSxNQUFhLFFBQVE7SUFFakIsTUFBTSxDQUFDLG1CQUFtQixDQUFDLEdBQVc7UUFDbEMsT0FBTyxHQUFHLENBQUMsT0FBTyxDQUFDLGdCQUFnQixFQUFFLENBQUMsQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsS0FBSyxTQUFTLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUUsQ0FBQzthQUM3RixPQUFPLENBQUMsTUFBTSxFQUFFLENBQUMsQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxJQUFLLENBQUMsQ0FBQztJQUN0RCxDQUFDO0lBR0QsTUFBTSxDQUFDLE9BQU8sQ0FBQyxDQUFTO1FBQ3BCLENBQUMsR0FBRyxJQUFJLENBQUMsbUJBQW1CLENBQUMsQ0FBQyxDQUFDLENBQUM7UUFDaEMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFLEtBQUssT0FBTyxFQUFFLENBQUM7WUFDNUIsZUFBZTtZQUNmLDZCQUE2QjtZQUM3QixtREFBbUQ7WUFDbkQsSUFBSTtZQUNKLE9BQU8sQ0FBQyxDQUFDLE9BQU8sQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLENBQUMsT0FBTyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsQ0FBQztRQUNyRCxDQUFDO1FBQ0QsT0FBTyxDQUFDLENBQUM7SUFDYixDQUFDO0lBRUQsTUFBTSxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsRUFBVTtRQUN6QixPQUFPLElBQUksT0FBTyxDQUFPLENBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxFQUFFO1lBQ3pDLFVBQVUsQ0FBQyxLQUFLLElBQUksRUFBRTtnQkFDbEIsT0FBTyxFQUFFLENBQUM7WUFDZCxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7UUFDWCxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFRCxNQUFNLENBQUMsSUFBSSxDQUFDLEVBQVUsRUFBRSxHQUFHLEVBQVk7UUFFbkMsTUFBTSxDQUFDLEdBQUcsRUFBRSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsSUFBSSxDQUFDLG1CQUFtQixDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7UUFDckQsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsTUFBTSxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztZQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsQ0FBQyxNQUFNLEdBQUcsQ0FBQyxDQUFDLENBQUM7UUFBQyxDQUFDO1FBQy9ELE9BQU8sRUFBRSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsbUJBQW1CLENBQUMsRUFBRSxDQUFDLEVBQUUsR0FBRyxFQUFFLENBQUMsQ0FBQztJQUN4RCxDQUFDO0lBRUQsTUFBTSxDQUFDLFlBQVksQ0FBQyxPQUFlLEVBQUUsT0FBZSxFQUFFLE9BQWUsRUFBRSxPQUFlO1FBRWxGLGtFQUFrRTtRQUNsRSxPQUFPLEdBQUcsSUFBSSxDQUFDLG1CQUFtQixDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQzVDLE9BQU8sR0FBRyxJQUFJLENBQUMsbUJBQW1CLENBQUMsT0FBTyxDQUFDLENBQUM7UUFDNUMsT0FBTyxHQUFHLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxPQUFPLENBQUMsQ0FBQztRQUM1QyxPQUFPLEdBQUcsSUFBSSxDQUFDLG1CQUFtQixDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQzVDLE1BQU0sR0FBRyxHQUFHLEVBQUUsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLElBQUksQ0FBQyxPQUFPLEVBQUUsT0FBTyxDQUFDLENBQUM7UUFDekUsTUFBTSxHQUFHLEdBQUcsRUFBRSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLE9BQU8sRUFBRSxPQUFPLENBQUMsQ0FBQztRQUN6RSxrREFBa0Q7UUFDbEQsSUFBSSxDQUFDLHNCQUFzQixDQUFDLEVBQUUsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQztRQUM3QyxFQUFFLENBQUMsWUFBWSxDQUFDLEdBQUcsRUFBRSxHQUFHLENBQUMsQ0FBQztJQUM5QixDQUFDO0lBRUQsTUFBTSxDQUFDLEtBQUssQ0FBQyxhQUFhLENBQUMsR0FBVyxFQUFFLEdBQVc7UUFDL0Msb0RBQW9EO1FBQ3BELElBQUksQ0FBQyxzQkFBc0IsQ0FBQyxFQUFFLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBQy9DLE1BQU0sRUFBRSxDQUFDLFFBQVEsQ0FBQyxHQUFHLEVBQUUsR0FBRyxDQUFDLENBQUM7SUFDaEMsQ0FBQztJQUVELE1BQU0sQ0FBQyxLQUFLLENBQUMsa0JBQWtCLENBQUMsTUFBYyxFQUFFLEdBQVc7UUFDdkQsTUFBTSxHQUFHLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxNQUFNLENBQUMsQ0FBQztRQUMxQyxHQUFHLEdBQUcsSUFBSSxDQUFDLG1CQUFtQixDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBRXBDLE1BQU0sS0FBSyxHQUFtQixFQUFFLENBQUM7UUFDakMsTUFBTSxPQUFPLEdBQUcsTUFBTSxFQUFFLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBRXRDLElBQUksQ0FBQyxPQUFPLEVBQUUsQ0FBQztZQUNYLE9BQU8sQ0FBQyxLQUFLLENBQUMsa0JBQWtCLE1BQU0sRUFBRSxDQUFDLENBQUM7WUFDMUMsT0FBTztRQUNYLENBQUM7UUFDRCxJQUFJLE9BQU8sQ0FBQyxXQUFXLEVBQUUsRUFBRSxDQUFDO1lBQ3hCLElBQUksQ0FBQyxzQkFBc0IsQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUNqQyxNQUFNLEtBQUssR0FBRyxNQUFNLEVBQUUsQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDLENBQUM7WUFDdkMsS0FBSyxNQUFNLENBQUMsSUFBSSxLQUFLLEVBQUUsQ0FBQztnQkFDcEIsSUFBSSxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUMsS0FBSyxJQUFJLEVBQUUsQ0FBQztvQkFBQyxTQUFTO2dCQUFDLENBQUM7Z0JBQzFDLE1BQU0sRUFBRSxHQUFHLEVBQUUsQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUMsQ0FBQyxDQUFDO2dCQUM5QixNQUFNLEdBQUcsR0FBRyxJQUFJLENBQUMsa0JBQWtCLENBQUMsRUFBRSxFQUFFLEVBQUUsQ0FBQyxJQUFJLENBQUMsR0FBRyxFQUFFLENBQUMsQ0FBQyxDQUFDLENBQUM7Z0JBQ3pELEtBQUssQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUM7WUFDcEIsQ0FBQztZQUNELE1BQU0sT0FBTyxDQUFDLEdBQUcsQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUM3QixDQUFDO2FBQU0sSUFBSSxPQUFPLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQztZQUMxQixJQUFJLENBQUM7Z0JBQ0QsTUFBTSxJQUFJLENBQUMsYUFBYSxDQUFDLE1BQU0sRUFBRSxHQUFHLENBQUMsQ0FBQztZQUMxQyxDQUFDO1lBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztnQkFDVCxNQUFNLElBQUksQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDLENBQUM7Z0JBQ3JCLHVFQUF1RTtnQkFDdkUsTUFBTSxJQUFJLENBQUMsYUFBYSxDQUFDLE1BQU0sRUFBRSxHQUFHLENBQUMsQ0FBQztZQUMxQyxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7SUFFRCxNQUFNLENBQUMsbUJBQW1CLENBQUMsT0FBZSxFQUFFLEtBQWUsRUFBRSxNQUFjO1FBQ3ZFLE1BQU0sSUFBSSxHQUFRLEVBQUUsQ0FBQztRQUNyQixLQUFLLE1BQU0sQ0FBQyxJQUFJLEtBQUssRUFBRSxDQUFDO1lBQ3BCLE1BQU0sS0FBSyxHQUFHLENBQUMsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7WUFDM0IsSUFBSSxDQUFDLEdBQUcsSUFBSSxDQUFDO1lBQ2IsS0FBSyxNQUFNLENBQUMsSUFBSSxLQUFLLEVBQUUsQ0FBQztnQkFDcEIsSUFBSSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7b0JBQ1QsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQztnQkFDYixDQUFDO3FCQUFNLENBQUM7b0JBQ0osQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUMsR0FBRyxFQUFFLENBQUM7Z0JBQ2xCLENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztRQUVELE1BQU0sTUFBTSxHQUFHLENBQUMsTUFBYyxFQUFFLEtBQVUsRUFBRSxNQUFjLEVBQUUsRUFBRTtZQUMxRCxNQUFNLE9BQU8sR0FBRyxFQUFFLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1lBQ3BDLElBQUksQ0FBQyxPQUFPLENBQUMsV0FBVyxFQUFFLEVBQUUsQ0FBQztnQkFBQyxPQUFPO1lBQUMsQ0FBQztZQUN2QyxJQUFJLENBQUMsRUFBRSxDQUFDLFVBQVUsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDO2dCQUN6Qix1Q0FBdUM7Z0JBQ3ZDLEVBQUUsQ0FBQyxTQUFTLENBQUMsTUFBTSxDQUFDLENBQUM7WUFDekIsQ0FBQztZQUNELEtBQUssTUFBTSxDQUFDLElBQUksS0FBSyxFQUFFLENBQUM7Z0JBQ3BCLElBQUksQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDLEtBQUssSUFBSSxFQUFFLENBQUM7b0JBQzFCLE1BQU0sQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsRUFBRSxLQUFLLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQztnQkFDN0QsQ0FBQztZQUNMLENBQUM7UUFDTCxDQUFDLENBQUM7UUFFRixNQUFNLENBQUMsT0FBTyxFQUFFLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQztJQUVsQyxDQUFDO0lBRUQsTUFBTSxDQUFDLGlCQUFpQixDQUFDLEdBQVcsRUFBRSxPQUFlLEVBQUUsS0FBZSxFQUFFLE1BQWM7UUFDbEYsSUFBSSxZQUFZLEdBQUcsQ0FBQyxDQUFDO1FBQ3JCLE1BQU0sR0FBRyxJQUFJLENBQUMsbUJBQW1CLENBQUMsTUFBTSxDQUFDLENBQUM7UUFDMUMsUUFBUSxDQUFDLG1CQUFtQixDQUFDLE9BQU8sRUFBRSxLQUFLLEVBQUUsTUFBTSxDQUFDLENBQUM7UUFDckQsT0FBTyxJQUFJLE9BQU8sQ0FBTyxDQUFDLE9BQU8sRUFBRSxNQUFNLEVBQUUsRUFBRTtZQUN6QyxNQUFNLFNBQVMsR0FBRyxLQUFLLEVBQUUsR0FBVyxFQUFFLEdBQVcsRUFBRSxFQUFFO2dCQUNqRCxZQUFZLElBQUksQ0FBQyxDQUFDO2dCQUNsQixNQUFNLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxHQUFHLEVBQUUsR0FBRyxDQUFDLENBQUM7Z0JBQ3hDLFlBQVksSUFBSSxDQUFDLENBQUM7Z0JBQ2xCLFlBQVksRUFBRSxDQUFDO1lBQ25CLENBQUMsQ0FBQztZQUNGLE1BQU0sWUFBWSxHQUFHLEdBQUcsRUFBRTtnQkFDdEIsSUFBSSxLQUFLLENBQUMsTUFBTSxHQUFHLENBQUMsSUFBSSxZQUFZLEdBQUcsR0FBRyxFQUFFLENBQUM7b0JBQ3pDLE1BQU0sQ0FBQyxHQUFHLEtBQUssQ0FBQyxLQUFLLEVBQUcsQ0FBQztvQkFDekIsTUFBTSxPQUFPLEdBQUcsRUFBRSxDQUFDLElBQUksQ0FBQyxPQUFPLEVBQUUsQ0FBQyxDQUFDLENBQUM7b0JBQ3BDLElBQUksRUFBRSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO3dCQUN6QixTQUFTLENBQUMsT0FBTyxFQUFFLEVBQUUsQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUMsQ0FBQyxDQUFDLENBQUM7b0JBQzNDLENBQUM7eUJBQU0sQ0FBQzt3QkFDSixPQUFPLENBQUMsR0FBRyxDQUFDLHNCQUFzQixPQUFPLGNBQWMsQ0FBQyxDQUFDO29CQUM3RCxDQUFDO2dCQUNMLENBQUM7Z0JBQ0QsSUFBSSxLQUFLLENBQUMsTUFBTSxLQUFLLENBQUMsSUFBSSxZQUFZLEtBQUssQ0FBQyxFQUFFLENBQUM7b0JBQzNDLE9BQU8sRUFBRSxDQUFDO2dCQUNkLENBQUM7WUFDTCxDQUFDLENBQUM7WUFDRixLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsR0FBRyxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUM7Z0JBQUMsWUFBWSxFQUFFLENBQUM7WUFBQyxDQUFDO1FBQ3JELENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVELE1BQU0sQ0FBQyxzQkFBc0IsQ0FBQyxHQUFXO1FBQ3JDLElBQUksR0FBRyxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztZQUFDLE9BQU87UUFBQyxDQUFDO1FBQ2pDLE1BQU0sSUFBSSxHQUFhLEVBQUUsQ0FBQztRQUMxQixJQUFJLENBQUMsR0FBRyxHQUFHLENBQUM7UUFDWixPQUFPLENBQUMsRUFBRSxDQUFDLFVBQVUsQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDO1lBQ3ZCLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDYixDQUFDLEdBQUcsRUFBRSxDQUFDLElBQUksQ0FBQyxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDekIsQ0FBQztRQUNELE9BQU8sSUFBSSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUNyQixFQUFFLENBQUMsU0FBUyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsTUFBTSxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDcEMsSUFBSSxDQUFDLE1BQU0sR0FBRyxJQUFJLENBQUMsTUFBTSxHQUFHLENBQUMsQ0FBQztRQUNsQyxDQUFDO0lBQ0wsQ0FBQztJQUVELE1BQU0sQ0FBQyxLQUFLLENBQUMsd0JBQXdCLENBQUMsR0FBVztRQUM3QyxNQUFNLElBQUksR0FBRyxNQUFNLEVBQUUsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUM7UUFDaEMsSUFBSSxJQUFJLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQztZQUNoQixNQUFNLEVBQUUsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUM7UUFDekIsQ0FBQzthQUFNLElBQUksSUFBSSxDQUFDLFdBQVcsRUFBRSxFQUFFLENBQUM7WUFDNUIsTUFBTSxJQUFJLEdBQUcsTUFBTSxFQUFFLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1lBQ25DLE1BQU0sS0FBSyxHQUFtQixFQUFFLENBQUM7WUFDakMsS0FBSyxNQUFNLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztnQkFDbkIsSUFBSSxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUMsS0FBSyxJQUFJLEVBQUUsQ0FBQztvQkFBQyxTQUFTO2dCQUFDLENBQUM7Z0JBQzFDLE1BQU0sRUFBRSxHQUFHLEVBQUUsQ0FBQyxJQUFJLENBQUMsR0FBRyxFQUFFLENBQUMsQ0FBQyxDQUFDO2dCQUMzQixLQUFLLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyx3QkFBd0IsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDO1lBQ2xELENBQUM7WUFDRCxNQUFNLE9BQU8sQ0FBQyxHQUFHLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDekIsTUFBTSxFQUFFLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBQ3hCLENBQUM7SUFDTCxDQUFDO0lBRUQsTUFBTSxDQUFDLEtBQUssQ0FBQyxtQkFBbUIsQ0FBQyxHQUF5RSxFQUFFLE9BQWUsRUFBRSxPQUFlO1FBRXhJLElBQUksQ0FBQyxFQUFFLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDMUIsT0FBTyxDQUFDLEtBQUssQ0FBQyxxQkFBcUIsT0FBTyxpQkFBaUIsQ0FBQyxDQUFDO1lBQzdELE9BQU87UUFDWCxDQUFDO1FBR0QsT0FBTyxHQUFHLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxPQUFPLENBQUMsQ0FBQztRQUM1QyxPQUFPLEdBQUcsSUFBSSxDQUFDLG1CQUFtQixDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQzVDLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDOUMsSUFBSSxFQUFFLEdBQUcsSUFBSSxDQUFDLG1CQUFtQixDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQztRQUMxQyxJQUFJLEVBQUUsQ0FBQyxVQUFVLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztZQUN0QixPQUFPLEdBQUcsSUFBSSxDQUFDO1lBQ2YsSUFBSSxHQUFHLEdBQUcsQ0FBQztRQUNmLENBQUM7UUFDRCxJQUFJLEVBQUUsQ0FBQyxVQUFVLENBQUMsRUFBRSxDQUFDLEVBQUUsQ0FBQztZQUNwQixPQUFPLEdBQUcsRUFBRSxDQUFDO1lBQ2IsRUFBRSxHQUFHLEdBQUcsQ0FBQztRQUNiLENBQUM7UUFHRCw4RkFBOEY7UUFFOUYsTUFBTSxlQUFlLEdBQUcsQ0FBQyxLQUFlLEVBQUUsRUFBRTtZQUN4QyxNQUFNLElBQUksR0FBUSxFQUFFLENBQUM7WUFDckIsTUFBTSxJQUFJLEdBQUcsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsS0FBSyxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzdDLE9BQU8sSUFBSSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztnQkFDckIsTUFBTSxDQUFDLEdBQUcsSUFBSSxDQUFDLEtBQUssRUFBRyxDQUFDO2dCQUN4QixJQUFJLENBQUMsR0FBRyxJQUFJLENBQUM7Z0JBQ2IsT0FBTyxDQUFDLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO29CQUNsQixNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsS0FBSyxFQUFHLENBQUM7b0JBQ3JCLElBQUksQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQUMsRUFBRSxDQUFDO3dCQUNaLENBQUMsQ0FBQyxDQUFDLENBQUMsR0FBRyxFQUFFLENBQUM7b0JBQ2QsQ0FBQztvQkFDRCxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO2dCQUNiLENBQUM7WUFDTCxDQUFDO1lBQ0QsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQyxDQUFDO1FBRUYsTUFBTSxlQUFlLEdBQUcsQ0FBQyxHQUFXLEVBQUUsSUFBUyxFQUFXLEVBQUU7WUFDeEQsSUFBSSxJQUFJLEtBQUssSUFBSSxFQUFFLENBQUM7Z0JBQ2hCLE9BQU8sS0FBSyxDQUFDO1lBQ2pCLENBQUM7WUFDRCxNQUFNLEdBQUcsR0FBRyxLQUFLLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDO1lBQzVCLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUNWLElBQUksQ0FBQyxHQUFHLElBQUksQ0FBQztZQUNiLE9BQU8sR0FBRyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDO2dCQUNqQixDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO2dCQUNkLENBQUMsRUFBRSxDQUFDO1lBQ1IsQ0FBQztZQUNELE9BQU8sQ0FBQyxLQUFLLEdBQUcsQ0FBQyxNQUFNLElBQUksTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxNQUFNLEtBQUssQ0FBQyxDQUFDO1FBQzNELENBQUMsQ0FBQztRQUVGLE1BQU0sYUFBYSxHQUFHLEdBQUcsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLGVBQWUsQ0FBQyxHQUFHLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQztRQUN4RSxNQUFNLGFBQWEsR0FBRyxHQUFHLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxlQUFlLENBQUMsR0FBRyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUM7UUFFeEUsTUFBTSxRQUFRLEdBQUcsS0FBSyxFQUFFLE9BQWUsRUFBRSxNQUFjLEVBQUUsT0FBZSxFQUFFLEVBQUU7WUFDeEUsTUFBTSxXQUFXLEdBQUcsRUFBRSxDQUFDLElBQUksQ0FBQyxPQUFPLEVBQUUsTUFBTSxDQUFDLENBQUM7WUFDN0MsTUFBTSxJQUFJLEdBQUcsTUFBTSxFQUFFLENBQUMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxDQUFDO1lBQ3hDLElBQUksSUFBSSxDQUFDLFdBQVcsRUFBRSxFQUFFLENBQUM7Z0JBQ3JCLE1BQU0sS0FBSyxHQUFHLE1BQU0sRUFBRSxDQUFDLE9BQU8sQ0FBQyxXQUFXLENBQUMsQ0FBQztnQkFDNUMsTUFBTSxTQUFTLEdBQW1CLEVBQUUsQ0FBQztnQkFDckMsS0FBSyxNQUFNLENBQUMsSUFBSSxLQUFLLEVBQUUsQ0FBQztvQkFDcEIsSUFBSSxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUMsS0FBSyxJQUFJLEVBQUUsQ0FBQzt3QkFBQyxTQUFTO29CQUFDLENBQUM7b0JBQzFDLE1BQU0sYUFBYSxHQUFHLEVBQUUsQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUMsQ0FBQyxDQUFDO29CQUN6QyxJQUFJLGFBQWEsSUFBSSxlQUFlLENBQUMsYUFBYSxFQUFFLGFBQWEsQ0FBQyxFQUFFLENBQUM7d0JBQ2pFLElBQUksYUFBYSxJQUFJLGVBQWUsQ0FBQyxhQUFhLEVBQUUsYUFBYSxDQUFDLEVBQUUsQ0FBQzs0QkFDakUsVUFBVTt3QkFDZCxDQUFDOzZCQUFNLENBQUM7NEJBQ0osT0FBTyxDQUFDLEdBQUcsQ0FBQyxnQkFBZ0IsT0FBTyxJQUFJLGFBQWEsT0FBTyxPQUFPLEVBQUUsQ0FBQyxDQUFDOzRCQUN0RSxTQUFTO3dCQUNiLENBQUM7b0JBQ0wsQ0FBQztvQkFDRCxTQUFTLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxPQUFPLEVBQUUsYUFBYSxFQUFFLE9BQU8sQ0FBQyxDQUFDLENBQUM7Z0JBQzlELENBQUM7Z0JBQ0QsTUFBTSxPQUFPLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO1lBQ2pDLENBQUM7aUJBQU0sSUFBSSxJQUFJLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQztnQkFDdkIsOEVBQThFO2dCQUM5RSxNQUFNLElBQUksQ0FBQyxhQUFhLENBQUMsV0FBVyxFQUFFLEVBQUUsQ0FBQyxJQUFJLENBQUMsT0FBTyxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUM7WUFDcEUsQ0FBQztRQUNMLENBQUMsQ0FBQztRQUVGLE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxFQUFFLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQyxJQUFJLENBQUMsT0FBTyxFQUFFLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQztRQUNoRixNQUFNLE1BQU0sR0FBRyxJQUFJLENBQUMsbUJBQW1CLENBQUMsRUFBRSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLE9BQU8sRUFBRSxFQUFFLENBQUMsQ0FBQyxDQUFDLENBQUM7UUFDNUUsTUFBTSxRQUFRLENBQUMsT0FBTyxFQUFFLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQztJQUMxQyxDQUFDO0lBRUQsTUFBTSxDQUFDLEtBQUssQ0FBQyxhQUFhLENBQUMsUUFBa0QsRUFBRSxRQUFnQjtRQUMzRixRQUFRLEdBQUcsSUFBSSxDQUFDLG1CQUFtQixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzlDLElBQUksQ0FBQyxFQUFFLENBQUMsVUFBVSxDQUFDLFFBQVEsQ0FBQyxFQUFFLENBQUM7WUFDM0IsT0FBTyxDQUFDLEdBQUcsQ0FBQyx3Q0FBd0MsUUFBUSxFQUFFLENBQUMsQ0FBQztZQUNoRSxPQUFPO1FBQ1gsQ0FBQztRQUNELHVFQUF1RTtRQUN2RSxNQUFNLEtBQUssR0FBRyxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLENBQUM7UUFFekUsTUFBTSxVQUFVLEdBQUcsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFO1lBQy9CLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRTtnQkFDbkIsQ0FBQyxHQUFHLENBQUMsQ0FBQyxPQUFPLENBQUMsSUFBSSxNQUFNLENBQUMsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxFQUFFLElBQUksQ0FBQyxtQkFBbUIsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQztZQUN2RSxDQUFDLENBQUMsQ0FBQztZQUNILE9BQU8sQ0FBQyxDQUFDO1FBQ2IsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDO1FBRWQsTUFBTSxFQUFFLENBQUMsU0FBUyxDQUFDLFFBQVEsRUFBRSxVQUFVLENBQUMsQ0FBQztJQUM3QyxDQUFDO0lBR0QsTUFBTSxDQUFDLGtCQUFrQixDQUFDLE1BQWMsRUFBRSxRQUFnQixFQUFFLEdBQVc7UUFDbkUsSUFBSSxDQUFDLENBQUMsRUFBRSxDQUFDLFVBQVUsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLENBQUM7WUFDN0IsT0FBTyxDQUFDLEtBQUssQ0FBQyxRQUFRLFFBQVEsYUFBYSxDQUFDLENBQUM7WUFDN0MsT0FBTztRQUNYLENBQUM7UUFDRCxNQUFNLEtBQUssR0FBRyxFQUFFLENBQUMsWUFBWSxDQUFDLFFBQVEsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDdEUsS0FBSyxNQUFNLENBQUMsSUFBSSxLQUFLLEVBQUUsQ0FBQztZQUNwQixNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsS0FBSyxDQUFDLE1BQU0sQ0FBQyxDQUFDO1lBQzFCLElBQUksQ0FBQyxFQUFFLENBQUM7Z0JBQ0osT0FBTyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUM7WUFDbEIsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0lBRUQsTUFBTSxDQUFDLEtBQUssQ0FBQyxNQUFNLENBQUMsR0FBVyxFQUFFLElBQWMsRUFBRSxNQUFlLEVBQUUsR0FBWTtRQUMxRSxPQUFPLElBQUksT0FBTyxDQUFPLENBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxFQUFFO1lBQ3pDLE9BQU8sQ0FBQyxHQUFHLENBQUMsYUFBYSxHQUFHLElBQUksSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7WUFDbEQsTUFBTSxFQUFFLEdBQUcsSUFBQSxxQkFBSyxFQUFDLEdBQUcsRUFBRSxJQUFJLEVBQUU7Z0JBQ3hCLEtBQUssRUFBRSxJQUFJO2dCQUNYLEdBQUcsRUFBRSxPQUFPLENBQUMsR0FBRztnQkFDaEIsR0FBRyxFQUFFLEdBQUksSUFBSSxPQUFPLENBQUMsR0FBRyxFQUFFO2FBQzdCLENBQUMsQ0FBQztZQUNILElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDVixFQUFFLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLEVBQUUsRUFBRTtvQkFDM0IsT0FBTyxDQUFDLEdBQUcsQ0FBQyxXQUFXLEdBQUcsS0FBSyxLQUFLLEVBQUUsQ0FBQyxDQUFDO2dCQUM1QyxDQUFDLENBQUMsQ0FBQztnQkFDSCxFQUFFLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLEVBQUUsRUFBRTtvQkFDM0IsT0FBTyxDQUFDLEdBQUcsQ0FBQyxXQUFXLEdBQUcsYUFBYSxLQUFLLEVBQUUsQ0FBQyxDQUFDO2dCQUNwRCxDQUFDLENBQUMsQ0FBQztZQUNQLENBQUM7WUFDRCxFQUFFLENBQUMsRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDLElBQUksRUFBRSxNQUFNLEVBQUUsRUFBRTtnQkFDM0IsSUFBSSxJQUFJLEtBQUssQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7b0JBQ3hCLE1BQU0sQ0FBQyxrQkFBa0IsR0FBRyxJQUFJLElBQUksQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDO2dCQUN0RCxDQUFDO3FCQUFNLENBQUM7b0JBQ0osT0FBTyxFQUFFLENBQUM7Z0JBQ2QsQ0FBQztZQUNMLENBQUMsQ0FBQyxDQUFDO1lBQ0gsRUFBRSxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxHQUFVLEVBQUUsRUFBRTtnQkFDMUIsTUFBTSxDQUFDLEdBQUcsQ0FBQyxDQUFDO1lBQ2hCLENBQUMsQ0FBQyxDQUFDO1lBQ0gsRUFBRSxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxJQUFJLEVBQUUsTUFBTSxFQUFFLEVBQUU7Z0JBQzVCLElBQUksSUFBSSxLQUFLLENBQUMsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO29CQUN4QixNQUFNLENBQUMsa0JBQWtCLEdBQUcsSUFBSSxJQUFJLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQztnQkFDdEQsQ0FBQztxQkFBTSxDQUFDO29CQUNKLE9BQU8sRUFBRSxDQUFDO2dCQUNkLENBQUM7WUFDTCxDQUFDLENBQUMsQ0FBQztRQUNQLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVELE1BQU0sQ0FBQyxVQUFVLENBQUMsUUFBZ0I7UUFDOUIsTUFBTSxPQUFPLEdBQUcsRUFBRSxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUNyQyxNQUFNLGNBQWMsR0FBRyxFQUFFLENBQUMsUUFBUSxDQUFDLFFBQVEsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUN0RCxRQUFRLEdBQUcsRUFBRSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUMsT0FBTyxDQUFDLFFBQVEsQ0FBQyxFQUFFLGNBQWMsQ0FBQyxDQUFDO1FBRXpELE9BQU8sQ0FBQyxDQUFDLGdCQUFRLENBQUMsSUFBSSxDQUFDLENBQUMsR0FBRyxFQUFFLEVBQUU7WUFDM0IsT0FBTyxFQUFFLENBQUMsVUFBVSxDQUFDLFFBQVEsR0FBRyxHQUFHLENBQUMsQ0FBQztRQUN6QyxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFRCxNQUFNLENBQUMsYUFBYTtRQUNoQixJQUFJLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxTQUFTLEVBQUUsQ0FBQztZQUN6QixPQUFPLENBQUMsR0FBRyxDQUFDLGlDQUFpQyxDQUFDLENBQUM7UUFDbkQsQ0FBQztRQUNELE1BQU0sUUFBUSxHQUFHLFFBQVEsQ0FBQyxLQUFLLENBQUMsTUFBTSxDQUFDLENBQUM7UUFDeEMsSUFBSSxDQUFDLFFBQVEsRUFBRSxDQUFDO1lBQ1osT0FBTyxDQUFDLEtBQUssQ0FBQyw2QkFBNkIsQ0FBQyxDQUFDO1FBQ2pELENBQUM7YUFBTSxDQUFDO1lBQ0osSUFBSSxDQUFDO2dCQUNELE1BQU0sT0FBTyxHQUFHLElBQUEsd0JBQVEsRUFBQyxJQUFJLFFBQVEsQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFlBQVksQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNoRixJQUFJLFlBQVksQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztvQkFDN0IsT0FBTyxJQUFJLENBQUM7Z0JBQ2hCLENBQUM7cUJBQU0sQ0FBQztvQkFDSixPQUFPLENBQUMsS0FBSyxDQUFDLHlCQUF5QixDQUFDLENBQUM7Z0JBQzdDLENBQUM7WUFDTCxDQUFDO1lBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztnQkFDVCxPQUFPLENBQUMsS0FBSyxDQUFDLGdDQUFnQyxDQUFDLENBQUM7Z0JBQ2hELE9BQU8sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDckIsQ0FBQztRQUNMLENBQUM7UUFDRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRUQsTUFBTSxDQUFDLFVBQVUsQ0FBQyxJQUFZLEVBQUUsSUFBWTtRQUN4QyxJQUFJLENBQUM7WUFDRCxFQUFFLENBQUMsVUFBVSxDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQztZQUMxQixPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO1FBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUM7UUFDZixPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDO0lBRUQsTUFBTSxDQUFDLEtBQUssQ0FBQyxVQUFrQjtRQUMzQiw0QkFBNEI7UUFDNUIsTUFBTSxLQUFLLEdBQUcsQ0FBQyxVQUFVLENBQUMsQ0FBQztRQUMzQixNQUFNLFVBQVUsR0FBRyxFQUFFLENBQUMsUUFBUSxFQUFFLEtBQUssT0FBTyxDQUFDO1FBQzdDLElBQUksVUFBVSxFQUFFLENBQUM7WUFDYixLQUFLLENBQUMsSUFBSSxDQUFDLFVBQVUsR0FBRyxNQUFNLENBQUMsQ0FBQztRQUNwQyxDQUFDO1FBQ0Qsb0NBQW9DO1FBQ3BDLE1BQU0sUUFBUSxHQUFHLFVBQVUsQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7UUFDMUYsSUFBSSxDQUFDLFFBQVEsSUFBSSxRQUFRLENBQUMsTUFBTSxLQUFLLENBQUMsRUFBRSxDQUFDO1lBQ3JDLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFDRCw2Q0FBNkM7UUFDN0MsS0FBSyxNQUFNLEdBQUcsSUFBSSxRQUFRLEVBQUUsQ0FBQztZQUN6QixLQUFLLE1BQU0sUUFBUSxJQUFJLEtBQUssRUFBRSxDQUFDO2dCQUMzQixNQUFNLFFBQVEsR0FBRyxFQUFFLENBQUMsSUFBSSxDQUFDLEdBQUcsRUFBRSxRQUFRLENBQUMsQ0FBQztnQkFDeEMsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLFFBQVEsQ0FBQyxFQUFFLENBQUM7b0JBQzFCLElBQUksVUFBVSxJQUFJLFFBQVEsQ0FBQyxVQUFVLENBQUMsUUFBUSxFQUFFLEVBQUUsQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQzt3QkFDakUsT0FBTyxRQUFRLENBQUM7b0JBQ3BCLENBQUM7Z0JBQ0wsQ0FBQztZQUNMLENBQUM7UUFDTCxDQUFDO1FBQ0QsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztDQUNKO0FBcFpELDRCQW9aQztBQUVZLFFBQUEsVUFBVSxHQUFHO0lBQ3RCLG1CQUFtQjtRQUNmLElBQUksQ0FBQztZQUNELE1BQU0sTUFBTSxHQUFHLElBQUEsd0JBQVEsRUFBQywyQkFBMkIsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQztZQUN0RSxPQUFPLE1BQU0sQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxtQkFBbUIsQ0FBRSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7UUFDbEUsQ0FBQztRQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDVCxPQUFPLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ2pCLG9DQUFvQztZQUNwQyxPQUFPLEVBQUUsQ0FBQztRQUNkLENBQUM7SUFDTCxDQUFDO0lBRUQsS0FBSyxDQUFDLFVBQVUsQ0FBQyxHQUFXLEVBQUUsSUFBYyxFQUFFLEVBQTJEO1FBQ3JHLE9BQU8sSUFBSSxPQUFPLENBQVUsQ0FBQyxPQUFPLEVBQUUsTUFBTSxFQUFFLEVBQUU7WUFDNUMsTUFBTSxFQUFFLEdBQUcsSUFBQSxxQkFBSyxFQUFDLEdBQUcsRUFBRSxJQUFJLENBQUMsQ0FBQztZQUM1QixNQUFNLE1BQU0sR0FBYSxFQUFFLENBQUM7WUFDNUIsTUFBTSxNQUFNLEdBQWEsRUFBRSxDQUFDO1lBQzVCLEVBQUUsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzVDLEVBQUUsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzVDLEVBQUUsQ0FBQyxFQUFFLENBQUMsT0FBTyxFQUFFLENBQUMsSUFBSSxFQUFFLE1BQU0sRUFBRSxFQUFFO2dCQUM1QixJQUFJLEVBQUUsRUFBRSxDQUFDO29CQUNMLEVBQUUsQ0FBQyxJQUFXLEVBQUUsTUFBTSxDQUFDLE1BQU0sQ0FBQyxNQUFNLENBQUMsQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLEVBQUUsTUFBTSxDQUFDLE1BQU0sQ0FBQyxNQUFNLENBQUMsQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQztnQkFDcEcsQ0FBQztnQkFDRCxPQUFPLENBQUMsSUFBSSxLQUFLLENBQUMsQ0FBQyxDQUFDO1lBQ3hCLENBQUMsQ0FBQyxDQUFDO1FBQ1AsQ0FBQyxDQUFDLENBQUM7SUFDUCxDQUFDO0lBRUQsUUFBUSxDQUFDLElBQWMsRUFBRSxPQUFnQjtRQUNyQyxJQUFJLFNBQVMsR0FBRyxLQUFLLENBQUMsU0FBUyxDQUFDO1FBQ2hDLElBQUksT0FBTyxDQUFDLFFBQVEsS0FBSyxPQUFPLElBQUksU0FBUyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxDQUFDO1lBQzlELFNBQVMsR0FBRyxJQUFJLFNBQVMsR0FBRyxDQUFDO1FBQ2pDLENBQUM7YUFBTSxDQUFDO1lBQ0osU0FBUyxHQUFHLFNBQVMsQ0FBQyxPQUFPLENBQUMsSUFBSSxFQUFFLEtBQUssQ0FBQyxDQUFDO1FBQy9DLENBQUM7UUFDRCwyRkFBMkY7UUFDM0YsTUFBTSxNQUFNLEdBQVEsRUFBRSxDQUFDO1FBQ3ZCLE1BQU0sQ0FBQyxNQUFNLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQztRQUNuQyxNQUFNLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQyxXQUFXLEVBQUUsQ0FBQyxVQUFVLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQyxPQUFPLE1BQU0sQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1FBRW5HLE9BQU8sSUFBSSxPQUFPLENBQU8sQ0FBQyxPQUFPLEVBQUUsTUFBTSxFQUFFLEVBQUU7WUFDekMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxPQUFPLFNBQVMsSUFBSSxJQUFJLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQztZQUNsRCxNQUFNLEVBQUUsR0FBRyxJQUFBLHFCQUFLLEVBQUMsU0FBUyxFQUFFLElBQUksRUFBRTtnQkFDOUIsS0FBSyxFQUFFLENBQUMsTUFBTSxFQUFFLE1BQU0sRUFBRSxNQUFNLENBQUM7Z0JBQy9CLEdBQUcsRUFBRSxNQUFNO2dCQUNYLEtBQUssRUFBRSxJQUFJO2dCQUNYLEdBQUcsRUFBRSxPQUFPO2FBQ2YsQ0FBQyxDQUFDO1lBQ0gsRUFBRSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUMsTUFBTSxFQUFFLENBQUMsSUFBUyxFQUFFLEVBQUU7Z0JBQy9CLE1BQU0sR0FBRyxHQUFHLEtBQUssQ0FBQyxNQUFNLENBQUMsSUFBSSxFQUFFLEtBQUssQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDO2dCQUNqRCxJQUFJLFVBQVUsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQztvQkFDdkIsT0FBTyxDQUFDLEdBQUcsQ0FBQyxnQkFBZ0IsR0FBRyxFQUFFLENBQUMsQ0FBQztnQkFDdkMsQ0FBQztxQkFBTSxDQUFDO29CQUNKLE9BQU8sQ0FBQyxHQUFHLENBQUMsV0FBVyxHQUFHLEVBQUUsQ0FBQyxDQUFDO2dCQUNsQyxDQUFDO1lBQ0wsQ0FBQyxDQUFDLENBQUM7WUFDSCxFQUFFLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxJQUFTLEVBQUUsRUFBRTtnQkFDL0IsTUFBTSxHQUFHLEdBQUcsS0FBSyxDQUFDLE1BQU0sQ0FBQyxJQUFJLEVBQUUsS0FBSyxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7Z0JBQ2pELElBQUksZUFBZSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsSUFBSSxVQUFVLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUM7b0JBQ3BELE9BQU8sQ0FBQyxHQUFHLENBQUMsZ0JBQWdCLEdBQUcsRUFBRSxDQUFDLENBQUM7Z0JBQ3ZDLENBQUM7cUJBQU0sQ0FBQztvQkFDSixPQUFPLENBQUMsS0FBSyxDQUFDLGVBQWUsR0FBRyxFQUFFLENBQUMsQ0FBQztnQkFDeEMsQ0FBQztZQUNMLENBQUMsQ0FBQyxDQUFDO1lBQ0gsRUFBRSxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxJQUFZLEVBQUUsR0FBUSxFQUFFLEVBQUU7Z0JBQ3RDLElBQUksSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO29CQUNiLE1BQU0sQ0FBQyxJQUFJLEtBQUssQ0FBQywyQkFBMkIsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsWUFBWSxJQUFJLGFBQWEsR0FBRyxFQUFFLENBQUMsQ0FBQyxDQUFDO29CQUMvRixPQUFPO2dCQUNYLENBQUM7Z0JBQ0QsT0FBTyxFQUFFLENBQUM7WUFDZCxDQUFDLENBQUMsQ0FBQztRQUNQLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVELGFBQWEsQ0FBQyxJQUFjO1FBQ3hCLHNEQUFzRDtRQUN0RCwyRkFBMkY7UUFDM0YsTUFBTSxNQUFNLEdBQVEsRUFBRSxDQUFDO1FBQ3ZCLE1BQU0sQ0FBQyxNQUFNLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQztRQUNuQyxNQUFNLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQyxXQUFXLEVBQUUsQ0FBQyxVQUFVLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQyxPQUFPLE1BQU0sQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1FBRW5HLE9BQU8sSUFBSSxPQUFPLENBQU8sQ0FBQyxPQUFPLEVBQUUsTUFBTSxFQUFFLEVBQUU7WUFDekMsT0FBTyxDQUFDLEdBQUcsQ0FBQyx1QkFBdUIsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7WUFDckQsTUFBTSxjQUFjLEdBQUcsUUFBUSxDQUFDLEtBQUssQ0FBQyxZQUFZLENBQUMsQ0FBQztZQUNwRCxJQUFJLENBQUMsY0FBYyxFQUFFLENBQUM7Z0JBQ2xCLE9BQU8sQ0FBQyxLQUFLLENBQUMsaUNBQWlDLENBQUMsQ0FBQztZQUNyRCxDQUFDO2lCQUFNLENBQUM7Z0JBQ0osT0FBTyxDQUFDLEdBQUcsQ0FBQyx1QkFBdUIsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7Z0JBQ3JELE1BQU0sRUFBRSxHQUFHLElBQUEscUJBQUssRUFBQyxjQUFjLEVBQUUsSUFBSSxFQUFFO29CQUNuQyxLQUFLLEVBQUUsQ0FBQyxNQUFNLEVBQUUsTUFBTSxFQUFFLE1BQU0sQ0FBQztvQkFDL0IsR0FBRyxFQUFFLE1BQU07b0JBQ1gsS0FBSyxFQUFFLElBQUk7aUJBQ2QsQ0FBQyxDQUFDO2dCQUNILEVBQUUsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDLElBQVMsRUFBRSxFQUFFO29CQUMvQixPQUFPLENBQUMsR0FBRyxDQUFDLGdCQUFnQixLQUFLLENBQUMsTUFBTSxDQUFDLElBQUksRUFBRSxLQUFLLENBQUMsQ0FBQyxRQUFRLEVBQUUsRUFBRSxDQUFDLENBQUM7Z0JBQ3hFLENBQUMsQ0FBQyxDQUFDO2dCQUNILEVBQUUsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDLElBQVMsRUFBRSxFQUFFO29CQUMvQixPQUFPLENBQUMsS0FBSyxDQUFDLGdCQUFnQixLQUFLLENBQUMsTUFBTSxDQUFDLElBQUksRUFBRSxLQUFLLENBQUMsQ0FBQyxRQUFRLEVBQUUsRUFBRSxDQUFDLENBQUM7Z0JBQzFFLENBQUMsQ0FBQyxDQUFDO2dCQUNILEVBQUUsQ0FBQyxFQUFFLENBQUMsT0FBTyxFQUFFLENBQUMsSUFBWSxFQUFFLEdBQVEsRUFBRSxFQUFFO29CQUN0QyxJQUFJLElBQUksS0FBSyxDQUFDLEVBQUUsQ0FBQzt3QkFDYixNQUFNLENBQUMsSUFBSSxLQUFLLENBQUMscUNBQXFDLElBQUksQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLFlBQVksSUFBSSxhQUFhLEdBQUcsRUFBRSxDQUFDLENBQUMsQ0FBQzt3QkFDekcsT0FBTztvQkFDWCxDQUFDO29CQUNELE9BQU8sRUFBRSxDQUFDO2dCQUNkLENBQUMsQ0FBQyxDQUFDO1lBQ1AsQ0FBQztRQUNMLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztDQUNKLENBQUM7QUFFRixNQUFhLEtBQUs7SUFDUCxNQUFNLENBQUMsVUFBVSxDQUFTLENBQUMsV0FBVztJQUN0QyxNQUFNLENBQUMsVUFBVSxDQUFTLENBQUMsa0JBQWtCO0lBQzdDLE1BQU0sQ0FBQyxVQUFVLENBQVMsQ0FBQyxZQUFZO0lBQ3ZDLE1BQU0sQ0FBQyxTQUFTLENBQVM7SUFDaEM7O09BRUc7SUFDSyxRQUFRLENBQVM7SUFDekI7O09BRUc7SUFDSyx1QkFBdUIsQ0FBUztJQUN4Qzs7T0FFRztJQUNJLFFBQVEsQ0FBUztJQUV4Qjs7T0FFRztJQUNJLGNBQWMsQ0FBUztJQUU5QixZQUFZLE1BQTJCO1FBQ25DLEtBQUssQ0FBQyxVQUFVLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUNyQyxLQUFLLENBQUMsVUFBVSxHQUFHLE1BQU0sQ0FBQyxPQUFPLENBQUM7UUFDbEMsS0FBSyxDQUFDLFVBQVUsR0FBRyxNQUFNLENBQUMsZ0JBQWdCLENBQUM7UUFDM0MsS0FBSyxDQUFDLFNBQVMsR0FBRyxNQUFNLENBQUMsU0FBUyxDQUFDO1FBQ25DLElBQUksQ0FBQyxRQUFRLEdBQUcsTUFBTSxDQUFDLFFBQVEsQ0FBQztRQUNoQyxJQUFJLENBQUMsUUFBUSxHQUFHLE1BQU0sQ0FBQyxRQUFRLENBQUM7UUFDaEMsSUFBSSxDQUFDLGNBQWMsR0FBRyxNQUFNLENBQUMsY0FBYyxDQUFDO1FBQzVDLElBQUksTUFBTSxDQUFDLFFBQVEsS0FBSyxTQUFTLEVBQUUsQ0FBQztZQUNoQyxJQUFJLENBQUMsdUJBQXVCLEdBQUksTUFBTSxDQUFDLGNBQXNCLENBQUMsY0FBYyxLQUFLLE9BQU8sQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUM7UUFDakgsQ0FBQzthQUFNLENBQUM7WUFDSixJQUFJLENBQUMsdUJBQXVCLEdBQUcsTUFBTSxDQUFDLFlBQVksQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLFlBQVksQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQztRQUM3RixDQUFDO0lBQ0wsQ0FBQztJQUdEOztPQUVHO0lBQ0gsSUFBSSxjQUFjO1FBQ2QsT0FBTyxFQUFFLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxVQUFVLEVBQUUsUUFBUSxFQUFFLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQztJQUNuRSxDQUFDO0lBRUQ7O09BRUc7SUFDSCxJQUFJLGdCQUFnQjtRQUNoQixPQUFPLEVBQUUsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLHdCQUF3QixFQUFFLFFBQVEsQ0FBQyxDQUFDO0lBQzVELENBQUM7SUFFRDs7T0FFRztJQUNILElBQUksc0JBQXNCO1FBQ3RCLE9BQU8sRUFBRSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsVUFBVSxFQUFFLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQztJQUN6RCxDQUFDO0lBRUQ7O09BRUc7SUFDSCxJQUFJLHdCQUF3QjtRQUN4QixPQUFPLEVBQUUsQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDLFVBQVUsRUFBRSxXQUFXLENBQUMsQ0FBQztJQUNsRCxDQUFDO0lBRUQ7O09BRUc7SUFDSCxJQUFJLHdCQUF3QjtRQUN4QixPQUFPLEVBQUUsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLHNCQUFzQixFQUFFLElBQUksQ0FBQyx1QkFBdUIsQ0FBQyxDQUFDO0lBQzlFLENBQUM7SUFFRDs7T0FFRztJQUNILElBQUksMEJBQTBCO1FBQzFCLE9BQU8sRUFBRSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsd0JBQXdCLEVBQUUsSUFBSSxDQUFDLFFBQVEsQ0FBQyxDQUFDO0lBQ2pFLENBQUM7SUFFRDs7T0FFRztJQUNILElBQUksWUFBWTtRQUNaLE9BQU8sRUFBRSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsUUFBUSxFQUFFLE1BQU0sQ0FBQyxDQUFDO0lBQzFDLENBQUM7Q0FDSjtBQXZGRCxzQkF1RkMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBwcyBmcm9tICdwYXRoJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGV4ZWNTeW5jLCBzcGF3biB9IGZyb20gJ2NoaWxkX3Byb2Nlc3MnO1xuaW1wb3J0ICogYXMgb3MgZnJvbSAnb3MnO1xuaW1wb3J0IHR5cGUgeyBDb2Nvc1BhcmFtcyB9IGZyb20gJy4vYmFzZS9kZWZhdWx0JztcbmNvbnN0IGljb252ID0gcmVxdWlyZSgnaWNvbnYtbGl0ZScpO1xuXG5cbi8vIOWboOS4uuWKoOWvhuWQjuacieWkmuS4quWQjue8gFxuZXhwb3J0IGNvbnN0IEVYVF9MSVNUID0gWycuanMnLCAnLmNjYycsICcuY2NkJywgJy5qc2cnLCAnLmpzYyddO1xuXG5leHBvcnQgY2xhc3MgY2NoZWxwZXIge1xuXG4gICAgc3RhdGljIHJlcGxhY2VFbnZWYXJpYWJsZXMoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgICAgICByZXR1cm4gc3RyLnJlcGxhY2UoL1xcJFxceyhbXn1dKilcXH0vZywgKF8sIG4pID0+IHByb2Nlc3MuZW52W25dID09PSB1bmRlZmluZWQgPyBfIDogcHJvY2Vzcy5lbnZbbl0hKVxuICAgICAgICAgICAgLnJlcGxhY2UoLyh+KS9nLCAoXywgbikgPT4gcHJvY2Vzcy5lbnYuSE9NRSEpO1xuICAgIH1cblxuXG4gICAgc3RhdGljIGZpeFBhdGgocDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICAgICAgcCA9IHRoaXMucmVwbGFjZUVudlZhcmlhYmxlcyhwKTtcbiAgICAgICAgaWYgKG9zLnBsYXRmb3JtKCkgPT09ICd3aW4zMicpIHtcbiAgICAgICAgICAgIC8vIOebruWJjeacqumZkOWItuepuuagvO+8jOaXoOmcgOaKpemUmVxuICAgICAgICAgICAgLy8gaWYgKHAuaW5kZXhPZignICcpID49IDApIHtcbiAgICAgICAgICAgIC8vICAgICBjb25zb2xlLmVycm9yKGBzcGFjZSBmb3VuZCBpbiBwYXRoIFwiJHtwfVwiYCk7XG4gICAgICAgICAgICAvLyB9XG4gICAgICAgICAgICByZXR1cm4gcC5yZXBsYWNlKC9cXFxcL2csICcvJykucmVwbGFjZSgvXFwvKy8sICcvJyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHA7XG4gICAgfVxuXG4gICAgc3RhdGljIGFzeW5jIGRlbGF5KG1zOiBudW1iZXIpIHtcbiAgICAgICAgcmV0dXJuIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgICAgIHJlc29sdmUoKTtcbiAgICAgICAgICAgIH0sIG1zKTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgc3RhdGljIGpvaW4ocDE6IHN0cmluZywgLi4ucDI6IHN0cmluZ1tdKTogc3RyaW5nIHtcblxuICAgICAgICBjb25zdCBsID0gcDIubWFwKCh4KSA9PiB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoeCkpO1xuICAgICAgICBpZiAocHMuaXNBYnNvbHV0ZShsW2wubGVuZ3RoIC0gMV0pKSB7IHJldHVybiBsW2wubGVuZ3RoIC0gMV07IH1cbiAgICAgICAgcmV0dXJuIHBzLmpvaW4odGhpcy5yZXBsYWNlRW52VmFyaWFibGVzKHAxKSwgLi4ucDIpO1xuICAgIH1cblxuICAgIHN0YXRpYyBjb3B5RmlsZVN5bmMoc3JjUm9vdDogc3RyaW5nLCBzcmNGaWxlOiBzdHJpbmcsIGRzdFJvb3Q6IHN0cmluZywgZHN0RmlsZTogc3RyaW5nKSB7XG5cbiAgICAgICAgLy8gY29uc29sZS5sb2coYGNvcHlGaWxlU3luYyBhcmdzOiAke0pTT04uc3RyaW5naWZ5KGFyZ3VtZW50cyl9YCk7XG4gICAgICAgIHNyY1Jvb3QgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoc3JjUm9vdCk7XG4gICAgICAgIHNyY0ZpbGUgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoc3JjRmlsZSk7XG4gICAgICAgIGRzdFJvb3QgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoZHN0Um9vdCk7XG4gICAgICAgIGRzdEZpbGUgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoZHN0RmlsZSk7XG4gICAgICAgIGNvbnN0IHNyYyA9IHBzLmlzQWJzb2x1dGUoc3JjRmlsZSkgPyBzcmNGaWxlIDogcHMuam9pbihzcmNSb290LCBzcmNGaWxlKTtcbiAgICAgICAgY29uc3QgZHN0ID0gcHMuaXNBYnNvbHV0ZShkc3RGaWxlKSA/IGRzdEZpbGUgOiBwcy5qb2luKGRzdFJvb3QsIGRzdEZpbGUpO1xuICAgICAgICAvLyBjb25zb2xlLmVycm9yKGBjb3B5RmlsZVN5bmMgJHtzcmN9IC0+ICR7ZHN0fWApO1xuICAgICAgICB0aGlzLm1ha2VEaXJlY3RvcnlSZWN1cnNpdmUocHMuZGlybmFtZShkc3QpKTtcbiAgICAgICAgZnMuY29weUZpbGVTeW5jKHNyYywgZHN0KTtcbiAgICB9XG5cbiAgICBzdGF0aWMgYXN5bmMgY29weUZpbGVBc3luYyhzcmM6IHN0cmluZywgZHN0OiBzdHJpbmcpIHtcbiAgICAgICAgLy8gY29uc29sZS5sb2coYFthc3luY10gY29weUZpbGUgJHtzcmN9IC0+ICR7ZHN0fWApO1xuICAgICAgICB0aGlzLm1ha2VEaXJlY3RvcnlSZWN1cnNpdmUocHMucGFyc2UoZHN0KS5kaXIpO1xuICAgICAgICBhd2FpdCBmcy5jb3B5RmlsZShzcmMsIGRzdCk7XG4gICAgfVxuXG4gICAgc3RhdGljIGFzeW5jIGNvcHlSZWN1cnNpdmVBc3luYyhzcmNEaXI6IHN0cmluZywgZHN0OiBzdHJpbmcpIHtcbiAgICAgICAgc3JjRGlyID0gdGhpcy5yZXBsYWNlRW52VmFyaWFibGVzKHNyY0Rpcik7XG4gICAgICAgIGRzdCA9IHRoaXMucmVwbGFjZUVudlZhcmlhYmxlcyhkc3QpO1xuXG4gICAgICAgIGNvbnN0IHRhc2tzOiBQcm9taXNlPGFueT5bXSA9IFtdO1xuICAgICAgICBjb25zdCBzcmNTdGF0ID0gYXdhaXQgZnMuc3RhdChzcmNEaXIpO1xuXG4gICAgICAgIGlmICghc3JjU3RhdCkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgZmFpbGVkIHRvIHN0YXQgJHtzcmNEaXJ9YCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHNyY1N0YXQuaXNEaXJlY3RvcnkoKSkge1xuICAgICAgICAgICAgdGhpcy5tYWtlRGlyZWN0b3J5UmVjdXJzaXZlKGRzdCk7XG4gICAgICAgICAgICBjb25zdCBmaWxlcyA9IGF3YWl0IGZzLnJlYWRkaXIoc3JjRGlyKTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgZiBvZiBmaWxlcykge1xuICAgICAgICAgICAgICAgIGlmIChmID09PSAnLicgfHwgZiA9PT0gJy4uJykgeyBjb250aW51ZTsgfVxuICAgICAgICAgICAgICAgIGNvbnN0IGZwID0gcHMuam9pbihzcmNEaXIsIGYpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHRzayA9IHRoaXMuY29weVJlY3Vyc2l2ZUFzeW5jKGZwLCBwcy5qb2luKGRzdCwgZikpO1xuICAgICAgICAgICAgICAgIHRhc2tzLnB1c2godHNrKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGF3YWl0IFByb21pc2UuYWxsKHRhc2tzKTtcbiAgICAgICAgfSBlbHNlIGlmIChzcmNTdGF0LmlzRmlsZSgpKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMuY29weUZpbGVBc3luYyhzcmNEaXIsIGRzdCk7XG4gICAgICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgdGhpcy5kZWxheSgxMCk7XG4gICAgICAgICAgICAgICAgLy8gY29uc29sZS5sb2coYGVycm9yOiByZXRyeSBjb3B5aW5nICR7c3JjRGlyfSAtPiB0byAke2RzdH0gLi4uICR7ZX1gKTtcbiAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLmNvcHlGaWxlQXN5bmMoc3JjRGlyLCBkc3QpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgc3RhdGljIHByZXBhcmVEaXJzRm9yRmlsZXMoc3JjUm9vdDogc3RyaW5nLCBmaWxlczogc3RyaW5nW10sIGRzdERpcjogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IHRyZWU6IGFueSA9IHt9O1xuICAgICAgICBmb3IgKGNvbnN0IGYgb2YgZmlsZXMpIHtcbiAgICAgICAgICAgIGNvbnN0IHBhcnRzID0gZi5zcGxpdCgnLycpO1xuICAgICAgICAgICAgbGV0IHAgPSB0cmVlO1xuICAgICAgICAgICAgZm9yIChjb25zdCBpIG9mIHBhcnRzKSB7XG4gICAgICAgICAgICAgICAgaWYgKGkgaW4gcCkge1xuICAgICAgICAgICAgICAgICAgICBwID0gcFtpXTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBwID0gcFtpXSA9IHt9O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG1rZGlycyA9IChzcmNEaXI6IHN0cmluZywgYXR0cnM6IGFueSwgZHN0RGlyOiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IHNyY1N0YXQgPSBmcy5zdGF0U3luYyhzcmNEaXIpO1xuICAgICAgICAgICAgaWYgKCFzcmNTdGF0LmlzRGlyZWN0b3J5KCkpIHsgcmV0dXJuOyB9XG4gICAgICAgICAgICBpZiAoIWZzLmV4aXN0c1N5bmMoZHN0RGlyKSkge1xuICAgICAgICAgICAgICAgIC8vIGNvbnNvbGUubG9nKGBwcmVwZXJlRGlyICR7ZHN0RGlyfWApO1xuICAgICAgICAgICAgICAgIGZzLm1rZGlyU3luYyhkc3REaXIpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZm9yIChjb25zdCBpIGluIGF0dHJzKSB7XG4gICAgICAgICAgICAgICAgaWYgKGkgIT09ICcuJyAmJiBpICE9PSAnLi4nKSB7XG4gICAgICAgICAgICAgICAgICAgIG1rZGlycyhwcy5qb2luKHNyY0RpciwgaSksIGF0dHJzW2ldLCBwcy5qb2luKGRzdERpciwgaSkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICBta2RpcnMoc3JjUm9vdCwgdHJlZSwgZHN0RGlyKTtcblxuICAgIH1cblxuICAgIHN0YXRpYyBwYXJhbGxlbENvcHlGaWxlcyhwYXI6IG51bWJlciwgc3JjUm9vdDogc3RyaW5nLCBmaWxlczogc3RyaW5nW10sIGRzdERpcjogc3RyaW5nKSB7XG4gICAgICAgIGxldCBydW5uaW5nVGFza3MgPSAwO1xuICAgICAgICBkc3REaXIgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoZHN0RGlyKTtcbiAgICAgICAgY2NoZWxwZXIucHJlcGFyZURpcnNGb3JGaWxlcyhzcmNSb290LCBmaWxlcywgZHN0RGlyKTtcbiAgICAgICAgcmV0dXJuIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNvcHlBc3luYyA9IGFzeW5jIChzcmM6IHN0cmluZywgZHN0OiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgICAgICBydW5uaW5nVGFza3MgKz0gMTtcbiAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLmNvcHlSZWN1cnNpdmVBc3luYyhzcmMsIGRzdCk7XG4gICAgICAgICAgICAgICAgcnVubmluZ1Rhc2tzIC09IDE7XG4gICAgICAgICAgICAgICAgc2NoZWR1bGVDb3B5KCk7XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgY29uc3Qgc2NoZWR1bGVDb3B5ID0gKCkgPT4ge1xuICAgICAgICAgICAgICAgIGlmIChmaWxlcy5sZW5ndGggPiAwICYmIHJ1bm5pbmdUYXNrcyA8IHBhcikge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBmID0gZmlsZXMuc2hpZnQoKSE7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHNyY0ZpbGUgPSBwcy5qb2luKHNyY1Jvb3QsIGYpO1xuICAgICAgICAgICAgICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyhzcmNGaWxlKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29weUFzeW5jKHNyY0ZpbGUsIHBzLmpvaW4oZHN0RGlyLCBmKSk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgd2FybmluZzogY29weUZpbGU6ICR7c3JjRmlsZX0gbm90IGV4aXN0cyFgKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAoZmlsZXMubGVuZ3RoID09PSAwICYmIHJ1bm5pbmdUYXNrcyA9PT0gMCkge1xuICAgICAgICAgICAgICAgICAgICByZXNvbHZlKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGFyOyBpKyspIHsgc2NoZWR1bGVDb3B5KCk7IH1cbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgc3RhdGljIG1ha2VEaXJlY3RvcnlSZWN1cnNpdmUoZGlyOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKGRpci5sZW5ndGggPT09IDApIHsgcmV0dXJuOyB9XG4gICAgICAgIGNvbnN0IGRpcnM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGxldCBwID0gZGlyO1xuICAgICAgICB3aGlsZSAoIWZzLmV4aXN0c1N5bmMocCkpIHtcbiAgICAgICAgICAgIGRpcnMucHVzaChwKTtcbiAgICAgICAgICAgIHAgPSBwcy5qb2luKHAsICcuLicpO1xuICAgICAgICB9XG4gICAgICAgIHdoaWxlIChkaXJzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIGZzLm1rZGlyU3luYyhkaXJzW2RpcnMubGVuZ3RoIC0gMV0pO1xuICAgICAgICAgICAgZGlycy5sZW5ndGggPSBkaXJzLmxlbmd0aCAtIDE7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBzdGF0aWMgYXN5bmMgcmVtb3ZlRGlyZWN0b3J5UmVjdXJzaXZlKGRpcjogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IHN0YXQgPSBhd2FpdCBmcy5zdGF0KGRpcik7XG4gICAgICAgIGlmIChzdGF0LmlzRmlsZSgpKSB7XG4gICAgICAgICAgICBhd2FpdCBmcy51bmxpbmsoZGlyKTtcbiAgICAgICAgfSBlbHNlIGlmIChzdGF0LmlzRGlyZWN0b3J5KCkpIHtcbiAgICAgICAgICAgIGNvbnN0IGxpc3QgPSBhd2FpdCBmcy5yZWFkZGlyKGRpcik7XG4gICAgICAgICAgICBjb25zdCB0YXNrczogUHJvbWlzZTxhbnk+W10gPSBbXTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgZiBvZiBsaXN0KSB7XG4gICAgICAgICAgICAgICAgaWYgKGYgPT09ICcuJyB8fCBmID09PSAnLi4nKSB7IGNvbnRpbnVlOyB9XG4gICAgICAgICAgICAgICAgY29uc3QgZnAgPSBwcy5qb2luKGRpciwgZik7XG4gICAgICAgICAgICAgICAgdGFza3MucHVzaCh0aGlzLnJlbW92ZURpcmVjdG9yeVJlY3Vyc2l2ZShmcCkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGwodGFza3MpO1xuICAgICAgICAgICAgYXdhaXQgZnMucm1kaXIoZGlyKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHN0YXRpYyBhc3luYyBjb3B5RmlsZXNXaXRoQ29uZmlnKGNmZzogeyBmcm9tOiBzdHJpbmcsIHRvOiBzdHJpbmcsIGluY2x1ZGU/OiBzdHJpbmdbXSwgZXhjbHVkZT86IHN0cmluZ1tdIH0sIHNyY1Jvb3Q6IHN0cmluZywgZHN0Um9vdDogc3RyaW5nKSB7XG5cbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKHNyY1Jvb3QpKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGBjb3B5IGZpbGUgc3JjUm9vdCAke3NyY1Jvb3R9IGlzIG5vdCBleGlzdHMhYCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuXG4gICAgICAgIHNyY1Jvb3QgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoc3JjUm9vdCk7XG4gICAgICAgIGRzdFJvb3QgPSB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMoZHN0Um9vdCk7XG4gICAgICAgIGxldCBmcm9tID0gdGhpcy5yZXBsYWNlRW52VmFyaWFibGVzKGNmZy5mcm9tKTtcbiAgICAgICAgbGV0IHRvID0gdGhpcy5yZXBsYWNlRW52VmFyaWFibGVzKGNmZy50byk7XG4gICAgICAgIGlmIChwcy5pc0Fic29sdXRlKGZyb20pKSB7XG4gICAgICAgICAgICBzcmNSb290ID0gZnJvbTtcbiAgICAgICAgICAgIGZyb20gPSAnLic7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHBzLmlzQWJzb2x1dGUodG8pKSB7XG4gICAgICAgICAgICBkc3RSb290ID0gdG87XG4gICAgICAgICAgICB0byA9ICcuJztcbiAgICAgICAgfVxuXG5cbiAgICAgICAgLy8gY29uc29sZS5sb2coYGNvcHkgJHtKU09OLnN0cmluZ2lmeShjZmcpfSwgJHtmcm9tfSAtPiAke3RvfSBmcm9tICR7c3JjUm9vdH0gLT4gJHtkc3RSb290fWApO1xuXG4gICAgICAgIGNvbnN0IGJ1aWxkUHJlZml4VHJlZSA9IChsaXN0MDogc3RyaW5nW10pID0+IHtcbiAgICAgICAgICAgIGNvbnN0IHRyZWU6IGFueSA9IHt9O1xuICAgICAgICAgICAgY29uc3QgbGlzdCA9IGxpc3QwLm1hcCgoeCkgPT4gQXJyYXkuZnJvbSh4KSk7XG4gICAgICAgICAgICB3aGlsZSAobGlzdC5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdCA9IGxpc3Quc2hpZnQoKSE7XG4gICAgICAgICAgICAgICAgbGV0IHAgPSB0cmVlO1xuICAgICAgICAgICAgICAgIHdoaWxlICh0Lmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgYyA9IHQuc2hpZnQoKSE7XG4gICAgICAgICAgICAgICAgICAgIGlmICghKGMgaW4gcCkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHBbY10gPSB7fTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBwID0gcFtjXTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gdHJlZTtcbiAgICAgICAgfTtcblxuICAgICAgICBjb25zdCBtYXRjaFByZWZpeFRyZWUgPSAoc3RyOiBzdHJpbmcsIHRyZWU6IGFueSk6IGJvb2xlYW4gPT4ge1xuICAgICAgICAgICAgaWYgKHRyZWUgPT09IG51bGwpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBhcnIgPSBBcnJheS5mcm9tKHN0cik7XG4gICAgICAgICAgICBsZXQgaSA9IDA7XG4gICAgICAgICAgICBsZXQgcCA9IHRyZWU7XG4gICAgICAgICAgICB3aGlsZSAoYXJyW2ldIGluIHApIHtcbiAgICAgICAgICAgICAgICBwID0gcFthcnJbaV1dO1xuICAgICAgICAgICAgICAgIGkrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiBpID09PSBhcnIubGVuZ3RoICYmIE9iamVjdC5rZXlzKHApLmxlbmd0aCA9PT0gMDtcbiAgICAgICAgfTtcblxuICAgICAgICBjb25zdCBpbmNsdWRlUHJlZml4ID0gY2ZnLmluY2x1ZGUgPyBidWlsZFByZWZpeFRyZWUoY2ZnLmluY2x1ZGUpIDogbnVsbDtcbiAgICAgICAgY29uc3QgZXhjbHVkZVByZWZpeCA9IGNmZy5leGNsdWRlID8gYnVpbGRQcmVmaXhUcmVlKGNmZy5leGNsdWRlKSA6IG51bGw7XG5cbiAgICAgICAgY29uc3QgY3BSQXN5bmMgPSBhc3luYyAoc3JjUm9vdDogc3RyaW5nLCBzcmNEaXI6IHN0cmluZywgZHN0Um9vdDogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBjdXJyRnVsbERpciA9IHBzLmpvaW4oc3JjUm9vdCwgc3JjRGlyKTtcbiAgICAgICAgICAgIGNvbnN0IHN0YXQgPSBhd2FpdCBmcy5zdGF0KGN1cnJGdWxsRGlyKTtcbiAgICAgICAgICAgIGlmIChzdGF0LmlzRGlyZWN0b3J5KCkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBmaWxlcyA9IGF3YWl0IGZzLnJlYWRkaXIoY3VyckZ1bGxEaXIpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHN1YkNvcGllczogUHJvbWlzZTxhbnk+W10gPSBbXTtcbiAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IGYgb2YgZmlsZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGYgPT09ICcuJyB8fCBmID09PSAnLi4nKSB7IGNvbnRpbnVlOyB9XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHBhdGhJblNyY1Jvb3QgPSBwcy5qb2luKHNyY0RpciwgZik7XG4gICAgICAgICAgICAgICAgICAgIGlmIChleGNsdWRlUHJlZml4ICYmIG1hdGNoUHJlZml4VHJlZShwYXRoSW5TcmNSb290LCBleGNsdWRlUHJlZml4KSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGluY2x1ZGVQcmVmaXggJiYgbWF0Y2hQcmVmaXhUcmVlKHBhdGhJblNyY1Jvb3QsIGluY2x1ZGVQcmVmaXgpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLy8gaW5jbHVkZVxuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgIC0gc2tpcCBjb3B5ICR7c3JjUm9vdH0gJHtwYXRoSW5TcmNSb290fSB0byAke2RzdFJvb3R9YCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgc3ViQ29waWVzLnB1c2goY3BSQXN5bmMoc3JjUm9vdCwgcGF0aEluU3JjUm9vdCwgZHN0Um9vdCkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBhd2FpdCBQcm9taXNlLmFsbChzdWJDb3BpZXMpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzdGF0LmlzRmlsZSgpKSB7XG4gICAgICAgICAgICAgICAgLy8gbGV0IGRzdEZpbGVBYnMgPSBwcy5pc0Fic29sdXRlKHNyY0RpcikgPyBzcmNEaXIgOiBwcy5qb2luKGRzdFJvb3QsIHNyY0Rpcik7XG4gICAgICAgICAgICAgICAgYXdhaXQgdGhpcy5jb3B5RmlsZUFzeW5jKGN1cnJGdWxsRGlyLCBwcy5qb2luKGRzdFJvb3QsIHNyY0RpcikpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IGNvcHlGcm9tID0gdGhpcy5yZXBsYWNlRW52VmFyaWFibGVzKHBzLm5vcm1hbGl6ZShwcy5qb2luKHNyY1Jvb3QsIGZyb20pKSk7XG4gICAgICAgIGNvbnN0IGNvcHlUbyA9IHRoaXMucmVwbGFjZUVudlZhcmlhYmxlcyhwcy5ub3JtYWxpemUocHMuam9pbihkc3RSb290LCB0bykpKTtcbiAgICAgICAgYXdhaXQgY3BSQXN5bmMoc3JjUm9vdCwgZnJvbSwgY29weVRvKTtcbiAgICB9XG5cbiAgICBzdGF0aWMgYXN5bmMgcmVwbGFjZUluRmlsZShwYXR0ZXJuczogeyByZWc6IHN0cmluZyB8IFJlZ0V4cCwgdGV4dDogc3RyaW5nIH1bXSwgZmlsZXBhdGg6IHN0cmluZykge1xuICAgICAgICBmaWxlcGF0aCA9IHRoaXMucmVwbGFjZUVudlZhcmlhYmxlcyhmaWxlcGF0aCk7XG4gICAgICAgIGlmICghZnMuZXhpc3RzU3luYyhmaWxlcGF0aCkpIHtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGBXaGlsZSByZXBsYWNlIHRlbXBsYXRlIGNvbnRlbnQsIGZpbGUgJHtmaWxlcGF0aH1gKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyBjb25zb2xlLmxvZyhgcmVwbGFjZSAke2ZpbGVwYXRofSB3aXRoICR7SlNPTi5zdHJpbmdpZnkocGF0dGVybnMpfWApO1xuICAgICAgICBjb25zdCBsaW5lcyA9IChhd2FpdCBmcy5yZWFkRmlsZShmaWxlcGF0aCkpLnRvU3RyaW5nKCd1dGY4Jykuc3BsaXQoJ1xcbicpO1xuXG4gICAgICAgIGNvbnN0IG5ld0NvbnRlbnQgPSBsaW5lcy5tYXAoKGwpID0+IHtcbiAgICAgICAgICAgIHBhdHRlcm5zLmZvckVhY2goKHApID0+IHtcbiAgICAgICAgICAgICAgICBsID0gbC5yZXBsYWNlKG5ldyBSZWdFeHAocC5yZWcpLCB0aGlzLnJlcGxhY2VFbnZWYXJpYWJsZXMocC50ZXh0KSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJldHVybiBsO1xuICAgICAgICB9KS5qb2luKCdcXG4nKTtcblxuICAgICAgICBhd2FpdCBmcy53cml0ZUZpbGUoZmlsZXBhdGgsIG5ld0NvbnRlbnQpO1xuICAgIH1cblxuXG4gICAgc3RhdGljIGV4YWN0VmFsdWVGcm9tRmlsZShyZWdleHA6IFJlZ0V4cCwgZmlsZW5hbWU6IHN0cmluZywgaWR4OiBudW1iZXIpOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICAgICAgICBpZiAoIShmcy5leGlzdHNTeW5jKGZpbGVuYW1lKSkpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYGZpbGUgJHtmaWxlbmFtZX0gbm90IGV4aXN0IWApO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGxpbmVzID0gZnMucmVhZEZpbGVTeW5jKGZpbGVuYW1lKS50b1N0cmluZygndXRmLTgnKS5zcGxpdCgnXFxuJyk7XG4gICAgICAgIGZvciAoY29uc3QgbCBvZiBsaW5lcykge1xuICAgICAgICAgICAgY29uc3QgciA9IGwubWF0Y2gocmVnZXhwKTtcbiAgICAgICAgICAgIGlmIChyKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJbaWR4XTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIHN0YXRpYyBhc3luYyBydW5DbWQoY21kOiBzdHJpbmcsIGFyZ3M6IHN0cmluZ1tdLCBzbGllbnQ6IGJvb2xlYW4sIGN3ZD86IHN0cmluZykge1xuICAgICAgICByZXR1cm4gbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgY29uc29sZS5sb2coYFtydW5DbWRdOiAke2NtZH0gJHthcmdzLmpvaW4oJyAnKX1gKTtcbiAgICAgICAgICAgIGNvbnN0IGNwID0gc3Bhd24oY21kLCBhcmdzLCB7XG4gICAgICAgICAgICAgICAgc2hlbGw6IHRydWUsXG4gICAgICAgICAgICAgICAgZW52OiBwcm9jZXNzLmVudixcbiAgICAgICAgICAgICAgICBjd2Q6IGN3ZCEgfHwgcHJvY2Vzcy5jd2QoKSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKCFzbGllbnQpIHtcbiAgICAgICAgICAgICAgICBjcC5zdGRvdXQub24oYGRhdGFgLCAoY2h1bmspID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5sb2coYFtydW5DbWQgJHtjbWR9XSAke2NodW5rfWApO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIGNwLnN0ZGVyci5vbihgZGF0YWAsIChjaHVuaykgPT4ge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgW3J1bkNtZCAke2NtZH0gLSBlcnJvcl0gJHtjaHVua31gKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNwLm9uKCdleGl0JywgKGNvZGUsIHNpZ25hbCkgPT4ge1xuICAgICAgICAgICAgICAgIGlmIChjb2RlICE9PSAwICYmICFzbGllbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgcmVqZWN0KGBmYWlsZWQgdG8gZXhlYyAke2NtZH0gJHthcmdzLmpvaW4oJyAnKX1gKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICByZXNvbHZlKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBjcC5vbignZXJyb3InLCAoZXJyOiBFcnJvcikgPT4ge1xuICAgICAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBjcC5vbignY2xvc2UnLCAoY29kZSwgc2lnbmFsKSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKGNvZGUgIT09IDAgJiYgIXNsaWVudCkge1xuICAgICAgICAgICAgICAgICAgICByZWplY3QoYGZhaWxlZCB0byBleGVjICR7Y21kfSAke2FyZ3Muam9pbignICcpfWApO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHJlc29sdmUoKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgc3RhdGljIGV4aXN0c1N5bmMoZmlsZVBhdGg6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgICAgICBjb25zdCBleHROYW1lID0gcHMuZXh0bmFtZShmaWxlUGF0aCk7XG4gICAgICAgIGNvbnN0IGZpbGVQYXRoTm90RXh0ID0gcHMuYmFzZW5hbWUoZmlsZVBhdGgsIGV4dE5hbWUpO1xuICAgICAgICBmaWxlUGF0aCA9IHBzLmpvaW4ocHMuZGlybmFtZShmaWxlUGF0aCksIGZpbGVQYXRoTm90RXh0KTtcblxuICAgICAgICByZXR1cm4gISFFWFRfTElTVC5maW5kKChleHQpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBmcy5leGlzdHNTeW5jKGZpbGVQYXRoICsgZXh0KTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgc3RhdGljIGNoZWNrSmF2YUhvbWUoKTogYm9vbGVhbiB7XG4gICAgICAgIGlmICghcHJvY2Vzcy5lbnYuSkFWQV9IT01FKSB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZygnd2FybmluZzogJEpBVkFfSE9NRSBpcyBub3Qgc2V0IScpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGphdmFQYXRoID0gY2NoZWxwZXIud2hpY2goJ2phdmEnKTtcbiAgICAgICAgaWYgKCFqYXZhUGF0aCkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihgJ2phdmEnIGlzIG5vdCBmb3VuZCBpbiBQQVRIYCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHZlcnNpb24gPSBleGVjU3luYyhgXCIke2NjaGVscGVyLmZpeFBhdGgoamF2YVBhdGgpfVwiIC12ZXJzaW9uYCkudG9TdHJpbmcoKTtcbiAgICAgICAgICAgICAgICBpZiAoL0phdmFcXChUTVxcKS8udGVzdCh2ZXJzaW9uKSkge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBPcmFjbGUgSkRLIGlzIGV4cGVjdGVkLmApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBFcnJvciBjaGVja2luZyBqYXZhIHJ1bnRpbWUuLi5gKTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGUpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBzdGF0aWMgYWNjZXNzU3luYyhmaWxlOiBzdHJpbmcsIG1vZGU6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgZnMuYWNjZXNzU3luYyhmaWxlLCBtb2RlKTtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9IGNhdGNoIChlKSB7IH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHN0YXRpYyB3aGljaChleGVjdXRhYmxlOiBzdHJpbmcpOiBudWxsIHwgc3RyaW5nIHtcbiAgICAgICAgLy8gcG9zc2libGUgZXhlY3V0YWJsZSBuYW1lc1xuICAgICAgICBjb25zdCBleGVjcyA9IFtleGVjdXRhYmxlXTtcbiAgICAgICAgY29uc3QgSVNfV0lORE9XUyA9IG9zLnBsYXRmb3JtKCkgPT09ICd3aW4zMic7XG4gICAgICAgIGlmIChJU19XSU5ET1dTKSB7XG4gICAgICAgICAgICBleGVjcy5wdXNoKGV4ZWN1dGFibGUgKyAnLmV4ZScpO1xuICAgICAgICB9XG4gICAgICAgIC8vIHNlcHJhdGUgUEFUSCBlbnZpcm9ubWVudCB2YXJpYWJsZVxuICAgICAgICBjb25zdCBwYXRoTGlzdCA9IElTX1dJTkRPV1MgPyBwcm9jZXNzLmVudi5QQVRIPy5zcGxpdCgnOycpIDogcHJvY2Vzcy5lbnYuUEFUSD8uc3BsaXQoJzonKTtcbiAgICAgICAgaWYgKCFwYXRoTGlzdCB8fCBwYXRoTGlzdC5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIHNlYXJjaCBmb3IgZXhlY3V0YWJsZSBpbiBlYWNoIFBBVEggc2VnbWVudFxuICAgICAgICBmb3IgKGNvbnN0IGRpciBvZiBwYXRoTGlzdCkge1xuICAgICAgICAgICAgZm9yIChjb25zdCBleGVjTmFtZSBvZiBleGVjcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHRlc3RGaWxlID0gcHMuam9pbihkaXIsIGV4ZWNOYW1lKTtcbiAgICAgICAgICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyh0ZXN0RmlsZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKElTX1dJTkRPV1MgfHwgY2NoZWxwZXIuYWNjZXNzU3luYyh0ZXN0RmlsZSwgZnMuY29uc3RhbnRzLlhfT0spKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdGVzdEZpbGU7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxufVxuXG5leHBvcnQgY29uc3QgdG9vbEhlbHBlciA9IHtcbiAgICBnZXRYY29kZU1ham9yVmVyaW9uKCk6IG51bWJlciB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBvdXRwdXQgPSBleGVjU3luYygneGNydW4geGNvZGVidWlsZCAtdmVyc2lvbicpLnRvU3RyaW5nKCd1dGY4Jyk7XG4gICAgICAgICAgICByZXR1cm4gTnVtYmVyLnBhcnNlSW50KG91dHB1dC5tYXRjaCgvWGNvZGVcXHMoXFxkKylcXC5cXGQrLykhWzFdKTtcbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihlKTtcbiAgICAgICAgICAgIC8vIGZhbGxiYWNrIHRvIGRlZmF1bHQgWGNvZGUgdmVyc2lvblxuICAgICAgICAgICAgcmV0dXJuIDExO1xuICAgICAgICB9XG4gICAgfSxcblxuICAgIGFzeW5jIHJ1bkNvbW1hbmQoY21kOiBzdHJpbmcsIGFyZ3M6IHN0cmluZ1tdLCBjYj86IChjb2RlOiBudW1iZXIsIHN0ZG91dDogc3RyaW5nLCBzdGRlcnI6IHN0cmluZykgPT4gdm9pZCk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgICAgICByZXR1cm4gbmV3IFByb21pc2U8Ym9vbGVhbj4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgY3AgPSBzcGF3bihjbWQsIGFyZ3MpO1xuICAgICAgICAgICAgY29uc3Qgc3RkRXJyOiBCdWZmZXJbXSA9IFtdO1xuICAgICAgICAgICAgY29uc3Qgc3RkT3V0OiBCdWZmZXJbXSA9IFtdO1xuICAgICAgICAgICAgY3Auc3RkZXJyLm9uKCdkYXRhJywgKGQpID0+IHN0ZEVyci5wdXNoKGQpKTtcbiAgICAgICAgICAgIGNwLnN0ZG91dC5vbignZGF0YScsIChkKSA9PiBzdGRPdXQucHVzaChkKSk7XG4gICAgICAgICAgICBjcC5vbignY2xvc2UnLCAoY29kZSwgc2lnbmFsKSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKGNiKSB7XG4gICAgICAgICAgICAgICAgICAgIGNiKGNvZGUgYXMgYW55LCBCdWZmZXIuY29uY2F0KHN0ZE91dCkudG9TdHJpbmcoJ3V0ZjgnKSwgQnVmZmVyLmNvbmNhdChzdGRFcnIpLnRvU3RyaW5nKCd1dGY4JykpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXNvbHZlKGNvZGUgPT09IDApO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0pO1xuICAgIH0sXG5cbiAgICBydW5DbWFrZShhcmdzOiBzdHJpbmdbXSwgd29ya0Rpcj86IHN0cmluZykge1xuICAgICAgICBsZXQgY21ha2VQYXRoID0gUGF0aHMuY21ha2VQYXRoO1xuICAgICAgICBpZiAocHJvY2Vzcy5wbGF0Zm9ybSA9PT0gJ3dpbjMyJyAmJiBjbWFrZVBhdGguaW5kZXhPZignICcpID4gLTEpIHtcbiAgICAgICAgICAgIGNtYWtlUGF0aCA9IGBcIiR7Y21ha2VQYXRofVwiYDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNtYWtlUGF0aCA9IGNtYWtlUGF0aC5yZXBsYWNlKC8gL2csICdcXFxcICcpO1xuICAgICAgICB9XG4gICAgICAgIC8vIERlbGV0ZSBlbnZpcm9ubWVudCB2YXJpYWJsZXMgc3RhcnQgd2l0aCBgbnBtX2AsIHdoaWNoIG1heSBjYXVzZSBjb21waWxlIGVycm9yIG9uIHdpbmRvd3NcbiAgICAgICAgY29uc3QgbmV3RW52OiBhbnkgPSB7fTtcbiAgICAgICAgT2JqZWN0LmFzc2lnbihuZXdFbnYsIHByb2Nlc3MuZW52KTtcbiAgICAgICAgT2JqZWN0LmtleXMobmV3RW52KS5maWx0ZXIoeCA9PiB4LnRvTG93ZXJDYXNlKCkuc3RhcnRzV2l0aCgnbnBtXycpKS5mb3JFYWNoKGUgPT4gZGVsZXRlIG5ld0VudltlXSk7XG5cbiAgICAgICAgcmV0dXJuIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGBydW4gJHtjbWFrZVBhdGh9ICR7YXJncy5qb2luKCcgJyl9YCk7XG4gICAgICAgICAgICBjb25zdCBjcCA9IHNwYXduKGNtYWtlUGF0aCwgYXJncywge1xuICAgICAgICAgICAgICAgIHN0ZGlvOiBbJ3BpcGUnLCAncGlwZScsICdwaXBlJ10sXG4gICAgICAgICAgICAgICAgZW52OiBuZXdFbnYsXG4gICAgICAgICAgICAgICAgc2hlbGw6IHRydWUsXG4gICAgICAgICAgICAgICAgY3dkOiB3b3JrRGlyLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBjcC5zdGRvdXQub24oJ2RhdGEnLCAoZGF0YTogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgbXNnID0gaWNvbnYuZGVjb2RlKGRhdGEsICdnYmsnKS50b1N0cmluZygpO1xuICAgICAgICAgICAgICAgIGlmICgvd2FybmluZy9pLnRlc3QobXNnKSkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgW2NtYWtlLXdhcm5dICR7bXNnfWApO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGBbY21ha2VdICR7bXNnfWApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgY3Auc3RkZXJyLm9uKCdkYXRhJywgKGRhdGE6IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IG1zZyA9IGljb252LmRlY29kZShkYXRhLCAnZ2JrJykudG9TdHJpbmcoKTtcbiAgICAgICAgICAgICAgICBpZiAoL0NNYWtlIFdhcm5pbmcvLnRlc3QobXNnKSB8fCAvd2FybmluZy9pLnRlc3QobXNnKSkge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgW2NtYWtlLXdhcm5dICR7bXNnfWApO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYFtjbWFrZS1lcnJdICR7bXNnfWApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgY3Aub24oJ2Nsb3NlJywgKGNvZGU6IG51bWJlciwgc2lnOiBhbnkpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoY29kZSAhPT0gMCkge1xuICAgICAgICAgICAgICAgICAgICByZWplY3QobmV3IEVycm9yKGBydW4gY21ha2UgZmFpbGVkIFwiY21ha2UgJHthcmdzLmpvaW4oJyAnKX1cIiwgY29kZTogJHtjb2RlfSwgc2lnbmFsOiAke3NpZ31gKSk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmVzb2x2ZSgpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0pO1xuICAgIH0sXG5cbiAgICBydW5YY29kZUJ1aWxkKGFyZ3M6IHN0cmluZ1tdKSB7XG4gICAgICAgIC8vIG9ubHkgcnVucyBvbiBtYWMgb3MsIHJ1biB3aXRoIGB4Y29kZWJ1aWxkYCBkaXJlY3RseVxuICAgICAgICAvLyBEZWxldGUgZW52aXJvbm1lbnQgdmFyaWFibGVzIHN0YXJ0IHdpdGggYG5wbV9gLCB3aGljaCBtYXkgY2F1c2UgY29tcGlsZSBlcnJvciBvbiB3aW5kb3dzXG4gICAgICAgIGNvbnN0IG5ld0VudjogYW55ID0ge307XG4gICAgICAgIE9iamVjdC5hc3NpZ24obmV3RW52LCBwcm9jZXNzLmVudik7XG4gICAgICAgIE9iamVjdC5rZXlzKG5ld0VudikuZmlsdGVyKHggPT4geC50b0xvd2VyQ2FzZSgpLnN0YXJ0c1dpdGgoJ25wbV8nKSkuZm9yRWFjaChlID0+IGRlbGV0ZSBuZXdFbnZbZV0pO1xuXG4gICAgICAgIHJldHVybiBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgcnVuIHhjb2RlYnVpbGQgd2l0aCAke2FyZ3Muam9pbignICcpfWApO1xuICAgICAgICAgICAgY29uc3QgeGNvZGVidWlsZFBhdGggPSBjY2hlbHBlci53aGljaCgneGNvZGVidWlsZCcpO1xuICAgICAgICAgICAgaWYgKCF4Y29kZWJ1aWxkUGF0aCkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYCd4Y29kZWJ1aWxkJyBpcyBub3QgaW4gdGhlIHBhdGhgKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coYHJ1biB4Y29kZWJ1aWxkIHdpdGggJHthcmdzLmpvaW4oJyAnKX1gKTtcbiAgICAgICAgICAgICAgICBjb25zdCBjcCA9IHNwYXduKHhjb2RlYnVpbGRQYXRoLCBhcmdzLCB7XG4gICAgICAgICAgICAgICAgICAgIHN0ZGlvOiBbJ3BpcGUnLCAncGlwZScsICdwaXBlJ10sXG4gICAgICAgICAgICAgICAgICAgIGVudjogbmV3RW52LFxuICAgICAgICAgICAgICAgICAgICBzaGVsbDogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICBjcC5zdGRvdXQub24oJ2RhdGEnLCAoZGF0YTogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGBbeGNvZGVidWlsZF0gJHtpY29udi5kZWNvZGUoZGF0YSwgJ2diaycpLnRvU3RyaW5nKCl9YCk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgY3Auc3RkZXJyLm9uKCdkYXRhJywgKGRhdGE6IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBbeGNvZGVidWlsZF0gJHtpY29udi5kZWNvZGUoZGF0YSwgJ2diaycpLnRvU3RyaW5nKCl9YCk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgY3Aub24oJ2Nsb3NlJywgKGNvZGU6IG51bWJlciwgc2lnOiBhbnkpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGNvZGUgIT09IDApIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlamVjdChuZXcgRXJyb3IoYHJ1biB4Y29kZWJ1aWxkIGZhaWxlZCBcInhjb2RlYnVpbGQgJHthcmdzLmpvaW4oJyAnKX1cIiwgY29kZTogJHtjb2RlfSwgc2lnbmFsOiAke3NpZ31gKSk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgcmVzb2x2ZSgpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICB9XG59O1xuXG5leHBvcnQgY2xhc3MgUGF0aHMge1xuICAgIHB1YmxpYyBzdGF0aWMgZW5naW5lUGF0aDogc3RyaW5nOyAvLyBbZW5naW5lXVxuICAgIHB1YmxpYyBzdGF0aWMgbmF0aXZlUm9vdDogc3RyaW5nOyAvLyBbZW5naW5lLW5hdGl2ZV1cbiAgICBwdWJsaWMgc3RhdGljIHByb2plY3REaXI6IHN0cmluZzsgLy8gW3Byb2plY3RdXG4gICAgcHVibGljIHN0YXRpYyBjbWFrZVBhdGg6IHN0cmluZztcbiAgICAvKipcbiAgICAgKiBpb3MvbWFjL3dpbmRvd3MvYW5kcm9pZFxuICAgICAqL1xuICAgIHByaXZhdGUgcGxhdGZvcm06IHN0cmluZztcbiAgICAvKipcbiAgICAgKiBpb3MvbWFjL3dpbjY0L3dpbjMyL2FuZHJvaWRcbiAgICAgKi9cbiAgICBwcml2YXRlIHBsYXRmb3JtVGVtcGxhdGVEaXJOYW1lOiBzdHJpbmc7XG4gICAgLyoqXG4gICAgICogYnVpbGQvW3BsYXRmb3JtXVxuICAgICAqL1xuICAgIHB1YmxpYyBidWlsZERpcjogc3RyaW5nO1xuXG4gICAgLyoqXG4gICAgICogYnVpbGQvW3BsYXRmb3JtXS9kYXRhXG4gICAgICovXG4gICAgcHVibGljIGJ1aWxkQXNzZXRzRGlyOiBzdHJpbmc7XG5cbiAgICBjb25zdHJ1Y3RvcihwYXJhbXM6IENvY29zUGFyYW1zPE9iamVjdD4pIHtcbiAgICAgICAgUGF0aHMuZW5naW5lUGF0aCA9IHBhcmFtcy5lbmdpbmVQYXRoO1xuICAgICAgICBQYXRocy5wcm9qZWN0RGlyID0gcGFyYW1zLnByb2pEaXI7XG4gICAgICAgIFBhdGhzLm5hdGl2ZVJvb3QgPSBwYXJhbXMubmF0aXZlRW5naW5lUGF0aDtcbiAgICAgICAgUGF0aHMuY21ha2VQYXRoID0gcGFyYW1zLmNtYWtlUGF0aDtcbiAgICAgICAgdGhpcy5wbGF0Zm9ybSA9IHBhcmFtcy5wbGF0Zm9ybTtcbiAgICAgICAgdGhpcy5idWlsZERpciA9IHBhcmFtcy5idWlsZERpcjtcbiAgICAgICAgdGhpcy5idWlsZEFzc2V0c0RpciA9IHBhcmFtcy5idWlsZEFzc2V0c0RpcjtcbiAgICAgICAgaWYgKHBhcmFtcy5wbGF0Zm9ybSA9PT0gJ3dpbmRvd3MnKSB7XG4gICAgICAgICAgICB0aGlzLnBsYXRmb3JtVGVtcGxhdGVEaXJOYW1lID0gKHBhcmFtcy5wbGF0Zm9ybVBhcmFtcyBhcyBhbnkpLnRhcmdldFBsYXRmb3JtID09PSAnd2luMzInID8gJ3dpbjMyJyA6ICd3aW42NCc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnBsYXRmb3JtVGVtcGxhdGVEaXJOYW1lID0gcGFyYW1zLnBsYXRmb3JtTmFtZSA/IHBhcmFtcy5wbGF0Zm9ybU5hbWUgOiB0aGlzLnBsYXRmb3JtO1xuICAgICAgICB9XG4gICAgfVxuXG5cbiAgICAvKipcbiAgICAgKiBbcHJvamVjdF0vbmF0aXZlL2VuZ2luZS9jb21tb25cbiAgICAgKi9cbiAgICBnZXQgY29tbW9uRGlySW5QcmooKSB7XG4gICAgICAgIHJldHVybiBwcy5qb2luKFBhdGhzLnByb2plY3REaXIsICduYXRpdmUnLCAnZW5naW5lJywgJ2NvbW1vbicpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIFtlbmdpbmVdL3RlbXBsYXRlcy9jb21tb25cbiAgICAgKi9cbiAgICBnZXQgY29tbW9uRGlySW5Db2NvcygpIHtcbiAgICAgICAgcmV0dXJuIHBzLmpvaW4odGhpcy5uYXRpdmVUZW1wbGF0ZURpckluQ29jb3MsICdjb21tb24nKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBbcHJvamVjdF0vbmF0aXZlL2VuZ2luZVxuICAgICAqL1xuICAgIGdldCBuYXRpdmVUZW1wbGF0ZURpckluUHJqKCkge1xuICAgICAgICByZXR1cm4gcHMuam9pbihQYXRocy5wcm9qZWN0RGlyLCAnbmF0aXZlJywgJ2VuZ2luZScpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIFtlbmdpbmVdL3RlbXBsYXRlc1xuICAgICAqL1xuICAgIGdldCBuYXRpdmVUZW1wbGF0ZURpckluQ29jb3MoKSB7XG4gICAgICAgIHJldHVybiBwcy5qb2luKFBhdGhzLmVuZ2luZVBhdGgsICd0ZW1wbGF0ZXMnKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBbcHJvamVjdF0vbmF0aXZlL2VuZ2luZS9bcGxhdGZvcm1UZW1wbGF0ZURpck5hbWVdXG4gICAgICovXG4gICAgZ2V0IHBsYXRmb3JtVGVtcGxhdGVEaXJJblByaigpIHtcbiAgICAgICAgcmV0dXJuIHBzLmpvaW4odGhpcy5uYXRpdmVUZW1wbGF0ZURpckluUHJqLCB0aGlzLnBsYXRmb3JtVGVtcGxhdGVEaXJOYW1lKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBbZW5naW5lXS90ZW1wbGF0ZXMvW3BsYXRmb3JtVGVtcGxhdGVEaXJOYW1lXVxuICAgICAqL1xuICAgIGdldCBwbGF0Zm9ybVRlbXBsYXRlRGlySW5Db2NvcygpIHtcbiAgICAgICAgcmV0dXJuIHBzLmpvaW4odGhpcy5uYXRpdmVUZW1wbGF0ZURpckluQ29jb3MsIHRoaXMucGxhdGZvcm0pO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIGJ1aWxkL1twbGF0Zm9ybV0vcHJvalxuICAgICAqL1xuICAgIGdldCBuYXRpdmVQcmpEaXIoKSB7XG4gICAgICAgIHJldHVybiBwcy5qb2luKHRoaXMuYnVpbGREaXIsICdwcm9qJyk7XG4gICAgfVxufVxuIl19