"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serviceManager = exports.ServiceManager = void 0;
const core_1 = require("./core");
// 定义事件分组映射
const SERVICE_EVENTS_MAP = {
    // Editor 事件
    'editor:open': 'onEditorOpened',
    'editor:close': 'onEditorClosed',
    'editor:reload': 'onEditorReload',
    'editor:save': 'onEditorSaved',
    // Node 事件
    'node:add': 'onAddNode',
    'node:remove': 'onRemoveNode',
    'node:before-remove': 'onBeforeRemoveNode',
    'node:before-add': 'onBeforeAddNode',
    'node:before-change': 'onNodeBeforeChanged',
    'node:change': 'onNodeChanged',
    'node:added': 'onNodeAdded',
    'node:removed': 'onNodeRemoved',
    // Asset 事件
    'asset:change': 'onAssetChanged',
    'asset:deleted': 'onAssetDeleted',
    // Component 事件
    'component:add': 'onAddComponent',
    'component:remove': 'onRemoveComponent',
    'component:added': 'onComponentAdded',
    'component:removed': 'onComponentRemoved',
    'component:before-remove': 'onBeforeRemoveComponent',
    'component:set-property': 'onSetPropertyComponent',
    // Script 事件
    'script:execution-finished': 'onScriptExecutionFinished',
};
class ServiceManager {
    initialized = false;
    eventHandlers = new Map();
    initialize() {
        if (this.initialized)
            return;
        this.initialized = true;
        this.unregisterAutoForwardEvents();
        this.registerAutoForwardEvents();
    }
    registerAutoForwardEvents() {
        Object.entries(SERVICE_EVENTS_MAP).forEach(([eventType, methodName]) => {
            const handler = (...args) => {
                for (const service of (0, core_1.getServiceAll)()) {
                    if (methodName in service && typeof service[methodName] === 'function') {
                        service[methodName].apply(service, args);
                    }
                }
            };
            core_1.ServiceEvents.on(eventType, handler);
            this.eventHandlers.set(eventType, handler);
        });
    }
    unregisterAutoForwardEvents() {
        this.eventHandlers.forEach((handler, eventType) => {
            core_1.ServiceEvents.off(eventType, handler);
        });
        this.eventHandlers.clear();
    }
}
exports.ServiceManager = ServiceManager;
exports.serviceManager = new ServiceManager();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2VydmljZS1tYW5hZ2VyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvc2NlbmUtcHJvY2Vzcy9zZXJ2aWNlL3NlcnZpY2UtbWFuYWdlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFBQSxpQ0FBc0U7QUFZdEUsV0FBVztBQUNYLE1BQU0sa0JBQWtCLEdBQWE7SUFDakMsWUFBWTtJQUNaLGFBQWEsRUFBRSxnQkFBZ0I7SUFDL0IsY0FBYyxFQUFFLGdCQUFnQjtJQUNoQyxlQUFlLEVBQUUsZ0JBQWdCO0lBQ2pDLGFBQWEsRUFBRSxlQUFlO0lBRTlCLFVBQVU7SUFDVixVQUFVLEVBQUUsV0FBVztJQUN2QixhQUFhLEVBQUUsY0FBYztJQUM3QixvQkFBb0IsRUFBRSxvQkFBb0I7SUFDMUMsaUJBQWlCLEVBQUUsaUJBQWlCO0lBQ3BDLG9CQUFvQixFQUFFLHFCQUFxQjtJQUMzQyxhQUFhLEVBQUUsZUFBZTtJQUM5QixZQUFZLEVBQUUsYUFBYTtJQUMzQixjQUFjLEVBQUUsZUFBZTtJQUUvQixXQUFXO0lBQ1gsY0FBYyxFQUFFLGdCQUFnQjtJQUNoQyxlQUFlLEVBQUUsZ0JBQWdCO0lBRWpDLGVBQWU7SUFDZixlQUFlLEVBQUUsZ0JBQWdCO0lBQ2pDLGtCQUFrQixFQUFFLG1CQUFtQjtJQUN2QyxpQkFBaUIsRUFBRSxrQkFBa0I7SUFDckMsbUJBQW1CLEVBQUUsb0JBQW9CO0lBQ3pDLHlCQUF5QixFQUFFLHlCQUF5QjtJQUNwRCx3QkFBd0IsRUFBRSx3QkFBd0I7SUFFbEQsWUFBWTtJQUNaLDJCQUEyQixFQUFFLDJCQUEyQjtDQUNsRCxDQUFDO0FBSVgsTUFBYSxjQUFjO0lBQ2YsV0FBVyxHQUFHLEtBQUssQ0FBQztJQUNwQixhQUFhLEdBQUcsSUFBSSxHQUFHLEVBQW9DLENBQUM7SUFFcEUsVUFBVTtRQUNOLElBQUksSUFBSSxDQUFDLFdBQVc7WUFBRSxPQUFPO1FBQzdCLElBQUksQ0FBQyxXQUFXLEdBQUcsSUFBSSxDQUFDO1FBQ3hCLElBQUksQ0FBQywyQkFBMkIsRUFBRSxDQUFDO1FBQ25DLElBQUksQ0FBQyx5QkFBeUIsRUFBRSxDQUFDO0lBQ3JDLENBQUM7SUFFTyx5QkFBeUI7UUFDN0IsTUFBTSxDQUFDLE9BQU8sQ0FBQyxrQkFBa0IsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsU0FBUyxFQUFFLFVBQVUsQ0FBQyxFQUFFLEVBQUU7WUFDbkUsTUFBTSxPQUFPLEdBQUcsQ0FBQyxHQUFHLElBQVcsRUFBRSxFQUFFO2dCQUMvQixLQUFLLE1BQU0sT0FBTyxJQUFJLElBQUEsb0JBQWEsR0FBRSxFQUFFLENBQUM7b0JBQ3BDLElBQUksVUFBVSxJQUFJLE9BQU8sSUFBSSxPQUFPLE9BQU8sQ0FBQyxVQUFVLENBQUMsS0FBSyxVQUFVLEVBQUUsQ0FBQzt3QkFDckUsT0FBTyxDQUFDLFVBQVUsQ0FBQyxDQUFDLEtBQUssQ0FBQyxPQUFPLEVBQUUsSUFBSSxDQUFDLENBQUM7b0JBQzdDLENBQUM7Z0JBQ0wsQ0FBQztZQUNMLENBQUMsQ0FBQztZQUVGLG9CQUFhLENBQUMsRUFBRSxDQUFDLFNBQTZCLEVBQUUsT0FBTyxDQUFDLENBQUM7WUFDekQsSUFBSSxDQUFDLGFBQWEsQ0FBQyxHQUFHLENBQUMsU0FBNkIsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUNuRSxDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFFTywyQkFBMkI7UUFDL0IsSUFBSSxDQUFDLGFBQWEsQ0FBQyxPQUFPLENBQUMsQ0FBQyxPQUFPLEVBQUUsU0FBUyxFQUFFLEVBQUU7WUFDOUMsb0JBQWEsQ0FBQyxHQUFHLENBQUMsU0FBUyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQzFDLENBQUMsQ0FBQyxDQUFDO1FBQ0gsSUFBSSxDQUFDLGFBQWEsQ0FBQyxLQUFLLEVBQUUsQ0FBQztJQUMvQixDQUFDO0NBQ0o7QUFoQ0Qsd0NBZ0NDO0FBRVksUUFBQSxjQUFjLEdBQUcsSUFBSSxjQUFjLEVBQUUsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGdldFNlcnZpY2VBbGwsIElTZXJ2aWNlRXZlbnRzLCBTZXJ2aWNlRXZlbnRzIH0gZnJvbSAnLi9jb3JlJztcbmltcG9ydCB7IElFZGl0b3JFdmVudHMsIElOb2RlRXZlbnRzLCBJQ29tcG9uZW50RXZlbnRzLCBJU2NyaXB0RXZlbnRzLCBJQXNzZXRFdmVudHMgfSBmcm9tICcuLi8uLi9jb21tb24nO1xuXG50eXBlIEFsbEV2ZW50cyA9IElFZGl0b3JFdmVudHMgJiBJTm9kZUV2ZW50cyAmIElDb21wb25lbnRFdmVudHMgJiBJU2NyaXB0RXZlbnRzICYgSUFzc2V0RXZlbnRzO1xuXG4vLyDmjpLpmaTkuovku7ZcbnR5cGUgRmlsdGVyZWRFdmVudHMgPSBFeGNsdWRlPGtleW9mIEFsbEV2ZW50cywgJ2Fzc2V0LXJlZnJlc2gnPjtcblxudHlwZSBFdmVudE1hcCA9IHtcbiAgICBbSyBpbiBGaWx0ZXJlZEV2ZW50c106IGtleW9mIElTZXJ2aWNlRXZlbnRzO1xufTtcblxuLy8g5a6a5LmJ5LqL5Lu25YiG57uE5pig5bCEXG5jb25zdCBTRVJWSUNFX0VWRU5UU19NQVA6IEV2ZW50TWFwID0ge1xuICAgIC8vIEVkaXRvciDkuovku7ZcbiAgICAnZWRpdG9yOm9wZW4nOiAnb25FZGl0b3JPcGVuZWQnLFxuICAgICdlZGl0b3I6Y2xvc2UnOiAnb25FZGl0b3JDbG9zZWQnLFxuICAgICdlZGl0b3I6cmVsb2FkJzogJ29uRWRpdG9yUmVsb2FkJyxcbiAgICAnZWRpdG9yOnNhdmUnOiAnb25FZGl0b3JTYXZlZCcsXG5cbiAgICAvLyBOb2RlIOS6i+S7tlxuICAgICdub2RlOmFkZCc6ICdvbkFkZE5vZGUnLFxuICAgICdub2RlOnJlbW92ZSc6ICdvblJlbW92ZU5vZGUnLFxuICAgICdub2RlOmJlZm9yZS1yZW1vdmUnOiAnb25CZWZvcmVSZW1vdmVOb2RlJyxcbiAgICAnbm9kZTpiZWZvcmUtYWRkJzogJ29uQmVmb3JlQWRkTm9kZScsXG4gICAgJ25vZGU6YmVmb3JlLWNoYW5nZSc6ICdvbk5vZGVCZWZvcmVDaGFuZ2VkJyxcbiAgICAnbm9kZTpjaGFuZ2UnOiAnb25Ob2RlQ2hhbmdlZCcsXG4gICAgJ25vZGU6YWRkZWQnOiAnb25Ob2RlQWRkZWQnLFxuICAgICdub2RlOnJlbW92ZWQnOiAnb25Ob2RlUmVtb3ZlZCcsXG5cbiAgICAvLyBBc3NldCDkuovku7ZcbiAgICAnYXNzZXQ6Y2hhbmdlJzogJ29uQXNzZXRDaGFuZ2VkJyxcbiAgICAnYXNzZXQ6ZGVsZXRlZCc6ICdvbkFzc2V0RGVsZXRlZCcsXG5cbiAgICAvLyBDb21wb25lbnQg5LqL5Lu2XG4gICAgJ2NvbXBvbmVudDphZGQnOiAnb25BZGRDb21wb25lbnQnLFxuICAgICdjb21wb25lbnQ6cmVtb3ZlJzogJ29uUmVtb3ZlQ29tcG9uZW50JyxcbiAgICAnY29tcG9uZW50OmFkZGVkJzogJ29uQ29tcG9uZW50QWRkZWQnLFxuICAgICdjb21wb25lbnQ6cmVtb3ZlZCc6ICdvbkNvbXBvbmVudFJlbW92ZWQnLFxuICAgICdjb21wb25lbnQ6YmVmb3JlLXJlbW92ZSc6ICdvbkJlZm9yZVJlbW92ZUNvbXBvbmVudCcsXG4gICAgJ2NvbXBvbmVudDpzZXQtcHJvcGVydHknOiAnb25TZXRQcm9wZXJ0eUNvbXBvbmVudCcsXG5cbiAgICAvLyBTY3JpcHQg5LqL5Lu2XG4gICAgJ3NjcmlwdDpleGVjdXRpb24tZmluaXNoZWQnOiAnb25TY3JpcHRFeGVjdXRpb25GaW5pc2hlZCcsXG59IGFzIGNvbnN0O1xuXG50eXBlIFNlcnZpY2VFdmVudFR5cGUgPSB0eXBlb2YgU0VSVklDRV9FVkVOVFNfTUFQW2tleW9mIHR5cGVvZiBTRVJWSUNFX0VWRU5UU19NQVBdO1xuXG5leHBvcnQgY2xhc3MgU2VydmljZU1hbmFnZXIge1xuICAgIHByaXZhdGUgaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgICBwcml2YXRlIGV2ZW50SGFuZGxlcnMgPSBuZXcgTWFwPHN0cmluZywgKC4uLmFyZ3M6IGFueVtdKSA9PiB2b2lkPigpO1xuXG4gICAgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgaWYgKHRoaXMuaW5pdGlhbGl6ZWQpIHJldHVybjtcbiAgICAgICAgdGhpcy5pbml0aWFsaXplZCA9IHRydWU7XG4gICAgICAgIHRoaXMudW5yZWdpc3RlckF1dG9Gb3J3YXJkRXZlbnRzKCk7XG4gICAgICAgIHRoaXMucmVnaXN0ZXJBdXRvRm9yd2FyZEV2ZW50cygpO1xuICAgIH1cblxuICAgIHByaXZhdGUgcmVnaXN0ZXJBdXRvRm9yd2FyZEV2ZW50cygpIHtcbiAgICAgICAgT2JqZWN0LmVudHJpZXMoU0VSVklDRV9FVkVOVFNfTUFQKS5mb3JFYWNoKChbZXZlbnRUeXBlLCBtZXRob2ROYW1lXSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgaGFuZGxlciA9ICguLi5hcmdzOiBhbnlbXSkgPT4ge1xuICAgICAgICAgICAgICAgIGZvciAoY29uc3Qgc2VydmljZSBvZiBnZXRTZXJ2aWNlQWxsKCkpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKG1ldGhvZE5hbWUgaW4gc2VydmljZSAmJiB0eXBlb2Ygc2VydmljZVttZXRob2ROYW1lXSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgICAgICAgICAgICAgICAgc2VydmljZVttZXRob2ROYW1lXS5hcHBseShzZXJ2aWNlLCBhcmdzKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG5cbiAgICAgICAgICAgIFNlcnZpY2VFdmVudHMub24oZXZlbnRUeXBlIGFzIFNlcnZpY2VFdmVudFR5cGUsIGhhbmRsZXIpO1xuICAgICAgICAgICAgdGhpcy5ldmVudEhhbmRsZXJzLnNldChldmVudFR5cGUgYXMgU2VydmljZUV2ZW50VHlwZSwgaGFuZGxlcik7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIHByaXZhdGUgdW5yZWdpc3RlckF1dG9Gb3J3YXJkRXZlbnRzKCkge1xuICAgICAgICB0aGlzLmV2ZW50SGFuZGxlcnMuZm9yRWFjaCgoaGFuZGxlciwgZXZlbnRUeXBlKSA9PiB7XG4gICAgICAgICAgICBTZXJ2aWNlRXZlbnRzLm9mZihldmVudFR5cGUsIGhhbmRsZXIpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEhhbmRsZXJzLmNsZWFyKCk7XG4gICAgfVxufVxuXG5leHBvcnQgY29uc3Qgc2VydmljZU1hbmFnZXIgPSBuZXcgU2VydmljZU1hbmFnZXIoKTtcbiJdfQ==