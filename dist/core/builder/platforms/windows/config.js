'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
const native_common_1 = require("../native-common");
const config = {
    ...native_common_1.commonOptions,
    displayName: 'Windows',
    platformType: 'WINDOWS',
    doc: 'editor/publish/windows/build-example-windows.html',
    commonOptions: {
        nativeCodeBundleMode: {
            default: 'wasm',
        },
    },
    verifyRuleMap: {
        executableName: {
            func: (str) => {
                // allow empty string
                return /^[0-9a-zA-Z_-]*$/.test(str);
            },
            message: 'Invalid executable name specified',
        },
    },
    options: {
        ...native_common_1.baseNativeCommonOptions,
        executableName: {
            label: 'i18n:windows.options.executable_name',
            type: 'string',
            default: '',
            verifyRules: ['executableName'],
        },
        renderBackEnd: {
            label: 'Render BackEnd',
            type: 'object',
            properties: {
                vulkan: {
                    label: 'Vulkan',
                    type: 'boolean',
                    default: false,
                },
                gles3: {
                    label: 'GLES3',
                    type: 'boolean',
                    default: true,
                },
                gles2: {
                    label: 'GLES2',
                    type: 'boolean',
                    default: true,
                },
            },
            default: {
                vulkan: false,
                gles3: true,
                gles2: true,
            },
        },
        targetPlatform: {
            label: 'i18n:windows.options.targetPlatform',
            type: 'enum',
            items: ['x64', 'x86'],
            default: 'x64',
        },
    },
    hooks: './hooks',
};
exports.default = config;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uZmlnLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYnVpbGRlci9wbGF0Zm9ybXMvd2luZG93cy9jb25maWcudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsWUFBWSxDQUFDOztBQUdiLG9EQUEwRTtBQUUxRSxNQUFNLE1BQU0sR0FBK0I7SUFDdkMsR0FBRyw2QkFBYTtJQUNoQixXQUFXLEVBQUUsU0FBUztJQUN0QixZQUFZLEVBQUUsU0FBUztJQUN2QixHQUFHLEVBQUUsbURBQW1EO0lBQ3hELGFBQWEsRUFBRTtRQUNYLG9CQUFvQixFQUFFO1lBQ2xCLE9BQU8sRUFBRSxNQUFNO1NBQ2xCO0tBQ0o7SUFDRCxhQUFhLEVBQUU7UUFDWCxjQUFjLEVBQUU7WUFDWixJQUFJLEVBQUUsQ0FBQyxHQUFXLEVBQUUsRUFBRTtnQkFDbEIscUJBQXFCO2dCQUNyQixPQUFPLGtCQUFrQixDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQztZQUN4QyxDQUFDO1lBQ0QsT0FBTyxFQUFFLG1DQUFtQztTQUMvQztLQUNKO0lBQ0QsT0FBTyxFQUFFO1FBQ0wsR0FBRyx1Q0FBdUI7UUFDMUIsY0FBYyxFQUFFO1lBQ1osS0FBSyxFQUFFLHNDQUFzQztZQUM3QyxJQUFJLEVBQUUsUUFBUTtZQUNkLE9BQU8sRUFBRSxFQUFFO1lBQ1gsV0FBVyxFQUFFLENBQUMsZ0JBQWdCLENBQUM7U0FDbEM7UUFDRCxhQUFhLEVBQUU7WUFDWCxLQUFLLEVBQUUsZ0JBQWdCO1lBQ3ZCLElBQUksRUFBRSxRQUFRO1lBQ2QsVUFBVSxFQUFFO2dCQUNSLE1BQU0sRUFBRTtvQkFDSixLQUFLLEVBQUUsUUFBUTtvQkFDZixJQUFJLEVBQUUsU0FBUztvQkFDZixPQUFPLEVBQUUsS0FBSztpQkFDakI7Z0JBQ0QsS0FBSyxFQUFFO29CQUNILEtBQUssRUFBRSxPQUFPO29CQUNkLElBQUksRUFBRSxTQUFTO29CQUNmLE9BQU8sRUFBRSxJQUFJO2lCQUNoQjtnQkFDRCxLQUFLLEVBQUU7b0JBQ0gsS0FBSyxFQUFFLE9BQU87b0JBQ2QsSUFBSSxFQUFFLFNBQVM7b0JBQ2YsT0FBTyxFQUFFLElBQUk7aUJBQ2hCO2FBQ0o7WUFDRCxPQUFPLEVBQUU7Z0JBQ0wsTUFBTSxFQUFFLEtBQUs7Z0JBQ2IsS0FBSyxFQUFFLElBQUk7Z0JBQ1gsS0FBSyxFQUFFLElBQUk7YUFDZDtTQUNKO1FBQ0QsY0FBYyxFQUFFO1lBQ1osS0FBSyxFQUFFLHFDQUFxQztZQUM1QyxJQUFJLEVBQUUsTUFBTTtZQUNaLEtBQUssRUFBRSxDQUFDLEtBQUssRUFBRSxLQUFLLENBQUM7WUFDckIsT0FBTyxFQUFFLEtBQUs7U0FDakI7S0FDSjtJQUNELEtBQUssRUFBRSxTQUFTO0NBQ25CLENBQUM7QUFFRixrQkFBZSxNQUFNLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB7IElQbGF0Zm9ybUJ1aWxkUGx1Z2luQ29uZmlnIH0gZnJvbSAnLi4vLi4vQHR5cGVzL3Byb3RlY3RlZCc7XG5pbXBvcnQgeyBjb21tb25PcHRpb25zLCBiYXNlTmF0aXZlQ29tbW9uT3B0aW9ucyB9IGZyb20gJy4uL25hdGl2ZS1jb21tb24nO1xuXG5jb25zdCBjb25maWc6IElQbGF0Zm9ybUJ1aWxkUGx1Z2luQ29uZmlnID0ge1xuICAgIC4uLmNvbW1vbk9wdGlvbnMsXG4gICAgZGlzcGxheU5hbWU6ICdXaW5kb3dzJyxcbiAgICBwbGF0Zm9ybVR5cGU6ICdXSU5ET1dTJyxcbiAgICBkb2M6ICdlZGl0b3IvcHVibGlzaC93aW5kb3dzL2J1aWxkLWV4YW1wbGUtd2luZG93cy5odG1sJyxcbiAgICBjb21tb25PcHRpb25zOiB7XG4gICAgICAgIG5hdGl2ZUNvZGVCdW5kbGVNb2RlOiB7XG4gICAgICAgICAgICBkZWZhdWx0OiAnd2FzbScsXG4gICAgICAgIH0sXG4gICAgfSxcbiAgICB2ZXJpZnlSdWxlTWFwOiB7XG4gICAgICAgIGV4ZWN1dGFibGVOYW1lOiB7XG4gICAgICAgICAgICBmdW5jOiAoc3RyOiBzdHJpbmcpID0+IHtcbiAgICAgICAgICAgICAgICAvLyBhbGxvdyBlbXB0eSBzdHJpbmdcbiAgICAgICAgICAgICAgICByZXR1cm4gL15bMC05YS16QS1aXy1dKiQvLnRlc3Qoc3RyKTtcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBtZXNzYWdlOiAnSW52YWxpZCBleGVjdXRhYmxlIG5hbWUgc3BlY2lmaWVkJyxcbiAgICAgICAgfSxcbiAgICB9LFxuICAgIG9wdGlvbnM6IHtcbiAgICAgICAgLi4uYmFzZU5hdGl2ZUNvbW1vbk9wdGlvbnMsXG4gICAgICAgIGV4ZWN1dGFibGVOYW1lOiB7XG4gICAgICAgICAgICBsYWJlbDogJ2kxOG46d2luZG93cy5vcHRpb25zLmV4ZWN1dGFibGVfbmFtZScsXG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlZmF1bHQ6ICcnLFxuICAgICAgICAgICAgdmVyaWZ5UnVsZXM6IFsnZXhlY3V0YWJsZU5hbWUnXSxcbiAgICAgICAgfSxcbiAgICAgICAgcmVuZGVyQmFja0VuZDoge1xuICAgICAgICAgICAgbGFiZWw6ICdSZW5kZXIgQmFja0VuZCcsXG4gICAgICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICAgICAgICB2dWxrYW46IHtcbiAgICAgICAgICAgICAgICAgICAgbGFiZWw6ICdWdWxrYW4nLFxuICAgICAgICAgICAgICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHQ6IGZhbHNlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgZ2xlczM6IHtcbiAgICAgICAgICAgICAgICAgICAgbGFiZWw6ICdHTEVTMycsXG4gICAgICAgICAgICAgICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgICAgICAgICAgICAgZGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGdsZXMyOiB7XG4gICAgICAgICAgICAgICAgICAgIGxhYmVsOiAnR0xFUzInLFxuICAgICAgICAgICAgICAgICAgICB0eXBlOiAnYm9vbGVhbicsXG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHQ6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBkZWZhdWx0OiB7XG4gICAgICAgICAgICAgICAgdnVsa2FuOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBnbGVzMzogdHJ1ZSxcbiAgICAgICAgICAgICAgICBnbGVzMjogdHJ1ZSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHRhcmdldFBsYXRmb3JtOiB7XG4gICAgICAgICAgICBsYWJlbDogJ2kxOG46d2luZG93cy5vcHRpb25zLnRhcmdldFBsYXRmb3JtJyxcbiAgICAgICAgICAgIHR5cGU6ICdlbnVtJyxcbiAgICAgICAgICAgIGl0ZW1zOiBbJ3g2NCcsICd4ODYnXSxcbiAgICAgICAgICAgIGRlZmF1bHQ6ICd4NjQnLFxuICAgICAgICB9LFxuICAgIH0sXG4gICAgaG9va3M6ICcuL2hvb2tzJyxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IGNvbmZpZzsiXX0=