# Cocos CLI API 参考

## API 模块概览

Cocos CLI 提供了丰富的 API 用于程序化操作 Cocos 项目。

## 模块列表

### Assets API (`dist/api/assets/`)

资源管理 API，用于操作项目资源。

| 文件 | 描述 |
|------|------|
| `assets.js` | 资源操作核心 API |
| `schema.js` | 资源 Schema 定义 |

### Builder API (`dist/api/builder/`)

构建系统 API，用于项目构建。

| 文件 | 描述 |
|------|------|
| `builder.js` | 构建核心 API |
| `schema.js` | 构建配置 Schema |

### Scene API (`dist/api/scene/`)

场景管理 API，用于操作场景和节点。

| 文件 | 描述 |
|------|------|
| `scene.js` | 场景操作 API |
| `node.js` | 节点操作 API |
| `component.js` | 组件操作 API |
| `prefab.js` | 预制体操作 API |
| `schema.js` | 场景 Schema 定义 |

### Project API (`dist/api/project/`)

项目管理 API。

| 文件 | 描述 |
|------|------|
| `project.js` | 项目操作 API |

### Configuration API (`dist/api/configuration/`)

配置管理 API。

| 文件 | 描述 |
|------|------|
| `configuration.js` | 配置操作 API |

### System API (`dist/api/system/`)

系统级 API。

| 文件 | 描述 |
|------|------|
| `system.js` | 系统操作 API |
| `file-editor.js` | 文件编辑 API |

### Decorator API (`dist/api/decorator/`)

装饰器相关 API。

| 文件 | 描述 |
|------|------|
| `decorator.js` | 装饰器 API |

## 核心模块

### Core Assets (`dist/core/assets/`)

资源管理核心模块。

- `asset-config.js` - 资源配置
- `utils.js` - 资源工具函数
- `manager/` - 资源管理器

### Core Builder (`dist/core/builder/`)

构建系统核心模块。

- `index.js` - 构建入口
- `platforms/` - 平台支持
- `worker/` - 构建工作线程

### Core Engine (`dist/core/engine/`)

引擎管理核心模块。

- `index.js` - 引擎管理入口
- `editor-extends/` - 编辑器扩展
- `features/` - 功能模块

### Core Scene (`dist/core/scene/`)

场景管理核心模块。

- `index.js` - 场景管理入口
- `scene-configs.js` - 场景配置
- `main-process/` - 主进程
- `scene-process/` - 场景进程

### Core Scripting (`dist/core/scripting/`)

脚本系统核心模块。

- `index.js` - 脚本系统入口
- `language-service/` - 语言服务
- `packer-driver/` - 打包驱动
- `intelligence/` - 智能提示

## 使用示例

```typescript
// 导入 API
import { CocosAPI } from 'cocos-cli';

// 创建项目
await CocosAPI.project.create({
  path: './my-project',
  template: 'empty'
});

// 构建项目
await CocosAPI.builder.build({
  project: './my-project',
  platform: 'web-desktop'
});

// 操作资源
await CocosAPI.assets.import({
  project: './my-project',
  source: './assets/texture.png'
});
```
