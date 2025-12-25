'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const global_1 = require("../../../../global");
const PLATFORM = 'web-mobile';
const buildTemplateDir = (0, path_1.join)(global_1.GlobalPaths.staticDir, `build-templates/${PLATFORM}`);
const config = {
    displayName: 'i18n:web-mobile.title',
    platformType: 'HTML5',
    doc: 'editor/publish/publish-web.html',
    hooks: './hooks',
    textureCompressConfig: {
        platformType: 'web',
        support: {
            rgb: [
                'etc2_rgb',
                'etc1_rgb',
                'pvrtc_4bits_rgb',
                'pvrtc_2bits_rgb',
                'astc_4x4',
                'astc_5x5',
                'astc_6x6',
                'astc_8x8',
                'astc_10x5',
                'astc_10x10',
                'astc_12x12',
            ],
            rgba: [
                'etc2_rgba',
                'etc1_rgb_a',
                'pvrtc_4bits_rgb_a',
                'pvrtc_4bits_rgba',
                'pvrtc_2bits_rgb_a',
                'pvrtc_2bits_rgba',
                'astc_4x4',
                'astc_5x5',
                'astc_6x6',
                'astc_8x8',
                'astc_10x5',
                'astc_10x10',
                'astc_12x12',
            ],
        },
    },
    assetBundleConfig: {
        supportedCompressionTypes: ['none', 'merge_dep', 'merge_all_json'],
        platformType: 'web',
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
    options: {
        useWebGPU: {
            label: 'WEBGPU',
            type: 'boolean',
            default: false,
            description: 'i18n:web-mobile.tips.webgpu',
            experiment: true,
        },
        orientation: {
            label: 'i18n:web-mobile.options.orientation',
            default: 'auto',
            type: 'enum',
            items: ['auto', 'landscape', 'portrait'],
        },
        embedWebDebugger: {
            label: 'i18n:web-mobile.options.web_debugger',
            type: 'boolean',
            default: false,
        },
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uZmlnLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci9wbGF0Zm9ybXMvd2ViLW1vYmlsZS9jb25maWcudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOztBQUViLCtCQUE0QjtBQUU1QiwrQ0FBaUQ7QUFFakQsTUFBTSxRQUFRLEdBQUcsWUFBWSxDQUFDO0FBRTlCLE1BQU0sZ0JBQWdCLEdBQUcsSUFBQSxXQUFJLEVBQUMsb0JBQVcsQ0FBQyxTQUFTLEVBQUUsbUJBQW1CLFFBQVEsRUFBRSxDQUFDLENBQUM7QUFFcEYsTUFBTSxNQUFNLEdBQStCO0lBQ3ZDLFdBQVcsRUFBRSx1QkFBdUI7SUFDcEMsWUFBWSxFQUFFLE9BQU87SUFDckIsR0FBRyxFQUFFLGlDQUFpQztJQUN0QyxLQUFLLEVBQUUsU0FBUztJQUNoQixxQkFBcUIsRUFBRTtRQUNuQixZQUFZLEVBQUUsS0FBSztRQUNuQixPQUFPLEVBQUU7WUFDTCxHQUFHLEVBQUU7Z0JBQ0QsVUFBVTtnQkFDVixVQUFVO2dCQUNWLGlCQUFpQjtnQkFDakIsaUJBQWlCO2dCQUNqQixVQUFVO2dCQUNWLFVBQVU7Z0JBQ1YsVUFBVTtnQkFDVixVQUFVO2dCQUNWLFdBQVc7Z0JBQ1gsWUFBWTtnQkFDWixZQUFZO2FBQ2Y7WUFDRCxJQUFJLEVBQUU7Z0JBQ0YsV0FBVztnQkFDWCxZQUFZO2dCQUNaLG1CQUFtQjtnQkFDbkIsa0JBQWtCO2dCQUNsQixtQkFBbUI7Z0JBQ25CLGtCQUFrQjtnQkFDbEIsVUFBVTtnQkFDVixVQUFVO2dCQUNWLFVBQVU7Z0JBQ1YsVUFBVTtnQkFDVixXQUFXO2dCQUNYLFlBQVk7Z0JBQ1osWUFBWTthQUNmO1NBQ0o7S0FDSjtJQUNELGlCQUFpQixFQUFFO1FBQ2YseUJBQXlCLEVBQUUsQ0FBQyxNQUFNLEVBQUUsV0FBVyxFQUFFLGdCQUFnQixDQUFDO1FBQ2xFLFlBQVksRUFBRSxLQUFLO0tBQ3RCO0lBQ0QsYUFBYSxFQUFFO1FBQ1gsU0FBUyxFQUFFO1lBQ1AsT0FBTyxFQUFFO2dCQUNMLGNBQWMsRUFBRSxJQUFJO2FBQ3ZCO1NBQ0o7UUFDRCxvQkFBb0IsRUFBRTtZQUNsQixPQUFPLEVBQUUsTUFBTTtTQUNsQjtRQUNELHdCQUF3QixFQUFFO1lBQ3RCLE9BQU8sRUFBRTtnQkFDTCxjQUFjLEVBQUU7b0JBQ1osWUFBWSxFQUFFLElBQUk7aUJBQ3JCO2FBQ0o7U0FDSjtLQUNKO0lBQ0QsT0FBTyxFQUFFO1FBQ0wsU0FBUyxFQUFFO1lBQ1AsS0FBSyxFQUFFLFFBQVE7WUFDZixJQUFJLEVBQUUsU0FBUztZQUNmLE9BQU8sRUFBRSxLQUFLO1lBQ2QsV0FBVyxFQUFFLDZCQUE2QjtZQUMxQyxVQUFVLEVBQUUsSUFBSTtTQUNuQjtRQUNELFdBQVcsRUFBRTtZQUNULEtBQUssRUFBRSxxQ0FBcUM7WUFDNUMsT0FBTyxFQUFFLE1BQU07WUFDZixJQUFJLEVBQUUsTUFBTTtZQUNaLEtBQUssRUFBRSxDQUFDLE1BQU0sRUFBRSxXQUFXLEVBQUUsVUFBVSxDQUFDO1NBQzNDO1FBQ0QsZ0JBQWdCLEVBQUU7WUFDZCxLQUFLLEVBQUUsc0NBQXNDO1lBQzdDLElBQUksRUFBRSxTQUFTO1lBQ2YsT0FBTyxFQUFFLEtBQUs7U0FDakI7S0FDSjtJQUNELG1CQUFtQixFQUFFO1FBQ2pCLFNBQVMsRUFBRSxDQUFDLFdBQVcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsRUFBRSxFQUFFO1lBQ2pDLE9BQU87Z0JBQ0gsSUFBSSxFQUFFLElBQUEsV0FBSSxFQUFDLGdCQUFnQixFQUFFLEdBQUcsQ0FBQztnQkFDakMsT0FBTyxFQUFFLEdBQUc7YUFDZixDQUFDO1FBQ04sQ0FBQyxDQUFDO1FBQ0YsT0FBTyxFQUFFLE9BQU87S0FDbkI7SUFDRCxpQkFBaUIsRUFBRSxDQUFDO1lBQ2hCLElBQUksRUFBRSxLQUFLO1lBQ1gsSUFBSSxFQUFFLEtBQUs7WUFDWCxvQkFBb0IsRUFBRSxLQUFLO1NBQzlCLENBQUM7Q0FDTCxDQUFDO0FBRUYsa0JBQWUsTUFBTSxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG5pbXBvcnQgeyBqb2luIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBJUGxhdGZvcm1CdWlsZFBsdWdpbkNvbmZpZyB9IGZyb20gJy4uLy4uL0B0eXBlcy9wcm90ZWN0ZWQnO1xuaW1wb3J0IHsgR2xvYmFsUGF0aHMgfSBmcm9tICcuLi8uLi8uLi8uLi9nbG9iYWwnO1xuXG5jb25zdCBQTEFURk9STSA9ICd3ZWItbW9iaWxlJztcblxuY29uc3QgYnVpbGRUZW1wbGF0ZURpciA9IGpvaW4oR2xvYmFsUGF0aHMuc3RhdGljRGlyLCBgYnVpbGQtdGVtcGxhdGVzLyR7UExBVEZPUk19YCk7XG5cbmNvbnN0IGNvbmZpZzogSVBsYXRmb3JtQnVpbGRQbHVnaW5Db25maWcgPSB7XG4gICAgZGlzcGxheU5hbWU6ICdpMThuOndlYi1tb2JpbGUudGl0bGUnLFxuICAgIHBsYXRmb3JtVHlwZTogJ0hUTUw1JyxcbiAgICBkb2M6ICdlZGl0b3IvcHVibGlzaC9wdWJsaXNoLXdlYi5odG1sJyxcbiAgICBob29rczogJy4vaG9va3MnLFxuICAgIHRleHR1cmVDb21wcmVzc0NvbmZpZzoge1xuICAgICAgICBwbGF0Zm9ybVR5cGU6ICd3ZWInLFxuICAgICAgICBzdXBwb3J0OiB7XG4gICAgICAgICAgICByZ2I6IFtcbiAgICAgICAgICAgICAgICAnZXRjMl9yZ2InLFxuICAgICAgICAgICAgICAgICdldGMxX3JnYicsXG4gICAgICAgICAgICAgICAgJ3B2cnRjXzRiaXRzX3JnYicsXG4gICAgICAgICAgICAgICAgJ3B2cnRjXzJiaXRzX3JnYicsXG4gICAgICAgICAgICAgICAgJ2FzdGNfNHg0JyxcbiAgICAgICAgICAgICAgICAnYXN0Y181eDUnLFxuICAgICAgICAgICAgICAgICdhc3RjXzZ4NicsXG4gICAgICAgICAgICAgICAgJ2FzdGNfOHg4JyxcbiAgICAgICAgICAgICAgICAnYXN0Y18xMHg1JyxcbiAgICAgICAgICAgICAgICAnYXN0Y18xMHgxMCcsXG4gICAgICAgICAgICAgICAgJ2FzdGNfMTJ4MTInLFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIHJnYmE6IFtcbiAgICAgICAgICAgICAgICAnZXRjMl9yZ2JhJyxcbiAgICAgICAgICAgICAgICAnZXRjMV9yZ2JfYScsXG4gICAgICAgICAgICAgICAgJ3B2cnRjXzRiaXRzX3JnYl9hJyxcbiAgICAgICAgICAgICAgICAncHZydGNfNGJpdHNfcmdiYScsXG4gICAgICAgICAgICAgICAgJ3B2cnRjXzJiaXRzX3JnYl9hJyxcbiAgICAgICAgICAgICAgICAncHZydGNfMmJpdHNfcmdiYScsXG4gICAgICAgICAgICAgICAgJ2FzdGNfNHg0JyxcbiAgICAgICAgICAgICAgICAnYXN0Y181eDUnLFxuICAgICAgICAgICAgICAgICdhc3RjXzZ4NicsXG4gICAgICAgICAgICAgICAgJ2FzdGNfOHg4JyxcbiAgICAgICAgICAgICAgICAnYXN0Y18xMHg1JyxcbiAgICAgICAgICAgICAgICAnYXN0Y18xMHgxMCcsXG4gICAgICAgICAgICAgICAgJ2FzdGNfMTJ4MTInLFxuICAgICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIGFzc2V0QnVuZGxlQ29uZmlnOiB7XG4gICAgICAgIHN1cHBvcnRlZENvbXByZXNzaW9uVHlwZXM6IFsnbm9uZScsICdtZXJnZV9kZXAnLCAnbWVyZ2VfYWxsX2pzb24nXSxcbiAgICAgICAgcGxhdGZvcm1UeXBlOiAnd2ViJyxcbiAgICB9LFxuICAgIGNvbW1vbk9wdGlvbnM6IHtcbiAgICAgICAgcG9seWZpbGxzOiB7XG4gICAgICAgICAgICBkZWZhdWx0OiB7XG4gICAgICAgICAgICAgICAgYXN5bmNGdW5jdGlvbnM6IHRydWUsXG4gICAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICBuYXRpdmVDb2RlQnVuZGxlTW9kZToge1xuICAgICAgICAgICAgZGVmYXVsdDogJ2JvdGgnLFxuICAgICAgICB9LFxuICAgICAgICBvdmVyd3JpdGVQcm9qZWN0U2V0dGluZ3M6IHtcbiAgICAgICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICAgICAgICBpbmNsdWRlTW9kdWxlczoge1xuICAgICAgICAgICAgICAgICAgICAnZ2Z4LXdlYmdsMic6ICdvbicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgfSxcbiAgICBvcHRpb25zOiB7XG4gICAgICAgIHVzZVdlYkdQVToge1xuICAgICAgICAgICAgbGFiZWw6ICdXRUJHUFUnLFxuICAgICAgICAgICAgdHlwZTogJ2Jvb2xlYW4nLFxuICAgICAgICAgICAgZGVmYXVsdDogZmFsc2UsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ2kxOG46d2ViLW1vYmlsZS50aXBzLndlYmdwdScsXG4gICAgICAgICAgICBleHBlcmltZW50OiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgICBvcmllbnRhdGlvbjoge1xuICAgICAgICAgICAgbGFiZWw6ICdpMThuOndlYi1tb2JpbGUub3B0aW9ucy5vcmllbnRhdGlvbicsXG4gICAgICAgICAgICBkZWZhdWx0OiAnYXV0bycsXG4gICAgICAgICAgICB0eXBlOiAnZW51bScsXG4gICAgICAgICAgICBpdGVtczogWydhdXRvJywgJ2xhbmRzY2FwZScsICdwb3J0cmFpdCddLFxuICAgICAgICB9LFxuICAgICAgICBlbWJlZFdlYkRlYnVnZ2VyOiB7XG4gICAgICAgICAgICBsYWJlbDogJ2kxOG46d2ViLW1vYmlsZS5vcHRpb25zLndlYl9kZWJ1Z2dlcicsXG4gICAgICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgICAgICAgICBkZWZhdWx0OiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIGJ1aWxkVGVtcGxhdGVDb25maWc6IHtcbiAgICAgICAgdGVtcGxhdGVzOiBbJ2luZGV4LmVqcyddLm1hcCgodXJsKSA9PiB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHBhdGg6IGpvaW4oYnVpbGRUZW1wbGF0ZURpciwgdXJsKSxcbiAgICAgICAgICAgICAgICBkZXN0VXJsOiB1cmwsXG4gICAgICAgICAgICB9O1xuICAgICAgICB9KSxcbiAgICAgICAgdmVyc2lvbjogJzEuMC4wJyxcbiAgICB9LFxuICAgIGN1c3RvbUJ1aWxkU3RhZ2VzOiBbe1xuICAgICAgICBob29rOiAncnVuJyxcbiAgICAgICAgbmFtZTogJ3J1bicsXG4gICAgICAgIHJlcXVpcmVkQnVpbGRPcHRpb25zOiBmYWxzZSxcbiAgICB9XSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IGNvbmZpZzsiXX0=