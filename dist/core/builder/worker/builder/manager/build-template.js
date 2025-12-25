"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildTemplate = void 0;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const i18n_1 = __importDefault(require("../../../../base/i18n"));
const utils_1 = __importDefault(require("../../../../base/utils"));
const builder_config_1 = require("../../../share/builder-config");
class BuildTemplate {
    _buildTemplateDirs = [];
    map = {};
    _versionUser = '';
    config;
    get isEnable() {
        return !!this._buildTemplateDirs.length;
    }
    constructor(platform, taskName, config) {
        this.config = config;
        const { buildTemplateDir } = builder_config_1.BuildGlobalInfo;
        // 初始化不同层级的构建模板地址，按照使用优先级从大到小排布
        const commonDir = (0, path_1.join)(buildTemplateDir, 'common');
        const platformDir = (0, path_1.join)(buildTemplateDir, this.config?.dirname || platform);
        const taskDir = (0, path_1.join)(buildTemplateDir, taskName);
        if ((0, fs_extra_1.existsSync)(taskDir)) {
            this._buildTemplateDirs.push(taskDir);
        }
        if ((0, fs_extra_1.existsSync)(platformDir)) {
            this._buildTemplateDirs.push(platformDir);
        }
        if ((0, fs_extra_1.existsSync)(commonDir)) {
            this._buildTemplateDirs.push(commonDir);
        }
        const internalTemplate = {
            application: 'application.ejs',
        };
        Object.keys(internalTemplate).forEach((name) => {
            this.initUrl(internalTemplate[name], name);
        });
        // 初始化缓存版本号
        this._initVersion(platform);
    }
    query(name) {
        return this.map[name]?.path;
    }
    async _initVersion(platform) {
        if (!this.config) {
            return;
        }
        try {
            // 默认构建模板需要有版本号
            const templateVersionJson = (0, path_1.join)(builder_config_1.BuildGlobalInfo.buildTemplateDir, 'templates-version.json');
            // 用户模板版本号
            if ((0, fs_extra_1.existsSync)(templateVersionJson)) {
                this._versionUser = (await (0, fs_extra_1.readJSON)(templateVersionJson))[platform];
            }
            this._versionUser = this._versionUser || '1.0.0';
            // 用户构建模板版本小于默认构建模板版本，警告建议更新
            if (utils_1.default.Parse.compareVersion(this.config.version, this._versionUser)) {
                console.warn(i18n_1.default.t('builder.tips.template_version_warning', {
                    version: this._versionUser,
                    internalConfig: this.config.version,
                    platform,
                }));
            }
        }
        catch (error) {
            console.debug(error);
        }
    }
    findFile(relativeUrl) {
        for (let i = 0; i < this._buildTemplateDirs.length; i++) {
            const dir = this._buildTemplateDirs[i];
            const path = (0, path_1.join)(dir, relativeUrl);
            if ((0, fs_extra_1.existsSync)(path)) {
                return path;
            }
        }
        return '';
    }
    initUrl(relativeUrl, name) {
        const path = this.findFile(relativeUrl);
        name = name || (0, path_1.basename)(relativeUrl);
        if (path) {
            this.map[name] = {
                path,
                url: relativeUrl,
            };
            return path;
        }
    }
    async copyTo(dest) {
        // 按照优先级拷贝构建模板
        for (let index = (this._buildTemplateDirs.length - 1); index >= 0; index--) {
            const dir = this._buildTemplateDirs[index];
            await (0, fs_extra_1.copy)(dir, dest);
        }
        // 移除已经被处理的一些特殊的文件夹
        await Promise.all(Object.values(this.map).map((info) => {
            return (0, fs_extra_1.remove)((0, path_1.join)(dest, info.url));
        }));
    }
}
exports.BuildTemplate = BuildTemplate;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVpbGQtdGVtcGxhdGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL21hbmFnZXIvYnVpbGQtdGVtcGxhdGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBQUEsdUNBQThEO0FBQzlELCtCQUFzQztBQUN0QyxpRUFBeUM7QUFHekMsbUVBQTJDO0FBQzNDLGtFQUFnRTtBQUVoRSxNQUFhLGFBQWE7SUFDdEIsa0JBQWtCLEdBQWEsRUFBRSxDQUFDO0lBQ2xDLEdBQUcsR0FHRSxFQUFFLENBQUM7SUFDUixZQUFZLEdBQUcsRUFBRSxDQUFDO0lBQ2xCLE1BQU0sQ0FBdUI7SUFDN0IsSUFBSSxRQUFRO1FBQ1IsT0FBTyxDQUFDLENBQUMsSUFBSSxDQUFDLGtCQUFrQixDQUFDLE1BQU0sQ0FBQztJQUM1QyxDQUFDO0lBRUQsWUFBWSxRQUEyQixFQUFFLFFBQWdCLEVBQUUsTUFBNEI7UUFDbkYsSUFBSSxDQUFDLE1BQU0sR0FBRyxNQUFNLENBQUM7UUFDckIsTUFBTSxFQUFFLGdCQUFnQixFQUFFLEdBQUcsZ0NBQWUsQ0FBQztRQUM3QywrQkFBK0I7UUFDL0IsTUFBTSxTQUFTLEdBQUcsSUFBQSxXQUFJLEVBQUMsZ0JBQWdCLEVBQUUsUUFBUSxDQUFDLENBQUM7UUFDbkQsTUFBTSxXQUFXLEdBQUcsSUFBQSxXQUFJLEVBQUMsZ0JBQWdCLEVBQUUsSUFBSSxDQUFDLE1BQU0sRUFBRSxPQUFPLElBQUksUUFBUSxDQUFDLENBQUM7UUFDN0UsTUFBTSxPQUFPLEdBQUcsSUFBQSxXQUFJLEVBQUMsZ0JBQWdCLEVBQUUsUUFBUSxDQUFDLENBQUM7UUFDakQsSUFBSSxJQUFBLHFCQUFVLEVBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUN0QixJQUFJLENBQUMsa0JBQWtCLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQzFDLENBQUM7UUFDRCxJQUFJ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LFdBQVcsQ0FBQyxDQUFDO1FBQ3hDLElBQUksR0FBRyxJQUFJLElBQUksSUFBQSxlQUFRLEVBQUMsV0FBVyxDQUFDLENBQUM7UUFDckMsSUFBSSxJQUFJLEVBQUUsQ0FBQztZQUNQLElBQUksQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLEdBQUc7Z0JBQ2IsSUFBSTtnQkFDSixHQUFHLEVBQUUsV0FBVzthQUNuQixDQUFDO1lBQ0YsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztJQUNMLENBQUM7SUFFRCxLQUFLLENBQUMsTUFBTSxDQUFDLElBQVk7UUFDckIsY0FBYztRQUNkLEtBQUssSUFBSSxLQUFLLEdBQUcsQ0FBQyxJQUFJLENBQUMsa0JBQWtCLENBQUMsTUFBTSxHQUFHLENBQUMsQ0FBQyxFQUFFLEtBQUssSUFBSSxDQUFDLEVBQUUsS0FBSyxFQUFFLEVBQUUsQ0FBQztZQUN6RSxNQUFNLEdBQUcsR0FBRyxJQUFJLENBQUMsa0JBQWtCLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDM0MsTUFBTSxJQUFBLGVBQUksRUFBQyxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDMUIsQ0FBQztRQUNELG1CQUFtQjtRQUNuQixNQUFNLE9BQU8sQ0FBQyxHQUFHLENBQUMsTUFBTSxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxFQUFFLEVBQUU7WUFDbkQsT0FBTyxJQUFBLGlCQUFNLEVBQUMsSUFBQSxXQUFJLEVBQUMsSUFBSSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDO1FBQ3hDLENBQUMsQ0FBQyxDQUFDLENBQUM7SUFDUixDQUFDO0NBQ0o7QUF0R0Qsc0NBc0dDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgZXhpc3RzU3luYywgY29weSwgcmVtb3ZlLCByZWFkSlNPTiB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGJhc2VuYW1lLCBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgaTE4biBmcm9tICcuLi8uLi8uLi8uLi9iYXNlL2kxOG4nO1xuaW1wb3J0IHsgUGxhdGZvcm0gfSBmcm9tICcuLi8uLi8uLi9AdHlwZXMnO1xuaW1wb3J0IHsgSUJ1aWxkVGVtcGxhdGUsIEJ1aWxkVGVtcGxhdGVDb25maWcgfSBmcm9tICcuLi8uLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB1dGlscyBmcm9tICcuLi8uLi8uLi8uLi9iYXNlL3V0aWxzJztcbmltcG9ydCB7IEJ1aWxkR2xvYmFsSW5mbyB9IGZyb20gJy4uLy4uLy4uL3NoYXJlL2J1aWxkZXItY29uZmlnJztcblxuZXhwb3J0IGNsYXNzIEJ1aWxkVGVtcGxhdGUgaW1wbGVtZW50cyBJQnVpbGRUZW1wbGF0ZSB7XG4gICAgX2J1aWxkVGVtcGxhdGVEaXJzOiBzdHJpbmdbXSA9IFtdO1xuICAgIG1hcDogUmVjb3JkPHN0cmluZywge1xuICAgICAgICB1cmw6IHN0cmluZztcbiAgICAgICAgcGF0aDogc3RyaW5nO1xuICAgIH0+ID0ge307XG4gICAgX3ZlcnNpb25Vc2VyID0gJyc7XG4gICAgY29uZmlnPzogQnVpbGRUZW1wbGF0ZUNvbmZpZztcbiAgICBnZXQgaXNFbmFibGUoKSB7XG4gICAgICAgIHJldHVybiAhIXRoaXMuX2J1aWxkVGVtcGxhdGVEaXJzLmxlbmd0aDtcbiAgICB9XG5cbiAgICBjb25zdHJ1Y3RvcihwbGF0Zm9ybTogUGxhdGZvcm0gfCBzdHJpbmcsIHRhc2tOYW1lOiBzdHJpbmcsIGNvbmZpZz86IEJ1aWxkVGVtcGxhdGVDb25maWcpIHtcbiAgICAgICAgdGhpcy5jb25maWcgPSBjb25maWc7XG4gICAgICAgIGNvbnN0IHsgYnVpbGRUZW1wbGF0ZURpciB9ID0gQnVpbGRHbG9iYWxJbmZvO1xuICAgICAgICAvLyDliJ3lp4vljJbkuI3lkIzlsYLnuqfnmoTmnoTlu7rmqKHmnb/lnLDlnYDvvIzmjInnhafkvb/nlKjkvJjlhYjnuqfku47lpKfliLDlsI/mjpLluINcbiAgICAgICAgY29uc3QgY29tbW9uRGlyID0gam9pbihidWlsZFRlbXBsYXRlRGlyLCAnY29tbW9uJyk7XG4gICAgICAgIGNvbnN0IHBsYXRmb3JtRGlyID0gam9pbihidWlsZFRlbXBsYXRlRGlyLCB0aGlzLmNvbmZpZz8uZGlybmFtZSB8fCBwbGF0Zm9ybSk7XG4gICAgICAgIGNvbnN0IHRhc2tEaXIgPSBqb2luKGJ1aWxkVGVtcGxhdGVEaXIsIHRhc2tOYW1lKTtcbiAgICAgICAgaWYgKGV4aXN0c1N5bmModGFza0RpcikpIHtcbiAgICAgICAgICAgIHRoaXMuX2J1aWxkVGVtcGxhdGVEaXJzLnB1c2godGFza0Rpcik7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGV4aXN0c1N5bmMocGxhdGZvcm1EaXIpKSB7XG4gICAgICAgICAgICB0aGlzLl9idWlsZFRlbXBsYXRlRGlycy5wdXNoKHBsYXRmb3JtRGlyKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZXhpc3RzU3luYyhjb21tb25EaXIpKSB7XG4gICAgICAgICAgICB0aGlzLl9idWlsZFRlbXBsYXRlRGlycy5wdXNoKGNvbW1vbkRpcik7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaW50ZXJuYWxUZW1wbGF0ZTogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgICAgICAgIGFwcGxpY2F0aW9uOiAnYXBwbGljYXRpb24uZWpzJyxcbiAgICAgICAgfTtcbiAgICAgICAgT2JqZWN0LmtleXMoaW50ZXJuYWxUZW1wbGF0ZSkuZm9yRWFjaCgobmFtZSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5pbml0VXJsKGludGVybmFsVGVtcGxhdGVbbmFtZV0sIG5hbWUpO1xuICAgICAgICB9KTtcblxuICAgICAgICAvLyDliJ3lp4vljJbnvJPlrZjniYjmnKzlj7dcbiAgICAgICAgdGhpcy5faW5pdFZlcnNpb24ocGxhdGZvcm0pO1xuICAgIH1cblxuICAgIHF1ZXJ5KG5hbWU6IHN0cmluZykge1xuICAgICAgICByZXR1cm4gdGhpcy5tYXBbbmFtZV0/LnBhdGg7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBhc3luYyBfaW5pdFZlcnNpb24ocGxhdGZvcm06IHN0cmluZykge1xuICAgICAgICBpZiAoIXRoaXMuY29uZmlnKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIOm7mOiupOaehOW7uuaooeadv+mcgOimgeacieeJiOacrOWPt1xuICAgICAgICAgICAgY29uc3QgdGVtcGxhdGVWZXJzaW9uSnNvbiA9IGpvaW4oQnVpbGRHbG9iYWxJbmZvLmJ1aWxkVGVtcGxhdGVEaXIsICd0ZW1wbGF0ZXMtdmVyc2lvbi5qc29uJyk7XG4gICAgICAgICAgICAvLyDnlKjmiLfmqKHmnb/niYjmnKzlj7dcbiAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKHRlbXBsYXRlVmVyc2lvbkpzb24pKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5fdmVyc2lvblVzZXIgPSAoYXdhaXQgcmVhZEpTT04odGVtcGxhdGVWZXJzaW9uSnNvbikpW3BsYXRmb3JtXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuX3ZlcnNpb25Vc2VyID0gdGhpcy5fdmVyc2lvblVzZXIgfHwgJzEuMC4wJztcbiAgICAgICAgICAgIC8vIOeUqOaIt+aehOW7uuaooeadv+eJiOacrOWwj+S6jum7mOiupOaehOW7uuaooeadv+eJiOacrO+8jOitpuWRiuW7uuiuruabtOaWsFxuICAgICAgICAgICAgaWYgKHV0aWxzLlBhcnNlLmNvbXBhcmVWZXJzaW9uKHRoaXMuY29uZmlnLnZlcnNpb24sIHRoaXMuX3ZlcnNpb25Vc2VyKSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihpMThuLnQoJ2J1aWxkZXIudGlwcy50ZW1wbGF0ZV92ZXJzaW9uX3dhcm5pbmcnLCB7XG4gICAgICAgICAgICAgICAgICAgIHZlcnNpb246IHRoaXMuX3ZlcnNpb25Vc2VyLFxuICAgICAgICAgICAgICAgICAgICBpbnRlcm5hbENvbmZpZzogdGhpcy5jb25maWcudmVyc2lvbixcbiAgICAgICAgICAgICAgICAgICAgcGxhdGZvcm0sXG4gICAgICAgICAgICAgICAgfSkpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBmaW5kRmlsZShyZWxhdGl2ZVVybDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLl9idWlsZFRlbXBsYXRlRGlycy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgZGlyID0gdGhpcy5fYnVpbGRUZW1wbGF0ZURpcnNbaV07XG4gICAgICAgICAgICBjb25zdCBwYXRoID0gam9pbihkaXIsIHJlbGF0aXZlVXJsKTtcbiAgICAgICAgICAgIGlmIChleGlzdHNTeW5jKHBhdGgpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHBhdGg7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuICcnO1xuICAgIH1cblxuICAgIGluaXRVcmwocmVsYXRpdmVVcmw6IHN0cmluZywgbmFtZT86IHN0cmluZykge1xuICAgICAgICBjb25zdCBwYXRoID0gdGhpcy5maW5kRmlsZShyZWxhdGl2ZVVybCk7XG4gICAgICAgIG5hbWUgPSBuYW1lIHx8IGJhc2VuYW1lKHJlbGF0aXZlVXJsKTtcbiAgICAgICAgaWYgKHBhdGgpIHtcbiAgICAgICAgICAgIHRoaXMubWFwW25hbWVdID0ge1xuICAgICAgICAgICAgICAgIHBhdGgsXG4gICAgICAgICAgICAgICAgdXJsOiByZWxhdGl2ZVVybCxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICByZXR1cm4gcGF0aDtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGFzeW5jIGNvcHlUbyhkZXN0OiBzdHJpbmcpIHtcbiAgICAgICAgLy8g5oyJ54Wn5LyY5YWI57qn5ou36LSd5p6E5bu65qih5p2/XG4gICAgICAgIGZvciAobGV0IGluZGV4ID0gKHRoaXMuX2J1aWxkVGVtcGxhdGVEaXJzLmxlbmd0aCAtIDEpOyBpbmRleCA+PSAwOyBpbmRleC0tKSB7XG4gICAgICAgICAgICBjb25zdCBkaXIgPSB0aGlzLl9idWlsZFRlbXBsYXRlRGlyc1tpbmRleF07XG4gICAgICAgICAgICBhd2FpdCBjb3B5KGRpciwgZGVzdCk7XG4gICAgICAgIH1cbiAgICAgICAgLy8g56e76Zmk5bey57uP6KKr5aSE55CG55qE5LiA5Lqb54m55q6K55qE5paH5Lu25aS5XG4gICAgICAgIGF3YWl0IFByb21pc2UuYWxsKE9iamVjdC52YWx1ZXModGhpcy5tYXApLm1hcCgoaW5mbykgPT4ge1xuICAgICAgICAgICAgcmV0dXJuIHJlbW92ZShqb2luKGRlc3QsIGluZm8udXJsKSk7XG4gICAgICAgIH0pKTtcbiAgICB9XG59XG4iXX0=