"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TangentImportSetting = exports.NormalImportSetting = exports.SUPPORT_CREATE_TYPES = exports.ASSET_HANDLER_TYPES = void 0;
// 记录一些会在运行时使用的类型常量，确保编译后可用
/** 所有资源处理器类型的常量数组（用于 Zod enum 和 TypeScript type） */
exports.ASSET_HANDLER_TYPES = [
    'directory',
    'unknown',
    'text',
    'json',
    'spine-data',
    'dragonbones',
    'dragonbones-atlas',
    'terrain',
    'javascript',
    'typescript',
    'scene',
    'prefab',
    'sprite-frame',
    'tiled-map',
    'buffer',
    'image',
    'sign-image',
    'alpha-image',
    'texture',
    'texture-cube',
    'erp-texture-cube',
    'render-texture',
    'texture-cube-face',
    'rt-sprite-frame',
    'gltf',
    'gltf-mesh',
    'gltf-animation',
    'gltf-skeleton',
    'gltf-material',
    'gltf-scene',
    'gltf-embeded-image',
    'fbx',
    'material',
    'physics-material',
    'effect',
    'effect-header',
    'audio-clip',
    'animation-clip',
    'animation-graph',
    'animation-graph-variant',
    'animation-mask',
    'ttf-font',
    'bitmap-font',
    'particle',
    'sprite-atlas',
    'auto-atlas',
    'label-atlas',
    'render-pipeline',
    'render-stage',
    'render-flow',
    'instantiation-material',
    'instantiation-mesh',
    'instantiation-skeleton',
    'instantiation-animation',
    'video-clip',
    '*',
    'database',
];
/** 支持创建的资源类型常量数组（用于 Zod enum 和 TypeScript type） */
exports.SUPPORT_CREATE_TYPES = [
    'animation-clip', // 动画剪辑
    'typescript', // TypeScript 脚本
    'auto-atlas', // 自动图集
    'effect', // 着色器效果
    'scene', // 场景
    'prefab', // 预制体
    'material', // 材质
    // 'texture-cube',            // 立方体贴图
    'terrain', // 地形
    'physics-material', // 物理材质
    'label-atlas', // 标签图集
    'render-texture', // 渲染纹理
    // 'animation-graph',         // 动画图
    // 'animation-mask',          // 动画遮罩
    // 'animation-graph-variant', // 动画图变体
    'directory', // 文件夹
    'effect-header', // 着色器头文件（chunk）
];
var NormalImportSetting;
(function (NormalImportSetting) {
    /**
     * 如果模型文件中包含法线信息则导出法线，否则不导出法线。
     */
    NormalImportSetting[NormalImportSetting["optional"] = 0] = "optional";
    /**
     * 不在导出的网格中包含法线信息。
     */
    NormalImportSetting[NormalImportSetting["exclude"] = 1] = "exclude";
    /**
     * 如果模型文件中包含法线信息则导出法线，否则重新计算并导出法线。
     */
    NormalImportSetting[NormalImportSetting["require"] = 2] = "require";
    /**
     * 不管模型文件中是否包含法线信息，直接重新计算并导出法线。
     */
    NormalImportSetting[NormalImportSetting["recalculate"] = 3] = "recalculate";
})(NormalImportSetting || (exports.NormalImportSetting = NormalImportSetting = {}));
var TangentImportSetting;
(function (TangentImportSetting) {
    /**
     * 不在导出的网格中包含正切信息。
     */
    TangentImportSetting[TangentImportSetting["exclude"] = 0] = "exclude";
    /**
     * 如果模型文件中包含正切信息则导出正切，否则不导出正切。
     */
    TangentImportSetting[TangentImportSetting["optional"] = 1] = "optional";
    /**
     * 如果模型文件中包含正切信息则导出正切，否则若纹理坐标存在则重新计算并导出正切。
     */
    TangentImportSetting[TangentImportSetting["require"] = 2] = "require";
    /**
     * 不管模型文件中是否包含正切信息，直接重新计算并导出正切。
     */
    TangentImportSetting[TangentImportSetting["recalculate"] = 3] = "recalculate";
})(TangentImportSetting || (exports.TangentImportSetting = TangentImportSetting = {}));
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW50ZXJmYWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvYXNzZXRzL0B0eXBlcy9pbnRlcmZhY2UudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBQUEsMkJBQTJCO0FBQzNCLG9EQUFvRDtBQUN2QyxRQUFBLG1CQUFtQixHQUFHO0lBQy9CLFdBQVc7SUFDWCxTQUFTO0lBQ1QsTUFBTTtJQUNOLE1BQU07SUFDTixZQUFZO0lBQ1osYUFBYTtJQUNiLG1CQUFtQjtJQUNuQixTQUFTO0lBQ1QsWUFBWTtJQUNaLFlBQVk7SUFDWixPQUFPO0lBQ1AsUUFBUTtJQUNSLGNBQWM7SUFDZCxXQUFXO0lBQ1gsUUFBUTtJQUNSLE9BQU87SUFDUCxZQUFZO0lBQ1osYUFBYTtJQUNiLFNBQVM7SUFDVCxjQUFjO0lBQ2Qsa0JBQWtCO0lBQ2xCLGdCQUFnQjtJQUNoQixtQkFBbUI7SUFDbkIsaUJBQWlCO0lBQ2pCLE1BQU07SUFDTixXQUFXO0lBQ1gsZ0JBQWdCO0lBQ2hCLGVBQWU7SUFDZixlQUFlO0lBQ2YsWUFBWTtJQUNaLG9CQUFvQjtJQUNwQixLQUFLO0lBQ0wsVUFBVTtJQUNWLGtCQUFrQjtJQUNsQixRQUFRO0lBQ1IsZUFBZTtJQUNmLFlBQVk7SUFDWixnQkFBZ0I7SUFDaEIsaUJBQWlCO0lBQ2pCLHlCQUF5QjtJQUN6QixnQkFBZ0I7SUFDaEIsVUFBVTtJQUNWLGFBQWE7SUFDYixVQUFVO0lBQ1YsY0FBYztJQUNkLFlBQVk7SUFDWixhQUFhO0lBQ2IsaUJBQWlCO0lBQ2pCLGNBQWM7SUFDZCxhQUFhO0lBQ2Isd0JBQXdCO0lBQ3hCLG9CQUFvQjtJQUNwQix3QkFBd0I7SUFDeEIseUJBQXlCO0lBQ3pCLFlBQVk7SUFDWixHQUFHO0lBQ0gsVUFBVTtDQUNiLENBQUM7QUFFRixtREFBbUQ7QUFDdEMsUUFBQSxvQkFBb0IsR0FBRztJQUNoQyxnQkFBZ0IsRUFBVyxPQUFPO0lBQ2xDLFlBQVksRUFBZSxnQkFBZ0I7SUFDM0MsWUFBWSxFQUFlLE9BQU87SUFDbEMsUUFBUSxFQUFtQixRQUFRO0lBQ25DLE9BQU8sRUFBb0IsS0FBSztJQUNoQyxRQUFRLEVBQW1CLE1BQU07SUFDakMsVUFBVSxFQUFpQixLQUFLO0lBQ2hDLHNDQUFzQztJQUN0QyxTQUFTLEVBQWtCLEtBQUs7SUFDaEMsa0JBQWtCLEVBQVMsT0FBTztJQUNsQyxhQUFhLEVBQWMsT0FBTztJQUNsQyxnQkFBZ0IsRUFBVyxPQUFPO0lBQ2xDLG9DQUFvQztJQUNwQyxxQ0FBcUM7SUFDckMsc0NBQXNDO0lBQ3RDLFdBQVcsRUFBZ0IsTUFBTTtJQUNqQyxlQUFlLEVBQVksZ0JBQWdCO0NBQ3JDLENBQUM7QUFFWCxJQUFZLG1CQW9CWDtBQXBCRCxXQUFZLG1CQUFtQjtJQUMzQjs7T0FFRztJQUNILHFFQUFRLENBQUE7SUFFUjs7T0FFRztJQUNILG1FQUFPLENBQUE7SUFFUDs7T0FFRztJQUNILG1FQUFPLENBQUE7SUFFUDs7T0FFRztJQUNILDJFQUFXLENBQUE7QUFDZixDQUFDLEVBcEJXLG1CQUFtQixtQ0FBbkIsbUJBQW1CLFFBb0I5QjtBQUVELElBQVksb0JBb0JYO0FBcEJELFdBQVksb0JBQW9CO0lBQzVCOztPQUVHO0lBQ0gscUVBQU8sQ0FBQTtJQUVQOztPQUVHO0lBQ0gsdUVBQVEsQ0FBQTtJQUVSOztPQUVHO0lBQ0gscUVBQU8sQ0FBQTtJQUVQOztPQUVHO0lBQ0gsNkVBQVcsQ0FBQTtBQUNmLENBQUMsRUFwQlcsb0JBQW9CLG9DQUFwQixvQkFBb0IsUUFvQi9CIiwic291cmNlc0NvbnRlbnQiOlsiLy8g6K6w5b2V5LiA5Lqb5Lya5Zyo6L+Q6KGM5pe25L2/55So55qE57G75Z6L5bi46YeP77yM56Gu5L+d57yW6K+R5ZCO5Y+v55SoXG4vKiog5omA5pyJ6LWE5rqQ5aSE55CG5Zmo57G75Z6L55qE5bi46YeP5pWw57uE77yI55So5LqOIFpvZCBlbnVtIOWSjCBUeXBlU2NyaXB0IHR5cGXvvIkgKi9cbmV4cG9ydCBjb25zdCBBU1NFVF9IQU5ETEVSX1RZUEVTID0gW1xuICAgICdkaXJlY3RvcnknLFxuICAgICd1bmtub3duJyxcbiAgICAndGV4dCcsXG4gICAgJ2pzb24nLFxuICAgICdzcGluZS1kYXRhJyxcbiAgICAnZHJhZ29uYm9uZXMnLFxuICAgICdkcmFnb25ib25lcy1hdGxhcycsXG4gICAgJ3RlcnJhaW4nLFxuICAgICdqYXZhc2NyaXB0JyxcbiAgICAndHlwZXNjcmlwdCcsXG4gICAgJ3NjZW5lJyxcbiAgICAncHJlZmFiJyxcbiAgICAnc3ByaXRlLWZyYW1lJyxcbiAgICAndGlsZWQtbWFwJyxcbiAgICAnYnVmZmVyJyxcbiAgICAnaW1hZ2UnLFxuICAgICdzaWduLWltYWdlJyxcbiAgICAnYWxwaGEtaW1hZ2UnLFxuICAgICd0ZXh0dXJlJyxcbiAgICAndGV4dHVyZS1jdWJlJyxcbiAgICAnZXJwLXRleHR1cmUtY3ViZScsXG4gICAgJ3JlbmRlci10ZXh0dXJlJyxcbiAgICAndGV4dHVyZS1jdWJlLWZhY2UnLFxuICAgICdydC1zcHJpdGUtZnJhbWUnLFxuICAgICdnbHRmJyxcbiAgICAnZ2x0Zi1tZXNoJyxcbiAgICAnZ2x0Zi1hbmltYXRpb24nLFxuICAgICdnbHRmLXNrZWxldG9uJyxcbiAgICAnZ2x0Zi1tYXRlcmlhbCcsXG4gICAgJ2dsdGYtc2NlbmUnLFxuICAgICdnbHRmLWVtYmVkZWQtaW1hZ2UnLFxuICAgICdmYngnLFxuICAgICdtYXRlcmlhbCcsXG4gICAgJ3BoeXNpY3MtbWF0ZXJpYWwnLFxuICAgICdlZmZlY3QnLFxuICAgICdlZmZlY3QtaGVhZGVyJyxcbiAgICAnYXVkaW8tY2xpcCcsXG4gICAgJ2FuaW1hdGlvbi1jbGlwJyxcbiAgICAnYW5pbWF0aW9uLWdyYXBoJyxcbiAgICAnYW5pbWF0aW9uLWdyYXBoLXZhcmlhbnQnLFxuICAgICdhbmltYXRpb24tbWFzaycsXG4gICAgJ3R0Zi1mb250JyxcbiAgICAnYml0bWFwLWZvbnQnLFxuICAgICdwYXJ0aWNsZScsXG4gICAgJ3Nwcml0ZS1hdGxhcycsXG4gICAgJ2F1dG8tYXRsYXMnLFxuICAgICdsYWJlbC1hdGxhcycsXG4gICAgJ3JlbmRlci1waXBlbGluZScsXG4gICAgJ3JlbmRlci1zdGFnZScsXG4gICAgJ3JlbmRlci1mbG93JyxcbiAgICAnaW5zdGFudGlhdGlvbi1tYXRlcmlhbCcsXG4gICAgJ2luc3RhbnRpYXRpb24tbWVzaCcsXG4gICAgJ2luc3RhbnRpYXRpb24tc2tlbGV0b24nLFxuICAgICdpbnN0YW50aWF0aW9uLWFuaW1hdGlvbicsXG4gICAgJ3ZpZGVvLWNsaXAnLFxuICAgICcqJyxcbiAgICAnZGF0YWJhc2UnLFxuXTtcblxuLyoqIOaUr+aMgeWIm+W7uueahOi1hOa6kOexu+Wei+W4uOmHj+aVsOe7hO+8iOeUqOS6jiBab2QgZW51bSDlkowgVHlwZVNjcmlwdCB0eXBl77yJICovXG5leHBvcnQgY29uc3QgU1VQUE9SVF9DUkVBVEVfVFlQRVMgPSBbXG4gICAgJ2FuaW1hdGlvbi1jbGlwJywgICAgICAgICAgLy8g5Yqo55S75Ymq6L6RXG4gICAgJ3R5cGVzY3JpcHQnLCAgICAgICAgICAgICAgLy8gVHlwZVNjcmlwdCDohJrmnKxcbiAgICAnYXV0by1hdGxhcycsICAgICAgICAgICAgICAvLyDoh6rliqjlm77pm4ZcbiAgICAnZWZmZWN0JywgICAgICAgICAgICAgICAgICAvLyDnnYDoibLlmajmlYjmnpxcbiAgICAnc2NlbmUnLCAgICAgICAgICAgICAgICAgICAvLyDlnLrmma9cbiAgICAncHJlZmFiJywgICAgICAgICAgICAgICAgICAvLyDpooTliLbkvZNcbiAgICAnbWF0ZXJpYWwnLCAgICAgICAgICAgICAgICAvLyDmnZDotKhcbiAgICAvLyAndGV4dHVyZS1jdWJlJywgICAgICAgICAgICAvLyDnq4vmlrnkvZPotLTlm75cbiAgICAndGVycmFpbicsICAgICAgICAgICAgICAgICAvLyDlnLDlvaJcbiAgICAncGh5c2ljcy1tYXRlcmlhbCcsICAgICAgICAvLyDniannkIbmnZDotKhcbiAgICAnbGFiZWwtYXRsYXMnLCAgICAgICAgICAgICAvLyDmoIfnrb7lm77pm4ZcbiAgICAncmVuZGVyLXRleHR1cmUnLCAgICAgICAgICAvLyDmuLLmn5PnurnnkIZcbiAgICAvLyAnYW5pbWF0aW9uLWdyYXBoJywgICAgICAgICAvLyDliqjnlLvlm75cbiAgICAvLyAnYW5pbWF0aW9uLW1hc2snLCAgICAgICAgICAvLyDliqjnlLvpga7nvalcbiAgICAvLyAnYW5pbWF0aW9uLWdyYXBoLXZhcmlhbnQnLCAvLyDliqjnlLvlm77lj5jkvZNcbiAgICAnZGlyZWN0b3J5JywgICAgICAgICAgICAgICAvLyDmlofku7blpLlcbiAgICAnZWZmZWN0LWhlYWRlcicsICAgICAgICAgICAvLyDnnYDoibLlmajlpLTmlofku7bvvIhjaHVua++8iVxuXSBhcyBjb25zdDtcblxuZXhwb3J0IGVudW0gTm9ybWFsSW1wb3J0U2V0dGluZyB7XG4gICAgLyoqXG4gICAgICog5aaC5p6c5qih5Z6L5paH5Lu25Lit5YyF5ZCr5rOV57q/5L+h5oGv5YiZ5a+85Ye65rOV57q/77yM5ZCm5YiZ5LiN5a+85Ye65rOV57q/44CCXG4gICAgICovXG4gICAgb3B0aW9uYWwsXG5cbiAgICAvKipcbiAgICAgKiDkuI3lnKjlr7zlh7rnmoTnvZHmoLzkuK3ljIXlkKvms5Xnur/kv6Hmga/jgIJcbiAgICAgKi9cbiAgICBleGNsdWRlLFxuXG4gICAgLyoqXG4gICAgICog5aaC5p6c5qih5Z6L5paH5Lu25Lit5YyF5ZCr5rOV57q/5L+h5oGv5YiZ5a+85Ye65rOV57q/77yM5ZCm5YiZ6YeN5paw6K6h566X5bm25a+85Ye65rOV57q/44CCXG4gICAgICovXG4gICAgcmVxdWlyZSxcblxuICAgIC8qKlxuICAgICAqIOS4jeeuoeaooeWei+aWh+S7tuS4reaYr+WQpuWMheWQq+azlee6v+S/oeaBr++8jOebtOaOpemHjeaWsOiuoeeul+W5tuWvvOWHuuazlee6v+OAglxuICAgICAqL1xuICAgIHJlY2FsY3VsYXRlLFxufVxuXG5leHBvcnQgZW51bSBUYW5nZW50SW1wb3J0U2V0dGluZyB7XG4gICAgLyoqXG4gICAgICog5LiN5Zyo5a+85Ye655qE572R5qC85Lit5YyF5ZCr5q2j5YiH5L+h5oGv44CCXG4gICAgICovXG4gICAgZXhjbHVkZSxcblxuICAgIC8qKlxuICAgICAqIOWmguaenOaooeWei+aWh+S7tuS4reWMheWQq+ato+WIh+S/oeaBr+WImeWvvOWHuuato+WIh++8jOWQpuWImeS4jeWvvOWHuuato+WIh+OAglxuICAgICAqL1xuICAgIG9wdGlvbmFsLFxuXG4gICAgLyoqXG4gICAgICog5aaC5p6c5qih5Z6L5paH5Lu25Lit5YyF5ZCr5q2j5YiH5L+h5oGv5YiZ5a+85Ye65q2j5YiH77yM5ZCm5YiZ6Iul57q555CG5Z2Q5qCH5a2Y5Zyo5YiZ6YeN5paw6K6h566X5bm25a+85Ye65q2j5YiH44CCXG4gICAgICovXG4gICAgcmVxdWlyZSxcblxuICAgIC8qKlxuICAgICAqIOS4jeeuoeaooeWei+aWh+S7tuS4reaYr+WQpuWMheWQq+ato+WIh+S/oeaBr++8jOebtOaOpemHjeaWsOiuoeeul+W5tuWvvOWHuuato+WIh+OAglxuICAgICAqL1xuICAgIHJlY2FsY3VsYXRlLFxufVxuIl19