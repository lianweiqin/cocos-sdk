System.register("q-bundled:///fs/pal/wasm/wasm-nodejs.js", ["../integrity-check.js"], function (_export, _context) {
  "use strict";

  var checkPalIntegrity, withImpl;
  /*
   Copyright (c) 2023 Xiamen Yaji Software Co., Ltd.
  
   https://www.cocos.com/
  
   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights to
   use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
   of the Software, and to permit persons to whom the Software is furnished to do so,
   subject to the following conditions:
  
   The above copyright notice and this permission notice shall be included in
   all copies or substantial portions of the Software.
  
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
   THE SOFTWARE.
  */

  function instantiateWasm(wasmUrl, importObject) {
    return fetchBuffer(wasmUrl).then(arrayBuffer => WebAssembly.instantiate(arrayBuffer, importObject));
  }
  function fetchBuffer(binaryUrl) {
    return new Promise((resolve, reject) => {
      try {
        const externalRoot = `${globalThis.nodeEnv.enginePath}/native/external/`;
        binaryUrl = binaryUrl.replace('external:', externalRoot);
        const fs = globalThis.nodeEnv.require('fs-extra');
        const arrayBuffer = fs.readFileSync(binaryUrl);
        resolve(arrayBuffer);
      } catch (e) {
        reject(e);
      }
    });
  }
  function fetchUrl(binaryUrl) {
    return new Promise((resolve, reject) => {
      try {
        const externalRoot = `${globalThis.nodeEnv.enginePath}/native/external/`;
        binaryUrl = binaryUrl.replace('external:', externalRoot);
        resolve(binaryUrl);
      } catch (e) {
        reject(e);
      }
    });
  }
  function ensureWasmModuleReady() {
    return Promise.resolve();
  }
  _export({
    instantiateWasm: instantiateWasm,
    fetchBuffer: fetchBuffer,
    fetchUrl: fetchUrl,
    ensureWasmModuleReady: ensureWasmModuleReady
  });
  return {
    setters: [function (_integrityCheckJs) {
      checkPalIntegrity = _integrityCheckJs.checkPalIntegrity;
      withImpl = _integrityCheckJs.withImpl;
    }],
    execute: function () {
      checkPalIntegrity(withImpl());
    }
  };
});