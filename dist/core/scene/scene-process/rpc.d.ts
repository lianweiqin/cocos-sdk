import { ProcessRPC } from '../process-rpc';
import type { IMainModule } from '../main-process';
export declare class RpcProxy {
    private rpcInstance;
    getInstance(): ProcessRPC<IMainModule>;
    startup(): Promise<void>;
    /**
     * 清理 RPC 实例
     */
    dispose(): void;
}
export declare const Rpc: RpcProxy;
