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
exports.compileEffect = compileEffect;
exports.startAutoGenEffectBin = startAutoGenEffectBin;
async function compileEffect(force) {
    // TODO 暂不支持 effect 导入
    // 需要做好容错，要保证能执行这个返回数据的函数，否则后续流启动程会被中断
    const { afterImport } = await Promise.resolve().then(() => __importStar(require('./assets/effect')));
    try {
        await afterImport(force);
    }
    catch (error) {
        console.error(error);
    }
}
async function startAutoGenEffectBin() {
    const { autoGenEffectBinInfo } = await Promise.resolve().then(() => __importStar(require('./assets/effect')));
    autoGenEffectBinInfo.autoGenEffectBin = true;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvYXNzZXQtaGFuZGxlci9pbmRleC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHNDQVNDO0FBRUQsc0RBR0M7QUFkTSxLQUFLLFVBQVUsYUFBYSxDQUFDLEtBQWU7SUFDL0Msc0JBQXNCO0lBQ3RCLHNDQUFzQztJQUN0QyxNQUFNLEVBQUUsV0FBVyxFQUFFLEdBQUcsd0RBQWEsaUJBQWlCLEdBQUMsQ0FBQztJQUN4RCxJQUFJLENBQUM7UUFDRCxNQUFNLFdBQVcsQ0FBQyxLQUFLLENBQUMsQ0FBQztJQUM3QixDQUFDO0lBQUMsT0FBTyxLQUFLLEVBQUUsQ0FBQztRQUNiLE9BQU8sQ0FBQyxLQUFLLENBQUMsS0FBSyxDQUFDLENBQUM7SUFDekIsQ0FBQztBQUNMLENBQUM7QUFFTSxLQUFLLFVBQVUscUJBQXFCO0lBQ3ZDLE1BQU0sRUFBRSxvQkFBb0IsRUFBRSxHQUFHLHdEQUFhLGlCQUFpQixHQUFDLENBQUM7SUFDakUsb0JBQW9CLENBQUMsZ0JBQWdCLEdBQUcsSUFBSSxDQUFDO0FBQ2pELENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJleHBvcnQgYXN5bmMgZnVuY3Rpb24gY29tcGlsZUVmZmVjdChmb3JjZT86IGJvb2xlYW4pIHtcbiAgICAvLyBUT0RPIOaaguS4jeaUr+aMgSBlZmZlY3Qg5a+85YWlXG4gICAgLy8g6ZyA6KaB5YGa5aW95a656ZSZ77yM6KaB5L+d6K+B6IO95omn6KGM6L+Z5Liq6L+U5Zue5pWw5o2u55qE5Ye95pWw77yM5ZCm5YiZ5ZCO57ut5rWB5ZCv5Yqo56iL5Lya6KKr5Lit5patXG4gICAgY29uc3QgeyBhZnRlckltcG9ydCB9ID0gYXdhaXQgaW1wb3J0KCcuL2Fzc2V0cy9lZmZlY3QnKTtcbiAgICB0cnkge1xuICAgICAgICBhd2FpdCBhZnRlckltcG9ydChmb3JjZSk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc3RhcnRBdXRvR2VuRWZmZWN0QmluKCkge1xuICAgIGNvbnN0IHsgYXV0b0dlbkVmZmVjdEJpbkluZm8gfSA9IGF3YWl0IGltcG9ydCgnLi9hc3NldHMvZWZmZWN0Jyk7XG4gICAgYXV0b0dlbkVmZmVjdEJpbkluZm8uYXV0b0dlbkVmZmVjdEJpbiA9IHRydWU7XG59Il19