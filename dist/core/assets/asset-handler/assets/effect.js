"use strict";
/* eslint-disable no-useless-escape */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EffectHandler = exports.autoGenEffectBinInfo = void 0;
exports.afterImport = afterImport;
exports.recompileAllEffects = recompileAllEffects;
const asset_db_1 = require("@cocos/asset-db");
const cc_1 = require("cc");
const custom_pipeline_1 = require("cc/editor/custom-pipeline");
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const effect_compiler_1 = require("../../effect-compiler");
const utils_1 = require("../utils");
const zlib_1 = __importDefault(require("zlib"));
const asset_config_1 = __importDefault(require("../../asset-config"));
// 当某个头文件请求没找到，尝试把这个请求看成相对当前 effect 的路径，返回实际头文件路径再尝试找一下
const closure = { root: '', dir: '' };
effect_compiler_1.options.throwOnWarning = true; // be more strict on the user input for now
effect_compiler_1.options.skipParserTest = true; // we are guaranteed to have GL backend test here, so parser tests are not really that helpful anyways
effect_compiler_1.options.getAlternativeChunkPaths = (path) => {
    return [(0, path_1.relative)(closure.root, (0, path_1.resolve)(closure.dir, path)).replace(/\\/g, '/')];
};
// 依然没有找到时，可能是依赖头文件还没有注册，尝试去每个 DB 搜一遍
effect_compiler_1.options.chunkSearchFn = (names) => {
    const res = { name: undefined, content: undefined };
    (0, asset_db_1.forEach)((db) => {
        if (res.content !== undefined) {
            return;
        }
        for (let i = 0; i < names.length; i++) {
            // user input path first
            const name = names[i];
            const file = (0, path_1.resolve)(db.options.target, 'chunks', name + '.chunk');
            if (!(0, fs_extra_1.existsSync)(file)) {
                continue;
            }
            res.name = name;
            res.content = (0, fs_extra_1.readFileSync)(file, { encoding: 'utf-8' });
            break;
        }
    });
    return res;
};
exports.autoGenEffectBinInfo = {
    // 是否要在导入 effect 后自动重新生成 effect.bin
    autoGenEffectBin: false,
    waitingGenEffectBin: false,
    waitingGenEffectBinTimmer: null,
};
exports.EffectHandler = {
    // Handler 的名字，用于指定 Handler as 等
    name: 'effect',
    // 引擎内对应的类型
    assetType: 'cc.EffectAsset',
    createInfo: {
        generateMenuInfo() {
            return [
                {
                    label: 'i18n:ENGINE.assets.newEffect',
                    fullFileName: 'effect.effect',
                    template: `db://internal/default_file_content/${exports.EffectHandler.name}/default.effect`,
                    group: 'effect',
                    name: 'default',
                },
                {
                    label: 'i18n:ENGINE.assets.newSurfaceEffect',
                    fullFileName: 'surface-effect.effect',
                    template: `db://internal/default_file_content/${exports.EffectHandler.name}/effect-surface.effect`,
                    group: 'effect',
                    name: 'surface',
                },
            ];
        },
    },
    open: utils_1.openCode,
    customOperationMap: {
        /**
         * 编译 effect
         * @param name - 用于自定义 buildEffect 后 Effect 的名字
         * @param effectContent - 用于自定义 effect 内容
         * @return { IEffectInfo | null }
         */
        'build-effect': {
            async operator(name, effectContent) {
                try {
                    return (0, effect_compiler_1.buildEffect)(name, effectContent);
                }
                catch (e) {
                    console.error(e);
                    return null;
                }
            },
        },
        /**
         * 添加着色器片段
         * @param name - 着色器片段的名字
         * @param content - 着色器片段具体内容
         */
        'add-chunk': {
            async operator(name, content) {
                (0, effect_compiler_1.addChunk)(name, content);
            },
        },
    },
    importer: {
        // 版本号如果变更，则会强制重新导入
        version: '1.7.1',
        /**
         * 实际导入流程
         * 需要自己控制是否生成、拷贝文件
         * @param asset
         */
        async import(asset) {
            try {
                if (asset instanceof asset_db_1.Asset) {
                    await generateEffectAsset(asset, asset.source, asset.source);
                }
                else {
                    await generateEffectAsset(asset, asset.parent.source, asset.parent.getFilePath('.effect'));
                }
                return true;
            }
            catch (err) {
                console.error(err);
                return false;
            }
        },
    },
};
exports.default = exports.EffectHandler;
/**
 * 在 library 里生成对应的 effectAsset 对象
 * @param asset 资源数据
 * @param sourceFile
 */
async function generateEffectAsset(asset, assetSourceFile, effectSourceFile) {
    const target = asset._assetDB.options.target;
    closure.root = (0, path_1.join)(target, 'chunks');
    closure.dir = (0, path_1.dirname)(assetSourceFile);
    const path = (0, path_1.relative)((0, path_1.join)(target, 'effects'), closure.dir).replace(/\\/g, '/');
    const name = path + (path.length ? '/' : '') + (0, path_1.basename)(effectSourceFile, (0, path_1.extname)(effectSourceFile));
    const content = (0, fs_extra_1.readFileSync)(effectSourceFile, { encoding: 'utf-8' });
    const effect = (0, effect_compiler_1.buildEffect)(name, content);
    // 记录 effect 的头文件依赖
    (0, asset_db_1.forEach)((db) => {
        for (const header of effect.dependencies) {
            asset.depend((0, path_1.resolve)(db.options.target, 'chunks', header + '.chunk'));
        }
    });
    const result = new cc_1.EffectAsset();
    Object.assign(result, effect);
    // 引擎数据结构不变，保留 hideInEditor 属性
    if (effect.editor && effect.editor.hide) {
        result.hideInEditor = true;
    }
    // 添加 meta 文件中的 combinations
    if (asset.userData) {
        if (asset.userData.combinations) {
            result.combinations = asset.userData.combinations;
        }
        if (effect.editor) {
            asset.userData.editor = effect.editor;
        }
        else {
            // 已存在的需要清空
            asset.userData.editor = undefined;
        }
    }
    const serializeJSON = EditorExtends.serialize(result);
    await asset.saveToLibrary('.json', serializeJSON);
    const depends = (0, utils_1.getDependUUIDList)(serializeJSON);
    asset.setData('depends', depends);
    exports.autoGenEffectBinInfo.waitingGenEffectBin = true;
    if (asset._assetDB.flag.started && exports.autoGenEffectBinInfo.autoGenEffectBin) {
        // 导入 500ms 后自动重新编译所有 effect
        exports.autoGenEffectBinInfo.waitingGenEffectBinTimmer && clearTimeout(exports.autoGenEffectBinInfo.waitingGenEffectBinTimmer);
        exports.autoGenEffectBinInfo.waitingGenEffectBinTimmer = setTimeout(() => {
            afterImport();
        }, 500);
    }
}
function _rebuildDescriptorHierarchy(effectArray) {
    const effects = [];
    for (const effectAsset of effectArray) {
        // 临时文件路径
        const tempFile = (0, path_1.join)(effectAsset.temp, 'materialxxx.json');
        // 这个 temp 文件夹在资源重新导入的时候，会被清空
        // 所以判断我们的缓存是否存在，就可以知道这个资源有没有被修改，需不需要重新计算
        if ((0, fs_extra_1.existsSync)(tempFile)) {
            // 跳过之前已经计算的 effect
            continue;
        }
        effects.push(effectAsset);
    }
    return effects;
}
async function buildCustomLayout(currEffectArray, lgData) {
    // 收集所有 Descriptor 的 Visibility 信息
    const visg = new custom_pipeline_1.VisibilityGraph();
    for (const effectAsset of currEffectArray) {
        const libraryFile = effectAsset.library + '.json';
        const json = await (0, fs_extra_1.readJSON)(libraryFile);
        // @ts-ignore TS2339
        const effect = cc.deserialize(json);
        // 合并所有 effect 的 visibility 信息
        visg.mergeEffect(effect);
    }
    const lgInfo = new custom_pipeline_1.LayoutGraphInfo(visg);
    for (const effectAsset of currEffectArray) {
        // 导入后的 effectAsset json，引擎类型序列化后的数据
        const libraryFile = effectAsset.library + '.json';
        const json = await (0, fs_extra_1.readJSON)(libraryFile);
        // @ts-ignore TS2339
        const effect = cc.deserialize(json);
        // 添加 effect
        lgInfo.addEffect(effect);
    }
    if (lgInfo.build()) {
        console.error('build failed');
    }
    (0, custom_pipeline_1.buildLayoutGraphData)(lgInfo.lg, lgData);
}
/** source/contributions/asset-db-hook
 * effect 导入器比较特殊，单独增加了一个在所有 effect 导入完成后的钩子
 * 这个函数名字是固定的，如果需要修改，需要一同修改 cocos-editor 仓库里的 asset-db 插件代码
 * @param effectArray
 * @param force 强制重编
 */
async function afterImport(force) {
    const effectList = [];
    if (!effectList.length) {
        console.debug('no effect to compile');
        return;
    }
    (0, asset_db_1.forEach)((database) => {
        database.path2asset.forEach((asset) => {
            if (asset.meta.importer === 'effect') {
                effectList.push(asset);
            }
        });
    });
    await recompileAllEffects(effectList, force);
}
function forceRecompileEffects(file) {
    const data = (0, fs_extra_1.readFileSync)(file, { encoding: 'binary' });
    const effect = Buffer.from(data, 'binary');
    if (effect.length < 8) {
        console.error('effect.bin size is too small');
        return true;
    }
    // Read header
    const numVertices = effect.readUint32LE();
    // Check if engine supports compressed effect
    const isEngineSupportCompressedEffect = !!custom_pipeline_1.getLayoutGraphDataVersion;
    const isBinaryCompressed = numVertices === 0xffffffff;
    //------------------------------------------------------------------
    // Engine does not support compressed effect
    //------------------------------------------------------------------
    if (!isEngineSupportCompressedEffect) {
        // 1. Binary is compressed, need to recompile
        // 2. Binary is uncompressed, no need to recompile
        return isBinaryCompressed;
    }
    //------------------------------------------------------------------
    // Engine supports compressed effect
    //------------------------------------------------------------------
    // 3. Binary is uncompressed (Incompatible)
    if (!isBinaryCompressed) {
        return true;
    }
    // Check binary version
    // 4. Engine compressed, Binary compressed (Compatible)
    const requiredVersion = (0, custom_pipeline_1.getLayoutGraphDataVersion)();
    const binaryVersion = effect.readUint32LE(4);
    // a) Version is different
    if (binaryVersion < requiredVersion) {
        return true;
    }
    else if (binaryVersion > requiredVersion) {
        console.debug(`effect.bin version ${binaryVersion} is newer than required version ${requiredVersion}`);
        return true;
    }
    // b) Version is the same
    return false;
}
/**
 * 编译所有的 effect
 * 调用入口：source/contributions/asset-db-script
 * 调用入口：this.afterImport
 * @param effectArray
 * @param force 强制重编
 */
async function recompileAllEffects(effectArray, force) {
    const file = (0, path_1.join)(asset_config_1.default.data.tempRoot, 'asset-db/effect/effect.bin');
    // 存在等待刷新的指令或者 effect.bin 不存在时，就重新生成
    if (force || exports.autoGenEffectBinInfo.waitingGenEffectBin || !(0, fs_extra_1.existsSync)(file) || forceRecompileEffects(file)) {
        // 仅编译导入正常的 effect
        effectArray = effectArray.filter((asset) => asset.imported);
        exports.autoGenEffectBinInfo.waitingGenEffectBin = false;
        exports.autoGenEffectBinInfo.waitingGenEffectBinTimmer && clearTimeout(exports.autoGenEffectBinInfo.waitingGenEffectBinTimmer);
        const lgData = new custom_pipeline_1.LayoutGraphData();
        await buildCustomLayout(effectArray, lgData);
        // 写入一个二进制文件
        // 记得做好缓存管理，如果没有变化尽量减少 io
        await (0, fs_extra_1.ensureDir)((0, path_1.dirname)(file));
        // Serialize data
        const binaryData = new custom_pipeline_1.BinaryOutputArchive();
        (0, custom_pipeline_1.saveLayoutGraphData)(binaryData, lgData);
        const isEngineSupportCompressedEffect = !!custom_pipeline_1.getLayoutGraphDataVersion;
        if (isEngineSupportCompressedEffect) {
            // Compress data
            const compressed = zlib_1.default.deflateSync(binaryData.buffer, {
                level: zlib_1.default.constants.Z_BEST_COMPRESSION,
            });
            // Pack data
            const packedData = Buffer.alloc(compressed.length + 8);
            const version = (0, custom_pipeline_1.getLayoutGraphDataVersion)();
            packedData.writeUint32LE(0xffffffff, 0); // graph null vertex descriptor
            packedData.writeUint32LE(version, 4); // version
            packedData.set(compressed, 8); // data
            // Write to file
            await (0, fs_extra_1.writeFile)(file, packedData);
        }
        else {
            await (0, fs_extra_1.writeFile)(file, binaryData.buffer);
        }
        console.debug('recompile effect.bin success');
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZWZmZWN0LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL2NvcmUvYXNzZXRzL2Fzc2V0LWhhbmRsZXIvYXNzZXRzL2VmZmVjdC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiO0FBQUEsc0NBQXNDOzs7Ozs7QUEwUXRDLGtDQWNDO0FBMkRELGtEQXdDQztBQXpYRCw4Q0FBMEQ7QUFFMUQsMkJBQWlDO0FBQ2pDLCtEQVFtQztBQUNuQyx1Q0FBbUc7QUFDbkcsK0JBQTJFO0FBQzNFLDJEQUF1RTtBQUV2RSxvQ0FBdUQ7QUFDdkQsZ0RBQXdCO0FBQ3hCLHNFQUE2QztBQU03Qyx1REFBdUQ7QUFDdkQsTUFBTSxPQUFPLEdBQUcsRUFBRSxJQUFJLEVBQUUsRUFBRSxFQUFFLEdBQUcsRUFBRSxFQUFFLEVBQUUsQ0FBQztBQUN0Qyx5QkFBTyxDQUFDLGNBQWMsR0FBRyxJQUFJLENBQUMsQ0FBQywyQ0FBMkM7QUFDMUUseUJBQU8sQ0FBQyxjQUFjLEdBQUcsSUFBSSxDQUFDLENBQUMsc0dBQXNHO0FBQ3JJLHlCQUFPLENBQUMsd0JBQXdCLEdBQUcsQ0FBQyxJQUFZLEVBQUUsRUFBRTtJQUNoRCxPQUFPLENBQUMsSUFBQSxlQUFRLEVBQUMsT0FBTyxDQUFDLElBQUksRUFBRSxJQUFBLGNBQU8sRUFBQyxPQUFPLENBQUMsR0FBRyxFQUFFLElBQUksQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsQ0FBQyxDQUFDO0FBQ3BGLENBQUMsQ0FBQztBQUNGLHFDQUFxQztBQUNyQyx5QkFBTyxDQUFDLGFBQWEsR0FBRyxDQUFDLEtBQWUsRUFBRSxFQUFFO0lBQ3hDLE1BQU0sR0FBRyxHQUFlLEVBQUUsSUFBSSxFQUFFLFNBQVMsRUFBRSxPQUFPLEVBQUUsU0FBUyxFQUFFLENBQUM7SUFDaEUsSUFBQSxrQkFBTyxFQUFDLENBQUMsRUFBVyxFQUFFLEVBQUU7UUFDcEIsSUFBSSxHQUFHLENBQUMsT0FBTyxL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QWEsQ0FBQyxVQUFVLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQywrQkFBK0I7WUFDeEUsVUFBVSxDQUFDLGFBQWEsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxVQUFVO1lBQ2hELFVBQVUsQ0FBQyxHQUFHLENBQUMsVUFBVSxFQUFFLENBQUMsQ0FBQyxDQUFDLENBQUMsT0FBTztZQUV0QyxnQkFBZ0I7WUFDaEIsTUFBTSxJQUFBLG9CQUFTLEVBQUMsSUFBSSxFQUFFLFVBQVUsQ0FBQyxDQUFDO1FBQ3RDLENBQUM7YUFBTSxDQUFDO1lBQ0osTUFBTSxJQUFBLG9CQUFTLEVBQUMsSUFBSSxFQUFFLFVBQVUsQ0FBQyxNQUFNLENBQUMsQ0FBQztRQUM3QyxDQUFDO1FBRUQsT0FBTyxDQUFDLEtBQUssQ0FBQyw4QkFBOEIsQ0FBQyxDQUFDO0lBQ2xELENBQUM7QUFDTCxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiLyogZXNsaW50LWRpc2FibGUgbm8tdXNlbGVzcy1lc2NhcGUgKi9cblxuaW1wb3J0IHsgQXNzZXQsIEFzc2V0REIsIGZvckVhY2ggfSBmcm9tICdAY29jb3MvYXNzZXQtZGInO1xuaW1wb3J0IHsgQXNzZXRIYW5kbGVyLCBJQXNzZXQgfSBmcm9tICcuLi8uLi9AdHlwZXMvcHJvdGVjdGVkJztcbmltcG9ydCB7IEVmZmVjdEFzc2V0IH0gZnJvbSAnY2MnO1xuaW1wb3J0IHtcbiAgICBCaW5hcnlPdXRwdXRBcmNoaXZlLFxuICAgIExheW91dEdyYXBoRGF0YSxcbiAgICBzYXZlTGF5b3V0R3JhcGhEYXRhLFxuICAgIFZpc2liaWxpdHlHcmFwaCxcbiAgICBMYXlvdXRHcmFwaEluZm8sXG4gICAgYnVpbGRMYXlvdXRHcmFwaERhdGEsXG4gICAgZ2V0TGF5b3V0R3JhcGhEYXRhVmVyc2lvbixcbn0gZnJvbSAnY2MvZWRpdG9yL2N1c3RvbS1waXBlbGluZSc7XG5pbXBvcnQgeyBleGlzdHNTeW5jLCByZWFkRmlsZVN5bmMsIHdyaXRlRmlsZVN5bmMsIGVuc3VyZURpciwgcmVhZEpTT04sIHdyaXRlRmlsZSB9IGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCB7IGJhc2VuYW1lLCBkaXJuYW1lLCBleHRuYW1lLCBqb2luLCByZWxhdGl2ZSwgcmVzb2x2ZSB9IGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgYnVpbGRFZmZlY3QsIG9wdGlvbnMsIGFkZENodW5rIH0gZnJvbSAnLi4vLi4vZWZmZWN0LWNvbXBpbGVyJztcblxuaW1wb3J0IHsgZ2V0RGVwZW5kVVVJRExpc3QsIG9wZW5Db2RlIH0gZnJvbSAnLi4vdXRpbHMnO1xuaW1wb3J0IHpsaWIgZnJvbSAnemxpYic7XG5pbXBvcnQgYXNzZXRDb25maWcgZnJvbSAnLi4vLi4vYXNzZXQtY29uZmlnJztcblxuZXhwb3J0IGludGVyZmFjZSBJQ2h1bmtJbmZvIHtcbiAgICBuYW1lOiBzdHJpbmcgfCB1bmRlZmluZWQ7XG4gICAgY29udGVudDogc3RyaW5nIHwgdW5kZWZpbmVkO1xufVxuLy8g5b2T5p+Q5Liq5aS05paH5Lu26K+35rGC5rKh5om+5Yiw77yM5bCd6K+V5oqK6L+Z5Liq6K+35rGC55yL5oiQ55u45a+55b2T5YmNIGVmZmVjdCDnmoTot6/lvoTvvIzov5Tlm57lrp7pmYXlpLTmlofku7bot6/lvoTlho3lsJ3or5Xmib7kuIDkuItcbmNvbnN0IGNsb3N1cmUgPSB7IHJvb3Q6ICcnLCBkaXI6ICcnIH07XG5vcHRpb25zLnRocm93T25XYXJuaW5nID0gdHJ1ZTsgLy8gYmUgbW9yZSBzdHJpY3Qgb24gdGhlIHVzZXIgaW5wdXQgZm9yIG5vd1xub3B0aW9ucy5za2lwUGFyc2VyVGVzdCA9IHRydWU7IC8vIHdlIGFyZSBndWFyYW50ZWVkIHRvIGhhdmUgR0wgYmFja2VuZCB0ZXN0IGhlcmUsIHNvIHBhcnNlciB0ZXN0cyBhcmUgbm90IHJlYWxseSB0aGF0IGhlbHBmdWwgYW55d2F5c1xub3B0aW9ucy5nZXRBbHRlcm5hdGl2ZUNodW5rUGF0aHMgPSAocGF0aDogc3RyaW5nKSA9PiB7XG4gICAgcmV0dXJuIFtyZWxhdGl2ZShjbG9zdXJlLnJvb3QsIHJlc29sdmUoY2xvc3VyZS5kaXIsIHBhdGgpKS5yZXBsYWNlKC9cXFxcL2csICcvJyldO1xufTtcbi8vIOS+neeEtuayoeacieaJvuWIsOaXtu+8jOWPr+iDveaYr+S+nei1luWktOaWh+S7tui/mOayoeacieazqOWGjO+8jOWwneivleWOu+avj+S4qiBEQiDmkJzkuIDpgY1cbm9wdGlvbnMuY2h1bmtTZWFyY2hGbiA9IChuYW1lczogc3RyaW5nW10pID0+IHtcbiAgICBjb25zdCByZXM6IElDaHVua0luZm8gPSB7IG5hbWU6IHVuZGVmaW5lZCwgY29udGVudDogdW5kZWZpbmVkIH07XG4gICAgZm9yRWFjaCgoZGI6IEFzc2V0REIpID0+IHtcbiAgICAgICAgaWYgKHJlcy5jb250ZW50ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG5hbWVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICAvLyB1c2VyIGlucHV0IHBhdGggZmlyc3RcbiAgICAgICAgICAgIGNvbnN0IG5hbWUgPSBuYW1lc1tpXTtcbiAgICAgICAgICAgIGNvbnN0IGZpbGUgPSByZXNvbHZlKGRiLm9wdGlvbnMudGFyZ2V0LCAnY2h1bmtzJywgbmFtZSArICcuY2h1bmsnKTtcbiAgICAgICAgICAgIGlmICghZXhpc3RzU3luYyhmaWxlKSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmVzLm5hbWUgPSBuYW1lO1xuICAgICAgICAgICAgcmVzLmNvbnRlbnQgPSByZWFkRmlsZVN5bmMoZmlsZSwgeyBlbmNvZGluZzogJ3V0Zi04JyB9KTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgfSk7XG4gICAgcmV0dXJuIHJlcztcbn07XG5cbmV4cG9ydCBjb25zdCBhdXRvR2VuRWZmZWN0QmluSW5mbzoge1xuICAgIGF1dG9HZW5FZmZlY3RCaW46IGJvb2xlYW47XG4gICAgd2FpdGluZ0dlbkVmZmVjdEJpbjogYm9vbGVhbjtcbiAgICB3YWl0aW5nR2VuRWZmZWN0QmluVGltbWVyOiBOb2RlSlMuVGltZW91dCB8IG51bGw7XG59ID0ge1xuICAgIC8vIOaYr+WQpuimgeWcqOWvvOWFpSBlZmZlY3Qg5ZCO6Ieq5Yqo6YeN5paw55Sf5oiQIGVmZmVjdC5iaW5cbiAgICBhdXRvR2VuRWZmZWN0QmluOiBmYWxzZSxcbiAgICB3YWl0aW5nR2VuRWZmZWN0QmluOiBmYWxzZSxcbiAgICB3YWl0aW5nR2VuRWZmZWN0QmluVGltbWVyOiBudWxsLFxufTtcblxuZXhwb3J0IGNvbnN0IEVmZmVjdEhhbmRsZXI6IEFzc2V0SGFuZGxlciA9IHtcbiAgICAvLyBIYW5kbGVyIOeahOWQjeWtl++8jOeUqOS6juaMh+WumiBIYW5kbGVyIGFzIOetiVxuICAgIG5hbWU6ICdlZmZlY3QnLFxuXG4gICAgLy8g5byV5pOO5YaF5a+55bqU55qE57G75Z6LXG4gICAgYXNzZXRUeXBlOiAnY2MuRWZmZWN0QXNzZXQnLFxuXG4gICAgY3JlYXRlSW5mbzoge1xuICAgICAgICBnZW5lcmF0ZU1lbnVJbmZvKCkge1xuICAgICAgICAgICAgcmV0dXJuIFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIGxhYmVsOiAnaTE4bjpFTkdJTkUuYXNzZXRzLm5ld0VmZmVjdCcsXG4gICAgICAgICAgICAgICAgICAgIGZ1bGxGaWxlTmFtZTogJ2VmZmVjdC5lZmZlY3QnLFxuICAgICAgICAgICAgICAgICAgICB0ZW1wbGF0ZTogYGRiOi8vaW50ZXJuYWwvZGVmYXVsdF9maWxlX2NvbnRlbnQvJHtFZmZlY3RIYW5kbGVyLm5hbWV9L2RlZmF1bHQuZWZmZWN0YCxcbiAgICAgICAgICAgICAgICAgICAgZ3JvdXA6ICdlZmZlY3QnLFxuICAgICAgICAgICAgICAgICAgICBuYW1lOiAnZGVmYXVsdCcsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIGxhYmVsOiAnaTE4bjpFTkdJTkUuYXNzZXRzLm5ld1N1cmZhY2VFZmZlY3QnLFxuICAgICAgICAgICAgICAgICAgICBmdWxsRmlsZU5hbWU6ICdzdXJmYWNlLWVmZmVjdC5lZmZlY3QnLFxuICAgICAgICAgICAgICAgICAgICB0ZW1wbGF0ZTogYGRiOi8vaW50ZXJuYWwvZGVmYXVsdF9maWxlX2NvbnRlbnQvJHtFZmZlY3RIYW5kbGVyLm5hbWV9L2VmZmVjdC1zdXJmYWNlLmVmZmVjdGAsXG4gICAgICAgICAgICAgICAgICAgIGdyb3VwOiAnZWZmZWN0JyxcbiAgICAgICAgICAgICAgICAgICAgbmFtZTogJ3N1cmZhY2UnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdO1xuICAgICAgICB9LFxuICAgIH0sXG5cbiAgICBvcGVuOiBvcGVuQ29kZSxcblxuICAgIGN1c3RvbU9wZXJhdGlvbk1hcDoge1xuICAgICAgICAvKipcbiAgICAgICAgICog57yW6K+RIGVmZmVjdFxuICAgICAgICAgKiBAcGFyYW0gbmFtZSAtIOeUqOS6juiHquWumuS5iSBidWlsZEVmZmVjdCDlkI4gRWZmZWN0IOeahOWQjeWtl1xuICAgICAgICAgKiBAcGFyYW0gZWZmZWN0Q29udGVudCAtIOeUqOS6juiHquWumuS5iSBlZmZlY3Qg5YaF5a65XG4gICAgICAgICAqIEByZXR1cm4geyBJRWZmZWN0SW5mbyB8IG51bGwgfVxuICAgICAgICAgKi9cbiAgICAgICAgJ2J1aWxkLWVmZmVjdCc6IHtcbiAgICAgICAgICAgIGFzeW5jIG9wZXJhdG9yKG5hbWU6IHN0cmluZywgZWZmZWN0Q29udGVudDogc3RyaW5nKSB7XG4gICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGJ1aWxkRWZmZWN0KG5hbWUsIGVmZmVjdENvbnRlbnQpO1xuICAgICAgICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihlKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSxcbiAgICAgICAgfSxcblxuICAgICAgICAvKipcbiAgICAgICAgICog5re75Yqg552A6Imy5Zmo54mH5q61XG4gICAgICAgICAqIEBwYXJhbSBuYW1lIC0g552A6Imy5Zmo54mH5q6155qE5ZCN5a2XXG4gICAgICAgICAqIEBwYXJhbSBjb250ZW50IC0g552A6Imy5Zmo54mH5q615YW35L2T5YaF5a65XG4gICAgICAgICAqL1xuICAgICAgICAnYWRkLWNodW5rJzoge1xuICAgICAgICAgICAgYXN5bmMgb3BlcmF0b3IobmFtZTogc3RyaW5nLCBjb250ZW50OiBzdHJpbmcpIHtcbiAgICAgICAgICAgICAgICBhZGRDaHVuayhuYW1lLCBjb250ZW50KTtcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgfSxcblxuICAgIGltcG9ydGVyOiB7XG4gICAgICAgIC8vIOeJiOacrOWPt+WmguaenOWPmOabtO+8jOWImeS8muW8uuWItumHjeaWsOWvvOWFpVxuICAgICAgICB2ZXJzaW9uOiAnMS43LjEnLFxuXG4gICAgICAgIC8qKlxuICAgICAgICAgKiDlrp7pmYXlr7zlhaXmtYHnqItcbiAgICAgICAgICog6ZyA6KaB6Ieq5bex5o6n5Yi25piv5ZCm55Sf5oiQ44CB5ou36LSd5paH5Lu2XG4gICAgICAgICAqIEBwYXJhbSBhc3NldFxuICAgICAgICAgKi9cbiAgICAgICAgYXN5bmMgaW1wb3J0KGFzc2V0OiBJQXNzZXQpIHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgaWYgKGFzc2V0IGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgYXdhaXQgZ2VuZXJhdGVFZmZlY3RBc3NldChhc3NldCwgYXNzZXQuc291cmNlLCBhc3NldC5zb3VyY2UpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IGdlbmVyYXRlRWZmZWN0QXNzZXQoYXNzZXQsIGFzc2V0LnBhcmVudCEuc291cmNlLCBhc3NldC5wYXJlbnQhLmdldEZpbGVQYXRoKCcuZWZmZWN0JykpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoZXJyKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgfSxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IEVmZmVjdEhhbmRsZXI7XG5cbi8qKlxuICog5ZyoIGxpYnJhcnkg6YeM55Sf5oiQ5a+55bqU55qEIGVmZmVjdEFzc2V0IOWvueixoVxuICogQHBhcmFtIGFzc2V0IOi1hOa6kOaVsOaNrlxuICogQHBhcmFtIHNvdXJjZUZpbGVcbiAqL1xuYXN5bmMgZnVuY3Rpb24gZ2VuZXJhdGVFZmZlY3RBc3NldChhc3NldDogSUFzc2V0LCBhc3NldFNvdXJjZUZpbGU6IHN0cmluZywgZWZmZWN0U291cmNlRmlsZTogc3RyaW5nKSB7XG4gICAgY29uc3QgdGFyZ2V0ID0gYXNzZXQuX2Fzc2V0REIub3B0aW9ucy50YXJnZXQ7XG4gICAgY2xvc3VyZS5yb290ID0gam9pbih0YXJnZXQsICdjaHVua3MnKTtcbiAgICBjbG9zdXJlLmRpciA9IGRpcm5hbWUoYXNzZXRTb3VyY2VGaWxlKTtcbiAgICBjb25zdCBwYXRoID0gcmVsYXRpdmUoam9pbih0YXJnZXQsICdlZmZlY3RzJyksIGNsb3N1cmUuZGlyKS5yZXBsYWNlKC9cXFxcL2csICcvJyk7XG4gICAgY29uc3QgbmFtZSA9IHBhdGggKyAocGF0aC5sZW5ndGggPyAnLycgOiAnJykgKyBiYXNlbmFtZShlZmZlY3RTb3VyY2VGaWxlLCBleHRuYW1lKGVmZmVjdFNvdXJjZUZpbGUpKTtcblxuICAgIGNvbnN0IGNvbnRlbnQgPSByZWFkRmlsZVN5bmMoZWZmZWN0U291cmNlRmlsZSwgeyBlbmNvZGluZzogJ3V0Zi04JyB9KTtcbiAgICBjb25zdCBlZmZlY3QgPSBidWlsZEVmZmVjdChuYW1lLCBjb250ZW50KTtcblxuICAgIC8vIOiusOW9lSBlZmZlY3Qg55qE5aS05paH5Lu25L6d6LWWXG4gICAgZm9yRWFjaCgoZGI6IEFzc2V0REIpID0+IHtcbiAgICAgICAgZm9yIChjb25zdCBoZWFkZXIgb2YgZWZmZWN0LmRlcGVuZGVuY2llcykge1xuICAgICAgICAgICAgYXNzZXQuZGVwZW5kKHJlc29sdmUoZGIub3B0aW9ucy50YXJnZXQsICdjaHVua3MnLCBoZWFkZXIgKyAnLmNodW5rJykpO1xuICAgICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCByZXN1bHQgPSBuZXcgRWZmZWN0QXNzZXQoKTtcbiAgICBPYmplY3QuYXNzaWduKHJlc3VsdCwgZWZmZWN0KTtcblxuICAgIC8vIOW8leaTjuaVsOaNrue7k+aehOS4jeWPmO+8jOS/neeVmSBoaWRlSW5FZGl0b3Ig5bGe5oCnXG4gICAgaWYgKGVmZmVjdC5lZGl0b3IgJiYgZWZmZWN0LmVkaXRvci5oaWRlKSB7XG4gICAgICAgIHJlc3VsdC5oaWRlSW5FZGl0b3IgPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIOa3u+WKoCBtZXRhIOaWh+S7tuS4reeahCBjb21iaW5hdGlvbnNcbiAgICBpZiAoYXNzZXQudXNlckRhdGEpIHtcbiAgICAgICAgaWYgKGFzc2V0LnVzZXJEYXRhLmNvbWJpbmF0aW9ucykge1xuICAgICAgICAgICAgcmVzdWx0LmNvbWJpbmF0aW9ucyA9IGFzc2V0LnVzZXJEYXRhLmNvbWJpbmF0aW9ucztcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChlZmZlY3QuZWRpdG9yKSB7XG4gICAgICAgICAgICBhc3NldC51c2VyRGF0YS5lZGl0b3IgPSBlZmZlY3QuZWRpdG9yO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgLy8g5bey5a2Y5Zyo55qE6ZyA6KaB5riF56m6XG4gICAgICAgICAgICBhc3NldC51c2VyRGF0YS5lZGl0b3IgPSB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzZXJpYWxpemVKU09OID0gRWRpdG9yRXh0ZW5kcy5zZXJpYWxpemUocmVzdWx0KTtcbiAgICBhd2FpdCBhc3NldC5zYXZlVG9MaWJyYXJ5KCcuanNvbicsIHNlcmlhbGl6ZUpTT04pO1xuXG4gICAgY29uc3QgZGVwZW5kcyA9IGdldERlcGVuZFVVSURMaXN0KHNlcmlhbGl6ZUpTT04pO1xuICAgIGFzc2V0LnNldERhdGEoJ2RlcGVuZHMnLCBkZXBlbmRzKTtcbiAgICBhdXRvR2VuRWZmZWN0QmluSW5mby53YWl0aW5nR2VuRWZmZWN0QmluID0gdHJ1ZTtcblxuICAgIGlmIChhc3NldC5fYXNzZXREQi5mbGFnLnN0YXJ0ZWQgJiYgYXV0b0dlbkVmZmVjdEJpbkluZm8uYXV0b0dlbkVmZmVjdEJpbikge1xuICAgICAgICAvLyDlr7zlhaUgNTAwbXMg5ZCO6Ieq5Yqo6YeN5paw57yW6K+R5omA5pyJIGVmZmVjdFxuICAgICAgICBhdXRvR2VuRWZmZWN0QmluSW5mby53YWl0aW5nR2VuRWZmZWN0QmluVGltbWVyICYmIGNsZWFyVGltZW91dChhdXRvR2VuRWZmZWN0QmluSW5mby53YWl0aW5nR2VuRWZmZWN0QmluVGltbWVyKTtcbiAgICAgICAgYXV0b0dlbkVmZmVjdEJpbkluZm8ud2FpdGluZ0dlbkVmZmVjdEJpblRpbW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgYWZ0ZXJJbXBvcnQoKTtcbiAgICAgICAgfSwgNTAwKTtcbiAgICB9XG59XG5cbmZ1bmN0aW9uIF9yZWJ1aWxkRGVzY3JpcHRvckhpZXJhcmNoeShlZmZlY3RBcnJheTogQXNzZXRbXSkge1xuICAgIGNvbnN0IGVmZmVjdHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGVmZmVjdEFzc2V0IG9mIGVmZmVjdEFycmF5KSB7XG4gICAgICAgIC8vIOS4tOaXtuaWh+S7tui3r+W+hFxuICAgICAgICBjb25zdCB0ZW1wRmlsZSA9IGpvaW4oZWZmZWN0QXNzZXQudGVtcCwgJ21hdGVyaWFseHh4Lmpzb24nKTtcbiAgICAgICAgLy8g6L+Z5LiqIHRlbXAg5paH5Lu25aS55Zyo6LWE5rqQ6YeN5paw5a+85YWl55qE5pe25YCZ77yM5Lya6KKr5riF56m6XG4gICAgICAgIC8vIOaJgOS7peWIpOaWreaIkeS7rOeahOe8k+WtmOaYr+WQpuWtmOWcqO+8jOWwseWPr+S7peefpemBk+i/meS4qui1hOa6kOacieayoeacieiiq+S/ruaUue+8jOmcgOS4jemcgOimgemHjeaWsOiuoeeul1xuICAgICAgICBpZiAoZXhpc3RzU3luYyh0ZW1wRmlsZSkpIHtcbiAgICAgICAgICAgIC8vIOi3s+i/h+S5i+WJjeW3sue7j+iuoeeul+eahCBlZmZlY3RcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGVmZmVjdHMucHVzaChlZmZlY3RBc3NldCk7XG4gICAgfVxuICAgIHJldHVybiBlZmZlY3RzO1xufVxuXG5hc3luYyBmdW5jdGlvbiBidWlsZEN1c3RvbUxheW91dChjdXJyRWZmZWN0QXJyYXk6IEFzc2V0W10sIGxnRGF0YTogTGF5b3V0R3JhcGhEYXRhKSB7XG4gICAgLy8g5pS26ZuG5omA5pyJIERlc2NyaXB0b3Ig55qEIFZpc2liaWxpdHkg5L+h5oGvXG4gICAgY29uc3QgdmlzZyA9IG5ldyBWaXNpYmlsaXR5R3JhcGgoKTtcbiAgICBmb3IgKGNvbnN0IGVmZmVjdEFzc2V0IG9mIGN1cnJFZmZlY3RBcnJheSkge1xuICAgICAgICBjb25zdCBsaWJyYXJ5RmlsZSA9IGVmZmVjdEFzc2V0LmxpYnJhcnkgKyAnLmpzb24nO1xuICAgICAgICBjb25zdCBqc29uID0gYXdhaXQgcmVhZEpTT04obGlicmFyeUZpbGUpO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjMzOVxuICAgICAgICBjb25zdCBlZmZlY3QgPSBjYy5kZXNlcmlhbGl6ZShqc29uKSBhcyBFZmZlY3RBc3NldDtcbiAgICAgICAgLy8g5ZCI5bm25omA5pyJIGVmZmVjdCDnmoQgdmlzaWJpbGl0eSDkv6Hmga9cbiAgICAgICAgdmlzZy5tZXJnZUVmZmVjdChlZmZlY3QpO1xuICAgIH1cblxuICAgIGNvbnN0IGxnSW5mbyA9IG5ldyBMYXlvdXRHcmFwaEluZm8odmlzZyk7XG4gICAgZm9yIChjb25zdCBlZmZlY3RBc3NldCBvZiBjdXJyRWZmZWN0QXJyYXkpIHtcbiAgICAgICAgLy8g5a+85YWl5ZCO55qEIGVmZmVjdEFzc2V0IGpzb27vvIzlvJXmk47nsbvlnovluo/liJfljJblkI7nmoTmlbDmja5cbiAgICAgICAgY29uc3QgbGlicmFyeUZpbGUgPSBlZmZlY3RBc3NldC5saWJyYXJ5ICsgJy5qc29uJztcblxuICAgICAgICBjb25zdCBqc29uID0gYXdhaXQgcmVhZEpTT04obGlicmFyeUZpbGUpO1xuXG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyMzM5XG4gICAgICAgIGNvbnN0IGVmZmVjdCA9IGNjLmRlc2VyaWFsaXplKGpzb24pIGFzIEVmZmVjdEFzc2V0O1xuXG4gICAgICAgIC8vIOa3u+WKoCBlZmZlY3RcbiAgICAgICAgbGdJbmZvLmFkZEVmZmVjdChlZmZlY3QpO1xuICAgIH1cbiAgICBpZiAobGdJbmZvLmJ1aWxkKCkpIHtcbiAgICAgICAgY29uc29sZS5lcnJvcignYnVpbGQgZmFpbGVkJyk7XG4gICAgfVxuICAgIGJ1aWxkTGF5b3V0R3JhcGhEYXRhKGxnSW5mby5sZywgbGdEYXRhKTtcbn1cblxuLyoqIHNvdXJjZS9jb250cmlidXRpb25zL2Fzc2V0LWRiLWhvb2tcbiAqIGVmZmVjdCDlr7zlhaXlmajmr5TovoPnibnmrorvvIzljZXni6zlop7liqDkuobkuIDkuKrlnKjmiYDmnIkgZWZmZWN0IOWvvOWFpeWujOaIkOWQjueahOmSqeWtkFxuICog6L+Z5Liq5Ye95pWw5ZCN5a2X5piv5Zu65a6a55qE77yM5aaC5p6c6ZyA6KaB5L+u5pS577yM6ZyA6KaB5LiA5ZCM5L+u5pS5IGNvY29zLWVkaXRvciDku5PlupPph4znmoQgYXNzZXQtZGIg5o+S5Lu25Luj56CBXG4gKiBAcGFyYW0gZWZmZWN0QXJyYXlcbiAqIEBwYXJhbSBmb3JjZSDlvLrliLbph43nvJZcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGFmdGVySW1wb3J0KGZvcmNlPzogYm9vbGVhbikge1xuICAgIGNvbnN0IGVmZmVjdExpc3Q6IEFzc2V0W10gPSBbXTtcbiAgICBpZiAoIWVmZmVjdExpc3QubGVuZ3RoKSB7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoJ25vIGVmZmVjdCB0byBjb21waWxlJyk7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG4gICAgZm9yRWFjaCgoZGF0YWJhc2U6IEFzc2V0REIpID0+IHtcbiAgICAgICAgZGF0YWJhc2UucGF0aDJhc3NldC5mb3JFYWNoKChhc3NldCkgPT4ge1xuICAgICAgICAgICAgaWYgKGFzc2V0Lm1ldGEuaW1wb3J0ZXIgPT09ICdlZmZlY3QnKSB7XG4gICAgICAgICAgICAgICAgZWZmZWN0TGlzdC5wdXNoKGFzc2V0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfSk7XG4gICAgYXdhaXQgcmVjb21waWxlQWxsRWZmZWN0cyhlZmZlY3RMaXN0LCBmb3JjZSk7XG59XG5cbmZ1bmN0aW9uIGZvcmNlUmVjb21waWxlRWZmZWN0cyhmaWxlOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBjb25zdCBkYXRhID0gcmVhZEZpbGVTeW5jKGZpbGUsIHsgZW5jb2Rpbmc6ICdiaW5hcnknIH0pO1xuICAgIGNvbnN0IGVmZmVjdCA9IEJ1ZmZlci5mcm9tKGRhdGEsICdiaW5hcnknKTtcblxuICAgIGlmIChlZmZlY3QubGVuZ3RoIDwgOCkge1xuICAgICAgICBjb25zb2xlLmVycm9yKCdlZmZlY3QuYmluIHNpemUgaXMgdG9vIHNtYWxsJyk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIFJlYWQgaGVhZGVyXG4gICAgY29uc3QgbnVtVmVydGljZXMgPSBlZmZlY3QucmVhZFVpbnQzMkxFKCk7XG5cbiAgICAvLyBDaGVjayBpZiBlbmdpbmUgc3VwcG9ydHMgY29tcHJlc3NlZCBlZmZlY3RcbiAgICBjb25zdCBpc0VuZ2luZVN1cHBvcnRDb21wcmVzc2VkRWZmZWN0ID0gISFnZXRMYXlvdXRHcmFwaERhdGFWZXJzaW9uO1xuICAgIGNvbnN0IGlzQmluYXJ5Q29tcHJlc3NlZCA9IG51bVZlcnRpY2VzID09PSAweGZmZmZmZmZmO1xuXG4gICAgLy8tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAgICAvLyBFbmdpbmUgZG9lcyBub3Qgc3VwcG9ydCBjb21wcmVzc2VkIGVmZmVjdFxuICAgIC8vLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gICAgaWYgKCFpc0VuZ2luZVN1cHBvcnRDb21wcmVzc2VkRWZmZWN0KSB7XG4gICAgICAgIC8vIDEuIEJpbmFyeSBpcyBjb21wcmVzc2VkLCBuZWVkIHRvIHJlY29tcGlsZVxuICAgICAgICAvLyAyLiBCaW5hcnkgaXMgdW5jb21wcmVzc2VkLCBubyBuZWVkIHRvIHJlY29tcGlsZVxuICAgICAgICByZXR1cm4gaXNCaW5hcnlDb21wcmVzc2VkO1xuICAgIH1cblxuICAgIC8vLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gICAgLy8gRW5naW5lIHN1cHBvcnRzIGNvbXByZXNzZWQgZWZmZWN0XG4gICAgLy8tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAgICAvLyAzLiBCaW5hcnkgaXMgdW5jb21wcmVzc2VkIChJbmNvbXBhdGlibGUpXG4gICAgaWYgKCFpc0JpbmFyeUNvbXByZXNzZWQpIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgYmluYXJ5IHZlcnNpb25cbiAgICAvLyA0LiBFbmdpbmUgY29tcHJlc3NlZCwgQmluYXJ5IGNvbXByZXNzZWQgKENvbXBhdGlibGUpXG4gICAgY29uc3QgcmVxdWlyZWRWZXJzaW9uID0gZ2V0TGF5b3V0R3JhcGhEYXRhVmVyc2lvbigpO1xuICAgIGNvbnN0IGJpbmFyeVZlcnNpb24gPSBlZmZlY3QucmVhZFVpbnQzMkxFKDQpO1xuXG4gICAgLy8gYSkgVmVyc2lvbiBpcyBkaWZmZXJlbnRcbiAgICBpZiAoYmluYXJ5VmVyc2lvbiA8IHJlcXVpcmVkVmVyc2lvbikge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGJpbmFyeVZlcnNpb24gPiByZXF1aXJlZFZlcnNpb24pIHtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgZWZmZWN0LmJpbiB2ZXJzaW9uICR7YmluYXJ5VmVyc2lvbn0gaXMgbmV3ZXIgdGhhbiByZXF1aXJlZCB2ZXJzaW9uICR7cmVxdWlyZWRWZXJzaW9ufWApO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBiKSBWZXJzaW9uIGlzIHRoZSBzYW1lXG4gICAgcmV0dXJuIGZhbHNlO1xufVxuXG4vKipcbiAqIOe8luivkeaJgOacieeahCBlZmZlY3RcbiAqIOiwg+eUqOWFpeWPo++8mnNvdXJjZS9jb250cmlidXRpb25zL2Fzc2V0LWRiLXNjcmlwdFxuICog6LCD55So5YWl5Y+j77yadGhpcy5hZnRlckltcG9ydFxuICogQHBhcmFtIGVmZmVjdEFycmF5XG4gKiBAcGFyYW0gZm9yY2Ug5by65Yi26YeN57yWXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZWNvbXBpbGVBbGxFZmZlY3RzKGVmZmVjdEFycmF5OiBBc3NldFtdLCBmb3JjZT86IGJvb2xlYW4pIHtcbiAgICBjb25zdCBmaWxlID0gam9pbihhc3NldENvbmZpZy5kYXRhLnRlbXBSb290LCAnYXNzZXQtZGIvZWZmZWN0L2VmZmVjdC5iaW4nKTtcbiAgICAvLyDlrZjlnKjnrYnlvoXliLfmlrDnmoTmjIfku6TmiJbogIUgZWZmZWN0LmJpbiDkuI3lrZjlnKjml7bvvIzlsLHph43mlrDnlJ/miJBcbiAgICBpZiAoZm9yY2UgfHwgYXV0b0dlbkVmZmVjdEJpbkluZm8ud2FpdGluZ0dlbkVmZmVjdEJpbiB8fCAhZXhpc3RzU3luYyhmaWxlKSB8fCBmb3JjZVJlY29tcGlsZUVmZmVjdHMoZmlsZSkpIHtcbiAgICAgICAgLy8g5LuF57yW6K+R5a+85YWl5q2j5bi455qEIGVmZmVjdFxuICAgICAgICBlZmZlY3RBcnJheSA9IGVmZmVjdEFycmF5LmZpbHRlcigoYXNzZXQpID0+IGFzc2V0LmltcG9ydGVkKTtcbiAgICAgICAgYXV0b0dlbkVmZmVjdEJpbkluZm8ud2FpdGluZ0dlbkVmZmVjdEJpbiA9IGZhbHNlO1xuICAgICAgICBhdXRvR2VuRWZmZWN0QmluSW5mby53YWl0aW5nR2VuRWZmZWN0QmluVGltbWVyICYmIGNsZWFyVGltZW91dChhdXRvR2VuRWZmZWN0QmluSW5mby53YWl0aW5nR2VuRWZmZWN0QmluVGltbWVyKTtcbiAgICAgICAgY29uc3QgbGdEYXRhID0gbmV3IExheW91dEdyYXBoRGF0YSgpO1xuICAgICAgICBhd2FpdCBidWlsZEN1c3RvbUxheW91dChlZmZlY3RBcnJheSwgbGdEYXRhKTtcbiAgICAgICAgLy8g5YaZ5YWl5LiA5Liq5LqM6L+b5Yi25paH5Lu2XG4gICAgICAgIC8vIOiusOW+l+WBmuWlvee8k+WtmOeuoeeQhu+8jOWmguaenOayoeacieWPmOWMluWwvemHj+WHj+WwkSBpb1xuICAgICAgICBhd2FpdCBlbnN1cmVEaXIoZGlybmFtZShmaWxlKSk7XG5cbiAgICAgICAgLy8gU2VyaWFsaXplIGRhdGFcbiAgICAgICAgY29uc3QgYmluYXJ5RGF0YSA9IG5ldyBCaW5hcnlPdXRwdXRBcmNoaXZlKCk7XG4gICAgICAgIHNhdmVMYXlvdXRHcmFwaERhdGEoYmluYXJ5RGF0YSwgbGdEYXRhKTtcblxuICAgICAgICBjb25zdCBpc0VuZ2luZVN1cHBvcnRDb21wcmVzc2VkRWZmZWN0ID0gISFnZXRMYXlvdXRHcmFwaERhdGFWZXJzaW9uO1xuICAgICAgICBpZiAoaXNFbmdpbmVTdXBwb3J0Q29tcHJlc3NlZEVmZmVjdCkge1xuICAgICAgICAgICAgLy8gQ29tcHJlc3MgZGF0YVxuICAgICAgICAgICAgY29uc3QgY29tcHJlc3NlZCA9IHpsaWIuZGVmbGF0ZVN5bmMoYmluYXJ5RGF0YS5idWZmZXIsIHtcbiAgICAgICAgICAgICAgICBsZXZlbDogemxpYi5jb25zdGFudHMuWl9CRVNUX0NPTVBSRVNTSU9OLFxuICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgIC8vIFBhY2sgZGF0YVxuICAgICAgICAgICAgY29uc3QgcGFja2VkRGF0YSA9IEJ1ZmZlci5hbGxvYyhjb21wcmVzc2VkLmxlbmd0aCArIDgpO1xuICAgICAgICAgICAgY29uc3QgdmVyc2lvbiA9IGdldExheW91dEdyYXBoRGF0YVZlcnNpb24oKTtcbiAgICAgICAgICAgIHBhY2tlZERhdGEud3JpdGVVaW50MzJMRSgweGZmZmZmZmZmLCAwKTsgLy8gZ3JhcGggbnVsbCB2ZXJ0ZXggZGVzY3JpcHRvclxuICAgICAgICAgICAgcGFja2VkRGF0YS53cml0ZVVpbnQzMkxFKHZlcnNpb24sIDQpOyAvLyB2ZXJzaW9uXG4gICAgICAgICAgICBwYWNrZWREYXRhLnNldChjb21wcmVzc2VkLCA4KTsgLy8gZGF0YVxuXG4gICAgICAgICAgICAvLyBXcml0ZSB0byBmaWxlXG4gICAgICAgICAgICBhd2FpdCB3cml0ZUZpbGUoZmlsZSwgcGFja2VkRGF0YSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBhd2FpdCB3cml0ZUZpbGUoZmlsZSwgYmluYXJ5RGF0YS5idWZmZXIpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc29sZS5kZWJ1ZygncmVjb21waWxlIGVmZmVjdC5iaW4gc3VjY2VzcycpO1xuICAgIH1cbn1cbiJdfQ==