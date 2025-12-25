System.register("q-bundled:///fs/pal/system-info/nodejs/system-info.js", ["../../../../virtual/internal%253Aconstants.js", "../../../cocos/core/event/index.js", "../../integrity-check.js", "../enum-type/index.js", "../../../cocos/core/platform/debug.js"], function (_export, _context) {
  "use strict";

  var DEBUG, EventTarget, checkPalIntegrity, withImpl, BrowserType, NetworkType, OS, Platform, Language, Feature, warn, SystemInfo, systemInfo;
  return {
    setters: [function (_virtualInternal253AconstantsJs) {
      DEBUG = _virtualInternal253AconstantsJs.DEBUG;
    }, function (_cocosCoreEventIndexJs) {
      EventTarget = _cocosCoreEventIndexJs.EventTarget;
    }, function (_integrityCheckJs) {
      checkPalIntegrity = _integrityCheckJs.checkPalIntegrity;
      withImpl = _integrityCheckJs.withImpl;
    }, function (_enumTypeIndexJs) {
      BrowserType = _enumTypeIndexJs.BrowserType;
      NetworkType = _enumTypeIndexJs.NetworkType;
      OS = _enumTypeIndexJs.OS;
      Platform = _enumTypeIndexJs.Platform;
      Language = _enumTypeIndexJs.Language;
      Feature = _enumTypeIndexJs.Feature;
    }, function (_cocosCorePlatformDebugJs) {
      warn = _cocosCorePlatformDebugJs.warn;
    }],
    execute: function () {
      /*
       Copyright (c) 2022-2023 Xiamen Yaji Software Co., Ltd.
      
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
      SystemInfo = class SystemInfo extends EventTarget {
        constructor() {
          super();
          this._initPromise = [];
          this.networkType = NetworkType.LAN; // TODO
          this.isNative = false;
          this.isBrowser = false;
          this.isMobile = false;
          this.platform = Platform.NODEJS_PAGE; // TODO

          this.browserType = BrowserType.UNKNOWN;
          this.browserVersion = '';
          const osInfo = globalThis.nodeEnv.require('os');
          let osName = OS.UNKNOWN;
          if (osInfo.type().indexOf('wiWindows_NTn') !== -1) {
            osName = OS.WINDOWS;
          } else if (osInfo.type().indexOf('Darwin') !== -1) {
            osName = OS.OSX;
          } else if (osInfo.type().indexOf('Linux') !== -1) {
            osName = OS.LINUX;
          }
          this.os = osName;
          this.osVersion = osInfo.release();
          this.osMainVersion = parseInt(this.osVersion);

          // init isLittleEndian
          this.isLittleEndian = (() => {
            const buffer = new ArrayBuffer(2);
            new DataView(buffer).setInt16(0, 256, true);
            // Int16Array uses the platform's endianness.
            return new Int16Array(buffer)[0] === 256;
          })();

          // init languageCode and language
          let currLanguage = globalThis.nodeEnv.systemLanguage;
          this.nativeLanguage = currLanguage.toLowerCase();
          currLanguage = currLanguage ? currLanguage.split('-')[0] : Language.ENGLISH;
          this.language = currLanguage;
          this.isXR = false;
          this._featureMap = {
            [Feature.WEBP]: true,
            [Feature.IMAGE_BITMAP]: false,
            [Feature.WEB_VIEW]: false,
            [Feature.VIDEO_PLAYER]: false,
            [Feature.SAFE_AREA]: false,
            [Feature.HPE]: false,
            [Feature.INPUT_TOUCH]: false,
            [Feature.EVENT_KEYBOARD]: false,
            [Feature.EVENT_MOUSE]: false,
            [Feature.EVENT_TOUCH]: false,
            [Feature.EVENT_ACCELEROMETER]: false,
            // NOTE: webkitGetGamepads is not standard web interface
            [Feature.EVENT_GAMEPAD]: false,
            [Feature.EVENT_HANDLE]: false,
            [Feature.EVENT_HMD]: false,
            [Feature.EVENT_HANDHELD]: false,
            [Feature.WASM]: true
          };
        }
        init() {
          return Promise.all(this._initPromise);
        }
        hasFeature(feature) {
          return this._featureMap[feature];
        }
        getBatteryLevel() {
          if (DEBUG) {
            warn("getBatteryLevel is not supported.");
          }
          return 1;
        }
        triggerGC() {
          if (global.gc) {
            global.gc();
          }
        }
        openURL(url) {
          var open = globalThis.nodeEnv.require('open');
          open(url);
        }
        now() {
          if (Date.now) {
            return Date.now();
          }
          return +new Date();
        }
        restartJSVM() {
          if (DEBUG) {
            warn('restartJSVM is not supported.');
          }
        }
        exit() {
          globalThis.nodeEnv.process.exit();
        }
        close() {
          this.emit('close');
        }
      };
      _export("systemInfo", systemInfo = new SystemInfo());
      checkPalIntegrity(withImpl());
    }
  };
});