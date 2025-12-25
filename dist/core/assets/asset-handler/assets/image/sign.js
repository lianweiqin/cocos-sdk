"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignImageHandler = void 0;
const utils_1 = require("./utils");
const utils_2 = __importDefault(require("../../../../base/utils"));
exports.SignImageHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'sign-image',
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
            const source = utils_2.default.Path.resolveToRaw(parent.userData.sign);
            Object.assign(asset.userData, parent.userData);
            delete asset.userData.type;
            delete asset.userData.sign;
            asset.userData.isRGBE = false;
            // 为不同导入类型的图片设置伪影的默认值
            if (asset.userData.fixAlphaTransparencyArtifacts === undefined) {
                asset.userData.fixAlphaTransparencyArtifacts = (0, utils_1.isCapableToFixAlphaTransparencyArtifacts)(asset, parent.userData.type, parent.extname);
            }
            const imageDataBufferOrimagePath = await (0, utils_1.handleImageUserData)(asset, source, '.png');
            await (0, utils_1.saveImageAsset)(asset, imageDataBufferOrimagePath, '.png', 'sign');
            await (0, utils_1.importWithType)(asset, parent.userData.type, 'sign', parent.extname);
            return true;
        },
    },
};
exports.default = exports.SignImageHandler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2lnbi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9hc3NldC1oYW5kbGVyL2Fzc2V0cy9pbWFnZS9zaWduLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7OztBQUVBLG1DQUEySTtBQUMzSSxtRUFBMkM7QUFFOUIsUUFBQSxnQkFBZ0IsR0FBaUI7SUFDMUMsZ0NBQWdDO0lBQ2hDLElBQUksRUFBRSxZQUFZO0lBRWxCLFdBQVc7SUFDWCxTQUFTLEVBQUUsZUFBZTtJQUUxQixRQUFRLEVBQUU7UUFDTixPQUFPLEVBQUUseUJBQWlCO1FBQzFCLGlCQUFpQixDQUFDLEtBQVk7WUFDMUIsT0FBTztnQkFDSCxJQUFJLEVBQUUsT0FBTztnQkFDYixLQUFLLEVBQUUsS0FBSyxDQUFDLE9BQU8sR0FBRyxNQUFNO2FBQ2hDLENBQUM7UUFDTixDQUFDO0tBQ0o7SUFFRCxRQUFRLEVBQUU7UUFDTixtQkFBbUI7UUFDbkIsT0FBTyxFQUFFLE9BQU87UUFDaEI7Ozs7Ozs7V0FPRztRQUNILEtBQUssQ0FBQyxNQUFNLENBQUMsS0FBbUI7WUFDNUIsSUFBSSxDQUFDLEtBQUssQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDaEIsT0FBTyxLQUFLLENBQUM7WUFDakIsQ0FBQztZQUNELE1BQU0sTUFBTSxHQUFHLEtBQUssQ0FBQyxNQUFlLENBQUM7WUFDckMsTUFBTSxNQUFNLEdBQUcsZUFBSyxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUM3RCxNQUFNLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxRQUFRLEVBQUUsTUFBTSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1lBQy9DLE9BQU8sS0FBSyxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUM7WUFDM0IsT0FBTyxLQUFLLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQztZQUMzQixLQUFLLENBQUMsUUFBUSxDQUFDLE1BQU0sR0FBRyxLQUFLLENBQUM7WUFFOUIscUJBQXFCO1lBQ3JCLElBQUksS0FBSyxDQUFDLFFBQVEsQ0FBQyw2QkFBNkIsS0FBSyxTQUFTLEVBQUUsQ0FBQztnQkFDN0QsS0FBSyxDQUFDLFFBQVEsQ0FBQyw2QkFBNkIsR0FBRyxJQUFBLGdEQUF3QyxFQUNuRixLQUFLLEVBQ0wsTUFBTSxDQUFDLFFBQVEsQ0FBQyxJQUFJLEVBQ3BCLE1BQU0sQ0FBQyxPQUFPLENBQ2pCLENBQUM7WUFDTixDQUFDO1lBRUQsTUFBTSwwQkFBMEIsR0FBRyxNQUFNLElBQUEsMkJBQW1CLEVBQUMsS0FBSyxFQUFFLE1BQU0sRUFBRSxNQUFNLENBQUMsQ0FBQztZQUNwRixNQUFNLElBQUEsc0JBQWMsRUFBQyxLQUFLLEVBQUUsMEJBQTBCLEVBQUUsTUFBTSxFQUFFLE1BQU0sQ0FBQyxDQUFDO1lBQ3hFLE1BQU0sSUFBQSxzQkFBYyxFQUFDLEtBQUssRUFBRSxNQUFNLENBQUMsUUFBUSxDQUFDLElBQUksRUFBRSxNQUFNLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQzFFLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7S0FDSjtDQUNKLENBQUM7QUFDRixrQkFBZSx3QkFBZ0IsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFzc2V0LCBWaXJ0dWFsQXNzZXQgfSBmcm9tICdAY29jb3MvYXNzZXQtZGInO1xuaW1wb3J0IHsgQXNzZXRIYW5kbGVyLCBUaHVtYm5haWxJbmZvIH0gZnJvbSAnLi4vLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBkZWZhdWx0SWNvbkNvbmZpZywgaGFuZGxlSW1hZ2VVc2VyRGF0YSwgaW1wb3J0V2l0aFR5cGUsIGlzQ2FwYWJsZVRvRml4QWxwaGFUcmFuc3BhcmVuY3lBcnRpZmFjdHMsIHNhdmVJbWFnZUFzc2V0IH0gZnJvbSAnLi91dGlscyc7XG5pbXBvcnQgdXRpbHMgZnJvbSAnLi4vLi4vLi4vLi4vYmFzZS91dGlscyc7XG5cbmV4cG9ydCBjb25zdCBTaWduSW1hZ2VIYW5kbGVyOiBBc3NldEhhbmRsZXIgPSB7XG4gICAgLy8gSGFuZGxlciDnmoTlkI3lrZfvvIznlKjkuo7mjIflrpogSGFuZGxlciBhcyDnrYlcbiAgICBuYW1lOiAnc2lnbi1pbWFnZScsXG5cbiAgICAvLyDlvJXmk47lhoXlr7nlupTnmoTnsbvlnotcbiAgICBhc3NldFR5cGU6ICdjYy5JbWFnZUFzc2V0JyxcblxuICAgIGljb25JbmZvOiB7XG4gICAgICAgIGRlZmF1bHQ6IGRlZmF1bHRJY29uQ29uZmlnLFxuICAgICAgICBnZW5lcmF0ZVRodW1ibmFpbChhc3NldDogQXNzZXQpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgdHlwZTogJ2ltYWdlJyxcbiAgICAgICAgICAgICAgICB2YWx1ZTogYXNzZXQubGlicmFyeSArICcucG5nJyxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH0sXG4gICAgfSxcblxuICAgIGltcG9ydGVyOiB7XG4gICAgICAgIC8vIOeJiOacrOWPt+WmguaenOWPmOabtO+8jOWImeS8muW8uuWItumHjeaWsOWvvOWFpVxuICAgICAgICB2ZXJzaW9uOiAnMS4wLjEnLFxuICAgICAgICAvKipcbiAgICAgICAgICog5a6e6ZmF5a+85YWl5rWB56iLXG4gICAgICAgICAqIOmcgOimgeiHquW3seaOp+WItuaYr+WQpueUn+aIkOOAgeaLt+i0neaWh+S7tlxuICAgICAgICAgKlxuICAgICAgICAgKiDov5Tlm57mmK/lkKblr7zlhaXmiJDlip/nmoQgYm9vbGVhblxuICAgICAgICAgKiDlpoLmnpzov5Tlm54gZmFsc2XvvIzliJnkuIvmrKHlkK/liqjov5jkvJrph43mlrDlr7zlhaVcbiAgICAgICAgICogQHBhcmFtIGFzc2V0XG4gICAgICAgICAqL1xuICAgICAgICBhc3luYyBpbXBvcnQoYXNzZXQ6IFZpcnR1YWxBc3NldCkge1xuICAgICAgICAgICAgaWYgKCFhc3NldC5wYXJlbnQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBwYXJlbnQgPSBhc3NldC5wYXJlbnQgYXMgQXNzZXQ7XG4gICAgICAgICAgICBjb25zdCBzb3VyY2UgPSB1dGlscy5QYXRoLnJlc29sdmVUb1JhdyhwYXJlbnQudXNlckRhdGEuc2lnbik7XG4gICAgICAgICAgICBPYmplY3QuYXNzaWduKGFzc2V0LnVzZXJEYXRhLCBwYXJlbnQudXNlckRhdGEpO1xuICAgICAgICAgICAgZGVsZXRlIGFzc2V0LnVzZXJEYXRhLnR5cGU7XG4gICAgICAgICAgICBkZWxldGUgYXNzZXQudXNlckRhdGEuc2lnbjtcbiAgICAgICAgICAgIGFzc2V0LnVzZXJEYXRhLmlzUkdCRSA9IGZhbHNlO1xuXG4gICAgICAgICAgICAvLyDkuLrkuI3lkIzlr7zlhaXnsbvlnovnmoTlm77niYforr7nva7kvKrlvbHnmoTpu5jorqTlgLxcbiAgICAgICAgICAgIGlmIChhc3NldC51c2VyRGF0YS5maXhBbHBoYVRyYW5zcGFyZW5jeUFydGlmYWN0cyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgYXNzZXQudXNlckRhdGEuZml4QWxwaGFUcmFuc3BhcmVuY3lBcnRpZmFjdHMgPSBpc0NhcGFibGVUb0ZpeEFscGhhVHJhbnNwYXJlbmN5QXJ0aWZhY3RzKFxuICAgICAgICAgICAgICAgICAgICBhc3NldCxcbiAgICAgICAgICAgICAgICAgICAgcGFyZW50LnVzZXJEYXRhLnR5cGUsXG4gICAgICAgICAgICAgICAgICAgIHBhcmVudC5leHRuYW1lLFxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnN0IGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoID0gYXdhaXQgaGFuZGxlSW1hZ2VVc2VyRGF0YShhc3NldCwgc291cmNlLCAnLnBuZycpO1xuICAgICAgICAgICAgYXdhaXQgc2F2ZUltYWdlQXNzZXQoYXNzZXQsIGltYWdlRGF0YUJ1ZmZlck9yaW1hZ2VQYXRoLCAnLnBuZycsICdzaWduJyk7XG4gICAgICAgICAgICBhd2FpdCBpbXBvcnRXaXRoVHlwZShhc3NldCwgcGFyZW50LnVzZXJEYXRhLnR5cGUsICdzaWduJywgcGFyZW50LmV4dG5hbWUpO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0sXG4gICAgfSxcbn07XG5leHBvcnQgZGVmYXVsdCBTaWduSW1hZ2VIYW5kbGVyO1xuIl19