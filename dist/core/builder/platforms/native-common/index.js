'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.commonOptions = exports.baseNativeCommonOptions = void 0;
const path_1 = require("path");
const utils_1 = __importDefault(require("../../../base/utils"));
const customBuildStages = [{
        name: 'make',
        hook: 'make',
        displayName: 'i18n:native.options.make',
    }, {
        name: 'run',
        displayName: 'i18n:native.options.run',
        hook: 'run',
    }];
exports.baseNativeCommonOptions = {
    hotModuleReload: {
        label: 'Hot Module Reload',
        type: 'boolean',
        default: false,
        experiment: true,
    },
    serverMode: {
        label: 'Server Mode',
        type: 'boolean',
        default: false,
    },
    netMode: {
        label: 'NetMode',
        type: 'enum',
        default: 0,
        items: [
            { label: 'Client', value: 0 },
            { label: 'Host Server', value: 1 },
            { label: 'Listen Server', value: 2 },
        ],
    },
    encrypted: {
        label: 'i18n:native.options.encrypted',
        type: 'boolean',
        default: false,
    },
    xxteaKey: {
        label: 'i18n:native.options.xxtea_key',
        type: 'string',
        default: utils_1.default.UUID.generate().substr(0, 16),
    },
    compressZip: {
        label: 'i18n:native.options.compress_zip',
        type: 'boolean',
        default: false,
    },
    JobSystem: {
        label: 'Job System',
        type: 'enum',
        default: 'none',
        items: [
            { label: 'None', value: 'none' },
            { label: 'TaskFlow', value: 'taskFlow' },
            { label: 'TBB', value: 'tbb' },
        ],
        verifyRules: [],
    },
};
exports.commonOptions = {
    doc: 'editor/publish/native-options.html',
    hooks: './hooks',
    priority: 2,
    assetBundleConfig: {
        supportedCompressionTypes: ['none', 'merge_dep', 'merge_all_json'],
        platformType: 'native',
    },
    buildTemplateConfig: {
        templates: [{
                path: (0, path_1.join)(__dirname, '../../../../../resources/3d/engine/templates/native/index.ejs'),
                destUrl: 'index.ejs',
            }],
        version: '1.0.0',
        dirname: 'native',
        displayName: 'i18n:native.title',
    },
    customBuildStages,
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9idWlsZGVyL3BsYXRmb3Jtcy9uYXRpdmUtY29tbW9uL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7O0FBRWIsK0JBQTRCO0FBRzVCLGdFQUF3QztBQUV4QyxNQUFNLGlCQUFpQixHQUFzQixDQUFDO1FBQzFDLElBQUksRUFBRSxNQUFNO1FBQ1osSUFBSSxFQUFFLE1BQU07UUFDWixXQUFXLEVBQUUsMEJBQTBCO0tBQzFDLEVBQUU7UUFDQyxJQUFJLEVBQUUsS0FBSztRQUNYLFdBQVcsRUFBRSx5QkFBeUI7UUFDdEMsSUFBSSxFQUFFLEtBQUs7S0FDZCxDQUFDLENBQUM7QUFFVSxRQUFBLHVCQUF1QixHQUFvQjtJQUNwRCxlQUFlLEVBQUU7UUFDYixLQUFLLEVBQUUsbUJBQW1CO1FBQzFCLElBQUksRUFBRSxTQUFTO1FBQ2YsT0FBTyxFQUFFLEtBQUs7UUFDZCxVQUFVLEVBQUUsSUFBSTtLQUNuQjtJQUNELFVBQVUsRUFBRTtRQUNSLEtBQUssRUFBRSxhQUFhO1FBQ3BCLElBQUksRUFBRSxTQUFTO1FBQ2YsT0FBTyxFQUFFLEtBQUs7S0FDakI7SUFDRCxPQUFPLEVBQUU7UUFDTCxLQUFLLEVBQUUsU0FBUztRQUNoQixJQUFJLEVBQUUsTUFBTTtRQUNaLE9BQU8sRUFBRSxDQUFDO1FBQ1YsS0FBSyxFQUFFO1lBQ0gsRUFBRSxLQUFLLEVBQUUsUUFBUSxFQUFFLEtBQUssRUFBRSxDQUFDLEVBQUU7WUFDN0IsRUFBRSxLQUFLLEVBQUUsYUFBYSxFQUFFLEtBQUssRUFBRSxDQUFDLEVBQUU7WUFDbEMsRUFBRSxLQUFLLEVBQUUsZUFBZSxFQUFFLEtBQUssRUFBRSxDQUFDLEVBQUU7U0FDdkM7S0FDSjtJQUNELFNBQVMsRUFBRTtRQUNQLEtBQUssRUFBRSwrQkFBK0I7UUFDdEMsSUFBSSxFQUFFLFNBQVM7UUFDZixPQUFPLEVBQUUsS0FBSztLQUNqQjtJQUNELFFBQVEsRUFBRTtRQUNOLEtBQUssRUFBRSwrQkFBK0I7UUFDdEMsSUFBSSxFQUFFLFFBQVE7UUFDZCxPQUFPLEVBQUUsZUFBSyxDQUFDLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQyxNQUFNLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQztLQUMvQztJQUNELFdBQVcsRUFBRTtRQUNULEtBQUssRUFBRSxrQ0FBa0M7UUFDekMsSUFBSSxFQUFFLFNBQVM7UUFDZixPQUFPLEVBQUUsS0FBSztLQUNqQjtJQUNELFNBQVMsRUFBRTtRQUNQLEtBQUssRUFBRSxZQUFZO1FBQ25CLElBQUksRUFBRSxNQUFNO1FBQ1osT0FBTyxFQUFFLE1BQU07UUFDZixLQUFLLEVBQUU7WUFDSCxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRTtZQUNoQyxFQUFFLEtBQUssRUFBRSxVQUFVLEVBQUUsS0FBSyxFQUFFLFVBQVUsRUFBRTtZQUN4QyxFQUFFLEtBQUssRUFBRSxLQUFLLEVBQUUsS0FBSyxFQUFFLEtBQUssRUFBRTtTQUNqQztRQUNELFdBQVcsRUFBRSxFQUFFO0tBQ2xCO0NBQ0osQ0FBQztBQUVXLFFBQUEsYUFBYSxHQUErRztJQUNqSSxHQUFHLEVBQUUsb0NBQW9DO0lBQzdDLEtBQUssRUFBRSxTQUFTO0lBQ2hCLFFBQVEsRUFBRSxDQUFDO0lBQ1gsaUJBQWlCLEVBQUU7UUFDZix5QkFBeUIsRUFBRSxDQUFDLE1BQU0sRUFBRSxXQUFXLEVBQUUsZ0JBQWdCLENBQUM7UUFDbEUsWUFBWSxFQUFFLFFBQVE7S0FDekI7SUFDRCxtQkFBbUIsRUFBRTtRQUNqQixTQUFTLEVBQUUsQ0FBQztnQkFDUixJQUFJLEVBQUUsSUFBQSxXQUFJLEVBQUMsU0FBUyxFQUFFLCtEQUErRCxDQUFDO2dCQUN0RixPQUFPLEVBQUUsV0FBVzthQUN2QixDQUFDO1FBQ0YsT0FBTyxFQUFFLE9BQU87UUFDaEIsT0FBTyxFQUFFLFFBQVE7UUFDakIsV0FBVyxFQUFFLG1CQUFtQjtLQUNuQztJQUNELGlCQUFpQjtDQUNwQixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBJRGlzcGxheU9wdGlvbnMgfSBmcm9tICcuLi8uLi9AdHlwZXMnO1xuaW1wb3J0IHsgSUJ1aWxkU3RhZ2VJdGVtLCBJSW50ZXJuYWxCdWlsZFBsdWdpbkNvbmZpZywgSVBsYXRmb3JtQnVpbGRQbHVnaW5Db25maWcgfSBmcm9tICcuLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCBVdGlscyBmcm9tICcuLi8uLi8uLi9iYXNlL3V0aWxzJztcblxuY29uc3QgY3VzdG9tQnVpbGRTdGFnZXM6IElCdWlsZFN0YWdlSXRlbVtdID0gW3tcbiAgICBuYW1lOiAnbWFrZScsXG4gICAgaG9vazogJ21ha2UnLFxuICAgIGRpc3BsYXlOYW1lOiAnaTE4bjpuYXRpdmUub3B0aW9ucy5tYWtlJyxcbn0sIHtcbiAgICBuYW1lOiAncnVuJyxcbiAgICBkaXNwbGF5TmFtZTogJ2kxOG46bmF0aXZlLm9wdGlvbnMucnVuJyxcbiAgICBob29rOiAncnVuJyxcbn1dO1xuXG5leHBvcnQgY29uc3QgYmFzZU5hdGl2ZUNvbW1vbk9wdGlvbnM6IElEaXNwbGF5T3B0aW9ucyA9IHtcbiAgICBob3RNb2R1bGVSZWxvYWQ6IHtcbiAgICAgICAgbGFiZWw6ICdIb3QgTW9kdWxlIFJlbG9hZCcsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgIGV4cGVyaW1lbnQ6IHRydWUsXG4gICAgfSxcbiAgICBzZXJ2ZXJNb2RlOiB7XG4gICAgICAgIGxhYmVsOiAnU2VydmVyIE1vZGUnLFxuICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgICAgIGRlZmF1bHQ6IGZhbHNlLFxuICAgIH0sXG4gICAgbmV0TW9kZToge1xuICAgICAgICBsYWJlbDogJ05ldE1vZGUnLFxuICAgICAgICB0eXBlOiAnZW51bScsXG4gICAgICAgIGRlZmF1bHQ6IDAsXG4gICAgICAgIGl0ZW1zOiBbXG4gICAgICAgICAgICB7IGxhYmVsOiAnQ2xpZW50JywgdmFsdWU6IDAgfSxcbiAgICAgICAgICAgIHsgbGFiZWw6ICdIb3N0IFNlcnZlcicsIHZhbHVlOiAxIH0sXG4gICAgICAgICAgICB7IGxhYmVsOiAnTGlzdGVuIFNlcnZlcicsIHZhbHVlOiAyIH0sXG4gICAgICAgIF0sXG4gICAgfSxcbiAgICBlbmNyeXB0ZWQ6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOm5hdGl2ZS5vcHRpb25zLmVuY3J5cHRlZCcsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgfSxcbiAgICB4eHRlYUtleToge1xuICAgICAgICBsYWJlbDogJ2kxOG46bmF0aXZlLm9wdGlvbnMueHh0ZWFfa2V5JyxcbiAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgIGRlZmF1bHQ6IFV0aWxzLlVVSUQuZ2VuZXJhdGUoKS5zdWJzdHIoMCwgMTYpLFxuICAgIH0sXG4gICAgY29tcHJlc3NaaXA6IHtcbiAgICAgICAgbGFiZWw6ICdpMThuOm5hdGl2ZS5vcHRpb25zLmNvbXByZXNzX3ppcCcsXG4gICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgfSxcbiAgICBKb2JTeXN0ZW06IHtcbiAgICAgICAgbGFiZWw6ICdKb2IgU3lzdGVtJyxcbiAgICAgICAgdHlwZTogJ2VudW0nLFxuICAgICAgICBkZWZhdWx0OiAnbm9uZScsXG4gICAgICAgIGl0ZW1zOiBbXG4gICAgICAgICAgICB7IGxhYmVsOiAnTm9uZScsIHZhbHVlOiAnbm9uZScgfSxcbiAgICAgICAgICAgIHsgbGFiZWw6ICdUYXNrRmxvdycsIHZhbHVlOiAndGFza0Zsb3cnIH0sXG4gICAgICAgICAgICB7IGxhYmVsOiAnVEJCJywgdmFsdWU6ICd0YmInIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHZlcmlmeVJ1bGVzOiBbXSxcbiAgICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IGNvbW1vbk9wdGlvbnM6IElJbnRlcm5hbEJ1aWxkUGx1Z2luQ29uZmlnICYgUGljazxJUGxhdGZvcm1CdWlsZFBsdWdpbkNvbmZpZywgJ2Fzc2V0QnVuZGxlQ29uZmlnJyB8ICdidWlsZFRlbXBsYXRlQ29uZmlnJz4gPSB7XG4gICAgICAgIGRvYzogJ2VkaXRvci9wdWJsaXNoL25hdGl2ZS1vcHRpb25zLmh0bWwnLFxuICAgIGhvb2tzOiAnLi9ob29rcycsXG4gICAgcHJpb3JpdHk6IDIsXG4gICAgYXNzZXRCdW5kbGVDb25maWc6IHtcbiAgICAgICAgc3VwcG9ydGVkQ29tcHJlc3Npb25UeXBlczogWydub25lJywgJ21lcmdlX2RlcCcsICdtZXJnZV9hbGxfanNvbiddLFxuICAgICAgICBwbGF0Zm9ybVR5cGU6ICduYXRpdmUnLFxuICAgIH0sXG4gICAgYnVpbGRUZW1wbGF0ZUNvbmZpZzoge1xuICAgICAgICB0ZW1wbGF0ZXM6IFt7XG4gICAgICAgICAgICBwYXRoOiBqb2luKF9fZGlybmFtZSwgJy4uLy4uLy4uLy4uLy4uL3Jlc291cmNlcy8zZC9lbmdpbmUvdGVtcGxhdGVzL25hdGl2ZS9pbmRleC5lanMnKSxcbiAgICAgICAgICAgIGRlc3RVcmw6ICdpbmRleC5lanMnLFxuICAgICAgICB9XSxcbiAgICAgICAgdmVyc2lvbjogJzEuMC4wJyxcbiAgICAgICAgZGlybmFtZTogJ25hdGl2ZScsXG4gICAgICAgIGRpc3BsYXlOYW1lOiAnaTE4bjpuYXRpdmUudGl0bGUnLFxuICAgIH0sXG4gICAgY3VzdG9tQnVpbGRTdGFnZXMsXG59O1xuIl19