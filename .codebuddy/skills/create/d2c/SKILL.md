# Cocos CLI D2C Skill

## 🎯 核心定位

为 Cocos CLI 项目提供 Design to Code 支持，帮助快速生成符合项目规范的代码。

## 📋 项目信息

| 属性 | 值 |
|------|-----|
| **项目名称** | cocos-cli |
| **版本** | 0.0.1-alpha.7 |
| **类型** | CLI 工具 / VSCode 扩展 / MCP Server |
| **运行环境** | Node.js 22.17.0 |
| **开发语言** | TypeScript 5.4.5 |

## 🛠️ 技术栈

### 核心依赖

| 依赖 | 版本 | 用途 |
|------|------|------|
| TypeScript | 5.4.5 | 开发语言 |
| commander | ^11.0.0 | CLI 框架 |
| express | ^5.1.0 | HTTP 服务器 |
| inquirer | ^12.10.0 | 交互式命令行 |
| @modelcontextprotocol/sdk | ^1.18.0 | MCP 协议支持 |

### Cocos 相关

| 依赖 | 版本 | 用途 |
|------|------|------|
| @cocos/asset-db | ^3.0.0-alpha.7 | 资源数据库 |
| @cocos/ccbuild | 2.3.17 | 构建工具 |
| @cocos/quick-compiler | ^4.2.24 | 快速编译器 |
| cocos-creator (engine) | 4.0.0 | Cocos 引擎 |

## 📁 项目结构

```
cocos-cli/
├── dist/                    # 编译输出
│   ├── cli.js              # CLI 入口
│   ├── index.js            # API 入口
│   ├── api/                # API 模块
│   ├── commands/           # CLI 命令
│   ├── core/               # 核心模块
│   └── mcp/                # MCP 服务器
├── packages/               # 子包
│   ├── cc-module/          # 引擎类型模块
│   ├── engine/             # Cocos 引擎源码
│   └── engine-compiler/    # 引擎编译器
├── docs/                   # 文档
├── workflow/               # 构建脚本
└── tests/                  # 测试
```

## 🔧 代码生成规范

### TypeScript 规范

1. **严格类型**: 使用严格的 TypeScript 类型
2. **模块化**: 遵循 ES Module 规范
3. **命名规范**:
   - 类名: PascalCase
   - 函数/变量: camelCase
   - 常量: UPPER_SNAKE_CASE
   - 文件名: kebab-case

### 目录规范

| 类型 | 路径 |
|------|------|
| API 模块 | `src/api/` |
| CLI 命令 | `src/commands/` |
| 核心模块 | `src/core/` |
| 类型定义 | `src/*/@types/` |

### 代码风格

```typescript
// 导入顺序: Node 内置 -> 第三方 -> 本地
import * as fs from 'fs';
import * as path from 'path';

import { Command } from 'commander';
import chalk from 'chalk';

import { ProjectManager } from '../core/project-manager';
import type { BuildOptions } from './@types';

// 使用 async/await
async function buildProject(options: BuildOptions): Promise<void> {
  // 实现
}

// 导出
export { buildProject };
```

## 📚 参考文档

项目参考文档位于 `references/` 目录：

- [README.md](./references/README.md) - 文档索引
- [project-overview.md](./references/project-overview.md) - 项目概述
- [api-reference.md](./references/api-reference.md) - API 参考
- [commands-reference.md](./references/commands-reference.md) - 命令参考
- [mcp-reference.md](./references/mcp-reference.md) - MCP 参考

## 🚀 快速参考

### 常用命令

```bash
# 构建
npm run build

# 测试
npm test

# 启动 MCP 调试
npm run start:mcp-debug

# CLI 调用
npm run cli -- <command>
```

### 入口文件

| 用途 | 路径 |
|------|------|
| CLI 入口 | `dist/cli.js` |
| API 入口 | `dist/index.js` |
| MCP Server | `dist/mcp/start-server.js` |

---

*文档生成时间: 2025-12-25*
*生成工具: project-info-generator*
