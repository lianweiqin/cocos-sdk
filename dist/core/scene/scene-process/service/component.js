"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComponentService = void 0;
const cc_1 = require("cc");
const rpc_1 = require("../rpc");
const core_1 = require("./core");
const common_1 = require("../../common");
const dump_1 = __importDefault(require("./dump"));
const index_1 = __importDefault(require("./component/index"));
const utils_1 = __importDefault(require("./component/utils"));
const node_utils_1 = require("./node/node-utils");
const NodeMgr = EditorExtends.Node;
/**
 * 子进程节点处理器
 * 在子进程中处理所有节点相关操作
 */
let ComponentService = class ComponentService extends core_1.BaseService {
    async addComponentImpl(path, componentNameOrUUIDOrURL) {
        const node = NodeMgr.getNodeByPath(path);
        if (!node) {
            throw new Error(`add component failed: ${path} does not exist`);
        }
        if (!componentNameOrUUIDOrURL || componentNameOrUUIDOrURL.length <= 0) {
            throw new Error(`add component failed: ${componentNameOrUUIDOrURL} does not exist`);
        }
        // 需要单独处理 missing script
        if (componentNameOrUUIDOrURL === 'MissingScript' || componentNameOrUUIDOrURL === 'cc.MissingScript') {
            throw new Error('Reset Component failed: MissingScript does not exist');
        }
        // 处理 URL 与 Uuid
        const isURL = componentNameOrUUIDOrURL.startsWith('db://');
        const isUuid = utils_1.default.isUUID(componentNameOrUUIDOrURL);
        let uuid;
        if (isUuid) {
            uuid = componentNameOrUUIDOrURL;
        }
        else if (isURL) {
            uuid = await rpc_1.Rpc.getInstance().request('assetManager', 'queryUUID', [componentNameOrUUIDOrURL]);
        }
        if (uuid) {
            const cid = await core_1.Service.Script.queryScriptCid(uuid);
            if (cid && cid !== 'MissingScript' && cid !== 'cc.MissingScript') {
                componentNameOrUUIDOrURL = cid;
            }
        }
        let comp = null;
        let ctor = cc.js.getClassById(componentNameOrUUIDOrURL);
        if (!ctor) {
            ctor = cc.js.getClassByName(componentNameOrUUIDOrURL);
        }
        if (cc.js.isChildClassOf(ctor, cc_1.Component)) {
            comp = node.addComponent(ctor); // 触发引擎上节点添加组件
        }
        else {
            console.error(`ctor with name ${componentNameOrUUIDOrURL} is not child class of Component `);
            throw new Error(`ctor with name ${componentNameOrUUIDOrURL} is not child class of Component `);
        }
        this.emit('component:add', comp);
        return dump_1.default.dumpComponent(comp);
    }
    async addComponent(params) {
        return await this.addComponentImpl(params.nodePath, params.component);
    }
    async removeComponent(params) {
        const comp = index_1.default.query(params.path);
        if (!comp) {
            throw new Error(`Remove component failed: ${params.path} does not exist`);
        }
        this.emit('component:before-remove', comp);
        const result = index_1.default.removeComponent(comp);
        // 需要立刻执行removeComponent操作，否则会延迟到下一帧
        cc.Object._deferredDestroy();
        this.emit('component:remove', comp);
        return result;
    }
    async queryComponent(params) {
        const comp = index_1.default.query(params.path);
        if (!comp) {
            console.warn(`Query component failed: ${params.path} does not exist`);
            return null;
        }
        return (dump_1.default.dumpComponent(comp));
    }
    async setProperty(options) {
        return this.setPropertyImp(options);
    }
    async setPropertyImp(options) {
        const component = index_1.default.query(options.componentPath);
        if (!component) {
            throw new Error(`Set property failed: ${options.componentPath} does not exist`);
        }
        const compProperties = (dump_1.default.dumpComponent(component));
        const properties = Object.entries(options.properties);
        const idx = component.node.components.findIndex(comp => comp === component);
        for (const [key, value] of properties) {
            if (!compProperties.properties[key]) {
                continue;
            }
            const compProperty = compProperties.properties[key];
            if (compProperty.type === 'array') {
                compProperty.items = value;
            }
            else {
                compProperty.value = value;
            }
            // 恢复数据
            await dump_1.default.restoreProperty(component, key, compProperty);
            this.emit('component:set-property', component, {
                type: common_1.NodeEventType.SET_PROPERTY,
                propPath: `__comps__.${idx}.${key}`,
            });
        }
        return true;
    }
    async queryAllComponent() {
        const keys = Object.keys(cc.js._registeredClassNames);
        const components = [];
        keys.forEach((key) => {
            try {
                const cclass = new cc.js._registeredClassNames[key];
                if (cclass instanceof cc.Component) {
                    components.push(cc.js.getClassName(cclass));
                }
            }
            catch (e) { }
        });
        return components;
    }
    init() {
        this.registerCompMgrEvents();
    }
    CompMgrEventHandlers = {
        ['add']: 'add',
        ['remove']: 'remove',
    };
    compMgrEventHandlers = new Map();
    /**
     * 注册引擎 Node 管理相关事件的监听
     */
    registerCompMgrEvents() {
        this.unregisterCompMgrEvents();
        Object.entries(this.CompMgrEventHandlers).forEach(([eventType, handlerName]) => {
            const handler = this[handlerName].bind(this);
            EditorExtends.Component.on(eventType, handler);
            this.compMgrEventHandlers.set(eventType, handler);
        });
    }
    unregisterCompMgrEvents() {
        Object.keys(this.CompMgrEventHandlers).forEach(eventType => {
            const handler = this.compMgrEventHandlers.get(eventType);
            if (handler) {
                EditorExtends.Component.off(eventType, handler);
                this.compMgrEventHandlers.delete(eventType);
            }
        });
    }
    /**
     * 添加到组件缓存
     * @param {String} uuid
     * @param {cc.Component} component
     */
    add(uuid, component) {
        if ((0, node_utils_1.isEditorNode)(component.node)) {
            return;
        }
        this.emit('component:added', component);
    }
    /**
     * 移除组件缓存
     * @param {String} uuid
     * @param {cc.Component} component
     */
    remove(uuid, component) {
        if ((0, node_utils_1.isEditorNode)(component.node)) {
            return;
        }
        this.emit('component:removed', component);
    }
};
exports.ComponentService = ComponentService;
exports.ComponentService = ComponentService = __decorate([
    (0, core_1.register)('Component')
], ComponentService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcG9uZW50LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvc2NlbmUvc2NlbmUtcHJvY2Vzcy9zZXJ2aWNlL2NvbXBvbmVudC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSwyQkFBNEM7QUFDNUMsZ0NBQTZCO0FBQzdCLGlDQUF3RDtBQUN4RCx5Q0FRc0I7QUFDdEIsa0RBQThCO0FBQzlCLDhEQUF3QztBQUN4Qyw4REFBK0M7QUFDL0Msa0RBQWlEO0FBRWpELE1BQU0sT0FBTyxHQUFHLGFBQWEsQ0FBQyxJQUFJLENBQUM7QUFFbkM7OztHQUdHO0FBRUksSUFBTSxnQkFBZ0IsR0FBdEIsTUFBTSxnQkFBaUIsU0FBUSxrQkFBNkI7SUFDdkQsS0FBSyxDQUFDLGdCQUFnQixDQUFDLElBQVksRUFBRSx3QkFBZ0M7UUFDekUsTUFBTSxJQUFJLEdBQUcsT0FBTyxDQUFDLGFBQWEsQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUN6QyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDUixNQUFNLElBQUksS0FBSyxDQUFDLHlCQUF5QixJQUFJLGlCQUFpQixDQUFDLENBQUM7UUFDcEUsQ0FBQztRQUNELElBQUksQ0FBQyx3QkFBd0IsSUFBSSx3QkFBd0IsQ0FBQyxNQUFNLElBQUksQ0FBQyxFQUFFLENBQUM7WUFDcEUsTUFBTSxJQUFJLEtBQUssQ0FBQyx5QkFBeUIsd0JBQXdCLGlCQUFpQixDQUFDLENBQUM7UUFDeEYsQ0FBQztRQUNELHdCQUF3QjtRQUN4QixJQUFJLHdCQUF3QixLQUFLLGVBQWUsSUFBSSx3QkFBd0IsS0FBSyxrQkFBa0IsRUFBRSxDQUFDO1lBQ2xHLE1BQU0sSUFBSSxLQUFLLENBQUMsc0RBQXNELENBQUMsQ0FBQztRQUM1RSxDQUFDO1FBRUQsZ0JBQWdCO1FBQ2hCLE1BQU0sS0FBSyxHQUFHLHdCQUF3QixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsQ0FBQztRQUMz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RyxDQUFDLElBQVksRUFBRSxTQUFvQjtRQUNsQyxJQUFJLElBQUEseUJBQVksRUFBQyxTQUFTLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztZQUMvQixPQUFPO1FBQ1gsQ0FBQztRQUNELElBQUksQ0FBQyxJQUFJLENBQUMsaUJBQWlCLEVBQUUsU0FBUyxDQUFDLENBQUM7SUFDNUMsQ0FBQztJQUVEOzs7O09BSUc7SUFDSCxNQUFNLENBQUMsSUFBWSxFQUFFLFNBQW9CO1FBQ3JDLElBQUksSUFBQSx5QkFBWSxFQUFDLFNBQVMsQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDO1lBQy9CLE9BQU87UUFDWCxDQUFDO1FBQ0QsSUFBSSxDQUFDLElBQUksQ0FBQyxtQkFBbUIsRUFBRSxTQUFTLENBQUMsQ0FBQztJQUM5QyxDQUFDO0NBQ0osQ0FBQTtBQWpMWSw0Q0FBZ0I7MkJBQWhCLGdCQUFnQjtJQUQ1QixJQUFBLGVBQVEsRUFBQyxXQUFXLENBQUM7R0FDVCxnQkFBZ0IsQ0FpTDVCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQ29tcG9uZW50LCBDb25zdHJ1Y3RvciB9IGZyb20gJ2NjJztcbmltcG9ydCB7IFJwYyB9IGZyb20gJy4uL3JwYyc7XG5pbXBvcnQgeyByZWdpc3RlciwgU2VydmljZSwgQmFzZVNlcnZpY2UgfSBmcm9tICcuL2NvcmUnO1xuaW1wb3J0IHtcbiAgICBJQ29tcG9uZW50RXZlbnRzLFxuICAgIElBZGRDb21wb25lbnRPcHRpb25zLFxuICAgIElDb21wb25lbnQsXG4gICAgSUNvbXBvbmVudFNlcnZpY2UsXG4gICAgSVF1ZXJ5Q29tcG9uZW50T3B0aW9ucyxcbiAgICBJUmVtb3ZlQ29tcG9uZW50T3B0aW9ucyxcbiAgICBJU2V0UHJvcGVydHlPcHRpb25zLCBOb2RlRXZlbnRUeXBlXG59IGZyb20gJy4uLy4uL2NvbW1vbic7XG5pbXBvcnQgZHVtcFV0aWwgZnJvbSAnLi9kdW1wJztcbmltcG9ydCBjb21wTWdyIGZyb20gJy4vY29tcG9uZW50L2luZGV4JztcbmltcG9ydCBjb21wb25lbnRVdGlscyBmcm9tICcuL2NvbXBvbmVudC91dGlscyc7XG5pbXBvcnQgeyBpc0VkaXRvck5vZGUgfSBmcm9tICcuL25vZGUvbm9kZS11dGlscyc7XG5cbmNvbnN0IE5vZGVNZ3IgPSBFZGl0b3JFeHRlbmRzLk5vZGU7XG5cbi8qKlxuICog5a2Q6L+b56iL6IqC54K55aSE55CG5ZmoXG4gKiDlnKjlrZDov5vnqIvkuK3lpITnkIbmiYDmnInoioLngrnnm7jlhbPmk43kvZxcbiAqL1xuQHJlZ2lzdGVyKCdDb21wb25lbnQnKVxuZXhwb3J0IGNsYXNzIENvbXBvbmVudFNlcnZpY2UgZXh0ZW5kcyBCYXNlU2VydmljZTxJQ29tcG9uZW50RXZlbnRzPiBpbXBsZW1lbnRzIElDb21wb25lbnRTZXJ2aWNlIHtcbiAgICBwcml2YXRlIGFzeW5jIGFkZENvbXBvbmVudEltcGwocGF0aDogc3RyaW5nLCBjb21wb25lbnROYW1lT3JVVUlET3JVUkw6IHN0cmluZyk6IFByb21pc2U8SUNvbXBvbmVudD4ge1xuICAgICAgICBjb25zdCBub2RlID0gTm9kZU1nci5nZXROb2RlQnlQYXRoKHBhdGgpO1xuICAgICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgYWRkIGNvbXBvbmVudCBmYWlsZWQ6ICR7cGF0aH0gZG9lcyBub3QgZXhpc3RgKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIWNvbXBvbmVudE5hbWVPclVVSURPclVSTCB8fCBjb21wb25lbnROYW1lT3JVVUlET3JVUkwubGVuZ3RoIDw9IDApIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgYWRkIGNvbXBvbmVudCBmYWlsZWQ6ICR7Y29tcG9uZW50TmFtZU9yVVVJRE9yVVJMfSBkb2VzIG5vdCBleGlzdGApO1xuICAgICAgICB9XG4gICAgICAgIC8vIOmcgOimgeWNleeLrOWkhOeQhiBtaXNzaW5nIHNjcmlwdFxuICAgICAgICBpZiAoY29tcG9uZW50TmFtZU9yVVVJRE9yVVJMID09PSAnTWlzc2luZ1NjcmlwdCcgfHwgY29tcG9uZW50TmFtZU9yVVVJRE9yVVJMID09PSAnY2MuTWlzc2luZ1NjcmlwdCcpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignUmVzZXQgQ29tcG9uZW50IGZhaWxlZDogTWlzc2luZ1NjcmlwdCBkb2VzIG5vdCBleGlzdCcpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8g5aSE55CGIFVSTCDkuI4gVXVpZFxuICAgICAgICBjb25zdCBpc1VSTCA9IGNvbXBvbmVudE5hbWVPclVVSURPclVSTC5zdGFydHNXaXRoKCdkYjovLycpO1xuICAgICAgICBjb25zdCBpc1V1aWQgPSBjb21wb25lbnRVdGlscy5pc1VVSUQoY29tcG9uZW50TmFtZU9yVVVJRE9yVVJMKTtcbiAgICAgICAgbGV0IHV1aWQ7XG4gICAgICAgIGlmIChpc1V1aWQpIHtcbiAgICAgICAgICAgIHV1aWQgPSBjb21wb25lbnROYW1lT3JVVUlET3JVUkw7XG4gICAgICAgIH0gZWxzZSBpZiAoaXNVUkwpIHtcbiAgICAgICAgICAgIHV1aWQgPSBhd2FpdCBScGMuZ2V0SW5zdGFuY2UoKS5yZXF1ZXN0KCdhc3NldE1hbmFnZXInLCAncXVlcnlVVUlEJywgW2NvbXBvbmVudE5hbWVPclVVSURPclVSTF0pO1xuICAgICAgICB9XG4gICAgICAgIGlmICh1dWlkKSB7XG4gICAgICAgICAgICBjb25zdCBjaWQgPSBhd2FpdCBTZXJ2aWNlLlNjcmlwdC5xdWVyeVNjcmlwdENpZCh1dWlkKTtcbiAgICAgICAgICAgIGlmIChjaWQgJiYgY2lkICE9PSAnTWlzc2luZ1NjcmlwdCcgJiYgY2lkICE9PSAnY2MuTWlzc2luZ1NjcmlwdCcpIHtcbiAgICAgICAgICAgICAgICBjb21wb25lbnROYW1lT3JVVUlET3JVUkwgPSBjaWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgY29tcCA9IG51bGw7XG4gICAgICAgIGxldCBjdG9yID0gY2MuanMuZ2V0Q2xhc3NCeUlkKGNvbXBvbmVudE5hbWVPclVVSURPclVSTCk7XG4gICAgICAgIGlmICghY3Rvcikge1xuICAgICAgICAgICAgY3RvciA9IGNjLmpzLmdldENsYXNzQnlOYW1lKGNvbXBvbmVudE5hbWVPclVVSURPclVSTCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNjLmpzLmlzQ2hpbGRDbGFzc09mKGN0b3IsIENvbXBvbmVudCkpIHtcbiAgICAgICAgICAgIGNvbXAgPSBub2RlLmFkZENvbXBvbmVudChjdG9yIGFzIENvbnN0cnVjdG9yPENvbXBvbmVudD4pOyAvLyDop6blj5HlvJXmk47kuIroioLngrnmt7vliqDnu4Tku7ZcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYGN0b3Igd2l0aCBuYW1lICR7Y29tcG9uZW50TmFtZU9yVVVJRE9yVVJMfSBpcyBub3QgY2hpbGQgY2xhc3Mgb2YgQ29tcG9uZW50IGApO1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBjdG9yIHdpdGggbmFtZSAke2NvbXBvbmVudE5hbWVPclVVSURPclVSTH0gaXMgbm90IGNoaWxkIGNsYXNzIG9mIENvbXBvbmVudCBgKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuZW1pdCgnY29tcG9uZW50OmFkZCcsIGNvbXApO1xuXG4gICAgICAgIHJldHVybiBkdW1wVXRpbC5kdW1wQ29tcG9uZW50KGNvbXAgYXMgQ29tcG9uZW50KTtcbiAgICB9XG5cbiAgICBhc3luYyBhZGRDb21wb25lbnQocGFyYW1zOiBJQWRkQ29tcG9uZW50T3B0aW9ucyk6IFByb21pc2U8SUNvbXBvbmVudD4ge1xuICAgICAgICByZXR1cm4gYXdhaXQgdGhpcy5hZGRDb21wb25lbnRJbXBsKHBhcmFtcy5ub2RlUGF0aCwgcGFyYW1zLmNvbXBvbmVudCk7XG4gICAgfVxuXG4gICAgYXN5bmMgcmVtb3ZlQ29tcG9uZW50KHBhcmFtczogSVJlbW92ZUNvbXBvbmVudE9wdGlvbnMpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgICAgICAgY29uc3QgY29tcCA9IGNvbXBNZ3IucXVlcnkocGFyYW1zLnBhdGgpO1xuICAgICAgICBpZiAoIWNvbXApIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgUmVtb3ZlIGNvbXBvbmVudCBmYWlsZWQ6ICR7cGFyYW1zLnBhdGh9IGRvZXMgbm90IGV4aXN0YCk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmVtaXQoJ2NvbXBvbmVudDpiZWZvcmUtcmVtb3ZlJywgY29tcCk7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IGNvbXBNZ3IucmVtb3ZlQ29tcG9uZW50KGNvbXApO1xuICAgICAgICAvLyDpnIDopoHnq4vliLvmiafooYxyZW1vdmVDb21wb25lbnTmk43kvZzvvIzlkKbliJnkvJrlu7bov5/liLDkuIvkuIDluKdcbiAgICAgICAgY2MuT2JqZWN0Ll9kZWZlcnJlZERlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5lbWl0KCdjb21wb25lbnQ6cmVtb3ZlJywgY29tcCk7XG5cbiAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICBhc3luYyBxdWVyeUNvbXBvbmVudChwYXJhbXM6IElRdWVyeUNvbXBvbmVudE9wdGlvbnMpOiBQcm9taXNlPElDb21wb25lbnQgfCBudWxsPiB7XG4gICAgICAgIGNvbnN0IGNvbXAgPSBjb21wTWdyLnF1ZXJ5KHBhcmFtcy5wYXRoKTtcbiAgICAgICAgaWYgKCFjb21wKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oYFF1ZXJ5IGNvbXBvbmVudCBmYWlsZWQ6ICR7cGFyYW1zLnBhdGh9IGRvZXMgbm90IGV4aXN0YCk7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gKGR1bXBVdGlsLmR1bXBDb21wb25lbnQoY29tcCBhcyBDb21wb25lbnQpKTtcbiAgICB9XG5cbiAgICBhc3luYyBzZXRQcm9wZXJ0eShvcHRpb25zOiBJU2V0UHJvcGVydHlPcHRpb25zKTogUHJvbWlzZTxib29sZWFuPiB7XG4gICAgICAgIHJldHVybiB0aGlzLnNldFByb3BlcnR5SW1wKG9wdGlvbnMpO1xuICAgIH1cblxuICAgIHByaXZhdGUgYXN5bmMgc2V0UHJvcGVydHlJbXAob3B0aW9uczogSVNldFByb3BlcnR5T3B0aW9ucyk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgICAgICBjb25zdCBjb21wb25lbnQgPSBjb21wTWdyLnF1ZXJ5KG9wdGlvbnMuY29tcG9uZW50UGF0aCk7XG4gICAgICAgIGlmICghY29tcG9uZW50KSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFNldCBwcm9wZXJ0eSBmYWlsZWQ6ICR7b3B0aW9ucy5jb21wb25lbnRQYXRofSBkb2VzIG5vdCBleGlzdGApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNvbXBQcm9wZXJ0aWVzID0gKGR1bXBVdGlsLmR1bXBDb21wb25lbnQoY29tcG9uZW50IGFzIENvbXBvbmVudCkpO1xuICAgICAgICBjb25zdCBwcm9wZXJ0aWVzID0gT2JqZWN0LmVudHJpZXMob3B0aW9ucy5wcm9wZXJ0aWVzKTtcblxuICAgICAgICBjb25zdCBpZHggPSBjb21wb25lbnQubm9kZS5jb21wb25lbnRzLmZpbmRJbmRleChjb21wID0+IGNvbXAgPT09IGNvbXBvbmVudCk7XG4gICAgICAgIGZvciAoY29uc3QgW2tleSwgdmFsdWVdIG9mIHByb3BlcnRpZXMpIHtcbiAgICAgICAgICAgIGlmICghY29tcFByb3BlcnRpZXMucHJvcGVydGllc1trZXldKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBjb21wUHJvcGVydHkgPSBjb21wUHJvcGVydGllcy5wcm9wZXJ0aWVzW2tleV07XG4gICAgICAgICAgICBpZiAoY29tcFByb3BlcnR5LnR5cGUgPT09ICdhcnJheScpIHtcbiAgICAgICAgICAgICAgICBjb21wUHJvcGVydHkuaXRlbXMgPSB2YWx1ZTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29tcFByb3BlcnR5LnZhbHVlID0gdmFsdWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyDmgaLlpI3mlbDmja5cbiAgICAgICAgICAgIGF3YWl0IGR1bXBVdGlsLnJlc3RvcmVQcm9wZXJ0eShjb21wb25lbnQsIGtleSwgY29tcFByb3BlcnR5KTtcblxuICAgICAgICAgICAgdGhpcy5lbWl0KCdjb21wb25lbnQ6c2V0LXByb3BlcnR5JywgY29tcG9uZW50LCB7XG4gICAgICAgICAgICAgICAgdHlwZTogTm9kZUV2ZW50VHlwZS5TRVRfUFJPUEVSVFksXG4gICAgICAgICAgICAgICAgcHJvcFBhdGg6IGBfX2NvbXBzX18uJHtpZHh9LiR7a2V5fWAsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBhc3luYyBxdWVyeUFsbENvbXBvbmVudCgpIHtcbiAgICAgICAgY29uc3Qga2V5cyA9IE9iamVjdC5rZXlzKGNjLmpzLl9yZWdpc3RlcmVkQ2xhc3NOYW1lcyk7XG4gICAgICAgIGNvbnN0IGNvbXBvbmVudHM6IHN0cmluZ1tdID0gW107XG4gICAgICAgIGtleXMuZm9yRWFjaCgoa2V5KSA9PiB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNjbGFzcyA9IG5ldyBjYy5qcy5fcmVnaXN0ZXJlZENsYXNzTmFtZXNba2V5XTtcbiAgICAgICAgICAgICAgICBpZiAoY2NsYXNzIGluc3RhbmNlb2YgY2MuQ29tcG9uZW50KSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbXBvbmVudHMucHVzaChjYy5qcy5nZXRDbGFzc05hbWUoY2NsYXNzKSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBjYXRjaCAoZSkgeyB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gY29tcG9uZW50cztcbiAgICB9XG5cbiAgICBwdWJsaWMgaW5pdCgpIHtcbiAgICAgICAgdGhpcy5yZWdpc3RlckNvbXBNZ3JFdmVudHMoKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIHJlYWRvbmx5IENvbXBNZ3JFdmVudEhhbmRsZXJzID0ge1xuICAgICAgICBbJ2FkZCddOiAnYWRkJyxcbiAgICAgICAgWydyZW1vdmUnXTogJ3JlbW92ZScsXG4gICAgfSBhcyBjb25zdDtcbiAgICBwcml2YXRlIGNvbXBNZ3JFdmVudEhhbmRsZXJzID0gbmV3IE1hcDxzdHJpbmcsICguLi5hcmdzOiBbXSkgPT4gdm9pZD4oKTtcbiAgICAvKipcbiAgICAgKiDms6jlhozlvJXmk44gTm9kZSDnrqHnkIbnm7jlhbPkuovku7bnmoTnm5HlkKxcbiAgICAgKi9cbiAgICByZWdpc3RlckNvbXBNZ3JFdmVudHMoKSB7XG4gICAgICAgIHRoaXMudW5yZWdpc3RlckNvbXBNZ3JFdmVudHMoKTtcbiAgICAgICAgT2JqZWN0LmVudHJpZXModGhpcy5Db21wTWdyRXZlbnRIYW5kbGVycykuZm9yRWFjaCgoW2V2ZW50VHlwZSwgaGFuZGxlck5hbWVdKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBoYW5kbGVyID0gKHRoaXMgYXMgYW55KVtoYW5kbGVyTmFtZV0uYmluZCh0aGlzKTtcbiAgICAgICAgICAgIEVkaXRvckV4dGVuZHMuQ29tcG9uZW50Lm9uKGV2ZW50VHlwZSwgaGFuZGxlcik7XG4gICAgICAgICAgICB0aGlzLmNvbXBNZ3JFdmVudEhhbmRsZXJzLnNldChldmVudFR5cGUsIGhhbmRsZXIpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICB1bnJlZ2lzdGVyQ29tcE1nckV2ZW50cygpIHtcbiAgICAgICAgT2JqZWN0LmtleXModGhpcy5Db21wTWdyRXZlbnRIYW5kbGVycykuZm9yRWFjaChldmVudFR5cGUgPT4ge1xuICAgICAgICAgICAgY29uc3QgaGFuZGxlciA9IHRoaXMuY29tcE1nckV2ZW50SGFuZGxlcnMuZ2V0KGV2ZW50VHlwZSk7XG4gICAgICAgICAgICBpZiAoaGFuZGxlcikge1xuICAgICAgICAgICAgICAgIEVkaXRvckV4dGVuZHMuQ29tcG9uZW50Lm9mZihldmVudFR5cGUsIGhhbmRsZXIpO1xuICAgICAgICAgICAgICAgIHRoaXMuY29tcE1nckV2ZW50SGFuZGxlcnMuZGVsZXRlKGV2ZW50VHlwZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOa3u+WKoOWIsOe7hOS7tue8k+WtmFxuICAgICAqIEBwYXJhbSB7U3RyaW5nfSB1dWlkXG4gICAgICogQHBhcmFtIHtjYy5Db21wb25lbnR9IGNvbXBvbmVudFxuICAgICAqL1xuICAgIGFkZCh1dWlkOiBzdHJpbmcsIGNvbXBvbmVudDogQ29tcG9uZW50KSB7XG4gICAgICAgIGlmIChpc0VkaXRvck5vZGUoY29tcG9uZW50Lm5vZGUpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0KCdjb21wb25lbnQ6YWRkZWQnLCBjb21wb25lbnQpO1xuICAgIH1cblxuICAgIC8qKlxuICAgICAqIOenu+mZpOe7hOS7tue8k+WtmFxuICAgICAqIEBwYXJhbSB7U3RyaW5nfSB1dWlkXG4gICAgICogQHBhcmFtIHtjYy5Db21wb25lbnR9IGNvbXBvbmVudFxuICAgICAqL1xuICAgIHJlbW92ZSh1dWlkOiBzdHJpbmcsIGNvbXBvbmVudDogQ29tcG9uZW50KSB7XG4gICAgICAgIGlmIChpc0VkaXRvck5vZGUoY29tcG9uZW50Lm5vZGUpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0KCdjb21wb25lbnQ6cmVtb3ZlZCcsIGNvbXBvbmVudCk7XG4gICAgfVxufVxuIl19