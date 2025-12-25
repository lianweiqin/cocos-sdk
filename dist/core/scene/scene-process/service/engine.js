'use strict';
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EngineService = void 0;
const time_1 = __importDefault(require("./engine/time"));
const cc_1 = require("cc");
const geometry_renderer_1 = require("./engine/geometry_renderer");
const core_1 = require("./core");
const rpc_1 = require("../rpc");
const tickTime = 1000 / 60;
/**
 * 引擎管理器，用于引擎相关操作
 */
let EngineService = class EngineService extends core_1.BaseService {
    _setTimeoutId = null;
    _rafId = null;
    _maxDeltaTimeInEM = 1 / 30;
    _stateRecord = 0; // 记录当前状态
    _shouldRepaintInEM = false; // 强制引擎渲染一帧
    _tickInEM = false;
    _tickedFrameInEM = -1;
    _paused = false;
    _capture = false; // 抓帧时定时器需要切换
    _bindTick = this._tick.bind(this);
    geometryRenderer;
    _sceneTick = false; // tick 是否暂停
    async init() {
        cc.game.pause(); // 暂停引擎的 mainLoop
        this.geometryRenderer = new geometry_renderer_1.GeometryRenderer();
        this.startTick();
        this._sceneTick = await rpc_1.Rpc.getInstance().request('sceneConfigInstance', 'get', ['tick']);
        console.log('sceneTick: ' + this._sceneTick);
    }
    setTimeout(callback, time) {
        if (this._capture) {
            // eslint-disable-next-line no-undef
            this._rafId = requestAnimationFrame(callback);
        }
        else {
            this._setTimeoutId = setTimeout(callback, time);
        }
    }
    clearTimeout() {
        if (this._setTimeoutId) {
            clearTimeout(this._setTimeoutId);
            this._setTimeoutId = null;
        }
        if (this._rafId) {
            // eslint-disable-next-line no-undef
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
    }
    async repaintInEditMode() {
        // 避免 tickInEditMode() 在同一帧执行时又调到这里，导致下一帧又执行 tickInEditMode，陷入循环
        if (this._tickedFrameInEM !== cc_1.director.getTotalFrames()) {
            this._shouldRepaintInEM = true;
        }
    }
    setFrameRate(fps) {
        this._maxDeltaTimeInEM = 1 / fps;
    }
    startTick() {
        if (this._setTimeoutId === null) {
            this._tick();
        }
    }
    stopTick() {
        this.clearTimeout();
    }
    tickInEditMode(deltaTime) {
        this._tickedFrameInEM = cc_1.director.getTotalFrames();
        if (this.geometryRenderer) {
            this.geometryRenderer.flush();
        }
        cc_1.director.tick(deltaTime);
    }
    getGeometryRenderer() {
        return this.geometryRenderer;
    }
    resume() {
        this._paused = false;
        this.startTick();
    }
    pause() {
        this.stopTick();
        this._paused = true;
    }
    _tick() {
        if (this._paused)
            return;
        this.setTimeout(this._bindTick, tickTime);
        const now = performance.now() / 1000;
        time_1.default.update(now, false, this._maxDeltaTimeInEM);
        if (this._isTickAllowed()) {
            this._shouldRepaintInEM = false;
            this.tickInEditMode(time_1.default.deltaTime);
            this.broadcast('engine:update');
        }
        this.broadcast('engine:ticked');
    }
    _isTickAllowed() {
        return this._sceneTick || this._shouldRepaintInEM || this._tickInEM;
    }
    get capture() {
        return this._capture;
    }
    set capture(b) {
        this._capture = b;
    }
    //
    onEditorOpened() {
        void this.repaintInEditMode();
    }
    onEditorClosed() {
        void this.repaintInEditMode();
    }
    onEditorReload() {
        void this.repaintInEditMode();
    }
    onNodeChanged() {
        void this.repaintInEditMode();
    }
    onComponentAdded() {
        void this.repaintInEditMode();
    }
    onComponentRemoved() {
        void this.repaintInEditMode();
    }
    onSetPropertyComponent() {
        void this.repaintInEditMode();
    }
};
exports.EngineService = EngineService;
exports.EngineService = EngineService = __decorate([
    (0, core_1.register)('Engine')
], EngineService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZW5naW5lLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvc2NlbmUtcHJvY2Vzcy9zZXJ2aWNlL2VuZ2luZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxZQUFZLENBQUM7Ozs7Ozs7Ozs7OztBQUViLHlEQUFpQztBQUNqQywyQkFBc0U7QUFDdEUsa0VBQTBGO0FBQzFGLGlDQUErQztBQUUvQyxnQ0FBNkI7QUFFN0IsTUFBTSxRQUFRLEdBQUcsSUFBSSxHQUFHLEVBQUUsQ0FBQztBQUUzQjs7R0FFRztBQUVJLElBQU0sYUFBYSxHQUFuQixNQUFNLGFBQWMsU0FBUSxrQkFBMEI7SUFDakQsYUFBYSxHQUEwQixJQUFJLENBQUM7SUFDNUMsTUFBTSxHQUFrQixJQUFJLENBQUM7SUFDN0IsaUJBQWlCLEdBQUcsQ0FBQyxHQUFHLEVBQUUsQ0FBQztJQUMzQixZQUFZLEdBQUcsQ0FBQyxDQUFDLENBQUMsU0FBUztJQUMzQixrQkFBa0IsR0FBRyxLQUFLLENBQUMsQ0FBQyxXQUFXO0lBQ3ZDLFNBQVMsR0FBRyxLQUFLLENBQUM7SUFDbEIsZ0JBQWdCLEdBQUcsQ0FBQyxDQUFDLENBQUM7SUFDdEIsT0FBTyxHQUFHLEtBQUssQ0FBQztJQUNoQixRQUFRLEdBQUcsS0FBSyxDQUFDLENBQUEsYUFBYTtJQUU5QixTQUFTLEdBQUcsSUFBSSxDQUFDLEtBQUssQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDbEMsZ0JBQWdCLENBQStFO0lBQy9GLFVBQVUsR0FBRyxLQUFLLENBQUMsQ0FBQSxZQUFZO0lBQ2hDLEtBQUssQ0FBQyxJQUFJO1FBQ2IsRUFBRSxDQUFDLElBQUksQ0FBQyxLQUFLLEVBQUUsQ0FBQyxDQUFDLGlCQUFpQjtRQUNsQyxJQUFJLENBQUMsZ0JBQWdCLEdBQUcsSUFBSSxvQ0FBZ0IsRUFBaUYsQ0FBQztRQUM5SCxJQUFJLENBQUMsU0FBUyxFQUFFLENBQUM7UUFDakIsSUFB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QVEsQ0FBQztHQUNOLGFBQWEsQ0E4SXpCIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgVGltZSBmcm9tICcuL2VuZ2luZS90aW1lJztcbmltcG9ydCB7IGRpcmVjdG9yLCBHZW9tZXRyeVJlbmRlcmVyIGFzIENDR2VvbWV0cnlSZW5kZXJlciB9IGZyb20gJ2NjJztcbmltcG9ydCB7IEdlb21ldHJ5UmVuZGVyZXIsIG1ldGhvZHMgYXMgR2VvbWV0cnlNZXRob2RzIH0gZnJvbSAnLi9lbmdpbmUvZ2VvbWV0cnlfcmVuZGVyZXInO1xuaW1wb3J0IHsgQmFzZVNlcnZpY2UsIHJlZ2lzdGVyIH0gZnJvbSAnLi9jb3JlJztcbmltcG9ydCB7IElFbmdpbmVFdmVudHMsIElFbmdpbmVTZXJ2aWNlIH0gZnJvbSAnLi4vLi4vY29tbW9uJztcbmltcG9ydCB7IFJwYyB9IGZyb20gJy4uL3JwYyc7XG5cbmNvbnN0IHRpY2tUaW1lID0gMTAwMCAvIDYwO1xuXG4vKipcbiAqIOW8leaTjueuoeeQhuWZqO+8jOeUqOS6juW8leaTjuebuOWFs+aTjeS9nFxuICovXG5AcmVnaXN0ZXIoJ0VuZ2luZScpXG5leHBvcnQgY2xhc3MgRW5naW5lU2VydmljZSBleHRlbmRzIEJhc2VTZXJ2aWNlPElFbmdpbmVFdmVudHM+IGltcGxlbWVudHMgSUVuZ2luZVNlcnZpY2Uge1xuICAgIHByaXZhdGUgX3NldFRpbWVvdXRJZDogTm9kZUpTLlRpbWVvdXQgfCBudWxsID0gbnVsbDtcbiAgICBwcml2YXRlIF9yYWZJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgcHJpdmF0ZSBfbWF4RGVsdGFUaW1lSW5FTSA9IDEgLyAzMDtcbiAgICBwcml2YXRlIF9zdGF0ZVJlY29yZCA9IDA7IC8vIOiusOW9leW9k+WJjeeKtuaAgVxuICAgIHByaXZhdGUgX3Nob3VsZFJlcGFpbnRJbkVNID0gZmFsc2U7IC8vIOW8uuWItuW8leaTjua4suafk+S4gOW4p1xuICAgIHByaXZhdGUgX3RpY2tJbkVNID0gZmFsc2U7XG4gICAgcHJpdmF0ZSBfdGlja2VkRnJhbWVJbkVNID0gLTE7XG4gICAgcHJpdmF0ZSBfcGF1c2VkID0gZmFsc2U7XG4gICAgcHJpdmF0ZSBfY2FwdHVyZSA9IGZhbHNlOy8vIOaKk+W4p+aXtuWumuaXtuWZqOmcgOimgeWIh+aNolxuXG4gICAgcHJpdmF0ZSBfYmluZFRpY2sgPSB0aGlzLl90aWNrLmJpbmQodGhpcyk7XG4gICAgcHJpdmF0ZSBnZW9tZXRyeVJlbmRlcmVyITogR2VvbWV0cnlSZW5kZXJlciAmIFBpY2s8Q0NHZW9tZXRyeVJlbmRlcmVyLCB0eXBlb2YgR2VvbWV0cnlNZXRob2RzW251bWJlcl0+O1xuICAgIHByaXZhdGUgX3NjZW5lVGljayA9IGZhbHNlOy8vIHRpY2sg5piv5ZCm5pqC5YGcXG4gICAgcHVibGljIGFzeW5jIGluaXQoKSB7XG4gICAgICAgIGNjLmdhbWUucGF1c2UoKTsgLy8g5pqC5YGc5byV5pOO55qEIG1haW5Mb29wXG4gICAgICAgIHRoaXMuZ2VvbWV0cnlSZW5kZXJlciA9IG5ldyBHZW9tZXRyeVJlbmRlcmVyKCkgYXMgR2VvbWV0cnlSZW5kZXJlciAmIFBpY2s8Q0NHZW9tZXRyeVJlbmRlcmVyLCB0eXBlb2YgR2VvbWV0cnlNZXRob2RzW251bWJlcl0+O1xuICAgICAgICB0aGlzLnN0YXJ0VGljaygpO1xuICAgICAgICB0aGlzLl9zY2VuZVRpY2sgPSBhd2FpdCBScGMuZ2V0SW5zdGFuY2UoKS5yZXF1ZXN0KCdzY2VuZUNvbmZpZ0luc3RhbmNlJywgJ2dldCcsIFsndGljayddKSBhcyBib29sZWFuO1xuICAgICAgICBjb25zb2xlLmxvZygnc2NlbmVUaWNrOiAnICsgdGhpcy5fc2NlbmVUaWNrKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgc2V0VGltZW91dChjYWxsYmFjazogYW55LCB0aW1lOiBudW1iZXIpIHtcbiAgICAgICAgaWYgKHRoaXMuX2NhcHR1cmUpIHtcbiAgICAgICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBuby11bmRlZlxuICAgICAgICAgICAgdGhpcy5fcmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoY2FsbGJhY2spO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5fc2V0VGltZW91dElkID0gc2V0VGltZW91dChjYWxsYmFjaywgdGltZSk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgY2xlYXJUaW1lb3V0KCkge1xuICAgICAgICBpZiAodGhpcy5fc2V0VGltZW91dElkKSB7XG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy5fc2V0VGltZW91dElkKTtcbiAgICAgICAgICAgIHRoaXMuX3NldFRpbWVvdXRJZCA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuX3JhZklkKSB7XG4gICAgICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgbm8tdW5kZWZcbiAgICAgICAgICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMuX3JhZklkKTtcbiAgICAgICAgICAgIHRoaXMuX3JhZklkID0gbnVsbDtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBhc3luYyByZXBhaW50SW5FZGl0TW9kZSgpIHtcbiAgICAgICAgLy8g6YG/5YWNIHRpY2tJbkVkaXRNb2RlKCkg5Zyo5ZCM5LiA5bin5omn6KGM5pe25Y+I6LCD5Yiw6L+Z6YeM77yM5a+86Ie05LiL5LiA5bin5Y+I5omn6KGMIHRpY2tJbkVkaXRNb2Rl77yM6Zm35YWl5b6q546vXG4gICAgICAgIGlmICh0aGlzLl90aWNrZWRGcmFtZUluRU0gIT09IGRpcmVjdG9yLmdldFRvdGFsRnJhbWVzKCkpIHtcbiAgICAgICAgICAgIHRoaXMuX3Nob3VsZFJlcGFpbnRJbkVNID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBzZXRGcmFtZVJhdGUoZnBzOiBudW1iZXIpIHtcbiAgICAgICAgdGhpcy5fbWF4RGVsdGFUaW1lSW5FTSA9IDEgLyBmcHM7XG4gICAgfVxuXG4gICAgcHVibGljIHN0YXJ0VGljaygpIHtcbiAgICAgICAgaWYgKHRoaXMuX3NldFRpbWVvdXRJZCA9PT0gbnVsbCkge1xuICAgICAgICAgICAgdGhpcy5fdGljaygpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHVibGljIHN0b3BUaWNrKCkge1xuICAgICAgICB0aGlzLmNsZWFyVGltZW91dCgpO1xuICAgIH1cblxuICAgIHB1YmxpYyB0aWNrSW5FZGl0TW9kZShkZWx0YVRpbWU6IG51bWJlcikge1xuICAgICAgICB0aGlzLl90aWNrZWRGcmFtZUluRU0gPSBkaXJlY3Rvci5nZXRUb3RhbEZyYW1lcygpO1xuXG4gICAgICAgIGlmICh0aGlzLmdlb21ldHJ5UmVuZGVyZXIpIHtcbiAgICAgICAgICAgIHRoaXMuZ2VvbWV0cnlSZW5kZXJlci5mbHVzaCgpO1xuICAgICAgICB9XG4gICAgICAgIGRpcmVjdG9yLnRpY2soZGVsdGFUaW1lKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0R2VvbWV0cnlSZW5kZXJlcigpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZ2VvbWV0cnlSZW5kZXJlcjtcbiAgICB9XG5cbiAgICBwdWJsaWMgcmVzdW1lKCkge1xuICAgICAgICB0aGlzLl9wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zdGFydFRpY2soKTtcbiAgICB9XG5cbiAgICBwdWJsaWMgcGF1c2UoKSB7XG4gICAgICAgIHRoaXMuc3RvcFRpY2soKTtcbiAgICAgICAgdGhpcy5fcGF1c2VkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF90aWNrKCkge1xuICAgICAgICBpZiAodGhpcy5fcGF1c2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuc2V0VGltZW91dCh0aGlzLl9iaW5kVGljaywgdGlja1RpbWUpO1xuICAgICAgICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKSAvIDEwMDA7XG4gICAgICAgIFRpbWUudXBkYXRlKG5vdywgZmFsc2UsIHRoaXMuX21heERlbHRhVGltZUluRU0pO1xuXG4gICAgICAgIGlmICh0aGlzLl9pc1RpY2tBbGxvd2VkKCkpIHtcbiAgICAgICAgICAgIHRoaXMuX3Nob3VsZFJlcGFpbnRJbkVNID0gZmFsc2U7XG4gICAgICAgICAgICB0aGlzLnRpY2tJbkVkaXRNb2RlKFRpbWUuZGVsdGFUaW1lKTtcbiAgICAgICAgICAgIHRoaXMuYnJvYWRjYXN0KCdlbmdpbmU6dXBkYXRlJyk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5icm9hZGNhc3QoJ2VuZ2luZTp0aWNrZWQnKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9pc1RpY2tBbGxvd2VkKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5fc2NlbmVUaWNrIHx8IHRoaXMuX3Nob3VsZFJlcGFpbnRJbkVNIHx8IHRoaXMuX3RpY2tJbkVNO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXQgY2FwdHVyZSgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX2NhcHR1cmU7XG4gICAgfVxuICAgIHB1YmxpYyBzZXQgY2FwdHVyZShiOiBib29sZWFuKSB7XG4gICAgICAgIHRoaXMuX2NhcHR1cmUgPSBiO1xuICAgIH1cblxuICAgIC8vXG5cbiAgICBvbkVkaXRvck9wZW5lZCgpIHtcbiAgICAgICAgdm9pZCB0aGlzLnJlcGFpbnRJbkVkaXRNb2RlKCk7XG4gICAgfVxuXG4gICAgb25FZGl0b3JDbG9zZWQoKSB7XG4gICAgICAgIHZvaWQgdGhpcy5yZXBhaW50SW5FZGl0TW9kZSgpO1xuICAgIH1cblxuICAgIG9uRWRpdG9yUmVsb2FkKCkge1xuICAgICAgICB2b2lkIHRoaXMucmVwYWludEluRWRpdE1vZGUoKTtcbiAgICB9XG5cbiAgICBvbk5vZGVDaGFuZ2VkKCkge1xuICAgICAgICB2b2lkIHRoaXMucmVwYWludEluRWRpdE1vZGUoKTtcbiAgICB9XG5cbiAgICBvbkNvbXBvbmVudEFkZGVkKCkge1xuICAgICAgICB2b2lkIHRoaXMucmVwYWludEluRWRpdE1vZGUoKTtcbiAgICB9XG5cbiAgICBvbkNvbXBvbmVudFJlbW92ZWQoKSB7XG4gICAgICAgIHZvaWQgdGhpcy5yZXBhaW50SW5FZGl0TW9kZSgpO1xuICAgIH1cblxuICAgIG9uU2V0UHJvcGVydHlDb21wb25lbnQoKSB7XG4gICAgICAgIHZvaWQgdGhpcy5yZXBhaW50SW5FZGl0TW9kZSgpO1xuICAgIH1cblxufVxuIl19