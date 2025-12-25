"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rpc = exports.RpcProxy = exports.ProcessRPC = void 0;
const process_rpc_1 = require("../process-rpc");
Object.defineProperty(exports, "ProcessRPC", { enumerable: true, get: function () { return process_rpc_1.ProcessRPC; } });
const assets_1 = require("../../assets");
const scripting_1 = __importDefault(require("../../scripting"));
const scene_configs_1 = require("../scene-configs");
class RpcProxy {
    rpcInstance = null;
    getInstance() {
        if (!this.rpcInstance) {
            throw new Error('[Node] Rpc instance is not started!');
        }
        return this.rpcInstance;
    }
    isConnect() {
        return this.rpcInstance?.isConnect();
    }
    async startup(prc) {
        // 在创建新实例前，先清理旧实例，防止内存泄漏
        this.dispose();
        this.rpcInstance = new process_rpc_1.ProcessRPC();
        this.rpcInstance.attach(prc);
        this.rpcInstance.register({
            assetManager: assets_1.assetManager,
            programming: scripting_1.default,
            sceneConfigInstance: scene_configs_1.sceneConfigInstance,
        });
        console.log('[Node] Scene Process RPC ready');
    }
    /**
     * 清理 RPC 实例
     */
    dispose() {
        if (this.rpcInstance) {
            console.log('[Node] Disposing RPC instance');
            try {
                this.rpcInstance.dispose();
            }
            catch (error) {
                console.warn('[Node] Error disposing RPC instance:', error);
            }
            finally {
                this.rpcInstance = null;
            }
        }
    }
}
exports.RpcProxy = RpcProxy;
exports.Rpc = new RpcProxy();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicnBjLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvbWFpbi1wcm9jZXNzL3JwYy50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7QUFBQSxnREFBNEM7QUFRbkMsMkZBUkEsd0JBQVUsT0FRQTtBQU5uQix5Q0FBNEM7QUFDNUMsZ0VBQTRDO0FBQzVDLG9EQUF1RDtBQU12RCxNQUFhLFFBQVE7SUFDVCxXQUFXLEdBQTZDLElBQUksQ0FBQztJQUU5RCxXQUFXO1FBQ2QsSUFBSSxDQUFDLElBQUksQ0FBQyxXQUFXLEVBQUUsQ0FBQztZQUNwQixNQUFNLElBQUksS0FBSyxDQUFDLHFDQUFxQyxDQUFDLENBQUM7UUFDM0QsQ0FBQztRQUNELE9BQU8sSUFBSSxDQUFDLFdBQVcsQ0FBQztJQUM1QixDQUFDO0lBRU0sU0FBUztRQUNaLE9BQU8sSUFBSSxDQUFDLFdBQVcsRUFBRSxTQUFTLEVBQUUsQ0FBQztJQUN6QyxDQUFDO0lBRUQsS0FBSyxDQUFDLE9BQU8sQ0FBQyxHQUFrQztRQUM1Qyx3QkFBd0I7UUFDeEIsSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDO1FBQ2YsSUFBSSxDQUFDLFdBQVcsR0FBRyxJQUFJLHdCQUFVLEVBQXlCLENBQUM7UUFDM0QsSUFBSSxDQUFDLFdBQVcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUM7UUFDN0IsSUFBSSxDQUFDLFdBQVcsQ0FBQyxRQUFRLENBQUM7WUFDdEIsWUFBWSxFQUFFLHFCQUFZO1lBQzFCLFdBQVcsRUFBRSxtQkFBYTtZQUMxQixtQkFBbUIsRUFBRSxtQ0FBbUI7U0FDM0MsQ0FBQyxDQUFDO1FBQ0gsT0FBTyxDQUFDLEdBQUcsQ0FBQyxnQ0FBZ0MsQ0FBQyxDQUFDO0lBQ2xELENBQUM7SUFFRDs7T0FFRztJQUNILE9BQU87UUFDSCxJQUFJLElBQUksQ0FBQyxXQUFXLEVBQUUsQ0FBQztZQUNuQixPQUFPLENBQUMsR0FBRyxDQUFDLCtCQUErQixDQUFDLENBQUM7WUFDN0MsSUFBSSxDQUFDO2dCQUNELElBQUksQ0FBQyxXQUFXLENBQUMsT0FBTyxFQUFFLENBQUM7WUFDL0IsQ0FBQztZQUFDLE9BQU8sS0FBSyxFQUFFLENBQUM7Z0JBQ2IsT0FBTyxDQUFDLElBQUksQ0FBQyxzQ0FBc0MsRUFBRSxLQUFLLENBQUMsQ0FBQztZQUNoRSxDQUFDO29CQUFTLENBQUM7Z0JBQ1AsSUFBSSxDQUFDLFdBQVcsR0FBRyxJQUFJLENBQUM7WUFDNUIsQ0FBQztRQUNMLENBQUM7SUFDTCxDQUFDO0NBQ0o7QUExQ0QsNEJBMENDO0FBRVksUUFBQSxHQUFHLEdBQUcsSUFBSSxRQUFRLEVBQUUsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IFByb2Nlc3NSUEMgfSBmcm9tICcuLi9wcm9jZXNzLXJwYyc7XG5pbXBvcnQgeyBDaGlsZFByb2Nlc3MgfSBmcm9tICdjaGlsZF9wcm9jZXNzJztcbmltcG9ydCB7IGFzc2V0TWFuYWdlciB9IGZyb20gJy4uLy4uL2Fzc2V0cyc7XG5pbXBvcnQgc2NyaXB0TWFuYWdlciBmcm9tICcuLi8uLi9zY3JpcHRpbmcnO1xuaW1wb3J0IHsgc2NlbmVDb25maWdJbnN0YW5jZSB9IGZyb20gJy4uL3NjZW5lLWNvbmZpZ3MnO1xuXG5pbXBvcnQgdHlwZSB7IElQdWJsaWNTZXJ2aWNlTWFuYWdlciB9IGZyb20gJy4uL3NjZW5lLXByb2Nlc3MnO1xuXG5leHBvcnQgeyBQcm9jZXNzUlBDIH07XG5cbmV4cG9ydCBjbGFzcyBScGNQcm94eSB7XG4gICAgcHJpdmF0ZSBycGNJbnN0YW5jZTogUHJvY2Vzc1JQQzxJUHVibGljU2VydmljZU1hbmFnZXI+IHwgbnVsbCA9IG51bGw7XG5cbiAgICBwdWJsaWMgZ2V0SW5zdGFuY2UoKSB7XG4gICAgICAgIGlmICghdGhpcy5ycGNJbnN0YW5jZSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdbTm9kZV0gUnBjIGluc3RhbmNlIGlzIG5vdCBzdGFydGVkIScpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLnJwY0luc3RhbmNlO1xuICAgIH1cblxuICAgIHB1YmxpYyBpc0Nvbm5lY3QoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnJwY0luc3RhbmNlPy5pc0Nvbm5lY3QoKTtcbiAgICB9XG5cbiAgICBhc3luYyBzdGFydHVwKHByYzogQ2hpbGRQcm9jZXNzIHwgTm9kZUpTLlByb2Nlc3MpIHtcbiAgICAgICAgLy8g5Zyo5Yib5bu65paw5a6e5L6L5YmN77yM5YWI5riF55CG5pen5a6e5L6L77yM6Ziy5q2i5YaF5a2Y5rOE5ryPXG4gICAgICAgIHRoaXMuZGlzcG9zZSgpO1xuICAgICAgICB0aGlzLnJwY0luc3RhbmNlID0gbmV3IFByb2Nlc3NSUEM8SVB1YmxpY1NlcnZpY2VNYW5hZ2VyPigpO1xuICAgICAgICB0aGlzLnJwY0luc3RhbmNlLmF0dGFjaChwcmMpO1xuICAgICAgICB0aGlzLnJwY0luc3RhbmNlLnJlZ2lzdGVyKHtcbiAgICAgICAgICAgIGFzc2V0TWFuYWdlcjogYXNzZXRNYW5hZ2VyLFxuICAgICAgICAgICAgcHJvZ3JhbW1pbmc6IHNjcmlwdE1hbmFnZXIsXG4gICAgICAgICAgICBzY2VuZUNvbmZpZ0luc3RhbmNlOiBzY2VuZUNvbmZpZ0luc3RhbmNlLFxuICAgICAgICB9KTtcbiAgICAgICAgY29uc29sZS5sb2coJ1tOb2RlXSBTY2VuZSBQcm9jZXNzIFJQQyByZWFkeScpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa4heeQhiBSUEMg5a6e5L6LXG4gICAgICovXG4gICAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICAgICAgaWYgKHRoaXMucnBjSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKCdbTm9kZV0gRGlzcG9zaW5nIFJQQyBpbnN0YW5jZScpO1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICB0aGlzLnJwY0luc3RhbmNlLmRpc3Bvc2UoKTtcbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKCdbTm9kZV0gRXJyb3IgZGlzcG9zaW5nIFJQQyBpbnN0YW5jZTonLCBlcnJvcik7XG4gICAgICAgICAgICB9IGZpbmFsbHkge1xuICAgICAgICAgICAgICAgIHRoaXMucnBjSW5zdGFuY2UgPSBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxufVxuXG5leHBvcnQgY29uc3QgUnBjID0gbmV3IFJwY1Byb3h5KCk7XG4iXX0=