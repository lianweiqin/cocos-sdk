"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.compressDirs = compressDirs;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const jszip_1 = __importDefault(require("jszip"));
const builder_config_1 = require("../../../share/builder-config");
async function compressDirs(dirnames, basepath, outputPath) {
    await new Promise(resolve => {
        const jsZip = new jszip_1.default();
        const filesToCompress = [];
        const dir = (0, path_1.parse)(builder_config_1.BuildGlobalInfo.BUNDLE_ZIP_NAME).name;
        dirnames.forEach(dirname => {
            getFilesInDirectory(filesToCompress, dirname);
        });
        // https://stackoverflow.com/questions/57175871/how-to-make-jszip-generate-same-buffer/57177371#57177371?newreg=b690df5d033d4576bb3be28f6bb010ab
        // https://adoyle.me/blog/why-zip-file-checksum-changed.html
        const options = {
            date: new Date('2021.06.21 06:00:00Z'),
            createFolders: false,
        };
        filesToCompress.forEach(filepath => {
            const relativePath = (0, path_1.relative)(basepath, filepath);
            let targetPath = (0, path_1.join)(dir, relativePath);
            targetPath = targetPath.replace(/\\/g, '/');
            jsZip.file(targetPath, (0, fs_extra_1.readFileSync)(filepath), options);
        });
        jsZip.generateAsync({
            type: 'nodebuffer',
            compression: 'DEFLATE',
            compressionOptions: {
                level: 9,
            },
        }).then((content) => {
            (0, fs_extra_1.writeFileSync)(outputPath, content);
            dirnames.forEach((dirname) => {
                (0, fs_extra_1.removeSync)(dirname);
            });
            resolve();
        });
    });
}
function getFilesInDirectory(output, dirname) {
    const dirlist = (0, fs_extra_1.readdirSync)(dirname);
    dirlist.forEach(item => {
        const absolutePath = (0, path_1.join)(dirname, item);
        const statInfo = (0, fs_extra_1.statSync)(absolutePath);
        if (statInfo.isDirectory()) {
            getFilesInDirectory(output, absolutePath);
        }
        else {
            output.push(absolutePath);
        }
    });
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiemlwLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci93b3JrZXIvYnVpbGRlci91dGlscy96aXAudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7QUFJQSxvQ0FrQ0M7QUF0Q0QsdUNBQTBGO0FBQzFGLCtCQUE2QztBQUM3QyxrREFBMEI7QUFDMUIsa0VBQWdFO0FBQ3pELEtBQUssVUFBVSxZQUFZLENBQUMsUUFBa0IsRUFBRSxRQUFnQixFQUFFLFVBQWtCO0lBQ3ZGLE1BQU0sSUFBSSxPQUFPLENBQU8sT0FBTyxDQUFDLEVBQUU7UUFDOUIsTUFBTSxLQUFLLEdBQUcsSUFBSSxlQUFLLEVBQUUsQ0FBQztRQUMxQixNQUFNLGVBQWUsR0FBYSxFQUFFLENBQUM7UUFDckMsTUFBTSxHQUFHLEdBQUcsSUFBQSxZQUFLLEVBQUMsZ0NBQWUsQ0FBQyxlQUFlLENBQUMsQ0FBQyxJQUFJLENBQUM7UUFDeEQsUUFBUSxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsRUFBRTtZQUN2QixtQkFBbUIsQ0FBQyxlQUFlLEVBQUUsT0FBTyxDQUFDLENBQUM7UUFDbEQsQ0FBQyxDQUFDLENBQUM7UUFDSCxnSkFBZ0o7UUFDaEosNERBQTREO1FBQzVELE1BQU0sT0FBTyxHQUFHO1lBQ1osSUFBSSxFQUFFLElBQUksSUFBSSxDQUFDLHNCQUFzQixDQUFDO1lBQ3RDLGFBQWEsRUFBRSxLQUFLO1NBQ3ZCLENBQUM7UUFDRixlQUFlLENBQUMsT0FBTyxDQUFDLFFBQVEsQ0FBQyxFQUFFO1lBQy9CLE1BQU0sWUFBWSxHQUFHLElBQUEsZUFBUSxFQUFDLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQztZQUNsRCxJQUFJLFVBQVUsR0FBRyxJQUFBLFdBQUksRUFBQyxHQUFHLEVBQUUsWUFBWSxDQUFDLENBQUM7WUFDekMsVUFBVSxHQUFHLFVBQVUsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxDQUFDO1lBQzVDLEtBQUssQ0FBQyxJQUFJLENBQUMsVUFBVSxFQUFFLElBQUEsdUJBQVksRUFBQyxRQUFRLENBQUMsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUM1RCxDQUFDLENBQUMsQ0FBQztRQUNILEtBQUssQ0FBQyxhQUFhLENBQUM7WUFDaEIsSUFBSSxFQUFFLFlBQVk7WUFDbEIsV0FBVyxFQUFFLFNBQVM7WUFDdEIsa0JBQWtCLEVBQUU7Z0JBQ2hCLEtBQUssRUFBRSxDQUFDO2FBQ1g7U0FDSixDQUFDLENBQUMsSUFBSSxDQUFDLENBQUMsT0FBWSxFQUFFLEVBQUU7WUFDckIsSUFBQSx3QkFBYSxFQUFDLFVBQVUsRUFBRSxPQUFPLENBQUMsQ0FBQztZQUNuQyxRQUFRLENBQUMsT0FBTyxDQUFDLENBQUMsT0FBTyxFQUFFLEVBQUU7Z0JBQ3pCLElBQUEscUJBQVUsRUFBQyxPQUFPLENBQUMsQ0FBQztZQUN4QixDQUFDLENBQUMsQ0FBQztZQUNILE9BQU8sRUFBRSxDQUFDO1FBQ2QsQ0FBQyxDQUFDLENBQUM7SUFDUCxDQUFDLENBQUMsQ0FBQztBQUNQLENBQUM7QUFFRCxTQUFTLG1CQUFtQixDQUFDLE1BQWdCLEVBQUUsT0FBZTtJQUMxRCxNQUFNLE9BQU8sR0FBRyxJQUFBLHNCQUFXLEVBQUMsT0FBTyxDQUFDLENBQUM7SUFDckMsT0FBTyxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsRUFBRTtRQUNuQixNQUFNLFlBQVksR0FBRyxJQUFBLFdBQUksRUFBQyxPQUFPLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDekMsTUFBTSxRQUFRLEdBQUcsSUFBQSxtQkFBUSxFQUFDLFlBQVksQ0FBQyxDQUFDO1FBQ3hDLElBQUksUUFBUSxDQUFDLFdBQVcsRUFBRSxFQUFFLENBQUM7WUFDekIsbUJBQW1CLENBQUMsTUFBTSxFQUFFLFlBQVksQ0FBQyxDQUFDO1FBQzlDLENBQUM7YUFDSSxDQUFDO1lBQ0YsTUFBTSxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsQ0FBQztRQUM5QixDQUFDO0lBQ0wsQ0FBQyxDQUFDLENBQUM7QUFDUCxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgcmVhZEZpbGVTeW5jLCB3cml0ZUZpbGVTeW5jLCByZW1vdmVTeW5jLCByZWFkZGlyU3luYywgc3RhdFN5bmMgfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyByZWxhdGl2ZSwgam9pbiwgcGFyc2UgfSBmcm9tICdwYXRoJztcbmltcG9ydCBKc1ppcCBmcm9tICdqc3ppcCc7XG5pbXBvcnQgeyBCdWlsZEdsb2JhbEluZm8gfSBmcm9tICcuLi8uLi8uLi9zaGFyZS9idWlsZGVyLWNvbmZpZyc7XG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY29tcHJlc3NEaXJzKGRpcm5hbWVzOiBzdHJpbmdbXSwgYmFzZXBhdGg6IHN0cmluZywgb3V0cHV0UGF0aDogc3RyaW5nKSB7XG4gICAgYXdhaXQgbmV3IFByb21pc2U8dm9pZD4ocmVzb2x2ZSA9PiB7XG4gICAgICAgIGNvbnN0IGpzWmlwID0gbmV3IEpzWmlwKCk7XG4gICAgICAgIGNvbnN0IGZpbGVzVG9Db21wcmVzczogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgY29uc3QgZGlyID0gcGFyc2UoQnVpbGRHbG9iYWxJbmZvLkJVTkRMRV9aSVBfTkFNRSkubmFtZTtcbiAgICAgICAgZGlybmFtZXMuZm9yRWFjaChkaXJuYW1lID0+IHtcbiAgICAgICAgICAgIGdldEZpbGVzSW5EaXJlY3RvcnkoZmlsZXNUb0NvbXByZXNzLCBkaXJuYW1lKTtcbiAgICAgICAgfSk7XG4gICAgICAgIC8vIGh0dHBzOi8vc3RhY2tvdmVyZmxvdy5jb20vcXVlc3Rpb25zLzU3MTc1ODcxL2hvdy10by1tYWtlLWpzemlwLWdlbmVyYXRlLXNhbWUtYnVmZmVyLzU3MTc3MzcxIzU3MTc3MzcxP25ld3JlZz1iNjkwZGY1ZDAzM2Q0NTc2YmIzYmUyOGY2YmIwMTBhYlxuICAgICAgICAvLyBodHRwczovL2Fkb3lsZS5tZS9ibG9nL3doeS16aXAtZmlsZS1jaGVja3N1bS1jaGFuZ2VkLmh0bWxcbiAgICAgICAgY29uc3Qgb3B0aW9ucyA9IHtcbiAgICAgICAgICAgIGRhdGU6IG5ldyBEYXRlKCcyMDIxLjA2LjIxIDA2OjAwOjAwWicpLFxuICAgICAgICAgICAgY3JlYXRlRm9sZGVyczogZmFsc2UsXG4gICAgICAgIH07XG4gICAgICAgIGZpbGVzVG9Db21wcmVzcy5mb3JFYWNoKGZpbGVwYXRoID0+IHtcbiAgICAgICAgICAgIGNvbnN0IHJlbGF0aXZlUGF0aCA9IHJlbGF0aXZlKGJhc2VwYXRoLCBmaWxlcGF0aCk7XG4gICAgICAgICAgICBsZXQgdGFyZ2V0UGF0aCA9IGpvaW4oZGlyLCByZWxhdGl2ZVBhdGgpO1xuICAgICAgICAgICAgdGFyZ2V0UGF0aCA9IHRhcmdldFBhdGgucmVwbGFjZSgvXFxcXC9nLCAnLycpO1xuICAgICAgICAgICAganNaaXAuZmlsZSh0YXJnZXRQYXRoLCByZWFkRmlsZVN5bmMoZmlsZXBhdGgpLCBvcHRpb25zKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGpzWmlwLmdlbmVyYXRlQXN5bmMoe1xuICAgICAgICAgICAgdHlwZTogJ25vZGVidWZmZXInLFxuICAgICAgICAgICAgY29tcHJlc3Npb246ICdERUZMQVRFJyxcbiAgICAgICAgICAgIGNvbXByZXNzaW9uT3B0aW9uczoge1xuICAgICAgICAgICAgICAgIGxldmVsOiA5LFxuICAgICAgICAgICAgfSxcbiAgICAgICAgfSkudGhlbigoY29udGVudDogYW55KSA9PiB7XG4gICAgICAgICAgICB3cml0ZUZpbGVTeW5jKG91dHB1dFBhdGgsIGNvbnRlbnQpO1xuICAgICAgICAgICAgZGlybmFtZXMuZm9yRWFjaCgoZGlybmFtZSkgPT4ge1xuICAgICAgICAgICAgICAgIHJlbW92ZVN5bmMoZGlybmFtZSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJlc29sdmUoKTtcbiAgICAgICAgfSk7XG4gICAgfSk7XG59XG5cbmZ1bmN0aW9uIGdldEZpbGVzSW5EaXJlY3Rvcnkob3V0cHV0OiBzdHJpbmdbXSwgZGlybmFtZTogc3RyaW5nKSB7XG4gICAgY29uc3QgZGlybGlzdCA9IHJlYWRkaXJTeW5jKGRpcm5hbWUpO1xuICAgIGRpcmxpc3QuZm9yRWFjaChpdGVtID0+IHtcbiAgICAgICAgY29uc3QgYWJzb2x1dGVQYXRoID0gam9pbihkaXJuYW1lLCBpdGVtKTtcbiAgICAgICAgY29uc3Qgc3RhdEluZm8gPSBzdGF0U3luYyhhYnNvbHV0ZVBhdGgpO1xuICAgICAgICBpZiAoc3RhdEluZm8uaXNEaXJlY3RvcnkoKSkge1xuICAgICAgICAgICAgZ2V0RmlsZXNJbkRpcmVjdG9yeShvdXRwdXQsIGFic29sdXRlUGF0aCk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICBvdXRwdXQucHVzaChhYnNvbHV0ZVBhdGgpO1xuICAgICAgICB9XG4gICAgfSk7XG59Il19