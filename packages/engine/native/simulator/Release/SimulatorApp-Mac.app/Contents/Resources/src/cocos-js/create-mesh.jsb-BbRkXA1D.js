System.register(['./index.jsb-BZt-_ZqE.js', './buffer-DvDMCNAE.js', './device-DIYeNSen.js', './index-DWVB3RuA.js', './system-info-i27D3xtL.js'], (function (exports) {
    'use strict';
    var readBuffer, AttributeName, FormatInfos, Format, cclegacy;
    return {
        setters: [null, function (module) {
            readBuffer = module.r;
        }, function (module) {
            AttributeName = module.y;
            FormatInfos = module.a;
            Format = module.F;
        }, null, function (module) {
            cclegacy = module.c;
        }],
        execute: (function () {

            exports("r", readMesh);

            var _keyMap;
            (function (_keyMap) {
              _keyMap[_keyMap["positions"] = AttributeName.ATTR_POSITION] = "positions";
              _keyMap[_keyMap["normals"] = AttributeName.ATTR_NORMAL] = "normals";
              _keyMap[_keyMap["uvs"] = AttributeName.ATTR_TEX_COORD] = "uvs";
              _keyMap[_keyMap["colors"] = AttributeName.ATTR_COLOR] = "colors";
            })(_keyMap || (_keyMap = {}));
            function readMesh(mesh, iPrimitive = 0) {
              const out = {
                positions: []
              };
              const dataView = new DataView(mesh.data.buffer, mesh.data.byteOffset, mesh.data.byteLength);
              const struct = mesh.struct;
              const primitive = struct.primitives[iPrimitive];
              for (const idx of primitive.vertexBundelIndices) {
                const bundle = struct.vertexBundles[idx];
                let offset = bundle.view.offset;
                const {
                  length,
                  stride
                } = bundle.view;
                for (const attr of bundle.attributes) {
                  const name = _keyMap[attr.name];
                  if (name) {
                    out[name] = (out[name] || []).concat(readBuffer(dataView, attr.format, offset, length, stride));
                  }
                  offset += FormatInfos[attr.format].size;
                }
              }
              const view = primitive.indexView;
              out.indices = readBuffer(dataView, Format[`R${view.stride * 8}UI`], view.offset, view.length);
              return out;
            }

            const MeshUtils = exports("M", jsb.MeshUtils);
            const createMesh = exports("c", MeshUtils.createMesh);
            MeshUtils.createDynamicMesh;
            cclegacy.MeshUtils = jsb.MeshUtils;

        })
    };
}));
