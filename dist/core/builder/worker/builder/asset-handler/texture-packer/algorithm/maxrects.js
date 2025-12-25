"use strict";
// Re:
// https://github.com/yi/node-max-rects-bin-pack/blob/master/src/maxrects.coffee
// https://github.com/juj/RectangleBinPack/blob/master/MaxRectsBinPack.cpp
Object.defineProperty(exports, "__esModule", { value: true });
exports.heuristics = exports.MaxRectsBinPack = exports.Rect = exports.Heuristic = void 0;
var Heuristic;
(function (Heuristic) {
    Heuristic[Heuristic["BestShortSideFit"] = 0] = "BestShortSideFit";
    Heuristic[Heuristic["BestLongSideFit"] = 1] = "BestLongSideFit";
    Heuristic[Heuristic["BestAreaFit"] = 2] = "BestAreaFit";
    Heuristic[Heuristic["BottomLeftRule"] = 3] = "BottomLeftRule";
    Heuristic[Heuristic["ContactPointRule"] = 4] = "ContactPointRule";
    Heuristic[Heuristic["LeftoverArea"] = 5] = "LeftoverArea";
})(Heuristic || (exports.Heuristic = Heuristic = {}));
class Rect {
    x;
    y;
    width;
    height;
    rotated;
    constructor(x = 0, y = 0, width = 0, height = 0) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }
    clone() {
        return new Rect(this.x, this.y, this.width, this.height);
    }
    static isContainedIn(a, b) {
        return a.x >= b.x && a.y >= b.y &&
            a.x + a.width <= b.x + b.width &&
            a.y + a.height <= b.y + b.height;
    }
}
exports.Rect = Rect;
class MaxRectsBinPack {
    binWidth = 0;
    binHeight = 0;
    allowRotate = false;
    usedRectangles = [];
    freeRectangles = [];
    constructor(width, height, allowRotate = false) {
        this.init(width, height, allowRotate);
    }
    init(width, height, allowRotate) {
        this.binWidth = width;
        this.binHeight = height;
        this.allowRotate = allowRotate || false;
        this.usedRectangles.length = 0;
        this.freeRectangles.length = 0;
        this.freeRectangles.push(new Rect(0, 0, width, height));
    }
    insertRects(rectangles, method) {
        const res = [];
        while (rectangles.length > 0) {
            let bestScore1 = Infinity;
            let bestScore2 = Infinity;
            let bestRectangleIndex = -1;
            let bestNode = new Rect();
            for (let i = 0; i < rectangles.length; i++) {
                const score1 = { value: 0 };
                const score2 = { value: 0 };
                const newNode = this.scoreRect(rectangles[i].width, rectangles[i].height, method, score1, score2);
                if (score1.value < bestScore1 || (score1.value === bestScore1 && score2.value < bestScore2)) {
                    bestScore1 = score1.value;
                    bestScore2 = score2.value;
                    bestNode = newNode;
                    bestRectangleIndex = i;
                }
            }
            if (bestRectangleIndex === -1) {
                return res;
            }
            this.placeRect(bestNode);
            const rect = rectangles.splice(bestRectangleIndex, 1)[0];
            rect.x = bestNode.x;
            rect.y = bestNode.y;
            if (rect.width !== rect.height && rect.width === bestNode.height && rect.height === bestNode.width) {
                rect.rotated = !rect.rotated;
            }
            res.push(rect);
        }
        return res;
    }
    placeRect(node) {
        for (let i = 0; i < this.freeRectangles.length; i++) {
            if (this.splitFreeNode(this.freeRectangles[i], node)) {
                this.freeRectangles.splice(i, 1);
                i--;
            }
        }
        this.pruneFreeList();
        this.usedRectangles.push(node);
    }
    scoreRect(width, height, method, score1, score2) {
        const newNode = new Rect();
        score1.value = Infinity;
        score2.value = Infinity;
        switch (method) {
            case Heuristic.BestShortSideFit:
                return this.findPositionForNewNodeBestShortSideFit(width, height, score1, score2);
            case Heuristic.BottomLeftRule:
                return this.findPositionForNewNodeBottomLeft(width, height, score1, score2);
            case Heuristic.ContactPointRule:
                const result = this.findPositionForNewNodeContactPoint(width, height, score1);
                score1.value = -score1.value; // Reverse since we are minimizing, but for contact point score bigger is better.
                return result;
            case Heuristic.BestLongSideFit:
                return this.findPositionForNewNodeBestLongSideFit(width, height, score2, score1);
            case Heuristic.BestAreaFit:
                return this.findPositionForNewNodeBestAreaFit(width, height, score1, score2);
            case Heuristic.LeftoverArea:
                return this.findPositionForNewNodeLeftoverArea(width, height, score1, score2);
        }
        // Cannot fit the current Rectangle.
        if (newNode.height === 0) {
            score1.value = Infinity;
            score2.value = Infinity;
        }
        return newNode;
    }
    findPositionForNewNodeBottomLeft(width, height, bestY, bestX) {
        const freeRectangles = this.freeRectangles;
        const bestNode = new Rect();
        bestY.value = Infinity;
        let rect;
        let topSideY;
        for (let i = 0; i < freeRectangles.length; i++) {
            rect = freeRectangles[i];
            // Try to place the Rectangle in upright (non-flipped) orientation.
            if (rect.width >= width && rect.height >= height) {
                topSideY = rect.y + height;
                if (topSideY < bestY.value || (topSideY === bestY.value && rect.x < bestX.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = width;
                    bestNode.height = height;
                    bestY.value = topSideY;
                    bestX.value = rect.x;
                }
            }
            if (this.allowRotate && rect.width >= height && rect.height >= width) {
                topSideY = rect.y + width;
                if (topSideY < bestY.value || (topSideY === bestY.value && rect.x < bestX.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = height;
                    bestNode.height = width;
                    bestY.value = topSideY;
                    bestX.value = rect.x;
                }
            }
        }
        return bestNode;
    }
    findPositionForNewNodeBestShortSideFit(width, height, bestShortSideFit, bestLongSideFit) {
        const freeRectangles = this.freeRectangles;
        const bestNode = new Rect();
        bestShortSideFit.value = Infinity;
        let rect;
        let leftoverHoriz;
        let leftoverVert;
        let shortSideFit;
        let longSideFit;
        for (let i = 0; i < freeRectangles.length; i++) {
            rect = freeRectangles[i];
            // Try to place the Rectangle in upright (non-flipped) orientation.
            if (rect.width >= width && rect.height >= height) {
                leftoverHoriz = Math.abs(rect.width - width);
                leftoverVert = Math.abs(rect.height - height);
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                longSideFit = Math.max(leftoverHoriz, leftoverVert);
                if (shortSideFit < bestShortSideFit.value || (shortSideFit === bestShortSideFit.value && longSideFit < bestLongSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = width;
                    bestNode.height = height;
                    bestShortSideFit.value = shortSideFit;
                    bestLongSideFit.value = longSideFit;
                }
            }
            let flippedLeftoverHoriz;
            let flippedLeftoverVert;
            let flippedShortSideFit;
            let flippedLongSideFit;
            if (this.allowRotate && rect.width >= height && rect.height >= width) {
                flippedLeftoverHoriz = Math.abs(rect.width - height);
                flippedLeftoverVert = Math.abs(rect.height - width);
                flippedShortSideFit = Math.min(flippedLeftoverHoriz, flippedLeftoverVert);
                flippedLongSideFit = Math.max(flippedLeftoverHoriz, flippedLeftoverVert);
                if (flippedShortSideFit < bestShortSideFit.value || (flippedShortSideFit === bestShortSideFit.value && flippedLongSideFit < bestLongSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = height;
                    bestNode.height = width;
                    bestShortSideFit.value = flippedShortSideFit;
                    bestLongSideFit.value = flippedLongSideFit;
                }
            }
        }
        return bestNode;
    }
    findPositionForNewNodeBestLongSideFit(width, height, bestShortSideFit, bestLongSideFit) {
        const freeRectangles = this.freeRectangles;
        const bestNode = new Rect();
        bestLongSideFit.value = Infinity;
        let rect;
        let leftoverHoriz;
        let leftoverVert;
        let shortSideFit;
        let longSideFit;
        for (let i = 0; i < freeRectangles.length; i++) {
            rect = freeRectangles[i];
            // Try to place the Rectangle in upright (non-flipped) orientation.
            if (rect.width >= width && rect.height >= height) {
                leftoverHoriz = Math.abs(rect.width - width);
                leftoverVert = Math.abs(rect.height - height);
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                longSideFit = Math.max(leftoverHoriz, leftoverVert);
                if (longSideFit < bestLongSideFit.value || (longSideFit === bestLongSideFit.value && shortSideFit < bestShortSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = width;
                    bestNode.height = height;
                    bestShortSideFit.value = shortSideFit;
                    bestLongSideFit.value = longSideFit;
                }
            }
            if (this.allowRotate && rect.width >= height && rect.height >= width) {
                leftoverHoriz = Math.abs(rect.width - height);
                leftoverVert = Math.abs(rect.height - width);
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                longSideFit = Math.max(leftoverHoriz, leftoverVert);
                if (longSideFit < bestLongSideFit.value || (longSideFit === bestLongSideFit.value && shortSideFit < bestShortSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = height;
                    bestNode.height = width;
                    bestShortSideFit.value = shortSideFit;
                    bestLongSideFit.value = longSideFit;
                }
            }
        }
        return bestNode;
    }
    findPositionForNewNodeBestAreaFit(width, height, bestAreaFit, bestShortSideFit) {
        const freeRectangles = this.freeRectangles;
        const bestNode = new Rect();
        const requestArea = width * height;
        bestAreaFit.value = Infinity;
        let leftoverHoriz;
        let leftoverVert;
        let shortSideFit;
        for (let i = 0; i < freeRectangles.length; i++) {
            const rect = freeRectangles[i];
            const areaFit = rect.width * rect.height - requestArea;
            // Try to place the Rectangle in upright (non-flipped) orientation.
            if (rect.width >= width && rect.height >= height) {
                leftoverHoriz = rect.width - width;
                leftoverVert = rect.height - height;
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                if (areaFit < bestAreaFit.value || (areaFit === bestAreaFit.value && shortSideFit < bestShortSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = width;
                    bestNode.height = height;
                    bestShortSideFit.value = shortSideFit;
                    bestAreaFit.value = areaFit;
                }
            }
            if (this.allowRotate && rect.width >= height && rect.height >= width) {
                leftoverHoriz = rect.width - height;
                leftoverVert = rect.height - width;
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                if (areaFit < bestAreaFit.value || (areaFit === bestAreaFit.value && shortSideFit < bestShortSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = height;
                    bestNode.height = width;
                    bestShortSideFit.value = shortSideFit;
                    bestAreaFit.value = areaFit;
                }
            }
        }
        return bestNode;
    }
    findPositionForNewNodeLeftoverArea(width, height, bestAreaFit, bestShortSideFit) {
        const freeRectangles = this.freeRectangles;
        const bestNode = new Rect();
        bestAreaFit.value = 0;
        bestShortSideFit.value = 0;
        let rect;
        let leftoverHoriz;
        let leftoverVert;
        let shortSideFit;
        let areaFit;
        for (let i = 0; i < freeRectangles.length; i++) {
            rect = freeRectangles[i];
            areaFit = rect.width * rect.height - width * height;
            // Try to place the Rectangle in upright (non-flipped) orientation.
            if (rect.width >= width && rect.height >= height) {
                leftoverHoriz = Math.abs(rect.width - width);
                leftoverVert = Math.abs(rect.height - height);
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                if (areaFit > bestAreaFit.value || (areaFit === bestAreaFit.value && shortSideFit > bestShortSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = width;
                    bestNode.height = height;
                    bestShortSideFit.value = shortSideFit;
                    bestAreaFit.value = areaFit;
                }
            }
            if (this.allowRotate && rect.width >= height && rect.height >= width) {
                leftoverHoriz = Math.abs(rect.width - height);
                leftoverVert = Math.abs(rect.height - width);
                shortSideFit = Math.min(leftoverHoriz, leftoverVert);
                if (areaFit > bestAreaFit.value || (areaFit === bestAreaFit.value && shortSideFit > bestShortSideFit.value)) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = height;
                    bestNode.height = width;
                    bestShortSideFit.value = shortSideFit;
                    bestAreaFit.value = areaFit;
                }
            }
        }
        bestAreaFit.value = this.binWidth * this.binHeight - bestAreaFit.value;
        bestShortSideFit.value = Math.min(this.binWidth, this.binHeight) - bestShortSideFit.value;
        return bestNode;
    }
    commonIntervalLength(i1start, i1end, i2start, i2end) {
        if (i1end < i2start || i2end < i1start) {
            return 0;
        }
        return Math.min(i1end, i2end) - Math.max(i1start, i2start);
    }
    contactPointScoreNode(x, y, width, height) {
        const usedRectangles = this.usedRectangles;
        let score = 0;
        if (x === 0 || x + width === this.binWidth) {
            score += height;
        }
        if (y === 0 || y + height === this.binHeight) {
            score += width;
        }
        let rect;
        for (let i = 0; i < usedRectangles.length; i++) {
            rect = usedRectangles[i];
            if (rect.x === x + width || rect.x + rect.width === x) {
                score += this.commonIntervalLength(rect.y, rect.y + rect.height, y, y + height);
            }
            if (rect.y === y + height || rect.y + rect.height === y) {
                score += this.commonIntervalLength(rect.x, rect.x + rect.width, x, x + width);
            }
        }
        return score;
    }
    findPositionForNewNodeContactPoint(width, height, bestContactScore) {
        const freeRectangles = this.freeRectangles;
        const bestNode = new Rect();
        bestContactScore.value = -1;
        let rect;
        let score;
        for (let i = 0; i < freeRectangles.length; i++) {
            rect = freeRectangles[i];
            // Try to place the Rectangle in upright (non-flipped) orientation.
            if (rect.width >= width && rect.height >= height) {
                score = this.contactPointScoreNode(rect.x, rect.y, width, height);
                if (score > bestContactScore.value) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = width;
                    bestNode.height = height;
                    bestContactScore.value = score;
                }
            }
            if (this.allowRotate && rect.width >= height && rect.height >= width) {
                score = this.contactPointScoreNode(rect.x, rect.y, height, width);
                if (score > bestContactScore.value) {
                    bestNode.x = rect.x;
                    bestNode.y = rect.y;
                    bestNode.width = height;
                    bestNode.height = width;
                    bestContactScore.value = score;
                }
            }
        }
        return bestNode;
    }
    splitFreeNode(freeNode, usedNode) {
        const freeRectangles = this.freeRectangles;
        // Test with SAT if the Rectangles even intersect.
        if (usedNode.x >= freeNode.x + freeNode.width || usedNode.x + usedNode.width <= freeNode.x ||
            usedNode.y >= freeNode.y + freeNode.height || usedNode.y + usedNode.height <= freeNode.y) {
            // 没有相交的部分
            return false;
        }
        let newNode;
        if (usedNode.y > freeNode.y && usedNode.y < freeNode.y + freeNode.height) {
            // usedNode 顶部包含在 freeNode 中间，那就 usedNode 上边拆出 newNode。
            newNode = freeNode.clone();
            newNode.height = usedNode.y - freeNode.y;
            freeRectangles.push(newNode);
        }
        // New node at the bottom side of the used node.
        if (usedNode.y + usedNode.height < freeNode.y + freeNode.height) {
            newNode = freeNode.clone();
            newNode.y = usedNode.y + usedNode.height;
            newNode.height = freeNode.y + freeNode.height - newNode.y;
            freeRectangles.push(newNode);
        }
        // New node at the left side of the used node.
        if (usedNode.x > freeNode.x && usedNode.x < freeNode.x + freeNode.width) {
            newNode = freeNode.clone();
            newNode.width = usedNode.x - freeNode.x;
            freeRectangles.push(newNode);
        }
        // New node at the right side of the used node.
        if (usedNode.x + usedNode.width < freeNode.x + freeNode.width) {
            newNode = freeNode.clone();
            newNode.x = usedNode.x + usedNode.width;
            newNode.width = freeNode.x + freeNode.width - newNode.x;
            freeRectangles.push(newNode);
        }
        return true;
    }
    pruneFreeList() {
        const freeRectangles = this.freeRectangles;
        for (let i = 0; i < freeRectangles.length; i++) {
            for (let j = i + 1; j < freeRectangles.length; j++) {
                if (Rect.isContainedIn(freeRectangles[i], freeRectangles[j])) {
                    freeRectangles.splice(i, 1);
                    i--;
                    break;
                }
                if (Rect.isContainedIn(freeRectangles[j], freeRectangles[i])) {
                    freeRectangles.splice(j, 1);
                    j--;
                }
            }
        }
    }
}
exports.MaxRectsBinPack = MaxRectsBinPack;
exports.heuristics = {
    BestShortSideFit: Heuristic.BestShortSideFit,
    BestLongSideFit: Heuristic.BestLongSideFit,
    BestAreaFit: Heuristic.BestAreaFit,
    BottomLeftRule: Heuristic.BottomLeftRule,
    ContactPointRule: Heuristic.ContactPointRule,
    LeftoverArea: Heuristic.LeftoverArea,
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibWF4cmVjdHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3dvcmtlci9idWlsZGVyL2Fzc2V0LWhhbmRsZXIvdGV4dHVyZS1wYWNrZXIvYWxnb3JpdGhtL21heHJlY3RzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7QUFBQSxNQUFNO0FBQ04sZ0ZBQWdGO0FBQ2hGLDBFQUEwRTs7O0FBcUIxRSxJQUFZLFNBT1g7QUFQRCxXQUFZLFNBQVM7SUFDakIsaUVBQW9CLENBQUE7SUFDcEIsK0RBQW1CLENBQUE7SUFDbkIsdURBQWUsQ0FBQTtJQUNmLDZEQUFrQixDQUFBO0lBQ2xCLGlFQUFvQixDQUFBO0lBQ3BCLHlEQUFnQixDQUFBO0FBQ3BCLENBQUMsRUFQVyxTQUFTLHlCQUFULFNBQVMsUUFPcEI7QUFFRCxNQUFhLElBQUk7SUFDTixDQUFDLENBQVM7SUFDVixDQUFDLENBQVM7SUFDVixLQUFLLENBQVM7SUFDZCxNQUFNLENBQVM7SUFDZixPQUFPLENBQVc7SUFFekIsWUFBWSxJQUFZLENBQUMsRUFBRSxJQUFZLENBQUMsRUFBRSxRQUFnQixDQUFDLEVBQUUsU0FBaUIsQ0FBQztRQUMzRSxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQztRQUNYLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBQ1gsSUFBSSxDQUFDLEtBQUssR0FBRyxLQUFLLENBQUM7UUFDbkIsSUFBSSxDQUFDLE1BQU0sR0FBRyxNQUFNLENBQUM7SUFDekIsQ0FBQztJQUVNLEtBQUs7UUFDUixPQUFPLElBQUksSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUMsRUFBRSxJQUFJLENBQUMsS0FBSyxFQUFFLElBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQztJQUM3RCxDQUFDO0lBRU0sTUFBTSxDQUFDLGFBQWEsQ0FBQyxDQUFRLEVBQUUsQ0FBUTtRQUMxQyxPQUFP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QyxDQUFDLEVBQUUsY0FBYyxDQUFDLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztvQkFDM0QsY0FBYyxDQUFDLE1BQU0sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUM7b0JBQzVCLENBQUMsRUFBRSxDQUFDO2dCQUNSLENBQUM7WUFDTCxDQUFDO1FBQ0wsQ0FBQztJQUNMLENBQUM7Q0FDSjtBQTNkRCwwQ0EyZEM7QUFFWSxRQUFBLFVBQVUsR0FBRztJQUN0QixnQkFBZ0IsRUFBRSxTQUFTLENBQUMsZ0JBQWdCO0lBQzVDLGVBQWUsRUFBRSxTQUFTLENBQUMsZUFBZTtJQUMxQyxXQUFXLEVBQUUsU0FBUyxDQUFDLFdBQVc7SUFDbEMsY0FBYyxFQUFFLFNBQVMsQ0FBQyxjQUFjO0lBQ3hDLGdCQUFnQixFQUFFLFNBQVMsQ0FBQyxnQkFBZ0I7SUFDNUMsWUFBWSxFQUFFLFNBQVMsQ0FBQyxZQUFZO0NBQ3ZDLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIvLyBSZTpcbi8vIGh0dHBzOi8vZ2l0aHViLmNvbS95aS9ub2RlLW1heC1yZWN0cy1iaW4tcGFjay9ibG9iL21hc3Rlci9zcmMvbWF4cmVjdHMuY29mZmVlXG4vLyBodHRwczovL2dpdGh1Yi5jb20vanVqL1JlY3RhbmdsZUJpblBhY2svYmxvYi9tYXN0ZXIvTWF4UmVjdHNCaW5QYWNrLmNwcFxuXG5leHBvcnQgaW50ZXJmYWNlIElSZWN0IHtcbiAgICB4OiBudW1iZXI7XG4gICAgeTogbnVtYmVyO1xuICAgIHdpZHRoOiBudW1iZXI7XG4gICAgaGVpZ2h0OiBudW1iZXI7XG4gICAgcm90YXRlZD86IGJvb2xlYW47XG4gICAgY2xvbmUoKTogSVJlY3Q7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgSU1heFJlY3RzQmluUGFjayB7XG4gICAgYmluV2lkdGg6IG51bWJlcjtcbiAgICBiaW5IZWlnaHQ6IG51bWJlcjtcbiAgICBhbGxvd1JvdGF0ZTogYm9vbGVhbjtcbiAgICB1c2VkUmVjdGFuZ2xlczogSVJlY3RbXTtcbiAgICBmcmVlUmVjdGFuZ2xlczogSVJlY3RbXTtcbiAgICBpbml0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBhbGxvd1JvdGF0ZTogYm9vbGVhbik6IHZvaWQ7XG4gICAgaW5zZXJ0UmVjdHMocmVjdGFuZ2xlczogSVJlY3RbXSwgbWV0aG9kOiBudW1iZXIpOiBJUmVjdFtdO1xufVxuXG5leHBvcnQgZW51bSBIZXVyaXN0aWMge1xuICAgIEJlc3RTaG9ydFNpZGVGaXQgPSAwLCAvLy88IC1CU1NGOiBQb3NpdGlvbnMgdGhlIFJlY3RhbmdsZSBhZ2FpbnN0IHRoZSBzaG9ydCBzaWRlIG9mIGEgZnJlZSBSZWN0YW5nbGUgaW50byB3aGljaCBpdCBmaXRzIHRoZSBiZXN0LlxuICAgIEJlc3RMb25nU2lkZUZpdCA9IDEsIC8vLzwgLUJMU0Y6IFBvc2l0aW9ucyB0aGUgUmVjdGFuZ2xlIGFnYWluc3QgdGhlIGxvbmcgc2lkZSBvZiBhIGZyZWUgUmVjdGFuZ2xlIGludG8gd2hpY2ggaXQgZml0cyB0aGUgYmVzdC5cbiAgICBCZXN0QXJlYUZpdCA9IDIsIC8vLzwgLUJBRjogUG9zaXRpb25zIHRoZSBSZWN0YW5nbGUgaW50byB0aGUgc21hbGxlc3QgZnJlZSBSZWN0YW5nbGUgaW50byB3aGljaCBpdCBmaXRzLlxuICAgIEJvdHRvbUxlZnRSdWxlID0gMywgLy8vPCAtQkw6IERvZXMgdGhlIFRldHJpcyBwbGFjZW1lbnQuXG4gICAgQ29udGFjdFBvaW50UnVsZSA9IDQsIC8vLzwgLUNQOiBDaG9vc2VzdCB0aGUgcGxhY2VtZW50IHdoZXJlIHRoZSBSZWN0YW5nbGUgdG91Y2hlcyBvdGhlciBSZWN0YW5nbGVzIGFzIG11Y2ggYXMgcG9zc2libGUuXG4gICAgTGVmdG92ZXJBcmVhID0gNVxufVxuXG5leHBvcnQgY2xhc3MgUmVjdCBpbXBsZW1lbnRzIElSZWN0IHtcbiAgICBwdWJsaWMgeDogbnVtYmVyO1xuICAgIHB1YmxpYyB5OiBudW1iZXI7XG4gICAgcHVibGljIHdpZHRoOiBudW1iZXI7XG4gICAgcHVibGljIGhlaWdodDogbnVtYmVyO1xuICAgIHB1YmxpYyByb3RhdGVkPzogYm9vbGVhbjtcblxuICAgIGNvbnN0cnVjdG9yKHg6IG51bWJlciA9IDAsIHk6IG51bWJlciA9IDAsIHdpZHRoOiBudW1iZXIgPSAwLCBoZWlnaHQ6IG51bWJlciA9IDApIHtcbiAgICAgICAgdGhpcy54ID0geDtcbiAgICAgICAgdGhpcy55ID0geTtcbiAgICAgICAgdGhpcy53aWR0aCA9IHdpZHRoO1xuICAgICAgICB0aGlzLmhlaWdodCA9IGhlaWdodDtcbiAgICB9XG5cbiAgICBwdWJsaWMgY2xvbmUoKTogSVJlY3Qge1xuICAgICAgICByZXR1cm4gbmV3IFJlY3QodGhpcy54LCB0aGlzLnksIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG5cbiAgICBwdWJsaWMgc3RhdGljIGlzQ29udGFpbmVkSW4oYTogSVJlY3QsIGI6IElSZWN0KTogYm9vbGVhbiB7XG4gICAgICAgIHJldHVybiBhLnggPj0gYi54ICYmIGEueSA+PSBiLnkgJiZcbiAgICAgICAgICAgIGEueCArIGEud2lkdGggPD0gYi54ICsgYi53aWR0aCAmJlxuICAgICAgICAgICAgYS55ICsgYS5oZWlnaHQgPD0gYi55ICsgYi5oZWlnaHQ7XG4gICAgfVxufVxuXG5leHBvcnQgY2xhc3MgTWF4UmVjdHNCaW5QYWNrIGltcGxlbWVudHMgSU1heFJlY3RzQmluUGFjayB7XG4gICAgcHVibGljIGJpbldpZHRoOiBudW1iZXIgPSAwO1xuICAgIHB1YmxpYyBiaW5IZWlnaHQ6IG51bWJlciA9IDA7XG4gICAgcHVibGljIGFsbG93Um90YXRlOiBib29sZWFuID0gZmFsc2U7XG4gICAgcHVibGljIHVzZWRSZWN0YW5nbGVzOiBJUmVjdFtdID0gW107XG4gICAgcHVibGljIGZyZWVSZWN0YW5nbGVzOiBJUmVjdFtdID0gW107XG5cbiAgICBjb25zdHJ1Y3Rvcih3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlciwgYWxsb3dSb3RhdGU6IGJvb2xlYW4gPSBmYWxzZSkge1xuICAgICAgICB0aGlzLmluaXQod2lkdGgsIGhlaWdodCwgYWxsb3dSb3RhdGUpO1xuICAgIH1cblxuICAgIHB1YmxpYyBpbml0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBhbGxvd1JvdGF0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgICAgICB0aGlzLmJpbldpZHRoID0gd2lkdGg7XG4gICAgICAgIHRoaXMuYmluSGVpZ2h0ID0gaGVpZ2h0O1xuICAgICAgICB0aGlzLmFsbG93Um90YXRlID0gYWxsb3dSb3RhdGUgfHwgZmFsc2U7XG5cbiAgICAgICAgdGhpcy51c2VkUmVjdGFuZ2xlcy5sZW5ndGggPSAwO1xuICAgICAgICB0aGlzLmZyZWVSZWN0YW5nbGVzLmxlbmd0aCA9IDA7XG4gICAgICAgIHRoaXMuZnJlZVJlY3RhbmdsZXMucHVzaChuZXcgUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KSk7XG4gICAgfVxuXG4gICAgcHVibGljIGluc2VydFJlY3RzKHJlY3RhbmdsZXM6IElSZWN0W10sIG1ldGhvZDogbnVtYmVyKTogSVJlY3RbXSB7XG4gICAgICAgIGNvbnN0IHJlczogSVJlY3RbXSA9IFtdO1xuICAgICAgICB3aGlsZSAocmVjdGFuZ2xlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBsZXQgYmVzdFNjb3JlMSA9IEluZmluaXR5O1xuICAgICAgICAgICAgbGV0IGJlc3RTY29yZTIgPSBJbmZpbml0eTtcbiAgICAgICAgICAgIGxldCBiZXN0UmVjdGFuZ2xlSW5kZXggPSAtMTtcbiAgICAgICAgICAgIGxldCBiZXN0Tm9kZSA9IG5ldyBSZWN0KCk7XG5cbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmVjdGFuZ2xlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHNjb3JlMSA9IHsgdmFsdWU6IDAgfTtcbiAgICAgICAgICAgICAgICBjb25zdCBzY29yZTIgPSB7IHZhbHVlOiAwIH07XG4gICAgICAgICAgICAgICAgY29uc3QgbmV3Tm9kZSA9IHRoaXMuc2NvcmVSZWN0KHJlY3RhbmdsZXNbaV0ud2lkdGgsIHJlY3RhbmdsZXNbaV0uaGVpZ2h0LCBtZXRob2QsIHNjb3JlMSwgc2NvcmUyKTtcblxuICAgICAgICAgICAgICAgIGlmIChzY29yZTEudmFsdWUgPCBiZXN0U2NvcmUxIHx8IChzY29yZTEudmFsdWUgPT09IGJlc3RTY29yZTEgJiYgc2NvcmUyLnZhbHVlIDwgYmVzdFNjb3JlMikpIHtcbiAgICAgICAgICAgICAgICAgICAgYmVzdFNjb3JlMSA9IHNjb3JlMS52YWx1ZTtcbiAgICAgICAgICAgICAgICAgICAgYmVzdFNjb3JlMiA9IHNjb3JlMi52YWx1ZTtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUgPSBuZXdOb2RlO1xuICAgICAgICAgICAgICAgICAgICBiZXN0UmVjdGFuZ2xlSW5kZXggPSBpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKGJlc3RSZWN0YW5nbGVJbmRleCA9PT0gLTEpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICB0aGlzLnBsYWNlUmVjdChiZXN0Tm9kZSk7XG4gICAgICAgICAgICBjb25zdCByZWN0ID0gcmVjdGFuZ2xlcy5zcGxpY2UoYmVzdFJlY3RhbmdsZUluZGV4LCAxKVswXTtcbiAgICAgICAgICAgIHJlY3QueCA9IGJlc3ROb2RlLng7XG4gICAgICAgICAgICByZWN0LnkgPSBiZXN0Tm9kZS55O1xuXG4gICAgICAgICAgICBpZiAocmVjdC53aWR0aCAhPT0gcmVjdC5oZWlnaHQgJiYgcmVjdC53aWR0aCA9PT0gYmVzdE5vZGUuaGVpZ2h0ICYmIHJlY3QuaGVpZ2h0ID09PSBiZXN0Tm9kZS53aWR0aCkge1xuICAgICAgICAgICAgICAgIHJlY3Qucm90YXRlZCA9ICFyZWN0LnJvdGF0ZWQ7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHJlcy5wdXNoKHJlY3QpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiByZXM7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBwbGFjZVJlY3Qobm9kZTogSVJlY3QpOiB2b2lkIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmZyZWVSZWN0YW5nbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBpZiAodGhpcy5zcGxpdEZyZWVOb2RlKHRoaXMuZnJlZVJlY3RhbmdsZXNbaV0sIG5vZGUpKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5mcmVlUmVjdGFuZ2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICAgICAgaS0tO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5wcnVuZUZyZWVMaXN0KCk7XG4gICAgICAgIHRoaXMudXNlZFJlY3RhbmdsZXMucHVzaChub2RlKTtcbiAgICB9XG5cbiAgICBwcml2YXRlIHNjb3JlUmVjdCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlciwgbWV0aG9kOiBudW1iZXIsIHNjb3JlMTogeyB2YWx1ZTogbnVtYmVyIH0sIHNjb3JlMjogeyB2YWx1ZTogbnVtYmVyIH0pOiBJUmVjdCB7XG4gICAgICAgIGNvbnN0IG5ld05vZGUgPSBuZXcgUmVjdCgpO1xuICAgICAgICBzY29yZTEudmFsdWUgPSBJbmZpbml0eTtcbiAgICAgICAgc2NvcmUyLnZhbHVlID0gSW5maW5pdHk7XG5cbiAgICAgICAgc3dpdGNoIChtZXRob2QpIHtcbiAgICAgICAgICAgIGNhc2UgSGV1cmlzdGljLkJlc3RTaG9ydFNpZGVGaXQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuZmluZFBvc2l0aW9uRm9yTmV3Tm9kZUJlc3RTaG9ydFNpZGVGaXQod2lkdGgsIGhlaWdodCwgc2NvcmUxLCBzY29yZTIpO1xuICAgICAgICAgICAgY2FzZSBIZXVyaXN0aWMuQm90dG9tTGVmdFJ1bGU6XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuZmluZFBvc2l0aW9uRm9yTmV3Tm9kZUJvdHRvbUxlZnQod2lkdGgsIGhlaWdodCwgc2NvcmUxLCBzY29yZTIpO1xuICAgICAgICAgICAgY2FzZSBIZXVyaXN0aWMuQ29udGFjdFBvaW50UnVsZTpcbiAgICAgICAgICAgICAgICBjb25zdCByZXN1bHQgPSB0aGlzLmZpbmRQb3NpdGlvbkZvck5ld05vZGVDb250YWN0UG9pbnQod2lkdGgsIGhlaWdodCwgc2NvcmUxKTtcbiAgICAgICAgICAgICAgICBzY29yZTEudmFsdWUgPSAtc2NvcmUxLnZhbHVlOyAvLyBSZXZlcnNlIHNpbmNlIHdlIGFyZSBtaW5pbWl6aW5nLCBidXQgZm9yIGNvbnRhY3QgcG9pbnQgc2NvcmUgYmlnZ2VyIGlzIGJldHRlci5cbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgICAgICAgICAgY2FzZSBIZXVyaXN0aWMuQmVzdExvbmdTaWRlRml0OlxuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLmZpbmRQb3NpdGlvbkZvck5ld05vZGVCZXN0TG9uZ1NpZGVGaXQod2lkdGgsIGhlaWdodCwgc2NvcmUyLCBzY29yZTEpO1xuICAgICAgICAgICAgY2FzZSBIZXVyaXN0aWMuQmVzdEFyZWFGaXQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuZmluZFBvc2l0aW9uRm9yTmV3Tm9kZUJlc3RBcmVhRml0KHdpZHRoLCBoZWlnaHQsIHNjb3JlMSwgc2NvcmUyKTtcbiAgICAgICAgICAgIGNhc2UgSGV1cmlzdGljLkxlZnRvdmVyQXJlYTpcbiAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5maW5kUG9zaXRpb25Gb3JOZXdOb2RlTGVmdG92ZXJBcmVhKHdpZHRoLCBoZWlnaHQsIHNjb3JlMSwgc2NvcmUyKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENhbm5vdCBmaXQgdGhlIGN1cnJlbnQgUmVjdGFuZ2xlLlxuICAgICAgICBpZiAobmV3Tm9kZS5oZWlnaHQgPT09IDApIHtcbiAgICAgICAgICAgIHNjb3JlMS52YWx1ZSA9IEluZmluaXR5O1xuICAgICAgICAgICAgc2NvcmUyLnZhbHVlID0gSW5maW5pdHk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gbmV3Tm9kZTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGZpbmRQb3NpdGlvbkZvck5ld05vZGVCb3R0b21MZWZ0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBiZXN0WTogeyB2YWx1ZTogbnVtYmVyIH0sIGJlc3RYOiB7IHZhbHVlOiBudW1iZXIgfSk6IElSZWN0IHtcbiAgICAgICAgY29uc3QgZnJlZVJlY3RhbmdsZXMgPSB0aGlzLmZyZWVSZWN0YW5nbGVzO1xuICAgICAgICBjb25zdCBiZXN0Tm9kZSA9IG5ldyBSZWN0KCk7XG5cbiAgICAgICAgYmVzdFkudmFsdWUgPSBJbmZpbml0eTtcbiAgICAgICAgbGV0IHJlY3Q6IElSZWN0O1xuICAgICAgICBsZXQgdG9wU2lkZVk6IG51bWJlcjtcblxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZyZWVSZWN0YW5nbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICByZWN0ID0gZnJlZVJlY3RhbmdsZXNbaV07XG4gICAgICAgICAgICAvLyBUcnkgdG8gcGxhY2UgdGhlIFJlY3RhbmdsZSBpbiB1cHJpZ2h0IChub24tZmxpcHBlZCkgb3JpZW50YXRpb24uXG4gICAgICAgICAgICBpZiAocmVjdC53aWR0aCA+PSB3aWR0aCAmJiByZWN0LmhlaWdodCA+PSBoZWlnaHQpIHtcbiAgICAgICAgICAgICAgICB0b3BTaWRlWSA9IHJlY3QueSArIGhlaWdodDtcbiAgICAgICAgICAgICAgICBpZiAodG9wU2lkZVkgPCBiZXN0WS52YWx1ZSB8fCAodG9wU2lkZVkgPT09IGJlc3RZLnZhbHVlICYmIHJlY3QueCA8IGJlc3RYLnZhbHVlKSkge1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS54ID0gcmVjdC54O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS55ID0gcmVjdC55O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS53aWR0aCA9IHdpZHRoO1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS5oZWlnaHQgPSBoZWlnaHQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RZLnZhbHVlID0gdG9wU2lkZVk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RYLnZhbHVlID0gcmVjdC54O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh0aGlzLmFsbG93Um90YXRlICYmIHJlY3Qud2lkdGggPj0gaGVpZ2h0ICYmIHJlY3QuaGVpZ2h0ID49IHdpZHRoKSB7XG4gICAgICAgICAgICAgICAgdG9wU2lkZVkgPSByZWN0LnkgKyB3aWR0aDtcbiAgICAgICAgICAgICAgICBpZiAodG9wU2lkZVkgPCBiZXN0WS52YWx1ZSB8fCAodG9wU2lkZVkgPT09IGJlc3RZLnZhbHVlICYmIHJlY3QueCA8IGJlc3RYLnZhbHVlKSkge1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS54ID0gcmVjdC54O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS55ID0gcmVjdC55O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS53aWR0aCA9IGhlaWdodDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUuaGVpZ2h0ID0gd2lkdGg7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RZLnZhbHVlID0gdG9wU2lkZVk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RYLnZhbHVlID0gcmVjdC54O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gYmVzdE5vZGU7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBmaW5kUG9zaXRpb25Gb3JOZXdOb2RlQmVzdFNob3J0U2lkZUZpdCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlciwgYmVzdFNob3J0U2lkZUZpdDogeyB2YWx1ZTogbnVtYmVyIH0sIGJlc3RMb25nU2lkZUZpdDogeyB2YWx1ZTogbnVtYmVyIH0pOiBJUmVjdCB7XG4gICAgICAgIGNvbnN0IGZyZWVSZWN0YW5nbGVzID0gdGhpcy5mcmVlUmVjdGFuZ2xlcztcbiAgICAgICAgY29uc3QgYmVzdE5vZGUgPSBuZXcgUmVjdCgpO1xuXG4gICAgICAgIGJlc3RTaG9ydFNpZGVGaXQudmFsdWUgPSBJbmZpbml0eTtcblxuICAgICAgICBsZXQgcmVjdDogSVJlY3Q7XG4gICAgICAgIGxldCBsZWZ0b3Zlckhvcml6OiBudW1iZXI7XG4gICAgICAgIGxldCBsZWZ0b3ZlclZlcnQ6IG51bWJlcjtcbiAgICAgICAgbGV0IHNob3J0U2lkZUZpdDogbnVtYmVyO1xuICAgICAgICBsZXQgbG9uZ1NpZGVGaXQ6IG51bWJlcjtcblxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZyZWVSZWN0YW5nbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICByZWN0ID0gZnJlZVJlY3RhbmdsZXNbaV07XG4gICAgICAgICAgICAvLyBUcnkgdG8gcGxhY2UgdGhlIFJlY3RhbmdsZSBpbiB1cHJpZ2h0IChub24tZmxpcHBlZCkgb3JpZW50YXRpb24uXG4gICAgICAgICAgICBpZiAocmVjdC53aWR0aCA+PSB3aWR0aCAmJiByZWN0LmhlaWdodCA+PSBoZWlnaHQpIHtcbiAgICAgICAgICAgICAgICBsZWZ0b3Zlckhvcml6ID0gTWF0aC5hYnMocmVjdC53aWR0aCAtIHdpZHRoKTtcbiAgICAgICAgICAgICAgICBsZWZ0b3ZlclZlcnQgPSBNYXRoLmFicyhyZWN0LmhlaWdodCAtIGhlaWdodCk7XG4gICAgICAgICAgICAgICAgc2hvcnRTaWRlRml0ID0gTWF0aC5taW4obGVmdG92ZXJIb3JpeiwgbGVmdG92ZXJWZXJ0KTtcbiAgICAgICAgICAgICAgICBsb25nU2lkZUZpdCA9IE1hdGgubWF4KGxlZnRvdmVySG9yaXosIGxlZnRvdmVyVmVydCk7XG5cbiAgICAgICAgICAgICAgICBpZiAoc2hvcnRTaWRlRml0IDwgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSB8fCAoc2hvcnRTaWRlRml0ID09PSBiZXN0U2hvcnRTaWRlRml0LnZhbHVlICYmIGxvbmdTaWRlRml0IDwgYmVzdExvbmdTaWRlRml0LnZhbHVlKSkge1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS54ID0gcmVjdC54O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS55ID0gcmVjdC55O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS53aWR0aCA9IHdpZHRoO1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS5oZWlnaHQgPSBoZWlnaHQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RTaG9ydFNpZGVGaXQudmFsdWUgPSBzaG9ydFNpZGVGaXQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RMb25nU2lkZUZpdC52YWx1ZSA9IGxvbmdTaWRlRml0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgbGV0IGZsaXBwZWRMZWZ0b3Zlckhvcml6OiBudW1iZXI7XG4gICAgICAgICAgICBsZXQgZmxpcHBlZExlZnRvdmVyVmVydDogbnVtYmVyO1xuICAgICAgICAgICAgbGV0IGZsaXBwZWRTaG9ydFNpZGVGaXQ6IG51bWJlcjtcbiAgICAgICAgICAgIGxldCBmbGlwcGVkTG9uZ1NpZGVGaXQ6IG51bWJlcjtcblxuICAgICAgICAgICAgaWYgKHRoaXMuYWxsb3dSb3RhdGUgJiYgcmVjdC53aWR0aCA+PSBoZWlnaHQgJiYgcmVjdC5oZWlnaHQgPj0gd2lkdGgpIHtcbiAgICAgICAgICAgICAgICBmbGlwcGVkTGVmdG92ZXJIb3JpeiA9IE1hdGguYWJzKHJlY3Qud2lkdGggLSBoZWlnaHQpO1xuICAgICAgICAgICAgICAgIGZsaXBwZWRMZWZ0b3ZlclZlcnQgPSBNYXRoLmFicyhyZWN0LmhlaWdodCAtIHdpZHRoKTtcbiAgICAgICAgICAgICAgICBmbGlwcGVkU2hvcnRTaWRlRml0ID0gTWF0aC5taW4oZmxpcHBlZExlZnRvdmVySG9yaXosIGZsaXBwZWRMZWZ0b3ZlclZlcnQpO1xuICAgICAgICAgICAgICAgIGZsaXBwZWRMb25nU2lkZUZpdCA9IE1hdGgubWF4KGZsaXBwZWRMZWZ0b3Zlckhvcml6LCBmbGlwcGVkTGVmdG92ZXJWZXJ0KTtcblxuICAgICAgICAgICAgICAgIGlmIChmbGlwcGVkU2hvcnRTaWRlRml0IDwgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSB8fCAoZmxpcHBlZFNob3J0U2lkZUZpdCA9PT0gYmVzdFNob3J0U2lkZUZpdC52YWx1ZSAmJiBmbGlwcGVkTG9uZ1NpZGVGaXQgPCBiZXN0TG9uZ1NpZGVGaXQudmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnggPSByZWN0Lng7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnkgPSByZWN0Lnk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLndpZHRoID0gaGVpZ2h0O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS5oZWlnaHQgPSB3aWR0aDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSA9IGZsaXBwZWRTaG9ydFNpZGVGaXQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RMb25nU2lkZUZpdC52YWx1ZSA9IGZsaXBwZWRMb25nU2lkZUZpdDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gYmVzdE5vZGU7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBmaW5kUG9zaXRpb25Gb3JOZXdOb2RlQmVzdExvbmdTaWRlRml0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBiZXN0U2hvcnRTaWRlRml0OiB7IHZhbHVlOiBudW1iZXIgfSwgYmVzdExvbmdTaWRlRml0OiB7IHZhbHVlOiBudW1iZXIgfSk6IElSZWN0IHtcbiAgICAgICAgY29uc3QgZnJlZVJlY3RhbmdsZXMgPSB0aGlzLmZyZWVSZWN0YW5nbGVzO1xuICAgICAgICBjb25zdCBiZXN0Tm9kZSA9IG5ldyBSZWN0KCk7XG4gICAgICAgIGJlc3RMb25nU2lkZUZpdC52YWx1ZSA9IEluZmluaXR5O1xuICAgICAgICBsZXQgcmVjdDogSVJlY3Q7XG5cbiAgICAgICAgbGV0IGxlZnRvdmVySG9yaXo6IG51bWJlcjtcbiAgICAgICAgbGV0IGxlZnRvdmVyVmVydDogbnVtYmVyO1xuICAgICAgICBsZXQgc2hvcnRTaWRlRml0OiBudW1iZXI7XG4gICAgICAgIGxldCBsb25nU2lkZUZpdDogbnVtYmVyO1xuXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZnJlZVJlY3RhbmdsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIHJlY3QgPSBmcmVlUmVjdGFuZ2xlc1tpXTtcbiAgICAgICAgICAgIC8vIFRyeSB0byBwbGFjZSB0aGUgUmVjdGFuZ2xlIGluIHVwcmlnaHQgKG5vbi1mbGlwcGVkKSBvcmllbnRhdGlvbi5cbiAgICAgICAgICAgIGlmIChyZWN0LndpZHRoID49IHdpZHRoICYmIHJlY3QuaGVpZ2h0ID49IGhlaWdodCkge1xuICAgICAgICAgICAgICAgIGxlZnRvdmVySG9yaXogPSBNYXRoLmFicyhyZWN0LndpZHRoIC0gd2lkdGgpO1xuICAgICAgICAgICAgICAgIGxlZnRvdmVyVmVydCA9IE1hdGguYWJzKHJlY3QuaGVpZ2h0IC0gaGVpZ2h0KTtcbiAgICAgICAgICAgICAgICBzaG9ydFNpZGVGaXQgPSBNYXRoLm1pbihsZWZ0b3Zlckhvcml6LCBsZWZ0b3ZlclZlcnQpO1xuICAgICAgICAgICAgICAgIGxvbmdTaWRlRml0ID0gTWF0aC5tYXgobGVmdG92ZXJIb3JpeiwgbGVmdG92ZXJWZXJ0KTtcblxuICAgICAgICAgICAgICAgIGlmIChsb25nU2lkZUZpdCA8IGJlc3RMb25nU2lkZUZpdC52YWx1ZSB8fCAobG9uZ1NpZGVGaXQgPT09IGJlc3RMb25nU2lkZUZpdC52YWx1ZSAmJiBzaG9ydFNpZGVGaXQgPCBiZXN0U2hvcnRTaWRlRml0LnZhbHVlKSkge1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS54ID0gcmVjdC54O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS55ID0gcmVjdC55O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS53aWR0aCA9IHdpZHRoO1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS5oZWlnaHQgPSBoZWlnaHQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RTaG9ydFNpZGVGaXQudmFsdWUgPSBzaG9ydFNpZGVGaXQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RMb25nU2lkZUZpdC52YWx1ZSA9IGxvbmdTaWRlRml0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHRoaXMuYWxsb3dSb3RhdGUgJiYgcmVjdC53aWR0aCA+PSBoZWlnaHQgJiYgcmVjdC5oZWlnaHQgPj0gd2lkdGgpIHtcbiAgICAgICAgICAgICAgICBsZWZ0b3Zlckhvcml6ID0gTWF0aC5hYnMocmVjdC53aWR0aCAtIGhlaWdodCk7XG4gICAgICAgICAgICAgICAgbGVmdG92ZXJWZXJ0ID0gTWF0aC5hYnMocmVjdC5oZWlnaHQgLSB3aWR0aCk7XG4gICAgICAgICAgICAgICAgc2hvcnRTaWRlRml0ID0gTWF0aC5taW4obGVmdG92ZXJIb3JpeiwgbGVmdG92ZXJWZXJ0KTtcbiAgICAgICAgICAgICAgICBsb25nU2lkZUZpdCA9IE1hdGgubWF4KGxlZnRvdmVySG9yaXosIGxlZnRvdmVyVmVydCk7XG5cbiAgICAgICAgICAgICAgICBpZiAobG9uZ1NpZGVGaXQgPCBiZXN0TG9uZ1NpZGVGaXQudmFsdWUgfHwgKGxvbmdTaWRlRml0ID09PSBiZXN0TG9uZ1NpZGVGaXQudmFsdWUgJiYgc2hvcnRTaWRlRml0IDwgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUueCA9IHJlY3QueDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUueSA9IHJlY3QueTtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUud2lkdGggPSBoZWlnaHQ7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLmhlaWdodCA9IHdpZHRoO1xuICAgICAgICAgICAgICAgICAgICBiZXN0U2hvcnRTaWRlRml0LnZhbHVlID0gc2hvcnRTaWRlRml0O1xuICAgICAgICAgICAgICAgICAgICBiZXN0TG9uZ1NpZGVGaXQudmFsdWUgPSBsb25nU2lkZUZpdDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGJlc3ROb2RlO1xuICAgIH1cblxuICAgIHByaXZhdGUgZmluZFBvc2l0aW9uRm9yTmV3Tm9kZUJlc3RBcmVhRml0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBiZXN0QXJlYUZpdDogeyB2YWx1ZTogbnVtYmVyIH0sIGJlc3RTaG9ydFNpZGVGaXQ6IHsgdmFsdWU6IG51bWJlciB9KTogSVJlY3Qge1xuICAgICAgICBjb25zdCBmcmVlUmVjdGFuZ2xlcyA9IHRoaXMuZnJlZVJlY3RhbmdsZXM7XG4gICAgICAgIGNvbnN0IGJlc3ROb2RlID0gbmV3IFJlY3QoKTtcbiAgICAgICAgY29uc3QgcmVxdWVzdEFyZWEgPSB3aWR0aCAqIGhlaWdodDtcblxuICAgICAgICBiZXN0QXJlYUZpdC52YWx1ZSA9IEluZmluaXR5O1xuXG4gICAgICAgIGxldCBsZWZ0b3Zlckhvcml6OiBudW1iZXI7XG4gICAgICAgIGxldCBsZWZ0b3ZlclZlcnQ6IG51bWJlcjtcbiAgICAgICAgbGV0IHNob3J0U2lkZUZpdDogbnVtYmVyO1xuXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZnJlZVJlY3RhbmdsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IHJlY3QgPSBmcmVlUmVjdGFuZ2xlc1tpXTtcbiAgICAgICAgICAgIGNvbnN0IGFyZWFGaXQgPSByZWN0LndpZHRoICogcmVjdC5oZWlnaHQgLSByZXF1ZXN0QXJlYTtcblxuICAgICAgICAgICAgLy8gVHJ5IHRvIHBsYWNlIHRoZSBSZWN0YW5nbGUgaW4gdXByaWdodCAobm9uLWZsaXBwZWQpIG9yaWVudGF0aW9uLlxuICAgICAgICAgICAgaWYgKHJlY3Qud2lkdGggPj0gd2lkdGggJiYgcmVjdC5oZWlnaHQgPj0gaGVpZ2h0KSB7XG4gICAgICAgICAgICAgICAgbGVmdG92ZXJIb3JpeiA9IHJlY3Qud2lkdGggLSB3aWR0aDtcbiAgICAgICAgICAgICAgICBsZWZ0b3ZlclZlcnQgPSByZWN0LmhlaWdodCAtIGhlaWdodDtcbiAgICAgICAgICAgICAgICBzaG9ydFNpZGVGaXQgPSBNYXRoLm1pbihsZWZ0b3Zlckhvcml6LCBsZWZ0b3ZlclZlcnQpO1xuXG4gICAgICAgICAgICAgICAgaWYgKGFyZWFGaXQgPCBiZXN0QXJlYUZpdC52YWx1ZSB8fCAoYXJlYUZpdCA9PT0gYmVzdEFyZWFGaXQudmFsdWUgJiYgc2hvcnRTaWRlRml0IDwgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUueCA9IHJlY3QueDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUueSA9IHJlY3QueTtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUud2lkdGggPSB3aWR0aDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUuaGVpZ2h0ID0gaGVpZ2h0O1xuICAgICAgICAgICAgICAgICAgICBiZXN0U2hvcnRTaWRlRml0LnZhbHVlID0gc2hvcnRTaWRlRml0O1xuICAgICAgICAgICAgICAgICAgICBiZXN0QXJlYUZpdC52YWx1ZSA9IGFyZWFGaXQ7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodGhpcy5hbGxvd1JvdGF0ZSAmJiByZWN0LndpZHRoID49IGhlaWdodCAmJiByZWN0LmhlaWdodCA+PSB3aWR0aCkge1xuICAgICAgICAgICAgICAgIGxlZnRvdmVySG9yaXogPSByZWN0LndpZHRoIC0gaGVpZ2h0O1xuICAgICAgICAgICAgICAgIGxlZnRvdmVyVmVydCA9IHJlY3QuaGVpZ2h0IC0gd2lkdGg7XG4gICAgICAgICAgICAgICAgc2hvcnRTaWRlRml0ID0gTWF0aC5taW4obGVmdG92ZXJIb3JpeiwgbGVmdG92ZXJWZXJ0KTtcblxuICAgICAgICAgICAgICAgIGlmIChhcmVhRml0IDwgYmVzdEFyZWFGaXQudmFsdWUgfHwgKGFyZWFGaXQgPT09IGJlc3RBcmVhRml0LnZhbHVlICYmIHNob3J0U2lkZUZpdCA8IGJlc3RTaG9ydFNpZGVGaXQudmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnggPSByZWN0Lng7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnkgPSByZWN0Lnk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLndpZHRoID0gaGVpZ2h0O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS5oZWlnaHQgPSB3aWR0aDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSA9IHNob3J0U2lkZUZpdDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdEFyZWFGaXQudmFsdWUgPSBhcmVhRml0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gYmVzdE5vZGU7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBmaW5kUG9zaXRpb25Gb3JOZXdOb2RlTGVmdG92ZXJBcmVhKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBiZXN0QXJlYUZpdDogeyB2YWx1ZTogbnVtYmVyIH0sIGJlc3RTaG9ydFNpZGVGaXQ6IHsgdmFsdWU6IG51bWJlciB9KTogSVJlY3Qge1xuICAgICAgICBjb25zdCBmcmVlUmVjdGFuZ2xlcyA9IHRoaXMuZnJlZVJlY3RhbmdsZXM7XG4gICAgICAgIGNvbnN0IGJlc3ROb2RlID0gbmV3IFJlY3QoKTtcblxuICAgICAgICBiZXN0QXJlYUZpdC52YWx1ZSA9IDA7XG4gICAgICAgIGJlc3RTaG9ydFNpZGVGaXQudmFsdWUgPSAwO1xuXG4gICAgICAgIGxldCByZWN0OiBJUmVjdDtcbiAgICAgICAgbGV0IGxlZnRvdmVySG9yaXo6IG51bWJlcjtcbiAgICAgICAgbGV0IGxlZnRvdmVyVmVydDogbnVtYmVyO1xuICAgICAgICBsZXQgc2hvcnRTaWRlRml0OiBudW1iZXI7XG4gICAgICAgIGxldCBhcmVhRml0OiBudW1iZXI7XG5cbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBmcmVlUmVjdGFuZ2xlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgcmVjdCA9IGZyZWVSZWN0YW5nbGVzW2ldO1xuICAgICAgICAgICAgYXJlYUZpdCA9IHJlY3Qud2lkdGggKiByZWN0LmhlaWdodCAtIHdpZHRoICogaGVpZ2h0O1xuXG4gICAgICAgICAgICAvLyBUcnkgdG8gcGxhY2UgdGhlIFJlY3RhbmdsZSBpbiB1cHJpZ2h0IChub24tZmxpcHBlZCkgb3JpZW50YXRpb24uXG4gICAgICAgICAgICBpZiAocmVjdC53aWR0aCA+PSB3aWR0aCAmJiByZWN0LmhlaWdodCA+PSBoZWlnaHQpIHtcbiAgICAgICAgICAgICAgICBsZWZ0b3Zlckhvcml6ID0gTWF0aC5hYnMocmVjdC53aWR0aCAtIHdpZHRoKTtcbiAgICAgICAgICAgICAgICBsZWZ0b3ZlclZlcnQgPSBNYXRoLmFicyhyZWN0LmhlaWdodCAtIGhlaWdodCk7XG4gICAgICAgICAgICAgICAgc2hvcnRTaWRlRml0ID0gTWF0aC5taW4obGVmdG92ZXJIb3JpeiwgbGVmdG92ZXJWZXJ0KTtcblxuICAgICAgICAgICAgICAgIGlmIChhcmVhRml0ID4gYmVzdEFyZWFGaXQudmFsdWUgfHwgKGFyZWFGaXQgPT09IGJlc3RBcmVhRml0LnZhbHVlICYmIHNob3J0U2lkZUZpdCA+IGJlc3RTaG9ydFNpZGVGaXQudmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnggPSByZWN0Lng7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnkgPSByZWN0Lnk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLndpZHRoID0gd2lkdGg7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLmhlaWdodCA9IGhlaWdodDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSA9IHNob3J0U2lkZUZpdDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdEFyZWFGaXQudmFsdWUgPSBhcmVhRml0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHRoaXMuYWxsb3dSb3RhdGUgJiYgcmVjdC53aWR0aCA+PSBoZWlnaHQgJiYgcmVjdC5oZWlnaHQgPj0gd2lkdGgpIHtcbiAgICAgICAgICAgICAgICBsZWZ0b3Zlckhvcml6ID0gTWF0aC5hYnMocmVjdC53aWR0aCAtIGhlaWdodCk7XG4gICAgICAgICAgICAgICAgbGVmdG92ZXJWZXJ0ID0gTWF0aC5hYnMocmVjdC5oZWlnaHQgLSB3aWR0aCk7XG4gICAgICAgICAgICAgICAgc2hvcnRTaWRlRml0ID0gTWF0aC5taW4obGVmdG92ZXJIb3JpeiwgbGVmdG92ZXJWZXJ0KTtcblxuICAgICAgICAgICAgICAgIGlmIChhcmVhRml0ID4gYmVzdEFyZWFGaXQudmFsdWUgfHwgKGFyZWFGaXQgPT09IGJlc3RBcmVhRml0LnZhbHVlICYmIHNob3J0U2lkZUZpdCA+IGJlc3RTaG9ydFNpZGVGaXQudmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnggPSByZWN0Lng7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnkgPSByZWN0Lnk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLndpZHRoID0gaGVpZ2h0O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS5oZWlnaHQgPSB3aWR0aDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdFNob3J0U2lkZUZpdC52YWx1ZSA9IHNob3J0U2lkZUZpdDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdEFyZWFGaXQudmFsdWUgPSBhcmVhRml0O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGJlc3RBcmVhRml0LnZhbHVlID0gdGhpcy5iaW5XaWR0aCAqIHRoaXMuYmluSGVpZ2h0IC0gYmVzdEFyZWFGaXQudmFsdWU7XG4gICAgICAgIGJlc3RTaG9ydFNpZGVGaXQudmFsdWUgPSBNYXRoLm1pbih0aGlzLmJpbldpZHRoLCB0aGlzLmJpbkhlaWdodCkgLSBiZXN0U2hvcnRTaWRlRml0LnZhbHVlO1xuXG4gICAgICAgIHJldHVybiBiZXN0Tm9kZTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGNvbW1vbkludGVydmFsTGVuZ3RoKGkxc3RhcnQ6IG51bWJlciwgaTFlbmQ6IG51bWJlciwgaTJzdGFydDogbnVtYmVyLCBpMmVuZDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAgICAgaWYgKGkxZW5kIDwgaTJzdGFydCB8fCBpMmVuZCA8IGkxc3RhcnQpIHtcbiAgICAgICAgICAgIHJldHVybiAwO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBNYXRoLm1pbihpMWVuZCwgaTJlbmQpIC0gTWF0aC5tYXgoaTFzdGFydCwgaTJzdGFydCk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBjb250YWN0UG9pbnRTY29yZU5vZGUoeDogbnVtYmVyLCB5OiBudW1iZXIsIHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAgICAgY29uc3QgdXNlZFJlY3RhbmdsZXMgPSB0aGlzLnVzZWRSZWN0YW5nbGVzO1xuICAgICAgICBsZXQgc2NvcmUgPSAwO1xuXG4gICAgICAgIGlmICh4ID09PSAwIHx8IHggKyB3aWR0aCA9PT0gdGhpcy5iaW5XaWR0aCkge1xuICAgICAgICAgICAgc2NvcmUgKz0gaGVpZ2h0O1xuICAgICAgICB9XG4gICAgICAgIGlmICh5ID09PSAwIHx8IHkgKyBoZWlnaHQgPT09IHRoaXMuYmluSGVpZ2h0KSB7XG4gICAgICAgICAgICBzY29yZSArPSB3aWR0aDtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCByZWN0OiBJUmVjdDtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB1c2VkUmVjdGFuZ2xlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgcmVjdCA9IHVzZWRSZWN0YW5nbGVzW2ldO1xuICAgICAgICAgICAgaWYgKHJlY3QueCA9PT0geCArIHdpZHRoIHx8IHJlY3QueCArIHJlY3Qud2lkdGggPT09IHgpIHtcbiAgICAgICAgICAgICAgICBzY29yZSArPSB0aGlzLmNvbW1vbkludGVydmFsTGVuZ3RoKHJlY3QueSwgcmVjdC55ICsgcmVjdC5oZWlnaHQsIHksIHkgKyBoZWlnaHQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHJlY3QueSA9PT0geSArIGhlaWdodCB8fCByZWN0LnkgKyByZWN0LmhlaWdodCA9PT0geSkge1xuICAgICAgICAgICAgICAgIHNjb3JlICs9IHRoaXMuY29tbW9uSW50ZXJ2YWxMZW5ndGgocmVjdC54LCByZWN0LnggKyByZWN0LndpZHRoLCB4LCB4ICsgd2lkdGgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBzY29yZTtcbiAgICB9XG5cbiAgICBwcml2YXRlIGZpbmRQb3NpdGlvbkZvck5ld05vZGVDb250YWN0UG9pbnQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIsIGJlc3RDb250YWN0U2NvcmU6IHsgdmFsdWU6IG51bWJlciB9KTogSVJlY3Qge1xuICAgICAgICBjb25zdCBmcmVlUmVjdGFuZ2xlcyA9IHRoaXMuZnJlZVJlY3RhbmdsZXM7XG4gICAgICAgIGNvbnN0IGJlc3ROb2RlID0gbmV3IFJlY3QoKTtcblxuICAgICAgICBiZXN0Q29udGFjdFNjb3JlLnZhbHVlID0gLTE7XG5cbiAgICAgICAgbGV0IHJlY3Q6IElSZWN0O1xuICAgICAgICBsZXQgc2NvcmU6IG51bWJlcjtcblxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZyZWVSZWN0YW5nbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICByZWN0ID0gZnJlZVJlY3RhbmdsZXNbaV07XG4gICAgICAgICAgICAvLyBUcnkgdG8gcGxhY2UgdGhlIFJlY3RhbmdsZSBpbiB1cHJpZ2h0IChub24tZmxpcHBlZCkgb3JpZW50YXRpb24uXG4gICAgICAgICAgICBpZiAocmVjdC53aWR0aCA+PSB3aWR0aCAmJiByZWN0LmhlaWdodCA+PSBoZWlnaHQpIHtcbiAgICAgICAgICAgICAgICBzY29yZSA9IHRoaXMuY29udGFjdFBvaW50U2NvcmVOb2RlKHJlY3QueCwgcmVjdC55LCB3aWR0aCwgaGVpZ2h0KTtcbiAgICAgICAgICAgICAgICBpZiAoc2NvcmUgPiBiZXN0Q29udGFjdFNjb3JlLnZhbHVlKSB7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnggPSByZWN0Lng7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLnkgPSByZWN0Lnk7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLndpZHRoID0gd2lkdGg7XG4gICAgICAgICAgICAgICAgICAgIGJlc3ROb2RlLmhlaWdodCA9IGhlaWdodDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdENvbnRhY3RTY29yZS52YWx1ZSA9IHNjb3JlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh0aGlzLmFsbG93Um90YXRlICYmIHJlY3Qud2lkdGggPj0gaGVpZ2h0ICYmIHJlY3QuaGVpZ2h0ID49IHdpZHRoKSB7XG4gICAgICAgICAgICAgICAgc2NvcmUgPSB0aGlzLmNvbnRhY3RQb2ludFNjb3JlTm9kZShyZWN0LngsIHJlY3QueSwgaGVpZ2h0LCB3aWR0aCk7XG4gICAgICAgICAgICAgICAgaWYgKHNjb3JlID4gYmVzdENvbnRhY3RTY29yZS52YWx1ZSkge1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS54ID0gcmVjdC54O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS55ID0gcmVjdC55O1xuICAgICAgICAgICAgICAgICAgICBiZXN0Tm9kZS53aWR0aCA9IGhlaWdodDtcbiAgICAgICAgICAgICAgICAgICAgYmVzdE5vZGUuaGVpZ2h0ID0gd2lkdGg7XG4gICAgICAgICAgICAgICAgICAgIGJlc3RDb250YWN0U2NvcmUudmFsdWUgPSBzY29yZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGJlc3ROb2RlO1xuICAgIH1cblxuICAgIHByaXZhdGUgc3BsaXRGcmVlTm9kZShmcmVlTm9kZTogSVJlY3QsIHVzZWROb2RlOiBJUmVjdCk6IGJvb2xlYW4ge1xuICAgICAgICBjb25zdCBmcmVlUmVjdGFuZ2xlcyA9IHRoaXMuZnJlZVJlY3RhbmdsZXM7XG4gICAgICAgIC8vIFRlc3Qgd2l0aCBTQVQgaWYgdGhlIFJlY3RhbmdsZXMgZXZlbiBpbnRlcnNlY3QuXG4gICAgICAgIGlmICh1c2VkTm9kZS54ID49IGZyZWVOb2RlLnggKyBmcmVlTm9kZS53aWR0aCB8fCB1c2VkTm9kZS54ICsgdXNlZE5vZGUud2lkdGggPD0gZnJlZU5vZGUueCB8fFxuICAgICAgICAgICAgdXNlZE5vZGUueSA+PSBmcmVlTm9kZS55ICsgZnJlZU5vZGUuaGVpZ2h0IHx8IHVzZWROb2RlLnkgKyB1c2VkTm9kZS5oZWlnaHQgPD0gZnJlZU5vZGUueSkge1xuICAgICAgICAgICAgLy8g5rKh5pyJ55u45Lqk55qE6YOo5YiGXG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IG5ld05vZGU6IElSZWN0O1xuXG4gICAgICAgIGlmICh1c2VkTm9kZS55ID4gZnJlZU5vZGUueSAmJiB1c2VkTm9kZS55IDwgZnJlZU5vZGUueSArIGZyZWVOb2RlLmhlaWdodCkge1xuICAgICAgICAgICAgLy8gdXNlZE5vZGUg6aG26YOo5YyF5ZCr5ZyoIGZyZWVOb2RlIOS4remXtO+8jOmCo+WwsSB1c2VkTm9kZSDkuIrovrnmi4blh7ogbmV3Tm9kZeOAglxuICAgICAgICAgICAgbmV3Tm9kZSA9IGZyZWVOb2RlLmNsb25lKCk7XG4gICAgICAgICAgICBuZXdOb2RlLmhlaWdodCA9IHVzZWROb2RlLnkgLSBmcmVlTm9kZS55O1xuICAgICAgICAgICAgZnJlZVJlY3RhbmdsZXMucHVzaChuZXdOb2RlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIE5ldyBub2RlIGF0IHRoZSBib3R0b20gc2lkZSBvZiB0aGUgdXNlZCBub2RlLlxuICAgICAgICBpZiAodXNlZE5vZGUueSArIHVzZWROb2RlLmhlaWdodCA8IGZyZWVOb2RlLnkgKyBmcmVlTm9kZS5oZWlnaHQpIHtcbiAgICAgICAgICAgIG5ld05vZGUgPSBmcmVlTm9kZS5jbG9uZSgpO1xuICAgICAgICAgICAgbmV3Tm9kZS55ID0gdXNlZE5vZGUueSArIHVzZWROb2RlLmhlaWdodDtcbiAgICAgICAgICAgIG5ld05vZGUuaGVpZ2h0ID0gZnJlZU5vZGUueSArIGZyZWVOb2RlLmhlaWdodCAtIG5ld05vZGUueTtcbiAgICAgICAgICAgIGZyZWVSZWN0YW5nbGVzLnB1c2gobmV3Tm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBOZXcgbm9kZSBhdCB0aGUgbGVmdCBzaWRlIG9mIHRoZSB1c2VkIG5vZGUuXG4gICAgICAgIGlmICh1c2VkTm9kZS54ID4gZnJlZU5vZGUueCAmJiB1c2VkTm9kZS54IDwgZnJlZU5vZGUueCArIGZyZWVOb2RlLndpZHRoKSB7XG4gICAgICAgICAgICBuZXdOb2RlID0gZnJlZU5vZGUuY2xvbmUoKTtcbiAgICAgICAgICAgIG5ld05vZGUud2lkdGggPSB1c2VkTm9kZS54IC0gZnJlZU5vZGUueDtcbiAgICAgICAgICAgIGZyZWVSZWN0YW5nbGVzLnB1c2gobmV3Tm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBOZXcgbm9kZSBhdCB0aGUgcmlnaHQgc2lkZSBvZiB0aGUgdXNlZCBub2RlLlxuICAgICAgICBpZiAodXNlZE5vZGUueCArIHVzZWROb2RlLndpZHRoIDwgZnJlZU5vZGUueCArIGZyZWVOb2RlLndpZHRoKSB7XG4gICAgICAgICAgICBuZXdOb2RlID0gZnJlZU5vZGUuY2xvbmUoKTtcbiAgICAgICAgICAgIG5ld05vZGUueCA9IHVzZWROb2RlLnggKyB1c2VkTm9kZS53aWR0aDtcbiAgICAgICAgICAgIG5ld05vZGUud2lkdGggPSBmcmVlTm9kZS54ICsgZnJlZU5vZGUud2lkdGggLSBuZXdOb2RlLng7XG4gICAgICAgICAgICBmcmVlUmVjdGFuZ2xlcy5wdXNoKG5ld05vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBwcnVuZUZyZWVMaXN0KCk6IHZvaWQge1xuICAgICAgICBjb25zdCBmcmVlUmVjdGFuZ2xlcyA9IHRoaXMuZnJlZVJlY3RhbmdsZXM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZnJlZVJlY3RhbmdsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IGZyZWVSZWN0YW5nbGVzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICAgICAgaWYgKFJlY3QuaXNDb250YWluZWRJbihmcmVlUmVjdGFuZ2xlc1tpXSwgZnJlZVJlY3RhbmdsZXNbal0pKSB7XG4gICAgICAgICAgICAgICAgICAgIGZyZWVSZWN0YW5nbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgICAgICAgICAgaS0tO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaWYgKFJlY3QuaXNDb250YWluZWRJbihmcmVlUmVjdGFuZ2xlc1tqXSwgZnJlZVJlY3RhbmdsZXNbaV0pKSB7XG4gICAgICAgICAgICAgICAgICAgIGZyZWVSZWN0YW5nbGVzLnNwbGljZShqLCAxKTtcbiAgICAgICAgICAgICAgICAgICAgai0tO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbn1cblxuZXhwb3J0IGNvbnN0IGhldXJpc3RpY3MgPSB7XG4gICAgQmVzdFNob3J0U2lkZUZpdDogSGV1cmlzdGljLkJlc3RTaG9ydFNpZGVGaXQsXG4gICAgQmVzdExvbmdTaWRlRml0OiBIZXVyaXN0aWMuQmVzdExvbmdTaWRlRml0LFxuICAgIEJlc3RBcmVhRml0OiBIZXVyaXN0aWMuQmVzdEFyZWFGaXQsXG4gICAgQm90dG9tTGVmdFJ1bGU6IEhldXJpc3RpYy5Cb3R0b21MZWZ0UnVsZSxcbiAgICBDb250YWN0UG9pbnRSdWxlOiBIZXVyaXN0aWMuQ29udGFjdFBvaW50UnVsZSxcbiAgICBMZWZ0b3ZlckFyZWE6IEhldXJpc3RpYy5MZWZ0b3ZlckFyZWEsXG59O1xuIl19