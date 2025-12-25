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
exports.TexturePackerAlgorithm = void 0;
// https://github.com/finscn/max-rects-packing
// @ts-ignore
const ipacker = __importStar(require("max-rects-packing"));
const maxrects_1 = require("./maxrects");
class TexturePackerAlgorithm {
    static getRectsFromInputs(inputs) {
        return inputs.map((r) => {
            return { width: r.width, height: r.height, origin: r };
        });
    }
    static getInputsFromRects(rects) {
        return rects.map((rect) => {
            const r = rect.origin;
            for (const name in rect) {
                if (name === 'origin') {
                    continue;
                }
                r[name] = rect[name];
            }
            return r;
        });
    }
    static scoreMaxRects(inputs, binWidth, binHeight, heuristice, allowRotation, result) {
        // 需要克隆 inputs，不能修改到 inputs 里的数据，否则会影响到后面的遍历
        const pack = new maxrects_1.MaxRectsBinPack(binWidth, binHeight, allowRotation);
        const packedRects = pack.insertRects(inputs, heuristice);
        // 已经打包的小图总面积
        let packedArea = 0;
        // 整张大图的面积
        let texArea = 0;
        let texWidth = 0;
        let texHeight = 0;
        for (let i = 0; i < packedRects.length; i++) {
            const rect = packedRects[i];
            packedArea += rect.width * rect.height;
            const right = rect.x + (rect.rotated ? rect.height : rect.width);
            const top = rect.y + (rect.rotated ? rect.width : rect.height);
            if (right > texWidth) {
                texWidth = right;
            }
            if (top > texHeight) {
                texHeight = top;
            }
        }
        texArea = texWidth * texHeight;
        // 打包好的面积除以大图面积得出分数
        const score = packedArea / texArea;
        // 如果打包的小图面积更大，则可以直接替换掉结果
        // 如果打包的分数更大，那么打包的小图面积也要大于等于结果才可以
        if (packedArea > result.packedArea || (score > result.score && packedArea >= result.packedArea)) {
            result.packedRects = packedRects;
            result.unpackedRects = inputs;
            result.score = score;
            result.packedArea = packedArea;
            result.binWidth = binWidth;
            result.binHeight = binHeight;
            result.heuristice = heuristice;
        }
    }
    static scoreMaxRectsForAllHeuristics(inputs, binWidth, binHeight, allowRotation, result) {
        for (let i = 0; i <= 5; i++) {
            // TODO: 修复 ContactPointRule 算法，这个算法现在会有重叠的部分
            if (i === 4) {
                continue;
            }
            this.scoreMaxRects(this.getRectsFromInputs(inputs), binWidth, binHeight, i, allowRotation, result);
        }
    }
    static ipacker(inputs, maxWidth, maxHeight, allowRotation) {
        // @ts-ignore
        const packer = new ipacker.Packer(maxWidth, maxHeight, {
            allowRotate: allowRotation,
        });
        const rects = this.getRectsFromInputs(inputs);
        const result = packer.fit(rects);
        return result.rects.map((rect) => {
            return Object.assign(rect.origin, rect.fitInfo);
        });
    }
    static MaxRects(inputs, maxWidth, maxHeight, allowRotation) {
        let area = 0;
        for (let i = 0; i < inputs.length; i++) {
            area += inputs[i].width * inputs[i].height;
        }
        const scorePackResult = {
            packedRects: [],
            unpackedRects: [],
            score: -Infinity,
            packedArea: -Infinity,
            binWidth: 0,
            binHeight: 0,
            heuristice: 0,
        };
        // 如果所有小图的总面积大于设置的最大面积，则直接使用 maxWidth maxHeight 测试
        const maxArea = maxWidth * maxHeight;
        if (area < maxArea) {
            // 遍历二次幂宽高，直到大于 maxWidth maxHeight
            // 其中会包括 正方形 和 扁平长方形 的情况
            const startSearchSize = 4;
            for (let testWidth = startSearchSize; testWidth <= maxWidth; testWidth = Math.min(testWidth * 2, maxWidth)) {
                for (let testHeight = startSearchSize; testHeight <= maxHeight; testHeight = Math.min(testHeight * 2, maxHeight)) {
                    const testArea = testWidth * testHeight;
                    if (testArea >= area) {
                        // growArea 会根据测试结果自动增长
                        let growArea = area;
                        // eslint-disable-next-line no-constant-condition
                        while (1) {
                            // 使用测试面积的平方根作为测试宽高
                            const testBinSize = Math.pow(growArea, 0.5);
                            if (testBinSize <= testWidth && testBinSize <= testHeight) {
                                this.scoreMaxRectsForAllHeuristics(inputs, testBinSize, testBinSize, allowRotation, scorePackResult);
                            }
                            this.scoreMaxRectsForAllHeuristics(inputs, growArea / testHeight, testHeight, allowRotation, scorePackResult);
                            this.scoreMaxRectsForAllHeuristics(inputs, testWidth, growArea / testWidth, allowRotation, scorePackResult);
                            // 如果还有小图没有被打包进大图里，则将剩余小图的面积用来扩大测试的面积
                            const unpackedRects = scorePackResult.unpackedRects;
                            if (unpackedRects.length > 0) {
                                let leftArea = 0;
                                for (let i = 0; i < unpackedRects.length; i++) {
                                    leftArea += unpackedRects[i].width * unpackedRects[i].height;
                                }
                                growArea += leftArea / 2;
                            }
                            if (growArea >= testArea || unpackedRects.length === 0) {
                                break;
                            }
                        }
                    }
                    if (testHeight >= maxHeight) {
                        break;
                    }
                }
                if (testWidth >= maxWidth) {
                    break;
                }
            }
        }
        else {
            this.scoreMaxRectsForAllHeuristics(inputs, maxWidth, maxHeight, allowRotation, scorePackResult);
        }
        // console.debug(`Best heuristice: ${scorePackResult.heuristice}`);
        return this.getInputsFromRects(scorePackResult.packedRects);
    }
}
exports.TexturePackerAlgorithm = TexturePackerAlgorithm;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2Fzc2V0LWhhbmRsZXIvdGV4dHVyZS1wYWNrZXIvYWxnb3JpdGhtL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLDhDQUE4QztBQUM5QyxhQUFhO0FBQ2IsMkRBQTZDO0FBQzdDLHlDQUErRDtBQXFDL0QsTUFBYSxzQkFBc0I7SUFDdkIsTUFBTSxDQUFDLGtCQUFrQixDQUFDLE1BQW9CO1FBQ2xELE9BQU8sTUFBTSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFO1lBQ3BCLE9BQU8sRUFBRSxLQUFLLEVBQUUsQ0FBQyxDQUFDLEtBQUssRUFBRSxNQUFNLEVBQUUsQ0FBQyxDQUFDLE1BQU0sRUFBRSxNQUFNLEVBQUUsQ0FBQyxFQUFvQyxDQUFDO1FBQzdGLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVPLE1BQU0sQ0FBQyxrQkFBa0IsQ0FBQyxLQUF5QztRQUN2RSxPQUFPLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLEVBQUUsRUFBRTtZQUN0QixNQUFNLENBQUMsR0FBRyxJQUFJLENBQUMsTUFBTSxDQUFDO1lBQ3RCLEtBQUssTUFBTSxJQUFJLElBQUksSUFBSSxFQUFFLENBQUM7Z0JBQ3RCLElBQUksSUFBSSxLQUFLLFFBQVEsRUFBRSxDQUFDO29CQUFDLFNBQVM7Z0JBQUMsQ0FBQztnQkFDbkMsQ0FBUyxDQUFDLElBQUksQ0FBQyxHQUFJLElBQVksQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUMzQyxDQUFDO1lBQ0QsT0FBTyxDQUFnQixDQUFDO1FBQzVCLENBQUMsQ0FBQyxDQUFDO0lBQ1AsQ0FBQztJQUVPLE1BQU0sQ0FBQyxhQUFhLENBQUMsTUFBMEMsRUFBRSxRQUFnQixFQUFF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V0FBVyxDQUFDLENBQUM7SUFDaEUsQ0FBQztDQUNKO0FBbkpELHdEQW1KQyIsInNvdXJjZXNDb250ZW50IjpbIi8vIGh0dHBzOi8vZ2l0aHViLmNvbS9maW5zY24vbWF4LXJlY3RzLXBhY2tpbmdcbi8vIEB0cy1pZ25vcmVcbmltcG9ydCAqIGFzIGlwYWNrZXIgZnJvbSAnbWF4LXJlY3RzLXBhY2tpbmcnO1xuaW1wb3J0IHsgTWF4UmVjdHNCaW5QYWNrLCBJUmVjdCwgSGV1cmlzdGljIH0gZnJvbSAnLi9tYXhyZWN0cyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSUlucHV0UmVjdCB7XG4gICAgd2lkdGg6IG51bWJlcjtcbiAgICBoZWlnaHQ6IG51bWJlcjtcbiAgICBba2V5OiBzdHJpbmddOiBhbnk7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgSVBhY2tlZFJlY3QgZXh0ZW5kcyBJSW5wdXRSZWN0IHtcbiAgICB4OiBudW1iZXI7XG4gICAgeTogbnVtYmVyO1xuICAgIHJvdGF0ZWQ/OiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIElTY29yZVBhY2tSZXN1bHQge1xuICAgIHBhY2tlZFJlY3RzOiAoSVJlY3QgJiB7IG9yaWdpbjogSUlucHV0UmVjdCB9KVtdO1xuICAgIHVucGFja2VkUmVjdHM6IChJUmVjdCAmIHsgb3JpZ2luOiBJSW5wdXRSZWN0IH0pW107XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBwYWNrZWRBcmVhOiBudW1iZXI7XG4gICAgYmluV2lkdGg6IG51bWJlcjtcbiAgICBiaW5IZWlnaHQ6IG51bWJlcjtcbiAgICBoZXVyaXN0aWNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgSUF0bGFzSW5mbyB7XG4gICAgd2lkdGg6IG51bWJlcjtcbiAgICBoZWlnaHQ6IG51bWJlcjtcbiAgICBzcHJpdGVGcmFtZUluZm9zOiBBcnJheTx7XG4gICAgICAgIHRyaW06IHtcbiAgICAgICAgICAgIHg6IG51bWJlcjtcbiAgICAgICAgICAgIHk6IG51bWJlcjtcbiAgICAgICAgICAgIHJvdGF0ZWRXaWR0aDogbnVtYmVyO1xuICAgICAgICAgICAgcm90YXRlZEhlaWdodDogbnVtYmVyO1xuICAgICAgICB9O1xuICAgIH0+O1xufVxuXG5leHBvcnQgY2xhc3MgVGV4dHVyZVBhY2tlckFsZ29yaXRobSB7XG4gICAgcHJpdmF0ZSBzdGF0aWMgZ2V0UmVjdHNGcm9tSW5wdXRzKGlucHV0czogSUlucHV0UmVjdFtdKTogKElSZWN0ICYgeyBvcmlnaW46IElJbnB1dFJlY3QgfSlbXSB7XG4gICAgICAgIHJldHVybiBpbnB1dHMubWFwKChyKSA9PiB7XG4gICAgICAgICAgICByZXR1cm4geyB3aWR0aDogci53aWR0aCwgaGVpZ2h0OiByLmhlaWdodCwgb3JpZ2luOiByIH0gYXMgSVJlY3QgJiB7IG9yaWdpbjogSUlucHV0UmVjdCB9O1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwcml2YXRlIHN0YXRpYyBnZXRJbnB1dHNGcm9tUmVjdHMocmVjdHM6IChJUmVjdCAmIHsgb3JpZ2luOiBJSW5wdXRSZWN0IH0pW10pOiBJUGFja2VkUmVjdFtdIHtcbiAgICAgICAgcmV0dXJuIHJlY3RzLm1hcCgocmVjdCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgciA9IHJlY3Qub3JpZ2luO1xuICAgICAgICAgICAgZm9yIChjb25zdCBuYW1lIGluIHJlY3QpIHtcbiAgICAgICAgICAgICAgICBpZiAobmFtZSA9PT0gJ29yaWdpbicpIHsgY29udGludWU7IH1cbiAgICAgICAgICAgICAgICAociBhcyBhbnkpW25hbWVdID0gKHJlY3QgYXMgYW55KVtuYW1lXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiByIGFzIElQYWNrZWRSZWN0O1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwcml2YXRlIHN0YXRpYyBzY29yZU1heFJlY3RzKGlucHV0czogKElSZWN0ICYgeyBvcmlnaW46IElJbnB1dFJlY3QgfSlbXSwgYmluV2lkdGg6IG51bWJlciwgYmluSGVpZ2h0OiBudW1iZXIsIGhldXJpc3RpY2U6IG51bWJlciwgYWxsb3dSb3RhdGlvbjogYm9vbGVhbiwgcmVzdWx0OiBJU2NvcmVQYWNrUmVzdWx0KTogdm9pZCB7XG4gICAgICAgIC8vIOmcgOimgeWFi+mahiBpbnB1dHPvvIzkuI3og73kv67mlLnliLAgaW5wdXRzIOmHjOeahOaVsOaNru+8jOWQpuWImeS8muW9seWTjeWIsOWQjumdoueahOmBjeWOhlxuICAgICAgICBjb25zdCBwYWNrID0gbmV3IE1heFJlY3RzQmluUGFjayhiaW5XaWR0aCwgYmluSGVpZ2h0LCBhbGxvd1JvdGF0aW9uKTtcbiAgICAgICAgY29uc3QgcGFja2VkUmVjdHMgPSBwYWNrLmluc2VydFJlY3RzKGlucHV0cywgaGV1cmlzdGljZSkgYXMgKElSZWN0ICYgeyBvcmlnaW46IElJbnB1dFJlY3QgfSlbXTtcblxuICAgICAgICAvLyDlt7Lnu4/miZPljIXnmoTlsI/lm77mgLvpnaLnp69cbiAgICAgICAgbGV0IHBhY2tlZEFyZWEgPSAwO1xuICAgICAgICAvLyDmlbTlvKDlpKflm77nmoTpnaLnp69cbiAgICAgICAgbGV0IHRleEFyZWEgPSAwO1xuICAgICAgICBsZXQgdGV4V2lkdGggPSAwO1xuICAgICAgICBsZXQgdGV4SGVpZ2h0ID0gMDtcblxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBhY2tlZFJlY3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCByZWN0ID0gcGFja2VkUmVjdHNbaV07XG4gICAgICAgICAgICBwYWNrZWRBcmVhICs9IHJlY3Qud2lkdGggKiByZWN0LmhlaWdodDtcblxuICAgICAgICAgICAgY29uc3QgcmlnaHQgPSByZWN0LnggKyAoKHJlY3QgYXMgYW55KS5yb3RhdGVkID8gcmVjdC5oZWlnaHQgOiByZWN0LndpZHRoKTtcbiAgICAgICAgICAgIGNvbnN0IHRvcCA9IHJlY3QueSArICgocmVjdCBhcyBhbnkpLnJvdGF0ZWQgPyByZWN0LndpZHRoIDogcmVjdC5oZWlnaHQpO1xuICAgICAgICAgICAgaWYgKHJpZ2h0ID4gdGV4V2lkdGgpIHsgdGV4V2lkdGggPSByaWdodDsgfVxuICAgICAgICAgICAgaWYgKHRvcCA+IHRleEhlaWdodCkgeyB0ZXhIZWlnaHQgPSB0b3A7IH1cbiAgICAgICAgfVxuICAgICAgICB0ZXhBcmVhID0gdGV4V2lkdGggKiB0ZXhIZWlnaHQ7XG5cbiAgICAgICAgLy8g5omT5YyF5aW955qE6Z2i56ev6Zmk5Lul5aSn5Zu+6Z2i56ev5b6X5Ye65YiG5pWwXG4gICAgICAgIGNvbnN0IHNjb3JlID0gcGFja2VkQXJlYSAvIHRleEFyZWE7XG5cbiAgICAgICAgLy8g5aaC5p6c5omT5YyF55qE5bCP5Zu+6Z2i56ev5pu05aSn77yM5YiZ5Y+v5Lul55u05o6l5pu/5o2i5o6J57uT5p6cXG4gICAgICAgIC8vIOWmguaenOaJk+WMheeahOWIhuaVsOabtOWkp++8jOmCo+S5iOaJk+WMheeahOWwj+Wbvumdouenr+S5n+imgeWkp+S6juetieS6jue7k+aenOaJjeWPr+S7pVxuICAgICAgICBpZiAocGFja2VkQXJlYSA+IHJlc3VsdC5wYWNrZWRBcmVhIHx8IChzY29yZSA+IHJlc3VsdC5zY29yZSAmJiBwYWNrZWRBcmVhID49IHJlc3VsdC5wYWNrZWRBcmVhKSkge1xuICAgICAgICAgICAgcmVzdWx0LnBhY2tlZFJlY3RzID0gcGFja2VkUmVjdHM7XG4gICAgICAgICAgICByZXN1bHQudW5wYWNrZWRSZWN0cyA9IGlucHV0cztcbiAgICAgICAgICAgIHJlc3VsdC5zY29yZSA9IHNjb3JlO1xuICAgICAgICAgICAgcmVzdWx0LnBhY2tlZEFyZWEgPSBwYWNrZWRBcmVhO1xuICAgICAgICAgICAgcmVzdWx0LmJpbldpZHRoID0gYmluV2lkdGg7XG4gICAgICAgICAgICByZXN1bHQuYmluSGVpZ2h0ID0gYmluSGVpZ2h0O1xuICAgICAgICAgICAgcmVzdWx0LmhldXJpc3RpY2UgPSBoZXVyaXN0aWNlO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBzdGF0aWMgc2NvcmVNYXhSZWN0c0ZvckFsbEhldXJpc3RpY3MoaW5wdXRzOiBJSW5wdXRSZWN0W10sIGJpbldpZHRoOiBudW1iZXIsIGJpbkhlaWdodDogbnVtYmVyLCBhbGxvd1JvdGF0aW9uOiBib29sZWFuLCByZXN1bHQ6IElTY29yZVBhY2tSZXN1bHQpOiB2b2lkIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gNTsgaSsrKSB7XG4gICAgICAgICAgICAvLyBUT0RPOiDkv67lpI0gQ29udGFjdFBvaW50UnVsZSDnrpfms5XvvIzov5nkuKrnrpfms5XnjrDlnKjkvJrmnInph43lj6DnmoTpg6jliIZcbiAgICAgICAgICAgIGlmIChpID09PSA0KSB7IGNvbnRpbnVlOyB9XG4gICAgICAgICAgICB0aGlzLnNjb3JlTWF4UmVjdHModGhpcy5nZXRSZWN0c0Zyb21JbnB1dHMoaW5wdXRzKSwgYmluV2lkdGgsIGJpbkhlaWdodCwgaSwgYWxsb3dSb3RhdGlvbiwgcmVzdWx0KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBzdGF0aWMgaXBhY2tlcihpbnB1dHM6IElJbnB1dFJlY3RbXSwgbWF4V2lkdGg6IG51bWJlciwgbWF4SGVpZ2h0OiBudW1iZXIsIGFsbG93Um90YXRpb246IGJvb2xlYW4pOiBJUGFja2VkUmVjdFtdIHtcbiAgICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgICBjb25zdCBwYWNrZXIgPSBuZXcgaXBhY2tlci5QYWNrZXIobWF4V2lkdGgsIG1heEhlaWdodCwge1xuICAgICAgICAgICAgYWxsb3dSb3RhdGU6IGFsbG93Um90YXRpb24sXG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnN0IHJlY3RzID0gdGhpcy5nZXRSZWN0c0Zyb21JbnB1dHMoaW5wdXRzKTtcbiAgICAgICAgY29uc3QgcmVzdWx0ID0gcGFja2VyLmZpdChyZWN0cyk7XG4gICAgICAgIHJldHVybiByZXN1bHQucmVjdHMubWFwKChyZWN0OiBhbnkpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBPYmplY3QuYXNzaWduKHJlY3Qub3JpZ2luLCByZWN0LmZpdEluZm8pO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgc3RhdGljIE1heFJlY3RzKGlucHV0czogSUlucHV0UmVjdFtdLCBtYXhXaWR0aDogbnVtYmVyLCBtYXhIZWlnaHQ6IG51bWJlciwgYWxsb3dSb3RhdGlvbjogYm9vbGVhbik6IElQYWNrZWRSZWN0W10ge1xuICAgICAgICBsZXQgYXJlYSA9IDA7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaW5wdXRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBhcmVhICs9IGlucHV0c1tpXS53aWR0aCAqIGlucHV0c1tpXS5oZWlnaHQ7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBzY29yZVBhY2tSZXN1bHQ6IElTY29yZVBhY2tSZXN1bHQgPSB7XG4gICAgICAgICAgICBwYWNrZWRSZWN0czogW10sXG4gICAgICAgICAgICB1bnBhY2tlZFJlY3RzOiBbXSxcbiAgICAgICAgICAgIHNjb3JlOiAtSW5maW5pdHksXG4gICAgICAgICAgICBwYWNrZWRBcmVhOiAtSW5maW5pdHksXG4gICAgICAgICAgICBiaW5XaWR0aDogMCxcbiAgICAgICAgICAgIGJpbkhlaWdodDogMCxcbiAgICAgICAgICAgIGhldXJpc3RpY2U6IDAsXG4gICAgICAgIH07XG5cbiAgICAgICAgLy8g5aaC5p6c5omA5pyJ5bCP5Zu+55qE5oC76Z2i56ev5aSn5LqO6K6+572u55qE5pyA5aSn6Z2i56ev77yM5YiZ55u05o6l5L2/55SoIG1heFdpZHRoIG1heEhlaWdodCDmtYvor5VcbiAgICAgICAgY29uc3QgbWF4QXJlYSA9IG1heFdpZHRoICogbWF4SGVpZ2h0O1xuICAgICAgICBpZiAoYXJlYSA8IG1heEFyZWEpIHtcblxuICAgICAgICAgICAgLy8g6YGN5Y6G5LqM5qyh5bmC5a696auY77yM55u05Yiw5aSn5LqOIG1heFdpZHRoIG1heEhlaWdodFxuICAgICAgICAgICAgLy8g5YW25Lit5Lya5YyF5ousIOato+aWueW9oiDlkowg5omB5bmz6ZW/5pa55b2iIOeahOaDheWGtVxuICAgICAgICAgICAgY29uc3Qgc3RhcnRTZWFyY2hTaXplID0gNDtcbiAgICAgICAgICAgIGZvciAobGV0IHRlc3RXaWR0aCA9IHN0YXJ0U2VhcmNoU2l6ZTsgdGVzdFdpZHRoIDw9IG1heFdpZHRoOyB0ZXN0V2lkdGggPSBNYXRoLm1pbih0ZXN0V2lkdGggKiAyLCBtYXhXaWR0aCkpIHtcbiAgICAgICAgICAgICAgICBmb3IgKGxldCB0ZXN0SGVpZ2h0ID0gc3RhcnRTZWFyY2hTaXplOyB0ZXN0SGVpZ2h0IDw9IG1heEhlaWdodDsgdGVzdEhlaWdodCA9IE1hdGgubWluKHRlc3RIZWlnaHQgKiAyLCBtYXhIZWlnaHQpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHRlc3RBcmVhID0gdGVzdFdpZHRoICogdGVzdEhlaWdodDtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHRlc3RBcmVhID49IGFyZWEpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIGdyb3dBcmVhIOS8muagueaNrua1i+ivlee7k+aenOiHquWKqOWinumVv1xuICAgICAgICAgICAgICAgICAgICAgICAgbGV0IGdyb3dBcmVhID0gYXJlYTtcblxuICAgICAgICAgICAgICAgICAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIG5vLWNvbnN0YW50LWNvbmRpdGlvblxuICAgICAgICAgICAgICAgICAgICAgICAgd2hpbGUgKDEpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyDkvb/nlKjmtYvor5XpnaLnp6/nmoTlubPmlrnmoLnkvZzkuLrmtYvor5Xlrr3pq5hcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCB0ZXN0QmluU2l6ZSA9IE1hdGgucG93KGdyb3dBcmVhLCAwLjUpO1xuXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHRlc3RCaW5TaXplIDw9IHRlc3RXaWR0aCAmJiB0ZXN0QmluU2l6ZSA8PSB0ZXN0SGVpZ2h0KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMuc2NvcmVNYXhSZWN0c0ZvckFsbEhldXJpc3RpY3MoaW5wdXRzLCB0ZXN0QmluU2l6ZSwgdGVzdEJpblNpemUsIGFsbG93Um90YXRpb24sIHNjb3JlUGFja1Jlc3VsdCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMuc2NvcmVNYXhSZWN0c0ZvckFsbEhldXJpc3RpY3MoaW5wdXRzLCBncm93QXJlYSAvIHRlc3RIZWlnaHQsIHRlc3RIZWlnaHQsIGFsbG93Um90YXRpb24sIHNjb3JlUGFja1Jlc3VsdCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5zY29yZU1heFJlY3RzRm9yQWxsSGV1cmlzdGljcyhpbnB1dHMsIHRlc3RXaWR0aCwgZ3Jvd0FyZWEgLyB0ZXN0V2lkdGgsIGFsbG93Um90YXRpb24sIHNjb3JlUGFja1Jlc3VsdCk7XG5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyDlpoLmnpzov5jmnInlsI/lm77msqHmnInooqvmiZPljIXov5vlpKflm77ph4zvvIzliJnlsIbliankvZnlsI/lm77nmoTpnaLnp6/nlKjmnaXmianlpKfmtYvor5XnmoTpnaLnp69cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCB1bnBhY2tlZFJlY3RzID0gc2NvcmVQYWNrUmVzdWx0LnVucGFja2VkUmVjdHM7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHVucGFja2VkUmVjdHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBsZXQgbGVmdEFyZWEgPSAwO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHVucGFja2VkUmVjdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxlZnRBcmVhICs9IHVucGFja2VkUmVjdHNbaV0ud2lkdGggKiB1bnBhY2tlZFJlY3RzW2ldLmhlaWdodDtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBncm93QXJlYSArPSBsZWZ0QXJlYSAvIDI7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGdyb3dBcmVhID49IHRlc3RBcmVhIHx8IHVucGFja2VkUmVjdHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgICAgIGlmICh0ZXN0SGVpZ2h0ID49IG1heEhlaWdodCkgeyBicmVhazsgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAodGVzdFdpZHRoID49IG1heFdpZHRoKSB7IGJyZWFrOyB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnNjb3JlTWF4UmVjdHNGb3JBbGxIZXVyaXN0aWNzKGlucHV0cywgbWF4V2lkdGgsIG1heEhlaWdodCwgYWxsb3dSb3RhdGlvbiwgc2NvcmVQYWNrUmVzdWx0KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIGNvbnNvbGUuZGVidWcoYEJlc3QgaGV1cmlzdGljZTogJHtzY29yZVBhY2tSZXN1bHQuaGV1cmlzdGljZX1gKTtcblxuICAgICAgICByZXR1cm4gdGhpcy5nZXRJbnB1dHNGcm9tUmVjdHMoc2NvcmVQYWNrUmVzdWx0LnBhY2tlZFJlY3RzKTtcbiAgICB9XG59XG4iXX0=