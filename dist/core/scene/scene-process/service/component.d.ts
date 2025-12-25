import { Component } from 'cc';
import { BaseService } from './core';
import { IComponentEvents, IAddComponentOptions, IComponent, IComponentService, IQueryComponentOptions, IRemoveComponentOptions, ISetPropertyOptions } from '../../common';
/**
 * 子进程节点处理器
 * 在子进程中处理所有节点相关操作
 */
export declare class ComponentService extends BaseService<IComponentEvents> implements IComponentService {
    private addComponentImpl;
    addComponent(params: IAddComponentOptions): Promise<IComponent>;
    removeComponent(params: IRemoveComponentOptions): Promise<boolean>;
    queryComponent(params: IQueryComponentOptions): Promise<IComponent | null>;
    setProperty(options: ISetPropertyOptions): Promise<boolean>;
    private setPropertyImp;
    queryAllComponent(): Promise<string[]>;
    init(): void;
    private readonly CompMgrEventHandlers;
    private compMgrEventHandlers;
    /**
     * 注册引擎 Node 管理相关事件的监听
     */
    registerCompMgrEvents(): void;
    unregisterCompMgrEvents(): void;
    /**
     * 添加到组件缓存
     * @param {String} uuid
     * @param {cc.Component} component
     */
    add(uuid: string, component: Component): void;
    /**
     * 移除组件缓存
     * @param {String} uuid
     * @param {cc.Component} component
     */
    remove(uuid: string, component: Component): void;
}
