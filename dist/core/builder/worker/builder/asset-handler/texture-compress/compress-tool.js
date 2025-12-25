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
exports.compressJpgAndPng = compressJpgAndPng;
exports.compressWebp = compressWebp;
exports.compressPVR = compressPVR;
exports.compressEtc = compressEtc;
exports.compressAstc = compressAstc;
exports.getCompressFunc = getCompressFunc;
exports.compressCustomFormat = compressCustomFormat;
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const Path = __importStar(require("path"));
const utils_1 = require("./utils");
const utils_2 = require("../../utils");
const i18n_1 = __importDefault(require("../../../../../base/i18n"));
const global_1 = require("../../../../../../global");
const utils_3 = __importDefault(require("../../../../../base/utils"));
const builder_config_1 = require("../../../../share/builder-config");
const Sharp = require('sharp');
/**
 * 压缩 jpg png
 * @param {string} option 参数
 * @param {object} format 图片格式类型以及对应质量
 */
async function compressJpgAndPng(option) {
    return new Promise((resolve, reject) => {
        let img = Sharp(option.src);
        if (option.format === 'png') {
            img = img.png({
                quality: option.compressOptions.quality || 100,
            });
        }
        else {
            img = img.jpeg({
                quality: option.compressOptions.quality || 100,
            });
        }
        // 工具可能不会自动生成输出目录文件夹
        (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(option.dest));
        img.toFile(option.dest)
            .then(() => {
            resolve();
        })
            .catch((err) => {
            reject(err);
        });
    });
}
/**
 * 压缩 webp 格式图片
 * @param {string} option
 * @param {object} format
 */
async function compressWebp(option) {
    const { src, dest, format, compressOptions } = option;
    // 工具可能不会自动生成输出目录文件夹
    (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(dest));
    console.debug('start compress webp', src, dest, format);
    let webpTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/libwebp_darwin/bin/cwebp');
    if (process.platform === 'win32') {
        webpTool = Path.join(global_1.GlobalPaths.staticDir, 'libwebp_win32/bin/cwebp.exe');
    }
    const args = [src, '-o', dest, '-q', String(compressOptions.quality), '-quiet', '-exact'];
    console.debug(`webp compress command : ${webpTool} ${args.join(' ')}`);
    await (0, utils_2.quickSpawn)(webpTool, args, {
        prefix: '[compress webp]',
    });
    console.log('compress webp success ' + `{link(${dest})}`);
}
/**
 * 压缩 pvr 类型图片
 * @param {*} option
 * @param {*} format
 */
async function compressPVR(option) {
    console.debug('start compress pvr', option);
    let src = option.src;
    if (option.format.endsWith('rgb_a')) {
        const tempDest = Path.join(builder_config_1.BuildGlobalInfo.projectTempDir, 'builder', 'CompressTexture', 'pvr_alpha', option.uuid + Path.extname(src));
        await createAlphaAtlas(src, tempDest);
        src = tempDest;
    }
    const { dest, format, compressOptions } = option;
    // 工具可能不会自动生成输出目录文件夹
    (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(dest));
    // https://github.com/cocos/cocos-editor/pull/1046
    // PVR 升级的已知问题：ios 上似乎会出现渲染效果异常？？暂不确定
    // https://docs.imgtec.com/tools-manuals/pvrtextool-manual/html/topics/cli/command-line-options.html#encode-format-desc
    let pvrTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/PVRTexTool_darwin/PVRTexToolCLI');
    if (process.platform === 'win32') {
        pvrTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/PVRTexTool_win32/PVRTexToolCLI.exe');
    }
    const compressFormatMap = {
        pvrtc_4bits_rgba: 'PVRTC1_4',
        pvrtc_4bits_rgb: 'PVRTC1_4_RGB',
        pvrtc_4bits_rgb_a: 'PVRTC1_4_RGB',
        pvrtc_2bits_rgba: 'PVRTC1_2',
        pvrtc_2bits_rgb: 'PVRTC1_2_RGB',
        pvrtc_2bits_rgb_a: 'PVRTC1_2_RGB',
    };
    // 根据 option.format 转换格式
    const compressFormat = compressFormatMap[format];
    if (!compressFormat) {
        console.error(`Invalid pvr compress format ${format}`);
        return;
    }
    const quality = 'pvrtc' + compressOptions.quality;
    const pvrOpts = [
        '-i',
        src,
        '-o',
        dest,
        // xx 的扩张方式是采用拉伸的方式对图片进行重置的
        // '-square', '+',
        // '-pot', '+',
        // xxcanvas 的扩张方式是采用留白的方式对图片进行重置的
        // 因为 sprite frame 的 rect 也是按照像素来存储的，所以用留白的方式更友好
        '-squarecanvas',
        '+',
        '-potcanvas',
        '+',
        '-q',
        quality,
        '-f',
        `${compressFormat},UBN,lRGB`,
    ];
    console.debug(`pvrtc compress command :  ${pvrTool} ${pvrOpts.join(' ')}`);
    // 目前 pvrtc 生成图片会默认输出到 stderr 内，需要使用 debug 输出 stderr
    await (0, utils_2.quickSpawn)(pvrTool, pvrOpts, {
        downGradeWaring: true,
        downGradeLog: true,
        // 这个工具的默认输出都在 stderr 里
        ignoreError: true,
        downGradeError: true,
        prefix: '[compress pvrtc]',
    });
    if ((0, fs_extra_1.existsSync)(dest)) {
        console.log('compress pvrtc success ' + `{link(${dest})}`);
    }
    else {
        console.error(i18n_1.default.t('builder.error.texture_compress_failed', {
            type: format,
            asset: `{asset(${option.uuid})}`,
            toolsPath: `{file(${pvrTool})}`,
            toolHomePage: 'https://developer.imaginationtech.com/pvrtextool/',
        }));
    }
}
/**
 * 压缩 etc 类型图片
 * @param option
 * @param format
 */
async function compressEtc(option) {
    const { dest, format, compressOptions, uuid } = option;
    console.debug('start compress etc', option.src, dest, format);
    let src = option.src;
    // 工具可能不会自动生成输出目录文件夹
    (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(dest));
    if (format.endsWith('rgb_a')) {
        // 理论上同一资源的 alpha 贴图可以复用，且应该走 getAssetTempDirByUuid 使用缓存即可，但由于这个工具需要单独可以走测试例试，所以暂时先不走通用地址
        // 理论上 etc 和 pvr 的 alpha 贴图也可以复用，但由于可能存在并发的权限问题，暂不复用
        // NOTE: 注意，这里的图片名称必须和 dest 保持一致，因为此压缩工具压缩出来的结果无法改变图片名称
        const tempDest = Path.join(builder_config_1.BuildGlobalInfo.projectTempDir, 'builder', 'CompressTexture', 'etc_alpha', uuid, Path.basename(dest, Path.extname(dest)) + Path.extname(src));
        await createAlphaAtlas(src, tempDest);
        src = tempDest;
    }
    let etcTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/mali_darwin/etcpack');
    if (process.platform === 'win32') {
        etcTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/mali_win32/etcpack.exe');
    }
    const toolDir = Path.dirname(etcTool);
    etcTool = '.' + Path.sep + Path.basename(etcTool);
    const compressFormatMap = {
        etc1_rgb: {
            etcFormat: 'etc1',
            compressFormat: 'RGB',
        },
        etc1_rgb_a: {
            etcFormat: 'etc1',
            compressFormat: 'RGB',
        },
        etc2_rgba: {
            etcFormat: 'etc2',
            compressFormat: 'RGBA',
        },
        etc2_rgb: {
            etcFormat: 'etc2',
            compressFormat: 'RGB',
        },
    };
    const { etcFormat, compressFormat } = compressFormatMap[format];
    const args = [Path.normalize(src), Path.dirname(dest), '-c', etcFormat, '-s', compressOptions.quality];
    // windows 中需要进入到 toolDir 去执行命令才能成功
    const cwd = toolDir;
    const env = Object.assign({}, process.env);
    // convert 是 imagemagick 中的一个工具
    // etcpack 中应该是以 'convert' 而不是 './convert' 来调用工具的，所以需要将 toolDir 加到环境变量中
    // toolDir 需要放在前面，以防止系统找到用户自己安装的 imagemagick 版本
    env.PATH = toolDir + ':' + env.PATH;
    const opts = {
        cwd: cwd,
        env: env,
        prefix: '[compress etc]',
    };
    if (etcFormat === 'etc2') {
        args.push('-f', compressFormat);
    }
    console.debug(`etc compress command :  ${etcTool} ${args.join(' ')}`);
    await (0, utils_2.quickSpawn)(etcTool, args, opts);
    if ((0, fs_extra_1.existsSync)(dest)) {
        console.log('compress etc success ' + `{link(${dest})}`);
    }
    else {
        console.error(i18n_1.default.t('builder.error.texture_compress_failed', {
            type: format,
            asset: `{asset(${uuid})}`,
            toolsPath: `{file(${etcTool})}`,
            toolHomePage: 'https://imagemagick.org/script/command-line-processing.php',
        }));
    }
}
/**
 * 压缩 astc 类型图片
 * @param format
 */
async function compressAstc(option) {
    const { src, dest, format, compressOptions } = option;
    console.debug('start compress astc', src, dest, format);
    // 工具可能不会自动生成输出目录文件夹
    (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(dest));
    // 参考：https://github.com/cocos-creator/3d-tasks/issues/6855
    // https://github.com/ARM-software/astc-encoder
    let astcTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/astc-encoder/astcenc');
    if (process.platform === 'win32') {
        astcTool = Path.join(global_1.GlobalPaths.staticDir, 'tools/astc-encoder/astcenc.exe');
    }
    const compressFormatMap = {
        astc_4x4: '4x4',
        astc_5x5: '5x5',
        astc_6x6: '6x6',
        astc_8x8: '8x8',
        astc_10x5: '10x5',
        astc_10x10: '10x10',
        astc_12x12: '12x12',
    };
    const compressFormat = compressFormatMap[format];
    if (compressOptions.quality === 'veryfast') {
        compressOptions.quality = 'fastest';
    }
    const astcOpts = ['-cl', src, dest, compressFormat, `-${compressOptions.quality}`];
    console.debug(`astc compressed command: ${Path.basename(astcTool)} ${astcOpts.join(' ')}`);
    await (0, utils_2.quickSpawn)(astcTool, astcOpts, {
        prefix: '[compress astc]',
    });
    // 目前有遇到偶现的在机子上生成 astc 失败，但是没有错误输出的情况，需要做一次检查错误提示
    if ((0, fs_extra_1.existsSync)(dest)) {
        console.log('Compress astc success ' + `{link(${dest})}`);
    }
    else {
        console.error(i18n_1.default.t('builder.error.texture_compress_failed', {
            type: format,
            asset: `{asset(${option.uuid})}`,
            toolsPath: `{file(${astcTool})}`,
            toolHomePage: 'https://github.com/ARM-software/astc-encoder',
        }));
    }
}
/**
 * 根据图片类型获取压缩函数
 * @param format
 */
function getCompressFunc(format) {
    const start = format.slice(0, 3);
    switch (start) {
        case 'jpg':
        case 'png':
            return compressJpgAndPng;
        case 'pvr':
            return compressPVR;
        case 'etc':
            return compressEtc;
        case 'web':
            return compressWebp;
        case 'ast':
            return compressAstc;
    }
}
function patchCommand(command, options) {
    return new Function('options', 'with(options){ return String.raw`' + command + '`}')(options);
}
async function compressCustomFormat(config) {
    const { src, dest, compressOptions } = config;
    const { command, path } = config.customConfig;
    const rawPath = utils_3.default.Path.resolveToRaw(path);
    const toolDir = Path.dirname(rawPath);
    const opts = {
        cwd: toolDir,
        prefix: '[custom compress]',
    };
    const newCommand = patchCommand(command, {
        ...compressOptions,
        src,
        dest,
    });
    const params = newCommand.split(' ').filter((val) => !!val);
    console.debug(`custom compress command : ${rawPath} ${newCommand}`);
    await (0, utils_2.quickSpawn)(rawPath, params, opts);
}
// 为 pvr 创建一张 rgb atlas 贴图
// 贴图的上半部分存原图的 rgb 值，下半部存原图的 alpha 值
async function createAlphaAtlas(src, dest) {
    const image = new Sharp(src);
    const metaData = await image.metadata();
    const width = metaData.width;
    const height = metaData.height;
    // pvr 格式需要长宽为 2 的次幂，并且需要为正方形
    // 要正确计算出下半部分的起始值需要提前算好正方形 2 次幂的值
    const resizedWidth = (0, utils_1.roundToPowerOfTwo)(width);
    let resizedHeight = (0, utils_1.roundToPowerOfTwo)(height);
    if (resizedHeight < resizedWidth / 2) {
        resizedHeight = resizedWidth / 2;
    }
    const inputData = await image.raw().toBuffer();
    const channels = 3;
    const rgbPixel = 0x000000;
    const outputSize = width * 2 * resizedHeight * channels;
    const outputData = Buffer.alloc(outputSize, rgbPixel);
    let outputIndex;
    let outputAlphaIndex;
    for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
            // 设置 rgb 值到上半部分
            const index = row * width + col;
            const inputIndex = index * 4;
            outputIndex = index * 3;
            outputData[outputIndex] = inputData[inputIndex];
            outputData[outputIndex + 1] = inputData[inputIndex + 1];
            outputData[outputIndex + 2] = inputData[inputIndex + 2];
            // 设置 alpha 值到下半部分
            outputAlphaIndex = ((row + resizedHeight) * width + col) * 3;
            const alpha = inputIndex + 3;
            outputData[outputAlphaIndex] = inputData[alpha];
            outputData[outputAlphaIndex + 1] = inputData[alpha];
            outputData[outputAlphaIndex + 2] = inputData[alpha];
        }
    }
    const opts = { raw: { width, height: resizedHeight * 2, channels } };
    (0, fs_extra_1.ensureDirSync)(Path.dirname(dest));
    await Sharp(outputData, opts).toFile(dest);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcHJlc3MtdG9vbC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2J1aWxkZXIvd29ya2VyL2J1aWxkZXIvYXNzZXQtaGFuZGxlci90ZXh0dXJlLWNvbXByZXNzL2NvbXByZXNzLXRvb2wudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFpQkEsOENBc0JDO0FBT0Qsb0NBZUM7QUFPRCxrQ0FnRkM7QUFPRCxrQ0E2RUM7QUFNRCxvQ0ErQ0M7QUFNRCwwQ0FlQztBQU1ELG9EQWtCQztBQTFVRCx1Q0FBcUQ7QUFDckQsK0JBQStCO0FBQy9CLDJDQUE2QjtBQUM3QixtQ0FBNEM7QUFDNUMsdUNBQXlDO0FBQ3pDLG9FQUE0QztBQUU1QyxxREFBdUQ7QUFDdkQsc0VBQThDO0FBQzlDLHFFQUFtRTtBQUNuRSxNQUFNLEtBQUssR0FBRyxPQUFPLENBQUMsT0FBTyxDQUFDLENBQUM7QUFFL0I7Ozs7R0FJRztBQUNJLEtBQUssVUFBVSxpQkFBaUIsQ0FBQyxNQUF1QjtJQUMzRCxPQUFPLElBQUksT0FBTyxDQUFPLENBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxFQUFFO1FBQ3pDLElBQUksR0FBRyxHQUFHLEtBQUssQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUM7UUFDNUIsSUFBSSxNQUFNLENBQUMsTUFBTSxLQUFLLEtBQUssRUFBRSxDQUFDO1lBQzFCLEdBQUcsR0FBRyxHQUFHLENBQUMsR0FBRyxDQUFDO2dCQUNWLE9BQU8sRUFBRSxNQUFNLENBQUMsZUFBZSxDQUFDLE9BQU8sSUFBSSxHQUFHO2FBQ2pELENBQUMsQ0FBQztRQUNQLENBQUM7YUFBTSxDQUFDO1lBQ0osR0FBRyxHQUFHLEdBQUcsQ0FBQyxJQUFJLENBQUM7Z0JBQ1gsT0FBTyxFQUFFLE1BQU0sQ0FBQyxlQUFlLENBQUMsT0FBTyxJQUFJLEdBQUc7YUFDakQsQ0FBQyxDQUFDO1FBQ1AsQ0FBQztRQUNELG9CQUFvQjtRQUNwQixJQUFBLHdCQUFhLEVBQUMsSUFBQSxjQUFPLEVBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7UUFDcEMsR0FBRyxDQUFDLE1BQU0sQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDO2FBQ2xCLElBQUksQ0FBQyxHQUFHLEVBQUU7WUFDUCxPQUFPLEVBQUUsQ0FBQztRQUNkLENBQUMsQ0FBQzthQUNELEtBQUssQ0FBQyxDQUFDLEdBQVUsRUFBRSxFQUFFO1lBQ2xCLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQztRQUNoQixDQUFDLENBQUMsQ0FBQztJQUNYLENBQUMsQ0FBQyxDQUFDO0FBQ1AsQ0FBQztBQUVEOzs7O0dBSUc7QUFDSSxLQUFLLFVBQVUsWUFBWSxDQUFDLE1BQXVCO0lBQ3RELE1BQU0sRUFBRSxHQUFHLEVBQUUsSUFBSSxFQUFFLE1BQU0sRUFBRSxlQUFlLEVBQUUsR0FBRyxNQUFNLENBQUM7SUFDdEQsb0JBQW9CO0lBQ3BCLElBQUEsd0JBQWEsRUFBQyxJQUFBLGNBQU8sRUFBQyxJQUFJLENBQUMsQ0FBQyxDQUFDO0lBQzdCLE9BQU8sQ0FBQyxLQUFLLENBQUMscUJBQXFCLEVBQUUsR0FBRyxFQUFFLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQztJQUN4RCxJQUFJLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG9CQUFXLENBQUMsU0FBUyxFQUFFLGdDQUFnQyxDQUFDLENBQUM7SUFDbEYsSUFBSSxPQUFPLENBQUMsUUFBUSxLQUFLLE9BQU8sRUFBRSxDQUFDO1FBQy9CLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG9CQUFXLENBQUMsU0FBUyxFQUFFLDZCQUE2QixDQUFDLENBQUM7SUFDL0UsQ0FBQztJQUNELE1BQU0sSUFBSSxHQUFHLENBQUMsR0FBRyxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLE1BQU0sQ0FBQyxlQUFlLENBQUMsT0FBTyxDQUFDLEVBQUUsUUFBUSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0lBQzFGLE9BQU8sQ0FBQyxLQUFLLENBQUMsMkJBQTJCLFFBQVEsSUFBSSxJQUFJLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQztJQUN2RSxNQUFNLElBQUEsa0JBQVUsRUFBQyxRQUFRLEVBQUUsSUFBSSxFQUFFO1FBQzdCLE1BQU0sRUFBRSxpQkFBaUI7S0FDNUIsQ0FBQyxDQUFDO0lBQ0gsT0FBTyxDQUFDLEdBQUcsQ0FBQyx3QkFBd0IsR0FBRyxTQUFTLElBQUksSUFBSSxDQUFDLENBQUM7QUFDOUQsQ0FBQztBQUVEOzs7O0dBSUc7QUFDSSxLQUFLLFVBQVUsV0FBVyxDQUFDLE1BQXVCO0lBQ3JELE9BQU8sQ0FBQyxLQUFLLENBQUMsb0JBQW9CLEVBQUUsTUFBTSxDQUFDLENBQUM7SUFDNUMsSUFBSSxHQUFHLEdBQUcsTUFBTSxDQUFDLEdBQUcsQ0FBQztJQUNyQixJQUFJLE1BQU0sQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7UUFDbEMsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxnQ0FBZSxDQUFDLGNBQWMsRUFBRSxTQUFTLEVBQUUsaUJBQWlCLEVBQUUsV0FBVyxFQUFFLE1BQU0sQ0FBQyxJQUFJLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDO1FBQ3ZJLE1BQU0sZ0JBQWdCLENBQUMsR0FBRyxFQUFFLFFBQVEsQ0FBQyxDQUFDO1FBQ3RDLEdBQUcsR0FBRyxRQUFRLENBQUM7SUFDbkIsQ0FBQztJQUNELE1BQU0sRUFBRSxJQUFJLEVBQUUsTUFBTSxFQUFFLGVBQWUsRUFBRSxHQUFHLE1BQU0sQ0FBQztJQUNqRCxvQkFBb0I7SUFDcEIsSUFBQSx3QkFBYSxFQUFDLElBQUEsY0FBTyxFQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7SUFDN0Isa0RBQWtEO0lBQ2xELHFDQUFxQztJQUNyQyx1SEFBdUg7SUFDdkgsSUFBSSxPQUFPLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxvQkFBVyxDQUFDLFNBQVMsRUFBRSx1Q0FBdUMsQ0FBQyxDQUFDO0lBQ3hGLElBQUksT0FBTyxDQUFDLFFBQVEsS0FBSyxPQUFPLEVBQUUsQ0FBQztRQUMvQixPQUFPLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxvQkFBVyxDQUFDLFNBQVMsRUFBRSwwQ0FBMEMsQ0FBQyxDQUFDO0lBQzNGLENBQUM7SUFFRCxNQUFNLGlCQUFpQixHQUEyQjtRQUM5QyxnQkFBZ0IsRUFBRSxVQUFVO1FBQzVCLGVBQWUsRUFBRSxjQUFjO1FBQy9CLGlCQUFpQixFQUFFLGNBQWM7UUFDakMsZ0JBQWdCLEVBQUUsVUFBVTtRQUM1QixlQUFlLEVBQUUsY0FBYztRQUMvQixpQkFBaUIsRUFBRSxjQUFjO0tBQ3BDLENBQUM7SUFFRix3QkFBd0I7SUFDeEIsTUFBTSxjQUFjLEdBQUcsaUJBQWlCLENBQUMsTUFBTSxDQUFDLENBQUM7SUFDakQsSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO1FBQ2xCLE9BQU8sQ0FBQyxLQUFLLENBQUMsK0JBQStCLE1BQU0sRUFBRSxDQUFDLENBQUM7UUFDdkQsT0FBTztJQUNYLENBQUM7SUFFRCxNQUFNLE9BQU8sR0FBRyxPQUFPLEdBQUcsZUFBZSxDQUFDLE9BQU8sQ0FBQztJQUNsRCxNQUFNLE9BQU8sR0FBRztRQUNaLElBQUk7UUFDSixHQUFHO1FBQ0gsSUFBSTtRQUNKLElBQUk7UUFFSiwyQkFBMkI7UUFDM0Isa0JBQWtCO1FBQ2xCLGVBQWU7UUFFZixpQ0FBaUM7UUFDakMsZ0RBQWdEO1FBQ2hELGVBQWU7UUFDZixHQUFHO1FBQ0gsWUFBWTtRQUNaLEdBQUc7UUFFSCxJQUFJO1FBQ0osT0FBTztRQUNQLElBQUk7UUFDSixHQUFHLGNBQWMsV0FBVztLQUMvQixDQUFDO0lBRUYsT0FBTyxDQUFDLEtBQUssQ0FBQyw2QkFBNkIsT0FBTyxJQUFJLE9BQU8sQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0lBRTNFLG9EQUFvRDtJQUNwRCxNQUFNLElBQUEsa0JBQVUsRUFBQyxPQUFPLEVBQUUsT0FBTyxFQUFFO1FBQy9CLGVBQWUsRUFBRSxJQUFJO1FBQ3JCLFlBQVksRUFBRSxJQUFJO1FBQ2xCLHVCQUF1QjtRQUN2QixXQUFXLEVBQUUsSUFBSTtRQUNqQixjQUFjLEVBQUUsSUFBSTtRQUNwQixNQUFNLEVBQUUsa0JBQWtCO0tBQzdCLENBQUMsQ0FBQztJQUNILElBQUksSUFBQSxxQkFBVSxFQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7UUFDbkIsT0FBTyxDQUFDLEdBQUcsQ0FBQyx5QkFBeUIsR0FBRyxTQUFTLElBQUksSUFBSSxDQUFDLENBQUM7SUFDL0QsQ0FBQztTQUFNLENBQUM7UUFDSixPQUFPLENBQUMsS0FBSyxDQUFDLGNBQUksQ0FBQyxDQUFDLENBQUMsdUNBQXVDLEVBQUU7WUFDMUQsSUFBSSxFQUFFLE1BQU07WUFDWixLQUFLLEVBQUUsVUFBVSxNQUFNLENBQUMsSUFBSSxJQUFJO1lBQ2hDLFNBQVMsRUFBRSxTQUFTLE9BQU8sSUFBSTtZQUMvQixZQUFZLEVBQUUsbURBQW1EO1NBQ3BFLENBQUMsQ0FBQyxDQUFDO0lBQ1IsQ0FBQztBQUNMLENBQUM7QUFFRDs7OztHQUlHO0FBQ0ksS0FBSyxVQUFVLFdBQVcsQ0FBQyxNQUF1QjtJQUNyRCxNQUFNLEVBQUUsSUFBSSxFQUFFLE1BQU0sRUFBRSxlQUFlLEVBQUUsSUFBSSxFQUFFLEdBQUcsTUFBTSxDQUFDO0lBQ3ZELE9BQU8sQ0FBQyxLQUFLLENBQUMsb0JBQW9CLEVBQUUsTUFBTSxDQUFDLEdBQUcsRUFBRSxJQUFJLEVBQUUsTUFBTSxDQUFDLENBQUM7SUFDOUQsSUFBSSxHQUFHLEdBQUcsTUFBTSxDQUFDLEdBQUcsQ0FBQztJQUNyQixvQkFBb0I7SUFDcEIsSUFBQSx3QkFBYSxFQUFDLElBQUEsY0FBTyxFQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7SUFDN0IsSUFBSSxNQUFNLENBQUMsUUFBUSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7UUFDM0IseUZBQXlGO1FBQ3pGLG9EQUFvRDtRQUNwRCx1REFBdUQ7UUFDdkQsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxnQ0FBZSxDQUFDLGNBQWMsRUFBRSxTQUFTLEVBQUUsaUJBQWlCLEVBQUUsV0FBVyxFQUFFLElBQUksRUFBRSxJQUFJLENBQUMsUUFBUSxDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsT0FBTyxDQUFDLElBQUksQ0FBQyxDQUFDLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDO1FBQ3pLLE1BQU0sZ0JBQWdCLENBQUMsR0FBRyxFQUFFLFFBQVEsQ0FBQyxDQUFDO1FBQ3RDLEdBQUcsR0FBRyxRQUFRLENBQUM7SUFDbkIsQ0FBQztJQUVELElBQUksT0FBTyxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsb0JBQVcsQ0FBQyxTQUFTLEVBQUUsMkJBQTJCLENBQUMsQ0FBQztJQUM1RSxJQUFJLE9BQU8sQ0FBQyxRQUFRLEtBQUssT0FBTyxFQUFFLENBQUM7UUFDL0IsT0FBTyxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsb0JBQVcsQ0FBQyxTQUFTLEVBQUUsOEJBQThCLENBQUMsQ0FBQztJQUMvRSxDQUFDO0lBRUQsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQztJQUN0QyxPQUFPLEdBQUcsR0FBRyxHQUFHLElBQUksQ0FBQyxHQUFHLEdBQUcsSUFBSSxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQztJQUVsRCxNQUFNLGlCQUFpQixHQUF3QjtRQUMzQyxRQUFRLEVBQUU7WUFDTixTQUFTLEVBQUUsTUFBTTtZQUNqQixjQUFjLEVBQUUsS0FBSztTQUN4QjtRQUNELFVBQVUsRUFBRTtZQUNSLFNBQVMsRUFBRSxNQUFNO1lBQ2pCLGNBQWMsRUFBRSxLQUFLO1NBQ3hCO1FBQ0QsU0FBUyxFQUFFO1lBQ1AsU0FBUyxFQUFFLE1BQU07WUFDakIsY0FBYyxFQUFFLE1BQU07U0FDekI7UUFDRCxRQUFRLEVBQUU7WUFDTixTQUFTLEVBQUUsTUFBTTtZQUNqQixjQUFjLEVBQUUsS0FBSztTQUN4QjtLQUNKLENBQUM7SUFFRixNQUFNLEVBQUUsU0FBUyxFQUFFLGNBQWMsRUFBRSxHQUFHLGlCQUFpQixDQUFDLE1BQU0sQ0FBQyxDQUFDO0lBRWhFLE1BQU0sSUFBSSxHQUFHLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxHQUFHLENBQUMsRUFBRSxJQUFJLENBQUMsT0FBTyxDQUFDLElBQUksQ0FBQyxFQUFFLElBQUksRUFBRSxTQUFTLEVBQUUsSUFBSSxFQUFFLGVBQWUsQ0FBQyxPQUFPLENBQUMsQ0FBQztJQUV2RyxtQ0FBbUM7SUFDbkMsTUFBTSxHQUFHLEdBQUcsT0FBTyxDQUFDO0lBRXBCLE1BQU0sR0FBRyxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUMsRUFBRSxFQUFFLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQztJQUMzQywrQkFBK0I7SUFDL0IsdUVBQXVFO0lBQ3ZFLCtDQUErQztJQUMvQyxHQUFHLENBQUMsSUFBSSxHQUFHLE9BQU8sR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUksQ0FBQztJQUVwQyxNQUFNLElBQUksR0FBRztRQUNULEdBQUcsRUFBRSxHQUFHO1FBQ1IsR0FBRyxFQUFFLEdBQUc7UUFDUixNQUFNLEVBQUUsZ0JBQWdCO0tBQzNCLENBQUM7SUFFRixJQUFJLFNBQVMsS0FBSyxNQUFNLEVBQUUsQ0FBQztRQUN2QixJQUFJLENBQUMsSUFBSSxDQUFDLElBQUksRUFBRSxjQUFjLENBQUMsQ0FBQztJQUNwQyxDQUFDO0lBRUQsT0FBTyxDQUFDLEtBQUssQ0FBQywyQkFBMkIsT0FBTyxJQUFJLElBQUksQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0lBQ3RFLE1BQU0sSUFBQSxrQkFBVSxFQUFDLE9BQU8sRUFBRSxJQUFJLEVBQUUsSUFBSSxDQUFDLENBQUM7SUFDdEMsSUFBSSxJQUFBLHFCQUFVLEVBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztRQUNuQixPQUFPLENBQUMsR0FBRyxDQUFDLHVCQUF1QixHQUFHLFNBQVMsSUFBSSxJQUFJLENBQUMsQ0FBQztJQUM3RCxDQUFDO1NBQU0sQ0FBQztRQUNKLE9BQU8sQ0FBQyxLQUFLLENBQUMsY0FBSSxDQUFDLENBQUMsQ0FBQyx1Q0FBdUMsRUFBRTtZQUMxRCxJQUFJLEVBQUUsTUFBTTtZQUNaLEtBQUssRUFBRSxVQUFVLElBQUksSUFBSTtZQUN6QixTQUFTLEVBQUUsU0FBUyxPQUFPLElBQUk7WUFDL0IsWUFBWSxFQUFFLDREQUE0RDtTQUM3RSxDQUFDLENBQUMsQ0FBQztJQUNSLENBQUM7QUFDTCxDQUFDO0FBRUQ7OztHQUdHO0FBQ0ksS0FBSyxVQUFVLFlBQVksQ0FBQyxNQUF1QjtJQUV0RCxNQUFNLEVBQUUsR0FBRyxFQUFFLElBQUksRUFBRSxNQUFNLEVBQUUsZUFBZSxFQUFFLEdBQUcsTUFBTSxDQUFDO0lBQ3RELE9BQU8sQ0FBQyxLQUFLLENBQUMscUJBQXFCLEVBQUUsR0FBRyxFQUFFLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQztJQUN4RCxvQkFBb0I7SUFDcEIsSUFBQSx3QkFBYSxFQUFDLElBQUEsY0FBTyxFQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7SUFDN0IsMkRBQTJEO0lBQzNELCtDQUErQztJQUMvQyxJQUFJLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG9CQUFXLENBQUMsU0FBUyxFQUFFLDRCQUE0QixDQUFDLENBQUM7SUFDOUUsSUFBSSxPQUFPLENBQUMsUUFBUSxLQUFLLE9BQU8sRUFBRSxDQUFDO1FBQy9CLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG9CQUFXLENBQUMsU0FBUyxFQUFFLGdDQUFnQyxDQUFDLENBQUM7SUFDbEYsQ0FBQztJQUVELE1BQU0saUJBQWlCLEdBQTJCO1FBQzlDLFFBQVEsRUFBRSxLQUFLO1FBQ2YsUUFBUSxFQUFFLEtBQUs7UUFDZixRQUFRLEVBQUUsS0FBSztRQUNmLFFBQVEsRUFBRSxLQUFLO1FBQ2YsU0FBUyxFQUFFLE1BQU07UUFDakIsVUFBVSxFQUFFLE9BQU87UUFDbkIsVUFBVSxFQUFFLE9BQU87S0FDdEIsQ0FBQztJQUVGLE1BQU0sY0FBYyxHQUFHLGlCQUFpQixDQUFDLE1BQU0sQ0FBQyxDQUFDO0lBRWpELElBQUksZUFBZSxDQUFDLE9BQU8sS0FBSyxVQUFVLEVBQUUsQ0FBQztRQUN6QyxlQUFlLENBQUMsT0FBTyxHQUFHLFNBQVMsQ0FBQztJQUN4QyxDQUFDO0lBRUQsTUFBTSxRQUFRLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxFQUFFLElBQUksRUFBRSxjQUFjLEVBQUUsSUFBSSxlQUFlLENBQUMsT0FBTyxFQUFFLENBQUMsQ0FBQztJQUVuRixPQUFPLENBQUMsS0FBSyxDQUFDLDRCQUE0QixJQUFJLENBQUMsUUFBUSxDQUFDLFFBQVEsQ0FBQyxJQUFJLFFBQVEsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0lBRTNGLE1BQU0sSUFBQSxrQkFBVSxFQUFDLFFBQVEsRUFBRSxRQUFRLEVBQUU7UUFDakMsTUFBTSxFQUFFLGlCQUFpQjtLQUM1QixDQUFDLENBQUM7SUFDSCxpREFBaUQ7SUFDakQsSUFBSSxJQUFBLHFCQUFVLEVBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQztRQUNuQixPQUFPLENBQUMsR0FBRyxDQUFDLHdCQUF3QixHQUFHLFNBQVMsSUFBSSxJQUFJLENBQUMsQ0FBQztJQUM5RCxDQUFDO1NBQU0sQ0FBQztRQUNKLE9BQU8sQ0FBQyxLQUFLLENBQUMsY0FBSSxDQUFDLENBQUMsQ0FBQyx1Q0FBdUMsRUFBRTtZQUMxRCxJQUFJLEVBQUUsTUFBTTtZQUNaLEtBQUssRUFBRSxVQUFVLE1BQU0sQ0FBQyxJQUFJLElBQUk7WUFDaEMsU0FBUyxFQUFFLFNBQVMsUUFBUSxJQUFJO1lBQ2hDLFlBQVksRUFBRSw4Q0FBOEM7U0FDL0QsQ0FBQyxDQUFDLENBQUM7SUFDUixDQUFDO0FBQ0wsQ0FBQztBQUVEOzs7R0FHRztBQUNILFNBQWdCLGVBQWUsQ0FBQyxNQUE0QjtJQUN4RCxNQUFNLEtBQUssR0FBRyxNQUFNLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztJQUNqQyxRQUFRLEtBQUssRUFBRSxDQUFDO1FBQ1osS0FBSyxLQUFLLENBQUM7UUFDWCxLQUFLLEtBQUs7WUFDTixPQUFPLGlCQUFpQixDQUFDO1FBQzdCLEtBQUssS0FBSztZQUNOLE9BQU8sV0FBVyxDQUFDO1FBQ3ZCLEtBQUssS0FBSztZQUNOLE9BQU8sV0FBVyxDQUFDO1FBQ3ZCLEtBQUssS0FBSztZQUNOLE9BQU8sWUFBWSxDQUFDO1FBQ3hCLEtBQUssS0FBSztZQUNOLE9BQU8sWUFBWSxDQUFDO0lBQzVCLENBQUM7QUFDTCxDQUFDO0FBRUQsU0FBUyxZQUFZLENBQUMsT0FBZSxFQUFFLE9BQVk7SUFDL0MsT0FBTyxJQUFJLFFBQVEsQ0FBQyxTQUFTLEVBQUUsbUNBQW1DLEdBQUcsT0FBTyxHQUFHLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDO0FBQ2xHLENBQUM7QUFFTSxLQUFLLFVBQVUsb0JBQW9CLENBQUMsTUFBdUI7SUFDOUQsTUFBTSxFQUFFLEdBQUcsRUFBRSxJQUFJLEVBQUUsZUFBZSxFQUFFLEdBQUcsTUFBTSxDQUFDO0lBQzlDLE1BQU0sRUFBRSxPQUFPLEVBQUUsSUFBSSxFQUFFLEdBQUcsTUFBTSxDQUFDLFlBQWEsQ0FBQztJQUMvQyxNQUFNLE9BQU8sR0FBRyxlQUFLLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsQ0FBQztJQUM5QyxNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLE9BQU8sQ0FBQyxDQUFDO0lBQ3RDLE1BQU0sSUFBSSxHQUFHO1FBQ1QsR0FBRyxFQUFFLE9BQU87UUFDWixNQUFNLEVBQUUsbUJBQW1CO0tBQzlCLENBQUM7SUFDRixNQUFNLFVBQVUsR0FBRyxZQUFZLENBQUMsT0FBTyxFQUFFO1FBQ3JDLEdBQUcsZUFBZTtRQUNsQixHQUFHO1FBQ0gsSUFBSTtLQUNQLENBQUMsQ0FBQztJQUNILE1BQU0sTUFBTSxHQUFHLFVBQVUsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsR0FBRyxFQUFFLEVBQUUsQ0FBQyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUM7SUFDNUQsT0FBTyxDQUFDLEtBQUssQ0FBQyw2QkFBNkIsT0FBTyxJQUFJLFVBQVUsRUFBRSxDQUFDLENBQUM7SUFDcEUsTUFBTSxJQUFBLGtCQUFVLEVBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQztBQUU1QyxDQUFDO0FBRUQsMEJBQTBCO0FBQzFCLG9DQUFvQztBQUNwQyxLQUFLLFVBQVUsZ0JBQWdCLENBQUMsR0FBVyxFQUFFLElBQVk7SUFDckQsTUFBTSxLQUFLLEdBQUcsSUFBSSxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7SUFDN0IsTUFBTSxRQUFRLEdBQUcsTUFBTSxLQUFLLENBQUMsUUFBUSxFQUFFLENBQUM7SUFDeEMsTUFBTSxLQUFLLEdBQUcsUUFBUSxDQUFDLEtBQUssQ0FBQztJQUM3QixNQUFNLE1BQU0sR0FBRyxRQUFRLENBQUMsTUFBTSxDQUFDO0lBRS9CLDZCQUE2QjtJQUM3QixpQ0FBaUM7SUFDakMsTUFBTSxZQUFZLEdBQUcsSUFBQSx5QkFBaUIsRUFBQyxLQUFLLENBQUMsQ0FBQztJQUM5QyxJQUFJLGFBQWEsR0FBRyxJQUFBLHlCQUFpQixFQUFDLE1BQU0sQ0FBQyxDQUFDO0lBRTlDLElBQUksYUFBYSxHQUFHLFlBQVksR0FBRyxDQUFDLEVBQUUsQ0FBQztRQUNuQyxhQUFhLEdBQUcsWUFBWSxHQUFHLENBQUMsQ0FBQztJQUNyQyxDQUFDO0lBRUQsTUFBTSxTQUFTLEdBQUcsTUFBTSxLQUFLLENBQUMsR0FBRyxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUM7SUFDL0MsTUFBTSxRQUFRLEdBQUcsQ0FBQyxDQUFDO0lBQ25CLE1BQU0sUUFBUSxHQUFHLFFBQVEsQ0FBQztJQUMxQixNQUFNLFVBQVUsR0FBRyxLQUFLLEdBQUcsQ0FBQyxHQUFHLGFBQWEsR0FBRyxRQUFRLENBQUM7SUFDeEQsTUFBTSxVQUFVLEdBQUcsTUFBTSxDQUFDLEtBQUssQ0FBQyxVQUFVLEVBQUUsUUFBUSxDQUFDLENBQUM7SUFFdEQsSUFBSSxXQUFXLENBQUM7SUFDaEIsSUFBSSxnQkFBZ0IsQ0FBQztJQUNyQixLQUFLLElBQUksR0FBRyxHQUFHLENBQUMsRUFBRSxHQUFHLEdBQUcsTUFBTSxFQUFFLEdBQUcsRUFBRSxFQUFFLENBQUM7UUFDcEMsS0FBSyxJQUFJLEdBQUcsR0FBRyxDQUFDLEVBQUUsR0FBRyxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsRUFBRSxDQUFDO1lBQ25DLGdCQUFnQjtZQUNoQixNQUFNLEtBQUssR0FBRyxHQUFHLEdBQUcsS0FBSyxHQUFHLEdBQUcsQ0FBQztZQUNoQyxNQUFNLFVBQVUsR0FBRyxLQUFLLEdBQUcsQ0FBQyxDQUFDO1lBQzdCLFdBQVcsR0FBRyxLQUFLLEdBQUcsQ0FBQyxDQUFDO1lBQ3hCLFVBQVUsQ0FBQyxXQUFXLENBQUMsR0FBRyxTQUFTLENBQUMsVUFBVSxDQUFDLENBQUM7WUFDaEQsVUFBVSxDQUFDLFdBQVcsR0FBRyxDQUFDLENBQUMsR0FBRyxTQUFTLENBQUMsVUFBVSxHQUFHLENBQUMsQ0FBQyxDQUFDO1lBQ3hELFVBQVUsQ0FBQyxXQUFXLEdBQUcsQ0FBQyxDQUFDLEdBQUcsU0FBUyxDQUFDLFVBQVUsR0FBRyxDQUFDLENBQUMsQ0FBQztZQUV4RCxrQkFBa0I7WUFDbEIsZ0JBQWdCLEdBQUcsQ0FBQyxDQUFDLEdBQUcsR0FBRyxhQUFhLENBQUMsR0FBRyxLQUFLLEdBQUcsR0FBRyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1lBQzdELE1BQU0sS0FBSyxHQUFHLFVBQVUsR0FBRyxDQUFDLENBQUM7WUFDN0IsVUFBVSxDQUFDLGdCQUFnQixDQUFDLEdBQUcsU0FBUyxDQUFDLEtBQUssQ0FBQyxDQUFDO1lBQ2hELFVBQVUsQ0FBQyxnQkFBZ0IsR0FBRyxDQUFDLENBQUMsR0FBRyxTQUFTLENBQUMsS0FBSyxDQUFDLENBQUM7WUFDcEQsVUFBVSxDQUFDLGdCQUFnQixHQUFHLENBQUMsQ0FBQyxHQUFHLFNBQVMsQ0FBQyxLQUFLLENBQUMsQ0FBQztRQUN4RCxDQUFDO0lBQ0wsQ0FBQztJQUNELE1BQU0sSUFBSSxHQUFHLEVBQUUsR0FBRyxFQUFFLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRSxhQUFhLEdBQUcsQ0FBQyxFQUFFLFFBQVEsRUFBRSxFQUFFLENBQUM7SUFDckUsSUFBQSx3QkFBYSxFQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQztJQUNsQyxNQUFNLEtBQUssQ0FBQyxVQUFVLEVBQUUsSUFBSSxDQUFDLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDO0FBQy9DLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBleGlzdHNTeW5jLCBlbnN1cmVEaXJTeW5jIH0gZnJvbSAnZnMtZXh0cmEnO1xuaW1wb3J0IHsgZGlybmFtZSB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0ICogYXMgUGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IHJvdW5kVG9Qb3dlck9mVHdvIH0gZnJvbSAnLi91dGlscyc7XG5pbXBvcnQgeyBxdWlja1NwYXduIH0gZnJvbSAnLi4vLi4vdXRpbHMnO1xuaW1wb3J0IGkxOG4gZnJvbSAnLi4vLi4vLi4vLi4vLi4vYmFzZS9pMThuJztcbmltcG9ydCB7IElDb21wcmVzc0NvbmZpZywgSVRleHR1cmVDb21wcmVzc1R5cGUgfSBmcm9tICcuLi8uLi8uLi8uLi9AdHlwZXMnO1xuaW1wb3J0IHsgR2xvYmFsUGF0aHMgfSBmcm9tICcuLi8uLi8uLi8uLi8uLi8uLi9nbG9iYWwnO1xuaW1wb3J0IHV0aWxzIGZyb20gJy4uLy4uLy4uLy4uLy4uL2Jhc2UvdXRpbHMnO1xuaW1wb3J0IHsgQnVpbGRHbG9iYWxJbmZvIH0gZnJvbSAnLi4vLi4vLi4vLi4vc2hhcmUvYnVpbGRlci1jb25maWcnO1xuY29uc3QgU2hhcnAgPSByZXF1aXJlKCdzaGFycCcpO1xuXG4vKipcbiAqIOWOi+e8qSBqcGcgcG5nXG4gKiBAcGFyYW0ge3N0cmluZ30gb3B0aW9uIOWPguaVsFxuICogQHBhcmFtIHtvYmplY3R9IGZvcm1hdCDlm77niYfmoLzlvI/nsbvlnovku6Xlj4rlr7nlupTotKjph49cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNvbXByZXNzSnBnQW5kUG5nKG9wdGlvbjogSUNvbXByZXNzQ29uZmlnKSB7XG4gICAgcmV0dXJuIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgbGV0IGltZyA9IFNoYXJwKG9wdGlvbi5zcmMpO1xuICAgICAgICBpZiAob3B0aW9uLmZvcm1hdCA9PT0gJ3BuZycpIHtcbiAgICAgICAgICAgIGltZyA9IGltZy5wbmcoe1xuICAgICAgICAgICAgICAgIHF1YWxpdHk6IG9wdGlvbi5jb21wcmVzc09wdGlvbnMucXVhbGl0eSB8fCAxMDAsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGltZyA9IGltZy5qcGVnKHtcbiAgICAgICAgICAgICAgICBxdWFsaXR5OiBvcHRpb24uY29tcHJlc3NPcHRpb25zLnF1YWxpdHkgfHwgMTAwLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgLy8g5bel5YW35Y+v6IO95LiN5Lya6Ieq5Yqo55Sf5oiQ6L6T5Ye655uu5b2V5paH5Lu25aS5XG4gICAgICAgIGVuc3VyZURpclN5bmMoZGlybmFtZShvcHRpb24uZGVzdCkpO1xuICAgICAgICBpbWcudG9GaWxlKG9wdGlvbi5kZXN0KVxuICAgICAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgICAgICAgIHJlc29sdmUoKTtcbiAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAuY2F0Y2goKGVycjogRXJyb3IpID0+IHtcbiAgICAgICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICAgIH0pO1xuICAgIH0pO1xufVxuXG4vKipcbiAqIOWOi+e8qSB3ZWJwIOagvOW8j+WbvueJh1xuICogQHBhcmFtIHtzdHJpbmd9IG9wdGlvblxuICogQHBhcmFtIHtvYmplY3R9IGZvcm1hdFxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY29tcHJlc3NXZWJwKG9wdGlvbjogSUNvbXByZXNzQ29uZmlnKSB7XG4gICAgY29uc3QgeyBzcmMsIGRlc3QsIGZvcm1hdCwgY29tcHJlc3NPcHRpb25zIH0gPSBvcHRpb247XG4gICAgLy8g5bel5YW35Y+v6IO95LiN5Lya6Ieq5Yqo55Sf5oiQ6L6T5Ye655uu5b2V5paH5Lu25aS5XG4gICAgZW5zdXJlRGlyU3luYyhkaXJuYW1lKGRlc3QpKTtcbiAgICBjb25zb2xlLmRlYnVnKCdzdGFydCBjb21wcmVzcyB3ZWJwJywgc3JjLCBkZXN0LCBmb3JtYXQpO1xuICAgIGxldCB3ZWJwVG9vbCA9IFBhdGguam9pbihHbG9iYWxQYXRocy5zdGF0aWNEaXIsICd0b29scy9saWJ3ZWJwX2Rhcndpbi9iaW4vY3dlYnAnKTtcbiAgICBpZiAocHJvY2Vzcy5wbGF0Zm9ybSA9PT0gJ3dpbjMyJykge1xuICAgICAgICB3ZWJwVG9vbCA9IFBhdGguam9pbihHbG9iYWxQYXRocy5zdGF0aWNEaXIsICdsaWJ3ZWJwX3dpbjMyL2Jpbi9jd2VicC5leGUnKTtcbiAgICB9XG4gICAgY29uc3QgYXJncyA9IFtzcmMsICctbycsIGRlc3QsICctcScsIFN0cmluZyhjb21wcmVzc09wdGlvbnMucXVhbGl0eSksICctcXVpZXQnLCAnLWV4YWN0J107XG4gICAgY29uc29sZS5kZWJ1Zyhgd2VicCBjb21wcmVzcyBjb21tYW5kIDogJHt3ZWJwVG9vbH0gJHthcmdzLmpvaW4oJyAnKX1gKTtcbiAgICBhd2FpdCBxdWlja1NwYXduKHdlYnBUb29sLCBhcmdzLCB7XG4gICAgICAgIHByZWZpeDogJ1tjb21wcmVzcyB3ZWJwXScsXG4gICAgfSk7XG4gICAgY29uc29sZS5sb2coJ2NvbXByZXNzIHdlYnAgc3VjY2VzcyAnICsgYHtsaW5rKCR7ZGVzdH0pfWApO1xufVxuXG4vKipcbiAqIOWOi+e8qSBwdnIg57G75Z6L5Zu+54mHXG4gKiBAcGFyYW0geyp9IG9wdGlvblxuICogQHBhcmFtIHsqfSBmb3JtYXRcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNvbXByZXNzUFZSKG9wdGlvbjogSUNvbXByZXNzQ29uZmlnKSB7XG4gICAgY29uc29sZS5kZWJ1Zygnc3RhcnQgY29tcHJlc3MgcHZyJywgb3B0aW9uKTtcbiAgICBsZXQgc3JjID0gb3B0aW9uLnNyYztcbiAgICBpZiAob3B0aW9uLmZvcm1hdC5lbmRzV2l0aCgncmdiX2EnKSkge1xuICAgICAgICBjb25zdCB0ZW1wRGVzdCA9IFBhdGguam9pbihCdWlsZEdsb2JhbEluZm8ucHJvamVjdFRlbXBEaXIsICdidWlsZGVyJywgJ0NvbXByZXNzVGV4dHVyZScsICdwdnJfYWxwaGEnLCBvcHRpb24udXVpZCArIFBhdGguZXh0bmFtZShzcmMpKTtcbiAgICAgICAgYXdhaXQgY3JlYXRlQWxwaGFBdGxhcyhzcmMsIHRlbXBEZXN0KTtcbiAgICAgICAgc3JjID0gdGVtcERlc3Q7XG4gICAgfVxuICAgIGNvbnN0IHsgZGVzdCwgZm9ybWF0LCBjb21wcmVzc09wdGlvbnMgfSA9IG9wdGlvbjtcbiAgICAvLyDlt6Xlhbflj6/og73kuI3kvJroh6rliqjnlJ/miJDovpPlh7rnm67lvZXmlofku7blpLlcbiAgICBlbnN1cmVEaXJTeW5jKGRpcm5hbWUoZGVzdCkpO1xuICAgIC8vIGh0dHBzOi8vZ2l0aHViLmNvbS9jb2Nvcy9jb2Nvcy1lZGl0b3IvcHVsbC8xMDQ2XG4gICAgLy8gUFZSIOWNh+e6p+eahOW3suefpemXrumimO+8mmlvcyDkuIrkvLzkuY7kvJrlh7rnjrDmuLLmn5PmlYjmnpzlvILluLjvvJ/vvJ/mmoLkuI3noa7lrppcbiAgICAvLyBodHRwczovL2RvY3MuaW1ndGVjLmNvbS90b29scy1tYW51YWxzL3B2cnRleHRvb2wtbWFudWFsL2h0bWwvdG9waWNzL2NsaS9jb21tYW5kLWxpbmUtb3B0aW9ucy5odG1sI2VuY29kZS1mb3JtYXQtZGVzY1xuICAgIGxldCBwdnJUb29sID0gUGF0aC5qb2luKEdsb2JhbFBhdGhzLnN0YXRpY0RpciwgJ3Rvb2xzL1BWUlRleFRvb2xfZGFyd2luL1BWUlRleFRvb2xDTEknKTtcbiAgICBpZiAocHJvY2Vzcy5wbGF0Zm9ybSA9PT0gJ3dpbjMyJykge1xuICAgICAgICBwdnJUb29sID0gUGF0aC5qb2luKEdsb2JhbFBhdGhzLnN0YXRpY0RpciwgJ3Rvb2xzL1BWUlRleFRvb2xfd2luMzIvUFZSVGV4VG9vbENMSS5leGUnKTtcbiAgICB9XG5cbiAgICBjb25zdCBjb21wcmVzc0Zvcm1hdE1hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgICAgcHZydGNfNGJpdHNfcmdiYTogJ1BWUlRDMV80JyxcbiAgICAgICAgcHZydGNfNGJpdHNfcmdiOiAnUFZSVEMxXzRfUkdCJyxcbiAgICAgICAgcHZydGNfNGJpdHNfcmdiX2E6ICdQVlJUQzFfNF9SR0InLFxuICAgICAgICBwdnJ0Y18yYml0c19yZ2JhOiAnUFZSVEMxXzInLFxuICAgICAgICBwdnJ0Y18yYml0c19yZ2I6ICdQVlJUQzFfMl9SR0InLFxuICAgICAgICBwdnJ0Y18yYml0c19yZ2JfYTogJ1BWUlRDMV8yX1JHQicsXG4gICAgfTtcblxuICAgIC8vIOagueaNriBvcHRpb24uZm9ybWF0IOi9rOaNouagvOW8j1xuICAgIGNvbnN0IGNvbXByZXNzRm9ybWF0ID0gY29tcHJlc3NGb3JtYXRNYXBbZm9ybWF0XTtcbiAgICBpZiAoIWNvbXByZXNzRm9ybWF0KSB7XG4gICAgICAgIGNvbnNvbGUuZXJyb3IoYEludmFsaWQgcHZyIGNvbXByZXNzIGZvcm1hdCAke2Zvcm1hdH1gKTtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHF1YWxpdHkgPSAncHZydGMnICsgY29tcHJlc3NPcHRpb25zLnF1YWxpdHk7XG4gICAgY29uc3QgcHZyT3B0cyA9IFtcbiAgICAgICAgJy1pJyxcbiAgICAgICAgc3JjLFxuICAgICAgICAnLW8nLFxuICAgICAgICBkZXN0LFxuXG4gICAgICAgIC8vIHh4IOeahOaJqeW8oOaWueW8j+aYr+mHh+eUqOaLieS8uOeahOaWueW8j+WvueWbvueJh+i/m+ihjOmHjee9rueahFxuICAgICAgICAvLyAnLXNxdWFyZScsICcrJyxcbiAgICAgICAgLy8gJy1wb3QnLCAnKycsXG5cbiAgICAgICAgLy8geHhjYW52YXMg55qE5omp5byg5pa55byP5piv6YeH55So55WZ55m955qE5pa55byP5a+55Zu+54mH6L+b6KGM6YeN572u55qEXG4gICAgICAgIC8vIOWboOS4uiBzcHJpdGUgZnJhbWUg55qEIHJlY3Qg5Lmf5piv5oyJ54Wn5YOP57Sg5p2l5a2Y5YKo55qE77yM5omA5Lul55So55WZ55m955qE5pa55byP5pu05Y+L5aW9XG4gICAgICAgICctc3F1YXJlY2FudmFzJyxcbiAgICAgICAgJysnLFxuICAgICAgICAnLXBvdGNhbnZhcycsXG4gICAgICAgICcrJyxcblxuICAgICAgICAnLXEnLFxuICAgICAgICBxdWFsaXR5LFxuICAgICAgICAnLWYnLFxuICAgICAgICBgJHtjb21wcmVzc0Zvcm1hdH0sVUJOLGxSR0JgLFxuICAgIF07XG5cbiAgICBjb25zb2xlLmRlYnVnKGBwdnJ0YyBjb21wcmVzcyBjb21tYW5kIDogICR7cHZyVG9vbH0gJHtwdnJPcHRzLmpvaW4oJyAnKX1gKTtcblxuICAgIC8vIOebruWJjSBwdnJ0YyDnlJ/miJDlm77niYfkvJrpu5jorqTovpPlh7rliLAgc3RkZXJyIOWGhe+8jOmcgOimgeS9v+eUqCBkZWJ1ZyDovpPlh7ogc3RkZXJyXG4gICAgYXdhaXQgcXVpY2tTcGF3bihwdnJUb29sLCBwdnJPcHRzLCB7XG4gICAgICAgIGRvd25HcmFkZVdhcmluZzogdHJ1ZSxcbiAgICAgICAgZG93bkdyYWRlTG9nOiB0cnVlLFxuICAgICAgICAvLyDov5nkuKrlt6XlhbfnmoTpu5jorqTovpPlh7rpg73lnKggc3RkZXJyIOmHjFxuICAgICAgICBpZ25vcmVFcnJvcjogdHJ1ZSxcbiAgICAgICAgZG93bkdyYWRlRXJyb3I6IHRydWUsXG4gICAgICAgIHByZWZpeDogJ1tjb21wcmVzcyBwdnJ0Y10nLFxuICAgIH0pO1xuICAgIGlmIChleGlzdHNTeW5jKGRlc3QpKSB7XG4gICAgICAgIGNvbnNvbGUubG9nKCdjb21wcmVzcyBwdnJ0YyBzdWNjZXNzICcgKyBge2xpbmsoJHtkZXN0fSl9YCk7XG4gICAgfSBlbHNlIHtcbiAgICAgICAgY29uc29sZS5lcnJvcihpMThuLnQoJ2J1aWxkZXIuZXJyb3IudGV4dHVyZV9jb21wcmVzc19mYWlsZWQnLCB7XG4gICAgICAgICAgICB0eXBlOiBmb3JtYXQsXG4gICAgICAgICAgICBhc3NldDogYHthc3NldCgke29wdGlvbi51dWlkfSl9YCxcbiAgICAgICAgICAgIHRvb2xzUGF0aDogYHtmaWxlKCR7cHZyVG9vbH0pfWAsXG4gICAgICAgICAgICB0b29sSG9tZVBhZ2U6ICdodHRwczovL2RldmVsb3Blci5pbWFnaW5hdGlvbnRlY2guY29tL3B2cnRleHRvb2wvJyxcbiAgICAgICAgfSkpO1xuICAgIH1cbn1cblxuLyoqXG4gKiDljovnvKkgZXRjIOexu+Wei+WbvueJh1xuICogQHBhcmFtIG9wdGlvblxuICogQHBhcmFtIGZvcm1hdFxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY29tcHJlc3NFdGMob3B0aW9uOiBJQ29tcHJlc3NDb25maWcpIHtcbiAgICBjb25zdCB7IGRlc3QsIGZvcm1hdCwgY29tcHJlc3NPcHRpb25zLCB1dWlkIH0gPSBvcHRpb247XG4gICAgY29uc29sZS5kZWJ1Zygnc3RhcnQgY29tcHJlc3MgZXRjJywgb3B0aW9uLnNyYywgZGVzdCwgZm9ybWF0KTtcbiAgICBsZXQgc3JjID0gb3B0aW9uLnNyYztcbiAgICAvLyDlt6Xlhbflj6/og73kuI3kvJroh6rliqjnlJ/miJDovpPlh7rnm67lvZXmlofku7blpLlcbiAgICBlbnN1cmVEaXJTeW5jKGRpcm5hbWUoZGVzdCkpO1xuICAgIGlmIChmb3JtYXQuZW5kc1dpdGgoJ3JnYl9hJykpIHtcbiAgICAgICAgLy8g55CG6K665LiK5ZCM5LiA6LWE5rqQ55qEIGFscGhhIOi0tOWbvuWPr+S7peWkjeeUqO+8jOS4lOW6lOivpei1sCBnZXRBc3NldFRlbXBEaXJCeVV1aWQg5L2/55So57yT5a2Y5Y2z5Y+v77yM5L2G55Sx5LqO6L+Z5Liq5bel5YW36ZyA6KaB5Y2V54us5Y+v5Lul6LWw5rWL6K+V5L6L6K+V77yM5omA5Lul5pqC5pe25YWI5LiN6LWw6YCa55So5Zyw5Z2AXG4gICAgICAgIC8vIOeQhuiuuuS4iiBldGMg5ZKMIHB2ciDnmoQgYWxwaGEg6LS05Zu+5Lmf5Y+v5Lul5aSN55So77yM5L2G55Sx5LqO5Y+v6IO95a2Y5Zyo5bm25Y+R55qE5p2D6ZmQ6Zeu6aKY77yM5pqC5LiN5aSN55SoXG4gICAgICAgIC8vIE5PVEU6IOazqOaEj++8jOi/memHjOeahOWbvueJh+WQjeensOW/hemhu+WSjCBkZXN0IOS/neaMgeS4gOiHtO+8jOWboOS4uuatpOWOi+e8qeW3peWFt+WOi+e8qeWHuuadpeeahOe7k+aenOaXoOazleaUueWPmOWbvueJh+WQjeensFxuICAgICAgICBjb25zdCB0ZW1wRGVzdCA9IFBhdGguam9pbihCdWlsZEdsb2JhbEluZm8ucHJvamVjdFRlbXBEaXIsICdidWlsZGVyJywgJ0NvbXByZXNzVGV4dHVyZScsICdldGNfYWxwaGEnLCB1dWlkLCBQYXRoLmJhc2VuYW1lKGRlc3QsIFBhdGguZXh0bmFtZShkZXN0KSkgKyBQYXRoLmV4dG5hbWUoc3JjKSk7XG4gICAgICAgIGF3YWl0IGNyZWF0ZUFscGhhQXRsYXMoc3JjLCB0ZW1wRGVzdCk7XG4gICAgICAgIHNyYyA9IHRlbXBEZXN0O1xuICAgIH1cblxuICAgIGxldCBldGNUb29sID0gUGF0aC5qb2luKEdsb2JhbFBhdGhzLnN0YXRpY0RpciwgJ3Rvb2xzL21hbGlfZGFyd2luL2V0Y3BhY2snKTtcbiAgICBpZiAocHJvY2Vzcy5wbGF0Zm9ybSA9PT0gJ3dpbjMyJykge1xuICAgICAgICBldGNUb29sID0gUGF0aC5qb2luKEdsb2JhbFBhdGhzLnN0YXRpY0RpciwgJ3Rvb2xzL21hbGlfd2luMzIvZXRjcGFjay5leGUnKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b29sRGlyID0gUGF0aC5kaXJuYW1lKGV0Y1Rvb2wpO1xuICAgIGV0Y1Rvb2wgPSAnLicgKyBQYXRoLnNlcCArIFBhdGguYmFzZW5hbWUoZXRjVG9vbCk7XG5cbiAgICBjb25zdCBjb21wcmVzc0Zvcm1hdE1hcDogUmVjb3JkPHN0cmluZywgYW55PiA9IHtcbiAgICAgICAgZXRjMV9yZ2I6IHtcbiAgICAgICAgICAgIGV0Y0Zvcm1hdDogJ2V0YzEnLFxuICAgICAgICAgICAgY29tcHJlc3NGb3JtYXQ6ICdSR0InLFxuICAgICAgICB9LFxuICAgICAgICBldGMxX3JnYl9hOiB7XG4gICAgICAgICAgICBldGNGb3JtYXQ6ICdldGMxJyxcbiAgICAgICAgICAgIGNvbXByZXNzRm9ybWF0OiAnUkdCJyxcbiAgICAgICAgfSxcbiAgICAgICAgZXRjMl9yZ2JhOiB7XG4gICAgICAgICAgICBldGNGb3JtYXQ6ICdldGMyJyxcbiAgICAgICAgICAgIGNvbXByZXNzRm9ybWF0OiAnUkdCQScsXG4gICAgICAgIH0sXG4gICAgICAgIGV0YzJfcmdiOiB7XG4gICAgICAgICAgICBldGNGb3JtYXQ6ICdldGMyJyxcbiAgICAgICAgICAgIGNvbXByZXNzRm9ybWF0OiAnUkdCJyxcbiAgICAgICAgfSxcbiAgICB9O1xuXG4gICAgY29uc3QgeyBldGNGb3JtYXQsIGNvbXByZXNzRm9ybWF0IH0gPSBjb21wcmVzc0Zvcm1hdE1hcFtmb3JtYXRdO1xuXG4gICAgY29uc3QgYXJncyA9IFtQYXRoLm5vcm1hbGl6ZShzcmMpLCBQYXRoLmRpcm5hbWUoZGVzdCksICctYycsIGV0Y0Zvcm1hdCwgJy1zJywgY29tcHJlc3NPcHRpb25zLnF1YWxpdHldO1xuXG4gICAgLy8gd2luZG93cyDkuK3pnIDopoHov5vlhaXliLAgdG9vbERpciDljrvmiafooYzlkb3ku6TmiY3og73miJDlip9cbiAgICBjb25zdCBjd2QgPSB0b29sRGlyO1xuXG4gICAgY29uc3QgZW52ID0gT2JqZWN0LmFzc2lnbih7fSwgcHJvY2Vzcy5lbnYpO1xuICAgIC8vIGNvbnZlcnQg5pivIGltYWdlbWFnaWNrIOS4reeahOS4gOS4quW3peWFt1xuICAgIC8vIGV0Y3BhY2sg5Lit5bqU6K+l5piv5LulICdjb252ZXJ0JyDogIzkuI3mmK8gJy4vY29udmVydCcg5p2l6LCD55So5bel5YW355qE77yM5omA5Lul6ZyA6KaB5bCGIHRvb2xEaXIg5Yqg5Yiw546v5aKD5Y+Y6YeP5LitXG4gICAgLy8gdG9vbERpciDpnIDopoHmlL7lnKjliY3pnaLvvIzku6XpmLLmraLns7vnu5/mib7liLDnlKjmiLfoh6rlt7Hlronoo4XnmoQgaW1hZ2VtYWdpY2sg54mI5pysXG4gICAgZW52LlBBVEggPSB0b29sRGlyICsgJzonICsgZW52LlBBVEg7XG5cbiAgICBjb25zdCBvcHRzID0ge1xuICAgICAgICBjd2Q6IGN3ZCxcbiAgICAgICAgZW52OiBlbnYsXG4gICAgICAgIHByZWZpeDogJ1tjb21wcmVzcyBldGNdJyxcbiAgICB9O1xuXG4gICAgaWYgKGV0Y0Zvcm1hdCA9PT0gJ2V0YzInKSB7XG4gICAgICAgIGFyZ3MucHVzaCgnLWYnLCBjb21wcmVzc0Zvcm1hdCk7XG4gICAgfVxuXG4gICAgY29uc29sZS5kZWJ1ZyhgZXRjIGNvbXByZXNzIGNvbW1hbmQgOiAgJHtldGNUb29sfSAke2FyZ3Muam9pbignICcpfWApO1xuICAgIGF3YWl0IHF1aWNrU3Bhd24oZXRjVG9vbCwgYXJncywgb3B0cyk7XG4gICAgaWYgKGV4aXN0c1N5bmMoZGVzdCkpIHtcbiAgICAgICAgY29uc29sZS5sb2coJ2NvbXByZXNzIGV0YyBzdWNjZXNzICcgKyBge2xpbmsoJHtkZXN0fSl9YCk7XG4gICAgfSBlbHNlIHtcbiAgICAgICAgY29uc29sZS5lcnJvcihpMThuLnQoJ2J1aWxkZXIuZXJyb3IudGV4dHVyZV9jb21wcmVzc19mYWlsZWQnLCB7XG4gICAgICAgICAgICB0eXBlOiBmb3JtYXQsXG4gICAgICAgICAgICBhc3NldDogYHthc3NldCgke3V1aWR9KX1gLFxuICAgICAgICAgICAgdG9vbHNQYXRoOiBge2ZpbGUoJHtldGNUb29sfSl9YCxcbiAgICAgICAgICAgIHRvb2xIb21lUGFnZTogJ2h0dHBzOi8vaW1hZ2VtYWdpY2sub3JnL3NjcmlwdC9jb21tYW5kLWxpbmUtcHJvY2Vzc2luZy5waHAnLFxuICAgICAgICB9KSk7XG4gICAgfVxufVxuXG4vKipcbiAqIOWOi+e8qSBhc3RjIOexu+Wei+WbvueJh1xuICogQHBhcmFtIGZvcm1hdFxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY29tcHJlc3NBc3RjKG9wdGlvbjogSUNvbXByZXNzQ29uZmlnKSB7XG5cbiAgICBjb25zdCB7IHNyYywgZGVzdCwgZm9ybWF0LCBjb21wcmVzc09wdGlvbnMgfSA9IG9wdGlvbjtcbiAgICBjb25zb2xlLmRlYnVnKCdzdGFydCBjb21wcmVzcyBhc3RjJywgc3JjLCBkZXN0LCBmb3JtYXQpO1xuICAgIC8vIOW3peWFt+WPr+iDveS4jeS8muiHquWKqOeUn+aIkOi+k+WHuuebruW9leaWh+S7tuWkuVxuICAgIGVuc3VyZURpclN5bmMoZGlybmFtZShkZXN0KSk7XG4gICAgLy8g5Y+C6ICD77yaaHR0cHM6Ly9naXRodWIuY29tL2NvY29zLWNyZWF0b3IvM2QtdGFza3MvaXNzdWVzLzY4NTVcbiAgICAvLyBodHRwczovL2dpdGh1Yi5jb20vQVJNLXNvZnR3YXJlL2FzdGMtZW5jb2RlclxuICAgIGxldCBhc3RjVG9vbCA9IFBhdGguam9pbihHbG9iYWxQYXRocy5zdGF0aWNEaXIsICd0b29scy9hc3RjLWVuY29kZXIvYXN0Y2VuYycpO1xuICAgIGlmIChwcm9jZXNzLnBsYXRmb3JtID09PSAnd2luMzInKSB7XG4gICAgICAgIGFzdGNUb29sID0gUGF0aC5qb2luKEdsb2JhbFBhdGhzLnN0YXRpY0RpciwgJ3Rvb2xzL2FzdGMtZW5jb2Rlci9hc3RjZW5jLmV4ZScpO1xuICAgIH1cblxuICAgIGNvbnN0IGNvbXByZXNzRm9ybWF0TWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAgICAgICBhc3RjXzR4NDogJzR4NCcsXG4gICAgICAgIGFzdGNfNXg1OiAnNXg1JyxcbiAgICAgICAgYXN0Y182eDY6ICc2eDYnLFxuICAgICAgICBhc3RjXzh4ODogJzh4OCcsXG4gICAgICAgIGFzdGNfMTB4NTogJzEweDUnLFxuICAgICAgICBhc3RjXzEweDEwOiAnMTB4MTAnLFxuICAgICAgICBhc3RjXzEyeDEyOiAnMTJ4MTInLFxuICAgIH07XG5cbiAgICBjb25zdCBjb21wcmVzc0Zvcm1hdCA9IGNvbXByZXNzRm9ybWF0TWFwW2Zvcm1hdF07XG5cbiAgICBpZiAoY29tcHJlc3NPcHRpb25zLnF1YWxpdHkgPT09ICd2ZXJ5ZmFzdCcpIHtcbiAgICAgICAgY29tcHJlc3NPcHRpb25zLnF1YWxpdHkgPSAnZmFzdGVzdCc7XG4gICAgfVxuXG4gICAgY29uc3QgYXN0Y09wdHMgPSBbJy1jbCcsIHNyYywgZGVzdCwgY29tcHJlc3NGb3JtYXQsIGAtJHtjb21wcmVzc09wdGlvbnMucXVhbGl0eX1gXTtcblxuICAgIGNvbnNvbGUuZGVidWcoYGFzdGMgY29tcHJlc3NlZCBjb21tYW5kOiAke1BhdGguYmFzZW5hbWUoYXN0Y1Rvb2wpfSAke2FzdGNPcHRzLmpvaW4oJyAnKX1gKTtcblxuICAgIGF3YWl0IHF1aWNrU3Bhd24oYXN0Y1Rvb2wsIGFzdGNPcHRzLCB7XG4gICAgICAgIHByZWZpeDogJ1tjb21wcmVzcyBhc3RjXScsXG4gICAgfSk7XG4gICAgLy8g55uu5YmN5pyJ6YGH5Yiw5YG2546w55qE5Zyo5py65a2Q5LiK55Sf5oiQIGFzdGMg5aSx6LSl77yM5L2G5piv5rKh5pyJ6ZSZ6K+v6L6T5Ye655qE5oOF5Ya177yM6ZyA6KaB5YGa5LiA5qyh5qOA5p+l6ZSZ6K+v5o+Q56S6XG4gICAgaWYgKGV4aXN0c1N5bmMoZGVzdCkpIHtcbiAgICAgICAgY29uc29sZS5sb2coJ0NvbXByZXNzIGFzdGMgc3VjY2VzcyAnICsgYHtsaW5rKCR7ZGVzdH0pfWApO1xuICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnNvbGUuZXJyb3IoaTE4bi50KCdidWlsZGVyLmVycm9yLnRleHR1cmVfY29tcHJlc3NfZmFpbGVkJywge1xuICAgICAgICAgICAgdHlwZTogZm9ybWF0LFxuICAgICAgICAgICAgYXNzZXQ6IGB7YXNzZXQoJHtvcHRpb24udXVpZH0pfWAsXG4gICAgICAgICAgICB0b29sc1BhdGg6IGB7ZmlsZSgke2FzdGNUb29sfSl9YCxcbiAgICAgICAgICAgIHRvb2xIb21lUGFnZTogJ2h0dHBzOi8vZ2l0aHViLmNvbS9BUk0tc29mdHdhcmUvYXN0Yy1lbmNvZGVyJyxcbiAgICAgICAgfSkpO1xuICAgIH1cbn1cblxuLyoqXG4gKiDmoLnmja7lm77niYfnsbvlnovojrflj5bljovnvKnlh73mlbBcbiAqIEBwYXJhbSBmb3JtYXRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldENvbXByZXNzRnVuYyhmb3JtYXQ6IElUZXh0dXJlQ29tcHJlc3NUeXBlKSB7XG4gICAgY29uc3Qgc3RhcnQgPSBmb3JtYXQuc2xpY2UoMCwgMyk7XG4gICAgc3dpdGNoIChzdGFydCkge1xuICAgICAgICBjYXNlICdqcGcnOlxuICAgICAgICBjYXNlICdwbmcnOlxuICAgICAgICAgICAgcmV0dXJuIGNvbXByZXNzSnBnQW5kUG5nO1xuICAgICAgICBjYXNlICdwdnInOlxuICAgICAgICAgICAgcmV0dXJuIGNvbXByZXNzUFZSO1xuICAgICAgICBjYXNlICdldGMnOlxuICAgICAgICAgICAgcmV0dXJuIGNvbXByZXNzRXRjO1xuICAgICAgICBjYXNlICd3ZWInOlxuICAgICAgICAgICAgcmV0dXJuIGNvbXByZXNzV2VicDtcbiAgICAgICAgY2FzZSAnYXN0JzpcbiAgICAgICAgICAgIHJldHVybiBjb21wcmVzc0FzdGM7XG4gICAgfVxufVxuXG5mdW5jdGlvbiBwYXRjaENvbW1hbmQoY29tbWFuZDogc3RyaW5nLCBvcHRpb25zOiBhbnkpOiBzdHJpbmcge1xuICAgIHJldHVybiBuZXcgRnVuY3Rpb24oJ29wdGlvbnMnLCAnd2l0aChvcHRpb25zKXsgcmV0dXJuIFN0cmluZy5yYXdgJyArIGNvbW1hbmQgKyAnYH0nKShvcHRpb25zKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNvbXByZXNzQ3VzdG9tRm9ybWF0KGNvbmZpZzogSUNvbXByZXNzQ29uZmlnKSB7XG4gICAgY29uc3QgeyBzcmMsIGRlc3QsIGNvbXByZXNzT3B0aW9ucyB9ID0gY29uZmlnO1xuICAgIGNvbnN0IHsgY29tbWFuZCwgcGF0aCB9ID0gY29uZmlnLmN1c3RvbUNvbmZpZyE7XG4gICAgY29uc3QgcmF3UGF0aCA9IHV0aWxzLlBhdGgucmVzb2x2ZVRvUmF3KHBhdGgpO1xuICAgIGNvbnN0IHRvb2xEaXIgPSBQYXRoLmRpcm5hbWUocmF3UGF0aCk7XG4gICAgY29uc3Qgb3B0cyA9IHtcbiAgICAgICAgY3dkOiB0b29sRGlyLFxuICAgICAgICBwcmVmaXg6ICdbY3VzdG9tIGNvbXByZXNzXScsXG4gICAgfTtcbiAgICBjb25zdCBuZXdDb21tYW5kID0gcGF0Y2hDb21tYW5kKGNvbW1hbmQsIHtcbiAgICAgICAgLi4uY29tcHJlc3NPcHRpb25zLFxuICAgICAgICBzcmMsXG4gICAgICAgIGRlc3QsXG4gICAgfSk7XG4gICAgY29uc3QgcGFyYW1zID0gbmV3Q29tbWFuZC5zcGxpdCgnICcpLmZpbHRlcigodmFsKSA9PiAhIXZhbCk7XG4gICAgY29uc29sZS5kZWJ1ZyhgY3VzdG9tIGNvbXByZXNzIGNvbW1hbmQgOiAke3Jhd1BhdGh9ICR7bmV3Q29tbWFuZH1gKTtcbiAgICBhd2FpdCBxdWlja1NwYXduKHJhd1BhdGgsIHBhcmFtcywgb3B0cyk7XG5cbn1cblxuLy8g5Li6IHB2ciDliJvlu7rkuIDlvKAgcmdiIGF0bGFzIOi0tOWbvlxuLy8g6LS05Zu+55qE5LiK5Y2K6YOo5YiG5a2Y5Y6f5Zu+55qEIHJnYiDlgLzvvIzkuIvljYrpg6jlrZjljp/lm77nmoQgYWxwaGEg5YC8XG5hc3luYyBmdW5jdGlvbiBjcmVhdGVBbHBoYUF0bGFzKHNyYzogc3RyaW5nLCBkZXN0OiBzdHJpbmcpIHtcbiAgICBjb25zdCBpbWFnZSA9IG5ldyBTaGFycChzcmMpO1xuICAgIGNvbnN0IG1ldGFEYXRhID0gYXdhaXQgaW1hZ2UubWV0YWRhdGEoKTtcbiAgICBjb25zdCB3aWR0aCA9IG1ldGFEYXRhLndpZHRoO1xuICAgIGNvbnN0IGhlaWdodCA9IG1ldGFEYXRhLmhlaWdodDtcblxuICAgIC8vIHB2ciDmoLzlvI/pnIDopoHplb/lrr3kuLogMiDnmoTmrKHluYLvvIzlubbkuJTpnIDopoHkuLrmraPmlrnlvaJcbiAgICAvLyDopoHmraPnoa7orqHnrpflh7rkuIvljYrpg6jliIbnmoTotbflp4vlgLzpnIDopoHmj5DliY3nrpflpb3mraPmlrnlvaIgMiDmrKHluYLnmoTlgLxcbiAgICBjb25zdCByZXNpemVkV2lkdGggPSByb3VuZFRvUG93ZXJPZlR3byh3aWR0aCk7XG4gICAgbGV0IHJlc2l6ZWRIZWlnaHQgPSByb3VuZFRvUG93ZXJPZlR3byhoZWlnaHQpO1xuXG4gICAgaWYgKHJlc2l6ZWRIZWlnaHQgPCByZXNpemVkV2lkdGggLyAyKSB7XG4gICAgICAgIHJlc2l6ZWRIZWlnaHQgPSByZXNpemVkV2lkdGggLyAyO1xuICAgIH1cblxuICAgIGNvbnN0IGlucHV0RGF0YSA9IGF3YWl0IGltYWdlLnJhdygpLnRvQnVmZmVyKCk7XG4gICAgY29uc3QgY2hhbm5lbHMgPSAzO1xuICAgIGNvbnN0IHJnYlBpeGVsID0gMHgwMDAwMDA7XG4gICAgY29uc3Qgb3V0cHV0U2l6ZSA9IHdpZHRoICogMiAqIHJlc2l6ZWRIZWlnaHQgKiBjaGFubmVscztcbiAgICBjb25zdCBvdXRwdXREYXRhID0gQnVmZmVyLmFsbG9jKG91dHB1dFNpemUsIHJnYlBpeGVsKTtcblxuICAgIGxldCBvdXRwdXRJbmRleDtcbiAgICBsZXQgb3V0cHV0QWxwaGFJbmRleDtcbiAgICBmb3IgKGxldCByb3cgPSAwOyByb3cgPCBoZWlnaHQ7IHJvdysrKSB7XG4gICAgICAgIGZvciAobGV0IGNvbCA9IDA7IGNvbCA8IHdpZHRoOyBjb2wrKykge1xuICAgICAgICAgICAgLy8g6K6+572uIHJnYiDlgLzliLDkuIrljYrpg6jliIZcbiAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gcm93ICogd2lkdGggKyBjb2w7XG4gICAgICAgICAgICBjb25zdCBpbnB1dEluZGV4ID0gaW5kZXggKiA0O1xuICAgICAgICAgICAgb3V0cHV0SW5kZXggPSBpbmRleCAqIDM7XG4gICAgICAgICAgICBvdXRwdXREYXRhW291dHB1dEluZGV4XSA9IGlucHV0RGF0YVtpbnB1dEluZGV4XTtcbiAgICAgICAgICAgIG91dHB1dERhdGFbb3V0cHV0SW5kZXggKyAxXSA9IGlucHV0RGF0YVtpbnB1dEluZGV4ICsgMV07XG4gICAgICAgICAgICBvdXRwdXREYXRhW291dHB1dEluZGV4ICsgMl0gPSBpbnB1dERhdGFbaW5wdXRJbmRleCArIDJdO1xuXG4gICAgICAgICAgICAvLyDorr7nva4gYWxwaGEg5YC85Yiw5LiL5Y2K6YOo5YiGXG4gICAgICAgICAgICBvdXRwdXRBbHBoYUluZGV4ID0gKChyb3cgKyByZXNpemVkSGVpZ2h0KSAqIHdpZHRoICsgY29sKSAqIDM7XG4gICAgICAgICAgICBjb25zdCBhbHBoYSA9IGlucHV0SW5kZXggKyAzO1xuICAgICAgICAgICAgb3V0cHV0RGF0YVtvdXRwdXRBbHBoYUluZGV4XSA9IGlucHV0RGF0YVthbHBoYV07XG4gICAgICAgICAgICBvdXRwdXREYXRhW291dHB1dEFscGhhSW5kZXggKyAxXSA9IGlucHV0RGF0YVthbHBoYV07XG4gICAgICAgICAgICBvdXRwdXREYXRhW291dHB1dEFscGhhSW5kZXggKyAyXSA9IGlucHV0RGF0YVthbHBoYV07XG4gICAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgb3B0cyA9IHsgcmF3OiB7IHdpZHRoLCBoZWlnaHQ6IHJlc2l6ZWRIZWlnaHQgKiAyLCBjaGFubmVscyB9IH07XG4gICAgZW5zdXJlRGlyU3luYyhQYXRoLmRpcm5hbWUoZGVzdCkpO1xuICAgIGF3YWl0IFNoYXJwKG91dHB1dERhdGEsIG9wdHMpLnRvRmlsZShkZXN0KTtcbn1cbiJdfQ==