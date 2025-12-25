System.register(['./system-info-i27D3xtL.js', './asset.jsb-CpkGJOOj.js', './builtin-res-mgr.jsb-MUO-6b92.js', './index-DWVB3RuA.js', './index.jsb-BZt-_ZqE.js', './device-DIYeNSen.js', './deprecated-DKHkGRJc.js', './texture-buffer-pool-Dg7V2nYQ.js', './renderer-ChPhzrCZ.js', './pipeline-sub-state.jsb-BvyAyMa-.js', './index.jsb-Bh4M-B0h.js', './define-BauX-_Ro.js', './find-9rPA5i6o.js', './node-event-COLE_h0Z.js', './component-B54EjE_d.js', './deprecated-DaV2aiMN.js', './camera-component-CqaQrnGk.js', './model-renderer-BR2rEU29.js', './depend-util-WMlqS4Hk.js', './deprecated-C25mUnDI.js', './director-BWRvSS8g.js', './instantiate-C_drZsMU.js', './rendering-sub-mesh.jsb-CJRs4w1U.js', './scene-asset.jsb-CAhLPpcl.js', './render-texture.jsb-BkcdVYfx.js', './touch-XDalv_xp.js', './impl-B3UOfqGb.js', './recycle-pool-bRL_VJHV.js', './cached-array-DafjqT6H.js', './murmurhash2_gc-CyPc09FF.js', './move-Cbn-hTzI.js', './decorators-BD4uGSMM.js', './asset-enum-B7bpoWoZ.js'], (function (exports) {
    'use strict';
    var Pool, legacyCC, log, warn, error, assert, _throw, logID, warnID, errorID, assertID, debug, join, extname, mainFileName, basename, dirname, changeExtname, changeBasename, _normalize, stripSep, getSeperator, Ambient, CSMLevel, CSMOptimizationMode, Camera, CameraAperture, CameraFOVAxis, CameraISO, CameraProjection, CameraShutter, CameraType, CameraUsage, ColorTemperatureToRGB, DirectionalLight, EnvironmentLightingType, FOG_TYPE_NONE, Fog, FogInfo, FogType, LODData, LODGroup, Light, LightType, Model, ModelType, PCFType, PointLight, PostSettings, ProbeClearFlag, ProbeType, RangedDirectionalLight, ReflectionProbe, SKYBOX_FLAG, ShadowSize, ShadowType, Shadows, ShadowsInfo, SkyBoxFlagValue, Skybox, SphereLight, SpotLight, SubModel, ToneMappingType, TrackingType, nt2lm, Buffer, CommandBuffer, DescriptorSet, DescriptorSetLayout, Device, DeviceManager, Framebuffer, GeneralBarrier, InputAssembler, LegacyRenderMode, PipelineLayout, PipelineState, Queue, RenderPass, RenderType, Sampler, Shader, Swapchain, Texture, TextureBarrier, deviceManager, API, AccessFlagBit, Address, Attribute, AttributeName, BarrierType, BindingMappingInfo, BlendFactor, BlendOp, BufferBarrierInfo, BufferFlagBit, BufferInfo, BufferTextureCopy, BufferUsageBit, BufferViewInfo, ClearFlagBit, Color, ColorAttachment, ColorMask, CommandBufferInfo, CommandBufferType, ComparisonFunc, CullMode, DESCRIPTOR_BUFFER_TYPE, DESCRIPTOR_DYNAMIC_TYPE, DESCRIPTOR_SAMPLER_TYPE, DRAW_INFO_SIZE, DepthStencilAttachment, DescriptorSetInfo, DescriptorSetLayoutBinding, DescriptorSetLayoutInfo, DescriptorType, DeviceCaps, DeviceInfo, DeviceOptions, DispatchInfo, DrawInfo, DynamicStateFlagBit, DynamicStates, DynamicStencilStates, Extent, Feature, Filter, Format, FormatFeatureBit, FormatInfo, FormatInfos, FormatSize, FormatSurfaceSize, FormatType, FramebufferInfo, GFXObject, GeneralBarrierInfo, GetTypeSize, IndirectBuffer, InputAssemblerInfo, InputState, IsPowerOf2, LoadOp, MarkerInfo, MemoryAccessBit, MemoryStatus, MemoryUsageBit, ObjectType, Offset, PassType, PipelineBindPoint, PipelineLayoutInfo, PipelineStateInfo, PolygonMode, PrimitiveMode, QueryPoolInfo, QueryType, QueueInfo, QueueType, Rect, RenderPassInfo, ResolveMode, ResourceRange, SampleCount, SamplerInfo, ShadeModel, ShaderInfo, ShaderStage, ShaderStageFlagBit, Size, Status, StencilFace, StencilOp, StoreOp, SubpassDependency, SubpassInfo, SurfaceTransform, SwapchainInfo, TextureBarrierInfo, TextureBlit, TextureCopy, TextureFlagBit, TextureInfo, TextureSubresLayers, TextureSubresRange, TextureType, TextureUsageBit, TextureViewInfo, Type, Uniform, UniformBlock, UniformInputAttachment, UniformSampler, UniformSamplerTexture, UniformStorageBuffer, UniformStorageImage, UniformTexture, Viewport, VsyncMode, alignTo, formatAlignment, getTypedArrayConstructor, Pass, overrideMacros, BatchingSchemes, AABBPool, AABBView, CameraVisFlags, NULL_HANDLE, NodePool$1, NodeView, PassPool, PassStage, PassView, PoolType, Render2dPool, Render2dView, RenderQueue, RenderScene, RenderWindow, VisibilityFlags, customizeType, genHandle, getBindingFromHandle, getCountFromHandle, getDefaultFromType, getDeviceShaderVersion, getOffsetFromHandle, getStringFromType, getTypeFromHandle, programLib, type2reader, type2validator, type2writer, TextureBufferPool, nearestPOT, MaterialInstance, BlendState, BlendTarget, DepthStencilState, RasterizerState, RecyclePool, CachedArray;
    return {
        setters: [function (module) {
            Pool = module.P;
            legacyCC = module.k;
            log = module.l;
            warn = module.w;
            error = module.K;
            assert = module.M;
            _throw = module.af;
            logID = module.W;
            warnID = module.m;
            errorID = module.h;
            assertID = module.H;
            debug = module.ag;
            exports({ BITMASK_TAG: module.a3, BitMask: module.B, CCBoolean: module.t, CCClass: module._, CCFloat: module.u, CCInteger: module.r, CCObject: module.C, CCString: module.f, CallbacksInvoker: module.ae, DebugMode: module.a8, ENUM_TAG: module.a2, Enum: module.j, EventTarget: module.x, Eventify: module.a7, Pool: module.P, Settings: module.A, SettingsCategory: module.n, VERSION: module.aa, ValueType: module.V, _resetDebugSetting: module.a9, assert: module.M, assertID: module.H, assertIsNonNullable: module.a5, assertIsTrue: module.o, assertsArrayIndex: module.a, bits: module.ah, ccenum: module.F, cclegacy: module.c, debug: module.d, debugID: module.ak, error: module.K, errorID: module.h, getError: module.g, isCCClassOrFastDefined: module.e, isCCObject: module.i, isDisplayStats: module.al, isValid: module.y, js: module.ai, log: module.l, logID: module.W, macro: module.L, misc: module.aj, setDisplayStats: module.am, setPropertyEnumType: module.an, setPropertyEnumTypeOnAttrs: module.ao, settings: module.s, warn: module.w, warnID: module.m });
        }, function (module) {
            join = module.m;
            extname = module.e;
            mainFileName = module.n;
            basename = module.h;
            dirname = module.d;
            changeExtname = module.c;
            changeBasename = module.i;
            _normalize = module._;
            stripSep = module.s;
            getSeperator = module.o;
            exports({ Asset: module.A, applyMixins: module.r, path: module.q });
        }, function (module) {
            Ambient = module.F;
            CSMLevel = module.G;
            CSMOptimizationMode = module.H;
            Camera = module.x;
            CameraAperture = module.b;
            CameraFOVAxis = module.a;
            CameraISO = module.d;
            CameraProjection = module.C;
            CameraShutter = module.c;
            CameraType = module.e;
            CameraUsage = module.J;
            ColorTemperatureToRGB = module.K;
            DirectionalLight = module.L;
            EnvironmentLightingType = module.O;
            FOG_TYPE_NONE = module.Q;
            Fog = module.R;
            FogInfo = module.U;
            FogType = module.V;
            LODData = module.W;
            LODGroup = module.X;
            Light = module.Y;
            LightType = module.Z;
            Model = module.h;
            ModelType = module._;
            PCFType = module.$;
            PointLight = module.a0;
            PostSettings = module.a1;
            ProbeClearFlag = module.a2;
            ProbeType = module.a3;
            RangedDirectionalLight = module.a4;
            ReflectionProbe = module.a5;
            SKYBOX_FLAG = module.a6;
            ShadowSize = module.a7;
            ShadowType = module.a8;
            Shadows = module.a9;
            ShadowsInfo = module.aa;
            SkyBoxFlagValue = module.S;
            Skybox = module.ab;
            SphereLight = module.ac;
            SpotLight = module.y;
            SubModel = module.z;
            ToneMappingType = module.ad;
            TrackingType = module.f;
            nt2lm = module.ae;
            exports({ Acceleration: module.aE, AmbientInfo: module.an, AssetManager: module.A, BaseNode: module.N, BufferAsset: module.ax, DEFAULT_OCTREE_DEPTH: module.aj, DEFAULT_WORLD_MAX_POS: module.ai, DEFAULT_WORLD_MIN_POS: module.ah, EffectAsset: module.E, EventGamepad: module.aA, EventHMD: module.aC, EventHandheld: module.aD, EventHandle: module.aB, FogInfo: module.ap, FogType: module.ak, ImageAsset: module.I, Input: module.aF, JsonAsset: module.ay, LightProbeInfo: module.as, Material: module.M, MobilityMode: module.i, Node: module.N, NodeActivator: module.u, NodeSpace: module.ag, OctreeInfo: module.ar, PostSettingsInfo: module.av, Prefab: module.P, PrivateNode: module.aw, Scene: module.v, SceneGlobals: module.at, ShadowSize: module.al, ShadowType: module.am, ShadowsInfo: module.aq, SkinInfo: module.au, SkyboxInfo: module.ao, SystemEvent: module.aH, TextAsset: module.D, Texture2D: module.k, TextureCube: module.az, TransformBit: module.T, assetManager: module.l, builtinResMgr: module.j, flattenCodeArray: module.af, input: module.w, resources: module.o, systemEvent: module.aG });
        }, function (module) {
            exports({ AffineTransform: module.ai, AlphaKey: module.a$, Color: module.C, ColorKey: module.a_, CompactValueTypeArray: module.aO, EPSILON: module.am, EasingMethod: module.b5, EditorExtendable: module.aS, ExtrapolationMode: module.aV, Gradient: module.b0, HALF_PI: module.ak, MATH_FLOAT_ARRAY: module.aF, Mat3: module.K, Mat4: module.M, MathBase: module.aG, ObjectCurve: module.aZ, Quat: module.Q, QuatCurve: module.aX, QuatInterpolationMode: module.aY, RealCurve: module.aT, RealInterpolationMode: module.aU, Rect: module.z, Scheduler: module.W, Size: module.E, System: module.S, TWO_PI: module.al, TangentWeightMode: module.aW, Vec2: module.F, Vec3: module.V, Vec4: module.D, WorldNode3DToLocalNodeUI: module.aL, WorldNode3DToWorldNodeUI: module.aM, __checkObsoleteInNamespace__: module.aK, __checkObsolete__: module.aJ, _decorator: module._, absMax: module.aB, absMaxComponent: module.aA, approx: module.ao, bezier: module.b1, bezierByTime: module.b2, binarySearch: module.b6, binarySearchBy: module.b8, binarySearchEpsilon: module.b7, clamp: module.q, clamp01: module.a2, color: module.aj, convertUtils: module.aN, deprecateModuleExportedName: module.aI, deserializeTag: module.a3, disallowAnimation: module.b4, displayName: module.l, displayOrder: module.d, easing: module.ab, editable: module.f, editorExtrasTag: module.aP, enumerableProps: module.aC, equals: module.an, floatToHalf: module.aD, formerlySerializedAs: module.g, geometry: module.ad, getSerializationMetadata: module.aR, halfToFloat: module.aE, inverseLerp: module.az, jsbUtils: module.b3, lerp: module.ap, markAsWarning: module.I, mat4: module.L, math: module.ac, nextPow2: module.aw, override: module.o, pingPong: module.ay, preTransforms: module.B, pseudoRandom: module.at, pseudoRandomRange: module.au, pseudoRandomRangeInt: module.av, quat: module.ah, random: module.Y, randomRange: module.ar, randomRangeInt: module.as, range: module.r, rangeStep: module.j, rect: module.a5, removeProperty: module.x, repeat: module.ax, replaceProperty: module.w, screen: module.J, serializable: module.b, serializeTag: module.aQ, setDefaultLogTimes: module.aH, setRandGenerator: module.aq, size: module.a4, slide: module.i, sys: module.s, toDegree: module.Z, toRadian: module.y, tooltip: module.e, v2: module.ae, v3: module.af, v4: module.ag, visible: module.v, visibleRect: module.X });
        }, function (module) {
            Buffer = module.B;
            CommandBuffer = module.C;
            DescriptorSet = module.D;
            DescriptorSetLayout = module.a;
            Device = module.b;
            DeviceManager = module.c;
            Framebuffer = module.F;
            GeneralBarrier = module.G;
            InputAssembler = module.I;
            LegacyRenderMode = module.L;
            PipelineLayout = module.P;
            PipelineState = module.e;
            Queue = module.Q;
            RenderPass = module.R;
            RenderType = module.f;
            Sampler = module.S;
            Shader = module.g;
            Swapchain = module.h;
            Texture = module.T;
            TextureBarrier = module.i;
            deviceManager = module.d;
        }, function (module) {
            API = module.w;
            AccessFlagBit = module.X;
            Address = module.A;
            Attribute = module.G;
            AttributeName = module.y;
            BarrierType = module.Y;
            BindingMappingInfo = module.s;
            BlendFactor = module.f;
            BlendOp = module.h;
            BufferBarrierInfo = module.Z;
            BufferFlagBit = module._;
            BufferInfo = module.z;
            BufferTextureCopy = module.B;
            BufferUsageBit = module.E;
            BufferViewInfo = module.$;
            ClearFlagBit = module.x;
            Color = module.j;
            ColorAttachment = module.a0;
            ColorMask = module.i;
            CommandBufferInfo = module.a1;
            CommandBufferType = module.a2;
            ComparisonFunc = module.d;
            CullMode = module.C;
            DESCRIPTOR_BUFFER_TYPE = module.a3;
            DESCRIPTOR_DYNAMIC_TYPE = module.a4;
            DESCRIPTOR_SAMPLER_TYPE = module.a5;
            DRAW_INFO_SIZE = module.a6;
            DepthStencilAttachment = module.a7;
            DescriptorSetInfo = module.a8;
            DescriptorSetLayoutBinding = module.D;
            DescriptorSetLayoutInfo = module.a9;
            DescriptorType = module.m;
            DeviceCaps = module.aa;
            DeviceInfo = module.J;
            DeviceOptions = module.ab;
            DispatchInfo = module.ac;
            DrawInfo = module.ad;
            DynamicStateFlagBit = module.ae;
            DynamicStates = module.af;
            DynamicStencilStates = module.ag;
            Extent = module.ah;
            Feature = module.ai;
            Filter = module.k;
            Format = module.F;
            FormatFeatureBit = module.t;
            FormatInfo = module.aj;
            FormatInfos = module.a;
            FormatSize = module.ak;
            FormatSurfaceSize = module.al;
            FormatType = module.l;
            FramebufferInfo = module.am;
            GFXObject = module.an;
            GeneralBarrierInfo = module.ao;
            GetTypeSize = module.ap;
            IndirectBuffer = module.aq;
            InputAssemblerInfo = module.V;
            InputState = module.ar;
            IsPowerOf2 = module.as;
            LoadOp = module.at;
            MarkerInfo = module.au;
            MemoryAccessBit = module.av;
            MemoryStatus = module.aw;
            MemoryUsageBit = module.M;
            ObjectType = module.ax;
            Offset = module.ay;
            PassType = module.az;
            PipelineBindPoint = module.aA;
            PipelineLayoutInfo = module.aB;
            PipelineStateInfo = module.N;
            PolygonMode = module.P;
            PrimitiveMode = module.H;
            QueryPoolInfo = module.aC;
            QueryType = module.aD;
            QueueInfo = module.aE;
            QueueType = module.aF;
            Rect = module.Q;
            RenderPassInfo = module.aG;
            ResolveMode = module.R;
            ResourceRange = module.aH;
            SampleCount = module.v;
            SamplerInfo = module.O;
            ShadeModel = module.S;
            ShaderInfo = module.aI;
            ShaderStage = module.aJ;
            ShaderStageFlagBit = module.n;
            Size = module.aK;
            Status = module.aL;
            StencilFace = module.aM;
            StencilOp = module.e;
            StoreOp = module.aN;
            SubpassDependency = module.aO;
            SubpassInfo = module.aP;
            SurfaceTransform = module.aQ;
            SwapchainInfo = module.I;
            TextureBarrierInfo = module.aR;
            TextureBlit = module.aS;
            TextureCopy = module.aT;
            TextureFlagBit = module.u;
            TextureInfo = module.T;
            TextureSubresLayers = module.aU;
            TextureSubresRange = module.aV;
            TextureType = module.b;
            TextureUsageBit = module.c;
            TextureViewInfo = module.aW;
            Type = module.p;
            Uniform = module.o;
            UniformBlock = module.U;
            UniformInputAttachment = module.aX;
            UniformSampler = module.aY;
            UniformSamplerTexture = module.q;
            UniformStorageBuffer = module.aZ;
            UniformStorageImage = module.r;
            UniformTexture = module.a_;
            Viewport = module.a$;
            VsyncMode = module.b0;
            alignTo = module.b1;
            formatAlignment = module.b2;
            getTypedArrayConstructor = module.g;
            exports({ GCObject: module.b3, garbageCollectionManager: module.W });
        }, function (module) {
            Pass = module.P;
            overrideMacros = module.o;
            BatchingSchemes = module.B;
            AABBPool = module.A;
            AABBView = module.a;
            CameraVisFlags = module.C;
            NULL_HANDLE = module.N;
            NodePool$1 = module.b;
            NodeView = module.c;
            PassPool = module.d;
            PassStage = module.e;
            PassView = module.f;
            PoolType = module.g;
            Render2dPool = module.R;
            Render2dView = module.h;
            RenderQueue = module.i;
            RenderScene = module.j;
            RenderWindow = module.k;
            VisibilityFlags = module.V;
            customizeType = module.l;
            genHandle = module.m;
            getBindingFromHandle = module.n;
            getCountFromHandle = module.p;
            getDefaultFromType = module.q;
            getDeviceShaderVersion = module.r;
            getOffsetFromHandle = module.s;
            getStringFromType = module.t;
            getTypeFromHandle = module.u;
            programLib = module.v;
            type2reader = module.w;
            type2validator = module.x;
            type2writer = module.y;
        }, function (module) {
            TextureBufferPool = module.T;
            nearestPOT = module.n;
        }, function (module) {
            MaterialInstance = module.M;
            exports("Renderer", module.R);
        }, function (module) {
            BlendState = module.a;
            BlendTarget = module.B;
            DepthStencilState = module.D;
            RasterizerState = module.R;
        }, function (module) {
            exports({ InstancedBuffer: module.I, PipelineStateManager: module.P });
        }, function (module) {
            exports({ Layers: module.L, pipeline: module.d });
        }, function (module) {
            exports("find", module.f);
        }, function (module) {
            exports("NodeEventType", module.N);
        }, function (module) {
            exports({ Component: module.C, EventHandler: module.E, JavaScript: module.J, Script: module.S, TypeScript: module.T });
        }, function (module) {
            exports("PrefabLink", module.P);
        }, function (module) {
            exports({ Camera: module.C, CameraComponent: module.C });
        }, function (module) {
            exports({ ModelRenderer: module.M, RenderableComponent: module.M, getPhaseID: module.g });
        }, function (module) {
            exports({ Details: module.D, MissingScript: module.M, deserialize: module.a });
        }, function (module) {
            exports({ AsyncDelegate: module.A, Game: module.G, game: module.g });
        }, function (module) {
            exports({ AssetLibrary: module.A, CCLoader: module.C, Director: module.a, DirectorEvent: module.D, PipelineEventType: module.P, Root: module.R, director: module.d, loader: module.l, url: module.u });
        }, function (module) {
            exports("instantiate", module.i);
        }, function (module) {
            exports("RenderingSubMesh", module.R);
        }, function (module) {
            exports("SceneAsset", module.S);
        }, function (module) {
            exports("RenderTexture", module.R);
        }, function (module) {
            exports({ Event: module.E, EventAcceleration: module.a, EventKeyboard: module.b, EventMouse: module.c, EventTouch: module.d, KeyCode: module.K, SystemEventType: module.S, Touch: module.T });
        }, function (module) {
            exports("native", module.n);
        }, function (module) {
            RecyclePool = module.R;
            exports("RecyclePool", module.R);
        }, function (module) {
            CachedArray = module.C;
            exports("CachedArray", module.C);
        }, function (module) {
            exports("murmurhash2_32_gc", module.m);
        }, function (module) {
            exports("shift", module.s);
        }, null, null],
        execute: (function () {

            var index$2 = /*#__PURE__*/Object.freeze({
                __proto__: null,
                CachedArray: CachedArray,
                Pool: Pool,
                RecyclePool: RecyclePool
            });
            exports("memop", index$2);

            legacyCC.log = log;
            legacyCC.warn = warn;
            legacyCC.error = error;
            legacyCC.assert = assert;
            legacyCC._throw = _throw;
            legacyCC.logID = logID;
            legacyCC.warnID = warnID;
            legacyCC.errorID = errorID;
            legacyCC.assertID = assertID;
            legacyCC.debug = debug;
            legacyCC.path = {
              join,
              extname,
              mainFileName,
              basename,
              dirname,
              changeExtname,
              changeBasename,
              _normalize,
              stripSep,
              get sep() {
                return getSeperator();
              }
            };

            let _stageOffset = 0;
            const _name2stageID = {};
            var config = {
              addStage(name) {
                if (_name2stageID[name] !== undefined) {
                  return;
                }
                const stageID = 1 << _stageOffset;
                _name2stageID[name] = stageID;
                _stageOffset += 1;
              },
              stageID(name) {
                const id = _name2stageID[name];
                if (id === undefined) {
                  return -1;
                }
                return id;
              },
              stageIDs(nameList) {
                let key = 0;
                for (const name of nameList) {
                  const id = _name2stageID[name];
                  if (id !== undefined) {
                    key |= id;
                  }
                }
                return key;
              }
            };

            var index$1 = /*#__PURE__*/Object.freeze({
                __proto__: null,
                get API () { return API; },
                get AccessFlagBit () { return AccessFlagBit; },
                get Address () { return Address; },
                Attribute: Attribute,
                get AttributeName () { return AttributeName; },
                get BarrierType () { return BarrierType; },
                BindingMappingInfo: BindingMappingInfo,
                get BlendFactor () { return BlendFactor; },
                get BlendOp () { return BlendOp; },
                BlendState: BlendState,
                BlendTarget: BlendTarget,
                Buffer: Buffer,
                BufferBarrierInfo: BufferBarrierInfo,
                get BufferFlagBit () { return BufferFlagBit; },
                BufferInfo: BufferInfo,
                BufferTextureCopy: BufferTextureCopy,
                get BufferUsageBit () { return BufferUsageBit; },
                BufferViewInfo: BufferViewInfo,
                get ClearFlagBit () { return ClearFlagBit; },
                Color: Color,
                ColorAttachment: ColorAttachment,
                get ColorMask () { return ColorMask; },
                CommandBuffer: CommandBuffer,
                CommandBufferInfo: CommandBufferInfo,
                get CommandBufferType () { return CommandBufferType; },
                get ComparisonFunc () { return ComparisonFunc; },
                get CullMode () { return CullMode; },
                DESCRIPTOR_BUFFER_TYPE: DESCRIPTOR_BUFFER_TYPE,
                DESCRIPTOR_DYNAMIC_TYPE: DESCRIPTOR_DYNAMIC_TYPE,
                DESCRIPTOR_SAMPLER_TYPE: DESCRIPTOR_SAMPLER_TYPE,
                DRAW_INFO_SIZE: DRAW_INFO_SIZE,
                DepthStencilAttachment: DepthStencilAttachment,
                DepthStencilState: DepthStencilState,
                DescriptorSet: DescriptorSet,
                DescriptorSetInfo: DescriptorSetInfo,
                DescriptorSetLayout: DescriptorSetLayout,
                DescriptorSetLayoutBinding: DescriptorSetLayoutBinding,
                DescriptorSetLayoutInfo: DescriptorSetLayoutInfo,
                get DescriptorType () { return DescriptorType; },
                Device: Device,
                DeviceCaps: DeviceCaps,
                DeviceInfo: DeviceInfo,
                DeviceManager: DeviceManager,
                DeviceOptions: DeviceOptions,
                DispatchInfo: DispatchInfo,
                DrawInfo: DrawInfo,
                get DynamicStateFlagBit () { return DynamicStateFlagBit; },
                DynamicStates: DynamicStates,
                DynamicStencilStates: DynamicStencilStates,
                Extent: Extent,
                get Feature () { return Feature; },
                get Filter () { return Filter; },
                get Format () { return Format; },
                get FormatFeatureBit () { return FormatFeatureBit; },
                FormatInfo: FormatInfo,
                FormatInfos: FormatInfos,
                FormatSize: FormatSize,
                FormatSurfaceSize: FormatSurfaceSize,
                get FormatType () { return FormatType; },
                Framebuffer: Framebuffer,
                FramebufferInfo: FramebufferInfo,
                GFXObject: GFXObject,
                GeneralBarrier: GeneralBarrier,
                GeneralBarrierInfo: GeneralBarrierInfo,
                GetTypeSize: GetTypeSize,
                IndirectBuffer: IndirectBuffer,
                InputAssembler: InputAssembler,
                InputAssemblerInfo: InputAssemblerInfo,
                InputState: InputState,
                IsPowerOf2: IsPowerOf2,
                get LegacyRenderMode () { return LegacyRenderMode; },
                get LoadOp () { return LoadOp; },
                MarkerInfo: MarkerInfo,
                get MemoryAccessBit () { return MemoryAccessBit; },
                MemoryStatus: MemoryStatus,
                get MemoryUsageBit () { return MemoryUsageBit; },
                get ObjectType () { return ObjectType; },
                Offset: Offset,
                get PassType () { return PassType; },
                get PipelineBindPoint () { return PipelineBindPoint; },
                PipelineLayout: PipelineLayout,
                PipelineLayoutInfo: PipelineLayoutInfo,
                PipelineState: PipelineState,
                PipelineStateInfo: PipelineStateInfo,
                get PolygonMode () { return PolygonMode; },
                get PrimitiveMode () { return PrimitiveMode; },
                QueryPoolInfo: QueryPoolInfo,
                get QueryType () { return QueryType; },
                Queue: Queue,
                QueueInfo: QueueInfo,
                get QueueType () { return QueueType; },
                RasterizerState: RasterizerState,
                Rect: Rect,
                RenderPass: RenderPass,
                RenderPassInfo: RenderPassInfo,
                get RenderType () { return RenderType; },
                get ResolveMode () { return ResolveMode; },
                ResourceRange: ResourceRange,
                get SampleCount () { return SampleCount; },
                Sampler: Sampler,
                SamplerInfo: SamplerInfo,
                get ShadeModel () { return ShadeModel; },
                Shader: Shader,
                ShaderInfo: ShaderInfo,
                ShaderStage: ShaderStage,
                get ShaderStageFlagBit () { return ShaderStageFlagBit; },
                Size: Size,
                get Status () { return Status; },
                get StencilFace () { return StencilFace; },
                get StencilOp () { return StencilOp; },
                get StoreOp () { return StoreOp; },
                SubpassDependency: SubpassDependency,
                SubpassInfo: SubpassInfo,
                get SurfaceTransform () { return SurfaceTransform; },
                Swapchain: Swapchain,
                SwapchainInfo: SwapchainInfo,
                Texture: Texture,
                TextureBarrier: TextureBarrier,
                TextureBarrierInfo: TextureBarrierInfo,
                TextureBlit: TextureBlit,
                TextureCopy: TextureCopy,
                get TextureFlagBit () { return TextureFlagBit; },
                TextureInfo: TextureInfo,
                TextureSubresLayers: TextureSubresLayers,
                TextureSubresRange: TextureSubresRange,
                get TextureType () { return TextureType; },
                get TextureUsageBit () { return TextureUsageBit; },
                TextureViewInfo: TextureViewInfo,
                get Type () { return Type; },
                Uniform: Uniform,
                UniformBlock: UniformBlock,
                UniformInputAttachment: UniformInputAttachment,
                UniformSampler: UniformSampler,
                UniformSamplerTexture: UniformSamplerTexture,
                UniformStorageBuffer: UniformStorageBuffer,
                UniformStorageImage: UniformStorageImage,
                UniformTexture: UniformTexture,
                Viewport: Viewport,
                get VsyncMode () { return VsyncMode; },
                alignTo: alignTo,
                deviceManager: deviceManager,
                formatAlignment: formatAlignment,
                getTypedArrayConstructor: getTypedArrayConstructor
            });
            exports("gfx", index$1);

            var index = /*#__PURE__*/Object.freeze({
                __proto__: null,
                Ambient: Ambient,
                CSMLevel: CSMLevel,
                CSMOptimizationMode: CSMOptimizationMode,
                Camera: Camera,
                get CameraAperture () { return CameraAperture; },
                get CameraFOVAxis () { return CameraFOVAxis; },
                get CameraISO () { return CameraISO; },
                get CameraProjection () { return CameraProjection; },
                get CameraShutter () { return CameraShutter; },
                get CameraType () { return CameraType; },
                get CameraUsage () { return CameraUsage; },
                ColorTemperatureToRGB: ColorTemperatureToRGB,
                DirectionalLight: DirectionalLight,
                EnvironmentLightingType: EnvironmentLightingType,
                FOG_TYPE_NONE: FOG_TYPE_NONE,
                Fog: Fog,
                FogInfo: FogInfo,
                FogType: FogType,
                LODData: LODData,
                LODGroup: LODGroup,
                Light: Light,
                get LightType () { return LightType; },
                Model: Model,
                get ModelType () { return ModelType; },
                PCFType: PCFType,
                PointLight: PointLight,
                PostSettings: PostSettings,
                get ProbeClearFlag () { return ProbeClearFlag; },
                get ProbeType () { return ProbeType; },
                RangedDirectionalLight: RangedDirectionalLight,
                ReflectionProbe: ReflectionProbe,
                SKYBOX_FLAG: SKYBOX_FLAG,
                ShadowSize: ShadowSize,
                ShadowType: ShadowType,
                Shadows: Shadows,
                ShadowsInfo: ShadowsInfo,
                get SkyBoxFlagValue () { return SkyBoxFlagValue; },
                Skybox: Skybox,
                SphereLight: SphereLight,
                SpotLight: SpotLight,
                SubModel: SubModel,
                ToneMappingType: ToneMappingType,
                get TrackingType () { return TrackingType; },
                nt2lm: nt2lm
            });

            function createIA(device, data) {
              if (!data.positions) {
                errorID(16306);
                return null;
              }
              const verts = [];
              const vcount = data.positions.length / 3;
              for (let i = 0; i < vcount; ++i) {
                verts.push(data.positions[3 * i], data.positions[3 * i + 1], data.positions[3 * i + 2]);
                if (data.normals) {
                  verts.push(data.normals[3 * i], data.normals[3 * i + 1], data.normals[3 * i + 2]);
                }
                if (data.uvs) {
                  verts.push(data.uvs[2 * i], data.uvs[2 * i + 1]);
                }
                if (data.colors) {
                  verts.push(data.colors[3 * i], data.colors[3 * i + 1], data.colors[3 * i + 2]);
                }
              }
              const vfmt = [];
              vfmt.push(new Attribute(AttributeName.ATTR_POSITION, Format.RGB32F));
              if (data.normals) {
                vfmt.push(new Attribute(AttributeName.ATTR_NORMAL, Format.RGB32F));
              }
              if (data.uvs) {
                vfmt.push(new Attribute(AttributeName.ATTR_TEX_COORD, Format.RG32F));
              }
              if (data.colors) {
                vfmt.push(new Attribute(AttributeName.ATTR_COLOR, Format.RGB32F));
              }
              const vb = device.createBuffer(new BufferInfo(BufferUsageBit.VERTEX | BufferUsageBit.TRANSFER_DST, MemoryUsageBit.DEVICE, verts.length * 4, verts.length * 4 / vcount));
              vb.update(new Float32Array(verts));
              let ib = null;
              if (data.indices) {
                ib = device.createBuffer(new BufferInfo(BufferUsageBit.INDEX | BufferUsageBit.TRANSFER_DST, MemoryUsageBit.DEVICE, data.indices.length * 2, 2));
                ib.update(new Uint16Array(data.indices));
              }
              return device.createInputAssembler(new InputAssemblerInfo(vfmt, [vb], ib));
            }

            class PassInstance extends Pass {
              get parent() {
                return this._parent$;
              }
              constructor(parent, owner) {
                super(parent.root);
                this._dontNotify$ = false;
                this._parent$ = parent;
                this._owner$ = owner;
                this._doInit(this._parent$, true);
                for (let i = 0; i < this._shaderInfo.blocks.length; i++) {
                  const u = this._shaderInfo.blocks[i];
                  const block = this._blocks[u.binding];
                  const parentBlock = this._parent$.blocks[u.binding];
                  block.set(parentBlock);
                }
                this._rootBufferDirty = true;
                const paren = this._parent$;
                for (let i = 0; i < this._shaderInfo.samplerTextures.length; i++) {
                  const u = this._shaderInfo.samplerTextures[i];
                  for (let j = 0; j < u.count; j++) {
                    const sampler = paren._descriptorSet.getSampler(u.binding, j);
                    const texture = paren._descriptorSet.getTexture(u.binding, j);
                    this._descriptorSet.bindSampler(u.binding, sampler, j);
                    this._descriptorSet.bindTexture(u.binding, texture, j);
                  }
                }
                super.tryCompile();
              }
              overridePipelineStates(original, overrides) {
                this._bs.reset();
                this._rs.reset();
                this._dss.reset();
                Pass.fillPipelineInfo(this, original);
                Pass.fillPipelineInfo(this, overrides);
                this._onStateChange();
              }
              tryCompile(defineOverrides) {
                if (defineOverrides) {
                  if (!overrideMacros(this._defines, defineOverrides)) {
                    return false;
                  }
                }
                const res = super.tryCompile();
                this._onStateChange();
                return res;
              }
              beginChangeStatesSilently() {
                this._dontNotify$ = true;
              }
              endChangeStatesSilently() {
                this._dontNotify$ = false;
              }
              _syncBatchingScheme() {
                this._defines.USE_INSTANCING = false;
                this._batchingScheme = BatchingSchemes.NONE;
              }
              _onStateChange() {
                this._hash = Pass.getPassHash(this);
                this._owner$.onPassStateChange(this._dontNotify$);
              }
            }

            const addStage = config.addStage;

            var renderer = /*#__PURE__*/Object.freeze({
                __proto__: null,
                AABBPool: AABBPool,
                get AABBView () { return AABBView; },
                get BatchingSchemes () { return BatchingSchemes; },
                CameraVisFlags: CameraVisFlags,
                MaterialInstance: MaterialInstance,
                NULL_HANDLE: NULL_HANDLE,
                NodePool: NodePool$1,
                get NodeView () { return NodeView; },
                Pass: Pass,
                PassInstance: PassInstance,
                PassPool: PassPool,
                get PassStage () { return PassStage; },
                get PassView () { return PassView; },
                get PoolType () { return PoolType; },
                Render2dPool: Render2dPool,
                get Render2dView () { return Render2dView; },
                get RenderQueue () { return RenderQueue; },
                RenderScene: RenderScene,
                RenderWindow: RenderWindow,
                TextureBufferPool: TextureBufferPool,
                VisibilityFlags: VisibilityFlags,
                addStage: addStage,
                createIA: createIA,
                customizeType: customizeType,
                genHandle: genHandle,
                getBindingFromHandle: getBindingFromHandle,
                getCountFromHandle: getCountFromHandle,
                getDefaultFromType: getDefaultFromType,
                getDeviceShaderVersion: getDeviceShaderVersion,
                getOffsetFromHandle: getOffsetFromHandle,
                getStringFromType: getStringFromType,
                getTypeFromHandle: getTypeFromHandle,
                nearestPOT: nearestPOT,
                overrideMacros: overrideMacros,
                programLib: programLib,
                scene: index,
                type2reader: type2reader,
                type2validator: type2validator,
                type2writer: type2writer
            });
            exports("renderer", renderer);

            class PipelineInputAssemblerData {
              constructor() {
                this.quadIB = null;
                this.quadVB = null;
                this.quadIA = null;
              }
            } exports("PipelineInputAssemblerData", PipelineInputAssemblerData);

            class NodePool {
              constructor(poolHandlerComp) {
                this._pool = [];
                this.poolHandlerComp = poolHandlerComp;
              }
              size() {
                return this._pool.length;
              }
              clear() {
                const count = this._pool.length;
                for (let i = 0; i < count; ++i) {
                  this._pool[i].destroy();
                }
                this._pool.length = 0;
              }
              put(obj) {
                if (obj && this._pool.indexOf(obj) === -1) {
                  obj.removeFromParent();
                  const handler = this.poolHandlerComp ? obj.getComponent(this.poolHandlerComp) : null;
                  if (handler && handler.unuse) {
                    handler.unuse();
                  }
                  this._pool.push(obj);
                }
              }
              get(...args) {
                const last = this._pool.length - 1;
                if (last < 0) {
                  return null;
                } else {
                  const obj = this._pool[last];
                  this._pool.length = last;
                  const handler = this.poolHandlerComp ? obj.getComponent(this.poolHandlerComp) : null;
                  if (handler && handler.reuse) {
                    handler.reuse(arguments);
                  }
                  return obj;
                }
              }
            } exports("NodePool", NodePool);
            legacyCC.NodePool = NodePool;

            legacyCC.renderer = renderer;

        })
    };
}));
