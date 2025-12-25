export interface IRect {
    x: number;
    y: number;
    width: number;
    height: number;
    rotated?: boolean;
    clone(): IRect;
}
export interface IMaxRectsBinPack {
    binWidth: number;
    binHeight: number;
    allowRotate: boolean;
    usedRectangles: IRect[];
    freeRectangles: IRect[];
    init(width: number, height: number, allowRotate: boolean): void;
    insertRects(rectangles: IRect[], method: number): IRect[];
}
export declare enum Heuristic {
    BestShortSideFit = 0,///< -BSSF: Positions the Rectangle against the short side of a free Rectangle into which it fits the best.
    BestLongSideFit = 1,///< -BLSF: Positions the Rectangle against the long side of a free Rectangle into which it fits the best.
    BestAreaFit = 2,///< -BAF: Positions the Rectangle into the smallest free Rectangle into which it fits.
    BottomLeftRule = 3,///< -BL: Does the Tetris placement.
    ContactPointRule = 4,///< -CP: Choosest the placement where the Rectangle touches other Rectangles as much as possible.
    LeftoverArea = 5
}
export declare class Rect implements IRect {
    x: number;
    y: number;
    width: number;
    height: number;
    rotated?: boolean;
    constructor(x?: number, y?: number, width?: number, height?: number);
    clone(): IRect;
    static isContainedIn(a: IRect, b: IRect): boolean;
}
export declare class MaxRectsBinPack implements IMaxRectsBinPack {
    binWidth: number;
    binHeight: number;
    allowRotate: boolean;
    usedRectangles: IRect[];
    freeRectangles: IRect[];
    constructor(width: number, height: number, allowRotate?: boolean);
    init(width: number, height: number, allowRotate: boolean): void;
    insertRects(rectangles: IRect[], method: number): IRect[];
    private placeRect;
    private scoreRect;
    private findPositionForNewNodeBottomLeft;
    private findPositionForNewNodeBestShortSideFit;
    private findPositionForNewNodeBestLongSideFit;
    private findPositionForNewNodeBestAreaFit;
    private findPositionForNewNodeLeftoverArea;
    private commonIntervalLength;
    private contactPointScoreNode;
    private findPositionForNewNodeContactPoint;
    private splitFreeNode;
    private pruneFreeList;
}
export declare const heuristics: {
    BestShortSideFit: Heuristic;
    BestLongSideFit: Heuristic;
    BestAreaFit: Heuristic;
    BottomLeftRule: Heuristic;
    ContactPointRule: Heuristic;
    LeftoverArea: Heuristic;
};
