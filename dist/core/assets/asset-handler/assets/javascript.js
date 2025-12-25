"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JavascriptHandler = void 0;
const asset_db_1 = require("@cocos/asset-db");
const fs_extra_1 = require("fs-extra");
const script_compiler_1 = require("./utils/script-compiler");
const utils_1 = require("../utils");
const scripting_1 = __importDefault(require("../../../scripting"));
const asset_1 = require("@cocos/asset-db/libs/asset");
exports.JavascriptHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'javascript',
    // 引擎内对应的类型
    assetType: 'cc.Script',
    open: utils_1.openCode,
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '4.0.24',
        /**
         * 实际导入流程
         * 需要自己控制是否生成、拷贝文件
         *
         * 返回是否导入成功的标记
         * 如果返回 false，则 imported 标记不会变成 true
         * 后续的一系列操作都不会执行
         * @param asset
         */
        async import(asset) {
            if (!(asset instanceof asset_db_1.Asset)) {
                console.error('Expect non-virtual asset');
                return false;
            }
            const userData = asset.userData;
            try {
                if (userData.isPlugin) {
                    return await _importPluginScript(asset);
                }
                else {
                    await scripting_1.default.compileScripts([{
                            type: asset.action,
                            uuid: asset.uuid,
                            filePath: asset.source,
                            importer: asset.meta.importer,
                            userData: asset.meta.userData,
                        }]);
                    return true;
                }
            }
            catch (error) {
                console.error(`Failed to import script ${asset.source}`);
                throw error;
            }
        },
    },
    async destroy(asset) {
        scripting_1.default.dispatchAssetChange({
            type: asset_1.AssetActionEnum.delete,
            uuid: asset.uuid,
            filePath: asset.source,
            importer: asset.meta.importer,
            userData: asset.meta.userData,
        });
    },
};
exports.default = exports.JavascriptHandler;
async function _importPluginScript(asset) {
    // https://mathiasbynens.be/notes/globalthis
    const code = await (0, fs_extra_1.readFile)(asset.source, 'utf-8');
    // 填写默认的插件导入选项
    const { executionScope = 'enclosed', experimentalHideCommonJs, experimentalHideAmd, simulateGlobals, } = asset.userData;
    const defaultUserData = {
        isPlugin: true,
        loadPluginInEditor: false,
        loadPluginInWeb: true,
        loadPluginInMiniGame: true,
        loadPluginInNative: true,
    };
    asset.assignUserData(defaultUserData, false);
    if (executionScope === 'global') {
        await asset.saveToLibrary('.js', code);
        return true;
    }
    const simulateGlobalNames = simulateGlobals === undefined ? ['self', 'window', 'global', 'globalThis'] : simulateGlobals;
    const transformed = await (0, script_compiler_1.transformPluginScript)(code, {
        simulateGlobals: simulateGlobalNames,
        hideCommonJs: experimentalHideCommonJs ?? true,
        hideAmd: experimentalHideAmd ?? true,
    });
    await asset.saveToLibrary('.js', transformed.code);
    return true;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiamF2YXNjcmlwdC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9hc3NldC1oYW5kbGVyL2Fzc2V0cy9qYXZhc2NyaXB0LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7OztBQUFBLDhDQUFzRDtBQUN0RCx1Q0FBb0M7QUFDcEMsNkRBQWdFO0FBQ2hFLG9DQUFvQztBQUdwQyxtRUFBMkM7QUFDM0Msc0RBQTZEO0FBRWhELFFBQUEsaUJBQWlCLEdBQXFCO0lBQy9DLGdDQUFnQztJQUNoQyxJQUFJLEVBQUUsWUFBWTtJQUVsQixXQUFXO0lBQ1gsU0FBUyxFQUFFLFdBQVc7SUFFdEIsSUFBSSxFQUFFLGdCQUFRO0lBRWQsUUFBUSxFQUFFO1FBQ04sbUJBQW1CO1FBQ25CLE9BQU8sRUFBRSxRQUFRO1FBRWpCOzs7Ozs7OztXQVFHO1FBQ0gsS0FBSyxDQUFDLE1BQU0sQ0FBQyxLQUEyQjtZQUNwQyxJQUFJLENBQUMsQ0FBQyxLQUFLLFlBQVksZ0JBQUssQ0FBQyxFQUFFLENBQUM7Z0JBQzVCLE9BQU8sQ0FBQyxLQUFLLENBQUMsMEJBQTBCLENBQUMsQ0FBQztnQkFDMUMsT0FBTyxLQUFLLENBQUM7WUFDakIsQ0FBQztZQUVELE1BQU0sUUFBUSxHQUFHLEtBQUssQ0FBQyxRQUFtQyxDQUFDO1lBQzNELElBQUksQ0FBQztnQkFDRCxJQUFJLFFBQVEsQ0FBQyxRQUFRLEVBQUUsQ0FBQztvQkFDcEIsT0FBTyxNQUFNLG1CQUFtQixDQUFDLEtBQUssQ0FBQyxDQUFDO2dCQUM1QyxDQUFDO3FCQUFNLENBQUM7b0JBQ0osTUFBTSxtQkFBUyxDQUFDLGNBQWMsQ0FBQyxDQUFDOzRCQUM1QixJQUFJLEVBQUUsS0FBSyxDQUFDLE1BQU07NEJBQ2xCLElBQUksRUFBRSxLQUFLLENBQUMsSUFBSTs0QkFDaEIsUUFBUSxFQUFFLEtBQUssQ0FBQyxNQUFNOzRCQUN0QixRQUFRLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFROzRCQUM3QixRQUFRLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRO3lCQUNoQyxDQUFDLENBQUMsQ0FBQztvQkFDSixPQUFPLElBQUksQ0FBQztnQkFDaEIsQ0FBQztZQUNMLENBQUM7WUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO2dCQUNiLE9BQU8sQ0FBQyxLQUFLLENBQUMsMkJBQTJCLEtBQUssQ0FBQyxNQUFNLEVBQUUsQ0FBQyxDQUFDO2dCQUN6RCxNQUFNLEtBQUssQ0FBQztZQUNoQixDQUFDO1FBQ0wsQ0FBQztLQUNKO0lBRUQsS0FBSyxDQUFDLE9BQU8sQ0FBQyxLQUEyQjtRQUNyQyxtQkFBUyxDQUFDLG1CQUFtQixDQUFDO1lBQzFCLElBQUksRUFBRSx1QkFBZSxDQUFDLE1BQU07WUFDNUIsSUFBSSxFQUFFLEtBQUssQ0FBQyxJQUFJO1lBQ2hCLFFBQVEsRUFBRSxLQUFLLENBQUMsTUFBTTtZQUN0QixRQUFRLEVBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRO1lBQzdCLFFBQVEsRUFBRSxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVE7U0FDaEMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztDQUNKLENBQUM7QUFFRixrQkFBZSx5QkFBaUIsQ0FBQztBQUVqQyxLQUFLLFVBQVUsbUJBQW1CLENBQUMsS0FBWTtJQUMzQyw0Q0FBNEM7SUFDNUMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFBLG1CQUFRLEVBQUMsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLENBQUMsQ0FBQztJQUVuRCxjQUFjO0lBQ2QsTUFBTSxFQUNGLGNBQWMsR0FBRyxVQUFVLEVBQzNCLHdCQUF3QixFQUN4QixtQkFBbUIsRUFDbkIsZUFBZSxHQUNsQixHQUFHLEtBQUssQ0FBQyxRQUFnQyxDQUFDO0lBRTNDLE1BQU0sZUFBZSxHQUF5QjtRQUMxQyxRQUFRLEVBQUUsSUFBSTtRQUNkLGtCQUFrQixFQUFFLEtBQUs7UUFDekIsZUFBZSxFQUFFLElBQUk7UUFDckIsb0JBQW9CLEVBQUUsSUFBSTtRQUMxQixrQkFBa0IsRUFBRSxJQUFJO0tBQzNCLENBQUM7SUFFRixLQUFLLENBQUMsY0FBYyxDQUFDLGVBQWUsRUFBRSxLQUFLLENBQUMsQ0FBQztJQUU3QyxJQUFJLGNBQWMsS0FBSyxRQUFRLEVBQUUsQ0FBQztRQUM5QixNQUFNLEtBQUssQ0FBQyxhQUFhLENBQUMsS0FBSyxFQUFFLElBQUksQ0FBQyxDQUFDO1FBQ3ZDLE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFFRCxNQUFNLG1CQUFtQixHQUFhLGVBQWUsS0FBSyxTQUFTLENBQUMsQ0FBQyxDQUFDLENBQUMsTUFBTSxFQUFFLFFBQVEsRUFBRSxRQUFRLEVBQUUsWUFBWSxDQUFDLENBQUMsQ0FBQyxDQUFDLGVBQWUsQ0FBQztJQUVuSSxNQUFNLFdBQVcsR0FBRyxNQUFNLElBQUEsdUNBQXFCLEVBQUMsSUFBSSxFQUFFO1FBQ2xELGVBQWUsRUFBRSxtQkFBbUI7UUFDcEMsWUFBWSxFQUFFLHdCQUF3QixJQUFJLElBQUk7UUFDOUMsT0FBTyxFQUFFLG1CQUFtQixJQUFJLElBQUk7S0FDdkMsQ0FBQyxDQUFDO0lBRUgsTUFBTSxLQUFLLENBQUMsYUFBYSxDQUFDLEtBQUssRUFBRSxXQUFXLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDbkQsT0FBTyxJQUFJLENBQUM7QUFDaEIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFzc2V0LCBWaXJ0dWFsQXNzZXQgfSBmcm9tICdAY29jb3MvYXNzZXQtZGInO1xuaW1wb3J0IHsgcmVhZEZpbGUgfSBmcm9tICdmcy1leHRyYSc7XG5pbXBvcnQgeyB0cmFuc2Zvcm1QbHVnaW5TY3JpcHQgfSBmcm9tICcuL3V0aWxzL3NjcmlwdC1jb21waWxlcic7XG5pbXBvcnQgeyBvcGVuQ29kZSB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCB7IEFzc2V0SGFuZGxlckJhc2UgfSBmcm9tICcuLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IEphdmFTY3JpcHRBc3NldFVzZXJEYXRhLCBQbHVnaW5TY3JpcHRVc2VyRGF0YSB9IGZyb20gJy4uLy4uL0B0eXBlcy91c2VyRGF0YXMnO1xuaW1wb3J0IHNjcmlwdGluZyBmcm9tICcuLi8uLi8uLi9zY3JpcHRpbmcnO1xuaW1wb3J0IHsgQXNzZXRBY3Rpb25FbnVtIH0gZnJvbSAnQGNvY29zL2Fzc2V0LWRiL2xpYnMvYXNzZXQnO1xuXG5leHBvcnQgY29uc3QgSmF2YXNjcmlwdEhhbmRsZXI6IEFzc2V0SGFuZGxlckJhc2UgPSB7XG4gICAgLy8gSGFuZGxlciDnmoTlkI3lrZfvvIznlKjkuo7mjIflrpogSGFuZGxlciBhcyDnrYlcbiAgICBuYW1lOiAnamF2YXNjcmlwdCcsXG5cbiAgICAvLyDlvJXmk47lhoXlr7nlupTnmoTnsbvlnotcbiAgICBhc3NldFR5cGU6ICdjYy5TY3JpcHQnLFxuXG4gICAgb3Blbjogb3BlbkNvZGUsXG5cbiAgICBpbXBvcnRlcjoge1xuICAgICAgICAvLyDniYjmnKzlj7flpoLmnpzlj5jmm7TvvIzliJnkvJrlvLrliLbph43mlrDlr7zlhaVcbiAgICAgICAgdmVyc2lvbjogJzQuMC4yNCcsXG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIOWunumZheWvvOWFpea1geeoi1xuICAgICAgICAgKiDpnIDopoHoh6rlt7HmjqfliLbmmK/lkKbnlJ/miJDjgIHmi7fotJ3mlofku7ZcbiAgICAgICAgICpcbiAgICAgICAgICog6L+U5Zue5piv5ZCm5a+85YWl5oiQ5Yqf55qE5qCH6K6wXG4gICAgICAgICAqIOWmguaenOi/lOWbniBmYWxzZe+8jOWImSBpbXBvcnRlZCDmoIforrDkuI3kvJrlj5jmiJAgdHJ1ZVxuICAgICAgICAgKiDlkI7nu63nmoTkuIDns7vliJfmk43kvZzpg73kuI3kvJrmiafooYxcbiAgICAgICAgICogQHBhcmFtIGFzc2V0XG4gICAgICAgICAqL1xuICAgICAgICBhc3luYyBpbXBvcnQoYXNzZXQ6IEFzc2V0IHwgVmlydHVhbEFzc2V0KSB7XG4gICAgICAgICAgICBpZiAoIShhc3NldCBpbnN0YW5jZW9mIEFzc2V0KSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0V4cGVjdCBub24tdmlydHVhbCBhc3NldCcpO1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgdXNlckRhdGEgPSBhc3NldC51c2VyRGF0YSBhcyBKYXZhU2NyaXB0QXNzZXRVc2VyRGF0YTtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgaWYgKHVzZXJEYXRhLmlzUGx1Z2luKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBhd2FpdCBfaW1wb3J0UGx1Z2luU2NyaXB0KGFzc2V0KTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBhd2FpdCBzY3JpcHRpbmcuY29tcGlsZVNjcmlwdHMoW3tcbiAgICAgICAgICAgICAgICAgICAgICAgIHR5cGU6IGFzc2V0LmFjdGlvbixcbiAgICAgICAgICAgICAgICAgICAgICAgIHV1aWQ6IGFzc2V0LnV1aWQsXG4gICAgICAgICAgICAgICAgICAgICAgICBmaWxlUGF0aDogYXNzZXQuc291cmNlLFxuICAgICAgICAgICAgICAgICAgICAgICAgaW1wb3J0ZXI6IGFzc2V0Lm1ldGEuaW1wb3J0ZXIsXG4gICAgICAgICAgICAgICAgICAgICAgICB1c2VyRGF0YTogYXNzZXQubWV0YS51c2VyRGF0YSxcbiAgICAgICAgICAgICAgICAgICAgfV0pO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYEZhaWxlZCB0byBpbXBvcnQgc2NyaXB0ICR7YXNzZXQuc291cmNlfWApO1xuICAgICAgICAgICAgICAgIHRocm93IGVycm9yO1xuICAgICAgICAgICAgfVxuICAgICAgICB9LFxuICAgIH0sXG5cbiAgICBhc3luYyBkZXN0cm95KGFzc2V0OiBBc3NldCB8IFZpcnR1YWxBc3NldCkge1xuICAgICAgICBzY3JpcHRpbmcuZGlzcGF0Y2hBc3NldENoYW5nZSh7XG4gICAgICAgICAgICB0eXBlOiBBc3NldEFjdGlvbkVudW0uZGVsZXRlLFxuICAgICAgICAgICAgdXVpZDogYXNzZXQudXVpZCxcbiAgICAgICAgICAgIGZpbGVQYXRoOiBhc3NldC5zb3VyY2UsXG4gICAgICAgICAgICBpbXBvcnRlcjogYXNzZXQubWV0YS5pbXBvcnRlcixcbiAgICAgICAgICAgIHVzZXJEYXRhOiBhc3NldC5tZXRhLnVzZXJEYXRhLFxuICAgICAgICB9KTtcbiAgICB9LFxufTtcblxuZXhwb3J0IGRlZmF1bHQgSmF2YXNjcmlwdEhhbmRsZXI7XG5cbmFzeW5jIGZ1bmN0aW9uIF9pbXBvcnRQbHVnaW5TY3JpcHQoYXNzZXQ6IEFzc2V0KSB7XG4gICAgLy8gaHR0cHM6Ly9tYXRoaWFzYnluZW5zLmJlL25vdGVzL2dsb2JhbHRoaXNcbiAgICBjb25zdCBjb2RlID0gYXdhaXQgcmVhZEZpbGUoYXNzZXQuc291cmNlLCAndXRmLTgnKTtcblxuICAgIC8vIOWhq+WGmem7mOiupOeahOaPkuS7tuWvvOWFpemAiemhuVxuICAgIGNvbnN0IHtcbiAgICAgICAgZXhlY3V0aW9uU2NvcGUgPSAnZW5jbG9zZWQnLFxuICAgICAgICBleHBlcmltZW50YWxIaWRlQ29tbW9uSnMsXG4gICAgICAgIGV4cGVyaW1lbnRhbEhpZGVBbWQsXG4gICAgICAgIHNpbXVsYXRlR2xvYmFscyxcbiAgICB9ID0gYXNzZXQudXNlckRhdGEgYXMgUGx1Z2luU2NyaXB0VXNlckRhdGE7XG5cbiAgICBjb25zdCBkZWZhdWx0VXNlckRhdGE6IFBsdWdpblNjcmlwdFVzZXJEYXRhID0ge1xuICAgICAgICBpc1BsdWdpbjogdHJ1ZSxcbiAgICAgICAgbG9hZFBsdWdpbkluRWRpdG9yOiBmYWxzZSxcbiAgICAgICAgbG9hZFBsdWdpbkluV2ViOiB0cnVlLFxuICAgICAgICBsb2FkUGx1Z2luSW5NaW5pR2FtZTogdHJ1ZSxcbiAgICAgICAgbG9hZFBsdWdpbkluTmF0aXZlOiB0cnVlLFxuICAgIH07XG5cbiAgICBhc3NldC5hc3NpZ25Vc2VyRGF0YShkZWZhdWx0VXNlckRhdGEsIGZhbHNlKTtcblxuICAgIGlmIChleGVjdXRpb25TY29wZSA9PT0gJ2dsb2JhbCcpIHtcbiAgICAgICAgYXdhaXQgYXNzZXQuc2F2ZVRvTGlicmFyeSgnLmpzJywgY29kZSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGNvbnN0IHNpbXVsYXRlR2xvYmFsTmFtZXM6IHN0cmluZ1tdID0gc2ltdWxhdGVHbG9iYWxzID09PSB1bmRlZmluZWQgPyBbJ3NlbGYnLCAnd2luZG93JywgJ2dsb2JhbCcsICdnbG9iYWxUaGlzJ10gOiBzaW11bGF0ZUdsb2JhbHM7XG5cbiAgICBjb25zdCB0cmFuc2Zvcm1lZCA9IGF3YWl0IHRyYW5zZm9ybVBsdWdpblNjcmlwdChjb2RlLCB7XG4gICAgICAgIHNpbXVsYXRlR2xvYmFsczogc2ltdWxhdGVHbG9iYWxOYW1lcyxcbiAgICAgICAgaGlkZUNvbW1vbkpzOiBleHBlcmltZW50YWxIaWRlQ29tbW9uSnMgPz8gdHJ1ZSxcbiAgICAgICAgaGlkZUFtZDogZXhwZXJpbWVudGFsSGlkZUFtZCA/PyB0cnVlLFxuICAgIH0pO1xuXG4gICAgYXdhaXQgYXNzZXQuc2F2ZVRvTGlicmFyeSgnLmpzJywgdHJhbnNmb3JtZWQuY29kZSk7XG4gICAgcmV0dXJuIHRydWU7XG59XG4iXX0=