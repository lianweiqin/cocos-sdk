'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearDest = clearDest;
exports.getCmakePath = getCmakePath;
exports.acceptChineseName = acceptChineseName;
exports.checkName = checkName;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const global_1 = require("../../../../../global");
/**
 * 清空项目相关的资源和脚本
 * @param projectPath
 */
async function clearDest(projectPath) {
    try {
        await (0, fs_extra_1.remove)((0, path_1.join)(projectPath, 'data'));
    }
    catch (err) {
        console.error(err);
    }
}
async function getCmakePath() {
    const internalCmakeRoot = (0, path_1.join)(global_1.GlobalPaths.staticDir, 'tools/cmake');
    if (process.platform === 'win32') {
        return (0, path_1.join)(internalCmakeRoot, 'bin/cmake.exe');
    }
    else {
        return (0, path_1.join)(internalCmakeRoot, 'bin/cmake');
    }
}
// 支持中文的平台如果有修改，需要同步到 configs
function acceptChineseName(options) {
    return ['mac', 'ios', 'windows', 'android'].includes(options.platform);
}
function checkName(value, options) {
    if (acceptChineseName(options)) {
        return /^[\u4e00-\u9fa5A-Za-z0-9-_]+$/.test(value);
    }
    else {
        return /^[A-Za-z0-9-_]+$/.test(value);
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy9uYXRpdmUtY29tbW9uL25hdGl2ZS11dGlscy9pbmRleC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxZQUFZLENBQUM7O0FBVWIsOEJBTUM7QUFFRCxvQ0FPQztBQUdELDhDQUVDO0FBRUQsOEJBTUM7QUFwQ0QsdUNBQWtDO0FBQ2xDLCtCQUE0QjtBQUM1QixrREFBb0Q7QUFFcEQ7OztHQUdHO0FBQ0ksS0FBSyxVQUFVLFNBQVMsQ0FBQyxXQUFtQjtJQUMvQyxJQUFJLENBQUM7UUFDRCxNQUFNLElBQUEsaUJBQU0sRUFBQyxJQUFBLFdBQUksRUFBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLENBQUMsQ0FBQztJQUM1QyxDQUFDO0lBQUMsT0FBTyxHQUFRLEVBQUUsQ0FBQztRQUNoQixPQUFPLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDO0lBQ3ZCLENBQUM7QUFDTCxDQUFDO0FBRU0sS0FBSyxVQUFVLFlBQVk7SUFDOUIsTUFBTSxpQkFBaUIsR0FBRyxJQUFBLFdBQUksRUFBQyxvQkFBVyxDQUFDLFNBQVMsRUFBRSxhQUFhLENBQUMsQ0FBQztJQUNyRSxJQUFJLE9BQU8sQ0FBQyxRQUFRLEtBQUssT0FBTyxFQUFFLENBQUM7UUFDL0IsT0FBTyxJQUFBLFdBQUksRUFBQyxpQkFBaUIsRUFBRSxlQUFlLENBQUMsQ0FBQztJQUNwRCxDQUFDO1NBQU0sQ0FBQztRQUNKLE9BQU8sSUFBQSxXQUFJLEVBQUMsaUJBQWlCLEVBQUUsV0FBVyxDQUFDLENBQUM7SUFDaEQsQ0FBQztBQUNMLENBQUM7QUFFRCw2QkFBNkI7QUFDN0IsU0FBZ0IsaUJBQWlCLENBQUMsT0FBeUI7SUFDdkQsT0FBTyxDQUFDLEtBQUssRUFBRSxLQUFLLEVBQUUsU0FBUyxFQUFFLFNBQVMsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLENBQUM7QUFDM0UsQ0FBQztBQUVELFNBQWdCLFNBQVMsQ0FBQyxLQUFhLEVBQUUsT0FBeUI7SUFDOUQsSUFBSSxpQkFBaUIsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1FBQzdCLE9BQU8sK0JBQStCLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQ3ZELENBQUM7U0FBTSxDQUFDO1FBQ0osT0FBTyxrQkFBa0IsQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUM7SUFDMUMsQ0FBQztBQUNMLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB7IHJlbW92ZSB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGpvaW4gfSBmcm9tICdwYXRoJztcbmltcG9ydCB7IEdsb2JhbFBhdGhzIH0gZnJvbSAnLi4vLi4vLi4vLi4vLi4vZ2xvYmFsJztcbmltcG9ydCB7IElCdWlsZFRhc2tPcHRpb24gfSBmcm9tICcuLi8uLi8uLi9AdHlwZXMnO1xuLyoqXG4gKiDmuIXnqbrpobnnm67nm7jlhbPnmoTotYTmupDlkozohJrmnKxcbiAqIEBwYXJhbSBwcm9qZWN0UGF0aFxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY2xlYXJEZXN0KHByb2plY3RQYXRoOiBzdHJpbmcpIHtcbiAgICB0cnkge1xuICAgICAgICBhd2FpdCByZW1vdmUoam9pbihwcm9qZWN0UGF0aCwgJ2RhdGEnKSk7XG4gICAgfSBjYXRjaCAoZXJyOiBhbnkpIHtcbiAgICAgICAgY29uc29sZS5lcnJvcihlcnIpO1xuICAgIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldENtYWtlUGF0aCgpOiBQcm9taXNlPHN0cmluZz4ge1xuICAgIGNvbnN0IGludGVybmFsQ21ha2VSb290ID0gam9pbihHbG9iYWxQYXRocy5zdGF0aWNEaXIsICd0b29scy9jbWFrZScpO1xuICAgIGlmIChwcm9jZXNzLnBsYXRmb3JtID09PSAnd2luMzInKSB7XG4gICAgICAgIHJldHVybiBqb2luKGludGVybmFsQ21ha2VSb290LCAnYmluL2NtYWtlLmV4ZScpO1xuICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBqb2luKGludGVybmFsQ21ha2VSb290LCAnYmluL2NtYWtlJyk7XG4gICAgfVxufVxuXG4vLyDmlK/mjIHkuK3mlofnmoTlubPlj7DlpoLmnpzmnInkv67mlLnvvIzpnIDopoHlkIzmraXliLAgY29uZmlnc1xuZXhwb3J0IGZ1bmN0aW9uIGFjY2VwdENoaW5lc2VOYW1lKG9wdGlvbnM6IElCdWlsZFRhc2tPcHRpb24pIHtcbiAgICByZXR1cm4gWydtYWMnLCAnaW9zJywgJ3dpbmRvd3MnLCAnYW5kcm9pZCddLmluY2x1ZGVzKG9wdGlvbnMucGxhdGZvcm0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2hlY2tOYW1lKHZhbHVlOiBzdHJpbmcsIG9wdGlvbnM6IElCdWlsZFRhc2tPcHRpb24pIHtcbiAgICBpZiAoYWNjZXB0Q2hpbmVzZU5hbWUob3B0aW9ucykpIHtcbiAgICAgICAgcmV0dXJuIC9eW1xcdTRlMDAtXFx1OWZhNUEtWmEtejAtOS1fXSskLy50ZXN0KHZhbHVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gL15bQS1aYS16MC05LV9dKyQvLnRlc3QodmFsdWUpO1xuICAgIH1cbn0iXX0=