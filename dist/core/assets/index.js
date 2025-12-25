"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.assetDBManager = exports.assetManager = void 0;
exports.startupAssetDB = startupAssetDB;
/**
 * 资源导入、构建的对外调度，后续可能移除
 */
const console_1 = require("../base/console");
const asset_db_1 = __importDefault(require("./manager/asset-db"));
const asset_1 = __importDefault(require("./manager/asset"));
const asset_config_1 = __importDefault(require("./asset-config"));
/**
 * 启动资源数据库，依赖于 project, engine 的初始化
 */
async function startupAssetDB() {
    try {
        // @ts-ignore HACK 目前引擎有在一些资源序列化会调用的接口里使用这个变量，没有合理的传参之前需要临时设置兼容
        globalThis.Build = true;
        await asset_config_1.default.init();
        console_1.newConsole.trackMemoryStart('assets:worker-init');
        await asset_1.default.init();
        await asset_db_1.default.init();
        console_1.newConsole.trackMemoryEnd('asset-db:worker-init');
        await asset_db_1.default.start();
    }
    catch (error) {
        console_1.newConsole.error('Init asset worker failed!');
        console_1.newConsole.error(error);
        throw error;
    }
}
var asset_2 = require("./manager/asset");
Object.defineProperty(exports, "assetManager", { enumerable: true, get: function () { return __importDefault(asset_2).default; } });
var asset_db_2 = require("./manager/asset-db");
Object.defineProperty(exports, "assetDBManager", { enumerable: true, get: function () { return __importDefault(asset_db_2).default; } });
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvaW5kZXgudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBV0Esd0NBZUM7QUExQkQ7O0dBRUc7QUFDSCw2Q0FBNkM7QUFDN0Msa0VBQWdEO0FBQ2hELDREQUEyQztBQUMzQyxrRUFBeUM7QUFFekM7O0dBRUc7QUFDSSxLQUFLLFVBQVUsY0FBYztJQUNoQyxJQUFJLENBQUM7UUFDRCwrREFBK0Q7UUFDL0QsVUFBVSxDQUFDLEtBQUssR0FBRyxJQUFJLENBQUM7UUFDeEIsTUFBTSxzQkFBVyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQ3pCLG9CQUFVLENBQUMsZ0JBQWdCLENBQUMsb0JBQW9CLENBQUMsQ0FBQztRQUNsRCxNQUFNLGVBQVksQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUMxQixNQUFNLGtCQUFjLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDNUIsb0JBQVUsQ0FBQyxjQUFjLENBQUMsc0JBQXNCLENBQUMsQ0FBQztRQUNsRCxNQUFNLGtCQUFjLENBQUMsS0FBSyxFQUFFLENBQUM7SUFDakMsQ0FBQztJQUFDLE9BQU8sS0FBVSxFQUFFLENBQUM7UUFDbEIsb0JBQVUsQ0FBQyxLQUFLLENBQUMsMkJBQTJCLENBQUMsQ0FBQztRQUM5QyxvQkFBVSxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUN4QixNQUFNLEtBQUssQ0FBQztJQUNoQixDQUFDO0FBQ0wsQ0FBQztBQUVELHlDQUEwRDtBQUFqRCxzSEFBQSxPQUFPLE9BQWdCO0FBQ2hDLCtDQUErRDtBQUF0RCwySEFBQSxPQUFPLE9BQWtCIiwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiDotYTmupDlr7zlhaXjgIHmnoTlu7rnmoTlr7nlpJbosIPluqbvvIzlkI7nu63lj6/og73np7vpmaRcbiAqL1xuaW1wb3J0IHsgbmV3Q29uc29sZSB9IGZyb20gJy4uL2Jhc2UvY29uc29sZSc7XG5pbXBvcnQgYXNzZXREQk1hbmFnZXIgZnJvbSAnLi9tYW5hZ2VyL2Fzc2V0LWRiJztcbmltcG9ydCBhc3NldE1hbmFnZXIgZnJvbSAnLi9tYW5hZ2VyL2Fzc2V0JztcbmltcG9ydCBhc3NldENvbmZpZyBmcm9tICcuL2Fzc2V0LWNvbmZpZyc7XG5cbi8qKlxuICog5ZCv5Yqo6LWE5rqQ5pWw5o2u5bqT77yM5L6d6LWW5LqOIHByb2plY3QsIGVuZ2luZSDnmoTliJ3lp4vljJZcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHN0YXJ0dXBBc3NldERCKCkge1xuICAgIHRyeSB7XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgSEFDSyDnm67liY3lvJXmk47mnInlnKjkuIDkupvotYTmupDluo/liJfljJbkvJrosIPnlKjnmoTmjqXlj6Pph4zkvb/nlKjov5nkuKrlj5jph4/vvIzmsqHmnInlkIjnkIbnmoTkvKDlj4LkuYvliY3pnIDopoHkuLTml7borr7nva7lhbzlrrlcbiAgICAgICAgZ2xvYmFsVGhpcy5CdWlsZCA9IHRydWU7XG4gICAgICAgIGF3YWl0IGFzc2V0Q29uZmlnLmluaXQoKTtcbiAgICAgICAgbmV3Q29uc29sZS50cmFja01lbW9yeVN0YXJ0KCdhc3NldHM6d29ya2VyLWluaXQnKTtcbiAgICAgICAgYXdhaXQgYXNzZXRNYW5hZ2VyLmluaXQoKTtcbiAgICAgICAgYXdhaXQgYXNzZXREQk1hbmFnZXIuaW5pdCgpO1xuICAgICAgICBuZXdDb25zb2xlLnRyYWNrTWVtb3J5RW5kKCdhc3NldC1kYjp3b3JrZXItaW5pdCcpO1xuICAgICAgICBhd2FpdCBhc3NldERCTWFuYWdlci5zdGFydCgpO1xuICAgIH0gY2F0Y2ggKGVycm9yOiBhbnkpIHtcbiAgICAgICAgbmV3Q29uc29sZS5lcnJvcignSW5pdCBhc3NldCB3b3JrZXIgZmFpbGVkIScpO1xuICAgICAgICBuZXdDb25zb2xlLmVycm9yKGVycm9yKTtcbiAgICAgICAgdGhyb3cgZXJyb3I7XG4gICAgfVxufVxuXG5leHBvcnQgeyBkZWZhdWx0IGFzIGFzc2V0TWFuYWdlciB9IGZyb20gJy4vbWFuYWdlci9hc3NldCc7XG5leHBvcnQgeyBkZWZhdWx0IGFzIGFzc2V0REJNYW5hZ2VyIH0gZnJvbSAnLi9tYW5hZ2VyL2Fzc2V0LWRiJztcbiJdfQ==