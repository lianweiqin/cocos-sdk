# Cocos CLI MCP Server 参考

## 概述

Cocos CLI 内置 MCP (Model Context Protocol) 服务器，支持 AI 工具集成。

## 启动服务器

```bash
cocos start-mcp-server --project ./my-project --port 9527
```

## MCP 模块

MCP 相关代码位于 `dist/mcp/` 目录：

| 文件 | 描述 |
|------|------|
| `start-server.js` | 服务器启动入口 |
| `mcp.middleware.js` | MCP 中间件 |
| `resources.js` | 资源定义 |

## VSCode 扩展集成

Cocos CLI 作为 VSCode 扩展提供 MCP Server Definition Provider：

```json
{
  "contributes": {
    "mcpServerDefinitionProviders": [
      {
        "id": "cocos-cli-mcp-provider",
        "label": "Cocos CLI MCP Provider"
      }
    ]
  }
}
```

## MCP 功能

MCP 服务器提供以下功能：

### 项目管理

- 创建项目
- 导入项目
- 获取项目信息

### 资源操作

- 导入资源
- 导出资源
- 查询资源

### 场景操作

- 创建场景
- 编辑节点
- 添加组件

### 构建操作

- 构建项目
- 获取构建状态

## 使用示例

### 通过 MCP Inspector 调试

```bash
# 启动 MCP 服务器
cocos start-mcp-server --project ./my-project

# 另一个终端启动 Inspector
npm run start:mcp-inspector
```

### 集成到 AI 工具

MCP 服务器遵循 Model Context Protocol 标准，可与支持 MCP 的 AI 工具集成：

- Claude Desktop
- VSCode Copilot
- 其他 MCP 兼容工具

## 依赖

MCP 功能依赖：

- `@modelcontextprotocol/sdk` ^1.18.0
- `express` ^5.1.0
- `socket.io` ^4.8.1
