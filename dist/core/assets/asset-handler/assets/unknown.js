'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnknownHandler = void 0;
const asset_db_1 = require("@cocos/asset-db");
const cc_1 = require("cc");
const utils_1 = require("../utils");
exports.UnknownHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: '*',
    // 引擎内对应的类型
    assetType: 'cc.Asset',
    iconInfo: {
        default: {
            type: 'icon',
            value: 'file',
        },
        generateThumbnail(asset) {
            let val = 'file';
            switch (asset.extname) {
                case '.zip':
                    val = 'zip';
                    break;
                case '.html':
                    val = 'html5';
                    break;
                case '.bin':
                    val = 'bin';
                    break;
                case '.svg':
                    val = 'svg';
                    break;
            }
            return {
                type: 'icon',
                value: val,
            };
        },
    },
    async open() {
        return false;
    },
    /**
     * 检查文件是否适用于这个 Handler
     * @param asset
     */
    async validate(asset) {
        return !asset.isDirectory();
    },
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '1.0.0',
        /**
         * 实际导入流程
         *
         * 返回是否导入成功的标记
         * 如果返回 false，则 imported 标记不会变成 true
         * 后续的一系列操作都不会执行
         * @param asset
         */
        async import(asset) {
            // 虚拟的未知类型资源不做处理
            if (!(asset instanceof asset_db_1.Asset)) {
                return true;
            }
            // 如果当前资源没有导入，则开始导入当前资源
            await asset.copyToLibrary(asset.extname, asset.source);
            const unknowAsset = new cc_1.Asset();
            unknowAsset.name = asset.basename;
            // @ts-ignore
            unknowAsset._setRawAsset(asset.extname);
            const serializeJSON = EditorExtends.serialize(unknowAsset);
            await asset.saveToLibrary('.json', serializeJSON);
            const depends = (0, utils_1.getDependUUIDList)(serializeJSON);
            asset.setData('depends', depends);
            return true;
        },
    },
};
exports.default = exports.UnknownHandler;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidW5rbm93bi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9hc3NldC1oYW5kbGVyL2Fzc2V0cy91bmtub3duLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7O0FBRWIsOENBQXNEO0FBQ3RELDJCQUFzQztBQUV0QyxvQ0FBNkM7QUFHaEMsUUFBQSxjQUFjLEdBQWlCO0lBQ3hDLGdDQUFnQztJQUNoQyxJQUFJLEVBQUUsR0FBRztJQUVULFdBQVc7SUFDWCxTQUFTLEVBQUUsVUFBVTtJQUVyQixRQUFRLEVBQUU7UUFDTixPQUFPLEVBQUU7WUFDTCxJQUFJLEVBQUUsTUFBTTtZQUNaLEtBQUssRUFBRSxNQUFNO1NBQ2hCO1FBQ0QsaUJBQWlCLENBQUMsS0FBWTtZQUMxQixJQUFJLEdBQUcsR0FBRyxNQUFNLENBQUM7WUFDakIsUUFBUSxLQUFLLENBQUMsT0FBTyxFQUFFLENBQUM7Z0JBQ3BCLEtBQUssTUFBTTtvQkFDUCxHQUFHLEdBQUcsS0FBSyxDQUFDO29CQUNaLE1BQU07Z0JBQ1YsS0FBSyxPQUFPO29CQUNSLEdBQUcsR0FBRyxPQUFPLENBQUM7b0JBQ2QsTUFBTTtnQkFDVixLQUFLLE1BQU07b0JBQ1AsR0FBRyxHQUFHLEtBQUssQ0FBQztvQkFDWixNQUFNO2dCQUNWLEtBQUssTUFBTTtvQkFDUCxHQUFHLEdBQUcsS0FBSyxDQUFDO29CQUNaLE1BQU07WUFDZCxDQUFDO1lBQ0QsT0FBTztnQkFDSCxJQUFJLEVBQUUsTUFBTTtnQkFDWixLQUFLLEVBQUUsR0FBRzthQUNiLENBQUM7UUFDTixDQUFDO0tBQ0o7SUFFRCxLQUFLLENBQUMsSUFBSTtRQUVOLE9BQU8sS0FBSyxDQUFDO0lBQ2pCLENBQUM7SUFFRDs7O09BR0c7SUFDSCxLQUFLLENBQUMsUUFBUSxDQUFDLEtBQTJCO1FBQ3RDLE9BQU8sQ0FBQyxLQUFLLENBQUMsV0FBVyxFQUFFLENBQUM7SUFDaEMsQ0FBQztJQUVELFFBQVEsRUFBRTtRQUNOLG1CQUFtQjtRQUNuQixPQUFPLEVBQUUsT0FBTztRQUNoQjs7Ozs7OztXQU9HO1FBQ0gsS0FBSyxDQUFDLE1BQU0sQ0FBQyxLQUFZO1lBQ3JCLGdCQUFnQjtZQUNoQixJQUFJLENBQUMsQ0FBQyxLQUFLLFlBQVksZ0JBQUssQ0FBQyxFQUFFLENBQUM7Z0JBQzVCLE9BQU8sSUFBSSxDQUFDO1lBQ2hCLENBQUM7WUFFRCx1QkFBdUI7WUFDdkIsTUFBTSxLQUFLLENBQUMsYUFBYSxDQUFDLEtBQUssQ0FBQyxPQUFPLEVBQUUsS0FBSyxDQUFDLE1BQU0sQ0FBQyxDQUFDO1lBRXZELE1BQU0sV0FBVyxHQUFHLElBQUksVUFBTyxFQUFFLENBQUM7WUFDbEMsV0FBVyxDQUFDLElBQUksR0FBRyxLQUFLLENBQUMsUUFBUSxDQUFDO1lBQ2xDLGFBQWE7WUFDYixXQUFXLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQUMsQ0FBQztZQUV4QyxNQUFNLGFBQWEsR0FBRyxhQUFhLENBQUMsU0FBUyxDQUFDLFdBQVcsQ0FBQyxDQUFDO1lBQzNELE1BQU0sS0FBSyxDQUFDLGFBQWEsQ0FBQyxPQUFPLEVBQUUsYUFBYSxDQUFDLENBQUM7WUFFbEQsTUFBTSxPQUFPLEdBQUcsSUFBQSx5QkFBaUIsRUFBQyxhQUFhLENBQUMsQ0FBQztZQUNqRCxLQUFLLENBQUMsT0FBTyxDQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsQ0FBQztZQUVsQyxPQUFPLElBQUksQ0FBQztRQUNoQixDQUFDO0tBQ0o7Q0FDSixDQUFDO0FBRUYsa0JBQWUsc0JBQWMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IHsgQXNzZXQsIFZpcnR1YWxBc3NldCB9IGZyb20gJ0Bjb2Nvcy9hc3NldC1kYic7XG5pbXBvcnQgeyBBc3NldCBhcyBjY0Fzc2V0IH0gZnJvbSAnY2MnO1xuXG5pbXBvcnQgeyBnZXREZXBlbmRVVUlETGlzdCB9IGZyb20gJy4uL3V0aWxzJztcbmltcG9ydCB7IEFzc2V0SGFuZGxlciB9IGZyb20gJy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuXG5leHBvcnQgY29uc3QgVW5rbm93bkhhbmRsZXI6IEFzc2V0SGFuZGxlciA9IHtcbiAgICAvLyBIYW5kbGVyIOeahOWQjeWtl++8jOeUqOS6juaMh+WumiBIYW5kbGVyIGFzIOetiVxuICAgIG5hbWU6ICcqJyxcblxuICAgIC8vIOW8leaTjuWGheWvueW6lOeahOexu+Wei1xuICAgIGFzc2V0VHlwZTogJ2NjLkFzc2V0JyxcblxuICAgIGljb25JbmZvOiB7XG4gICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgIHR5cGU6ICdpY29uJyxcbiAgICAgICAgICAgIHZhbHVlOiAnZmlsZScsXG4gICAgICAgIH0sXG4gICAgICAgIGdlbmVyYXRlVGh1bWJuYWlsKGFzc2V0OiBBc3NldCkge1xuICAgICAgICAgICAgbGV0IHZhbCA9ICdmaWxlJztcbiAgICAgICAgICAgIHN3aXRjaCAoYXNzZXQuZXh0bmFtZSkge1xuICAgICAgICAgICAgICAgIGNhc2UgJy56aXAnOlxuICAgICAgICAgICAgICAgICAgICB2YWwgPSAnemlwJztcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSAnLmh0bWwnOlxuICAgICAgICAgICAgICAgICAgICB2YWwgPSAnaHRtbDUnO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlICcuYmluJzpcbiAgICAgICAgICAgICAgICAgICAgdmFsID0gJ2Jpbic7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgJy5zdmcnOlxuICAgICAgICAgICAgICAgICAgICB2YWwgPSAnc3ZnJztcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHR5cGU6ICdpY29uJyxcbiAgICAgICAgICAgICAgICB2YWx1ZTogdmFsLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfSxcbiAgICB9LFxuXG4gICAgYXN5bmMgb3BlbigpIHtcblxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIOajgOafpeaWh+S7tuaYr+WQpumAgueUqOS6jui/meS4qiBIYW5kbGVyXG4gICAgICogQHBhcmFtIGFzc2V0XG4gICAgICovXG4gICAgYXN5bmMgdmFsaWRhdGUoYXNzZXQ6IFZpcnR1YWxBc3NldCB8IEFzc2V0KSB7XG4gICAgICAgIHJldHVybiAhYXNzZXQuaXNEaXJlY3RvcnkoKTtcbiAgICB9LFxuXG4gICAgaW1wb3J0ZXI6IHtcbiAgICAgICAgLy8g54mI5pys5Y+35aaC5p6c5Y+Y5pu077yM5YiZ5Lya5by65Yi26YeN5paw5a+85YWlXG4gICAgICAgIHZlcnNpb246ICcxLjAuMCcsXG4gICAgICAgIC8qKlxuICAgICAgICAgKiDlrp7pmYXlr7zlhaXmtYHnqItcbiAgICAgICAgICpcbiAgICAgICAgICog6L+U5Zue5piv5ZCm5a+85YWl5oiQ5Yqf55qE5qCH6K6wXG4gICAgICAgICAqIOWmguaenOi/lOWbniBmYWxzZe+8jOWImSBpbXBvcnRlZCDmoIforrDkuI3kvJrlj5jmiJAgdHJ1ZVxuICAgICAgICAgKiDlkI7nu63nmoTkuIDns7vliJfmk43kvZzpg73kuI3kvJrmiafooYxcbiAgICAgICAgICogQHBhcmFtIGFzc2V0XG4gICAgICAgICAqL1xuICAgICAgICBhc3luYyBpbXBvcnQoYXNzZXQ6IEFzc2V0KSB7XG4gICAgICAgICAgICAvLyDomZrmi5/nmoTmnKrnn6XnsbvlnovotYTmupDkuI3lgZrlpITnkIZcbiAgICAgICAgICAgIGlmICghKGFzc2V0IGluc3RhbmNlb2YgQXNzZXQpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIOWmguaenOW9k+WJjei1hOa6kOayoeacieWvvOWFpe+8jOWImeW8gOWni+WvvOWFpeW9k+WJjei1hOa6kFxuICAgICAgICAgICAgYXdhaXQgYXNzZXQuY29weVRvTGlicmFyeShhc3NldC5leHRuYW1lLCBhc3NldC5zb3VyY2UpO1xuXG4gICAgICAgICAgICBjb25zdCB1bmtub3dBc3NldCA9IG5ldyBjY0Fzc2V0KCk7XG4gICAgICAgICAgICB1bmtub3dBc3NldC5uYW1lID0gYXNzZXQuYmFzZW5hbWU7XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlXG4gICAgICAgICAgICB1bmtub3dBc3NldC5fc2V0UmF3QXNzZXQoYXNzZXQuZXh0bmFtZSk7XG5cbiAgICAgICAgICAgIGNvbnN0IHNlcmlhbGl6ZUpTT04gPSBFZGl0b3JFeHRlbmRzLnNlcmlhbGl6ZSh1bmtub3dBc3NldCk7XG4gICAgICAgICAgICBhd2FpdCBhc3NldC5zYXZlVG9MaWJyYXJ5KCcuanNvbicsIHNlcmlhbGl6ZUpTT04pO1xuXG4gICAgICAgICAgICBjb25zdCBkZXBlbmRzID0gZ2V0RGVwZW5kVVVJRExpc3Qoc2VyaWFsaXplSlNPTik7XG4gICAgICAgICAgICBhc3NldC5zZXREYXRhKCdkZXBlbmRzJywgZGVwZW5kcyk7XG5cbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9LFxuICAgIH0sXG59O1xuXG5leHBvcnQgZGVmYXVsdCBVbmtub3duSGFuZGxlcjtcbiJdfQ==