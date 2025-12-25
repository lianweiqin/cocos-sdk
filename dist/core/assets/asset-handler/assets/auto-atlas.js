"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const texture_base_1 = require("./texture-base");
const utils_1 = require("../utils");
const defaultAutoAtlasUserData = {
    maxWidth: 1024,
    maxHeight: 1024,
    // padding of image.
    padding: 2,
    allowRotation: true,
    forceSquared: false,
    powerOfTwo: false,
    algorithm: 'MaxRects',
    format: 'png',
    quality: 80,
    contourBleed: true,
    paddingBleed: true,
    filterUnused: true,
    removeTextureInBundle: true,
    removeImageInBundle: true,
    removeSpriteAtlasInBundle: true,
    compressSettings: {},
    textureSetting: (0, texture_base_1.makeDefaultTextureBaseAssetUserData)(),
};
const AutoAtlasHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'auto-atlas',
    // pac 文件实际上在编辑器下没用到，只有构建时会用。因此这里把类型设置为 cc.SpriteAtlas，方便构建时当成图集来处理。
    assetType: 'cc.SpriteAtlas',
    createInfo: {
        generateMenuInfo() {
            return [
                {
                    label: 'i18n:ENGINE.assets.newPac',
                    fullFileName: 'auto-atlas.pac',
                    template: `db://internal/default_file_content/${AutoAtlasHandler.name}/default.pac`,
                    name: 'default',
                },
            ];
        },
    },
    importer: {
        version: '1.0.8',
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
            const userData = asset.userData;
            // @ts-ignore
            Object.keys(defaultAutoAtlasUserData).forEach((key) => {
                if (!(key in userData)) {
                    // @ts-ignore
                    userData[key] = defaultAutoAtlasUserData[key];
                }
            });
            // @ts-ignore
            const autoAtlas = new cc.SpriteAtlas();
            autoAtlas.name = asset.basename || '';
            const serializeJSON = EditorExtends.serialize(autoAtlas);
            await asset.saveToLibrary('.json', serializeJSON);
            const depends = (0, utils_1.getDependUUIDList)(serializeJSON);
            asset.setData('depends', depends);
            return true;
        },
    },
};
exports.default = AutoAtlasHandler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXV0by1hdGxhcy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9hc3NldC1oYW5kbGVyL2Fzc2V0cy9hdXRvLWF0bGFzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7O0FBQ0EsaURBQXFFO0FBRXJFLG9DQUE2QztBQUk3QyxNQUFNLHdCQUF3QixHQUFHO0lBQzdCLFFBQVEsRUFBRSxJQUFJO0lBQ2QsU0FBUyxFQUFFLElBQUk7SUFFZixvQkFBb0I7SUFDcEIsT0FBTyxFQUFFLENBQUM7SUFFVixhQUFhLEVBQUUsSUFBSTtJQUNuQixZQUFZLEVBQUUsS0FBSztJQUNuQixVQUFVLEVBQUUsS0FBSztJQUNqQixTQUFTLEVBQUUsVUFBVTtJQUNyQixNQUFNLEVBQUUsS0FBSztJQUNiLE9BQU8sRUFBRSxFQUFFO0lBQ1gsWUFBWSxFQUFFLElBQUk7SUFDbEIsWUFBWSxFQUFFLElBQUk7SUFDbEIsWUFBWSxFQUFFLElBQUk7SUFDbEIscUJBQXFCLEVBQUUsSUFBSTtJQUMzQixtQkFBbUIsRUFBRSxJQUFJO0lBQ3pCLHlCQUF5QixFQUFFLElBQUk7SUFDL0IsZ0JBQWdCLEVBQUUsRUFBRTtJQUNwQixjQUFjLEVBQUUsSUFBQSxrREFBbUMsR0FBRTtDQUN4RCxDQUFDO0FBRUYsTUFBTSxnQkFBZ0IsR0FBaUI7SUFDbkMsZ0NBQWdDO0lBQ2hDLElBQUksRUFBRSxZQUFZO0lBRWxCLG9FQUFvRTtJQUNwRSxTQUFTLEVBQUUsZ0JBQWdCO0lBQzNCLFVBQVUsRUFBRTtRQUNSLGdCQUFnQjtZQUNaLE9BQU87Z0JBQ0g7b0JBQ0ksS0FBSyxFQUFFLDJCQUEyQjtvQkFDbEMsWUFBWSxFQUFFLGdCQUFnQjtvQkFDOUIsUUFBUSxFQUFFLHNDQUFzQyxnQkFBZ0IsQ0FBQyxJQUFJLGNBQWM7b0JBQ25GLElBQUksRUFBRSxTQUFTO2lCQUNsQjthQUNKLENBQUM7UUFDTixDQUFDO0tBQ0o7SUFFRCxRQUFRLEVBQUU7UUFDTixPQUFPLEVBQUUsT0FBTztRQUVoQjs7Ozs7Ozs7V0FRRztRQUNILEtBQUssQ0FBQyxNQUFNLENBQUMsS0FBWTtZQUNyQixNQUFNLFFBQVEsR0FBRyxLQUFLLENBQUMsUUFBa0MsQ0FBQztZQUMxRCxhQUFhO1lBQ2IsTUFBTSxDQUFDLElBQUksQ0FBQyx3QkFBd0IsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLEdBQVcsRUFBRSxFQUFFO2dCQUMxRCxJQUFJLENBQUMsQ0FBQyxHQUFHLElBQUksUUFBUSxDQUFDLEVBQUUsQ0FBQztvQkFDckIsYUFBYTtvQkFDYixRQUFRLENBQUMsR0FBRyxDQUFDLEdBQUcsd0JBQXdCLENBQUMsR0FBRyxDQUFDLENBQUM7Z0JBQ2xELENBQUM7WUFDTCxDQUFDLENBQUMsQ0FBQztZQUNILGFBQWE7WUFDYixNQUFNLFNBQVMsR0FBRyxJQUFJLEVBQUUsQ0FBQyxXQUFXLEVBQUUsQ0FBQztZQUN2QyxTQUFTLENBQUMsSUFBSSxHQUFHLEtBQUssQ0FBQyxRQUFRLElBQUksRUFBRSxDQUFDO1lBRXRDLE1BQU0sYUFBYSxHQUFHLGFBQWEsQ0FBQyxTQUFTLENBQUMsU0FBUyxDQUFDLENBQUM7WUFDekQsTUFBTSxLQUFLLENBQUMsYUFBYSxDQUFDLE9BQU8sRUFBRSxhQUFhLENBQUMsQ0FBQztZQUVsRCxNQUFNLE9BQU8sR0FBRyxJQUFBLHlCQUFpQixFQUFDLGFBQWEsQ0FBQyxDQUFDO1lBQ2pELEtBQUssQ0FBQyxPQUFPLENBQUMsU0FBUyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1lBRWxDLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7S0FDSjtDQUNKLENBQUM7QUFFRixrQkFBZSxnQkFBZ0IsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFzc2V0IH0gZnJvbSAnQGNvY29zL2Fzc2V0LWRiJztcbmltcG9ydCB7IG1ha2VEZWZhdWx0VGV4dHVyZUJhc2VBc3NldFVzZXJEYXRhIH0gZnJvbSAnLi90ZXh0dXJlLWJhc2UnO1xuXG5pbXBvcnQgeyBnZXREZXBlbmRVVUlETGlzdCB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCB7IEFzc2V0SGFuZGxlciB9IGZyb20gJy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgQXV0b0F0bGFzQXNzZXRVc2VyRGF0YSB9IGZyb20gJy4uLy4uL0B0eXBlcy91c2VyRGF0YXMnO1xuXG5jb25zdCBkZWZhdWx0QXV0b0F0bGFzVXNlckRhdGEgPSB7XG4gICAgbWF4V2lkdGg6IDEwMjQsXG4gICAgbWF4SGVpZ2h0OiAxMDI0LFxuXG4gICAgLy8gcGFkZGluZyBvZiBpbWFnZS5cbiAgICBwYWRkaW5nOiAyLFxuXG4gICAgYWxsb3dSb3RhdGlvbjogdHJ1ZSxcbiAgICBmb3JjZVNxdWFyZWQ6IGZhbHNlLFxuICAgIHBvd2VyT2ZUd286IGZhbHNlLFxuICAgIGFsZ29yaXRobTogJ01heFJlY3RzJyxcbiAgICBmb3JtYXQ6ICdwbmcnLFxuICAgIHF1YWxpdHk6IDgwLFxuICAgIGNvbnRvdXJCbGVlZDogdHJ1ZSxcbiAgICBwYWRkaW5nQmxlZWQ6IHRydWUsXG4gICAgZmlsdGVyVW51c2VkOiB0cnVlLFxuICAgIHJlbW92ZVRleHR1cmVJbkJ1bmRsZTogdHJ1ZSxcbiAgICByZW1vdmVJbWFnZUluQnVuZGxlOiB0cnVlLFxuICAgIHJlbW92ZVNwcml0ZUF0bGFzSW5CdW5kbGU6IHRydWUsXG4gICAgY29tcHJlc3NTZXR0aW5nczoge30sXG4gICAgdGV4dHVyZVNldHRpbmc6IG1ha2VEZWZhdWx0VGV4dHVyZUJhc2VBc3NldFVzZXJEYXRhKCksXG59O1xuXG5jb25zdCBBdXRvQXRsYXNIYW5kbGVyOiBBc3NldEhhbmRsZXIgPSB7XG4gICAgLy8gSGFuZGxlciDnmoTlkI3lrZfvvIznlKjkuo7mjIflrpogSGFuZGxlciBhcyDnrYlcbiAgICBuYW1lOiAnYXV0by1hdGxhcycsXG5cbiAgICAvLyBwYWMg5paH5Lu25a6e6ZmF5LiK5Zyo57yW6L6R5Zmo5LiL5rKh55So5Yiw77yM5Y+q5pyJ5p6E5bu65pe25Lya55So44CC5Zug5q2k6L+Z6YeM5oqK57G75Z6L6K6+572u5Li6IGNjLlNwcml0ZUF0bGFz77yM5pa55L6/5p6E5bu65pe25b2T5oiQ5Zu+6ZuG5p2l5aSE55CG44CCXG4gICAgYXNzZXRUeXBlOiAnY2MuU3ByaXRlQXRsYXMnLFxuICAgIGNyZWF0ZUluZm86IHtcbiAgICAgICAgZ2VuZXJhdGVNZW51SW5mbygpIHtcbiAgICAgICAgICAgIHJldHVybiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICBsYWJlbDogJ2kxOG46RU5HSU5FLmFzc2V0cy5uZXdQYWMnLFxuICAgICAgICAgICAgICAgICAgICBmdWxsRmlsZU5hbWU6ICdhdXRvLWF0bGFzLnBhYycsXG4gICAgICAgICAgICAgICAgICAgIHRlbXBsYXRlOiBgZGI6Ly9pbnRlcm5hbC9kZWZhdWx0X2ZpbGVfY29udGVudC8ke0F1dG9BdGxhc0hhbmRsZXIubmFtZX0vZGVmYXVsdC5wYWNgLFxuICAgICAgICAgICAgICAgICAgICBuYW1lOiAnZGVmYXVsdCcsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIF07XG4gICAgICAgIH0sXG4gICAgfSxcblxuICAgIGltcG9ydGVyOiB7XG4gICAgICAgIHZlcnNpb246ICcxLjAuOCcsXG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIOWunumZheWvvOWFpea1geeoi1xuICAgICAgICAgKiDpnIDopoHoh6rlt7HmjqfliLbmmK/lkKbnlJ/miJDjgIHmi7fotJ3mlofku7ZcbiAgICAgICAgICpcbiAgICAgICAgICog6L+U5Zue5piv5ZCm5a+85YWl5oiQ5Yqf55qE5qCH6K6wXG4gICAgICAgICAqIOWmguaenOi/lOWbniBmYWxzZe+8jOWImSBpbXBvcnRlZCDmoIforrDkuI3kvJrlj5jmiJAgdHJ1ZVxuICAgICAgICAgKiDlkI7nu63nmoTkuIDns7vliJfmk43kvZzpg73kuI3kvJrmiafooYxcbiAgICAgICAgICogQHBhcmFtIGFzc2V0XG4gICAgICAgICAqL1xuICAgICAgICBhc3luYyBpbXBvcnQoYXNzZXQ6IEFzc2V0KSB7XG4gICAgICAgICAgICBjb25zdCB1c2VyRGF0YSA9IGFzc2V0LnVzZXJEYXRhIGFzIEF1dG9BdGxhc0Fzc2V0VXNlckRhdGE7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICBPYmplY3Qua2V5cyhkZWZhdWx0QXV0b0F0bGFzVXNlckRhdGEpLmZvckVhY2goKGtleTogc3RyaW5nKSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKCEoa2V5IGluIHVzZXJEYXRhKSkge1xuICAgICAgICAgICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIHVzZXJEYXRhW2tleV0gPSBkZWZhdWx0QXV0b0F0bGFzVXNlckRhdGFba2V5XTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgIGNvbnN0IGF1dG9BdGxhcyA9IG5ldyBjYy5TcHJpdGVBdGxhcygpO1xuICAgICAgICAgICAgYXV0b0F0bGFzLm5hbWUgPSBhc3NldC5iYXNlbmFtZSB8fCAnJztcblxuICAgICAgICAgICAgY29uc3Qgc2VyaWFsaXplSlNPTiA9IEVkaXRvckV4dGVuZHMuc2VyaWFsaXplKGF1dG9BdGxhcyk7XG4gICAgICAgICAgICBhd2FpdCBhc3NldC5zYXZlVG9MaWJyYXJ5KCcuanNvbicsIHNlcmlhbGl6ZUpTT04pO1xuXG4gICAgICAgICAgICBjb25zdCBkZXBlbmRzID0gZ2V0RGVwZW5kVVVJRExpc3Qoc2VyaWFsaXplSlNPTik7XG4gICAgICAgICAgICBhc3NldC5zZXREYXRhKCdkZXBlbmRzJywgZGVwZW5kcyk7XG5cbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9LFxuICAgIH0sXG59O1xuXG5leHBvcnQgZGVmYXVsdCBBdXRvQXRsYXNIYW5kbGVyO1xuIl19