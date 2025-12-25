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
exports.configurationRegistry = exports.ConfigurationRegistry = void 0;
const console_1 = require("../../base/console");
const utils = __importStar(require("./utils"));
const config_1 = require("./config");
const events_1 = require("events");
const interface_1 = require("./interface");
/**
 * 配置注册器实现类
 */
class ConfigurationRegistry extends events_1.EventEmitter {
    instances = {};
    /**
     * 获取所有配置实例
     */
    getInstances() {
        return this.instances;
    }
    /**
     * 通过模块名获取配置实例
     * @param moduleName
     */
    getInstance(moduleName) {
        const instance = this.instances[moduleName];
        if (!instance) {
            console.warn(`[Configuration] 获取配置实例错误，${moduleName} 未注册配置。`);
            return undefined;
        }
        return instance;
    }
    async register(moduleName, configOrInstance) {
        if (!utils.isValidConfigKey(moduleName)) {
            throw new Error('[Configuration] 注册配置失败：模块名不能为空。');
        }
        // 检查配置是否已存在
        const existingInstance = this.instances[moduleName];
        const exists = existingInstance !== undefined;
        if (exists) {
            console_1.newConsole.warn(`[Configuration] 配置项 "${moduleName}" 已存在，跳过注册。`);
            return existingInstance;
        }
        let instance;
        // 判断第二个参数是配置对象还是配置实例
        if (configOrInstance && 'moduleName' in configOrInstance && typeof configOrInstance.get === 'function') {
            // 是配置实例
            instance = configOrInstance;
            // 验证实例的模块名是否匹配
            if (instance.moduleName !== moduleName) {
                throw new Error(`[Configuration] 注册配置失败：配置实例的模块名 "${instance.moduleName}" 与注册的模块名 "${moduleName}" 不匹配。`);
            }
        }
        else {
            // 是配置对象或 undefined
            instance = new config_1.BaseConfiguration(moduleName, configOrInstance);
        }
        this.instances[moduleName] = instance;
        this.emit(interface_1.MessageType.Registry, instance);
        return instance;
    }
    async unregister(moduleName) {
        this.emit(interface_1.MessageType.UnRegistry, this.instances[moduleName]);
        delete this.instances[moduleName];
    }
}
exports.ConfigurationRegistry = ConfigurationRegistry;
/**
 * 默认配置注册器实例
 */
exports.configurationRegistry = new ConfigurationRegistry();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicmVnaXN0cnkuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9jb25maWd1cmF0aW9uL3NjcmlwdC9yZWdpc3RyeS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSxnREFBZ0Q7QUFDaEQsK0NBQWlDO0FBQ2pDLHFDQUFpRTtBQUNqRSxtQ0FBc0M7QUFDdEMsMkNBQTBDO0FBd0MxQzs7R0FFRztBQUNILE1BQWEscUJBQXNCLFNBQVEscUJBQVk7SUFDM0MsU0FBUyxHQUF1QyxFQUFFLENBQUM7SUFFM0Q7O09BRUc7SUFDSSxZQUFZO1FBQ2YsT0FBTyxJQUFJLENBQUMsU0FBUyxDQUFDO0lBQzFCLENBQUM7SUFFRDs7O09BR0c7SUFDSSxXQUFXLENBQUMsVUFBa0I7UUFDakMsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQyxVQUFVLENBQUMsQ0FBQztRQUM1QyxJQUFJLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDWixPQUFPLENBQUMsSUFBSSxDQUFDLDRCQUE0QixVQUFVLFNBQVMsQ0FBQyxDQUFDO1lBQzlELE9BQU8sU0FBUyxDQUFDO1FBQ3JCLENBQUM7UUFDRCxPQUFPLFFBQVEsQ0FBQztJQUNwQixDQUFDO0lBa0JNLEtBQUssQ0FBQyxRQUFRLENBQStCLFVBQWtCLEVBQUUsZ0JBQTBDO1FBQzlHLElBQUksQ0FBQyxLQUFLLENBQUMsZ0JBQWdCLENBQUMsVUFBVSxDQUFDLEVBQUUsQ0FBQztZQUN0QyxNQUFNLElBQUksS0FBSyxDQUFDLGlDQUFpQyxDQUFDLENBQUM7UUFDdkQsQ0FBQztRQUVELFlBQVk7UUFDWixNQUFNLGdCQUFnQixHQUFHLElBQUksQ0FBQyxTQUFTLENBQUMsVUFBVSxDQUFDLENBQUM7UUFDcEQsTUFBTSxNQUFNLEdBQUcsZ0JBQWdCLEtBQUssU0FBUyxDQUFDO1FBRTlDLElBQUksTUFBTSxFQUFFLENBQUM7WUFDVCxvQkFBVSxDQUFDLElBQUksQ0FBQyx3QkFBd0IsVUFBVSxhQUFhLENBQUMsQ0FBQztZQUNqRSxPQUFPLGdCQUFnQixDQUFDO1FBQzVCLENBQUM7UUFFRCxJQUFJLFFBQWdDLENBQUM7UUFFckMscUJBQXFCO1FBQ3JCLElBQUksZ0JBQWdCLElBQUksWUFBWSxJQUFJLGdCQUFnQixJQUFJLE9BQU8sZ0JBQWdCLENBQUMsR0FBRyxLQUFLLFVBQVUsRUFBRSxDQUFDO1lBQ3JHLFFBQVE7WUFDUixRQUFRLEdBQUcsZ0JBQXFCLENBQUM7WUFDakMsZUFBZTtZQUNmLElBQUksUUFBUSxDQUFDLFVBQVUsS0FBSyxVQUFVLEVBQUUsQ0FBQztnQkFDckMsTUFBTSxJQUFJLEtBQUssQ0FBQyxvQ0FBb0MsUUFBUSxDQUFDLFVBQVUsY0FBYyxVQUFVLFFBQVEsQ0FBQyxDQUFDO1lBQzdHLENBQUM7UUFDTCxDQUFDO2FBQU0sQ0FBQztZQUNKLG1CQUFtQjtZQUNuQixRQUFRLEdBQUcsSUFBSSwwQkFBaUIsQ0FBQyxVQUFVLEVBQUUsZ0JBQXVDLENBQUMsQ0FBQztRQUMxRixDQUFDO1FBRUQsSUFBSSxDQUFDLFNBQVMsQ0FBQyxVQUFVLENBQUMsR0FBRyxRQUFRLENBQUM7UUFDdEMsSUFBSSxDQUFDLElBQUksQ0FBQyx1QkFBVyxDQUFDLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQztRQUMxQyxPQUFPLFFBQVEsQ0FBQztJQUNwQixDQUFDO0lBRU0sS0FBSyxDQUFDLFVBQVUsQ0FBQyxVQUFrQjtRQUN0QyxJQUFJLENBQUMsSUFBSSxDQUFDLHVCQUFXLENBQUMsVUFBVSxFQUFFLElBQUksQ0FBQyxTQUFTLENBQUMsVUFBVSxDQUFDLENBQUMsQ0FBQztRQUM5RCxPQUFPLElBQUksQ0FBQyxTQUFTLENBQUMsVUFBVSxDQUFDLENBQUM7SUFDdEMsQ0FBQztDQUNKO0FBN0VELHNEQTZFQztBQUVEOztHQUVHO0FBQ1UsUUFBQSxxQkFBcUIsR0FBRyxJQUFJLHFCQUFxQixFQUFFLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBuZXdDb25zb2xlIH0gZnJvbSAnLi4vLi4vYmFzZS9jb25zb2xlJztcbmltcG9ydCAqIGFzIHV0aWxzIGZyb20gJy4vdXRpbHMnO1xuaW1wb3J0IHsgSUJhc2VDb25maWd1cmF0aW9uLCBCYXNlQ29uZmlndXJhdGlvbiB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IEV2ZW50RW1pdHRlciB9IGZyb20gJ2V2ZW50cyc7XG5pbXBvcnQgeyBNZXNzYWdlVHlwZSB9IGZyb20gJy4vaW50ZXJmYWNlJztcblxuLyoqXG4gKiDphY3nva7ms6jlhozlmajmjqXlj6NcbiAqL1xuZXhwb3J0IGludGVyZmFjZSBJQ29uZmlndXJhdGlvblJlZ2lzdHJ5IHtcbiAgICAvKipcbiAgICAgKiDojrflj5bmiYDmnInphY3nva7lrp7kvotcbiAgICAgKi9cbiAgICBnZXRJbnN0YW5jZXMoKTogUmVjb3JkPHN0cmluZywgSUJhc2VDb25maWd1cmF0aW9uPjtcblxuICAgIC8qKlxuICAgICAqIOmAmui/h+aooeWdl+WQjeiOt+WPlumFjee9ruWunuS+i1xuICAgICAqIEBwYXJhbSBtb2R1bGVOYW1lXG4gICAgICovXG4gICAgZ2V0SW5zdGFuY2UobW9kdWxlTmFtZTogc3RyaW5nKTogSUJhc2VDb25maWd1cmF0aW9uIHwgdW5kZWZpbmVkO1xuXG4gICAgLyoqXG4gICAgICog5rOo5YaM6YWN572u77yI5L2/55So6buY6K6k6YWN572u5a+56LGh77yJXG4gICAgICogQHBhcmFtIG1vZHVsZU5hbWUg5qih5Z2X5ZCNXG4gICAgICogQHBhcmFtIGRlZmF1bHRDb25maWcg6buY6K6k6YWN572u5a+56LGhXG4gICAgICogQHJldHVybnMg5rOo5YaM5oiQ5Yqf6L+U5Zue6YWN572u5a6e5L6L77yM5aSx6LSl6L+U5ZueIG51bGxcbiAgICAgKi9cbiAgICByZWdpc3Rlcihtb2R1bGVOYW1lOiBzdHJpbmcsIGRlZmF1bHRDb25maWc/OiBSZWNvcmQ8c3RyaW5nLCBhbnk+KTogUHJvbWlzZTxJQmFzZUNvbmZpZ3VyYXRpb24+O1xuXG4gICAgLyoqXG4gICAgICog5rOo5YaM6YWN572u77yI5L2/55So6Ieq5a6a5LmJ6YWN572u5a6e5L6L77yJXG4gICAgICogQHBhcmFtIG1vZHVsZU5hbWUg5qih5Z2X5ZCNXG4gICAgICogQHBhcmFtIGluc3RhbmNlIOiHquWumuS5iemFjee9ruWunuS+i1xuICAgICAqIEByZXR1cm5zIOazqOWGjOaIkOWKn+i/lOWbnumFjee9ruWunuS+i++8jOWksei0pei/lOWbniBudWxsXG4gICAgICovXG4gICAgcmVnaXN0ZXI8VCBleHRlbmRzIElCYXNlQ29uZmlndXJhdGlvbj4obW9kdWxlTmFtZTogc3RyaW5nLCBpbnN0YW5jZTogVCk6IFByb21pc2U8VD47XG5cbiAgICAvKipcbiAgICAgKiDlj43ms6jlhozphY3nva5cbiAgICAgKiBAcGFyYW0gbW9kdWxlTmFtZVxuICAgICAqL1xuICAgIHVucmVnaXN0ZXIobW9kdWxlTmFtZTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbn1cblxuLyoqXG4gKiDphY3nva7ms6jlhozlmajlrp7njrDnsbtcbiAqL1xuZXhwb3J0IGNsYXNzIENvbmZpZ3VyYXRpb25SZWdpc3RyeSBleHRlbmRzIEV2ZW50RW1pdHRlciBpbXBsZW1lbnRzIElDb25maWd1cmF0aW9uUmVnaXN0cnkge1xuICAgIHByaXZhdGUgaW5zdGFuY2VzOiBSZWNvcmQ8c3RyaW5nLCBJQmFzZUNvbmZpZ3VyYXRpb24+ID0ge307XG5cbiAgICAvKipcbiAgICAgKiDojrflj5bmiYDmnInphY3nva7lrp7kvotcbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0SW5zdGFuY2VzKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5pbnN0YW5jZXM7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6YCa6L+H5qih5Z2X5ZCN6I635Y+W6YWN572u5a6e5L6LXG4gICAgICogQHBhcmFtIG1vZHVsZU5hbWVcbiAgICAgKi9cbiAgICBwdWJsaWMgZ2V0SW5zdGFuY2UobW9kdWxlTmFtZTogc3RyaW5nKTogSUJhc2VDb25maWd1cmF0aW9uIHwgdW5kZWZpbmVkIHtcbiAgICAgICAgY29uc3QgaW5zdGFuY2UgPSB0aGlzLmluc3RhbmNlc1ttb2R1bGVOYW1lXTtcbiAgICAgICAgaWYgKCFpbnN0YW5jZSkge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKGBbQ29uZmlndXJhdGlvbl0g6I635Y+W6YWN572u5a6e5L6L6ZSZ6K+v77yMJHttb2R1bGVOYW1lfSDmnKrms6jlhozphY3nva7jgIJgKTtcbiAgICAgICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGluc3RhbmNlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOazqOWGjOmFjee9ru+8iOS9v+eUqOm7mOiupOmFjee9ruWvueixoe+8iVxuICAgICAqIEBwYXJhbSBtb2R1bGVOYW1lIOaooeWdl+WQjVxuICAgICAqIEBwYXJhbSBkZWZhdWx0Q29uZmlnIOm7mOiupOmFjee9ruWvueixoVxuICAgICAqIEByZXR1cm5zIOazqOWGjOaIkOWKn+i/lOWbnumFjee9ruWunuS+i++8jOWksei0peaKpemUmVxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyByZWdpc3Rlcihtb2R1bGVOYW1lOiBzdHJpbmcsIGRlZmF1bHRDb25maWc/OiBSZWNvcmQ8c3RyaW5nLCBhbnk+KTogUHJvbWlzZTxJQmFzZUNvbmZpZ3VyYXRpb24+O1xuICAgIFxuICAgIC8qKlxuICAgICAqIOazqOWGjOmFjee9ru+8iOS9v+eUqOiHquWumuS5iemFjee9ruWunuS+i++8iVxuICAgICAqIEBwYXJhbSBtb2R1bGVOYW1lIOaooeWdl+WQjVxuICAgICAqIEBwYXJhbSBpbnN0YW5jZSDoh6rlrprkuYnphY3nva7lrp7kvotcbiAgICAgKiBAcmV0dXJucyDms6jlhozmiJDlip/ov5Tlm57phY3nva7lrp7kvovvvIzlpLHotKXmiqXplJlcbiAgICAgKi9cbiAgICBwdWJsaWMgYXN5bmMgcmVnaXN0ZXI8VCBleHRlbmRzIElCYXNlQ29uZmlndXJhdGlvbj4obW9kdWxlTmFtZTogc3RyaW5nLCBpbnN0YW5jZTogVCk6IFByb21pc2U8VD47XG4gICAgXG4gICAgcHVibGljIGFzeW5jIHJlZ2lzdGVyPFQgZXh0ZW5kcyBJQmFzZUNvbmZpZ3VyYXRpb24+KG1vZHVsZU5hbWU6IHN0cmluZywgY29uZmlnT3JJbnN0YW5jZT86IFJlY29yZDxzdHJpbmcsIGFueT4gfCBUKTogUHJvbWlzZTxJQmFzZUNvbmZpZ3VyYXRpb24gfCBUPiB7XG4gICAgICAgIGlmICghdXRpbHMuaXNWYWxpZENvbmZpZ0tleShtb2R1bGVOYW1lKSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdbQ29uZmlndXJhdGlvbl0g5rOo5YaM6YWN572u5aSx6LSl77ya5qih5Z2X5ZCN5LiN6IO95Li656m644CCJyk7XG4gICAgICAgIH1cbiAgICAgICAgXG4gICAgICAgIC8vIOajgOafpemFjee9ruaYr+WQpuW3suWtmOWcqFxuICAgICAgICBjb25zdCBleGlzdGluZ0luc3RhbmNlID0gdGhpcy5pbnN0YW5jZXNbbW9kdWxlTmFtZV07XG4gICAgICAgIGNvbnN0IGV4aXN0cyA9IGV4aXN0aW5nSW5zdGFuY2UgIT09IHVuZGVmaW5lZDtcbiAgICAgICAgXG4gICAgICAgIGlmIChleGlzdHMpIHtcbiAgICAgICAgICAgIG5ld0NvbnNvbGUud2FybihgW0NvbmZpZ3VyYXRpb25dIOmFjee9rumhuSBcIiR7bW9kdWxlTmFtZX1cIiDlt7LlrZjlnKjvvIzot7Pov4fms6jlhozjgIJgKTtcbiAgICAgICAgICAgIHJldHVybiBleGlzdGluZ0luc3RhbmNlO1xuICAgICAgICB9XG4gICAgICAgIFxuICAgICAgICBsZXQgaW5zdGFuY2U6IElCYXNlQ29uZmlndXJhdGlvbiB8IFQ7XG4gICAgICAgIFxuICAgICAgICAvLyDliKTmlq3nrKzkuozkuKrlj4LmlbDmmK/phY3nva7lr7nosaHov5jmmK/phY3nva7lrp7kvotcbiAgICAgICAgaWYgKGNvbmZpZ09ySW5zdGFuY2UgJiYgJ21vZHVsZU5hbWUnIGluIGNvbmZpZ09ySW5zdGFuY2UgJiYgdHlwZW9mIGNvbmZpZ09ySW5zdGFuY2UuZ2V0ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgICAvLyDmmK/phY3nva7lrp7kvotcbiAgICAgICAgICAgIGluc3RhbmNlID0gY29uZmlnT3JJbnN0YW5jZSBhcyBUO1xuICAgICAgICAgICAgLy8g6aqM6K+B5a6e5L6L55qE5qih5Z2X5ZCN5piv5ZCm5Yy56YWNXG4gICAgICAgICAgICBpZiAoaW5zdGFuY2UubW9kdWxlTmFtZSAhPT0gbW9kdWxlTmFtZSkge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgW0NvbmZpZ3VyYXRpb25dIOazqOWGjOmFjee9ruWksei0pe+8mumFjee9ruWunuS+i+eahOaooeWdl+WQjSBcIiR7aW5zdGFuY2UubW9kdWxlTmFtZX1cIiDkuI7ms6jlhoznmoTmqKHlnZflkI0gXCIke21vZHVsZU5hbWV9XCIg5LiN5Yy56YWN44CCYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyDmmK/phY3nva7lr7nosaHmiJYgdW5kZWZpbmVkXG4gICAgICAgICAgICBpbnN0YW5jZSA9IG5ldyBCYXNlQ29uZmlndXJhdGlvbihtb2R1bGVOYW1lLCBjb25maWdPckluc3RhbmNlIGFzIFJlY29yZDxzdHJpbmcsIGFueT4pO1xuICAgICAgICB9XG4gICAgICAgIFxuICAgICAgICB0aGlzLmluc3RhbmNlc1ttb2R1bGVOYW1lXSA9IGluc3RhbmNlO1xuICAgICAgICB0aGlzLmVtaXQoTWVzc2FnZVR5cGUuUmVnaXN0cnksIGluc3RhbmNlKTtcbiAgICAgICAgcmV0dXJuIGluc3RhbmNlO1xuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyB1bnJlZ2lzdGVyKG1vZHVsZU5hbWU6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICAgICAgICB0aGlzLmVtaXQoTWVzc2FnZVR5cGUuVW5SZWdpc3RyeSwgdGhpcy5pbnN0YW5jZXNbbW9kdWxlTmFtZV0pO1xuICAgICAgICBkZWxldGUgdGhpcy5pbnN0YW5jZXNbbW9kdWxlTmFtZV07XG4gICAgfVxufVxuXG4vKipcbiAqIOm7mOiupOmFjee9ruazqOWGjOWZqOWunuS+i1xuICovXG5leHBvcnQgY29uc3QgY29uZmlndXJhdGlvblJlZ2lzdHJ5ID0gbmV3IENvbmZpZ3VyYXRpb25SZWdpc3RyeSgpO1xuIl19