System.register("q-bundled:///fs/pal/pacer/pacer-nodejs.js", ["../integrity-check.js"], function (_export, _context) {
  "use strict";

  var checkPalIntegrity, withImpl, Pacer, FRAME_RESET_TIME;
  _export("Pacer", void 0);
  return {
    setters: [function (_integrityCheckJs) {
      checkPalIntegrity = _integrityCheckJs.checkPalIntegrity;
      withImpl = _integrityCheckJs.withImpl;
    }],
    execute: function () {
      /*
       Copyright (c) 2025 Xiamen Yaji Software Co., Ltd.
      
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
      FRAME_RESET_TIME = 2000;
      _export("Pacer", Pacer = class Pacer {
        constructor() {
          this._stHandle = 0;
          this._onTick = null;
          this._targetFrameRate = 60;
          this._frameTime = 0;
          this._startTime = 0;
          this._isPlaying = false;
          this._isPlaying = false;
        }
        get targetFrameRate() {
          return this._targetFrameRate;
        }
        set targetFrameRate(val) {
          if (this._targetFrameRate !== val) {
            this._targetFrameRate = val;
            this._frameTime = 1000 / this._targetFrameRate;
            if (this._isPlaying) {
              this.stop();
              this.start();
            }
          }
        }
        set onTick(val) {
          this._onTick = val;
        }
        get onTick() {
          return this._onTick;
        }
        start() {
          if (this._isPlaying) return;
          const updateCallback = () => {
            if (this._isPlaying) {
              this._stHandle = this._stTime(updateCallback);
            }
            if (this._onTick) {
              this._onTick();
            }
          };
          this._startTime = performance.now();
          this._stHandle = this._stTime(updateCallback);
          this._isPlaying = true;
        }
        stop() {
          if (!this._isPlaying) return;
          this._ctTime(this._stHandle);
          this._stHandle = 0;
          this._isPlaying = false;
        }
        _stTime(callback) {
          const currTime = performance.now();
          const elapseTime = Math.max(0, currTime - this._startTime);
          const timeToCall = Math.max(0, this._frameTime - elapseTime);
          return setTimeout(callback, timeToCall);
        }
        _ctTime(id) {
          clearTimeout(id);
        }
      });
      checkPalIntegrity(withImpl());
    }
  };
});