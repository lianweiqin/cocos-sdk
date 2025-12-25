import { IRect } from './maxrects';
export interface IInputRect {
    width: number;
    height: number;
    [key: string]: any;
}
export interface IPackedRect extends IInputRect {
    x: number;
    y: number;
    rotated?: boolean;
}
export interface IScorePackResult {
    packedRects: (IRect & {
        origin: IInputRect;
    })[];
    unpackedRects: (IRect & {
        origin: IInputRect;
    })[];
    score: number;
    packedArea: number;
    binWidth: number;
    binHeight: number;
    heuristice: number;
}
export interface IAtlasInfo {
    width: number;
    height: number;
    spriteFrameInfos: Array<{
        trim: {
            x: number;
            y: number;
            rotatedWidth: number;
            rotatedHeight: number;
        };
    }>;
}
export declare class TexturePackerAlgorithm {
    private static getRectsFromInputs;
    private static getInputsFromRects;
    private static scoreMaxRects;
    private static scoreMaxRectsForAllHeuristics;
    static ipacker(inputs: IInputRect[], maxWidth: number, maxHeight: number, allowRotation: boolean): IPackedRect[];
    static MaxRects(inputs: IInputRect[], maxWidth: number, maxHeight: number, allowRotation: boolean): IPackedRect[];
}
