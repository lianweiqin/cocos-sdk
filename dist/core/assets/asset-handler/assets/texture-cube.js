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
exports.TextureCubeHandler = void 0;
exports.makeDefaultTextureCubeAssetUserData = makeDefaultTextureCubeAssetUserData;
const asset_db_1 = require("@cocos/asset-db");
const cc = __importStar(require("cc"));
const utils_1 = require("../utils");
const texture_base_1 = require("./texture-base");
const load_asset_sync_1 = require("./utils/load-asset-sync");
function makeDefaultTextureCubeAssetUserData() {
    const userData = (0, texture_base_1.makeDefaultTextureBaseAssetUserData)();
    userData.isRGBE = false;
    return userData;
}
exports.TextureCubeHandler = {
    name: 'texture-cube',
    assetType: 'cc.TextureCube',
    createInfo: {
        generateMenuInfo() {
            return [
                {
                    label: 'i18n:ENGINE.assets.newCubeMap',
                    fullFileName: 'cubemap.cubemap',
                    content: '',
                    name: 'default',
                },
            ];
        },
    },
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '1.0.4',
        /**
         * 实际导入流程
         * 需要自己控制是否生成、拷贝文件
         *
         * 返回是否导入成功的标记
         * 如果返回 false，则 imported 标记不会变成 true
         * 后续的一系列操作都不会执行
         * @param asset
         */
        async import(asset) {
            if (Object.getOwnPropertyNames(asset.userData).length === 0) {
                asset.assignUserData(makeDefaultTextureCubeAssetUserData(), true);
                asset.userData.isRGBE = false;
            }
            const userData = asset.userData;
            const faceNames = ['front', 'back', 'left', 'right', 'top', 'bottom'];
            const faceAssets = {};
            for (const faceName of faceNames) {
                let faceImageUUID = userData[faceName];
                if (!faceImageUUID) {
                    const defaultFaceUrl = `db://internal/default_cubemap/${faceName}.jpg`;
                    const uuid = (0, asset_db_1.queryUUID)(defaultFaceUrl);
                    if (uuid) {
                        faceImageUUID = uuid;
                    }
                    else {
                        throw new Error(`[[internal-error]] Default face url ${defaultFaceUrl} doesn't exists.`);
                    }
                }
                const face = (0, load_asset_sync_1.loadAssetSync)(faceImageUUID, cc.ImageAsset);
                if (!face) {
                    throw new Error(`Failed to load ${faceName} face of ${asset.uuid}.`);
                }
                faceAssets[faceName] = face;
            }
            const texture = new cc.TextureCube();
            (0, texture_base_1.applyTextureBaseAssetUserData)(userData, texture);
            if (asset.parent instanceof asset_db_1.Asset) {
                texture.name = asset.parent.basename || '';
            }
            texture.isRGBE = userData.isRGBE;
            texture._mipmaps = [faceAssets];
            const serializeJSON = EditorExtends.serialize(texture);
            await asset.saveToLibrary('.json', serializeJSON);
            const depends = (0, utils_1.getDependUUIDList)(serializeJSON);
            asset.setData('depends', depends);
            return true;
        },
    },
};
exports.default = exports.TextureCubeHandler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidGV4dHVyZS1jdWJlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYXNzZXRzL2Fzc2V0LWhhbmRsZXIvYXNzZXRzL3RleHR1cmUtY3ViZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFXQSxrRkFJQztBQWZELDhDQUFpRTtBQUNqRSx1Q0FBeUI7QUFJekIsb0NBQTZDO0FBQzdDLGlEQUFvRztBQUNwRyw2REFBd0Q7QUFJeEQsU0FBZ0IsbUNBQW1DO0lBQy9DLE1BQU0sUUFBUSxHQUFHLElBQUEsa0RBQW1DLEdBQUUsQ0FBQztJQUN0RCxRQUFnRCxDQUFDLE1BQU0sR0FBRyxLQUFLLENBQUM7SUFDakUsT0FBTyxRQUErQyxDQUFDO0FBQzNELENBQUM7QUFFWSxRQUFBLGtCQUFrQixHQUFpQjtJQUM1QyxJQUFJLEVBQUUsY0FBYztJQUVwQixTQUFTLEVBQUUsZ0JBQWdCO0lBRTNCLFVBQVUsRUFBRTtRQUNSLGdCQUFnQjtZQUNaLE9BQU87Z0JBQ0g7b0JBQ0ksS0FBSyxFQUFFLCtCQUErQjtvQkFDdEMsWUFBWSxFQUFFLGlCQUFpQjtvQkFDL0IsT0FBTyxFQUFFLEVBQUU7b0JBQ1gsSUFBSSxFQUFFLFNBQVM7aUJBQ2xCO2FBQ0osQ0FBQztRQUNOLENBQUM7S0FDSjtJQUNELFFBQVEsRUFBRTtRQUNOLG1CQUFtQjtRQUNuQixPQUFPLEVBQUUsT0FBTztRQUVoQjs7Ozs7Ozs7V0FRRztRQUNILEtBQUssQ0FBQyxNQUFNLENBQUMsS0FBbUI7WUFDNUIsSUFBSSxNQUFNLENBQUMsbUJBQW1CLENBQUMsS0FBSyxDQUFDLFFBQVEsQ0FBQyxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztnQkFDMUQsS0FBSyxDQUFDLGNBQWMsQ0FBQyxtQ0FBbUMsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDO2dCQUNsRSxLQUFLLENBQUMsUUFBUSxDQUFDLE1BQU0sR0FBRyxLQUFLLENBQUM7WUFDbEMsQ0FBQztZQUVELE1BQU0sUUFBUSxHQUFHLEtBQUssQ0FBQyxRQUFvQyxDQUFDO1lBRTVELE1BQU0sU0FBUyxHQUFlLENBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxNQUFNLEVBQUUsT0FBTyxFQUFFLEtBQUssRUFBRSxRQUFRLENBQUMsQ0FBQztZQUVsRixNQUFNLFVBQVUsR0FBRyxFQUFxQyxDQUFDO1lBQ3pELEtBQUssTUFBTSxRQUFRLElBQUksU0FBUyxFQUFFLENBQUM7Z0JBQy9CLElBQUksYUFBYSxHQUFHLFFBQVEsQ0FBQyxRQUFRLENBQUMsQ0FBQztnQkFDdkMsSUFBSSxDQUFDLGFBQWEsRUFBRSxDQUFDO29CQUNqQixNQUFNLGNBQWMsR0FBRyxpQ0FBaUMsUUFBUSxNQUFNLENBQUM7b0JBQ3ZFLE1BQU0sSUFBSSxHQUFHLElBQUEsb0JBQVMsRUFBQyxjQUFjLENBQUMsQ0FBQztvQkFDdkMsSUFBSSxJQUFJLEVBQUUsQ0FBQzt3QkFDUCxhQUFhLEdBQUcsSUFBSSxDQUFDO29CQUN6QixDQUFDO3lCQUFNLENBQUM7d0JBQ0osTUFBTSxJQUFJLEtBQUssQ0FBQyx1Q0FBdUMsY0FBYyxrQkFBa0IsQ0FBQyxDQUFDO29CQUM3RixDQUFDO2dCQUNMLENBQUM7Z0JBQ0QsTUFBTSxJQUFJLEdBQUcsSUFBQSwrQkFBYSxFQUFDLGFBQWEsRUFBRSxFQUFFLENBQUMsVUFBVSxDQUFDLENBQUM7Z0JBQ3pELElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztvQkFDUixNQUFNLElBQUksS0FBSyxDQUFDLGtCQUFrQixRQUFRLFlBQVksS0FBSyxDQUFDLElBQUksR0FBRyxDQUFDLENBQUM7Z0JBQ3pFLENBQUM7Z0JBQ0QsVUFBVSxDQUFDLFFBQVEsQ0FBQyxHQUFHLElBQUksQ0FBQztZQUNoQyxDQUFDO1lBRUQsTUFBTSxPQUFPLEdBQUcsSUFBSSxFQUFFLENBQUMsV0FBVyxFQUFFLENBQUM7WUFDckMsSUFBQSw0Q0FBNkIsRUFBQyxRQUFRLEVBQUUsT0FBTyxDQUFDLENBQUM7WUFDakQsSUFBSSxLQUFLLENBQUMsTUFBTSxZQUFZLGdCQUFLLEVBQUUsQ0FBQztnQkFDaEMsT0FBTyxDQUFDLElBQUksR0FBRyxLQUFLLENBQUMsTUFBTSxDQUFDLFFBQVEsSUFBSSxFQUFFLENBQUM7WUFDL0MsQ0FBQztZQUNELE9BQU8sQ0FBQyxNQUFNLEdBQUcsUUFBUSxDQUFDLE1BQU0sQ0FBQztZQUNqQyxPQUFPLENBQUMsUUFBUSxHQUFHLENBQUMsVUFBVSxDQUFDLENBQUM7WUFFaEMsTUFBTSxhQUFhLEdBQUcsYUFBYSxDQUFDLFNBQVMsQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUN2RCxNQUFNLEtBQUssQ0FBQyxhQUFhLENBQUMsT0FBTyxFQUFFLGFBQWEsQ0FBQyxDQUFDO1lBRWxELE1BQU0sT0FBTyxHQUFHLElBQUEseUJBQWlCLEVBQUMsYUFBYSxDQUFDLENBQUM7WUFDakQsS0FBSyxDQUFDLE9BQU8sQ0FBQyxTQUFTLEVBQUUsT0FBTyxDQUFDLENBQUM7WUFFbEMsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztLQUNKO0NBQ0osQ0FBQztBQUVGLGtCQUFlLDBCQUFrQixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgVmlydHVhbEFzc2V0LCBBc3NldCwgcXVlcnlVVUlEIH0gZnJvbSAnQGNvY29zL2Fzc2V0LWRiJztcbmltcG9ydCAqIGFzIGNjIGZyb20gJ2NjJztcblxuaW1wb3J0IHsgQXNzZXRIYW5kbGVyIH0gZnJvbSAnLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBUZXh0dXJlQ3ViZUFzc2V0VXNlckRhdGEgfSBmcm9tICcuLi8uLi9AdHlwZXMvdXNlckRhdGFzJztcbmltcG9ydCB7IGdldERlcGVuZFVVSURMaXN0IH0gZnJvbSAnLi4vdXRpbHMnO1xuaW1wb3J0IHsgbWFrZURlZmF1bHRUZXh0dXJlQmFzZUFzc2V0VXNlckRhdGEsIGFwcGx5VGV4dHVyZUJhc2VBc3NldFVzZXJEYXRhIH0gZnJvbSAnLi90ZXh0dXJlLWJhc2UnO1xuaW1wb3J0IHsgbG9hZEFzc2V0U3luYyB9IGZyb20gJy4vdXRpbHMvbG9hZC1hc3NldC1zeW5jJztcblxudHlwZSBGYWNlTmFtZSA9ICdmcm9udCcgfCAnYmFjaycgfCAnbGVmdCcgfCAncmlnaHQnIHwgJ3RvcCcgfCAnYm90dG9tJztcblxuZXhwb3J0IGZ1bmN0aW9uIG1ha2VEZWZhdWx0VGV4dHVyZUN1YmVBc3NldFVzZXJEYXRhKCk6IFRleHR1cmVDdWJlQXNzZXRVc2VyRGF0YSB7XG4gICAgY29uc3QgdXNlckRhdGEgPSBtYWtlRGVmYXVsdFRleHR1cmVCYXNlQXNzZXRVc2VyRGF0YSgpO1xuICAgICh1c2VyRGF0YSBhcyB1bmtub3duIGFzIFRleHR1cmVDdWJlQXNzZXRVc2VyRGF0YSkuaXNSR0JFID0gZmFsc2U7XG4gICAgcmV0dXJuIHVzZXJEYXRhIGFzIHVua25vd24gYXMgVGV4dHVyZUN1YmVBc3NldFVzZXJEYXRhO1xufVxuXG5leHBvcnQgY29uc3QgVGV4dHVyZUN1YmVIYW5kbGVyOiBBc3NldEhhbmRsZXIgPSB7XG4gICAgbmFtZTogJ3RleHR1cmUtY3ViZScsXG5cbiAgICBhc3NldFR5cGU6ICdjYy5UZXh0dXJlQ3ViZScsXG5cbiAgICBjcmVhdGVJbmZvOiB7XG4gICAgICAgIGdlbmVyYXRlTWVudUluZm8oKSB7XG4gICAgICAgICAgICByZXR1cm4gW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgbGFiZWw6ICdpMThuOkVOR0lORS5hc3NldHMubmV3Q3ViZU1hcCcsXG4gICAgICAgICAgICAgICAgICAgIGZ1bGxGaWxlTmFtZTogJ2N1YmVtYXAuY3ViZW1hcCcsXG4gICAgICAgICAgICAgICAgICAgIGNvbnRlbnQ6ICcnLFxuICAgICAgICAgICAgICAgICAgICBuYW1lOiAnZGVmYXVsdCcsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIF07XG4gICAgICAgIH0sXG4gICAgfSxcbiAgICBpbXBvcnRlcjoge1xuICAgICAgICAvLyDniYjmnKzlj7flpoLmnpzlj5jmm7TvvIzliJnkvJrlvLrliLbph43mlrDlr7zlhaVcbiAgICAgICAgdmVyc2lvbjogJzEuMC40JyxcblxuICAgICAgICAvKipcbiAgICAgICAgICog5a6e6ZmF5a+85YWl5rWB56iLXG4gICAgICAgICAqIOmcgOimgeiHquW3seaOp+WItuaYr+WQpueUn+aIkOOAgeaLt+i0neaWh+S7tlxuICAgICAgICAgKlxuICAgICAgICAgKiDov5Tlm57mmK/lkKblr7zlhaXmiJDlip/nmoTmoIforrBcbiAgICAgICAgICog5aaC5p6c6L+U5ZueIGZhbHNl77yM5YiZIGltcG9ydGVkIOagh+iusOS4jeS8muWPmOaIkCB0cnVlXG4gICAgICAgICAqIOWQjue7reeahOS4gOezu+WIl+aTjeS9nOmDveS4jeS8muaJp+ihjFxuICAgICAgICAgKiBAcGFyYW0gYXNzZXRcbiAgICAgICAgICovXG4gICAgICAgIGFzeW5jIGltcG9ydChhc3NldDogVmlydHVhbEFzc2V0KSB7XG4gICAgICAgICAgICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5TmFtZXMoYXNzZXQudXNlckRhdGEpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgICAgIGFzc2V0LmFzc2lnblVzZXJEYXRhKG1ha2VEZWZhdWx0VGV4dHVyZUN1YmVBc3NldFVzZXJEYXRhKCksIHRydWUpO1xuICAgICAgICAgICAgICAgIGFzc2V0LnVzZXJEYXRhLmlzUkdCRSA9IGZhbHNlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIFRleHR1cmVDdWJlQXNzZXRVc2VyRGF0YTtcblxuICAgICAgICAgICAgY29uc3QgZmFjZU5hbWVzOiBGYWNlTmFtZVtdID0gWydmcm9udCcsICdiYWNrJywgJ2xlZnQnLCAncmlnaHQnLCAndG9wJywgJ2JvdHRvbSddO1xuXG4gICAgICAgICAgICBjb25zdCBmYWNlQXNzZXRzID0ge30gYXMgUmVjb3JkPEZhY2VOYW1lLCBjYy5JbWFnZUFzc2V0PjtcbiAgICAgICAgICAgIGZvciAoY29uc3QgZmFjZU5hbWUgb2YgZmFjZU5hbWVzKSB7XG4gICAgICAgICAgICAgICAgbGV0IGZhY2VJbWFnZVVVSUQgPSB1c2VyRGF0YVtmYWNlTmFtZV07XG4gICAgICAgICAgICAgICAgaWYgKCFmYWNlSW1hZ2VVVUlEKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGRlZmF1bHRGYWNlVXJsID0gYGRiOi8vaW50ZXJuYWwvZGVmYXVsdF9jdWJlbWFwLyR7ZmFjZU5hbWV9LmpwZ2A7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHV1aWQgPSBxdWVyeVVVSUQoZGVmYXVsdEZhY2VVcmwpO1xuICAgICAgICAgICAgICAgICAgICBpZiAodXVpZCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZmFjZUltYWdlVVVJRCA9IHV1aWQ7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFtbaW50ZXJuYWwtZXJyb3JdXSBEZWZhdWx0IGZhY2UgdXJsICR7ZGVmYXVsdEZhY2VVcmx9IGRvZXNuJ3QgZXhpc3RzLmApO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNvbnN0IGZhY2UgPSBsb2FkQXNzZXRTeW5jKGZhY2VJbWFnZVVVSUQsIGNjLkltYWdlQXNzZXQpO1xuICAgICAgICAgICAgICAgIGlmICghZmFjZSkge1xuICAgICAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEZhaWxlZCB0byBsb2FkICR7ZmFjZU5hbWV9IGZhY2Ugb2YgJHthc3NldC51dWlkfS5gKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZmFjZUFzc2V0c1tmYWNlTmFtZV0gPSBmYWNlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCB0ZXh0dXJlID0gbmV3IGNjLlRleHR1cmVDdWJlKCk7XG4gICAgICAgICAgICBhcHBseVRleHR1cmVCYXNlQXNzZXRVc2VyRGF0YSh1c2VyRGF0YSwgdGV4dHVyZSk7XG4gICAgICAgICAgICBpZiAoYXNzZXQucGFyZW50IGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgICAgICAgICAgICB0ZXh0dXJlLm5hbWUgPSBhc3NldC5wYXJlbnQuYmFzZW5hbWUgfHwgJyc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0ZXh0dXJlLmlzUkdCRSA9IHVzZXJEYXRhLmlzUkdCRTtcbiAgICAgICAgICAgIHRleHR1cmUuX21pcG1hcHMgPSBbZmFjZUFzc2V0c107XG5cbiAgICAgICAgICAgIGNvbnN0IHNlcmlhbGl6ZUpTT04gPSBFZGl0b3JFeHRlbmRzLnNlcmlhbGl6ZSh0ZXh0dXJlKTtcbiAgICAgICAgICAgIGF3YWl0IGFzc2V0LnNhdmVUb0xpYnJhcnkoJy5qc29uJywgc2VyaWFsaXplSlNPTik7XG5cbiAgICAgICAgICAgIGNvbnN0IGRlcGVuZHMgPSBnZXREZXBlbmRVVUlETGlzdChzZXJpYWxpemVKU09OKTtcbiAgICAgICAgICAgIGFzc2V0LnNldERhdGEoJ2RlcGVuZHMnLCBkZXBlbmRzKTtcblxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0sXG4gICAgfSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IFRleHR1cmVDdWJlSGFuZGxlcjtcbiJdfQ==