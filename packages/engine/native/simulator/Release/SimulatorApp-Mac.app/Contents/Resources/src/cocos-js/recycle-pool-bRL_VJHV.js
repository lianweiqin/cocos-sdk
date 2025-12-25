System.register(['./system-info-i27D3xtL.js'], (function (exports) {
    'use strict';
    var ScalableContainer;
    return {
        setters: [function (module) {
            ScalableContainer = module.S;
        }],
        execute: (function () {

            class RecyclePool extends ScalableContainer {
              constructor(fn, size, dtor) {
                super();
                this._count$ = 0;
                this._fn = fn;
                this._dtor = dtor || null;
                this._data$ = new Array(size);
                this._initSize$ = size;
                for (let i = 0; i < size; ++i) {
                  this._data$[i] = fn();
                }
              }
              get length() {
                return this._count$;
              }
              get data() {
                return this._data$;
              }
              reset() {
                this._count$ = 0;
              }
              resize(size) {
                if (size > this._data$.length) {
                  for (let i = this._data$.length; i < size; ++i) {
                    this._data$[i] = this._fn();
                  }
                }
              }
              add() {
                if (this._count$ >= this._data$.length) {
                  this.resize(this._data$.length << 1);
                }
                return this._data$[this._count$++];
              }
              destroy() {
                if (this._dtor) {
                  for (let i = 0; i < this._data$.length; i++) {
                    this._dtor(this._data$[i]);
                  }
                }
                this._data$.length = 0;
                this._count$ = 0;
                super.destroy();
              }
              tryShrink() {
                if (this._data$.length >> 2 > this._count$) {
                  const length = Math.max(this._initSize$, this._data$.length >> 1);
                  if (this._dtor) {
                    for (let i = length; i < this._data$.length; i++) {
                      this._dtor(this._data$[i]);
                    }
                  }
                  this._data$.length = length;
                }
              }
              removeAt(idx) {
                if (idx >= this._count$) {
                  return;
                }
                const last = this._count$ - 1;
                const tmp = this._data$[idx];
                this._data$[idx] = this._data$[last];
                this._data$[last] = tmp;
                this._count$ -= 1;
              }
            } exports("R", RecyclePool);

        })
    };
}));
