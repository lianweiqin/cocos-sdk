"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildCommand = void 0;
const chalk_1 = __importDefault(require("chalk"));
const base_1 = require("./base");
const fs_extra_1 = require("fs-extra");
/**
 * Build 命令类
 */
class BuildCommand extends base_1.BaseCommand {
    register() {
        this.program
            .command('build')
            .description('Build a Cocos project')
            .requiredOption('-j, --project <path>', 'Path to the Cocos project (required)')
            .requiredOption('-p, --platform <platform>', 'Target platform (web-desktop, web-mobile, android, ios, etc.)')
            .option('-c,--build-config <path>', 'Specify build config file path')
            .action(async (options) => {
            try {
                const resolvedPath = this.validateProjectPath(options.project);
                if (options.buildConfig) {
                    if (!(0, fs_extra_1.existsSync)(options.buildConfig)) {
                        console.error(`config: ${options.buildConfig} is not exist!`);
                        process.exit(34 /* BuildExitCode.BUILD_FAILED */);
                    }
                    console.debug(`Read config from path ${options.buildConfig}...`);
                    let data = (0, fs_extra_1.readJSONSync)(options.buildConfig);
                    // 功能点：options 传递的值，允许覆盖配置文件内的同属性值
                    data = Object.assign(data, options);
                    // 避免修改原始 options
                    Object.assign(options, data);
                    // 移除旧的 key 方便和 configPath 未读取的情况做区分
                    delete options.buildConfig;
                }
                const { CocosAPI } = await Promise.resolve().then(() => __importStar(require('../api/index')));
                const result = await CocosAPI.buildProject(resolvedPath, options.platform, options);
                if (result.code === 0 /* BuildExitCode.BUILD_SUCCESS */) {
                    console.log(chalk_1.default.green('✓ Build completed successfully! Build Dest: ' + result.dest));
                }
                else {
                    console.error(chalk_1.default.red('✗ Build failed!'));
                }
                process.exit(result.code);
            }
            catch (error) {
                console.error(chalk_1.default.red('Failed to build project:'), error);
                process.exit(1);
            }
        });
    }
}
exports.BuildCommand = BuildCommand;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVpbGQuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29tbWFuZHMvYnVpbGQudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsa0RBQTBCO0FBQzFCLGlDQUFtRDtBQUVuRCx1Q0FBb0Q7QUFFcEQ7O0dBRUc7QUFDSCxNQUFhLFlBQWEsU0FBUSxrQkFBVztJQUN6QyxRQUFRO1FBQ0osSUFBSSxDQUFDLE9BQU87YUFDUCxPQUFPLENBQUMsT0FBTyxDQUFDO2FBQ2hCLFdBQVcsQ0FBQyx1QkFBdUIsQ0FBQzthQUNwQyxjQUFjLENBQUMsc0JBQXNCLEVBQUUsc0NBQXNDLENBQUM7YUFDOUUsY0FBYyxDQUFDLDJCQUEyQixFQUFFLCtEQUErRCxDQUFDO2FBQzVHLE1BQU0sQ0FBQywwQkFBMEIsRUFBRSxnQ0FBZ0MsQ0FBQzthQUNwRSxNQUFNLENBQUMsS0FBSyxFQUFFLE9BQVksRUFBRSxFQUFFO1lBQzNCLElBQUksQ0FBQztnQkFDRCxNQUFNLFlBQVksR0FBRyxJQUFJLENBQUMsbUJBQW1CLENBQUMsT0FBTyxDQUFDLE9BQU8sQ0FBQyxDQUFDO2dCQUUvRCxJQUFJLE9BQU8sQ0FBQyxXQUFXLEVBQUUsQ0FBQztvQkFDdEIsSUFBSSxDQUFDLElBQUEscUJBQVUsRUFBQyxPQUFPLENBQUMsV0FBVyxDQUFDLEVBQUUsQ0FBQzt3QkFDbkMsT0FBTyxDQUFDLEtBQUssQ0FBQyxXQUFXLE9BQU8sQ0FBQyxXQUFXLGdCQUFnQixDQUFDLENBQUM7d0JBQzlELE9BQU8sQ0FBQyxJQUFJLHFDQUE0QixDQUFDO29CQUM3QyxDQUFDO29CQUNELE9BQU8sQ0FBQyxLQUFLLENBQUMseUJBQXlCLE9BQU8sQ0FBQyxXQUFXLEtBQUssQ0FBQyxDQUFDO29CQUNqRSxJQUFJLElBQUksR0FBRyxJQUFBLHVCQUFZLEVBQUMsT0FBTyxDQUFDLFdBQVcsQ0FBQyxDQUFDO29CQUM3QyxrQ0FBa0M7b0JBQ2xDLElBQUksR0FBRyxNQUFNLENBQUMsTUFBTSxDQUFDLElBQUksRUFBRSxPQUFPLENBQUMsQ0FBQztvQkFDcEMsaUJBQWlCO29CQUNqQixNQUFNLENBQUMsTUFBTSxDQUFDLE9BQU8sRUFBRSxJQUFJLENBQUMsQ0FBQztvQkFDN0Isb0NBQW9DO29CQUNwQyxPQUFPLE9BQU8sQ0FBQyxXQUFXLENBQUM7Z0JBQy9CLENBQUM7Z0JBQ0QsTUFBTSxFQUFFLFFBQVEsRUFBRSxHQUFHLHdEQUFhLGNBQWMsR0FBQyxDQUFDO2dCQUNsRCxNQUFNLE1BQU0sR0FBRyxNQUFNLFFBQVEsQ0FBQyxZQUFZLENBQUMsWUFBWSxFQUFFLE9BQU8sQ0FBQyxRQUFRLEVBQUUsT0FBTyxDQUFDLENBQUM7Z0JBQ3BGLElBQUksTUFBTSxDQUFDLElBQUksd0NBQWdDLEVBQUUsQ0FBQztvQkFDOUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxlQUFLLENBQUMsS0FBSyxDQUFDLDhDQUE4QyxHQUFHLE1BQU0sQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDO2dCQUMzRixDQUFDO3FCQUFNLENBQUM7b0JBQ0osT0FBTyxDQUFDLEtBQUssQ0FBQyxlQUFLLENBQUMsR0FBRyxDQUFDLGlCQUFpQixDQUFDLENBQUMsQ0FBQztnQkFDaEQsQ0FBQztnQkFDRCxPQUFPLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUM5QixDQUFDO1lBQUMsT0FBTyxLQUFLLEVBQUUsQ0FBQztnQkFDYixPQUFPLENBQUMsS0FBSyxDQUFDLGVBQUssQ0FBQyxHQUFHLENBQUMsMEJBQTBCLENBQUMsRUFBRSxLQUFLLENBQUMsQ0FBQztnQkFDNUQsT0FBTyxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUNwQixDQUFDO1FBQ0wsQ0FBQyxDQUFDLENBQUM7SUFDWCxDQUFDO0NBQ0o7QUF4Q0Qsb0NBd0NDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IGNoYWxrIGZyb20gJ2NoYWxrJztcbmltcG9ydCB7IEJhc2VDb21tYW5kLCBDb21tYW5kVXRpbHMgfSBmcm9tICcuL2Jhc2UnO1xuaW1wb3J0IHsgSUJ1aWxkQ29tbWFuZE9wdGlvbiwgQnVpbGRFeGl0Q29kZSB9IGZyb20gJy4uL2NvcmUvYnVpbGRlci9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IGV4aXN0c1N5bmMsIHJlYWRKU09OU3luYyB9IGZyb20gJ2ZzLWV4dHJhJztcblxuLyoqXG4gKiBCdWlsZCDlkb3ku6TnsbtcbiAqL1xuZXhwb3J0IGNsYXNzIEJ1aWxkQ29tbWFuZCBleHRlbmRzIEJhc2VDb21tYW5kIHtcbiAgICByZWdpc3RlcigpOiB2b2lkIHtcbiAgICAgICAgdGhpcy5wcm9ncmFtXG4gICAgICAgICAgICAuY29tbWFuZCgnYnVpbGQnKVxuICAgICAgICAgICAgLmRlc2NyaXB0aW9uKCdCdWlsZCBhIENvY29zIHByb2plY3QnKVxuICAgICAgICAgICAgLnJlcXVpcmVkT3B0aW9uKCctaiwgLS1wcm9qZWN0IDxwYXRoPicsICdQYXRoIHRvIHRoZSBDb2NvcyBwcm9qZWN0IChyZXF1aXJlZCknKVxuICAgICAgICAgICAgLnJlcXVpcmVkT3B0aW9uKCctcCwgLS1wbGF0Zm9ybSA8cGxhdGZvcm0+JywgJ1RhcmdldCBwbGF0Zm9ybSAod2ViLWRlc2t0b3AsIHdlYi1tb2JpbGUsIGFuZHJvaWQsIGlvcywgZXRjLiknKVxuICAgICAgICAgICAgLm9wdGlvbignLWMsLS1idWlsZC1jb25maWcgPHBhdGg+JywgJ1NwZWNpZnkgYnVpbGQgY29uZmlnIGZpbGUgcGF0aCcpXG4gICAgICAgICAgICAuYWN0aW9uKGFzeW5jIChvcHRpb25zOiBhbnkpID0+IHtcbiAgICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCByZXNvbHZlZFBhdGggPSB0aGlzLnZhbGlkYXRlUHJvamVjdFBhdGgob3B0aW9ucy5wcm9qZWN0KTtcblxuICAgICAgICAgICAgICAgICAgICBpZiAob3B0aW9ucy5idWlsZENvbmZpZykge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCFleGlzdHNTeW5jKG9wdGlvbnMuYnVpbGRDb25maWcpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgY29uZmlnOiAke29wdGlvbnMuYnVpbGRDb25maWd9IGlzIG5vdCBleGlzdCFgKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBwcm9jZXNzLmV4aXQoQnVpbGRFeGl0Q29kZS5CVUlMRF9GQUlMRUQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZyhgUmVhZCBjb25maWcgZnJvbSBwYXRoICR7b3B0aW9ucy5idWlsZENvbmZpZ30uLi5gKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxldCBkYXRhID0gcmVhZEpTT05TeW5jKG9wdGlvbnMuYnVpbGRDb25maWcpO1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8g5Yqf6IO954K577yab3B0aW9ucyDkvKDpgJLnmoTlgLzvvIzlhYHorrjopobnm5bphY3nva7mlofku7blhoXnmoTlkIzlsZ7mgKflgLxcbiAgICAgICAgICAgICAgICAgICAgICAgIGRhdGEgPSBPYmplY3QuYXNzaWduKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8g6YG/5YWN5L+u5pS55Y6f5aeLIG9wdGlvbnNcbiAgICAgICAgICAgICAgICAgICAgICAgIE9iamVjdC5hc3NpZ24ob3B0aW9ucywgZGF0YSk7XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyDnp7vpmaTml6fnmoQga2V5IOaWueS+v+WSjCBjb25maWdQYXRoIOacquivu+WPlueahOaDheWGteWBmuWMuuWIhlxuICAgICAgICAgICAgICAgICAgICAgICAgZGVsZXRlIG9wdGlvbnMuYnVpbGRDb25maWc7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgeyBDb2Nvc0FQSSB9ID0gYXdhaXQgaW1wb3J0KCcuLi9hcGkvaW5kZXgnKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgQ29jb3NBUEkuYnVpbGRQcm9qZWN0KHJlc29sdmVkUGF0aCwgb3B0aW9ucy5wbGF0Zm9ybSwgb3B0aW9ucyk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChyZXN1bHQuY29kZSA9PT0gQnVpbGRFeGl0Q29kZS5CVUlMRF9TVUNDRVNTKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhjaGFsay5ncmVlbign4pyTIEJ1aWxkIGNvbXBsZXRlZCBzdWNjZXNzZnVsbHkhIEJ1aWxkIERlc3Q6ICcgKyByZXN1bHQuZGVzdCkpO1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihjaGFsay5yZWQoJ+KclyBCdWlsZCBmYWlsZWQhJykpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIHByb2Nlc3MuZXhpdChyZXN1bHQuY29kZSk7XG4gICAgICAgICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihjaGFsay5yZWQoJ0ZhaWxlZCB0byBidWlsZCBwcm9qZWN0OicpLCBlcnJvcik7XG4gICAgICAgICAgICAgICAgICAgIHByb2Nlc3MuZXhpdCgxKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICB9XG59XG4iXX0=