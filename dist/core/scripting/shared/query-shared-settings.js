"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.scriptConfig = void 0;
exports.getDefaultSharedSettings = getDefaultSharedSettings;
exports.querySharedSettings = querySharedSettings;
const fs_extra_1 = __importDefault(require("fs-extra"));
const url_1 = require("url");
const fs_1 = require("fs");
const configuration_1 = require("../../configuration");
const utils_1 = __importDefault(require("../../base/utils"));
function getDefaultSharedSettings() {
    return {
        useDefineForClassFields: true,
        allowDeclareFields: true,
        loose: false,
        guessCommonJsExports: false,
        exportsConditions: [],
        preserveSymlinks: false,
        importMap: '',
        previewBrowserslistConfigFile: '',
    };
}
class ScriptConfig {
    _config = getDefaultSharedSettings();
    /**
     * 持有的可双向绑定的配置管理实例
     * TODO 目前没有防护没有 init 的情况
     */
    _configInstance;
    _init = false;
    async init() {
        if (this._init) {
            return;
        }
        this._configInstance = await configuration_1.configurationRegistry.register('script', getDefaultSharedSettings());
        this._init = true;
    }
    getProject(path, scope) {
        return this._configInstance.get(path, scope);
    }
    setProject(path, value, scope) {
        return this._configInstance.set(path, value, scope);
    }
}
exports.scriptConfig = new ScriptConfig();
async function querySharedSettings(logger) {
    const { useDefineForClassFields, allowDeclareFields, loose, guessCommonJsExports, exportsConditions, importMap: importMapFile, preserveSymlinks, } = await exports.scriptConfig.getProject();
    let importMap;
    // ui-file 可能因为清空产生 project:// 这样的数据，应视为空字符串一样的处理逻辑
    if (importMapFile && importMapFile !== 'project://') {
        const importMapFilePath = utils_1.default.Path.resolveToRaw(importMapFile);
        if (importMapFilePath && (0, fs_1.existsSync)(importMapFilePath)) {
            try {
                const importMapJson = await fs_extra_1.default.readJson(importMapFilePath, { encoding: 'utf8' });
                if (!verifyImportMapJson(importMapJson)) {
                    logger.error('Ill-formed import map.');
                }
                else {
                    importMap = {
                        json: importMapJson,
                        url: (0, url_1.pathToFileURL)(importMapFilePath).href,
                    };
                }
            }
            catch (err) {
                logger.error(`Failed to load import map at ${importMapFile}: ${err}`);
            }
        }
        else {
            logger.warn(`Import map file not found in: ${importMapFilePath || importMapFile}`);
        }
    }
    return {
        useDefineForClassFields: useDefineForClassFields ?? true,
        allowDeclareFields: allowDeclareFields ?? true,
        loose: loose ?? false,
        exportsConditions: exportsConditions ?? [],
        guessCommonJsExports: guessCommonJsExports ?? false,
        importMap,
        preserveSymlinks: preserveSymlinks ?? false,
    };
}
/**
 * Verify the unknown input value is allowed shape of an import map.
 * This is not parse.
 * @param input
 * @param logger
 * @returns
 */
function verifyImportMapJson(input) {
    if (typeof input !== 'object' || !input) {
        return false;
    }
    const verifySpecifierMap = (specifierMapInput) => {
        if (typeof specifierMapInput !== 'object' || !specifierMapInput) {
            return false;
        }
        for (const value of Object.values(specifierMapInput)) {
            if (typeof value !== 'string') {
                return false;
            }
        }
        return true;
    };
    if ('imports' in input) {
        if (!verifySpecifierMap(input.imports)) {
            return false;
        }
    }
    if ('scopes' in input) {
        for (const value of Object.values(input)) {
            if (!verifySpecifierMap(value)) {
                return false;
            }
        }
    }
    return true;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicXVlcnktc2hhcmVkLXNldHRpbmdzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NyaXB0aW5nL3NoYXJlZC9xdWVyeS1zaGFyZWQtc2V0dGluZ3MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBd0JBLDREQVdDO0FBK0JELGtEQTJDQztBQTNHRCx3REFBMEI7QUFDMUIsNkJBQW9DO0FBR3BDLDJCQUFnQztBQUNoQyx1REFBMEg7QUFDMUgsNkRBQXFDO0FBZ0JyQyxTQUFnQix3QkFBd0I7SUFDcEMsT0FBTztRQUNILHVCQUF1QixFQUFFLElBQUk7UUFDN0Isa0JBQWtCLEVBQUUsSUFBSTtRQUN4QixLQUFLLEVBQUUsS0FBSztRQUNaLG9CQUFvQixFQUFFLEtBQUs7UUFDM0IsaUJBQWlCLEVBQUUsRUFBRTtRQUNyQixnQkFBZ0IsRUFBRSxLQUFLO1FBQ3ZCLFNBQVMsRUFBRSxFQUFFO1FBQ2IsNkJBQTZCLEVBQUUsRUFBRTtLQUNwQyxDQUFDO0FBQ04sQ0FBQztBQUVELE1BQU0sWUFBWTtJQUNOLE9BQU8sR0FBd0Isd0JBQXdCLEVBQUUsQ0FBQztJQUNsRTs7O09BR0c7SUFDSyxlQUFlLENBQXNCO0lBRXJDLEtBQUssR0FBRyxLQUFLLENBQUM7SUFFdEIsS0FBSyxDQUFDLElBQUk7UUFDTixJQUFJLElBQUksQ0FBQyxLQUFLLEVBQUUsQ0FBQztZQUNiLE9BQU87UUFDWCxDQUFDO1FBQ0QsSUFBSSxDQUFDLGVBQWUsR0FBRyxNQUFNLHFDQUFxQixDQUFDLFFBQVEsQ0FBQyxRQUFRLEVBQUUsd0JBQXdCLEVBQUUsQ0FBQyxDQUFDO1FBQ2xHLElBQUksQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDO0lBQ3RCLENBQUM7SUFFRCxVQUFVLENBQUksSUFBYSxFQUFFLEtBQTBCO1FBQ25ELE9BQU8sSUFBSSxDQUFDLGVBQWUsQ0FBQyxHQUFHLENBQUksSUFBSSxFQUFFLEtBQUssQ0FBQyxDQUFDO0lBQ3BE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QUFJLENBQUM7SUFDaEIsQ0FBQyxDQUFDO0lBRUYsSUFBSSxTQUFTLElBQUksS0FBSyxFQUFFLENBQUM7UUFDckIsSUFBSSxDQUFDLGtCQUFrQixDQUFFLEtBQThCLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQztZQUMvRCxPQUFPLEtBQUssQ0FBQztRQUNqQixDQUFDO0lBQ0wsQ0FBQztJQUNELElBQUksUUFBUSxJQUFJLEtBQUssRUFBRSxDQUFDO1FBQ3BCLEtBQUssTUFBTSxLQUFLLElBQUksTUFBTSxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDO1lBQ3ZDLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDO2dCQUM3QixPQUFPLEtBQUssQ0FBQztZQUNqQixDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7SUFDRCxPQUFPLElBQUksQ0FBQztBQUNoQixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiXG5pbXBvcnQgcHMgZnJvbSAncGF0aCc7XG5pbXBvcnQgZnMgZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgcGF0aFRvRmlsZVVSTCB9IGZyb20gJ3VybCc7XG5pbXBvcnQgdHlwZSB7IEltcG9ydE1hcCB9IGZyb20gJ0Bjb2Nvcy9jcmVhdG9yLXByb2dyYW1taW5nLWltcG9ydC1tYXBzL2xpYi9pbXBvcnQtbWFwJztcbmltcG9ydCB0eXBlIHsgTG9nZ2VyIH0gZnJvbSAnQGNvY29zL2NyZWF0b3ItcHJvZ3JhbW1pbmctY29tbW9uL2xpYi9sb2dnZXInO1xuaW1wb3J0IHsgZXhpc3RzU3luYyB9IGZyb20gJ2ZzJztcbmltcG9ydCB7IGNvbmZpZ3VyYXRpb25NYW5hZ2VyLCBjb25maWd1cmF0aW9uUmVnaXN0cnksIENvbmZpZ3VyYXRpb25TY29wZSwgSUJhc2VDb25maWd1cmF0aW9uIH0gZnJvbSAnLi4vLi4vY29uZmlndXJhdGlvbic7XG5pbXBvcnQgVXRpbHMgZnJvbSAnLi4vLi4vYmFzZS91dGlscyc7XG5pbXBvcnQgeyBTY3JpcHRQcm9qZWN0Q29uZmlnIH0gZnJvbSAnLi4vQHR5cGVzL2NvbmZpZy1leHBvcnQnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNoYXJlZFNldHRpbmdzIGV4dGVuZHMgUGljazxTY3JpcHRQcm9qZWN0Q29uZmlnLCAndXNlRGVmaW5lRm9yQ2xhc3NGaWVsZHMnIHwgJ2FsbG93RGVjbGFyZUZpZWxkcycgfCAnbG9vc2UnIHwgJ2d1ZXNzQ29tbW9uSnNFeHBvcnRzJyB8ICdleHBvcnRzQ29uZGl0aW9ucyc+IHtcbiAgICB1c2VEZWZpbmVGb3JDbGFzc0ZpZWxkczogYm9vbGVhbjtcbiAgICBhbGxvd0RlY2xhcmVGaWVsZHM6IGJvb2xlYW47XG4gICAgbG9vc2U6IGJvb2xlYW47XG4gICAgZ3Vlc3NDb21tb25Kc0V4cG9ydHM6IGJvb2xlYW47XG4gICAgZXhwb3J0c0NvbmRpdGlvbnM6IHN0cmluZ1tdO1xuICAgIGltcG9ydE1hcD86IHtcbiAgICAgICAganNvbjogSW1wb3J0TWFwO1xuICAgICAgICB1cmw6IHN0cmluZztcbiAgICB9O1xuICAgIHByZXNlcnZlU3ltbGlua3M6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXREZWZhdWx0U2hhcmVkU2V0dGluZ3MoKTogU2NyaXB0UHJvamVjdENvbmZpZyB7XG4gICAgcmV0dXJuIHtcbiAgICAgICAgdXNlRGVmaW5lRm9yQ2xhc3NGaWVsZHM6IHRydWUsXG4gICAgICAgIGFsbG93RGVjbGFyZUZpZWxkczogdHJ1ZSxcbiAgICAgICAgbG9vc2U6IGZhbHNlLFxuICAgICAgICBndWVzc0NvbW1vbkpzRXhwb3J0czogZmFsc2UsXG4gICAgICAgIGV4cG9ydHNDb25kaXRpb25zOiBbXSxcbiAgICAgICAgcHJlc2VydmVTeW1saW5rczogZmFsc2UsXG4gICAgICAgIGltcG9ydE1hcDogJycsXG4gICAgICAgIHByZXZpZXdCcm93c2Vyc2xpc3RDb25maWdGaWxlOiAnJyxcbiAgICB9O1xufVxuXG5jbGFzcyBTY3JpcHRDb25maWcge1xuICAgIHByaXZhdGUgX2NvbmZpZzogU2NyaXB0UHJvamVjdENvbmZpZyA9IGdldERlZmF1bHRTaGFyZWRTZXR0aW5ncygpO1xuICAgIC8qKlxuICAgICAqIOaMgeacieeahOWPr+WPjOWQkee7keWumueahOmFjee9rueuoeeQhuWunuS+i1xuICAgICAqIFRPRE8g55uu5YmN5rKh5pyJ6Ziy5oqk5rKh5pyJIGluaXQg55qE5oOF5Ya1XG4gICAgICovXG4gICAgcHJpdmF0ZSBfY29uZmlnSW5zdGFuY2UhOiBJQmFzZUNvbmZpZ3VyYXRpb247XG5cbiAgICBwcml2YXRlIF9pbml0ID0gZmFsc2U7XG5cbiAgICBhc3luYyBpbml0KCkge1xuICAgICAgICBpZiAodGhpcy5faW5pdCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuX2NvbmZpZ0luc3RhbmNlID0gYXdhaXQgY29uZmlndXJhdGlvblJlZ2lzdHJ5LnJlZ2lzdGVyKCdzY3JpcHQnLCBnZXREZWZhdWx0U2hhcmVkU2V0dGluZ3MoKSk7XG4gICAgICAgIHRoaXMuX2luaXQgPSB0cnVlO1xuICAgIH1cblxuICAgIGdldFByb2plY3Q8VD4ocGF0aD86IHN0cmluZywgc2NvcGU/OiBDb25maWd1cmF0aW9uU2NvcGUpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX2NvbmZpZ0luc3RhbmNlLmdldDxUPihwYXRoLCBzY29wZSk7XG4gICAgfVxuXG4gICAgc2V0UHJvamVjdChwYXRoOiBzdHJpbmcsIHZhbHVlOiBhbnksIHNjb3BlPzogQ29uZmlndXJhdGlvblNjb3BlKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9jb25maWdJbnN0YW5jZS5zZXQocGF0aCwgdmFsdWUsIHNjb3BlKTtcbiAgICB9XG59XG5cbmV4cG9ydCBjb25zdCBzY3JpcHRDb25maWcgPSBuZXcgU2NyaXB0Q29uZmlnKCk7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBxdWVyeVNoYXJlZFNldHRpbmdzKGxvZ2dlcjogTG9nZ2VyKTogUHJvbWlzZTxTaGFyZWRTZXR0aW5ncz4ge1xuICAgIGNvbnN0IHtcbiAgICAgICAgdXNlRGVmaW5lRm9yQ2xhc3NGaWVsZHMsXG4gICAgICAgIGFsbG93RGVjbGFyZUZpZWxkcyxcbiAgICAgICAgbG9vc2UsXG4gICAgICAgIGd1ZXNzQ29tbW9uSnNFeHBvcnRzLFxuICAgICAgICBleHBvcnRzQ29uZGl0aW9ucyxcbiAgICAgICAgaW1wb3J0TWFwOiBpbXBvcnRNYXBGaWxlLFxuICAgICAgICBwcmVzZXJ2ZVN5bWxpbmtzLFxuICAgIH0gPSBhd2FpdCBzY3JpcHRDb25maWcuZ2V0UHJvamVjdDxTY3JpcHRQcm9qZWN0Q29uZmlnPigpO1xuXG4gICAgbGV0IGltcG9ydE1hcDogU2hhcmVkU2V0dGluZ3NbJ2ltcG9ydE1hcCddO1xuICAgIC8vIHVpLWZpbGUg5Y+v6IO95Zug5Li65riF56m65Lqn55SfIHByb2plY3Q6Ly8g6L+Z5qC355qE5pWw5o2u77yM5bqU6KeG5Li656m65a2X56ym5Liy5LiA5qC355qE5aSE55CG6YC76L6RXG4gICAgaWYgKGltcG9ydE1hcEZpbGUgJiYgaW1wb3J0TWFwRmlsZSAhPT0gJ3Byb2plY3Q6Ly8nKSB7XG4gICAgICAgIGNvbnN0IGltcG9ydE1hcEZpbGVQYXRoID0gVXRpbHMuUGF0aC5yZXNvbHZlVG9SYXcoaW1wb3J0TWFwRmlsZSk7XG4gICAgICAgIGlmIChpbXBvcnRNYXBGaWxlUGF0aCAmJiBleGlzdHNTeW5jKGltcG9ydE1hcEZpbGVQYXRoKSkge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbXBvcnRNYXBKc29uID0gYXdhaXQgZnMucmVhZEpzb24oaW1wb3J0TWFwRmlsZVBhdGgsIHsgZW5jb2Rpbmc6ICd1dGY4JyB9KSBhcyB1bmtub3duO1xuICAgICAgICAgICAgICAgIGlmICghdmVyaWZ5SW1wb3J0TWFwSnNvbihpbXBvcnRNYXBKc29uKSkge1xuICAgICAgICAgICAgICAgICAgICBsb2dnZXIuZXJyb3IoJ0lsbC1mb3JtZWQgaW1wb3J0IG1hcC4nKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBpbXBvcnRNYXAgPSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBqc29uOiBpbXBvcnRNYXBKc29uLFxuICAgICAgICAgICAgICAgICAgICAgICAgdXJsOiBwYXRoVG9GaWxlVVJMKGltcG9ydE1hcEZpbGVQYXRoKS5ocmVmLFxuICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgICAgIGxvZ2dlci5lcnJvcihgRmFpbGVkIHRvIGxvYWQgaW1wb3J0IG1hcCBhdCAke2ltcG9ydE1hcEZpbGV9OiAke2Vycn1gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGxvZ2dlci53YXJuKGBJbXBvcnQgbWFwIGZpbGUgbm90IGZvdW5kIGluOiAke2ltcG9ydE1hcEZpbGVQYXRoIHx8IGltcG9ydE1hcEZpbGV9YCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgICB1c2VEZWZpbmVGb3JDbGFzc0ZpZWxkczogdXNlRGVmaW5lRm9yQ2xhc3NGaWVsZHMgPz8gdHJ1ZSxcbiAgICAgICAgYWxsb3dEZWNsYXJlRmllbGRzOiBhbGxvd0RlY2xhcmVGaWVsZHMgPz8gdHJ1ZSxcbiAgICAgICAgbG9vc2U6IGxvb3NlID8/IGZhbHNlLFxuICAgICAgICBleHBvcnRzQ29uZGl0aW9uczogZXhwb3J0c0NvbmRpdGlvbnMgPz8gW10sXG4gICAgICAgIGd1ZXNzQ29tbW9uSnNFeHBvcnRzOiBndWVzc0NvbW1vbkpzRXhwb3J0cyA/PyBmYWxzZSxcbiAgICAgICAgaW1wb3J0TWFwLFxuICAgICAgICBwcmVzZXJ2ZVN5bWxpbmtzOiBwcmVzZXJ2ZVN5bWxpbmtzID8/IGZhbHNlLFxuICAgIH07XG59XG5cbi8qKlxuICogVmVyaWZ5IHRoZSB1bmtub3duIGlucHV0IHZhbHVlIGlzIGFsbG93ZWQgc2hhcGUgb2YgYW4gaW1wb3J0IG1hcC5cbiAqIFRoaXMgaXMgbm90IHBhcnNlLlxuICogQHBhcmFtIGlucHV0IFxuICogQHBhcmFtIGxvZ2dlciBcbiAqIEByZXR1cm5zIFxuICovXG5mdW5jdGlvbiB2ZXJpZnlJbXBvcnRNYXBKc29uKGlucHV0OiB1bmtub3duKTogaW5wdXQgaXMgSW1wb3J0TWFwIHtcbiAgICBpZiAodHlwZW9mIGlucHV0ICE9PSAnb2JqZWN0JyB8fCAhaW5wdXQpIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IHZlcmlmeVNwZWNpZmllck1hcCA9IChzcGVjaWZpZXJNYXBJbnB1dDogdW5rbm93bik6IHNwZWNpZmllck1hcElucHV0IGlzIFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPT4ge1xuICAgICAgICBpZiAodHlwZW9mIHNwZWNpZmllck1hcElucHV0ICE9PSAnb2JqZWN0JyB8fCAhc3BlY2lmaWVyTWFwSW5wdXQpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICBmb3IgKGNvbnN0IHZhbHVlIG9mIE9iamVjdC52YWx1ZXMoc3BlY2lmaWVyTWFwSW5wdXQpKSB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIHZhbHVlICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9O1xuXG4gICAgaWYgKCdpbXBvcnRzJyBpbiBpbnB1dCkge1xuICAgICAgICBpZiAoIXZlcmlmeVNwZWNpZmllck1hcCgoaW5wdXQgYXMgeyBpbXBvcnRzOiB1bmtub3duIH0pLmltcG9ydHMpKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICB9XG4gICAgaWYgKCdzY29wZXMnIGluIGlucHV0KSB7XG4gICAgICAgIGZvciAoY29uc3QgdmFsdWUgb2YgT2JqZWN0LnZhbHVlcyhpbnB1dCkpIHtcbiAgICAgICAgICAgIGlmICghdmVyaWZ5U3BlY2lmaWVyTWFwKHZhbHVlKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gdHJ1ZTtcbn1cblxuIl19