"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.newConsole = exports.NewConsole = void 0;
exports.formateBytes = formateBytes;
exports.transTimeToNumber = transTimeToNumber;
exports.getRealTime = getRealTime;
const path_1 = require("path");
const consola_1 = require("consola");
const pino_1 = __importDefault(require("pino"));
const i18n_1 = __importDefault(require("./i18n"));
const strip_ansi_1 = __importDefault(require("strip-ansi"));
let rawConsole = global.console;
/**
 * 自定义的一个新 console 类型，用于收集日志
 * 集成 console 提供美观的日志输出
 */
class NewConsole {
    command = false;
    messages = [];
    logDest = '';
    _start = false;
    memoryTrackMap = new Map();
    trackTimeStartMap = new Map();
    consola;
    pino = (0, pino_1.default)({
        level: process.env.DEBUG === 'true' || process.argv.includes('--debug')
            ? 'debug' : 'trace', // 暂时全部记录
    });
    cacheLogs = true;
    isLogging = false;
    isVerbose = false;
    // 进度管理相关
    currentSpinner = null;
    progressMode = false;
    lastProgressMessage = '';
    progressStartTime = 0;
    // 去重控制（控制台防抖与重复抑制）
    lastPrintType;
    lastPrintMessage;
    lastPrintTime = 0;
    duplicateSuppressWindowMs = 800;
    _init = false;
    constructor() {
        // 初始化 consola 实例
        this.consola = consola_1.consola.create({
            level: process.env.DEBUG === 'true' || process.argv.includes('--debug') ? 4 : 3,
            formatOptions: {
                colors: true,
                compact: false,
                date: false
            }
        });
        // 检查是否启用详细模式
        this.isVerbose = process.env.DEBUG === 'true' || process.argv.includes('--debug');
    }
    init(logDest, cacheLogs = false) {
        if (this._init) {
            return;
        }
        // 兼容可能存在多个同样自定义 console 的处理
        // @ts-ignore
        if (console.__rawConsole) {
            // @ts-ignore
            rawConsole = console.__rawConsole;
        }
        else {
            rawConsole = console;
        }
        // @ts-ignore 手动继承 console
        this.__proto__.__proto__ = rawConsole;
        this.logDest = logDest;
        this.cacheLogs = cacheLogs;
        this._init = true;
    }
    /**
     * 开始记录资源导入日志
     * */
    record(logDest) {
        if (this._start) {
            console.warn('Console is already recording logs.');
            return;
        }
        logDest && (this.logDest = logDest);
        if (!this.logDest) {
            console.error('logDest is required');
            return;
        }
        // @ts-ignore
        if (globalThis.console.switchConsole) {
            // @ts-ignore
            globalThis.console.switchConsole(this);
            return;
        }
        this.pino.flush(); // Finish previous writes
        // Reset pino using new log destination
        this.pino = (0, pino_1.default)({
            level: process.env.DEBUG === 'true' || process.argv.includes('--debug')
                ? 'debug' : 'trace', // 暂时全部记录
            transport: {
                targets: [
                    {
                        target: 'pino-transport-rotating-file',
                        options: {
                            dir: this.logDest,
                            filename: 'cocos',
                            enabled: true,
                            size: '1M',
                            interval: '1d',
                            compress: true,
                            immutable: true,
                            retentionDays: 30,
                            compressionOptions: { level: 6, strategy: 0 },
                            errorLogFile: (0, path_1.join)(this.logDest, 'errors.log'),
                            timestampFormat: 'iso',
                            skipPretty: false,
                            errorFlushIntervalMs: 1000,
                        },
                    }
                ],
            }
        });
        this._start = true;
        // @ts-ignore 将处理过的继承自 console 的新对象赋给 windows
        // 保存原始 console 引用，以便其他模块可以访问原始 console 避免死循环
        this.__rawConsole = rawConsole;
        // @ts-ignore
        globalThis.console = this;
        rawConsole.debug(`Start record log in {file(${this.logDest})}`);
    }
    /**
     * 停止记录
     */
    stopRecord() {
        if (!this._start) {
            console.warn('Console is not recording logs.');
            return;
        }
        rawConsole.debug(`Stop record asset-db log. {file(${this.logDest})}`);
        // @ts-ignore 将处理过的继承自 console 的新对象赋给 windows
        globalThis.console = rawConsole;
        this._start = false;
    }
    // --------------------- 重写 console 相关方法 -------------------------
    /**
     * 将参数数组格式化为消息字符串
     * 支持 Error 对象、多个参数等
     */
    _formatMessage(...args) {
        if (args.length === 0) {
            return '';
        }
        // 如果第一个参数是 Error，特殊处理
        if (args[0] instanceof Error) {
            const error = args[0];
            const errorMessage = error.stack || error.message || String(error);
            // 如果有其他参数，也包含进去
            if (args.length > 1) {
                const otherArgs = args.slice(1).map(arg => String(arg));
                return [errorMessage, ...otherArgs].join(' ');
            }
            return errorMessage;
        }
        // 所有参数都转换为字符串并连接
        return args.map(arg => String(arg)).join(' ');
    }
    /**
     * 通用的日志记录方法
     * @param type 日志类型
     * @param args 日志参数
     */
    _logMessage(type, ...args) {
        if (this.isLogging) {
            // 如果正在记录日志，直接返回，避免死循环
            return;
        }
        // 防止递归调用
        this.isLogging = true;
        try {
            const message = this._formatMessage(...args);
            this._handleProgressMessage(type, message);
            if (this._start) {
                this.save();
            }
        }
        catch (error) {
            // 如果日志记录过程中出错，使用原始 console 输出，避免死循环
            // 不能使用 newConsole.error，因为那会再次触发这个流程
            try {
                const rawConsole = globalThis.console?.__rawConsole || require('console');
                rawConsole.error('[NewConsole] Error in _logMessage:', error);
            }
            catch {
                // 如果连原始 console 都失败了，忽略（避免无限循环）
            }
        }
        finally {
            // 必须在 finally 中重置标志，确保即使出错也能重置
            this.isLogging = false;
        }
    }
    log(...args) {
        this._logMessage('log', ...args);
    }
    info(...args) {
        this._logMessage('info', ...args);
    }
    success(...args) {
        this._logMessage('success', ...args);
    }
    ready(...args) {
        this._logMessage('ready', ...args);
    }
    start(...args) {
        this._logMessage('start', ...args);
    }
    error(...args) {
        this._logMessage('error', ...args);
    }
    warn(...args) {
        this._logMessage('warn', ...args);
    }
    debug(...args) {
        this._logMessage('debug', ...args);
    }
    /**
     * 处理进度消息显示
     */
    _handleProgressMessage(type, message) {
        // 如果是错误或警告，总是显示
        if (type === 'error') {
            this._stopProgress();
            this._printOnce(type, message);
            return;
        }
        // 在进度模式下，使用 ora 显示
        if (this.progressMode) {
            this._updateProgress(message);
        }
        else {
            // 非进度模式，正常显示
            this._printOnce(type, message);
        }
    }
    /**
     * 控制台输出去重与防抖
     */
    _printOnce(type, message) {
        const now = Date.now();
        if (this.lastPrintType === type && this.lastPrintMessage === message && (now - this.lastPrintTime) < this.duplicateSuppressWindowMs) {
            // 在时间窗口内的重复消息不再打印，避免刷屏
            return;
        }
        this.lastPrintType = type;
        this.lastPrintMessage = message;
        this.lastPrintTime = now;
        // 控制台输出：保留 ANSI 转义码（用于彩色显示）
        // 使用 try-catch 包裹 consola 调用，避免 consola 内部错误触发全局错误处理器导致死循环
        try {
            this.consola[type](message);
        }
        catch (consolaError) {
            // 如果 consola 调用失败，使用原始 console 输出，避免死循环
            try {
                const rawConsole = globalThis.console?.__rawConsole || require('console');
                rawConsole.error('[NewConsole] Failed to log to consola:', consolaError);
            }
            catch {
                // 如果连原始 console 都失败了，忽略（避免无限循环）
            }
        }
        // 文件日志：去除 ANSI 转义码（避免日志文件中出现乱码）
        const cleanMessage = (0, strip_ansi_1.default)(message);
        this.messages.push({
            type,
            value: cleanMessage,
        });
        // 使用 try-catch 包裹 pino 调用，避免 pino 内部错误触发全局错误处理器导致死循环
        try {
            switch (type) {
                case 'debug':
                    this.pino.debug(cleanMessage);
                    break;
                case 'log':
                    this.pino.info(cleanMessage);
                    break;
                case 'warn':
                    this.pino.warn(cleanMessage);
                    break;
                case 'error':
                    this.pino.error(cleanMessage);
                    break;
                case 'info':
                    this.pino.info(cleanMessage);
                    break;
                case 'success':
                    this.pino.info(cleanMessage);
                    break;
                case 'ready':
                    this.pino.info(cleanMessage);
                    break;
                case 'start':
                    this.pino.info(cleanMessage);
                    break;
            }
        }
        catch (pinoError) {
            // 如果 pino 调用失败，使用原始 console 输出，避免死循环
            // 不能使用 newConsole.error，因为那会再次触发这个流程
            try {
                const rawConsole = globalThis.console?.__rawConsole || require('console');
                rawConsole.error('[NewConsole] Failed to log to pino:', pinoError);
            }
            catch {
                // 如果连原始 console 都失败了，忽略（避免无限循环）
            }
        }
    }
    /**
     * 开始进度模式
     */
    startProgress(_initialMessage = 'Processing...') {
        // this.progressMode = true;
        // this.lastProgressMessage = initialMessage;
        // try {
        //     this.currentSpinner = ora({
        //         text: initialMessage,
        //         spinner: 'dots',
        //         color: 'blue'
        //     }).start();
        // } catch (error) {
        //     // 如果 ora 导入失败，回退到简单的文本显示
        //     console.log(`⏳ ${initialMessage}`);
        //     console.error(error);
        // }
    }
    /**
     * 更新进度消息
     */
    _updateProgress(message) {
        if (this.currentSpinner) {
            this.lastProgressMessage = message;
            this.currentSpinner.text = message;
        }
    }
    /**
     * 停止进度模式
     */
    stopProgress(success = true, finalMessage) {
        if (this.currentSpinner) {
            const message = finalMessage || this.lastProgressMessage;
            if (success) {
                this.currentSpinner.succeed(message);
            }
            else {
                this.currentSpinner.fail(message);
            }
            this.currentSpinner = null;
        }
        else {
            // 如果没有 spinner，使用简单的文本显示
            const message = finalMessage || this.lastProgressMessage;
            if (success) {
                console.log(`✅ ${message}`);
            }
            else {
                console.log(`❌ ${message}`);
            }
        }
        this.progressMode = false;
    }
    /**
     * 停止当前进度（不显示成功/失败状态）
     */
    _stopProgress() {
        if (this.currentSpinner) {
            this.currentSpinner.stop();
            this.currentSpinner = null;
        }
        this.progressMode = false;
    }
    async save() {
        if (!this._start || !this.messages.length) {
            return;
        }
        if (!this.cacheLogs) {
            this.messages.shift(); // pop first message
        }
    }
    trackMemoryStart(name) {
        const heapUsed = process.memoryUsage().heapUsed;
        this.memoryTrackMap.set(name, heapUsed);
        return heapUsed;
    }
    trackMemoryEnd(name, _output = true) {
        // TODO test
        // const start = this.memoryTrackMap.get(name);
        // if (!start) {
        //     return 0;
        // }
        // const heapUsed = process.memoryUsage().heapUsed;
        // this.memoryTrackMap.delete(name);
        // const res = heapUsed - start;
        // if (output) {
        //     // 数值过小时不输出，没有统计意义
        //     res > 1024 * 1024 && console.debug(`[Assets Memory track]: ${name} start:${formateBytes(start)}, end ${formateBytes(heapUsed)}, increase: ${formateBytes(res)}`);
        //     return output;
        // }
        // return res;
    }
    trackTimeStart(message, time) {
        if (this.trackTimeStartMap.has(message)) {
            this.trackTimeStartMap.delete(message);
        }
        this.trackTimeStartMap.set(message, time || Date.now());
    }
    trackTimeEnd(message, options = {}, time) {
        const recordTime = this.trackTimeStartMap.get(message);
        if (!recordTime) {
            this.debug(`trackTimeEnd failed! Can not find the track time ${message} start`);
            return 0;
        }
        time = time || Date.now();
        const durTime = time - recordTime;
        const label = typeof options.label === 'string' ? i18n_1.default.transI18nName(options.label) : message;
        this.debug(label + ` (${durTime}ms)`);
        this.trackTimeStartMap.delete(message);
        return durTime;
    }
    // --------------------- 构建相关便捷方法 -------------------------
    /**
     * 显示构建开始信息
     */
    buildStart(platform) {
        this.start(`🚀 Starting build for ${platform}`);
        this.info(`📋 Detailed logs will be saved to log file`);
        this.startProgress(`Building ${platform}...`);
    }
    /**
     * 显示构建完成信息
     */
    buildComplete(platform, duration, success = true) {
        this.stopProgress(success);
        if (success) {
            this.success(`✅ Build completed successfully for ${platform} in ${duration}`);
        }
        else {
            this.error(`❌ Build failed for ${platform} after ${duration}`);
        }
    }
    /**
     * 显示插件任务信息
     */
    pluginTask(pkgName, funcName, status, duration) {
        const pluginInfo = `${pkgName}:${funcName}`;
        switch (status) {
            case 'start':
                this.info(`🔧 ${pluginInfo} starting...`);
                break;
            case 'complete':
                this.success(`✅ ${pluginInfo} completed${duration ? ` in ${duration}` : ''}`);
                break;
            case 'error':
                this.error(`❌ ${pluginInfo} failed`);
                break;
        }
    }
    /**
     * 显示进度信息（在进度模式下更新，否则正常显示）
     */
    progress(message, current, total) {
        const percentage = Math.round((current / total) * 100);
        const progressBar = this.createProgressBar(percentage);
        const progressMessage = `${progressBar} ${percentage}% - ${message}`;
        if (this.progressMode) {
            this._updateProgress(progressMessage);
        }
        else {
            this.info(progressMessage);
        }
    }
    /**
     * 创建进度条
     */
    createProgressBar(percentage, width = 20) {
        const filled = Math.round((percentage / 100) * width);
        const empty = width - filled;
        const bar = '█'.repeat(filled) + '░'.repeat(empty);
        return `[${bar}]`;
    }
    /**
     * 显示阶段信息
     */
    stage(stage, message) {
        const stageText = `[${stage}]`;
        if (message) {
            this.info(`${stageText} ${message}`);
        }
        else {
            this.info(stageText);
        }
    }
    /**
     * 显示任务开始（带进度）
     */
    taskStart(taskName, description) {
        const message = description ? `${taskName}: ${description}` : taskName;
        this.start(`🚀 ${message}`);
        this.startProgress(message);
    }
    /**
     * 显示任务完成
     */
    taskComplete(taskName, success = true, duration) {
        const message = duration ? `${taskName} completed in ${duration}` : `${taskName} completed`;
        this.stopProgress(success, message);
        if (success) {
            this.success(`✅ ${message}`);
        }
        else {
            this.error(`❌ ${taskName} failed`);
        }
    }
    // --------------------- Query logs -------------------------
    /**
     * 获取最近的日志信息
     */
    queryLogs(count, type) {
        const messages = [];
        for (let i = this.messages.length - 1; i >= 0 && count > 0; --i) {
            const msg = this.messages[i];
            if (!type || msg.type === type) {
                if (type) {
                    messages.push(`${translate(msg.value)}`);
                }
                else {
                    messages.push(`[${msg.type.toUpperCase()}] ${translate(msg.value)}`);
                }
                --count;
            }
        }
        messages.reverse();
        return messages;
    }
    /**
     * 清除所有日志信息
     */
    clearLogs() {
        this.messages.length = 0;
    }
}
exports.NewConsole = NewConsole;
function formateBytes(bytes) {
    return (bytes / 1024 / 1024).toFixed(2) + 'MB';
}
function transTimeToNumber(time) {
    time = (0, path_1.basename)(time, '.log');
    const info = time.match(/-(\d+)$/);
    if (info) {
        const timeStr = Array.from(time);
        timeStr[info.index] = ':';
        return new Date(timeStr.join('')).getTime();
    }
    return new Date().getTime();
}
function translate(msg) {
    if (typeof msg === 'string' && !msg.includes('\n') || typeof msg === 'number') {
        return String(msg);
    }
    if (typeof msg === 'string' && msg.includes('\n')) {
        return translate(msg.split('\n'));
    }
    if (typeof msg === 'object') {
        if (Array.isArray(msg)) {
            let res = '';
            msg.forEach((data) => {
                res += `${translate(data)}\r`;
            });
            return res;
        }
        try {
            if (msg.stack) {
                return translate(msg.stack);
            }
            return JSON.stringify(msg);
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        }
        catch (error) {
            // noop
        }
    }
    return msg && msg.toString && msg.toString();
}
/**
 * 获取最新时间
 * @returns 2019-03-26 11:03
 */
function getRealTime() {
    const time = new Date();
    return time.toLocaleDateString().replace(/\//g, '-') + ' ' + time.toTimeString().slice(0, 8);
}
exports.newConsole = new NewConsole();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uc29sZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9jb3JlL2Jhc2UvY29uc29sZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7QUFzbEJBLG9DQUVDO0FBRUQsOENBU0M7QUFtQ0Qsa0NBR0M7QUF6b0JELCtCQUFzQztBQUN0QyxxQ0FBd0Q7QUFFeEQsZ0RBQXdCO0FBQ3hCLGtEQUEwQjtBQUMxQiw0REFBbUM7QUFhbkMsSUFBSSxVQUFVLEdBQVEsTUFBTSxDQUFDLE9BQU8sQ0FBQztBQUVyQzs7O0dBR0c7QUFDSCxNQUFhLFVBQVU7SUFDbkIsT0FBTyxHQUFHLEtBQUssQ0FBQztJQUNoQixRQUFRLEdBQXNCLEVBQUUsQ0FBQztJQUN6QixPQUFPLEdBQVcsRUFBRSxDQUFDO0lBQ3JCLE1BQU0sR0FBRyxLQUFLLENBQUM7SUFDZixjQUFjLEdBQXdCLElBQUksR0FBRyxFQUFFLENBQUM7SUFDaEQsaUJBQWlCLEdBQXdCLElBQUksR0FBRyxFQUFFLENBQUM7SUFDbkQsT0FBTyxDQUFrQjtJQUN6QixJQUFJLEdBQWdCLElBQUEsY0FBSSxFQUFDO1FBQzdCLEtBQUssRUFBRSxPQUFPLENBQUMsR0FBRyxDQUFDLEtBQUssS0FBSyxNQUFNLElBQUksT0FBTyxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUMsU0FBUyxDQUFDO1lBQ25FLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLE9BQU8sRUFBRSxTQUFTO0tBQ3JDLENBQUMsQ0FBQztJQUNLLFNBQVMsR0FBRyxJQUFJLENBQUM7SUFDakIsU0FBUyxHQUFHLEtBQUssQ0FBQztJQUNsQixTQUFTLEdBQVksS0FBSyxDQUFDO0lBRW5DLFNBQVM7SUFDRCxjQUFjLEdBQWUsSUFBSSxDQUFDO0lBQ2xDLFlBQVksR0FBWSxLQUFLLENBQUM7SUFDOUIsbUJBQW1CLEdBQVcsRUFBRSxDQUFDO0lBQ2pDLGlCQUFpQixHQUFXLENBQUMsQ0FBQztJQUV0QyxtQkFBbUI7SUFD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TyxLQUFLLEVBQUUsQ0FBQztZQUNiLE9BQU87UUFDWCxDQUFDO0lBQ0wsQ0FBQztJQUNELE9BQU8sR0FBRyxJQUFJLEdBQUcsQ0FBQyxRQUFRLElBQUksR0FBRyxDQUFDLFFBQVEsRUFBRSxDQUFDO0FBQ2pELENBQUM7QUFFRDs7O0dBR0c7QUFDSCxTQUFnQixXQUFXO0lBQ3ZCLE1BQU0sSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLENBQUM7SUFDeEIsT0FBTyxJQUFJLENBQUMsa0JBQWtCLEVBQUUsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxHQUFHLEdBQUcsR0FBRyxJQUFJLENBQUMsWUFBWSxFQUFFLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztBQUNqRyxDQUFDO0FBRVksUUFBQSxVQUFVLEdBQUcsSUFBSSxVQUFVLEVBQUUsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGJhc2VuYW1lLCBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBjb25zb2xhLCB0eXBlIENvbnNvbGFJbnN0YW5jZSB9IGZyb20gJ2NvbnNvbGEnO1xuaW1wb3J0IHR5cGUgeyBPcmEgfSBmcm9tICdvcmEnO1xuaW1wb3J0IHBpbm8gZnJvbSAncGlubyc7XG5pbXBvcnQgaTE4biBmcm9tICcuL2kxOG4nO1xuaW1wb3J0IHN0cmlwQW5zaSBmcm9tICdzdHJpcC1hbnNpJztcbmV4cG9ydCB0eXBlIElDb25zb2xlVHlwZSA9ICdsb2cnIHwgJ3dhcm4nIHwgJ2Vycm9yJyB8ICdkZWJ1ZycgfCAnaW5mbycgfCAnc3VjY2VzcycgfCAncmVhZHknIHwgJ3N0YXJ0JztcblxuaW50ZXJmYWNlIElDb25zb2xlTWVzc2FnZSB7XG4gICAgdHlwZTogSUNvbnNvbGVUeXBlLFxuICAgIHZhbHVlOiBhbnk7XG59XG5leHBvcnQgaW50ZXJmYWNlIHRyYWNrVGltZUVuZE9wdGlvbnMge1xuICAgIG91dHB1dD86IGJvb2xlYW47XG4gICAgbGFiZWw/OiBzdHJpbmc7XG4gICAgdmFsdWU/OiBudW1iZXI7XG59XG5cbmxldCByYXdDb25zb2xlOiBhbnkgPSBnbG9iYWwuY29uc29sZTtcblxuLyoqXG4gKiDoh6rlrprkuYnnmoTkuIDkuKrmlrAgY29uc29sZSDnsbvlnovvvIznlKjkuo7mlLbpm4bml6Xlv5dcbiAqIOmbhuaIkCBjb25zb2xlIOaPkOS+m+e+juingueahOaXpeW/l+i+k+WHulxuICovXG5leHBvcnQgY2xhc3MgTmV3Q29uc29sZSB7XG4gICAgY29tbWFuZCA9IGZhbHNlO1xuICAgIG1lc3NhZ2VzOiBJQ29uc29sZU1lc3NhZ2VbXSA9IFtdO1xuICAgIHByaXZhdGUgbG9nRGVzdDogc3RyaW5nID0gJyc7XG4gICAgcHJpdmF0ZSBfc3RhcnQgPSBmYWxzZTtcbiAgICBwcml2YXRlIG1lbW9yeVRyYWNrTWFwOiBNYXA8c3RyaW5nLCBudW1iZXI+ID0gbmV3IE1hcCgpO1xuICAgIHByaXZhdGUgdHJhY2tUaW1lU3RhcnRNYXA6IE1hcDxzdHJpbmcsIG51bWJlcj4gPSBuZXcgTWFwKCk7XG4gICAgcHJpdmF0ZSBjb25zb2xhOiBDb25zb2xhSW5zdGFuY2U7XG4gICAgcHJpdmF0ZSBwaW5vOiBwaW5vLkxvZ2dlciA9IHBpbm8oe1xuICAgICAgICBsZXZlbDogcHJvY2Vzcy5lbnYuREVCVUcgPT09ICd0cnVlJyB8fCBwcm9jZXNzLmFyZ3YuaW5jbHVkZXMoJy0tZGVidWcnKVxuICAgICAgICAgICAgPyAnZGVidWcnIDogJ3RyYWNlJywgLy8g5pqC5pe25YWo6YOo6K6w5b2VXG4gICAgfSk7XG4gICAgcHJpdmF0ZSBjYWNoZUxvZ3MgPSB0cnVlO1xuICAgIHByaXZhdGUgaXNMb2dnaW5nID0gZmFsc2U7XG4gICAgcHJpdmF0ZSBpc1ZlcmJvc2U6IGJvb2xlYW4gPSBmYWxzZTtcblxuICAgIC8vIOi/m+W6pueuoeeQhuebuOWFs1xuICAgIHByaXZhdGUgY3VycmVudFNwaW5uZXI6IE9yYSB8IG51bGwgPSBudWxsO1xuICAgIHByaXZhdGUgcHJvZ3Jlc3NNb2RlOiBib29sZWFuID0gZmFsc2U7XG4gICAgcHJpdmF0ZSBsYXN0UHJvZ3Jlc3NNZXNzYWdlOiBzdHJpbmcgPSAnJztcbiAgICBwcml2YXRlIHByb2dyZXNzU3RhcnRUaW1lOiBudW1iZXIgPSAwO1xuXG4gICAgLy8g5Y676YeN5o6n5Yi277yI5o6n5Yi25Y+w6Ziy5oqW5LiO6YeN5aSN5oqR5Yi277yJXG4gICAgcHJpdmF0ZSBsYXN0UHJpbnRUeXBlPzogSUNvbnNvbGVUeXBlO1xuICAgIHByaXZhdGUgbGFzdFByaW50TWVzc2FnZT86IHN0cmluZztcbiAgICBwcml2YXRlIGxhc3RQcmludFRpbWUgPSAwO1xuICAgIHByaXZhdGUgZHVwbGljYXRlU3VwcHJlc3NXaW5kb3dNcyA9IDgwMDtcblxuICAgIF9pbml0ID0gZmFsc2U7XG5cbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgLy8g5Yid5aeL5YyWIGNvbnNvbGEg5a6e5L6LXG4gICAgICAgIHRoaXMuY29uc29sYSA9IGNvbnNvbGEuY3JlYXRlKHtcbiAgICAgICAgICAgIGxldmVsOiBwcm9jZXNzLmVudi5ERUJVRyA9PT0gJ3RydWUnIHx8IHByb2Nlc3MuYXJndi5pbmNsdWRlcygnLS1kZWJ1ZycpID8gNCA6IDMsXG4gICAgICAgICAgICBmb3JtYXRPcHRpb25zOiB7XG4gICAgICAgICAgICAgICAgY29sb3JzOiB0cnVlLFxuICAgICAgICAgICAgICAgIGNvbXBhY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgIGRhdGU6IGZhbHNlXG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIC8vIOajgOafpeaYr+WQpuWQr+eUqOivpue7huaooeW8j1xuICAgICAgICB0aGlzLmlzVmVyYm9zZSA9IHByb2Nlc3MuZW52LkRFQlVHID09PSAndHJ1ZScgfHwgcHJvY2Vzcy5hcmd2LmluY2x1ZGVzKCctLWRlYnVnJyk7XG4gICAgfVxuXG4gICAgcHVibGljIGluaXQobG9nRGVzdDogc3RyaW5nLCBjYWNoZUxvZ3MgPSBmYWxzZSkge1xuICAgICAgICBpZiAodGhpcy5faW5pdCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIOWFvOWuueWPr+iDveWtmOWcqOWkmuS4quWQjOagt+iHquWumuS5iSBjb25zb2xlIOeahOWkhOeQhlxuICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgIGlmIChjb25zb2xlLl9fcmF3Q29uc29sZSkge1xuICAgICAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICAgICAgcmF3Q29uc29sZSA9IGNvbnNvbGUuX19yYXdDb25zb2xlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmF3Q29uc29sZSA9IGNvbnNvbGU7XG4gICAgICAgIH1cbiAgICAgICAgLy8gQHRzLWlnbm9yZSDmiYvliqjnu6fmib8gY29uc29sZVxuICAgICAgICB0aGlzLl9fcHJvdG9fXy5fX3Byb3RvX18gPSByYXdDb25zb2xlO1xuXG4gICAgICAgIHRoaXMubG9nRGVzdCA9IGxvZ0Rlc3Q7XG4gICAgICAgIHRoaXMuY2FjaGVMb2dzID0gY2FjaGVMb2dzO1xuXG4gICAgICAgIHRoaXMuX2luaXQgPSB0cnVlO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOW8gOWni+iusOW9lei1hOa6kOWvvOWFpeaXpeW/l1xuICAgICAqICovXG4gICAgcHVibGljIHJlY29yZChsb2dEZXN0Pzogc3RyaW5nKSB7XG4gICAgICAgIGlmICh0aGlzLl9zdGFydCkge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKCdDb25zb2xlIGlzIGFscmVhZHkgcmVjb3JkaW5nIGxvZ3MuJyk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgbG9nRGVzdCAmJiAodGhpcy5sb2dEZXN0ID0gbG9nRGVzdCk7XG4gICAgICAgIGlmICghdGhpcy5sb2dEZXN0KSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdsb2dEZXN0IGlzIHJlcXVpcmVkJyk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBpZiAoZ2xvYmFsVGhpcy5jb25zb2xlLnN3aXRjaENvbnNvbGUpIHtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGdsb2JhbFRoaXMuY29uc29sZS5zd2l0Y2hDb25zb2xlKHRoaXMpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5waW5vLmZsdXNoKCk7IC8vIEZpbmlzaCBwcmV2aW91cyB3cml0ZXNcblxuICAgICAgICAvLyBSZXNldCBwaW5vIHVzaW5nIG5ldyBsb2cgZGVzdGluYXRpb25cbiAgICAgICAgdGhpcy5waW5vID0gcGlubyh7XG4gICAgICAgICAgICBsZXZlbDogcHJvY2Vzcy5lbnYuREVCVUcgPT09ICd0cnVlJyB8fCBwcm9jZXNzLmFyZ3YuaW5jbHVkZXMoJy0tZGVidWcnKVxuICAgICAgICAgICAgICAgID8gJ2RlYnVnJyA6ICd0cmFjZScsIC8vIOaaguaXtuWFqOmDqOiusOW9lVxuICAgICAgICAgICAgdHJhbnNwb3J0OiB7XG4gICAgICAgICAgICAgICAgdGFyZ2V0czogW1xuICAgICAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXQ6ICdwaW5vLXRyYW5zcG9ydC1yb3RhdGluZy1maWxlJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIG9wdGlvbnM6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBkaXI6IHRoaXMubG9nRGVzdCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBmaWxlbmFtZTogJ2NvY29zJyxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBlbmFibGVkOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHNpemU6ICcxTScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaW50ZXJ2YWw6ICcxZCcsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29tcHJlc3M6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaW1tdXRhYmxlOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldGVudGlvbkRheXM6IDMwLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbXByZXNzaW9uT3B0aW9uczogeyBsZXZlbDogNiwgc3RyYXRlZ3k6IDAgfSxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBlcnJvckxvZ0ZpbGU6IGpvaW4odGhpcy5sb2dEZXN0LCAnZXJyb3JzLmxvZycpLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRpbWVzdGFtcEZvcm1hdDogJ2lzbycsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgc2tpcFByZXR0eTogZmFsc2UsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZXJyb3JGbHVzaEludGVydmFsTXM6IDEwMDAsXG4gICAgICAgICAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgdGhpcy5fc3RhcnQgPSB0cnVlO1xuXG4gICAgICAgIC8vIEB0cy1pZ25vcmUg5bCG5aSE55CG6L+H55qE57un5om/6IeqIGNvbnNvbGUg55qE5paw5a+56LGh6LWL57uZIHdpbmRvd3NcbiAgICAgICAgLy8g5L+d5a2Y5Y6f5aeLIGNvbnNvbGUg5byV55So77yM5Lul5L6/5YW25LuW5qih5Z2X5Y+v5Lul6K6/6Zeu5Y6f5aeLIGNvbnNvbGUg6YG/5YWN5q275b6q546vXG4gICAgICAgICh0aGlzIGFzIGFueSkuX19yYXdDb25zb2xlID0gcmF3Q29uc29sZTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBnbG9iYWxUaGlzLmNvbnNvbGUgPSB0aGlzO1xuICAgICAgICByYXdDb25zb2xlLmRlYnVnKGBTdGFydCByZWNvcmQgbG9nIGluIHtmaWxlKCR7dGhpcy5sb2dEZXN0fSl9YCk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5YGc5q2i6K6w5b2VXG4gICAgICovXG4gICAgcHVibGljIHN0b3BSZWNvcmQoKSB7XG4gICAgICAgIGlmICghdGhpcy5fc3RhcnQpIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybignQ29uc29sZSBpcyBub3QgcmVjb3JkaW5nIGxvZ3MuJyk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgcmF3Q29uc29sZS5kZWJ1ZyhgU3RvcCByZWNvcmQgYXNzZXQtZGIgbG9nLiB7ZmlsZSgke3RoaXMubG9nRGVzdH0pfWApO1xuICAgICAgICAvLyBAdHMtaWdub3JlIOWwhuWkhOeQhui/h+eahOe7p+aJv+iHqiBjb25zb2xlIOeahOaWsOWvueixoei1i+e7mSB3aW5kb3dzXG4gICAgICAgIGdsb2JhbFRoaXMuY29uc29sZSA9IHJhd0NvbnNvbGU7XG4gICAgICAgIHRoaXMuX3N0YXJ0ID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tIOmHjeWGmSBjb25zb2xlIOebuOWFs+aWueazlSAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5cbiAgICAvKipcbiAgICAgKiDlsIblj4LmlbDmlbDnu4TmoLzlvI/ljJbkuLrmtojmga/lrZfnrKbkuLJcbiAgICAgKiDmlK/mjIEgRXJyb3Ig5a+56LGh44CB5aSa5Liq5Y+C5pWw562JXG4gICAgICovXG4gICAgcHJpdmF0ZSBfZm9ybWF0TWVzc2FnZSguLi5hcmdzOiBhbnlbXSk6IHN0cmluZyB7XG4gICAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgcmV0dXJuICcnO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5aaC5p6c56ys5LiA5Liq5Y+C5pWw5pivIEVycm9y77yM54m55q6K5aSE55CGXG4gICAgICAgIGlmIChhcmdzWzBdIGluc3RhbmNlb2YgRXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yID0gYXJnc1swXTtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGVycm9yLnN0YWNrIHx8IGVycm9yLm1lc3NhZ2UgfHwgU3RyaW5nKGVycm9yKTtcbiAgICAgICAgICAgIC8vIOWmguaenOacieWFtuS7luWPguaVsO+8jOS5n+WMheWQq+i/m+WOu1xuICAgICAgICAgICAgaWYgKGFyZ3MubGVuZ3RoID4gMSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IG90aGVyQXJncyA9IGFyZ3Muc2xpY2UoMSkubWFwKGFyZyA9PiBTdHJpbmcoYXJnKSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIFtlcnJvck1lc3NhZ2UsIC4uLm90aGVyQXJnc10uam9pbignICcpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIGVycm9yTWVzc2FnZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOaJgOacieWPguaVsOmDvei9rOaNouS4uuWtl+espuS4suW5tui/nuaOpVxuICAgICAgICByZXR1cm4gYXJncy5tYXAoYXJnID0+IFN0cmluZyhhcmcpKS5qb2luKCcgJyk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog6YCa55So55qE5pel5b+X6K6w5b2V5pa55rOVXG4gICAgICogQHBhcmFtIHR5cGUg5pel5b+X57G75Z6LXG4gICAgICogQHBhcmFtIGFyZ3Mg5pel5b+X5Y+C5pWwXG4gICAgICovXG4gICAgcHJpdmF0ZSBfbG9nTWVzc2FnZSh0eXBlOiBJQ29uc29sZVR5cGUsIC4uLmFyZ3M6IGFueVtdKTogdm9pZCB7XG4gICAgICAgIGlmICh0aGlzLmlzTG9nZ2luZykge1xuICAgICAgICAgICAgLy8g5aaC5p6c5q2j5Zyo6K6w5b2V5pel5b+X77yM55u05o6l6L+U5Zue77yM6YG/5YWN5q275b6q546vXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8g6Ziy5q2i6YCS5b2S6LCD55SoXG4gICAgICAgIHRoaXMuaXNMb2dnaW5nID0gdHJ1ZTtcblxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgbWVzc2FnZSA9IHRoaXMuX2Zvcm1hdE1lc3NhZ2UoLi4uYXJncyk7XG4gICAgICAgICAgICB0aGlzLl9oYW5kbGVQcm9ncmVzc01lc3NhZ2UodHlwZSwgbWVzc2FnZSk7XG5cbiAgICAgICAgICAgIGlmICh0aGlzLl9zdGFydCkge1xuICAgICAgICAgICAgICAgIHRoaXMuc2F2ZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgLy8g5aaC5p6c5pel5b+X6K6w5b2V6L+H56iL5Lit5Ye66ZSZ77yM5L2/55So5Y6f5aeLIGNvbnNvbGUg6L6T5Ye677yM6YG/5YWN5q275b6q546vXG4gICAgICAgICAgICAvLyDkuI3og73kvb/nlKggbmV3Q29uc29sZS5lcnJvcu+8jOWboOS4uumCo+S8muWGjeasoeinpuWPkei/meS4qua1geeoi1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCByYXdDb25zb2xlID0gKGdsb2JhbFRoaXMgYXMgYW55KS5jb25zb2xlPy5fX3Jhd0NvbnNvbGUgfHwgcmVxdWlyZSgnY29uc29sZScpO1xuICAgICAgICAgICAgICAgIHJhd0NvbnNvbGUuZXJyb3IoJ1tOZXdDb25zb2xlXSBFcnJvciBpbiBfbG9nTWVzc2FnZTonLCBlcnJvcik7XG4gICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICAvLyDlpoLmnpzov57ljp/lp4sgY29uc29sZSDpg73lpLHotKXkuobvvIzlv73nlaXvvIjpgb/lhY3ml6DpmZDlvqrnjq/vvIlcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgICAgIC8vIOW/hemhu+WcqCBmaW5hbGx5IOS4remHjee9ruagh+W/l++8jOehruS/neWNs+S9v+WHuumUmeS5n+iDvemHjee9rlxuICAgICAgICAgICAgdGhpcy5pc0xvZ2dpbmcgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBsb2coLi4uYXJnczogYW55W10pIHtcbiAgICAgICAgdGhpcy5fbG9nTWVzc2FnZSgnbG9nJywgLi4uYXJncyk7XG4gICAgfVxuXG4gICAgcHVibGljIGluZm8oLi4uYXJnczogYW55W10pIHtcbiAgICAgICAgdGhpcy5fbG9nTWVzc2FnZSgnaW5mbycsIC4uLmFyZ3MpO1xuICAgIH1cblxuICAgIHB1YmxpYyBzdWNjZXNzKC4uLmFyZ3M6IGFueVtdKSB7XG4gICAgICAgIHRoaXMuX2xvZ01lc3NhZ2UoJ3N1Y2Nlc3MnLCAuLi5hcmdzKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgcmVhZHkoLi4uYXJnczogYW55W10pIHtcbiAgICAgICAgdGhpcy5fbG9nTWVzc2FnZSgncmVhZHknLCAuLi5hcmdzKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgc3RhcnQoLi4uYXJnczogYW55W10pIHtcbiAgICAgICAgdGhpcy5fbG9nTWVzc2FnZSgnc3RhcnQnLCAuLi5hcmdzKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZXJyb3IoLi4uYXJnczogYW55W10pIHtcbiAgICAgICAgdGhpcy5fbG9nTWVzc2FnZSgnZXJyb3InLCAuLi5hcmdzKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgd2FybiguLi5hcmdzOiBhbnlbXSkge1xuICAgICAgICB0aGlzLl9sb2dNZXNzYWdlKCd3YXJuJywgLi4uYXJncyk7XG4gICAgfVxuXG4gICAgcHVibGljIGRlYnVnKC4uLmFyZ3M6IGFueVtdKSB7XG4gICAgICAgIHRoaXMuX2xvZ01lc3NhZ2UoJ2RlYnVnJywgLi4uYXJncyk7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5aSE55CG6L+b5bqm5raI5oGv5pi+56S6XG4gICAgICovXG4gICAgcHJpdmF0ZSBfaGFuZGxlUHJvZ3Jlc3NNZXNzYWdlKHR5cGU6IElDb25zb2xlVHlwZSwgbWVzc2FnZTogc3RyaW5nKSB7XG4gICAgICAgIC8vIOWmguaenOaYr+mUmeivr+aIluitpuWRiu+8jOaAu+aYr+aYvuekulxuICAgICAgICBpZiAodHlwZSA9PT0gJ2Vycm9yJykge1xuICAgICAgICAgICAgdGhpcy5fc3RvcFByb2dyZXNzKCk7XG4gICAgICAgICAgICB0aGlzLl9wcmludE9uY2UodHlwZSwgbWVzc2FnZSk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICAvLyDlnKjov5vluqbmqKHlvI/kuIvvvIzkvb/nlKggb3JhIOaYvuekulxuICAgICAgICBpZiAodGhpcy5wcm9ncmVzc01vZGUpIHtcbiAgICAgICAgICAgIHRoaXMuX3VwZGF0ZVByb2dyZXNzKG1lc3NhZ2UpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgLy8g6Z2e6L+b5bqm5qih5byP77yM5q2j5bi45pi+56S6XG4gICAgICAgICAgICB0aGlzLl9wcmludE9uY2UodHlwZSwgbWVzc2FnZSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmjqfliLblj7DovpPlh7rljrvph43kuI7pmLLmipZcbiAgICAgKi9cbiAgICBwcml2YXRlIF9wcmludE9uY2UodHlwZTogSUNvbnNvbGVUeXBlLCBtZXNzYWdlOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3Qgbm93ID0gRGF0ZS5ub3coKTtcbiAgICAgICAgaWYgKHRoaXMubGFzdFByaW50VHlwZSA9PT0gdHlwZSAmJiB0aGlzLmxhc3RQcmludE1lc3NhZ2UgPT09IG1lc3NhZ2UgJiYgKG5vdyAtIHRoaXMubGFzdFByaW50VGltZSkgPCB0aGlzLmR1cGxpY2F0ZVN1cHByZXNzV2luZG93TXMpIHtcbiAgICAgICAgICAgIC8vIOWcqOaXtumXtOeql+WPo+WGheeahOmHjeWkjea2iOaBr+S4jeWGjeaJk+WNsO+8jOmBv+WFjeWIt+Wxj1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubGFzdFByaW50VHlwZSA9IHR5cGU7XG4gICAgICAgIHRoaXMubGFzdFByaW50TWVzc2FnZSA9IG1lc3NhZ2U7XG4gICAgICAgIHRoaXMubGFzdFByaW50VGltZSA9IG5vdztcbiAgICAgICAgXG4gICAgICAgIC8vIOaOp+WItuWPsOi+k+WHuu+8muS/neeVmSBBTlNJIOi9rOS5ieegge+8iOeUqOS6juW9qeiJsuaYvuekuu+8iVxuICAgICAgICAvLyDkvb/nlKggdHJ5LWNhdGNoIOWMheijuSBjb25zb2xhIOiwg+eUqO+8jOmBv+WFjSBjb25zb2xhIOWGhemDqOmUmeivr+inpuWPkeWFqOWxgOmUmeivr+WkhOeQhuWZqOWvvOiHtOatu+W+queOr1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgdGhpcy5jb25zb2xhW3R5cGVdKG1lc3NhZ2UpO1xuICAgICAgICB9IGNhdGNoIChjb25zb2xhRXJyb3IpIHtcbiAgICAgICAgICAgIC8vIOWmguaenCBjb25zb2xhIOiwg+eUqOWksei0pe+8jOS9v+eUqOWOn+WniyBjb25zb2xlIOi+k+WHuu+8jOmBv+WFjeatu+W+queOr1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCByYXdDb25zb2xlID0gKGdsb2JhbFRoaXMgYXMgYW55KS5jb25zb2xlPy5fX3Jhd0NvbnNvbGUgfHwgcmVxdWlyZSgnY29uc29sZScpO1xuICAgICAgICAgICAgICAgIHJhd0NvbnNvbGUuZXJyb3IoJ1tOZXdDb25zb2xlXSBGYWlsZWQgdG8gbG9nIHRvIGNvbnNvbGE6JywgY29uc29sYUVycm9yKTtcbiAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIC8vIOWmguaenOi/nuWOn+WniyBjb25zb2xlIOmDveWksei0peS6hu+8jOW/veeVpe+8iOmBv+WFjeaXoOmZkOW+queOr++8iVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIFxuICAgICAgICAvLyDmlofku7bml6Xlv5fvvJrljrvpmaQgQU5TSSDovazkuYnnoIHvvIjpgb/lhY3ml6Xlv5fmlofku7bkuK3lh7rnjrDkubHnoIHvvIlcbiAgICAgICAgY29uc3QgY2xlYW5NZXNzYWdlID0gc3RyaXBBbnNpKG1lc3NhZ2UpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VzLnB1c2goe1xuICAgICAgICAgICAgdHlwZSxcbiAgICAgICAgICAgIHZhbHVlOiBjbGVhbk1lc3NhZ2UsXG4gICAgICAgIH0pO1xuXG4gICAgICAgIC8vIOS9v+eUqCB0cnktY2F0Y2gg5YyF6KO5IHBpbm8g6LCD55So77yM6YG/5YWNIHBpbm8g5YaF6YOo6ZSZ6K+v6Kem5Y+R5YWo5bGA6ZSZ6K+v5aSE55CG5Zmo5a+86Ie05q275b6q546vXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBzd2l0Y2ggKHR5cGUpIHtcbiAgICAgICAgICAgICAgICBjYXNlICdkZWJ1Zyc6XG4gICAgICAgICAgICAgICAgICAgIHRoaXMucGluby5kZWJ1ZyhjbGVhbk1lc3NhZ2UpO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlICdsb2cnOlxuICAgICAgICAgICAgICAgICAgICB0aGlzLnBpbm8uaW5mbyhjbGVhbk1lc3NhZ2UpO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlICd3YXJuJzpcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5waW5vLndhcm4oY2xlYW5NZXNzYWdlKTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSAnZXJyb3InOlxuICAgICAgICAgICAgICAgICAgICB0aGlzLnBpbm8uZXJyb3IoY2xlYW5NZXNzYWdlKTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSAnaW5mbyc6XG4gICAgICAgICAgICAgICAgICAgIHRoaXMucGluby5pbmZvKGNsZWFuTWVzc2FnZSk7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgJ3N1Y2Nlc3MnOlxuICAgICAgICAgICAgICAgICAgICB0aGlzLnBpbm8uaW5mbyhjbGVhbk1lc3NhZ2UpO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlICdyZWFkeSc6XG4gICAgICAgICAgICAgICAgICAgIHRoaXMucGluby5pbmZvKGNsZWFuTWVzc2FnZSk7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgJ3N0YXJ0JzpcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5waW5vLmluZm8oY2xlYW5NZXNzYWdlKTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gY2F0Y2ggKHBpbm9FcnJvcikge1xuICAgICAgICAgICAgLy8g5aaC5p6cIHBpbm8g6LCD55So5aSx6LSl77yM5L2/55So5Y6f5aeLIGNvbnNvbGUg6L6T5Ye677yM6YG/5YWN5q275b6q546vXG4gICAgICAgICAgICAvLyDkuI3og73kvb/nlKggbmV3Q29uc29sZS5lcnJvcu+8jOWboOS4uumCo+S8muWGjeasoeinpuWPkei/meS4qua1geeoi1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCByYXdDb25zb2xlID0gKGdsb2JhbFRoaXMgYXMgYW55KS5jb25zb2xlPy5fX3Jhd0NvbnNvbGUgfHwgcmVxdWlyZSgnY29uc29sZScpO1xuICAgICAgICAgICAgICAgIHJhd0NvbnNvbGUuZXJyb3IoJ1tOZXdDb25zb2xlXSBGYWlsZWQgdG8gbG9nIHRvIHBpbm86JywgcGlub0Vycm9yKTtcbiAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIC8vIOWmguaenOi/nuWOn+WniyBjb25zb2xlIOmDveWksei0peS6hu+8jOW/veeVpe+8iOmBv+WFjeaXoOmZkOW+queOr++8iVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5byA5aeL6L+b5bqm5qih5byPXG4gICAgICovXG4gICAgcHVibGljIHN0YXJ0UHJvZ3Jlc3MoX2luaXRpYWxNZXNzYWdlOiBzdHJpbmcgPSAnUHJvY2Vzc2luZy4uLicpIHtcbiAgICAgICAgLy8gdGhpcy5wcm9ncmVzc01vZGUgPSB0cnVlO1xuICAgICAgICAvLyB0aGlzLmxhc3RQcm9ncmVzc01lc3NhZ2UgPSBpbml0aWFsTWVzc2FnZTtcblxuICAgICAgICAvLyB0cnkge1xuICAgICAgICAvLyAgICAgdGhpcy5jdXJyZW50U3Bpbm5lciA9IG9yYSh7XG4gICAgICAgIC8vICAgICAgICAgdGV4dDogaW5pdGlhbE1lc3NhZ2UsXG4gICAgICAgIC8vICAgICAgICAgc3Bpbm5lcjogJ2RvdHMnLFxuICAgICAgICAvLyAgICAgICAgIGNvbG9yOiAnYmx1ZSdcbiAgICAgICAgLy8gICAgIH0pLnN0YXJ0KCk7XG4gICAgICAgIC8vIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgIC8vICAgICAvLyDlpoLmnpwgb3JhIOWvvOWFpeWksei0pe+8jOWbnumAgOWIsOeugOWNleeahOaWh+acrOaYvuekulxuICAgICAgICAvLyAgICAgY29uc29sZS5sb2coYOKPsyAke2luaXRpYWxNZXNzYWdlfWApO1xuICAgICAgICAvLyAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgIC8vIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmm7TmlrDov5vluqbmtojmga9cbiAgICAgKi9cbiAgICBwcml2YXRlIF91cGRhdGVQcm9ncmVzcyhtZXNzYWdlOiBzdHJpbmcpIHtcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudFNwaW5uZXIpIHtcbiAgICAgICAgICAgIHRoaXMubGFzdFByb2dyZXNzTWVzc2FnZSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRTcGlubmVyLnRleHQgPSBtZXNzYWdlO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5YGc5q2i6L+b5bqm5qih5byPXG4gICAgICovXG4gICAgcHVibGljIHN0b3BQcm9ncmVzcyhzdWNjZXNzOiBib29sZWFuID0gdHJ1ZSwgZmluYWxNZXNzYWdlPzogc3RyaW5nKSB7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRTcGlubmVyKSB7XG4gICAgICAgICAgICBjb25zdCBtZXNzYWdlID0gZmluYWxNZXNzYWdlIHx8IHRoaXMubGFzdFByb2dyZXNzTWVzc2FnZTtcbiAgICAgICAgICAgIGlmIChzdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5jdXJyZW50U3Bpbm5lci5zdWNjZWVkKG1lc3NhZ2UpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICB0aGlzLmN1cnJlbnRTcGlubmVyLmZhaWwobWVzc2FnZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRTcGlubmVyID0gbnVsbDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIOWmguaenOayoeaciSBzcGlubmVy77yM5L2/55So566A5Y2V55qE5paH5pys5pi+56S6XG4gICAgICAgICAgICBjb25zdCBtZXNzYWdlID0gZmluYWxNZXNzYWdlIHx8IHRoaXMubGFzdFByb2dyZXNzTWVzc2FnZTtcbiAgICAgICAgICAgIGlmIChzdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coYOKchSAke21lc3NhZ2V9YCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGDinYwgJHttZXNzYWdlfWApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMucHJvZ3Jlc3NNb2RlID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5YGc5q2i5b2T5YmN6L+b5bqm77yI5LiN5pi+56S65oiQ5YqfL+Wksei0peeKtuaAge+8iVxuICAgICAqL1xuICAgIHByaXZhdGUgX3N0b3BQcm9ncmVzcygpIHtcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudFNwaW5uZXIpIHtcbiAgICAgICAgICAgIHRoaXMuY3VycmVudFNwaW5uZXIuc3RvcCgpO1xuICAgICAgICAgICAgdGhpcy5jdXJyZW50U3Bpbm5lciA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5wcm9ncmVzc01vZGUgPSBmYWxzZTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGFzeW5jIHNhdmUoKSB7XG4gICAgICAgIGlmICghdGhpcy5fc3RhcnQgfHwgIXRoaXMubWVzc2FnZXMubGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCF0aGlzLmNhY2hlTG9ncykge1xuICAgICAgICAgICAgdGhpcy5tZXNzYWdlcy5zaGlmdCgpOyAvLyBwb3AgZmlyc3QgbWVzc2FnZVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgdHJhY2tNZW1vcnlTdGFydChuYW1lOiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgaGVhcFVzZWQgPSBwcm9jZXNzLm1lbW9yeVVzYWdlKCkuaGVhcFVzZWQ7XG4gICAgICAgIHRoaXMubWVtb3J5VHJhY2tNYXAuc2V0KG5hbWUsIGhlYXBVc2VkKTtcbiAgICAgICAgcmV0dXJuIGhlYXBVc2VkO1xuICAgIH1cblxuICAgIHRyYWNrTWVtb3J5RW5kKG5hbWU6IHN0cmluZywgX291dHB1dCA9IHRydWUpIHtcbiAgICAgICAgLy8gVE9ETyB0ZXN0XG4gICAgICAgIC8vIGNvbnN0IHN0YXJ0ID0gdGhpcy5tZW1vcnlUcmFja01hcC5nZXQobmFtZSk7XG4gICAgICAgIC8vIGlmICghc3RhcnQpIHtcbiAgICAgICAgLy8gICAgIHJldHVybiAwO1xuICAgICAgICAvLyB9XG4gICAgICAgIC8vIGNvbnN0IGhlYXBVc2VkID0gcHJvY2Vzcy5tZW1vcnlVc2FnZSgpLmhlYXBVc2VkO1xuICAgICAgICAvLyB0aGlzLm1lbW9yeVRyYWNrTWFwLmRlbGV0ZShuYW1lKTtcbiAgICAgICAgLy8gY29uc3QgcmVzID0gaGVhcFVzZWQgLSBzdGFydDtcbiAgICAgICAgLy8gaWYgKG91dHB1dCkge1xuICAgICAgICAvLyAgICAgLy8g5pWw5YC86L+H5bCP5pe25LiN6L6T5Ye677yM5rKh5pyJ57uf6K6h5oSP5LmJXG4gICAgICAgIC8vICAgICByZXMgPiAxMDI0ICogMTAyNCAmJiBjb25zb2xlLmRlYnVnKGBbQXNzZXRzIE1lbW9yeSB0cmFja106ICR7bmFtZX0gc3RhcnQ6JHtmb3JtYXRlQnl0ZXMoc3RhcnQpfSwgZW5kICR7Zm9ybWF0ZUJ5dGVzKGhlYXBVc2VkKX0sIGluY3JlYXNlOiAke2Zvcm1hdGVCeXRlcyhyZXMpfWApO1xuICAgICAgICAvLyAgICAgcmV0dXJuIG91dHB1dDtcbiAgICAgICAgLy8gfVxuICAgICAgICAvLyByZXR1cm4gcmVzO1xuICAgIH1cblxuICAgIHRyYWNrVGltZVN0YXJ0KG1lc3NhZ2U6IHN0cmluZywgdGltZT86IG51bWJlcikge1xuICAgICAgICBpZiAodGhpcy50cmFja1RpbWVTdGFydE1hcC5oYXMobWVzc2FnZSkpIHtcbiAgICAgICAgICAgIHRoaXMudHJhY2tUaW1lU3RhcnRNYXAuZGVsZXRlKG1lc3NhZ2UpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudHJhY2tUaW1lU3RhcnRNYXAuc2V0KG1lc3NhZ2UsIHRpbWUgfHwgRGF0ZS5ub3coKSk7XG4gICAgfVxuXG4gICAgdHJhY2tUaW1lRW5kKG1lc3NhZ2U6IHN0cmluZywgb3B0aW9uczogdHJhY2tUaW1lRW5kT3B0aW9ucyA9IHt9LCB0aW1lPzogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAgICAgY29uc3QgcmVjb3JkVGltZSA9IHRoaXMudHJhY2tUaW1lU3RhcnRNYXAuZ2V0KG1lc3NhZ2UpO1xuICAgICAgICBpZiAoIXJlY29yZFRpbWUpIHtcbiAgICAgICAgICAgIHRoaXMuZGVidWcoYHRyYWNrVGltZUVuZCBmYWlsZWQhIENhbiBub3QgZmluZCB0aGUgdHJhY2sgdGltZSAke21lc3NhZ2V9IHN0YXJ0YCk7XG4gICAgICAgICAgICByZXR1cm4gMDtcbiAgICAgICAgfVxuICAgICAgICB0aW1lID0gdGltZSB8fCBEYXRlLm5vdygpO1xuICAgICAgICBjb25zdCBkdXJUaW1lID0gdGltZSAtIHJlY29yZFRpbWU7XG4gICAgICAgIGNvbnN0IGxhYmVsID0gdHlwZW9mIG9wdGlvbnMubGFiZWwgPT09ICdzdHJpbmcnID8gaTE4bi50cmFuc0kxOG5OYW1lKG9wdGlvbnMubGFiZWwpIDogbWVzc2FnZTtcbiAgICAgICAgdGhpcy5kZWJ1ZyhsYWJlbCArIGAgKCR7ZHVyVGltZX1tcylgKTtcbiAgICAgICAgdGhpcy50cmFja1RpbWVTdGFydE1hcC5kZWxldGUobWVzc2FnZSk7XG4gICAgICAgIHJldHVybiBkdXJUaW1lO1xuICAgIH1cblxuICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLSDmnoTlu7rnm7jlhbPkvr/mjbfmlrnms5UgLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuXG4gICAgLyoqXG4gICAgICog5pi+56S65p6E5bu65byA5aeL5L+h5oGvXG4gICAgICovXG4gICAgcHVibGljIGJ1aWxkU3RhcnQocGxhdGZvcm06IHN0cmluZykge1xuICAgICAgICB0aGlzLnN0YXJ0KGDwn5qAIFN0YXJ0aW5nIGJ1aWxkIGZvciAke3BsYXRmb3JtfWApO1xuICAgICAgICB0aGlzLmluZm8oYPCfk4sgRGV0YWlsZWQgbG9ncyB3aWxsIGJlIHNhdmVkIHRvIGxvZyBmaWxlYCk7XG4gICAgICAgIHRoaXMuc3RhcnRQcm9ncmVzcyhgQnVpbGRpbmcgJHtwbGF0Zm9ybX0uLi5gKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmmL7npLrmnoTlu7rlrozmiJDkv6Hmga9cbiAgICAgKi9cbiAgICBwdWJsaWMgYnVpbGRDb21wbGV0ZShwbGF0Zm9ybTogc3RyaW5nLCBkdXJhdGlvbjogc3RyaW5nLCBzdWNjZXNzOiBib29sZWFuID0gdHJ1ZSkge1xuICAgICAgICB0aGlzLnN0b3BQcm9ncmVzcyhzdWNjZXNzKTtcbiAgICAgICAgaWYgKHN1Y2Nlc3MpIHtcbiAgICAgICAgICAgIHRoaXMuc3VjY2Vzcyhg4pyFIEJ1aWxkIGNvbXBsZXRlZCBzdWNjZXNzZnVsbHkgZm9yICR7cGxhdGZvcm19IGluICR7ZHVyYXRpb259YCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmVycm9yKGDinYwgQnVpbGQgZmFpbGVkIGZvciAke3BsYXRmb3JtfSBhZnRlciAke2R1cmF0aW9ufWApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5pi+56S65o+S5Lu25Lu75Yqh5L+h5oGvXG4gICAgICovXG4gICAgcHVibGljIHBsdWdpblRhc2socGtnTmFtZTogc3RyaW5nLCBmdW5jTmFtZTogc3RyaW5nLCBzdGF0dXM6ICdzdGFydCcgfCAnY29tcGxldGUnIHwgJ2Vycm9yJywgZHVyYXRpb24/OiBzdHJpbmcpIHtcbiAgICAgICAgY29uc3QgcGx1Z2luSW5mbyA9IGAke3BrZ05hbWV9OiR7ZnVuY05hbWV9YDtcbiAgICAgICAgc3dpdGNoIChzdGF0dXMpIHtcbiAgICAgICAgICAgIGNhc2UgJ3N0YXJ0JzpcbiAgICAgICAgICAgICAgICB0aGlzLmluZm8oYPCflKcgJHtwbHVnaW5JbmZvfSBzdGFydGluZy4uLmApO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSAnY29tcGxldGUnOlxuICAgICAgICAgICAgICAgIHRoaXMuc3VjY2Vzcyhg4pyFICR7cGx1Z2luSW5mb30gY29tcGxldGVkJHtkdXJhdGlvbiA/IGAgaW4gJHtkdXJhdGlvbn1gIDogJyd9YCk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlICdlcnJvcic6XG4gICAgICAgICAgICAgICAgdGhpcy5lcnJvcihg4p2MICR7cGx1Z2luSW5mb30gZmFpbGVkYCk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmmL7npLrov5vluqbkv6Hmga/vvIjlnKjov5vluqbmqKHlvI/kuIvmm7TmlrDvvIzlkKbliJnmraPluLjmmL7npLrvvIlcbiAgICAgKi9cbiAgICBwdWJsaWMgcHJvZ3Jlc3MobWVzc2FnZTogc3RyaW5nLCBjdXJyZW50OiBudW1iZXIsIHRvdGFsOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3QgcGVyY2VudGFnZSA9IE1hdGgucm91bmQoKGN1cnJlbnQgLyB0b3RhbCkgKiAxMDApO1xuICAgICAgICBjb25zdCBwcm9ncmVzc0JhciA9IHRoaXMuY3JlYXRlUHJvZ3Jlc3NCYXIocGVyY2VudGFnZSk7XG4gICAgICAgIGNvbnN0IHByb2dyZXNzTWVzc2FnZSA9IGAke3Byb2dyZXNzQmFyfSAke3BlcmNlbnRhZ2V9JSAtICR7bWVzc2FnZX1gO1xuXG4gICAgICAgIGlmICh0aGlzLnByb2dyZXNzTW9kZSkge1xuICAgICAgICAgICAgdGhpcy5fdXBkYXRlUHJvZ3Jlc3MocHJvZ3Jlc3NNZXNzYWdlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuaW5mbyhwcm9ncmVzc01lc3NhZ2UpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5Yib5bu66L+b5bqm5p2hXG4gICAgICovXG4gICAgcHJpdmF0ZSBjcmVhdGVQcm9ncmVzc0JhcihwZXJjZW50YWdlOiBudW1iZXIsIHdpZHRoOiBudW1iZXIgPSAyMCk6IHN0cmluZyB7XG4gICAgICAgIGNvbnN0IGZpbGxlZCA9IE1hdGgucm91bmQoKHBlcmNlbnRhZ2UgLyAxMDApICogd2lkdGgpO1xuICAgICAgICBjb25zdCBlbXB0eSA9IHdpZHRoIC0gZmlsbGVkO1xuICAgICAgICBjb25zdCBiYXIgPSAn4paIJy5yZXBlYXQoZmlsbGVkKSArICfilpEnLnJlcGVhdChlbXB0eSk7XG4gICAgICAgIHJldHVybiBgWyR7YmFyfV1gO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaYvuekuumYtuauteS/oeaBr1xuICAgICAqL1xuICAgIHB1YmxpYyBzdGFnZShzdGFnZTogc3RyaW5nLCBtZXNzYWdlPzogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IHN0YWdlVGV4dCA9IGBbJHtzdGFnZX1dYDtcbiAgICAgICAgaWYgKG1lc3NhZ2UpIHtcbiAgICAgICAgICAgIHRoaXMuaW5mbyhgJHtzdGFnZVRleHR9ICR7bWVzc2FnZX1gKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuaW5mbyhzdGFnZVRleHQpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICog5pi+56S65Lu75Yqh5byA5aeL77yI5bim6L+b5bqm77yJXG4gICAgICovXG4gICAgcHVibGljIHRhc2tTdGFydCh0YXNrTmFtZTogc3RyaW5nLCBkZXNjcmlwdGlvbj86IHN0cmluZykge1xuICAgICAgICBjb25zdCBtZXNzYWdlID0gZGVzY3JpcHRpb24gPyBgJHt0YXNrTmFtZX06ICR7ZGVzY3JpcHRpb259YCA6IHRhc2tOYW1lO1xuICAgICAgICB0aGlzLnN0YXJ0KGDwn5qAICR7bWVzc2FnZX1gKTtcbiAgICAgICAgdGhpcy5zdGFydFByb2dyZXNzKG1lc3NhZ2UpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOaYvuekuuS7u+WKoeWujOaIkFxuICAgICAqL1xuICAgIHB1YmxpYyB0YXNrQ29tcGxldGUodGFza05hbWU6IHN0cmluZywgc3VjY2VzczogYm9vbGVhbiA9IHRydWUsIGR1cmF0aW9uPzogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IG1lc3NhZ2UgPSBkdXJhdGlvbiA/IGAke3Rhc2tOYW1lfSBjb21wbGV0ZWQgaW4gJHtkdXJhdGlvbn1gIDogYCR7dGFza05hbWV9IGNvbXBsZXRlZGA7XG4gICAgICAgIHRoaXMuc3RvcFByb2dyZXNzKHN1Y2Nlc3MsIG1lc3NhZ2UpO1xuICAgICAgICBpZiAoc3VjY2Vzcykge1xuICAgICAgICAgICAgdGhpcy5zdWNjZXNzKGDinIUgJHttZXNzYWdlfWApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5lcnJvcihg4p2MICR7dGFza05hbWV9IGZhaWxlZGApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFF1ZXJ5IGxvZ3MgLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAgIC8qKlxuICAgICAqIOiOt+WPluacgOi/keeahOaXpeW/l+S/oeaBr1xuICAgICAqL1xuICAgIHB1YmxpYyBxdWVyeUxvZ3MoY291bnQ6IG51bWJlciwgdHlwZT86IElDb25zb2xlVHlwZSk6IHN0cmluZ1tdIHtcbiAgICAgICAgY29uc3QgbWVzc2FnZXM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGZvciAobGV0IGkgPSB0aGlzLm1lc3NhZ2VzLmxlbmd0aCAtIDE7IGkgPj0gMCAmJiBjb3VudCA+IDA7IC0taSkge1xuICAgICAgICAgICAgY29uc3QgbXNnID0gdGhpcy5tZXNzYWdlc1tpXTtcbiAgICAgICAgICAgIGlmICghdHlwZSB8fCBtc2cudHlwZSA9PT0gdHlwZSkge1xuICAgICAgICAgICAgICAgIGlmICh0eXBlKSB7XG4gICAgICAgICAgICAgICAgICAgIG1lc3NhZ2VzLnB1c2goYCR7dHJhbnNsYXRlKG1zZy52YWx1ZSl9YCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgbWVzc2FnZXMucHVzaChgWyR7bXNnLnR5cGUudG9VcHBlckNhc2UoKX1dICR7dHJhbnNsYXRlKG1zZy52YWx1ZSl9YCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIC0tY291bnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgbWVzc2FnZXMucmV2ZXJzZSgpO1xuICAgICAgICByZXR1cm4gbWVzc2FnZXM7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIOa4hemZpOaJgOacieaXpeW/l+S/oeaBr1xuICAgICAqL1xuICAgIHB1YmxpYyBjbGVhckxvZ3MoKTogdm9pZCB7XG4gICAgICAgIHRoaXMubWVzc2FnZXMubGVuZ3RoID0gMDtcbiAgICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRlQnl0ZXMoYnl0ZXM6IG51bWJlcikge1xuICAgIHJldHVybiAoYnl0ZXMgLyAxMDI0IC8gMTAyNCkudG9GaXhlZCgyKSArICdNQic7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0cmFuc1RpbWVUb051bWJlcih0aW1lOiBzdHJpbmcpIHtcbiAgICB0aW1lID0gYmFzZW5hbWUodGltZSwgJy5sb2cnKTtcbiAgICBjb25zdCBpbmZvID0gdGltZS5tYXRjaCgvLShcXGQrKSQvKTtcbiAgICBpZiAoaW5mbykge1xuICAgICAgICBjb25zdCB0aW1lU3RyID0gQXJyYXkuZnJvbSh0aW1lKTtcbiAgICAgICAgdGltZVN0cltpbmZvLmluZGV4IV0gPSAnOic7XG4gICAgICAgIHJldHVybiBuZXcgRGF0ZSh0aW1lU3RyLmpvaW4oJycpKS5nZXRUaW1lKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXcgRGF0ZSgpLmdldFRpbWUoKTtcbn1cblxuZnVuY3Rpb24gdHJhbnNsYXRlKG1zZzogYW55KTogc3RyaW5nIHtcbiAgICBpZiAodHlwZW9mIG1zZyA9PT0gJ3N0cmluZycgJiYgIW1zZy5pbmNsdWRlcygnXFxuJykgfHwgdHlwZW9mIG1zZyA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgcmV0dXJuIFN0cmluZyhtc2cpO1xuICAgIH1cbiAgICBpZiAodHlwZW9mIG1zZyA9PT0gJ3N0cmluZycgJiYgbXNnLmluY2x1ZGVzKCdcXG4nKSkge1xuICAgICAgICByZXR1cm4gdHJhbnNsYXRlKG1zZy5zcGxpdCgnXFxuJykpO1xuICAgIH1cblxuICAgIGlmICh0eXBlb2YgbXNnID09PSAnb2JqZWN0Jykge1xuICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShtc2cpKSB7XG4gICAgICAgICAgICBsZXQgcmVzID0gJyc7XG4gICAgICAgICAgICBtc2cuZm9yRWFjaCgoZGF0YTogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgcmVzICs9IGAke3RyYW5zbGF0ZShkYXRhKX1cXHJgO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gcmVzO1xuICAgICAgICB9XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBpZiAobXNnLnN0YWNrKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRyYW5zbGF0ZShtc2cuc3RhY2spO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIEpTT04uc3RyaW5naWZ5KG1zZyk7XG4gICAgICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLXVudXNlZC12YXJzXG4gICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBub29wXG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG1zZyAmJiBtc2cudG9TdHJpbmcgJiYgbXNnLnRvU3RyaW5nKCk7XG59XG5cbi8qKlxuICog6I635Y+W5pyA5paw5pe26Ze0XG4gKiBAcmV0dXJucyAyMDE5LTAzLTI2IDExOjAzXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRSZWFsVGltZSgpIHtcbiAgICBjb25zdCB0aW1lID0gbmV3IERhdGUoKTtcbiAgICByZXR1cm4gdGltZS50b0xvY2FsZURhdGVTdHJpbmcoKS5yZXBsYWNlKC9cXC8vZywgJy0nKSArICcgJyArIHRpbWUudG9UaW1lU3RyaW5nKCkuc2xpY2UoMCwgOCk7XG59XG5cbmV4cG9ydCBjb25zdCBuZXdDb25zb2xlID0gbmV3IE5ld0NvbnNvbGUoKTtcbiJdfQ==