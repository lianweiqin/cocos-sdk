'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const i18n_1 = __importDefault(require("../../i18n"));
class I18n {
    _lang;
    constructor() {
        this._lang = 'en';
    }
    /**
     * 设置当前语言
     * @param {string} language 语言代码
     */
    setLanguage(language) {
        this._lang = language;
        i18n_1.default.changeLanguage(language);
    }
    /**
     * 翻译一个 key
     * 允许翻译变量 {a}，传入的第二个参数 obj 内定义 a
     *
     * @param key 翻译内容对应的 key
     * @param obj 翻译参数
     */
    t(key, obj) {
        // 直接使用 i18next 进行翻译
        return i18n_1.default.t(key, obj);
    }
    /**
     * 翻译 title
     * @param title 原始 title 或者带有 i18n 开头的 title
     */
    transI18nName(name) {
        if (typeof name !== 'string') {
            return '';
        }
        if (name.startsWith('i18n:')) {
            name = name.replace('i18n:', '');
            if (!i18n_1.default.t(name)) {
                console.debug(`${name} is not defined in i18n`);
            }
            return i18n_1.default.t(name) || name;
        }
        return name;
    }
    /**
     * 动态注册语言包的补丁内容
     * @param language 语言代码，例如 zh、en
     * @param patchPath 需要覆盖的 i18n 路径（会作为 key 前缀，使用 “.” 分隔）
     * @param languageData 需要注入的语言数据对象
     */
    registerLanguagePatch(language, patchPath, languageData) {
        if (!language || typeof language !== 'string') {
            console.warn('[i18n] registerLanguagePatch: invalid language', language);
            return;
        }
        if (typeof patchPath !== 'string') {
            console.warn('[i18n] registerLanguagePatch: invalid patch path', patchPath);
            return;
        }
        if (!languageData || typeof languageData !== 'object') {
            console.warn('[i18n] registerLanguagePatch: invalid language data', languageData);
            return;
        }
        const normalizedPrefix = patchPath.replace(/^\.+/, '').trim();
        const entries = {};
        function flatten(obj, prefix) {
            Object.keys(obj).forEach((key) => {
                const value = obj[key];
                const currentKey = prefix ? `${prefix}.${key}` : key;
                if (value && typeof value === 'object' && !Array.isArray(value)) {
                    flatten(value, currentKey);
                }
                else {
                    entries[currentKey] = value;
                }
            });
        }
        flatten(languageData, normalizedPrefix);
        if (Object.keys(entries).length === 0) {
            return;
        }
        i18n_1.default.addResources(language, 'translation', entries);
    }
}
exports.default = new I18n();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaTE4bi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9jb3JlL2Jhc2UvaTE4bi50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxZQUFZLENBQUM7Ozs7O0FBRWIsc0RBQXlDO0FBR3pDLE1BQU0sSUFBSTtJQUNOLEtBQUssQ0FBUztJQUVkO1FBQ0ksSUFBSSxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUM7SUFDdEIsQ0FBQztJQUVEOzs7T0FHRztJQUNILFdBQVcsQ0FBQyxRQUFnQjtRQUN4QixJQUFJLENBQUMsS0FBSyxHQUFHLFFBQVEsQ0FBQztRQUN0QixjQUFlLENBQUMsY0FBYyxDQUFDLFFBQVEsQ0FBQyxDQUFDO0lBQzdDLENBQUM7SUFFRDs7Ozs7O09BTUc7SUFDSCxDQUFDLENBQUMsR0FBYSxFQUFFLEdBRWhCO1FBQ0csb0JBQW9CO1FBQ3BCLE9BQU8sY0FBZSxDQUFDLENBQUMsQ0FBQyxHQUFHLEVBQUUsR0FBRyxDQUFDLENBQUM7SUFDdkMsQ0FBQztJQUNEOzs7T0FHRztJQUNILGFBQWEsQ0FBQyxJQUFZO1FBQ3RCLElBQUksT0FBTyxJQUFJLEtBQUssUUFBUSxFQUFFLENBQUM7WUFDM0IsT0FBTyxFQUFFLENBQUM7UUFDZCxDQUFDO1FBQ0QsSUFBSSxJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDM0IsSUFBSSxHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxFQUFFLEVBQUUsQ0FBYSxDQUFDO1lBQzdDLElBQUksQ0FBQyxjQUFlLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7Z0JBQzNCLE9BQU8sQ0FBQyxLQUFLLENBQUMsR0FBRyxJQUFJLHlCQUF5QixDQUFDLENBQUM7WUFDcEQsQ0FBQztZQUNELE9BQU8sY0FBZSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsSUFBSSxJQUFJLENBQUM7UUFDM0MsQ0FBQztRQUNELE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7SUFFRDs7Ozs7T0FLRztJQUNILHFCQUFxQixDQUFDLFFBQWdCLEVBQUUsU0FBaUIsRUFBRSxZQUFpQztRQUN4RixJQUFJLENBQUMsUUFBUSxJQUFJLE9BQU8sUUFBUSxLQUFLLFFBQVEsRUFBRSxDQUFDO1lBQzVDLE9BQU8sQ0FBQyxJQUFJLENBQUMsZ0RBQWdELEVBQUUsUUFBUSxDQUFDLENBQUM7WUFDekUsT0FBTztRQUNYLENBQUM7UUFDRCxJQUFJLE9BQU8sU0FBUyxLQUFLLFFBQVEsRUFBRSxDQUFDO1lBQ2hDLE9BQU8sQ0FBQyxJQUFJLENBQUMsa0RBQWtELEVBQUUsU0FBUyxDQUFDLENBQUM7WUFDNUUsT0FBTztRQUNYLENBQUM7UUFDRCxJQUFJLENBQUMsWUFBWSxJQUFJLE9BQU8sWUFBWSxLQUFLLFFBQVEsRUFBRSxDQUFDO1lBQ3BELE9BQU8sQ0FBQyxJQUFJLENBQUMscURBQXFELEVBQUUsWUFBWSxDQUFDLENBQUM7WUFDbEYsT0FBTztRQUNYLENBQUM7UUFFRCxNQUFNLGdCQUFnQixHQUFHLFNBQVMsQ0FBQyxPQUFPLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzlELE1BQU0sT0FBTyxHQUF3QixFQUFFLENBQUM7UUFFeEMsU0FBUyxPQUFPLENBQUMsR0FBd0IsRUFBRSxNQUFjO1lBQ3JELE1BQU0sQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsR0FBRyxFQUFFLEVBQUU7Z0JBQzdCLE1BQU0sS0FBSyxHQUFHLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQztnQkFDdkIsTUFBTSxVQUFVLEdBQUcsTUFBTSxDQUFDLENBQUMsQ0FBQyxHQUFHLE1BQU0sSUFBSSxHQUFHLEVBQUUsQ0FBQyxDQUFDLENBQUMsR0FBRyxDQUFDO2dCQUNyRCxJQUFJLEtBQUssSUFBSSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUksQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUM7b0JBQzlELE9BQU8sQ0FBQyxLQUFLLEVBQUUsVUFBVSxDQUFDLENBQUM7Z0JBQy9CLENBQUM7cUJBQU0sQ0FBQztvQkFDSixPQUFPLENBQUMsVUFBVSxDQUFDLEdBQUcsS0FBSyxDQUFDO2dCQUNoQyxDQUFDO1lBQ0wsQ0FBQyxDQUFDLENBQUM7UUFDUCxDQUFDO1FBRUQsT0FBTyxDQUFDLFlBQVksRUFBRSxnQkFBZ0IsQ0FBQyxDQUFDO1FBRXhDLElBQUksTUFBTSxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsQ0FBQyxNQUFNLEtBQUssQ0FBQyxFQUFFLENBQUM7WUFDcEMsT0FBTztRQUNYLENBQUM7UUFFRCxjQUFlLENBQUMsWUFBWSxDQUFDLFFBQVEsRUFBRSxhQUFhLEVBQUUsT0FBTyxDQUFDLENBQUM7SUFDbkUsQ0FBQztDQUNKO0FBRUQsa0JBQWUsSUFBSSxJQUFJLEVBQUUsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IGkxOG5leHRJbnN0YW5jZSBmcm9tICcuLi8uLi9pMThuJztcbmltcG9ydCB0eXBlIHsgSTE4bktleXMgfSBmcm9tICcuLi8uLi9pMThuL3R5cGVzL2dlbmVyYXRlZCc7XG5cbmNsYXNzIEkxOG4ge1xuICAgIF9sYW5nOiBzdHJpbmc7XG5cbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5fbGFuZyA9ICdlbic7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6K6+572u5b2T5YmN6K+t6KiAXG4gICAgICogQHBhcmFtIHtzdHJpbmd9IGxhbmd1YWdlIOivreiogOS7o+eggVxuICAgICAqL1xuICAgIHNldExhbmd1YWdlKGxhbmd1YWdlOiBzdHJpbmcpIHtcbiAgICAgICAgdGhpcy5fbGFuZyA9IGxhbmd1YWdlO1xuICAgICAgICBpMThuZXh0SW5zdGFuY2UuY2hhbmdlTGFuZ3VhZ2UobGFuZ3VhZ2UpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOe/u+ivkeS4gOS4qiBrZXlcbiAgICAgKiDlhYHorrjnv7vor5Hlj5jph48ge2F977yM5Lyg5YWl55qE56ys5LqM5Liq5Y+C5pWwIG9iaiDlhoXlrprkuYkgYVxuICAgICAqIFxuICAgICAqIEBwYXJhbSBrZXkg57+76K+R5YaF5a655a+55bqU55qEIGtleVxuICAgICAqIEBwYXJhbSBvYmog57+76K+R5Y+C5pWwXG4gICAgICovXG4gICAgdChrZXk6IEkxOG5LZXlzLCBvYmo/OiB7XG4gICAgICAgIFtrZXk6IHN0cmluZ106IHN0cmluZztcbiAgICB9KSB7XG4gICAgICAgIC8vIOebtOaOpeS9v+eUqCBpMThuZXh0IOi/m+ihjOe/u+ivkVxuICAgICAgICByZXR1cm4gaTE4bmV4dEluc3RhbmNlLnQoa2V5LCBvYmopO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiDnv7vor5EgdGl0bGVcbiAgICAgKiBAcGFyYW0gdGl0bGUg5Y6f5aeLIHRpdGxlIOaIluiAheW4puaciSBpMThuIOW8gOWktOeahCB0aXRsZVxuICAgICAqL1xuICAgIHRyYW5zSTE4bk5hbWUobmFtZTogc3RyaW5nKTogc3RyaW5nIHtcbiAgICAgICAgaWYgKHR5cGVvZiBuYW1lICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgcmV0dXJuICcnO1xuICAgICAgICB9XG4gICAgICAgIGlmIChuYW1lLnN0YXJ0c1dpdGgoJ2kxOG46JykpIHtcbiAgICAgICAgICAgIG5hbWUgPSBuYW1lLnJlcGxhY2UoJ2kxOG46JywgJycpIGFzIEkxOG5LZXlzO1xuICAgICAgICAgICAgaWYgKCFpMThuZXh0SW5zdGFuY2UudChuYW1lKSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoYCR7bmFtZX0gaXMgbm90IGRlZmluZWQgaW4gaTE4bmApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIGkxOG5leHRJbnN0YW5jZS50KG5hbWUpIHx8IG5hbWU7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG5hbWU7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yqo5oCB5rOo5YaM6K+t6KiA5YyF55qE6KGl5LiB5YaF5a65XG4gICAgICogQHBhcmFtIGxhbmd1YWdlIOivreiogOS7o+egge+8jOS+i+WmgiB6aOOAgWVuXG4gICAgICogQHBhcmFtIHBhdGNoUGF0aCDpnIDopoHopobnm5bnmoQgaTE4biDot6/lvoTvvIjkvJrkvZzkuLoga2V5IOWJjee8gO+8jOS9v+eUqCDigJwu4oCdIOWIhumalO+8iVxuICAgICAqIEBwYXJhbSBsYW5ndWFnZURhdGEg6ZyA6KaB5rOo5YWl55qE6K+t6KiA5pWw5o2u5a+56LGhXG4gICAgICovXG4gICAgcmVnaXN0ZXJMYW5ndWFnZVBhdGNoKGxhbmd1YWdlOiBzdHJpbmcsIHBhdGNoUGF0aDogc3RyaW5nLCBsYW5ndWFnZURhdGE6IFJlY29yZDxzdHJpbmcsIGFueT4pIHtcbiAgICAgICAgaWYgKCFsYW5ndWFnZSB8fCB0eXBlb2YgbGFuZ3VhZ2UgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oJ1tpMThuXSByZWdpc3Rlckxhbmd1YWdlUGF0Y2g6IGludmFsaWQgbGFuZ3VhZ2UnLCBsYW5ndWFnZSk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHR5cGVvZiBwYXRjaFBhdGggIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oJ1tpMThuXSByZWdpc3Rlckxhbmd1YWdlUGF0Y2g6IGludmFsaWQgcGF0Y2ggcGF0aCcsIHBhdGNoUGF0aCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFsYW5ndWFnZURhdGEgfHwgdHlwZW9mIGxhbmd1YWdlRGF0YSAhPT0gJ29iamVjdCcpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybignW2kxOG5dIHJlZ2lzdGVyTGFuZ3VhZ2VQYXRjaDogaW52YWxpZCBsYW5ndWFnZSBkYXRhJywgbGFuZ3VhZ2VEYXRhKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG5vcm1hbGl6ZWRQcmVmaXggPSBwYXRjaFBhdGgucmVwbGFjZSgvXlxcLisvLCAnJykudHJpbSgpO1xuICAgICAgICBjb25zdCBlbnRyaWVzOiBSZWNvcmQ8c3RyaW5nLCBhbnk+ID0ge307XG5cbiAgICAgICAgZnVuY3Rpb24gZmxhdHRlbihvYmo6IFJlY29yZDxzdHJpbmcsIGFueT4sIHByZWZpeDogc3RyaW5nKSB7XG4gICAgICAgICAgICBPYmplY3Qua2V5cyhvYmopLmZvckVhY2goKGtleSkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IHZhbHVlID0gb2JqW2tleV07XG4gICAgICAgICAgICAgICAgY29uc3QgY3VycmVudEtleSA9IHByZWZpeCA/IGAke3ByZWZpeH0uJHtrZXl9YCA6IGtleTtcbiAgICAgICAgICAgICAgICBpZiAodmFsdWUgJiYgdHlwZW9mIHZhbHVlID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheSh2YWx1ZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgZmxhdHRlbih2YWx1ZSwgY3VycmVudEtleSk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgZW50cmllc1tjdXJyZW50S2V5XSA9IHZhbHVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgZmxhdHRlbihsYW5ndWFnZURhdGEsIG5vcm1hbGl6ZWRQcmVmaXgpO1xuXG4gICAgICAgIGlmIChPYmplY3Qua2V5cyhlbnRyaWVzKS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGkxOG5leHRJbnN0YW5jZS5hZGRSZXNvdXJjZXMobGFuZ3VhZ2UsICd0cmFuc2xhdGlvbicsIGVudHJpZXMpO1xuICAgIH1cbn1cblxuZXhwb3J0IGRlZmF1bHQgbmV3IEkxOG4oKTsiXX0=