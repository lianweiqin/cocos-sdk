import { GeometryRenderer as CCGeometryRenderer } from 'cc';
import { GeometryRenderer } from './engine/geometry_renderer';
import { BaseService } from './core';
import { IEngineEvents, IEngineService } from '../../common';
/**
 * 引擎管理器，用于引擎相关操作
 */
export declare class EngineService extends BaseService<IEngineEvents> implements IEngineService {
    private _setTimeoutId;
    private _rafId;
    private _maxDeltaTimeInEM;
    private _stateRecord;
    private _shouldRepaintInEM;
    private _tickInEM;
    private _tickedFrameInEM;
    private _paused;
    private _capture;
    private _bindTick;
    private geometryRenderer;
    private _sceneTick;
    init(): Promise<void>;
    setTimeout(callback: any, time: number): void;
    clearTimeout(): void;
    repaintInEditMode(): Promise<void>;
    setFrameRate(fps: number): void;
    startTick(): void;
    stopTick(): void;
    tickInEditMode(deltaTime: number): void;
    getGeometryRenderer(): GeometryRenderer & Pick<CCGeometryRenderer, "addDashedLine" | "addTriangle" | "addQuad" | "addBoundingBox" | "addCross" | "addFrustum" | "addCapsule" | "addCylinder" | "addCone" | "addCircle" | "addArc" | "addPolygon" | "addDisc" | "addSector" | "addSphere" | "addTorus" | "addOctahedron" | "addBezier" | "addMesh" | "addIndexedMesh">;
    resume(): void;
    pause(): void;
    private _tick;
    private _isTickAllowed;
    get capture(): boolean;
    set capture(b: boolean);
    onEditorOpened(): void;
    onEditorClosed(): void;
    onEditorReload(): void;
    onNodeChanged(): void;
    onComponentAdded(): void;
    onComponentRemoved(): void;
    onSetPropertyComponent(): void;
}
