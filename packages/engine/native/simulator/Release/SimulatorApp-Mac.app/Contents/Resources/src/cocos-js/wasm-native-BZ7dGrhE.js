System.register(['./system-info-i27D3xtL.js', './impl-B3UOfqGb.js'], (function (exports) {
    'use strict';
    var EDITOR, native;
    return {
        setters: [function (module) {
            EDITOR = module.E;
        }, function (module) {
            native = module.n;
        }],
        execute: (function () {

            exports({
                e: ensureWasmModuleReady,
                f: fetchUrl,
                i: instantiateWasm
            });

            function instantiateWasm(wasmUrl, importObject) {
              return fetchBuffer(wasmUrl).then(arrayBuffer => WebAssembly.instantiate(arrayBuffer, importObject));
            }
            function fetchBuffer(binaryUrl) {
              return new Promise((resolve, reject) => {
                try {
                  if (EDITOR) ;
                  binaryUrl = `src/cocos-js/${binaryUrl}`;
                  const arrayBuffer = native.fileUtils.getDataFromFile(binaryUrl);
                  resolve(arrayBuffer);
                } catch (e) {
                  reject(e);
                }
              });
            }
            function fetchUrl(binaryUrl) {
              return new Promise((resolve, reject) => {
                try {
                  if (EDITOR) ;
                  binaryUrl = `src/cocos-js/${binaryUrl}`;
                  resolve(binaryUrl);
                } catch (e) {
                  reject(e);
                }
              });
            }
            function ensureWasmModuleReady() {
              return Promise.resolve();
            }

        })
    };
}));
