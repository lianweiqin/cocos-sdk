"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseEditor = void 0;
/**
 * 编辑器基类
 * 提供通用的编辑器功能和状态管理
 * @template TEditorAsset 编辑器处理的资产类型，如 IScene、INode 等
 * @template TEvents 事件类型
 */
class BaseEditor {
    /**
     * 当前打开的资源
     */
    entity = null;
    /**
     * reload 操作的 Promise，用于防止并发调用导致序列化失败
     * 所有调用者都等待这个 Promise，最终会得到基于最新数据的结果
     */
    _reloadPromise = null;
    /**
     * 标记是否有待处理的 reload 请求
     * 如果在一个 reload 执行期间有新的调用，设置此标志，确保最终基于最新数据执行
     */
    _pendingReload = false;
    getRootNode() {
        return this.entity ? this.entity.instance : null;
    }
    setCurrentOpen(entity) {
        this.entity = entity;
    }
    getIdentifier(assetInfo) {
        return {
            assetType: assetInfo.type,
            assetName: assetInfo.name,
            assetUuid: assetInfo.uuid,
            assetUrl: assetInfo.url,
        };
    }
    /**
     * 重载编辑器内容，提供并发保护
     * 如果已有 reload 正在执行，标记待处理标志，确保最终基于最新数据执行
     */
    async reload() {
        // 如果已有 reload 正在执行，标记需要重新执行，确保基于最新数据
        if (this._reloadPromise) {
            this._pendingReload = true;
            // 等待当前执行完成，最终会得到基于最新数据的结果
            return this._reloadPromise;
        }
        // 开始执行 reload
        return this._executeReload();
    }
    /**
     * 执行 reload 操作，支持自动重新执行以确保基于最新数据
     */
    async _executeReload() {
        // 创建新的 Promise，所有调用者都等待这个 Promise
        let resolveCurrent;
        let rejectCurrent;
        this._reloadPromise = new Promise((resolve, reject) => {
            resolveCurrent = resolve;
            rejectCurrent = reject;
        });
        // 执行实际的 reload 操作
        try {
            // 重置待处理标志
            this._pendingReload = false;
            // 执行 reload
            const result = await this._doReload();
            // 如果执行期间有新的 reload 请求，基于最新数据重新执行
            if (this._pendingReload) {
                // 递归执行，等待最新的结果
                const latestResult = await this._executeReload();
                // 解析当前 Promise 为最新结果
                resolveCurrent(latestResult);
                return latestResult;
            }
            else {
                // 没有待处理的请求，返回当前结果并清空 Promise
                resolveCurrent(result);
                this._reloadPromise = null;
                return result;
            }
        }
        catch (error) {
            // 如果出错，也要检查是否有待处理的请求
            if (this._pendingReload) {
                try {
                    // 尝试执行新的 reload，可能会成功
                    const latestResult = await this._executeReload();
                    resolveCurrent(latestResult);
                    return latestResult;
                }
                catch {
                    // 如果新的 reload 也失败，抛出原始错误
                    rejectCurrent(error);
                    this._reloadPromise = null;
                    throw error;
                }
            }
            else {
                // 没有待处理的请求，抛出错误并清空 Promise
                rejectCurrent(error);
                this._reloadPromise = null;
                throw error;
            }
        }
    }
}
exports.BaseEditor = BaseEditor;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFzZS1lZGl0b3IuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9zY2VuZS9zY2VuZS1wcm9jZXNzL3NlcnZpY2UvZWRpdG9ycy9iYXNlLWVkaXRvci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFHQTs7Ozs7R0FLRztBQUNILE1BQXNCLFVBQVU7SUFDNUI7O09BRUc7SUFDTyxNQUFNLEdBQXlCLElBQUksQ0FBQztJQUU5Qzs7O09BR0c7SUFDTyxjQUFjLEdBQWtDLElBQUksQ0FBQztJQUUvRDs7O09BR0c7SUFDSyxjQUFjLEdBQVksS0FBSyxDQUFDO0lBRWpDLFdBQVc7UUFDZCxPQUFPLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUM7SUFDckQsQ0FBQztJQUVNLGNBQWMsQ0FBQyxNQUE0QjtRQUM5QyxJQUFJLENBQUMsTUFBTSxHQUFHLE1BQU0sQ0FBQztJQUN6QixDQUFDO0lBRVMsYUFBYSxDQUFDLFNBQXFCO1FBQ3pDLE9BQU87WUFDSCxTQUFTLEVBQUUsU0FBUyxDQUFDLElBQUk7WUFDekIsU0FBUyxFQUFFLFNBQVMsQ0FBQyxJQUFJO1lBQ3pCLFNBQVMsRUFBRSxTQUFTLENBQUMsSUFBSTtZQUN6QixRQUFRLEVBQUUsU0FBUyxDQUFDLEdBQUc7U0FDMUIsQ0FBQztJQUNOLENBQUM7SUFFRDs7O09BR0c7SUFDSCxLQUFLLENBQUMsTUFBTTtRQUNSLHFDQUFxQztRQUNyQyxJQUFJLElBQUksQ0FBQyxjQUFjLEVBQUUsQ0FBQztZQUN0QixJQUFJLENBQUMsY0FBYyxHQUFHLElBQUksQ0FBQztZQUMzQiwwQkFBMEI7WUFDMUIsT0FBTyxJQUFJLENBQUMsY0FBYyxDQUFDO1FBQy9CLENBQUM7UUFFRCxjQUFjO1FBQ2QsT0FBTyxJQUFJLENBQUMsY0FBYyxFQUFFLENBQUM7SUFDakMsQ0FBQztJQUVEOztPQUVHO0lBQ0ssS0FBSyxDQUFDLGNBQWM7UUFDeEIsa0NBQWtDO1FBQ2xDLElBQUksY0FBOEMsQ0FBQztRQUNuRCxJQUFJLGFBQXFDLENBQUM7UUFDMUMsSUFBSSxDQUFDLGNBQWMsR0FBRyxJQUFJLE9BQU8sQ0FBZ0IsQ0FBQyxPQUFPLEVBQUUsTUFBTSxFQUFFLEVBQUU7WUFDakUsY0FBYyxHQUFHLE9BQU8sQ0FBQztZQUN6QixhQUFhLEdBQUcsTUFBTSxDQUFDO1FBQzNCLENBQUMsQ0FBQyxDQUFDO1FBRUgsa0JBQWtCO1FBQ2xCLElBQUksQ0FBQztZQUNELFVBQVU7WUFDVixJQUFJLENBQUMsY0FBYyxHQUFHLEtBQUssQ0FBQztZQUU1QixZQUFZO1lBQ1osTUFBTSxNQUFNLEdBQUcsTUFBTSxJQUFJLENBQUMsU0FBUyxFQUFFLENBQUM7WUFFdEMsaUNBQWlDO1lBQ2pDLElBQUksSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO2dCQUN0QixlQUFlO2dCQUNmLE1BQU0sWUFBWSxHQUFHLE1BQU0sSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO2dCQUNqRCxxQkFBcUI7Z0JBQ3JCLGNBQWUsQ0FBQyxZQUFZLENBQUMsQ0FBQztnQkFDOUIsT0FBTyxZQUFZLENBQUM7WUFDeEIsQ0FBQztpQkFBTSxDQUFDO2dCQUNKLDZCQUE2QjtnQkFDN0IsY0FBZSxDQUFDLE1BQU0sQ0FBQyxDQUFDO2dCQUN4QixJQUFJLENBQUMsY0FBYyxHQUFHLElBQUksQ0FBQztnQkFDM0IsT0FBTyxNQUFNLENBQUM7WUFDbEIsQ0FBQztRQUNMLENBQUM7UUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1lBQ2IscUJBQXFCO1lBQ3JCLElBQUksSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO2dCQUN0QixJQUFJLENBQUM7b0JBQ0Qsc0JBQXNCO29CQUN0QixNQUFNLFlBQVksR0FBRyxNQUFNLElBQUksQ0FBQyxjQUFjLEVBQUUsQ0FBQztvQkFDakQsY0FBZSxDQUFDLFlBQVksQ0FBQyxDQUFDO29CQUM5QixPQUFPLFlBQVksQ0FBQztnQkFDeEIsQ0FBQztnQkFBQyxNQUFNLENBQUM7b0JBQ0wseUJBQXlCO29CQUN6QixhQUFjLENBQUMsS0FBSyxDQUFDLENBQUM7b0JBQ3RCLElBQUksQ0FBQyxjQUFjLEdBQUcsSUFBSSxDQUFDO29CQUMzQixNQUFNLEtBQUssQ0FBQztnQkFDaEIsQ0FBQztZQUNMLENBQUM7aUJBQU0sQ0FBQztnQkFDSiwyQkFBMkI7Z0JBQzNCLGFBQWMsQ0FBQyxLQUFLLENBQUMsQ0FBQztnQkFDdEIsSUFBSSxDQUFDLGNBQWMsR0FBRyxJQUFJLENBQUM7Z0JBQzNCLE1BQU0sS0FBSyxDQUFDO1lBQ2hCLENBQUM7UUFDTCxDQUFDO0lBQ0wsQ0FBQztDQVlKO0FBckhELGdDQXFIQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgSUJhc2VJZGVudGlmaWVyLCBJQ3JlYXRlT3B0aW9ucywgSUVkaXRvclRhcmdldCwgVEVkaXRvckVudGl0eSwgVEVkaXRvckluc3RhbmNlIH0gZnJvbSAnLi4vLi4vLi4vY29tbW9uJztcbmltcG9ydCB0eXBlIHsgSUFzc2V0SW5mbyB9IGZyb20gJy4uLy4uLy4uLy4uL2Fzc2V0cy9AdHlwZXMvcHVibGljJztcblxuLyoqXG4gKiDnvJbovpHlmajln7rnsbtcbiAqIOaPkOS+m+mAmueUqOeahOe8lui+keWZqOWKn+iDveWSjOeKtuaAgeeuoeeQhlxuICogQHRlbXBsYXRlIFRFZGl0b3JBc3NldCDnvJbovpHlmajlpITnkIbnmoTotYTkuqfnsbvlnovvvIzlpoIgSVNjZW5l44CBSU5vZGUg562JXG4gKiBAdGVtcGxhdGUgVEV2ZW50cyDkuovku7bnsbvlnotcbiAqL1xuZXhwb3J0IGFic3RyYWN0IGNsYXNzIEJhc2VFZGl0b3Ige1xuICAgIC8qKlxuICAgICAqIOW9k+WJjeaJk+W8gOeahOi1hOa6kFxuICAgICAqL1xuICAgIHByb3RlY3RlZCBlbnRpdHk6IElFZGl0b3JUYXJnZXQgfCBudWxsID0gbnVsbDtcblxuICAgIC8qKlxuICAgICAqIHJlbG9hZCDmk43kvZznmoQgUHJvbWlzZe+8jOeUqOS6jumYsuatouW5tuWPkeiwg+eUqOWvvOiHtOW6j+WIl+WMluWksei0pVxuICAgICAqIOaJgOacieiwg+eUqOiAhemDveetieW+hei/meS4qiBQcm9taXNl77yM5pyA57uI5Lya5b6X5Yiw5Z+65LqO5pyA5paw5pWw5o2u55qE57uT5p6cXG4gICAgICovXG4gICAgcHJvdGVjdGVkIF9yZWxvYWRQcm9taXNlOiBQcm9taXNlPFRFZGl0b3JFbnRpdHk+IHwgbnVsbCA9IG51bGw7XG5cbiAgICAvKipcbiAgICAgKiDmoIforrDmmK/lkKbmnInlvoXlpITnkIbnmoQgcmVsb2FkIOivt+axglxuICAgICAqIOWmguaenOWcqOS4gOS4qiByZWxvYWQg5omn6KGM5pyf6Ze05pyJ5paw55qE6LCD55So77yM6K6+572u5q2k5qCH5b+X77yM56Gu5L+d5pyA57uI5Z+65LqO5pyA5paw5pWw5o2u5omn6KGMXG4gICAgICovXG4gICAgcHJpdmF0ZSBfcGVuZGluZ1JlbG9hZDogYm9vbGVhbiA9IGZhbHNlO1xuXG4gICAgcHVibGljIGdldFJvb3ROb2RlKCk6IFRFZGl0b3JJbnN0YW5jZSB8IG51bGwge1xuICAgICAgICByZXR1cm4gdGhpcy5lbnRpdHkgPyB0aGlzLmVudGl0eS5pbnN0YW5jZSA6IG51bGw7XG4gICAgfVxuXG4gICAgcHVibGljIHNldEN1cnJlbnRPcGVuKGVudGl0eTogSUVkaXRvclRhcmdldCB8IG51bGwpOiB2b2lkIHtcbiAgICAgICAgdGhpcy5lbnRpdHkgPSBlbnRpdHk7XG4gICAgfVxuXG4gICAgcHJvdGVjdGVkIGdldElkZW50aWZpZXIoYXNzZXRJbmZvOiBJQXNzZXRJbmZvKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBhc3NldFR5cGU6IGFzc2V0SW5mby50eXBlLFxuICAgICAgICAgICAgYXNzZXROYW1lOiBhc3NldEluZm8ubmFtZSxcbiAgICAgICAgICAgIGFzc2V0VXVpZDogYXNzZXRJbmZvLnV1aWQsXG4gICAgICAgICAgICBhc3NldFVybDogYXNzZXRJbmZvLnVybCxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDph43ovb3nvJbovpHlmajlhoXlrrnvvIzmj5Dkvpvlubblj5Hkv53miqRcbiAgICAgKiDlpoLmnpzlt7LmnIkgcmVsb2FkIOato+WcqOaJp+ihjO+8jOagh+iusOW+heWkhOeQhuagh+W/l++8jOehruS/neacgOe7iOWfuuS6juacgOaWsOaVsOaNruaJp+ihjFxuICAgICAqL1xuICAgIGFzeW5jIHJlbG9hZCgpOiBQcm9taXNlPFRFZGl0b3JFbnRpdHk+IHtcbiAgICAgICAgLy8g5aaC5p6c5bey5pyJIHJlbG9hZCDmraPlnKjmiafooYzvvIzmoIforrDpnIDopoHph43mlrDmiafooYzvvIznoa7kv53ln7rkuo7mnIDmlrDmlbDmja5cbiAgICAgICAgaWYgKHRoaXMuX3JlbG9hZFByb21pc2UpIHtcbiAgICAgICAgICAgIHRoaXMuX3BlbmRpbmdSZWxvYWQgPSB0cnVlO1xuICAgICAgICAgICAgLy8g562J5b6F5b2T5YmN5omn6KGM5a6M5oiQ77yM5pyA57uI5Lya5b6X5Yiw5Z+65LqO5pyA5paw5pWw5o2u55qE57uT5p6cXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fcmVsb2FkUHJvbWlzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIOW8gOWni+aJp+ihjCByZWxvYWRcbiAgICAgICAgcmV0dXJuIHRoaXMuX2V4ZWN1dGVSZWxvYWQoKTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmiafooYwgcmVsb2FkIOaTjeS9nO+8jOaUr+aMgeiHquWKqOmHjeaWsOaJp+ihjOS7peehruS/neWfuuS6juacgOaWsOaVsOaNrlxuICAgICAqL1xuICAgIHByaXZhdGUgYXN5bmMgX2V4ZWN1dGVSZWxvYWQoKTogUHJvbWlzZTxURWRpdG9yRW50aXR5PiB7XG4gICAgICAgIC8vIOWIm+W7uuaWsOeahCBQcm9taXNl77yM5omA5pyJ6LCD55So6ICF6YO9562J5b6F6L+Z5LiqIFByb21pc2VcbiAgICAgICAgbGV0IHJlc29sdmVDdXJyZW50OiAodmFsdWU6IFRFZGl0b3JFbnRpdHkpID0+IHZvaWQ7XG4gICAgICAgIGxldCByZWplY3RDdXJyZW50OiAocmVhc29uPzogYW55KSA9PiB2b2lkO1xuICAgICAgICB0aGlzLl9yZWxvYWRQcm9taXNlID0gbmV3IFByb21pc2U8VEVkaXRvckVudGl0eT4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgcmVzb2x2ZUN1cnJlbnQgPSByZXNvbHZlO1xuICAgICAgICAgICAgcmVqZWN0Q3VycmVudCA9IHJlamVjdDtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgLy8g5omn6KGM5a6e6ZmF55qEIHJlbG9hZCDmk43kvZxcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIOmHjee9ruW+heWkhOeQhuagh+W/l1xuICAgICAgICAgICAgdGhpcy5fcGVuZGluZ1JlbG9hZCA9IGZhbHNlO1xuXG4gICAgICAgICAgICAvLyDmiafooYwgcmVsb2FkXG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCB0aGlzLl9kb1JlbG9hZCgpO1xuXG4gICAgICAgICAgICAvLyDlpoLmnpzmiafooYzmnJ/pl7TmnInmlrDnmoQgcmVsb2FkIOivt+axgu+8jOWfuuS6juacgOaWsOaVsOaNrumHjeaWsOaJp+ihjFxuICAgICAgICAgICAgaWYgKHRoaXMuX3BlbmRpbmdSZWxvYWQpIHtcbiAgICAgICAgICAgICAgICAvLyDpgJLlvZLmiafooYzvvIznrYnlvoXmnIDmlrDnmoTnu5PmnpxcbiAgICAgICAgICAgICAgICBjb25zdCBsYXRlc3RSZXN1bHQgPSBhd2FpdCB0aGlzLl9leGVjdXRlUmVsb2FkKCk7XG4gICAgICAgICAgICAgICAgLy8g6Kej5p6Q5b2T5YmNIFByb21pc2Ug5Li65pyA5paw57uT5p6cXG4gICAgICAgICAgICAgICAgcmVzb2x2ZUN1cnJlbnQhKGxhdGVzdFJlc3VsdCk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGxhdGVzdFJlc3VsdDtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8g5rKh5pyJ5b6F5aSE55CG55qE6K+35rGC77yM6L+U5Zue5b2T5YmN57uT5p6c5bm25riF56m6IFByb21pc2VcbiAgICAgICAgICAgICAgICByZXNvbHZlQ3VycmVudCEocmVzdWx0KTtcbiAgICAgICAgICAgICAgICB0aGlzLl9yZWxvYWRQcm9taXNlID0gbnVsbDtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgLy8g5aaC5p6c5Ye66ZSZ77yM5Lmf6KaB5qOA5p+l5piv5ZCm5pyJ5b6F5aSE55CG55qE6K+35rGCXG4gICAgICAgICAgICBpZiAodGhpcy5fcGVuZGluZ1JlbG9hZCkge1xuICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIOWwneivleaJp+ihjOaWsOeahCByZWxvYWTvvIzlj6/og73kvJrmiJDlip9cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbGF0ZXN0UmVzdWx0ID0gYXdhaXQgdGhpcy5fZXhlY3V0ZVJlbG9hZCgpO1xuICAgICAgICAgICAgICAgICAgICByZXNvbHZlQ3VycmVudCEobGF0ZXN0UmVzdWx0KTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGxhdGVzdFJlc3VsdDtcbiAgICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICAgICAgLy8g5aaC5p6c5paw55qEIHJlbG9hZCDkuZ/lpLHotKXvvIzmipvlh7rljp/lp4vplJnor69cbiAgICAgICAgICAgICAgICAgICAgcmVqZWN0Q3VycmVudCEoZXJyb3IpO1xuICAgICAgICAgICAgICAgICAgICB0aGlzLl9yZWxvYWRQcm9taXNlID0gbnVsbDtcbiAgICAgICAgICAgICAgICAgICAgdGhyb3cgZXJyb3I7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAvLyDmsqHmnInlvoXlpITnkIbnmoTor7fmsYLvvIzmipvlh7rplJnor6/lubbmuIXnqbogUHJvbWlzZVxuICAgICAgICAgICAgICAgIHJlamVjdEN1cnJlbnQhKGVycm9yKTtcbiAgICAgICAgICAgICAgICB0aGlzLl9yZWxvYWRQcm9taXNlID0gbnVsbDtcbiAgICAgICAgICAgICAgICB0aHJvdyBlcnJvcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIC8vIOaKveixoeaWueazle+8jOWtkOexu+W/hemhu+WunueOsFxuICAgIGFic3RyYWN0IGVuY29kZShlbnRpdHk/OiBJRWRpdG9yVGFyZ2V0KTogUHJvbWlzZTxURWRpdG9yRW50aXR5PjtcbiAgICBhYnN0cmFjdCBvcGVuKGFzc2V0OiBJQXNzZXRJbmZvKTogUHJvbWlzZTxURWRpdG9yRW50aXR5PjtcbiAgICBhYnN0cmFjdCBjbG9zZSgpOiBQcm9taXNlPGJvb2xlYW4+O1xuICAgIGFic3RyYWN0IHNhdmUoKTogUHJvbWlzZTxJQXNzZXRJbmZvPjtcbiAgICAvKipcbiAgICAgKiDmiafooYzlrp7pmYXnmoTph43ovb3mk43kvZzvvIzlrZDnsbvpnIDopoHlrp7njrDlhbfkvZPnmoTph43ovb3pgLvovpFcbiAgICAgKi9cbiAgICBwcm90ZWN0ZWQgYWJzdHJhY3QgX2RvUmVsb2FkKCk6IFByb21pc2U8VEVkaXRvckVudGl0eT47XG4gICAgYWJzdHJhY3QgY3JlYXRlKHBhcmFtczogSUNyZWF0ZU9wdGlvbnMpOiBQcm9taXNlPElCYXNlSWRlbnRpZmllcj47XG59XG4iXX0=