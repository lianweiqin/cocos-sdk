# Cocos CLI 项目概述

## 基本信息

| 属性 | 值 |
|------|-----|
| **项目名称** | cocos-cli |
| **版本** | 0.0.1-alpha.7 |
| **描述** | Cocos Creator CLI tool for project management and building |
| **许可证** | MIT |

## 技术栈

### 运行环境

| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 22.17.0 | 运行时环境 |
| TypeScript | 5.4.5 | 开发语言 |
| VSCode API | ^4.0.0 | 扩展集成 |

### 核心依赖

| 依赖 | 版本 | 用途 |
|------|------|------|
| @cocos/asset-db | ^3.0.0-alpha.7 | 资源数据库 |
| @cocos/ccbuild | 2.3.17 | 构建工具 |
| @cocos/quick-compiler | ^4.2.24 | 快速编译器 |
| @modelcontextprotocol/sdk | ^1.18.0 | MCP 协议支持 |
| commander | ^11.0.0 | CLI 框架 |
| express | ^5.1.0 | HTTP 服务器 |
| inquirer | ^12.10.0 | 交互式命令行 |

### 引擎模块

| 模块 | 版本 | 描述 |
|------|------|------|
| cocos-creator (engine) | 4.0.0 | Cocos Creator 引擎 |
| @base/cc (cc-module) | 1.0.0 | 引擎类型定义 |

## 目录结构

```
cocos-cli/
├── dist/                    # 编译输出
│   ├── cli.js              # CLI 入口
│   ├── index.js            # API 入口
│   ├── api/                # API 模块
│   │   ├── assets/         # 资源 API
│   │   ├── builder/        # 构建 API
│   │   ├── scene/          # 场景 API
│   │   └── project/        # 项目 API
│   ├── commands/           # CLI 命令
│   │   ├── build.js        # 构建命令
│   │   ├── create.js       # 创建命令
│   │   ├── make.js         # 制作命令
│   │   ├── run.js          # 运行命令
│   │   └── mcp-server.js   # MCP 服务器命令
│   ├── core/               # 核心模块
│   │   ├── assets/         # 资源管理
│   │   ├── builder/        # 构建系统
│   │   ├── engine/         # 引擎管理
│   │   ├── scene/          # 场景管理
│   │   └── scripting/      # 脚本系统
│   └── mcp/                # MCP 服务器
├── packages/               # 子包
│   ├── cc-module/          # 引擎类型模块
│   ├── engine/             # Cocos 引擎源码
│   └── engine-compiler/    # 引擎编译器
├── docs/                   # 文档
├── static/                 # 静态资源
├── workflow/               # 构建脚本
└── tests/                  # 测试
```

## 构建与运行

### 安装

```bash
npm run init
npm install
```

### 构建

```bash
npm run build
```

### 链接全局

```bash
npm link
```

### 常用命令

```bash
# 创建项目
cocos create --project ./my-project

# 构建项目
cocos build --project ./my-project --platform web-desktop

# 启动 MCP 服务器
cocos start-mcp-server --project ./my-project --port 9527

# 交互式向导
cocos wizard
```

## 模块说明

### packages/cc-module

引擎类型定义模块，提供 `cc` 命名空间的 TypeScript 类型支持。

- `cc.d.ts` - 引擎类型定义
- `loader.js` - 模块加载器
- `preload.js` - 预加载脚本

### packages/engine

Cocos Creator 4.0.0 引擎源码，包含：

- `cocos/` - 引擎核心代码
- `exports/` - 导出模块
- `native/` - 原生平台支持
- `pal/` - 平台抽象层

### packages/engine-compiler

引擎编译器，用于编译引擎模块：

- `compiler.ts` - 编译器核心
- `modules.ts` - 模块管理
