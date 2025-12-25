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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MissingObjectReporter = void 0;
const missing_reporter_1 = require("./missing-reporter");
const _ = __importStar(require("lodash"));
const ps = __importStar(require("path"));
const ObjectWalker = __importStar(require("./object-walker"));
const assetdb = __importStar(require("@cocos/asset-db"));
class MissingObjectReporter extends missing_reporter_1.MissingReporter {
    doReport(obj, value, parsedObjects, rootUrl, inRootBriefLocation) {
        let parsingOwner;
        if (obj instanceof cc.Component || obj instanceof cc.Asset) {
            parsingOwner = obj;
        }
        else {
            parsingOwner = _.findLast(parsedObjects, (x) => (x instanceof cc.Component || x instanceof cc.Asset));
        }
        let byOwner = '';
        if (parsingOwner instanceof cc.Component) {
            const ownerType = missing_reporter_1.MissingReporter.getObjectType(parsingOwner);
            byOwner = ` by ${ownerType} "${cc.js.getClassName(parsingOwner)}"`;
        }
        else {
            parsingOwner = _.findLast(parsedObjects, (x) => (x instanceof cc.Node));
            if (parsingOwner) {
                byOwner = ` by node "${parsingOwner.name}"`;
            }
        }
        let info;
        const valueIsUrl = typeof value === 'string';
        if (valueIsUrl) {
            info = `Asset "${value}" used${byOwner}${inRootBriefLocation} is missing.`;
        }
        else {
            let targetType = cc.js.getClassName(value);
            if (targetType.startsWith('cc.')) {
                targetType = targetType.slice(3);
            }
            if (value instanceof cc.Asset) {
                // missing asset
                info = `The ${targetType} used${byOwner}${inRootBriefLocation} is missing.`;
            }
            else {
                // missing object
                info = `The ${targetType} referenced${byOwner}${inRootBriefLocation} is invalid.`;
            }
        }
        info += missing_reporter_1.MissingReporter.INFO_DETAILED;
        if (parsingOwner instanceof cc.Component) {
            parsingOwner = parsingOwner.node;
        }
        try {
            if (parsingOwner instanceof cc.Node) {
                let node = parsingOwner;
                let path = node.name;
                while (node.parent && !(node.parent instanceof cc.Scene)) {
                    node = node.parent;
                    path = `${node.name}/${path}`;
                }
                info += `Node path: "${path}"\n`;
            }
        }
        catch (error) { }
        if (rootUrl) {
            info += `Asset url: "${rootUrl}"\n`;
        }
        if (value instanceof cc.Asset && value._uuid) {
            try {
                const assetInfo = assetdb.queryMissingInfo(value._uuid.match(/[^@]*/)[0]);
                if (assetInfo) {
                    info += `Asset file: "${assetInfo.path}"\n`;
                    info += `Asset deleted time: "${new Date(assetInfo.removeTime).toLocaleString()}"\n`;
                }
            }
            catch (error) { }
            // info = pkg.execSync('asset-db', 'queryAssetInfo', this.root._uuid);
            info += `Missing uuid: "${value._uuid}"\n`;
        }
        info.slice(0, -1); // remove last '\n'
        // 因为报错很多，用户会觉得是编辑器不稳定，所以暂时隐藏错误
        if (console[this.outputLevel]) {
            console[this.outputLevel](info);
        }
        else {
            console.warn(info);
        }
    }
    report() {
        let rootUrl;
        let info;
        if (this.root instanceof cc.Asset) {
            try {
                // @ts-ignore
                const Manager = globalThis.Manager;
                if (Manager && Manager.assetManager) {
                    info = Manager.assetManager.queryAssetInfo(this.root._uuid);
                }
                else {
                    // info = pkg.execSync('asset-db', 'queryAssetInfo', this.root._uuid);
                }
            }
            catch (error) {
                console.error(error);
                info = null;
            }
            rootUrl = info ? info.path : null;
        }
        const rootType = missing_reporter_1.MissingReporter.getObjectType(this.root);
        const inRootBriefLocation = rootUrl ? ` in ${rootType} "${ps.basename(rootUrl)}"` : '';
        ObjectWalker.walk(this.root, (obj, key, value, parsedObjects, parsedKeys) => {
            if (this.missingObjects.has(value)) {
                this.doReport(obj, value, parsedObjects, rootUrl, inRootBriefLocation);
            }
        });
    }
    reportByOwner() {
        let rootUrl;
        let info;
        if (this.root instanceof cc.Asset) {
            try {
                // @ts-ignore
                const Manager = globalThis.Manager;
                if (Manager && Manager.assetDBManager.ready) {
                    info = Manager.assetManager.queryAssetInfo(this.root._uuid);
                }
                else {
                    // info = pkg.execSync('asset-db', 'queryAssetInfo', this.root._uuid);
                }
            }
            catch (error) {
                console.error(error);
                info = null;
            }
            rootUrl = info ? info.path : null;
        }
        const rootType = missing_reporter_1.MissingReporter.getObjectType(this.root);
        const inRootBriefLocation = rootUrl ? ` in ${rootType} "${ps.basename(rootUrl)}"` : '';
        ObjectWalker.walkProperties(this.root, (obj, key, actualValue, parsedObjects) => {
            const props = this.missingOwners.get(obj);
            if (props && (key in props)) {
                const reportValue = props[key];
                this.doReport(obj, reportValue || actualValue, parsedObjects, rootUrl, inRootBriefLocation);
            }
        }, {
            dontSkipNull: true,
        });
    }
}
exports.MissingObjectReporter = MissingObjectReporter;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibWlzc2luZy1vYmplY3QtcmVwb3J0ZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9lbmdpbmUvZWRpdG9yLWV4dGVuZHMvbWlzc2luZy1yZXBvcnRlci9taXNzaW5nLW9iamVjdC1yZXBvcnRlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxZQUFZLENBQUM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUViLHlEQUFxRDtBQUNyRCwwQ0FBNEI7QUFDNUIseUNBQTJCO0FBQzNCLDhEQUFnRDtBQUNoRCx5REFBMkM7QUFFM0MsTUFBYSxxQkFBc0IsU0FBUSxrQ0FBZTtJQUV0RCxRQUFRLENBQUMsR0FBUSxFQUFFLEtBQVUsRUFBRSxhQUFrQixFQUFFLE9BQVksRUFBRSxtQkFBd0I7UUFDckYsSUFBSSxZQUFZLENBQUM7UUFDakIsSUFBSSxHQUFHLFlBQVksRUFBRSxDQUFDLFNBQVMsSUFBSSxHQUFHLFlBQVksRUFBRSxDQUFDLEtBQUssRUFBRSxDQUFDO1lBQ3pELFlBQVksR0FBRyxHQUFHLENBQUM7UUFDdkIsQ0FBQzthQUFNLENBQUM7WUFDSixZQUFZLEdBQUcsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxhQUFhLEVBQUUsQ0FBQyxDQUFNLEVBQUUsRUFBRSxDQUFDLENBQUMsQ0FBQyxZQUFZLEVBQUUsQ0FBQyxTQUFTLElBQUksQ0FBQyxZQUFZLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDO1FBQy9HLENBQUM7UUFFRCxJQUFJLE9BQU8sR0FBRyxFQUFFLENBQUM7UUFDakIsSUFBSSxZQUFZLFlBQVksRUFBRSxDQUFDLFNBQVMsRUFBRSxDQUFDO1lBQ3ZDLE1BQU0sU0FBUyxHQUFHLGtDQUFlLENBQUMsYUFBYSxDQUFDLFlBQVksQ0FBQyxDQUFDO1lBQzlELE9BQU8sR0FBRyxPQUFPLFNBQVMsS0FBSyxFQUFFLENBQUMsRUFBRSxDQUFDLFlBQVksQ0FBQyxZQUFZLENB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T0FBTyxLQUFLLEVBQUUsQ0FBQztnQkFDYixPQUFPLENBQUMsS0FBSyxDQUFDLEtBQUssQ0FBQyxDQUFDO2dCQUNyQixJQUFJLEdBQUcsSUFBSSxDQUFDO1lBQ2hCLENBQUM7WUFDRCxPQUFPLEdBQUcsSUFBSSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUM7UUFDdEMsQ0FBQztRQUNELE1BQU0sUUFBUSxHQUFHLGtDQUFlLENBQUMsYUFBYSxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUMxRCxNQUFNLG1CQUFtQixHQUFHLE9BQU8sQ0FBQyxDQUFDLENBQUMsT0FBTyxRQUFRLEtBQUssRUFBRSxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUM7UUFFdkYsWUFBWSxDQUFDLGNBQWMsQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUMsR0FBUSxFQUFFLEdBQVEsRUFBRSxXQUFnQixFQUFFLGFBQWtCLEVBQUUsRUFBRTtZQUNoRyxNQUFNLEtBQUssR0FBRyxJQUFJLENBQUMsYUFBYSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUMxQyxJQUFJLEtBQUssSUFBSSxDQUFDLEdBQUcsSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO2dCQUMxQixNQUFNLFdBQVcsR0FBRyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7Z0JBQy9CLElBQUksQ0FBQyxRQUFRLENBQUMsR0FBRyxFQUFFLFdBQVcsSUFBSSxXQUFXLEVBQUUsYUFBYSxFQUFFLE9BQU8sRUFBRSxtQkFBbUIsQ0FBQyxDQUFDO1lBQ2hHLENBQUM7UUFDTCxDQUFDLEVBQUU7WUFDQyxZQUFZLEVBQUUsSUFBSTtTQUNyQixDQUFDLENBQUM7SUFDUCxDQUFDO0NBQ0o7QUEzSUQsc0RBMklDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBNaXNzaW5nUmVwb3J0ZXIgfSBmcm9tICcuL21pc3NpbmctcmVwb3J0ZXInO1xuaW1wb3J0ICogYXMgXyBmcm9tICdsb2Rhc2gnO1xuaW1wb3J0ICogYXMgcHMgZnJvbSAncGF0aCc7XG5pbXBvcnQgKiBhcyBPYmplY3RXYWxrZXIgZnJvbSAnLi9vYmplY3Qtd2Fsa2VyJztcbmltcG9ydCAqIGFzIGFzc2V0ZGIgZnJvbSAnQGNvY29zL2Fzc2V0LWRiJztcblxuZXhwb3J0IGNsYXNzIE1pc3NpbmdPYmplY3RSZXBvcnRlciBleHRlbmRzIE1pc3NpbmdSZXBvcnRlciB7XG5cbiAgICBkb1JlcG9ydChvYmo6IGFueSwgdmFsdWU6IGFueSwgcGFyc2VkT2JqZWN0czogYW55LCByb290VXJsOiBhbnksIGluUm9vdEJyaWVmTG9jYXRpb246IGFueSkge1xuICAgICAgICBsZXQgcGFyc2luZ093bmVyO1xuICAgICAgICBpZiAob2JqIGluc3RhbmNlb2YgY2MuQ29tcG9uZW50IHx8IG9iaiBpbnN0YW5jZW9mIGNjLkFzc2V0KSB7XG4gICAgICAgICAgICBwYXJzaW5nT3duZXIgPSBvYmo7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBwYXJzaW5nT3duZXIgPSBfLmZpbmRMYXN0KHBhcnNlZE9iamVjdHMsICh4OiBhbnkpID0+ICh4IGluc3RhbmNlb2YgY2MuQ29tcG9uZW50IHx8IHggaW5zdGFuY2VvZiBjYy5Bc3NldCkpO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGJ5T3duZXIgPSAnJztcbiAgICAgICAgaWYgKHBhcnNpbmdPd25lciBpbnN0YW5jZW9mIGNjLkNvbXBvbmVudCkge1xuICAgICAgICAgICAgY29uc3Qgb3duZXJUeXBlID0gTWlzc2luZ1JlcG9ydGVyLmdldE9iamVjdFR5cGUocGFyc2luZ093bmVyKTtcbiAgICAgICAgICAgIGJ5T3duZXIgPSBgIGJ5ICR7b3duZXJUeXBlfSBcIiR7Y2MuanMuZ2V0Q2xhc3NOYW1lKHBhcnNpbmdPd25lcil9XCJgO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcGFyc2luZ093bmVyID0gXy5maW5kTGFzdChwYXJzZWRPYmplY3RzLCAoeDogYW55KSA9PiAoeCBpbnN0YW5jZW9mIGNjLk5vZGUpKTtcbiAgICAgICAgICAgIGlmIChwYXJzaW5nT3duZXIpIHtcbiAgICAgICAgICAgICAgICBieU93bmVyID0gYCBieSBub2RlIFwiJHtwYXJzaW5nT3duZXIubmFtZX1cImA7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgaW5mbztcbiAgICAgICAgY29uc3QgdmFsdWVJc1VybCA9IHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZyc7XG4gICAgICAgIGlmICh2YWx1ZUlzVXJsKSB7XG4gICAgICAgICAgICBpbmZvID0gYEFzc2V0IFwiJHt2YWx1ZX1cIiB1c2VkJHtieU93bmVyfSR7aW5Sb290QnJpZWZMb2NhdGlvbn0gaXMgbWlzc2luZy5gO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbGV0IHRhcmdldFR5cGUgPSBjYy5qcy5nZXRDbGFzc05hbWUodmFsdWUpO1xuICAgICAgICAgICAgaWYgKHRhcmdldFR5cGUuc3RhcnRzV2l0aCgnY2MuJykpIHtcbiAgICAgICAgICAgICAgICB0YXJnZXRUeXBlID0gdGFyZ2V0VHlwZS5zbGljZSgzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh2YWx1ZSBpbnN0YW5jZW9mIGNjLkFzc2V0KSB7XG4gICAgICAgICAgICAgICAgLy8gbWlzc2luZyBhc3NldFxuICAgICAgICAgICAgICAgIGluZm8gPSBgVGhlICR7dGFyZ2V0VHlwZX0gdXNlZCR7YnlPd25lcn0ke2luUm9vdEJyaWVmTG9jYXRpb259IGlzIG1pc3NpbmcuYDtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8gbWlzc2luZyBvYmplY3RcbiAgICAgICAgICAgICAgICBpbmZvID0gYFRoZSAke3RhcmdldFR5cGV9IHJlZmVyZW5jZWQke2J5T3duZXJ9JHtpblJvb3RCcmllZkxvY2F0aW9ufSBpcyBpbnZhbGlkLmA7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpbmZvICs9IE1pc3NpbmdSZXBvcnRlci5JTkZPX0RFVEFJTEVEO1xuICAgICAgICBpZiAocGFyc2luZ093bmVyIGluc3RhbmNlb2YgY2MuQ29tcG9uZW50KSB7XG4gICAgICAgICAgICBwYXJzaW5nT3duZXIgPSBwYXJzaW5nT3duZXIubm9kZTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBpZiAocGFyc2luZ093bmVyIGluc3RhbmNlb2YgY2MuTm9kZSkge1xuICAgICAgICAgICAgICAgIGxldCBub2RlID0gcGFyc2luZ093bmVyO1xuICAgICAgICAgICAgICAgIGxldCBwYXRoID0gbm9kZS5uYW1lO1xuICAgICAgICAgICAgICAgIHdoaWxlIChub2RlLnBhcmVudCAmJiAhKG5vZGUucGFyZW50IGluc3RhbmNlb2YgY2MuU2NlbmUpKSB7XG4gICAgICAgICAgICAgICAgICAgIG5vZGUgPSBub2RlLnBhcmVudDtcbiAgICAgICAgICAgICAgICAgICAgcGF0aCA9IGAke25vZGUubmFtZX0vJHtwYXRofWA7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGluZm8gKz0gYE5vZGUgcGF0aDogXCIke3BhdGh9XCJcXG5gO1xuICAgICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikgeyB9XG5cbiAgICAgICAgaWYgKHJvb3RVcmwpIHtcbiAgICAgICAgICAgIGluZm8gKz0gYEFzc2V0IHVybDogXCIke3Jvb3RVcmx9XCJcXG5gO1xuICAgICAgICB9XG4gICAgICAgIGlmICh2YWx1ZSBpbnN0YW5jZW9mIGNjLkFzc2V0ICYmIHZhbHVlLl91dWlkKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGFzc2V0SW5mbyA9IGFzc2V0ZGIucXVlcnlNaXNzaW5nSW5mbyh2YWx1ZS5fdXVpZC5tYXRjaCgvW15AXSovKVswXSk7XG4gICAgICAgICAgICAgICAgaWYgKGFzc2V0SW5mbykge1xuICAgICAgICAgICAgICAgICAgICBpbmZvICs9IGBBc3NldCBmaWxlOiBcIiR7YXNzZXRJbmZvLnBhdGh9XCJcXG5gO1xuICAgICAgICAgICAgICAgICAgICBpbmZvICs9IGBBc3NldCBkZWxldGVkIHRpbWU6IFwiJHtuZXcgRGF0ZShhc3NldEluZm8ucmVtb3ZlVGltZSkudG9Mb2NhbGVTdHJpbmcoKX1cIlxcbmA7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHsgfVxuICAgICAgICAgICAgLy8gaW5mbyA9IHBrZy5leGVjU3luYygnYXNzZXQtZGInLCAncXVlcnlBc3NldEluZm8nLCB0aGlzLnJvb3QuX3V1aWQpO1xuICAgICAgICAgICAgaW5mbyArPSBgTWlzc2luZyB1dWlkOiBcIiR7dmFsdWUuX3V1aWR9XCJcXG5gO1xuICAgICAgICB9XG4gICAgICAgIGluZm8uc2xpY2UoMCwgLTEpOyAvLyByZW1vdmUgbGFzdCAnXFxuJ1xuXG4gICAgICAgIC8vIOWboOS4uuaKpemUmeW+iOWkmu+8jOeUqOaIt+S8muinieW+l+aYr+e8lui+keWZqOS4jeeos+Wumu+8jOaJgOS7peaaguaXtumakOiXj+mUmeivr1xuICAgICAgICBpZiAoY29uc29sZVt0aGlzLm91dHB1dExldmVsXSkge1xuICAgICAgICAgICAgY29uc29sZVt0aGlzLm91dHB1dExldmVsXShpbmZvKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihpbmZvKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHJlcG9ydCgpIHtcbiAgICAgICAgbGV0IHJvb3RVcmw6IGFueTtcbiAgICAgICAgbGV0IGluZm86IGFueTtcbiAgICAgICAgaWYgKHRoaXMucm9vdCBpbnN0YW5jZW9mIGNjLkFzc2V0KSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICBjb25zdCBNYW5hZ2VyOiBJQXNzZXRXb3JrZXJNYW5hZ2VyID0gZ2xvYmFsVGhpcy5NYW5hZ2VyO1xuICAgICAgICAgICAgICAgIGlmIChNYW5hZ2VyICYmIE1hbmFnZXIuYXNzZXRNYW5hZ2VyKSB7XG4gICAgICAgICAgICAgICAgICAgIGluZm8gPSBNYW5hZ2VyLmFzc2V0TWFuYWdlci5xdWVyeUFzc2V0SW5mbyh0aGlzLnJvb3QuX3V1aWQpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIGluZm8gPSBwa2cuZXhlY1N5bmMoJ2Fzc2V0LWRiJywgJ3F1ZXJ5QXNzZXRJbmZvJywgdGhpcy5yb290Ll91dWlkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyb3IpO1xuICAgICAgICAgICAgICAgIGluZm8gPSBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcm9vdFVybCA9IGluZm8gPyBpbmZvLnBhdGggOiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJvb3RUeXBlID0gTWlzc2luZ1JlcG9ydGVyLmdldE9iamVjdFR5cGUodGhpcy5yb290KTtcbiAgICAgICAgY29uc3QgaW5Sb290QnJpZWZMb2NhdGlvbiA9IHJvb3RVcmwgPyBgIGluICR7cm9vdFR5cGV9IFwiJHtwcy5iYXNlbmFtZShyb290VXJsKX1cImAgOiAnJztcblxuICAgICAgICBPYmplY3RXYWxrZXIud2Fsayh0aGlzLnJvb3QsIChvYmo6IGFueSwga2V5OiBhbnksIHZhbHVlOiBhbnksIHBhcnNlZE9iamVjdHM6IGFueSwgcGFyc2VkS2V5czogYW55KSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5taXNzaW5nT2JqZWN0cy5oYXModmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5kb1JlcG9ydChvYmosIHZhbHVlLCBwYXJzZWRPYmplY3RzLCByb290VXJsLCBpblJvb3RCcmllZkxvY2F0aW9uKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgcmVwb3J0QnlPd25lcigpIHtcbiAgICAgICAgbGV0IHJvb3RVcmw6IGFueTtcbiAgICAgICAgbGV0IGluZm86IGFueTtcbiAgICAgICAgaWYgKHRoaXMucm9vdCBpbnN0YW5jZW9mIGNjLkFzc2V0KSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIC8vIEB0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICBjb25zdCBNYW5hZ2VyOiBJQXNzZXRXb3JrZXJNYW5hZ2VyID0gZ2xvYmFsVGhpcy5NYW5hZ2VyO1xuICAgICAgICAgICAgICAgIGlmIChNYW5hZ2VyICYmIE1hbmFnZXIuYXNzZXREQk1hbmFnZXIucmVhZHkpIHtcbiAgICAgICAgICAgICAgICAgICAgaW5mbyA9IE1hbmFnZXIuYXNzZXRNYW5hZ2VyLnF1ZXJ5QXNzZXRJbmZvKHRoaXMucm9vdC5fdXVpZCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gaW5mbyA9IHBrZy5leGVjU3luYygnYXNzZXQtZGInLCAncXVlcnlBc3NldEluZm8nLCB0aGlzLnJvb3QuX3V1aWQpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gICAgICAgICAgICAgICAgaW5mbyA9IG51bGw7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByb290VXJsID0gaW5mbyA/IGluZm8ucGF0aCA6IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3Qgcm9vdFR5cGUgPSBNaXNzaW5nUmVwb3J0ZXIuZ2V0T2JqZWN0VHlwZSh0aGlzLnJvb3QpO1xuICAgICAgICBjb25zdCBpblJvb3RCcmllZkxvY2F0aW9uID0gcm9vdFVybCA/IGAgaW4gJHtyb290VHlwZX0gXCIke3BzLmJhc2VuYW1lKHJvb3RVcmwpfVwiYCA6ICcnO1xuXG4gICAgICAgIE9iamVjdFdhbGtlci53YWxrUHJvcGVydGllcyh0aGlzLnJvb3QsIChvYmo6IGFueSwga2V5OiBhbnksIGFjdHVhbFZhbHVlOiBhbnksIHBhcnNlZE9iamVjdHM6IGFueSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgcHJvcHMgPSB0aGlzLm1pc3NpbmdPd25lcnMuZ2V0KG9iaik7XG4gICAgICAgICAgICBpZiAocHJvcHMgJiYgKGtleSBpbiBwcm9wcykpIHtcbiAgICAgICAgICAgICAgICBjb25zdCByZXBvcnRWYWx1ZSA9IHByb3BzW2tleV07XG4gICAgICAgICAgICAgICAgdGhpcy5kb1JlcG9ydChvYmosIHJlcG9ydFZhbHVlIHx8IGFjdHVhbFZhbHVlLCBwYXJzZWRPYmplY3RzLCByb290VXJsLCBpblJvb3RCcmllZkxvY2F0aW9uKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSwge1xuICAgICAgICAgICAgZG9udFNraXBOdWxsOiB0cnVlLFxuICAgICAgICB9KTtcbiAgICB9XG59XG4iXX0=