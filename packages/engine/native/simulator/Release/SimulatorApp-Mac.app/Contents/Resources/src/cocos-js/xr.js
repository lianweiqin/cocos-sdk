System.register(['./system-info-i27D3xtL.js', './index-DWVB3RuA.js', './touch-XDalv_xp.js'], (function (exports) {
    'use strict';
    var Vec3, Event;
    return {
        setters: [null, function (module) {
            Vec3 = module.V;
        }, function (module) {
            Event = module.E;
        }],
        execute: (function () {

            let DeviceType; exports("DeviceType", DeviceType);
            (function (DeviceType) {
              DeviceType[DeviceType["Other"] = 0] = "Other";
              DeviceType[DeviceType["Left"] = 1] = "Left";
              DeviceType[DeviceType["Right"] = 2] = "Right";
            })(DeviceType || (exports("DeviceType", DeviceType = {})));
            let XrUIPressEventType; exports("XrUIPressEventType", XrUIPressEventType);
            (function (XrUIPressEventType) {
              XrUIPressEventType["XRUI_HOVER_ENTERED"] = "xrui-hover-entered";
              XrUIPressEventType["XRUI_HOVER_EXITED"] = "xrui-hover-exited";
              XrUIPressEventType["XRUI_HOVER_STAY"] = "xrui-hover-stay";
              XrUIPressEventType["XRUI_CLICK"] = "xrui-click";
              XrUIPressEventType["XRUI_UNCLICK"] = "xrui-unclick";
            })(XrUIPressEventType || (exports("XrUIPressEventType", XrUIPressEventType = {})));
            let XrKeyboardEventType; exports("XrKeyboardEventType", XrKeyboardEventType);
            (function (XrKeyboardEventType) {
              XrKeyboardEventType["XR_CAPS_LOCK"] = "xr-caps-lock";
              XrKeyboardEventType["XR_KEYBOARD_INIT"] = "xr-keyboard-init";
              XrKeyboardEventType["XR_KEYBOARD_INPUT"] = "xr-keyboard-input";
              XrKeyboardEventType["TO_LATIN"] = "to-latin";
              XrKeyboardEventType["TO_SYMBOL"] = "to-symbol";
              XrKeyboardEventType["TO_MATH_SYMBOL"] = "to-math-symbol";
            })(XrKeyboardEventType || (exports("XrKeyboardEventType", XrKeyboardEventType = {})));
            class XrUIPressEvent extends Event {
              constructor(...args) {
                super(...args);
                this.deviceType = DeviceType.Other;
                this.hitPoint = new Vec3();
              }
            } exports("XrUIPressEvent", XrUIPressEvent);

        })
    };
}));
