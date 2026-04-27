# Pull Request Description | PR 描述

## Summary | 概述
Adds a `.gitignore` file to the cocos-cli project to properly ignore common files and directories that shouldn't be tracked in Git.

为 cocos-cli 项目添加 `.gitignore` 文件，以正确忽略不应在 Git 中跟踪的常见文件和目录。

## Changes Made | 变更内容
- Added `.gitignore` file with rules for:
  - Node.js dependencies (`node_modules/`)
  - Build output (`dist/`, `build/`)
  - TypeScript build info (`*.tsbuildinfo`)
  - IDE files (`.vscode/`, `.idea/`)
  - Temporary files, logs, and cache
  - Cocos Creator specific files (`writablePath/`)

- 添加了 `.gitignore` 文件，包含以下规则：
  - Node.js 依赖（`node_modules/`）
  - 构建输出（`dist/`, `build/`）
  - TypeScript 构建信息（`*.tsbuildinfo`）
  - IDE 文件（`.vscode/`, `.idea/`）
  - 临时文件、日志和缓存
  - Cocos Creator 特定文件（`writablePath/`）

## Why This Change | 为什么需要这个变更
The project previously did not have a `.gitignore` file, which could lead to accidental tracking of large dependency directories, build artifacts, and IDE-specific files. This improves repository hygiene and prevents unnecessary bloat.

项目之前没有 `.gitignore` 文件，这可能导致意外跟踪大型依赖目录、构建产物和 IDE 特定文件。这将改善仓库整洁度，防止不必要的体积膨胀。

## Testing | 测试
- ✅ .gitignore file is properly formatted
- ✅ All standard Node.js and Cocos Creator related paths are ignored
- ✅ Commit message follows Conventional Commits standards

- ✅ .gitignore 文件格式正确
- ✅ 所有标准 Node.js 和 Cocos Creator 相关路径都已被忽略
- ✅ 提交信息遵循 Conventional Commits 标准
