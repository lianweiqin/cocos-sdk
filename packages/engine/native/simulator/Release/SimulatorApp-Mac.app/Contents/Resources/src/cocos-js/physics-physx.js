System.register(['./physics-selector-Bt48Elsj.js', './system-info-i27D3xtL.js', './index-DWVB3RuA.js', './physics-enum-e-60GNTI.js'], (function (exports) {
    'use strict';
    var selector;
    return {
        setters: [function (module) {
            selector = module.s;
        }, null, null, null],
        execute: (function () {

            exports("loadWasmModulePhysX", loadWasmModulePhysX);

            selector.id = 'physx';
            function loadWasmModulePhysX() {
              return Promise.resolve();
            }

        })
    };
}));
