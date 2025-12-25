"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseCommandLineArgs = parseCommandLineArgs;
/**
 * 将命令行参数解析为键值对对象
 * 支持形式：
 *   --key=value
 *   --flag （没有等号的参数会被解析为 undefined）
 *
 * @param argv - 命令行参数数组，通常为 process.argv
 * @returns 解析后的参数对象，键为参数名，值为对应值
 */
function parseCommandLineArgs(argv) {
    return argv.slice(2).reduce((acc, cur) => {
        const [key, value] = cur.replace(/^--/, '').split('=');
        acc[key] = value;
        return acc;
    }, {});
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXRpbHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9zY2VuZS1wcm9jZXNzL3V0aWxzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7O0FBU0Esb0RBTUM7QUFmRDs7Ozs7Ozs7R0FRRztBQUNILFNBQWdCLG9CQUFvQixDQUFDLElBQWM7SUFDL0MsT0FBTyxJQUFJLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxDQUFDLEdBQUcsRUFBRSxHQUFHLEVBQUUsRUFBRTtRQUNyQyxNQUFNLENBQUMsR0FBRyxFQUFFLEtBQUssQ0FBQyxHQUFHLEdBQUcsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEVBQUUsQ0FBQyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQztRQUN2RCxHQUFHLENBQUMsR0FBRyxDQUFDLEdBQUcsS0FBSyxDQUFDO1FBQ2pCLE9BQU8sR0FBRyxDQUFDO0lBQ2YsQ0FBQyxFQUFFLEVBQXdDLENBQUMsQ0FBQztBQUNqRCxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiDlsIblkb3ku6TooYzlj4LmlbDop6PmnpDkuLrplK7lgLzlr7nlr7nosaFcbiAqIOaUr+aMgeW9ouW8j++8mlxuICogICAtLWtleT12YWx1ZVxuICogICAtLWZsYWcg77yI5rKh5pyJ562J5Y+355qE5Y+C5pWw5Lya6KKr6Kej5p6Q5Li6IHVuZGVmaW5lZO+8iVxuICpcbiAqIEBwYXJhbSBhcmd2IC0g5ZG95Luk6KGM5Y+C5pWw5pWw57uE77yM6YCa5bi45Li6IHByb2Nlc3MuYXJndlxuICogQHJldHVybnMg6Kej5p6Q5ZCO55qE5Y+C5pWw5a+56LGh77yM6ZSu5Li65Y+C5pWw5ZCN77yM5YC85Li65a+55bqU5YC8XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZUNvbW1hbmRMaW5lQXJncyhhcmd2OiBzdHJpbmdbXSk6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IHVuZGVmaW5lZD4ge1xuICAgIHJldHVybiBhcmd2LnNsaWNlKDIpLnJlZHVjZSgoYWNjLCBjdXIpID0+IHtcbiAgICAgICAgY29uc3QgW2tleSwgdmFsdWVdID0gY3VyLnJlcGxhY2UoL14tLS8sICcnKS5zcGxpdCgnPScpO1xuICAgICAgICBhY2Nba2V5XSA9IHZhbHVlO1xuICAgICAgICByZXR1cm4gYWNjO1xuICAgIH0sIHt9IGFzIFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IHVuZGVmaW5lZD4pO1xufVxuIl19