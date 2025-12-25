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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScriptService = void 0;
const cc_1 = __importDefault(require("cc"));
const executor_1 = require("@cocos/lib-programming/dist/executor");
const loader_1 = require("@cocos/creator-programming-quick-pack/lib/loader");
const rpc_1 = require("../rpc");
const core_1 = require("./core");
const utils_1 = __importDefault(require("../../../base/utils"));
/**
 * 异步迭代。有以下特点：
 * 1. 每次调用 `nextIteration()` 会执行一次传入的**迭代函数**；迭代函数允许是异步的，在构造函数中确定之后不能更改；
 * 2. 同时**最多仅会有一例**迭代在执行；
 * 3. **迭代是可合并的**，也就是说，在前面的迭代没完成之前，后面的所有迭代都会被合并成一个。
 */
class AsyncIterationConcurrency1 {
    _iterate;
    _executionPromise = null;
    _pendingPromise = null;
    constructor(iterate) {
        this._iterate = iterate;
    }
    nextIteration() {
        if (!this._executionPromise) {
            // 如果未在执行，那就去执行
            // assert(!this._pendingPromise)
            return this._executionPromise = Promise.resolve(this._iterate()).finally(() => {
                this._executionPromise = null;
            });
        }
        else if (!this._pendingPromise) {
            // 如果没有等待队列，创建等待 promise，在 执行 promise 完成后执行
            return this._pendingPromise = this._executionPromise.finally(() => {
                this._pendingPromise = null;
                // 等待 promise 将等待执行 promise，并在完成后重新入队
                return this.nextIteration();
            });
        }
        else {
            // 如果已经有等待队列，那就等待现有的队列
            return this._pendingPromise;
        }
    }
}
/**
 * 导入时异常的消息的标签。
 */
const importExceptionLogTag = '::SceneExecutorImportExceptionHandler::';
const importExceptionLogRegex = new RegExp(importExceptionLogTag);
class GlobalEnv {
    async record(fn) {
        this.clear();
        this._queue.push(async () => {
            const beforeKeys = Object.keys(globalThis);
            await fn();
            const afterKeys = Object.keys(globalThis);
            for (const afterKey of afterKeys) {
                if (!beforeKeys.includes(afterKey)) {
                    this._incrementalKeys.add(afterKey);
                }
            }
            console.debug(`Incremental keys: ${Array.from(this._incrementalKeys)}`);
        });
        await this.processQueue(); // 处理队列
    }
    clear() {
        this._queue.push(async () => {
            for (const incrementalKey of this._incrementalKeys) {
                delete globalThis[incrementalKey];
            }
            this._incrementalKeys.clear();
        });
    }
    async processQueue() {
        while (this._queue.length > 0) {
            const next = this._queue.shift();
            if (next)
                await next(); // 执行队列中的下一个任务
        }
    }
    _incrementalKeys = new Set();
    _queue = [];
}
const globalEnv = new GlobalEnv();
let ScriptService = class ScriptService extends core_1.BaseService {
    _executor;
    _suspendPromise = null;
    _syncPluginScripts;
    _reloadScripts;
    /**
     * 非引擎定义的组件
     * @private
     */
    customComponents = new Set();
    constructor() {
        super();
        this._reloadScripts = new AsyncIterationConcurrency1(() => this._execute());
        this._syncPluginScripts = new AsyncIterationConcurrency1(() => this._syncPluginScriptList());
    }
    /**
     * 挂起脚本管理器直到 `condition` 结束，才会进行下一次执行。
     * @param condition
     */
    suspend(condition) {
        this._suspendPromise = condition;
    }
    async init() {
        EditorExtends.on('class-registered', (classConstructor, metadata, className) => {
            console.log('classRegistered', className);
            console.log('class-registered ' + cc_1.default.js.isChildClassOf(classConstructor, cc_1.default.Component));
            if (metadata && // Only project scripts
                cc_1.default.js.isChildClassOf(classConstructor, cc_1.default.Component) // Only components
            ) {
                this.customComponents.add(classConstructor);
                EditorExtends.Component.addMenu(classConstructor, 'i18n:menu.custom_script/' + className, -1);
            }
        });
        const serializedPackLoaderContext = await rpc_1.Rpc.getInstance().request('programming', 'getPackerDriverLoaderContext', ['editor']);
        if (!serializedPackLoaderContext) {
            throw new Error('packer-driver/get-loader-context is not defined');
        }
        const quickPackLoaderContext = loader_1.QuickPackLoaderContext.deserialize(serializedPackLoaderContext);
        const { loadDynamic } = await Promise.resolve().then(() => __importStar(require('cc/preload')));
        const cceModuleMap = await rpc_1.Rpc.getInstance().request('programming', 'queryCCEModuleMap');
        this._executor = await executor_1.Executor.create({
            // @ts-ignore
            importEngineMod: async (id) => {
                return await loadDynamic(id);
            },
            quickPackLoaderContext,
            beforeUnregisterClass: (classConstructor) => {
                // 清除 menu 里面的缓存
                this.customComponents.delete(classConstructor);
                EditorExtends.Component.removeMenu(classConstructor);
            },
            logger: {
                loadException: (moduleId, error, hasBeenThrown) => {
                    // console.error(`An exception is thrown during load of module "${moduleId}" (or its recursive dependencies). `, error);
                },
                possibleCircularReference: (imported, moduleRequest, importMeta, extras) => {
                    const moduleUrlToAssetLink = (url) => {
                        const prefix = 'project:///';
                        return url.startsWith(prefix) ? `{asset(db://${url.slice(prefix.length).replace('.js', '.ts')})}` : url;
                    };
                    console.warn(`在 ${moduleUrlToAssetLink(importMeta.url)} 中检测到可能的循环引用：从 ${moduleRequest} 导入 ${imported} 时。`, extras?.error?.stack);
                },
            },
            importExceptionHandler: (...args) => this._handleImportException(...args),
            cceModuleMap,
        });
        // eslint-disable-next-line no-undef
        globalThis.self = window;
        this._executor.addPolyfillFile(require.resolve('@cocos/build-polyfills/prebuilt/editor/bundle'));
        // 同步插件脚本列表
        await this._syncPluginScripts.nextIteration();
        // 重载项目与插件脚本
        await this._reloadScripts.nextIteration();
    }
    async investigatePackerDriver() {
        void this._executeAsync();
    }
    /**
     * 传入一个 uuid 返回这个 uuid 对应的脚本组件名字
     * @param uuid
     */
    async queryScriptName(uuid) {
        const compressUuid = utils_1.default.UUID.compressUUID(uuid, false);
        const list = this._executor.queryClassesInModule(compressUuid);
        if (!list) {
            return null;
        }
        const classConstructor = list.find((classConstructor) => cc_1.default.js.isChildClassOf(classConstructor, cc_1.default.Component));
        return classConstructor ? cc_1.default.js.getClassName(classConstructor) : null;
    }
    /**
     * 传入一个 uuid 返回这个 uuid 对应的脚本的 cid
     * @param uuid
     */
    async queryScriptCid(uuid) {
        const compressUuid = utils_1.default.UUID.compressUUID(uuid, false);
        const list = this._executor.queryClassesInModule(compressUuid);
        if (!list) {
            return null;
        }
        const classConstructor = list.find((classConstructor) => cc_1.default.js.isChildClassOf(classConstructor, cc_1.default.Component));
        return classConstructor ? cc_1.default.js.getClassId(classConstructor) : null;
    }
    /**
     * 是否是自定义脚本（不是引擎定义的组件）
     * @param classConstructor
     */
    async isCustomComponent(classConstructor) {
        return this.customComponents.has(classConstructor);
    }
    async _loadScripts() { }
    /**
     * 加载脚本时触发
     */
    async loadScript() {
        this._syncPluginScriptListAsync();
    }
    /**
     * 删除脚本时触发
     */
    async removeScript() {
        this._syncPluginScriptListAsync();
    }
    /**
     * 脚本发生变化时触发
     */
    async scriptChange() {
        this._syncPluginScriptListAsync();
    }
    _executeAsync() {
        void this._reloadScripts.nextIteration();
    }
    async _execute() {
        return Promise.resolve(this._suspendPromise ?? undefined).catch((reason) => {
            console.error(reason);
        }).finally(() => {
            this._suspendPromise = null;
            return globalEnv.record(() => this._executor.reload().finally(() => {
                this.emit('script:execution-finished');
            }));
        });
    }
    /**
     * 防止插件脚本切换到项目脚本或者反之时，没有同步插件脚本列表
     * 这里使用了 AsyncIterationConcurrency1 功能，为了防止被多次调用，进行了迭代合并
     * @private
     */
    _syncPluginScriptListAsync() {
        void this._syncPluginScripts.nextIteration();
    }
    /**
     * 同步插件脚本列表到 Executor
     * @private
     */
    async _syncPluginScriptList() {
        return Promise.resolve(rpc_1.Rpc.getInstance().request('assetManager', 'querySortedPlugins', [{
                loadPluginInEditor: true,
            }]))
            .then((pluginScripts) => {
            this._executor.setPluginScripts(pluginScripts);
        })
            .catch((reason) => {
            console.error(reason);
        });
    }
    _handleImportException(err) {
        console.error(`{hidden(${importExceptionLogTag})}`, err);
    }
};
exports.ScriptService = ScriptService;
exports.ScriptService = ScriptService = __decorate([
    (0, core_1.register)('Script'),
    __metadata("design:paramtypes", [])
], ScriptService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2NyaXB0LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvc2NlbmUtcHJvY2Vzcy9zZXJ2aWNlL3NjcmlwdC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSw0Q0FBb0I7QUFDcEIsbUVBQWdFO0FBQ2hFLDZFQUEwRjtBQUMxRixnQ0FBNkI7QUFDN0IsaUNBQStDO0FBRS9DLGdFQUF3QztBQUV4Qzs7Ozs7R0FLRztBQUNILE1BQU0sMEJBQTBCO0lBQ3BCLFFBQVEsQ0FBc0I7SUFFOUIsaUJBQWlCLEdBQXlCLElBQUksQ0FBQztJQUUvQyxlQUFlLEdBQXlCLElBQUksQ0FBQztJQUVyRCxZQUFZLE9BQTRCO1FBQ3BDLElBQUksQ0FBQyxRQUFRLEdBQUcsT0FBTyxDQUFDO0lBQzVCLENBQUM7SUFFTSxhQUFhO1FBQ2hCLElBQUksQ0FBQyxJQUFJLENBQUMsaUJBQWlCLEVBQUUsQ0FBQztZQUMxQixlQUFlO1lBQ2YsZ0NBQWdDO1lBQ2hDLE9BQU8sSUFBSSxDQUFDLGlCQUFpQixHQUFHLE9BQU8sQ0FBQyxPQUFPLENBQUMsSUFBSSxDQUFDLFFBQVEsRUFBRSxDQUFDLENBQUMsT0FBTyxDQUFDLEdBQUcsRUFBRTtnQkFDMUUsSUFBSSxDQUFDLGlCQUFpQixHQUFHLElBQUksQ0FBQztZQUNsQyxDQUFDLENBQUMsQ0FBQztRQUNQLENBQUM7YUFBTSxJQUFJLENBQUMsSUFBSSxDQUFDLGVBQWUsRUFBRSxDQUFDO1lBQy9CLDJDQUEyQztZQUMzQyxPQUFPLElBQUksQ0FBQyxlQUFlLEdBQUcsSUFBSSxDQUFDLGlCQUFpQixDQUFDLE9BQU8sQ0FBQyxHQUFHLEVBQUU7Z0JBQzlELElBQUksQ0FBQyxlQUFlLEdBQUcsSUFBSSxDQUFDO2dCQUM1QixxQ0FBcUM7Z0JBQ3JDLE9BQU8sSUFBSSxDQUFDLGFBQWEsRUFBRSxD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RUFBRSxFQUFFO1lBQ3BCLElBQUksQ0FBQyxTQUFTLENBQUMsZ0JBQWdCLENBQUMsYUFBYSxDQUFDLENBQUM7UUFDbkQsQ0FBQyxDQUFDO2FBQ0QsS0FBSyxDQUFDLENBQUMsTUFBTSxFQUFFLEVBQUU7WUFDZCxPQUFPLENBQUMsS0FBSyxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQzFCLENBQUMsQ0FBQyxDQUFDO0lBQ1gsQ0FBQztJQUVPLHNCQUFzQixDQUFDLEdBQVk7UUFDdkMsT0FBTyxDQUFDLEtBQUssQ0FBQyxXQUFXLHFCQUFxQixJQUFJLEVBQUUsR0FBRyxDQUFDLENBQUM7SUFDN0QsQ0FBQztDQUNKLENBQUE7QUFuTVksc0NBQWE7d0JBQWIsYUFBYTtJQUR6QixJQUFBLGVBQVEsRUFBQyxRQUFRLENBQUM7O0dBQ04sYUFBYSxDQW1NekIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgY2MgZnJvbSAnY2MnO1xuaW1wb3J0IHsgRXhlY3V0b3IgfSBmcm9tICdAY29jb3MvbGliLXByb2dyYW1taW5nL2Rpc3QvZXhlY3V0b3InO1xuaW1wb3J0IHsgUXVpY2tQYWNrTG9hZGVyQ29udGV4dCB9IGZyb20gJ0Bjb2Nvcy9jcmVhdG9yLXByb2dyYW1taW5nLXF1aWNrLXBhY2svbGliL2xvYWRlcic7XG5pbXBvcnQgeyBScGMgfSBmcm9tICcuLi9ycGMnO1xuaW1wb3J0IHsgQmFzZVNlcnZpY2UsIHJlZ2lzdGVyIH0gZnJvbSAnLi9jb3JlJztcbmltcG9ydCB7IElTY3JpcHRFdmVudHMsIElTY3JpcHRTZXJ2aWNlIH0gZnJvbSAnLi4vLi4vY29tbW9uJztcbmltcG9ydCB1dGlscyBmcm9tICcuLi8uLi8uLi9iYXNlL3V0aWxzJztcblxuLyoqXG4gKiDlvILmraXov63ku6PjgILmnInku6XkuIvnibnngrnvvJpcbiAqIDEuIOavj+asoeiwg+eUqCBgbmV4dEl0ZXJhdGlvbigpYCDkvJrmiafooYzkuIDmrKHkvKDlhaXnmoQqKui/reS7o+WHveaVsCoq77yb6L+t5Luj5Ye95pWw5YWB6K645piv5byC5q2l55qE77yM5Zyo5p6E6YCg5Ye95pWw5Lit56Gu5a6a5LmL5ZCO5LiN6IO95pu05pS577ybXG4gKiAyLiDlkIzml7YqKuacgOWkmuS7heS8muacieS4gOS+iyoq6L+t5Luj5Zyo5omn6KGM77ybXG4gKiAzLiAqKui/reS7o+aYr+WPr+WQiOW5tueahCoq77yM5Lmf5bCx5piv6K+077yM5Zyo5YmN6Z2i55qE6L+t5Luj5rKh5a6M5oiQ5LmL5YmN77yM5ZCO6Z2i55qE5omA5pyJ6L+t5Luj6YO95Lya6KKr5ZCI5bm25oiQ5LiA5Liq44CCXG4gKi9cbmNsYXNzIEFzeW5jSXRlcmF0aW9uQ29uY3VycmVuY3kxIHtcbiAgICBwcml2YXRlIF9pdGVyYXRlOiAoKSA9PiBQcm9taXNlPHZvaWQ+O1xuXG4gICAgcHJpdmF0ZSBfZXhlY3V0aW9uUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuXG4gICAgcHJpdmF0ZSBfcGVuZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcblxuICAgIGNvbnN0cnVjdG9yKGl0ZXJhdGU6ICgpID0+IFByb21pc2U8dm9pZD4pIHtcbiAgICAgICAgdGhpcy5faXRlcmF0ZSA9IGl0ZXJhdGU7XG4gICAgfVxuXG4gICAgcHVibGljIG5leHRJdGVyYXRpb24oKTogUHJvbWlzZTxhbnk+IHtcbiAgICAgICAgaWYgKCF0aGlzLl9leGVjdXRpb25Qcm9taXNlKSB7XG4gICAgICAgICAgICAvLyDlpoLmnpzmnKrlnKjmiafooYzvvIzpgqPlsLHljrvmiafooYxcbiAgICAgICAgICAgIC8vIGFzc2VydCghdGhpcy5fcGVuZGluZ1Byb21pc2UpXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fZXhlY3V0aW9uUHJvbWlzZSA9IFByb21pc2UucmVzb2x2ZSh0aGlzLl9pdGVyYXRlKCkpLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuX2V4ZWN1dGlvblByb21pc2UgPSBudWxsO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuX3BlbmRpbmdQcm9taXNlKSB7XG4gICAgICAgICAgICAvLyDlpoLmnpzmsqHmnInnrYnlvoXpmJ/liJfvvIzliJvlu7rnrYnlvoUgcHJvbWlzZe+8jOWcqCDmiafooYwgcHJvbWlzZSDlrozmiJDlkI7miafooYxcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9wZW5kaW5nUHJvbWlzZSA9IHRoaXMuX2V4ZWN1dGlvblByb21pc2UuZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5fcGVuZGluZ1Byb21pc2UgPSBudWxsO1xuICAgICAgICAgICAgICAgIC8vIOetieW+hSBwcm9taXNlIOWwhuetieW+heaJp+ihjCBwcm9taXNl77yM5bm25Zyo5a6M5oiQ5ZCO6YeN5paw5YWl6ZifXG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMubmV4dEl0ZXJhdGlvbigpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyDlpoLmnpzlt7Lnu4/mnInnrYnlvoXpmJ/liJfvvIzpgqPlsLHnrYnlvoXnjrDmnInnmoTpmJ/liJdcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9wZW5kaW5nUHJvbWlzZTtcbiAgICAgICAgfVxuICAgIH1cbn1cblxuLyoqXG4gKiDlr7zlhaXml7blvILluLjnmoTmtojmga/nmoTmoIfnrb7jgIJcbiAqL1xuY29uc3QgaW1wb3J0RXhjZXB0aW9uTG9nVGFnID0gJzo6U2NlbmVFeGVjdXRvckltcG9ydEV4Y2VwdGlvbkhhbmRsZXI6Oic7XG5jb25zdCBpbXBvcnRFeGNlcHRpb25Mb2dSZWdleCA9IG5ldyBSZWdFeHAoaW1wb3J0RXhjZXB0aW9uTG9nVGFnKTtcblxuY2xhc3MgR2xvYmFsRW52IHtcbiAgICBwdWJsaWMgYXN5bmMgcmVjb3JkKGZuOiAoKSA9PiBQcm9taXNlPHZvaWQ+KSB7XG4gICAgICAgIHRoaXMuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5fcXVldWUucHVzaChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBiZWZvcmVLZXlzID0gT2JqZWN0LmtleXMoZ2xvYmFsVGhpcyk7XG4gICAgICAgICAgICBhd2FpdCBmbigpO1xuICAgICAgICAgICAgY29uc3QgYWZ0ZXJLZXlzID0gT2JqZWN0LmtleXMoZ2xvYmFsVGhpcyk7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGFmdGVyS2V5IG9mIGFmdGVyS2V5cykge1xuICAgICAgICAgICAgICAgIGlmICghYmVmb3JlS2V5cy5pbmNsdWRlcyhhZnRlcktleSkpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5faW5jcmVtZW50YWxLZXlzLmFkZChhZnRlcktleSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgSW5jcmVtZW50YWwga2V5czogJHtBcnJheS5mcm9tKHRoaXMuX2luY3JlbWVudGFsS2V5cyl9YCk7XG4gICAgICAgIH0pO1xuICAgICAgICBhd2FpdCB0aGlzLnByb2Nlc3NRdWV1ZSgpOyAvLyDlpITnkIbpmJ/liJdcbiAgICB9XG5cbiAgICBwcml2YXRlIGNsZWFyKCkge1xuICAgICAgICB0aGlzLl9xdWV1ZS5wdXNoKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGZvciAoY29uc3QgaW5jcmVtZW50YWxLZXkgb2YgdGhpcy5faW5jcmVtZW50YWxLZXlzKSB7XG4gICAgICAgICAgICAgICAgZGVsZXRlIChnbG9iYWxUaGlzIGFzIGFueSlbaW5jcmVtZW50YWxLZXldO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy5faW5jcmVtZW50YWxLZXlzLmNsZWFyKCk7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgcHJvY2Vzc1F1ZXVlKCkge1xuICAgICAgICB3aGlsZSAodGhpcy5fcXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMuX3F1ZXVlLnNoaWZ0KCk7XG4gICAgICAgICAgICBpZiAobmV4dCkgYXdhaXQgbmV4dCgpOyAvLyDmiafooYzpmJ/liJfkuK3nmoTkuIvkuIDkuKrku7vliqFcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHByaXZhdGUgX2luY3JlbWVudGFsS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIHByaXZhdGUgX3F1ZXVlOiAoKCkgPT4gUHJvbWlzZTx2b2lkPilbXSA9IFtdO1xufVxuXG5jb25zdCBnbG9iYWxFbnYgPSBuZXcgR2xvYmFsRW52KCk7XG5cbkByZWdpc3RlcignU2NyaXB0JylcbmV4cG9ydCBjbGFzcyBTY3JpcHRTZXJ2aWNlIGV4dGVuZHMgQmFzZVNlcnZpY2U8SVNjcmlwdEV2ZW50cz4gaW1wbGVtZW50cyBJU2NyaXB0U2VydmljZSB7XG4gICAgcHJpdmF0ZSBfZXhlY3V0b3IhOiBFeGVjdXRvcjtcblxuICAgIHByaXZhdGUgX3N1c3BlbmRQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG5cbiAgICBwcml2YXRlIF9zeW5jUGx1Z2luU2NyaXB0czogQXN5bmNJdGVyYXRpb25Db25jdXJyZW5jeTE7XG4gICAgcHJpdmF0ZSBfcmVsb2FkU2NyaXB0czogQXN5bmNJdGVyYXRpb25Db25jdXJyZW5jeTE7XG5cbiAgICAvKipcbiAgICAgKiDpnZ7lvJXmk47lrprkuYnnmoTnu4Tku7ZcbiAgICAgKiBAcHJpdmF0ZVxuICAgICAqL1xuICAgIHByaXZhdGUgY3VzdG9tQ29tcG9uZW50czogU2V0PEZ1bmN0aW9uPiA9IG5ldyBTZXQoKTtcblxuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICBzdXBlcigpO1xuICAgICAgICB0aGlzLl9yZWxvYWRTY3JpcHRzID0gbmV3IEFzeW5jSXRlcmF0aW9uQ29uY3VycmVuY3kxKCgpID0+IHRoaXMuX2V4ZWN1dGUoKSk7XG4gICAgICAgIHRoaXMuX3N5bmNQbHVnaW5TY3JpcHRzID0gbmV3IEFzeW5jSXRlcmF0aW9uQ29uY3VycmVuY3kxKCgpID0+IHRoaXMuX3N5bmNQbHVnaW5TY3JpcHRMaXN0KCkpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaMgui1t+iEmuacrOeuoeeQhuWZqOebtOWIsCBgY29uZGl0aW9uYCDnu5PmnZ/vvIzmiY3kvJrov5vooYzkuIvkuIDmrKHmiafooYzjgIJcbiAgICAgKiBAcGFyYW0gY29uZGl0aW9uXG4gICAgICovXG4gICAgcHVibGljIHN1c3BlbmQoY29uZGl0aW9uOiBQcm9taXNlPHZvaWQ+KSB7XG4gICAgICAgIHRoaXMuX3N1c3BlbmRQcm9taXNlID0gY29uZGl0aW9uO1xuICAgIH1cblxuICAgIGFzeW5jIGluaXQoKSB7XG4gICAgICAgIEVkaXRvckV4dGVuZHMub24oJ2NsYXNzLXJlZ2lzdGVyZWQnLCAoY2xhc3NDb25zdHJ1Y3RvcjogRnVuY3Rpb24sIG1ldGFkYXRhOiBhbnksIGNsYXNzTmFtZTogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZygnY2xhc3NSZWdpc3RlcmVkJywgY2xhc3NOYW1lKTtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKCdjbGFzcy1yZWdpc3RlcmVkICcgKyBjYy5qcy5pc0NoaWxkQ2xhc3NPZihjbGFzc0NvbnN0cnVjdG9yLCBjYy5Db21wb25lbnQpKTtcbiAgICAgICAgICAgIGlmIChtZXRhZGF0YSAmJiAvLyBPbmx5IHByb2plY3Qgc2NyaXB0c1xuICAgICAgICAgICAgICAgIGNjLmpzLmlzQ2hpbGRDbGFzc09mKGNsYXNzQ29uc3RydWN0b3IsIGNjLkNvbXBvbmVudCkgLy8gT25seSBjb21wb25lbnRzXG4gICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICB0aGlzLmN1c3RvbUNvbXBvbmVudHMuYWRkKGNsYXNzQ29uc3RydWN0b3IpO1xuICAgICAgICAgICAgICAgIEVkaXRvckV4dGVuZHMuQ29tcG9uZW50LmFkZE1lbnUoXG4gICAgICAgICAgICAgICAgICAgIGNsYXNzQ29uc3RydWN0b3IsICdpMThuOm1lbnUuY3VzdG9tX3NjcmlwdC8nICsgY2xhc3NOYW1lLCAtMSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICBjb25zdCBzZXJpYWxpemVkUGFja0xvYWRlckNvbnRleHQgPSBhd2FpdCBScGMuZ2V0SW5zdGFuY2UoKS5yZXF1ZXN0KCdwcm9ncmFtbWluZycsICdnZXRQYWNrZXJEcml2ZXJMb2FkZXJDb250ZXh0JywgWydlZGl0b3InXSk7XG4gICAgICAgIGlmICghc2VyaWFsaXplZFBhY2tMb2FkZXJDb250ZXh0KSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ3BhY2tlci1kcml2ZXIvZ2V0LWxvYWRlci1jb250ZXh0IGlzIG5vdCBkZWZpbmVkJyk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcXVpY2tQYWNrTG9hZGVyQ29udGV4dCA9IFF1aWNrUGFja0xvYWRlckNvbnRleHQuZGVzZXJpYWxpemUoc2VyaWFsaXplZFBhY2tMb2FkZXJDb250ZXh0KTtcblxuICAgICAgICBjb25zdCB7IGxvYWREeW5hbWljIH0gPSBhd2FpdCBpbXBvcnQoJ2NjL3ByZWxvYWQnKTtcbiAgICAgICAgY29uc3QgY2NlTW9kdWxlTWFwID0gYXdhaXQgUnBjLmdldEluc3RhbmNlKCkucmVxdWVzdCgncHJvZ3JhbW1pbmcnLCAncXVlcnlDQ0VNb2R1bGVNYXAnKTtcbiAgICAgICAgdGhpcy5fZXhlY3V0b3IgPSBhd2FpdCBFeGVjdXRvci5jcmVhdGUoe1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgaW1wb3J0RW5naW5lTW9kOiBhc3luYyAoaWQpID0+IHtcbiAgICAgICAgICAgICAgICByZXR1cm4gYXdhaXQgbG9hZER5bmFtaWMoaWQpIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHF1aWNrUGFja0xvYWRlckNvbnRleHQsXG4gICAgICAgICAgICBiZWZvcmVVbnJlZ2lzdGVyQ2xhc3M6IChjbGFzc0NvbnN0cnVjdG9yKSA9PiB7XG4gICAgICAgICAgICAgICAgLy8g5riF6ZmkIG1lbnUg6YeM6Z2i55qE57yT5a2YXG4gICAgICAgICAgICAgICAgdGhpcy5jdXN0b21Db21wb25lbnRzLmRlbGV0ZShjbGFzc0NvbnN0cnVjdG9yKTtcbiAgICAgICAgICAgICAgICBFZGl0b3JFeHRlbmRzLkNvbXBvbmVudC5yZW1vdmVNZW51KGNsYXNzQ29uc3RydWN0b3IpO1xuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGxvZ2dlcjoge1xuICAgICAgICAgICAgICAgIGxvYWRFeGNlcHRpb246IChtb2R1bGVJZCwgZXJyb3IsIGhhc0JlZW5UaHJvd24/OiBib29sZWFuKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIC8vIGNvbnNvbGUuZXJyb3IoYEFuIGV4Y2VwdGlvbiBpcyB0aHJvd24gZHVyaW5nIGxvYWQgb2YgbW9kdWxlIFwiJHttb2R1bGVJZH1cIiAob3IgaXRzIHJlY3Vyc2l2ZSBkZXBlbmRlbmNpZXMpLiBgLCBlcnJvcik7XG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICBwb3NzaWJsZUNpcmN1bGFyUmVmZXJlbmNlOiAoaW1wb3J0ZWQ6IHN0cmluZywgbW9kdWxlUmVxdWVzdDogc3RyaW5nLCBpbXBvcnRNZXRhOiBhbnksIGV4dHJhczogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IG1vZHVsZVVybFRvQXNzZXRMaW5rID0gKHVybDogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBwcmVmaXggPSAncHJvamVjdDovLy8nO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHVybC5zdGFydHNXaXRoKHByZWZpeCkgPyBge2Fzc2V0KGRiOi8vJHt1cmwuc2xpY2UocHJlZml4Lmxlbmd0aCkucmVwbGFjZSgnLmpzJywgJy50cycpfSl9YCA6IHVybDtcbiAgICAgICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS53YXJuKGDlnKggJHttb2R1bGVVcmxUb0Fzc2V0TGluayhpbXBvcnRNZXRhLnVybCl9IOS4reajgOa1i+WIsOWPr+iDveeahOW+queOr+W8leeUqO+8muS7jiAke21vZHVsZVJlcXVlc3R9IOWvvOWFpSAke2ltcG9ydGVkfSDml7bjgIJgLFxuICAgICAgICAgICAgICAgICAgICAgICAgZXh0cmFzPy5lcnJvcj8uc3RhY2ssXG4gICAgICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBpbXBvcnRFeGNlcHRpb25IYW5kbGVyOiAoLi4uYXJncykgPT4gdGhpcy5faGFuZGxlSW1wb3J0RXhjZXB0aW9uKC4uLmFyZ3MpLFxuICAgICAgICAgICAgY2NlTW9kdWxlTWFwLFxuICAgICAgICB9KTtcbiAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIG5vLXVuZGVmXG4gICAgICAgIGdsb2JhbFRoaXMuc2VsZiA9IHdpbmRvdztcbiAgICAgICAgdGhpcy5fZXhlY3V0b3IuYWRkUG9seWZpbGxGaWxlKHJlcXVpcmUucmVzb2x2ZSgnQGNvY29zL2J1aWxkLXBvbHlmaWxscy9wcmVidWlsdC9lZGl0b3IvYnVuZGxlJykpO1xuICAgICAgICAvLyDlkIzmraXmj5Lku7bohJrmnKzliJfooahcbiAgICAgICAgYXdhaXQgdGhpcy5fc3luY1BsdWdpblNjcmlwdHMubmV4dEl0ZXJhdGlvbigpO1xuICAgICAgICAvLyDph43ovb3pobnnm67kuI7mj5Lku7bohJrmnKxcbiAgICAgICAgYXdhaXQgdGhpcy5fcmVsb2FkU2NyaXB0cy5uZXh0SXRlcmF0aW9uKCk7XG4gICAgfVxuXG4gICAgYXN5bmMgaW52ZXN0aWdhdGVQYWNrZXJEcml2ZXIoKSB7XG4gICAgICAgIHZvaWQgdGhpcy5fZXhlY3V0ZUFzeW5jKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Lyg5YWl5LiA5LiqIHV1aWQg6L+U5Zue6L+Z5LiqIHV1aWQg5a+55bqU55qE6ISa5pys57uE5Lu25ZCN5a2XXG4gICAgICogQHBhcmFtIHV1aWRcbiAgICAgKi9cbiAgICBhc3luYyBxdWVyeVNjcmlwdE5hbWUodXVpZDogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IGNvbXByZXNzVXVpZCA9IHV0aWxzLlVVSUQuY29tcHJlc3NVVUlEKHV1aWQsIGZhbHNlKTtcbiAgICAgICAgY29uc3QgbGlzdCA9IHRoaXMuX2V4ZWN1dG9yLnF1ZXJ5Q2xhc3Nlc0luTW9kdWxlKGNvbXByZXNzVXVpZCk7XG4gICAgICAgIGlmICghbGlzdCkge1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2xhc3NDb25zdHJ1Y3RvciA9IGxpc3QuZmluZCgoY2xhc3NDb25zdHJ1Y3RvcikgPT4gY2MuanMuaXNDaGlsZENsYXNzT2YoY2xhc3NDb25zdHJ1Y3RvciBhcyBGdW5jdGlvbiwgY2MuQ29tcG9uZW50KSk7XG4gICAgICAgIHJldHVybiBjbGFzc0NvbnN0cnVjdG9yID8gY2MuanMuZ2V0Q2xhc3NOYW1lKGNsYXNzQ29uc3RydWN0b3IpIDogbnVsbDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDkvKDlhaXkuIDkuKogdXVpZCDov5Tlm57ov5nkuKogdXVpZCDlr7nlupTnmoTohJrmnKznmoQgY2lkXG4gICAgICogQHBhcmFtIHV1aWRcbiAgICAgKi9cbiAgICBhc3luYyBxdWVyeVNjcmlwdENpZCh1dWlkOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgY29tcHJlc3NVdWlkID0gdXRpbHMuVVVJRC5jb21wcmVzc1VVSUQodXVpZCwgZmFsc2UpO1xuICAgICAgICBjb25zdCBsaXN0ID0gdGhpcy5fZXhlY3V0b3IucXVlcnlDbGFzc2VzSW5Nb2R1bGUoY29tcHJlc3NVdWlkKTtcbiAgICAgICAgaWYgKCFsaXN0KSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjbGFzc0NvbnN0cnVjdG9yID0gbGlzdC5maW5kKChjbGFzc0NvbnN0cnVjdG9yKSA9PiBjYy5qcy5pc0NoaWxkQ2xhc3NPZihjbGFzc0NvbnN0cnVjdG9yIGFzIEZ1bmN0aW9uLCBjYy5Db21wb25lbnQpKTtcbiAgICAgICAgcmV0dXJuIGNsYXNzQ29uc3RydWN0b3IgPyBjYy5qcy5nZXRDbGFzc0lkKGNsYXNzQ29uc3RydWN0b3IpIDogbnVsbDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmmK/lkKbmmK/oh6rlrprkuYnohJrmnKzvvIjkuI3mmK/lvJXmk47lrprkuYnnmoTnu4Tku7bvvIlcbiAgICAgKiBAcGFyYW0gY2xhc3NDb25zdHJ1Y3RvclxuICAgICAqL1xuICAgIHB1YmxpYyBhc3luYyBpc0N1c3RvbUNvbXBvbmVudChjbGFzc0NvbnN0cnVjdG9yOiBGdW5jdGlvbikge1xuICAgICAgICByZXR1cm4gdGhpcy5jdXN0b21Db21wb25lbnRzLmhhcyhjbGFzc0NvbnN0cnVjdG9yKTtcbiAgICB9XG5cbiAgICBhc3luYyBfbG9hZFNjcmlwdHMoKSB7IH1cblxuICAgIC8qKlxuICAgICAqIOWKoOi9veiEmuacrOaXtuinpuWPkVxuICAgICAqL1xuICAgIGFzeW5jIGxvYWRTY3JpcHQoKSB7XG4gICAgICAgIHRoaXMuX3N5bmNQbHVnaW5TY3JpcHRMaXN0QXN5bmMoKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDliKDpmaTohJrmnKzml7bop6blj5FcbiAgICAgKi9cbiAgICBhc3luYyByZW1vdmVTY3JpcHQoKSB7XG4gICAgICAgIHRoaXMuX3N5bmNQbHVnaW5TY3JpcHRMaXN0QXN5bmMoKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDohJrmnKzlj5HnlJ/lj5jljJbml7bop6blj5FcbiAgICAgKi9cbiAgICBhc3luYyBzY3JpcHRDaGFuZ2UoKSB7XG4gICAgICAgIHRoaXMuX3N5bmNQbHVnaW5TY3JpcHRMaXN0QXN5bmMoKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9leGVjdXRlQXN5bmMoKSB7XG5cbiAgICAgICAgdm9pZCB0aGlzLl9yZWxvYWRTY3JpcHRzLm5leHRJdGVyYXRpb24oKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIF9leGVjdXRlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgICAgICByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKHRoaXMuX3N1c3BlbmRQcm9taXNlID8/IHVuZGVmaW5lZCkuY2F0Y2goKHJlYXNvbikgPT4ge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcihyZWFzb24pO1xuICAgICAgICB9KS5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuX3N1c3BlbmRQcm9taXNlID0gbnVsbDtcblxuICAgICAgICAgICAgcmV0dXJuIGdsb2JhbEVudi5yZWNvcmQoXG4gICAgICAgICAgICAgICAgKCkgPT4gdGhpcy5fZXhlY3V0b3IucmVsb2FkKCkuZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuZW1pdCgnc2NyaXB0OmV4ZWN1dGlvbi1maW5pc2hlZCcpO1xuICAgICAgICAgICAgICAgIH0pLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6Ziy5q2i5o+S5Lu26ISa5pys5YiH5o2i5Yiw6aG555uu6ISa5pys5oiW6ICF5Y+N5LmL5pe277yM5rKh5pyJ5ZCM5q2l5o+S5Lu26ISa5pys5YiX6KGoXG4gICAgICog6L+Z6YeM5L2/55So5LqGIEFzeW5jSXRlcmF0aW9uQ29uY3VycmVuY3kxIOWKn+iDve+8jOS4uuS6humYsuatouiiq+Wkmuasoeiwg+eUqO+8jOi/m+ihjOS6hui/reS7o+WQiOW5tlxuICAgICAqIEBwcml2YXRlXG4gICAgICovXG4gICAgcHJpdmF0ZSBfc3luY1BsdWdpblNjcmlwdExpc3RBc3luYygpIHtcbiAgICAgICAgdm9pZCB0aGlzLl9zeW5jUGx1Z2luU2NyaXB0cy5uZXh0SXRlcmF0aW9uKCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5ZCM5q2l5o+S5Lu26ISa5pys5YiX6KGo5YiwIEV4ZWN1dG9yXG4gICAgICogQHByaXZhdGVcbiAgICAgKi9cbiAgICBwcml2YXRlIGFzeW5jIF9zeW5jUGx1Z2luU2NyaXB0TGlzdCgpIHtcbiAgICAgICAgcmV0dXJuIFByb21pc2UucmVzb2x2ZShScGMuZ2V0SW5zdGFuY2UoKS5yZXF1ZXN0KCdhc3NldE1hbmFnZXInLCAncXVlcnlTb3J0ZWRQbHVnaW5zJywgW3tcbiAgICAgICAgICAgIGxvYWRQbHVnaW5JbkVkaXRvcjogdHJ1ZSxcbiAgICAgICAgfV0pKVxuICAgICAgICAgICAgLnRoZW4oKHBsdWdpblNjcmlwdHMpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLl9leGVjdXRvci5zZXRQbHVnaW5TY3JpcHRzKHBsdWdpblNjcmlwdHMpO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5jYXRjaCgocmVhc29uKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihyZWFzb24pO1xuICAgICAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfaGFuZGxlSW1wb3J0RXhjZXB0aW9uKGVycjogdW5rbm93bikge1xuICAgICAgICBjb25zb2xlLmVycm9yKGB7aGlkZGVuKCR7aW1wb3J0RXhjZXB0aW9uTG9nVGFnfSl9YCwgZXJyKTtcbiAgICB9XG59XG4iXX0=