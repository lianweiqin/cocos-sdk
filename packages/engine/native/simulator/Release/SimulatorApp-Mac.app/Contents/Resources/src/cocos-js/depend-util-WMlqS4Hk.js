System.register(['./system-info-i27D3xtL.js', './index-DWVB3RuA.js', './component-B54EjE_d.js', './asset.jsb-CpkGJOOj.js'], (function (exports) {
    'use strict';
    var cclegacy, errorID, getClassById, warnID, getError, CCClass, assertIsTrue, value, error, getClassName, isChildClassOf, BUILTIN_CLASSID_RE, getClassId, ENUM_TAG, BITMASK_TAG, Pool, getSuper, Platform, assertIsNonNullable, ccclass, applyDecoratedInitializer, serializable, editorOnly, deserializeTag, sys, Vec2, Vec3, Vec4, Quat, Color, Size, Rect, Mat4, Component, decodeUuid, Cache, parsed, files;
    return {
        setters: [function (module) {
            cclegacy = module.c;
            errorID = module.h;
            getClassById = module.Z;
            warnID = module.m;
            getError = module.g;
            CCClass = module._;
            assertIsTrue = module.o;
            value = module.v;
            error = module.K;
            getClassName = module.G;
            isChildClassOf = module.$;
            BUILTIN_CLASSID_RE = module.a0;
            getClassId = module.a1;
            ENUM_TAG = module.a2;
            BITMASK_TAG = module.a3;
            Pool = module.U;
            getSuper = module.a4;
            Platform = module.Y;
            assertIsNonNullable = module.a5;
        }, function (module) {
            ccclass = module.c;
            applyDecoratedInitializer = module.a;
            serializable = module.b;
            editorOnly = module.h;
            deserializeTag = module.a3;
            sys = module.s;
            Vec2 = module.F;
            Vec3 = module.V;
            Vec4 = module.D;
            Quat = module.Q;
            Color = module.C;
            Size = module.E;
            Rect = module.z;
            Mat4 = module.M;
        }, function (module) {
            Component = module.C;
        }, function (module) {
            decodeUuid = module.j;
            Cache = module.C;
            parsed = module.k;
            files = module.l;
        }],
        execute: (function () {

            exports({
                a: deserialize,
                c: decodeCCONBinary,
                e: packCustomObjData,
                f: deserializeAsset,
                p: parseCCONJson,
                u: unpackJSONs
            });

            var _dec, _class, _class2, _initializer;
            let MissingScript = exports("M", (_dec = ccclass('cc.MissingScript'), _dec(_class = (_class2 = class MissingScript extends Component {
              static safeFindClass(id) {
                const cls = getClassById(id);
                if (cls) {
                  return cls;
                }
                cclegacy.deserialize.reportMissingClass(id);
                return undefined;
              }
              constructor() {
                super();
                this._$erialized = _initializer && _initializer();
              }
              onLoad() {
                warnID(4600, this.node.name);
              }
            }, (_initializer = applyDecoratedInitializer(_class2.prototype, "_$erialized", [serializable, editorOnly], function () {
              return null;
            })), _class2)) || _class));
            cclegacy._MissingScript = MissingScript;
            try {
              const props = MissingScript.__values__;
              if (props.length === 0 || props[props.length - 1] !== '_$erialized') {
                errorID(16338);
                errorID(16339, props.join(', '));
              }
            } catch (e) {
              errorID(16340, `${e}`);
            }

            const VERSION = 1;
            const MAGIC = 0x4E4F4343;
            const CHUNK_ALIGN_AS = 8;
            class CCON {
              constructor(document, chunks) {
                this._document$ = document;
                this._chunks$ = chunks;
              }
              get document() {
                return this._document$;
              }
              get chunks() {
                return this._chunks$;
              }
            } exports("C", CCON);
            function parseCCONJson(json) {
              const cconPreface = json;
              return {
                chunks: cconPreface.chunks,
                document: cconPreface.document
              };
            }
            function decodeCCONBinary(bytes) {
              if (bytes.length < 16) {
                throw new InvalidCCONError(getError(13102));
              }
              const dataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
              const magic = dataView.getUint32(0, true);
              if (magic !== MAGIC) {
                throw new InvalidCCONError(getError(13100));
              }
              const version = dataView.getUint32(4, true);
              if (version !== VERSION) {
                throw new InvalidCCONError(getError(13101, version));
              }
              const dataByteLength = dataView.getUint32(8, true);
              if (dataByteLength !== dataView.byteLength) {
                throw new InvalidCCONError(getError(13102));
              }
              let chunksStart = 12;
              const jsonDataLength = dataView.getUint32(chunksStart, true);
              chunksStart += 4;
              const jsonData = new Uint8Array(dataView.buffer, chunksStart + dataView.byteOffset, jsonDataLength);
              chunksStart += jsonDataLength;
              const jsonString = decodeJson(jsonData);
              let json;
              try {
                json = JSON.parse(jsonString);
              } catch (err) {
                throw new InvalidCCONError(err);
              }
              const chunks = [];
              while (chunksStart < dataView.byteLength) {
                if (chunksStart % CHUNK_ALIGN_AS !== 0) {
                  const padding = CHUNK_ALIGN_AS - chunksStart % CHUNK_ALIGN_AS;
                  chunksStart += padding;
                }
                const chunkDataLength = dataView.getUint32(chunksStart, true);
                chunksStart += 4;
                chunks.push(new Uint8Array(dataView.buffer, chunksStart + dataView.byteOffset, chunkDataLength));
                chunksStart += chunkDataLength;
              }
              if (chunksStart !== dataView.byteLength) {
                throw new InvalidCCONError(getError(13102));
              }
              return new CCON(json, chunks);
            }
            function decodeJson(data) {
              if (typeof TextDecoder !== 'undefined') {
                return new TextDecoder().decode(data);
              } else if ('Buffer' in globalThis) {
                const {
                  Buffer
                } = globalThis;
                return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString();
              } else {
                throw new Error(getError(13104));
              }
            }
            class InvalidCCONError extends Error {}
            cclegacy.internal.parseCCONJson = parseCCONJson;
            cclegacy.internal.decodeCCONBinary = decodeCCONBinary;
            cclegacy.internal.CCON = CCON;

            function compileObjectTypeJit(sources, defaultValue, accessorToSet, propNameLiteralToSet, assumeHavePropIfIsValue) {
              if (defaultValue instanceof cclegacy.ValueType) {
                if (!assumeHavePropIfIsValue) {
                  sources.push('if(prop){');
                }
                const ctorCode = getClassName(defaultValue);
                sources.push(`s._deserializeFastDefinedObject(o${accessorToSet},prop,${ctorCode});`);
                if (!assumeHavePropIfIsValue) {
                  sources.push(`}else o${accessorToSet}=null;`);
                }
              } else {
                sources.push(`
if (prop) {
    s._deserializeAndAssignField(o, prop, ${propNameLiteralToSet});
} else {
    o${accessorToSet}=null;
}
`);
              }
            }
            const compileDeserialize = compileDeserializeJIT ;
            const DELIMITER = CCClass.Attr.DELIMETER;
            const POSTFIX_TYPE = `${DELIMITER}type`;
            const POSTFIX_EDITOR_ONLY = `${DELIMITER}editorOnly`;
            const POSTFIX_DEFAULT = `${DELIMITER}default`;
            const POSTFIX_FORMERLY_SERIALIZED_AS = `${DELIMITER}formerlySerializedAs`;
            function compileDeserializeJIT(self, klass) {
              const attrs = CCClass.Attr.getClassAttrs(klass);
              const props = klass.__values__;
              const sources = ['var prop;'];
              const fastMode = canBeDeserializedInFastMode(klass);
              for (let p = 0; p < props.length; p++) {
                const propName = props[p];
                if (attrs[propName + POSTFIX_EDITOR_ONLY]) {
                  continue;
                }
                let accessorToSet;
                let propNameLiteralToSet;
                if (CCClass.IDENTIFIER_RE.test(propName)) {
                  propNameLiteralToSet = `"${propName}"`;
                  accessorToSet = `.${propName}`;
                } else {
                  propNameLiteralToSet = CCClass.escapeForJS(propName);
                  accessorToSet = `[${propNameLiteralToSet}]`;
                }
                let accessorToGet = accessorToSet;
                if (attrs[propName + POSTFIX_FORMERLY_SERIALIZED_AS]) {
                  const propNameToRead = attrs[propName + POSTFIX_FORMERLY_SERIALIZED_AS];
                  if (CCClass.IDENTIFIER_RE.test(propNameToRead)) {
                    accessorToGet = `.${propNameToRead}`;
                  } else {
                    accessorToGet = `[${CCClass.escapeForJS(propNameToRead)}]`;
                  }
                }
                sources.push(`prop=d${accessorToGet};`);
                sources.push(`if(typeof ${'(prop)' }!=="undefined"){`);
                const defaultValue = CCClass.getDefault(attrs[propName + POSTFIX_DEFAULT]);
                const userType = attrs[propName + POSTFIX_TYPE];
                if (fastMode && (defaultValue !== undefined || userType)) {
                  const isPrimitiveTypeInFastMode = isPrimitivePropertyByDefaultOrType(defaultValue, userType);
                  if (isPrimitiveTypeInFastMode) {
                    sources.push(`o${accessorToSet}=prop;`);
                  } else {
                    compileObjectTypeJit(sources, defaultValue, accessorToSet, propNameLiteralToSet, true);
                  }
                } else {
                  sources.push(`${`if(typeof ${'(prop)' }!=="object"){` + 'o'}${accessorToSet}=prop;` + `}else{`);
                  compileObjectTypeJit(sources, defaultValue, accessorToSet, propNameLiteralToSet, false);
                  sources.push('}');
                }
                sources.push('}');
              }
              if (isChildClassOf(klass, cclegacy.Node) || isChildClassOf(klass, cclegacy.Component)) {
                {
                  const mayUsedInPersistRoot = isChildClassOf(klass, cclegacy.Node);
                  if (mayUsedInPersistRoot) {
                    sources.push('d._id&&(o._id=d._id);');
                  }
                }
              }
              if (props[props.length - 1] === '_$erialized') {
                sources.push('o._$erialized=JSON.parse(JSON.stringify(d));');
                sources.push('s._fillPlainObject(o._$erialized,d);');
              }
              return Function('s', 'o', 'd', 'k', sources.join(''));
            }
            function canBeDeserializedInFastMode(klass) {
              return BUILTIN_CLASSID_RE.test(getClassId(klass));
            }
            function isPrimitivePropertyByDefaultOrType(defaultValue, userType) {
              if (defaultValue === undefined) {
                return userType instanceof CCClass.Attr.PrimitiveType || userType === ENUM_TAG || userType === BITMASK_TAG;
              } else {
                const defaultType = typeof defaultValue;
                return defaultType === 'string' || defaultType === 'number' || defaultType === 'boolean';
              }
            }
            class DeserializerPool extends Pool {
              constructor() {
                super(deserializer => {
                  deserializer.clear();
                }, 1);
              }
            }
            DeserializerPool.prototype.get = function (details, classFinder, reportMissingClass, customEnv, ignoreEditorOnly) {
              const cache = this._get();
              if (cache) {
                cache.reset(details, classFinder, reportMissingClass, customEnv, ignoreEditorOnly);
                return cache;
              } else {
                return new _Deserializer(details, classFinder, reportMissingClass, customEnv, ignoreEditorOnly);
              }
            };
            class _Deserializer {
              get ignoreEditorOnly() {
                return this._ignoreEditorOnly$;
              }
              constructor(result, classFinder, reportMissingClass, customEnv, ignoreEditorOnly) {
                this.deserializedList = [];
                this.deserializedData = null;
                this.result = result;
                this.customEnv = customEnv;
                this._classFinder$ = classFinder;
                this._reportMissingClass$ = reportMissingClass;
                this._onDereferenced$ = classFinder === null || classFinder === void 0 ? void 0 : classFinder.onDereferenced;
                {
                  this._ignoreEditorOnly$ = ignoreEditorOnly;
                }
              }
              reset(result, classFinder, reportMissingClass, customEnv, ignoreEditorOnly) {
                this.result = result;
                this.customEnv = customEnv;
                this._classFinder$ = classFinder;
                this._reportMissingClass$ = reportMissingClass;
                this._onDereferenced$ = classFinder === null || classFinder === void 0 ? void 0 : classFinder.onDereferenced;
                {
                  this._ignoreEditorOnly$ = ignoreEditorOnly;
                }
              }
              clear() {
                this.result = null;
                this.customEnv = null;
                this.deserializedList.length = 0;
                this.deserializedData = null;
                this._classFinder$ = null;
                this._reportMissingClass$ = null;
                this._onDereferenced$ = null;
              }
              deserialize(serializedData) {
                let fromCCON = false;
                let jsonObj;
                if (serializedData instanceof CCON) {
                  fromCCON = true;
                  jsonObj = serializedData.document;
                  if (serializedData.chunks.length > 0) {
                    assertIsTrue(serializedData.chunks.length === 1);
                    this._mainBinChunk$ = serializedData.chunks[0];
                  }
                } else {
                  jsonObj = serializedData;
                }
                this._serializedData$ = jsonObj;
                this._context$ = {
                  fromCCON
                };
                const serializedRootObject = Array.isArray(jsonObj) ? jsonObj[0] : jsonObj;
                {
                  this.deserializedData = this._deserializeObject$(serializedRootObject, 0);
                }
                this._serializedData$ = undefined;
                this._mainBinChunk$ = undefined;
                this._context$ = undefined;
                return this.deserializedData;
              }
              _deserializeObject$(serialized, globalIndex, owner, propName) {
                switch (serialized.__type__) {
                  case 'TypedArray':
                    return this._deserializeTypedArrayView$(serialized);
                  case 'TypedArrayRef':
                    return this._deserializeTypedArrayViewRef$(serialized);
                  default:
                    if (serialized.__type__) {
                      return this._deserializeTypeTaggedObject$(serialized, globalIndex, owner, propName);
                    } else if (!Array.isArray(serialized)) {
                      return this._deserializePlainObject$(serialized);
                    } else {
                      return this._deserializeArray$(serialized);
                    }
                }
              }
              _deserializeTypedArrayView$(value) {
                return globalThis[value.ctor].from(value.array);
              }
              _deserializeTypedArrayViewRef$(value) {
                const {
                  offset,
                  length,
                  ctor: constructorName
                } = value;
                const obj = new globalThis[constructorName](this._mainBinChunk$.buffer, this._mainBinChunk$.byteOffset + offset, length);
                return obj;
              }
              _deserializeArray$(value) {
                const obj = new Array(value.length);
                let prop;
                for (let i = 0; i < value.length; i++) {
                  prop = value[i];
                  if (typeof prop === 'object' && prop) {
                    const isAssetType = this._deserializeAndAssignField(obj, prop, `${i}`);
                    if (isAssetType) {
                      obj[i] = null;
                    }
                  } else {
                    obj[i] = prop;
                  }
                }
                return obj;
              }
              _deserializePlainObject$(value) {
                const obj = {};
                this._fillPlainObject(obj, value);
                return obj;
              }
              _deserializeTypeTaggedObject$(value, globalIndex, owner, propName) {
                const type = value.__type__;
                const klass = this._classFinder$(type, value, owner, propName);
                if (!klass) {
                  const notReported = this._classFinder$ === getClassById;
                  if (notReported) {
                    this._reportMissingClass$(type);
                  }
                  return null;
                }
                const createObject = constructor => {
                  const obj = new constructor();
                  if (globalIndex >= 0) {
                    this.deserializedList[globalIndex] = obj;
                  }
                  return obj;
                };
                {
                  const obj = createObject(klass);
                  this._deserializeInto$(value, obj, klass);
                  return obj;
                }
              }
              _deserializeInto$(value, object, constructor, skipCustomized = false) {
                if (!skipCustomized && object[deserializeTag]) {
                  this._runCustomizedDeserialize$(value, object, constructor);
                  return;
                }
                if (object._deserialize) {
                  object._deserialize(value.content, this);
                  return;
                }
                if (cclegacy.Class._isCCClass(constructor)) {
                  this._deserializeFireClass$(object, value, constructor);
                } else {
                  this._deserializeFastDefinedObject(object, value, constructor);
                }
              }
              _runCustomizedDeserialize$(value, object, constructor) {
                const serializationInput = {
                  readProperty: name => {
                    const serializedField = value[name];
                    if (typeof serializedField !== 'object' || !serializedField) {
                      return serializedField;
                    } else {
                      return this._deserializeObjectField$(serializedField);
                    }
                  },
                  readThis: () => {
                    this._deserializeInto$(value, object, constructor, true);
                  },
                  readSuper: () => {
                    const superConstructor = getSuper(constructor);
                    if (superConstructor) {
                      this._deserializeInto$(value, object, superConstructor);
                    }
                  }
                };
                object[deserializeTag](serializationInput, this._context$);
              }
              _deserializeFireClass$(obj, serialized, klass) {
                let deserialize;
                if (klass.hasOwnProperty('__deserialize__')) {
                  deserialize = klass.__deserialize__;
                } else {
                  deserialize = compileDeserialize(this, klass);
                  try {
                    if (klass === MissingScript) {
                      const props = klass.__values__;
                      if (props.length === 0 || props[props.length - 1] !== '_$erialized') {
                        errorID(16341);
                        errorID(16342, props.join(', '));
                      }
                      const rawDeserialize = deserialize;
                      deserialize = function (deserializer, object, deserialized, constructor) {
                        rawDeserialize(deserializer, object, deserialized, constructor);
                        if (!object._$erialized) {
                          errorID(16343, JSON.stringify(deserialized));
                        }
                      };
                    }
                  } catch (e) {
                    errorID(16344, `${e}`);
                  }
                  value(klass, '__deserialize__', deserialize, true);
                }
                deserialize(this, obj, serialized, klass);
              }
              _deserializeAndAssignField(obj, serializedField, propName) {
                const id = serializedField.__id__;
                if (typeof id === 'number') {
                  const field = this.deserializedList[id];
                  if (field) {
                    obj[propName] = field;
                  } else {
                    var _this$_onDereferenced;
                    const source = this._serializedData$[id];
                    {
                      obj[propName] = this._deserializeObject$(source, id, undefined, propName);
                    }
                    (_this$_onDereferenced = this._onDereferenced$) === null || _this$_onDereferenced === void 0 ? void 0 : _this$_onDereferenced.call(this, this.deserializedList, id, obj, propName);
                  }
                } else {
                  const uuid = serializedField.__uuid__;
                  if (uuid) {
                    const expectedType = serializedField.__expectedType__;
                    this.result.push(obj, propName, uuid, expectedType);
                  } else {
                    obj[propName] = this._deserializeObject$(serializedField, -1);
                  }
                }
                return false;
              }
              _deserializeObjectField$(serializedField) {
                const id = serializedField.__id__;
                if (typeof id === 'number') {
                  const field = this.deserializedList[id];
                  if (field) {
                    return field;
                  } else {
                    const source = this._serializedData$[id];
                    const field = this._deserializeObject$(source, id, undefined, undefined);
                    return field;
                  }
                } else {
                  const uuid = serializedField.__uuid__;
                  if (uuid) {
                    serializedField.__expectedType__;
                    throw new Error(`Asset reference field serialization is currently not supported in custom serialization.`);
                  } else {
                    return this._deserializeObject$(serializedField, -1);
                  }
                }
              }
              _fillPlainObject(instance, serialized) {
                for (const propName in serialized) {
                  if (!serialized.hasOwnProperty(propName)) {
                    continue;
                  }
                  const prop = serialized[propName];
                  if (typeof prop !== 'object') {
                    if (propName !== '__type__') {
                      instance[propName] = prop;
                    }
                  } else if (prop) {
                    const isAssetType = this._deserializeAndAssignField(instance, prop, propName);
                    if (isAssetType) {
                      instance[propName] = null;
                    }
                  } else {
                    instance[propName] = null;
                  }
                }
              }
              _deserializeFastDefinedObject(instance, serialized, klass) {
                if (klass === cclegacy.Vec2) {
                  instance.x = serialized.x || 0;
                  instance.y = serialized.y || 0;
                  return;
                } else if (klass === cclegacy.Vec3) {
                  instance.x = serialized.x || 0;
                  instance.y = serialized.y || 0;
                  instance.z = serialized.z || 0;
                  return;
                } else if (klass === cclegacy.Color) {
                  instance.r = serialized.r || 0;
                  instance.g = serialized.g || 0;
                  instance.b = serialized.b || 0;
                  const a = serialized.a;
                  instance.a = a === undefined ? 255 : a;
                  return;
                } else if (klass === cclegacy.Size) {
                  instance.width = serialized.width || 0;
                  instance.height = serialized.height || 0;
                  return;
                }
                const attrs = CCClass.Attr.getClassAttrs(klass);
                const props = klass.__values__;
                if (!props) {
                  error(`Unable to deserialize ${getClassName(klass)}. ` + 'For non-CCClass types, they can only be marked as serializable by `CCClass.fastDefine`.');
                }
                for (let i = 0; i < props.length; i++) {
                  const propName = props[i];
                  let value = serialized[propName];
                  const exists = value !== undefined || serialized.hasOwnProperty(propName);
                  if (!exists) {
                    value = CCClass.getDefault(attrs[propName + POSTFIX_DEFAULT]);
                  }
                  if (typeof value !== 'object') {
                    instance[propName] = value;
                  } else if (value) {
                    this._deserializeAndAssignField(instance, value, propName);
                  } else {
                    instance[propName] = null;
                  }
                }
              }
            }
            _Deserializer.pool = new DeserializerPool();
            function deserializeDynamic(data, details, options) {
              var _options$reportMissin;
              options = options || {};
              const classFinder = options.classFinder || getClassById;
              const createAssetRefs = options.createAssetRefs || sys.platform === Platform.EDITOR_CORE;
              const customEnv = options.customEnv;
              const ignoreEditorOnly = options.ignoreEditorOnly;
              const reportMissingClass = (_options$reportMissin = options.reportMissingClass) !== null && _options$reportMissin !== void 0 ? _options$reportMissin : cclegacy.deserialize.reportMissingClass;
              details.init();
              const deserializer = _Deserializer.pool.get(details, classFinder, reportMissingClass, customEnv, ignoreEditorOnly);
              cclegacy.game._isCloning = true;
              const res = deserializer.deserialize(data);
              cclegacy.game._isCloning = false;
              _Deserializer.pool.put(deserializer);
              if (createAssetRefs) {
                details.assignAssetsBy((uuid, options) => EditorExtends.serialize.asAsset(uuid, options.type));
              }
              return res;
            }
            function parseUuidDependenciesDynamic(serialized) {
              const depends = [];
              const parseDependRecursively = (data, out) => {
                if (!data || typeof data !== 'object' || typeof data.__id__ === 'number') {
                  return;
                }
                const uuid = data.__uuid__;
                if (Array.isArray(data)) {
                  for (let i = 0, l = data.length; i < l; i++) {
                    parseDependRecursively(data[i], out);
                  }
                } else if (uuid) {
                  out.push(uuid);
                } else {
                  for (const prop in data) {
                    parseDependRecursively(data[prop], out);
                  }
                }
              };
              parseDependRecursively(serialized, depends);
              return depends;
            }

            function reportMissingClass(id) {
              {
                errorID(5302, id);
              }
            }

            const constructorMap = [Vec2, Vec3, Vec4, Quat, Color, Size, Rect, Mat4];
            function vec4LikeSetter(obj, data) {
              obj.x = data[1];
              obj.y = data[2];
              obj.z = data[3];
              obj.w = data[4];
            }
            const setterMap = [(obj, data) => {
              obj.x = data[1];
              obj.y = data[2];
            }, (obj, data) => {
              obj.x = data[1];
              obj.y = data[2];
              obj.z = data[3];
            }, vec4LikeSetter, vec4LikeSetter, (obj, data) => {
              Color.fromUint32(obj, data[1]);
            }, (obj, data) => {
              obj.width = data[1];
              obj.height = data[2];
            }, (obj, data) => {
              obj.x = data[1];
              obj.y = data[2];
              obj.width = data[3];
              obj.height = data[4];
            }, (obj, data) => {
              Mat4.fromArray(obj, data, 1);
            }];
            function deserializeBuiltinValueType(data, owner, key, value) {
              const typeIndex = value[0];
              assertIsTrue(typeIndex >= 0 && typeIndex < constructorMap.length);
              const object = new constructorMap[typeIndex]();
              const setter = setterMap[typeIndex];
              setter(object, value);
              owner[key] = object;
            }
            function deserializeBuiltinValueTypeInto(data, owner, key, value) {
              const typeIndex = value[0];
              assertIsTrue(typeIndex >= 0 && typeIndex < constructorMap.length);
              {
                const tmp = owner[key];
                const setter = setterMap[typeIndex];
                setter(tmp, value);
                owner[key] = tmp;
              }
            }

            const SUPPORT_MIN_FORMAT_VERSION = 1;
            const EMPTY_PLACEHOLDER = 0;
            const DataTypeID = {
              SimpleType: 0,
              InstanceRef: 1,
              Array_InstanceRef: 2,
              Array_AssetRefByInnerObj: 3,
              Class: 4,
              ValueTypeCreated: 5,
              AssetRefByInnerObj: 6,
              TRS: 7,
              ValueType: 8,
              Array_Class: 9,
              CustomizedClass: 10,
              Dict: 11,
              Array: 12,
              ARRAY_LENGTH: 13
            };
            const CLASS_TYPE = 0;
            const CLASS_KEYS = 1;
            const CLASS_PROP_TYPE_OFFSET = 2;
            const MASK_CLASS = 0;
            const OBJ_DATA_MASK = 0;
            const CUSTOM_OBJ_DATA_CLASS = 0;
            const CUSTOM_OBJ_DATA_CONTENT = 1;
            const DICT_JSON_LAYOUT = 0;
            const ARRAY_ITEM_VALUES = 0;
            const Refs = {
              EACH_RECORD_LENGTH: 3,
              OWNER_OFFSET: 0,
              KEY_OFFSET: 1,
              TARGET_OFFSET: 2
            };
            const File = {
              Version: 0,
              Context: 0,
              SharedUuids: 1,
              SharedStrings: 2,
              SharedClasses: 3,
              SharedMasks: 4,
              Instances: 5,
              InstanceTypes: 6,
              Refs: 7,
              DependObjs: 8,
              DependKeys: 9,
              DependUuidIndices: 10,
              ARRAY_LENGTH: 11
            };
            const PACKED_SECTIONS = File.Instances;
            class Details {
              constructor() {
                this.uuidObjList = null;
                this.uuidPropList = null;
                this.uuidList = null;
                this.uuidTypeList = [];
              }
              init(data) {
                if (data) {
                  this.uuidObjList = data[File.DependObjs];
                  this.uuidPropList = data[File.DependKeys];
                  this.uuidList = data[File.DependUuidIndices];
                } else {
                  const used = this.uuidList;
                  if (!used) {
                    this.uuidList = [];
                    this.uuidObjList = [];
                    this.uuidPropList = [];
                    this.uuidTypeList = [];
                  }
                }
              }
              reset() {
                {
                  const used = this.uuidList;
                  if (used) {
                    this.uuidList.length = 0;
                    this.uuidObjList.length = 0;
                    this.uuidPropList.length = 0;
                    this.uuidTypeList.length = 0;
                  }
                }
              }
              push(obj, propName, uuid, type) {
                this.uuidObjList.push(obj);
                this.uuidPropList.push(propName);
                this.uuidList.push(uuid);
                this.uuidTypeList.push(type || '');
              }
            } exports("D", Details);
            Details.pool = new Pool(obj => {
              obj.reset();
            }, 5);
            Details.pool.get = function () {
              return this._get() || new Details();
            };
            function dereference(refs, instances, strings) {
              const dataLength = refs.length - 1;
              let i = 0;
              const instanceOffset = refs[dataLength] * Refs.EACH_RECORD_LENGTH;
              for (; i < instanceOffset; i += Refs.EACH_RECORD_LENGTH) {
                const owner = refs[i];
                const target = instances[refs[i + Refs.TARGET_OFFSET]];
                const keyIndex = refs[i + Refs.KEY_OFFSET];
                if (keyIndex >= 0) {
                  owner[strings[keyIndex]] = target;
                } else {
                  owner[~keyIndex] = target;
                }
              }
              for (; i < dataLength; i += Refs.EACH_RECORD_LENGTH) {
                const owner = instances[refs[i]];
                const target = instances[refs[i + Refs.TARGET_OFFSET]];
                const keyIndex = refs[i + Refs.KEY_OFFSET];
                if (keyIndex >= 0) {
                  owner[strings[keyIndex]] = target;
                } else {
                  owner[~keyIndex] = target;
                }
              }
            }
            function deserializeCCObject(data, objectData) {
              const mask = data[File.SharedMasks][objectData[OBJ_DATA_MASK]];
              const clazz = mask[MASK_CLASS];
              const ctor = clazz[CLASS_TYPE];
              const obj = new ctor();
              const keys = clazz[CLASS_KEYS];
              const classTypeOffset = clazz[CLASS_PROP_TYPE_OFFSET];
              const maskTypeOffset = mask[mask.length - 1];
              let i = MASK_CLASS + 1;
              for (; i < maskTypeOffset; ++i) {
                const key = keys[mask[i]];
                obj[key] = objectData[i];
              }
              for (; i < objectData.length; ++i) {
                const key = keys[mask[i]];
                const type = clazz[mask[i] + classTypeOffset];
                const op = ASSIGNMENTS[type];
                op(data, obj, key, objectData[i]);
              }
              return obj;
            }
            function deserializeCustomCCObject(data, ctor, value) {
              const obj = new ctor();
              if (obj._deserialize) {
                obj._deserialize(value, data[File.Context]);
              } else {
                errorID(5303, getClassName(ctor));
              }
              return obj;
            }
            function assignSimple(data, owner, key, value) {
              owner[key] = value;
            }
            function assignInstanceRef(data, owner, key, value) {
              if (value >= 0) {
                owner[key] = data[File.Instances][value];
              } else {
                data[File.Refs][~value * Refs.EACH_RECORD_LENGTH] = owner;
              }
            }
            function genArrayParser(parser) {
              return (data, owner, key, value) => {
                for (let i = 0; i < value.length; ++i) {
                  parser(data, value, i, value[i]);
                }
                owner[key] = value;
              };
            }
            function parseAssetRefByInnerObj(data, owner, key, value) {
              owner[key] = null;
              data[File.DependObjs][value] = owner;
            }
            function parseClass(data, owner, key, value) {
              owner[key] = deserializeCCObject(data, value);
            }
            function parseCustomClass(data, owner, key, value) {
              const ctor = data[File.SharedClasses][value[CUSTOM_OBJ_DATA_CLASS]];
              owner[key] = deserializeCustomCCObject(data, ctor, value[CUSTOM_OBJ_DATA_CONTENT]);
            }
            function parseTRS(data, owner, key, value) {
              const typedArray = owner[key];
              typedArray.set(value);
            }
            function parseDict(data, owner, key, value) {
              const dict = value[DICT_JSON_LAYOUT];
              owner[key] = dict;
              for (let i = DICT_JSON_LAYOUT + 1; i < value.length; i += 3) {
                const subKey = value[i];
                const subType = value[i + 1];
                const subValue = value[i + 2];
                const op = ASSIGNMENTS[subType];
                op(data, dict, subKey, subValue);
              }
            }
            function parseArray(data, owner, key, value) {
              const array = value[ARRAY_ITEM_VALUES];
              for (let i = 0; i < array.length; ++i) {
                const subValue = array[i];
                const type = value[i + 1];
                if (type !== DataTypeID.SimpleType) {
                  const op = ASSIGNMENTS[type];
                  op(data, array, i, subValue);
                }
              }
              owner[key] = array;
            }
            const ASSIGNMENTS = new Array(DataTypeID.ARRAY_LENGTH);
            ASSIGNMENTS[DataTypeID.SimpleType] = assignSimple;
            ASSIGNMENTS[DataTypeID.InstanceRef] = assignInstanceRef;
            ASSIGNMENTS[DataTypeID.Array_InstanceRef] = genArrayParser(assignInstanceRef);
            ASSIGNMENTS[DataTypeID.Array_AssetRefByInnerObj] = genArrayParser(parseAssetRefByInnerObj);
            ASSIGNMENTS[DataTypeID.Class] = parseClass;
            ASSIGNMENTS[DataTypeID.ValueTypeCreated] = deserializeBuiltinValueTypeInto;
            ASSIGNMENTS[DataTypeID.AssetRefByInnerObj] = parseAssetRefByInnerObj;
            ASSIGNMENTS[DataTypeID.TRS] = parseTRS;
            ASSIGNMENTS[DataTypeID.ValueType] = deserializeBuiltinValueType;
            ASSIGNMENTS[DataTypeID.Array_Class] = genArrayParser(parseClass);
            ASSIGNMENTS[DataTypeID.CustomizedClass] = parseCustomClass;
            ASSIGNMENTS[DataTypeID.Dict] = parseDict;
            ASSIGNMENTS[DataTypeID.Array] = parseArray;
            function parseInstances(data) {
              const instances = data[File.Instances];
              const instanceTypes = data[File.InstanceTypes];
              const instanceTypesLen = instanceTypes === EMPTY_PLACEHOLDER ? 0 : instanceTypes.length;
              let rootIndex = instances[instances.length - 1];
              let normalObjectCount = instances.length - instanceTypesLen;
              if (typeof rootIndex !== 'number') {
                rootIndex = 0;
              } else {
                if (rootIndex < 0) {
                  rootIndex = ~rootIndex;
                }
                --normalObjectCount;
              }
              let insIndex = 0;
              for (; insIndex < normalObjectCount; ++insIndex) {
                instances[insIndex] = deserializeCCObject(data, instances[insIndex]);
              }
              const classes = data[File.SharedClasses];
              for (let typeIndex = 0; typeIndex < instanceTypesLen; ++typeIndex, ++insIndex) {
                let type = instanceTypes[typeIndex];
                const eachData = instances[insIndex];
                if (type >= 0) {
                  const ctor = classes[type];
                  instances[insIndex] = deserializeCustomCCObject(data, ctor, eachData);
                } else {
                  type = ~type;
                  const op = ASSIGNMENTS[type];
                  op(data, instances, insIndex, eachData);
                }
              }
              return rootIndex;
            }
            function getMissingClass(hasCustomFinder, type, reportMissingClass) {
              if (!hasCustomFinder) {
                reportMissingClass(type);
              }
              return Object;
            }
            function doLookupClass(classFinder, type, container, index, silent, hasCustomFinder, reportMissingClass) {
              let klass = classFinder(type);
              if (!klass) {
                if (silent) {
                  container[index] = ((c, i, t) => function proxy() {
                    const actualClass = classFinder(t) || getMissingClass(hasCustomFinder, t, reportMissingClass);
                    c[i] = actualClass;
                    return new actualClass();
                  })(container, index, type);
                  return;
                } else {
                  klass = getMissingClass(hasCustomFinder, type, reportMissingClass);
                }
              }
              container[index] = klass;
            }
            function lookupClasses(data, silent, customFinder, reportMissingClass) {
              const classFinder = customFinder || getClassById;
              const classes = data[File.SharedClasses];
              for (let i = 0; i < classes.length; ++i) {
                const klassLayout = classes[i];
                if (typeof klassLayout !== 'string') {
                  {
                    if (typeof klassLayout[CLASS_TYPE] === 'function') {
                      throw new Error('Can not deserialize the same JSON data again.');
                    }
                  }
                  const type = klassLayout[CLASS_TYPE];
                  doLookupClass(classFinder, type, klassLayout, CLASS_TYPE, silent, customFinder, reportMissingClass);
                } else {
                  doLookupClass(classFinder, klassLayout, classes, i, silent, customFinder, reportMissingClass);
                }
              }
            }
            function cacheMasks(data) {
              const masks = data[File.SharedMasks];
              if (masks) {
                const classes = data[File.SharedClasses];
                for (let i = 0; i < masks.length; ++i) {
                  const mask = masks[i];
                  mask[MASK_CLASS] = classes[mask[MASK_CLASS]];
                }
              }
            }
            function parseResult(data) {
              const instances = data[File.Instances];
              const sharedStrings = data[File.SharedStrings];
              const dependSharedUuids = data[File.SharedUuids];
              const dependObjs = data[File.DependObjs];
              const dependKeys = data[File.DependKeys];
              const dependUuids = data[File.DependUuidIndices];
              for (let i = 0; i < dependObjs.length; ++i) {
                const obj = dependObjs[i];
                if (typeof obj === 'number') {
                  dependObjs[i] = instances[obj];
                }
                let key = dependKeys[i];
                if (typeof key === 'number') {
                  if (key >= 0) {
                    key = sharedStrings[key];
                  } else {
                    key = ~key;
                  }
                  dependKeys[i] = key;
                }
                const uuid = dependUuids[i];
                if (typeof uuid === 'number') {
                  dependUuids[i] = dependSharedUuids[uuid];
                }
              }
            }
            function isCompiledJson(json) {
              if (Array.isArray(json)) {
                const version = json[0];
                return typeof version === 'number' || version instanceof FileInfo;
              } else {
                return false;
              }
            }
            function initializeDeserializationContext(data, details, options) {
              var _options;
              details.init(data);
              (_options = options) !== null && _options !== void 0 ? _options : options = {};
              let version = data[File.Version];
              let preprocessed = false;
              if (typeof version === 'object') {
                preprocessed = version.preprocessed;
                version = version.version;
              }
              if (version < SUPPORT_MIN_FORMAT_VERSION) {
                throw new Error(getError(5304, version));
              }
              const context = options;
              context._version = version;
              context.result = details;
              data[File.Context] = context;
              if (!preprocessed) {
                var _options$reportMissin;
                lookupClasses(data, false, options.classFinder, (_options$reportMissin = options.reportMissingClass) !== null && _options$reportMissin !== void 0 ? _options$reportMissin : deserialize.reportMissingClass);
                cacheMasks(data);
              }
            }
            function deserialize(data, details, options) {
              if (typeof data === 'string') {
                data = JSON.parse(data);
              }
              let isBorrowedDetails = false;
              if (!details) {
                const borrowedDetails = Details.pool.get();
                assertIsTrue(borrowedDetails, `Can not allocate deserialization details`);
                details = borrowedDetails;
                isBorrowedDetails = true;
              }
              let res;
              if (!isCompiledJson(data)) {
                res = deserializeDynamic(data, details, options);
              } else {
                initializeDeserializationContext(data, details, options);
                const runtimeData = data;
                cclegacy.game._isCloning = true;
                const instances = runtimeData[File.Instances];
                const rootIndex = parseInstances(runtimeData);
                cclegacy.game._isCloning = false;
                if (runtimeData[File.Refs]) {
                  dereference(runtimeData[File.Refs], instances, runtimeData[File.SharedStrings]);
                }
                parseResult(runtimeData);
                res = instances[rootIndex];
              }
              if (isBorrowedDetails) {
                Details.pool.put(details);
              }
              return res;
            }
            deserialize.Details = Details;
            deserialize.reportMissingClass = reportMissingClass;
            class FileInfo {
              constructor(version) {
                this.preprocessed = true;
                this.version = version;
              }
            }
            function unpackJSONs(data, classFinder, reportMissingClass) {
              if (data[File.Version] < SUPPORT_MIN_FORMAT_VERSION) {
                throw new Error(getError(5304, data[File.Version]));
              }
              lookupClasses(data, true, classFinder, deserialize.reportMissingClass);
              cacheMasks(data);
              const version = new FileInfo(data[File.Version]);
              const sharedUuids = data[File.SharedUuids];
              const sharedStrings = data[File.SharedStrings];
              const sharedClasses = data[File.SharedClasses];
              const sharedMasks = data[File.SharedMasks];
              const sections = data[PACKED_SECTIONS];
              for (let i = 0; i < sections.length; ++i) {
                const section = sections[i];
                section.unshift(version, sharedUuids, sharedStrings, sharedClasses, sharedMasks);
              }
              return sections;
            }
            function packCustomObjData(type, data, hasNativeDep) {
              return [SUPPORT_MIN_FORMAT_VERSION, EMPTY_PLACEHOLDER, EMPTY_PLACEHOLDER, [type], EMPTY_PLACEHOLDER, hasNativeDep ? [data, ~0] : [data], [0], EMPTY_PLACEHOLDER, [], [], []];
            }
            function hasNativeDep(data) {
              const instances = data[File.Instances];
              const rootInfo = instances[instances.length - 1];
              if (typeof rootInfo !== 'number') {
                return false;
              } else {
                return rootInfo < 0;
              }
            }
            function getDependUuidList(json) {
              const sharedUuids = json[File.SharedUuids];
              return json[File.DependUuidIndices].map(index => sharedUuids[index]);
            }
            function parseUuidDependencies(serialized) {
              if (isCompiledJson(serialized)) {
                return getDependUuidList(serialized);
              } else {
                return parseUuidDependenciesDynamic(serialized);
              }
            }
            {
              deserialize.isCompiledJson = isCompiledJson;
            }
            cclegacy.deserialize = deserialize;

            const dependMap = exports("b", new WeakMap());
            const nativeDependMap = exports("n", new WeakSet());
            const onLoadedInvokedMap = exports("o", new WeakSet());

            function deserializeAsset(json, options) {
              let classFinder;
              {
                classFinder = MissingScript.safeFindClass;
              }
              const tdInfo = Details.pool.get();
              let asset;
              try {
                asset = deserialize(json, tdInfo, {
                  classFinder,
                  customEnv: options
                });
              } catch (e) {
                error(e);
                Details.pool.put(tdInfo);
                throw e;
              }
              asset._uuid = options.__uuid__ || '';
              const uuidList = tdInfo.uuidList;
              const objList = tdInfo.uuidObjList;
              const propList = tdInfo.uuidPropList;
              const typeList = tdInfo.uuidTypeList || [];
              const depends = [];
              for (let i = 0; i < uuidList.length; i++) {
                const dependUuid = uuidList[i];
                depends[i] = {
                  uuid: decodeUuid(dependUuid),
                  owner: objList[i],
                  prop: propList[i],
                  type: getClassById(typeList[i])
                };
              }
              dependMap.set(asset, depends);
              if (asset._native) {
                nativeDependMap.add(asset);
              }
              Details.pool.put(tdInfo);
              return asset;
            }

            class DependUtil {
              static get instance() {
                if (!this._instance) {
                  this._instance = new DependUtil();
                }
                return this._instance;
              }
              constructor() {
                this._depends = new Cache();
              }
              init() {
                this._depends.clear();
              }
              getNativeDep(uuid) {
                const depend = this._depends.get(uuid);
                if (depend && depend.nativeDep) {
                  return {
                    ...depend.nativeDep
                  };
                }
                return null;
              }
              getDeps(uuid) {
                if (this._depends.has(uuid)) {
                  return this._depends.get(uuid).deps;
                }
                return [];
              }
              getDepsRecursively(uuid) {
                const exclude = Object.create(null);
                const depends = [];
                this._descend$(uuid, exclude, depends);
                return depends;
              }
              remove(uuid) {
                this._depends.remove(uuid);
              }
              parse(uuid, json) {
                let out = null;
                if (Array.isArray(json) || json.__type__ || json instanceof CCON) {
                  if (this._depends.has(uuid)) {
                    return this._depends.get(uuid);
                  }
                  if (Array.isArray(json) && (!(isCompiledJson(json)) || !hasNativeDep(json))) {
                    out = {
                      deps: this._parseDepsFromJson$(json)
                    };
                  } else {
                    try {
                      const asset = deserializeAsset(json, {
                        __uuid__: uuid
                      });
                      out = this._parseDepsFromAsset$(asset);
                      if (out.nativeDep) {
                        out.nativeDep.uuid = uuid;
                      }
                      parsed.add(`${uuid}@import`, asset);
                    } catch (e) {
                      files.remove(`${uuid}@import`);
                      out = {
                        deps: []
                      };
                    }
                  }
                } else {
                  if (this._depends.has(uuid)) {
                    out = this._depends.get(uuid);
                    if (out.parsedFromExistAsset) {
                      return out;
                    }
                  }
                  out = this._parseDepsFromAsset$(json);
                }
                this._depends.add(uuid, out);
                return out;
              }
              _parseDepsFromAsset$(asset) {
                const out = {
                  deps: [],
                  parsedFromExistAsset: true
                };
                const deps = dependMap.get(asset);
                assertIsNonNullable(deps);
                for (let i = 0, l = deps.length; i < l; i++) {
                  out.deps.push(deps[i].uuid);
                }
                if (nativeDependMap.has(asset)) {
                  out.nativeDep = asset._nativeDep;
                }
                return out;
              }
              _parseDepsFromJson$(json) {
                const depends = parseUuidDependencies(json);
                depends.forEach((uuid, index) => depends[index] = decodeUuid(uuid));
                return depends;
              }
              _descend$(uuid, exclude, depends) {
                const deps = this.getDeps(uuid);
                for (let i = 0; i < deps.length; i++) {
                  const depend = deps[i];
                  if (!exclude[depend]) {
                    exclude[depend] = true;
                    depends.push(depend);
                    this._descend$(depend, exclude, depends);
                  }
                }
              }
            } exports("g", DependUtil);
            DependUtil._instance = void 0;
            var dependUtil = exports("d", DependUtil.instance);

        })
    };
}));
