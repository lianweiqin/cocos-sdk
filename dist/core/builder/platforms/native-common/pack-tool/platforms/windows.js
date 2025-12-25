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
const fs = __importStar(require("fs-extra"));
const ps = __importStar(require("path"));
const os = __importStar(require("os"));
const utils_1 = require("../utils");
const cocosConfig_1 = __importDefault(require("../cocosConfig"));
const default_1 = __importDefault(require("../base/default"));
class WindowsPackTool extends default_1.default {
    async create() {
        await this.copyCommonTemplate();
        await this.copyPlatformTemplate();
        await this.generateCMakeConfig();
        await this.executeCocosTemplateTask();
        await this.encryptScripts();
        return true;
    }
    async generate() {
        const nativePrjDir = this.paths.nativePrjDir;
        const cmakePath = ps.join(this.paths.platformTemplateDirInPrj, 'CMakeLists.txt');
        if (!fs.existsSync(cmakePath)) {
            throw new Error(`CMakeLists.txt not found in ${cmakePath}`);
        }
        if (!fs.existsSync(nativePrjDir)) {
            utils_1.cchelper.makeDirectoryRecursive(nativePrjDir);
        }
        let generateArgs = [];
        if (!fs.existsSync(ps.join(nativePrjDir, 'CMakeCache.txt'))) {
            const vsVersion = this.getCmakeGenerator();
            // const g = '';
            if (vsVersion) {
                const optlist = cocosConfig_1.default.cmake.windows.generators.filter((x) => x.V === vsVersion);
                if (optlist.length > 0) {
                    generateArgs.push(`-G"${optlist[0].G}"`);
                }
                if (Number.parseInt(vsVersion) <= 2017) {
                    generateArgs.push('-A', this.params.platformParams.targetPlatform);
                }
            }
            else {
                generateArgs = generateArgs.concat(await this.windowsSelectCmakeGeneratorArgs());
            }
        }
        this.appendCmakeCommonArgs(generateArgs);
        await utils_1.toolHelper.runCmake([`-S"${utils_1.cchelper.fixPath(this.paths.platformTemplateDirInPrj)}"`, `-B"${utils_1.cchelper.fixPath(this.paths.nativePrjDir)}"`].concat(generateArgs));
        return true;
    }
    async make() {
        const nativePrjDir = this.paths.nativePrjDir;
        await utils_1.toolHelper.runCmake(['--build', `"${utils_1.cchelper.fixPath(nativePrjDir)}"`, '--config', this.params.debug ? 'Debug' : 'Release', '--', '-verbosity:quiet']);
        return true;
    }
    static async openWithIDE(nativePrjDir) {
        await utils_1.toolHelper.runCmake(['--open', `"${utils_1.cchelper.fixPath(nativePrjDir)}"`]);
        return true;
    }
    async windowsSelectCmakeGeneratorArgs() {
        console.log(`selecting visual studio generator ...`);
        const visualstudioGenerators = cocosConfig_1.default.cmake.windows.generators;
        const testProjDir = await fs.mkdtemp(ps.join(os.tmpdir(), 'cmakeTest_'));
        const testCmakeListsPath = ps.join(testProjDir, 'CMakeLists.txt');
        const testCppFile = ps.join(testProjDir, 'test.cpp');
        {
            const cmakeContent = `
            cmake_minimum_required(VERSION 3.8)
            set(APP_NAME test-cmake)
            project(\${APP_NAME} CXX)
            add_library(\${APP_NAME} test.cpp)
            `;
            const cppSrc = `
            #include<iostream>
            int main(int argc, char **argv)
            {
                std::cout << "Hello World" << std::endl;
                return 0;
            }
            `;
            await fs.writeFile(testCmakeListsPath, cmakeContent);
            await fs.writeFile(testCppFile, cppSrc);
        }
        const availableGenerators = [];
        for (const cfg of visualstudioGenerators) {
            const nativePrjDir = ps.join(testProjDir, `build_${cfg.G.replace(/ /g, '_')}`);
            const args = [`-S"${testProjDir}"`, `-G"${cfg.G}"`, `-B"${nativePrjDir}"`];
            args.push('-A', this.params.platformParams.targetPlatform);
            await fs.mkdir(nativePrjDir);
            try {
                await utils_1.toolHelper.runCmake(args, nativePrjDir);
                availableGenerators.push(cfg.G);
                break;
            }
            catch (error) {
                console.debug(error);
            }
            await utils_1.cchelper.removeDirectoryRecursive(nativePrjDir);
        }
        await utils_1.cchelper.removeDirectoryRecursive(testProjDir);
        const ret = [];
        if (availableGenerators.length === 0) {
            return []; // use cmake default option -G
        }
        const opt = visualstudioGenerators.filter((x) => x.G === availableGenerators[0])[0];
        ret.push('-A', this.params.platformParams.targetPlatform);
        console.log(` using ${opt.G}`);
        return ret;
    }
    getCmakeGenerator() {
        return this.params.platformParams.vsVersion || '';
    }
    async getExecutableFile() {
        const executableDir = ps.join(this.paths.nativePrjDir, this.params.debug ? 'Debug' : 'Release');
        const targetFile = this.getExecutableNameOrDefault();
        const executableFile = ps.join(executableDir, targetFile + '.exe');
        if (!executableFile || !fs.existsSync(executableFile)) {
            throw new Error(`[windows run] '${targetFile}' is not found within ' + ${executableDir}!`);
        }
        return executableFile;
    }
    async run() {
        const executableDir = ps.join(this.paths.nativePrjDir, this.params.debug ? 'Debug' : 'Release');
        const executableFile = await this.getExecutableFile();
        // 不等待，否则运行接口调用会一直卡在那里
        utils_1.cchelper.runCmd(ps.basename(executableFile), [], false, executableDir);
        return true;
    }
}
exports.default = WindowsPackTool;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2luZG93cy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2J1aWxkZXIvcGxhdGZvcm1zL25hdGl2ZS1jb21tb24vcGFjay10b29sL3BsYXRmb3Jtcy93aW5kb3dzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsNkNBQStCO0FBQy9CLHlDQUEyQjtBQUMzQix1Q0FBeUI7QUFDekIsb0NBQWdEO0FBQ2hELGlFQUF5QztBQUN6Qyw4REFBOEQ7QUFPOUQsTUFBcUIsZUFBZ0IsU0FBUSxpQkFBYztJQUd2RCxLQUFLLENBQUMsTUFBTTtRQUNSLE1BQU0sSUFBSSxDQUFDLGtCQUFrQixFQUFFLENBQUM7UUFDaEMsTUFBTSxJQUFJLENBQUMsb0JBQW9CLEVBQUUsQ0FBQztRQUNsQyxNQUFNLElBQUksQ0FBQyxtQkFBbUIsRUFBRSxDQUFDO1FBQ2pDLE1BQU0sSUFBSSxDQUFDLHdCQUF3QixFQUFFLENBQUM7UUFFdEMsTUFBTSxJQUFJLENBQUMsY0FBYyxFQUFFLENBQUM7UUFDNUIsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUVELEtBQUssQ0FBQyxRQUFRO1FBQ1YsTUFBTSxZQUFZLEdBQUcsSUFBSSxDQUFDLEtBQUssQ0FBQyxZQUFZLENBQUM7UUFFN0MsTUFBTSxTQUFTLEdBQUcsRUFBRSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDLHdCQUF3QixFQUFFLGdCQUFnQixDQUFDLENBQUM7UUFDakYsSUFBSSxDQUFDLEVBQUUsQ0FBQyxVQUFVLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztZQUM1QixNQUFNLElBQUksS0FBSyxDQUFDLCtCQUErQixTQUFTLEVBQUUsQ0FBQyxDQUFDO1FBQ2hFLENBQUM7UUFFRCxJQUFJLENBQUMsRUFBRSxDQUFDLFVBQVUsQ0FBQyxZQUFZLENBQUMsRUFBRSxDQUFDO1lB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R0FBRyxJQUFJLENBQUMsMEJBQTBCLEVBQUUsQ0FBQztRQUNyRCxNQUFNLGNBQWMsR0FBRyxFQUFFLENBQUMsSUFBSSxDQUFDLGFBQWEsRUFBRSxVQUFVLEdBQUcsTUFBTSxDQUFDLENBQUM7UUFDbkUsSUFBSSxDQUFDLGNBQWMsSUFBSSxDQUFDLEVBQUUsQ0FBQyxVQUFVLENBQUMsY0FBYyxDQUFDLEVBQUUsQ0FBQztZQUNwRCxNQUFNLElBQUksS0FBSyxDQUFDLGtCQUFrQixVQUFVLDZCQUE2QixhQUFhLEdBQUcsQ0FBQyxDQUFDO1FBQy9GLENBQUM7UUFDRCxPQUFPLGNBQWMsQ0FBQztJQUMxQixDQUFDO0lBRUQsS0FBSyxDQUFDLEdBQUc7UUFDTCxNQUFNLGFBQWEsR0FBRyxFQUFFLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsWUFBWSxFQUFFLElBQUksQ0FBQyxNQUFNLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLFNBQVMsQ0FBQyxDQUFDO1FBQ2hHLE1BQU0sY0FBYyxHQUFHLE1BQU0sSUFBSSxDQUFDLGlCQUFpQixFQUFFLENBQUM7UUFDdEQsc0JBQXNCO1FBQ3RCLGdCQUFRLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQyxRQUFRLENBQUMsY0FBYyxDQUFDLEVBQUUsRUFBRSxFQUFFLEtBQUssRUFBRSxhQUFhLENBQUMsQ0FBQztRQUN2RSxPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0NBQ0o7QUF0SUQsa0NBc0lDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0ICogYXMgcHMgZnJvbSAncGF0aCc7XG5pbXBvcnQgKiBhcyBvcyBmcm9tICdvcyc7XG5pbXBvcnQgeyBjY2hlbHBlciwgdG9vbEhlbHBlciB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCBjb2Nvc0NvbmZpZyBmcm9tICcuLi9jb2Nvc0NvbmZpZyc7XG5pbXBvcnQgTmF0aXZlUGFja1Rvb2wsIHsgQ29jb3NQYXJhbXMgfSBmcm9tICcuLi9iYXNlL2RlZmF1bHQnO1xuXG5leHBvcnQgaW50ZXJmYWNlIElXaW5kb3dzUGFyYW0ge1xuICAgIHRhcmdldFBsYXRmb3JtOiAneDY0JztcbiAgICB2c1ZlcnNpb246IHN0cmluZztcbn1cblxuZXhwb3J0IGRlZmF1bHQgY2xhc3MgV2luZG93c1BhY2tUb29sIGV4dGVuZHMgTmF0aXZlUGFja1Rvb2wge1xuICAgIGRlY2xhcmUgcGFyYW1zOiBDb2Nvc1BhcmFtczxJV2luZG93c1BhcmFtPjtcblxuICAgIGFzeW5jIGNyZWF0ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5jb3B5Q29tbW9uVGVtcGxhdGUoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5jb3B5UGxhdGZvcm1UZW1wbGF0ZSgpO1xuICAgICAgICBhd2FpdCB0aGlzLmdlbmVyYXRlQ01ha2VDb25maWcoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5leGVjdXRlQ29jb3NUZW1wbGF0ZVRhc2soKTtcblxuICAgICAgICBhd2FpdCB0aGlzLmVuY3J5cHRTY3JpcHRzKCk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGFzeW5jIGdlbmVyYXRlKCkge1xuICAgICAgICBjb25zdCBuYXRpdmVQcmpEaXIgPSB0aGlzLnBhdGhzLm5hdGl2ZVByakRpcjtcblxuICAgICAgICBjb25zdCBjbWFrZVBhdGggPSBwcy5qb2luKHRoaXMucGF0aHMucGxhdGZvcm1UZW1wbGF0ZURpckluUHJqLCAnQ01ha2VMaXN0cy50eHQnKTtcbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKGNtYWtlUGF0aCkpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgQ01ha2VMaXN0cy50eHQgbm90IGZvdW5kIGluICR7Y21ha2VQYXRofWApO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKG5hdGl2ZVByakRpcikpIHtcbiAgICAgICAgICAgIGNjaGVscGVyLm1ha2VEaXJlY3RvcnlSZWN1cnNpdmUobmF0aXZlUHJqRGlyKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBnZW5lcmF0ZUFyZ3M6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGlmICghZnMuZXhpc3RzU3luYyhwcy5qb2luKG5hdGl2ZVByakRpciwgJ0NNYWtlQ2FjaGUudHh0JykpKSB7XG4gICAgICAgICAgICBjb25zdCB2c1ZlcnNpb24gPSB0aGlzLmdldENtYWtlR2VuZXJhdG9yKCk7XG4gICAgICAgICAgICAvLyBjb25zdCBnID0gJyc7XG4gICAgICAgICAgICBpZiAodnNWZXJzaW9uKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgb3B0bGlzdCA9IGNvY29zQ29uZmlnLmNtYWtlLndpbmRvd3MuZ2VuZXJhdG9ycy5maWx0ZXIoKHgpID0+IHguViA9PT0gdnNWZXJzaW9uKTtcbiAgICAgICAgICAgICAgICBpZiAob3B0bGlzdC5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgICAgIGdlbmVyYXRlQXJncy5wdXNoKGAtR1wiJHtvcHRsaXN0WzBdLkd9XCJgKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaWYgKE51bWJlci5wYXJzZUludCh2c1ZlcnNpb24pIDw9IDIwMTcpIHtcbiAgICAgICAgICAgICAgICAgICAgZ2VuZXJhdGVBcmdzLnB1c2goJy1BJywgdGhpcy5wYXJhbXMucGxhdGZvcm1QYXJhbXMudGFyZ2V0UGxhdGZvcm0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgZ2VuZXJhdGVBcmdzID0gZ2VuZXJhdGVBcmdzLmNvbmNhdChhd2FpdCB0aGlzLndpbmRvd3NTZWxlY3RDbWFrZUdlbmVyYXRvckFyZ3MoKSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgfVxuICAgICAgICB0aGlzLmFwcGVuZENtYWtlQ29tbW9uQXJncyhnZW5lcmF0ZUFyZ3MpO1xuICAgICAgICBhd2FpdCB0b29sSGVscGVyLnJ1bkNtYWtlKFtgLVNcIiR7Y2NoZWxwZXIuZml4UGF0aCh0aGlzLnBhdGhzLnBsYXRmb3JtVGVtcGxhdGVEaXJJblByail9XCJgLCBgLUJcIiR7Y2NoZWxwZXIuZml4UGF0aCh0aGlzLnBhdGhzLm5hdGl2ZVByakRpcil9XCJgXS5jb25jYXQoZ2VuZXJhdGVBcmdzKSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGFzeW5jIG1ha2UoKSB7XG4gICAgICAgIGNvbnN0IG5hdGl2ZVByakRpciA9IHRoaXMucGF0aHMubmF0aXZlUHJqRGlyO1xuICAgICAgICBhd2FpdCB0b29sSGVscGVyLnJ1bkNtYWtlKFsnLS1idWlsZCcsIGBcIiR7Y2NoZWxwZXIuZml4UGF0aChuYXRpdmVQcmpEaXIpfVwiYCwgJy0tY29uZmlnJywgdGhpcy5wYXJhbXMuZGVidWcgPyAnRGVidWcnIDogJ1JlbGVhc2UnLCAnLS0nLCAnLXZlcmJvc2l0eTpxdWlldCddKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgc3RhdGljIGFzeW5jIG9wZW5XaXRoSURFKG5hdGl2ZVByakRpcjogc3RyaW5nKSB7XG4gICAgICAgIGF3YWl0IHRvb2xIZWxwZXIucnVuQ21ha2UoWyctLW9wZW4nLCBgXCIke2NjaGVscGVyLmZpeFBhdGgobmF0aXZlUHJqRGlyKX1cImBdKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgYXN5bmMgd2luZG93c1NlbGVjdENtYWtlR2VuZXJhdG9yQXJncygpOiBQcm9taXNlPHN0cmluZ1tdPiB7XG5cbiAgICAgICAgY29uc29sZS5sb2coYHNlbGVjdGluZyB2aXN1YWwgc3R1ZGlvIGdlbmVyYXRvciAuLi5gKTtcbiAgICAgICAgY29uc3QgdmlzdWFsc3R1ZGlvR2VuZXJhdG9ycyA9IGNvY29zQ29uZmlnLmNtYWtlLndpbmRvd3MuZ2VuZXJhdG9ycztcblxuICAgICAgICBjb25zdCB0ZXN0UHJvakRpciA9IGF3YWl0IGZzLm1rZHRlbXAocHMuam9pbihvcy50bXBkaXIoKSwgJ2NtYWtlVGVzdF8nKSk7XG4gICAgICAgIGNvbnN0IHRlc3RDbWFrZUxpc3RzUGF0aCA9IHBzLmpvaW4odGVzdFByb2pEaXIsICdDTWFrZUxpc3RzLnR4dCcpO1xuICAgICAgICBjb25zdCB0ZXN0Q3BwRmlsZSA9IHBzLmpvaW4odGVzdFByb2pEaXIsICd0ZXN0LmNwcCcpO1xuICAgICAgICB7XG4gICAgICAgICAgICBjb25zdCBjbWFrZUNvbnRlbnQgPSBgXG4gICAgICAgICAgICBjbWFrZV9taW5pbXVtX3JlcXVpcmVkKFZFUlNJT04gMy44KVxuICAgICAgICAgICAgc2V0KEFQUF9OQU1FIHRlc3QtY21ha2UpXG4gICAgICAgICAgICBwcm9qZWN0KFxcJHtBUFBfTkFNRX0gQ1hYKVxuICAgICAgICAgICAgYWRkX2xpYnJhcnkoXFwke0FQUF9OQU1FfSB0ZXN0LmNwcClcbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgICBjb25zdCBjcHBTcmMgPSBgXG4gICAgICAgICAgICAjaW5jbHVkZTxpb3N0cmVhbT5cbiAgICAgICAgICAgIGludCBtYWluKGludCBhcmdjLCBjaGFyICoqYXJndilcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICBzdGQ6OmNvdXQgPDwgXCJIZWxsbyBXb3JsZFwiIDw8IHN0ZDo6ZW5kbDtcbiAgICAgICAgICAgICAgICByZXR1cm4gMDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgICBhd2FpdCBmcy53cml0ZUZpbGUodGVzdENtYWtlTGlzdHNQYXRoLCBjbWFrZUNvbnRlbnQpO1xuICAgICAgICAgICAgYXdhaXQgZnMud3JpdGVGaWxlKHRlc3RDcHBGaWxlLCBjcHBTcmMpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgYXZhaWxhYmxlR2VuZXJhdG9yczogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBjZmcgb2YgdmlzdWFsc3R1ZGlvR2VuZXJhdG9ycykge1xuICAgICAgICAgICAgY29uc3QgbmF0aXZlUHJqRGlyID0gcHMuam9pbih0ZXN0UHJvakRpciwgYGJ1aWxkXyR7Y2ZnLkcucmVwbGFjZSgvIC9nLCAnXycpfWApO1xuICAgICAgICAgICAgY29uc3QgYXJnczogc3RyaW5nW10gPSBbYC1TXCIke3Rlc3RQcm9qRGlyfVwiYCwgYC1HXCIke2NmZy5HfVwiYCwgYC1CXCIke25hdGl2ZVByakRpcn1cImBdO1xuICAgICAgICAgICAgYXJncy5wdXNoKCctQScsIHRoaXMucGFyYW1zLnBsYXRmb3JtUGFyYW1zLnRhcmdldFBsYXRmb3JtKTtcbiAgICAgICAgICAgIGF3YWl0IGZzLm1rZGlyKG5hdGl2ZVByakRpcik7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGF3YWl0IHRvb2xIZWxwZXIucnVuQ21ha2UoYXJncywgbmF0aXZlUHJqRGlyKTtcbiAgICAgICAgICAgICAgICBhdmFpbGFibGVHZW5lcmF0b3JzLnB1c2goY2ZnLkcpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuXG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoZXJyb3IpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXdhaXQgY2NoZWxwZXIucmVtb3ZlRGlyZWN0b3J5UmVjdXJzaXZlKG5hdGl2ZVByakRpcik7XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgY2NoZWxwZXIucmVtb3ZlRGlyZWN0b3J5UmVjdXJzaXZlKHRlc3RQcm9qRGlyKTtcblxuICAgICAgICBjb25zdCByZXQ6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGlmIChhdmFpbGFibGVHZW5lcmF0b3JzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgcmV0dXJuIFtdOyAvLyB1c2UgY21ha2UgZGVmYXVsdCBvcHRpb24gLUdcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBvcHQgPSB2aXN1YWxzdHVkaW9HZW5lcmF0b3JzLmZpbHRlcigoeCkgPT4geC5HID09PSBhdmFpbGFibGVHZW5lcmF0b3JzWzBdKVswXTtcbiAgICAgICAgcmV0LnB1c2goJy1BJywgdGhpcy5wYXJhbXMucGxhdGZvcm1QYXJhbXMudGFyZ2V0UGxhdGZvcm0pO1xuICAgICAgICBjb25zb2xlLmxvZyhgIHVzaW5nICR7b3B0Lkd9YCk7XG4gICAgICAgIHJldHVybiByZXQ7XG4gICAgfVxuXG4gICAgZ2V0Q21ha2VHZW5lcmF0b3IoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnBhcmFtcy5wbGF0Zm9ybVBhcmFtcy52c1ZlcnNpb24gfHwgJyc7XG4gICAgfVxuXG4gICAgYXN5bmMgZ2V0RXhlY3V0YWJsZUZpbGUoKSB7XG4gICAgICAgIGNvbnN0IGV4ZWN1dGFibGVEaXIgPSBwcy5qb2luKHRoaXMucGF0aHMubmF0aXZlUHJqRGlyLCB0aGlzLnBhcmFtcy5kZWJ1ZyA/ICdEZWJ1ZycgOiAnUmVsZWFzZScpO1xuICAgICAgICBjb25zdCB0YXJnZXRGaWxlID0gdGhpcy5nZXRFeGVjdXRhYmxlTmFtZU9yRGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBleGVjdXRhYmxlRmlsZSA9IHBzLmpvaW4oZXhlY3V0YWJsZURpciwgdGFyZ2V0RmlsZSArICcuZXhlJyk7XG4gICAgICAgIGlmICghZXhlY3V0YWJsZUZpbGUgfHwgIWZzLmV4aXN0c1N5bmMoZXhlY3V0YWJsZUZpbGUpKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFt3aW5kb3dzIHJ1bl0gJyR7dGFyZ2V0RmlsZX0nIGlzIG5vdCBmb3VuZCB3aXRoaW4gJyArICR7ZXhlY3V0YWJsZURpcn0hYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGV4ZWN1dGFibGVGaWxlO1xuICAgIH1cblxuICAgIGFzeW5jIHJ1bigpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgICAgICAgY29uc3QgZXhlY3V0YWJsZURpciA9IHBzLmpvaW4odGhpcy5wYXRocy5uYXRpdmVQcmpEaXIsIHRoaXMucGFyYW1zLmRlYnVnID8gJ0RlYnVnJyA6ICdSZWxlYXNlJyk7XG4gICAgICAgIGNvbnN0IGV4ZWN1dGFibGVGaWxlID0gYXdhaXQgdGhpcy5nZXRFeGVjdXRhYmxlRmlsZSgpO1xuICAgICAgICAvLyDkuI3nrYnlvoXvvIzlkKbliJnov5DooYzmjqXlj6PosIPnlKjkvJrkuIDnm7TljaHlnKjpgqPph4xcbiAgICAgICAgY2NoZWxwZXIucnVuQ21kKHBzLmJhc2VuYW1lKGV4ZWN1dGFibGVGaWxlKSwgW10sIGZhbHNlLCBleGVjdXRhYmxlRGlyKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxufVxuIl19