"use strict";
/**
 * 命令模块导出
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandRegistry = exports.RunCommand = exports.MakeCommand = exports.CreateCommand = exports.McpServerCommand = exports.BuildCommand = exports.CommandUtils = exports.BaseCommand = void 0;
var base_1 = require("./base");
Object.defineProperty(exports, "BaseCommand", { enumerable: true, get: function () { return base_1.BaseCommand; } });
Object.defineProperty(exports, "CommandUtils", { enumerable: true, get: function () { return base_1.CommandUtils; } });
var build_1 = require("./build");
Object.defineProperty(exports, "BuildCommand", { enumerable: true, get: function () { return build_1.BuildCommand; } });
var mcp_server_1 = require("./mcp-server");
Object.defineProperty(exports, "McpServerCommand", { enumerable: true, get: function () { return mcp_server_1.McpServerCommand; } });
var create_1 = require("./create");
Object.defineProperty(exports, "CreateCommand", { enumerable: true, get: function () { return create_1.CreateCommand; } });
var make_1 = require("./make");
Object.defineProperty(exports, "MakeCommand", { enumerable: true, get: function () { return make_1.MakeCommand; } });
var run_1 = require("./run");
Object.defineProperty(exports, "RunCommand", { enumerable: true, get: function () { return run_1.RunCommand; } });
/**
 * 命令注册器
 */
class CommandRegistry {
    commands = [];
    /**
     * 注册命令
     */
    register(command) {
        this.commands.push(command);
    }
    /**
     * 注册所有命令
     */
    registerAll() {
        this.commands.forEach(command => command.register());
    }
    /**
     * 获取所有命令
     */
    getAllCommands() {
        return [...this.commands];
    }
}
exports.CommandRegistry = CommandRegistry;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29tbWFuZHMvaW5kZXgudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IjtBQUFBOztHQUVHOzs7QUFRSCwrQkFBbUQ7QUFBMUMsbUdBQUEsV0FBVyxPQUFBO0FBQUUsb0dBQUEsWUFBWSxPQUFBO0FBQ2xDLGlDQUF1QztBQUE5QixxR0FBQSxZQUFZLE9BQUE7QUFDckIsMkNBQWdEO0FBQXZDLDhHQUFBLGdCQUFnQixPQUFBO0FBQ3pCLG1DQUF5QztBQUFoQyx1R0FBQSxhQUFhLE9BQUE7QUFDdEIsK0JBQXFDO0FBQTVCLG1HQUFBLFdBQVcsT0FBQTtBQUNwQiw2QkFBbUM7QUFBMUIsaUdBQUEsVUFBVSxPQUFBO0FBT25COztHQUVHO0FBQ0gsTUFBYSxlQUFlO0lBQ2hCLFFBQVEsR0FBbUIsRUFBRSxDQUFDO0lBRXRDOztPQUVHO0lBQ0gsUUFBUSxDQUFDLE9BQXFCO1FBQzFCLElBQUksQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDO0lBQ2hDLENBQUM7SUFFRDs7T0FFRztJQUNILFdBQVc7UUFDUCxJQUFJLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDLE9BQU8sQ0FBQyxRQUFRLEVBQUUsQ0FBQyxDQUFDO0lBQ3pELENBQUM7SUFFRDs7T0FFRztJQUNILGNBQWM7UUFDVixPQUFPLENBQUMsR0FBRyxJQUFJLENBQUMsUUFBUSxDQUFDLENBQUM7SUFDOUIsQ0FBQztDQUNKO0FBdkJELDBDQXVCQyIsInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICog5ZG95Luk5qih5Z2X5a+85Ye6XG4gKi9cblxuaW1wb3J0IHsgQnVpbGRDb21tYW5kIH0gZnJvbSAnLi9idWlsZCc7XG5pbXBvcnQgeyBNY3BTZXJ2ZXJDb21tYW5kIH0gZnJvbSAnLi9tY3Atc2VydmVyJztcbmltcG9ydCB7IENyZWF0ZUNvbW1hbmQgfSBmcm9tICcuL2NyZWF0ZSc7XG5pbXBvcnQgeyBNYWtlQ29tbWFuZCB9IGZyb20gJy4vbWFrZSc7XG5pbXBvcnQgeyBSdW5Db21tYW5kIH0gZnJvbSAnLi9ydW4nO1xuXG5leHBvcnQgeyBCYXNlQ29tbWFuZCwgQ29tbWFuZFV0aWxzIH0gZnJvbSAnLi9iYXNlJztcbmV4cG9ydCB7IEJ1aWxkQ29tbWFuZCB9IGZyb20gJy4vYnVpbGQnO1xuZXhwb3J0IHsgTWNwU2VydmVyQ29tbWFuZCB9IGZyb20gJy4vbWNwLXNlcnZlcic7XG5leHBvcnQgeyBDcmVhdGVDb21tYW5kIH0gZnJvbSAnLi9jcmVhdGUnO1xuZXhwb3J0IHsgTWFrZUNvbW1hbmQgfSBmcm9tICcuL21ha2UnO1xuZXhwb3J0IHsgUnVuQ29tbWFuZCB9IGZyb20gJy4vcnVuJztcblxuLyoqXG4gKiDmiYDmnInlkb3ku6TnsbvnmoTnsbvlnotcbiAqL1xuZXhwb3J0IHR5cGUgQ29tbWFuZENsYXNzID0gQnVpbGRDb21tYW5kIHwgTWNwU2VydmVyQ29tbWFuZCB8IENyZWF0ZUNvbW1hbmQgfCBNYWtlQ29tbWFuZCB8IFJ1bkNvbW1hbmQ7XG5cbi8qKlxuICog5ZG95Luk5rOo5YaM5ZmoXG4gKi9cbmV4cG9ydCBjbGFzcyBDb21tYW5kUmVnaXN0cnkge1xuICAgIHByaXZhdGUgY29tbWFuZHM6IENvbW1hbmRDbGFzc1tdID0gW107XG5cbiAgICAvKipcbiAgICAgKiDms6jlhozlkb3ku6RcbiAgICAgKi9cbiAgICByZWdpc3Rlcihjb21tYW5kOiBDb21tYW5kQ2xhc3MpOiB2b2lkIHtcbiAgICAgICAgdGhpcy5jb21tYW5kcy5wdXNoKGNvbW1hbmQpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOazqOWGjOaJgOacieWRveS7pFxuICAgICAqL1xuICAgIHJlZ2lzdGVyQWxsKCk6IHZvaWQge1xuICAgICAgICB0aGlzLmNvbW1hbmRzLmZvckVhY2goY29tbWFuZCA9PiBjb21tYW5kLnJlZ2lzdGVyKCkpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOiOt+WPluaJgOacieWRveS7pFxuICAgICAqL1xuICAgIGdldEFsbENvbW1hbmRzKCk6IENvbW1hbmRDbGFzc1tdIHtcbiAgICAgICAgcmV0dXJuIFsuLi50aGlzLmNvbW1hbmRzXTtcbiAgICB9XG59XG4iXX0=