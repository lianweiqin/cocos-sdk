"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlphaImageHandler = void 0;
const utils_1 = require("./utils");
const utils_2 = __importDefault(require("../../../../base/utils"));
exports.AlphaImageHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'alpha-image',
    // 引擎内对应的类型
    assetType: 'cc.ImageAsset',
    iconInfo: {
        default: utils_1.defaultIconConfig,
        generateThumbnail(asset) {
            return {
                type: 'image',
                value: asset.library + '.png',
            };
        },
    },
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '1.0.1',
        /**
         * 实际导入流程
         * 需要自己控制是否生成、拷贝文件
         *
         * 返回是否导入成功的 boolean
         * 如果返回 false，则下次启动还会重新导入
         * @param asset
         */
        async import(asset) {
            if (!asset.parent) {
                return false;
            }
            const parent = asset.parent;
            const source = utils_2.default.Path.resolveToRaw(parent.userData.alpha);
            Object.assign(asset.userData, parent.userData);
            delete asset.userData.type;
            delete asset.userData.alpha;
            asset.userData.isRGBE = false;
            // 为不同导入类型的图片设置伪影的默认值
            if (asset.userData.fixAlphaTransparencyArtifacts === undefined) {
                asset.userData.fixAlphaTransparencyArtifacts = (0, utils_1.isCapableToFixAlphaTransparencyArtifacts)(asset, parent.userData.type, parent.extname);
            }
            const imageDataBufferOrimagePath = await (0, utils_1.handleImageUserData)(asset, source, '.png');
            await (0, utils_1.saveImageAsset)(asset, imageDataBufferOrimagePath, '.png', 'alpha');
            await (0, utils_1.importWithType)(asset, parent.userData.type, 'alpha', parent.extname);
            return true;
        },
    },
};
exports.default = exports.AlphaImageHandler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYWxwaGEuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvYXNzZXQtaGFuZGxlci9hc3NldHMvaW1hZ2UvYWxwaGEudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBRUEsbUNBQTJJO0FBQzNJLG1FQUEyQztBQUU5QixRQUFBLGlCQUFpQixHQUFpQjtJQUMzQyxnQ0FBZ0M7SUFDaEMsSUFBSSxFQUFFLGFBQWE7SUFFbkIsV0FBVztJQUNYLFNBQVMsRUFBRSxlQUFlO0lBQzFCLFFBQVEsRUFBRTtRQUNOLE9BQU8sRUFBRSx5QkFBaUI7UUFDMUIsaUJBQWlCLENBQUMsS0FBWTtZQUMxQixPQUFPO2dCQUNILElBQUksRUFBRSxPQUFPO2dCQUNiLEtBQUssRUFBRSxLQUFLLENBQUMsT0FBTyxHQUFHLE1BQU07YUFDaEMsQ0FBQztRQUNOLENBQUM7S0FDSjtJQUVELFFBQVEsRUFBRTtRQUNOLG1CQUFtQjtRQUNuQixPQUFPLEVBQUUsT0FBTztRQUNoQjs7Ozs7OztXQU9HO1FBQ0gsS0FBSyxDQUFDLE1BQU0sQ0FBQyxLQUFtQjtZQUM1QixJQUFJLENBQUMsS0FBSyxDQUFDLE1BQU0sRUFBRSxDQUFDO2dCQUNoQixPQUFPLEtBQUssQ0FBQztZQUNqQixDQUFDO1lBQ0QsTUFBTSxNQUFNLEdBQUcsS0FBSyxDQUFDLE1BQWUsQ0FBQztZQUNyQyxNQUFNLE1BQU0sR0FBRyxlQUFLLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLEtBQUssQ0FBQyxDQUFDO1lBQzlELE1BQU0sQ0FBQyxNQUFNLENBQUMsS0FBSyxDQUFDLFFBQVEsRUFBRSxNQUFNLENBQUMsUUFBUSxDQUFDLENBQUM7WUFDL0MsT0FBTyxLQUFLLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQztZQUMzQixPQUFPLEtBQUssQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDO1lBQzVCLEtBQUssQ0FBQyxRQUFRLENBQUMsTUFBTSxHQUFHLEtBQUssQ0FBQztZQUU5QixxQkFBcUI7WUFDckIsSUFBSSxLQUFLLENBQUMsUUFBUSxDQUFDLDZCQUE2QixLQUFLLFNBQVMsRUFBRSxDQUFDO2dCQUM3RCxLQUFLLENBQUMsUUFBUSxDQUFDLDZCQUE2QixHQUFHLElBQUEsZ0RBQXdDLEVBQ25GLEtBQUssRUFDTCxNQUFNLENBQUMsUUFBUSxDQUFDLElBQUksRUFDcEIsTUFBTSxDQUFDLE9BQU8sQ0FDakIsQ0FBQztZQUNOLENBQUM7WUFFRCxNQUFNLDBCQUEwQixHQUFHLE1BQU0sSUFBQSwyQkFBbUIsRUFBQyxLQUFLLEVBQUUsTUFBTSxFQUFFLE1BQU0sQ0FBQyxDQUFDO1lBQ3BGLE1BQU0sSUFBQSxzQkFBYyxFQUFDLEtBQUssRUFBRSwwQkFBMEIsRUFBRSxNQUFNLEVBQUUsT0FBTyxDQUFDLENBQUM7WUFDekUsTUFBTSxJQUFBLHNCQUFjLEVBQUMsS0FBSyxFQUFFLE1BQU0sQ0FBQyxRQUFRLENBQUMsSUFBSSxFQUFFLE9BQU8sRUFBRSxNQUFNLENBQUMsT0FBTyxDQUFDLENBQUM7WUFDM0UsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztLQUNKO0NBQ0osQ0FBQztBQUVGLGtCQUFlLHlCQUFpQixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQXNzZXQsIFZpcnR1YWxBc3NldCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYic7XG5pbXBvcnQgeyBBc3NldEhhbmRsZXIgfSBmcm9tICcuLi8uLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IGRlZmF1bHRJY29uQ29uZmlnLCBoYW5kbGVJbWFnZVVzZXJEYXRhLCBpbXBvcnRXaXRoVHlwZSwgaXNDYXBhYmxlVG9GaXhBbHBoYVRyYW5zcGFyZW5jeUFydGlmYWN0cywgc2F2ZUltYWdlQXNzZXQgfSBmcm9tICcuL3V0aWxzJztcbmltcG9ydCB1dGlscyBmcm9tICcuLi8uLi8uLi8uLi9iYXNlL3V0aWxzJztcblxuZXhwb3J0IGNvbnN0IEFscGhhSW1hZ2VIYW5kbGVyOiBBc3NldEhhbmRsZXIgPSB7XG4gICAgLy8gSGFuZGxlciDnmoTlkI3lrZfvvIznlKjkuo7mjIflrpogSGFuZGxlciBhcyDnrYlcbiAgICBuYW1lOiAnYWxwaGEtaW1hZ2UnLFxuXG4gICAgLy8g5byV5pOO5YaF5a+55bqU55qE57G75Z6LXG4gICAgYXNzZXRUeXBlOiAnY2MuSW1hZ2VBc3NldCcsXG4gICAgaWNvbkluZm86IHtcbiAgICAgICAgZGVmYXVsdDogZGVmYXVsdEljb25Db25maWcsXG4gICAgICAgIGdlbmVyYXRlVGh1bWJuYWlsKGFzc2V0OiBBc3NldCkge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICB0eXBlOiAnaW1hZ2UnLFxuICAgICAgICAgICAgICAgIHZhbHVlOiBhc3NldC5saWJyYXJ5ICsgJy5wbmcnLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSxcbiAgICB9LFxuXG4gICAgaW1wb3J0ZXI6IHtcbiAgICAgICAgLy8g54mI5pys5Y+35aaC5p6c5Y+Y5pu077yM5YiZ5Lya5by65Yi26YeN5paw5a+85YWlXG4gICAgICAgIHZlcnNpb246ICcxLjAuMScsXG4gICAgICAgIC8qKlxuICAgICAgICAgKiDlrp7pmYXlr7zlhaXmtYHnqItcbiAgICAgICAgICog6ZyA6KaB6Ieq5bex5o6n5Yi25piv5ZCm55Sf5oiQ44CB5ou36LSd5paH5Lu2XG4gICAgICAgICAqXG4gICAgICAgICAqIOi/lOWbnuaYr+WQpuWvvOWFpeaIkOWKn+eahCBib29sZWFuXG4gICAgICAgICAqIOWmguaenOi/lOWbniBmYWxzZe+8jOWImeS4i+asoeWQr+WKqOi/mOS8mumHjeaWsOWvvOWFpVxuICAgICAgICAgKiBAcGFyYW0gYXNzZXRcbiAgICAgICAgICovXG4gICAgICAgIGFzeW5jIGltcG9ydChhc3NldDogVmlydHVhbEFzc2V0KSB7XG4gICAgICAgICAgICBpZiAoIWFzc2V0LnBhcmVudCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHBhcmVudCA9IGFzc2V0LnBhcmVudCBhcyBBc3NldDtcbiAgICAgICAgICAgIGNvbnN0IHNvdXJjZSA9IHV0aWxzLlBhdGgucmVzb2x2ZVRvUmF3KHBhcmVudC51c2VyRGF0YS5hbHBoYSk7XG4gICAgICAgICAgICBPYmplY3QuYXNzaWduKGFzc2V0LnVzZXJEYXRhLCBwYXJlbnQudXNlckRhdGEpO1xuICAgICAgICAgICAgZGVsZXRlIGFzc2V0LnVzZXJEYXRhLnR5cGU7XG4gICAgICAgICAgICBkZWxldGUgYXNzZXQudXNlckRhdGEuYWxwaGE7XG4gICAgICAgICAgICBhc3NldC51c2VyRGF0YS5pc1JHQkUgPSBmYWxzZTtcblxuICAgICAgICAgICAgLy8g5Li65LiN5ZCM5a+85YWl57G75Z6L55qE5Zu+54mH6K6+572u5Lyq5b2x55qE6buY6K6k5YC8XG4gICAgICAgICAgICBpZiAoYXNzZXQudXNlckRhdGEuZml4QWxwaGFUcmFuc3BhcmVuY3lBcnRpZmFjdHMgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGFzc2V0LnVzZXJEYXRhLmZpeEFscGhhVHJhbnNwYXJlbmN5QXJ0aWZhY3RzID0gaXNDYXBhYmxlVG9GaXhBbHBoYVRyYW5zcGFyZW5jeUFydGlmYWN0cyhcbiAgICAgICAgICAgICAgICAgICAgYXNzZXQsXG4gICAgICAgICAgICAgICAgICAgIHBhcmVudC51c2VyRGF0YS50eXBlLFxuICAgICAgICAgICAgICAgICAgICBwYXJlbnQuZXh0bmFtZSxcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBpbWFnZURhdGFCdWZmZXJPcmltYWdlUGF0aCA9IGF3YWl0IGhhbmRsZUltYWdlVXNlckRhdGEoYXNzZXQsIHNvdXJjZSwgJy5wbmcnKTtcbiAgICAgICAgICAgIGF3YWl0IHNhdmVJbWFnZUFzc2V0KGFzc2V0LCBpbWFnZURhdGFCdWZmZXJPcmltYWdlUGF0aCwgJy5wbmcnLCAnYWxwaGEnKTtcbiAgICAgICAgICAgIGF3YWl0IGltcG9ydFdpdGhUeXBlKGFzc2V0LCBwYXJlbnQudXNlckRhdGEudHlwZSwgJ2FscGhhJywgcGFyZW50LmV4dG5hbWUpO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0sXG4gICAgfSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IEFscGhhSW1hZ2VIYW5kbGVyO1xuIl19