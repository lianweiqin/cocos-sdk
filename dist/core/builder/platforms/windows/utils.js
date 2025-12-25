'use strict';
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
exports.queryVisualStudioVersion = queryVisualStudioVersion;
exports.executableNameOrDefault = executableNameOrDefault;
const path_1 = require("path");
const fs_extra_1 = require("fs-extra");
const child_process_1 = require("child_process");
const os = __importStar(require("os"));
const native_utils_1 = require("../native-common/native-utils");
/**
 * 查询当前设备上安装的 visual studio
 * @returns {name: 用于显示,  value: 用于存储}[]
 */
async function queryVisualStudioVersion() {
    const cmakePath = await (0, native_utils_1.getCmakePath)();
    const tmpDir = os.tmpdir();
    const vsVersions = [
        ['-G', '"Visual Studio 17 2022"'], '2022',
        ['-G', '"Visual Studio 16 2019"'], '2019',
        ['-G', '"Visual Studio 15 2017"', '-A', 'x64'], '2017',
        ['-G', '"Visual Studio 14 2015"', '-A', 'x64'], '2015',
    ];
    const testCMake = (cwd) => async (G, ver) => {
        return new Promise((resolve, reject) => {
            const result = (0, child_process_1.spawn)(cmakePath, G.concat(`-B build_${ver}`), {
                cwd,
                shell: true,
            });
            result.on('close', (code, signal) => {
                resolve(code == 0);
            });
            return false;
        });
    };
    const dir = await (0, fs_extra_1.mkdtemp)((0, path_1.join)(tmpDir, 'cmake-vs'));
    console.log(`Create temp dir ${dir}`);
    const cmakeListFile = (0, path_1.join)(dir, 'CMakeLists.txt');
    const helloFile = (0, path_1.join)(dir, 'hello.cpp');
    const helloSrc = `
	#include <iostream>
	int main(int argc, char **argv) {
	std::cout << "hello cocos" << std::endl;
	return 0;
	}
	`;
    const cmakeListSrc = `
	cmake_minimum_required(VERSION 3.8)
	project(hello CXX)
	add_executable(hello hello.cpp)
	`;
    await (0, fs_extra_1.writeFile)(cmakeListFile, cmakeListSrc);
    await (0, fs_extra_1.writeFile)(helloFile, helloSrc);
    const versions = [];
    const tryCmake = testCMake(dir);
    for (let i = 0; i < vsVersions.length; i += 2) {
        const G = vsVersions[i];
        const verStr = vsVersions[i + 1];
        if (await tryCmake(G.concat('-S.'), verStr)) {
            versions.push({
                name: `Visual Studio ${verStr}`,
                value: verStr,
            });
        }
    }
    return versions;
}
function executableNameOrDefault(projectName, executableName) {
    if (executableName)
        return executableName;
    if (/^[0-9a-zA-Z_-]+$/.test(projectName))
        return projectName;
    return 'CocosGame';
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXRpbHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy93aW5kb3dzL3V0aWxzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFZYiw0REF5REM7QUFHRCwwREFJQztBQTFFRCwrQkFBNEI7QUFDNUIsdUNBQThDO0FBQzlDLGlEQUFzQztBQUN0Qyx1Q0FBeUI7QUFDekIsZ0VBQTZEO0FBRTdEOzs7R0FHRztBQUNJLEtBQUssVUFBVSx3QkFBd0I7SUFFMUMsTUFBTSxTQUFTLEdBQUcsTUFBTSxJQUFBLDJCQUFZLEdBQUUsQ0FBQztJQUN2QyxNQUFNLE1BQU0sR0FBRyxFQUFFLENBQUMsTUFBTSxFQUFFLENBQUM7SUFDM0IsTUFBTSxVQUFVLEdBQUc7UUFDZixDQUFDLElBQUksRUFBRSx5QkFBeUIsQ0FBQyxFQUFFLE1BQU07UUFDekMsQ0FBQyxJQUFJLEVBQUUseUJBQXlCLENBQUMsRUFBRSxNQUFNO1FBQ3pDLENBQUMsSUFBSSxFQUFFLHlCQUF5QixFQUFFLElBQUksRUFBRSxLQUFLLENBQUMsRUFBRSxNQUFNO1FBQ3RELENBQUMsSUFBSSxFQUFFLHlCQUF5QixFQUFFLElBQUksRUFBRSxLQUFLLENBQUMsRUFBRSxNQUFNO0tBQ3pELENBQUM7SUFDRixNQUFNLFNBQVMsR0FBRyxDQUFDLEdBQVcsRUFBRSxFQUFFLENBQUMsS0FBSyxFQUFFLENBQVcsRUFBRSxHQUFXLEVBQW9CLEVBQUU7UUFDcEYsT0FBTyxJQUFJLE9BQU8sQ0FBQyxDQUFDLE9BQU8sRUFBRSxNQUFNLEVBQUUsRUFBRTtZQUNuQyxNQUFNLE1BQU0sR0FBRyxJQUFBLHFCQUFLLEVBQUMsU0FBUyxFQUFFLENBQUMsQ0FBQyxNQUFNLENBQUMsWUFBWSxHQUFHLEVBQUUsQ0FBQyxFQUFFO2dCQUN6RCxHQUFHO2dCQUNILEtBQUssRUFBRSxJQUFJO2FBQ2QsQ0FBQyxDQUFDO1lBQ0gsTUFBTSxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxJQUFJLEVBQUUsTUFBTSxFQUFFLEVBQUU7Z0JBQ2hDLE9BQU8sQ0FBQyxJQUFJLElBQUksQ0FBQyxDQUFDLENBQUM7WUFDdkIsQ0FBQyxDQUFDLENBQUM7WUFDSCxPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDLENBQUMsQ0FBQztJQUNQLENBQUMsQ0FBQztJQUVGLE1BQU0sR0FBRyxHQUFHLE1BQU0sSUFBQSxrQkFBTyxFQUFDLElBQUEsV0FBSSxFQUFDLE1BQU0sRUFBRSxVQUFVLENBQUMsQ0FBQyxDQUFDO0lBRXBELE9BQU8sQ0FBQyxHQUFHLENBQUMsbUJBQW1CLEdBQUcsRUFBRSxDQUFDLENBQUM7SUFFdEMsTUFBTSxhQUFhLEdBQUcsSUFBQSxXQUFJLEVBQUMsR0FBRyxFQUFFLGdCQUFnQixDQUFDLENBQUM7SUFDbEQsTUFBTSxTQUFTLEdBQUcsSUFBQSxXQUFJLEVBQUMsR0FBRyxFQUFFLFdBQVcsQ0FBQyxDQUFDO0lBQ3pDLE1BQU0sUUFBUSxHQUFHOzs7Ozs7RUFNbkIsQ0FBQztJQUNDLE1BQU0sWUFBWSxHQUFHOzs7O0VBSXZCLENBQUM7SUFDQyxNQUFNLElBQUEsb0JBQVMsRUFBQyxhQUFhLEVBQUUsWUFBWSxDQUFDLENBQUM7SUFDN0MsTUFBTSxJQUFBLG9CQUFTLEVBQUMsU0FBUyxFQUFFLFFBQVEsQ0FBQyxDQUFDO0lBRXJDLE1BQU0sUUFBUSxHQUFHLEVBQUUsQ0FBQztJQUNwQixNQUFNLFFBQVEsR0FBRyxTQUFTLENBQUMsR0FBRyxDQUFDLENBQUM7SUFDaEMsS0FBSyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxHQUFHLFVBQVUsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDO1FBQzVDLE1BQU0sQ0FBQyxHQUFhLFVBQVUsQ0FBQyxDQUFDLENBQUMsQ0FBQztRQUNsQyxNQUFNLE1BQU0sR0FBVyxVQUFVLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDO1FBQ3pDLElBQUksTUFBTSxRQUFRLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsRUFBRSxNQUFNLENBQUMsRUFBRSxDQUFDO1lBQzFDLFFBQVEsQ0FBQyxJQUFJLENBQUM7Z0JBQ1YsSUFBSSxFQUFFLGlCQUFpQixNQUFNLEVBQUU7Z0JBQy9CLEtBQUssRUFBRSxNQUFNO2FBQ2hCLENBQUMsQ0FBQztRQUNQLENBQUM7SUFDTCxDQUFDO0lBQ0QsT0FBTyxRQUFRLENBQUM7QUFDcEIsQ0FBQztBQUdELFNBQWdCLHVCQUF1QixDQUFDLFdBQW1CLEVBQUUsY0FBdUI7SUFDaEYsSUFBSSxjQUFjO1FBQUUsT0FBTyxjQUFjLENBQUM7SUFDMUMsSUFBSSxrQkFBa0IsQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDO1FBQUUsT0FBTyxXQUFXLENBQUM7SUFDN0QsT0FBTyxXQUFXLENBQUM7QUFDdkIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIlxuJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBta2R0ZW1wLCB3cml0ZUZpbGUgfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyBzcGF3biB9IGZyb20gJ2NoaWxkX3Byb2Nlc3MnO1xuaW1wb3J0ICogYXMgb3MgZnJvbSAnb3MnO1xuaW1wb3J0IHsgZ2V0Q21ha2VQYXRoIH0gZnJvbSAnLi4vbmF0aXZlLWNvbW1vbi9uYXRpdmUtdXRpbHMnO1xuXG4vKipcbiAqIOafpeivouW9k+WJjeiuvuWkh+S4iuWuieijheeahCB2aXN1YWwgc3R1ZGlvXG4gKiBAcmV0dXJucyB7bmFtZTog55So5LqO5pi+56S6LCAgdmFsdWU6IOeUqOS6juWtmOWCqH1bXSBcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHF1ZXJ5VmlzdWFsU3R1ZGlvVmVyc2lvbigpIHtcblxuICAgIGNvbnN0IGNtYWtlUGF0aCA9IGF3YWl0IGdldENtYWtlUGF0aCgpO1xuICAgIGNvbnN0IHRtcERpciA9IG9zLnRtcGRpcigpO1xuICAgIGNvbnN0IHZzVmVyc2lvbnMgPSBbXG4gICAgICAgIFsnLUcnLCAnXCJWaXN1YWwgU3R1ZGlvIDE3IDIwMjJcIiddLCAnMjAyMicsXG4gICAgICAgIFsnLUcnLCAnXCJWaXN1YWwgU3R1ZGlvIDE2IDIwMTlcIiddLCAnMjAxOScsXG4gICAgICAgIFsnLUcnLCAnXCJWaXN1YWwgU3R1ZGlvIDE1IDIwMTdcIicsICctQScsICd4NjQnXSwgJzIwMTcnLFxuICAgICAgICBbJy1HJywgJ1wiVmlzdWFsIFN0dWRpbyAxNCAyMDE1XCInLCAnLUEnLCAneDY0J10sICcyMDE1JyxcbiAgICBdO1xuICAgIGNvbnN0IHRlc3RDTWFrZSA9IChjd2Q6IHN0cmluZykgPT4gYXN5bmMgKEc6IHN0cmluZ1tdLCB2ZXI6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbj4gPT4ge1xuICAgICAgICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gc3Bhd24oY21ha2VQYXRoLCBHLmNvbmNhdChgLUIgYnVpbGRfJHt2ZXJ9YCksIHtcbiAgICAgICAgICAgICAgICBjd2QsXG4gICAgICAgICAgICAgICAgc2hlbGw6IHRydWUsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJlc3VsdC5vbignY2xvc2UnLCAoY29kZSwgc2lnbmFsKSA9PiB7XG4gICAgICAgICAgICAgICAgcmVzb2x2ZShjb2RlID09IDApO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH0pO1xuICAgIH07XG5cbiAgICBjb25zdCBkaXIgPSBhd2FpdCBta2R0ZW1wKGpvaW4odG1wRGlyLCAnY21ha2UtdnMnKSk7XG5cbiAgICBjb25zb2xlLmxvZyhgQ3JlYXRlIHRlbXAgZGlyICR7ZGlyfWApO1xuXG4gICAgY29uc3QgY21ha2VMaXN0RmlsZSA9IGpvaW4oZGlyLCAnQ01ha2VMaXN0cy50eHQnKTtcbiAgICBjb25zdCBoZWxsb0ZpbGUgPSBqb2luKGRpciwgJ2hlbGxvLmNwcCcpO1xuICAgIGNvbnN0IGhlbGxvU3JjID0gYFxuXHQjaW5jbHVkZSA8aW9zdHJlYW0+XG5cdGludCBtYWluKGludCBhcmdjLCBjaGFyICoqYXJndikge1xuXHRzdGQ6OmNvdXQgPDwgXCJoZWxsbyBjb2Nvc1wiIDw8IHN0ZDo6ZW5kbDtcblx0cmV0dXJuIDA7XG5cdH1cblx0YDtcbiAgICBjb25zdCBjbWFrZUxpc3RTcmMgPSBgXG5cdGNtYWtlX21pbmltdW1fcmVxdWlyZWQoVkVSU0lPTiAzLjgpXG5cdHByb2plY3QoaGVsbG8gQ1hYKVxuXHRhZGRfZXhlY3V0YWJsZShoZWxsbyBoZWxsby5jcHApXG5cdGA7XG4gICAgYXdhaXQgd3JpdGVGaWxlKGNtYWtlTGlzdEZpbGUsIGNtYWtlTGlzdFNyYyk7XG4gICAgYXdhaXQgd3JpdGVGaWxlKGhlbGxvRmlsZSwgaGVsbG9TcmMpO1xuXG4gICAgY29uc3QgdmVyc2lvbnMgPSBbXTtcbiAgICBjb25zdCB0cnlDbWFrZSA9IHRlc3RDTWFrZShkaXIpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdnNWZXJzaW9ucy5sZW5ndGg7IGkgKz0gMikge1xuICAgICAgICBjb25zdCBHID0gPHN0cmluZ1tdPnZzVmVyc2lvbnNbaV07XG4gICAgICAgIGNvbnN0IHZlclN0ciA9IDxzdHJpbmc+dnNWZXJzaW9uc1tpICsgMV07XG4gICAgICAgIGlmIChhd2FpdCB0cnlDbWFrZShHLmNvbmNhdCgnLVMuJyksIHZlclN0cikpIHtcbiAgICAgICAgICAgIHZlcnNpb25zLnB1c2goe1xuICAgICAgICAgICAgICAgIG5hbWU6IGBWaXN1YWwgU3R1ZGlvICR7dmVyU3RyfWAsXG4gICAgICAgICAgICAgICAgdmFsdWU6IHZlclN0cixcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiB2ZXJzaW9ucztcbn1cblxuXG5leHBvcnQgZnVuY3Rpb24gZXhlY3V0YWJsZU5hbWVPckRlZmF1bHQocHJvamVjdE5hbWU6IHN0cmluZywgZXhlY3V0YWJsZU5hbWU/OiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIGlmIChleGVjdXRhYmxlTmFtZSkgcmV0dXJuIGV4ZWN1dGFibGVOYW1lO1xuICAgIGlmICgvXlswLTlhLXpBLVpfLV0rJC8udGVzdChwcm9qZWN0TmFtZSkpIHJldHVybiBwcm9qZWN0TmFtZTtcbiAgICByZXR1cm4gJ0NvY29zR2FtZSc7XG59Il19