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
exports.Rpc = exports.RpcProxy = void 0;
const process_rpc_1 = require("../process-rpc");
class RpcProxy {
    rpcInstance = null;
    getInstance() {
        if (!this.rpcInstance) {
            throw new Error('[Scene] Rpc instance is not started!');
        }
        return this.rpcInstance;
    }
    async startup() {
        // 在创建新实例前，先清理旧实例，防止内存泄漏
        this.dispose();
        this.rpcInstance = new process_rpc_1.ProcessRPC();
        this.rpcInstance.attach(process);
        const { Service } = await Promise.resolve().then(() => __importStar(require('./service/core/decorator')));
        this.rpcInstance.register(Service);
        console.log('[Scene] Scene Process RPC ready');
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicnBjLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvc2NlbmUtcHJvY2Vzcy9ycGMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsZ0RBQTRDO0FBRzVDLE1BQWEsUUFBUTtJQUNULFdBQVcsR0FBbUMsSUFBSSxDQUFDO0lBRXBELFdBQVc7UUFDZCxJQUFJLENBQUMsSUFBSSxDQUFDLFdBQVcsRUFBRSxDQUFDO1lBQ3BCLE1BQU0sSUFBSSxLQUFLLENBQUMsc0NBQXNDLENBQUMsQ0FBQztRQUM1RCxDQUFDO1FBQ0QsT0FBTyxJQUFJLENBQUMsV0FBVyxDQUFDO0lBQzVCLENBQUM7SUFFRCxLQUFLLENBQUMsT0FBTztRQUNULHdCQUF3QjtRQUN4QixJQUFJLENBQUMsT0FBTyxFQUFFLENBQUM7UUFDZixJQUFJLENBQUMsV0FBVyxHQUFHLElBQUksd0JBQVUsRUFBZSxDQUFDO1FBQ2pELElBQUksQ0FBQyxXQUFXLENBQUMsTUFBTSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ2pDLE1BQU0sRUFBRSxPQUFPLEVBQUUsR0FBRyx3REFBYSwwQkFBMEIsR0FBQyxDQUFDO1FBQzdELElBQUksQ0FBQyxXQUFXLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ25DLE9BQU8sQ0FBQyxHQUFHLENBQUMsaUNBQWlDLENBQUMsQ0FBQztJQUNuRCxDQUFDO0lBRUQ7O09BRUc7SUFDSCxPQUFPO1FBQ0gsSUFBSSxJQUFJLENBQUMsV0FBVyxFQUFFLENBQUM7WUFDbkIsT0FBTyxDQUFDLEdBQUcsQ0FBQywrQkFBK0IsQ0FBQyxDQUFDO1lBQzdDLElBQUksQ0FBQztnQkFDRCxJQUFJLENBQUMsV0FBVyxDQUFDLE9BQU8sRUFBRSxDQUFDO1lBQy9CLENBQUM7WUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO2dCQUNiLE9BQU8sQ0FBQyxJQUFJLENBQUMsc0NBQXNDLEVBQUUsS0FBSyxDQUFDLENBQUM7WUFDaEUsQ0FBQztvQkFBUyxDQUFDO2dCQUNQLElBQUksQ0FBQyxXQUFXLEdBQUcsSUFBSSxDQUFDO1lBQzVCLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztDQUNKO0FBbkNELDRCQW1DQztBQUVZLFFBQUEsR0FBRyxHQUFHLElBQUksUUFBUSxFQUFFLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBQcm9jZXNzUlBDIH0gZnJvbSAnLi4vcHJvY2Vzcy1ycGMnO1xuaW1wb3J0IHR5cGUgeyBJTWFpbk1vZHVsZSB9IGZyb20gJy4uL21haW4tcHJvY2Vzcyc7XG5cbmV4cG9ydCBjbGFzcyBScGNQcm94eSB7XG4gICAgcHJpdmF0ZSBycGNJbnN0YW5jZTogUHJvY2Vzc1JQQzxJTWFpbk1vZHVsZT4gfCBudWxsID0gbnVsbDtcblxuICAgIHB1YmxpYyBnZXRJbnN0YW5jZSgpIHtcbiAgICAgICAgaWYgKCF0aGlzLnJwY0luc3RhbmNlKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ1tTY2VuZV0gUnBjIGluc3RhbmNlIGlzIG5vdCBzdGFydGVkIScpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLnJwY0luc3RhbmNlO1xuICAgIH1cblxuICAgIGFzeW5jIHN0YXJ0dXAoKSB7XG4gICAgICAgIC8vIOWcqOWIm+W7uuaWsOWunuS+i+WJje+8jOWFiOa4heeQhuaXp+WunuS+i++8jOmYsuatouWGheWtmOazhOa8j1xuICAgICAgICB0aGlzLmRpc3Bvc2UoKTtcbiAgICAgICAgdGhpcy5ycGNJbnN0YW5jZSA9IG5ldyBQcm9jZXNzUlBDPElNYWluTW9kdWxlPigpO1xuICAgICAgICB0aGlzLnJwY0luc3RhbmNlLmF0dGFjaChwcm9jZXNzKTtcbiAgICAgICAgY29uc3QgeyBTZXJ2aWNlIH0gPSBhd2FpdCBpbXBvcnQoJy4vc2VydmljZS9jb3JlL2RlY29yYXRvcicpO1xuICAgICAgICB0aGlzLnJwY0luc3RhbmNlLnJlZ2lzdGVyKFNlcnZpY2UpO1xuICAgICAgICBjb25zb2xlLmxvZygnW1NjZW5lXSBTY2VuZSBQcm9jZXNzIFJQQyByZWFkeScpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa4heeQhiBSUEMg5a6e5L6LXG4gICAgICovXG4gICAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICAgICAgaWYgKHRoaXMucnBjSW5zdGFuY2UpIHtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKCdbTm9kZV0gRGlzcG9zaW5nIFJQQyBpbnN0YW5jZScpO1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICB0aGlzLnJwY0luc3RhbmNlLmRpc3Bvc2UoKTtcbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKCdbTm9kZV0gRXJyb3IgZGlzcG9zaW5nIFJQQyBpbnN0YW5jZTonLCBlcnJvcik7XG4gICAgICAgICAgICB9IGZpbmFsbHkge1xuICAgICAgICAgICAgICAgIHRoaXMucnBjSW5zdGFuY2UgPSBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxufVxuXG5leHBvcnQgY29uc3QgUnBjID0gbmV3IFJwY1Byb3h5KCk7XG4iXX0=