'use strict';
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MissingReporter = exports.PrefabUtils = exports.GeometryUtils = exports.Component = exports.Node = exports.Script = exports.UuidUtils = exports.walkProperties = exports.deserializeFull = exports.serializeCompiled = exports.serialize = void 0;
exports.init = init;
exports.emit = emit;
exports.on = on;
exports.removeListener = removeListener;
// MissingReporter
const missing_class_reporter_1 = require("./missing-reporter/missing-class-reporter");
const missing_object_reporter_1 = require("./missing-reporter/missing-object-reporter");
var object_walker_1 = require("./missing-reporter/object-walker");
Object.defineProperty(exports, "walkProperties", { enumerable: true, get: function () { return object_walker_1.walkProperties; } });
const utils_1 = __importDefault(require("../../base/utils"));
const events_1 = __importDefault(require("events"));
const script_1 = __importDefault(require("./manager/script"));
const node_1 = __importDefault(require("./manager/node"));
const component_1 = __importDefault(require("./manager/component"));
exports.UuidUtils = utils_1.default.UUID;
exports.Script = new script_1.default();
exports.Node = new node_1.default();
exports.Component = new component_1.default();
exports.MissingReporter = {
    classInstance: missing_class_reporter_1.MissingClass,
    class: missing_class_reporter_1.MissingClassReporter,
    object: missing_object_reporter_1.MissingObjectReporter,
};
async function init() {
    const serializeUtils = await Promise.resolve().then(() => __importStar(require('./utils/serialize')));
    exports.serialize = serializeUtils.serialize;
    exports.serializeCompiled = serializeUtils.serializeCompiled;
    exports.deserializeFull = await Promise.resolve().then(() => __importStar(require('./utils/deserialize')));
    exports.GeometryUtils = await Promise.resolve().then(() => __importStar(require('./utils/geometry')));
    exports.PrefabUtils = await Promise.resolve().then(() => __importStar(require('./utils/prefab')));
    exports.Script.allow = true;
    exports.Node.allow = true;
    exports.Component.allow = true;
}
const event = new events_1.default();
function emit(name, ...args) {
    event.emit(name, ...args);
}
function on(name, handle) {
    event.on(name, handle);
}
function removeListener(name, handle) {
    event.removeListener(name, handle);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9lbmdpbmUvZWRpdG9yLWV4dGVuZHMvaW5kZXgudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFnQ2Isb0JBV0M7QUFJRCxvQkFFQztBQUVELGdCQUVDO0FBRUQsd0NBRUM7QUFuREQsa0JBQWtCO0FBQ2xCLHNGQUErRjtBQUMvRix3RkFBbUY7QUFDbkYsa0VBQWtFO0FBQXpELCtHQUFBLGNBQWMsT0FBQTtBQUV2Qiw2REFBcUM7QUFDckMsb0RBQWtDO0FBQ2xDLDhEQUE2QztBQUM3QywwREFBeUM7QUFDekMsb0VBQW1EO0FBRXRDLFFBQUEsU0FBUyxHQUFHLGVBQUssQ0FBQyxJQUFJLENBQUM7QUFFdkIsUUFBQSxNQUFNLEdBQUcsSUFBSSxnQkFBYSxFQUFFLENBQUM7QUFDN0IsUUFBQSxJQUFJLEdBQUcsSUFBSSxjQUFXLEVBQUUsQ0FBQztBQUN6QixRQUFBLFNBQVMsR0FBRyxJQUFJLG1CQUFnQixFQUFFLENBQUM7QUFLbkMsUUFBQSxlQUFlLEdBQUc7SUFDM0IsYUFBYSxFQUFFLHFDQUFZO0lBQzNCLEtBQUssRUFBRSw2Q0FBb0I7SUFDM0IsTUFBTSxFQUFFLCtDQUFxQjtDQUNoQyxDQUFDO0FBRUssS0FBSyxVQUFVLElBQUk7SUFDdEIsTUFBTSxjQUFjLEdBQUcsd0RBQWEsbUJBQW1CLEdBQUMsQ0FBQztJQUN6RCxpQkFBUyxHQUFHLGNBQWMsQ0FBQyxTQUFTLENBQUM7SUFDckMseUJBQWlCLEdBQUcsY0FBYyxDQUFDLGlCQUFpQixDQUFDO0lBQ3JELHVCQUFlLEdBQUcsd0RBQWEscUJBQXFCLEdBQUMsQ0FBQztJQUN0RCxxQkFBYSxHQUFHLHdEQUFhLGtCQUFrQixHQUFDLENBQUM7SUFDakQsbUJBQVcsR0FBRyx3REFBYSxnQkFBZ0IsR0FBQyxDQUFDO0lBRTdDLGNBQU0sQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDO0lBQ3BCLFlBQUksQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDO0lBQ2xCLGlCQUFTLENBQUMsS0FBSyxHQUFHLElBQUksQ0FBQztBQUMzQixDQUFDO0FBRUQsTUFBTSxLQUFLLEdBQUcsSUFBSSxnQkFBWSxFQUFFLENBQUM7QUFFakMsU0FBZ0IsSUFBSSxDQUFDLElBQXFCLEVBQUUsR0FBRyxJQUFjO0lBQ3pELEtBQUssQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLEdBQUcsSUFBSSxDQUFDLENBQUM7QUFDOUIsQ0FBQztBQUVELFNBQWdCLEVBQUUsQ0FBQyxJQUFxQixFQUFFLE1BQWdDO0lBQ3RFLEtBQUssQ0FBQyxFQUFFLENBQUMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxDQUFDO0FBQzNCLENBQUM7QUFFRCxTQUFnQixjQUFjLENBQUMsSUFBcUIsRUFBRSxNQUFnQztJQUNsRixLQUFLLENBQUMsY0FBYyxDQUFDLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQztBQUN2QyxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5leHBvcnQgbGV0IHNlcmlhbGl6ZTogYW55O1xuZXhwb3J0IGxldCBzZXJpYWxpemVDb21waWxlZDogYW55O1xuZXhwb3J0IGxldCBkZXNlcmlhbGl6ZUZ1bGw6IGFueTtcblxuLy8gTWlzc2luZ1JlcG9ydGVyXG5pbXBvcnQgeyBNaXNzaW5nQ2xhc3NSZXBvcnRlciwgTWlzc2luZ0NsYXNzIH0gZnJvbSAnLi9taXNzaW5nLXJlcG9ydGVyL21pc3NpbmctY2xhc3MtcmVwb3J0ZXInO1xuaW1wb3J0IHsgTWlzc2luZ09iamVjdFJlcG9ydGVyIH0gZnJvbSAnLi9taXNzaW5nLXJlcG9ydGVyL21pc3Npbmctb2JqZWN0LXJlcG9ydGVyJztcbmV4cG9ydCB7IHdhbGtQcm9wZXJ0aWVzIH0gZnJvbSAnLi9taXNzaW5nLXJlcG9ydGVyL29iamVjdC13YWxrZXInO1xuXG5pbXBvcnQgdXRpbHMgZnJvbSAnLi4vLi4vYmFzZS91dGlscyc7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50cyc7XG5pbXBvcnQgU2NyaXB0TWFuYWdlciBmcm9tICcuL21hbmFnZXIvc2NyaXB0JztcbmltcG9ydCBOb2RlTWFuYWdlciBmcm9tICcuL21hbmFnZXIvbm9kZSc7XG5pbXBvcnQgQ29tcG9uZW50TWFuYWdlciBmcm9tICcuL21hbmFnZXIvY29tcG9uZW50JztcblxuZXhwb3J0IGNvbnN0IFV1aWRVdGlscyA9IHV0aWxzLlVVSUQ7XG5cbmV4cG9ydCBjb25zdCBTY3JpcHQgPSBuZXcgU2NyaXB0TWFuYWdlcigpO1xuZXhwb3J0IGNvbnN0IE5vZGUgPSBuZXcgTm9kZU1hbmFnZXIoKTtcbmV4cG9ydCBjb25zdCBDb21wb25lbnQgPSBuZXcgQ29tcG9uZW50TWFuYWdlcigpO1xuXG5leHBvcnQgbGV0IEdlb21ldHJ5VXRpbHM6IGFueTtcbmV4cG9ydCBsZXQgUHJlZmFiVXRpbHM6IGFueTtcblxuZXhwb3J0IGNvbnN0IE1pc3NpbmdSZXBvcnRlciA9IHtcbiAgICBjbGFzc0luc3RhbmNlOiBNaXNzaW5nQ2xhc3MsXG4gICAgY2xhc3M6IE1pc3NpbmdDbGFzc1JlcG9ydGVyLFxuICAgIG9iamVjdDogTWlzc2luZ09iamVjdFJlcG9ydGVyLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGluaXQoKSB7XG4gICAgY29uc3Qgc2VyaWFsaXplVXRpbHMgPSBhd2FpdCBpbXBvcnQoJy4vdXRpbHMvc2VyaWFsaXplJyk7XG4gICAgc2VyaWFsaXplID0gc2VyaWFsaXplVXRpbHMuc2VyaWFsaXplO1xuICAgIHNlcmlhbGl6ZUNvbXBpbGVkID0gc2VyaWFsaXplVXRpbHMuc2VyaWFsaXplQ29tcGlsZWQ7XG4gICAgZGVzZXJpYWxpemVGdWxsID0gYXdhaXQgaW1wb3J0KCcuL3V0aWxzL2Rlc2VyaWFsaXplJyk7XG4gICAgR2VvbWV0cnlVdGlscyA9IGF3YWl0IGltcG9ydCgnLi91dGlscy9nZW9tZXRyeScpO1xuICAgIFByZWZhYlV0aWxzID0gYXdhaXQgaW1wb3J0KCcuL3V0aWxzL3ByZWZhYicpO1xuXG4gICAgU2NyaXB0LmFsbG93ID0gdHJ1ZTtcbiAgICBOb2RlLmFsbG93ID0gdHJ1ZTtcbiAgICBDb21wb25lbnQuYWxsb3cgPSB0cnVlO1xufVxuXG5jb25zdCBldmVudCA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcblxuZXhwb3J0IGZ1bmN0aW9uIGVtaXQobmFtZTogc3RyaW5nIHwgc3ltYm9sLCAuLi5hcmdzOiBzdHJpbmdbXSkge1xuICAgIGV2ZW50LmVtaXQobmFtZSwgLi4uYXJncyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBvbihuYW1lOiBzdHJpbmcgfCBzeW1ib2wsIGhhbmRsZTogKC4uLmFyZ3M6IGFueVtdKSA9PiB2b2lkKSB7XG4gICAgZXZlbnQub24obmFtZSwgaGFuZGxlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKG5hbWU6IHN0cmluZyB8IHN5bWJvbCwgaGFuZGxlOiAoLi4uYXJnczogYW55W10pID0+IHZvaWQpIHtcbiAgICBldmVudC5yZW1vdmVMaXN0ZW5lcihuYW1lLCBoYW5kbGUpO1xufVxuXG5kZWNsYXJlIGdsb2JhbCB7XG4gICAgZXhwb3J0IGNvbnN0IEVkaXRvckV4dGVuZHM6IHR5cGVvZiBpbXBvcnQoJy4nKTtcbiAgICBleHBvcnQgbmFtZXNwYWNlIGNjZSB7XG4gICAgICAgIGV4cG9ydCBuYW1lc3BhY2UgVXRpbHMge1xuICAgICAgICAgICAgZXhwb3J0IGNvbnN0IHNlcmlhbGl6ZTogdHlwZW9mIGltcG9ydCgnLi91dGlscy9zZXJpYWxpemUvaW5kZXgnKVsnc2VyaWFsaXplJ107XG4gICAgICAgIH1cbiAgICB9XG59XG4iXX0=