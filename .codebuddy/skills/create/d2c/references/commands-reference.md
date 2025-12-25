# Cocos CLI 命令参考

## 命令概览

Cocos CLI 提供以下命令：

| 命令 | 描述 |
|------|------|
| `cocos create` | 创建新项目 |
| `cocos build` | 构建项目 |
| `cocos import` | 导入项目 |
| `cocos info` | 显示项目信息 |
| `cocos run` | 运行项目 |
| `cocos make` | 制作资源 |
| `cocos start-mcp-server` | 启动 MCP 服务器 |
| `cocos wizard` | 交互式向导 |

## 命令详情

### create - 创建项目

创建新的 Cocos 项目。

```bash
cocos create --project ./my-project [options]
```

**选项：**

| 选项 | 描述 |
|------|------|
| `--project, -p` | 项目路径 |
| `--template, -t` | 项目模板 |

### build - 构建项目

构建 Cocos 项目到目标平台。

```bash
cocos build --project ./my-project --platform web-desktop [options]
```

**选项：**

| 选项 | 描述 |
|------|------|
| `--project, -p` | 项目路径 |
| `--platform` | 目标平台 |
| `--debug` | 调试模式 |

**支持的平台：**

- `web-desktop` - Web 桌面端
- `web-mobile` - Web 移动端
- `android` - Android
- `ios` - iOS
- `mac` - macOS
- `windows` - Windows

### run - 运行项目

运行 Cocos 项目。

```bash
cocos run --project ./my-project [options]
```

### make - 制作资源

制作和处理项目资源。

```bash
cocos make --project ./my-project [options]
```

### start-mcp-server - 启动 MCP 服务器

启动 Model Context Protocol 服务器，用于 AI 集成。

```bash
cocos start-mcp-server --project ./my-project --port 9527
```

**选项：**

| 选项 | 描述 |
|------|------|
| `--project, -p` | 项目路径 |
| `--port` | 服务器端口（默认 9527） |

### wizard - 交互式向导

启动交互式向导界面。

```bash
cocos wizard
```

## 命令实现

命令实现位于 `dist/commands/` 目录：

| 文件 | 命令 |
|------|------|
| `create.js` | create 命令 |
| `build.js` | build 命令 |
| `run.js` | run 命令 |
| `make.js` | make 命令 |
| `mcp-server.js` | start-mcp-server 命令 |
| `base.js` | 命令基类 |
| `index.js` | 命令注册 |
