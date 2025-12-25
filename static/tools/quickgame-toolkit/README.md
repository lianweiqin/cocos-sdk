# `@oppo-minigame/cli`

> 为开发者提供的打包 OPPO 小游戏的工具, 打包前请查看[详细教程](https://activity-cdo.heytapimage.com/cdo-activity/static/201810/26/quickgame/documentation/#/games/quickgame)

安装 [@oppo-minigame/cli](https://www.npmjs.com/package/@oppo-minigame/cli) 后，便可使用 `quickgame` 命令。安装方法如下：

```bash
npm install -g @oppo-minigame/cli
```

## 使用

```bash
quickgame <command> [env] [-q] [-V] [-d <pub dir>] [--no-build-js] [--help] 
```

## 参数

### `command`

打包命令，可选列表如下：

|command|说明|
|:--|:--|
|pack|打包成标准小游戏工程|
|subpack|分包打包|

### `env`

打包rpk的签名版本。默认为 debug 版本，指定为 `release` 即可打包 release 版本的签名

### `-m <mode>`

生成 wasm 文件的模式 debug|optimize，默认为 debug，即调试模式，`command` 为 `wasm` 时才支持。具体说明可查看[webAssembly](https://activity-cdo.heytapimage.com/cdo-activity/static/201810/26/quickgame/documentation/#/platform-tool/webAssembly)

### `-q`

生成本地二维码。该功能需要打包工具版本在`1.0.6`及以上，调试器版本在`3.9.1`及以上

### `-V`

显示打包工具版本

### `-d <pub dir>`

指定 release 文件夹，默认为当前文件夹。`command` 为 `pack` 时才支持

### `--no-build-js`

是否构建JS文件。`command` 为 `subpack` 时才支持

### `--help`

是否打开命令配置详情指示

## 示例

```js
// 打包用于测试的 rpk
quickgame pack
// 打包 release 签名的 rpk
quickgame pack release

// 分包打包用于测试的 rpk    
quickgame subpack            
// 分包打包 release 签名的 rpk
quickgame subpack release

// 打二维码，用于扫码调试安装
quickgame pack -q
// 分包打包
quickgame subpack -q
// 若要打 release 签名，加上 release 即可
quickgame pack release -q

// 自动转换 ts 为 wasm 文件并自动加载 wasm 文件
quickgame wasm -m debug
```
