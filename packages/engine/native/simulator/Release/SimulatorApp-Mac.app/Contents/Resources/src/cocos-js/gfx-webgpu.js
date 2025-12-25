System.register(['./wasm-native-BZ7dGrhE.js', './device-DIYeNSen.js', './buffer-barrier-B0_iv_Pp.js', './system-info-i27D3xtL.js', './cached-array-DafjqT6H.js', './index.jsb-BZt-_ZqE.js', './asset.jsb-CpkGJOOj.js', './index-DWVB3RuA.js', './depend-util-WMlqS4Hk.js', './pipeline-sub-state.jsb-BvyAyMa-.js', './impl-B3UOfqGb.js', './murmurhash2_gc-CyPc09FF.js', './decorators-BD4uGSMM.js', './component-B54EjE_d.js'], (function (exports) {
  'use strict';
  var fetchUrl, TextureFlagBit, formatAlignment, FormatSize, alignTo, ShaderStageFlagBit, Filter, DescriptorType, Format, ColorMask, Rect, DrawInfo, BufferUsageBit, FormatInfos, TextureType, TextureUsageBit, IndirectBuffer, TextureInfo, IsPowerOf2, FormatSurfaceSize, DESCRIPTOR_DYNAMIC_TYPE, DESCRIPTOR_BUFFER_TYPE, DESCRIPTOR_SAMPLER_TYPE, Viewport, CommandBufferType, PipelineState, BlendOp, PrimitiveMode, CullMode, LoadOp, StoreOp, BufferTextureCopy, Device, FormatFeatureBit, BufferInfo, SamplerInfo, DescriptorSetLayoutBinding, API, Feature, QueueInfo, QueueType, CommandBufferInfo, SampleCount, MemoryUsageBit, BufferFlagBit, DescriptorSetLayoutInfo, DescriptorSetInfo, Buffer$1, Sampler, Texture, DescriptorSetLayout, DescriptorSet, CommandBuffer, Framebuffer, InputAssembler, PipelineLayout, Queue, RenderPass, Shader, Swapchain, GeneralBarrier, TextureBarrier, BufferBarrier, warn, error, log, warnID, INT_MAX, errorID, debug, legacyCC, CachedArray, RasterizerState, DepthStencilState, BlendState;
  return {
    setters: [function (module) {
      fetchUrl = module.f;
    }, function (module) {
      TextureFlagBit = module.u;
      formatAlignment = module.b2;
      FormatSize = module.ak;
      alignTo = module.b1;
      ShaderStageFlagBit = module.n;
      Filter = module.k;
      DescriptorType = module.m;
      Format = module.F;
      ColorMask = module.i;
      Rect = module.Q;
      DrawInfo = module.ad;
      BufferUsageBit = module.E;
      FormatInfos = module.a;
      TextureType = module.b;
      TextureUsageBit = module.c;
      IndirectBuffer = module.aq;
      TextureInfo = module.T;
      IsPowerOf2 = module.as;
      FormatSurfaceSize = module.al;
      DESCRIPTOR_DYNAMIC_TYPE = module.a4;
      DESCRIPTOR_BUFFER_TYPE = module.a3;
      DESCRIPTOR_SAMPLER_TYPE = module.a5;
      Viewport = module.a$;
      CommandBufferType = module.a2;
      PipelineState = module.b4;
      BlendOp = module.h;
      PrimitiveMode = module.H;
      CullMode = module.C;
      LoadOp = module.at;
      StoreOp = module.aN;
      BufferTextureCopy = module.B;
      Device = module.K;
      FormatFeatureBit = module.t;
      BufferInfo = module.z;
      SamplerInfo = module.O;
      DescriptorSetLayoutBinding = module.D;
      API = module.w;
      Feature = module.ai;
      QueueInfo = module.aE;
      QueueType = module.aF;
      CommandBufferInfo = module.a1;
      SampleCount = module.v;
      MemoryUsageBit = module.M;
      BufferFlagBit = module._;
      DescriptorSetLayoutInfo = module.a9;
      DescriptorSetInfo = module.a8;
    }, function (module) {
      Buffer$1 = module.B;
      Sampler = module.c;
      Texture = module.T;
      DescriptorSetLayout = module.a;
      DescriptorSet = module.D;
      CommandBuffer = module.C;
      Framebuffer = module.F;
      InputAssembler = module.I;
      PipelineLayout = module.P;
      Queue = module.Q;
      RenderPass = module.R;
      Shader = module.S;
      Swapchain = module.b;
      GeneralBarrier = module.G;
      TextureBarrier = module.d;
      BufferBarrier = module.e;
    }, function (module) {
      warn = module.w;
      error = module.K;
      log = module.l;
      warnID = module.m;
      INT_MAX = module.au;
      errorID = module.h;
      debug = module.d;
      legacyCC = module.k;
    }, function (module) {
      CachedArray = module.C;
    }, null, null, null, null, function (module) {
      RasterizerState = module.R;
      DepthStencilState = module.D;
      BlendState = module.a;
    }, null, null, null, null],
    execute: (function () {

      var glslangUrl = '';

      var twgslUrl = '';

      var Module$1 = (() => {
        var _scriptDir = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : undefined;
        return function (Module) {
          Module = Module || {};
          var c;
          c || (c = typeof Module !== 'undefined' ? Module : {});
          var r, t;
          c.ready = new Promise(function (b, d) {
            r = b;
            t = d;
          });
          c.compileGLSLZeroCopy = function (b, d, e, f) {
            e = !!e;
            switch (d) {
              case "vertex":
                var h = 0;
                break;
              case "fragment":
                h = 4;
                break;
              case "compute":
                h = 5;
                break;
              default:
                throw Error("shader_stage must be 'vertex', 'fragment', or 'compute'.");
            }
            switch (f || "1.0") {
              case "1.0":
                var g = 65536;
                break;
              case "1.1":
                g = 65792;
                break;
              case "1.2":
                g = 66048;
                break;
              case "1.3":
                g = 66304;
                break;
              case "1.4":
                g = 66560;
                break;
              case "1.5":
                g = 66816;
                break;
              default:
                throw Error("spirv_version must be '1.0' ~ '1.5'.");
            }
            f = c._malloc(4);
            d = c._malloc(4);
            var m = aa([b, h, e, g, f, d]);
            e = u(f);
            b = u(d);
            c._free(f);
            c._free(d);
            if (0 === m) throw Error("GLSL compilation failed");
            f = {};
            e /= 4;
            f.data = c.HEAPU32.subarray(e, e + b);
            f.free = function () {
              c._destroy_output_buffer(m);
            };
            return f;
          };
          c.compileGLSL = function (b, d, e, f) {
            b = c.compileGLSLZeroCopy(b, d, e, f);
            d = b.data.slice();
            b.free();
            return d;
          };
          var v = Object.assign({}, c),
            x = "./this.program",
            y = "object" == typeof window,
            z = "function" == typeof importScripts,
            B = "",
            C;
          if (y || z) z ? B = self.location.href : "undefined" != typeof document && document.currentScript && (B = document.currentScript.src), _scriptDir && (B = _scriptDir), 0 !== B.indexOf("blob:") ? B = B.substr(0, B.replace(/[?#].*/, "").lastIndexOf("/") + 1) : B = "", z && (C = b => {
            var d = new XMLHttpRequest();
            d.open("GET", b, !1);
            d.responseType = "arraybuffer";
            d.send(null);
            return new Uint8Array(d.response);
          });
          var ba = c.print || console.log.bind(console),
            D = c.printErr || console.warn.bind(console);
          Object.assign(c, v);
          v = null;
          c.thisProgram && (x = c.thisProgram);
          var E;
          c.wasmBinary && (E = c.wasmBinary);
          c.noExitRuntime || !0;
          "object" != typeof WebAssembly && F("no native wasm support detected");
          var G,
            H = !1,
            I = "undefined" != typeof TextDecoder ? new TextDecoder("utf8") : void 0;
          function J(b, d) {
            for (var e = d + NaN, f = d; b[f] && !(f >= e);) ++f;
            if (16 < f - d && b.buffer && I) return I.decode(b.subarray(d, f));
            for (e = ""; d < f;) {
              var h = b[d++];
              if (h & 128) {
                var g = b[d++] & 63;
                if (192 == (h & 224)) e += String.fromCharCode((h & 31) << 6 | g);else {
                  var m = b[d++] & 63;
                  h = 224 == (h & 240) ? (h & 15) << 12 | g << 6 | m : (h & 7) << 18 | g << 12 | m << 6 | b[d++] & 63;
                  65536 > h ? e += String.fromCharCode(h) : (h -= 65536, e += String.fromCharCode(55296 | h >> 10, 56320 | h & 1023));
                }
              } else e += String.fromCharCode(h);
            }
            return e;
          }
          function K(b, d, e, f) {
            if (0 < f) {
              f = e + f - 1;
              for (var h = 0; h < b.length; ++h) {
                var g = b.charCodeAt(h);
                if (55296 <= g && 57343 >= g) {
                  var m = b.charCodeAt(++h);
                  g = 65536 + ((g & 1023) << 10) | m & 1023;
                }
                if (127 >= g) {
                  if (e >= f) break;
                  d[e++] = g;
                } else {
                  if (2047 >= g) {
                    if (e + 1 >= f) break;
                    d[e++] = 192 | g >> 6;
                  } else {
                    if (65535 >= g) {
                      if (e + 2 >= f) break;
                      d[e++] = 224 | g >> 12;
                    } else {
                      if (e + 3 >= f) break;
                      d[e++] = 240 | g >> 18;
                      d[e++] = 128 | g >> 12 & 63;
                    }
                    d[e++] = 128 | g >> 6 & 63;
                  }
                  d[e++] = 128 | g & 63;
                }
              }
              d[e] = 0;
            }
          }
          var L, M, N, ca, O, P, da, ea;
          function fa() {
            var b = G.buffer;
            L = b;
            c.HEAP8 = M = new Int8Array(b);
            c.HEAP16 = ca = new Int16Array(b);
            c.HEAP32 = O = new Int32Array(b);
            c.HEAPU8 = N = new Uint8Array(b);
            c.HEAPU16 = new Uint16Array(b);
            c.HEAPU32 = P = new Uint32Array(b);
            c.HEAPF32 = da = new Float32Array(b);
            c.HEAPF64 = ea = new Float64Array(b);
          }
          var ha = [],
            ia = [],
            ja = [];
          function ka() {
            var b = c.preRun.shift();
            ha.unshift(b);
          }
          var Q = 0,
            S = null;
          function F(b) {
            if (c.onAbort) c.onAbort(b);
            b = "Aborted(" + b + ")";
            D(b);
            H = !0;
            b = new WebAssembly.RuntimeError(b + ". Build with -sASSERTIONS for more info.");
            t(b);
            throw b;
          }
          function la() {
            return T.startsWith("data:application/octet-stream;base64,");
          }
          var T;
          T = "glslang.wasm";
          if (!la()) {
            var ma = T;
            T = c.locateFile ? c.locateFile(ma, B) : B + ma;
          }
          function na() {
            var b = T;
            try {
              if (b == T && E) return new Uint8Array(E);
              if (C) return C(b);
              throw "both async and sync fetching of the wasm failed";
            } catch (d) {
              F(d);
            }
          }
          function ra() {
            return E || !y && !z || "function" != typeof fetch ? Promise.resolve().then(function () {
              return na();
            }) : fetch(T, {
              credentials: "same-origin"
            }).then(function (b) {
              if (!b.ok) throw "failed to load wasm binary file at '" + T + "'";
              return b.arrayBuffer();
            }).catch(function () {
              return na();
            });
          }
          function U(b) {
            for (; 0 < b.length;) b.shift()(c);
          }
          function u(b) {
            var d = "i32";
            d.endsWith("*") && (d = "*");
            switch (d) {
              case "i1":
                return M[b >> 0];
              case "i8":
                return M[b >> 0];
              case "i16":
                return ca[b >> 1];
              case "i32":
                return O[b >> 2];
              case "i64":
                return O[b >> 2];
              case "float":
                return da[b >> 2];
              case "double":
                return ea[b >> 3];
              case "*":
                return P[b >> 2];
              default:
                F("invalid type for getValue: " + d);
            }
            return null;
          }
          var V = {};
          function sa() {
            if (!W) {
              var b = {
                  USER: "web_user",
                  LOGNAME: "web_user",
                  PATH: "/",
                  PWD: "/",
                  HOME: "/home/web_user",
                  LANG: ("object" == typeof navigator && navigator.languages && navigator.languages[0] || "C").replace("-", "_") + ".UTF-8",
                  _: x || "./this.program"
                },
                d;
              for (d in V) void 0 === V[d] ? delete b[d] : b[d] = V[d];
              var e = [];
              for (d in b) e.push(d + "=" + b[d]);
              W = e;
            }
            return W;
          }
          var W,
            ta = [null, [], []];
          function X(b) {
            return 0 === b % 4 && (0 !== b % 100 || 0 === b % 400);
          }
          var ua = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
            va = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
          function wa(b) {
            for (var d = 0, e = 0; e < b.length; ++e) {
              var f = b.charCodeAt(e);
              127 >= f ? d++ : 2047 >= f ? d += 2 : 55296 <= f && 57343 >= f ? (d += 4, ++e) : d += 3;
            }
            d = Array(d + 1);
            K(b, d, 0, d.length);
            return d;
          }
          function xa(b, d, e, f) {
            function h(a, k, l) {
              for (a = "number" == typeof a ? a.toString() : a || ""; a.length < k;) a = l[0] + a;
              return a;
            }
            function g(a, k) {
              return h(a, k, "0");
            }
            function m(a, k) {
              function l(oa) {
                return 0 > oa ? -1 : 0 < oa ? 1 : 0;
              }
              var A;
              0 === (A = l(a.getFullYear() - k.getFullYear())) && 0 === (A = l(a.getMonth() - k.getMonth())) && (A = l(a.getDate() - k.getDate()));
              return A;
            }
            function w(a) {
              switch (a.getDay()) {
                case 0:
                  return new Date(a.getFullYear() - 1, 11, 29);
                case 1:
                  return a;
                case 2:
                  return new Date(a.getFullYear(), 0, 3);
                case 3:
                  return new Date(a.getFullYear(), 0, 2);
                case 4:
                  return new Date(a.getFullYear(), 0, 1);
                case 5:
                  return new Date(a.getFullYear() - 1, 11, 31);
                case 6:
                  return new Date(a.getFullYear() - 1, 11, 30);
              }
            }
            function p(a) {
              var k = a.v;
              for (a = new Date(new Date(a.A + 1900, 0, 1).getTime()); 0 < k;) {
                var l = a.getMonth(),
                  A = (X(a.getFullYear()) ? ua : va)[l];
                if (k > A - a.getDate()) k -= A - a.getDate() + 1, a.setDate(1), 11 > l ? a.setMonth(l + 1) : (a.setMonth(0), a.setFullYear(a.getFullYear() + 1));else {
                  a.setDate(a.getDate() + k);
                  break;
                }
              }
              l = new Date(a.getFullYear() + 1, 0, 4);
              k = w(new Date(a.getFullYear(), 0, 4));
              l = w(l);
              return 0 >= m(k, a) ? 0 >= m(l, a) ? a.getFullYear() + 1 : a.getFullYear() : a.getFullYear() - 1;
            }
            var n = O[f + 40 >> 2];
            f = {
              H: O[f >> 2],
              G: O[f + 4 >> 2],
              B: O[f + 8 >> 2],
              D: O[f + 12 >> 2],
              C: O[f + 16 >> 2],
              A: O[f + 20 >> 2],
              u: O[f + 24 >> 2],
              v: O[f + 28 >> 2],
              J: O[f + 32 >> 2],
              F: O[f + 36 >> 2],
              I: n ? n ? J(N, n) : "" : ""
            };
            e = e ? J(N, e) : "";
            n = {
              "%c": "%a %b %d %H:%M:%S %Y",
              "%D": "%m/%d/%y",
              "%F": "%Y-%m-%d",
              "%h": "%b",
              "%r": "%I:%M:%S %p",
              "%R": "%H:%M",
              "%T": "%H:%M:%S",
              "%x": "%m/%d/%y",
              "%X": "%H:%M:%S",
              "%Ec": "%c",
              "%EC": "%C",
              "%Ex": "%m/%d/%y",
              "%EX": "%H:%M:%S",
              "%Ey": "%y",
              "%EY": "%Y",
              "%Od": "%d",
              "%Oe": "%e",
              "%OH": "%H",
              "%OI": "%I",
              "%Om": "%m",
              "%OM": "%M",
              "%OS": "%S",
              "%Ou": "%u",
              "%OU": "%U",
              "%OV": "%V",
              "%Ow": "%w",
              "%OW": "%W",
              "%Oy": "%y"
            };
            for (var q in n) e = e.replace(new RegExp(q, "g"), n[q]);
            var pa = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" "),
              qa = "January February March April May June July August September October November December".split(" ");
            n = {
              "%a": function (a) {
                return pa[a.u].substring(0, 3);
              },
              "%A": function (a) {
                return pa[a.u];
              },
              "%b": function (a) {
                return qa[a.C].substring(0, 3);
              },
              "%B": function (a) {
                return qa[a.C];
              },
              "%C": function (a) {
                return g((a.A + 1900) / 100 | 0, 2);
              },
              "%d": function (a) {
                return g(a.D, 2);
              },
              "%e": function (a) {
                return h(a.D, 2, " ");
              },
              "%g": function (a) {
                return p(a).toString().substring(2);
              },
              "%G": function (a) {
                return p(a);
              },
              "%H": function (a) {
                return g(a.B, 2);
              },
              "%I": function (a) {
                a = a.B;
                0 == a ? a = 12 : 12 < a && (a -= 12);
                return g(a, 2);
              },
              "%j": function (a) {
                for (var k = 0, l = 0; l <= a.C - 1; k += (X(a.A + 1900) ? ua : va)[l++]);
                return g(a.D + k, 3);
              },
              "%m": function (a) {
                return g(a.C + 1, 2);
              },
              "%M": function (a) {
                return g(a.G, 2);
              },
              "%n": function () {
                return "\n";
              },
              "%p": function (a) {
                return 0 <= a.B && 12 > a.B ? "AM" : "PM";
              },
              "%S": function (a) {
                return g(a.H, 2);
              },
              "%t": function () {
                return "\t";
              },
              "%u": function (a) {
                return a.u || 7;
              },
              "%U": function (a) {
                return g(Math.floor((a.v + 7 - a.u) / 7), 2);
              },
              "%V": function (a) {
                var k = Math.floor((a.v + 7 - (a.u + 6) % 7) / 7);
                2 >= (a.u + 371 - a.v - 2) % 7 && k++;
                if (k) 53 == k && (l = (a.u + 371 - a.v) % 7, 4 == l || 3 == l && X(a.A) || (k = 1));else {
                  k = 52;
                  var l = (a.u + 7 - a.v - 1) % 7;
                  (4 == l || 5 == l && X(a.A % 400 - 1)) && k++;
                }
                return g(k, 2);
              },
              "%w": function (a) {
                return a.u;
              },
              "%W": function (a) {
                return g(Math.floor((a.v + 7 - (a.u + 6) % 7) / 7), 2);
              },
              "%y": function (a) {
                return (a.A + 1900).toString().substring(2);
              },
              "%Y": function (a) {
                return a.A + 1900;
              },
              "%z": function (a) {
                a = a.F;
                var k = 0 <= a;
                a = Math.abs(a) / 60;
                return (k ? "+" : "-") + String("0000" + (a / 60 * 100 + a % 60)).slice(-4);
              },
              "%Z": function (a) {
                return a.I;
              },
              "%%": function () {
                return "%";
              }
            };
            e = e.replace(/%%/g, "\x00\x00");
            for (q in n) e.includes(q) && (e = e.replace(new RegExp(q, "g"), n[q](f)));
            e = e.replace(/\0\0/g, "%");
            q = wa(e);
            if (q.length > d) return 0;
            M.set(q, b);
            return q.length - 1;
          }
          function aa(b) {
            var d = "string number boolean number number number".split(" "),
              e = {
                string: p => {
                  var n = 0;
                  if (null !== p && void 0 !== p && 0 !== p) {
                    var q = (p.length << 2) + 1;
                    n = Y(q);
                    K(p, N, n, q);
                  }
                  return n;
                },
                array: p => {
                  var n = Y(p.length);
                  M.set(p, n);
                  return n;
                }
              },
              f = c._convert_glsl_to_spirv,
              h = [],
              g = 0;
            if (b) for (var m = 0; m < b.length; m++) {
              var w = e[d[m]];
              w ? (0 === g && (g = ya()), h[m] = w(b[m])) : h[m] = b[m];
            }
            b = f.apply(null, h);
            return b = function (p) {
              0 !== g && za(g);
              return p;
            }(b);
          }
          var Aa = {
            b: function () {
              F("");
            },
            i: function (b, d, e) {
              N.copyWithin(b, d, d + e);
            },
            g: function (b) {
              var d = N.length;
              b >>>= 0;
              if (2147483648 < b) return !1;
              for (var e = 1; 4 >= e; e *= 2) {
                var f = d * (1 + .2 / e);
                f = Math.min(f, b + 100663296);
                var h = Math;
                f = Math.max(b, f);
                h = h.min.call(h, 2147483648, f + (65536 - f % 65536) % 65536);
                a: {
                  try {
                    G.grow(h - L.byteLength + 65535 >>> 16);
                    fa();
                    var g = 1;
                    break a;
                  } catch (m) {}
                  g = void 0;
                }
                if (g) return !0;
              }
              return !1;
            },
            e: function (b, d) {
              var e = 0;
              sa().forEach(function (f, h) {
                var g = d + e;
                h = P[b + 4 * h >> 2] = g;
                for (g = 0; g < f.length; ++g) M[h++ >> 0] = f.charCodeAt(g);
                M[h >> 0] = 0;
                e += f.length + 1;
              });
              return 0;
            },
            f: function (b, d) {
              var e = sa();
              P[b >> 2] = e.length;
              var f = 0;
              e.forEach(function (h) {
                f += h.length + 1;
              });
              P[d >> 2] = f;
              return 0;
            },
            h: function () {
              return 52;
            },
            c: function () {
              return 70;
            },
            a: function (b, d, e, f) {
              for (var h = 0, g = 0; g < e; g++) {
                var m = P[d >> 2],
                  w = P[d + 4 >> 2];
                d += 8;
                for (var p = 0; p < w; p++) {
                  var n = N[m + p],
                    q = ta[b];
                  0 === n || 10 === n ? ((1 === b ? ba : D)(J(q, 0)), q.length = 0) : q.push(n);
                }
                h += w;
              }
              P[f >> 2] = h;
              return 0;
            },
            d: function (b, d, e, f) {
              return xa(b, d, e, f);
            }
          };
          (function () {
            function b(h) {
              c.asm = h.exports;
              G = c.asm.j;
              fa();
              ia.unshift(c.asm.k);
              Q--;
              c.monitorRunDependencies && c.monitorRunDependencies(Q);
              0 == Q && (S && (h = S, S = null, h()));
            }
            function d(h) {
              b(h.instance);
            }
            function e(h) {
              return ra().then(function (g) {
                return WebAssembly.instantiate(g, f);
              }).then(function (g) {
                return g;
              }).then(h, function (g) {
                D("failed to asynchronously prepare wasm: " + g);
                F(g);
              });
            }
            var f = {
              a: Aa
            };
            Q++;
            c.monitorRunDependencies && c.monitorRunDependencies(Q);
            if (c.instantiateWasm) try {
              return c.instantiateWasm(f, b);
            } catch (h) {
              return D("Module.instantiateWasm callback failed with error: " + h), !1;
            }
            (function () {
              return E || "function" != typeof WebAssembly.instantiateStreaming || la() || "function" != typeof fetch ? e(d) : fetch(T, {
                credentials: "same-origin"
              }).then(function (h) {
                return WebAssembly.instantiateStreaming(h, f).then(d, function (g) {
                  D("wasm streaming compile failed: " + g);
                  D("falling back to ArrayBuffer instantiation");
                  return e(d);
                });
              });
            })().catch(t);
            return {};
          })();
          c.___wasm_call_ctors = function () {
            return (c.___wasm_call_ctors = c.asm.k).apply(null, arguments);
          };
          c._convert_glsl_to_spirv = function () {
            return (c._convert_glsl_to_spirv = c.asm.l).apply(null, arguments);
          };
          c._destroy_output_buffer = function () {
            return (c._destroy_output_buffer = c.asm.m).apply(null, arguments);
          };
          c._malloc = function () {
            return (c._malloc = c.asm.o).apply(null, arguments);
          };
          c._free = function () {
            return (c._free = c.asm.p).apply(null, arguments);
          };
          var ya = c.stackSave = function () {
              return (ya = c.stackSave = c.asm.q).apply(null, arguments);
            },
            za = c.stackRestore = function () {
              return (za = c.stackRestore = c.asm.r).apply(null, arguments);
            },
            Y = c.stackAlloc = function () {
              return (Y = c.stackAlloc = c.asm.s).apply(null, arguments);
            },
            Z;
          S = function Ba() {
            Z || Ca();
            Z || (S = Ba);
          };
          function Ca() {
            function b() {
              if (!Z && (Z = !0, c.calledRun = !0, !H)) {
                U(ia);
                r(c);
                if (c.onRuntimeInitialized) c.onRuntimeInitialized();
                if (c.postRun) for ("function" == typeof c.postRun && (c.postRun = [c.postRun]); c.postRun.length;) {
                  var d = c.postRun.shift();
                  ja.unshift(d);
                }
                U(ja);
              }
            }
            if (!(0 < Q)) {
              if (c.preRun) for ("function" == typeof c.preRun && (c.preRun = [c.preRun]); c.preRun.length;) ka();
              U(ha);
              0 < Q || (c.setStatus ? (c.setStatus("Running..."), setTimeout(function () {
                setTimeout(function () {
                  c.setStatus("");
                }, 1);
                b();
              }, 1)) : b());
            }
          }
          if (c.preInit) for ("function" == typeof c.preInit && (c.preInit = [c.preInit]); 0 < c.preInit.length;) c.preInit.pop()();
          Ca();
          return Module.ready;
        };
      })();
      const initialize$1 = wasmPath => {
        return new Promise(resolve => {
          Module$1({
            locateFile() {
              return wasmPath;
            },
            onRuntimeInitialized() {
              resolve({
                compileGLSLZeroCopy: this.compileGLSLZeroCopy,
                compileGLSL: this.compileGLSL
              });
            }
          });
        });
      };
      let instance$1;
      var glslangLoader = (wasmPath => {
        if (!instance$1) {
          instance$1 = initialize$1(wasmPath);
        }
        return instance$1;
      });

      var Module = function (Module) {
        Module = Module || {};
        var Module = typeof Module != "undefined" ? Module : {};
        var moduleOverrides = Object.assign({}, Module);
        var thisProgram = "./this.program";
        var quit_ = (status, toThrow) => {
          throw toThrow;
        };
        var ENVIRONMENT_IS_WEB = typeof window == "object";
        var ENVIRONMENT_IS_WORKER = typeof importScripts == "function";
        var ENVIRONMENT_IS_NODE = typeof process == "object" && typeof process.versions == "object" && typeof process.versions.node == "string";
        var scriptDirectory = "";
        function locateFile(path) {
          if (Module["locateFile"]) {
            return Module["locateFile"](path, scriptDirectory);
          }
          return scriptDirectory + path;
        }
        var read_, readAsync, readBinary;
        function logExceptionOnExit(e) {
          if (e instanceof ExitStatus) return;
          let toLog = e;
          err("exiting due to exception: " + toLog);
        }
        if (ENVIRONMENT_IS_NODE) {
          if (ENVIRONMENT_IS_WORKER) {
            scriptDirectory = require("path").dirname(scriptDirectory) + "/";
          } else {
            scriptDirectory = __dirname + "/";
          }
          var fs, nodePath;
          if (typeof require === "function") {
            fs = require("fs");
            nodePath = require("path");
          }
          read_ = (filename, binary) => {
            filename = nodePath["normalize"](filename);
            return fs.readFileSync(filename, binary ? undefined : "utf8");
          };
          readBinary = filename => {
            var ret = read_(filename, true);
            if (!ret.buffer) {
              ret = new Uint8Array(ret);
            }
            return ret;
          };
          readAsync = (filename, onload, onerror) => {
            filename = nodePath["normalize"](filename);
            fs.readFile(filename, function (err, data) {
              if (err) onerror(err);else onload(data.buffer);
            });
          };
          if (process["argv"].length > 1) {
            thisProgram = process["argv"][1].replace(/\\/g, "/");
          }
          process["argv"].slice(2);
          if (typeof module != "undefined") {
            module["exports"] = Module;
          }
          process["on"]("uncaughtException", function (ex) {
            if (!(ex instanceof ExitStatus)) {
              throw ex;
            }
          });
          process["on"]("unhandledRejection", function (reason) {
            throw reason;
          });
          quit_ = (status, toThrow) => {
            if (keepRuntimeAlive()) {
              process["exitCode"] = status;
              throw toThrow;
            }
            logExceptionOnExit(toThrow);
            process["exit"](status);
          };
          Module["inspect"] = function () {
            return "[Emscripten Module object]";
          };
        } else if (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER) {
          if (ENVIRONMENT_IS_WORKER) {
            scriptDirectory = self.location.href;
          } else if (typeof document != "undefined" && document.currentScript) {
            scriptDirectory = document.currentScript.src;
          }
          if (scriptDirectory.indexOf("blob:") !== 0) {
            scriptDirectory = scriptDirectory.substr(0, scriptDirectory.replace(/[?#].*/, "").lastIndexOf("/") + 1);
          } else {
            scriptDirectory = "";
          }
          {
            read_ = url => {
              var xhr = new XMLHttpRequest();
              xhr.open("GET", url, false);
              xhr.send(null);
              return xhr.responseText;
            };
            if (ENVIRONMENT_IS_WORKER) {
              readBinary = url => {
                var xhr = new XMLHttpRequest();
                xhr.open("GET", url, false);
                xhr.responseType = "arraybuffer";
                xhr.send(null);
                return new Uint8Array(xhr.response);
              };
            }
            readAsync = (url, onload, onerror) => {
              var xhr = new XMLHttpRequest();
              xhr.open("GET", url, true);
              xhr.responseType = "arraybuffer";
              xhr.onload = () => {
                if (xhr.status == 200 || xhr.status == 0 && xhr.response) {
                  onload(xhr.response);
                  return;
                }
                onerror();
              };
              xhr.onerror = onerror;
              xhr.send(null);
            };
          }
        } else ;
        var out = Module["print"] || console.log.bind(console);
        var err = Module["printErr"] || console.warn.bind(console);
        Object.assign(Module, moduleOverrides);
        moduleOverrides = null;
        if (Module["arguments"]) Module["arguments"];
        if (Module["thisProgram"]) thisProgram = Module["thisProgram"];
        if (Module["quit"]) quit_ = Module["quit"];
        var wasmBinary;
        if (Module["wasmBinary"]) wasmBinary = Module["wasmBinary"];
        var noExitRuntime = Module["noExitRuntime"] || true;
        if (typeof WebAssembly != "object") {
          abort("no native wasm support detected");
        }
        var wasmMemory;
        var ABORT = false;
        function assert(condition, text) {
          if (!condition) {
            abort(text);
          }
        }
        var UTF8Decoder = typeof TextDecoder != "undefined" ? new TextDecoder("utf8") : undefined;
        function UTF8ArrayToString(heapOrArray, idx, maxBytesToRead) {
          var endIdx = idx + maxBytesToRead;
          var endPtr = idx;
          while (heapOrArray[endPtr] && !(endPtr >= endIdx)) ++endPtr;
          if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) {
            return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
          }
          var str = "";
          while (idx < endPtr) {
            var u0 = heapOrArray[idx++];
            if (!(u0 & 128)) {
              str += String.fromCharCode(u0);
              continue;
            }
            var u1 = heapOrArray[idx++] & 63;
            if ((u0 & 224) == 192) {
              str += String.fromCharCode((u0 & 31) << 6 | u1);
              continue;
            }
            var u2 = heapOrArray[idx++] & 63;
            if ((u0 & 240) == 224) {
              u0 = (u0 & 15) << 12 | u1 << 6 | u2;
            } else {
              u0 = (u0 & 7) << 18 | u1 << 12 | u2 << 6 | heapOrArray[idx++] & 63;
            }
            if (u0 < 65536) {
              str += String.fromCharCode(u0);
            } else {
              var ch = u0 - 65536;
              str += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
            }
          }
          return str;
        }
        function UTF8ToString(ptr, maxBytesToRead) {
          return ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead) : "";
        }
        function stringToUTF8Array(str, heap, outIdx, maxBytesToWrite) {
          if (!(maxBytesToWrite > 0)) return 0;
          var startIdx = outIdx;
          var endIdx = outIdx + maxBytesToWrite - 1;
          for (var i = 0; i < str.length; ++i) {
            var u = str.charCodeAt(i);
            if (u >= 55296 && u <= 57343) {
              var u1 = str.charCodeAt(++i);
              u = 65536 + ((u & 1023) << 10) | u1 & 1023;
            }
            if (u <= 127) {
              if (outIdx >= endIdx) break;
              heap[outIdx++] = u;
            } else if (u <= 2047) {
              if (outIdx + 1 >= endIdx) break;
              heap[outIdx++] = 192 | u >> 6;
              heap[outIdx++] = 128 | u & 63;
            } else if (u <= 65535) {
              if (outIdx + 2 >= endIdx) break;
              heap[outIdx++] = 224 | u >> 12;
              heap[outIdx++] = 128 | u >> 6 & 63;
              heap[outIdx++] = 128 | u & 63;
            } else {
              if (outIdx + 3 >= endIdx) break;
              heap[outIdx++] = 240 | u >> 18;
              heap[outIdx++] = 128 | u >> 12 & 63;
              heap[outIdx++] = 128 | u >> 6 & 63;
              heap[outIdx++] = 128 | u & 63;
            }
          }
          heap[outIdx] = 0;
          return outIdx - startIdx;
        }
        function lengthBytesUTF8(str) {
          var len = 0;
          for (var i = 0; i < str.length; ++i) {
            var c = str.charCodeAt(i);
            if (c <= 127) {
              len++;
            } else if (c <= 2047) {
              len += 2;
            } else if (c >= 55296 && c <= 57343) {
              len += 4;
              ++i;
            } else {
              len += 3;
            }
          }
          return len;
        }
        var buffer, HEAP8, HEAPU8, HEAP32, HEAPU32;
        function updateGlobalBufferAndViews(buf) {
          buffer = buf;
          Module["HEAP8"] = HEAP8 = new Int8Array(buf);
          Module["HEAP16"] = new Int16Array(buf);
          Module["HEAP32"] = HEAP32 = new Int32Array(buf);
          Module["HEAPU8"] = HEAPU8 = new Uint8Array(buf);
          Module["HEAPU16"] = new Uint16Array(buf);
          Module["HEAPU32"] = HEAPU32 = new Uint32Array(buf);
          Module["HEAPF32"] = new Float32Array(buf);
          Module["HEAPF64"] = new Float64Array(buf);
        }
        Module["INITIAL_MEMORY"] || 16777216;
        var __ATPRERUN__ = [];
        var __ATINIT__ = [];
        var __ATPOSTRUN__ = [];
        function keepRuntimeAlive() {
          return noExitRuntime;
        }
        function preRun() {
          if (Module["preRun"]) {
            if (typeof Module["preRun"] == "function") Module["preRun"] = [Module["preRun"]];
            while (Module["preRun"].length) {
              addOnPreRun(Module["preRun"].shift());
            }
          }
          callRuntimeCallbacks(__ATPRERUN__);
        }
        function initRuntime() {
          if (!Module["noFSInit"] && !FS.init.initialized) FS.init();
          FS.ignorePermissions = false;
          callRuntimeCallbacks(__ATINIT__);
        }
        function postRun() {
          if (Module["postRun"]) {
            if (typeof Module["postRun"] == "function") Module["postRun"] = [Module["postRun"]];
            while (Module["postRun"].length) {
              addOnPostRun(Module["postRun"].shift());
            }
          }
          callRuntimeCallbacks(__ATPOSTRUN__);
        }
        function addOnPreRun(cb) {
          __ATPRERUN__.unshift(cb);
        }
        function addOnInit(cb) {
          __ATINIT__.unshift(cb);
        }
        function addOnPostRun(cb) {
          __ATPOSTRUN__.unshift(cb);
        }
        var runDependencies = 0;
        var dependenciesFulfilled = null;
        function getUniqueRunDependency(id) {
          return id;
        }
        function addRunDependency(id) {
          runDependencies++;
          if (Module["monitorRunDependencies"]) {
            Module["monitorRunDependencies"](runDependencies);
          }
        }
        function removeRunDependency(id) {
          runDependencies--;
          if (Module["monitorRunDependencies"]) {
            Module["monitorRunDependencies"](runDependencies);
          }
          if (runDependencies == 0) {
            if (dependenciesFulfilled) {
              var callback = dependenciesFulfilled;
              dependenciesFulfilled = null;
              callback();
            }
          }
        }
        function abort(what) {
          {
            if (Module["onAbort"]) {
              Module["onAbort"](what);
            }
          }
          what = "Aborted(" + what + ")";
          err(what);
          ABORT = true;
          what += ". Build with -sASSERTIONS for more info.";
          var e = new WebAssembly.RuntimeError(what);
          throw e;
        }
        var dataURIPrefix = "data:application/octet-stream;base64,";
        function isDataURI(filename) {
          return filename.startsWith(dataURIPrefix);
        }
        function isFileURI(filename) {
          return filename.startsWith("file://");
        }
        var wasmBinaryFile;
        wasmBinaryFile = "twgsl.wasm";
        if (!isDataURI(wasmBinaryFile)) {
          wasmBinaryFile = locateFile(wasmBinaryFile);
        }
        function getBinary(file) {
          try {
            if (file == wasmBinaryFile && wasmBinary) {
              return new Uint8Array(wasmBinary);
            }
            if (readBinary) {
              return readBinary(file);
            }
            throw "both async and sync fetching of the wasm failed";
          } catch (err) {
            abort(err);
          }
        }
        function getBinaryPromise() {
          if (!wasmBinary && (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER)) {
            if (typeof fetch == "function" && !isFileURI(wasmBinaryFile)) {
              return fetch(wasmBinaryFile, {
                credentials: "same-origin"
              }).then(function (response) {
                if (!response["ok"]) {
                  throw "failed to load wasm binary file at '" + wasmBinaryFile + "'";
                }
                return response["arrayBuffer"]();
              }).catch(function () {
                return getBinary(wasmBinaryFile);
              });
            } else {
              if (readAsync) {
                return new Promise(function (resolve, reject) {
                  readAsync(wasmBinaryFile, function (response) {
                    resolve(new Uint8Array(response));
                  }, reject);
                });
              }
            }
          }
          return Promise.resolve().then(function () {
            return getBinary(wasmBinaryFile);
          });
        }
        function createWasm() {
          var info = {
            "a": asmLibraryArg
          };
          function receiveInstance(instance, module) {
            var exports = instance.exports;
            Module["asm"] = exports;
            wasmMemory = Module["asm"]["o"];
            updateGlobalBufferAndViews(wasmMemory.buffer);
            Module["asm"]["s"];
            addOnInit(Module["asm"]["p"]);
            removeRunDependency();
          }
          addRunDependency();
          function receiveInstantiationResult(result) {
            receiveInstance(result["instance"]);
          }
          function instantiateArrayBuffer(receiver) {
            return getBinaryPromise().then(function (binary) {
              return WebAssembly.instantiate(binary, info);
            }).then(function (instance) {
              return instance;
            }).then(receiver, function (reason) {
              err("failed to asynchronously prepare wasm: " + reason);
              abort(reason);
            });
          }
          function instantiateAsync() {
            if (!wasmBinary && typeof WebAssembly.instantiateStreaming == "function" && !isDataURI(wasmBinaryFile) && !isFileURI(wasmBinaryFile) && !ENVIRONMENT_IS_NODE && typeof fetch == "function") {
              return fetch(wasmBinaryFile, {
                credentials: "same-origin"
              }).then(function (response) {
                var result = WebAssembly.instantiateStreaming(response, info);
                return result.then(receiveInstantiationResult, function (reason) {
                  err("wasm streaming compile failed: " + reason);
                  err("falling back to ArrayBuffer instantiation");
                  return instantiateArrayBuffer(receiveInstantiationResult);
                });
              });
            } else {
              return instantiateArrayBuffer(receiveInstantiationResult);
            }
          }
          if (Module["instantiateWasm"]) {
            try {
              var exports = Module["instantiateWasm"](info, receiveInstance);
              return exports;
            } catch (e) {
              err("Module.instantiateWasm callback failed with error: " + e);
              return false;
            }
          }
          instantiateAsync();
          return {};
        }
        var tempDouble;
        var tempI64;
        function ExitStatus(status) {
          this.name = "ExitStatus";
          this.message = "Program terminated with exit(" + status + ")";
          this.status = status;
        }
        function callRuntimeCallbacks(callbacks) {
          while (callbacks.length > 0) {
            callbacks.shift()(Module);
          }
        }
        function ___assert_fail(condition, filename, line, func) {
          abort("Assertion failed: " + UTF8ToString(condition) + ", at: " + [filename ? UTF8ToString(filename) : "unknown filename", line, func ? UTF8ToString(func) : "unknown function"]);
        }
        function ___cxa_allocate_exception(size) {
          return _malloc(size + 24) + 24;
        }
        function ExceptionInfo(excPtr) {
          this.excPtr = excPtr;
          this.ptr = excPtr - 24;
          this.set_type = function (type) {
            HEAPU32[this.ptr + 4 >> 2] = type;
          };
          this.get_type = function () {
            return HEAPU32[this.ptr + 4 >> 2];
          };
          this.set_destructor = function (destructor) {
            HEAPU32[this.ptr + 8 >> 2] = destructor;
          };
          this.get_destructor = function () {
            return HEAPU32[this.ptr + 8 >> 2];
          };
          this.set_refcount = function (refcount) {
            HEAP32[this.ptr >> 2] = refcount;
          };
          this.set_caught = function (caught) {
            caught = caught ? 1 : 0;
            HEAP8[this.ptr + 12 >> 0] = caught;
          };
          this.get_caught = function () {
            return HEAP8[this.ptr + 12 >> 0] != 0;
          };
          this.set_rethrown = function (rethrown) {
            rethrown = rethrown ? 1 : 0;
            HEAP8[this.ptr + 13 >> 0] = rethrown;
          };
          this.get_rethrown = function () {
            return HEAP8[this.ptr + 13 >> 0] != 0;
          };
          this.init = function (type, destructor) {
            this.set_adjusted_ptr(0);
            this.set_type(type);
            this.set_destructor(destructor);
            this.set_refcount(0);
            this.set_caught(false);
            this.set_rethrown(false);
          };
          this.add_ref = function () {
            var value = HEAP32[this.ptr >> 2];
            HEAP32[this.ptr >> 2] = value + 1;
          };
          this.release_ref = function () {
            var prev = HEAP32[this.ptr >> 2];
            HEAP32[this.ptr >> 2] = prev - 1;
            return prev === 1;
          };
          this.set_adjusted_ptr = function (adjustedPtr) {
            HEAPU32[this.ptr + 16 >> 2] = adjustedPtr;
          };
          this.get_adjusted_ptr = function () {
            return HEAPU32[this.ptr + 16 >> 2];
          };
          this.get_exception_ptr = function () {
            var isPointer = ___cxa_is_pointer_type(this.get_type());
            if (isPointer) {
              return HEAPU32[this.excPtr >> 2];
            }
            var adjusted = this.get_adjusted_ptr();
            if (adjusted !== 0) return adjusted;
            return this.excPtr;
          };
        }
        function ___cxa_throw(ptr, type, destructor) {
          var info = new ExceptionInfo(ptr);
          info.init(type, destructor);
          throw ptr;
        }
        function _abort() {
          abort("");
        }
        function getHeapMax() {
          return 2147483648;
        }
        function emscripten_realloc_buffer(size) {
          try {
            wasmMemory.grow(size - buffer.byteLength + 65535 >>> 16);
            updateGlobalBufferAndViews(wasmMemory.buffer);
            return 1;
          } catch (e) {}
        }
        function _emscripten_resize_heap(requestedSize) {
          var oldSize = HEAPU8.length;
          requestedSize = requestedSize >>> 0;
          var maxHeapSize = getHeapMax();
          if (requestedSize > maxHeapSize) {
            return false;
          }
          let alignUp = (x, multiple) => x + (multiple - x % multiple) % multiple;
          for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
            var overGrownHeapSize = oldSize * (1 + .2 / cutDown);
            overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296);
            var newSize = Math.min(maxHeapSize, alignUp(Math.max(requestedSize, overGrownHeapSize), 65536));
            var replacement = emscripten_realloc_buffer(newSize);
            if (replacement) {
              return true;
            }
          }
          return false;
        }
        var ENV = {};
        function getExecutableName() {
          return thisProgram || "./this.program";
        }
        function getEnvStrings() {
          if (!getEnvStrings.strings) {
            var lang = (typeof navigator == "object" && navigator.languages && navigator.languages[0] || "C").replace("-", "_") + ".UTF-8";
            var env = {
              "USER": "web_user",
              "LOGNAME": "web_user",
              "PATH": "/",
              "PWD": "/",
              "HOME": "/home/web_user",
              "LANG": lang,
              "_": getExecutableName()
            };
            for (var x in ENV) {
              if (ENV[x] === undefined) delete env[x];else env[x] = ENV[x];
            }
            var strings = [];
            for (var x in env) {
              strings.push(x + "=" + env[x]);
            }
            getEnvStrings.strings = strings;
          }
          return getEnvStrings.strings;
        }
        function writeAsciiToMemory(str, buffer, dontAddNull) {
          for (var i = 0; i < str.length; ++i) {
            HEAP8[buffer++ >> 0] = str.charCodeAt(i);
          }
          HEAP8[buffer >> 0] = 0;
        }
        var PATH = {
          isAbs: path => path.charAt(0) === "/",
          splitPath: filename => {
            var splitPathRe = /^(\/?|)([\s\S]*?)((?:\.{1,2}|[^\/]+?|)(\.[^.\/]*|))(?:[\/]*)$/;
            return splitPathRe.exec(filename).slice(1);
          },
          normalizeArray: (parts, allowAboveRoot) => {
            var up = 0;
            for (var i = parts.length - 1; i >= 0; i--) {
              var last = parts[i];
              if (last === ".") {
                parts.splice(i, 1);
              } else if (last === "..") {
                parts.splice(i, 1);
                up++;
              } else if (up) {
                parts.splice(i, 1);
                up--;
              }
            }
            if (allowAboveRoot) {
              for (; up; up--) {
                parts.unshift("..");
              }
            }
            return parts;
          },
          normalize: path => {
            var isAbsolute = PATH.isAbs(path),
              trailingSlash = path.substr(-1) === "/";
            path = PATH.normalizeArray(path.split("/").filter(p => !!p), !isAbsolute).join("/");
            if (!path && !isAbsolute) {
              path = ".";
            }
            if (path && trailingSlash) {
              path += "/";
            }
            return (isAbsolute ? "/" : "") + path;
          },
          dirname: path => {
            var result = PATH.splitPath(path),
              root = result[0],
              dir = result[1];
            if (!root && !dir) {
              return ".";
            }
            if (dir) {
              dir = dir.substr(0, dir.length - 1);
            }
            return root + dir;
          },
          basename: path => {
            if (path === "/") return "/";
            path = PATH.normalize(path);
            path = path.replace(/\/$/, "");
            var lastSlash = path.lastIndexOf("/");
            if (lastSlash === -1) return path;
            return path.substr(lastSlash + 1);
          },
          join: function () {
            var paths = Array.prototype.slice.call(arguments);
            return PATH.normalize(paths.join("/"));
          },
          join2: (l, r) => {
            return PATH.normalize(l + "/" + r);
          }
        };
        function getRandomDevice() {
          if (typeof crypto == "object" && typeof crypto["getRandomValues"] == "function") {
            var randomBuffer = new Uint8Array(1);
            return () => {
              crypto.getRandomValues(randomBuffer);
              return randomBuffer[0];
            };
          } else if (ENVIRONMENT_IS_NODE) {
            try {
              var crypto_module = require("crypto");
              return () => crypto_module["randomBytes"](1)[0];
            } catch (e) {}
          }
          return () => abort("randomDevice");
        }
        var PATH_FS = {
          resolve: function () {
            var resolvedPath = "",
              resolvedAbsolute = false;
            for (var i = arguments.length - 1; i >= -1 && !resolvedAbsolute; i--) {
              var path = i >= 0 ? arguments[i] : FS.cwd();
              if (typeof path != "string") {
                throw new TypeError("Arguments to path.resolve must be strings");
              } else if (!path) {
                return "";
              }
              resolvedPath = path + "/" + resolvedPath;
              resolvedAbsolute = PATH.isAbs(path);
            }
            resolvedPath = PATH.normalizeArray(resolvedPath.split("/").filter(p => !!p), !resolvedAbsolute).join("/");
            return (resolvedAbsolute ? "/" : "") + resolvedPath || ".";
          },
          relative: (from, to) => {
            from = PATH_FS.resolve(from).substr(1);
            to = PATH_FS.resolve(to).substr(1);
            function trim(arr) {
              var start = 0;
              for (; start < arr.length; start++) {
                if (arr[start] !== "") break;
              }
              var end = arr.length - 1;
              for (; end >= 0; end--) {
                if (arr[end] !== "") break;
              }
              if (start > end) return [];
              return arr.slice(start, end - start + 1);
            }
            var fromParts = trim(from.split("/"));
            var toParts = trim(to.split("/"));
            var length = Math.min(fromParts.length, toParts.length);
            var samePartsLength = length;
            for (var i = 0; i < length; i++) {
              if (fromParts[i] !== toParts[i]) {
                samePartsLength = i;
                break;
              }
            }
            var outputParts = [];
            for (var i = samePartsLength; i < fromParts.length; i++) {
              outputParts.push("..");
            }
            outputParts = outputParts.concat(toParts.slice(samePartsLength));
            return outputParts.join("/");
          }
        };
        function intArrayFromString(stringy, dontAddNull, length) {
          var len = lengthBytesUTF8(stringy) + 1;
          var u8array = new Array(len);
          var numBytesWritten = stringToUTF8Array(stringy, u8array, 0, u8array.length);
          if (dontAddNull) u8array.length = numBytesWritten;
          return u8array;
        }
        var TTY = {
          ttys: [],
          init: function () {},
          shutdown: function () {},
          register: function (dev, ops) {
            TTY.ttys[dev] = {
              input: [],
              output: [],
              ops: ops
            };
            FS.registerDevice(dev, TTY.stream_ops);
          },
          stream_ops: {
            open: function (stream) {
              var tty = TTY.ttys[stream.node.rdev];
              if (!tty) {
                throw new FS.ErrnoError(43);
              }
              stream.tty = tty;
              stream.seekable = false;
            },
            close: function (stream) {
              stream.tty.ops.fsync(stream.tty);
            },
            fsync: function (stream) {
              stream.tty.ops.fsync(stream.tty);
            },
            read: function (stream, buffer, offset, length, pos) {
              if (!stream.tty || !stream.tty.ops.get_char) {
                throw new FS.ErrnoError(60);
              }
              var bytesRead = 0;
              for (var i = 0; i < length; i++) {
                var result;
                try {
                  result = stream.tty.ops.get_char(stream.tty);
                } catch (e) {
                  throw new FS.ErrnoError(29);
                }
                if (result === undefined && bytesRead === 0) {
                  throw new FS.ErrnoError(6);
                }
                if (result === null || result === undefined) break;
                bytesRead++;
                buffer[offset + i] = result;
              }
              if (bytesRead) {
                stream.node.timestamp = Date.now();
              }
              return bytesRead;
            },
            write: function (stream, buffer, offset, length, pos) {
              if (!stream.tty || !stream.tty.ops.put_char) {
                throw new FS.ErrnoError(60);
              }
              try {
                for (var i = 0; i < length; i++) {
                  stream.tty.ops.put_char(stream.tty, buffer[offset + i]);
                }
              } catch (e) {
                throw new FS.ErrnoError(29);
              }
              if (length) {
                stream.node.timestamp = Date.now();
              }
              return i;
            }
          },
          default_tty_ops: {
            get_char: function (tty) {
              if (!tty.input.length) {
                var result = null;
                if (ENVIRONMENT_IS_NODE) {
                  var BUFSIZE = 256;
                  var buf = Buffer.alloc(BUFSIZE);
                  var bytesRead = 0;
                  try {
                    bytesRead = fs.readSync(process.stdin.fd, buf, 0, BUFSIZE, -1);
                  } catch (e) {
                    if (e.toString().includes("EOF")) bytesRead = 0;else throw e;
                  }
                  if (bytesRead > 0) {
                    result = buf.slice(0, bytesRead).toString("utf-8");
                  } else {
                    result = null;
                  }
                } else if (typeof window != "undefined" && typeof window.prompt == "function") {
                  result = window.prompt("Input: ");
                  if (result !== null) {
                    result += "\n";
                  }
                } else if (typeof readline == "function") {
                  result = readline();
                  if (result !== null) {
                    result += "\n";
                  }
                }
                if (!result) {
                  return null;
                }
                tty.input = intArrayFromString(result, true);
              }
              return tty.input.shift();
            },
            put_char: function (tty, val) {
              if (val === null || val === 10) {
                out(UTF8ArrayToString(tty.output, 0));
                tty.output = [];
              } else {
                if (val != 0) tty.output.push(val);
              }
            },
            fsync: function (tty) {
              if (tty.output && tty.output.length > 0) {
                out(UTF8ArrayToString(tty.output, 0));
                tty.output = [];
              }
            }
          },
          default_tty1_ops: {
            put_char: function (tty, val) {
              if (val === null || val === 10) {
                err(UTF8ArrayToString(tty.output, 0));
                tty.output = [];
              } else {
                if (val != 0) tty.output.push(val);
              }
            },
            fsync: function (tty) {
              if (tty.output && tty.output.length > 0) {
                err(UTF8ArrayToString(tty.output, 0));
                tty.output = [];
              }
            }
          }
        };
        function mmapAlloc(size) {
          abort();
        }
        var MEMFS = {
          ops_table: null,
          mount: function (mount) {
            return MEMFS.createNode(null, "/", 16384 | 511, 0);
          },
          createNode: function (parent, name, mode, dev) {
            if (FS.isBlkdev(mode) || FS.isFIFO(mode)) {
              throw new FS.ErrnoError(63);
            }
            if (!MEMFS.ops_table) {
              MEMFS.ops_table = {
                dir: {
                  node: {
                    getattr: MEMFS.node_ops.getattr,
                    setattr: MEMFS.node_ops.setattr,
                    lookup: MEMFS.node_ops.lookup,
                    mknod: MEMFS.node_ops.mknod,
                    rename: MEMFS.node_ops.rename,
                    unlink: MEMFS.node_ops.unlink,
                    rmdir: MEMFS.node_ops.rmdir,
                    readdir: MEMFS.node_ops.readdir,
                    symlink: MEMFS.node_ops.symlink
                  },
                  stream: {
                    llseek: MEMFS.stream_ops.llseek
                  }
                },
                file: {
                  node: {
                    getattr: MEMFS.node_ops.getattr,
                    setattr: MEMFS.node_ops.setattr
                  },
                  stream: {
                    llseek: MEMFS.stream_ops.llseek,
                    read: MEMFS.stream_ops.read,
                    write: MEMFS.stream_ops.write,
                    allocate: MEMFS.stream_ops.allocate,
                    mmap: MEMFS.stream_ops.mmap,
                    msync: MEMFS.stream_ops.msync
                  }
                },
                link: {
                  node: {
                    getattr: MEMFS.node_ops.getattr,
                    setattr: MEMFS.node_ops.setattr,
                    readlink: MEMFS.node_ops.readlink
                  },
                  stream: {}
                },
                chrdev: {
                  node: {
                    getattr: MEMFS.node_ops.getattr,
                    setattr: MEMFS.node_ops.setattr
                  },
                  stream: FS.chrdev_stream_ops
                }
              };
            }
            var node = FS.createNode(parent, name, mode, dev);
            if (FS.isDir(node.mode)) {
              node.node_ops = MEMFS.ops_table.dir.node;
              node.stream_ops = MEMFS.ops_table.dir.stream;
              node.contents = {};
            } else if (FS.isFile(node.mode)) {
              node.node_ops = MEMFS.ops_table.file.node;
              node.stream_ops = MEMFS.ops_table.file.stream;
              node.usedBytes = 0;
              node.contents = null;
            } else if (FS.isLink(node.mode)) {
              node.node_ops = MEMFS.ops_table.link.node;
              node.stream_ops = MEMFS.ops_table.link.stream;
            } else if (FS.isChrdev(node.mode)) {
              node.node_ops = MEMFS.ops_table.chrdev.node;
              node.stream_ops = MEMFS.ops_table.chrdev.stream;
            }
            node.timestamp = Date.now();
            if (parent) {
              parent.contents[name] = node;
              parent.timestamp = node.timestamp;
            }
            return node;
          },
          getFileDataAsTypedArray: function (node) {
            if (!node.contents) return new Uint8Array(0);
            if (node.contents.subarray) return node.contents.subarray(0, node.usedBytes);
            return new Uint8Array(node.contents);
          },
          expandFileStorage: function (node, newCapacity) {
            var prevCapacity = node.contents ? node.contents.length : 0;
            if (prevCapacity >= newCapacity) return;
            var CAPACITY_DOUBLING_MAX = 1024 * 1024;
            newCapacity = Math.max(newCapacity, prevCapacity * (prevCapacity < CAPACITY_DOUBLING_MAX ? 2 : 1.125) >>> 0);
            if (prevCapacity != 0) newCapacity = Math.max(newCapacity, 256);
            var oldContents = node.contents;
            node.contents = new Uint8Array(newCapacity);
            if (node.usedBytes > 0) node.contents.set(oldContents.subarray(0, node.usedBytes), 0);
          },
          resizeFileStorage: function (node, newSize) {
            if (node.usedBytes == newSize) return;
            if (newSize == 0) {
              node.contents = null;
              node.usedBytes = 0;
            } else {
              var oldContents = node.contents;
              node.contents = new Uint8Array(newSize);
              if (oldContents) {
                node.contents.set(oldContents.subarray(0, Math.min(newSize, node.usedBytes)));
              }
              node.usedBytes = newSize;
            }
          },
          node_ops: {
            getattr: function (node) {
              var attr = {};
              attr.dev = FS.isChrdev(node.mode) ? node.id : 1;
              attr.ino = node.id;
              attr.mode = node.mode;
              attr.nlink = 1;
              attr.uid = 0;
              attr.gid = 0;
              attr.rdev = node.rdev;
              if (FS.isDir(node.mode)) {
                attr.size = 4096;
              } else if (FS.isFile(node.mode)) {
                attr.size = node.usedBytes;
              } else if (FS.isLink(node.mode)) {
                attr.size = node.link.length;
              } else {
                attr.size = 0;
              }
              attr.atime = new Date(node.timestamp);
              attr.mtime = new Date(node.timestamp);
              attr.ctime = new Date(node.timestamp);
              attr.blksize = 4096;
              attr.blocks = Math.ceil(attr.size / attr.blksize);
              return attr;
            },
            setattr: function (node, attr) {
              if (attr.mode !== undefined) {
                node.mode = attr.mode;
              }
              if (attr.timestamp !== undefined) {
                node.timestamp = attr.timestamp;
              }
              if (attr.size !== undefined) {
                MEMFS.resizeFileStorage(node, attr.size);
              }
            },
            lookup: function (parent, name) {
              throw FS.genericErrors[44];
            },
            mknod: function (parent, name, mode, dev) {
              return MEMFS.createNode(parent, name, mode, dev);
            },
            rename: function (old_node, new_dir, new_name) {
              if (FS.isDir(old_node.mode)) {
                var new_node;
                try {
                  new_node = FS.lookupNode(new_dir, new_name);
                } catch (e) {}
                if (new_node) {
                  for (var i in new_node.contents) {
                    throw new FS.ErrnoError(55);
                  }
                }
              }
              delete old_node.parent.contents[old_node.name];
              old_node.parent.timestamp = Date.now();
              old_node.name = new_name;
              new_dir.contents[new_name] = old_node;
              new_dir.timestamp = old_node.parent.timestamp;
              old_node.parent = new_dir;
            },
            unlink: function (parent, name) {
              delete parent.contents[name];
              parent.timestamp = Date.now();
            },
            rmdir: function (parent, name) {
              var node = FS.lookupNode(parent, name);
              for (var i in node.contents) {
                throw new FS.ErrnoError(55);
              }
              delete parent.contents[name];
              parent.timestamp = Date.now();
            },
            readdir: function (node) {
              var entries = [".", ".."];
              for (var key in node.contents) {
                if (!node.contents.hasOwnProperty(key)) {
                  continue;
                }
                entries.push(key);
              }
              return entries;
            },
            symlink: function (parent, newname, oldpath) {
              var node = MEMFS.createNode(parent, newname, 511 | 40960, 0);
              node.link = oldpath;
              return node;
            },
            readlink: function (node) {
              if (!FS.isLink(node.mode)) {
                throw new FS.ErrnoError(28);
              }
              return node.link;
            }
          },
          stream_ops: {
            read: function (stream, buffer, offset, length, position) {
              var contents = stream.node.contents;
              if (position >= stream.node.usedBytes) return 0;
              var size = Math.min(stream.node.usedBytes - position, length);
              if (size > 8 && contents.subarray) {
                buffer.set(contents.subarray(position, position + size), offset);
              } else {
                for (var i = 0; i < size; i++) buffer[offset + i] = contents[position + i];
              }
              return size;
            },
            write: function (stream, buffer, offset, length, position, canOwn) {
              if (buffer.buffer === HEAP8.buffer) {
                canOwn = false;
              }
              if (!length) return 0;
              var node = stream.node;
              node.timestamp = Date.now();
              if (buffer.subarray && (!node.contents || node.contents.subarray)) {
                if (canOwn) {
                  node.contents = buffer.subarray(offset, offset + length);
                  node.usedBytes = length;
                  return length;
                } else if (node.usedBytes === 0 && position === 0) {
                  node.contents = buffer.slice(offset, offset + length);
                  node.usedBytes = length;
                  return length;
                } else if (position + length <= node.usedBytes) {
                  node.contents.set(buffer.subarray(offset, offset + length), position);
                  return length;
                }
              }
              MEMFS.expandFileStorage(node, position + length);
              if (node.contents.subarray && buffer.subarray) {
                node.contents.set(buffer.subarray(offset, offset + length), position);
              } else {
                for (var i = 0; i < length; i++) {
                  node.contents[position + i] = buffer[offset + i];
                }
              }
              node.usedBytes = Math.max(node.usedBytes, position + length);
              return length;
            },
            llseek: function (stream, offset, whence) {
              var position = offset;
              if (whence === 1) {
                position += stream.position;
              } else if (whence === 2) {
                if (FS.isFile(stream.node.mode)) {
                  position += stream.node.usedBytes;
                }
              }
              if (position < 0) {
                throw new FS.ErrnoError(28);
              }
              return position;
            },
            allocate: function (stream, offset, length) {
              MEMFS.expandFileStorage(stream.node, offset + length);
              stream.node.usedBytes = Math.max(stream.node.usedBytes, offset + length);
            },
            mmap: function (stream, length, position, prot, flags) {
              if (!FS.isFile(stream.node.mode)) {
                throw new FS.ErrnoError(43);
              }
              var ptr;
              var allocated;
              var contents = stream.node.contents;
              if (!(flags & 2) && contents.buffer === buffer) {
                allocated = false;
                ptr = contents.byteOffset;
              } else {
                if (position > 0 || position + length < contents.length) {
                  if (contents.subarray) {
                    contents = contents.subarray(position, position + length);
                  } else {
                    contents = Array.prototype.slice.call(contents, position, position + length);
                  }
                }
                allocated = true;
                ptr = mmapAlloc();
                if (!ptr) {
                  throw new FS.ErrnoError(48);
                }
                HEAP8.set(contents, ptr);
              }
              return {
                ptr: ptr,
                allocated: allocated
              };
            },
            msync: function (stream, buffer, offset, length, mmapFlags) {
              MEMFS.stream_ops.write(stream, buffer, 0, length, offset, false);
              return 0;
            }
          }
        };
        function asyncLoad(url, onload, onerror, noRunDep) {
          var dep = getUniqueRunDependency("al " + url) ;
          readAsync(url, arrayBuffer => {
            assert(arrayBuffer, 'Loading data file "' + url + '" failed (no arrayBuffer).');
            onload(new Uint8Array(arrayBuffer));
            if (dep) removeRunDependency();
          }, event => {
            if (onerror) {
              onerror();
            } else {
              throw 'Loading data file "' + url + '" failed.';
            }
          });
          if (dep) addRunDependency();
        }
        var FS = {
          root: null,
          mounts: [],
          devices: {},
          streams: [],
          nextInode: 1,
          nameTable: null,
          currentPath: "/",
          initialized: false,
          ignorePermissions: true,
          ErrnoError: null,
          genericErrors: {},
          filesystems: null,
          syncFSRequests: 0,
          lookupPath: (path, opts = {}) => {
            path = PATH_FS.resolve(FS.cwd(), path);
            if (!path) return {
              path: "",
              node: null
            };
            var defaults = {
              follow_mount: true,
              recurse_count: 0
            };
            opts = Object.assign(defaults, opts);
            if (opts.recurse_count > 8) {
              throw new FS.ErrnoError(32);
            }
            var parts = PATH.normalizeArray(path.split("/").filter(p => !!p), false);
            var current = FS.root;
            var current_path = "/";
            for (var i = 0; i < parts.length; i++) {
              var islast = i === parts.length - 1;
              if (islast && opts.parent) {
                break;
              }
              current = FS.lookupNode(current, parts[i]);
              current_path = PATH.join2(current_path, parts[i]);
              if (FS.isMountpoint(current)) {
                if (!islast || islast && opts.follow_mount) {
                  current = current.mounted.root;
                }
              }
              if (!islast || opts.follow) {
                var count = 0;
                while (FS.isLink(current.mode)) {
                  var link = FS.readlink(current_path);
                  current_path = PATH_FS.resolve(PATH.dirname(current_path), link);
                  var lookup = FS.lookupPath(current_path, {
                    recurse_count: opts.recurse_count + 1
                  });
                  current = lookup.node;
                  if (count++ > 40) {
                    throw new FS.ErrnoError(32);
                  }
                }
              }
            }
            return {
              path: current_path,
              node: current
            };
          },
          getPath: node => {
            var path;
            while (true) {
              if (FS.isRoot(node)) {
                var mount = node.mount.mountpoint;
                if (!path) return mount;
                return mount[mount.length - 1] !== "/" ? mount + "/" + path : mount + path;
              }
              path = path ? node.name + "/" + path : node.name;
              node = node.parent;
            }
          },
          hashName: (parentid, name) => {
            var hash = 0;
            for (var i = 0; i < name.length; i++) {
              hash = (hash << 5) - hash + name.charCodeAt(i) | 0;
            }
            return (parentid + hash >>> 0) % FS.nameTable.length;
          },
          hashAddNode: node => {
            var hash = FS.hashName(node.parent.id, node.name);
            node.name_next = FS.nameTable[hash];
            FS.nameTable[hash] = node;
          },
          hashRemoveNode: node => {
            var hash = FS.hashName(node.parent.id, node.name);
            if (FS.nameTable[hash] === node) {
              FS.nameTable[hash] = node.name_next;
            } else {
              var current = FS.nameTable[hash];
              while (current) {
                if (current.name_next === node) {
                  current.name_next = node.name_next;
                  break;
                }
                current = current.name_next;
              }
            }
          },
          lookupNode: (parent, name) => {
            var errCode = FS.mayLookup(parent);
            if (errCode) {
              throw new FS.ErrnoError(errCode, parent);
            }
            var hash = FS.hashName(parent.id, name);
            for (var node = FS.nameTable[hash]; node; node = node.name_next) {
              var nodeName = node.name;
              if (node.parent.id === parent.id && nodeName === name) {
                return node;
              }
            }
            return FS.lookup(parent, name);
          },
          createNode: (parent, name, mode, rdev) => {
            var node = new FS.FSNode(parent, name, mode, rdev);
            FS.hashAddNode(node);
            return node;
          },
          destroyNode: node => {
            FS.hashRemoveNode(node);
          },
          isRoot: node => {
            return node === node.parent;
          },
          isMountpoint: node => {
            return !!node.mounted;
          },
          isFile: mode => {
            return (mode & 61440) === 32768;
          },
          isDir: mode => {
            return (mode & 61440) === 16384;
          },
          isLink: mode => {
            return (mode & 61440) === 40960;
          },
          isChrdev: mode => {
            return (mode & 61440) === 8192;
          },
          isBlkdev: mode => {
            return (mode & 61440) === 24576;
          },
          isFIFO: mode => {
            return (mode & 61440) === 4096;
          },
          isSocket: mode => {
            return (mode & 49152) === 49152;
          },
          flagModes: {
            "r": 0,
            "r+": 2,
            "w": 577,
            "w+": 578,
            "a": 1089,
            "a+": 1090
          },
          modeStringToFlags: str => {
            var flags = FS.flagModes[str];
            if (typeof flags == "undefined") {
              throw new Error("Unknown file open mode: " + str);
            }
            return flags;
          },
          flagsToPermissionString: flag => {
            var perms = ["r", "w", "rw"][flag & 3];
            if (flag & 512) {
              perms += "w";
            }
            return perms;
          },
          nodePermissions: (node, perms) => {
            if (FS.ignorePermissions) {
              return 0;
            }
            if (perms.includes("r") && !(node.mode & 292)) {
              return 2;
            } else if (perms.includes("w") && !(node.mode & 146)) {
              return 2;
            } else if (perms.includes("x") && !(node.mode & 73)) {
              return 2;
            }
            return 0;
          },
          mayLookup: dir => {
            var errCode = FS.nodePermissions(dir, "x");
            if (errCode) return errCode;
            if (!dir.node_ops.lookup) return 2;
            return 0;
          },
          mayCreate: (dir, name) => {
            try {
              var node = FS.lookupNode(dir, name);
              return 20;
            } catch (e) {}
            return FS.nodePermissions(dir, "wx");
          },
          mayDelete: (dir, name, isdir) => {
            var node;
            try {
              node = FS.lookupNode(dir, name);
            } catch (e) {
              return e.errno;
            }
            var errCode = FS.nodePermissions(dir, "wx");
            if (errCode) {
              return errCode;
            }
            if (isdir) {
              if (!FS.isDir(node.mode)) {
                return 54;
              }
              if (FS.isRoot(node) || FS.getPath(node) === FS.cwd()) {
                return 10;
              }
            } else {
              if (FS.isDir(node.mode)) {
                return 31;
              }
            }
            return 0;
          },
          mayOpen: (node, flags) => {
            if (!node) {
              return 44;
            }
            if (FS.isLink(node.mode)) {
              return 32;
            } else if (FS.isDir(node.mode)) {
              if (FS.flagsToPermissionString(flags) !== "r" || flags & 512) {
                return 31;
              }
            }
            return FS.nodePermissions(node, FS.flagsToPermissionString(flags));
          },
          MAX_OPEN_FDS: 4096,
          nextfd: (fd_start = 0, fd_end = FS.MAX_OPEN_FDS) => {
            for (var fd = fd_start; fd <= fd_end; fd++) {
              if (!FS.streams[fd]) {
                return fd;
              }
            }
            throw new FS.ErrnoError(33);
          },
          getStream: fd => FS.streams[fd],
          createStream: (stream, fd_start, fd_end) => {
            if (!FS.FSStream) {
              FS.FSStream = function () {
                this.shared = {};
              };
              FS.FSStream.prototype = {};
              Object.defineProperties(FS.FSStream.prototype, {
                object: {
                  get: function () {
                    return this.node;
                  },
                  set: function (val) {
                    this.node = val;
                  }
                },
                isRead: {
                  get: function () {
                    return (this.flags & 2097155) !== 1;
                  }
                },
                isWrite: {
                  get: function () {
                    return (this.flags & 2097155) !== 0;
                  }
                },
                isAppend: {
                  get: function () {
                    return this.flags & 1024;
                  }
                },
                flags: {
                  get: function () {
                    return this.shared.flags;
                  },
                  set: function (val) {
                    this.shared.flags = val;
                  }
                },
                position: {
                  get: function () {
                    return this.shared.position;
                  },
                  set: function (val) {
                    this.shared.position = val;
                  }
                }
              });
            }
            stream = Object.assign(new FS.FSStream(), stream);
            var fd = FS.nextfd(fd_start, fd_end);
            stream.fd = fd;
            FS.streams[fd] = stream;
            return stream;
          },
          closeStream: fd => {
            FS.streams[fd] = null;
          },
          chrdev_stream_ops: {
            open: stream => {
              var device = FS.getDevice(stream.node.rdev);
              stream.stream_ops = device.stream_ops;
              if (stream.stream_ops.open) {
                stream.stream_ops.open(stream);
              }
            },
            llseek: () => {
              throw new FS.ErrnoError(70);
            }
          },
          major: dev => dev >> 8,
          minor: dev => dev & 255,
          makedev: (ma, mi) => ma << 8 | mi,
          registerDevice: (dev, ops) => {
            FS.devices[dev] = {
              stream_ops: ops
            };
          },
          getDevice: dev => FS.devices[dev],
          getMounts: mount => {
            var mounts = [];
            var check = [mount];
            while (check.length) {
              var m = check.pop();
              mounts.push(m);
              check.push.apply(check, m.mounts);
            }
            return mounts;
          },
          syncfs: (populate, callback) => {
            if (typeof populate == "function") {
              callback = populate;
              populate = false;
            }
            FS.syncFSRequests++;
            if (FS.syncFSRequests > 1) {
              err("warning: " + FS.syncFSRequests + " FS.syncfs operations in flight at once, probably just doing extra work");
            }
            var mounts = FS.getMounts(FS.root.mount);
            var completed = 0;
            function doCallback(errCode) {
              FS.syncFSRequests--;
              return callback(errCode);
            }
            function done(errCode) {
              if (errCode) {
                if (!done.errored) {
                  done.errored = true;
                  return doCallback(errCode);
                }
                return;
              }
              if (++completed >= mounts.length) {
                doCallback(null);
              }
            }
            mounts.forEach(mount => {
              if (!mount.type.syncfs) {
                return done(null);
              }
              mount.type.syncfs(mount, populate, done);
            });
          },
          mount: (type, opts, mountpoint) => {
            var root = mountpoint === "/";
            var pseudo = !mountpoint;
            var node;
            if (root && FS.root) {
              throw new FS.ErrnoError(10);
            } else if (!root && !pseudo) {
              var lookup = FS.lookupPath(mountpoint, {
                follow_mount: false
              });
              mountpoint = lookup.path;
              node = lookup.node;
              if (FS.isMountpoint(node)) {
                throw new FS.ErrnoError(10);
              }
              if (!FS.isDir(node.mode)) {
                throw new FS.ErrnoError(54);
              }
            }
            var mount = {
              type: type,
              opts: opts,
              mountpoint: mountpoint,
              mounts: []
            };
            var mountRoot = type.mount(mount);
            mountRoot.mount = mount;
            mount.root = mountRoot;
            if (root) {
              FS.root = mountRoot;
            } else if (node) {
              node.mounted = mount;
              if (node.mount) {
                node.mount.mounts.push(mount);
              }
            }
            return mountRoot;
          },
          unmount: mountpoint => {
            var lookup = FS.lookupPath(mountpoint, {
              follow_mount: false
            });
            if (!FS.isMountpoint(lookup.node)) {
              throw new FS.ErrnoError(28);
            }
            var node = lookup.node;
            var mount = node.mounted;
            var mounts = FS.getMounts(mount);
            Object.keys(FS.nameTable).forEach(hash => {
              var current = FS.nameTable[hash];
              while (current) {
                var next = current.name_next;
                if (mounts.includes(current.mount)) {
                  FS.destroyNode(current);
                }
                current = next;
              }
            });
            node.mounted = null;
            var idx = node.mount.mounts.indexOf(mount);
            node.mount.mounts.splice(idx, 1);
          },
          lookup: (parent, name) => {
            return parent.node_ops.lookup(parent, name);
          },
          mknod: (path, mode, dev) => {
            var lookup = FS.lookupPath(path, {
              parent: true
            });
            var parent = lookup.node;
            var name = PATH.basename(path);
            if (!name || name === "." || name === "..") {
              throw new FS.ErrnoError(28);
            }
            var errCode = FS.mayCreate(parent, name);
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            if (!parent.node_ops.mknod) {
              throw new FS.ErrnoError(63);
            }
            return parent.node_ops.mknod(parent, name, mode, dev);
          },
          create: (path, mode) => {
            mode = mode !== undefined ? mode : 438;
            mode &= 4095;
            mode |= 32768;
            return FS.mknod(path, mode, 0);
          },
          mkdir: (path, mode) => {
            mode = mode !== undefined ? mode : 511;
            mode &= 511 | 512;
            mode |= 16384;
            return FS.mknod(path, mode, 0);
          },
          mkdirTree: (path, mode) => {
            var dirs = path.split("/");
            var d = "";
            for (var i = 0; i < dirs.length; ++i) {
              if (!dirs[i]) continue;
              d += "/" + dirs[i];
              try {
                FS.mkdir(d, mode);
              } catch (e) {
                if (e.errno != 20) throw e;
              }
            }
          },
          mkdev: (path, mode, dev) => {
            if (typeof dev == "undefined") {
              dev = mode;
              mode = 438;
            }
            mode |= 8192;
            return FS.mknod(path, mode, dev);
          },
          symlink: (oldpath, newpath) => {
            if (!PATH_FS.resolve(oldpath)) {
              throw new FS.ErrnoError(44);
            }
            var lookup = FS.lookupPath(newpath, {
              parent: true
            });
            var parent = lookup.node;
            if (!parent) {
              throw new FS.ErrnoError(44);
            }
            var newname = PATH.basename(newpath);
            var errCode = FS.mayCreate(parent, newname);
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            if (!parent.node_ops.symlink) {
              throw new FS.ErrnoError(63);
            }
            return parent.node_ops.symlink(parent, newname, oldpath);
          },
          rename: (old_path, new_path) => {
            var old_dirname = PATH.dirname(old_path);
            var new_dirname = PATH.dirname(new_path);
            var old_name = PATH.basename(old_path);
            var new_name = PATH.basename(new_path);
            var lookup, old_dir, new_dir;
            lookup = FS.lookupPath(old_path, {
              parent: true
            });
            old_dir = lookup.node;
            lookup = FS.lookupPath(new_path, {
              parent: true
            });
            new_dir = lookup.node;
            if (!old_dir || !new_dir) throw new FS.ErrnoError(44);
            if (old_dir.mount !== new_dir.mount) {
              throw new FS.ErrnoError(75);
            }
            var old_node = FS.lookupNode(old_dir, old_name);
            var relative = PATH_FS.relative(old_path, new_dirname);
            if (relative.charAt(0) !== ".") {
              throw new FS.ErrnoError(28);
            }
            relative = PATH_FS.relative(new_path, old_dirname);
            if (relative.charAt(0) !== ".") {
              throw new FS.ErrnoError(55);
            }
            var new_node;
            try {
              new_node = FS.lookupNode(new_dir, new_name);
            } catch (e) {}
            if (old_node === new_node) {
              return;
            }
            var isdir = FS.isDir(old_node.mode);
            var errCode = FS.mayDelete(old_dir, old_name, isdir);
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            errCode = new_node ? FS.mayDelete(new_dir, new_name, isdir) : FS.mayCreate(new_dir, new_name);
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            if (!old_dir.node_ops.rename) {
              throw new FS.ErrnoError(63);
            }
            if (FS.isMountpoint(old_node) || new_node && FS.isMountpoint(new_node)) {
              throw new FS.ErrnoError(10);
            }
            if (new_dir !== old_dir) {
              errCode = FS.nodePermissions(old_dir, "w");
              if (errCode) {
                throw new FS.ErrnoError(errCode);
              }
            }
            FS.hashRemoveNode(old_node);
            try {
              old_dir.node_ops.rename(old_node, new_dir, new_name);
            } catch (e) {
              throw e;
            } finally {
              FS.hashAddNode(old_node);
            }
          },
          rmdir: path => {
            var lookup = FS.lookupPath(path, {
              parent: true
            });
            var parent = lookup.node;
            var name = PATH.basename(path);
            var node = FS.lookupNode(parent, name);
            var errCode = FS.mayDelete(parent, name, true);
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            if (!parent.node_ops.rmdir) {
              throw new FS.ErrnoError(63);
            }
            if (FS.isMountpoint(node)) {
              throw new FS.ErrnoError(10);
            }
            parent.node_ops.rmdir(parent, name);
            FS.destroyNode(node);
          },
          readdir: path => {
            var lookup = FS.lookupPath(path, {
              follow: true
            });
            var node = lookup.node;
            if (!node.node_ops.readdir) {
              throw new FS.ErrnoError(54);
            }
            return node.node_ops.readdir(node);
          },
          unlink: path => {
            var lookup = FS.lookupPath(path, {
              parent: true
            });
            var parent = lookup.node;
            if (!parent) {
              throw new FS.ErrnoError(44);
            }
            var name = PATH.basename(path);
            var node = FS.lookupNode(parent, name);
            var errCode = FS.mayDelete(parent, name, false);
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            if (!parent.node_ops.unlink) {
              throw new FS.ErrnoError(63);
            }
            if (FS.isMountpoint(node)) {
              throw new FS.ErrnoError(10);
            }
            parent.node_ops.unlink(parent, name);
            FS.destroyNode(node);
          },
          readlink: path => {
            var lookup = FS.lookupPath(path);
            var link = lookup.node;
            if (!link) {
              throw new FS.ErrnoError(44);
            }
            if (!link.node_ops.readlink) {
              throw new FS.ErrnoError(28);
            }
            return PATH_FS.resolve(FS.getPath(link.parent), link.node_ops.readlink(link));
          },
          stat: (path, dontFollow) => {
            var lookup = FS.lookupPath(path, {
              follow: !dontFollow
            });
            var node = lookup.node;
            if (!node) {
              throw new FS.ErrnoError(44);
            }
            if (!node.node_ops.getattr) {
              throw new FS.ErrnoError(63);
            }
            return node.node_ops.getattr(node);
          },
          lstat: path => {
            return FS.stat(path, true);
          },
          chmod: (path, mode, dontFollow) => {
            var node;
            if (typeof path == "string") {
              var lookup = FS.lookupPath(path, {
                follow: !dontFollow
              });
              node = lookup.node;
            } else {
              node = path;
            }
            if (!node.node_ops.setattr) {
              throw new FS.ErrnoError(63);
            }
            node.node_ops.setattr(node, {
              mode: mode & 4095 | node.mode & ~4095,
              timestamp: Date.now()
            });
          },
          lchmod: (path, mode) => {
            FS.chmod(path, mode, true);
          },
          fchmod: (fd, mode) => {
            var stream = FS.getStream(fd);
            if (!stream) {
              throw new FS.ErrnoError(8);
            }
            FS.chmod(stream.node, mode);
          },
          chown: (path, uid, gid, dontFollow) => {
            var node;
            if (typeof path == "string") {
              var lookup = FS.lookupPath(path, {
                follow: !dontFollow
              });
              node = lookup.node;
            } else {
              node = path;
            }
            if (!node.node_ops.setattr) {
              throw new FS.ErrnoError(63);
            }
            node.node_ops.setattr(node, {
              timestamp: Date.now()
            });
          },
          lchown: (path, uid, gid) => {
            FS.chown(path, uid, gid, true);
          },
          fchown: (fd, uid, gid) => {
            var stream = FS.getStream(fd);
            if (!stream) {
              throw new FS.ErrnoError(8);
            }
            FS.chown(stream.node, uid, gid);
          },
          truncate: (path, len) => {
            if (len < 0) {
              throw new FS.ErrnoError(28);
            }
            var node;
            if (typeof path == "string") {
              var lookup = FS.lookupPath(path, {
                follow: true
              });
              node = lookup.node;
            } else {
              node = path;
            }
            if (!node.node_ops.setattr) {
              throw new FS.ErrnoError(63);
            }
            if (FS.isDir(node.mode)) {
              throw new FS.ErrnoError(31);
            }
            if (!FS.isFile(node.mode)) {
              throw new FS.ErrnoError(28);
            }
            var errCode = FS.nodePermissions(node, "w");
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            node.node_ops.setattr(node, {
              size: len,
              timestamp: Date.now()
            });
          },
          ftruncate: (fd, len) => {
            var stream = FS.getStream(fd);
            if (!stream) {
              throw new FS.ErrnoError(8);
            }
            if ((stream.flags & 2097155) === 0) {
              throw new FS.ErrnoError(28);
            }
            FS.truncate(stream.node, len);
          },
          utime: (path, atime, mtime) => {
            var lookup = FS.lookupPath(path, {
              follow: true
            });
            var node = lookup.node;
            node.node_ops.setattr(node, {
              timestamp: Math.max(atime, mtime)
            });
          },
          open: (path, flags, mode) => {
            if (path === "") {
              throw new FS.ErrnoError(44);
            }
            flags = typeof flags == "string" ? FS.modeStringToFlags(flags) : flags;
            mode = typeof mode == "undefined" ? 438 : mode;
            if (flags & 64) {
              mode = mode & 4095 | 32768;
            } else {
              mode = 0;
            }
            var node;
            if (typeof path == "object") {
              node = path;
            } else {
              path = PATH.normalize(path);
              try {
                var lookup = FS.lookupPath(path, {
                  follow: !(flags & 131072)
                });
                node = lookup.node;
              } catch (e) {}
            }
            var created = false;
            if (flags & 64) {
              if (node) {
                if (flags & 128) {
                  throw new FS.ErrnoError(20);
                }
              } else {
                node = FS.mknod(path, mode, 0);
                created = true;
              }
            }
            if (!node) {
              throw new FS.ErrnoError(44);
            }
            if (FS.isChrdev(node.mode)) {
              flags &= ~512;
            }
            if (flags & 65536 && !FS.isDir(node.mode)) {
              throw new FS.ErrnoError(54);
            }
            if (!created) {
              var errCode = FS.mayOpen(node, flags);
              if (errCode) {
                throw new FS.ErrnoError(errCode);
              }
            }
            if (flags & 512 && !created) {
              FS.truncate(node, 0);
            }
            flags &= ~(128 | 512 | 131072);
            var stream = FS.createStream({
              node: node,
              path: FS.getPath(node),
              flags: flags,
              seekable: true,
              position: 0,
              stream_ops: node.stream_ops,
              ungotten: [],
              error: false
            });
            if (stream.stream_ops.open) {
              stream.stream_ops.open(stream);
            }
            if (Module["logReadFiles"] && !(flags & 1)) {
              if (!FS.readFiles) FS.readFiles = {};
              if (!(path in FS.readFiles)) {
                FS.readFiles[path] = 1;
              }
            }
            return stream;
          },
          close: stream => {
            if (FS.isClosed(stream)) {
              throw new FS.ErrnoError(8);
            }
            if (stream.getdents) stream.getdents = null;
            try {
              if (stream.stream_ops.close) {
                stream.stream_ops.close(stream);
              }
            } catch (e) {
              throw e;
            } finally {
              FS.closeStream(stream.fd);
            }
            stream.fd = null;
          },
          isClosed: stream => {
            return stream.fd === null;
          },
          llseek: (stream, offset, whence) => {
            if (FS.isClosed(stream)) {
              throw new FS.ErrnoError(8);
            }
            if (!stream.seekable || !stream.stream_ops.llseek) {
              throw new FS.ErrnoError(70);
            }
            if (whence != 0 && whence != 1 && whence != 2) {
              throw new FS.ErrnoError(28);
            }
            stream.position = stream.stream_ops.llseek(stream, offset, whence);
            stream.ungotten = [];
            return stream.position;
          },
          read: (stream, buffer, offset, length, position) => {
            if (length < 0 || position < 0) {
              throw new FS.ErrnoError(28);
            }
            if (FS.isClosed(stream)) {
              throw new FS.ErrnoError(8);
            }
            if ((stream.flags & 2097155) === 1) {
              throw new FS.ErrnoError(8);
            }
            if (FS.isDir(stream.node.mode)) {
              throw new FS.ErrnoError(31);
            }
            if (!stream.stream_ops.read) {
              throw new FS.ErrnoError(28);
            }
            var seeking = typeof position != "undefined";
            if (!seeking) {
              position = stream.position;
            } else if (!stream.seekable) {
              throw new FS.ErrnoError(70);
            }
            var bytesRead = stream.stream_ops.read(stream, buffer, offset, length, position);
            if (!seeking) stream.position += bytesRead;
            return bytesRead;
          },
          write: (stream, buffer, offset, length, position, canOwn) => {
            if (length < 0 || position < 0) {
              throw new FS.ErrnoError(28);
            }
            if (FS.isClosed(stream)) {
              throw new FS.ErrnoError(8);
            }
            if ((stream.flags & 2097155) === 0) {
              throw new FS.ErrnoError(8);
            }
            if (FS.isDir(stream.node.mode)) {
              throw new FS.ErrnoError(31);
            }
            if (!stream.stream_ops.write) {
              throw new FS.ErrnoError(28);
            }
            if (stream.seekable && stream.flags & 1024) {
              FS.llseek(stream, 0, 2);
            }
            var seeking = typeof position != "undefined";
            if (!seeking) {
              position = stream.position;
            } else if (!stream.seekable) {
              throw new FS.ErrnoError(70);
            }
            var bytesWritten = stream.stream_ops.write(stream, buffer, offset, length, position, canOwn);
            if (!seeking) stream.position += bytesWritten;
            return bytesWritten;
          },
          allocate: (stream, offset, length) => {
            if (FS.isClosed(stream)) {
              throw new FS.ErrnoError(8);
            }
            if (offset < 0 || length <= 0) {
              throw new FS.ErrnoError(28);
            }
            if ((stream.flags & 2097155) === 0) {
              throw new FS.ErrnoError(8);
            }
            if (!FS.isFile(stream.node.mode) && !FS.isDir(stream.node.mode)) {
              throw new FS.ErrnoError(43);
            }
            if (!stream.stream_ops.allocate) {
              throw new FS.ErrnoError(138);
            }
            stream.stream_ops.allocate(stream, offset, length);
          },
          mmap: (stream, length, position, prot, flags) => {
            if ((prot & 2) !== 0 && (flags & 2) === 0 && (stream.flags & 2097155) !== 2) {
              throw new FS.ErrnoError(2);
            }
            if ((stream.flags & 2097155) === 1) {
              throw new FS.ErrnoError(2);
            }
            if (!stream.stream_ops.mmap) {
              throw new FS.ErrnoError(43);
            }
            return stream.stream_ops.mmap(stream, length, position, prot, flags);
          },
          msync: (stream, buffer, offset, length, mmapFlags) => {
            if (!stream.stream_ops.msync) {
              return 0;
            }
            return stream.stream_ops.msync(stream, buffer, offset, length, mmapFlags);
          },
          munmap: stream => 0,
          ioctl: (stream, cmd, arg) => {
            if (!stream.stream_ops.ioctl) {
              throw new FS.ErrnoError(59);
            }
            return stream.stream_ops.ioctl(stream, cmd, arg);
          },
          readFile: (path, opts = {}) => {
            opts.flags = opts.flags || 0;
            opts.encoding = opts.encoding || "binary";
            if (opts.encoding !== "utf8" && opts.encoding !== "binary") {
              throw new Error('Invalid encoding type "' + opts.encoding + '"');
            }
            var ret;
            var stream = FS.open(path, opts.flags);
            var stat = FS.stat(path);
            var length = stat.size;
            var buf = new Uint8Array(length);
            FS.read(stream, buf, 0, length, 0);
            if (opts.encoding === "utf8") {
              ret = UTF8ArrayToString(buf, 0);
            } else if (opts.encoding === "binary") {
              ret = buf;
            }
            FS.close(stream);
            return ret;
          },
          writeFile: (path, data, opts = {}) => {
            opts.flags = opts.flags || 577;
            var stream = FS.open(path, opts.flags, opts.mode);
            if (typeof data == "string") {
              var buf = new Uint8Array(lengthBytesUTF8(data) + 1);
              var actualNumBytes = stringToUTF8Array(data, buf, 0, buf.length);
              FS.write(stream, buf, 0, actualNumBytes, undefined, opts.canOwn);
            } else if (ArrayBuffer.isView(data)) {
              FS.write(stream, data, 0, data.byteLength, undefined, opts.canOwn);
            } else {
              throw new Error("Unsupported data type");
            }
            FS.close(stream);
          },
          cwd: () => FS.currentPath,
          chdir: path => {
            var lookup = FS.lookupPath(path, {
              follow: true
            });
            if (lookup.node === null) {
              throw new FS.ErrnoError(44);
            }
            if (!FS.isDir(lookup.node.mode)) {
              throw new FS.ErrnoError(54);
            }
            var errCode = FS.nodePermissions(lookup.node, "x");
            if (errCode) {
              throw new FS.ErrnoError(errCode);
            }
            FS.currentPath = lookup.path;
          },
          createDefaultDirectories: () => {
            FS.mkdir("/tmp");
            FS.mkdir("/home");
            FS.mkdir("/home/web_user");
          },
          createDefaultDevices: () => {
            FS.mkdir("/dev");
            FS.registerDevice(FS.makedev(1, 3), {
              read: () => 0,
              write: (stream, buffer, offset, length, pos) => length
            });
            FS.mkdev("/dev/null", FS.makedev(1, 3));
            TTY.register(FS.makedev(5, 0), TTY.default_tty_ops);
            TTY.register(FS.makedev(6, 0), TTY.default_tty1_ops);
            FS.mkdev("/dev/tty", FS.makedev(5, 0));
            FS.mkdev("/dev/tty1", FS.makedev(6, 0));
            var random_device = getRandomDevice();
            FS.createDevice("/dev", "random", random_device);
            FS.createDevice("/dev", "urandom", random_device);
            FS.mkdir("/dev/shm");
            FS.mkdir("/dev/shm/tmp");
          },
          createSpecialDirectories: () => {
            FS.mkdir("/proc");
            var proc_self = FS.mkdir("/proc/self");
            FS.mkdir("/proc/self/fd");
            FS.mount({
              mount: () => {
                var node = FS.createNode(proc_self, "fd", 16384 | 511, 73);
                node.node_ops = {
                  lookup: (parent, name) => {
                    var fd = +name;
                    var stream = FS.getStream(fd);
                    if (!stream) throw new FS.ErrnoError(8);
                    var ret = {
                      parent: null,
                      mount: {
                        mountpoint: "fake"
                      },
                      node_ops: {
                        readlink: () => stream.path
                      }
                    };
                    ret.parent = ret;
                    return ret;
                  }
                };
                return node;
              }
            }, {}, "/proc/self/fd");
          },
          createStandardStreams: () => {
            if (Module["stdin"]) {
              FS.createDevice("/dev", "stdin", Module["stdin"]);
            } else {
              FS.symlink("/dev/tty", "/dev/stdin");
            }
            if (Module["stdout"]) {
              FS.createDevice("/dev", "stdout", null, Module["stdout"]);
            } else {
              FS.symlink("/dev/tty", "/dev/stdout");
            }
            if (Module["stderr"]) {
              FS.createDevice("/dev", "stderr", null, Module["stderr"]);
            } else {
              FS.symlink("/dev/tty1", "/dev/stderr");
            }
            FS.open("/dev/stdin", 0);
            FS.open("/dev/stdout", 1);
            FS.open("/dev/stderr", 1);
          },
          ensureErrnoError: () => {
            if (FS.ErrnoError) return;
            FS.ErrnoError = function ErrnoError(errno, node) {
              this.node = node;
              this.setErrno = function (errno) {
                this.errno = errno;
              };
              this.setErrno(errno);
              this.message = "FS error";
            };
            FS.ErrnoError.prototype = new Error();
            FS.ErrnoError.prototype.constructor = FS.ErrnoError;
            [44].forEach(code => {
              FS.genericErrors[code] = new FS.ErrnoError(code);
              FS.genericErrors[code].stack = "<generic error, no stack>";
            });
          },
          staticInit: () => {
            FS.ensureErrnoError();
            FS.nameTable = new Array(4096);
            FS.mount(MEMFS, {}, "/");
            FS.createDefaultDirectories();
            FS.createDefaultDevices();
            FS.createSpecialDirectories();
            FS.filesystems = {
              "MEMFS": MEMFS
            };
          },
          init: (input, output, error) => {
            FS.init.initialized = true;
            FS.ensureErrnoError();
            Module["stdin"] = input || Module["stdin"];
            Module["stdout"] = output || Module["stdout"];
            Module["stderr"] = error || Module["stderr"];
            FS.createStandardStreams();
          },
          quit: () => {
            FS.init.initialized = false;
            for (var i = 0; i < FS.streams.length; i++) {
              var stream = FS.streams[i];
              if (!stream) {
                continue;
              }
              FS.close(stream);
            }
          },
          getMode: (canRead, canWrite) => {
            var mode = 0;
            if (canRead) mode |= 292 | 73;
            if (canWrite) mode |= 146;
            return mode;
          },
          findObject: (path, dontResolveLastLink) => {
            var ret = FS.analyzePath(path, dontResolveLastLink);
            if (!ret.exists) {
              return null;
            }
            return ret.object;
          },
          analyzePath: (path, dontResolveLastLink) => {
            try {
              var lookup = FS.lookupPath(path, {
                follow: !dontResolveLastLink
              });
              path = lookup.path;
            } catch (e) {}
            var ret = {
              isRoot: false,
              exists: false,
              error: 0,
              name: null,
              path: null,
              object: null,
              parentExists: false,
              parentPath: null,
              parentObject: null
            };
            try {
              var lookup = FS.lookupPath(path, {
                parent: true
              });
              ret.parentExists = true;
              ret.parentPath = lookup.path;
              ret.parentObject = lookup.node;
              ret.name = PATH.basename(path);
              lookup = FS.lookupPath(path, {
                follow: !dontResolveLastLink
              });
              ret.exists = true;
              ret.path = lookup.path;
              ret.object = lookup.node;
              ret.name = lookup.node.name;
              ret.isRoot = lookup.path === "/";
            } catch (e) {
              ret.error = e.errno;
            }
            return ret;
          },
          createPath: (parent, path, canRead, canWrite) => {
            parent = typeof parent == "string" ? parent : FS.getPath(parent);
            var parts = path.split("/").reverse();
            while (parts.length) {
              var part = parts.pop();
              if (!part) continue;
              var current = PATH.join2(parent, part);
              try {
                FS.mkdir(current);
              } catch (e) {}
              parent = current;
            }
            return current;
          },
          createFile: (parent, name, properties, canRead, canWrite) => {
            var path = PATH.join2(typeof parent == "string" ? parent : FS.getPath(parent), name);
            var mode = FS.getMode(canRead, canWrite);
            return FS.create(path, mode);
          },
          createDataFile: (parent, name, data, canRead, canWrite, canOwn) => {
            var path = name;
            if (parent) {
              parent = typeof parent == "string" ? parent : FS.getPath(parent);
              path = name ? PATH.join2(parent, name) : parent;
            }
            var mode = FS.getMode(canRead, canWrite);
            var node = FS.create(path, mode);
            if (data) {
              if (typeof data == "string") {
                var arr = new Array(data.length);
                for (var i = 0, len = data.length; i < len; ++i) arr[i] = data.charCodeAt(i);
                data = arr;
              }
              FS.chmod(node, mode | 146);
              var stream = FS.open(node, 577);
              FS.write(stream, data, 0, data.length, 0, canOwn);
              FS.close(stream);
              FS.chmod(node, mode);
            }
            return node;
          },
          createDevice: (parent, name, input, output) => {
            var path = PATH.join2(typeof parent == "string" ? parent : FS.getPath(parent), name);
            var mode = FS.getMode(!!input, !!output);
            if (!FS.createDevice.major) FS.createDevice.major = 64;
            var dev = FS.makedev(FS.createDevice.major++, 0);
            FS.registerDevice(dev, {
              open: stream => {
                stream.seekable = false;
              },
              close: stream => {
                if (output && output.buffer && output.buffer.length) {
                  output(10);
                }
              },
              read: (stream, buffer, offset, length, pos) => {
                var bytesRead = 0;
                for (var i = 0; i < length; i++) {
                  var result;
                  try {
                    result = input();
                  } catch (e) {
                    throw new FS.ErrnoError(29);
                  }
                  if (result === undefined && bytesRead === 0) {
                    throw new FS.ErrnoError(6);
                  }
                  if (result === null || result === undefined) break;
                  bytesRead++;
                  buffer[offset + i] = result;
                }
                if (bytesRead) {
                  stream.node.timestamp = Date.now();
                }
                return bytesRead;
              },
              write: (stream, buffer, offset, length, pos) => {
                for (var i = 0; i < length; i++) {
                  try {
                    output(buffer[offset + i]);
                  } catch (e) {
                    throw new FS.ErrnoError(29);
                  }
                }
                if (length) {
                  stream.node.timestamp = Date.now();
                }
                return i;
              }
            });
            return FS.mkdev(path, mode, dev);
          },
          forceLoadFile: obj => {
            if (obj.isDevice || obj.isFolder || obj.link || obj.contents) return true;
            if (typeof XMLHttpRequest != "undefined") {
              throw new Error("Lazy loading should have been performed (contents set) in createLazyFile, but it was not. Lazy loading only works in web workers. Use --embed-file or --preload-file in emcc on the main thread.");
            } else if (read_) {
              try {
                obj.contents = intArrayFromString(read_(obj.url), true);
                obj.usedBytes = obj.contents.length;
              } catch (e) {
                throw new FS.ErrnoError(29);
              }
            } else {
              throw new Error("Cannot load without read() or XMLHttpRequest.");
            }
          },
          createLazyFile: (parent, name, url, canRead, canWrite) => {
            function LazyUint8Array() {
              this.lengthKnown = false;
              this.chunks = [];
            }
            LazyUint8Array.prototype.get = function LazyUint8Array_get(idx) {
              if (idx > this.length - 1 || idx < 0) {
                return undefined;
              }
              var chunkOffset = idx % this.chunkSize;
              var chunkNum = idx / this.chunkSize | 0;
              return this.getter(chunkNum)[chunkOffset];
            };
            LazyUint8Array.prototype.setDataGetter = function LazyUint8Array_setDataGetter(getter) {
              this.getter = getter;
            };
            LazyUint8Array.prototype.cacheLength = function LazyUint8Array_cacheLength() {
              var xhr = new XMLHttpRequest();
              xhr.open("HEAD", url, false);
              xhr.send(null);
              if (!(xhr.status >= 200 && xhr.status < 300 || xhr.status === 304)) throw new Error("Couldn't load " + url + ". Status: " + xhr.status);
              var datalength = Number(xhr.getResponseHeader("Content-length"));
              var header;
              var hasByteServing = (header = xhr.getResponseHeader("Accept-Ranges")) && header === "bytes";
              var usesGzip = (header = xhr.getResponseHeader("Content-Encoding")) && header === "gzip";
              var chunkSize = 1024 * 1024;
              if (!hasByteServing) chunkSize = datalength;
              var doXHR = (from, to) => {
                if (from > to) throw new Error("invalid range (" + from + ", " + to + ") or no bytes requested!");
                if (to > datalength - 1) throw new Error("only " + datalength + " bytes available! programmer error!");
                var xhr = new XMLHttpRequest();
                xhr.open("GET", url, false);
                if (datalength !== chunkSize) xhr.setRequestHeader("Range", "bytes=" + from + "-" + to);
                xhr.responseType = "arraybuffer";
                if (xhr.overrideMimeType) {
                  xhr.overrideMimeType("text/plain; charset=x-user-defined");
                }
                xhr.send(null);
                if (!(xhr.status >= 200 && xhr.status < 300 || xhr.status === 304)) throw new Error("Couldn't load " + url + ". Status: " + xhr.status);
                if (xhr.response !== undefined) {
                  return new Uint8Array(xhr.response || []);
                }
                return intArrayFromString(xhr.responseText || "", true);
              };
              var lazyArray = this;
              lazyArray.setDataGetter(chunkNum => {
                var start = chunkNum * chunkSize;
                var end = (chunkNum + 1) * chunkSize - 1;
                end = Math.min(end, datalength - 1);
                if (typeof lazyArray.chunks[chunkNum] == "undefined") {
                  lazyArray.chunks[chunkNum] = doXHR(start, end);
                }
                if (typeof lazyArray.chunks[chunkNum] == "undefined") throw new Error("doXHR failed!");
                return lazyArray.chunks[chunkNum];
              });
              if (usesGzip || !datalength) {
                chunkSize = datalength = 1;
                datalength = this.getter(0).length;
                chunkSize = datalength;
                out("LazyFiles on gzip forces download of the whole file when length is accessed");
              }
              this._length = datalength;
              this._chunkSize = chunkSize;
              this.lengthKnown = true;
            };
            if (typeof XMLHttpRequest != "undefined") {
              if (!ENVIRONMENT_IS_WORKER) throw "Cannot do synchronous binary XHRs outside webworkers in modern browsers. Use --embed-file or --preload-file in emcc";
              var lazyArray = new LazyUint8Array();
              Object.defineProperties(lazyArray, {
                length: {
                  get: function () {
                    if (!this.lengthKnown) {
                      this.cacheLength();
                    }
                    return this._length;
                  }
                },
                chunkSize: {
                  get: function () {
                    if (!this.lengthKnown) {
                      this.cacheLength();
                    }
                    return this._chunkSize;
                  }
                }
              });
              var properties = {
                isDevice: false,
                contents: lazyArray
              };
            } else {
              var properties = {
                isDevice: false,
                url: url
              };
            }
            var node = FS.createFile(parent, name, properties, canRead, canWrite);
            if (properties.contents) {
              node.contents = properties.contents;
            } else if (properties.url) {
              node.contents = null;
              node.url = properties.url;
            }
            Object.defineProperties(node, {
              usedBytes: {
                get: function () {
                  return this.contents.length;
                }
              }
            });
            var stream_ops = {};
            var keys = Object.keys(node.stream_ops);
            keys.forEach(key => {
              var fn = node.stream_ops[key];
              stream_ops[key] = function forceLoadLazyFile() {
                FS.forceLoadFile(node);
                return fn.apply(null, arguments);
              };
            });
            function writeChunks(stream, buffer, offset, length, position) {
              var contents = stream.node.contents;
              if (position >= contents.length) return 0;
              var size = Math.min(contents.length - position, length);
              if (contents.slice) {
                for (var i = 0; i < size; i++) {
                  buffer[offset + i] = contents[position + i];
                }
              } else {
                for (var i = 0; i < size; i++) {
                  buffer[offset + i] = contents.get(position + i);
                }
              }
              return size;
            }
            stream_ops.read = (stream, buffer, offset, length, position) => {
              FS.forceLoadFile(node);
              return writeChunks(stream, buffer, offset, length, position);
            };
            stream_ops.mmap = (stream, length, position, prot, flags) => {
              FS.forceLoadFile(node);
              var ptr = mmapAlloc();
              if (!ptr) {
                throw new FS.ErrnoError(48);
              }
              writeChunks(stream, HEAP8, ptr, length, position);
              return {
                ptr: ptr,
                allocated: true
              };
            };
            node.stream_ops = stream_ops;
            return node;
          },
          createPreloadedFile: (parent, name, url, canRead, canWrite, onload, onerror, dontCreateFile, canOwn, preFinish) => {
            var fullname = name ? PATH_FS.resolve(PATH.join2(parent, name)) : parent;
            function processData(byteArray) {
              function finish(byteArray) {
                if (preFinish) preFinish();
                if (!dontCreateFile) {
                  FS.createDataFile(parent, name, byteArray, canRead, canWrite, canOwn);
                }
                if (onload) onload();
                removeRunDependency();
              }
              if (Browser.handledByPreloadPlugin(byteArray, fullname, finish, () => {
                if (onerror) onerror();
                removeRunDependency();
              })) {
                return;
              }
              finish(byteArray);
            }
            addRunDependency();
            if (typeof url == "string") {
              asyncLoad(url, byteArray => processData(byteArray), onerror);
            } else {
              processData(url);
            }
          },
          indexedDB: () => {
            return window.indexedDB || window.mozIndexedDB || window.webkitIndexedDB || window.msIndexedDB;
          },
          DB_NAME: () => {
            return "EM_FS_" + window.location.pathname;
          },
          DB_VERSION: 20,
          DB_STORE_NAME: "FILE_DATA",
          saveFilesToDB: (paths, onload, onerror) => {
            onload = onload || (() => {});
            onerror = onerror || (() => {});
            var indexedDB = FS.indexedDB();
            try {
              var openRequest = indexedDB.open(FS.DB_NAME(), FS.DB_VERSION);
            } catch (e) {
              return onerror(e);
            }
            openRequest.onupgradeneeded = () => {
              out("creating db");
              var db = openRequest.result;
              db.createObjectStore(FS.DB_STORE_NAME);
            };
            openRequest.onsuccess = () => {
              var db = openRequest.result;
              var transaction = db.transaction([FS.DB_STORE_NAME], "readwrite");
              var files = transaction.objectStore(FS.DB_STORE_NAME);
              var ok = 0,
                fail = 0,
                total = paths.length;
              function finish() {
                if (fail == 0) onload();else onerror();
              }
              paths.forEach(path => {
                var putRequest = files.put(FS.analyzePath(path).object.contents, path);
                putRequest.onsuccess = () => {
                  ok++;
                  if (ok + fail == total) finish();
                };
                putRequest.onerror = () => {
                  fail++;
                  if (ok + fail == total) finish();
                };
              });
              transaction.onerror = onerror;
            };
            openRequest.onerror = onerror;
          },
          loadFilesFromDB: (paths, onload, onerror) => {
            onload = onload || (() => {});
            onerror = onerror || (() => {});
            var indexedDB = FS.indexedDB();
            try {
              var openRequest = indexedDB.open(FS.DB_NAME(), FS.DB_VERSION);
            } catch (e) {
              return onerror(e);
            }
            openRequest.onupgradeneeded = onerror;
            openRequest.onsuccess = () => {
              var db = openRequest.result;
              try {
                var transaction = db.transaction([FS.DB_STORE_NAME], "readonly");
              } catch (e) {
                onerror(e);
                return;
              }
              var files = transaction.objectStore(FS.DB_STORE_NAME);
              var ok = 0,
                fail = 0,
                total = paths.length;
              function finish() {
                if (fail == 0) onload();else onerror();
              }
              paths.forEach(path => {
                var getRequest = files.get(path);
                getRequest.onsuccess = () => {
                  if (FS.analyzePath(path).exists) {
                    FS.unlink(path);
                  }
                  FS.createDataFile(PATH.dirname(path), PATH.basename(path), getRequest.result, true, true, true);
                  ok++;
                  if (ok + fail == total) finish();
                };
                getRequest.onerror = () => {
                  fail++;
                  if (ok + fail == total) finish();
                };
              });
              transaction.onerror = onerror;
            };
            openRequest.onerror = onerror;
          }
        };
        var SYSCALLS = {
          DEFAULT_POLLMASK: 5,
          calculateAt: function (dirfd, path, allowEmpty) {
            if (PATH.isAbs(path)) {
              return path;
            }
            var dir;
            if (dirfd === -100) {
              dir = FS.cwd();
            } else {
              var dirstream = SYSCALLS.getStreamFromFD(dirfd);
              dir = dirstream.path;
            }
            if (path.length == 0) {
              if (!allowEmpty) {
                throw new FS.ErrnoError(44);
              }
              return dir;
            }
            return PATH.join2(dir, path);
          },
          doStat: function (func, path, buf) {
            try {
              var stat = func(path);
            } catch (e) {
              if (e && e.node && PATH.normalize(path) !== PATH.normalize(FS.getPath(e.node))) {
                return -54;
              }
              throw e;
            }
            HEAP32[buf >> 2] = stat.dev;
            HEAP32[buf + 8 >> 2] = stat.ino;
            HEAP32[buf + 12 >> 2] = stat.mode;
            HEAPU32[buf + 16 >> 2] = stat.nlink;
            HEAP32[buf + 20 >> 2] = stat.uid;
            HEAP32[buf + 24 >> 2] = stat.gid;
            HEAP32[buf + 28 >> 2] = stat.rdev;
            tempI64 = [stat.size >>> 0, (tempDouble = stat.size, +Math.abs(tempDouble) >= 1 ? tempDouble > 0 ? (Math.min(+Math.floor(tempDouble / 4294967296), 4294967295) | 0) >>> 0 : ~~+Math.ceil((tempDouble - +(~~tempDouble >>> 0)) / 4294967296) >>> 0 : 0)], HEAP32[buf + 40 >> 2] = tempI64[0], HEAP32[buf + 44 >> 2] = tempI64[1];
            HEAP32[buf + 48 >> 2] = 4096;
            HEAP32[buf + 52 >> 2] = stat.blocks;
            tempI64 = [Math.floor(stat.atime.getTime() / 1e3) >>> 0, (tempDouble = Math.floor(stat.atime.getTime() / 1e3), +Math.abs(tempDouble) >= 1 ? tempDouble > 0 ? (Math.min(+Math.floor(tempDouble / 4294967296), 4294967295) | 0) >>> 0 : ~~+Math.ceil((tempDouble - +(~~tempDouble >>> 0)) / 4294967296) >>> 0 : 0)], HEAP32[buf + 56 >> 2] = tempI64[0], HEAP32[buf + 60 >> 2] = tempI64[1];
            HEAPU32[buf + 64 >> 2] = 0;
            tempI64 = [Math.floor(stat.mtime.getTime() / 1e3) >>> 0, (tempDouble = Math.floor(stat.mtime.getTime() / 1e3), +Math.abs(tempDouble) >= 1 ? tempDouble > 0 ? (Math.min(+Math.floor(tempDouble / 4294967296), 4294967295) | 0) >>> 0 : ~~+Math.ceil((tempDouble - +(~~tempDouble >>> 0)) / 4294967296) >>> 0 : 0)], HEAP32[buf + 72 >> 2] = tempI64[0], HEAP32[buf + 76 >> 2] = tempI64[1];
            HEAPU32[buf + 80 >> 2] = 0;
            tempI64 = [Math.floor(stat.ctime.getTime() / 1e3) >>> 0, (tempDouble = Math.floor(stat.ctime.getTime() / 1e3), +Math.abs(tempDouble) >= 1 ? tempDouble > 0 ? (Math.min(+Math.floor(tempDouble / 4294967296), 4294967295) | 0) >>> 0 : ~~+Math.ceil((tempDouble - +(~~tempDouble >>> 0)) / 4294967296) >>> 0 : 0)], HEAP32[buf + 88 >> 2] = tempI64[0], HEAP32[buf + 92 >> 2] = tempI64[1];
            HEAPU32[buf + 96 >> 2] = 0;
            tempI64 = [stat.ino >>> 0, (tempDouble = stat.ino, +Math.abs(tempDouble) >= 1 ? tempDouble > 0 ? (Math.min(+Math.floor(tempDouble / 4294967296), 4294967295) | 0) >>> 0 : ~~+Math.ceil((tempDouble - +(~~tempDouble >>> 0)) / 4294967296) >>> 0 : 0)], HEAP32[buf + 104 >> 2] = tempI64[0], HEAP32[buf + 108 >> 2] = tempI64[1];
            return 0;
          },
          doMsync: function (addr, stream, len, flags, offset) {
            if (!FS.isFile(stream.node.mode)) {
              throw new FS.ErrnoError(43);
            }
            if (flags & 2) {
              return 0;
            }
            var buffer = HEAPU8.slice(addr, addr + len);
            FS.msync(stream, buffer, offset, len, flags);
          },
          varargs: undefined,
          get: function () {
            SYSCALLS.varargs += 4;
            var ret = HEAP32[SYSCALLS.varargs - 4 >> 2];
            return ret;
          },
          getStr: function (ptr) {
            var ret = UTF8ToString(ptr);
            return ret;
          },
          getStreamFromFD: function (fd) {
            var stream = FS.getStream(fd);
            if (!stream) throw new FS.ErrnoError(8);
            return stream;
          }
        };
        function _environ_get(__environ, environ_buf) {
          var bufSize = 0;
          getEnvStrings().forEach(function (string, i) {
            var ptr = environ_buf + bufSize;
            HEAPU32[__environ + i * 4 >> 2] = ptr;
            writeAsciiToMemory(string, ptr);
            bufSize += string.length + 1;
          });
          return 0;
        }
        function _environ_sizes_get(penviron_count, penviron_buf_size) {
          var strings = getEnvStrings();
          HEAPU32[penviron_count >> 2] = strings.length;
          var bufSize = 0;
          strings.forEach(function (string) {
            bufSize += string.length + 1;
          });
          HEAPU32[penviron_buf_size >> 2] = bufSize;
          return 0;
        }
        function _proc_exit(code) {
          if (!keepRuntimeAlive()) {
            if (Module["onExit"]) Module["onExit"](code);
            ABORT = true;
          }
          quit_(code, new ExitStatus(code));
        }
        function exitJS(status, implicit) {
          _proc_exit(status);
        }
        var _exit = exitJS;
        function _fd_close(fd) {
          try {
            var stream = SYSCALLS.getStreamFromFD(fd);
            FS.close(stream);
            return 0;
          } catch (e) {
            if (typeof FS == "undefined" || !(e instanceof FS.ErrnoError)) throw e;
            return e.errno;
          }
        }
        function doReadv(stream, iov, iovcnt, offset) {
          var ret = 0;
          for (var i = 0; i < iovcnt; i++) {
            var ptr = HEAPU32[iov >> 2];
            var len = HEAPU32[iov + 4 >> 2];
            iov += 8;
            var curr = FS.read(stream, HEAP8, ptr, len, offset);
            if (curr < 0) return -1;
            ret += curr;
            if (curr < len) break;
          }
          return ret;
        }
        function _fd_read(fd, iov, iovcnt, pnum) {
          try {
            var stream = SYSCALLS.getStreamFromFD(fd);
            var num = doReadv(stream, iov, iovcnt);
            HEAPU32[pnum >> 2] = num;
            return 0;
          } catch (e) {
            if (typeof FS == "undefined" || !(e instanceof FS.ErrnoError)) throw e;
            return e.errno;
          }
        }
        function convertI32PairToI53Checked(lo, hi) {
          return hi + 2097152 >>> 0 < 4194305 - !!lo ? (lo >>> 0) + hi * 4294967296 : NaN;
        }
        function _fd_seek(fd, offset_low, offset_high, whence, newOffset) {
          try {
            var offset = convertI32PairToI53Checked(offset_low, offset_high);
            if (isNaN(offset)) return 61;
            var stream = SYSCALLS.getStreamFromFD(fd);
            FS.llseek(stream, offset, whence);
            tempI64 = [stream.position >>> 0, (tempDouble = stream.position, +Math.abs(tempDouble) >= 1 ? tempDouble > 0 ? (Math.min(+Math.floor(tempDouble / 4294967296), 4294967295) | 0) >>> 0 : ~~+Math.ceil((tempDouble - +(~~tempDouble >>> 0)) / 4294967296) >>> 0 : 0)], HEAP32[newOffset >> 2] = tempI64[0], HEAP32[newOffset + 4 >> 2] = tempI64[1];
            if (stream.getdents && offset === 0 && whence === 0) stream.getdents = null;
            return 0;
          } catch (e) {
            if (typeof FS == "undefined" || !(e instanceof FS.ErrnoError)) throw e;
            return e.errno;
          }
        }
        function doWritev(stream, iov, iovcnt, offset) {
          var ret = 0;
          for (var i = 0; i < iovcnt; i++) {
            var ptr = HEAPU32[iov >> 2];
            var len = HEAPU32[iov + 4 >> 2];
            iov += 8;
            var curr = FS.write(stream, HEAP8, ptr, len, offset);
            if (curr < 0) return -1;
            ret += curr;
          }
          return ret;
        }
        function _fd_write(fd, iov, iovcnt, pnum) {
          try {
            var stream = SYSCALLS.getStreamFromFD(fd);
            var num = doWritev(stream, iov, iovcnt);
            HEAPU32[pnum >> 2] = num;
            return 0;
          } catch (e) {
            if (typeof FS == "undefined" || !(e instanceof FS.ErrnoError)) throw e;
            return e.errno;
          }
        }
        function _return_string(data, length) {
          Module._return_string_callback(data, length);
        }
        function __isLeapYear(year) {
          return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
        }
        function __arraySum(array, index) {
          var sum = 0;
          for (var i = 0; i <= index; sum += array[i++]) {}
          return sum;
        }
        var __MONTH_DAYS_LEAP = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        var __MONTH_DAYS_REGULAR = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        function __addDays(date, days) {
          var newDate = new Date(date.getTime());
          while (days > 0) {
            var leap = __isLeapYear(newDate.getFullYear());
            var currentMonth = newDate.getMonth();
            var daysInCurrentMonth = (leap ? __MONTH_DAYS_LEAP : __MONTH_DAYS_REGULAR)[currentMonth];
            if (days > daysInCurrentMonth - newDate.getDate()) {
              days -= daysInCurrentMonth - newDate.getDate() + 1;
              newDate.setDate(1);
              if (currentMonth < 11) {
                newDate.setMonth(currentMonth + 1);
              } else {
                newDate.setMonth(0);
                newDate.setFullYear(newDate.getFullYear() + 1);
              }
            } else {
              newDate.setDate(newDate.getDate() + days);
              return newDate;
            }
          }
          return newDate;
        }
        function writeArrayToMemory(array, buffer) {
          HEAP8.set(array, buffer);
        }
        function _strftime(s, maxsize, format, tm) {
          var tm_zone = HEAP32[tm + 40 >> 2];
          var date = {
            tm_sec: HEAP32[tm >> 2],
            tm_min: HEAP32[tm + 4 >> 2],
            tm_hour: HEAP32[tm + 8 >> 2],
            tm_mday: HEAP32[tm + 12 >> 2],
            tm_mon: HEAP32[tm + 16 >> 2],
            tm_year: HEAP32[tm + 20 >> 2],
            tm_wday: HEAP32[tm + 24 >> 2],
            tm_yday: HEAP32[tm + 28 >> 2],
            tm_isdst: HEAP32[tm + 32 >> 2],
            tm_gmtoff: HEAP32[tm + 36 >> 2],
            tm_zone: tm_zone ? UTF8ToString(tm_zone) : ""
          };
          var pattern = UTF8ToString(format);
          var EXPANSION_RULES_1 = {
            "%c": "%a %b %d %H:%M:%S %Y",
            "%D": "%m/%d/%y",
            "%F": "%Y-%m-%d",
            "%h": "%b",
            "%r": "%I:%M:%S %p",
            "%R": "%H:%M",
            "%T": "%H:%M:%S",
            "%x": "%m/%d/%y",
            "%X": "%H:%M:%S",
            "%Ec": "%c",
            "%EC": "%C",
            "%Ex": "%m/%d/%y",
            "%EX": "%H:%M:%S",
            "%Ey": "%y",
            "%EY": "%Y",
            "%Od": "%d",
            "%Oe": "%e",
            "%OH": "%H",
            "%OI": "%I",
            "%Om": "%m",
            "%OM": "%M",
            "%OS": "%S",
            "%Ou": "%u",
            "%OU": "%U",
            "%OV": "%V",
            "%Ow": "%w",
            "%OW": "%W",
            "%Oy": "%y"
          };
          for (var rule in EXPANSION_RULES_1) {
            pattern = pattern.replace(new RegExp(rule, "g"), EXPANSION_RULES_1[rule]);
          }
          var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
          var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
          function leadingSomething(value, digits, character) {
            var str = typeof value == "number" ? value.toString() : value || "";
            while (str.length < digits) {
              str = character[0] + str;
            }
            return str;
          }
          function leadingNulls(value, digits) {
            return leadingSomething(value, digits, "0");
          }
          function compareByDay(date1, date2) {
            function sgn(value) {
              return value < 0 ? -1 : value > 0 ? 1 : 0;
            }
            var compare;
            if ((compare = sgn(date1.getFullYear() - date2.getFullYear())) === 0) {
              if ((compare = sgn(date1.getMonth() - date2.getMonth())) === 0) {
                compare = sgn(date1.getDate() - date2.getDate());
              }
            }
            return compare;
          }
          function getFirstWeekStartDate(janFourth) {
            switch (janFourth.getDay()) {
              case 0:
                return new Date(janFourth.getFullYear() - 1, 11, 29);
              case 1:
                return janFourth;
              case 2:
                return new Date(janFourth.getFullYear(), 0, 3);
              case 3:
                return new Date(janFourth.getFullYear(), 0, 2);
              case 4:
                return new Date(janFourth.getFullYear(), 0, 1);
              case 5:
                return new Date(janFourth.getFullYear() - 1, 11, 31);
              case 6:
                return new Date(janFourth.getFullYear() - 1, 11, 30);
            }
          }
          function getWeekBasedYear(date) {
            var thisDate = __addDays(new Date(date.tm_year + 1900, 0, 1), date.tm_yday);
            var janFourthThisYear = new Date(thisDate.getFullYear(), 0, 4);
            var janFourthNextYear = new Date(thisDate.getFullYear() + 1, 0, 4);
            var firstWeekStartThisYear = getFirstWeekStartDate(janFourthThisYear);
            var firstWeekStartNextYear = getFirstWeekStartDate(janFourthNextYear);
            if (compareByDay(firstWeekStartThisYear, thisDate) <= 0) {
              if (compareByDay(firstWeekStartNextYear, thisDate) <= 0) {
                return thisDate.getFullYear() + 1;
              }
              return thisDate.getFullYear();
            }
            return thisDate.getFullYear() - 1;
          }
          var EXPANSION_RULES_2 = {
            "%a": function (date) {
              return WEEKDAYS[date.tm_wday].substring(0, 3);
            },
            "%A": function (date) {
              return WEEKDAYS[date.tm_wday];
            },
            "%b": function (date) {
              return MONTHS[date.tm_mon].substring(0, 3);
            },
            "%B": function (date) {
              return MONTHS[date.tm_mon];
            },
            "%C": function (date) {
              var year = date.tm_year + 1900;
              return leadingNulls(year / 100 | 0, 2);
            },
            "%d": function (date) {
              return leadingNulls(date.tm_mday, 2);
            },
            "%e": function (date) {
              return leadingSomething(date.tm_mday, 2, " ");
            },
            "%g": function (date) {
              return getWeekBasedYear(date).toString().substring(2);
            },
            "%G": function (date) {
              return getWeekBasedYear(date);
            },
            "%H": function (date) {
              return leadingNulls(date.tm_hour, 2);
            },
            "%I": function (date) {
              var twelveHour = date.tm_hour;
              if (twelveHour == 0) twelveHour = 12;else if (twelveHour > 12) twelveHour -= 12;
              return leadingNulls(twelveHour, 2);
            },
            "%j": function (date) {
              return leadingNulls(date.tm_mday + __arraySum(__isLeapYear(date.tm_year + 1900) ? __MONTH_DAYS_LEAP : __MONTH_DAYS_REGULAR, date.tm_mon - 1), 3);
            },
            "%m": function (date) {
              return leadingNulls(date.tm_mon + 1, 2);
            },
            "%M": function (date) {
              return leadingNulls(date.tm_min, 2);
            },
            "%n": function () {
              return "\n";
            },
            "%p": function (date) {
              if (date.tm_hour >= 0 && date.tm_hour < 12) {
                return "AM";
              }
              return "PM";
            },
            "%S": function (date) {
              return leadingNulls(date.tm_sec, 2);
            },
            "%t": function () {
              return "\t";
            },
            "%u": function (date) {
              return date.tm_wday || 7;
            },
            "%U": function (date) {
              var days = date.tm_yday + 7 - date.tm_wday;
              return leadingNulls(Math.floor(days / 7), 2);
            },
            "%V": function (date) {
              var val = Math.floor((date.tm_yday + 7 - (date.tm_wday + 6) % 7) / 7);
              if ((date.tm_wday + 371 - date.tm_yday - 2) % 7 <= 2) {
                val++;
              }
              if (!val) {
                val = 52;
                var dec31 = (date.tm_wday + 7 - date.tm_yday - 1) % 7;
                if (dec31 == 4 || dec31 == 5 && __isLeapYear(date.tm_year % 400 - 1)) {
                  val++;
                }
              } else if (val == 53) {
                var jan1 = (date.tm_wday + 371 - date.tm_yday) % 7;
                if (jan1 != 4 && (jan1 != 3 || !__isLeapYear(date.tm_year))) val = 1;
              }
              return leadingNulls(val, 2);
            },
            "%w": function (date) {
              return date.tm_wday;
            },
            "%W": function (date) {
              var days = date.tm_yday + 7 - (date.tm_wday + 6) % 7;
              return leadingNulls(Math.floor(days / 7), 2);
            },
            "%y": function (date) {
              return (date.tm_year + 1900).toString().substring(2);
            },
            "%Y": function (date) {
              return date.tm_year + 1900;
            },
            "%z": function (date) {
              var off = date.tm_gmtoff;
              var ahead = off >= 0;
              off = Math.abs(off) / 60;
              off = off / 60 * 100 + off % 60;
              return (ahead ? "+" : "-") + String("0000" + off).slice(-4);
            },
            "%Z": function (date) {
              return date.tm_zone;
            },
            "%%": function () {
              return "%";
            }
          };
          pattern = pattern.replace(/%%/g, "\0\0");
          for (var rule in EXPANSION_RULES_2) {
            if (pattern.includes(rule)) {
              pattern = pattern.replace(new RegExp(rule, "g"), EXPANSION_RULES_2[rule](date));
            }
          }
          pattern = pattern.replace(/\0\0/g, "%");
          var bytes = intArrayFromString(pattern, false);
          if (bytes.length > maxsize) {
            return 0;
          }
          writeArrayToMemory(bytes, s);
          return bytes.length - 1;
        }
        function _strftime_l(s, maxsize, format, tm, loc) {
          return _strftime(s, maxsize, format, tm);
        }
        var FSNode = function (parent, name, mode, rdev) {
          if (!parent) {
            parent = this;
          }
          this.parent = parent;
          this.mount = parent.mount;
          this.mounted = null;
          this.id = FS.nextInode++;
          this.name = name;
          this.mode = mode;
          this.node_ops = {};
          this.stream_ops = {};
          this.rdev = rdev;
        };
        var readMode = 292 | 73;
        var writeMode = 146;
        Object.defineProperties(FSNode.prototype, {
          read: {
            get: function () {
              return (this.mode & readMode) === readMode;
            },
            set: function (val) {
              val ? this.mode |= readMode : this.mode &= ~readMode;
            }
          },
          write: {
            get: function () {
              return (this.mode & writeMode) === writeMode;
            },
            set: function (val) {
              val ? this.mode |= writeMode : this.mode &= ~writeMode;
            }
          },
          isFolder: {
            get: function () {
              return FS.isDir(this.mode);
            }
          },
          isDevice: {
            get: function () {
              return FS.isChrdev(this.mode);
            }
          }
        });
        FS.FSNode = FSNode;
        FS.staticInit();
        var asmLibraryArg = {
          "a": ___assert_fail,
          "f": ___cxa_allocate_exception,
          "e": ___cxa_throw,
          "b": _abort,
          "i": _emscripten_resize_heap,
          "l": _environ_get,
          "m": _environ_sizes_get,
          "d": _exit,
          "g": _fd_close,
          "h": _fd_read,
          "k": _fd_seek,
          "j": _fd_write,
          "n": _return_string,
          "c": _strftime_l
        };
        createWasm();
        Module["___wasm_call_ctors"] = function () {
          return (Module["___wasm_call_ctors"] = Module["asm"]["p"]).apply(null, arguments);
        };
        Module["_test"] = function () {
          return (Module["_test"] = Module["asm"]["q"]).apply(null, arguments);
        };
        Module["_spirv_to_wgsl"] = function () {
          return (Module["_spirv_to_wgsl"] = Module["asm"]["r"]).apply(null, arguments);
        };
        var _malloc = Module["_malloc"] = function () {
          return (_malloc = Module["_malloc"] = Module["asm"]["t"]).apply(null, arguments);
        };
        Module["_free"] = function () {
          return (Module["_free"] = Module["asm"]["u"]).apply(null, arguments);
        };
        var ___cxa_is_pointer_type = Module["___cxa_is_pointer_type"] = function () {
          return (___cxa_is_pointer_type = Module["___cxa_is_pointer_type"] = Module["asm"]["v"]).apply(null, arguments);
        };
        var calledRun;
        dependenciesFulfilled = function runCaller() {
          if (!calledRun) run();
          if (!calledRun) dependenciesFulfilled = runCaller;
        };
        function run(args) {
          if (runDependencies > 0) {
            return;
          }
          preRun();
          if (runDependencies > 0) {
            return;
          }
          function doRun() {
            if (calledRun) return;
            calledRun = true;
            Module["calledRun"] = true;
            if (ABORT) return;
            initRuntime();
            if (Module["onRuntimeInitialized"]) Module["onRuntimeInitialized"]();
            postRun();
          }
          if (Module["setStatus"]) {
            Module["setStatus"]("Running...");
            setTimeout(function () {
              setTimeout(function () {
                Module["setStatus"]("");
              }, 1);
              doRun();
            }, 1);
          } else {
            doRun();
          }
        }
        if (Module["preInit"]) {
          if (typeof Module["preInit"] == "function") Module["preInit"] = [Module["preInit"]];
          while (Module["preInit"].length > 0) {
            Module["preInit"].pop()();
          }
        }
        run();
        return Module;
      };
      const initialize = wasmPath => {
        wasmPath = wasmPath || 'twgsl.wasm';
        return new Promise(resolve => {
          Module({
            locateFile() {
              return wasmPath;
            },
            onRuntimeInitialized() {
              var twgsl = this;
              var wgsl = "";
              var textDecoder = new TextDecoder();
              var convertSpirV2WGSL = code => {
                if (!twgsl._return_string_callback) {
                  twgsl._return_string_callback = (data, length) => {
                    const bytes = new Uint8ClampedArray(twgsl.HEAPU8.subarray(data, data + length));
                    wgsl = textDecoder.decode(bytes);
                  };
                }
                let addr = twgsl._malloc(code.byteLength);
                twgsl.HEAPU32.set(code, addr / 4);
                twgsl._spirv_to_wgsl(addr, code.byteLength);
                twgsl._free(addr);
                return wgsl;
              };
              resolve({
                convertSpirV2WGSL: convertSpirV2WGSL
              });
            }
          });
        });
      };
      let instance;
      var twgslLoader = (wasmPath => {
        if (!instance) {
          instance = initialize(wasmPath);
        }
        return instance;
      });

      class WebGPUDeviceManager {
        static get instance() {
          return WebGPUDeviceManager._instance;
        }
        static setInstance(instance) {
          WebGPUDeviceManager._instance = instance;
        }
      }
      WebGPUDeviceManager._instance = null;
      function hashCombine(hash, currHash) {
        return currHash ^= (hash >>> 0) + 0x9e3779b9 + (currHash << 6) + (currHash >> 2);
      }
      function hashCombineNum(val, currHash) {
        const hash = 5381;
        return hashCombine(hash * 33 ^ val, currHash);
      }
      function hashCombineStr(str, currHash) {
        let hash = 5381;
        const strLength = str.length;
        for (let i = 0; i < strLength; i++) {
          hash = hash * 33 ^ str.charCodeAt(i);
        }
        return hashCombine(hash, currHash);
      }
      class DefaultResources {
        constructor() {
          this.buffersDescLayout = new Map();
          this.texturesDescLayout = new Map();
          this.samplersDescLayout = new Map();
          this.buffer = void 0;
          this.texture = void 0;
          this.sampler = void 0;
          this.setLayout = void 0;
          this.descSet = void 0;
        }
      }
      function isBound(binds, compares) {
        return binds.length === compares.length && binds.every(bind => compares.includes(bind));
      }
      let DescUpdateFrequency;
      (function (DescUpdateFrequency) {
        DescUpdateFrequency[DescUpdateFrequency["LOW"] = 0] = "LOW";
        DescUpdateFrequency[DescUpdateFrequency["NORMAL"] = 1] = "NORMAL";
      })(DescUpdateFrequency || (DescUpdateFrequency = {}));

      const WebGPUAdressMode = ['repeat', 'mirror-repeat', 'clamp-to-edge', 'clamp-to-edge'];
      const WebGPUCompareFunc = ['never', 'less', 'equal', 'less-equal', 'greater', 'not-equal', 'greater-equal', 'always'];
      function GFXStageToWebGPUStage(stage) {
        let flag = 0x0;
        if (stage & ShaderStageFlagBit.VERTEX) {
          flag |= GPUShaderStage.VERTEX;
        }
        if (stage & ShaderStageFlagBit.FRAGMENT) {
          flag |= GPUShaderStage.FRAGMENT;
        }
        if (stage & ShaderStageFlagBit.COMPUTE) {
          flag |= GPUShaderStage.COMPUTE;
        }
        if (stage === ShaderStageFlagBit.ALL) {
          flag |= GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE;
        }
        if (flag === 0x0) {
          throw new Error('shader stage not supported by webGPU!');
        }
        return flag;
      }
      function GFXSamplerToGPUSamplerDescType(info) {
        if (info.magFilter !== Filter.LINEAR && info.minFilter !== Filter.LINEAR) {
          return 'non-filtering';
        } else {
          return 'filtering';
        }
      }
      function GFXDescTypeToGPUBufferDescType(descType) {
        switch (descType) {
          case DescriptorType.UNIFORM_BUFFER:
          case DescriptorType.DYNAMIC_UNIFORM_BUFFER:
            return 'uniform';
          case DescriptorType.STORAGE_BUFFER:
          case DescriptorType.DYNAMIC_STORAGE_BUFFER:
          default:
            return 'storage';
        }
      }
      function GFXFormatToWGPUVertexFormat(format) {
        switch (format) {
          case Format.R32F:
            return 'float32';
          case Format.R32UI:
            return 'uint32';
          case Format.R32I:
            return 'sint32';
          case Format.RG8:
            return 'unorm8x2';
          case Format.RG8SN:
            return 'snorm8x2';
          case Format.RG8UI:
            return 'uint8x2';
          case Format.RG8I:
            return 'sint8x2';
          case Format.RG16F:
            return 'float16x2';
          case Format.RG16UI:
            return 'uint16x2';
          case Format.RG16I:
            return 'sint16x2';
          case Format.RG32F:
            return 'float32x2';
          case Format.RG32UI:
            return 'uint32x2';
          case Format.RG32I:
            return 'sint32x2';
          case Format.RGB32F:
            return 'float32x3';
          case Format.RGB32UI:
            return 'uint32x3';
          case Format.RGB32I:
            return 'sint32x3';
          case Format.BGRA8:
            return 'unorm8x4';
          case Format.RGBA8:
            return 'unorm8x4';
          case Format.SRGB8_A8:
            return 'uint8x4';
          case Format.RGBA8SN:
            return 'snorm8x4';
          case Format.RGBA8UI:
            return 'uint8x4';
          case Format.RGBA8I:
            return 'sint8x4';
          case Format.RGBA16F:
            return 'float16x4';
          case Format.RGBA16UI:
            return 'uint16x4';
          case Format.RGBA16I:
            return 'sint16x4';
          case Format.RGBA32F:
            return 'float32x4';
          case Format.RGBA32UI:
            return 'uint32x4';
          case Format.RGBA32I:
            return 'sint32x4';
          default:
            {
              warn('Unsupported Format, return sint8x4 in default.');
              return 'sint8x4';
            }
        }
      }
      function GFXFormatToWGPUTextureFormat(format) {
        switch (format) {
          case Format.R8:
            return 'r8unorm';
          case Format.R8SN:
            return 'r8snorm';
          case Format.R8UI:
            return 'r8uint';
          case Format.R8I:
            return 'r8sint';
          case Format.RG8:
            return 'rg8unorm';
          case Format.RG8SN:
            return 'rg8snorm';
          case Format.RG8UI:
            return 'rg8uint';
          case Format.RG8I:
            return 'rg8sint';
          case Format.BGRA8:
            return 'bgra8unorm';
          case Format.RGBA8:
            return 'rgba8unorm';
          case Format.SRGB8_A8:
            return 'rgba8unorm-srgb';
          case Format.RGBA8SN:
            return 'rgba8snorm';
          case Format.RGBA8UI:
            return 'rgba8uint';
          case Format.RGBA8I:
            return 'rgba8sint';
          case Format.R16I:
            return 'r16sint';
          case Format.R16UI:
            return 'r16uint';
          case Format.R16F:
            return 'r16sint';
          case Format.RG16I:
            return 'rg16sint';
          case Format.RG16UI:
            return 'rg16uint';
          case Format.RG16F:
            return 'rg16float';
          case Format.RGBA16I:
            return 'rgba16sint';
          case Format.RGBA16UI:
            return 'rgba16uint';
          case Format.RGBA16F:
            return 'rgba16float';
          case Format.R32I:
            return 'r32sint';
          case Format.R32UI:
            return 'r32uint';
          case Format.R32F:
            return 'r32float';
          case Format.RG32I:
            return 'rg32sint';
          case Format.RG32UI:
            return 'rg32uint';
          case Format.RG32F:
            return 'rg32float';
          case Format.RGBA32I:
            return 'rgba32sint';
          case Format.RGBA32UI:
            return 'rgba32uint';
          case Format.RGBA32F:
            return 'rgba32float';
          case Format.RGB10A2:
            return 'rgb10a2unorm';
          case Format.DEPTH:
            return 'depth24plus';
          case Format.DEPTH_STENCIL:
            return 'depth24plus-stencil8';
          case Format.BC1_ALPHA:
            return 'bc1-rgba-unorm';
          case Format.BC1_SRGB_ALPHA:
            return 'bc1-rgba-unorm-srgb';
          case Format.BC2:
            return 'bc2-rgba-unorm';
          case Format.BC2_SRGB:
            return 'bc2-rgba-unorm-srgb';
          case Format.BC3:
            return 'bc3-rgba-unorm';
          case Format.BC3_SRGB:
            return 'bc3-rgba-unorm-srgb';
          case Format.BC4_SNORM:
            return 'bc4-r-snorm';
          case Format.BC6H_SF16:
            return 'bc6h-rgb-float';
          case Format.BC6H_UF16:
            return 'bc6h-rgb-ufloat';
          case Format.BC7:
            return 'bc7-rgba-unorm';
          case Format.BC7_SRGB:
            return 'bc7-rgba-unorm-srgb';
          default:
            {
              warn('Unsupported Format, return rgba8unorm indefault.');
              return 'rgba8unorm';
            }
        }
      }
      function GFXFormatToWGPUFormat(format) {
        return GFXFormatToWGPUTextureFormat(format);
      }
      function wGPUTextureFormatToGFXFormat(format) {
        switch (format) {
          case 'r8unorm':
            return Format.R8;
          case 'r8snorm':
            return Format.R8SN;
          case 'r8uint':
            return Format.R8UI;
          case 'r8sint':
            return Format.R8I;
          case 'rg8unorm':
            return Format.RG8;
          case 'rg8snorm':
            return Format.RG8SN;
          case 'rg8uint':
            return Format.RG8UI;
          case 'rg8sint':
            return Format.RG8I;
          case 'bgra8unorm':
            return Format.BGRA8;
          case 'rgba8unorm':
            return Format.RGBA8;
          case 'rgba8unorm-srgb':
            return Format.SRGB8_A8;
          case 'rgba8snorm':
            return Format.RGBA8SN;
          case 'rgba8uint':
            return Format.RGBA8UI;
          case 'rgba8sint':
            return Format.RGBA8I;
          case 'r16sint':
            return Format.R16I;
          case 'r16uint':
            return Format.R16UI;
          case 'r16float':
            return Format.R16F;
          case 'rg16sint':
            return Format.RG16I;
          case 'rg16uint':
            return Format.RG16UI;
          case 'rg16float':
            return Format.RG16F;
          case 'rgba16sint':
            return Format.RGBA16I;
          case 'rgba16uint':
            return Format.RGBA16UI;
          case 'rgba16float':
            return Format.RGBA16F;
          case 'r32sint':
            return Format.R32I;
          case 'r32uint':
            return Format.R32UI;
          case 'r32float':
            return Format.R32F;
          case 'rg32sint':
            return Format.RG32I;
          case 'rg32uint':
            return Format.RG32UI;
          case 'rg32float':
            return Format.RG32F;
          case 'rgba32sint':
            return Format.RGBA32I;
          case 'rgba32uint':
            return Format.RGBA32UI;
          case 'rgba32float':
            return Format.RGBA32F;
          case 'rgb10a2unorm':
            return Format.RGB10A2;
          case 'depth24plus':
            return Format.DEPTH;
          case 'depth24plus-stencil8':
            return Format.DEPTH_STENCIL;
          case 'bc1-rgba-unorm':
            return Format.BC1_ALPHA;
          case 'bc1-rgba-unorm-srgb':
            return Format.BC1_SRGB_ALPHA;
          case 'bc2-rgba-unorm':
            return Format.BC2;
          case 'bc2-rgba-unorm-srgb':
            return Format.BC2_SRGB;
          case 'bc3-rgba-unorm':
            return Format.BC3;
          case 'bc3-rgba-unorm-srgb':
            return Format.BC3_SRGB;
          case 'bc4-r-snorm':
            return Format.BC4_SNORM;
          case 'bc6h-rgb-float':
            return Format.BC6H_SF16;
          case 'bc6h-rgb-ufloat':
            return Format.BC6H_UF16;
          case 'bc7-rgba-unorm':
            return Format.BC7;
          case 'bc7-rgba-unorm-srgb':
            return Format.BC7_SRGB;
          default:
            return Format.RGBA8;
        }
      }
      function WGPUFormatToGFXFormat(format) {
        return wGPUTextureFormatToGFXFormat(format);
      }
      function GFXTextureToWebGPUTexture(textureType) {
        switch (textureType) {
          case TextureType.TEX1D:
            return '1d';
          case TextureType.TEX2D:
            return '2d';
          case TextureType.TEX2D_ARRAY:
            return '2d-array';
          case TextureType.TEX3D:
            return '3d';
          case TextureType.CUBE:
            return 'cube';
          default:
            {
              error('Unsupported textureType, convert to WebGPUTexture failed.');
              return '2d';
            }
        }
      }
      function GFXTextureUsageToNative(usage) {
        let nativeUsage = 0;
        if (usage & TextureUsageBit.TRANSFER_SRC) {
          nativeUsage |= GPUTextureUsage.COPY_SRC;
        }
        if (usage & TextureUsageBit.TRANSFER_DST) {
          nativeUsage |= GPUTextureUsage.COPY_DST;
        }
        if (usage & TextureUsageBit.SAMPLED) {
          nativeUsage |= GPUTextureUsage.TEXTURE_BINDING;
        }
        if (usage & TextureUsageBit.STORAGE) {
          nativeUsage |= GPUTextureUsage.STORAGE_BINDING;
        }
        if (usage & TextureUsageBit.COLOR_ATTACHMENT || usage & TextureUsageBit.DEPTH_STENCIL_ATTACHMENT) {
          nativeUsage |= GPUTextureUsage.RENDER_ATTACHMENT;
        }
        if (!nativeUsage) {
          nativeUsage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT;
        }
        if (!(nativeUsage & GPUTextureUsage.COPY_DST)) {
          nativeUsage |= GPUTextureUsage.COPY_DST;
        }
        if (nativeUsage & (GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST) && !(nativeUsage & GPUTextureUsage.RENDER_ATTACHMENT)) {
          nativeUsage |= GPUTextureUsage.RENDER_ATTACHMENT;
        }
        return nativeUsage;
      }
      const WebGPUStencilOp = ['zero', 'keep', 'replace', 'increment-clamp', 'decrement-clamp', 'invert', 'increment-wrap', 'decrement-wrap'];
      const WebGPUCompereFunc = ['never', 'less', 'equal', 'less-equal', 'greater', 'not-equal', 'greater-equal', 'always'];
      const WebGPUBlendOps = ['add', 'subtract', 'reverse-subtract', 'min', 'max'];
      function WebGPUBlendMask(mask) {
        switch (mask) {
          case ColorMask.R:
            return GPUColorWrite.RED;
          case ColorMask.G:
            return GPUColorWrite.GREEN;
          case ColorMask.B:
            return GPUColorWrite.BLUE;
          case ColorMask.A:
            return GPUColorWrite.ALPHA;
          default:
            return GPUColorWrite.ALL;
        }
      }
      const WebGPUBlendFactors = ['zero', 'one', 'src-alpha', 'dst-alpha', 'one-minus-src-alpha', 'one-minus-dst-alpha', 'src', 'dst', 'one-minus-src', 'one-minus-dst', 'src-alpha-saturated', 'constant', 'one-minus-constant', 'src-alpha', 'one-minus-src-alpha'];
      let WebGPUCmd;
      (function (WebGPUCmd) {
        WebGPUCmd[WebGPUCmd["BEGIN_RENDER_PASS"] = 0] = "BEGIN_RENDER_PASS";
        WebGPUCmd[WebGPUCmd["END_RENDER_PASS"] = 1] = "END_RENDER_PASS";
        WebGPUCmd[WebGPUCmd["BIND_STATES"] = 2] = "BIND_STATES";
        WebGPUCmd[WebGPUCmd["DRAW"] = 3] = "DRAW";
        WebGPUCmd[WebGPUCmd["UPDATE_BUFFER"] = 4] = "UPDATE_BUFFER";
        WebGPUCmd[WebGPUCmd["COPY_BUFFER_TO_TEXTURE"] = 5] = "COPY_BUFFER_TO_TEXTURE";
        WebGPUCmd[WebGPUCmd["COUNT"] = 6] = "COUNT";
      })(WebGPUCmd || (WebGPUCmd = {}));
      class WebGPUCmdObject {
        constructor(type) {
          this.cmdType = void 0;
          this.refCount = 0;
          this.cmdType = type;
        }
      }
      class WebGPUCmdBeginRenderPass extends WebGPUCmdObject {
        constructor() {
          super(WebGPUCmd.BEGIN_RENDER_PASS);
          this.gpuRenderPass = null;
          this.gpuFramebuffer = null;
          this.renderArea = new Rect();
          this.clearColors = [];
          this.clearDepth = 1.0;
          this.clearStencil = 0;
        }
        clear() {
          this.gpuFramebuffer = null;
          this.clearColors.length = 0;
        }
      }
      class WebGPUCmdBindStates extends WebGPUCmdObject {
        constructor() {
          super(WebGPUCmd.BIND_STATES);
          this.gpuPipelineState = null;
          this.gpuInputAssembler = null;
          this.gpuDescriptorSets = [];
          this.dynamicOffsets = [];
          this.viewport = null;
          this.scissor = null;
          this.lineWidth = null;
          this.depthBias = null;
          this.blendConstants = [];
          this.depthBounds = null;
          this.stencilWriteMask = null;
          this.stencilCompareMask = null;
        }
        clear() {
          this.gpuPipelineState = null;
          this.gpuInputAssembler = null;
          this.gpuDescriptorSets.length = 0;
          this.dynamicOffsets.length = 0;
          this.viewport = null;
          this.scissor = null;
          this.lineWidth = null;
          this.depthBias = null;
          this.blendConstants.length = 0;
          this.depthBounds = null;
          this.stencilWriteMask = null;
          this.stencilCompareMask = null;
        }
      }
      class WebGPUCmdDraw extends WebGPUCmdObject {
        constructor() {
          super(WebGPUCmd.DRAW);
          this.drawInfo = new DrawInfo();
        }
        clear() {}
      }
      class WebGPUCmdUpdateBuffer extends WebGPUCmdObject {
        constructor() {
          super(WebGPUCmd.UPDATE_BUFFER);
          this.gpuBuffer = null;
          this.buffer = null;
          this.offset = 0;
          this.size = 0;
        }
        clear() {
          this.gpuBuffer = null;
          this.buffer = null;
        }
      }
      class WebGPUCmdCopyBufferToTexture extends WebGPUCmdObject {
        constructor() {
          super(WebGPUCmd.COPY_BUFFER_TO_TEXTURE);
          this.gpuTexture = null;
          this.buffers = [];
          this.regions = [];
        }
        clear() {
          this.gpuTexture = null;
          this.buffers.length = 0;
          this.regions.length = 0;
        }
      }
      class WebGPUCmdPackage {
        constructor() {
          this.cmds = new CachedArray(1);
          this.beginRenderPassCmds = new CachedArray(1);
          this.bindStatesCmds = new CachedArray(1);
          this.drawCmds = new CachedArray(1);
          this.updateBufferCmds = new CachedArray(1);
          this.copyBufferToTextureCmds = new CachedArray(1);
        }
        clearCmds(allocator) {
          if (this.beginRenderPassCmds.length) {
            allocator.beginRenderPassCmdPool.freeCmds(this.beginRenderPassCmds);
            this.beginRenderPassCmds.clear();
          }
          if (this.bindStatesCmds.length) {
            allocator.bindStatesCmdPool.freeCmds(this.bindStatesCmds);
            this.bindStatesCmds.clear();
          }
          if (this.drawCmds.length) {
            allocator.drawCmdPool.freeCmds(this.drawCmds);
            this.drawCmds.clear();
          }
          if (this.updateBufferCmds.length) {
            allocator.updateBufferCmdPool.freeCmds(this.updateBufferCmds);
            this.updateBufferCmds.clear();
          }
          if (this.copyBufferToTextureCmds.length) {
            allocator.copyBufferToTextureCmdPool.freeCmds(this.copyBufferToTextureCmds);
            this.copyBufferToTextureCmds.clear();
          }
          this.cmds.clear();
        }
      }
      function WebGPUCmdFuncCreateBuffer(device, gpuBuffer) {
        const nativeDevice = device.nativeDevice;
        const bufferDesc = {};
        bufferDesc.size = gpuBuffer.size;
        let bufferUsage = 0x0;
        if ((gpuBuffer.usage & BufferUsageBit.INDEX || gpuBuffer.usage & BufferUsageBit.VERTEX) && !(gpuBuffer.usage & BufferUsageBit.TRANSFER_DST)) {
          gpuBuffer.usage |= BufferUsageBit.TRANSFER_DST;
        }
        if (gpuBuffer.usage & BufferUsageBit.VERTEX) bufferUsage |= GPUBufferUsage.VERTEX;
        if (gpuBuffer.usage & BufferUsageBit.INDEX) bufferUsage |= GPUBufferUsage.INDEX;
        if (gpuBuffer.usage & BufferUsageBit.UNIFORM) bufferUsage |= GPUBufferUsage.UNIFORM;
        if (gpuBuffer.usage & BufferUsageBit.INDIRECT) bufferUsage |= GPUBufferUsage.INDIRECT;
        if (gpuBuffer.usage & BufferUsageBit.TRANSFER_SRC) bufferUsage |= GPUBufferUsage.COPY_SRC;
        if (gpuBuffer.usage & BufferUsageBit.TRANSFER_DST) bufferUsage |= GPUBufferUsage.COPY_DST;
        if (gpuBuffer.usage & BufferUsageBit.STORAGE) bufferUsage |= GPUBufferUsage.STORAGE;
        if (bufferUsage === 0x0) {
          warn('Unsupported GFXBufferType yet, create UNIFORM buffer in default.');
          bufferUsage |= GPUBufferUsage.UNIFORM;
        }
        if (!(bufferUsage & GPUBufferUsage.COPY_DST)) {
          bufferUsage |= GPUBufferUsage.COPY_DST;
        }
        bufferDesc.usage = bufferUsage;
        gpuBuffer.gpuTarget = bufferUsage;
        gpuBuffer.gpuBuffer = nativeDevice.createBuffer(bufferDesc);
      }
      function WebGPUCmdFuncDestroyBuffer(device, gpuBuffer) {
        if (gpuBuffer.gpuBuffer) {
          gpuBuffer.gpuBuffer.destroy();
        }
      }
      function WebGPUCmdFuncResizeBuffer(device, gpuBuffer) {
        WebGPUCmdFuncDestroyBuffer(device, gpuBuffer);
        WebGPUCmdFuncCreateBuffer(device, gpuBuffer);
      }
      function WebGPUCmdFuncUpdateBuffer(device, gpuBuffer, buffer, offset, size) {
        if (gpuBuffer.usage & BufferUsageBit.INDIRECT) {
          gpuBuffer.indirects.length = offset;
          Array.prototype.push.apply(gpuBuffer.indirects, buffer.drawInfos);
        } else {
          const nativeDevice = device.nativeDevice;
          let buff = buffer;
          let rawBuffer;
          buff = buff.slice(0, size);
          if ('buffer' in buff) {
            rawBuffer = buff.buffer;
          } else {
            rawBuffer = buff;
          }
          if (rawBuffer.byteLength !== size) {
            rawBuffer = rawBuffer.slice(0, size);
          }
          const stagingBuffer = nativeDevice.createBuffer({
            label: `staging buffer ${size}`,
            size,
            usage: GPUBufferUsage.MAP_WRITE | GPUBufferUsage.COPY_SRC,
            mappedAtCreation: true
          });
          const mappedRange = stagingBuffer.getMappedRange();
          new Uint8Array(mappedRange).set(new Uint8Array(rawBuffer));
          stagingBuffer.unmap();
          const commandEncoder = nativeDevice.createCommandEncoder();
          commandEncoder.copyBufferToBuffer(stagingBuffer, 0, gpuBuffer.gpuBuffer, offset, size);
          const commandBuffer = commandEncoder.finish();
          nativeDevice.queue.submit([commandBuffer]);
          stagingBuffer.destroy();
        }
      }
      function WebGPUCmdFuncCreateTexture(device, gpuTexture) {
        gpuTexture.gpuTarget = GFXTextureToWebGPUTexture(gpuTexture.type);
        gpuTexture.gpuInternalFmt = GFXFormatToWGPUTextureFormat(gpuTexture.format);
        gpuTexture.gpuFormat = GFXFormatToWGPUFormat(gpuTexture.format);
        gpuTexture.gpuUsage = GFXTextureUsageToNative(gpuTexture.usage);
        gpuTexture.gpuWrapS = gpuTexture.isPowerOf2 ? 'repeat' : 'clamp-to-edge';
        gpuTexture.gpuWrapT = gpuTexture.isPowerOf2 ? 'repeat' : 'clamp-to-edge';
        gpuTexture.gpuMinFilter = 'linear';
        gpuTexture.gpuMagFilter = 'linear';
        gpuTexture.samples = Number(gpuTexture.samples) > 1 ? 4 : 1;
        const texDescriptor = {
          size: [gpuTexture.width, gpuTexture.height, gpuTexture.arrayLayer],
          mipLevelCount: gpuTexture.mipLevel,
          sampleCount: gpuTexture.samples,
          format: gpuTexture.gpuFormat,
          usage: gpuTexture.gpuUsage
        };
        gpuTexture.gpuTexture = device.nativeDevice.createTexture(texDescriptor);
      }
      function WebGPUCmdFuncDestroyTexture(gpuTexture) {
        if (gpuTexture.gpuTexture) {
          gpuTexture.gpuTexture.destroy();
        }
      }
      function WebGPUCmdFuncResizeTexture(device, gpuTexture) {
        if (gpuTexture.gpuTexture) {
          WebGPUCmdFuncDestroyTexture(gpuTexture);
        }
        WebGPUCmdFuncCreateTexture(device, gpuTexture);
      }
      function WebGPUCmdFuncCreateSampler(device, gpuSampler) {
        const nativeDevice = device.nativeDevice;
        gpuSampler.gpuMinFilter = gpuSampler.minFilter === Filter.LINEAR || gpuSampler.minFilter === Filter.ANISOTROPIC ? 'linear' : 'nearest';
        gpuSampler.gpuMagFilter = gpuSampler.magFilter === Filter.LINEAR || gpuSampler.magFilter === Filter.ANISOTROPIC ? 'linear' : 'nearest';
        gpuSampler.gpuMipFilter = gpuSampler.mipFilter === Filter.LINEAR || gpuSampler.mipFilter === Filter.ANISOTROPIC ? 'linear' : 'nearest';
        gpuSampler.gpuWrapS = WebGPUAdressMode[gpuSampler.addressU];
        gpuSampler.gpuWrapT = WebGPUAdressMode[gpuSampler.addressV];
        gpuSampler.gpuWrapR = WebGPUAdressMode[gpuSampler.addressW];
        const samplerDesc = {};
        samplerDesc.addressModeU = gpuSampler.gpuWrapS;
        samplerDesc.addressModeV = gpuSampler.gpuWrapT;
        samplerDesc.addressModeW = gpuSampler.gpuWrapR;
        samplerDesc.minFilter = gpuSampler.gpuMinFilter;
        samplerDesc.magFilter = gpuSampler.gpuMagFilter;
        samplerDesc.mipmapFilter = gpuSampler.gpuMipFilter;
        samplerDesc.lodMinClamp = 0;
        samplerDesc.lodMaxClamp = gpuSampler.mipLevel;
        if (WebGPUCompareFunc[gpuSampler.compare] !== 'always') {
          samplerDesc.compare = WebGPUCompareFunc[gpuSampler.compare];
        }
        samplerDesc.maxAnisotropy = gpuSampler.maxAnisotropy || 1;
        const sampler = nativeDevice.createSampler(samplerDesc);
        gpuSampler.gpuSampler = sampler;
      }
      function WebGPUCmdFuncDestroySampler(device, gpuSampler) {
        if (gpuSampler.gpuSampler) {
          gpuSampler.gpuSampler = null;
        }
      }
      const copyTexToBufferDesc = {};
      const destArrayBuffer = [];
      async function WebGPUCmdFuncCopyTextureToBuffer(device, texture, buffers, regions) {
        let x = 0;
        let y = 0;
        let w = 1;
        let h = 1;
        const nativeDevice = device.nativeDevice;
        const commandEncoder = nativeDevice.createCommandEncoder({});
        const regionSize = regions.length;
        for (let k = 0; k < regionSize; k++) {
          if (destArrayBuffer[k]) {
            buffers[k].set(new Uint8Array(destArrayBuffer[k]), 0);
          }
          copyTexToBufferDesc.size = buffers[k].byteLength;
          copyTexToBufferDesc.usage = GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST;
          const copyDestBuffer = nativeDevice.createBuffer(copyTexToBufferDesc);
          const region = regions[k];
          x = region.texOffset.x;
          y = region.texOffset.y;
          w = region.texExtent.width;
          h = region.texExtent.height;
          commandEncoder.copyTextureToBuffer({
            texture: texture.gpuTexture,
            mipLevel: 0,
            origin: {
              x,
              y
            }
          }, {
            buffer: copyDestBuffer,
            offset: 0,
            bytesPerRow: w * 4,
            rowsPerImage: h
          }, {
            width: w,
            height: h
          });
          nativeDevice.queue.submit([commandEncoder.finish()]);
          await copyDestBuffer.mapAsync(GPUMapMode.READ);
          destArrayBuffer[k] = copyDestBuffer.getMappedRange();
          buffers[k].set(new Uint8Array(destArrayBuffer[k]), 0);
        }
      }
      const SEPARATE_SAMPLER_BINDING_OFFSET = 16;
      function seperateCombinedSamplerTexture(shaderSource) {
        const samplerReg = /.*?(\(set = \d+, binding = )(\d+)\) uniform[^;]+sampler(\w*) (\w+);/g;
        let iter = samplerReg.exec(shaderSource);
        const referredMap = new Map();
        while (iter) {
          const samplerName = iter[4];
          const samplerType = iter[3];
          referredMap.set(samplerName, samplerType);
          iter = samplerReg.exec(shaderSource);
        }
        let code = shaderSource;
        const sampReg = /.*?(\(set = \d+, binding = )(\d+)\) uniform[^;]+sampler(\w*) (\w+);/g;
        let it = sampReg.exec(code);
        while (it) {
          code = code.replace(sampReg, `layout$1 $2) uniform texture$3 $4;\n
        layout$1 $2 + ${SEPARATE_SAMPLER_BINDING_OFFSET}) uniform sampler $4_sampler;\n`);
          it = sampReg.exec(code);
        }
        const builtinSample = ['texture', 'textureSize', 'texelFetch', 'textureLod'];
        const replaceBultin = (samplerName, samplerType, target) => {
          builtinSample.forEach(sampleFunc => {
            const builtinSampleReg = new RegExp(`${sampleFunc}\\s*\\(\\s*${samplerName}\\s*,`);
            let builtinFuncIter = builtinSampleReg.exec(target);
            while (builtinFuncIter) {
              target = target.replace(builtinFuncIter[0], `${sampleFunc}(sampler${samplerType}(${samplerName}, ${samplerName}_sampler),`);
              builtinFuncIter = builtinSampleReg.exec(target);
            }
          });
          return target;
        };
        const funcReg = /\s([\S]+)\s*\(([\w\s,]+)\)[\s|\\|n]*{/g;
        let funcIter = funcReg.exec(code);
        const funcSet = new Set();
        const paramTypeMap = new Map();
        while (funcIter) {
          paramTypeMap.clear();
          const params = funcIter[2];
          let paramsRes = params.slice();
          if (params.includes('sampler')) {
            const paramIndexSet = new Set();
            const paramArr = params.split(',');
            const paramSize = paramArr.length;
            for (let i = 0; i < paramSize; ++i) {
              const paramDecl = paramArr[i].split(' ');
              const typeDecl = paramDecl[paramDecl.length - 2];
              if (typeDecl.includes('sampler') && typeDecl !== 'sampler') {
                const samplerType = typeDecl.replace('sampler', '');
                const paramName = paramDecl[paramDecl.length - 1];
                paramsRes = paramsRes.replace(paramArr[i], ` texture${samplerType} ${paramName}, sampler ${paramName}_sampler`);
                paramIndexSet.add(i);
                paramTypeMap.set(paramName, samplerType);
              }
            }
            code = code.replace(params, paramsRes);
            const funcName = funcIter[1];
            if (!funcSet.has(funcName)) {
              const funcSamplerReg = new RegExp(`${funcName}\\s*?\\((\\s*[^;\\{]+)`, 'g');
              let matched;
              while ((matched = funcSamplerReg.exec(code)) !== null) {
                if (!matched[1].match(/\b\w+\b\s*\b\w+\b/g)) {
                  const stripStr = matched[1][matched[1].length - 1] === ')' ? matched[1].slice(0, -1) : matched[1];
                  const params = stripStr.split(',');
                  let queued = 0;
                  let paramIndex = 0;
                  const paramSize = params.length;
                  for (let i = 0; i < paramSize; ++i) {
                    if (params[i].includes('(')) {
                      ++queued;
                    }
                    if (params[i].includes(')')) {
                      --queued;
                    }
                    if (!queued || i === paramSize - 1) {
                      if (paramIndexSet.has(paramIndex)) {
                        params[i] += `, ${params[i]}_sampler`;
                      }
                      ++paramIndex;
                    }
                  }
                  const newParams = params.join(',');
                  const newInvokeStr = matched[0].replace(stripStr, newParams);
                  code = code.replace(matched[0], newInvokeStr);
                }
              }
            }
            let count = 1;
            let startIndex = code.indexOf(funcIter[1], funcIter.index);
            startIndex = code.indexOf('{', startIndex) + 1;
            let endIndex = 0;
            while (count) {
              if (code.charAt(startIndex) === '{') {
                ++count;
              } else if (code.charAt(startIndex) === '}') {
                --count;
              }
              if (count === 0) {
                endIndex = startIndex;
                break;
              }
              const nextLeft = code.indexOf('{', startIndex + 1);
              const nextRight = code.indexOf('}', startIndex + 1);
              startIndex = nextLeft === -1 ? nextRight : Math.min(nextLeft, nextRight);
            }
            const funcBody = code.slice(funcIter.index, endIndex);
            let newFunc = funcBody;
            paramTypeMap.forEach((type, name) => {
              newFunc = replaceBultin(name, type, newFunc);
            });
            code = code.replace(funcBody, newFunc);
            funcSet.add(funcIter[1]);
          }
          funcIter = funcReg.exec(code);
        }
        referredMap.forEach((type, name) => {
          code = replaceBultin(name, type, code);
        });
        let functionDefs = '';
        const precisionKeyWord = 'highp';
        const isNanIndex = code.indexOf('isnan');
        if (isNanIndex !== -1) {
          functionDefs += `\n
         bool isNan(${precisionKeyWord} float val) {
             return (val < 0.0 || 0.0 < val || val == 0.0) ? false : true;
         }
         \n`;
          code = code.replace(/isnan\(/gi, 'isNan(');
        }
        const isInfIndex = code.indexOf('isinf');
        if (isInfIndex !== -1) {
          functionDefs += `\n
         bool isInf(${precisionKeyWord} float x) {
             return x == x * 2.0 && x != 0.0;
         }
         \n`;
          code = code.replace(/isinf\(/gi, 'isInf(');
        }
        let firstPrecisionIdx = code.indexOf('precision');
        firstPrecisionIdx = code.indexOf(';', firstPrecisionIdx);
        firstPrecisionIdx += 1;
        code = `${code.slice(0, firstPrecisionIdx)}\n${functionDefs}\n${code.slice(firstPrecisionIdx)}`;
        return code;
      }
      function reflect(wgsl) {
        const bindingList = [];
        for (const wgslStr of wgsl) {
          const reg = /@group\((\d)\)\s+@binding\((\d+)\)/g;
          let iter = reg.exec(wgslStr);
          while (iter) {
            const set = +iter[1];
            const binding = +iter[2];
            while (bindingList.length <= set) {
              bindingList.push([]);
            }
            bindingList[set][bindingList[set].length] = binding;
            iter = reg.exec(wgslStr);
          }
        }
        return bindingList;
      }
      const clearPassData = {
        vertShader: null,
        fragShader: null,
        bindGroupLayout: null,
        pipelineLayout: null,
        pipeline: null
      };
      function clearRect(device, texture, renderArea, color) {
        var _texture$gpuTexture;
        const format = texture.gpuTexture.format;
        texture.gpuTarget;
        const nativeDevice = device.nativeDevice;
        if (!clearPassData.vertShader) {
          const clearQuadVert = `
        struct VertexOutput {
            @builtin(position) Position: vec4<f32>,
        }

        @vertex
        fn main(@builtin(vertex_index) VertexIndex: u32) -> VertexOutput {
            var pos = array<vec2<f32>, 6>(
            vec2<f32>(1.0, 1.0),
            vec2<f32>(1.0, -1.0),
            vec2<f32>(-1.0, -1.0),
            vec2<f32>(1.0, 1.0),
            vec2<f32>(-1.0, -1.0),
            vec2<f32>(-1.0, 1.0)
            );

            var output: VertexOutput;
            output.Position = vec4<f32>(pos[VertexIndex], 0.0, 1.0);
            return output;
        }
        `;
          const clearQuadFrag = `
        struct ClearColor {
            color: vec4<f32>,
        }

        @group(0) @binding(0) var<uniform> uClearColor: ClearColor;

        @fragment
        fn main() -> @location(0) vec4<f32> {
            return uClearColor.color;
        }
        `;
          const vertShaderModule = nativeDevice.createShaderModule({
            code: clearQuadVert
          });
          const fragShaderModule = nativeDevice.createShaderModule({
            code: clearQuadFrag
          });
          clearPassData.vertShader = vertShaderModule;
          clearPassData.fragShader = fragShaderModule;
          const bufferEntry = {
            binding: 0,
            visibility: GPUShaderStage.FRAGMENT,
            buffer: {
              type: 'uniform',
              hasDynamicOffset: false,
              minBindingSize: 16
            }
          };
          const bgLayoutDesc = {
            label: 'clearPassBGLayout',
            entries: [bufferEntry]
          };
          const bindGroupLayout = nativeDevice.createBindGroupLayout(bgLayoutDesc);
          clearPassData.bindGroupLayout = bindGroupLayout;
          const pipelineLayoutDesc = {
            label: 'clearPassPipelineLayout',
            bindGroupLayouts: [clearPassData.bindGroupLayout]
          };
          const pipelineLayout = nativeDevice.createPipelineLayout(pipelineLayoutDesc);
          clearPassData.pipelineLayout = pipelineLayout;
          const vertexState = {
            module: clearPassData.vertShader,
            entryPoint: 'main'
          };
          const primitiveState = {
            topology: 'triangle-list',
            frontFace: 'ccw',
            cullMode: 'none'
          };
          const colorState = {
            format,
            writeMask: 0xF
          };
          const fragState = {
            module: clearPassData.fragShader,
            entryPoint: 'main',
            targets: [colorState]
          };
          const multisample = {
            count: 1,
            alphaToCoverageEnabled: false,
            mask: 0xFFFFFFFF
          };
          const pipelineDesc = {
            label: 'clearPassPipeline',
            layout: clearPassData.pipelineLayout,
            vertex: vertexState,
            primitive: primitiveState,
            fragment: fragState,
            multisample
          };
          const pipeline = nativeDevice.createRenderPipeline(pipelineDesc);
          clearPassData.pipeline = pipeline;
        }
        const commandEncoder = nativeDevice.createCommandEncoder();
        const desc = {
          format,
          dimension: '2d',
          baseMipLevel: 0,
          mipLevelCount: 1,
          baseArrayLayer: 0,
          arrayLayerCount: 1,
          aspect: 'all'
        };
        const dstView = (_texture$gpuTexture = texture.gpuTexture) === null || _texture$gpuTexture === void 0 ? void 0 : _texture$gpuTexture.createView(desc);
        const bufferDesc = {
          usage: GPUBufferUsage.UNIFORM,
          size: 16,
          mappedAtCreation: true
        };
        const uniformBuffer = nativeDevice.createBuffer(bufferDesc);
        const colorArr = [color.x, color.y, color.z, color.w];
        const mappedBuffer = uniformBuffer.getMappedRange(0, 16);
        const f32 = new Float32Array(mappedBuffer);
        f32.set(colorArr);
        uniformBuffer.unmap();
        const entry = {
          binding: 0,
          resource: {
            buffer: uniformBuffer,
            offset: 0,
            size: 16
          }
        };
        const bindgroupDesc = {
          layout: clearPassData.bindGroupLayout,
          entries: [entry]
        };
        const bindGroup = nativeDevice.createBindGroup(bindgroupDesc);
        const colorAttachment = {
          view: dstView,
          loadOp: 'load',
          storeOp: 'store',
          clearValue: [0.88, 0.88, 0.88, 1.0]
        };
        const rpDesc = {
          colorAttachments: [colorAttachment]
        };
        const renderPassEncoder = commandEncoder.beginRenderPass(rpDesc);
        renderPassEncoder.setPipeline(clearPassData.pipeline);
        renderPassEncoder.setBindGroup(0, bindGroup);
        renderPassEncoder.setViewport(renderArea.x, renderArea.y, renderArea.width, renderArea.height, 0.0, 1.0);
        renderPassEncoder.setScissorRect(renderArea.x, renderArea.y, renderArea.width, renderArea.height);
        renderPassEncoder.draw(6, 1, 0, 0);
        renderPassEncoder.end();
        const commandBuffer = commandEncoder.finish();
        nativeDevice.queue.submit([commandBuffer]);
        uniformBuffer.destroy();
      }
      function findEmployAttr(stage) {
        if (stage.type !== ShaderStageFlagBit.VERTEX) {
          return;
        }
        const locationRegex = /@location\(\d+\)[ ]+\w+/g;
        const matches = stage.source.match(locationRegex);
        if (!matches) {
          return;
        }
        matches.forEach(match => {
          const locRegex = /@location\((\d+)\)/g;
          const matchLoc = match.match(locRegex);
          const location = matchLoc[0].slice(matchLoc[0].indexOf('(') + 1, matchLoc[0].indexOf(')')).trim();
          const locNameRegex = /@location\(\d+\)/;
          const locName = match.replace(locNameRegex, '').trim();
          const rmvLocRegex = new RegExp(`,*[ ]*@location\\(\\d+\\)[ ]+${locName}+\\b\\s*:\\s*\\w+\\<\\w+\\>\\s*`);
          const equalAttr = new RegExp(`\\b(\\w+)\\s*=[ ]*${locName}\\b\\s*;`, 'g');
          const targetVar = stage.source.match(equalAttr);
          const targetVarName = targetVar[0];
          const searchTarVarName = targetVarName.slice(0, targetVarName.indexOf('=')).trim();
          const matchCountRegex = new RegExp(`\\.*\\b${searchTarVarName}\\b\\.*`, 'g');
          const matchesCount = stage.source.match(matchCountRegex);
          const usageCount = matchesCount ? matchesCount.length : 0;
          if (usageCount <= 2) {
            stage.source = stage.source.replace(rmvLocRegex, '');
            stage.source = stage.source.replace(equalAttr, '');
            const varNameReg = new RegExp(`var\\<\\w+\\>\\s+${searchTarVarName}+\\s*:\\s*\\w+\\<\\w+\\>\\s*;`);
            stage.source = stage.source.replace(varNameReg, '');
          } else {
            stage.attrs.set(parseInt(location), locName);
          }
        });
      }
      function WebGPUCmdFuncCreateGPUShader(device, gpuShader) {
        const nativeDevice = device.nativeDevice;
        const glslang = device.glslang;
        const twgsl = device.twgsl;
        const wgslCodes = [];
        const stageSize = gpuShader.gpuStages.length;
        for (let i = 0; i < stageSize; ++i) {
          wgslCodes.length = 0;
          const gpuStage = gpuShader.gpuStages[i];
          const glslSource = seperateCombinedSamplerTexture(gpuStage.source);
          const stageStr = gpuStage.type === ShaderStageFlagBit.VERTEX ? 'vertex' : gpuStage.type === ShaderStageFlagBit.FRAGMENT ? 'fragment' : 'compute';
          const sourceCode = `#version 450\n#define CC_USE_WGPU 1\n${glslSource}`;
          const spv = glslang.compileGLSL(sourceCode, stageStr, false, '1.3');
          let wgsl = twgsl.convertSpirV2WGSL(spv);
          if (wgsl === '') {
            error('empty wgsl');
          }
          gpuStage.source = wgsl;
          findEmployAttr(gpuStage);
          wgsl = gpuStage.source;
          const shader = nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.createShaderModule({
            code: wgsl
          });
          shader.getCompilationInfo().then(compileInfo => {
            compileInfo.messages.forEach(info => {
              log(sourceCode, wgsl, info.lineNum, info.linePos, info.type, info.message);
            });
          }).catch(compileInfo => {
            compileInfo.messages.forEach(info => {
              log(sourceCode, wgsl, info.lineNum, info.linePos, info.type, info.message);
            });
          });
          const shaderStage = {
            module: shader,
            entryPoint: 'main'
          };
          gpuStage.gpuShader = shaderStage;
          wgslCodes.push(wgsl);
          const bindingList = reflect(wgslCodes);
          gpuStage.bindings = bindingList;
          const bindingListSize = bindingList.length;
          for (let s = 0; s < bindingListSize; s++) {
            const currBindingSize = bindingList[s].length;
            if (currBindingSize) {
              if (!gpuShader.bindings.has(s)) {
                gpuShader.bindings.set(s, []);
              }
              const bindings = gpuShader.bindings.get(s);
              for (let b = 0; b < currBindingSize; b++) {
                if (!bindings.includes(bindingList[s][b])) {
                  bindings.push(bindingList[s][b]);
                }
              }
            }
          }
        }
      }
      function WebGPUCmdFuncDestroyShader(device, gpuShader) {
        if (gpuShader.gpuProgram) {
          gpuShader.gpuProgram = null;
        }
      }
      function WebGPUCmdFuncCreateInputAssember(device, gpuInputAssembler) {
        const attrSize = gpuInputAssembler.attributes.length;
        gpuInputAssembler.gpuAttribs = new Array(attrSize);
        const offsets = [0, 0, 0, 0, 0, 0, 0, 0];
        for (let i = 0; i < attrSize; ++i) {
          const attrib = gpuInputAssembler.attributes[i];
          const stream = attrib.stream !== undefined ? attrib.stream : 0;
          const gpuBuffer = gpuInputAssembler.gpuVertexBuffers[stream];
          const gpuType = 0;
          const size = FormatInfos[attrib.format].size;
          gpuInputAssembler.gpuAttribs[i] = {
            name: attrib.name,
            gpuBuffer: gpuBuffer.gpuBuffer,
            gpuType,
            size,
            count: FormatInfos[attrib.format].count,
            stride: gpuBuffer.stride,
            componentCount: 4,
            isNormalized: attrib.isNormalized !== undefined ? attrib.isNormalized : false,
            isInstanced: attrib.isInstanced !== undefined ? attrib.isInstanced : false,
            offset: offsets[stream]
          };
          offsets[stream] += size;
        }
      }
      function WebGPUCmdFuncDestroyInputAssembler(device, gpuInputAssembler) {}
      function WebGPUCmdFuncCopyTexImagesToTexture(device, texImages, gpuTexture, regions) {
        const nativeDevice = device.nativeDevice;
        const regionSize = regions.length;
        for (let i = 0; i < regionSize; i++) {
          const region = regions[i];
          const texImg = texImages[i];
          nativeDevice.queue.copyExternalImageToTexture({
            source: texImg
          }, {
            texture: gpuTexture.gpuTexture,
            mipLevel: region.texSubres.mipLevel,
            origin: {
              x: region.texOffset.x,
              y: region.texOffset.y,
              z: region.texSubres.baseArrayLayer
            }
          }, [regions[i].texExtent.width, regions[i].texExtent.height, regions[i].texExtent.depth]);
        }
        if (gpuTexture.flags & TextureFlagBit.GEN_MIPMAP) {
          genMipMap(device, gpuTexture, 1, gpuTexture.mipLevel - 1, 0);
        }
      }
      function TextureSampleTypeTrait(format) {
        switch (format) {
          case Format.R8:
          case Format.R8SN:
          case Format.RG8:
          case Format.RGBA8:
          case Format.BGRA8:
          case Format.RG8SN:
          case Format.SRGB8_A8:
          case Format.RGB10A2:
          case Format.RGBA16F:
            return 'float';
          case Format.R8UI:
          case Format.R16UI:
          case Format.RG8UI:
          case Format.R32UI:
          case Format.RG16UI:
          case Format.RGBA8UI:
          case Format.RG32UI:
          case Format.RGBA32UI:
          case Format.RGBA16UI:
          case Format.DEPTH_STENCIL:
            return 'uint';
          case Format.R8I:
          case Format.R16I:
          case Format.RG8I:
          case Format.RG16I:
          case Format.RGBA8I:
          case Format.RG32I:
          case Format.RGBA16I:
          case Format.RGBA32I:
          case Format.R32I:
            return 'sint';
          case Format.R16F:
          case Format.R32F:
          case Format.RG16F:
          case Format.R11G11B10F:
          case Format.RG32F:
          case Format.RGBA32F:
            return 'unfilterable-float';
          case Format.DEPTH:
            return 'depth';
          default:
            warn('Unsupported texture sample type yet. Please refer to the documentation for supported formats.');
            return 'float';
        }
      }
      let mipmapData;
      function genMipMap(device, texture, fromLevel, levelCount, baseLayer) {
        const format = texture.gpuFormat;
        texture.gpuTarget;
        const nativeDevice = device.nativeDevice;
        if (!mipmapData) {
          mipmapData = {};
          const texQuadVert = `
        struct VertexOutput {
            @builtin(position) Position : vec4<f32>,
            @location(0) fragUV : vec2<f32>,
          }

          @vertex
          fn vert_main(@builtin(vertex_index) VertexIndex : u32) -> VertexOutput {
            var pos = array<vec2<f32>, 6>(
              vec2<f32>( 1.0,  1.0),
              vec2<f32>( 1.0, -1.0),
              vec2<f32>(-1.0, -1.0),
              vec2<f32>( 1.0,  1.0),
              vec2<f32>(-1.0, -1.0),
              vec2<f32>(-1.0,  1.0)
            );

            var uv = array<vec2<f32>, 6>(
              vec2<f32>(1.0, 0.0),
              vec2<f32>(1.0, 1.0),
              vec2<f32>(0.0, 1.0),
              vec2<f32>(1.0, 0.0),
              vec2<f32>(0.0, 1.0),
              vec2<f32>(0.0, 0.0)
            );

            var output : VertexOutput;
            output.Position = vec4<f32>(pos[VertexIndex], 0.0, 1.0);
            output.fragUV = uv[VertexIndex];
            return output;
          }
        `;
          const texQuadFrag = `
        @group(0) @binding(0) var mySampler : sampler;
        @group(0) @binding(1) var myTexture : texture_2d<f32>;

        @fragment
        fn frag_main(@location(0) fragUV : vec2<f32>) -> @location(0) vec4<f32> {
        return textureSample(myTexture, mySampler, fragUV);
        }
        `;
          const samplerDesc = {};
          samplerDesc.label = 'filterSampler';
          samplerDesc.addressModeU = 'mirror-repeat';
          samplerDesc.addressModeV = 'mirror-repeat';
          samplerDesc.addressModeW = 'mirror-repeat';
          samplerDesc.magFilter = 'linear';
          samplerDesc.minFilter = 'linear';
          samplerDesc.mipmapFilter = 'linear';
          samplerDesc.lodMinClamp = 0.0;
          samplerDesc.lodMaxClamp = 32.0;
          samplerDesc.maxAnisotropy = 1;
          mipmapData.sampler = nativeDevice.createSampler(samplerDesc);
          const shaderDescVert = nativeDevice.createShaderModule({
            code: texQuadVert
          });
          mipmapData.vertShader = shaderDescVert;
          const shaderDescFrag = nativeDevice.createShaderModule({
            code: texQuadFrag
          });
          mipmapData.fragShader = shaderDescFrag;
          const samplerEntry = {
            binding: 0,
            visibility: GPUShaderStage.FRAGMENT,
            sampler: {
              type: 'filtering'
            }
          };
          const textureEntry = {
            binding: 1,
            visibility: GPUShaderStage.FRAGMENT,
            texture: {
              sampleType: TextureSampleTypeTrait(texture.format),
              viewDimension: '2d',
              multisampled: false
            }
          };
          const bgLayoutDesc = {
            label: 'fullscreenTexturedQuadBGLayout',
            entries: [samplerEntry, textureEntry]
          };
          const bindGroupLayout = nativeDevice.createBindGroupLayout(bgLayoutDesc);
          mipmapData.bindGroupLayout = bindGroupLayout;
          const pipelineLayoutDesc = {
            label: 'fullscreenTexturedQuadPipelineLayout',
            bindGroupLayouts: [bindGroupLayout]
          };
          const pipelineLayout = nativeDevice.createPipelineLayout(pipelineLayoutDesc);
          mipmapData.pipelineLayout = pipelineLayout;
          const vertexState = {
            module: mipmapData.vertShader,
            entryPoint: 'vert_main',
            buffers: []
          };
          const primitiveState = {
            topology: 'triangle-list',
            frontFace: 'ccw',
            cullMode: 'none'
          };
          const colorState = {
            format,
            writeMask: 0xF
          };
          const fragState = {
            module: mipmapData.fragShader,
            entryPoint: 'frag_main',
            targets: [colorState]
          };
          const multisample = {
            count: 1,
            alphaToCoverageEnabled: false,
            mask: 0xFFFFFFFF
          };
          const pipelineDesc = {
            label: 'fullscreenTexturedQuadPipeline',
            layout: pipelineLayout,
            vertex: vertexState,
            primitive: primitiveState,
            fragment: fragState,
            multisample
          };
          const pipeline = nativeDevice.createRenderPipeline(pipelineDesc);
          mipmapData.pipeline = pipeline;
        }
        const desc = {
          format,
          dimension: '2d',
          baseMipLevel: fromLevel,
          mipLevelCount: 1,
          baseArrayLayer: baseLayer,
          arrayLayerCount: 1,
          aspect: 'all'
        };
        const commandEncoder = nativeDevice.createCommandEncoder();
        for (let i = fromLevel; i < fromLevel + levelCount; ++i) {
          desc.baseMipLevel = i - 1;
          const srcView = texture.gpuTexture.createView(desc);
          desc.baseMipLevel = i;
          desc.baseArrayLayer = baseLayer;
          desc.arrayLayerCount = 1;
          const dstView = texture.gpuTexture.createView(desc);
          const entries = [{
            binding: 0,
            resource: mipmapData.sampler
          }, {
            binding: 1,
            resource: srcView
          }];
          const bindgroupDesc = {
            layout: mipmapData.bindGroupLayout,
            entries
          };
          const bindGroup = nativeDevice.createBindGroup(bindgroupDesc);
          const colorAttachment = {
            view: dstView,
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: [0.88, 0.88, 0.88, 1.0]
          };
          const rpDesc = {
            colorAttachments: [colorAttachment]
          };
          const renderPassEncoder = commandEncoder.beginRenderPass(rpDesc);
          renderPassEncoder.setPipeline(mipmapData.pipeline);
          renderPassEncoder.setBindGroup(0, bindGroup);
          renderPassEncoder.draw(6, 1, 0, 0);
          renderPassEncoder.end();
        }
        const commandBuffer = commandEncoder.finish();
        nativeDevice.queue.submit([commandBuffer]);
      }
      function WebGPUCmdFuncCopyBuffersToTexture(device, buffers, gpuTexture, regions) {
        const nativeDevice = device.nativeDevice;
        const dstFormat = gpuTexture.format;
        const blockSize = formatAlignment(dstFormat);
        const regionSize = regions.length;
        for (let i = 0; i < regionSize; ++i) {
          const region = regions[i];
          const bufferPixelWidth = region.buffStride > 0 ? region.buffStride : region.texExtent.width;
          const bufferPixelHeight = region.buffTexHeight > 0 ? region.buffTexHeight : region.texExtent.height;
          FormatSize(dstFormat, region.texExtent.width, 1, 1);
          const bufferBytesPerRow = FormatSize(dstFormat, bufferPixelWidth, 1, 1);
          const bufferBytesPerImageSlice = FormatSize(dstFormat, bufferPixelWidth, bufferPixelHeight, 1);
          const bufferBytesPerImageLayer = FormatSize(dstFormat, bufferPixelWidth, bufferPixelHeight, region.texExtent.depth);
          const targetWidth = region.texExtent.width === 0 ? 0 : alignTo(region.texExtent.width, blockSize.width);
          const targetHeight = region.texExtent.height === 0 ? 0 : alignTo(region.texExtent.height, blockSize.height);
          const imgDataLayout = {
            offset: 0,
            bytesPerRow: bufferBytesPerRow,
            rowsPerImage: bufferPixelHeight
          };
          const compactInWidth = bufferPixelWidth === region.texExtent.width;
          for (let l = region.texSubres.baseArrayLayer; l < region.texSubres.layerCount + region.texSubres.baseArrayLayer; l++) {
            for (let d = region.texOffset.z; d < region.texExtent.depth + region.texOffset.z; d++) {
              if (compactInWidth) {
                const arrayBuffer = buffers[i];
                let buffer;
                if ('buffer' in arrayBuffer) {
                  buffer = new Uint8Array(arrayBuffer.buffer, arrayBuffer.byteOffset, arrayBuffer.byteLength);
                } else {
                  buffer = new Uint8Array(arrayBuffer);
                }
                const srcData = new Uint8Array(buffer, buffer.byteOffset + region.buffOffset + (l - region.texSubres.baseArrayLayer) * bufferBytesPerImageLayer + (d - region.texOffset.z) * bufferBytesPerImageSlice);
                const copyTarget = {
                  texture: gpuTexture.gpuTexture,
                  mipLevel: region.texSubres.mipLevel,
                  origin: {
                    x: region.texOffset.x,
                    y: region.texOffset.y,
                    z: l
                  }
                };
                nativeDevice.queue.writeTexture(copyTarget, srcData, imgDataLayout, [targetWidth, targetHeight, region.texExtent.depth]);
              } else {
                for (let h = region.texOffset.y; h < region.texExtent.height + region.texOffset.y; h += blockSize.height) {
                  const srcData = new Uint8Array(buffers[i].buffer, buffers[i].byteOffset + region.buffOffset + (l - region.texSubres.baseArrayLayer) * bufferBytesPerImageLayer + ((d - region.texOffset.z) * bufferBytesPerImageSlice + (h - region.texOffset.y) / blockSize.height * bufferBytesPerRow));
                  const copyTarget = {
                    texture: gpuTexture.gpuTexture,
                    mipLevel: region.texSubres.mipLevel,
                    origin: {
                      x: region.texOffset.x,
                      y: h,
                      z: l
                    }
                  };
                  nativeDevice.queue.writeTexture(copyTarget, srcData, imgDataLayout, [targetWidth, blockSize.height, region.texExtent.depth]);
                }
              }
            }
            if (gpuTexture.flags & TextureFlagBit.GEN_MIPMAP) {
              genMipMap(device, gpuTexture, 1, gpuTexture.mipLevel - 1, 0);
            }
          }
        }
      }

      class WebGPUBuffer extends Buffer$1 {
        constructor(...args) {
          super(...args);
          this._gpuBuffer = null;
          this._indirectBuffer = null;
          this._hasChange = false;
        }
        get gpuBuffer() {
          return this._gpuBuffer;
        }
        get hasChange() {
          return this._hasChange;
        }
        resetChange() {
          this._hasChange = false;
        }
        initialize(info) {
          if ('buffer' in info) {
            this._isBufferView$ = true;
            const buffer = info.buffer;
            this._usage$ = buffer.usage;
            this._memUsage$ = buffer.memUsage;
            this._size$ = this._stride$ = Math.ceil(info.range / 4.0) * 4;
            this._count$ = 1;
            this._flags$ = buffer.flags;
            this._gpuBuffer = {
              usage: this._usage$,
              memUsage: this._memUsage$,
              size: this._size$,
              stride: this._stride$,
              buffer: null,
              indirects: buffer.gpuBuffer.indirects,
              gpuTarget: buffer.gpuBuffer.gpuTarget,
              gpuBuffer: buffer.gpuBuffer.gpuBuffer,
              gpuOffset: info.offset,
              flags: this._flags$,
              drawIndirectByIndex: false
            };
          } else {
            this._usage$ = info.usage;
            this._memUsage$ = info.memUsage;
            this._size$ = Math.ceil(info.size / 4.0) * 4;
            this._stride$ = Math.max(info.stride || this._size$, 1);
            this._count$ = this._size$ / this._stride$;
            this._flags$ = info.flags;
            if (this._usage$ & BufferUsageBit.INDIRECT) {
              this._indirectBuffer = new IndirectBuffer();
            }
            this._gpuBuffer = {
              usage: this._usage$,
              memUsage: this._memUsage$,
              size: this._size$,
              stride: this._stride$,
              buffer: null,
              indirects: [],
              gpuTarget: 0,
              flags: this._flags$,
              gpuBuffer: null,
              gpuOffset: 0,
              drawIndirectByIndex: false
            };
            if (info.usage & BufferUsageBit.INDIRECT) {
              this._gpuBuffer.indirects = this._indirectBuffer.drawInfos;
            }
            const device = WebGPUDeviceManager.instance;
            WebGPUCmdFuncCreateBuffer(device, this._gpuBuffer);
            device.memoryStatus.bufferSize += this._size$;
          }
        }
        destroy() {
          if (this._gpuBuffer) {
            if (!this._isBufferView$) {
              const device = WebGPUDeviceManager.instance;
              WebGPUCmdFuncDestroyBuffer(device, this._gpuBuffer);
              device.memoryStatus.bufferSize -= this._size$;
            }
            this._hasChange = true;
            this._gpuBuffer = null;
          }
        }
        resize(size) {
          if (this._isBufferView$) {
            warnID(16379);
            return;
          }
          const oldSize = this._size$;
          if (oldSize === size) {
            return;
          }
          this._size$ = size;
          this._count$ = this._size$ / this._stride$;
          this._hasChange = true;
          if (this._gpuBuffer) {
            this._gpuBuffer.size = this._size$;
            if (this._size$ > 0) {
              const device = WebGPUDeviceManager.instance;
              WebGPUCmdFuncResizeBuffer(device, this._gpuBuffer);
              device.memoryStatus.bufferSize -= oldSize;
              device.memoryStatus.bufferSize += this._size$;
            }
          }
        }
        update(buffer, size) {
          if (this._isBufferView$) {
            warnID(16380);
            return;
          }
          let buffSize;
          if (size !== undefined) {
            buffSize = size;
          } else if (this._usage$ & BufferUsageBit.INDIRECT) {
            buffSize = 0;
          } else {
            buffSize = buffer.byteLength;
          }
          buffSize = Math.ceil(buffSize / 4.0) * 4;
          if (this.size < buffSize) {
            this.resize(buffSize);
          }
          this._hasChange = true;
          const device = WebGPUDeviceManager.instance;
          WebGPUCmdFuncUpdateBuffer(device, this._gpuBuffer, buffer, 0, buffSize);
        }
      }

      const samplerCaches = new Map();
      class WebGPUSampler extends Sampler {
        get gpuSampler() {
          return this._gpuSampler;
        }
        get samplerInfo() {
          return this._info$;
        }
        get hasChange() {
          return this._hasChange;
        }
        resetChange() {
          this._hasChange = false;
        }
        constructor(info, hash) {
          super(info, hash);
          this._gpuSampler = null;
          this._hasChange = false;
          this._gpuSampler = {
            gpuSampler: null,
            compare: info.cmpFunc,
            minFilter: info.minFilter,
            magFilter: info.magFilter,
            mipFilter: info.mipFilter,
            addressU: info.addressU,
            addressV: info.addressV,
            addressW: info.addressW,
            maxAnisotropy: info.maxAnisotropy,
            mipLevel: 1,
            gpuMinFilter: 'linear',
            gpuMagFilter: 'linear',
            gpuMipFilter: 'linear',
            gpuWrapS: 'clamp-to-edge',
            gpuWrapT: 'clamp-to-edge',
            gpuWrapR: 'clamp-to-edge'
          };
        }
        _computeSamplerKey(info) {
          let hash = info.minFilter;
          hash |= info.magFilter << 2;
          hash |= info.mipFilter << 4;
          hash |= info.addressU << 6;
          hash |= info.addressV << 8;
          hash |= info.addressW << 10;
          hash |= info.maxAnisotropy << 12;
          hash |= info.compare << 16;
          hash |= info.mipLevel << 18;
          return hash;
        }
        createGPUSampler(mipLevel = 1) {
          if (!this._gpuSampler) {
            return null;
          }
          this._gpuSampler.mipLevel = mipLevel;
          const currKey = this._computeSamplerKey(this._gpuSampler);
          let currGPUSampler = samplerCaches.get(currKey);
          if (currGPUSampler) return currGPUSampler;
          const device = WebGPUDeviceManager.instance;
          this._hasChange = true;
          WebGPUCmdFuncCreateSampler(device, this._gpuSampler);
          currGPUSampler = this._gpuSampler.gpuSampler;
          samplerCaches.set(currKey, currGPUSampler);
          return currGPUSampler;
        }
        destroy() {
          if (!this._gpuSampler) {
            return;
          }
          this._hasChange = true;
          const device = WebGPUDeviceManager.instance;
          WebGPUCmdFuncDestroySampler(device, this._gpuSampler);
          this._gpuSampler = null;
        }
      }

      class WebGPUTexture extends Texture {
        constructor(...args) {
          super(...args);
          this._gpuTexture = null;
          this._texDescriptor = null;
          this._lodLevel = 0;
          this._hasChange = false;
        }
        getTextureHandle() {
          const gpuTexture = this._gpuTexture;
          if (!gpuTexture) {
            return 0;
          }
          if (gpuTexture.gpuTexture) {
            return gpuTexture.gpuTexture;
          }
          return 0;
        }
        initAsSwapchainTexture(info) {
          const texInfo = new TextureInfo();
          texInfo.format = info.format;
          texInfo.usage = FormatInfos[info.format].hasDepth ? TextureUsageBit.DEPTH_STENCIL_ATTACHMENT : TextureUsageBit.COLOR_ATTACHMENT;
          texInfo.width = info.width;
          texInfo.height = info.height;
          this.initialize(texInfo, true);
        }
        get gpuTexture() {
          return this._gpuTexture;
        }
        get lodLevel() {
          return this._lodLevel;
        }
        get hasChange() {
          return this._hasChange;
        }
        resetChange() {
          this._hasChange = false;
        }
        initialize(info, isSwapchainTexture) {
          let texInfo = info;
          const viewInfo = info;
          if ('texture' in info) {
            texInfo = viewInfo.texture.info;
            this._isTextureView$ = true;
          }
          this._info$.copy(texInfo);
          this._isPowerOf2$ = IsPowerOf2(this._info$.width) && IsPowerOf2(this._info$.height);
          this._size$ = FormatSurfaceSize(this._info$.format, this.width, this.height, this.depth, this._info$.levelCount) * this._info$.layerCount;
          if (!this._isTextureView$) {
            this._gpuTexture = {
              type: texInfo.type,
              format: texInfo.format,
              usage: texInfo.usage,
              width: texInfo.width,
              height: texInfo.height,
              depth: texInfo.depth,
              size: this._size$,
              arrayLayer: texInfo.layerCount,
              mipLevel: texInfo.levelCount,
              samples: texInfo.samples,
              flags: texInfo.flags,
              isPowerOf2: this._isPowerOf2$,
              gpuTarget: '2d',
              gpuInternalFmt: 'rgba8unorm',
              gpuFormat: 'rgba8unorm',
              gpuType: 0,
              gpuUsage: GPUTextureUsage.RENDER_ATTACHMENT,
              gpuTexture: undefined,
              gpuRenderbuffer: null,
              gpuWrapS: 'clamp-to-edge',
              gpuWrapT: 'clamp-to-edge',
              gpuMinFilter: 'linear',
              gpuMagFilter: 'linear',
              getTextureView: this.getNativeTextureView.bind(this),
              isSwapchainTexture: isSwapchainTexture || false
            };
            if (!isSwapchainTexture) {
              const device = WebGPUDeviceManager.instance;
              WebGPUCmdFuncCreateTexture(device, this._gpuTexture);
              device.memoryStatus.textureSize += this._size$;
            } else {
              this._gpuTexture.gpuInternalFmt = GFXFormatToWGPUFormat(this._gpuTexture.format);
              this._gpuTexture.gpuFormat = this._gpuTexture.gpuInternalFmt;
            }
            this._viewInfo$.texture = this;
            this._viewInfo$.type = info.type;
            this._viewInfo$.format = info.format;
            this._viewInfo$.baseLevel = 0;
            this._viewInfo$.levelCount = info.levelCount;
            this._viewInfo$.baseLayer = 0;
            this._viewInfo$.layerCount = info.layerCount;
          } else {
            this._viewInfo$.copy(viewInfo);
            this._lodLevel = viewInfo.baseLevel;
            this._gpuTexture = viewInfo.texture._gpuTexture;
          }
        }
        set gpuFormat(val) {
          if (!this._isTextureView$ && this._gpuTexture && !this._gpuTexture.isSwapchainTexture) {
            WebGPUCmdFuncDestroyTexture(this._gpuTexture);
            const device = WebGPUDeviceManager.instance;
            this._gpuTexture.format = WGPUFormatToGFXFormat(val);
            WebGPUCmdFuncCreateTexture(device, this._gpuTexture);
            this._hasChange = true;
          }
        }
        getNativeTextureView() {
          if (!this._gpuTexture || !this._gpuTexture.gpuTexture) {
            return null;
          }
          return this._gpuTexture.gpuTexture.createView({
            format: this.gpuTexture.gpuFormat,
            dimension: this._gpuTexture.gpuTarget,
            mipLevelCount: this._gpuTexture.mipLevel,
            arrayLayerCount: this.viewInfo.layerCount,
            baseMipLevel: 0,
            baseArrayLayer: 0
          });
        }
        destroy() {
          if (this._isTextureView$ || !this._isTextureView$ && !this._gpuTexture) {
            return;
          }
          WebGPUCmdFuncDestroyTexture(this._gpuTexture);
          const device = WebGPUDeviceManager.instance;
          device.memoryStatus.textureSize -= this._size$;
          this._gpuTexture = null;
          this._hasChange = true;
        }
        resize(width, height) {
          if (this._info$.width === width && this._info$.height === height) {
            return;
          }
          if (this._info$.levelCount === WebGPUTexture.getLevelCount(this._info$.width, this._info$.height)) {
            this._info$.levelCount = WebGPUTexture.getLevelCount(width, height);
          } else if (this._info$.levelCount > 1) {
            this._info$.levelCount = Math.min(this._info$.levelCount, WebGPUTexture.getLevelCount(width, height));
          }
          this._hasChange = true;
          const oldSize = this._size$;
          this._info$.width = width;
          this._info$.height = height;
          this._size$ = FormatSurfaceSize(this.info.format, this.width, this.height, this.depth, this.info.levelCount) * this.info.layerCount;
          if (!this._isTextureView$ && this._gpuTexture) {
            this._gpuTexture.width = width;
            this._gpuTexture.height = height;
            this._gpuTexture.size = this._size$;
            if (!this._gpuTexture.isSwapchainTexture) {
              const device = WebGPUDeviceManager.instance;
              WebGPUCmdFuncResizeTexture(device, this._gpuTexture);
              device.memoryStatus.textureSize -= oldSize;
              device.memoryStatus.textureSize += this._size$;
            }
          }
        }
      }

      function FormatToWGPUFormatType(format) {
        if (format === Format.DEPTH_STENCIL) {
          return 'unfilterable-float';
        }
        return TextureSampleTypeTrait(format);
      }
      class WebGPUDescriptorSetLayout extends DescriptorSetLayout {
        constructor(...args) {
          super(...args);
          this._gpuDescriptorSetLayout = null;
          this._bindGrpLayoutEntries = new Map();
          this._hasChange = false;
          this._currBinds = [];
          this._prepareEntries = [];
          this.buffers = new Map();
          this.textures = new Map();
          this.samplers = new Map();
          this.references = [];
        }
        get gpuDescriptorSetLayout() {
          return this._gpuDescriptorSetLayout;
        }
        get currBinds() {
          return this._currBinds;
        }
        get prepareEntries() {
          return this._prepareEntries;
        }
        get bindGrpLayoutEntries() {
          return this._bindGrpLayoutEntries;
        }
        get hasChanged() {
          return this._hasChange;
        }
        resetChanged() {
          this._hasChange = false;
        }
        initialize(info) {
          Array.prototype.push.apply(this._bindings$, info.bindings);
          let descriptorCount = 0;
          let maxBinding = -1;
          const flattenedIndices = [];
          const bindingSize = this._bindings$.length;
          for (let i = 0; i < bindingSize; i++) {
            const binding = this._bindings$[i];
            flattenedIndices.push(descriptorCount);
            descriptorCount += binding.count;
            if (binding.binding > maxBinding) maxBinding = binding.binding;
          }
          this._bindingIndices$ = Array(maxBinding + 1).fill(-1);
          const descriptorIndices = this._descriptorIndices$ = Array(maxBinding + 1).fill(-1);
          for (let i = 0; i < bindingSize; i++) {
            const binding = this._bindings$[i];
            this._bindingIndices$[binding.binding] = i;
            descriptorIndices[binding.binding] = flattenedIndices[i];
          }
          const dynamicBindings = [];
          for (let i = 0; i < bindingSize; i++) {
            const binding = this._bindings$[i];
            if (binding.descriptorType & DESCRIPTOR_DYNAMIC_TYPE) {
              for (let j = 0; j < binding.count; j++) {
                dynamicBindings.push(binding.binding);
              }
            }
          }
          this._gpuDescriptorSetLayout = {
            bindings: this._bindings$,
            dynamicBindings,
            descriptorIndices,
            descriptorCount,
            bindGroupLayout: null
          };
        }
        updateBindGroupLayout(binding, buffer, texture, sampler) {
          let bindIdx = binding.binding;
          const visibility = GFXStageToWebGPUStage(binding.stageFlags);
          const entries = this._bindGrpLayoutEntries;
          if (sampler) {
            bindIdx += SEPARATE_SAMPLER_BINDING_OFFSET;
          }
          const currEntry = {};
          currEntry.binding = bindIdx;
          currEntry.visibility = visibility;
          if (buffer) {
            currEntry.buffer = {
              type: GFXDescTypeToGPUBufferDescType(binding.descriptorType)
            };
            currEntry.buffer.hasDynamicOffset = !!(binding.descriptorType & (DescriptorType.DYNAMIC_STORAGE_BUFFER | DescriptorType.DYNAMIC_UNIFORM_BUFFER));
            entries.set(bindIdx, currEntry);
          }
          if (texture) {
            const targetTex = texture;
            currEntry.texture = {
              sampleType: FormatToWGPUFormatType(texture.format),
              viewDimension: targetTex.gpuTexture.gpuTarget,
              multisampled: Number(targetTex.gpuTexture.samples) > 1
            };
            entries.set(bindIdx, currEntry);
          }
          if (sampler) {
            const currTex = entries.get(bindIdx - SEPARATE_SAMPLER_BINDING_OFFSET);
            const isUnFilter = currTex.texture.sampleType === 'unfilterable-float';
            currEntry.sampler = {
              type: isUnFilter ? 'non-filtering' : GFXSamplerToGPUSamplerDescType(sampler.info)
            };
            entries.set(bindIdx, currEntry);
          }
        }
        removeRef(ref) {
          const index = this.references.indexOf(ref);
          if (index !== -1) {
            this.references.splice(index, 1);
          }
          if (this.references.length === 0) {
            this.clear();
          }
        }
        addRef(ref) {
          if (!this.references.includes(ref)) {
            this.references.push(ref);
          }
        }
        resetGroupLayout() {
          var _this$_gpuDescriptorS;
          if ((_this$_gpuDescriptorS = this._gpuDescriptorSetLayout) !== null && _this$_gpuDescriptorS !== void 0 && _this$_gpuDescriptorS.bindGroupLayout) {
            this._gpuDescriptorSetLayout.bindGroupLayout = null;
            this._hasChange = true;
          }
        }
        prepare(frequency, binds, vertBinds = [], fragBinds = []) {
          if (isBound(binds, this._currBinds) && frequency !== DescUpdateFrequency.LOW && binds.length === this._prepareEntries.length) return;
          this._currBinds = binds;
          if (frequency !== DescUpdateFrequency.LOW) {
            this._prepareEntries.length = 0;
            binds.forEach(bind => {
              let currGrpEntryLayout = this._bindGrpLayoutEntries.get(bind < 0 ? 0 : bind);
              if (!currGrpEntryLayout && bind < 0) {
                currGrpEntryLayout = Array.from(this._bindGrpLayoutEntries.values())[0];
              }
              if (vertBinds.includes(currGrpEntryLayout.binding) && !(currGrpEntryLayout.visibility & GPUShaderStage.VERTEX)) {
                currGrpEntryLayout.visibility |= GPUShaderStage.VERTEX;
              } else if (!vertBinds.includes(currGrpEntryLayout.binding) && currGrpEntryLayout.visibility & GPUShaderStage.VERTEX) {
                currGrpEntryLayout.visibility ^= GPUShaderStage.VERTEX;
              }
              if (fragBinds.includes(currGrpEntryLayout.binding) && !(currGrpEntryLayout.visibility & GPUShaderStage.FRAGMENT)) {
                currGrpEntryLayout.visibility |= GPUShaderStage.FRAGMENT;
              } else if (!fragBinds.includes(currGrpEntryLayout.binding) && currGrpEntryLayout.visibility & GPUShaderStage.FRAGMENT) {
                currGrpEntryLayout.visibility ^= GPUShaderStage.FRAGMENT;
              }
              this._prepareEntries.push(currGrpEntryLayout);
            });
          } else {
            this._prepareEntries = Array.from(this._bindGrpLayoutEntries.values());
          }
          this._hasChange = true;
          const nativeDevice = WebGPUDeviceManager.instance.nativeDevice;
          const bindGrpLayout = nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.createBindGroupLayout({
            entries: this._prepareEntries
          });
          this._gpuDescriptorSetLayout.bindGroupLayout = bindGrpLayout;
        }
        clear() {
          this.buffers.clear();
          this.textures.clear();
          this.samplers.clear();
          this._bindGrpLayoutEntries.clear();
        }
        destroy() {
          this._bindings$.length = 0;
          this.clear();
          this._gpuDescriptorSetLayout = null;
        }
      }

      class WebGPUDescriptorSet extends DescriptorSet {
        constructor(...args) {
          super(...args);
          this._gpuDescriptorSet = null;
          this._bindGroupEntries = new Map();
          this._prepareEntries = [];
          this._currBinds = [];
          this._needUpdate = false;
          this._prepareDynOffsets = [];
          this._dynamicOffsets = [];
          this._dynamicOffsetNum = 0;
        }
        get gpuDescriptorSet() {
          return this._gpuDescriptorSet;
        }
        get dynamicOffsetCount() {
          return this._dynamicOffsetNum;
        }
        initialize(info) {
          const layout = this._layout$ = info.layout;
          layout.addRef(this);
          const {
            bindings,
            descriptorIndices,
            descriptorCount
          } = layout.gpuDescriptorSetLayout;
          this._buffers$ = Array(descriptorCount).fill(null);
          this._textures$ = Array(descriptorCount).fill(null);
          this._samplers$ = Array(descriptorCount).fill(null);
          const gpuDescriptors = [];
          const bindGroup = null;
          const bindGroupLayout = null;
          this._gpuDescriptorSet = {
            gpuDescriptors,
            descriptorIndices,
            bindGroup,
            bindGroupLayout
          };
          const bindingSize = bindings.length;
          for (let i = 0; i < bindingSize; ++i) {
            const binding = bindings[i];
            const bindCount = binding.count;
            for (let j = 0; j < bindCount; j++) {
              gpuDescriptors.push({
                type: binding.descriptorType,
                gpuBuffer: null,
                gpuTexture: null,
                gpuSampler: null
              });
            }
          }
        }
        destroy() {
          const layout = this._layout$;
          layout.removeRef(this);
          this._layout$ = null;
          this._gpuDescriptorSet = null;
          this._buffers$.length = 0;
          this._textures$.length = 0;
          this._samplers$.length = 0;
          this._bindGroupEntries.clear();
        }
        _bindBufferEntry(bind, buffer) {
          const destBind = this._gpuDescriptorSet.gpuDescriptors[bind.binding];
          if (destBind) {
            destBind.gpuBuffer = buffer.gpuBuffer;
          }
          const layout = this._layout$;
          const nativeBuffer = buffer.gpuBuffer.gpuBuffer;
          const bindGrpEntry = {
            binding: bind.binding,
            resource: {
              buffer: nativeBuffer,
              offset: buffer.gpuBuffer.gpuOffset,
              size: buffer.gpuBuffer.size
            }
          };
          layout.updateBindGroupLayout(bind, buffer, null, null);
          this._bindGroupEntries.set(bindGrpEntry.binding, bindGrpEntry);
          buffer.resetChange();
        }
        _bindTextureEntry(bind, texture) {
          this._gpuDescriptorSet.gpuDescriptors[bind.binding].gpuTexture = texture.gpuTexture;
          const layout = this._layout$;
          const nativeTexView = texture.getNativeTextureView();
          const bindGrpEntry = {
            binding: bind.binding,
            resource: nativeTexView
          };
          layout.updateBindGroupLayout(bind, null, texture, null);
          this._bindGroupEntries.set(bindGrpEntry.binding, bindGrpEntry);
          texture.resetChange();
        }
        _bindSamplerEntry(bind, sampler) {
          const samplerIdx = bind.binding + SEPARATE_SAMPLER_BINDING_OFFSET;
          this._gpuDescriptorSet.gpuDescriptors[bind.binding].gpuSampler = sampler.gpuSampler;
          const layout = this._layout$;
          const currTexture = this._textures$[bind.binding];
          const levelCount = currTexture.levelCount;
          const texFormat = currTexture.format;
          const isUnFilter = FormatToWGPUFormatType(texFormat) === 'unfilterable-float';
          if (isUnFilter) {
            sampler.gpuSampler.minFilter = Filter.POINT;
            sampler.gpuSampler.magFilter = Filter.POINT;
            sampler.gpuSampler.mipFilter = Filter.POINT;
          }
          const currGPUSampler = sampler.createGPUSampler(levelCount);
          const bindSamplerGrpEntry = {
            binding: samplerIdx,
            resource: currGPUSampler
          };
          layout.updateBindGroupLayout(bind, null, null, sampler);
          this._bindGroupEntries.set(samplerIdx, bindSamplerGrpEntry);
          sampler.resetChange();
        }
        _bindResourceEntry(bind, resource) {
          const gpuSetLayout = this.layout;
          const binding = gpuSetLayout.bindings[bind];
          if (resource instanceof WebGPUBuffer) {
            this._bindBufferEntry(binding, resource);
          } else if (resource instanceof WebGPUTexture) {
            this._bindTextureEntry(binding, resource);
          } else if (resource instanceof WebGPUSampler) {
            this._bindSamplerEntry(binding, resource);
          }
        }
        _applyBindGroup() {
          if (this._isDirty$ && this._gpuDescriptorSet) {
            const layout = this._layout$;
            this._bindGroupEntries.clear();
            this._dynamicOffsets.length = 0;
            const descriptors = this._gpuDescriptorSet.gpuDescriptors;
            const descCount = descriptors.length;
            for (let i = 0; i < descCount; ++i) {
              const binding = layout.gpuDescriptorSetLayout.bindings[i];
              const bindIdx = binding.binding;
              if (descriptors[i].type & DESCRIPTOR_BUFFER_TYPE) {
                const buffer = this._buffers$[i];
                if (buffer) {
                  this._bindBufferEntry(binding, buffer);
                  if (descriptors[i].type & (DescriptorType.DYNAMIC_STORAGE_BUFFER | DescriptorType.DYNAMIC_UNIFORM_BUFFER)) {
                    this._dynamicOffsets.push(bindIdx);
                  }
                }
              } else if (descriptors[i].type & DESCRIPTOR_SAMPLER_TYPE) {
                const currTex = this._textures$[i];
                if (currTex) {
                  this._bindTextureEntry(binding, currTex);
                }
                const currSampler = this._samplers$[i];
                if (currSampler) {
                  this._bindSamplerEntry(binding, currSampler);
                }
              }
            }
            this._isDirty$ = false;
            this._needUpdate = true;
          }
        }
        _resetPrepareDynOffsets() {
          this._prepareDynOffsets.length = 0;
          this._dynamicOffsetNum = 0;
        }
        _hasIncludeDynamic() {
          if (!this._dynamicOffsets.length) {
            this._resetPrepareDynOffsets();
            return true;
          }
          for (const entry of this._prepareEntries) {
            if (this._dynamicOffsets.includes(entry.binding) && !this._prepareDynOffsets.includes(entry.binding)) {
              return false;
            }
          }
          return true;
        }
        _hasResourceChange(bind, resource) {
          if (resource && resource.hasChange) {
            this._bindResourceEntry(bind, resource);
            return true;
          }
          return false;
        }
        _isResourceChange(binds) {
          return binds.every(bind => {
            const resource = this._buffers$[bind] || this._textures$[bind] || this._samplers$[bind];
            return !this._hasResourceChange(bind, resource);
          });
        }
        prepare(frequency, binds, vertBinds = [], fragBinds = []) {
          const layout = this._layout$;
          if (!binds) {
            const device = WebGPUDeviceManager.instance;
            if (!this._bindGroupEntries.size) {
              const gpuSetLayout = device.defaultResource.setLayout;
              const binding = gpuSetLayout.bindings[0];
              this._bindBufferEntry(binding, device.defaultResource.buffer);
              this._needUpdate = true;
              this.prepare(frequency, [-1]);
            } else {
              this.prepare(frequency, [-1]);
            }
            return;
          }
          const isLowFrequency = frequency === DescUpdateFrequency.LOW;
          const breakUpdate = !this._needUpdate && (isLowFrequency ? this._gpuDescriptorSet.bindGroup : isBound(binds, this._currBinds) && isBound(binds, layout.currBinds)) && this._hasIncludeDynamic() && this._isResourceChange(binds);
          if (breakUpdate) return;
          this._needUpdate = false;
          this._currBinds = binds;
          this._resetPrepareDynOffsets();
          this._prepareEntries.length = 0;
          if (!isLowFrequency) {
            binds.forEach(bind => {
              const currBind = bind < 0 ? 0 : bind;
              let currGrpEntry = this._bindGroupEntries.get(currBind);
              if (!currGrpEntry && bind < 0) {
                currGrpEntry = Array.from(this._bindGroupEntries.values())[0];
              }
              if (this._dynamicOffsets.includes(currGrpEntry.binding)) {
                this._prepareDynOffsets.push(currGrpEntry.binding);
                this._dynamicOffsetNum++;
              }
              this._prepareEntries.push(currGrpEntry);
            });
          } else {
            this._bindGroupEntries.forEach((val, currBind) => {
              if (val.resource instanceof GPUTextureView) {
                var _layout$bindGrpLayout, _layout$bindGrpLayout2;
                const currTex = this._textures$[currBind];
                const texFormat = FormatToWGPUFormatType(currTex.format);
                if (((_layout$bindGrpLayout = layout.bindGrpLayoutEntries.get(currBind)) === null || _layout$bindGrpLayout === void 0 ? void 0 : (_layout$bindGrpLayout2 = _layout$bindGrpLayout.texture) === null || _layout$bindGrpLayout2 === void 0 ? void 0 : _layout$bindGrpLayout2.sampleType) !== texFormat) {
                  layout.updateBindGroupLayout(layout.gpuDescriptorSetLayout.bindings[currBind], null, currTex, null);
                }
              }
              this._prepareEntries.push(val);
              if (this._dynamicOffsets.includes(currBind)) {
                this._prepareDynOffsets.push(currBind);
                this._dynamicOffsetNum++;
              }
            });
          }
          layout.prepare(frequency, binds, vertBinds, fragBinds);
          this._createBindGroup();
        }
        _createBindGroup() {
          const device = WebGPUDeviceManager.instance;
          const nativeDevice = device.nativeDevice;
          const layout = this._layout$;
          const bindGroup = nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.createBindGroup({
            layout: layout.gpuDescriptorSetLayout.bindGroupLayout,
            entries: this._prepareEntries
          });
          this._gpuDescriptorSet.bindGroupLayout = layout.gpuDescriptorSetLayout.bindGroupLayout;
          this._gpuDescriptorSet.bindGroup = bindGroup;
        }
        update() {
          this._applyBindGroup();
        }
      }

      let currPipelineState = null;
      const descriptorSets = [];
      const renderAreas = [];
      class WebGPUCommandBuffer extends CommandBuffer {
        constructor(...args) {
          super(...args);
          this.cmdPackage = new WebGPUCmdPackage();
          this._webGPUAllocator = null;
          this._isInRenderPass = false;
          this._curGPUPipelineState = null;
          this._curWebGPUPipelineState = null;
          this._curGPUDescriptorSets = [];
          this._curGPUInputAssembler = null;
          this._curDynamicOffsets = [];
          this._curViewport = null;
          this._curScissor = null;
          this._curLineWidth = null;
          this._curDepthBias = null;
          this._curBlendConstants = [];
          this._curDepthBounds = null;
          this._curStencilWriteMask = null;
          this._curStencilCompareMask = null;
          this._isStateValid = false;
          this._globalDescriptors = [];
          this._nativeCommandBuffer = null;
          this._encoder = undefined;
          this._descSetDirtyIndex = INT_MAX;
          this._nativePassDesc = null;
          this._wgpuRenderPass = void 0;
          this._renderPassFuncQueue = [];
        }
        pipelineBarrier(barrier, bufferBarriers, buffers, textureBarriers, textures) {
          throw new Error('Method not implemented.');
        }
        blitTexture(srcTexture, dstTexture, regions, filter) {
          throw new Error('Method not implemented.');
        }
        initialize(info) {
          this._type$ = info.type;
          this._queue$ = info.queue;
          const device = WebGPUDeviceManager.instance;
          this._webGPUAllocator = device.cmdAllocator;
          this._encoder = {};
          const setCount = device.bindingMappings.blockOffsets.length;
          for (let i = 0; i < setCount; i++) {
            this._curGPUDescriptorSets.push(null);
            this._curDynamicOffsets.push([]);
          }
          return true;
        }
        destroy() {
          if (this._webGPUAllocator) {
            this._webGPUAllocator.clearCmds(this.cmdPackage);
            this._webGPUAllocator = null;
          }
        }
        begin(renderPass, subpass, frameBuffer) {
          this._webGPUAllocator.clearCmds(this.cmdPackage);
          renderAreas.length = 0;
          this._curGPUPipelineState = null;
          this._curGPUInputAssembler = null;
          this._curGPUDescriptorSets.length = 0;
          const dynamicOffsetSize = this._curDynamicOffsets.length;
          for (let i = 0; i < dynamicOffsetSize; i++) {
            this._curDynamicOffsets[i].length = 0;
          }
          this._curViewport = null;
          this._curScissor = null;
          this._curLineWidth = null;
          this._curDepthBias = null;
          this._curBlendConstants.length = 0;
          this._curDepthBounds = null;
          this._curStencilWriteMask = null;
          this._curStencilCompareMask = null;
          this._numDrawCalls$ = 0;
          this._numInstances$ = 0;
          this._numTris$ = 0;
        }
        end() {
          this._isStateValid = false;
          this._isInRenderPass = false;
        }
        beginRenderPass(renderPass, framebuffer, renderArea, clearColors, clearDepth, clearStencil) {
          const device = WebGPUDeviceManager.instance;
          const gpuDevice = device;
          this._wgpuRenderPass = renderPass;
          this._nativePassDesc = this._wgpuRenderPass.gpuRenderPass.nativeRenderPass;
          const originalRP = this._wgpuRenderPass.gpuRenderPass.originalRP;
          const gpuFramebuffer = framebuffer.gpuFramebuffer;
          renderAreas.push(renderArea);
          let needPartialClear = false;
          const renderingFullScreen = gpuFramebuffer.gpuColorTextures.every(val => {
            if (renderArea.x !== 0 || renderArea.y !== 0 || renderArea.width !== val.width || renderArea.height !== val.height) {
              return false;
            }
            return true;
          });
          const swapchain = gpuDevice.getSwapchains()[0];
          const clearColorSize = clearColors.length;
          for (let i = 0; i < clearColorSize; i++) {
            const colorTex = gpuFramebuffer.isOffscreen ? gpuFramebuffer.gpuColorTextures[i].getTextureView() : swapchain.colorGPUTextureView;
            colorTex.label = gpuFramebuffer.isOffscreen ? 'offscreen' : 'swapchain';
            if (!renderingFullScreen) {
              needPartialClear = originalRP.colorAttachments[i].loadOp === 'clear';
              if (renderAreas.length > 1) {
                this._nativePassDesc.colorAttachments[i].loadOp = 'load';
              }
            }
            this._nativePassDesc.colorAttachments[i].view = colorTex;
            this._nativePassDesc.colorAttachments[i].clearValue = [clearColors[i].x, clearColors[i].y, clearColors[i].z, clearColors[i].w];
          }
          if (this._wgpuRenderPass.depthStencilAttachment) {
            var _gpuFramebuffer$gpuDe;
            const tex = (_gpuFramebuffer$gpuDe = gpuFramebuffer.gpuDepthStencilTexture) === null || _gpuFramebuffer$gpuDe === void 0 ? void 0 : _gpuFramebuffer$gpuDe.gpuTexture;
            const depthTex = tex ? tex.createView() : swapchain.gpuDepthStencilTextureView;
            const depthStencilAttachment = this._nativePassDesc.depthStencilAttachment;
            depthStencilAttachment.view = depthTex;
            depthStencilAttachment.depthClearValue = clearDepth;
            depthStencilAttachment.stencilClearValue = clearStencil;
          }
          renderArea.x = Math.floor(renderArea.x);
          renderArea.y = Math.floor(renderArea.y);
          renderArea.width = Math.floor(renderArea.width);
          renderArea.height = Math.floor(renderArea.height);
          const vpfunc = passEncoder => {
            passEncoder.setViewport(renderArea.x, renderArea.y, renderArea.width, renderArea.height, 0.0, 1.0);
          };
          const srfunc = passEncoder => {
            passEncoder.setScissorRect(renderArea.x, renderArea.y, renderArea.width, renderArea.height);
          };
          this._renderPassFuncQueue.push(vpfunc);
          this._renderPassFuncQueue.push(srfunc);
          if (!renderingFullScreen && needPartialClear) {
            let idx = 0;
            gpuFramebuffer.gpuColorTextures.forEach(tex => {
              clearRect(device, tex, renderArea, clearColors[idx]);
              idx++;
            });
          }
          this._isInRenderPass = true;
        }
        endRenderPass() {
          const device = WebGPUDeviceManager.instance;
          const nativeDevice = device.nativeDevice;
          const cmdEncoder = nativeDevice.createCommandEncoder();
          const passEncoder = cmdEncoder.beginRenderPass(this._nativePassDesc);
          this._renderPassFuncQueue.forEach(cb => {
            cb(passEncoder);
          });
          passEncoder.end();
          nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.queue.submit([cmdEncoder.finish()]);
          let idx = 0;
          for (const attachment of this._nativePassDesc.colorAttachments) {
            attachment.loadOp = this._wgpuRenderPass.gpuRenderPass.originalRP.colorAttachments[idx].loadOp;
            idx++;
          }
          this._isInRenderPass = false;
          this._isStateValid = false;
          this._renderPassFuncQueue.length = 0;
        }
        bindPipelineState(pipelineState) {
          const webgpuPipelineState = pipelineState;
          const gpuPipelineState = webgpuPipelineState.gpuPipelineState;
          if (gpuPipelineState !== this._curGPUPipelineState) {
            this._curWebGPUPipelineState = webgpuPipelineState;
            this._curGPUPipelineState = gpuPipelineState;
            currPipelineState = webgpuPipelineState;
            this._isStateValid = true;
          }
        }
        bindDescriptorSet(set, descriptorSet, dynamicOffsets) {
          const gpuDescriptorSets = descriptorSet.gpuDescriptorSet;
          if (gpuDescriptorSets !== this._curGPUDescriptorSets[set]) {
            this._curGPUDescriptorSets[set] = gpuDescriptorSets;
            descriptorSets[set] = descriptorSet;
            this._isStateValid = true;
          }
          if (dynamicOffsets) {
            const offsets = this._curDynamicOffsets[set];
            const dynamicOffsetSize = dynamicOffsets.length;
            for (let i = 0; i < dynamicOffsetSize; i++) offsets[i] = dynamicOffsets[i];
            offsets.length = dynamicOffsetSize;
            this._isStateValid = true;
          }
        }
        bindInputAssembler(inputAssembler) {
          const gpuInputAssembler = inputAssembler.gpuInputAssembler;
          this._curGPUInputAssembler = gpuInputAssembler;
          this._isStateValid = true;
        }
        setViewport(viewport) {
          viewport.left = Math.floor(viewport.left);
          viewport.top = Math.floor(viewport.top);
          viewport.width = Math.floor(viewport.width);
          viewport.height = Math.floor(viewport.height);
          viewport.minDepth = Math.floor(viewport.minDepth);
          viewport.maxDepth = Math.floor(viewport.maxDepth);
          this._curViewport = new Viewport(viewport.left, viewport.top, viewport.width, viewport.height, viewport.minDepth, viewport.maxDepth);
          const vpfunc = passEncoder => {
            passEncoder.setViewport(viewport.left, viewport.top, viewport.width, viewport.height, viewport.minDepth, viewport.maxDepth);
          };
          this._renderPassFuncQueue.push(vpfunc);
          this._isStateValid = true;
        }
        setScissor(scissor) {
          scissor.x = Math.floor(scissor.x);
          scissor.y = Math.floor(scissor.y);
          scissor.width = Math.floor(scissor.width);
          scissor.height = Math.floor(scissor.height);
          const srfunc = passEncoder => {
            passEncoder.setScissorRect(scissor.x, scissor.y, scissor.width, scissor.height);
          };
          this._renderPassFuncQueue.push(srfunc);
          this._isStateValid = true;
        }
        setLineWidth(lineWidth) {
          error('line width not supproted by webGPU');
        }
        setDepthBias(depthBiasConstantFactor, depthBiasClamp, depthBiasSlopeFactor) {
          if (!this._curDepthBias) {
            this._curDepthBias = {
              constantFactor: depthBiasConstantFactor,
              clamp: depthBiasClamp,
              slopeFactor: depthBiasSlopeFactor
            };
            this._isStateValid = true;
          } else if (this._curDepthBias.constantFactor !== depthBiasConstantFactor || this._curDepthBias.clamp !== depthBiasClamp || this._curDepthBias.slopeFactor !== depthBiasSlopeFactor) {
            this._curDepthBias.constantFactor = depthBiasConstantFactor;
            this._curDepthBias.clamp = depthBiasClamp;
            this._curDepthBias.slopeFactor = depthBiasSlopeFactor;
            this._isStateValid = true;
          }
        }
        setBlendConstants(blendConstants) {
          if (this._curBlendConstants[0] !== blendConstants.x || this._curBlendConstants[1] !== blendConstants.y || this._curBlendConstants[2] !== blendConstants.z || this._curBlendConstants[3] !== blendConstants.w) {
            this._curBlendConstants.length = 0;
            Array.prototype.push.apply(this._curBlendConstants, [blendConstants.x, blendConstants.y, blendConstants.z, blendConstants.w]);
            this._isStateValid = true;
          }
        }
        setDepthBound(minDepthBounds, maxDepthBounds) {
          if (!this._curDepthBounds) {
            this._curDepthBounds = {
              minBounds: minDepthBounds,
              maxBounds: maxDepthBounds
            };
            this._isStateValid = true;
          } else if (this._curDepthBounds.minBounds !== minDepthBounds || this._curDepthBounds.maxBounds !== maxDepthBounds) {
            this._curDepthBounds = {
              minBounds: minDepthBounds,
              maxBounds: maxDepthBounds
            };
            this._isStateValid = true;
          }
        }
        setStencilWriteMask(face, writeMask) {
          if (!this._curStencilWriteMask) {
            this._curStencilWriteMask = {
              face,
              writeMask
            };
            this._isStateValid = true;
          } else if (this._curStencilWriteMask.face !== face || this._curStencilWriteMask.writeMask !== writeMask) {
            this._curStencilWriteMask.face = face;
            this._curStencilWriteMask.writeMask = writeMask;
            this._isStateValid = true;
          }
        }
        setStencilCompareMask(face, reference, compareMask) {
          if (!this._curStencilCompareMask) {
            this._curStencilCompareMask = {
              face,
              reference,
              compareMask
            };
            this._isStateValid = true;
          } else if (this._curStencilCompareMask.face !== face || this._curStencilCompareMask.reference !== reference || this._curStencilCompareMask.compareMask !== compareMask) {
            this._curStencilCompareMask.face = face;
            this._curStencilCompareMask.reference = reference;
            this._curStencilCompareMask.compareMask = compareMask;
            this._isStateValid = true;
          }
        }
        draw(inputAssembler) {
          const device = WebGPUDeviceManager.instance;
          if (this._type$ === CommandBufferType.PRIMARY && !this._isInRenderPass) {
            errorID(16328);
            return;
          }
          if (this._isStateValid) {
            this.bindStates();
          }
          const ia = inputAssembler;
          const iaData = ia.gpuInputAssembler;
          const nativeDevice = device;
          if (ia.indirectBuffer) {
            const indirectBuffer = iaData.gpuIndirectBuffer;
            if (nativeDevice.multiDrawIndirectSupport) ; else {
              var _iaData$gpuIndirectBu;
              const drawInfoCount = (_iaData$gpuIndirectBu = iaData.gpuIndirectBuffer) === null || _iaData$gpuIndirectBu === void 0 ? void 0 : _iaData$gpuIndirectBu.indirects.length;
              if (indirectBuffer.drawIndirectByIndex) {
                const drawFunc = passEncoder => {
                  const drawInfoSize = Object.keys(DrawInfo).length;
                  for (let i = 0; i < drawInfoCount; i++) {
                    passEncoder === null || passEncoder === void 0 ? void 0 : passEncoder.drawIndexedIndirect(indirectBuffer.gpuBuffer, indirectBuffer.gpuOffset + i * drawInfoSize);
                  }
                };
                this._renderPassFuncQueue.push(drawFunc);
              } else {
                const drawFunc = passEncoder => {
                  const drawInfoSize = Object.keys(DrawInfo).length;
                  for (let i = 0; i < drawInfoCount; i++) {
                    passEncoder === null || passEncoder === void 0 ? void 0 : passEncoder.drawIndirect(indirectBuffer.gpuBuffer, indirectBuffer.gpuOffset + i * drawInfoSize);
                  }
                };
                this._renderPassFuncQueue.push(drawFunc);
              }
            }
          } else {
            inputAssembler.instanceCount > 0 ? inputAssembler.instanceCount : 1;
            const drawByIndex = inputAssembler.indexBuffer && ia.indexCount > 0;
            if (drawByIndex) {
              const drawFunc = passEncoder => {
                const instanceCount = Math.max(ia.instanceCount, 1);
                passEncoder === null || passEncoder === void 0 ? void 0 : passEncoder.drawIndexed(ia.indexCount, instanceCount, ia.firstIndex, ia.firstVertex, ia.firstInstance);
              };
              this._renderPassFuncQueue.push(drawFunc);
            } else {
              const drawFunc = passEncoder => {
                const instanceCount = Math.max(ia.instanceCount, 1);
                passEncoder === null || passEncoder === void 0 ? void 0 : passEncoder.draw(ia.vertexCount, instanceCount, ia.firstVertex, ia.firstInstance);
              };
              this._renderPassFuncQueue.push(drawFunc);
            }
          }
          ++this._numDrawCalls$;
          this._numInstances$ += inputAssembler.instanceCount;
          const indexCount = inputAssembler.indexCount || inputAssembler.vertexCount;
          if (this._curGPUPipelineState) {
            const gpuPrimitive = this._curGPUPipelineState.gpuPrimitive;
            switch (gpuPrimitive) {
              case 'triangle-strip':
                this._numTris$ += (indexCount - 2) * Math.max(inputAssembler.instanceCount, 1);
                break;
              case 'triangle-list':
                {
                  this._numTris$ += indexCount / 3 * Math.max(inputAssembler.instanceCount, 1);
                  break;
                }
            }
          }
        }
        updateBuffer(buffer, data, offset, size) {
          if (this._type$ === CommandBufferType.PRIMARY && this._isInRenderPass) {
            errorID(16329);
            return;
          }
          const gpuBuffer = buffer.gpuBuffer;
          if (!gpuBuffer) {
            return;
          }
          this._webGPUAllocator.updateBufferCmdPool.alloc(WebGPUCmdUpdateBuffer);
          let buff = null;
          if (buffer.usage & BufferUsageBit.INDIRECT) {
            buff = data;
          } else {
            if (size !== undefined) ; else {
              data.byteLength;
            }
            buff = data;
          }
          const device = WebGPUDeviceManager.instance;
          const nativeDevice = device.nativeDevice;
          nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.queue.writeBuffer(gpuBuffer.gpuBuffer, gpuBuffer.gpuOffset, buff);
        }
        copyBuffersToTexture(buffers, texture, regions) {
          if (this._type$ === CommandBufferType.PRIMARY && this._isInRenderPass) {
            errorID(16330);
            return;
          }
          const gpuTexture = texture.gpuTexture;
          if (!gpuTexture) {
            return;
          }
          const cmd = this._webGPUAllocator.copyBufferToTextureCmdPool.alloc(WebGPUCmdCopyBufferToTexture);
          cmd.gpuTexture = gpuTexture;
          cmd.regions = regions;
          cmd.buffers = buffers;
          this.cmdPackage.copyBufferToTextureCmds.push(cmd);
          this.cmdPackage.cmds.push(WebGPUCmd.COPY_BUFFER_TO_TEXTURE);
        }
        execute(cmdBuffs, count) {
          for (let i = 0; i < count; ++i) {
            const WebGPUCmdBuff = cmdBuffs[i];
            const cmdPackage = WebGPUCmdBuff.cmdPackage;
            const rpLength = cmdPackage.beginRenderPassCmds.length;
            for (let c = 0; c < rpLength; ++c) {
              const cmd = cmdPackage.beginRenderPassCmds.array[c];
              ++cmd.refCount;
              this.cmdPackage.beginRenderPassCmds.push(cmd);
            }
            const bindStatesCmds = cmdPackage.bindStatesCmds;
            const stateCmdCount = bindStatesCmds.length;
            for (let c = 0; c < stateCmdCount; ++c) {
              const cmd = bindStatesCmds.array[c];
              ++cmd.refCount;
              this.cmdPackage.bindStatesCmds.push(cmd);
            }
            const drawCmds = cmdPackage.drawCmds;
            const drawCmdCount = drawCmds.length;
            for (let c = 0; c < drawCmdCount; ++c) {
              const cmd = drawCmds.array[c];
              ++cmd.refCount;
              this.cmdPackage.drawCmds.push(cmd);
            }
            const updateBufferCmdCount = cmdPackage.updateBufferCmds.length;
            for (let c = 0; c < updateBufferCmdCount; ++c) {
              const cmd = cmdPackage.updateBufferCmds.array[c];
              ++cmd.refCount;
              this.cmdPackage.updateBufferCmds.push(cmd);
            }
            const copyBufferTexCmdCount = cmdPackage.copyBufferToTextureCmds.length;
            for (let c = 0; c < copyBufferTexCmdCount; ++c) {
              const cmd = cmdPackage.copyBufferToTextureCmds.array[c];
              ++cmd.refCount;
              this.cmdPackage.copyBufferToTextureCmds.push(cmd);
            }
            this.cmdPackage.cmds.concat(cmdPackage.cmds.array);
            this._numDrawCalls$ += WebGPUCmdBuff._numDrawCalls$;
            this._numInstances$ += WebGPUCmdBuff._numInstances$;
            this._numTris$ += WebGPUCmdBuff._numTris$;
          }
        }
        bindStates() {
          var _currPipelineState, _this$_curGPUPipeline;
          if (!this._curGPUPipelineState) {
            return;
          }
          const gpuShader = this._curGPUPipelineState.gpuShader;
          const bindingMaps = gpuShader.bindings;
          let vertBinds = [];
          let fragBinds = [];
          for (const stage of gpuShader.gpuStages) {
            if (stage.type === ShaderStageFlagBit.VERTEX) {
              vertBinds = stage.bindings;
              stage.attrs;
            } else if (stage.type === ShaderStageFlagBit.FRAGMENT) {
              fragBinds = stage.bindings;
            }
          }
          const gpuPipelineLayout = this._curGPUPipelineState.gpuPipelineLayout;
          const wgpuPipLayout = (_currPipelineState = currPipelineState) === null || _currPipelineState === void 0 ? void 0 : _currPipelineState.pipelineLayout;
          let needFetchPipLayout = false;
          const descSize = descriptorSets.length;
          for (let i = 0; i < descSize; i++) {
            descriptorSets[i].prepare(i ? DescUpdateFrequency.NORMAL : DescUpdateFrequency.LOW, bindingMaps.get(i), vertBinds[i] || [], fragBinds[i] || []);
            const layout = descriptorSets[i].layout;
            const currGrpLayout = layout.gpuDescriptorSetLayout.bindGroupLayout;
            const notEqualLayout = gpuPipelineLayout.gpuBindGroupLayouts[i] !== currGrpLayout;
            if (layout.hasChanged || notEqualLayout) {
              if (notEqualLayout) {
                wgpuPipLayout.changeSetLayout(i, layout);
              }
              layout.resetChanged();
              needFetchPipLayout = true;
            }
          }
          if (needFetchPipLayout || !wgpuPipLayout.gpuPipelineLayout.nativePipelineLayout || this._curGPUPipelineState.pipelineState.layout !== gpuPipelineLayout.nativePipelineLayout) {
            var _this$_curWebGPUPipel;
            wgpuPipLayout.fetchPipelineLayout(false);
            (_this$_curWebGPUPipel = this._curWebGPUPipelineState) === null || _this$_curWebGPUPipel === void 0 ? void 0 : _this$_curWebGPUPipel.updatePipelineLayout();
            needFetchPipLayout = true;
          }
          this._curWebGPUPipelineState.prepare(this._curGPUInputAssembler, needFetchPipLayout);
          const wgpuPipeline = this._curGPUPipelineState.nativePipeline;
          const pplFunc = passEncoder => {
            passEncoder.setPipeline(wgpuPipeline);
          };
          this._renderPassFuncQueue.push(pplFunc);
          if ((_this$_curGPUPipeline = this._curGPUPipelineState.pipelineState) !== null && _this$_curGPUPipeline !== void 0 && _this$_curGPUPipeline.depthStencil) {
            const stencilRef = this._curGPUPipelineState.stencilRef;
            const stencilRefFunc = passEncoder => {
              passEncoder.setStencilReference(stencilRef);
            };
            this._renderPassFuncQueue.push(stencilRefFunc);
          }
          const currGPUDescSize = this._curGPUDescriptorSets.length;
          const wgpuBindGroups = new Array(currGPUDescSize);
          const wgpuDynOffsets = new Array(currGPUDescSize);
          for (let i = 0; i < currGPUDescSize; i++) {
            const curGpuDesc = this._curGPUDescriptorSets[i];
            wgpuBindGroups[i] = curGpuDesc.bindGroup;
            wgpuDynOffsets[i] = [...this._curDynamicOffsets[i]];
            if (!descriptorSets[i].dynamicOffsetCount) {
              wgpuDynOffsets[i] = [];
            } else if (descriptorSets[i] && descriptorSets[i].dynamicOffsetCount !== wgpuDynOffsets[i].length) {
              wgpuDynOffsets[i].length = descriptorSets[i].dynamicOffsetCount;
              for (let j = 0; j < descriptorSets[i].dynamicOffsetCount; j++) {
                if (!wgpuDynOffsets[i][j]) {
                  wgpuDynOffsets[i][j] = 0;
                }
              }
            }
          }
          const bgfunc = passEncoder => {
            const gpuBindGroupSize = wgpuBindGroups.length;
            for (let i = 0; i < gpuBindGroupSize; i++) {
              passEncoder.setBindGroup(i, wgpuBindGroups[i], wgpuDynOffsets[i]);
            }
          };
          this._renderPassFuncQueue.push(bgfunc);
          const ia = this._curGPUInputAssembler;
          const wgpuVertexBuffers = new Array(ia.gpuVertexBuffers.length);
          const gpuVertBuffSize = ia.gpuVertexBuffers.length;
          for (let i = 0; i < gpuVertBuffSize; i++) {
            wgpuVertexBuffers[i] = {
              slot: i,
              buffer: ia.gpuVertexBuffers[i].gpuBuffer,
              offset: ia.gpuVertexBuffers[i].gpuOffset
            };
          }
          const vbFunc = passEncoder => {
            const vertBuffSize = wgpuVertexBuffers.length;
            for (let i = 0; i < vertBuffSize; i++) {
              passEncoder.setVertexBuffer(wgpuVertexBuffers[i].slot, wgpuVertexBuffers[i].buffer, wgpuVertexBuffers[i].offset);
            }
          };
          this._renderPassFuncQueue.push(vbFunc);
          if (ia.gpuIndexBuffer) {
            const wgpuIndexBuffer = {
              indexType: ia.gpuIndexType,
              buffer: ia.gpuIndexBuffer.gpuBuffer,
              offset: ia.gpuIndexBuffer.gpuOffset,
              size: ia.gpuIndexBuffer.size
            };
            const ibFunc = passEncoder => {
              passEncoder.setIndexBuffer(wgpuIndexBuffer.buffer, wgpuIndexBuffer.indexType, wgpuIndexBuffer.offset, wgpuIndexBuffer.size);
            };
            this._renderPassFuncQueue.push(ibFunc);
          }
          const bcFunc = passEncoder => {
            passEncoder.setBlendConstant([this._curBlendConstants[0], this._curBlendConstants[1], this._curBlendConstants[2], this._curBlendConstants[3]]);
          };
          if (this._curBlendConstants.length) this._renderPassFuncQueue.push(bcFunc);
          this._isStateValid = false;
        }
      }

      class WebGPUFramebuffer extends Framebuffer {
        constructor(...args) {
          super(...args);
          this._gpuFramebuffer = null;
        }
        get gpuFramebuffer() {
          return this._gpuFramebuffer;
        }
        initialize(info) {
          this._renderPass$ = info.renderPass;
          this._colorTextures$ = info.colorTextures || [];
          this._depthStencilTexture$ = info.depthStencilTexture || null;
          const gpuColorTextures = [];
          let isOffscreen = true;
          const colorTexSize = info.colorTextures.length;
          for (let i = 0; i < colorTexSize; i++) {
            const colorTexture = info.colorTextures[i];
            if (colorTexture) {
              const gpuTex = colorTexture.gpuTexture;
              gpuColorTextures.push(gpuTex);
              if (gpuTex.isSwapchainTexture) {
                isOffscreen = false;
              }
            }
          }
          let gpuDepthStencilTexture = null;
          if (info.depthStencilTexture) {
            gpuDepthStencilTexture = info.depthStencilTexture.gpuTexture;
          }
          let width = Number.MAX_SAFE_INTEGER;
          let height = Number.MAX_SAFE_INTEGER;
          this._gpuFramebuffer = {
            gpuRenderPass: info.renderPass.gpuRenderPass,
            gpuColorTextures,
            gpuDepthStencilTexture,
            gpuFramebuffer: null,
            isOffscreen,
            get width() {
              if (this.gpuColorTextures.length > 0) {
                return this.gpuColorTextures[0].width;
              } else if (this.gpuDepthStencilTexture) {
                return this.gpuDepthStencilTexture.width;
              }
              return width;
            },
            set width(val) {
              width = val;
            },
            get height() {
              if (this.gpuColorTextures.length > 0) {
                return this.gpuColorTextures[0].height;
              } else if (this.gpuDepthStencilTexture) {
                return this.gpuDepthStencilTexture.height;
              }
              return height;
            },
            set height(val) {
              height = val;
            }
          };
          this._width$ = this._gpuFramebuffer.width;
          this._height$ = this._gpuFramebuffer.height;
        }
        destroy() {
          if (this._gpuFramebuffer) {
            this._gpuFramebuffer = null;
          }
        }
      }

      class WebGPUInputAssembler extends InputAssembler {
        constructor(...args) {
          super(...args);
          this._gpuInputAssembler = null;
        }
        get gpuInputAssembler() {
          return this._gpuInputAssembler;
        }
        initialize(info) {
          if (info.vertexBuffers.length === 0) {
            errorID(16331);
            return;
          }
          this._attributes$ = info.attributes;
          this._attributesHash$ = this.computeAttributesHash$();
          this._vertexBuffers$ = info.vertexBuffers;
          if (info.indexBuffer) {
            this._indexBuffer$ = info.indexBuffer;
            this.drawInfo.indexCount = this._indexBuffer$.size / this._indexBuffer$.stride;
            this.drawInfo.firstIndex = 0;
          } else {
            const vertBuff = this._vertexBuffers$[0];
            this.drawInfo.vertexCount = vertBuff.size / vertBuff.stride;
            this.drawInfo.firstVertex = 0;
            this.drawInfo.vertexOffset = 0;
          }
          this._drawInfo$.instanceCount = 0;
          this._drawInfo$.firstInstance = 0;
          this._indirectBuffer$ = info.indirectBuffer || null;
          const vertBuffSize = info.vertexBuffers.length;
          const gpuVertexBuffers = new Array(vertBuffSize);
          for (let i = 0; i < vertBuffSize; ++i) {
            const vb = info.vertexBuffers[i];
            if (vb.gpuBuffer) {
              gpuVertexBuffers[i] = vb.gpuBuffer;
            }
          }
          let gpuIndexBuffer = null;
          let gpuIndexType = 'uint16';
          if (info.indexBuffer) {
            gpuIndexBuffer = info.indexBuffer.gpuBuffer;
            if (gpuIndexBuffer) {
              switch (gpuIndexBuffer.stride) {
                case 2:
                  gpuIndexType = 'uint16';
                  break;
                case 4:
                  gpuIndexType = 'uint32';
                  break;
                default:
                  {
                    errorID(16332);
                  }
              }
            }
          }
          let gpuIndirectBuffer = null;
          if (info.indirectBuffer) {
            gpuIndirectBuffer = info.indirectBuffer.gpuBuffer;
          }
          this._gpuInputAssembler = {
            attributes: info.attributes,
            gpuVertexBuffers,
            gpuIndexBuffer,
            gpuIndirectBuffer,
            gpuAttribs: [],
            gpuIndexType
          };
          WebGPUCmdFuncCreateInputAssember(WebGPUDeviceManager.instance, this._gpuInputAssembler);
        }
        destroy() {
          const WebGPUDev = WebGPUDeviceManager.instance;
          if (this._gpuInputAssembler) {
            WebGPUCmdFuncDestroyInputAssembler(WebGPUDev, this._gpuInputAssembler);
          }
          this._gpuInputAssembler = null;
        }
      }

      class WebGPUPipelineLayout extends PipelineLayout {
        constructor(...args) {
          super(...args);
          this._gpuPipelineLayout = null;
          this._nativePipelineLayout = void 0;
          this._bindGrpLayouts = [];
        }
        get gpuPipelineLayout() {
          return this._gpuPipelineLayout;
        }
        fetchPipelineLayout(resetAll = true) {
          const gpuPipelineLayout = this._gpuPipelineLayout;
          if (resetAll) {
            gpuPipelineLayout.gpuSetLayouts.length = 0;
            gpuPipelineLayout.dynamicOffsetIndices.length = 0;
          }
          const webGPUDevice = WebGPUDeviceManager.instance;
          const nativeDevice = webGPUDevice.nativeDevice;
          this._bindGrpLayouts.length = 0;
          const setLayoutSize = this._setLayouts$.length;
          for (let i = 0; i < setLayoutSize; i++) {
            const setLayout = this._setLayouts$[i];
            const bindGroupLayout = setLayout.gpuDescriptorSetLayout.bindGroupLayout;
            if (bindGroupLayout) {
              if (resetAll) {
                const dynamicBindings = setLayout.gpuDescriptorSetLayout.dynamicBindings;
                const indices = Array(setLayout.bindingIndices.length).fill(-1);
                const dynBindSize = dynamicBindings.length;
                for (let j = 0; j < dynBindSize; j++) {
                  const binding = dynamicBindings[j];
                  if (indices[binding] < 0) indices[binding] = gpuPipelineLayout.dynamicOffsetCount + j;
                }
                gpuPipelineLayout.gpuSetLayouts.push(setLayout.gpuDescriptorSetLayout);
                gpuPipelineLayout.dynamicOffsetIndices.push(indices);
                gpuPipelineLayout.dynamicOffsetCount += dynBindSize;
              }
              this._bindGrpLayouts[i] = bindGroupLayout;
            }
          }
          this._nativePipelineLayout = nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.createPipelineLayout({
            bindGroupLayouts: this._bindGrpLayouts
          });
          return this._nativePipelineLayout;
        }
        initialize(info) {
          Array.prototype.push.apply(this._setLayouts$, info.setLayouts);
          const dynamicOffsetIndices = [];
          const gpuSetLayouts = [];
          const dynamicOffsetCount = 0;
          const that = this;
          this._gpuPipelineLayout = {
            setLayouts: this._setLayouts$,
            gpuSetLayouts,
            dynamicOffsetIndices,
            dynamicOffsetCount,
            gpuBindGroupLayouts: this._bindGrpLayouts,
            get nativePipelineLayout() {
              return that._nativePipelineLayout;
            }
          };
          this.fetchPipelineLayout();
          return true;
        }
        changeSetLayout(idx, setLayout) {
          this._setLayouts$[idx] = setLayout;
        }
        destroy() {
          this._setLayouts$.length = 0;
        }
      }

      const WebPUPrimitives = ['point-list', 'line-list', 'line-strip', 'line-strip', 'line-list', 'line-strip', 'line-list', 'triangle-list', 'triangle-strip', 'triangle-strip', 'triangle-list', 'triangle-strip', 'triangle-strip', 'triangle-strip'];
      class WebGPUPipelineState extends PipelineState {
        constructor(...args) {
          super(...args);
          this._gpuPipelineState = null;
          this._locations = new Map();
        }
        get gpuPipelineState() {
          return this._gpuPipelineState;
        }
        initialize(info) {
          this._primitive$ = info.primitive;
          this._shader$ = info.shader;
          this._pipelineLayout$ = info.pipelineLayout;
          this._rs$ = info.rasterizerState;
          this._dss$ = info.depthStencilState;
          this._bs$ = info.blendState;
          this._is$ = info.inputState;
          this._renderPass$ = info.renderPass;
          this._dynamicStates$ = info.dynamicStates;
          const dynamicStates = [];
          for (let i = 0; i < 31; i++) {
            if (this._dynamicStates$ & 1 << i) {
              dynamicStates.push(1 << i);
            }
          }
          const colorAttachments = this._renderPass$.colorAttachments;
          const colorDescs = [];
          const colAttachmentSize = colorAttachments.length;
          for (let i = 0; i < colAttachmentSize; i++) {
            const colDesc = {
              format: GFXFormatToWGPUFormat(colorAttachments[i].format),
              writeMask: WebGPUBlendMask(this._bs$.targets[i].blendColorMask)
            };
            if (this._bs$.targets[i].blend) {
              colDesc.blend = {
                color: {
                  dstFactor: WebGPUBlendFactors[this._bs$.targets[i].blendDst],
                  operation: WebGPUBlendOps[this._bs$.targets[i].blendEq === BlendOp.MAX ? BlendOp.ADD : this._bs$.targets[i].blendEq],
                  srcFactor: WebGPUBlendFactors[this._bs$.targets[i].blendSrc]
                },
                alpha: {
                  dstFactor: WebGPUBlendFactors[this._bs$.targets[i].blendDstAlpha],
                  operation: WebGPUBlendOps[this._bs$.targets[i].blendAlphaEq === BlendOp.MAX ? BlendOp.ADD : this._bs$.targets[i].blendAlphaEq],
                  srcFactor: WebGPUBlendFactors[this._bs$.targets[i].blendSrcAlpha]
                }
              };
            }
            colorDescs.push(colDesc);
          }
          let vertexStage;
          let fragmentStage;
          const shaderStages = this._shader$.gpuShader.gpuStages;
          const stageSize = shaderStages.length;
          for (let i = 0; i < stageSize; i++) {
            if (shaderStages[i].type === ShaderStageFlagBit.VERTEX) {
              vertexStage = shaderStages[i].gpuShader;
            }
            if (shaderStages[i].type === ShaderStageFlagBit.FRAGMENT) {
              fragmentStage = shaderStages[i].gpuShader;
            }
          }
          const gpuShader = info.shader;
          const shaderAttrs = gpuShader.attributes;
          const attrsSize = shaderAttrs.length;
          for (let i = 0; i < attrsSize; i++) {
            this._locations.set(shaderAttrs[i].name, shaderAttrs[i].location);
          }
          const stripTopology = info.primitive === PrimitiveMode.LINE_STRIP || info.primitive === PrimitiveMode.TRIANGLE_STRIP;
          const renderPplDesc = {
            layout: 'auto',
            vertex: {
              module: vertexStage.module,
              entryPoint: 'main',
              buffers: []
            },
            primitive: {
              topology: WebPUPrimitives[info.primitive],
              frontFace: this._rs$.isFrontFaceCCW ? 'ccw' : 'cw',
              cullMode: this._rs$.cullMode === CullMode.NONE ? 'none' : this._rs$.cullMode === CullMode.FRONT ? 'front' : 'back'
            },
            fragment: {
              module: fragmentStage.module,
              entryPoint: 'main',
              targets: colorDescs
            }
          };
          if (stripTopology) renderPplDesc.primitive.stripIndexFormat = 'uint16';
          let stencilRef = 0;
          if (this._renderPass$.depthStencilAttachment) {
            const dssDesc = {};
            dssDesc.format = GFXFormatToWGPUFormat(this._renderPass$.depthStencilAttachment.format);
            dssDesc.depthWriteEnabled = this._dss$.depthWrite;
            dssDesc.depthCompare = this._dss$.depthTest ? WebGPUCompereFunc[this._dss$.depthFunc] : 'always';
            let stencilReadMask = 0;
            let stencilWriteMask = 0;
            if (this._dss$.stencilTestFront) {
              dssDesc.stencilFront = {
                compare: WebGPUCompereFunc[this._dss$.stencilFuncFront],
                depthFailOp: WebGPUStencilOp[this._dss$.stencilZFailOpFront],
                passOp: WebGPUStencilOp[this._dss$.stencilPassOpFront],
                failOp: WebGPUStencilOp[this._dss$.stencilFailOpFront]
              };
              stencilReadMask |= this._dss$.stencilReadMaskFront;
              stencilWriteMask |= this._dss$.stencilWriteMaskFront;
              stencilRef |= this._dss$.stencilRefFront;
            }
            if (this._dss$.stencilTestBack) {
              dssDesc.stencilBack = {
                compare: WebGPUCompereFunc[this._dss$.stencilFuncBack],
                depthFailOp: WebGPUStencilOp[this._dss$.stencilZFailOpBack],
                passOp: WebGPUStencilOp[this._dss$.stencilPassOpBack],
                failOp: WebGPUStencilOp[this._dss$.stencilFailOpBack]
              };
              stencilReadMask |= this._dss$.stencilReadMaskBack;
              stencilWriteMask |= this._dss$.stencilWriteMaskBack;
              stencilRef |= this._dss$.stencilRefBack;
            }
            dssDesc.stencilReadMask = stencilReadMask;
            dssDesc.stencilWriteMask = stencilWriteMask;
            dssDesc.depthBias = this._rs$.depthBias;
            dssDesc.depthBiasSlopeScale = this._rs$.depthBiasSlop;
            dssDesc.depthBiasClamp = this._rs$.depthBiasClamp;
            renderPplDesc.depthStencil = dssDesc;
          }
          this._gpuPipelineState = {
            gpuPrimitive: WebPUPrimitives[info.primitive],
            gpuShader: gpuShader.gpuShader,
            gpuPipelineLayout: info.pipelineLayout.gpuPipelineLayout,
            rs: info.rasterizerState,
            dss: info.depthStencilState,
            stencilRef,
            bs: info.blendState,
            gpuRenderPass: info.renderPass.gpuRenderPass,
            dynamicStates,
            pipelineState: renderPplDesc,
            nativePipeline: undefined
          };
        }
        _getShaderLocation(name) {
          return this._locations.get(name);
        }
        updatePipelineLayout() {
          if (this._gpuPipelineState && this._gpuPipelineState.pipelineState) {
            this._gpuPipelineState.pipelineState.layout = this._pipelineLayout$.gpuPipelineLayout.nativePipelineLayout;
          }
        }
        prepare(ia, forceUpdate = false) {
          if (this._gpuPipelineState.nativePipeline && !forceUpdate) {
            return;
          }
          const gpuShader = this.shader;
          const shaderAttrs = gpuShader.attributes;
          const pipelineState = this._gpuPipelineState.pipelineState;
          const vertexAttrs = [];
          const emptyPushAttr = [];
          const streamCount = ia.gpuVertexBuffers.length;
          for (let i = 0; i < streamCount; i++) {
            const currBufferLayout = {
              arrayStride: 0,
              attributes: []
            };
            const currAttrs = [];
            const shaderAttrSize = shaderAttrs.length;
            for (let j = 0; j < shaderAttrSize; j++) {
              const shaderAttr = shaderAttrs[j];
              let hasAttr = false;
              const gpuAttrSize = ia.gpuAttribs.length;
              for (let k = 0; k < gpuAttrSize; k++) {
                const gpuAttr = ia.gpuAttribs[k];
                const attr = ia.attributes[k];
                if (attr.name === shaderAttr.name) {
                  hasAttr = true;
                  const loc = shaderAttr.location;
                  if (attr.stream === i) {
                    currBufferLayout.arrayStride = gpuAttr.stride;
                    currBufferLayout.stepMode = attr.isInstanced ? 'instance' : 'vertex';
                    const attrLayout = {
                      format: GFXFormatToWGPUVertexFormat(attr.format),
                      offset: gpuAttr.offset,
                      shaderLocation: loc
                    };
                    currAttrs.push(attrLayout);
                  }
                  break;
                }
              }
              const format = shaderAttr.format;
              if (!hasAttr && !emptyPushAttr.includes(shaderAttr.name) && FormatInfos[format].size <= ia.gpuVertexBuffers[i].stride) {
                emptyPushAttr.push(shaderAttr.name);
                const attrLayout = {
                  format: GFXFormatToWGPUVertexFormat(format),
                  offset: 0,
                  shaderLocation: shaderAttr.location
                };
                currAttrs.push(attrLayout);
              }
            }
            if (currAttrs.length) {
              currBufferLayout.attributes = currAttrs;
              vertexAttrs.push(currBufferLayout);
            }
          }
          pipelineState.vertex.buffers = vertexAttrs;
          const webgpuDevice = WebGPUDeviceManager.instance;
          const nativeDevice = webgpuDevice.nativeDevice;
          const nativePipeline = nativeDevice === null || nativeDevice === void 0 ? void 0 : nativeDevice.createRenderPipeline(pipelineState);
          this._gpuPipelineState.nativePipeline = nativePipeline;
        }
        destroy() {
          this._gpuPipelineState = null;
        }
      }

      class WebGPUQueue extends Queue {
        constructor(...args) {
          super(...args);
          this.numDrawCalls = 0;
          this.numInstances = 0;
          this.numTris = 0;
          this._nativeQueue = null;
          this._isAsync = false;
        }
        initialize(info) {
          this._type$ = info.type;
          return true;
        }
        destroy() {}
        submit(cmdBuffs) {
          if (!this._isAsync) {
            const cmdBuffSize = cmdBuffs.length;
            for (let i = 0; i < cmdBuffSize; i++) {
              const cmdBuff = cmdBuffs[i];
              this.numDrawCalls += cmdBuff.numDrawCalls;
              this.numInstances += cmdBuff.numInstances;
              this.numTris += cmdBuff.numTris;
            }
          }
        }
        clear() {
          this.numDrawCalls = 0;
          this.numInstances = 0;
          this.numTris = 0;
        }
      }

      class WebGPURenderPass extends RenderPass {
        constructor(...args) {
          super(...args);
          this._gpuRenderPass = null;
        }
        get gpuRenderPass() {
          return this._gpuRenderPass;
        }
        _generateColorAttachment(colorAttachment) {
          return {
            view: {},
            loadOp: colorAttachment.loadOp === LoadOp.LOAD ? 'load' : 'clear',
            storeOp: colorAttachment.storeOp === StoreOp.STORE ? 'store' : 'discard'
          };
        }
        _generateDSAttachment(dsAttachment) {
          const depthStencilDescriptor = {};
          depthStencilDescriptor.depthClearValue = 1.0;
          depthStencilDescriptor.depthLoadOp = dsAttachment.depthLoadOp === LoadOp.CLEAR ? 'clear' : 'load';
          depthStencilDescriptor.depthStoreOp = dsAttachment.depthStoreOp === StoreOp.STORE ? 'store' : 'discard';
          depthStencilDescriptor.stencilClearValue = 0.0;
          depthStencilDescriptor.stencilLoadOp = dsAttachment.stencilLoadOp === LoadOp.CLEAR ? 'clear' : 'load';
          depthStencilDescriptor.stencilStoreOp = dsAttachment.stencilStoreOp === StoreOp.STORE ? 'store' : 'discard';
          depthStencilDescriptor.view = {};
          return depthStencilDescriptor;
        }
        initialize(info) {
          this._colorInfos$ = info.colorAttachments;
          this._depthStencilInfo$ = info.depthStencilAttachment;
          this._subpasses$ = info.subpasses;
          const colorDescriptions = [];
          const originalColorDesc = [];
          for (const attachment of info.colorAttachments) {
            originalColorDesc[colorDescriptions.length] = this._generateColorAttachment(attachment);
            colorDescriptions[colorDescriptions.length] = this._generateColorAttachment(attachment);
          }
          const renderPassDesc = {
            colorAttachments: colorDescriptions
          };
          const originalRPDesc = {
            colorAttachments: originalColorDesc
          };
          if (info.depthStencilAttachment) {
            if (info.depthStencilAttachment.format === Format.UNKNOWN) info.depthStencilAttachment.format = Format.DEPTH_STENCIL;
            const depthStencilDescriptor = this._generateDSAttachment(info.depthStencilAttachment);
            const originalDepthStencilDesc = this._generateDSAttachment(info.depthStencilAttachment);
            renderPassDesc.depthStencilAttachment = depthStencilDescriptor;
            originalRPDesc.depthStencilAttachment = originalDepthStencilDesc;
          }
          this._gpuRenderPass = {
            colorAttachments: this._colorInfos$,
            depthStencilAttachment: this._depthStencilInfo$,
            nativeRenderPass: renderPassDesc,
            originalRP: originalRPDesc
          };
        }
        destroy() {
          this._gpuRenderPass = null;
        }
      }

      class WebGPUShader extends Shader {
        constructor(...args) {
          super(...args);
          this._gpuShader = null;
        }
        get gpuShader() {
          return this._gpuShader;
        }
        initialize(info) {
          this._name$ = info.name;
          this._stages$ = info.stages;
          this._attributes$ = info.attributes;
          this._blocks$ = info.blocks;
          this._samplers$ = info.samplers;
          const stageSize = info.stages.length;
          this._gpuShader = {
            name: info.name,
            blocks: info.blocks.slice(),
            samplers: info.samplers,
            gpuStages: new Array(stageSize),
            gpuProgram: null,
            gpuInputs: [],
            gpuUniforms: [],
            gpuBlocks: [],
            gpuSamplers: [],
            bindings: new Map()
          };
          for (let i = 0; i < stageSize; ++i) {
            const stage = info.stages[i];
            this._gpuShader.gpuStages[i] = {
              type: stage.stage,
              source: stage.source,
              gpuShader: null,
              bindings: [],
              attrs: new Map()
            };
          }
          const device = WebGPUDeviceManager.instance;
          WebGPUCmdFuncCreateGPUShader(device, this._gpuShader);
        }
        destroy() {
          if (!this._gpuShader) {
            return;
          }
          const device = WebGPUDeviceManager.instance;
          WebGPUCmdFuncDestroyShader(device, this._gpuShader);
          this._gpuShader = null;
        }
      }

      class WebGPUStateCache {
        constructor() {
          this.gpuArrayBuffer = null;
          this.gpuElementArrayBuffer = null;
          this.gpuUniformBuffer = null;
          this.gpuBindUBOs = [];
          this.gpuBindUBOOffsets = [];
          this.texUnit = 0;
          this.gpuTexUnits = [];
          this.gpuSamplerUnits = [];
          this.gpuFramebuffer = null;
          this.gpuReadFramebuffer = null;
          this.gpuInputAssembler = null;
          this.viewport = new Viewport();
          this.scissorRect = new Rect(0, 0, 0, 0);
          this.rs = new RasterizerState();
          this.dss = new DepthStencilState();
          this.bs = new BlendState();
          this.gpuEnabledAttribLocs = [];
          this.gpuCurrentAttribLocs = [];
          this.texUnitCacheMap = {};
        }
        initialize(texUnit, bufferBindings, vertexAttributes) {
          for (let i = 0; i < texUnit; ++i) this.gpuTexUnits.push({
            gpuTexture: null
          });
          this.gpuSamplerUnits.length = texUnit;
          this.gpuSamplerUnits.fill(null);
          this.gpuBindUBOs.length = bufferBindings;
          this.gpuBindUBOs.fill(null);
          this.gpuBindUBOOffsets.length = bufferBindings;
          this.gpuBindUBOOffsets.fill(0);
          this.gpuEnabledAttribLocs.length = vertexAttributes;
          this.gpuEnabledAttribLocs.fill(false);
          this.gpuCurrentAttribLocs.length = vertexAttributes;
          this.gpuCurrentAttribLocs.fill(false);
        }
      }

      class WebGPUCommandPool {
        constructor(Clazz, count) {
          this._frees = void 0;
          this._freeIdx = 0;
          this._freeCmds = void 0;
          this._frees = new Array(count);
          this._freeCmds = new CachedArray(count);
          for (let i = 0; i < count; ++i) {
            this._frees[i] = new Clazz();
          }
          this._freeIdx = count - 1;
        }
        alloc(Clazz) {
          if (this._freeIdx < 0) {
            const size = this._frees.length * 2;
            const temp = this._frees;
            this._frees = new Array(size);
            const increase = size - temp.length;
            for (let i = 0; i < increase; ++i) {
              this._frees[i] = new Clazz();
            }
            for (let i = increase, j = 0; i < size; ++i, ++j) {
              this._frees[i] = temp[j];
            }
            this._freeIdx += increase;
          }
          const cmd = this._frees[this._freeIdx];
          this._frees[this._freeIdx--] = null;
          ++cmd.refCount;
          return cmd;
        }
        free(cmd) {
          if (--cmd.refCount === 0) {
            this._freeCmds.push(cmd);
          }
        }
        freeCmds(cmds) {
          const cmdLength = cmds.length;
          for (let i = 0; i < cmdLength; ++i) {
            if (--cmds.array[i].refCount === 0) {
              this._freeCmds.push(cmds.array[i]);
            }
          }
        }
        release() {
          const freeCmdLength = this._freeCmds.length;
          for (let i = 0; i < freeCmdLength; ++i) {
            const cmd = this._freeCmds.array[i];
            cmd.clear();
            this._frees[++this._freeIdx] = cmd;
          }
          this._freeCmds.clear();
        }
      }
      class WebGPUCommandAllocator {
        constructor() {
          this.beginRenderPassCmdPool = void 0;
          this.bindStatesCmdPool = void 0;
          this.drawCmdPool = void 0;
          this.updateBufferCmdPool = void 0;
          this.copyBufferToTextureCmdPool = void 0;
          this.beginRenderPassCmdPool = new WebGPUCommandPool(WebGPUCmdBeginRenderPass, 1);
          this.bindStatesCmdPool = new WebGPUCommandPool(WebGPUCmdBindStates, 1);
          this.drawCmdPool = new WebGPUCommandPool(WebGPUCmdDraw, 1);
          this.updateBufferCmdPool = new WebGPUCommandPool(WebGPUCmdUpdateBuffer, 1);
          this.copyBufferToTextureCmdPool = new WebGPUCommandPool(WebGPUCmdCopyBufferToTexture, 1);
        }
        clearCmds(cmdPackage) {
          if (cmdPackage.beginRenderPassCmds.length) {
            this.beginRenderPassCmdPool.freeCmds(cmdPackage.beginRenderPassCmds);
            cmdPackage.beginRenderPassCmds.clear();
          }
          if (cmdPackage.bindStatesCmds.length) {
            this.bindStatesCmdPool.freeCmds(cmdPackage.bindStatesCmds);
            cmdPackage.bindStatesCmds.clear();
          }
          if (cmdPackage.drawCmds.length) {
            this.drawCmdPool.freeCmds(cmdPackage.drawCmds);
            cmdPackage.drawCmds.clear();
          }
          if (cmdPackage.updateBufferCmds.length) {
            this.updateBufferCmdPool.freeCmds(cmdPackage.updateBufferCmds);
            cmdPackage.updateBufferCmds.clear();
          }
          if (cmdPackage.copyBufferToTextureCmds.length) {
            this.copyBufferToTextureCmdPool.freeCmds(cmdPackage.copyBufferToTextureCmds);
            cmdPackage.copyBufferToTextureCmds.clear();
          }
          cmdPackage.cmds.clear();
        }
        releaseCmds() {
          this.beginRenderPassCmdPool.release();
          this.bindStatesCmdPool.release();
          this.drawCmdPool.release();
          this.updateBufferCmdPool.release();
          this.copyBufferToTextureCmdPool.release();
        }
      }

      class IWebGPUBlitManager {
        get srcFramebuffer() {
          return this._srcFramebuffer;
        }
        get dstFramebuffer() {
          return this._dstFramebuffer;
        }
        constructor() {
          this._srcFramebuffer = null;
          this._dstFramebuffer = null;
        }
        destroy() {}
      }

      class WebGPUSwapchain extends Swapchain {
        constructor(...args) {
          super(...args);
          this.nullTex2D = null;
          this.nullTexCube = null;
          this._canvas = null;
          this._blitManager = null;
          this._webGPUDeviceLostHandler = null;
        }
        get blitManager() {
          return this._blitManager;
        }
        initialize(info) {
          this._canvas = info.windowHandle;
          const {
            width,
            height
          } = info;
          this._canvas.width = width;
          this._canvas.height = height;
          this._webGPUDeviceLostHandler = this._onWebGPUDeviceLost.bind(this);
          const device = WebGPUDeviceManager.instance;
          const nativeDevice = device.nativeDevice;
          nativeDevice.lost.then(this._webGPUDeviceLostHandler).catch(reasons => {});
          const capabilities = device.capabilities;
          device.stateCache.initialize(capabilities.maxTextureUnits, capabilities.maxUniformBufferBindings, capabilities.maxVertexAttributes);
          this._createTexture(width, height);
          this._depthStencilTexture$ = this._createDepthStencilTexture(width, height);
          this.nullTex2D = device.createTexture(new TextureInfo(TextureType.TEX2D, TextureUsageBit.SAMPLED, Format.RGBA8, 2, 2, TextureFlagBit.NONE));
          this.nullTexCube = device.createTexture(new TextureInfo(TextureType.CUBE, TextureUsageBit.SAMPLED, Format.RGBA8, 2, 2, TextureFlagBit.NONE, 6));
          const nullTexRegion = new BufferTextureCopy();
          nullTexRegion.texExtent.width = 2;
          nullTexRegion.texExtent.height = 2;
          const nullTexBuff = new Uint8Array(this.nullTex2D.size);
          nullTexBuff.fill(0);
          device.copyBuffersToTexture([nullTexBuff], this.nullTex2D, [nullTexRegion]);
          nullTexRegion.texSubres.layerCount = 6;
          device.copyBuffersToTexture([nullTexBuff, nullTexBuff, nullTexBuff, nullTexBuff, nullTexBuff, nullTexBuff], this.nullTexCube, [nullTexRegion]);
          this._blitManager = new IWebGPUBlitManager();
        }
        resize(width, height, surfaceTransform) {
          const device = WebGPUDeviceManager.instance.nativeDevice;
          width = Math.max(1, Math.min(width, device.limits.maxTextureDimension2D));
          height = Math.max(1, Math.min(height, device.limits.maxTextureDimension2D));
          if (this._colorTexture$.width !== width || this._colorTexture$.height !== height) {
            debug(`Resizing swapchain: ${width}x${height}`);
            this._canvas.width = width;
            this._canvas.height = height;
            this._colorTexture$.resize(width, height);
            this._depthStencilTexture$.resize(width, height);
          }
        }
        destroy() {
          if (this._canvas && this._webGPUDeviceLostHandler) {
            this._webGPUDeviceLostHandler = null;
          }
          if (this.nullTex2D) {
            this.nullTex2D.destroy();
            this.nullTex2D = null;
          }
          if (this.nullTexCube) {
            this.nullTexCube.destroy();
            this.nullTexCube = null;
          }
          if (this._blitManager) {
            this._blitManager.destroy();
            this._blitManager = null;
          }
          this._canvas = null;
        }
        get colorTexture() {
          this._colorTexture$.gpuTexture.gpuTexture = WebGPUDeviceManager.instance.context.getCurrentTexture();
          return this._colorTexture$;
        }
        get colorGPUTexture() {
          this._colorTexture$.gpuTexture.gpuTexture = WebGPUDeviceManager.instance.context.getCurrentTexture();
          return this._colorTexture$.gpuTexture.gpuTexture;
        }
        get colorGPUTextureView() {
          this._colorTexture$.gpuTexture.gpuTexture = WebGPUDeviceManager.instance.context.getCurrentTexture();
          return this._colorTexture$.gpuTexture.gpuTexture.createView();
        }
        get depthStencilTexture() {
          return this._depthStencilTexture$;
        }
        get gpuDepthStencilTexture() {
          return this._depthStencilTexture$.gpuTexture.gpuTexture;
        }
        get gpuDepthStencilTextureView() {
          return this._depthStencilTexture$.gpuTexture.gpuTexture.createView();
        }
        _createTexture(width, height) {
          const device = WebGPUDeviceManager.instance;
          const gfxSwapchainFormat = device.swapchainFormat;
          const swapchainFormat = GFXFormatToWGPUFormat(gfxSwapchainFormat);
          if (!this._colorTexture$) {
            const nativeDevice = device.nativeDevice;
            const gpuConfig = {
              device: nativeDevice,
              format: swapchainFormat,
              alphaMode: 'opaque'
            };
            device.gpuConfig = gpuConfig;
            device.context.configure(gpuConfig);
          }
          this._colorTexture$ = new WebGPUTexture();
          this._colorTexture$.initAsSwapchainTexture({
            swapchain: this,
            format: gfxSwapchainFormat,
            width,
            height
          });
          this._colorTexture$.gpuTexture.gpuTexture = device.context.getCurrentTexture();
          return this._colorTexture$;
        }
        _createDepthStencilTexture(width, height) {
          const device = WebGPUDeviceManager.instance;
          const depthInfo = new TextureInfo(TextureType.TEX2D, TextureUsageBit.DEPTH_STENCIL_ATTACHMENT | TextureUsageBit.SAMPLED, Format.DEPTH_STENCIL, width, height);
          const depthTexture = device.createTexture(depthInfo);
          return depthTexture;
        }
        _onWebGPUDeviceLost(info) {
          warnID(11000);
          warn('webgpu device lost');
        }
      }

      class WebGPUDevice extends Device {
        constructor(...args) {
          super(...args);
          this.stateCache = new WebGPUStateCache();
          this.cmdAllocator = new WebGPUCommandAllocator();
          this.nullTex2D = null;
          this.nullTexCube = null;
          this.defaultResource = new DefaultResources();
          this._adapter = null;
          this._device = null;
          this._context = null;
          this._swapchain = null;
          this._glslang = void 0;
          this._twgsl = void 0;
          this._bindingMappings = null;
          this._multiDrawIndirect = false;
          this._gpuConfig = null;
          this._textureExclusive = new Array(Format.COUNT);
        }
        createSwapchain(info) {
          const swapchain = new WebGPUSwapchain();
          this._swapchain = swapchain;
          swapchain.initialize(info);
          return swapchain;
        }
        getSampler(info) {
          const hash = Sampler.computeHash(info);
          if (!this._samplers$.has(hash)) {
            this._samplers$.set(hash, new WebGPUSampler(info, hash));
          }
          return this._samplers$.get(hash);
        }
        getSwapchains() {
          return [this._swapchain];
        }
        getGeneralBarrier(info) {
          const hash = GeneralBarrier.computeHash(info);
          if (!this._generalBarrierss$.has(hash)) {
            this._generalBarrierss$.set(hash, new GeneralBarrier(info, hash));
          }
          return this._generalBarrierss$.get(hash);
        }
        getTextureBarrier(info) {
          const hash = TextureBarrier.computeHash(info);
          if (!this._textureBarriers$.has(hash)) {
            this._textureBarriers$.set(hash, new TextureBarrier(info, hash));
          }
          return this._textureBarriers$.get(hash);
        }
        getBufferBarrier(info) {
          const hash = BufferBarrier.computeHash(info);
          if (!this._bufferBarriers$.has(hash)) {
            this._bufferBarriers$.set(hash, new BufferBarrier(info, hash));
          }
          return this._bufferBarriers$.get(hash);
        }
        async copyTextureToBuffers(texture, buffers, regions) {
          await WebGPUCmdFuncCopyTextureToBuffer(this, texture.gpuTexture, buffers, regions);
        }
        flushCommands(cmdBuffs) {}
        get isPremultipliedAlpha() {
          if (!this._gpuConfig) {
            return false;
          }
          return this._gpuConfig.alphaMode === 'premultiplied';
        }
        get multiDrawIndirectSupport() {
          return this._multiDrawIndirect;
        }
        get bindingMappings() {
          return this._bindingMappings;
        }
        get context() {
          return this._context;
        }
        async initialize(info) {
          WebGPUDeviceManager.setInstance(this);
          return this.initDevice(info);
        }
        set gpuConfig(config) {
          this._gpuConfig = config;
        }
        get gpuConfig() {
          return this._gpuConfig;
        }
        initFormatFeatures(exts) {
          this._formatFeatures$.fill(FormatFeatureBit.NONE);
          this._textureExclusive.fill(true);
          let tempFeature = FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.LINEAR_FILTER | FormatFeatureBit.VERTEX_ATTRIBUTE;
          this._formatFeatures$[Format.R8] = tempFeature;
          this._formatFeatures$[Format.RG8] = tempFeature;
          this._formatFeatures$[Format.RGB8] = tempFeature;
          this._formatFeatures$[Format.RGBA8] = tempFeature;
          tempFeature = FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.LINEAR_FILTER;
          this._formatFeatures$[Format.R8SN] = tempFeature;
          this._formatFeatures$[Format.RG8SN] = tempFeature;
          this._formatFeatures$[Format.RGB8SN] = tempFeature;
          this._formatFeatures$[Format.RGBA8SN] = tempFeature;
          this._formatFeatures$[Format.R5G6B5] = tempFeature;
          this._formatFeatures$[Format.RGBA4] = tempFeature;
          this._formatFeatures$[Format.RGB5A1] = tempFeature;
          this._formatFeatures$[Format.RGB10A2] = tempFeature;
          this._formatFeatures$[Format.SRGB8] = tempFeature;
          this._formatFeatures$[Format.SRGB8_A8] = tempFeature;
          this._formatFeatures$[Format.R11G11B10F] = tempFeature;
          this._formatFeatures$[Format.RGB9E5] = tempFeature;
          this._formatFeatures$[Format.DEPTH] = tempFeature;
          this._formatFeatures$[Format.DEPTH_STENCIL] = tempFeature;
          this._formatFeatures$[Format.RGB10A2UI] = FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.LINEAR_FILTER;
          tempFeature = FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.VERTEX_ATTRIBUTE;
          this._formatFeatures$[Format.R16F] = tempFeature;
          this._formatFeatures$[Format.RG16F] = tempFeature;
          this._formatFeatures$[Format.RGB16F] = tempFeature;
          this._formatFeatures$[Format.RGBA16F] = tempFeature;
          tempFeature = FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.VERTEX_ATTRIBUTE;
          this._formatFeatures$[Format.R32F] = tempFeature;
          this._formatFeatures$[Format.RG32F] = tempFeature;
          this._formatFeatures$[Format.RGB32F] = tempFeature;
          this._formatFeatures$[Format.RGBA32F] = tempFeature;
          this._formatFeatures$[Format.RGB10A2UI] = FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.LINEAR_FILTER;
          tempFeature = FormatFeatureBit.RENDER_TARGET | FormatFeatureBit.STORAGE_TEXTURE | FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.LINEAR_FILTER | FormatFeatureBit.VERTEX_ATTRIBUTE;
          this._formatFeatures$[Format.R8I] = tempFeature;
          this._formatFeatures$[Format.R8UI] = tempFeature;
          this._formatFeatures$[Format.R16I] = tempFeature;
          this._formatFeatures$[Format.R16UI] = tempFeature;
          this._formatFeatures$[Format.R32I] = tempFeature;
          this._formatFeatures$[Format.R32UI] = tempFeature;
          this._formatFeatures$[Format.RG8I] = tempFeature;
          this._formatFeatures$[Format.RG8UI] = tempFeature;
          this._formatFeatures$[Format.RG16I] = tempFeature;
          this._formatFeatures$[Format.RG16UI] = tempFeature;
          this._formatFeatures$[Format.RG32I] = tempFeature;
          this._formatFeatures$[Format.RG32UI] = tempFeature;
          this._formatFeatures$[Format.RGB8I] = tempFeature;
          this._formatFeatures$[Format.RGB8UI] = tempFeature;
          this._formatFeatures$[Format.RGB16I] = tempFeature;
          this._formatFeatures$[Format.RGB16UI] = tempFeature;
          this._formatFeatures$[Format.RGB32I] = tempFeature;
          this._formatFeatures$[Format.RGB32UI] = tempFeature;
          this._formatFeatures$[Format.RGBA8I] = tempFeature;
          this._formatFeatures$[Format.RGBA8UI] = tempFeature;
          this._formatFeatures$[Format.RGBA16I] = tempFeature;
          this._formatFeatures$[Format.RGBA16UI] = tempFeature;
          this._formatFeatures$[Format.RGBA32I] = tempFeature;
          this._formatFeatures$[Format.RGBA32UI] = tempFeature;
          this._textureExclusive[Format.R8] = false;
          this._textureExclusive[Format.RG8] = false;
          this._textureExclusive[Format.RGB8] = false;
          this._textureExclusive[Format.R5G6B5] = false;
          this._textureExclusive[Format.RGBA4] = false;
          this._textureExclusive[Format.RGB5A1] = false;
          this._textureExclusive[Format.RGBA8] = false;
          this._textureExclusive[Format.RGB10A2] = false;
          this._textureExclusive[Format.RGB10A2UI] = false;
          this._textureExclusive[Format.SRGB8_A8] = false;
          this._textureExclusive[Format.R8I] = false;
          this._textureExclusive[Format.R8UI] = false;
          this._textureExclusive[Format.R16I] = false;
          this._textureExclusive[Format.R16UI] = false;
          this._textureExclusive[Format.R32I] = false;
          this._textureExclusive[Format.R32UI] = false;
          this._textureExclusive[Format.RG8I] = false;
          this._textureExclusive[Format.RG8UI] = false;
          this._textureExclusive[Format.RG16I] = false;
          this._textureExclusive[Format.RG16UI] = false;
          this._textureExclusive[Format.RG32I] = false;
          this._textureExclusive[Format.RG32UI] = false;
          this._textureExclusive[Format.RGBA8I] = false;
          this._textureExclusive[Format.RGBA8UI] = false;
          this._textureExclusive[Format.RGBA16I] = false;
          this._textureExclusive[Format.RGBA16UI] = false;
          this._textureExclusive[Format.RGBA32I] = false;
          this._textureExclusive[Format.RGBA32UI] = false;
          this._textureExclusive[Format.DEPTH] = false;
          this._textureExclusive[Format.DEPTH_STENCIL] = false;
          if (exts.has('float32-filterable')) {
            this._formatFeatures$[Format.R32F] |= FormatFeatureBit.RENDER_TARGET;
            this._formatFeatures$[Format.RG32F] |= FormatFeatureBit.RENDER_TARGET;
            this._formatFeatures$[Format.RGBA32F] |= FormatFeatureBit.RENDER_TARGET;
            this._textureExclusive[Format.R32F] = false;
            this._textureExclusive[Format.RG32F] = false;
            this._textureExclusive[Format.RGBA32F] = false;
            this._formatFeatures$[Format.RGB32F] |= FormatFeatureBit.LINEAR_FILTER;
            this._formatFeatures$[Format.RGBA32F] |= FormatFeatureBit.LINEAR_FILTER;
            this._formatFeatures$[Format.R32F] |= FormatFeatureBit.LINEAR_FILTER;
            this._formatFeatures$[Format.RG32F] |= FormatFeatureBit.LINEAR_FILTER;
          }
          if (exts.has('shader-f16')) {
            this._textureExclusive[Format.R16F] = false;
            this._textureExclusive[Format.RG16F] = false;
            this._textureExclusive[Format.RGBA16F] = false;
            this._formatFeatures$[Format.RGB16F] |= FormatFeatureBit.LINEAR_FILTER;
            this._formatFeatures$[Format.RGBA16F] |= FormatFeatureBit.LINEAR_FILTER;
            this._formatFeatures$[Format.R16F] |= FormatFeatureBit.LINEAR_FILTER;
            this._formatFeatures$[Format.RG16F] |= FormatFeatureBit.LINEAR_FILTER;
          }
          const compressedFeature = FormatFeatureBit.SAMPLED_TEXTURE | FormatFeatureBit.LINEAR_FILTER;
          if (exts.has('texture-compression-etc2')) {
            this._formatFeatures$[Format.ETC2_RGB8] = compressedFeature;
            this._formatFeatures$[Format.ETC2_RGBA8] = compressedFeature;
            this._formatFeatures$[Format.ETC2_SRGB8] = compressedFeature;
            this._formatFeatures$[Format.ETC2_SRGB8_A8] = compressedFeature;
            this._formatFeatures$[Format.ETC2_RGB8_A1] = compressedFeature;
            this._formatFeatures$[Format.ETC2_SRGB8_A1] = compressedFeature;
          }
          if (exts.has('texture-compression-bc')) {
            this._formatFeatures$[Format.BC1] = compressedFeature;
            this._formatFeatures$[Format.BC1_ALPHA] = compressedFeature;
            this._formatFeatures$[Format.BC1_SRGB] = compressedFeature;
            this._formatFeatures$[Format.BC1_SRGB_ALPHA] = compressedFeature;
            this._formatFeatures$[Format.BC2] = compressedFeature;
            this._formatFeatures$[Format.BC2_SRGB] = compressedFeature;
            this._formatFeatures$[Format.BC3] = compressedFeature;
            this._formatFeatures$[Format.BC3_SRGB] = compressedFeature;
          }
          if (exts.has('texture-compression-astc')) {
            this._formatFeatures$[Format.ASTC_RGBA_4X4] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_5X4] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_5X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_6X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_6X6] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_8X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_8X6] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_8X8] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_10X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_10X6] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_10X8] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_10X10] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_12X10] = compressedFeature;
            this._formatFeatures$[Format.ASTC_RGBA_12X12] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_4X4] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_5X4] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_5X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_6X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_6X6] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_8X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_8X6] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_8X8] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_10X5] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_10X6] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_10X8] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_10X10] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_12X10] = compressedFeature;
            this._formatFeatures$[Format.ASTC_SRGBA_12X12] = compressedFeature;
          }
        }
        getDefaultDescResources(entry, resourceInfo) {
          let currHash = hashCombineNum(entry.visibility, 0);
          const defaultRes = this.defaultResource;
          if (entry.buffer) {
            currHash = hashCombineStr(entry.buffer.type, currHash);
            if (entry.buffer.hasDynamicOffset) currHash = hashCombineNum(entry.buffer.hasDynamicOffset ? 1 : 0, currHash);
            if (entry.buffer.minBindingSize !== undefined) currHash = hashCombineNum(entry.buffer.minBindingSize, currHash);
            if (defaultRes.buffersDescLayout.has(currHash)) {
              return defaultRes.buffersDescLayout.get(currHash);
            }
            resourceInfo = resourceInfo;
            const bufferInfo = new BufferInfo();
            bufferInfo.usage = resourceInfo.usage;
            bufferInfo.size = bufferInfo.stride = 16;
            bufferInfo.memUsage = resourceInfo.memUsage;
            bufferInfo.flags = resourceInfo.flags;
            defaultRes.buffersDescLayout.set(currHash, this.createBuffer(bufferInfo));
            return defaultRes.buffersDescLayout.get(currHash);
          } else if (entry.texture) {
            resourceInfo = resourceInfo;
            currHash = hashCombineStr(entry.texture.sampleType, currHash);
            currHash = hashCombineStr(entry.texture.viewDimension, currHash);
            currHash = hashCombineNum(entry.texture.multisampled ? 1 : 0, currHash);
            currHash = hashCombineNum(resourceInfo.mipLevel, currHash);
            currHash = hashCombineNum(resourceInfo.arrayLayer, currHash);
            if (defaultRes.texturesDescLayout.has(currHash)) {
              return defaultRes.texturesDescLayout.get(currHash);
            }
            const texInfo = new TextureInfo(resourceInfo.type, resourceInfo.usage, resourceInfo.format, 2 ** (resourceInfo.mipLevel - 1), 2 ** (resourceInfo.mipLevel - 1), resourceInfo.flags, resourceInfo.arrayLayer, resourceInfo.mipLevel, resourceInfo.samples, 1);
            defaultRes.texturesDescLayout.set(currHash, this.createTexture(texInfo));
            return defaultRes.texturesDescLayout.get(currHash);
          } else if (entry.sampler) {
            resourceInfo = resourceInfo;
            currHash = hashCombineStr(entry.sampler.type, currHash);
            if (defaultRes.samplersDescLayout.has(currHash)) {
              return defaultRes.samplersDescLayout.get(currHash);
            }
            const samplerInfo = new SamplerInfo();
            samplerInfo.minFilter = resourceInfo.minFilter;
            samplerInfo.magFilter = resourceInfo.magFilter;
            samplerInfo.mipFilter = resourceInfo.mipFilter;
            samplerInfo.addressU = resourceInfo.addressU;
            samplerInfo.addressV = resourceInfo.addressV;
            samplerInfo.addressW = resourceInfo.addressW;
            defaultRes.samplersDescLayout.set(currHash, this.getSampler(samplerInfo));
            return defaultRes.samplersDescLayout.get(currHash);
          }
          return undefined;
        }
        _createDefaultDescSet() {
          const defaultResource = this.defaultResource;
          const layoutInfo = new DescriptorSetLayoutInfo();
          const layoutBinding = new DescriptorSetLayoutBinding();
          layoutBinding.binding = 0;
          layoutBinding.count = 1;
          layoutBinding.descriptorType = DescriptorType.UNIFORM_BUFFER;
          layoutBinding.stageFlags = ShaderStageFlagBit.VERTEX;
          layoutInfo.bindings.push(layoutBinding);
          defaultResource.setLayout = this.createDescriptorSetLayout(layoutInfo);
          const descInfo = new DescriptorSetInfo();
          descInfo.layout = defaultResource.setLayout;
          defaultResource.descSet = this.createDescriptorSet(descInfo);
          defaultResource.descSet.bindBuffer(0, defaultResource.buffer);
          defaultResource.descSet.update();
          defaultResource.descSet.prepare(DescUpdateFrequency.NORMAL, [0]);
        }
        async initDevice(info) {
          var _this$_adapter;
          const gpu = navigator.gpu;
          this._adapter = await (gpu === null || gpu === void 0 ? void 0 : gpu.requestAdapter());
          const maxVertAttrs = this._adapter.limits.maxVertexAttributes;
          const maxSampledTexPerShaderStage = this._adapter.limits.maxSampledTexturesPerShaderStage;
          const submitFeatures = [];
          if (this._adapter.features.has('float32-filterable')) {
            submitFeatures.push('float32-filterable');
          } else {
            warn('Filterable 32-bit float textures support is not available');
          }
          this._device = await ((_this$_adapter = this._adapter) === null || _this$_adapter === void 0 ? void 0 : _this$_adapter.requestDevice({
            requiredLimits: {
              maxVertexAttributes: maxVertAttrs,
              maxSampledTexturesPerShaderStage: maxSampledTexPerShaderStage
            },
            requiredFeatures: submitFeatures
          }));
          this._glslang = await glslangLoader(await fetchUrl(glslangUrl));
          this._twgsl = await twgslLoader(await fetchUrl(twgslUrl));
          this._gfxAPI$ = API.WEBGPU;
          this._swapchainFormat$ = WGPUFormatToGFXFormat(navigator.gpu.getPreferredCanvasFormat());
          const mapping = this._bindingMappingInfo$ = info.bindingMappingInfo;
          const blockOffsets = [];
          const samplerTextureOffsets = [];
          const firstSet = mapping.setIndices[0];
          blockOffsets[firstSet] = 0;
          samplerTextureOffsets[firstSet] = 0;
          const mappingIdxSize = mapping.setIndices.length;
          for (let i = 1; i < mappingIdxSize; ++i) {
            const curSet = mapping.setIndices[i];
            const prevSet = mapping.setIndices[i - 1];
            blockOffsets[curSet] = mapping.maxBlockCounts[prevSet] + blockOffsets[prevSet];
            samplerTextureOffsets[curSet] = mapping.maxSamplerTextureCounts[prevSet] + samplerTextureOffsets[prevSet];
          }
          for (let i = 0; i < mappingIdxSize; ++i) {
            const curSet = mapping.setIndices[i];
            samplerTextureOffsets[curSet] -= mapping.maxBlockCounts[curSet];
          }
          this._bindingMappings = {
            blockOffsets,
            samplerTextureOffsets,
            flexibleSet: mapping.setIndices[mappingIdxSize - 1]
          };
          const canvas = Device.canvas;
          this._context = canvas.getContext('webgpu');
          this._device;
          const adapterInfo = await this._adapter.requestAdapterInfo();
          this._vendor$ = adapterInfo.vendor;
          this._renderer$ = adapterInfo.device;
          const description = adapterInfo.description;
          const limits = this._adapter.limits;
          this._caps$.clipSpaceMinZ = 0.0;
          this._caps$.screenSpaceSignY = -1.0;
          this._caps$.uboOffsetAlignment = 256;
          this._caps$.maxUniformBufferBindings = 12;
          this._caps$.maxVertexAttributes = limits.maxVertexAttributes;
          this._caps$.maxUniformBufferBindings = limits.maxUniformBufferBindingSize;
          this._caps$.maxTextureSize = limits.maxTextureDimension2D;
          this._caps$.maxArrayTextureLayers = limits.maxTextureArrayLayers;
          this._caps$.max3DTextureSize = limits.maxTextureDimension3D;
          this._caps$.uboOffsetAlignment = limits.minUniformBufferOffsetAlignment;
          const features = this._adapter.features;
          this._multiDrawIndirect = false;
          this._features$.fill(false);
          this._features$[Feature.ELEMENT_INDEX_UINT] = true;
          this._features$[Feature.INSTANCED_ARRAYS] = true;
          this._features$[Feature.MULTIPLE_RENDER_TARGETS] = true;
          this._features$[Feature.BLEND_MINMAX] = true;
          this.initFormatFeatures(features);
          this._queue$ = this.createQueue(new QueueInfo(QueueType.GRAPHICS));
          this._cmdBuff$ = this.createCommandBuffer(new CommandBufferInfo(this._queue$));
          const texInfo = new TextureInfo(TextureType.TEX2D, TextureUsageBit.NONE, Format.RGBA8, 16, 16, TextureFlagBit.NONE, 1, 1, SampleCount.X1, 1);
          const defaultDescTexResc = this.createTexture(texInfo);
          const bufferInfo = new BufferInfo(BufferUsageBit.NONE, MemoryUsageBit.NONE, 16, 16, BufferFlagBit.NONE);
          const defaultDescBuffResc = this.createBuffer(bufferInfo);
          const samplerInfo = new SamplerInfo();
          const defaultDescSmplResc = this.getSampler(samplerInfo);
          const defaultResource = this.defaultResource;
          defaultResource.buffer = defaultDescBuffResc;
          defaultResource.texture = defaultDescTexResc;
          defaultResource.sampler = defaultDescSmplResc;
          this._createDefaultDescSet();
          let compressedFormat = '';
          if (this.getFormatFeatures(Format.ETC_RGB8)) {
            compressedFormat += 'etc1 ';
          }
          if (this.getFormatFeatures(Format.ETC2_RGB8)) {
            compressedFormat += 'etc2 ';
          }
          if (this.getFormatFeatures(Format.BC1)) {
            compressedFormat += 'dxt ';
          }
          if (this.getFormatFeatures(Format.PVRTC_RGB2)) {
            compressedFormat += 'pvrtc ';
          }
          if (this.getFormatFeatures(Format.ASTC_RGBA_4X4)) {
            compressedFormat += 'astc ';
          }
          debug('WebGPU device initialized.');
          debug(`RENDERER: ${this._renderer$}`);
          debug(`VENDOR: ${this._vendor$}`);
          debug(`DESCRIPTION: ${description}`);
          debug(`COMPRESSED_FORMAT: ${compressedFormat}`);
          return Promise.resolve(true);
        }
        destroy() {
          if (this._queue$) {
            this._queue$.destroy();
            this._queue$ = null;
          }
          if (this._cmdBuff$) {
            this._cmdBuff$.destroy();
            this._cmdBuff$ = null;
          }
          const it = this._samplers$.values();
          let res = it.next();
          while (!res.done) {
            res.value.destroy();
            res = it.next();
          }
          this._swapchain = null;
        }
        resize(width, height) {}
        acquire() {}
        get nativeDevice() {
          return this._device;
        }
        get glslang() {
          return this._glslang;
        }
        get twgsl() {
          return this._twgsl;
        }
        present() {
          const queue = this._queue$;
          this._numDrawCalls$ = queue.numDrawCalls;
          this._numInstances$ = queue.numInstances;
          this._numTris$ = queue.numTris;
          queue.clear();
        }
        createCommandBuffer(info) {
          const cmdBuff = new WebGPUCommandBuffer();
          if (cmdBuff.initialize(info)) {
            return cmdBuff;
          }
          return null;
        }
        createBuffer(info) {
          const buffer = new WebGPUBuffer();
          buffer.initialize(info);
          return buffer;
        }
        createTexture(info) {
          const texture = new WebGPUTexture();
          texture.initialize(info);
          return texture;
        }
        createDescriptorSet(info) {
          const descriptorSet = new WebGPUDescriptorSet();
          descriptorSet.initialize(info);
          return descriptorSet;
        }
        createShader(info) {
          const shader = new WebGPUShader();
          shader.initialize(info);
          return shader;
        }
        createInputAssembler(info) {
          const inputAssembler = new WebGPUInputAssembler();
          inputAssembler.initialize(info);
          return inputAssembler;
        }
        createRenderPass(info) {
          const renderPass = new WebGPURenderPass();
          renderPass.initialize(info);
          return renderPass;
        }
        createFramebuffer(info) {
          const framebuffer = new WebGPUFramebuffer();
          framebuffer.initialize(info);
          return framebuffer;
        }
        createDescriptorSetLayout(info) {
          const descriptorSetLayout = new WebGPUDescriptorSetLayout();
          descriptorSetLayout.initialize(info);
          return descriptorSetLayout;
        }
        createPipelineLayout(info) {
          const pipelineLayout = new WebGPUPipelineLayout();
          if (pipelineLayout.initialize(info)) {
            return pipelineLayout;
          }
          return null;
        }
        createPipelineState(info) {
          const pipelineState = new WebGPUPipelineState();
          pipelineState.initialize(info);
          return pipelineState;
        }
        createQueue(info) {
          const queue = new WebGPUQueue();
          if (queue.initialize(info)) {
            return queue;
          }
          return null;
        }
        copyBuffersToTexture(buffers, texture, regions) {
          WebGPUCmdFuncCopyBuffersToTexture(this, buffers, texture.gpuTexture, regions);
        }
        copyTexImagesToTexture(texImages, texture, regions) {
          WebGPUCmdFuncCopyTexImagesToTexture(this, texImages, texture.gpuTexture, regions);
        }
        copyFramebufferToBuffer(srcFramebuffer, dstBuffer, regions) {}
        blitFramebuffer(src, dst, srcRect, dstRect, filter) {}
      } exports("WebGPUDevice", WebGPUDevice);

      legacyCC.WebGPUDevice = WebGPUDevice;

    })
  };
}));
