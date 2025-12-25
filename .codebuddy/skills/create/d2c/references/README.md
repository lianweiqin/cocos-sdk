# Cocos CLI 项目参考文档

> 自动生成于 2025-12-25，由 project-info-generator 生成

## 文档索引

| 文档 | 用途 |
|------|------|
| [project-overview.md](./project-overview.md) | 项目概述、技术栈、目录结构 |
| [api-reference.md](./api-reference.md) | API 模块参考 |
| [commands-reference.md](./commands-reference.md) | CLI 命令参考 |
| [mcp-reference.md](./mcp-reference.md) | MCP Server 参考 |

## 项目简介

**Cocos CLI** 是一个用于 Cocos Engine 开发的命令行工具，提供：

- 🏗️ 项目管理：创建、导入、构建 Cocos 项目
- 📦 资源管理：资源导入/导出、批量处理
- ⚡ 构建系统：多平台构建支持
- 🎨 交互界面：向导式操作
- 🔌 MCP Server：AI 集成支持

## 快速参考

### 技术栈

- **运行环境**: Node.js 22.17.0
- **开发语言**: TypeScript 5.4.5
- **引擎版本**: Cocos Creator 4.0.0
- **MCP SDK**: @modelcontextprotocol/sdk 1.18.0

### 入口文件

- CLI 入口: `dist/cli.js`
- API 入口: `dist/index.js`
- MCP Server: `dist/mcp/start-server.js`
