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
exports.BaseConfiguration = void 0;
const utils = __importStar(require("./utils"));
const interface_1 = require("./interface");
const events_1 = require("events");
/**
 * 抽象配置类实现
 */
class BaseConfiguration extends events_1.EventEmitter {
    moduleName;
    defaultConfigs;
    configs = {};
    constructor(moduleName, defaultConfigs) {
        super();
        this.moduleName = moduleName;
        this.defaultConfigs = defaultConfigs;
    }
    getDefaultConfig() {
        return this.defaultConfigs || {};
    }
    getAll(scope = 'project') {
        if (scope === 'default') {
            return this.getDefaultConfig();
        }
        return this.configs;
    }
    async get(key, scope) {
        if (key === undefined) {
            return utils.deepMerge(this.getDefaultConfig(), this.configs);
        }
        const projectConfig = utils.getByDotPath(this.configs, key);
        const hasProjectValue = projectConfig !== undefined;
        // 根据作用域决定返回策略
        if (scope === 'project') {
            if (!hasProjectValue) {
                throw new Error(`[Configuration] 通过 ${this.moduleName}.${key} 获取配置失败`);
            }
            return projectConfig;
        }
        const defaultConfig = utils.getByDotPath(this.getDefaultConfig(), key);
        const hasDefaultValue = defaultConfig !== undefined;
        if (scope === 'default') {
            if (!hasDefaultValue) {
                throw new Error(`[Configuration] 通过 ${this.moduleName}.${key} 获取配置失败`);
            }
            return defaultConfig;
        }
        // 如果项目配置和默认配置都不存在，抛出错误
        if (!hasProjectValue && !hasDefaultValue) {
            throw new Error(`[Configuration] 通过 ${this.moduleName}.${key} 获取配置失败`);
        }
        return utils.deepMerge(defaultConfig, projectConfig);
    }
    async set(key, value, scope = 'project') {
        if (scope === 'default') {
            utils.setByDotPath(this.defaultConfigs, key, value);
        }
        else {
            utils.setByDotPath(this.configs, key, value);
            await this.save();
        }
        return true;
    }
    async remove(key, scope = 'project') {
        let removed = false;
        if (scope === 'default') {
            // 从默认配置中移除
            if (this.defaultConfigs) {
                removed = utils.removeByDotPath(this.defaultConfigs, key);
            }
        }
        else {
            // 从项目配置中移除
            removed = utils.removeByDotPath(this.configs, key);
            if (removed) {
                await this.save();
            }
        }
        return removed;
    }
    async save() {
        this.emit(interface_1.MessageType.Save, this);
        return true;
    }
}
exports.BaseConfiguration = BaseConfiguration;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uZmlnLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvY29uZmlndXJhdGlvbi9zY3JpcHQvY29uZmlnLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLCtDQUFpQztBQUNqQywyQ0FBOEQ7QUFDOUQsbUNBQXNDO0FBb0R0Qzs7R0FFRztBQUNILE1BQWEsaUJBQWtCLFNBQVEscUJBQVk7SUFJM0I7SUFDRztJQUpiLE9BQU8sR0FBd0IsRUFBRSxDQUFDO0lBRTVDLFlBQ29CLFVBQWtCLEVBQ2YsY0FBb0M7UUFFdkQsS0FBSyxFQUFFLENBQUM7UUFIUSxlQUFVLEdBQVYsVUFBVSxDQUFRO1FBQ2YsbUJBQWMsR0FBZCxjQUFjLENBQXNCO0lBRzNELENBQUM7SUFFTSxnQkFBZ0I7UUFDbkIsT0FBTyxJQUFJLENBQUMsY0FBYyxJQUFJLEVBQUUsQ0FBQztJQUNyQyxDQUFDO0lBRU0sTUFBTSxDQUFDLFFBQTRCLFNBQVM7UUFDL0MsSUFBSSxLQUFLLEtBQUssU0FBUyxFQUFFLENBQUM7WUFDdEIsT0FBTyxJQUFJLENBQUMsZ0JBQWdCLEVBQUUsQ0FBQztRQUNuQyxDQUFDO1FBQ0QsT0FBTyxJQUFJLENBQUMsT0FBTyxDQUFDO0lBQ3hCLENBQUM7SUFFTSxLQUFLLENBQUMsR0FBRyxDQUFJLEdBQVksRUFBRSxLQUEwQjtRQUN4RCxJQUFJLEdBQUcsS0FBSyxTQUFTLEVBQUUsQ0FBQztZQUNwQixPQUFPLEtBQUssQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLGdCQUFnQixFQUFFLEVBQUUsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ2xFLENBQUM7UUFDRCxNQUFNLGFBQWEsR0FBRyxLQUFLLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxPQUFPLEVBQUUsR0FBRyxDQUFDLENBQUM7UUFDNUQsTUFBTSxlQUFlLEdBQUcsYUFBYSxLQUFLLFNBQVMsQ0FBQztRQUVwRCxjQUFjO1FBQ2QsSUFBSSxLQUFLLEtBQUssU0FBUyxFQUFFLENBQUM7WUFDdEIsSUFBSSxDQUFDLGVBQWUsRUFBRSxDQUFDO2dCQUNuQixNQUFNLElBQUksS0FBSyxDQUFDLHNCQUFzQixJQUFJLENBQUMsVUFBVSxJQUFJLEdBQUcsU0FBUyxDQUFDLENBQUM7WUFDM0UsQ0FBQztZQUNELE9BQVEsYUFBbUIsQ0FBQztRQUNoQyxDQUFDO1FBRUQsTUFBTSxhQUFhLEdBQUcsS0FBSyxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsZ0JBQWdCLEVBQUUsRUFBRSxHQUFHLENBQUMsQ0FBQztRQUN2RSxNQUFNLGVBQWUsR0FBRyxhQUFhLEtBQUssU0FBUyxDQUFDO1FBRXBELElBQUksS0FBSyxLQUFLLFNBQVMsRUFBRSxDQUFDO1lBQ3RCLElBQUksQ0FBQyxlQUFlLEVBQUUsQ0FBQztnQkFDbkIsTUFBTSxJQUFJLEtBQUssQ0FBQyxzQkFBc0IsSUFBSSxDQUFDLFVBQVUsSUFBSSxHQUFHLFNBQVMsQ0FBQyxDQUFDO1lBQzNFLENBQUM7WUFDRCxPQUFRLGFBQW1CLENBQUM7UUFDaEMsQ0FBQztRQUVELHVCQUF1QjtRQUN2QixJQUFJLENBQUMsZUFBZSxJQUFJLENBQUMsZUFBZSxFQUFFLENBQUM7WUFDdkMsTUFBTSxJQUFJLEtBQUssQ0FBQyxzQkFBc0IsSUFBSSxDQUFDLFVBQVUsSUFBSSxHQUFHLFNBQVMsQ0FBQyxDQUFDO1FBQzNFLENBQUM7UUFFRCxPQUFRLEtBQUssQ0FBQyxTQUFTLENBQUMsYUFBYSxFQUFFLGFBQWEsQ0FBTyxDQUFDO0lBQ2hFLENBQUM7SUFFTSxLQUFLLENBQUMsR0FBRyxDQUFJLEdBQVcsRUFBRSxLQUFRLEVBQUUsUUFBNEIsU0FBUztRQUM1RSxJQUFJLEtBQUssS0FBSyxTQUFTLEVBQUUsQ0FBQztZQUN0QixLQUFLLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxjQUFjLEVBQUUsR0FBRyxFQUFFLEtBQUssQ0FBQyxDQUFDO1FBQ3hELENBQUM7YUFBTSxDQUFDO1lBQ0osS0FBSyxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsT0FBTyxFQUFFLEdBQUcsRUFBRSxLQUFLLENBQUMsQ0FBQztZQUM3QyxNQUFNLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUN0QixDQUFDO1FBQ0QsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztJQUVNLEtBQUssQ0FBQyxNQUFNLENBQUMsR0FBVyxFQUFFLFFBQTRCLFNBQVM7UUFDbEUsSUFBSSxPQUFPLEdBQUcsS0FBSyxDQUFDO1FBRXBCLElBQUksS0FBSyxLQUFLLFNBQVMsRUFBRSxDQUFDO1lBQ3RCLFdBQVc7WUFDWCxJQUFJLElBQUksQ0FBQyxjQUFjLEVBQUUsQ0FBQztnQkFDdEIsT0FBTyxHQUFHLEtBQUssQ0FBQyxlQUFlLENBQUMsSUFBSSxDQUFDLGNBQWMsRUFBRSxHQUFHLENBQUMsQ0FBQztZQUM5RCxDQUFDO1FBQ0wsQ0FBQzthQUFNLENBQUM7WUFDSixXQUFXO1lBQ1gsT0FBTyxHQUFHLEtBQUssQ0FBQyxlQUFlLENBQUMsSUFBSSxDQUFDLE9BQU8sRUFBRSxHQUFHLENBQUMsQ0FBQztZQUNuRCxJQUFJLE9BQU8sRUFBRSxDQUFDO2dCQUNWLE1BQU0sSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO1lBQ3RCLENBQUM7UUFDTCxDQUFDO1FBRUQsT0FBTyxPQUFPLENBQUM7SUFDbkIsQ0FBQztJQUVNLEtBQUssQ0FBQyxJQUFJO1FBQ2IsSUFBSSxDQUFDLElBQUksQ0FBQyx1QkFBVyxDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQztRQUNsQyxPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0NBQ0o7QUF2RkQsOENBdUZDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0ICogYXMgdXRpbHMgZnJvbSAnLi91dGlscyc7XG5pbXBvcnQgeyBDb25maWd1cmF0aW9uU2NvcGUsIE1lc3NhZ2VUeXBlIH0gZnJvbSAnLi9pbnRlcmZhY2UnO1xuaW1wb3J0IHsgRXZlbnRFbWl0dGVyIH0gZnJvbSAnZXZlbnRzJztcblxudHlwZSBFdmVudEVtaXR0ZXJNZXRob2RzID0gUGljazxFdmVudEVtaXR0ZXIsICdvbicgfCAnb2ZmJyB8ICdvbmNlJyB8ICdlbWl0Jz47XG5cbi8qKlxuICog6YWN572u5Z+657G75o6l5Y+jXG4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgSUJhc2VDb25maWd1cmF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyTWV0aG9kcyB7XG4gICAgLyoqXG4gICAgICog5qih5Z2X5ZCNXG4gICAgICovXG4gICAgbW9kdWxlTmFtZTogc3RyaW5nO1xuXG4gICAgLyoqXG4gICAgICog6buY6K6k6YWN572u5pWw5o2uXG4gICAgICovXG4gICAgZ2V0RGVmYXVsdENvbmZpZygpOiBSZWNvcmQ8c3RyaW5nLCBhbnk+IHwgdW5kZWZpbmVkO1xuXG4gICAgLyoqXG4gICAgICog6I635Y+W6YWN572u5YC8XG4gICAgICogQHBhcmFtIGtleSDphY3nva7plK7lkI3vvIzmlK/mjIHngrnlj7fliIbpmpTnmoTltYzlpZfot6/lvoRcbiAgICAgKiBAcGFyYW0gc2NvcGUg6YWN572u5L2c55So5Z+f77yM5LiN5oyH5a6a5pe25oyJ5LyY5YWI57qn5p+l5om+XG4gICAgICovXG4gICAgZ2V0PFQ+KGtleT86IHN0cmluZywgc2NvcGU/OiBDb25maWd1cmF0aW9uU2NvcGUpOiBQcm9taXNlPFQ+O1xuXG4gICAgLyoqXG4gICAgICog6I635Y+W5oyH5a6a6IyD5Zu055qE5omA5pyJ6YWN572u77yM6buY6K6k5pivIHByb2plY3RcbiAgICAgKiBAcGFyYW0gc2NvcGVcbiAgICAgKi9cbiAgICBnZXRBbGwoc2NvcGU/OiBDb25maWd1cmF0aW9uU2NvcGUpOiBSZWNvcmQ8c3RyaW5nLCBhbnk+IHwgdW5kZWZpbmVkO1xuXG4gICAgLyoqXG4gICAgICog6K6+572u6YWN572u5YC8XG4gICAgICogQHBhcmFtIGtleSDphY3nva7plK7lkI3vvIzmlK/mjIHngrnlj7fliIbpmpTnmoTltYzlpZfot6/lvoRcbiAgICAgKiBAcGFyYW0gdmFsdWUg5paw55qE6YWN572u5YC8XG4gICAgICogQHBhcmFtIHNjb3BlIOmFjee9ruS9nOeUqOWfn++8jOm7mOiupOS4uiAncHJvamVjdCdcbiAgICAgKi9cbiAgICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBULCBzY29wZT86IENvbmZpZ3VyYXRpb25TY29wZSk6IFByb21pc2U8Ym9vbGVhbj47XG5cbiAgICAvKipcbiAgICAgKiDnp7vpmaTphY3nva7lgLxcbiAgICAgKiBAcGFyYW0ga2V5IOmFjee9rumUruWQje+8jOaUr+aMgeeCueWPt+WIhumalOeahOW1jOWll+i3r+W+hFxuICAgICAqIEBwYXJhbSBzY29wZSDphY3nva7kvZznlKjln5/vvIzpu5jorqTkuLogJ3Byb2plY3QnXG4gICAgICovXG4gICAgcmVtb3ZlKGtleTogc3RyaW5nLCBzY29wZT86IENvbmZpZ3VyYXRpb25TY29wZSk6IFByb21pc2U8Ym9vbGVhbj47XG5cbiAgICAvKipcbiAgICAgKiDkv53lrZjphY3nva5cbiAgICAgKi9cbiAgICBzYXZlKCk6IFByb21pc2U8Ym9vbGVhbj47XG59XG5cbi8qKlxuICog5oq96LGh6YWN572u57G75a6e546wXG4gKi9cbmV4cG9ydCBjbGFzcyBCYXNlQ29uZmlndXJhdGlvbiBleHRlbmRzIEV2ZW50RW1pdHRlciBpbXBsZW1lbnRzIElCYXNlQ29uZmlndXJhdGlvbiB7XG4gICAgcHJvdGVjdGVkIGNvbmZpZ3M6IFJlY29yZDxzdHJpbmcsIGFueT4gPSB7fTtcblxuICAgIGNvbnN0cnVjdG9yKFxuICAgICAgICBwdWJsaWMgcmVhZG9ubHkgbW9kdWxlTmFtZTogc3RyaW5nLFxuICAgICAgICBwcm90ZWN0ZWQgcmVhZG9ubHkgZGVmYXVsdENvbmZpZ3M/OiBSZWNvcmQ8c3RyaW5nLCBhbnk+XG4gICAgKSB7XG4gICAgICAgIHN1cGVyKCk7XG4gICAgfVxuXG4gICAgcHVibGljIGdldERlZmF1bHRDb25maWcoKTogUmVjb3JkPHN0cmluZywgYW55PiB7XG4gICAgICAgIHJldHVybiB0aGlzLmRlZmF1bHRDb25maWdzIHx8IHt9O1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXRBbGwoc2NvcGU6IENvbmZpZ3VyYXRpb25TY29wZSA9ICdwcm9qZWN0Jyk6IFJlY29yZDxzdHJpbmcsIGFueT4gfCB1bmRlZmluZWQge1xuICAgICAgICBpZiAoc2NvcGUgPT09ICdkZWZhdWx0Jykge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZ2V0RGVmYXVsdENvbmZpZygpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLmNvbmZpZ3M7XG4gICAgfVxuXG4gICAgcHVibGljIGFzeW5jIGdldDxUPihrZXk/OiBzdHJpbmcsIHNjb3BlPzogQ29uZmlndXJhdGlvblNjb3BlKTogUHJvbWlzZTxUPiB7XG4gICAgICAgIGlmIChrZXkgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgcmV0dXJuIHV0aWxzLmRlZXBNZXJnZSh0aGlzLmdldERlZmF1bHRDb25maWcoKSwgdGhpcy5jb25maWdzKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwcm9qZWN0Q29uZmlnID0gdXRpbHMuZ2V0QnlEb3RQYXRoKHRoaXMuY29uZmlncywga2V5KTtcbiAgICAgICAgY29uc3QgaGFzUHJvamVjdFZhbHVlID0gcHJvamVjdENvbmZpZyAhPT0gdW5kZWZpbmVkO1xuXG4gICAgICAgIC8vIOagueaNruS9nOeUqOWfn+WGs+Wumui/lOWbnuetlueVpVxuICAgICAgICBpZiAoc2NvcGUgPT09ICdwcm9qZWN0Jykge1xuICAgICAgICAgICAgaWYgKCFoYXNQcm9qZWN0VmFsdWUpIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFtDb25maWd1cmF0aW9uXSDpgJrov4cgJHt0aGlzLm1vZHVsZU5hbWV9LiR7a2V5fSDojrflj5bphY3nva7lpLHotKVgKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiAocHJvamVjdENvbmZpZyBhcyBUKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGRlZmF1bHRDb25maWcgPSB1dGlscy5nZXRCeURvdFBhdGgodGhpcy5nZXREZWZhdWx0Q29uZmlnKCksIGtleSk7XG4gICAgICAgIGNvbnN0IGhhc0RlZmF1bHRWYWx1ZSA9IGRlZmF1bHRDb25maWcgIT09IHVuZGVmaW5lZDtcblxuICAgICAgICBpZiAoc2NvcGUgPT09ICdkZWZhdWx0Jykge1xuICAgICAgICAgICAgaWYgKCFoYXNEZWZhdWx0VmFsdWUpIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFtDb25maWd1cmF0aW9uXSDpgJrov4cgJHt0aGlzLm1vZHVsZU5hbWV9LiR7a2V5fSDojrflj5bphY3nva7lpLHotKVgKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiAoZGVmYXVsdENvbmZpZyBhcyBUKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOWmguaenOmhueebrumFjee9ruWSjOm7mOiupOmFjee9rumDveS4jeWtmOWcqO+8jOaKm+WHuumUmeivr1xuICAgICAgICBpZiAoIWhhc1Byb2plY3RWYWx1ZSAmJiAhaGFzRGVmYXVsdFZhbHVlKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFtDb25maWd1cmF0aW9uXSDpgJrov4cgJHt0aGlzLm1vZHVsZU5hbWV9LiR7a2V5fSDojrflj5bphY3nva7lpLHotKVgKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiAodXRpbHMuZGVlcE1lcmdlKGRlZmF1bHRDb25maWcsIHByb2plY3RDb25maWcpIGFzIFQpO1xuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBULCBzY29wZTogQ29uZmlndXJhdGlvblNjb3BlID0gJ3Byb2plY3QnKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIGlmIChzY29wZSA9PT0gJ2RlZmF1bHQnKSB7XG4gICAgICAgICAgICB1dGlscy5zZXRCeURvdFBhdGgodGhpcy5kZWZhdWx0Q29uZmlncywga2V5LCB2YWx1ZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB1dGlscy5zZXRCeURvdFBhdGgodGhpcy5jb25maWdzLCBrZXksIHZhbHVlKTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuc2F2ZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyByZW1vdmUoa2V5OiBzdHJpbmcsIHNjb3BlOiBDb25maWd1cmF0aW9uU2NvcGUgPSAncHJvamVjdCcpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgICAgICAgbGV0IHJlbW92ZWQgPSBmYWxzZTtcblxuICAgICAgICBpZiAoc2NvcGUgPT09ICdkZWZhdWx0Jykge1xuICAgICAgICAgICAgLy8g5LuO6buY6K6k6YWN572u5Lit56e76ZmkXG4gICAgICAgICAgICBpZiAodGhpcy5kZWZhdWx0Q29uZmlncykge1xuICAgICAgICAgICAgICAgIHJlbW92ZWQgPSB1dGlscy5yZW1vdmVCeURvdFBhdGgodGhpcy5kZWZhdWx0Q29uZmlncywga2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIOS7jumhueebrumFjee9ruS4reenu+mZpFxuICAgICAgICAgICAgcmVtb3ZlZCA9IHV0aWxzLnJlbW92ZUJ5RG90UGF0aCh0aGlzLmNvbmZpZ3MsIGtleSk7XG4gICAgICAgICAgICBpZiAocmVtb3ZlZCkge1xuICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMuc2F2ZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHJlbW92ZWQ7XG4gICAgfVxuXG4gICAgcHVibGljIGFzeW5jIHNhdmUoKSB7XG4gICAgICAgIHRoaXMuZW1pdChNZXNzYWdlVHlwZS5TYXZlLCB0aGlzKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxufVxuIl19