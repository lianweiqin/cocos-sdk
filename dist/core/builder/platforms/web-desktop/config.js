'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const global_1 = require("../../../../global");
const PLATFORM = 'web-desktop';
const buildTemplateDir = (0, path_1.join)(global_1.GlobalPaths.staticDir, `build-templates/${PLATFORM}`);
const config = {
    displayName: 'i18n:web-desktop.title',
    platformType: 'HTML5',
    doc: 'editor/publish/publish-web.html',
    options: {
        useWebGPU: {
            label: 'WEBGPU',
            type: 'boolean',
            default: false,
            description: 'i18n:web-desktop.tips.webgpu',
            experiment: true,
        },
        resolution: {
            type: 'object',
            label: 'i18n:web-desktop.options.resolution',
            properties: {
                designWidth: {
                    label: 'i18n:web-desktop.options.design_width',
                    type: 'number',
                    default: 1280,
                },
                designHeight: {
                    label: 'i18n:web-desktop.options.design_height',
                    type: 'number',
                    default: 960,
                },
            },
            default: {
                designWidth: 1280,
                designHeight: 960,
            },
        },
    },
    commonOptions: {
        polyfills: {
            default: {
                asyncFunctions: true,
            },
        },
        nativeCodeBundleMode: {
            default: 'both',
        },
        overwriteProjectSettings: {
            default: {
                includeModules: {
                    'gfx-webgl2': 'on',
                },
            },
        },
    },
    hooks: './hooks',
    textureCompressConfig: {
        platformType: 'web',
        support: {
            rgb: [],
            rgba: [],
        },
    },
    assetBundleConfig: {
        supportedCompressionTypes: ['none', 'merge_dep', 'merge_all_json'],
        platformType: 'web',
    },
    buildTemplateConfig: {
        templates: ['index.ejs'].map((url) => {
            return {
                path: (0, path_1.join)(buildTemplateDir, url),
                destUrl: url,
            };
        }),
        version: '1.0.0',
    },
    customBuildStages: [{
            hook: 'run',
            name: 'run',
            requiredBuildOptions: false,
        }],
};
exports.default = config;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uZmlnLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci9wbGF0Zm9ybXMvd2ViLWRlc2t0b3AvY29uZmlnLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7QUFFYiwrQkFBNEI7QUFFNUIsK0NBQWlEO0FBQ2pELE1BQU0sUUFBUSxHQUFHLGFBQWEsQ0FBQztBQUMvQixNQUFNLGdCQUFnQixHQUFHLElBQUEsV0FBSSxFQUFDLG9CQUFXLENBQUMsU0FBUyxFQUFFLG1CQUFtQixRQUFRLEVBQUUsQ0FBQyxDQUFDO0FBRXBGLE1BQU0sTUFBTSxHQUErQjtJQUN2QyxXQUFXLEVBQUUsd0JBQXdCO0lBQ3JDLFlBQVksRUFBRSxPQUFPO0lBQ3JCLEdBQUcsRUFBRSxpQ0FBaUM7SUFDdEMsT0FBTyxFQUFFO1FBQ0wsU0FBUyxFQUFFO1lBQ1AsS0FBSyxFQUFFLFFBQVE7WUFDZixJQUFJLEVBQUUsU0FBUztZQUNmLE9BQU8sRUFBRSxLQUFLO1lBQ2QsV0FBVyxFQUFFLDhCQUE4QjtZQUMzQyxVQUFVLEVBQUUsSUFBSTtTQUNuQjtRQUNELFVBQVUsRUFBRTtZQUNSLElBQUksRUFBRSxRQUFRO1lBQ2QsS0FBSyxFQUFFLHFDQUFxQztZQUM1QyxVQUFVLEVBQUU7Z0JBQ1IsV0FBVyxFQUFFO29CQUNULEtBQUssRUFBRSx1Q0FBdUM7b0JBQzlDLElBQUksRUFBRSxRQUFRO29CQUNkLE9BQU8sRUFBRSxJQUFJO2lCQUNoQjtnQkFDRCxZQUFZLEVBQUU7b0JBQ1YsS0FBSyxFQUFFLHdDQUF3QztvQkFDL0MsSUFBSSxFQUFFLFFBQVE7b0JBQ2QsT0FBTyxFQUFFLEdBQUc7aUJBQ2Y7YUFDSjtZQUNELE9BQU8sRUFBRTtnQkFDTCxXQUFXLEVBQUUsSUFBSTtnQkFDakIsWUFBWSxFQUFFLEdBQUc7YUFDcEI7U0FDSjtLQUNKO0lBQ0QsYUFBYSxFQUFFO1FBQ1gsU0FBUyxFQUFFO1lBQ1AsT0FBTyxFQUFFO2dCQUNMLGNBQWMsRUFBRSxJQUFJO2FBQ3ZCO1NBQ0o7UUFDRCxvQkFBb0IsRUFBRTtZQUNsQixPQUFPLEVBQUUsTUFBTTtTQUNsQjtRQUNELHdCQUF3QixFQUFFO1lBQ3RCLE9BQU8sRUFBRTtnQkFDTCxjQUFjLEVBQUU7b0JBQ1osWUFBWSxFQUFFLElBQUk7aUJBQ3JCO2FBQ0o7U0FDSjtLQUNKO0lBQ0QsS0FBSyxFQUFFLFNBQVM7SUFDaEIscUJBQXFCLEVBQUU7UUFDbkIsWUFBWSxFQUFFLEtBQUs7UUFDbkIsT0FBTyxFQUFFO1lBQ0wsR0FBRyxFQUFFLEVBQUU7WUFDUCxJQUFJLEVBQUUsRUFBRTtTQUNYO0tBQ0o7SUFDRCxpQkFBaUIsRUFBRTtRQUNmLHlCQUF5QixFQUFFLENBQUMsTUFBTSxFQUFFLFdBQVcsRUFBRSxnQkFBZ0IsQ0FBQztRQUNsRSxZQUFZLEVBQUUsS0FBSztLQUN0QjtJQUNELG1CQUFtQixFQUFFO1FBQ2pCLFNBQVMsRUFBRSxDQUFDLFdBQVcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsRUFBRSxFQUFFO1lBQ2pDLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLElBQUEsV0FBSSxFQUFDLGdCQUFnQixFQUFFLEdBQUcsQ0FBQztnQkFDakMsT0FBTyxFQUFFLEdBQUc7YUFDZixDQUFDO1FBQ04sQ0FBQyxDQUFDO1FBQ0YsT0FBTyxFQUFFLE9BQU87S0FDbkI7SUFDRCxpQkFBaUIsRUFBRSxDQUFDO1lBQ2hCLElBQUksRUFBRSxLQUFLO1lBQ1gsSUFBSSxFQUFFLEtBQUs7WUFDWCxvQkFBb0IsRUFBRSxLQUFLO1NBQzlCLENBQUM7Q0FDTCxDQUFDO0FBRUYsa0JBQWUsTUFBTSxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBJUGxhdGZvcm1CdWlsZFBsdWdpbkNvbmZpZyB9IGZyb20gJy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgR2xvYmFsUGF0aHMgfSBmcm9tICcuLi8uLi8uLi8uLi9nbG9iYWwnO1xuY29uc3QgUExBVEZPUk0gPSAnd2ViLWRlc2t0b3AnO1xuY29uc3QgYnVpbGRUZW1wbGF0ZURpciA9IGpvaW4oR2xvYmFsUGF0aHMuc3RhdGljRGlyLCBgYnVpbGQtdGVtcGxhdGVzLyR7UExBVEZPUk19YCk7XG5cbmNvbnN0IGNvbmZpZzogSVBsYXRmb3JtQnVpbGRQbHVnaW5Db25maWcgPSB7XG4gICAgZGlzcGxheU5hbWU6ICdpMThuOndlYi1kZXNrdG9wLnRpdGxlJyxcbiAgICBwbGF0Zm9ybVR5cGU6ICdIVE1MNScsXG4gICAgZG9jOiAnZWRpdG9yL3B1Ymxpc2gvcHVibGlzaC13ZWIuaHRtbCcsXG4gICAgb3B0aW9uczoge1xuICAgICAgICB1c2VXZWJHUFU6IHtcbiAgICAgICAgICAgIGxhYmVsOiAnV0VCR1BVJyxcbiAgICAgICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgICAgIGRlZmF1bHQ6IGZhbHNlLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdpMThuOndlYi1kZXNrdG9wLnRpcHMud2ViZ3B1JyxcbiAgICAgICAgICAgIGV4cGVyaW1lbnQ6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICAgIHJlc29sdXRpb246IHtcbiAgICAgICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICAgICAgbGFiZWw6ICdpMThuOndlYi1kZXNrdG9wLm9wdGlvbnMucmVzb2x1dGlvbicsXG4gICAgICAgICAgICBwcm9wZXJ0aWVzOiB7XG4gICAgICAgICAgICAgICAgZGVzaWduV2lkdGg6IHtcbiAgICAgICAgICAgICAgICAgICAgbGFiZWw6ICdpMThuOndlYi1kZXNrdG9wLm9wdGlvbnMuZGVzaWduX3dpZHRoJyxcbiAgICAgICAgICAgICAgICAgICAgdHlwZTogJ251bWJlcicsXG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHQ6IDEyODAsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICBkZXNpZ25IZWlnaHQ6IHtcbiAgICAgICAgICAgICAgICAgICAgbGFiZWw6ICdpMThuOndlYi1kZXNrdG9wLm9wdGlvbnMuZGVzaWduX2hlaWdodCcsXG4gICAgICAgICAgICAgICAgICAgIHR5cGU6ICdudW1iZXInLFxuICAgICAgICAgICAgICAgICAgICBkZWZhdWx0OiA5NjAsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBkZWZhdWx0OiB7XG4gICAgICAgICAgICAgICAgZGVzaWduV2lkdGg6IDEyODAsXG4gICAgICAgICAgICAgICAgZGVzaWduSGVpZ2h0OiA5NjAsXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgIH0sXG4gICAgY29tbW9uT3B0aW9uczoge1xuICAgICAgICBwb2x5ZmlsbHM6IHtcbiAgICAgICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgICAgICBhc3luY0Z1bmN0aW9uczogdHJ1ZSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIG5hdGl2ZUNvZGVCdW5kbGVNb2RlOiB7XG4gICAgICAgICAgICBkZWZhdWx0OiAnYm90aCcsXG4gICAgICAgIH0sXG4gICAgICAgIG92ZXJ3cml0ZVByb2plY3RTZXR0aW5nczoge1xuICAgICAgICAgICAgZGVmYXVsdDoge1xuICAgICAgICAgICAgICAgIGluY2x1ZGVNb2R1bGVzOiB7XG4gICAgICAgICAgICAgICAgICAgICdnZngtd2ViZ2wyJzogJ29uJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIGhvb2tzOiAnLi9ob29rcycsXG4gICAgdGV4dHVyZUNvbXByZXNzQ29uZmlnOiB7XG4gICAgICAgIHBsYXRmb3JtVHlwZTogJ3dlYicsXG4gICAgICAgIHN1cHBvcnQ6IHtcbiAgICAgICAgICAgIHJnYjogW10sXG4gICAgICAgICAgICByZ2JhOiBbXSxcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIGFzc2V0QnVuZGxlQ29uZmlnOiB7XG4gICAgICAgIHN1cHBvcnRlZENvbXByZXNzaW9uVHlwZXM6IFsnbm9uZScsICdtZXJnZV9kZXAnLCAnbWVyZ2VfYWxsX2pzb24nXSxcbiAgICAgICAgcGxhdGZvcm1UeXBlOiAnd2ViJyxcbiAgICB9LFxuICAgIGJ1aWxkVGVtcGxhdGVDb25maWc6IHtcbiAgICAgICAgdGVtcGxhdGVzOiBbJ2luZGV4LmVqcyddLm1hcCgodXJsKSA9PiB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHBhdGg6IGpvaW4oYnVpbGRUZW1wbGF0ZURpciwgdXJsKSxcbiAgICAgICAgICAgICAgICBkZXN0VXJsOiB1cmwsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9KSxcbiAgICAgICAgdmVyc2lvbjogJzEuMC4wJyxcbiAgICB9LFxuICAgIGN1c3RvbUJ1aWxkU3RhZ2VzOiBbe1xuICAgICAgICBob29rOiAncnVuJyxcbiAgICAgICAgbmFtZTogJ3J1bicsXG4gICAgICAgIHJlcXVpcmVkQnVpbGRPcHRpb25zOiBmYWxzZSxcbiAgICB9XSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IGNvbmZpZzsiXX0=