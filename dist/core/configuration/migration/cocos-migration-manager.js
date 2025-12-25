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
exports.CocosMigrationManager = void 0;
const cocos_migration_1 = require("./cocos-migration");
const console_1 = require("../../base/console");
/**
 * 深度合并配置对象
 * @param target 目标对象
 * @param source 源对象
 * @returns 合并后的对象
 */
function mergeConfigs(target, source) {
    const result = { ...target };
    if (!source || typeof source !== 'object') {
        return result;
    }
    for (const [key, value] of Object.entries(source)) {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            // 递归合并对象
            result[key] = mergeConfigs(result[key] || {}, value);
        }
        else {
            // 直接赋值
            result[key] = value;
        }
    }
    return result;
}
/**
 * CocosCreator 3.x 配置迁移管理器
 */
class CocosMigrationManager {
    static _targets = new Map();
    static _initialized = false;
    /**
     * 迁移器列表
     */
    static get migrationTargets() {
        return this._targets;
    }
    /**
     * 注册所有迁移器
     */
    static async registerMigration() {
        if (this._initialized) {
            return;
        }
        const { getMigrationList } = await Promise.resolve().then(() => __importStar(require('./register-migration')));
        const migrationList = getMigrationList();
        // 清空现有迁移器
        this.clear();
        // 注册所有迁移器
        this.register(migrationList);
        this._initialized = true;
        console_1.newConsole.log(`[Migration] 已注册 ${migrationList.length} 个迁移器`);
    }
    /**
     * 注册迁移器
     * @param migrationTarget 迁移器实例
     */
    static register(migrationTarget) {
        migrationTarget = !Array.isArray(migrationTarget) ? [migrationTarget] : migrationTarget;
        for (const target of migrationTarget) {
            const scope = target.targetScope || 'project';
            const items = this._targets.get(scope) || [];
            items.push(target);
            this._targets.set(scope, items);
            console_1.newConsole.debug(`[Migration] 已注册迁移插件: ${target.pluginName}`);
        }
    }
    /**
     * 执行迁移
     * @param projectPath 项目路径
     * @returns 迁移后的新配置
     */
    static async migrate(projectPath) {
        await this.registerMigration();
        if (this._targets.size === 0) {
            throw new Error('[Migration] 没有注册任何迁移器');
        }
        const result = CocosMigrationManager.createConfigList();
        console_1.newConsole.log(`[Migration] 开始执行迁移`);
        let success = true;
        // 执行所有注册的迁移
        for (const items of this._targets.values()) {
            for (const target of items) {
                try {
                    const targetScope = target.targetScope || 'project';
                    const migratedConfig = await cocos_migration_1.CocosMigration.migrate(projectPath, target);
                    result[targetScope] = mergeConfigs(result[targetScope], migratedConfig);
                    console_1.newConsole.debug(`[Migration] 迁移完成: ${target.pluginName}`);
                }
                catch (error) {
                    success = false;
                    console.error(error);
                    console_1.newConsole.error(`[Migration] 迁移失败: ${target.pluginName}`);
                }
            }
        }
        if (!success) {
            throw new Error('[Migration] 迁移失败, 详情请查看日志');
        }
        console_1.newConsole.log('[Migration] 所有迁移执行成功');
        return result;
    }
    /**
     * 清空所有迁移器
     */
    static clear() {
        this._targets.clear();
        console_1.newConsole.debug('[Migration] 已清空所有迁移器');
    }
    /**
     * 生成新的配置
     * @private
     */
    static createConfigList() {
        return {
            project: {},
        };
    }
}
exports.CocosMigrationManager = CocosMigrationManager;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29jb3MtbWlncmF0aW9uLW1hbmFnZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9jb25maWd1cmF0aW9uL21pZ3JhdGlvbi9jb2Nvcy1taWdyYXRpb24tbWFuYWdlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFDQSx1REFBbUQ7QUFDbkQsZ0RBQWdEO0FBRWhEOzs7OztHQUtHO0FBQ0gsU0FBUyxZQUFZLENBQUMsTUFBVyxFQUFFLE1BQVc7SUFDMUMsTUFBTSxNQUFNLEdBQUcsRUFBRSxHQUFHLE1BQU0sRUFBRSxDQUFDO0lBRTdCLElBQUksQ0FBQyxNQUFNLElBQUksT0FBTyxNQUFNLEtBQUssUUFBUSxFQUFFLENBQUM7UUFDeEMsT0FBTyxNQUFNLENBQUM7SUFDbEIsQ0FBQztJQUVELEtBQUssTUFBTSxDQUFDLEdBQUcsRUFBRSxLQUFLLENBQUMsSUFBSSxNQUFNLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUM7UUFDaEQsSUFBSSxLQUFLLElBQUksT0FBTyxLQUFLLEtBQUssUUFBUSxJQUFJLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDO1lBQzlELFNBQVM7WUFDVCxNQUFNLENBQUMsR0FBRyxDQUFDLEdBQUcsWUFBWSxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFLEVBQUUsS0FBSyxDQUFDLENBQUM7UUFDekQsQ0FBQzthQUFNLENBQUM7WUFDSixPQUFPO1lBQ1AsTUFBTSxDQUFDLEdBQUcsQ0FBQyxHQUFHLEtBQUssQ0FBQztRQUN4QixDQUFDO0lBQ0wsQ0FBQztJQUVELE9BQU8sTUFBTSxDQUFDO0FBQ2xCLENBQUM7QUFFRDs7R0FFRztBQUNILE1BQWEscUJBQXFCO0lBQ3RCLE1BQU0sQ0FBQyxRQUFRLEdBQWlELElBQUksR0FBRyxFQUFFLENBQUM7SUFDMUUsTUFBTSxDQUFDLFlBQVksR0FBWSxLQUFLLENBQUM7SUFFN0M7O09BRUc7SUFDSSxNQUFNLEtBQUssZ0JBQWdCO1FBQzlCLE9BQU8sSUFBSSxDQUFDLFFBQVEsQ0FBQztJQUN6QixDQUFDO0lBRUQ7O09BRUc7SUFDSyxNQUFNLENBQUMsS0FBSyxDQUFDLGlCQUFpQjtRQUNsQyxJQUFJLElBQUksQ0FBQyxZQUFZLEVBQUUsQ0FBQztZQUNwQixPQUFPO1FBQ1gsQ0FBQztRQUVELE1BQU0sRUFBRSxnQkFBZ0IsRUFBRSxHQUFHLHdEQUFhLHNCQUFzQixHQUFDLENBQUM7UUFDbEUsTUFBTSxhQUFhLEdBQUcsZ0JBQWdCLEVBQUUsQ0FBQztRQUV6QyxVQUFVO1FBQ1YsSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDO1FBRWIsVUFBVTtRQUNWLElBQUksQ0FBQyxRQUFRLENBQUMsYUFBYSxDQUFDLENBQUM7UUFFN0IsSUFBSSxDQUFDLFlBQVksR0FBRyxJQUFJLENBQUM7UUFDekIsb0JBQVUsQ0FBQyxHQUFHLENBQUMsbUJBQW1CLGFBQWEsQ0FBQyxNQUFNLE9BQU8sQ0FBQyxDQUFDO0lBQ25FLENBQUM7SUFFRDs7O09BR0c7SUFDSSxNQUFNLENBQUMsUUFBUSxDQUFDLGVBQXNEO1FBQ3pFLGVBQWUsR0FBRyxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsZUFBZSxDQUFDLENBQUMsQ0FBQyxDQUFDLGVBQWUsQ0FBQztRQUN4RixLQUFLLE1BQU0sTUFBTSxJQUFJLGVBQWUsRUFBRSxDQUFDO1lBQ25DLE1BQU0sS0FBSyxHQUFHLE1BQU0sQ0FBQyxXQUFXLElBQUksU0FBUyxDQUFDO1lBQzlDLE1BQU0sS0FBSyxHQUFHLElBQUksQ0FBQyxRQUFRLENBQUMsR0FBRyxDQUFDLEtBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUM3QyxLQUFLLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1lBQ25CLElBQUksQ0FBQyxRQUFRLENBQUMsR0FBRyxDQUFDLEtBQUssRUFBRSxLQUFLLENBQUMsQ0FBQztZQUNoQyxvQkFBVSxDQUFDLEtBQUssQ0FBQyx3QkFBd0IsTUFBTSxDQUFDLFVBQVUsRUFBRSxDQUFDLENBQUM7UUFDbEUsQ0FBQztJQUNMLENBQUM7SUFFRDs7OztPQUlHO0lBQ0ksTUFBTSxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQUMsV0FBbUI7UUFDM0MsTUFBTSxJQUFJLENBQUMsaUJBQWlCLEVBQUUsQ0FBQztRQUMvQixJQUFJLElBQUksQ0FBQyxRQUFRLENBQUMsSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO1lBQzNCLE1BQU0sSUFBSSxLQUFLLENBQUMsdUJBQXVCLENBQUMsQ0FBQztRQUM3QyxDQUFDO1FBQ0QsTUFBTSxNQUFNLEdBQXFELHFCQUFxQixDQUFDLGdCQUFnQixFQUFFLENBQUM7UUFFMUcsb0JBQVUsQ0FBQyxHQUFHLENBQUMsb0JBQW9CLENBQUMsQ0FBQztRQUNyQyxJQUFJLE9BQU8sR0FBRyxJQUFJLENBQUM7UUFDbkIsWUFBWTtRQUNaLEtBQUssTUFBTSxLQUFLLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLEVBQUUsRUFBRSxDQUFDO1lBQ3pDLEtBQUssTUFBTSxNQUFNLElBQUksS0FBSyxFQUFFLENBQUM7Z0JBQ3pCLElBQUksQ0FBQztvQkFDRCxNQUFNLFdBQVcsR0FBRyxNQUFNLENBQUMsV0FBVyxJQUFJLFNBQVMsQ0FBQztvQkFDcEQsTUFBTSxjQUFjLEdBQUcsTUFBTSxnQ0FBYyxDQUFDLE9BQU8sQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLENBQUM7b0JBQ3pFLE1BQU0sQ0FBQyxXQUFXLENBQUMsR0FBRyxZQUFZLENBQUMsTUFBTSxDQUFDLFdBQVcsQ0FBQyxFQUFFLGNBQWMsQ0FBQyxDQUFDO29CQUN4RSxvQkFBVSxDQUFDLEtBQUssQ0FBQyxxQkFBcUIsTUFBTSxDQUFDLFVBQVUsRUFBRSxDQUFDLENBQUM7Z0JBQy9ELENBQUM7Z0JBQUMsT0FBTyxLQUFLLEVBQUUsQ0FBQztvQkFDYixPQUFPLEdBQUcsS0FBSyxDQUFDO29CQUNoQixPQUFPLENBQUMsS0FBSyxDQUFDLEtBQUssQ0FBQyxDQUFDO29CQUNyQixvQkFBVSxDQUFDLEtBQUssQ0FBQyxxQkFBcUIsTUFBTSxDQUFDLFVBQVUsRUFBRSxDQUFDLENBQUM7Z0JBQy9ELENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztRQUNELElBQUksQ0FBQyxPQUFPLEVBQUUsQ0FBQztZQUNYLE1BQU0sSUFBSSxLQUFLLENBQUMsMkJBQTJCLENBQUMsQ0FBQztRQUNqRCxDQUFDO1FBRUQsb0JBQVUsQ0FBQyxHQUFHLENBQUMsc0JBQXNCLENBQUMsQ0FBQztRQUN2QyxPQUFPLE1BQU0sQ0FBQztJQUNsQixDQUFDO0lBRUQ7O09BRUc7SUFDSSxNQUFNLENBQUMsS0FBSztRQUNmLElBQUksQ0FBQyxRQUFRLENBQUMsS0FBSyxFQUFFLENBQUM7UUFDdEIsb0JBQVUsQ0FBQyxLQUFLLENBQUMsc0JBQXNCLENBQUMsQ0FBQztJQUM3QyxDQUFDO0lBRUQ7OztPQUdHO0lBQ0ssTUFBTSxDQUFDLGdCQUFnQjtRQUMzQixPQUFPO1lBQ0gsT0FBTyxFQUFFLEVBQUU7U0FDZCxDQUFDO0lBQ04sQ0FBQzs7QUFwR0wsc0RBcUdDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQ29jb3NDTElDb25maWdTY29wZSwgSU1pZ3JhdGlvblRhcmdldCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQ29jb3NNaWdyYXRpb24gfSBmcm9tICcuL2NvY29zLW1pZ3JhdGlvbic7XG5pbXBvcnQgeyBuZXdDb25zb2xlIH0gZnJvbSAnLi4vLi4vYmFzZS9jb25zb2xlJztcblxuLyoqXG4gKiDmt7HluqblkIjlubbphY3nva7lr7nosaFcbiAqIEBwYXJhbSB0YXJnZXQg55uu5qCH5a+56LGhXG4gKiBAcGFyYW0gc291cmNlIOa6kOWvueixoVxuICogQHJldHVybnMg5ZCI5bm25ZCO55qE5a+56LGhXG4gKi9cbmZ1bmN0aW9uIG1lcmdlQ29uZmlncyh0YXJnZXQ6IGFueSwgc291cmNlOiBhbnkpOiBhbnkge1xuICAgIGNvbnN0IHJlc3VsdCA9IHsgLi4udGFyZ2V0IH07XG5cbiAgICBpZiAoIXNvdXJjZSB8fCB0eXBlb2Ygc291cmNlICE9PSAnb2JqZWN0Jykge1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2tleSwgdmFsdWVdIG9mIE9iamVjdC5lbnRyaWVzKHNvdXJjZSkpIHtcbiAgICAgICAgaWYgKHZhbHVlICYmIHR5cGVvZiB2YWx1ZSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkodmFsdWUpKSB7XG4gICAgICAgICAgICAvLyDpgJLlvZLlkIjlubblr7nosaFcbiAgICAgICAgICAgIHJlc3VsdFtrZXldID0gbWVyZ2VDb25maWdzKHJlc3VsdFtrZXldIHx8IHt9LCB2YWx1ZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyDnm7TmjqXotYvlgLxcbiAgICAgICAgICAgIHJlc3VsdFtrZXldID0gdmFsdWU7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gcmVzdWx0O1xufVxuXG4vKipcbiAqIENvY29zQ3JlYXRvciAzLngg6YWN572u6L+B56e7566h55CG5ZmoXG4gKi9cbmV4cG9ydCBjbGFzcyBDb2Nvc01pZ3JhdGlvbk1hbmFnZXIge1xuICAgIHByaXZhdGUgc3RhdGljIF90YXJnZXRzOiBNYXA8Q29jb3NDTElDb25maWdTY29wZSwgSU1pZ3JhdGlvblRhcmdldFtdPiA9IG5ldyBNYXAoKTtcbiAgICBwcml2YXRlIHN0YXRpYyBfaW5pdGlhbGl6ZWQ6IGJvb2xlYW4gPSBmYWxzZTtcblxuICAgIC8qKlxuICAgICAqIOi/geenu+WZqOWIl+ihqFxuICAgICAqL1xuICAgIHB1YmxpYyBzdGF0aWMgZ2V0IG1pZ3JhdGlvblRhcmdldHMoKTogTWFwPENvY29zQ0xJQ29uZmlnU2NvcGUsIElNaWdyYXRpb25UYXJnZXRbXT4ge1xuICAgICAgICByZXR1cm4gdGhpcy5fdGFyZ2V0cztcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDms6jlhozmiYDmnInov4Hnp7vlmahcbiAgICAgKi9cbiAgICBwcml2YXRlIHN0YXRpYyBhc3luYyByZWdpc3Rlck1pZ3JhdGlvbigpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAgICAgaWYgKHRoaXMuX2luaXRpYWxpemVkKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB7IGdldE1pZ3JhdGlvbkxpc3QgfSA9IGF3YWl0IGltcG9ydCgnLi9yZWdpc3Rlci1taWdyYXRpb24nKTtcbiAgICAgICAgY29uc3QgbWlncmF0aW9uTGlzdCA9IGdldE1pZ3JhdGlvbkxpc3QoKTtcblxuICAgICAgICAvLyDmuIXnqbrnjrDmnInov4Hnp7vlmahcbiAgICAgICAgdGhpcy5jbGVhcigpO1xuXG4gICAgICAgIC8vIOazqOWGjOaJgOaciei/geenu+WZqFxuICAgICAgICB0aGlzLnJlZ2lzdGVyKG1pZ3JhdGlvbkxpc3QpO1xuXG4gICAgICAgIHRoaXMuX2luaXRpYWxpemVkID0gdHJ1ZTtcbiAgICAgICAgbmV3Q29uc29sZS5sb2coYFtNaWdyYXRpb25dIOW3suazqOWGjCAke21pZ3JhdGlvbkxpc3QubGVuZ3RofSDkuKrov4Hnp7vlmahgKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDms6jlhozov4Hnp7vlmahcbiAgICAgKiBAcGFyYW0gbWlncmF0aW9uVGFyZ2V0IOi/geenu+WZqOWunuS+i1xuICAgICAqL1xuICAgIHB1YmxpYyBzdGF0aWMgcmVnaXN0ZXIobWlncmF0aW9uVGFyZ2V0OiBJTWlncmF0aW9uVGFyZ2V0IHwgSU1pZ3JhdGlvblRhcmdldFtdKTogdm9pZCB7XG4gICAgICAgIG1pZ3JhdGlvblRhcmdldCA9ICFBcnJheS5pc0FycmF5KG1pZ3JhdGlvblRhcmdldCkgPyBbbWlncmF0aW9uVGFyZ2V0XSA6IG1pZ3JhdGlvblRhcmdldDtcbiAgICAgICAgZm9yIChjb25zdCB0YXJnZXQgb2YgbWlncmF0aW9uVGFyZ2V0KSB7XG4gICAgICAgICAgICBjb25zdCBzY29wZSA9IHRhcmdldC50YXJnZXRTY29wZSB8fCAncHJvamVjdCc7XG4gICAgICAgICAgICBjb25zdCBpdGVtcyA9IHRoaXMuX3RhcmdldHMuZ2V0KHNjb3BlKSB8fCBbXTtcbiAgICAgICAgICAgIGl0ZW1zLnB1c2godGFyZ2V0KTtcbiAgICAgICAgICAgIHRoaXMuX3RhcmdldHMuc2V0KHNjb3BlLCBpdGVtcyk7XG4gICAgICAgICAgICBuZXdDb25zb2xlLmRlYnVnKGBbTWlncmF0aW9uXSDlt7Lms6jlhozov4Hnp7vmj5Lku7Y6ICR7dGFyZ2V0LnBsdWdpbk5hbWV9YCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmiafooYzov4Hnp7tcbiAgICAgKiBAcGFyYW0gcHJvamVjdFBhdGgg6aG555uu6Lev5b6EXG4gICAgICogQHJldHVybnMg6L+B56e75ZCO55qE5paw6YWN572uXG4gICAgICovXG4gICAgcHVibGljIHN0YXRpYyBhc3luYyBtaWdyYXRlKHByb2plY3RQYXRoOiBzdHJpbmcpOiBQcm9taXNlPFJlY29yZDxDb2Nvc0NMSUNvbmZpZ1Njb3BlLCBSZWNvcmQ8c3RyaW5nLCBhbnk+Pj4ge1xuICAgICAgICBhd2FpdCB0aGlzLnJlZ2lzdGVyTWlncmF0aW9uKCk7XG4gICAgICAgIGlmICh0aGlzLl90YXJnZXRzLnNpemUgPT09IDApIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignW01pZ3JhdGlvbl0g5rKh5pyJ5rOo5YaM5Lu75L2V6L+B56e75ZmoJyk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcmVzdWx0OiBSZWNvcmQ8Q29jb3NDTElDb25maWdTY29wZSwgUmVjb3JkPHN0cmluZywgYW55Pj4gPSBDb2Nvc01pZ3JhdGlvbk1hbmFnZXIuY3JlYXRlQ29uZmlnTGlzdCgpO1xuXG4gICAgICAgIG5ld0NvbnNvbGUubG9nKGBbTWlncmF0aW9uXSDlvIDlp4vmiafooYzov4Hnp7tgKTtcbiAgICAgICAgbGV0IHN1Y2Nlc3MgPSB0cnVlO1xuICAgICAgICAvLyDmiafooYzmiYDmnInms6jlhoznmoTov4Hnp7tcbiAgICAgICAgZm9yIChjb25zdCBpdGVtcyBvZiB0aGlzLl90YXJnZXRzLnZhbHVlcygpKSB7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IHRhcmdldCBvZiBpdGVtcykge1xuICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldFNjb3BlID0gdGFyZ2V0LnRhcmdldFNjb3BlIHx8ICdwcm9qZWN0JztcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbWlncmF0ZWRDb25maWcgPSBhd2FpdCBDb2Nvc01pZ3JhdGlvbi5taWdyYXRlKHByb2plY3RQYXRoLCB0YXJnZXQpO1xuICAgICAgICAgICAgICAgICAgICByZXN1bHRbdGFyZ2V0U2NvcGVdID0gbWVyZ2VDb25maWdzKHJlc3VsdFt0YXJnZXRTY29wZV0sIG1pZ3JhdGVkQ29uZmlnKTtcbiAgICAgICAgICAgICAgICAgICAgbmV3Q29uc29sZS5kZWJ1ZyhgW01pZ3JhdGlvbl0g6L+B56e75a6M5oiQOiAke3RhcmdldC5wbHVnaW5OYW1lfWApO1xuICAgICAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgICAgIHN1Y2Nlc3MgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICAgICAgICAgIG5ld0NvbnNvbGUuZXJyb3IoYFtNaWdyYXRpb25dIOi/geenu+Wksei0pTogJHt0YXJnZXQucGx1Z2luTmFtZX1gKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFzdWNjZXNzKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ1tNaWdyYXRpb25dIOi/geenu+Wksei0pSwg6K+m5oOF6K+35p+l55yL5pel5b+XJyk7XG4gICAgICAgIH1cblxuICAgICAgICBuZXdDb25zb2xlLmxvZygnW01pZ3JhdGlvbl0g5omA5pyJ6L+B56e75omn6KGM5oiQ5YqfJyk7XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5riF56m65omA5pyJ6L+B56e75ZmoXG4gICAgICovXG4gICAgcHVibGljIHN0YXRpYyBjbGVhcigpOiB2b2lkIHtcbiAgICAgICAgdGhpcy5fdGFyZ2V0cy5jbGVhcigpO1xuICAgICAgICBuZXdDb25zb2xlLmRlYnVnKCdbTWlncmF0aW9uXSDlt7LmuIXnqbrmiYDmnInov4Hnp7vlmagnKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDnlJ/miJDmlrDnmoTphY3nva5cbiAgICAgKiBAcHJpdmF0ZVxuICAgICAqL1xuICAgIHByaXZhdGUgc3RhdGljIGNyZWF0ZUNvbmZpZ0xpc3QoKTogUmVjb3JkPENvY29zQ0xJQ29uZmlnU2NvcGUsIFJlY29yZDxzdHJpbmcsIGFueT4+IHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHByb2plY3Q6IHt9LFxuICAgICAgICB9O1xuICAgIH1cbn1cbiJdfQ==