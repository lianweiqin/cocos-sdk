"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlTfConformanceError = exports.BufferBlob = exports.GltfConverter = void 0;
exports.isFilesystemPath = isFilesystemPath;
exports.getPathFromRoot = getPathFromRoot;
exports.getWorldTransformUntilRoot = getWorldTransformUntilRoot;
exports.doCreateSocket = doCreateSocket;
exports.readGltf = readGltf;
exports.isDataUri = isDataUri;
const DataURI = __importStar(require("@cocos/data-uri"));
const cc = __importStar(require("cc"));
const cc_1 = require("cc");
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
const interface_1 = require("../../../@types/interface");
const texture_base_1 = require("../texture-base");
const base64_1 = require("./base64");
const glTF_constants_1 = require("./glTF.constants");
const khr_draco_mesh_compression_1 = require("./khr-draco-mesh-compression");
const pp_geometry_1 = require("./pp-geometry");
const extras_1 = require("@cocos/fbx-gltf-conv/lib/extras");
const exotic_animation_1 = require("cc/editor/exotic-animation");
const glTF_animation_utils_1 = require("./glTF-animation-utils");
const color_utils_1 = require("cc/editor/color-utils");
function isFilesystemPath(uriInfo) {
    return !uriInfo.isDataUri;
}
function getPathFromRoot(target, root) {
    let node = target;
    let path = '';
    while (node !== null && node !== root) {
        path = `${node.name}/${path}`;
        node = node.parent;
    }
    return path.slice(0, -1);
}
function getWorldTransformUntilRoot(target, root, outPos, outRot, outScale) {
    cc_1.Vec3.set(outPos, 0, 0, 0);
    cc_1.Quat.set(outRot, 0, 0, 0, 1);
    cc_1.Vec3.set(outScale, 1, 1, 1);
    while (target !== root) {
        cc_1.Vec3.multiply(outPos, outPos, target.scale);
        cc_1.Vec3.transformQuat(outPos, outPos, target.rotation);
        cc_1.Vec3.add(outPos, outPos, target.position);
        cc_1.Quat.multiply(outRot, target.rotation, outRot);
        cc_1.Vec3.multiply(outScale, target.scale, outScale);
        target = target.parent;
    }
}
var GltfAssetKind;
(function (GltfAssetKind) {
    GltfAssetKind[GltfAssetKind["Node"] = 0] = "Node";
    GltfAssetKind[GltfAssetKind["Mesh"] = 1] = "Mesh";
    GltfAssetKind[GltfAssetKind["Texture"] = 2] = "Texture";
    GltfAssetKind[GltfAssetKind["Skin"] = 3] = "Skin";
    GltfAssetKind[GltfAssetKind["Animation"] = 4] = "Animation";
    GltfAssetKind[GltfAssetKind["Image"] = 5] = "Image";
    GltfAssetKind[GltfAssetKind["Material"] = 6] = "Material";
    GltfAssetKind[GltfAssetKind["Scene"] = 7] = "Scene";
})(GltfAssetKind || (GltfAssetKind = {}));
const qt = new cc_1.Quat();
const v3a = new cc_1.Vec3();
const v3b = new cc_1.Vec3();
const v3Min = new cc_1.Vec3();
const v3Max = new cc_1.Vec3();
function doCreateSocket(sceneNode, out, model) {
    const path = getPathFromRoot(model.parent, sceneNode);
    if (model.parent === sceneNode) {
        return;
    }
    let socket = out.find((s) => s.path === path);
    if (!socket) {
        const target = new cc.Node();
        target.name = `${model.parent.name} Socket`;
        target.parent = sceneNode;
        getWorldTransformUntilRoot(model.parent, sceneNode, v3a, qt, v3b);
        target.setPosition(v3a);
        target.setRotation(qt);
        target.setScale(v3b);
        socket = new cc.SkeletalAnimation.Socket(path, target);
        out.push(socket);
    }
    model.parent = socket.target;
}
const skinRootNotCalculated = -2;
const skinRootAbsent = -1;
const supportedExtensions = new Set([
    // Sort please
    'KHR_draco_mesh_compression',
    'KHR_materials_pbrSpecularGlossiness',
    'KHR_materials_unlit',
    'KHR_texture_transform',
]);
var AppId;
(function (AppId) {
    AppId[AppId["UNKNOWN"] = 0] = "UNKNOWN";
    AppId[AppId["ADSK_3DS_MAX"] = 1] = "ADSK_3DS_MAX";
    AppId[AppId["CINEMA4D"] = 3] = "CINEMA4D";
    AppId[AppId["MAYA"] = 5] = "MAYA";
})(AppId || (AppId = {}));
class GltfConverter {
    _gltf;
    _buffers;
    _gltfFilePath;
    get gltf() {
        return this._gltf;
    }
    get path() {
        return this._gltfFilePath;
    }
    get processedMeshes() {
        return this._processedMeshes;
    }
    get fbxMissingImagesId() {
        return this._fbxMissingImagesId;
    }
    static _defaultLogger = (level, error, args) => {
        const message = JSON.stringify({ error, arguments: args }, undefined, 4);
        switch (level) {
            case GltfConverter.LogLevel.Info:
                console.log(message);
                break;
            case GltfConverter.LogLevel.Warning:
                console.warn(message);
                break;
            case GltfConverter.LogLevel.Error:
                console.error(message);
                break;
            case GltfConverter.LogLevel.Debug:
                console.debug(message);
                break;
        }
    };
    _promotedRootNodes = [];
    _nodePathTable;
    /**
     * The parent index of each node.
     */
    _parents = [];
    /**
     * The root node of each skin.
     */
    _skinRoots = [];
    _logger;
    _processedMeshes = [];
    _socketMappings = new Map();
    _fbxMissingImagesId = [];
    constructor(_gltf, _buffers, _gltfFilePath, options) {
        this._gltf = _gltf;
        this._buffers = _buffers;
        this._gltfFilePath = _gltfFilePath;
        options = options || {};
        this._logger = options.logger || GltfConverter._defaultLogger;
        this._gltf.extensionsRequired?.forEach((extensionRequired) => this._warnIfExtensionNotSupported(extensionRequired, true));
        this._gltf.extensionsUsed?.forEach((extensionUsed) => {
            if (!this._gltf.extensionsRequired?.includes(extensionUsed)) {
                // We've warned it before.
                this._warnIfExtensionNotSupported(extensionUsed, false);
            }
        });
        if (options.promoteSingleRootNode) {
            this._promoteSingleRootNodes();
        }
        // SubAsset importers are NOT guaranteed to be executed in-order
        // so all the interdependent data should be created right here
        // We require the scene graph is a disjoint union of strict trees.
        // This is also the requirement in glTf 2.0.
        if (this._gltf.nodes !== undefined) {
            this._parents = new Array(this._gltf.nodes.length).fill(-1);
            this._gltf.nodes.forEach((node, iNode) => {
                if (node.children !== undefined) {
                    for (const iChildNode of node.children) {
                        this._parents[iChildNode] = iNode;
                    }
                }
            });
        }
        if (this._gltf.skins) {
            this._skinRoots = new Array(this._gltf.skins.length).fill(skinRootNotCalculated);
        }
        this._nodePathTable = this._createNodePathTable();
        const userData = options.userData || {};
        if (this._gltf.meshes) {
            // split the meshes
            const normals = userData.normals ?? interface_1.NormalImportSetting.require;
            const tangents = userData.tangents ?? interface_1.TangentImportSetting.require;
            const morphNormals = userData.morphNormals ?? interface_1.NormalImportSetting.exclude;
            for (let i = 0; i < this._gltf.meshes.length; i++) {
                const gltfMesh = this._gltf.meshes[i];
                const minPosition = new cc_1.Vec3(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
                const maxPosition = new cc_1.Vec3(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
                const { geometries, materialIndices, jointMaps } = pp_geometry_1.PPGeometry.skinningProcess(gltfMesh.primitives.map((gltfPrimitive, primitiveIndex) => {
                    const ppGeometry = this._readPrimitive(gltfPrimitive, i, primitiveIndex);
                    // If there are more than 4 joints, we should reduce it
                    // since our engine currently can process only up to 4 joints.
                    ppGeometry.reduceJointInfluences();
                    this._applySettings(ppGeometry, normals, tangents, morphNormals, primitiveIndex, i);
                    this._readBounds(gltfPrimitive, v3Min, v3Max);
                    cc_1.Vec3.min(minPosition, minPosition, v3Min);
                    cc_1.Vec3.max(maxPosition, maxPosition, v3Max);
                    ppGeometry.sanityCheck();
                    return ppGeometry;
                }), userData.disableMeshSplit === false ? false : true);
                this._processedMeshes.push({ geometries, materialIndices, jointMaps, minPosition, maxPosition });
            }
        }
        if (this._gltf.nodes && this._gltf.skins) {
            const nodes = this._gltf.nodes;
            const candidates = [];
            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (node.mesh !== undefined && node.skin === undefined) {
                    candidates.push(i);
                }
            }
            for (let i = 0; i < candidates.length; i++) {
                const candidate = candidates[i];
                if (candidates.some((node) => this._isAncestorOf(node, candidate))) {
                    candidates[i] = candidates[candidates.length - 1];
                    candidates.length--;
                    i--;
                }
            }
            for (let i = 0; i < candidates.length; i++) {
                const node = candidates[i];
                const parent = nodes[this._getParent(node)];
                if (parent) {
                    this._socketMappings.set(this._getNodePath(node), parent.name + ' Socket/' + nodes[node].name);
                }
            }
        }
    }
    createMesh(iGltfMesh, bGenerateLightmapUV = false, bAddVertexColor = false) {
        const processedMesh = this._processedMeshes[iGltfMesh];
        const glTFMesh = this._gltf.meshes[iGltfMesh];
        const bufferBlob = new BufferBlob();
        const vertexBundles = new Array();
        const primitives = processedMesh.geometries.map((ppGeometry, primitiveIndex) => {
            const { vertexCount, vertexStride, formats, vertexBuffer } = interleaveVertices(ppGeometry, bGenerateLightmapUV, bAddVertexColor);
            bufferBlob.setNextAlignment(0);
            vertexBundles.push({
                view: {
                    offset: bufferBlob.getLength(),
                    length: vertexBuffer.byteLength,
                    count: vertexCount,
                    stride: vertexStride,
                },
                attributes: formats,
            });
            bufferBlob.addBuffer(vertexBuffer);
            const primitive = {
                primitiveMode: ppGeometry.primitiveMode,
                jointMapIndex: ppGeometry.jointMapIndex,
                vertexBundelIndices: [primitiveIndex],
            };
            if (ppGeometry.indices !== undefined) {
                const indices = ppGeometry.indices;
                bufferBlob.setNextAlignment(indices.BYTES_PER_ELEMENT);
                primitive.indexView = {
                    offset: bufferBlob.getLength(),
                    length: indices.byteLength,
                    count: indices.length,
                    stride: indices.BYTES_PER_ELEMENT,
                };
                bufferBlob.addBuffer(indices.buffer);
            }
            return primitive;
        });
        const meshStruct = {
            primitives,
            vertexBundles,
            minPosition: processedMesh.minPosition,
            maxPosition: processedMesh.maxPosition,
            jointMaps: processedMesh.jointMaps,
        };
        const exportMorph = true;
        if (exportMorph) {
            const subMeshMorphs = processedMesh.geometries.map((ppGeometry) => {
                let nTargets = 0;
                const attributes = [];
                ppGeometry.forEachAttribute((attribute) => {
                    if (!attribute.morphs) {
                        return;
                    }
                    if (nTargets === 0) {
                        nTargets = attribute.morphs.length;
                    }
                    else if (nTargets !== attribute.morphs.length) {
                        throw new Error('Bad morph...');
                    }
                    attributes.push(attribute);
                });
                if (nTargets === 0) {
                    return null;
                }
                const targets = new Array(nTargets);
                for (let iTarget = 0; iTarget < nTargets; ++iTarget) {
                    targets[iTarget] = {
                        displacements: attributes.map((attribute) => {
                            const attributeMorph = attribute.morphs[iTarget];
                            // Align as requirement of corresponding typed array.
                            bufferBlob.setNextAlignment(attributeMorph.BYTES_PER_ELEMENT);
                            const offset = bufferBlob.getLength();
                            bufferBlob.addBuffer(attributeMorph.buffer);
                            return {
                                offset,
                                length: attributeMorph.byteLength,
                                stride: attributeMorph.BYTES_PER_ELEMENT,
                                count: attributeMorph.length,
                            };
                        }),
                    };
                }
                return {
                    attributes: attributes.map((attribute) => (0, pp_geometry_1.getGfxAttributeName)(attribute)), // TODO
                    targets,
                };
            });
            const firstNonNullSubMeshMorph = subMeshMorphs.find((subMeshMorph) => subMeshMorph !== null);
            if (firstNonNullSubMeshMorph) {
                assertGlTFConformance(subMeshMorphs.every((subMeshMorph) => !subMeshMorph || subMeshMorph.targets.length === firstNonNullSubMeshMorph.targets.length), 'glTF expects that every primitive has same number of targets');
                if (subMeshMorphs.length !== 0) {
                    assertGlTFConformance(glTFMesh.weights === undefined || glTFMesh.weights.length === firstNonNullSubMeshMorph.targets.length, 'Number of "weights" mismatch number of morph targets');
                }
                meshStruct.morph = {
                    subMeshMorphs,
                    weights: glTFMesh.weights,
                };
                // https://github.com/KhronosGroup/glTF/pull/1631
                // > Implementation note: A significant number of authoring and client implementations associate names with morph targets.
                // > While the glTF 2.0 specification currently does not provide a way to specify names,
                // > most tools use an array of strings, mesh.extras.targetNames, for this purpose.
                // > The targetNames array and all primitive targets arrays must have the same length.
                if (typeof glTFMesh.extras === 'object' && Array.isArray(glTFMesh.extras.targetNames)) {
                    const targetNames = glTFMesh.extras.targetNames;
                    if (targetNames.length === firstNonNullSubMeshMorph.targets.length &&
                        targetNames.every((elem) => typeof elem === 'string')) {
                        meshStruct.morph.targetNames = targetNames.slice();
                    }
                }
            }
        }
        const mesh = new cc.Mesh();
        mesh.name = this._getGltfXXName(GltfAssetKind.Mesh, iGltfMesh);
        mesh.assign(meshStruct, bufferBlob.getCombined());
        mesh.hash; // serialize hashes
        return mesh;
    }
    createSkeleton(iGltfSkin, sortMap) {
        const gltfSkin = this._gltf.skins[iGltfSkin];
        const skeleton = new cc.Skeleton();
        skeleton.name = this._getGltfXXName(GltfAssetKind.Skin, iGltfSkin);
        // @ts-ignore TS2551
        skeleton._joints = gltfSkin.joints.map((j) => this._mapToSocketPath(this._getNodePath(j)));
        if (gltfSkin.inverseBindMatrices !== undefined) {
            const inverseBindMatricesAccessor = this._gltf.accessors[gltfSkin.inverseBindMatrices];
            if (inverseBindMatricesAccessor.componentType !== glTF_constants_1.GltfAccessorComponentType.FLOAT || inverseBindMatricesAccessor.type !== 'MAT4') {
                throw new Error('The inverse bind matrix should be floating-point 4x4 matrix.');
            }
            const bindposes = new Array(gltfSkin.joints.length);
            const data = new Float32Array(bindposes.length * 16);
            this._readAccessor(inverseBindMatricesAccessor, createDataViewFromTypedArray(data));
            assertGlTFConformance(data.length === 16 * bindposes.length, 'Wrong data in bind-poses accessor.');
            for (let i = 0; i < bindposes.length; ++i) {
                bindposes[i] = new cc_1.Mat4(data[16 * i + 0], data[16 * i + 1], data[16 * i + 2], data[16 * i + 3], data[16 * i + 4], data[16 * i + 5], data[16 * i + 6], data[16 * i + 7], data[16 * i + 8], data[16 * i + 9], data[16 * i + 10], data[16 * i + 11], data[16 * i + 12], data[16 * i + 13], data[16 * i + 14], data[16 * i + 15]);
            }
            // @ts-ignore TS2551
            skeleton._bindposes = bindposes;
        }
        skeleton.hash; // serialize hashes
        return skeleton;
    }
    getAnimationDuration(iGltfAnimation) {
        const gltfAnimation = this._gltf.animations[iGltfAnimation];
        let duration = 0;
        gltfAnimation.channels.forEach((gltfChannel) => {
            const targetNode = gltfChannel.target.node;
            if (targetNode === undefined) {
                // When node isn't defined, channel should be ignored.
                return;
            }
            const sampler = gltfAnimation.samplers[gltfChannel.sampler];
            const inputAccessor = this._gltf.accessors[sampler.input];
            const channelDuration = inputAccessor.max !== undefined && inputAccessor.max.length === 1 ? Math.fround(inputAccessor.max[0]) : 0;
            duration = Math.max(channelDuration, duration);
        });
        return duration;
    }
    createAnimation(iGltfAnimation) {
        const gltfAnimation = this._gltf.animations[iGltfAnimation];
        const glTFTrsAnimationData = new glTF_animation_utils_1.GlTFTrsAnimationData();
        const getJointCurveData = (node) => {
            const path = this._mapToSocketPath(this._getNodePath(node));
            return glTFTrsAnimationData.addNodeAnimation(path);
        };
        let duration = 0;
        const keys = new Array();
        const keysMap = new Map();
        const getKeysIndex = (iInputAccessor) => {
            let i = keysMap.get(iInputAccessor);
            if (i === undefined) {
                const inputAccessor = this._gltf.accessors[iInputAccessor];
                const inputs = this._readAccessorIntoArray(inputAccessor);
                i = keys.length;
                keys.push(inputs);
                keysMap.set(iInputAccessor, i);
            }
            return i;
        };
        const tracks = [];
        gltfAnimation.channels.forEach((gltfChannel) => {
            const targetNode = gltfChannel.target.node;
            if (targetNode === undefined) {
                // When node isn't defined, channel should be ignored.
                return;
            }
            const jointCurveData = getJointCurveData(targetNode);
            const sampler = gltfAnimation.samplers[gltfChannel.sampler];
            const iKeys = getKeysIndex(sampler.input);
            if (gltfChannel.target.path === 'weights') {
                tracks.push(...this._glTFWeightChannelToTracks(gltfAnimation, gltfChannel, keys[iKeys]));
            }
            else {
                this._gltfChannelToCurveData(gltfAnimation, gltfChannel, jointCurveData, keys[iKeys]);
            }
            const inputAccessor = this._gltf.accessors[sampler.input];
            const channelDuration = inputAccessor.max !== undefined && inputAccessor.max.length === 1 ? Math.fround(inputAccessor.max[0]) : 0;
            duration = Math.max(channelDuration, duration);
        });
        if (this._gltf.nodes) {
            const standaloneInput = new Float32Array([0.0]);
            const r = new cc_1.Quat();
            const t = new cc_1.Vec3();
            const s = new cc_1.Vec3();
            this._gltf.nodes.forEach((node, nodeIndex) => {
                if (this._promotedRootNodes.includes(nodeIndex)) {
                    // Promoted root nodes should not have animations.
                    return;
                }
                const jointCurveData = getJointCurveData(nodeIndex);
                let m;
                if (node.matrix) {
                    m = this._readNodeMatrix(node.matrix);
                    cc_1.Mat4.toRTS(m, r, t, s);
                }
                if (!jointCurveData.position) {
                    const v = new cc_1.Vec3();
                    if (node.translation) {
                        cc_1.Vec3.set(v, node.translation[0], node.translation[1], node.translation[2]);
                    }
                    else if (m) {
                        cc_1.Vec3.copy(v, t);
                    }
                    jointCurveData.setConstantPosition(v);
                }
                if (!jointCurveData.scale) {
                    const v = new cc_1.Vec3(1, 1, 1);
                    if (node.scale) {
                        cc_1.Vec3.set(v, node.scale[0], node.scale[1], node.scale[2]);
                    }
                    else if (m) {
                        cc_1.Vec3.copy(v, s);
                    }
                    jointCurveData.setConstantScale(v);
                }
                if (!jointCurveData.rotation) {
                    const v = new cc_1.Quat();
                    if (node.rotation) {
                        this._getNodeRotation(node.rotation, v);
                    }
                    else if (m) {
                        cc_1.Quat.copy(v, r);
                    }
                    jointCurveData.setConstantRotation(v);
                }
            });
        }
        const exoticAnimation = glTFTrsAnimationData.createExotic();
        const animationClip = new cc.AnimationClip();
        animationClip.name = this._getGltfXXName(GltfAssetKind.Animation, iGltfAnimation);
        animationClip.wrapMode = cc.AnimationClip.WrapMode.Loop;
        animationClip.duration = duration;
        animationClip.sample = 30;
        animationClip.hash; // serialize hashes
        animationClip.enableTrsBlending = true;
        tracks.forEach((track) => animationClip.addTrack(track));
        animationClip[exotic_animation_1.exoticAnimationTag] = exoticAnimation;
        return animationClip;
    }
    createMaterial(iGltfMaterial, gltfAssetFinder, effectGetter, options) {
        const useVertexColors = options.useVertexColors ?? true;
        const depthWriteInAlphaModeBlend = options.depthWriteInAlphaModeBlend ?? false;
        const smartMaterialEnabled = options.smartMaterialEnabled ?? false;
        const gltfMaterial = this._gltf.materials[iGltfMaterial];
        const isUnlit = (gltfMaterial.extensions && gltfMaterial.extensions.KHR_materials_unlit) !== undefined;
        const documentExtras = this._gltf.extras;
        // Transfer dcc default material attributes.
        if (smartMaterialEnabled) {
            let appName = '';
            if (typeof documentExtras === 'object' && documentExtras && 'FBX-glTF-conv' in documentExtras) {
                const fbxExtras = documentExtras['FBX-glTF-conv'];
                // ["FBX-glTF-conv"].fbxFileHeaderInfo.sceneInfo.original.applicationName
                if (typeof fbxExtras.fbxFileHeaderInfo !== 'undefined') {
                    if (typeof fbxExtras.fbxFileHeaderInfo.sceneInfo !== 'undefined') {
                        appName = fbxExtras.fbxFileHeaderInfo.sceneInfo.original.applicationName;
                    }
                    const APP_NAME_REGEX_BLENDER = /Blender/;
                    const APP_NAME_REGEX_MAYA = /Maya/;
                    const APP_NAME_REGEX_3DSMAX = /Max/;
                    const APP_NAME_REGEX_CINEMA4D = /Cinema/;
                    const APP_NAME_REGEX_MIXAMO = /mixamo/;
                    const rawData = gltfMaterial.extras['FBX-glTF-conv'].raw;
                    // debugger;
                    if (APP_NAME_REGEX_BLENDER.test(appName) || APP_NAME_REGEX_MIXAMO.test(appName)) {
                        if (rawData.type === 'phong') {
                            return this._convertBlenderPBRMaterial(gltfMaterial, iGltfMaterial, gltfAssetFinder, effectGetter);
                        }
                    }
                    else if (APP_NAME_REGEX_MAYA.test(appName)) {
                        if (rawData.type === 'phong' || rawData.type === 'lambert') {
                            return this._convertPhongMaterial(iGltfMaterial, gltfAssetFinder, effectGetter, AppId.MAYA, rawData.properties);
                        }
                        else if (rawData.properties.Maya) {
                            if (rawData.properties.Maya.value.TypeId.value === 1398031443) {
                                return this._convertMayaStandardSurface(iGltfMaterial, gltfAssetFinder, effectGetter, rawData.properties.Maya.value);
                            }
                        }
                    }
                    else if (APP_NAME_REGEX_3DSMAX.test(appName)) {
                        if (rawData.type === 'phong' || rawData.type === 'lambert') {
                            return this._convertPhongMaterial(iGltfMaterial, gltfAssetFinder, effectGetter, AppId.ADSK_3DS_MAX, rawData.properties);
                        }
                        if (rawData.properties['3dsMax'].value.ORIGINAL_MTL) {
                            if (rawData.properties['3dsMax'].value.ORIGINAL_MTL.value === 'PHYSICAL_MTL') {
                                return this._convertMaxPhysicalMaterial(iGltfMaterial, gltfAssetFinder, effectGetter, rawData.properties['3dsMax'].value.Parameters.value);
                            }
                        }
                    }
                    else if (APP_NAME_REGEX_CINEMA4D.test(appName)) {
                        if (rawData.type === 'phong' || rawData.type === 'lambert') {
                            return this._convertPhongMaterial(iGltfMaterial, gltfAssetFinder, effectGetter, AppId.CINEMA4D, rawData.properties);
                        }
                    }
                    if (rawData.type === 'phong' || rawData.type === 'lambert') {
                        return this._convertPhongMaterial(iGltfMaterial, gltfAssetFinder, effectGetter, AppId.UNKNOWN, rawData.properties);
                    }
                }
                else {
                    console.debug('Failed to read fbx header info, default material was used');
                }
            }
            else {
                console.debug('Failed to read fbx info.');
            }
        }
        else {
            const physicalMaterial = (() => {
                if (!(0, extras_1.hasOriginalMaterialExtras)(gltfMaterial.extras)) {
                    return null;
                }
                const { originalMaterial } = gltfMaterial.extras['FBX-glTF-conv'];
                if ((0, extras_1.isAdsk3dsMaxPhysicalMaterial)(originalMaterial)) {
                    return this._convertAdskPhysicalMaterial(gltfMaterial, iGltfMaterial, gltfAssetFinder, effectGetter, originalMaterial);
                }
                else {
                    return null;
                }
            })();
            if (physicalMaterial) {
                return physicalMaterial;
            }
        }
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, iGltfMaterial);
        // @ts-ignore TS2445
        material._effectAsset = effectGetter(`db://internal/effects/${isUnlit ? 'builtin-unlit' : 'builtin-standard'}.effect`);
        const defines = {};
        const props = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        if (this._gltf.meshes) {
            for (let i = 0; i < this._gltf.meshes.length; i++) {
                const mesh = this._gltf.meshes[i];
                for (let j = 0; j < mesh.primitives.length; j++) {
                    const prim = mesh.primitives[j];
                    if (prim.material === iGltfMaterial) {
                        if (prim.attributes["COLOR_0" /* GltfSemanticName.COLOR_0 */] && useVertexColors) {
                            defines['USE_VERTEX_COLOR'] = true;
                        }
                        if (prim.attributes["TEXCOORD_1" /* GltfSemanticName.TEXCOORD_1 */]) {
                            defines['HAS_SECOND_UV'] = true;
                        }
                    }
                }
            }
        }
        // gltf Materials: https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Archived/KHR_materials_pbrSpecularGlossiness/README.md
        let hasPbrMetallicRoughness = false;
        if (gltfMaterial.pbrMetallicRoughness) {
            const pbrMetallicRoughness = gltfMaterial.pbrMetallicRoughness;
            if (pbrMetallicRoughness.baseColorTexture !== undefined) {
                hasPbrMetallicRoughness = true;
                const mainTexture = gltfAssetFinder.find('textures', pbrMetallicRoughness.baseColorTexture.index, cc.Texture2D);
                defines[isUnlit ? 'USE_TEXTURE' : 'USE_ALBEDO_MAP'] = mainTexture ? true : false;
                props['mainTexture'] = mainTexture;
                if (pbrMetallicRoughness.baseColorTexture.texCoord) {
                    defines['ALBEDO_UV'] = 'v_uv1';
                }
                if (pbrMetallicRoughness.baseColorTexture.extensions !== undefined) {
                    if (pbrMetallicRoughness.baseColorTexture.extensions.KHR_texture_transform) {
                        props['tilingOffset'] = this._khrTextureTransformToTiling(pbrMetallicRoughness.baseColorTexture.extensions.KHR_texture_transform);
                    }
                }
            }
            if (pbrMetallicRoughness.baseColorFactor) {
                hasPbrMetallicRoughness = true;
                const c = pbrMetallicRoughness.baseColorFactor;
                if (isUnlit) {
                    props['mainColor'] = new cc_1.Vec4(c[0], c[1], c[2], 1);
                }
                else {
                    props['albedoScale'] = new cc_1.Vec3(c[0], c[1], c[2]);
                }
            }
            if (pbrMetallicRoughness.metallicRoughnessTexture !== undefined) {
                hasPbrMetallicRoughness = true;
                defines['USE_PBR_MAP'] = true;
                props['pbrMap'] = gltfAssetFinder.find('textures', pbrMetallicRoughness.metallicRoughnessTexture.index, cc.Texture2D);
                props['metallic'] = 1;
                props['roughness'] = 1;
            }
            if (pbrMetallicRoughness.metallicFactor !== undefined) {
                hasPbrMetallicRoughness = true;
                props['metallic'] = pbrMetallicRoughness.metallicFactor;
            }
            if (pbrMetallicRoughness.roughnessFactor !== undefined) {
                hasPbrMetallicRoughness = true;
                props['roughness'] = pbrMetallicRoughness.roughnessFactor;
            }
        }
        if (!hasPbrMetallicRoughness) {
            if (gltfMaterial.extensions?.KHR_materials_pbrSpecularGlossiness) {
                return this._convertGltfPbrSpecularGlossiness(gltfMaterial, iGltfMaterial, gltfAssetFinder, effectGetter, depthWriteInAlphaModeBlend);
            }
        }
        if (gltfMaterial.normalTexture !== undefined) {
            const pbrNormalTexture = gltfMaterial.normalTexture;
            if (pbrNormalTexture.index !== undefined) {
                defines['USE_NORMAL_MAP'] = true;
                props['normalMap'] = gltfAssetFinder.find('textures', pbrNormalTexture.index, cc.Texture2D);
                if (pbrNormalTexture.scale !== undefined) {
                    props['normalStrenth'] = pbrNormalTexture.scale;
                }
            }
        }
        props['occlusion'] = 0.0;
        if (gltfMaterial.occlusionTexture) {
            const pbrOcclusionTexture = gltfMaterial.occlusionTexture;
            if (pbrOcclusionTexture.index !== undefined) {
                defines['USE_OCCLUSION_MAP'] = true;
                props['occlusionMap'] = gltfAssetFinder.find('textures', pbrOcclusionTexture.index, cc.Texture2D);
                if (pbrOcclusionTexture.strength !== undefined) {
                    props['occlusion'] = pbrOcclusionTexture.strength;
                }
            }
        }
        if (gltfMaterial.emissiveTexture !== undefined) {
            defines['USE_EMISSIVE_MAP'] = true;
            if (gltfMaterial.emissiveTexture.texCoord) {
                defines['EMISSIVE_UV'] = 'v_uv1';
            }
            props['emissiveMap'] = gltfAssetFinder.find('textures', gltfMaterial.emissiveTexture.index, cc.Texture2D);
        }
        if (gltfMaterial.emissiveFactor !== undefined) {
            const v = gltfMaterial.emissiveFactor;
            props['emissive'] = this._normalizeArrayToCocosColor(v)[1];
        }
        if (gltfMaterial.doubleSided) {
            states.rasterizerState.cullMode = cc_1.gfx.CullMode.NONE;
        }
        switch (gltfMaterial.alphaMode) {
            case 'BLEND': {
                const blendState = states.blendState.targets[0];
                blendState.blend = true;
                blendState.blendSrc = cc_1.gfx.BlendFactor.SRC_ALPHA;
                blendState.blendDst = cc_1.gfx.BlendFactor.ONE_MINUS_SRC_ALPHA;
                blendState.blendDstAlpha = cc_1.gfx.BlendFactor.ONE_MINUS_SRC_ALPHA;
                states.depthStencilState.depthWrite = depthWriteInAlphaModeBlend;
                break;
            }
            case 'MASK': {
                const alphaCutoff = gltfMaterial.alphaCutoff === undefined ? 0.5 : gltfMaterial.alphaCutoff;
                defines['USE_ALPHA_TEST'] = true;
                props['alphaThreshold'] = alphaCutoff;
                break;
            }
            case 'OPAQUE':
            case undefined:
                break;
            default:
                this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.UnsupportedAlphaMode, {
                    mode: gltfMaterial.alphaMode,
                    material: iGltfMaterial,
                });
                break;
        }
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [props];
        // @ts-ignore TS2445
        material._states = [states];
        return material;
    }
    getTextureParameters(gltfTexture, userData) {
        const convertWrapMode = (gltfWrapMode) => {
            if (gltfWrapMode === undefined) {
                gltfWrapMode = glTF_constants_1.GltfWrapMode.__DEFAULT;
            }
            switch (gltfWrapMode) {
                case glTF_constants_1.GltfWrapMode.CLAMP_TO_EDGE:
                    return 'clamp-to-edge';
                case glTF_constants_1.GltfWrapMode.MIRRORED_REPEAT:
                    return 'mirrored-repeat';
                case glTF_constants_1.GltfWrapMode.REPEAT:
                    return 'repeat';
                default:
                    this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.UnsupportedTextureParameter, {
                        type: 'wrapMode',
                        value: gltfWrapMode,
                        fallback: glTF_constants_1.GltfWrapMode.REPEAT,
                        sampler: gltfTexture.sampler,
                        texture: this._gltf.textures.indexOf(gltfTexture),
                    });
                    return 'repeat';
            }
        };
        const convertMagFilter = (gltfFilter) => {
            switch (gltfFilter) {
                case glTF_constants_1.GltfTextureMagFilter.NEAREST:
                    return 'nearest';
                case glTF_constants_1.GltfTextureMagFilter.LINEAR:
                    return 'linear';
                default:
                    this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.UnsupportedTextureParameter, {
                        type: 'magFilter',
                        value: gltfFilter,
                        fallback: glTF_constants_1.GltfTextureMagFilter.LINEAR,
                        sampler: gltfTexture.sampler,
                        texture: this._gltf.textures.indexOf(gltfTexture),
                    });
                    return 'linear';
            }
        };
        // Also convert mip filter.
        const convertMinFilter = (gltfFilter) => {
            switch (gltfFilter) {
                case glTF_constants_1.GltfTextureMinFilter.NEAREST:
                    return ['nearest', 'none'];
                case glTF_constants_1.GltfTextureMinFilter.LINEAR:
                    return ['linear', 'none'];
                case glTF_constants_1.GltfTextureMinFilter.NEAREST_MIPMAP_NEAREST:
                    return ['nearest', 'nearest'];
                case glTF_constants_1.GltfTextureMinFilter.LINEAR_MIPMAP_NEAREST:
                    return ['linear', 'nearest'];
                case glTF_constants_1.GltfTextureMinFilter.NEAREST_MIPMAP_LINEAR:
                    return ['nearest', 'linear'];
                case glTF_constants_1.GltfTextureMinFilter.LINEAR_MIPMAP_LINEAR:
                    return ['linear', 'linear'];
                default:
                    this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.UnsupportedTextureParameter, {
                        type: 'minFilter',
                        value: gltfFilter,
                        fallback: glTF_constants_1.GltfTextureMinFilter.LINEAR,
                        sampler: gltfTexture.sampler,
                        texture: this._gltf.textures.indexOf(gltfTexture),
                    });
                    return ['linear', 'none'];
            }
        };
        if (gltfTexture.sampler === undefined) {
            userData.wrapModeS = 'repeat';
            userData.wrapModeT = 'repeat';
        }
        else {
            const gltfSampler = this._gltf.samplers[gltfTexture.sampler];
            userData.wrapModeS = convertWrapMode(gltfSampler.wrapS);
            userData.wrapModeT = convertWrapMode(gltfSampler.wrapT);
            userData.magfilter = gltfSampler.magFilter === undefined ? texture_base_1.defaultMagFilter : convertMagFilter(gltfSampler.magFilter);
            userData.minfilter = texture_base_1.defaultMinFilter;
            if (gltfSampler.minFilter !== undefined) {
                const [min, mip] = convertMinFilter(gltfSampler.minFilter);
                userData.minfilter = min;
                userData.mipfilter = mip;
            }
        }
    }
    createScene(iGltfScene, gltfAssetFinder, withTransform = true) {
        const scene = this._getSceneNode(iGltfScene, gltfAssetFinder, withTransform);
        // update skinning root to animation root node
        scene.getComponentsInChildren(cc.SkinnedMeshRenderer).forEach((comp) => (comp.skinningRoot = scene));
        return scene;
    }
    createSockets(sceneNode) {
        const sockets = [];
        for (const pair of this._socketMappings) {
            const node = sceneNode.getChildByPath(pair[0]);
            doCreateSocket(sceneNode, sockets, node);
        }
        return sockets;
    }
    readImageInBufferView(bufferView) {
        return this._readBufferView(bufferView);
    }
    _warnIfExtensionNotSupported(name, required) {
        if (!supportedExtensions.has(name)) {
            this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.UnsupportedExtension, {
                name,
                required,
            });
        }
    }
    _promoteSingleRootNodes() {
        if (this._gltf.nodes === undefined || this._gltf.scenes === undefined) {
            return;
        }
        for (const glTFScene of this._gltf.scenes) {
            if (glTFScene.nodes !== undefined && glTFScene.nodes.length === 1) {
                // If it's the only root node in the scene.
                // We would promote it to the prefab's root(i.e the skinning root).
                // So we cannot include it as part of the joint path or animation target path.
                const rootNodeIndex = glTFScene.nodes[0];
                // We can't perform this operation if the root participates in skinning, or--
                if (this._gltf.skins && this._gltf.skins.some((skin) => skin.joints.includes(rootNodeIndex))) {
                    continue;
                }
                // animation.
                if (this._gltf.animations &&
                    this._gltf.animations.some((animation) => animation.channels.some((channel) => channel.target.node === rootNodeIndex))) {
                    continue;
                }
                this._promotedRootNodes.push(rootNodeIndex);
            }
        }
    }
    _getNodeRotation(rotation, out) {
        cc_1.Quat.set(out, rotation[0], rotation[1], rotation[2], rotation[3]);
        cc_1.Quat.normalize(out, out);
        return out;
    }
    _gltfChannelToCurveData(gltfAnimation, gltfChannel, jointCurveData, input) {
        let propName;
        if (gltfChannel.target.path === glTF_constants_1.GltfAnimationChannelTargetPath.translation) {
            propName = 'position';
        }
        else if (gltfChannel.target.path === glTF_constants_1.GltfAnimationChannelTargetPath.rotation) {
            propName = 'rotation';
        }
        else if (gltfChannel.target.path === glTF_constants_1.GltfAnimationChannelTargetPath.scale) {
            propName = 'scale';
        }
        else {
            this._logger(GltfConverter.LogLevel.Error, GltfConverter.ConverterError.UnsupportedChannelPath, {
                channel: gltfAnimation.channels.indexOf(gltfChannel),
                animation: this._gltf.animations.indexOf(gltfAnimation),
                path: gltfChannel.target.path,
            });
            return;
        }
        const gltfSampler = gltfAnimation.samplers[gltfChannel.sampler];
        const interpolation = gltfSampler.interpolation ?? glTF_constants_1.GlTfAnimationInterpolation.LINEAR;
        switch (interpolation) {
            case glTF_constants_1.GlTfAnimationInterpolation.STEP:
            case glTF_constants_1.GlTfAnimationInterpolation.LINEAR:
            case glTF_constants_1.GlTfAnimationInterpolation.CUBIC_SPLINE:
                break;
            default:
                return;
        }
        const output = this._readAccessorIntoArrayAndNormalizeAsFloat(this._gltf.accessors[gltfSampler.output]);
        jointCurveData[propName] = new glTF_animation_utils_1.GlTFTrsTrackData(interpolation, input, output);
    }
    _glTFWeightChannelToTracks(gltfAnimation, gltfChannel, times) {
        const gltfSampler = gltfAnimation.samplers[gltfChannel.sampler];
        const outputs = this._readAccessorIntoArrayAndNormalizeAsFloat(this._gltf.accessors[gltfSampler.output]);
        const targetNode = this._gltf.nodes[gltfChannel.target.node];
        const targetProcessedMesh = this._processedMeshes[targetNode.mesh];
        const tracks = new Array();
        const nSubMeshes = targetProcessedMesh.geometries.length;
        let nTarget = 0;
        for (let iSubMesh = 0; iSubMesh < nSubMeshes; ++iSubMesh) {
            const geometry = targetProcessedMesh.geometries[iSubMesh];
            if (!geometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.position)) {
                continue;
            }
            const { morphs } = geometry.getAttribute(pp_geometry_1.PPGeometry.StdSemantics.position);
            if (!morphs) {
                continue;
            }
            nTarget = morphs.length;
            break;
        }
        if (nTarget === 0) {
            console.debug(`Morph animation in ${gltfAnimation.name} on node ${this._gltf.nodes[gltfChannel.target.node]}` +
                'is going to be ignored due to lack of morph information in mesh.');
            return [];
        }
        const track = new exotic_animation_1.RealArrayTrack();
        tracks.push(track);
        track.path = new cc.animation.TrackPath()
            .toHierarchy(this._mapToSocketPath(this._getNodePath(gltfChannel.target.node)))
            .toComponent(cc.js.getClassName(cc.MeshRenderer));
        track.proxy = new cc.animation.MorphWeightsAllValueProxy();
        track.elementCount = nTarget;
        for (let iTarget = 0; iTarget < nTarget; ++iTarget) {
            const { curve } = track.channels()[iTarget];
            const frameValues = Array.from({ length: times.length }, (_, index) => {
                const value = outputs[nTarget * index + iTarget];
                const keyframeValue = { value, interpolationMode: cc.RealInterpolationMode.LINEAR };
                return keyframeValue;
            });
            curve.assignSorted(Array.from(times), frameValues);
        }
        return tracks;
    }
    _getParent(node) {
        return this._parents[node];
    }
    _getRootParent(node) {
        for (let parent = node; parent >= 0; parent = this._getParent(node)) {
            node = parent;
        }
        return node;
    }
    _commonRoot(nodes) {
        let minPathLen = Infinity;
        const paths = nodes.map((node) => {
            const path = [];
            let curNode = node;
            while (curNode >= 0) {
                path.unshift(curNode);
                curNode = this._getParent(curNode);
            }
            minPathLen = Math.min(minPathLen, path.length);
            return path;
        });
        if (paths.length === 0) {
            return -1;
        }
        const commonPath = [];
        for (let i = 0; i < minPathLen; ++i) {
            const n = paths[0][i];
            if (paths.every((path) => path[i] === n)) {
                commonPath.push(n);
            }
            else {
                break;
            }
        }
        if (commonPath.length === 0) {
            return -1;
        }
        return commonPath[commonPath.length - 1];
    }
    _getSkinRoot(skin) {
        let result = this._skinRoots[skin];
        if (result === skinRootNotCalculated) {
            result = this._commonRoot(this._gltf.skins[skin].joints);
            this._skinRoots[skin] = result;
        }
        return result;
    }
    _readPrimitive(glTFPrimitive, meshIndex, primitiveIndex) {
        let decodedDracoGeometry = null;
        if (glTFPrimitive.extensions) {
            for (const extensionName of Object.keys(glTFPrimitive.extensions)) {
                const extension = glTFPrimitive.extensions[extensionName];
                switch (extensionName) {
                    case 'KHR_draco_mesh_compression':
                        decodedDracoGeometry = this._decodeDracoGeometry(glTFPrimitive, extension);
                        break;
                }
            }
        }
        const primitiveMode = this._getPrimitiveMode(glTFPrimitive.mode === undefined ? glTF_constants_1.GltfPrimitiveMode.__DEFAULT : glTFPrimitive.mode);
        let indices;
        if (glTFPrimitive.indices !== undefined) {
            let data;
            if (decodedDracoGeometry && decodedDracoGeometry.indices) {
                data = decodedDracoGeometry.indices;
            }
            else {
                const indicesAccessor = this._gltf.accessors[glTFPrimitive.indices];
                data = this._readAccessorIntoArray(indicesAccessor);
            }
            indices = data;
        }
        if (!("POSITION" /* GltfSemanticName.POSITION */ in glTFPrimitive.attributes)) {
            throw new Error('The primitive doesn\'t contains positions.');
        }
        // TODO: mismatch in glTF-sample-module:Monster-Draco?
        const nVertices = decodedDracoGeometry
            ? decodedDracoGeometry.vertices["POSITION" /* GltfSemanticName.POSITION */].length / 3
            : this._gltf.accessors[glTFPrimitive.attributes["POSITION" /* GltfSemanticName.POSITION */]].count;
        const ppGeometry = new pp_geometry_1.PPGeometry(nVertices, primitiveMode, indices);
        for (const attributeName of Object.getOwnPropertyNames(glTFPrimitive.attributes)) {
            const attributeAccessor = this._gltf.accessors[glTFPrimitive.attributes[attributeName]];
            let data;
            if (decodedDracoGeometry && attributeName in decodedDracoGeometry.vertices) {
                const dracoDecodedAttribute = decodedDracoGeometry.vertices[attributeName];
                data = dracoDecodedAttribute;
            }
            else {
                const plainAttribute = this._readAccessorIntoArray(attributeAccessor);
                data = plainAttribute;
            }
            const semantic = glTFAttributeNameToPP(attributeName);
            const components = this._getComponentsPerAttribute(attributeAccessor.type);
            ppGeometry.setAttribute(semantic, data, components);
        }
        if (glTFPrimitive.targets) {
            const attributes = Object.getOwnPropertyNames(glTFPrimitive.targets[0]);
            for (const attribute of attributes) {
                // Check if the morph-attributes are valid.
                const semantic = glTFAttributeNameToPP(attribute);
                if (!pp_geometry_1.PPGeometry.isStdSemantic(semantic) ||
                    ![pp_geometry_1.PPGeometry.StdSemantics.position, pp_geometry_1.PPGeometry.StdSemantics.normal, pp_geometry_1.PPGeometry.StdSemantics.tangent].includes(semantic)) {
                    throw new Error(`Only position, normal, tangent attribute are morph-able, but provide ${attribute}`);
                }
                assertGlTFConformance(ppGeometry.hasAttribute(semantic), `Primitive do not have attribute ${attribute} for morph.`);
                const ppAttribute = ppGeometry.getAttribute(semantic);
                ppAttribute.morphs = new Array(glTFPrimitive.targets.length);
                for (let iTarget = 0; iTarget < glTFPrimitive.targets.length; ++iTarget) {
                    const morphTarget = glTFPrimitive.targets[iTarget];
                    // All targets shall have same morph-attributes.
                    assertGlTFConformance(attribute in morphTarget, 'Morph attributes in all target must be same.');
                    // Extracts the displacements.
                    const attributeAccessor = this._gltf.accessors[morphTarget[attribute]];
                    const morphDisplacement = this._readAccessorIntoArray(attributeAccessor);
                    ppAttribute.morphs[iTarget] = morphDisplacement;
                    // const mainData = ppGeometry.getAttribute(semantic).data;
                    // assertGlTFConformance(ppGeometry.length === data.length,
                    //     `Count of morph attribute ${targetAttribute} mismatch which in primitive.`);
                }
            }
            // If all targets are zero, which means no any displacement, we exclude it from morphing.
            // Should we?
            // Edit: in cocos/3d-tasks#11585 we can see that
            // in mesh 0 there are 11 primitives, 8 of them have empty morph data.
            // So I decide to silence the warning and leave it as `verbose`.
            let nonEmptyMorph = false;
            ppGeometry.forEachAttribute((attribute) => {
                if (!nonEmptyMorph &&
                    attribute.morphs &&
                    attribute.morphs.some((displacement) => displacement.some((v) => v !== 0))) {
                    nonEmptyMorph = true;
                }
            });
            if (!nonEmptyMorph) {
                this._logger(GltfConverter.LogLevel.Debug, GltfConverter.ConverterError.EmptyMorph, {
                    mesh: meshIndex,
                    primitive: primitiveIndex,
                });
            }
        }
        return ppGeometry;
    }
    _decodeDracoGeometry(glTFPrimitive, extension) {
        const bufferView = this._gltf.bufferViews[extension.bufferView];
        const buffer = this._buffers[bufferView.buffer];
        const bufferViewOffset = bufferView.byteOffset === undefined ? 0 : bufferView.byteOffset;
        const compressedData = buffer.slice(bufferViewOffset, bufferViewOffset + bufferView.byteLength);
        const options = {
            buffer: new Int8Array(compressedData),
            attributes: {},
        };
        if (glTFPrimitive.indices !== undefined) {
            options.indices = this._getAttributeBaseTypeStorage(this._gltf.accessors[glTFPrimitive.indices].componentType);
        }
        for (const attributeName of Object.keys(extension.attributes)) {
            if (attributeName in glTFPrimitive.attributes) {
                const accessor = this._gltf.accessors[glTFPrimitive.attributes[attributeName]];
                options.attributes[attributeName] = {
                    uniqueId: extension.attributes[attributeName],
                    storageConstructor: this._getAttributeBaseTypeStorage(accessor.componentType),
                    components: this._getComponentsPerAttribute(accessor.type),
                };
            }
        }
        return (0, khr_draco_mesh_compression_1.decodeDracoGeometry)(options);
    }
    _readBounds(glTFPrimitive, minPosition, maxPosition) {
        // https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#accessors-bounds
        // > JavaScript client implementations should convert JSON-parsed floating-point doubles to single precision,
        // > when componentType is 5126 (FLOAT).
        const iPositionAccessor = glTFPrimitive.attributes["POSITION" /* GltfSemanticName.POSITION */];
        if (iPositionAccessor !== undefined) {
            const positionAccessor = this._gltf.accessors[iPositionAccessor];
            if (positionAccessor.min) {
                if (positionAccessor.componentType === glTF_constants_1.GltfAccessorComponentType.FLOAT) {
                    minPosition.x = Math.fround(positionAccessor.min[0]);
                    minPosition.y = Math.fround(positionAccessor.min[1]);
                    minPosition.z = Math.fround(positionAccessor.min[2]);
                }
                else {
                    minPosition.x = positionAccessor.min[0];
                    minPosition.y = positionAccessor.min[1];
                    minPosition.z = positionAccessor.min[2];
                }
            }
            if (positionAccessor.max) {
                if (positionAccessor.componentType === glTF_constants_1.GltfAccessorComponentType.FLOAT) {
                    maxPosition.x = Math.fround(positionAccessor.max[0]);
                    maxPosition.y = Math.fround(positionAccessor.max[1]);
                    maxPosition.z = Math.fround(positionAccessor.max[2]);
                }
                else {
                    maxPosition.x = positionAccessor.max[0];
                    maxPosition.y = positionAccessor.max[1];
                    maxPosition.z = positionAccessor.max[2];
                }
            }
        }
    }
    _applySettings(ppGeometry, normalImportSetting, tangentImportSetting, morphNormalsImportSetting, primitiveIndex, meshIndex) {
        if (normalImportSetting === interface_1.NormalImportSetting.recalculate ||
            (normalImportSetting === interface_1.NormalImportSetting.require && !ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal))) {
            const normals = ppGeometry.calculateNormals();
            ppGeometry.setAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal, normals, 3);
        }
        else if (normalImportSetting === interface_1.NormalImportSetting.exclude && ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal)) {
            ppGeometry.deleteAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal);
        }
        if (tangentImportSetting === interface_1.TangentImportSetting.recalculate ||
            (tangentImportSetting === interface_1.TangentImportSetting.require && !ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.tangent))) {
            if (!ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal)) {
                this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.FailedToCalculateTangents, {
                    reason: 'normal',
                    primitive: primitiveIndex,
                    mesh: meshIndex,
                });
            }
            else if (!ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.texcoord)) {
                this._logger(GltfConverter.LogLevel.Debug, GltfConverter.ConverterError.FailedToCalculateTangents, {
                    reason: 'uv',
                    primitive: primitiveIndex,
                    mesh: meshIndex,
                });
            }
            else {
                const tangents = ppGeometry.calculateTangents();
                ppGeometry.setAttribute(pp_geometry_1.PPGeometry.StdSemantics.tangent, tangents, 4);
            }
        }
        else if (tangentImportSetting === interface_1.TangentImportSetting.exclude && ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.tangent)) {
            ppGeometry.deleteAttribute(pp_geometry_1.PPGeometry.StdSemantics.tangent);
        }
        if (morphNormalsImportSetting === interface_1.NormalImportSetting.exclude && ppGeometry.hasAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal)) {
            const normalAttribute = ppGeometry.getAttribute(pp_geometry_1.PPGeometry.StdSemantics.normal);
            normalAttribute.morphs = null;
        }
    }
    _readBufferView(bufferView) {
        const buffer = this._buffers[bufferView.buffer];
        return Buffer.from(buffer.buffer, buffer.byteOffset + (bufferView.byteOffset || 0), bufferView.byteLength);
    }
    _readAccessorIntoArray(gltfAccessor) {
        const storageConstructor = this._getAttributeBaseTypeStorage(gltfAccessor.componentType);
        const result = new storageConstructor(gltfAccessor.count * this._getComponentsPerAttribute(gltfAccessor.type));
        this._readAccessor(gltfAccessor, createDataViewFromTypedArray(result));
        if (gltfAccessor.sparse !== undefined) {
            this._applyDeviation(gltfAccessor, result);
        }
        return result;
    }
    _readAccessorIntoArrayAndNormalizeAsFloat(gltfAccessor) {
        let outputs = this._readAccessorIntoArray(gltfAccessor);
        if (!(outputs instanceof Float32Array)) {
            const normalizedOutput = new Float32Array(outputs.length);
            const normalize = (() => {
                if (outputs instanceof Int8Array) {
                    return (value) => {
                        return Math.max(value / 127.0, -1.0);
                    };
                }
                else if (outputs instanceof Uint8Array) {
                    return (value) => {
                        return value / 255.0;
                    };
                }
                else if (outputs instanceof Int16Array) {
                    return (value) => {
                        return Math.max(value / 32767.0, -1.0);
                    };
                }
                else if (outputs instanceof Uint16Array) {
                    return (value) => {
                        return value / 65535.0;
                    };
                }
                else {
                    return (value) => {
                        return value;
                    };
                }
            })();
            for (let i = 0; i < outputs.length; ++i) {
                normalizedOutput[i] = normalize(outputs[i]); // Do normalize.
            }
            outputs = normalizedOutput;
        }
        return outputs;
    }
    _getSceneNode(iGltfScene, gltfAssetFinder, withTransform = true) {
        const sceneName = this._getGltfXXName(GltfAssetKind.Scene, iGltfScene);
        const gltfScene = this._gltf.scenes[iGltfScene];
        let sceneNode;
        if (!gltfScene.nodes || gltfScene.nodes.length === 0) {
            sceneNode = new cc.Node(sceneName);
        }
        else {
            const glTFSceneRootNodes = gltfScene.nodes;
            const mapping = new Array(this._gltf.nodes.length).fill(null);
            if (gltfScene.nodes.length === 1 && this._promotedRootNodes.includes(gltfScene.nodes[0])) {
                const promotedRootNode = gltfScene.nodes[0];
                sceneNode = this._createEmptyNodeRecursive(promotedRootNode, mapping, withTransform);
            }
            else {
                sceneNode = new cc.Node(sceneName);
                for (const node of gltfScene.nodes) {
                    const root = this._createEmptyNodeRecursive(node, mapping, withTransform);
                    root.parent = sceneNode;
                }
            }
            mapping.forEach((node, iGltfNode) => {
                this._setupNode(iGltfNode, mapping, gltfAssetFinder, sceneNode, glTFSceneRootNodes);
            });
        }
        return sceneNode;
    }
    _createEmptyNodeRecursive(iGltfNode, mapping, withTransform = true) {
        const gltfNode = this._gltf.nodes[iGltfNode];
        const result = this._createEmptyNode(iGltfNode, withTransform);
        if (gltfNode.children !== undefined) {
            for (const child of gltfNode.children) {
                const childResult = this._createEmptyNodeRecursive(child, mapping, withTransform);
                childResult.parent = result;
            }
        }
        mapping[iGltfNode] = result;
        return result;
    }
    _setupNode(iGltfNode, mapping, gltfAssetFinder, sceneNode, glTFSceneRootNodes) {
        const node = mapping[iGltfNode];
        if (node === null) {
            return;
        }
        const gltfNode = this._gltf.nodes[iGltfNode];
        if (gltfNode.mesh !== undefined) {
            let modelComponent = null;
            if (gltfNode.skin === undefined) {
                modelComponent = node.addComponent(cc.MeshRenderer);
            }
            else {
                const skinningModelComponent = node.addComponent(cc.SkinnedMeshRenderer);
                const skeleton = gltfAssetFinder.find('skeletons', gltfNode.skin, cc.Skeleton);
                if (skeleton) {
                    skinningModelComponent.skeleton = skeleton;
                }
                const skinRoot = mapping[this._getSkinRoot(gltfNode.skin)];
                if (skinRoot === null) {
                    // They do not have common root.
                    // This may be caused by root parent nodes of them are different but they are all under same scene.
                    const glTFSkin = this.gltf.skins[gltfNode.skin];
                    const isUnderSameScene = glTFSkin.joints.every((joint) => glTFSceneRootNodes.includes(this._getRootParent(joint)));
                    if (isUnderSameScene) {
                        skinningModelComponent.skinningRoot = sceneNode;
                    }
                    else {
                        this._logger(GltfConverter.LogLevel.Error, GltfConverter.ConverterError.ReferenceSkinInDifferentScene, {
                            node: iGltfNode,
                            skin: gltfNode.skin,
                        });
                    }
                }
                else {
                    // assign a temporary root
                    skinningModelComponent.skinningRoot = skinRoot;
                }
                modelComponent = skinningModelComponent;
            }
            const mesh = gltfAssetFinder.find('meshes', gltfNode.mesh, cc.Mesh);
            if (mesh) {
                // @ts-ignore TS2445
                modelComponent._mesh = mesh;
            }
            const gltfMesh = this.gltf.meshes[gltfNode.mesh];
            const processedMesh = this._processedMeshes[gltfNode.mesh];
            const materials = processedMesh.materialIndices.map((idx) => {
                const gltfPrimitive = gltfMesh.primitives[idx];
                if (gltfPrimitive.material === undefined) {
                    return null;
                }
                else {
                    const material = gltfAssetFinder.find('materials', gltfPrimitive.material, cc.Material);
                    if (material) {
                        return material;
                    }
                }
                return null;
            });
            // @ts-ignore TS2445
            modelComponent._materials = materials;
        }
    }
    _createEmptyNode(iGltfNode, withTransform = true) {
        const gltfNode = this._gltf.nodes[iGltfNode];
        const nodeName = this._getGltfXXName(GltfAssetKind.Node, iGltfNode);
        const node = new cc.Node(nodeName);
        if (!withTransform) {
            return node;
        }
        if (gltfNode.translation) {
            node.setPosition(gltfNode.translation[0], gltfNode.translation[1], gltfNode.translation[2]);
        }
        if (gltfNode.rotation) {
            node.setRotation(this._getNodeRotation(gltfNode.rotation, new cc_1.Quat()));
        }
        if (gltfNode.scale) {
            node.setScale(gltfNode.scale[0], gltfNode.scale[1], gltfNode.scale[2]);
        }
        if (gltfNode.matrix) {
            const ns = gltfNode.matrix;
            const m = this._readNodeMatrix(ns);
            const t = new cc_1.Vec3();
            const r = new cc_1.Quat();
            const s = new cc_1.Vec3();
            cc_1.Mat4.toRTS(m, r, t, s);
            node.setPosition(t);
            node.setRotation(r);
            node.setScale(s);
        }
        return node;
    }
    _readNodeMatrix(ns) {
        return new cc_1.Mat4(ns[0], ns[1], ns[2], ns[3], ns[4], ns[5], ns[6], ns[7], ns[8], ns[9], ns[10], ns[11], ns[12], ns[13], ns[14], ns[15]);
    }
    _getNodePath(node) {
        return this._nodePathTable[node];
    }
    _isAncestorOf(parent, child) {
        if (parent !== child) {
            while (child >= 0) {
                if (child === parent) {
                    return true;
                }
                child = this._getParent(child);
            }
        }
        return false;
    }
    _mapToSocketPath(path) {
        for (const pair of this._socketMappings) {
            if (path !== pair[0] && !path.startsWith(pair[0] + '/')) {
                continue;
            }
            return pair[1] + path.slice(pair[0].length);
        }
        return path;
    }
    _createNodePathTable() {
        if (this._gltf.nodes === undefined) {
            return [];
        }
        const parentTable = new Array(this._gltf.nodes.length).fill(-1);
        this._gltf.nodes.forEach((gltfNode, nodeIndex) => {
            if (gltfNode.children) {
                gltfNode.children.forEach((iChildNode) => {
                    parentTable[iChildNode] = nodeIndex;
                });
                const names = gltfNode.children.map((iChildNode) => {
                    const childNode = this._gltf.nodes[iChildNode];
                    let name = childNode.name;
                    if (typeof name !== 'string' || name.length === 0) {
                        name = null;
                    }
                    return name;
                });
                const uniqueNames = makeUniqueNames(names, uniqueChildNodeNameGenerator);
                uniqueNames.forEach((uniqueName, iUniqueName) => {
                    this._gltf.nodes[gltfNode.children[iUniqueName]].name = uniqueName;
                });
            }
        });
        const nodeNames = new Array(this._gltf.nodes.length).fill('');
        for (let iNode = 0; iNode < nodeNames.length; ++iNode) {
            nodeNames[iNode] = this._getGltfXXName(GltfAssetKind.Node, iNode);
        }
        const result = new Array(this._gltf.nodes.length).fill('');
        this._gltf.nodes.forEach((gltfNode, nodeIndex) => {
            const segments = [];
            for (let i = nodeIndex; i >= 0; i = parentTable[i]) {
                // Promoted node is not part of node path
                if (!this._promotedRootNodes.includes(i)) {
                    segments.unshift(nodeNames[i]);
                }
            }
            result[nodeIndex] = segments.join('/');
        });
        return result;
    }
    /**
     * Note, if `bufferView` property is not defined, this method will do nothing.
     * So you should ensure that the data area of `outputBuffer` is filled with `0`s.
     * @param gltfAccessor
     * @param outputBuffer
     * @param outputStride
     */
    _readAccessor(gltfAccessor, outputBuffer, outputStride = 0) {
        // When not defined, accessor must be initialized with zeros.
        if (gltfAccessor.bufferView === undefined) {
            return;
        }
        const gltfBufferView = this._gltf.bufferViews[gltfAccessor.bufferView];
        const componentsPerAttribute = this._getComponentsPerAttribute(gltfAccessor.type);
        const bytesPerElement = this._getBytesPerComponent(gltfAccessor.componentType);
        if (outputStride === 0) {
            outputStride = componentsPerAttribute * bytesPerElement;
        }
        const inputStartOffset = (gltfAccessor.byteOffset !== undefined ? gltfAccessor.byteOffset : 0) +
            (gltfBufferView.byteOffset !== undefined ? gltfBufferView.byteOffset : 0);
        const inputBuffer = createDataViewFromBuffer(this._buffers[gltfBufferView.buffer], inputStartOffset);
        const inputStride = gltfBufferView.byteStride !== undefined ? gltfBufferView.byteStride : componentsPerAttribute * bytesPerElement;
        const componentReader = this._getComponentReader(gltfAccessor.componentType);
        const componentWriter = this._getComponentWriter(gltfAccessor.componentType);
        for (let iAttribute = 0; iAttribute < gltfAccessor.count; ++iAttribute) {
            const i = createDataViewFromTypedArray(inputBuffer, inputStride * iAttribute);
            const o = createDataViewFromTypedArray(outputBuffer, outputStride * iAttribute);
            for (let iComponent = 0; iComponent < componentsPerAttribute; ++iComponent) {
                const componentBytesOffset = bytesPerElement * iComponent;
                const value = componentReader(i, componentBytesOffset);
                componentWriter(o, componentBytesOffset, value);
            }
        }
    }
    _applyDeviation(glTFAccessor, baseValues) {
        const { sparse } = glTFAccessor;
        // Sparse indices
        const indicesBufferView = this._gltf.bufferViews[sparse.indices.bufferView];
        const indicesBuffer = this._buffers[indicesBufferView.buffer];
        const indicesSc = this._getAttributeBaseTypeStorage(sparse.indices.componentType);
        const sparseIndices = new indicesSc(indicesBuffer.buffer, indicesBuffer.byteOffset + (indicesBufferView.byteOffset || 0) + (sparse.indices.byteOffset || 0), sparse.count);
        // Sparse values
        const valuesBufferView = this._gltf.bufferViews[sparse.values.bufferView];
        const valuesBuffer = this._buffers[valuesBufferView.buffer];
        const valuesSc = this._getAttributeBaseTypeStorage(glTFAccessor.componentType);
        const sparseValues = new valuesSc(valuesBuffer.buffer, valuesBuffer.byteOffset + (valuesBufferView.byteOffset || 0) + (sparse.values.byteOffset || 0));
        const components = this._getComponentsPerAttribute(glTFAccessor.type);
        for (let iComponent = 0; iComponent < components; ++iComponent) {
            for (let iSparseIndex = 0; iSparseIndex < sparseIndices.length; ++iSparseIndex) {
                const sparseIndex = sparseIndices[iSparseIndex];
                baseValues[components * sparseIndex + iComponent] = sparseValues[components * iSparseIndex + iComponent];
            }
        }
    }
    _getPrimitiveMode(mode) {
        if (mode === undefined) {
            mode = glTF_constants_1.GltfPrimitiveMode.__DEFAULT;
        }
        switch (mode) {
            case glTF_constants_1.GltfPrimitiveMode.POINTS:
                return cc_1.gfx.PrimitiveMode.POINT_LIST;
            case glTF_constants_1.GltfPrimitiveMode.LINES:
                return cc_1.gfx.PrimitiveMode.LINE_LIST;
            case glTF_constants_1.GltfPrimitiveMode.LINE_LOOP:
                return cc_1.gfx.PrimitiveMode.LINE_LOOP;
            case glTF_constants_1.GltfPrimitiveMode.LINE_STRIP:
                return cc_1.gfx.PrimitiveMode.LINE_STRIP;
            case glTF_constants_1.GltfPrimitiveMode.TRIANGLES:
                return cc_1.gfx.PrimitiveMode.TRIANGLE_LIST;
            case glTF_constants_1.GltfPrimitiveMode.TRIANGLE_STRIP:
                return cc_1.gfx.PrimitiveMode.TRIANGLE_STRIP;
            case glTF_constants_1.GltfPrimitiveMode.TRIANGLE_FAN:
                return cc_1.gfx.PrimitiveMode.TRIANGLE_FAN;
            default:
                throw new Error(`Unrecognized primitive mode: ${mode}.`);
        }
    }
    _getAttributeBaseTypeStorage(componentType) {
        switch (componentType) {
            case glTF_constants_1.GltfAccessorComponentType.BYTE:
                return Int8Array;
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_BYTE:
                return Uint8Array;
            case glTF_constants_1.GltfAccessorComponentType.SHORT:
                return Int16Array;
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_SHORT:
                return Uint16Array;
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_INT:
                return Uint32Array;
            case glTF_constants_1.GltfAccessorComponentType.FLOAT:
                return Float32Array;
            default:
                throw new Error(`Unrecognized component type: ${componentType}`);
        }
    }
    _getComponentsPerAttribute(type) {
        return (0, glTF_constants_1.getGltfAccessorTypeComponents)(type);
    }
    _getBytesPerComponent(componentType) {
        switch (componentType) {
            case glTF_constants_1.GltfAccessorComponentType.BYTE:
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_BYTE:
                return 1;
            case glTF_constants_1.GltfAccessorComponentType.SHORT:
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_SHORT:
                return 2;
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_INT:
            case glTF_constants_1.GltfAccessorComponentType.FLOAT:
                return 4;
            default:
                throw new Error(`Unrecognized component type: ${componentType}`);
        }
    }
    _getComponentReader(componentType) {
        switch (componentType) {
            case glTF_constants_1.GltfAccessorComponentType.BYTE:
                return (buffer, offset) => buffer.getInt8(offset);
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_BYTE:
                return (buffer, offset) => buffer.getUint8(offset);
            case glTF_constants_1.GltfAccessorComponentType.SHORT:
                return (buffer, offset) => buffer.getInt16(offset, DataViewUseLittleEndian);
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_SHORT:
                return (buffer, offset) => buffer.getUint16(offset, DataViewUseLittleEndian);
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_INT:
                return (buffer, offset) => buffer.getUint32(offset, DataViewUseLittleEndian);
            case glTF_constants_1.GltfAccessorComponentType.FLOAT:
                return (buffer, offset) => buffer.getFloat32(offset, DataViewUseLittleEndian);
            default:
                throw new Error(`Unrecognized component type: ${componentType}`);
        }
    }
    _getComponentWriter(componentType) {
        switch (componentType) {
            case glTF_constants_1.GltfAccessorComponentType.BYTE:
                return (buffer, offset, value) => buffer.setInt8(offset, value);
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_BYTE:
                return (buffer, offset, value) => buffer.setUint8(offset, value);
            case glTF_constants_1.GltfAccessorComponentType.SHORT:
                return (buffer, offset, value) => buffer.setInt16(offset, value, DataViewUseLittleEndian);
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_SHORT:
                return (buffer, offset, value) => buffer.setUint16(offset, value, DataViewUseLittleEndian);
            case glTF_constants_1.GltfAccessorComponentType.UNSIGNED_INT:
                return (buffer, offset, value) => buffer.setUint32(offset, value, DataViewUseLittleEndian);
            case glTF_constants_1.GltfAccessorComponentType.FLOAT:
                return (buffer, offset, value) => buffer.setFloat32(offset, value, DataViewUseLittleEndian);
            default:
                throw new Error(`Unrecognized component type: ${componentType}`);
        }
    }
    _getGltfXXName(assetKind, index) {
        const assetsArrayName = {
            [GltfAssetKind.Animation]: 'animations',
            [GltfAssetKind.Image]: 'images',
            [GltfAssetKind.Material]: 'materials',
            [GltfAssetKind.Node]: 'nodes',
            [GltfAssetKind.Skin]: 'skins',
            [GltfAssetKind.Texture]: 'textures',
            [GltfAssetKind.Scene]: 'scenes',
        };
        const assets = this._gltf[assetsArrayName[assetKind]];
        if (!assets) {
            return '';
        }
        const asset = assets[index];
        if (typeof asset.name === 'string') {
            return asset.name;
        }
        else {
            return `${GltfAssetKind[assetKind]}-${index}`;
        }
    }
    /**
     * Normalize a number array if max value is greater than 1,returns the max value and the normalized array.
     * @param orgArray
     * @private
     */
    _normalizeArrayToCocosColor(orgArray) {
        let factor = 1;
        if (Math.max(...orgArray) > 1) {
            factor = Math.max(...orgArray);
        }
        const normalizeArray = orgArray.map((v) => (0, color_utils_1.linearToSrgb8Bit)(v / factor));
        if (normalizeArray.length === 3) {
            normalizeArray.push(255);
        }
        const color = new cc.Color(normalizeArray[0], normalizeArray[1], normalizeArray[2], normalizeArray[3]);
        return [factor, color];
    }
    _convertAdskPhysicalMaterial(_glTFMaterial, glTFMaterialIndex, glTFAssetFinder, effectGetter, originalMaterial) {
        const defines = {};
        const properties = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        const { Parameters: physicalParams } = originalMaterial.properties['3dsMax'];
        // Note: You should support every thing in `physicalParams` optional
        const pBaseColor = physicalParams.base_color ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.base_color;
        properties['mainColor'] = cc.Vec4.set(new cc.Color(), pBaseColor[0], pBaseColor[1], pBaseColor[2], pBaseColor[3]);
        const pBaseWeight = physicalParams.basic_weight ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.basic_weight;
        properties['albedoScale'] = new cc.Vec3(pBaseWeight, pBaseWeight, pBaseWeight);
        const pBaseColorMapOn = physicalParams.base_color_map_on ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.base_color_map_on;
        const pBaseColorMap = physicalParams.base_color_map;
        if (pBaseColorMapOn && pBaseColorMap) {
            defines['USE_ALBEDO_MAP'] = true;
            properties['mainTexture'] = glTFAssetFinder.find('textures', pBaseColorMap.index, cc.Texture2D) ?? undefined;
            if (pBaseColorMap.texCoord === 1) {
                defines['ALBEDO_UV'] = 'v_uv1';
            }
            if (hasKHRTextureTransformExtension(pBaseColorMap)) {
                properties['tilingOffset'] = this._khrTextureTransformToTiling(pBaseColorMap.extensions.KHR_texture_transform);
            }
        }
        const pMetalness = physicalParams.metalness ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.metalness;
        properties['metallic'] = pMetalness;
        const pRoughness = physicalParams.roughness ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.roughness;
        const pInvRoughness = physicalParams.roughness_inv ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.roughness_inv;
        properties['roughness'] = pInvRoughness ? 1.0 - pRoughness : pRoughness;
        const pMetalnessMapOn = physicalParams.metalness_map_on ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.metalness_map_on;
        const pMetalnessMap = physicalParams.metalness_map;
        const pRoughnessMapOn = physicalParams.roughness_map_on ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.roughness_map_on;
        const pRoughnessMap = physicalParams.roughness_map;
        if (pMetalnessMapOn && pMetalnessMap) {
            // TODO
            // defines.USE_METALLIC_ROUGHNESS_MAP = true;
            // properties.metallicRoughnessMap;
        }
        if (pRoughnessMapOn && pRoughnessMap) {
            // TODO: apply inv?
        }
        // TODO: bump map & bump map on?
        // const pBumpMap = physicalParams.bump_map;
        // if (pBumpMap) {
        // }
        const pEmission = physicalParams.emission ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.emission;
        // TODO: emissive scale
        // properties['emissiveScale'] = new Vec4(pEmission, pEmission, pEmission, 1.0);
        const pEmissiveColor = physicalParams.emit_color ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.emit_color;
        properties['emissive'] = new cc_1.Vec4(pEmissiveColor[0] * pEmission, pEmissiveColor[1] * pEmission, pEmissiveColor[2] * pEmission, pEmissiveColor[3] * pEmission);
        // const pEmissionMapOn = physicalParams.emission_map_on ?? ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.emission_map_on;
        // const pEmissionMap = physicalParams.emission_map;
        // We do not support emission (factor) map
        // if ((pEmissionMapOn && pEmissionMap)) {
        // }
        const pEmissiveColorMapOn = physicalParams.emit_color_map_on ?? extras_1.ADSK_3DS_MAX_PHYSICAL_MATERIAL_DEFAULT_PARAMETERS.emit_color_map_on;
        const pEmissiveColorMap = physicalParams.emit_color_map;
        if (pEmissiveColorMapOn && pEmissiveColorMap) {
            defines['USE_EMISSIVE_MAP'] = true;
            properties['emissiveMap'] = glTFAssetFinder.find('textures', pEmissiveColorMap.index, cc.Texture2D) ?? undefined;
            if (pEmissiveColorMap.texCoord === 1) {
                defines['EMISSIVE_UV'] = 'v_uv1';
            }
        }
        // TODO:
        // defines['USE_OCCLUSION_MAP'] = true;
        // properties['occlusionMap'];
        // properties['occlusion'];
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex);
        // @ts-ignore TS2445
        material._effectAsset = effectGetter('db://internal/effects/builtin-standard.effect');
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [properties];
        // @ts-ignore TS2445
        material._states = [states];
        return material;
    }
    _convertMaxPhysicalMaterial(glTFMaterialIndex, glTFAssetFinder, effectGetter, physicalMaterial) {
        const defines = {};
        const properties = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        if (physicalMaterial.base_color_map && !this.fbxMissingImagesId.includes(physicalMaterial.base_color_map.value.index)) {
            defines['USE_ALBEDO_MAP'] = true;
            properties['mainTexture'] =
                glTFAssetFinder.find('textures', physicalMaterial.base_color_map.value.index, cc.Texture2D) ?? undefined;
        }
        properties['mainColor'] = this._normalizeArrayToCocosColor(physicalMaterial.base_color.value)[1];
        if (physicalMaterial.base_weight_map && !this.fbxMissingImagesId.includes(physicalMaterial.base_weight_map.value.index)) {
            defines['USE_WEIGHT_MAP'] = true;
            properties['baseWeightMap'] =
                glTFAssetFinder.find('textures', physicalMaterial.base_weight_map.value.index, cc.Texture2D) ?? undefined;
        }
        properties['albedoScale'] = physicalMaterial.base_weight.value;
        if (physicalMaterial.metalness_map && !this.fbxMissingImagesId.includes(physicalMaterial.metalness_map.value.index)) {
            defines['USE_METALLIC_MAP'] = true;
            properties['metallicMap'] =
                glTFAssetFinder.find('textures', physicalMaterial.metalness_map.value.index, cc.Texture2D) ?? undefined;
        }
        properties['metallic'] = physicalMaterial.metalness.value;
        if (physicalMaterial.roughness_map && !this.fbxMissingImagesId.includes(physicalMaterial.roughness_map.value.index)) {
            defines['USE_ROUGHNESS_MAP'] = true;
            properties['roughnessMap'] =
                glTFAssetFinder.find('textures', physicalMaterial.roughness_map.value.index, cc.Texture2D) ?? undefined;
        }
        properties['roughness'] = physicalMaterial.roughness.value;
        if (physicalMaterial.bump_map && !this.fbxMissingImagesId.includes(physicalMaterial.bump_map.value.index)) {
            defines['USE_NORMAL_MAP'] = true;
            properties['normalMap'] = glTFAssetFinder.find('textures', physicalMaterial.bump_map.value.index, cc.Texture2D) ?? undefined;
        }
        if (physicalMaterial.emission_map && !this.fbxMissingImagesId.includes(physicalMaterial.emission_map.value.index)) {
            defines['USE_EMISSIVESCALE_MAP'] = true;
            properties['emissiveScaleMap'] =
                glTFAssetFinder.find('textures', physicalMaterial.emission_map.value.index, cc.Texture2D) ?? undefined;
        }
        properties['emissiveScale'] = physicalMaterial.emission.value;
        if (physicalMaterial.emit_color_map && !this.fbxMissingImagesId.includes(physicalMaterial.emit_color_map.value.index)) {
            defines['USE_EMISSIVE_MAP'] = true;
            properties['emissiveMap'] =
                glTFAssetFinder.find('textures', physicalMaterial.emit_color_map.value.index, cc.Texture2D) ?? undefined;
        }
        properties['emissive'] = this._normalizeArrayToCocosColor(physicalMaterial.emit_color.value)[1];
        // set alphaSource default value.
        properties['alphaSource'] = 1;
        let tech = 0;
        if (physicalMaterial.cutout_map) {
            tech = 1;
            defines['USE_ALPHA_TEST'] = false;
            defines['USE_OPACITY_MAP'] = true;
            properties['alphaSourceMap'] =
                glTFAssetFinder.find('textures', physicalMaterial.cutout_map.value.index, cc.Texture2D) ?? undefined;
        }
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex);
        // @ts-ignore TS2445
        material._effectAsset = effectGetter('db://internal/effects/util/dcc/imported-metallic-roughness.effect');
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [properties];
        // @ts-ignore TS2445
        material._states = [states];
        setTechniqueIndex(material, tech);
        return material;
    }
    _convertMayaStandardSurface(glTFMaterialIndex, glTFAssetFinder, effectGetter, mayaStandardSurface) {
        const defines = {};
        const properties = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        if (mayaStandardSurface.base.texture && !this.fbxMissingImagesId.includes(mayaStandardSurface.base.texture.index)) {
            defines['USE_WEIGHT_MAP'] = true;
            properties['baseWeightMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.base.texture.index, cc.Texture2D) ?? undefined;
        }
        properties['albedoScale'] = mayaStandardSurface.base.value;
        if (mayaStandardSurface.baseColor.texture && !this.fbxMissingImagesId.includes(mayaStandardSurface.baseColor.texture.index)) {
            defines['USE_ALBEDO_MAP'] = true;
            properties['mainTexture'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.baseColor.texture.index, cc.Texture2D) ?? undefined;
        }
        properties['mainColor'] = this._normalizeArrayToCocosColor(mayaStandardSurface.baseColor.value)[1];
        if (mayaStandardSurface.metalness.texture && !this.fbxMissingImagesId.includes(mayaStandardSurface.metalness.texture.index)) {
            defines['USE_METALLIC_MAP'] = true;
            properties['metallicMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.metalness.texture.index, cc.Texture2D) ?? undefined;
        }
        properties['metallic'] = mayaStandardSurface.metalness.value;
        if (mayaStandardSurface.specularRoughness.texture &&
            !this.fbxMissingImagesId.includes(mayaStandardSurface.specularRoughness.texture.index)) {
            defines['USE_ROUGHNESS_MAP'] = true;
            properties['roughnessMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.specularRoughness.texture.index, cc.Texture2D) ?? undefined;
        }
        properties['roughness'] = mayaStandardSurface.specularRoughness.value;
        properties['specularIntensity'] = Math.max(...mayaStandardSurface.specularColor.value) * 0.5;
        if (mayaStandardSurface.normalCamera.texture !== undefined &&
            !this.fbxMissingImagesId.includes(mayaStandardSurface.normalCamera.texture.index)) {
            defines['USE_NORMAL_MAP'] = true;
            properties['normalMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.normalCamera.texture.index, cc.Texture2D) ?? undefined;
        }
        if (mayaStandardSurface.emission.texture !== undefined &&
            !this.fbxMissingImagesId.includes(mayaStandardSurface.emission.texture.index)) {
            defines['USE_EMISSIVESCALE_MAP'] = true;
            properties['emissiveScaleMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.emission.texture.index, cc.Texture2D) ?? undefined;
        }
        properties['emissiveScale'] = mayaStandardSurface.emission.value;
        if (mayaStandardSurface.emissionColor.texture !== undefined &&
            !this.fbxMissingImagesId.includes(mayaStandardSurface.emissionColor.texture.index)) {
            defines['USE_EMISSIVE_MAP'] = true;
            properties['emissiveMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.emissionColor.texture.index, cc.Texture2D) ?? undefined;
        }
        properties['emissive'] = this._normalizeArrayToCocosColor(mayaStandardSurface.emissionColor.value)[1];
        if (mayaStandardSurface.opacity.texture && !this.fbxMissingImagesId.includes(mayaStandardSurface.opacity.texture.index)) {
            defines['USE_ALPHA_TEST'] = false;
            defines['USE_OPACITY_MAP'] = true;
            properties['alphaSourceMap'] =
                glTFAssetFinder.find('textures', mayaStandardSurface.opacity.texture.index, cc.Texture2D) ?? undefined;
        }
        else if (Math.max(...mayaStandardSurface.opacity.value) < 0.99) {
            properties['alphaSource'] = Math.max(...mayaStandardSurface.opacity.value);
        }
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex);
        // @ts-ignore TS2445(GltfAssetKind.Material
        material._effectAsset = effectGetter('db://internal/effects/util/dcc/imported-metallic-roughness.effect');
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [properties];
        // @ts-ignore TS2445
        material._states = [states];
        return material;
    }
    _convertPhongMaterial(glTFMaterialIndex, glTFAssetFinder, effectGetter, appID, phongMat) {
        const defines = {};
        const properties = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        let tech = 0;
        let alphaValue = 255;
        if (phongMat.transparentColor.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.transparentColor.texture.index)) {
            defines['USE_ALPHA_TEST'] = false;
            defines['USE_TRANSPARENCY_MAP'] = true;
            properties['transparencyMap'] =
                glTFAssetFinder.find('textures', phongMat.transparentColor.texture.index, cc.Texture2D) ?? undefined;
            tech = 1;
        }
        else if (phongMat.transparencyFactor) {
            const theColor = (phongMat.transparentColor.value[0] + phongMat.transparentColor.value[1] + phongMat.transparentColor.value[2]) / 3.0;
            if (!(phongMat.transparentColor.value[0] === phongMat.transparentColor.value[1] &&
                phongMat.transparentColor.value[0] === phongMat.transparentColor.value[2])) {
                console.warn(`Material ${this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex)} : Transparent color property is not supported, average value would be used.`);
            }
            const transparencyValue = phongMat.transparencyFactor.value * theColor;
            if (transparencyValue !== 0) {
                tech = 1;
                alphaValue = (0, color_utils_1.linearToSrgb8Bit)(1 - phongMat.transparencyFactor.value * theColor);
            }
        }
        if (phongMat.diffuse) {
            const diffuseColor = this._normalizeArrayToCocosColor(phongMat.diffuse.value);
            properties['albedoScale'] = phongMat.diffuseFactor.value * diffuseColor[0];
            diffuseColor[1].a = alphaValue;
            properties['mainColor'] = diffuseColor[1]; //use srgb input color
            if (phongMat.diffuse.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.diffuse.texture.index)) {
                defines['USE_ALBEDO_MAP'] = true;
                properties['mainTexture'] = glTFAssetFinder.find('textures', phongMat.diffuse.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        if (phongMat.specular) {
            const specularColor = this._normalizeArrayToCocosColor(phongMat.specular.value);
            properties['specularFactor'] = phongMat.specularFactor.value * specularColor[0];
            properties['specularColor'] = specularColor[1]; // phong_mat.specular.value;
            if (phongMat.specular.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.specular.texture.index)) {
                defines['USE_SPECULAR_MAP'] = true;
                properties['specularMap'] = glTFAssetFinder.find('textures', phongMat.specular.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        if (phongMat.normalMap?.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.normalMap.texture.index)) {
            defines['USE_NORMAL_MAP'] = true;
            properties['normalMap'] = glTFAssetFinder.find('textures', phongMat.normalMap.texture.index, cc.Texture2D) ?? undefined;
        }
        else if (phongMat.bump?.texture !== undefined) {
            defines['USE_NORMAL_MAP'] = true;
            properties['normalMap'] = glTFAssetFinder.find('textures', phongMat.bump.texture.index, cc.Texture2D) ?? undefined;
        }
        if (phongMat.shininess) {
            properties['shininessExponent'] = phongMat.shininess.value;
            if (phongMat.shininess.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.shininess.texture.index)) {
                defines['USE_SHININESS_MAP'] = true;
                properties['shininessExponentMap'] =
                    glTFAssetFinder.find('textures', phongMat.shininess.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        if (phongMat.emissive) {
            const emissiveColor = this._normalizeArrayToCocosColor(phongMat.emissive.value);
            properties['emissiveScale'] = phongMat.emissiveFactor.value * emissiveColor[0];
            properties['emissive'] = emissiveColor[1];
            if (phongMat.emissive.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.emissive.texture.index)) {
                defines['USE_EMISSIVE_MAP'] = true;
                properties['emissiveMap'] = glTFAssetFinder.find('textures', phongMat.emissive.texture.index, cc.Texture2D) ?? undefined;
            }
            if (phongMat.emissiveFactor.texture !== undefined && !this.fbxMissingImagesId.includes(phongMat.emissiveFactor.texture.index)) {
                defines['USE_EMISSIVESCALE_MAP'] = true;
                properties['emissiveScaleMap'] =
                    glTFAssetFinder.find('textures', phongMat.emissiveFactor.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        defines['DCC_APP_NAME'] = appID;
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex);
        setTechniqueIndex(material, tech);
        // @ts-ignore TS2445
        material._effectAsset = effectGetter('db://internal/effects/util/dcc/imported-specular-glossiness.effect');
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [properties];
        // @ts-ignore TS2445
        material._states = [states];
        return material;
    }
    _convertBlenderPBRMaterial(glTFMaterial, glTFMaterialIndex, glTFAssetFinder, effectGetter) {
        const defines = {};
        const properties = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        const phongMaterialContainer = glTFMaterial.extras['FBX-glTF-conv'].raw.properties;
        defines['DCC_APP_NAME'] = 2;
        defines['HAS_EXPORTED_METALLIC'] = true;
        // base color
        if (phongMaterialContainer.diffuse) {
            const diffuseColor = this._normalizeArrayToCocosColor(phongMaterialContainer.diffuse.value);
            properties['mainColor'] = diffuseColor[1]; // phong_mat.diffuse.value;
            if (phongMaterialContainer.diffuse.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.diffuse.texture.index)) {
                defines['USE_ALBEDO_MAP'] = true;
                properties['mainTexture'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.diffuse.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        // normal
        if (phongMaterialContainer.bump?.texture !== undefined &&
            !this.fbxMissingImagesId.includes(phongMaterialContainer.bump.texture.index)) {
            defines['USE_NORMAL_MAP'] = true;
            properties['normalMap'] =
                glTFAssetFinder.find('textures', phongMaterialContainer.bump.texture.index, cc.Texture2D) ?? undefined;
        }
        // roughness
        if (phongMaterialContainer.shininess) {
            properties['shininessExponent'] = phongMaterialContainer.shininess.value;
            if (phongMaterialContainer.shininess.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.shininess.texture.index)) {
                // roughness map
                defines['USE_SHININESS_MAP'] = true;
                properties['shininessExponentMap'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.shininess.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        if (phongMaterialContainer.emissive) {
            const emissiveColor = this._normalizeArrayToCocosColor(phongMaterialContainer.emissive.value);
            properties['emissiveScale'] = phongMaterialContainer.emissiveFactor.value * emissiveColor[0];
            properties['emissive'] = emissiveColor[1];
            if (phongMaterialContainer.emissive.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.emissive.texture.index)) {
                defines['USE_EMISSIVE_MAP'] = true;
                properties['emissiveMap'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.emissive.texture.index, cc.Texture2D) ?? undefined;
            }
            if (phongMaterialContainer.emissiveFactor.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.emissiveFactor.texture.index)) {
                defines['USE_EMISSIVESCALE_MAP'] = true;
                properties['emissiveScaleMap'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.emissiveFactor.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        // metallic
        if (phongMaterialContainer.reflectionFactor) {
            properties['metallic'] = phongMaterialContainer.reflectionFactor.value;
            if (phongMaterialContainer.reflectionFactor.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.reflectionFactor.texture.index)) {
                defines['USE_METALLIC_MAP'] = true;
                properties['metallicMap'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.reflectionFactor.texture.index, cc.Texture2D) ?? undefined;
            }
        }
        // specular
        if (phongMaterialContainer.specularFactor) {
            if (phongMaterialContainer.specularFactor.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.specularFactor.texture.index)) {
                defines['USE_SPECULAR_MAP'] = true;
                properties['specularMap'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.specularFactor.texture.index, cc.Texture2D) ?? undefined;
            }
            else {
                properties['specularFactor'] = phongMaterialContainer.specularFactor.value;
            }
        }
        if (phongMaterialContainer.transparencyFactor) {
            if (phongMaterialContainer.transparencyFactor.texture !== undefined &&
                !this.fbxMissingImagesId.includes(phongMaterialContainer.transparencyFactor.texture.index)) {
                defines['USE_ALPHA_TEST'] = false;
                defines['USE_TRANSPARENCY_MAP'] = true;
                properties['transparencyMap'] =
                    glTFAssetFinder.find('textures', phongMaterialContainer.transparencyFactor.texture.index, cc.Texture2D) ?? undefined;
            }
            else {
                properties['transparencyFactor'] = phongMaterialContainer.transparencyFactor.value;
            }
        }
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex);
        // @ts-ignore TS2445
        material._effectAsset = effectGetter('db://internal/effects/util/dcc/imported-specular-glossiness.effect');
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [properties];
        // @ts-ignore TS2445
        material._states = [states];
        return material;
    }
    _convertGltfPbrSpecularGlossiness(glTFMaterial, glTFMaterialIndex, glTFAssetFinder, effectGetter, depthWriteInAlphaModeBlend) {
        const defines = {};
        const properties = {};
        const states = {
            rasterizerState: {},
            blendState: { targets: [{}] },
            depthStencilState: {},
        };
        const gltfSpecularGlossiness = glTFMaterial.extensions.KHR_materials_pbrSpecularGlossiness;
        defines['DCC_APP_NAME'] = 4;
        // base color
        if (gltfSpecularGlossiness.diffuseFactor) {
            const diffuseColor = this._normalizeArrayToCocosColor(gltfSpecularGlossiness.diffuseFactor);
            properties['mainColor'] = diffuseColor[1]; // phong_mat.diffuse.value;
        }
        if (gltfSpecularGlossiness.diffuseTexture !== undefined) {
            defines['USE_ALBEDO_MAP'] = true;
            properties['mainTexture'] =
                glTFAssetFinder.find('textures', gltfSpecularGlossiness.diffuseTexture.index, cc.Texture2D) ?? undefined;
        }
        // specular
        if (gltfSpecularGlossiness.specularFactor) {
            const specularColor = this._normalizeArrayToCocosColor(gltfSpecularGlossiness.specularFactor);
            properties['specularColor'] = specularColor[1];
        }
        // glossiness
        if (gltfSpecularGlossiness.glossinessFactor) {
            defines['HAS_EXPORTED_GLOSSINESS'] = true;
            properties['glossiness'] = gltfSpecularGlossiness.glossinessFactor;
        }
        if (gltfSpecularGlossiness.specularGlossinessTexture !== undefined) {
            defines['HAS_EXPORTED_GLOSSINESS'] = true;
            defines['USE_SPECULAR_GLOSSINESS_MAP'] = true;
            properties['specularGlossinessMap'] =
                glTFAssetFinder.find('textures', gltfSpecularGlossiness.specularGlossinessTexture.index, cc.Texture2D) ?? undefined;
        }
        if (glTFMaterial.normalTexture !== undefined) {
            const pbrNormalTexture = glTFMaterial.normalTexture;
            if (pbrNormalTexture.index !== undefined) {
                defines['USE_NORMAL_MAP'] = true;
                properties['normalMap'] = glTFAssetFinder.find('textures', pbrNormalTexture.index, cc.Texture2D);
            }
        }
        if (glTFMaterial.emissiveTexture !== undefined) {
            defines['USE_EMISSIVE_MAP'] = true;
            if (glTFMaterial.emissiveTexture.texCoord) {
                defines['EMISSIVE_UV'] = 'v_uv1';
            }
            properties['emissiveMap'] = glTFAssetFinder.find('textures', glTFMaterial.emissiveTexture.index, cc.Texture2D);
        }
        if (glTFMaterial.emissiveFactor !== undefined) {
            const v = glTFMaterial.emissiveFactor;
            properties['emissive'] = this._normalizeArrayToCocosColor(v)[1];
        }
        if (glTFMaterial.doubleSided) {
            states.rasterizerState.cullMode = cc_1.gfx.CullMode.NONE;
        }
        switch (glTFMaterial.alphaMode) {
            case 'BLEND': {
                const blendState = states.blendState.targets[0];
                blendState.blend = true;
                blendState.blendSrc = cc_1.gfx.BlendFactor.SRC_ALPHA;
                blendState.blendDst = cc_1.gfx.BlendFactor.ONE_MINUS_SRC_ALPHA;
                blendState.blendDstAlpha = cc_1.gfx.BlendFactor.ONE_MINUS_SRC_ALPHA;
                states.depthStencilState.depthWrite = depthWriteInAlphaModeBlend;
                break;
            }
            case 'MASK': {
                const alphaCutoff = glTFMaterial.alphaCutoff === undefined ? 0.5 : glTFMaterial.alphaCutoff;
                defines['USE_ALPHA_TEST'] = true;
                properties['alphaThreshold'] = alphaCutoff;
                break;
            }
            case 'OPAQUE':
            case undefined:
                break;
            default:
                this._logger(GltfConverter.LogLevel.Warning, GltfConverter.ConverterError.UnsupportedAlphaMode, {
                    mode: glTFMaterial.alphaMode,
                    material: glTFMaterialIndex,
                });
                break;
        }
        const material = new cc.Material();
        material.name = this._getGltfXXName(GltfAssetKind.Material, glTFMaterialIndex);
        // @ts-ignore TS2445
        material._effectAsset = effectGetter('db://internal/effects/util/dcc/imported-specular-glossiness.effect');
        // @ts-ignore TS2445
        material._defines = [defines];
        // @ts-ignore TS2445
        material._props = [properties];
        // @ts-ignore TS2445
        material._states = [states];
        return material;
    }
    _khrTextureTransformToTiling(khrTextureTransform) {
        const result = new cc_1.Vec4(1, 1, 0, 0);
        if (khrTextureTransform.scale) {
            result.x = khrTextureTransform.scale[0];
            result.y = khrTextureTransform.scale[1];
        }
        if (khrTextureTransform.offset) {
            result.z = khrTextureTransform.offset[0];
            result.w = khrTextureTransform.offset[1];
        }
        return result;
    }
}
exports.GltfConverter = GltfConverter;
function hasKHRTextureTransformExtension(obj) {
    const { extensions } = obj;
    return (typeof extensions === 'object' &&
        extensions !== null &&
        typeof extensions['KHR_texture_transform'] === 'object');
}
function setTechniqueIndex(material, index) {
    // @ts-expect-error TODO: fix type
    material._techIdx = index;
}
(function (GltfConverter) {
    let LogLevel;
    (function (LogLevel) {
        LogLevel[LogLevel["Info"] = 0] = "Info";
        LogLevel[LogLevel["Warning"] = 1] = "Warning";
        LogLevel[LogLevel["Error"] = 2] = "Error";
        LogLevel[LogLevel["Debug"] = 3] = "Debug";
    })(LogLevel = GltfConverter.LogLevel || (GltfConverter.LogLevel = {}));
    let ConverterError;
    (function (ConverterError) {
        /**
         * glTf requires that skin joints must exists in same scene as node references it.
         */
        ConverterError[ConverterError["ReferenceSkinInDifferentScene"] = 0] = "ReferenceSkinInDifferentScene";
        /**
         * Specified alpha mode is not supported currently.
         */
        ConverterError[ConverterError["UnsupportedAlphaMode"] = 1] = "UnsupportedAlphaMode";
        /**
         * Unsupported texture parameter.
         */
        ConverterError[ConverterError["UnsupportedTextureParameter"] = 2] = "UnsupportedTextureParameter";
        /**
         * Unsupported channel path.
         */
        ConverterError[ConverterError["UnsupportedChannelPath"] = 3] = "UnsupportedChannelPath";
        ConverterError[ConverterError["DisallowCubicSplineChannelSplit"] = 4] = "DisallowCubicSplineChannelSplit";
        ConverterError[ConverterError["FailedToCalculateTangents"] = 5] = "FailedToCalculateTangents";
        /**
         * All targets of the specified sub-mesh are zero-displaced.
         */
        ConverterError[ConverterError["EmptyMorph"] = 6] = "EmptyMorph";
        ConverterError[ConverterError["UnsupportedExtension"] = 7] = "UnsupportedExtension";
    })(ConverterError = GltfConverter.ConverterError || (GltfConverter.ConverterError = {}));
})(GltfConverter || (exports.GltfConverter = GltfConverter = {}));
async function readGltf(gltfFilePath) {
    return path.extname(gltfFilePath) === '.glb' ? await readGlb(gltfFilePath) : await readGltfJson(gltfFilePath);
}
async function readGltfJson(path) {
    const glTF = (await fs.readJSON(path));
    const resolvedBuffers = !glTF.buffers
        ? []
        : glTF.buffers.map((glTFBuffer) => {
            if (glTFBuffer.uri) {
                return resolveBufferUri(path, glTFBuffer.uri);
            }
            else {
                return Buffer.alloc(0);
            }
        });
    return { glTF, buffers: resolvedBuffers };
}
async function readGlb(path) {
    const badGLBFormat = () => {
        throw new Error('Bad glb format.');
    };
    const glb = await fs.readFile(path);
    if (glb.length < 12) {
        return badGLBFormat();
    }
    const magic = glb.readUInt32LE(0);
    if (magic !== 0x46546c67) {
        return badGLBFormat();
    }
    const ChunkTypeJson = 0x4e4f534a;
    const ChunkTypeBin = 0x004e4942;
    const version = glb.readUInt32LE(4);
    const length = glb.readUInt32LE(8);
    let glTF;
    let embeddedBinaryBuffer;
    for (let iChunk = 0, offset = 12; offset + 8 <= glb.length; ++iChunk) {
        const chunkLength = glb.readUInt32LE(offset);
        offset += 4;
        const chunkType = glb.readUInt32LE(offset);
        offset += 4;
        if (offset + chunkLength > glb.length) {
            return badGLBFormat();
        }
        const payload = Buffer.from(glb.buffer, offset, chunkLength);
        offset += chunkLength;
        if (iChunk === 0) {
            if (chunkType !== ChunkTypeJson) {
                return badGLBFormat();
            }
            const glTFJson = new TextDecoder('utf-8').decode(payload);
            glTF = JSON.parse(glTFJson);
        }
        else if (chunkType === ChunkTypeBin) {
            // TODO: Should we copy?
            // embeddedBinaryBuffer = payload.slice();
            embeddedBinaryBuffer = payload;
        }
    }
    if (!glTF) {
        return badGLBFormat();
    }
    else {
        const resolvedBuffers = !glTF.buffers
            ? []
            : glTF.buffers.map((glTFBuffer, glTFBufferIndex) => {
                if (glTFBuffer.uri) {
                    return resolveBufferUri(path, glTFBuffer.uri);
                }
                else if (glTFBufferIndex === 0 && embeddedBinaryBuffer) {
                    return embeddedBinaryBuffer;
                }
                else {
                    return Buffer.alloc(0);
                }
            });
        return { glTF, buffers: resolvedBuffers };
    }
}
function resolveBufferUri(glTFFilePath, uri) {
    const dataURI = DataURI.parse(uri);
    if (!dataURI) {
        const bufferPath = path.resolve(path.dirname(glTFFilePath), uri);
        return bufferPath;
    }
    else {
        return Buffer.from(resolveBufferDataURI(dataURI));
    }
}
function isDataUri(uri) {
    return uri.startsWith('data:');
}
class BufferBlob {
    _arrayBufferOrPaddings = [];
    _length = 0;
    setNextAlignment(align) {
        if (align !== 0) {
            const remainder = this._length % align;
            if (remainder !== 0) {
                const padding = align - remainder;
                this._arrayBufferOrPaddings.push(padding);
                this._length += padding;
            }
        }
    }
    addBuffer(arrayBuffer) {
        const result = this._length;
        this._arrayBufferOrPaddings.push(arrayBuffer);
        this._length += arrayBuffer.byteLength;
        return result;
    }
    getLength() {
        return this._length;
    }
    getCombined() {
        const result = new Uint8Array(this._length);
        let counter = 0;
        this._arrayBufferOrPaddings.forEach((arrayBufferOrPadding) => {
            if (typeof arrayBufferOrPadding === 'number') {
                counter += arrayBufferOrPadding;
            }
            else {
                result.set(new Uint8Array(arrayBufferOrPadding), counter);
                counter += arrayBufferOrPadding.byteLength;
            }
        });
        return result;
    }
}
exports.BufferBlob = BufferBlob;
function createDataViewFromBuffer(buffer, offset = 0) {
    return new DataView(buffer.buffer, buffer.byteOffset + offset);
}
function createDataViewFromTypedArray(typedArray, offset = 0) {
    return new DataView(typedArray.buffer, typedArray.byteOffset + offset);
}
const DataViewUseLittleEndian = true;
function uniqueChildNodeNameGenerator(original, last, index, count) {
    const postfix = count === 0 ? '' : `-${count}`;
    return `${original || ''}(__autogen ${index}${postfix})`;
}
function makeUniqueNames(names, generator) {
    const uniqueNames = new Array(names.length).fill('');
    for (let i = 0; i < names.length; ++i) {
        let name = names[i];
        let count = 0;
        while (true) {
            const isUnique = () => uniqueNames.every((uniqueName, index) => {
                return index === i || name !== uniqueName;
            });
            if (name === null || !isUnique()) {
                name = generator(names[i], name, i, count++);
            }
            else {
                uniqueNames[i] = name;
                break;
            }
        }
    }
    return uniqueNames;
}
function resolveBufferDataURI(uri) {
    // https://github.com/KhronosGroup/glTF/issues/944
    if (!uri.base64 ||
        !uri.mediaType ||
        !(uri.mediaType.value === 'application/octet-stream' || uri.mediaType.value === 'application/gltf-buffer')) {
        throw new Error(`Cannot understand data uri(base64: ${uri.base64}, mediaType: ${uri.mediaType}) for buffer.`);
    }
    return (0, base64_1.decodeBase64ToArrayBuffer)(uri.data);
}
class DynamicArrayBuffer {
    get arrayBuffer() {
        return this._arrayBuffer;
    }
    _size = 0;
    _arrayBuffer;
    constructor(reserve) {
        this._arrayBuffer = new ArrayBuffer(Math.max(reserve || 0, 4));
    }
    grow(growSize) {
        const szBeforeGrow = this._size;
        if (growSize) {
            const cap = this._arrayBuffer.byteLength;
            const space = cap - szBeforeGrow;
            const req = space - growSize;
            if (req < 0) {
                // assert(cap >= 4)
                const newCap = (cap + -req) * 1.5;
                const newArrayBuffer = new ArrayBuffer(newCap);
                new Uint8Array(newArrayBuffer, 0, cap).set(new Uint8Array(this._arrayBuffer));
                this._arrayBuffer = newArrayBuffer;
            }
            this._size += growSize;
        }
        return szBeforeGrow;
    }
    shrink() {
        return this._arrayBuffer.slice(0, this._size);
    }
}
function getDataviewWritterOfTypedArray(typedArray, littleEndian) {
    switch (typedArray.constructor) {
        case Int8Array:
            return (dataView, byteOffset, value) => dataView.setInt8(byteOffset, value);
        case Uint8Array:
            return (dataView, byteOffset, value) => dataView.setUint8(byteOffset, value);
        case Int16Array:
            return (dataView, byteOffset, value) => dataView.setInt16(byteOffset, value, littleEndian);
        case Uint16Array:
            return (dataView, byteOffset, value) => dataView.setUint16(byteOffset, value, littleEndian);
        case Int32Array:
            return (dataView, byteOffset, value) => dataView.setInt32(byteOffset, value, littleEndian);
        case Uint32Array:
            return (dataView, byteOffset, value) => dataView.setUint32(byteOffset, value, littleEndian);
        case Float32Array:
            return (dataView, byteOffset, value) => dataView.setFloat32(byteOffset, value, littleEndian);
        default:
            throw new Error('Bad storage constructor.');
    }
}
function interleaveVertices(ppGeometry, bGenerateUV = false, bAddVertexColor = false) {
    const vertexCount = ppGeometry.vertexCount;
    let hasUV1 = false;
    let hasColor = false;
    const validAttributes = [];
    for (const attribute of ppGeometry.attributes()) {
        let gfxAttributeName;
        try {
            gfxAttributeName = (0, pp_geometry_1.getGfxAttributeName)(attribute);
            if (gfxAttributeName === cc_1.gfx.AttributeName.ATTR_TEX_COORD1) {
                hasUV1 = true;
            }
            if (gfxAttributeName === cc_1.gfx.AttributeName.ATTR_COLOR) {
                hasColor = true;
            }
        }
        catch (err) {
            console.error(err);
            continue;
        }
        validAttributes.push([gfxAttributeName, attribute]);
    }
    if (bAddVertexColor && !hasColor) {
        const fillColor = new cc_1.Vec4(1, 1, 1, 1);
        const colorData = new Float32Array(vertexCount * 4);
        for (let i = 0; i < vertexCount; ++i) {
            colorData[i * 4 + 0] = fillColor.x;
            colorData[i * 4 + 1] = fillColor.y;
            colorData[i * 4 + 2] = fillColor.z;
            colorData[i * 4 + 3] = fillColor.w;
        }
        validAttributes.push(['a_color', new pp_geometry_1.PPGeometry.Attribute(pp_geometry_1.PPGeometry.StdSemantics.color, colorData, 4)]);
    }
    if (bGenerateUV && !hasUV1) {
        validAttributes.push([
            'a_texCoord1',
            new pp_geometry_1.PPGeometry.Attribute(pp_geometry_1.PPGeometry.StdSemantics.texcoord, new Float32Array(vertexCount * 2), 2),
        ]);
    }
    let vertexStride = 0;
    for (const [_, attribute] of validAttributes) {
        vertexStride += attribute.data.BYTES_PER_ELEMENT * attribute.components;
    }
    const vertexBuffer = new ArrayBuffer(vertexCount * vertexStride);
    const vertexBufferView = new DataView(vertexBuffer);
    let currentByteOffset = 0;
    const formats = [];
    for (const [gfxAttributeName, attribute] of validAttributes) {
        const attributeData = attribute.data;
        const dataviewWritter = getDataviewWritterOfTypedArray(attributeData, DataViewUseLittleEndian);
        for (let iVertex = 0; iVertex < vertexCount; ++iVertex) {
            const offset1 = currentByteOffset + vertexStride * iVertex;
            for (let iComponent = 0; iComponent < attribute.components; ++iComponent) {
                const value = attributeData[attribute.components * iVertex + iComponent];
                dataviewWritter(vertexBufferView, offset1 + attributeData.BYTES_PER_ELEMENT * iComponent, value);
            }
        }
        currentByteOffset += attribute.data.BYTES_PER_ELEMENT * attribute.components;
        formats.push({
            name: gfxAttributeName,
            format: attribute.getGFXFormat(),
            isNormalized: attribute.isNormalized,
        });
    }
    return {
        vertexCount,
        vertexStride,
        formats,
        vertexBuffer,
    };
}
const glTFAttributeNameToPP = (() => {
    return (attributeName) => {
        if (attributeName.startsWith('_')) {
            // Application-specific semantics must start with an underscore
            return attributeName;
        }
        const attributeNameRegexMatches = /([a-zA-Z]+)(?:_(\d+))?/g.exec(attributeName);
        if (!attributeNameRegexMatches) {
            return attributeName;
        }
        const attributeBaseName = attributeNameRegexMatches[1];
        let stdSemantic;
        const set = parseInt(attributeNameRegexMatches[2] || '0');
        switch (attributeBaseName) {
            case 'POSITION':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.position;
                break;
            case 'NORMAL':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.normal;
                break;
            case 'TANGENT':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.tangent;
                break;
            case 'COLOR':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.color;
                break;
            case 'TEXCOORD':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.texcoord;
                break;
            case 'JOINTS':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.joints;
                break;
            case 'WEIGHTS':
                stdSemantic = pp_geometry_1.PPGeometry.StdSemantics.weights;
                break;
        }
        if (stdSemantic === undefined) {
            return attributeName;
        }
        else {
            return pp_geometry_1.PPGeometry.StdSemantics.set(stdSemantic, set);
        }
    };
})();
class GlTfConformanceError extends Error {
}
exports.GlTfConformanceError = GlTfConformanceError;
function assertGlTFConformance(expr, message) {
    if (!expr) {
        throw new GlTfConformanceError(`glTF non-conformance error: ${message}`);
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2x0Zi1jb252ZXJ0ZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvY29yZS9hc3NldHMvYXNzZXQtaGFuZGxlci9hc3NldHMvdXRpbHMvZ2x0Zi1jb252ZXJ0ZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBdUVBLDRDQUVDO0FBWUQsMENBUUM7QUFFRCxnRUFZQztBQWdGRCx3Q0FrQkM7QUE2b0ZELDRCQUVDO0FBd0ZELDhCQUVDO0FBcDdGRCx5REFBMkM7QUFDM0MsdUNBQXlCO0FBQ3pCLDJCQUE4RDtBQUM5RCw2Q0FBK0I7QUFDL0IsMkNBQTZCO0FBaUI3Qix5REFBc0Y7QUFDdEYsa0RBQXFFO0FBQ3JFLHFDQUFxRDtBQUNyRCxxREFTMEI7QUFDMUIsNkVBS3NDO0FBQ3RDLCtDQUFzRjtBQUN0Riw0REFNeUM7QUFDekMsaUVBQWdGO0FBQ2hGLGlFQUFnRjtBQUdoRix1REFBeUQ7QUFpQnpELFNBQWdCLGdCQUFnQixDQUFDLE9BQXlCO0lBQ3RELE9BQU8sQ0FBQyxPQUFPLENBQUMsU0FBUyxDQUFDO0FBQzlCLENBQUM7QUFZRCxTQUFnQixlQUFlLENBQUMsTUFBc0IsRUFBRSxJQUFhO0lBQ2pFLElBQUksSUFBSSxHQUFtQixNQUFNLENBQUM7SUFDbEMsSUFBSSxJQUFJLEdBQUcsRUFBRSxDQUFDO0lBQ2QsT0FBTyxJQUFJLEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUUsQ0FBQztRQUNwQyxJQUFJLEdBQUcsR0FBRyxJQUFJLENBQUMsSUFBSSxJQUFJLElBQUksRUFBRSxDQUFDO1FBQzlCLElBQUksR0FBRyxJQUFJLENBQUMsTUFBTSxDQUFDO0lBQ3ZCLENBQUM7SUFDRCxPQUFPLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLENBQUM7QUFDN0IsQ0FBQztBQUVELFNBQWdCLDBCQUEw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QztBQUNMLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJcblxuaW1wb3J0ICogYXMgRGF0YVVSSSBmcm9tICdAY29jb3MvZGF0YS11cmknO1xuaW1wb3J0ICogYXMgY2MgZnJvbSAnY2MnO1xuaW1wb3J0IHsgTWF0NCwgUXVhdCwgVmVjMywgVmVjNCwgZ2Z4LCBDb25zdHJ1Y3RvciB9IGZyb20gJ2NjJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzLWV4dHJhJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQge1xuICAgIEFjY2Vzc29yLFxuICAgIEFuaW1hdGlvbixcbiAgICBBbmltYXRpb25DaGFubmVsLFxuICAgIEJ1ZmZlclZpZXcsXG4gICAgR2xUZixcbiAgICBJbWFnZSxcbiAgICBNYXRlcmlhbCxcbiAgICBNZXNoLFxuICAgIE1lc2hQcmltaXRpdmUsXG4gICAgTm9kZSxcbiAgICBTY2VuZSxcbiAgICBTa2luLFxuICAgIFRleHR1cmUsXG59IGZyb20gJy4uLy4uLy4uL0B0eXBlcy9nbFRGJztcbmltcG9ydCB7IEdsVEZVc2VyRGF0YSB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcy91c2VyRGF0YXMnO1xuaW1wb3J0IHsgTm9ybWFsSW1wb3J0U2V0dGluZywgVGFuZ2VudEltcG9ydFNldHRpbmcgfSBmcm9tICcuLi8uLi8uLi9AdHlwZXMvaW50ZXJmYWNlJztcbmltcG9ydCB7IGRlZmF1bHRNYWdGaWx0ZXIsIGRlZmF1bHRNaW5GaWx0ZXIgfSBmcm9tICcuLi90ZXh0dXJlLWJhc2UnO1xuaW1wb3J0IHsgZGVjb2RlQmFzZTY0VG9BcnJheUJ1ZmZlciB9IGZyb20gJy4vYmFzZTY0JztcbmltcG9ydCB7XG4gICAgZ2V0R2x0ZkFjY2Vzc29yVHlwZUNvbXBvbmVudHMsXG4gICAgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZSxcbiAgICBHbHRmQW5pbWF0aW9uQ2hhbm5lbFRhcmdldFBhdGgsXG4gICAgR2xUZkFuaW1hdGlvbkludGVycG9sYXRpb24sXG4gICAgR2x0ZlByaW1pdGl2ZU1vZGUsXG4gICAgR2x0ZlRleHR1cmVNYWdGaWx0ZXIsXG4gICAgR2x0ZlRleHR1cmVNaW5GaWx0ZXIsXG4gICAgR2x0ZldyYXBNb2RlLFxufSBmcm9tICcuL2dsVEYuY29uc3RhbnRzJztcbmltcG9ydCB7XG4gICAgRGVjb2RlZERyYWNvR2VvbWV0cnksXG4gICAgZGVjb2RlRHJhY29HZW9tZXRyeSxcbiAgICBEZWNvZGVEcmFjb0dlb21ldHJ5T3B0aW9ucyxcbiAgICBLSFJEcmFjb01lc2hDb21wcmVzc2lvbixcbn0gZnJvbSAnLi9raHItZHJhY28tbWVzaC1jb21wcmVzc2lvbic7XG5pbXBvcnQgeyBQUEdlb21ldHJ5LCBQUEdlb21ldHJ5VHlwZWRBcnJheSwgZ2V0R2Z4QXR0cmlidXRlTmFtZSB9IGZyb20gJy4vcHAtZ2VvbWV0cnknO1xuaW1wb3J0IHtcbiAgICBBZHNrM2RzTWF4UGh5c2ljYWxNYXRlcmlhbFByb3BlcnRpZXMsXG4gICAgQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUyxcbiAgICBoYXNPcmlnaW5hbE1hdGVyaWFsRXh0cmFzLFxuICAgIGlzQWRzazNkc01heFBoeXNpY2FsTWF0ZXJpYWwsXG4gICAgT3JpZ2luYWxNYXRlcmlhbCxcbn0gZnJvbSAnQGNvY29zL2ZieC1nbHRmLWNvbnYvbGliL2V4dHJhcyc7XG5pbXBvcnQgeyBleG90aWNBbmltYXRpb25UYWcsIFJlYWxBcnJheVRyYWNrIH0gZnJvbSAnY2MvZWRpdG9yL2V4b3RpYy1hbmltYXRpb24nO1xuaW1wb3J0IHsgR2xURlRyc0FuaW1hdGlvbkRhdGEsIEdsVEZUcnNUcmFja0RhdGEgfSBmcm9tICcuL2dsVEYtYW5pbWF0aW9uLXV0aWxzJztcbmltcG9ydCB7IE1heFBoeXNpY2FsTWF0ZXJpYWwsIE1heWFTdGFuZGFyZFN1cmZhY2UgfSBmcm9tICcuL21hdGVyaWFsLWludGVyZmFjZSc7XG5pbXBvcnQgeyBEb2N1bWVudEV4dHJhLCBGYnhTdXJmYWNlTGFtYmVydFByb3BlcnRpZXMsIEZieFN1cmZhY2VQaG9uZ1Byb3BlcnRpZXMgfSBmcm9tICdAY29jb3MvZmJ4LWdsdGYtY29udi90eXBlcy9GQlgtZ2xURi1jb252LWV4dHJhcyc7XG5pbXBvcnQgeyBsaW5lYXJUb1NyZ2I4Qml0IH0gZnJvbSAnY2MvZWRpdG9yL2NvbG9yLXV0aWxzJztcbmltcG9ydCB7IEZpbHRlciwgVGV4dHVyZUJhc2VBc3NldFVzZXJEYXRhLCBXcmFwTW9kZSB9IGZyb20gJy4uLy4uLy4uL0B0eXBlcy91c2VyRGF0YXMnO1xuXG50eXBlIEZsb2F0QXJyYXkgPSBGbG9hdDMyQXJyYXkgfCBGbG9hdDY0QXJyYXk7XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2x0ZkltYWdlUGF0aEluZm8ge1xuICAgIGlzRGF0YVVyaTogYm9vbGVhbjtcbiAgICBmdWxsUGF0aDogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdsdGZJbWFnZURhdGFVUklJbmZvIHtcbiAgICBpc0RhdGFVcmk6IGJvb2xlYW47XG4gICAgZGF0YVVSSTogRGF0YVVSSS5EYXRhVVJJO1xufVxuXG5leHBvcnQgdHlwZSBHbHRmSW1hZ2VVcmlJbmZvID0gR2x0ZkltYWdlUGF0aEluZm8gfCBHbHRmSW1hZ2VEYXRhVVJJSW5mbztcblxuZXhwb3J0IGZ1bmN0aW9uIGlzRmlsZXN5c3RlbVBhdGgodXJpSW5mbzogR2x0ZkltYWdlVXJpSW5mbyk6IHVyaUluZm8gaXMgR2x0ZkltYWdlUGF0aEluZm8ge1xuICAgIHJldHVybiAhdXJpSW5mby5pc0RhdGFVcmk7XG59XG5cbmV4cG9ydCB0eXBlIEdsdGZBc3NldEZpbmRlcktpbmQgPSAnbWVzaGVzJyB8ICdhbmltYXRpb25zJyB8ICdza2VsZXRvbnMnIHwgJ3RleHR1cmVzJyB8ICdtYXRlcmlhbHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIElHbHRmQXNzZXRGaW5kZXIge1xuICAgIGZpbmQ8VCBleHRlbmRzIGNjLkFzc2V0PihraW5kOiBHbHRmQXNzZXRGaW5kZXJLaW5kLCBpbmRleDogbnVtYmVyLCB0eXBlOiBDb25zdHJ1Y3RvcjxUPik6IFQgfCBudWxsO1xufVxuXG5leHBvcnQgdHlwZSBBc3NldExvYWRlciA9ICh1dWlkOiBzdHJpbmcpID0+IGNjLkFzc2V0O1xuXG5leHBvcnQgdHlwZSBHbHRmU3ViQXNzZXQgPSBOb2RlIHwgTWVzaCB8IFRleHR1cmUgfCBTa2luIHwgQW5pbWF0aW9uIHwgSW1hZ2UgfCBNYXRlcmlhbCB8IFNjZW5lO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UGF0aEZyb21Sb290KHRhcmdldDogY2MuTm9kZSB8IG51bGwsIHJvb3Q6IGNjLk5vZGUpIHtcbiAgICBsZXQgbm9kZTogY2MuTm9kZSB8IG51bGwgPSB0YXJnZXQ7XG4gICAgbGV0IHBhdGggPSAnJztcbiAgICB3aGlsZSAobm9kZSAhPT0gbnVsbCAmJiBub2RlICE9PSByb290KSB7XG4gICAgICAgIHBhdGggPSBgJHtub2RlLm5hbWV9LyR7cGF0aH1gO1xuICAgICAgICBub2RlID0gbm9kZS5wYXJlbnQ7XG4gICAgfVxuICAgIHJldHVybiBwYXRoLnNsaWNlKDAsIC0xKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFdvcmxkVHJhbnNmb3JtVW50aWxSb290KHRhcmdldDogY2MuTm9kZSwgcm9vdDogY2MuTm9kZSwgb3V0UG9zOiBWZWMzLCBvdXRSb3Q6IFF1YXQsIG91dFNjYWxlOiBWZWMzKSB7XG4gICAgVmVjMy5zZXQob3V0UG9zLCAwLCAwLCAwKTtcbiAgICBRdWF0LnNldChvdXRSb3QsIDAsIDAsIDAsIDEpO1xuICAgIFZlYzMuc2V0KG91dFNjYWxlLCAxLCAxLCAxKTtcbiAgICB3aGlsZSAodGFyZ2V0ICE9PSByb290KSB7XG4gICAgICAgIFZlYzMubXVsdGlwbHkob3V0UG9zLCBvdXRQb3MsIHRhcmdldC5zY2FsZSk7XG4gICAgICAgIFZlYzMudHJhbnNmb3JtUXVhdChvdXRQb3MsIG91dFBvcywgdGFyZ2V0LnJvdGF0aW9uKTtcbiAgICAgICAgVmVjMy5hZGQob3V0UG9zLCBvdXRQb3MsIHRhcmdldC5wb3NpdGlvbik7XG4gICAgICAgIFF1YXQubXVsdGlwbHkob3V0Um90LCB0YXJnZXQucm90YXRpb24sIG91dFJvdCk7XG4gICAgICAgIFZlYzMubXVsdGlwbHkob3V0U2NhbGUsIHRhcmdldC5zY2FsZSwgb3V0U2NhbGUpO1xuICAgICAgICB0YXJnZXQgPSB0YXJnZXQucGFyZW50ITtcbiAgICB9XG59XG5cbmVudW0gR2x0ZkFzc2V0S2luZCB7XG4gICAgTm9kZSxcbiAgICBNZXNoLFxuICAgIFRleHR1cmUsXG4gICAgU2tpbixcbiAgICBBbmltYXRpb24sXG4gICAgSW1hZ2UsXG4gICAgTWF0ZXJpYWwsXG4gICAgU2NlbmUsXG59XG5cbmNvbnN0IGVudW0gR2x0ZlNlbWFudGljTmFtZSB7XG4gICAgLy8gZmxvYXRcbiAgICAvLyB2ZWMzXG4gICAgUE9TSVRJT04gPSAnUE9TSVRJT04nLFxuXG4gICAgLy8gZmxvYXRcbiAgICAvLyB2ZWMzXG4gICAgTk9STUFMID0gJ05PUk1BTCcsXG5cbiAgICAvLyBmbG9hdFxuICAgIC8vIHZlYzRcbiAgICBUQU5HRU5UID0gJ1RBTkdFTlQnLFxuXG4gICAgLy8gZmxvYXQvdW5zaWduZWQgYnl0ZSBub3JtYWxpemVkL3Vuc2lnbmVkIHNob3J0IG5vcm1hbGl6ZWRcbiAgICAvLyB2ZWMyXG4gICAgVEVYQ09PUkRfMCA9ICdURVhDT09SRF8wJyxcblxuICAgIC8vIGZsb2F0L3Vuc2lnbmVkIGJ5dGUgbm9ybWFsaXplZC91bnNpZ25lZCBzaG9ydCBub3JtYWxpemVkXG4gICAgLy8gdmVjMlxuICAgIFRFWENPT1JEXzEgPSAnVEVYQ09PUkRfMScsXG5cbiAgICAvLyBmbG9hdC91bnNpZ25lZCBieXRlIG5vcm1hbGl6ZWQvdW5zaWduZWQgc2hvcnQgbm9ybWFsaXplZFxuICAgIC8vIHZlYzMvdmVjNFxuICAgIENPTE9SXzAgPSAnQ09MT1JfMCcsXG5cbiAgICAvLyB1bnNnaWVuZCBieXRlL3Vuc2lnbmVkIHNob3J0XG4gICAgLy8gdmVjNFxuICAgIEpPSU5UU18wID0gJ0pPSU5UU18wJyxcblxuICAgIC8vIGZsb2F0L3Vuc2lnbmVkIGJ5dGUgbm9ybWFsaXplZC91bnNpZ25lZCBzaG9ydCBub3JtYWxpemVkXG4gICAgLy8gdmVjNFxuICAgIFdFSUdIVFNfMCA9ICdXRUlHSFRTXzAnLFxufVxuXG50eXBlIEFjY2Vzc29yU3RvcmFnZUNvbnN0cnVjdG9yID1cbiAgICB8IHR5cGVvZiBJbnQ4QXJyYXlcbiAgICB8IHR5cGVvZiBVaW50OEFycmF5XG4gICAgfCB0eXBlb2YgSW50MTZBcnJheVxuICAgIHwgdHlwZW9mIFVpbnQxNkFycmF5XG4gICAgfCB0eXBlb2YgVWludDMyQXJyYXlcbiAgICB8IHR5cGVvZiBGbG9hdDMyQXJyYXk7XG5cbnR5cGUgQWNjZXNzb3JTdG9yYWdlID0gSW50OEFycmF5IHwgVWludDhBcnJheSB8IEludDE2QXJyYXkgfCBVaW50MTZBcnJheSB8IFVpbnQzMkFycmF5IHwgRmxvYXQzMkFycmF5O1xuXG5leHBvcnQgaW50ZXJmYWNlIElNZXNoT3B0aW9ucyB7XG4gICAgbm9ybWFsczogTm9ybWFsSW1wb3J0U2V0dGluZztcbiAgICB0YW5nZW50czogVGFuZ2VudEltcG9ydFNldHRpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgSUdsdGZTZW1hbnRpYyB7XG4gICAgbmFtZTogc3RyaW5nO1xuICAgIGJhc2VUeXBlOiBudW1iZXI7XG4gICAgdHlwZTogc3RyaW5nO1xufVxuXG5jb25zdCBxdCA9IG5ldyBRdWF0KCk7XG5jb25zdCB2M2EgPSBuZXcgVmVjMygpO1xuY29uc3QgdjNiID0gbmV3IFZlYzMoKTtcbmNvbnN0IHYzTWluID0gbmV3IFZlYzMoKTtcbmNvbnN0IHYzTWF4ID0gbmV3IFZlYzMoKTtcblxudHlwZSBGaWVsZHNSZXF1aXJlZDxULCBLIGV4dGVuZHMga2V5b2YgVD4gPSB7XG4gICAgW1ggaW4gRXhjbHVkZTxrZXlvZiBULCBLPl0/OiBUW1hdO1xufSAmIHtcbiAgICBbUCBpbiBLXS0/OiBUW1BdO1xufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGRvQ3JlYXRlU29ja2V0KHNjZW5lTm9kZTogY2MuTm9kZSwgb3V0OiBjYy5Tb2NrZXRbXSwgbW9kZWw6IGNjLk5vZGUpIHtcbiAgICBjb25zdCBwYXRoID0gZ2V0UGF0aEZyb21Sb290KG1vZGVsLnBhcmVudCwgc2NlbmVOb2RlKTtcbiAgICBpZiAobW9kZWwucGFyZW50ID09PSBzY2VuZU5vZGUpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBsZXQgc29ja2V0ID0gb3V0LmZpbmQoKHMpID0+IHMucGF0aCA9PT0gcGF0aCk7XG4gICAgaWYgKCFzb2NrZXQpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gbmV3IGNjLk5vZGUoKTtcbiAgICAgICAgdGFyZ2V0Lm5hbWUgPSBgJHttb2RlbC5wYXJlbnQhLm5hbWV9IFNvY2tldGA7XG4gICAgICAgIHRhcmdldC5wYXJlbnQgPSBzY2VuZU5vZGU7XG4gICAgICAgIGdldFdvcmxkVHJhbnNmb3JtVW50aWxSb290KG1vZGVsLnBhcmVudCEsIHNjZW5lTm9kZSwgdjNhLCBxdCwgdjNiKTtcbiAgICAgICAgdGFyZ2V0LnNldFBvc2l0aW9uKHYzYSk7XG4gICAgICAgIHRhcmdldC5zZXRSb3RhdGlvbihxdCk7XG4gICAgICAgIHRhcmdldC5zZXRTY2FsZSh2M2IpO1xuICAgICAgICBzb2NrZXQgPSBuZXcgY2MuU2tlbGV0YWxBbmltYXRpb24uU29ja2V0KHBhdGgsIHRhcmdldCk7XG4gICAgICAgIG91dC5wdXNoKHNvY2tldCk7XG4gICAgfVxuICAgIG1vZGVsLnBhcmVudCA9IHNvY2tldC50YXJnZXQ7XG59XG5cbmludGVyZmFjZSBJUHJvY2Vzc2VkTWVzaCB7XG4gICAgZ2VvbWV0cmllczogUFBHZW9tZXRyeVtdO1xuICAgIG1hdGVyaWFsSW5kaWNlczogbnVtYmVyW107XG4gICAgam9pbnRNYXBzOiBudW1iZXJbXVtdO1xuICAgIG1pblBvc2l0aW9uOiBWZWMzO1xuICAgIG1heFBvc2l0aW9uOiBWZWMzO1xufVxuXG5jb25zdCBza2luUm9vdE5vdENhbGN1bGF0ZWQgPSAtMjtcbmNvbnN0IHNraW5Sb290QWJzZW50ID0gLTE7XG5cbmNvbnN0IHN1cHBvcnRlZEV4dGVuc2lvbnMgPSBuZXcgU2V0PHN0cmluZz4oW1xuICAgIC8vIFNvcnQgcGxlYXNlXG4gICAgJ0tIUl9kcmFjb19tZXNoX2NvbXByZXNzaW9uJyxcbiAgICAnS0hSX21hdGVyaWFsc19wYnJTcGVjdWxhckdsb3NzaW5lc3MnLFxuICAgICdLSFJfbWF0ZXJpYWxzX3VubGl0JyxcbiAgICAnS0hSX3RleHR1cmVfdHJhbnNmb3JtJyxcbl0pO1xuXG5pbnRlcmZhY2UgQ3JlYXRvclN0ZE1hdGVyaWFsUHJvcGVydGllcyB7XG4gICAgbWFpbkNvbG9yOiBWZWM0IHwgY2MuQ29sb3I7XG4gICAgYWxiZWRvU2NhbGU6IFZlYzM7XG4gICAgdGlsaW5nT2Zmc2V0OiBWZWM0O1xuICAgIG1haW5UZXh0dXJlOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIG1ldGFsbGljOiBudW1iZXI7XG4gICAgcm91Z2huZXNzOiBudW1iZXI7XG4gICAgcGJyTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIG5vcm1hbE1hcDogY2MuVGV4dHVyZTJEIHwgbnVsbDtcbiAgICBub3JtYWxTdHJlbnRoOiBudW1iZXI7XG4gICAgZW1pc3NpdmU6IFZlYzQgfCBjYy5Db2xvcjtcbiAgICBlbWlzc2l2ZVNjYWxlOiBWZWM0O1xuICAgIGVtaXNzaXZlTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIG9jY2x1c2lvbk1hcDogY2MuVGV4dHVyZTJEIHwgbnVsbDtcbiAgICBvY2NsdXNpb246IG51bWJlcjtcbiAgICBhbHBoYVRocmVzaG9sZDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ3JlYXRvclBob25nTWF0ZXJpYWxQcm9wZXJ0aWVzIHtcbiAgICBtYWluQ29sb3I6IFZlYzQgfCBjYy5Db2xvcjtcbiAgICBtYWluVGV4dHVyZTogY2MuVGV4dHVyZTJEIHwgbnVsbDtcbiAgICBhbGJlZG9TY2FsZTogbnVtYmVyO1xuXG4gICAgc3BlY3VsYXJGYWN0b3I6IG51bWJlcjtcbiAgICBzcGVjdWxhckNvbG9yOiBWZWM0IHwgY2MuQ29sb3I7XG4gICAgc3BlY3VsYXJNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG5cbiAgICBub3JtYWxNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG4gICAgbm9ybWFsRmFjdG9yOiBudW1iZXI7XG5cbiAgICBnbG9zc2luZXNzOiBudW1iZXI7XG4gICAgc3BlY3VsYXJHbG9zc2luZXNzTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIHNoaW5pbmVzc0V4cG9uZW50OiBudW1iZXI7XG4gICAgc2hpbmluZXNzRXhwb25lbnRNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG5cbiAgICB0cmFuc3BhcmVuY3lNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG4gICAgdHJhbnNwYXJlbnRDb2xvcjogVmVjNCB8IGNjLkNvbG9yO1xuICAgIHRyYW5zcGFyZW5jeUZhY3RvcjogbnVtYmVyO1xuXG4gICAgZW1pc3NpdmVNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG4gICAgZW1pc3NpdmU6IFZlYzQgfCBjYy5Db2xvcjtcbiAgICBlbWlzc2l2ZVNjYWxlTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIGVtaXNzaXZlU2NhbGU6IG51bWJlcjtcblxuICAgIGFscGhhVGhyZXNob2xkOiBudW1iZXI7XG5cbiAgICAvLyBibGVuZGVyXG4gICAgbWV0YWxsaWM6IG51bWJlcjtcbiAgICBtZXRhbGxpY01hcDogY2MuVGV4dHVyZTJEIHwgbnVsbDtcbn1cblxuaW50ZXJmYWNlIENyZWF0b3JEQ0NNZXRhbGxpY1JvdWdobmVzc01hdGVyaWFsRGVmaW5lcyB7XG4gICAgQUxQSEFfU09VUkNFX0lTX09QQUNJVFk6IGJvb2xlYW47XG4gICAgVVNFX1ZFUlRFWF9DT0xPUjogYm9vbGVhbjtcbiAgICBVU0VfTk9STUFMX01BUDogYm9vbGVhbjtcbiAgICBIQVNfU0VDT05EX1VWOiBib29sZWFuO1xuICAgIFVTRV9UV09TSURFOiBib29sZWFuO1xuICAgIFVTRV9BTEJFRE9fTUFQOiBib29sZWFuO1xuICAgIFVTRV9XRUlHSFRfTUFQOiBib29sZWFuO1xuICAgIFVTRV9NRVRBTExJQ19NQVA6IGJvb2xlYW47XG4gICAgVVNFX1JPVUdITkVTU19NQVA6IGJvb2xlYW47XG4gICAgVVNFX09DQ0xVU0lPTl9NQVA6IGJvb2xlYW47XG4gICAgLy8gVVNFX1RSQU5TUEFSRU5DWV9NQVA6IGJvb2xlYW47XG4gICAgLy8gVVNFX1RSQU5TUEFSRU5DWUNPTE9SX01BUDogYm9vbGVhbjtcbiAgICBVU0VfRU1JU1NJVkVTQ0FMRV9NQVA6IGJvb2xlYW47XG4gICAgVVNFX0VNSVNTSVZFX01BUDogYm9vbGVhbjtcbiAgICBVU0VfRU1JU1NJT05fQ09MT1JfTUFQOiBib29sZWFuO1xuICAgIC8vIFVTRV9DVVRPVVRfTUFQOiBib29sZWFuO1xuICAgIFVTRV9PUEFDSVRZX01BUDogYm9vbGVhbjtcbiAgICBVU0VfQUxQSEFfVEVTVDogYm9vbGVhbjtcbiAgICBEQ0NfQVBQX05BTUU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIENyZWF0b3JEQ0NNZXRhbGxpY1JvdWdobmVzc01hdGVyaWFsUHJvcGVydGllcyB7XG4gICAgYWxiZWRvU2NhbGU6IG51bWJlcjtcbiAgICBhbHBoYVNvdXJjZTogbnVtYmVyO1xuICAgIGFscGhhU291cmNlTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIGJhc2VXZWlnaHRNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG4gICAgZW1pc3NpdmVTY2FsZTogbnVtYmVyO1xuICAgIGVtaXNzaXZlU2NhbGVNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG4gICAgZW1pc3NpdmU6IGNjLlZlYzQgfCBjYy5Db2xvcjtcbiAgICBlbWlzc2l2ZU1hcDogY2MuVGV4dHVyZTJEIHwgbnVsbDtcbiAgICBtYWluQ29sb3I6IGNjLlZlYzQgfCBjYy5Db2xvcjtcbiAgICBtYWluVGV4dHVyZTogY2MuQ29sb3IgfCBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIG1ldGFsbGljOiBudW1iZXI7XG4gICAgbWV0YWxsaWNNYXA6IGNjLlRleHR1cmUyRCB8IG51bGw7XG4gICAgbm9ybWFsTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIG5vcm1hbFN0cmVuZ3RoOiBudW1iZXI7XG4gICAgb2NjbHVzaW9uOiBudW1iZXI7XG4gICAgb2NjbHVzaW9uTWFwOiBjYy5UZXh0dXJlMkQgfCBudWxsO1xuICAgIHJvdWdobmVzczogbnVtYmVyO1xuICAgIHJvdWdobmVzc01hcDogY2MuVGV4dHVyZTJEIHwgbnVsbDtcbiAgICBzcGVjdWxhckludGVuc2l0eTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ3JlYXRvclN0ZE1hdGVyaWFsRGVmaW5lcyB7XG4gICAgVVNFX1ZFUlRFWF9DT0xPUjogYm9vbGVhbjtcbiAgICBIQVNfU0VDT05EX1VWOiBib29sZWFuO1xuICAgIFVTRV9BTEJFRE9fTUFQOiBib29sZWFuO1xuICAgIEFMQkVET19VVjogc3RyaW5nO1xuICAgIFVTRV9QQlJfTUFQOiBib29sZWFuO1xuICAgIFVTRV9OT1JNQUxfTUFQOiBib29sZWFuO1xuICAgIFVTRV9PQ0NMVVNJT05fTUFQOiBib29sZWFuO1xuICAgIFVTRV9FTUlTU0lWRV9NQVA6IGJvb2xlYW47XG4gICAgRU1JU1NJVkVfVVY6IHN0cmluZztcbiAgICBVU0VfQUxQSEFfVEVTVDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIENyZWF0b3JQaG9uZ01hdGVyaWFsRGVmaW5lcyB7XG4gICAgVVNFX1ZFUlRFWF9DT0xPUjogYm9vbGVhbjtcbiAgICBIQVNfU0VDT05EX1VWOiBib29sZWFuO1xuICAgIFVTRV9BTEJFRE9fTUFQOiBib29sZWFuO1xuICAgIFVTRV9TUEVDVUxBUl9NQVA6IGJvb2xlYW47XG4gICAgQUxCRURPX1VWOiBzdHJpbmc7XG4gICAgVVNFX1NISU5JTkVTU19NQVA6IGJvb2xlYW47XG4gICAgVVNFX05PUk1BTF9NQVA6IGJvb2xlYW47XG4gICAgVVNFX09DQ0xVU0lPTl9NQVA6IGJvb2xlYW47XG4gICAgVVNFX0VNSVNTSVZFU0NBTEVfTUFQOiBib29sZWFuO1xuICAgIFVTRV9FTUlTU0lWRV9NQVA6IGJvb2xlYW47XG4gICAgVVNFX0VNSVNTSVZFQ09MT1JfTUFQOiBib29sZWFuO1xuICAgIEVNSVNTSVZFX1VWOiBzdHJpbmc7XG4gICAgVVNFX0FMUEhBX1RFU1Q6IGJvb2xlYW47XG4gICAgVVNFX1RSQU5TUEFSRU5DWV9NQVA6IGJvb2xlYW47XG4gICAgVVNFX1RSQU5TUEFSRU5DWUNPTE9SX01BUDogYm9vbGVhbjtcblxuICAgIEhBU19FWFBPUlRFRF9HTE9TU0lORVNTOiBib29sZWFuO1xuICAgIFVTRV9TUEVDVUxBUl9HTE9TU0lORVNTX01BUDogYm9vbGVhbjtcblxuICAgIERDQ19BUFBfTkFNRTogbnVtYmVyO1xuICAgIEhBU19FWFBPUlRFRF9NRVRBTExJQzogYm9vbGVhbjtcbiAgICBVU0VfTUVUQUxMSUNfTUFQOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQ3JlYXRvclVubGl0TWF0ZXJpYWxEZWZpbmVzIHtcbiAgICBVU0VfVEVYVFVSRTogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIENyZWF0b3JVbmxpdE1hdGVyaWFsUHJvcGVydGllcyB7XG4gICAgbWFpbkNvbG9yOiBWZWM0O1xufVxuXG50eXBlIEZieFN1cmZhY2VMYW1iZXJ0T3JQaG9uZ1Byb3BlcnRpZXMgPSB7XG4gICAgW3ggaW4ga2V5b2YgRmJ4U3VyZmFjZVBob25nUHJvcGVydGllcyB8IGtleW9mIEZieFN1cmZhY2VMYW1iZXJ0UHJvcGVydGllc106IHggZXh0ZW5kcyBrZXlvZiBGYnhTdXJmYWNlTGFtYmVydFByb3BlcnRpZXNcbiAgICA/IEZieFN1cmZhY2VMYW1iZXJ0UHJvcGVydGllc1t4XVxuICAgIDogRmJ4U3VyZmFjZVBob25nUHJvcGVydGllc1t4XSB8IHVuZGVmaW5lZDtcbn07XG5cbmVudW0gQXBwSWQge1xuICAgIFVOS05PV04gPSAwLFxuICAgIEFEU0tfM0RTX01BWCA9IDEsXG4gICAgQ0lORU1BNEQgPSAzLFxuICAgIE1BWUEgPSA1LFxufVxuXG5leHBvcnQgY2xhc3MgR2x0ZkNvbnZlcnRlciB7XG4gICAgZ2V0IGdsdGYoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9nbHRmO1xuICAgIH1cblxuICAgIGdldCBwYXRoKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5fZ2x0ZkZpbGVQYXRoO1xuICAgIH1cblxuICAgIGdldCBwcm9jZXNzZWRNZXNoZXMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLl9wcm9jZXNzZWRNZXNoZXM7XG4gICAgfVxuXG4gICAgZ2V0IGZieE1pc3NpbmdJbWFnZXNJZCgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX2ZieE1pc3NpbmdJbWFnZXNJZDtcbiAgICB9XG5cbiAgICBwcml2YXRlIHN0YXRpYyBfZGVmYXVsdExvZ2dlcjogR2x0ZkNvbnZlcnRlci5Mb2dnZXIgPSAobGV2ZWwsIGVycm9yLCBhcmdzKSA9PiB7XG4gICAgICAgIGNvbnN0IG1lc3NhZ2UgPSBKU09OLnN0cmluZ2lmeSh7IGVycm9yLCBhcmd1bWVudHM6IGFyZ3MgfSwgdW5kZWZpbmVkLCA0KTtcbiAgICAgICAgc3dpdGNoIChsZXZlbCkge1xuICAgICAgICAgICAgY2FzZSBHbHRmQ29udmVydGVyLkxvZ0xldmVsLkluZm86XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2cobWVzc2FnZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIEdsdGZDb252ZXJ0ZXIuTG9nTGV2ZWwuV2FybmluZzpcbiAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4obWVzc2FnZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIEdsdGZDb252ZXJ0ZXIuTG9nTGV2ZWwuRXJyb3I6XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihtZXNzYWdlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgR2x0ZkNvbnZlcnRlci5Mb2dMZXZlbC5EZWJ1ZzpcbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKG1lc3NhZ2UpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgfTtcblxuICAgIHByaXZhdGUgX3Byb21vdGVkUm9vdE5vZGVzOiBudW1iZXJbXSA9IFtdO1xuXG4gICAgcHJpdmF0ZSBfbm9kZVBhdGhUYWJsZTogc3RyaW5nW107XG5cbiAgICAvKipcbiAgICAgKiBUaGUgcGFyZW50IGluZGV4IG9mIGVhY2ggbm9kZS5cbiAgICAgKi9cbiAgICBwcml2YXRlIF9wYXJlbnRzOiBudW1iZXJbXSA9IFtdO1xuXG4gICAgLyoqXG4gICAgICogVGhlIHJvb3Qgbm9kZSBvZiBlYWNoIHNraW4uXG4gICAgICovXG4gICAgcHJpdmF0ZSBfc2tpblJvb3RzOiBudW1iZXJbXSA9IFtdO1xuXG4gICAgcHJpdmF0ZSBfbG9nZ2VyOiBHbHRmQ29udmVydGVyLkxvZ2dlcjtcblxuICAgIHByaXZhdGUgX3Byb2Nlc3NlZE1lc2hlczogSVByb2Nlc3NlZE1lc2hbXSA9IFtdO1xuXG4gICAgcHJpdmF0ZSBfc29ja2V0TWFwcGluZ3MgPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nPigpO1xuXG4gICAgcHJpdmF0ZSBfZmJ4TWlzc2luZ0ltYWdlc0lkOiBudW1iZXJbXSA9IFtdO1xuXG4gICAgY29uc3RydWN0b3IocHJpdmF0ZSBfZ2x0ZjogR2xUZiwgcHJpdmF0ZSBfYnVmZmVyczogQnVmZmVyW10sIHByaXZhdGUgX2dsdGZGaWxlUGF0aDogc3RyaW5nLCBvcHRpb25zPzogR2x0ZkNvbnZlcnRlci5PcHRpb25zKSB7XG4gICAgICAgIG9wdGlvbnMgPSBvcHRpb25zIHx8IHt9O1xuICAgICAgICB0aGlzLl9sb2dnZXIgPSBvcHRpb25zLmxvZ2dlciB8fCBHbHRmQ29udmVydGVyLl9kZWZhdWx0TG9nZ2VyO1xuXG4gICAgICAgIHRoaXMuX2dsdGYuZXh0ZW5zaW9uc1JlcXVpcmVkPy5mb3JFYWNoKChleHRlbnNpb25SZXF1aXJlZCkgPT4gdGhpcy5fd2FybklmRXh0ZW5zaW9uTm90U3VwcG9ydGVkKGV4dGVuc2lvblJlcXVpcmVkLCB0cnVlKSk7XG5cbiAgICAgICAgdGhpcy5fZ2x0Zi5leHRlbnNpb25zVXNlZD8uZm9yRWFjaCgoZXh0ZW5zaW9uVXNlZCkgPT4ge1xuICAgICAgICAgICAgaWYgKCF0aGlzLl9nbHRmLmV4dGVuc2lvbnNSZXF1aXJlZD8uaW5jbHVkZXMoZXh0ZW5zaW9uVXNlZCkpIHtcbiAgICAgICAgICAgICAgICAvLyBXZSd2ZSB3YXJuZWQgaXQgYmVmb3JlLlxuICAgICAgICAgICAgICAgIHRoaXMuX3dhcm5JZkV4dGVuc2lvbk5vdFN1cHBvcnRlZChleHRlbnNpb25Vc2VkLCBmYWxzZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChvcHRpb25zLnByb21vdGVTaW5nbGVSb290Tm9kZSkge1xuICAgICAgICAgICAgdGhpcy5fcHJvbW90ZVNpbmdsZVJvb3ROb2RlcygpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU3ViQXNzZXQgaW1wb3J0ZXJzIGFyZSBOT1QgZ3VhcmFudGVlZCB0byBiZSBleGVjdXRlZCBpbi1vcmRlclxuICAgICAgICAvLyBzbyBhbGwgdGhlIGludGVyZGVwZW5kZW50IGRhdGEgc2hvdWxkIGJlIGNyZWF0ZWQgcmlnaHQgaGVyZVxuXG4gICAgICAgIC8vIFdlIHJlcXVpcmUgdGhlIHNjZW5lIGdyYXBoIGlzIGEgZGlzam9pbnQgdW5pb24gb2Ygc3RyaWN0IHRyZWVzLlxuICAgICAgICAvLyBUaGlzIGlzIGFsc28gdGhlIHJlcXVpcmVtZW50IGluIGdsVGYgMi4wLlxuICAgICAgICBpZiAodGhpcy5fZ2x0Zi5ub2RlcyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICB0aGlzLl9wYXJlbnRzID0gbmV3IEFycmF5KHRoaXMuX2dsdGYubm9kZXMubGVuZ3RoKS5maWxsKC0xKTtcbiAgICAgICAgICAgIHRoaXMuX2dsdGYubm9kZXMuZm9yRWFjaCgobm9kZSwgaU5vZGUpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAobm9kZS5jaGlsZHJlbiAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgICAgIGZvciAoY29uc3QgaUNoaWxkTm9kZSBvZiBub2RlLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLl9wYXJlbnRzW2lDaGlsZE5vZGVdID0gaU5vZGU7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLl9nbHRmLnNraW5zKSB7XG4gICAgICAgICAgICB0aGlzLl9za2luUm9vdHMgPSBuZXcgQXJyYXkodGhpcy5fZ2x0Zi5za2lucy5sZW5ndGgpLmZpbGwoc2tpblJvb3ROb3RDYWxjdWxhdGVkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuX25vZGVQYXRoVGFibGUgPSB0aGlzLl9jcmVhdGVOb2RlUGF0aFRhYmxlKCk7XG5cbiAgICAgICAgY29uc3QgdXNlckRhdGEgPSBvcHRpb25zLnVzZXJEYXRhIHx8ICh7fSBhcyBHbFRGVXNlckRhdGEpO1xuICAgICAgICBpZiAodGhpcy5fZ2x0Zi5tZXNoZXMpIHtcbiAgICAgICAgICAgIC8vIHNwbGl0IHRoZSBtZXNoZXNcbiAgICAgICAgICAgIGNvbnN0IG5vcm1hbHMgPSB1c2VyRGF0YS5ub3JtYWxzID8/IE5vcm1hbEltcG9ydFNldHRpbmcucmVxdWlyZTtcbiAgICAgICAgICAgIGNvbnN0IHRhbmdlbnRzID0gdXNlckRhdGEudGFuZ2VudHMgPz8gVGFuZ2VudEltcG9ydFNldHRpbmcucmVxdWlyZTtcbiAgICAgICAgICAgIGNvbnN0IG1vcnBoTm9ybWFscyA9IHVzZXJEYXRhLm1vcnBoTm9ybWFscyA/PyBOb3JtYWxJbXBvcnRTZXR0aW5nLmV4Y2x1ZGU7XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuX2dsdGYubWVzaGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgZ2x0Zk1lc2ggPSB0aGlzLl9nbHRmLm1lc2hlc1tpXTtcbiAgICAgICAgICAgICAgICBjb25zdCBtaW5Qb3NpdGlvbiA9IG5ldyBWZWMzKE51bWJlci5QT1NJVElWRV9JTkZJTklUWSwgTnVtYmVyLlBPU0lUSVZFX0lORklOSVRZLCBOdW1iZXIuUE9TSVRJVkVfSU5GSU5JVFkpO1xuICAgICAgICAgICAgICAgIGNvbnN0IG1heFBvc2l0aW9uID0gbmV3IFZlYzMoTnVtYmVyLk5FR0FUSVZFX0lORklOSVRZLCBOdW1iZXIuTkVHQVRJVkVfSU5GSU5JVFksIE51bWJlci5ORUdBVElWRV9JTkZJTklUWSk7XG4gICAgICAgICAgICAgICAgY29uc3QgeyBnZW9tZXRyaWVzLCBtYXRlcmlhbEluZGljZXMsIGpvaW50TWFwcyB9ID0gUFBHZW9tZXRyeS5za2lubmluZ1Byb2Nlc3MoXG4gICAgICAgICAgICAgICAgICAgIGdsdGZNZXNoLnByaW1pdGl2ZXMubWFwKChnbHRmUHJpbWl0aXZlLCBwcmltaXRpdmVJbmRleCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgcHBHZW9tZXRyeSA9IHRoaXMuX3JlYWRQcmltaXRpdmUoZ2x0ZlByaW1pdGl2ZSwgaSwgcHJpbWl0aXZlSW5kZXgpO1xuXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBJZiB0aGVyZSBhcmUgbW9yZSB0aGFuIDQgam9pbnRzLCB3ZSBzaG91bGQgcmVkdWNlIGl0XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBzaW5jZSBvdXIgZW5naW5lIGN1cnJlbnRseSBjYW4gcHJvY2VzcyBvbmx5IHVwIHRvIDQgam9pbnRzLlxuICAgICAgICAgICAgICAgICAgICAgICAgcHBHZW9tZXRyeS5yZWR1Y2VKb2ludEluZmx1ZW5jZXMoKTtcblxuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5fYXBwbHlTZXR0aW5ncyhwcEdlb21ldHJ5LCBub3JtYWxzLCB0YW5nZW50cywgbW9ycGhOb3JtYWxzLCBwcmltaXRpdmVJbmRleCwgaSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLl9yZWFkQm91bmRzKGdsdGZQcmltaXRpdmUsIHYzTWluLCB2M01heCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBWZWMzLm1pbihtaW5Qb3NpdGlvbiwgbWluUG9zaXRpb24sIHYzTWluKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIFZlYzMubWF4KG1heFBvc2l0aW9uLCBtYXhQb3NpdGlvbiwgdjNNYXgpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcHBHZW9tZXRyeS5zYW5pdHlDaGVjaygpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHBwR2VvbWV0cnk7XG4gICAgICAgICAgICAgICAgICAgIH0pLFxuICAgICAgICAgICAgICAgICAgICB1c2VyRGF0YS5kaXNhYmxlTWVzaFNwbGl0ID09PSBmYWxzZSA/IGZhbHNlIDogdHJ1ZSxcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgIHRoaXMuX3Byb2Nlc3NlZE1lc2hlcy5wdXNoKHsgZ2VvbWV0cmllcywgbWF0ZXJpYWxJbmRpY2VzLCBqb2ludE1hcHMsIG1pblBvc2l0aW9uLCBtYXhQb3NpdGlvbiB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5fZ2x0Zi5ub2RlcyAmJiB0aGlzLl9nbHRmLnNraW5zKSB7XG4gICAgICAgICAgICBjb25zdCBub2RlcyA9IHRoaXMuX2dsdGYubm9kZXM7XG4gICAgICAgICAgICBjb25zdCBjYW5kaWRhdGVzOiBudW1iZXJbXSA9IFtdO1xuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbnN0IG5vZGUgPSBub2Rlc1tpXTtcbiAgICAgICAgICAgICAgICBpZiAobm9kZS5tZXNoICE9PSB1bmRlZmluZWQgJiYgbm9kZS5za2luID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgY2FuZGlkYXRlcy5wdXNoKGkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2FuZGlkYXRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNhbmRpZGF0ZSA9IGNhbmRpZGF0ZXNbaV07XG4gICAgICAgICAgICAgICAgaWYgKGNhbmRpZGF0ZXMuc29tZSgobm9kZSkgPT4gdGhpcy5faXNBbmNlc3Rvck9mKG5vZGUsIGNhbmRpZGF0ZSkpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNhbmRpZGF0ZXNbaV0gPSBjYW5kaWRhdGVzW2NhbmRpZGF0ZXMubGVuZ3RoIC0gMV07XG4gICAgICAgICAgICAgICAgICAgIGNhbmRpZGF0ZXMubGVuZ3RoLS07XG4gICAgICAgICAgICAgICAgICAgIGktLTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAgICBjb25zdCBub2RlID0gY2FuZGlkYXRlc1tpXTtcbiAgICAgICAgICAgICAgICBjb25zdCBwYXJlbnQgPSBub2Rlc1t0aGlzLl9nZXRQYXJlbnQobm9kZSldO1xuICAgICAgICAgICAgICAgIGlmIChwYXJlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5fc29ja2V0TWFwcGluZ3Muc2V0KHRoaXMuX2dldE5vZGVQYXRoKG5vZGUpLCBwYXJlbnQubmFtZSArICcgU29ja2V0LycgKyBub2Rlc1tub2RlXS5uYW1lKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwdWJsaWMgY3JlYXRlTWVzaChpR2x0Zk1lc2g6IG51bWJlciwgYkdlbmVyYXRlTGlnaHRtYXBVViA9IGZhbHNlLCBiQWRkVmVydGV4Q29sb3IgPSBmYWxzZSkge1xuICAgICAgICBjb25zdCBwcm9jZXNzZWRNZXNoID0gdGhpcy5fcHJvY2Vzc2VkTWVzaGVzW2lHbHRmTWVzaF07XG4gICAgICAgIGNvbnN0IGdsVEZNZXNoID0gdGhpcy5fZ2x0Zi5tZXNoZXMhW2lHbHRmTWVzaF07XG4gICAgICAgIGNvbnN0IGJ1ZmZlckJsb2IgPSBuZXcgQnVmZmVyQmxvYigpO1xuICAgICAgICBjb25zdCB2ZXJ0ZXhCdW5kbGVzID0gbmV3IEFycmF5PGNjLk1lc2guSVZlcnRleEJ1bmRsZT4oKTtcblxuICAgICAgICBjb25zdCBwcmltaXRpdmVzID0gcHJvY2Vzc2VkTWVzaC5nZW9tZXRyaWVzLm1hcCgocHBHZW9tZXRyeSwgcHJpbWl0aXZlSW5kZXgpOiBjYy5NZXNoLklTdWJNZXNoID0+IHtcbiAgICAgICAgICAgIGNvbnN0IHsgdmVydGV4Q291bnQsIHZlcnRleFN0cmlkZSwgZm9ybWF0cywgdmVydGV4QnVmZmVyIH0gPSBpbnRlcmxlYXZlVmVydGljZXMoXG4gICAgICAgICAgICAgICAgcHBHZW9tZXRyeSxcbiAgICAgICAgICAgICAgICBiR2VuZXJhdGVMaWdodG1hcFVWLFxuICAgICAgICAgICAgICAgIGJBZGRWZXJ0ZXhDb2xvcixcbiAgICAgICAgICAgICk7XG5cbiAgICAgICAgICAgIGJ1ZmZlckJsb2Iuc2V0TmV4dEFsaWdubWVudCgwKTtcbiAgICAgICAgICAgIHZlcnRleEJ1bmRsZXMucHVzaCh7XG4gICAgICAgICAgICAgICAgdmlldzoge1xuICAgICAgICAgICAgICAgICAgICBvZmZzZXQ6IGJ1ZmZlckJsb2IuZ2V0TGVuZ3RoKCksXG4gICAgICAgICAgICAgICAgICAgIGxlbmd0aDogdmVydGV4QnVmZmVyLmJ5dGVMZW5ndGgsXG4gICAgICAgICAgICAgICAgICAgIGNvdW50OiB2ZXJ0ZXhDb3VudCxcbiAgICAgICAgICAgICAgICAgICAgc3RyaWRlOiB2ZXJ0ZXhTdHJpZGUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICBhdHRyaWJ1dGVzOiBmb3JtYXRzLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBidWZmZXJCbG9iLmFkZEJ1ZmZlcih2ZXJ0ZXhCdWZmZXIpO1xuXG4gICAgICAgICAgICBjb25zdCBwcmltaXRpdmU6IGNjLk1lc2guSVN1Yk1lc2ggPSB7XG4gICAgICAgICAgICAgICAgcHJpbWl0aXZlTW9kZTogcHBHZW9tZXRyeS5wcmltaXRpdmVNb2RlLFxuICAgICAgICAgICAgICAgIGpvaW50TWFwSW5kZXg6IHBwR2VvbWV0cnkuam9pbnRNYXBJbmRleCxcbiAgICAgICAgICAgICAgICB2ZXJ0ZXhCdW5kZWxJbmRpY2VzOiBbcHJpbWl0aXZlSW5kZXhdLFxuICAgICAgICAgICAgfTtcblxuICAgICAgICAgICAgaWYgKHBwR2VvbWV0cnkuaW5kaWNlcyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaW5kaWNlcyA9IHBwR2VvbWV0cnkuaW5kaWNlcztcbiAgICAgICAgICAgICAgICBidWZmZXJCbG9iLnNldE5leHRBbGlnbm1lbnQoaW5kaWNlcy5CWVRFU19QRVJfRUxFTUVOVCk7XG4gICAgICAgICAgICAgICAgcHJpbWl0aXZlLmluZGV4VmlldyA9IHtcbiAgICAgICAgICAgICAgICAgICAgb2Zmc2V0OiBidWZmZXJCbG9iLmdldExlbmd0aCgpLFxuICAgICAgICAgICAgICAgICAgICBsZW5ndGg6IGluZGljZXMuYnl0ZUxlbmd0aCxcbiAgICAgICAgICAgICAgICAgICAgY291bnQ6IGluZGljZXMubGVuZ3RoLFxuICAgICAgICAgICAgICAgICAgICBzdHJpZGU6IGluZGljZXMuQllURVNfUEVSX0VMRU1FTlQsXG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICBidWZmZXJCbG9iLmFkZEJ1ZmZlcihpbmRpY2VzLmJ1ZmZlciBhcyB1bmtub3duIGFzIEFycmF5QnVmZmVyKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgcmV0dXJuIHByaW1pdGl2ZTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgY29uc3QgbWVzaFN0cnVjdDogY2MuTWVzaC5JU3RydWN0ID0ge1xuICAgICAgICAgICAgcHJpbWl0aXZlcyxcbiAgICAgICAgICAgIHZlcnRleEJ1bmRsZXMsXG4gICAgICAgICAgICBtaW5Qb3NpdGlvbjogcHJvY2Vzc2VkTWVzaC5taW5Qb3NpdGlvbixcbiAgICAgICAgICAgIG1heFBvc2l0aW9uOiBwcm9jZXNzZWRNZXNoLm1heFBvc2l0aW9uLFxuICAgICAgICAgICAgam9pbnRNYXBzOiBwcm9jZXNzZWRNZXNoLmpvaW50TWFwcyxcbiAgICAgICAgfTtcblxuICAgICAgICBjb25zdCBleHBvcnRNb3JwaCA9IHRydWU7XG4gICAgICAgIGlmIChleHBvcnRNb3JwaCkge1xuICAgICAgICAgICAgdHlwZSBTdWJNZXNoTW9ycGggPSBOb25OdWxsYWJsZTxjYy5NZXNoLklTdHJ1Y3RbJ21vcnBoJ10+WydzdWJNZXNoTW9ycGhzJ11bMF07XG4gICAgICAgICAgICB0eXBlIE1vcnBoVGFyZ2V0ID0gTm9uTnVsbGFibGU8U3ViTWVzaE1vcnBoPlsndGFyZ2V0cyddWzBdO1xuICAgICAgICAgICAgY29uc3Qgc3ViTWVzaE1vcnBocyA9IHByb2Nlc3NlZE1lc2guZ2VvbWV0cmllcy5tYXAoKHBwR2VvbWV0cnkpOiBTdWJNZXNoTW9ycGggPT4ge1xuICAgICAgICAgICAgICAgIGxldCBuVGFyZ2V0cyA9IDA7XG4gICAgICAgICAgICAgICAgY29uc3QgYXR0cmlidXRlczogUFBHZW9tZXRyeS5BdHRyaWJ1dGVbXSA9IFtdO1xuICAgICAgICAgICAgICAgIHBwR2VvbWV0cnkuZm9yRWFjaEF0dHJpYnV0ZSgoYXR0cmlidXRlKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGlmICghYXR0cmlidXRlLm1vcnBocykge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGlmIChuVGFyZ2V0cyA9PT0gMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgblRhcmdldHMgPSBhdHRyaWJ1dGUubW9ycGhzLmxlbmd0aDtcbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmIChuVGFyZ2V0cyAhPT0gYXR0cmlidXRlLm1vcnBocy5sZW5ndGgpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignQmFkIG1vcnBoLi4uJyk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgYXR0cmlidXRlcy5wdXNoKGF0dHJpYnV0ZSk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgaWYgKG5UYXJnZXRzID09PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXRzOiBNb3JwaFRhcmdldFtdID0gbmV3IEFycmF5KG5UYXJnZXRzKTtcbiAgICAgICAgICAgICAgICBmb3IgKGxldCBpVGFyZ2V0ID0gMDsgaVRhcmdldCA8IG5UYXJnZXRzOyArK2lUYXJnZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0c1tpVGFyZ2V0XSA9IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGRpc3BsYWNlbWVudHM6IGF0dHJpYnV0ZXMubWFwKChhdHRyaWJ1dGUpOiBjYy5NZXNoLklCdWZmZXJWaWV3ID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBhdHRyaWJ1dGVNb3JwaCA9IGF0dHJpYnV0ZS5tb3JwaHMhW2lUYXJnZXRdO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIEFsaWduIGFzIHJlcXVpcmVtZW50IG9mIGNvcnJlc3BvbmRpbmcgdHlwZWQgYXJyYXkuXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYnVmZmVyQmxvYi5zZXROZXh0QWxpZ25tZW50KGF0dHJpYnV0ZU1vcnBoLkJZVEVTX1BFUl9FTEVNRU5UKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBvZmZzZXQgPSBidWZmZXJCbG9iLmdldExlbmd0aCgpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGJ1ZmZlckJsb2IuYWRkQnVmZmVyKGF0dHJpYnV0ZU1vcnBoLmJ1ZmZlciBhcyB1bmtub3duIGFzIEFycmF5QnVmZmVyKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBvZmZzZXQsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxlbmd0aDogYXR0cmlidXRlTW9ycGguYnl0ZUxlbmd0aCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgc3RyaWRlOiBhdHRyaWJ1dGVNb3JwaC5CWVRFU19QRVJfRUxFTUVOVCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY291bnQ6IGF0dHJpYnV0ZU1vcnBoLmxlbmd0aCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgICAgICAgICAgfSksXG4gICAgICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgIGF0dHJpYnV0ZXM6IGF0dHJpYnV0ZXMubWFwKChhdHRyaWJ1dGUpID0+IGdldEdmeEF0dHJpYnV0ZU5hbWUoYXR0cmlidXRlKSBhcyBjYy5nZnguQXR0cmlidXRlTmFtZSksIC8vIFRPRE9cbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0cyxcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgIGNvbnN0IGZpcnN0Tm9uTnVsbFN1Yk1lc2hNb3JwaCA9IHN1Yk1lc2hNb3JwaHMuZmluZCgoc3ViTWVzaE1vcnBoKSA9PiBzdWJNZXNoTW9ycGggIT09IG51bGwpO1xuXG4gICAgICAgICAgICBpZiAoZmlyc3ROb25OdWxsU3ViTWVzaE1vcnBoKSB7XG4gICAgICAgICAgICAgICAgYXNzZXJ0R2xURkNvbmZvcm1hbmNlKFxuICAgICAgICAgICAgICAgICAgICBzdWJNZXNoTW9ycGhzLmV2ZXJ5KFxuICAgICAgICAgICAgICAgICAgICAgICAgKHN1Yk1lc2hNb3JwaCkgPT4gIXN1Yk1lc2hNb3JwaCB8fCBzdWJNZXNoTW9ycGgudGFyZ2V0cy5sZW5ndGggPT09IGZpcnN0Tm9uTnVsbFN1Yk1lc2hNb3JwaC50YXJnZXRzLmxlbmd0aCxcbiAgICAgICAgICAgICAgICAgICAgKSxcbiAgICAgICAgICAgICAgICAgICAgJ2dsVEYgZXhwZWN0cyB0aGF0IGV2ZXJ5IHByaW1pdGl2ZSBoYXMgc2FtZSBudW1iZXIgb2YgdGFyZ2V0cycsXG4gICAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgICAgICBpZiAoc3ViTWVzaE1vcnBocy5sZW5ndGggIT09IDApIHtcbiAgICAgICAgICAgICAgICAgICAgYXNzZXJ0R2xURkNvbmZvcm1hbmNlKFxuICAgICAgICAgICAgICAgICAgICAgICAgZ2xURk1lc2gud2VpZ2h0cyA9PT0gdW5kZWZpbmVkIHx8IGdsVEZNZXNoLndlaWdodHMubGVuZ3RoID09PSBmaXJzdE5vbk51bGxTdWJNZXNoTW9ycGgudGFyZ2V0cy5sZW5ndGgsXG4gICAgICAgICAgICAgICAgICAgICAgICAnTnVtYmVyIG9mIFwid2VpZ2h0c1wiIG1pc21hdGNoIG51bWJlciBvZiBtb3JwaCB0YXJnZXRzJyxcbiAgICAgICAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICBtZXNoU3RydWN0Lm1vcnBoID0ge1xuICAgICAgICAgICAgICAgICAgICBzdWJNZXNoTW9ycGhzLFxuICAgICAgICAgICAgICAgICAgICB3ZWlnaHRzOiBnbFRGTWVzaC53ZWlnaHRzLFxuICAgICAgICAgICAgICAgIH07XG5cbiAgICAgICAgICAgICAgICAvLyBodHRwczovL2dpdGh1Yi5jb20vS2hyb25vc0dyb3VwL2dsVEYvcHVsbC8xNjMxXG4gICAgICAgICAgICAgICAgLy8gPiBJbXBsZW1lbnRhdGlvbiBub3RlOiBBIHNpZ25pZmljYW50IG51bWJlciBvZiBhdXRob3JpbmcgYW5kIGNsaWVudCBpbXBsZW1lbnRhdGlvbnMgYXNzb2NpYXRlIG5hbWVzIHdpdGggbW9ycGggdGFyZ2V0cy5cbiAgICAgICAgICAgICAgICAvLyA+IFdoaWxlIHRoZSBnbFRGIDIuMCBzcGVjaWZpY2F0aW9uIGN1cnJlbnRseSBkb2VzIG5vdCBwcm92aWRlIGEgd2F5IHRvIHNwZWNpZnkgbmFtZXMsXG4gICAgICAgICAgICAgICAgLy8gPiBtb3N0IHRvb2xzIHVzZSBhbiBhcnJheSBvZiBzdHJpbmdzLCBtZXNoLmV4dHJhcy50YXJnZXROYW1lcywgZm9yIHRoaXMgcHVycG9zZS5cbiAgICAgICAgICAgICAgICAvLyA+IFRoZSB0YXJnZXROYW1lcyBhcnJheSBhbmQgYWxsIHByaW1pdGl2ZSB0YXJnZXRzIGFycmF5cyBtdXN0IGhhdmUgdGhlIHNhbWUgbGVuZ3RoLlxuICAgICAgICAgICAgICAgIGlmICh0eXBlb2YgZ2xURk1lc2guZXh0cmFzID09PSAnb2JqZWN0JyAmJiBBcnJheS5pc0FycmF5KGdsVEZNZXNoLmV4dHJhcy50YXJnZXROYW1lcykpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0TmFtZXM6IHN0cmluZ1tdID0gZ2xURk1lc2guZXh0cmFzLnRhcmdldE5hbWVzO1xuICAgICAgICAgICAgICAgICAgICBpZiAoXG4gICAgICAgICAgICAgICAgICAgICAgICB0YXJnZXROYW1lcy5sZW5ndGggPT09IGZpcnN0Tm9uTnVsbFN1Yk1lc2hNb3JwaC50YXJnZXRzLmxlbmd0aCAmJlxuICAgICAgICAgICAgICAgICAgICAgICAgdGFyZ2V0TmFtZXMuZXZlcnkoKGVsZW0pID0+IHR5cGVvZiBlbGVtID09PSAnc3RyaW5nJylcbiAgICAgICAgICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBtZXNoU3RydWN0Lm1vcnBoLnRhcmdldE5hbWVzID0gdGFyZ2V0TmFtZXMuc2xpY2UoKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG1lc2ggPSBuZXcgY2MuTWVzaCgpO1xuICAgICAgICBtZXNoLm5hbWUgPSB0aGlzLl9nZXRHbHRmWFhOYW1lKEdsdGZBc3NldEtpbmQuTWVzaCwgaUdsdGZNZXNoKTtcbiAgICAgICAgbWVzaC5hc3NpZ24obWVzaFN0cnVjdCwgYnVmZmVyQmxvYi5nZXRDb21iaW5lZCgpKTtcbiAgICAgICAgbWVzaC5oYXNoOyAvLyBzZXJpYWxpemUgaGFzaGVzXG4gICAgICAgIHJldHVybiBtZXNoO1xuICAgIH1cblxuICAgIHB1YmxpYyBjcmVhdGVTa2VsZXRvbihpR2x0ZlNraW46IG51bWJlciwgc29ydE1hcD86IG51bWJlcltdKSB7XG4gICAgICAgIGNvbnN0IGdsdGZTa2luID0gdGhpcy5fZ2x0Zi5za2lucyFbaUdsdGZTa2luXTtcblxuICAgICAgICBjb25zdCBza2VsZXRvbiA9IG5ldyBjYy5Ta2VsZXRvbigpO1xuICAgICAgICBza2VsZXRvbi5uYW1lID0gdGhpcy5fZ2V0R2x0ZlhYTmFtZShHbHRmQXNzZXRLaW5kLlNraW4sIGlHbHRmU2tpbik7XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNTUxXG4gICAgICAgIHNrZWxldG9uLl9qb2ludHMgPSBnbHRmU2tpbi5qb2ludHMubWFwKChqKSA9PiB0aGlzLl9tYXBUb1NvY2tldFBhdGgodGhpcy5fZ2V0Tm9kZVBhdGgoaikpKTtcblxuICAgICAgICBpZiAoZ2x0ZlNraW4uaW52ZXJzZUJpbmRNYXRyaWNlcyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBjb25zdCBpbnZlcnNlQmluZE1hdHJpY2VzQWNjZXNzb3IgPSB0aGlzLl9nbHRmLmFjY2Vzc29ycyFbZ2x0ZlNraW4uaW52ZXJzZUJpbmRNYXRyaWNlc107XG4gICAgICAgICAgICBpZiAoaW52ZXJzZUJpbmRNYXRyaWNlc0FjY2Vzc29yLmNvbXBvbmVudFR5cGUgIT09IEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuRkxPQVQgfHwgaW52ZXJzZUJpbmRNYXRyaWNlc0FjY2Vzc29yLnR5cGUgIT09ICdNQVQ0Jykge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignVGhlIGludmVyc2UgYmluZCBtYXRyaXggc2hvdWxkIGJlIGZsb2F0aW5nLXBvaW50IDR4NCBtYXRyaXguJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnN0IGJpbmRwb3NlczogTWF0NFtdID0gbmV3IEFycmF5KGdsdGZTa2luLmpvaW50cy5sZW5ndGgpO1xuICAgICAgICAgICAgY29uc3QgZGF0YSA9IG5ldyBGbG9hdDMyQXJyYXkoYmluZHBvc2VzLmxlbmd0aCAqIDE2KTtcbiAgICAgICAgICAgIHRoaXMuX3JlYWRBY2Nlc3NvcihpbnZlcnNlQmluZE1hdHJpY2VzQWNjZXNzb3IsIGNyZWF0ZURhdGFWaWV3RnJvbVR5cGVkQXJyYXkoZGF0YSkpO1xuICAgICAgICAgICAgYXNzZXJ0R2xURkNvbmZvcm1hbmNlKGRhdGEubGVuZ3RoID09PSAxNiAqIGJpbmRwb3Nlcy5sZW5ndGgsICdXcm9uZyBkYXRhIGluIGJpbmQtcG9zZXMgYWNjZXNzb3IuJyk7XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJpbmRwb3Nlcy5sZW5ndGg7ICsraSkge1xuICAgICAgICAgICAgICAgIGJpbmRwb3Nlc1tpXSA9IG5ldyBNYXQ0KFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDBdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDFdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDJdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDNdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDRdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDVdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDZdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDddLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDhdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDldLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDEwXSxcbiAgICAgICAgICAgICAgICAgICAgZGF0YVsxNiAqIGkgKyAxMV0sXG4gICAgICAgICAgICAgICAgICAgIGRhdGFbMTYgKiBpICsgMTJdLFxuICAgICAgICAgICAgICAgICAgICBkYXRhWzE2ICogaSArIDEzXSxcbiAgICAgICAgICAgICAgICAgICAgZGF0YVsxNiAqIGkgKyAxNF0sXG4gICAgICAgICAgICAgICAgICAgIGRhdGFbMTYgKiBpICsgMTVdLFxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjU1MVxuICAgICAgICAgICAgc2tlbGV0b24uX2JpbmRwb3NlcyA9IGJpbmRwb3NlcztcbiAgICAgICAgfVxuXG4gICAgICAgIHNrZWxldG9uLmhhc2g7IC8vIHNlcmlhbGl6ZSBoYXNoZXNcbiAgICAgICAgcmV0dXJuIHNrZWxldG9uO1xuICAgIH1cblxuICAgIHB1YmxpYyBnZXRBbmltYXRpb25EdXJhdGlvbihpR2x0ZkFuaW1hdGlvbjogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IGdsdGZBbmltYXRpb24gPSB0aGlzLl9nbHRmLmFuaW1hdGlvbnMhW2lHbHRmQW5pbWF0aW9uXTtcbiAgICAgICAgbGV0IGR1cmF0aW9uID0gMDtcbiAgICAgICAgZ2x0ZkFuaW1hdGlvbi5jaGFubmVscy5mb3JFYWNoKChnbHRmQ2hhbm5lbCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0Tm9kZSA9IGdsdGZDaGFubmVsLnRhcmdldC5ub2RlO1xuICAgICAgICAgICAgaWYgKHRhcmdldE5vZGUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIC8vIFdoZW4gbm9kZSBpc24ndCBkZWZpbmVkLCBjaGFubmVsIHNob3VsZCBiZSBpZ25vcmVkLlxuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3Qgc2FtcGxlciA9IGdsdGZBbmltYXRpb24uc2FtcGxlcnNbZ2x0ZkNoYW5uZWwuc2FtcGxlcl07XG4gICAgICAgICAgICBjb25zdCBpbnB1dEFjY2Vzc29yID0gdGhpcy5fZ2x0Zi5hY2Nlc3NvcnMhW3NhbXBsZXIuaW5wdXRdO1xuICAgICAgICAgICAgY29uc3QgY2hhbm5lbER1cmF0aW9uID1cbiAgICAgICAgICAgICAgICBpbnB1dEFjY2Vzc29yLm1heCAhPT0gdW5kZWZpbmVkICYmIGlucHV0QWNjZXNzb3IubWF4Lmxlbmd0aCA9PT0gMSA/IE1hdGguZnJvdW5kKGlucHV0QWNjZXNzb3IubWF4WzBdKSA6IDA7XG4gICAgICAgICAgICBkdXJhdGlvbiA9IE1hdGgubWF4KGNoYW5uZWxEdXJhdGlvbiwgZHVyYXRpb24pO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIGR1cmF0aW9uO1xuICAgIH1cblxuICAgIHB1YmxpYyBjcmVhdGVBbmltYXRpb24oaUdsdGZBbmltYXRpb246IG51bWJlcikge1xuICAgICAgICBjb25zdCBnbHRmQW5pbWF0aW9uID0gdGhpcy5fZ2x0Zi5hbmltYXRpb25zIVtpR2x0ZkFuaW1hdGlvbl07XG5cbiAgICAgICAgY29uc3QgZ2xURlRyc0FuaW1hdGlvbkRhdGEgPSBuZXcgR2xURlRyc0FuaW1hdGlvbkRhdGEoKTtcbiAgICAgICAgY29uc3QgZ2V0Sm9pbnRDdXJ2ZURhdGEgPSAobm9kZTogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBwYXRoID0gdGhpcy5fbWFwVG9Tb2NrZXRQYXRoKHRoaXMuX2dldE5vZGVQYXRoKG5vZGUpKTtcbiAgICAgICAgICAgIHJldHVybiBnbFRGVHJzQW5pbWF0aW9uRGF0YS5hZGROb2RlQW5pbWF0aW9uKHBhdGgpO1xuICAgICAgICB9O1xuXG4gICAgICAgIGxldCBkdXJhdGlvbiA9IDA7XG4gICAgICAgIGNvbnN0IGtleXMgPSBuZXcgQXJyYXk8RmxvYXRBcnJheT4oKTtcbiAgICAgICAgY29uc3Qga2V5c01hcCA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG4gICAgICAgIGNvbnN0IGdldEtleXNJbmRleCA9IChpSW5wdXRBY2Nlc3NvcjogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICBsZXQgaSA9IGtleXNNYXAuZ2V0KGlJbnB1dEFjY2Vzc29yKTtcbiAgICAgICAgICAgIGlmIChpID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbnB1dEFjY2Vzc29yID0gdGhpcy5fZ2x0Zi5hY2Nlc3NvcnMhW2lJbnB1dEFjY2Vzc29yXTtcbiAgICAgICAgICAgICAgICBjb25zdCBpbnB1dHMgPSB0aGlzLl9yZWFkQWNjZXNzb3JJbnRvQXJyYXkoaW5wdXRBY2Nlc3NvcikgYXMgRmxvYXQzMkFycmF5O1xuICAgICAgICAgICAgICAgIGkgPSBrZXlzLmxlbmd0aDtcbiAgICAgICAgICAgICAgICBrZXlzLnB1c2goaW5wdXRzKTtcbiAgICAgICAgICAgICAgICBrZXlzTWFwLnNldChpSW5wdXRBY2Nlc3NvciwgaSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gaTtcbiAgICAgICAgfTtcblxuICAgICAgICBjb25zdCB0cmFja3M6IGNjLmFuaW1hdGlvbi5UcmFja1tdID0gW107XG5cbiAgICAgICAgZ2x0ZkFuaW1hdGlvbi5jaGFubmVscy5mb3JFYWNoKChnbHRmQ2hhbm5lbCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0Tm9kZSA9IGdsdGZDaGFubmVsLnRhcmdldC5ub2RlO1xuICAgICAgICAgICAgaWYgKHRhcmdldE5vZGUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIC8vIFdoZW4gbm9kZSBpc24ndCBkZWZpbmVkLCBjaGFubmVsIHNob3VsZCBiZSBpZ25vcmVkLlxuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3Qgam9pbnRDdXJ2ZURhdGEgPSBnZXRKb2ludEN1cnZlRGF0YSh0YXJnZXROb2RlKTtcbiAgICAgICAgICAgIGNvbnN0IHNhbXBsZXIgPSBnbHRmQW5pbWF0aW9uLnNhbXBsZXJzW2dsdGZDaGFubmVsLnNhbXBsZXJdO1xuICAgICAgICAgICAgY29uc3QgaUtleXMgPSBnZXRLZXlzSW5kZXgoc2FtcGxlci5pbnB1dCk7XG4gICAgICAgICAgICBpZiAoZ2x0ZkNoYW5uZWwudGFyZ2V0LnBhdGggPT09ICd3ZWlnaHRzJykge1xuICAgICAgICAgICAgICAgIHRyYWNrcy5wdXNoKC4uLnRoaXMuX2dsVEZXZWlnaHRDaGFubmVsVG9UcmFja3MoZ2x0ZkFuaW1hdGlvbiwgZ2x0ZkNoYW5uZWwsIGtleXNbaUtleXNdKSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHRoaXMuX2dsdGZDaGFubmVsVG9DdXJ2ZURhdGEoZ2x0ZkFuaW1hdGlvbiwgZ2x0ZkNoYW5uZWwsIGpvaW50Q3VydmVEYXRhLCBrZXlzW2lLZXlzXSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBpbnB1dEFjY2Vzc29yID0gdGhpcy5fZ2x0Zi5hY2Nlc3NvcnMhW3NhbXBsZXIuaW5wdXRdO1xuICAgICAgICAgICAgY29uc3QgY2hhbm5lbER1cmF0aW9uID1cbiAgICAgICAgICAgICAgICBpbnB1dEFjY2Vzc29yLm1heCAhPT0gdW5kZWZpbmVkICYmIGlucHV0QWNjZXNzb3IubWF4Lmxlbmd0aCA9PT0gMSA/IE1hdGguZnJvdW5kKGlucHV0QWNjZXNzb3IubWF4WzBdKSA6IDA7XG4gICAgICAgICAgICBkdXJhdGlvbiA9IE1hdGgubWF4KGNoYW5uZWxEdXJhdGlvbiwgZHVyYXRpb24pO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAodGhpcy5fZ2x0Zi5ub2Rlcykge1xuICAgICAgICAgICAgY29uc3Qgc3RhbmRhbG9uZUlucHV0ID0gbmV3IEZsb2F0MzJBcnJheShbMC4wXSk7XG4gICAgICAgICAgICBjb25zdCByID0gbmV3IFF1YXQoKTtcbiAgICAgICAgICAgIGNvbnN0IHQgPSBuZXcgVmVjMygpO1xuICAgICAgICAgICAgY29uc3QgcyA9IG5ldyBWZWMzKCk7XG4gICAgICAgICAgICB0aGlzLl9nbHRmLm5vZGVzLmZvckVhY2goKG5vZGUsIG5vZGVJbmRleCkgPT4ge1xuICAgICAgICAgICAgICAgIGlmICh0aGlzLl9wcm9tb3RlZFJvb3ROb2Rlcy5pbmNsdWRlcyhub2RlSW5kZXgpKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIFByb21vdGVkIHJvb3Qgbm9kZXMgc2hvdWxkIG5vdCBoYXZlIGFuaW1hdGlvbnMuXG4gICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3Qgam9pbnRDdXJ2ZURhdGEgPSBnZXRKb2ludEN1cnZlRGF0YShub2RlSW5kZXgpO1xuICAgICAgICAgICAgICAgIGxldCBtOiBNYXQ0IHwgdW5kZWZpbmVkO1xuICAgICAgICAgICAgICAgIGlmIChub2RlLm1hdHJpeCkge1xuICAgICAgICAgICAgICAgICAgICBtID0gdGhpcy5fcmVhZE5vZGVNYXRyaXgobm9kZS5tYXRyaXgpO1xuICAgICAgICAgICAgICAgICAgICBNYXQ0LnRvUlRTKG0sIHIsIHQsIHMpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBpZiAoIWpvaW50Q3VydmVEYXRhLnBvc2l0aW9uKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHYgPSBuZXcgVmVjMygpO1xuICAgICAgICAgICAgICAgICAgICBpZiAobm9kZS50cmFuc2xhdGlvbikge1xuICAgICAgICAgICAgICAgICAgICAgICAgVmVjMy5zZXQodiwgbm9kZS50cmFuc2xhdGlvblswXSwgbm9kZS50cmFuc2xhdGlvblsxXSwgbm9kZS50cmFuc2xhdGlvblsyXSk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAobSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgVmVjMy5jb3B5KHYsIHQpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGpvaW50Q3VydmVEYXRhLnNldENvbnN0YW50UG9zaXRpb24odik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGlmICgham9pbnRDdXJ2ZURhdGEuc2NhbGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdiA9IG5ldyBWZWMzKDEsIDEsIDEpO1xuICAgICAgICAgICAgICAgICAgICBpZiAobm9kZS5zY2FsZSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgVmVjMy5zZXQodiwgbm9kZS5zY2FsZVswXSwgbm9kZS5zY2FsZVsxXSwgbm9kZS5zY2FsZVsyXSk7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAobSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgVmVjMy5jb3B5KHYsIHMpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGpvaW50Q3VydmVEYXRhLnNldENvbnN0YW50U2NhbGUodik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGlmICgham9pbnRDdXJ2ZURhdGEucm90YXRpb24pIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdiA9IG5ldyBRdWF0KCk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChub2RlLnJvdGF0aW9uKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLl9nZXROb2RlUm90YXRpb24obm9kZS5yb3RhdGlvbiwgdik7XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAobSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgUXVhdC5jb3B5KHYsIHIpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGpvaW50Q3VydmVEYXRhLnNldENvbnN0YW50Um90YXRpb24odik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBleG90aWNBbmltYXRpb24gPSBnbFRGVHJzQW5pbWF0aW9uRGF0YS5jcmVhdGVFeG90aWMoKTtcblxuICAgICAgICBjb25zdCBhbmltYXRpb25DbGlwID0gbmV3IGNjLkFuaW1hdGlvbkNsaXAoKTtcbiAgICAgICAgYW5pbWF0aW9uQ2xpcC5uYW1lID0gdGhpcy5fZ2V0R2x0ZlhYTmFtZShHbHRmQXNzZXRLaW5kLkFuaW1hdGlvbiwgaUdsdGZBbmltYXRpb24pO1xuICAgICAgICBhbmltYXRpb25DbGlwLndyYXBNb2RlID0gY2MuQW5pbWF0aW9uQ2xpcC5XcmFwTW9kZS5Mb29wO1xuICAgICAgICBhbmltYXRpb25DbGlwLmR1cmF0aW9uID0gZHVyYXRpb247XG4gICAgICAgIGFuaW1hdGlvbkNsaXAuc2FtcGxlID0gMzA7XG4gICAgICAgIGFuaW1hdGlvbkNsaXAuaGFzaDsgLy8gc2VyaWFsaXplIGhhc2hlc1xuICAgICAgICBhbmltYXRpb25DbGlwLmVuYWJsZVRyc0JsZW5kaW5nID0gdHJ1ZTtcbiAgICAgICAgdHJhY2tzLmZvckVhY2goKHRyYWNrKSA9PiBhbmltYXRpb25DbGlwLmFkZFRyYWNrKHRyYWNrKSk7XG4gICAgICAgIGFuaW1hdGlvbkNsaXBbZXhvdGljQW5pbWF0aW9uVGFnXSA9IGV4b3RpY0FuaW1hdGlvbjtcbiAgICAgICAgcmV0dXJuIGFuaW1hdGlvbkNsaXA7XG4gICAgfVxuXG4gICAgcHVibGljIGNyZWF0ZU1hdGVyaWFsKFxuICAgICAgICBpR2x0Zk1hdGVyaWFsOiBudW1iZXIsXG4gICAgICAgIGdsdGZBc3NldEZpbmRlcjogSUdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgZWZmZWN0R2V0dGVyOiAobmFtZTogc3RyaW5nKSA9PiBjYy5FZmZlY3RBc3NldCxcbiAgICAgICAgb3B0aW9uczoge1xuICAgICAgICAgICAgdXNlVmVydGV4Q29sb3JzPzogYm9vbGVhbjtcbiAgICAgICAgICAgIGRlcHRoV3JpdGVJbkFscGhhTW9kZUJsZW5kPzogYm9vbGVhbjtcbiAgICAgICAgICAgIHNtYXJ0TWF0ZXJpYWxFbmFibGVkPzogYm9vbGVhbjtcbiAgICAgICAgfSxcbiAgICApIHtcbiAgICAgICAgY29uc3QgdXNlVmVydGV4Q29sb3JzID0gb3B0aW9ucy51c2VWZXJ0ZXhDb2xvcnMgPz8gdHJ1ZTtcbiAgICAgICAgY29uc3QgZGVwdGhXcml0ZUluQWxwaGFNb2RlQmxlbmQgPSBvcHRpb25zLmRlcHRoV3JpdGVJbkFscGhhTW9kZUJsZW5kID8/IGZhbHNlO1xuICAgICAgICBjb25zdCBzbWFydE1hdGVyaWFsRW5hYmxlZCA9IG9wdGlvbnMuc21hcnRNYXRlcmlhbEVuYWJsZWQgPz8gZmFsc2U7XG4gICAgICAgIGNvbnN0IGdsdGZNYXRlcmlhbCA9IHRoaXMuX2dsdGYubWF0ZXJpYWxzIVtpR2x0Zk1hdGVyaWFsXTtcbiAgICAgICAgY29uc3QgaXNVbmxpdCA9IChnbHRmTWF0ZXJpYWwuZXh0ZW5zaW9ucyAmJiBnbHRmTWF0ZXJpYWwuZXh0ZW5zaW9ucy5LSFJfbWF0ZXJpYWxzX3VubGl0KSAhPT0gdW5kZWZpbmVkO1xuICAgICAgICBjb25zdCBkb2N1bWVudEV4dHJhcyA9IHRoaXMuX2dsdGYuZXh0cmFzO1xuXG4gICAgICAgIC8vIFRyYW5zZmVyIGRjYyBkZWZhdWx0IG1hdGVyaWFsIGF0dHJpYnV0ZXMuXG4gICAgICAgIGlmIChzbWFydE1hdGVyaWFsRW5hYmxlZCkge1xuICAgICAgICAgICAgbGV0IGFwcE5hbWUgPSAnJztcbiAgICAgICAgICAgIGlmICh0eXBlb2YgZG9jdW1lbnRFeHRyYXMgPT09ICdvYmplY3QnICYmIGRvY3VtZW50RXh0cmFzICYmICdGQlgtZ2xURi1jb252JyBpbiBkb2N1bWVudEV4dHJhcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGZieEV4dHJhcyA9IGRvY3VtZW50RXh0cmFzWydGQlgtZ2xURi1jb252J10gYXMgRG9jdW1lbnRFeHRyYTtcbiAgICAgICAgICAgICAgICAvLyBbXCJGQlgtZ2xURi1jb252XCJdLmZieEZpbGVIZWFkZXJJbmZvLnNjZW5lSW5mby5vcmlnaW5hbC5hcHBsaWNhdGlvbk5hbWVcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mIGZieEV4dHJhcy5mYnhGaWxlSGVhZGVySW5mbyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHR5cGVvZiBmYnhFeHRyYXMuZmJ4RmlsZUhlYWRlckluZm8uc2NlbmVJbmZvICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgICAgICAgICAgYXBwTmFtZSA9IGZieEV4dHJhcy5mYnhGaWxlSGVhZGVySW5mby5zY2VuZUluZm8ub3JpZ2luYWwuYXBwbGljYXRpb25OYW1lO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IEFQUF9OQU1FX1JFR0VYX0JMRU5ERVIgPSAvQmxlbmRlci87XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IEFQUF9OQU1FX1JFR0VYX01BWUEgPSAvTWF5YS87XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IEFQUF9OQU1FX1JFR0VYXzNEU01BWCA9IC9NYXgvO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBBUFBfTkFNRV9SRUdFWF9DSU5FTUE0RCA9IC9DaW5lbWEvO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBBUFBfTkFNRV9SRUdFWF9NSVhBTU8gPSAvbWl4YW1vLztcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgcmF3RGF0YSA9IGdsdGZNYXRlcmlhbC5leHRyYXNbJ0ZCWC1nbFRGLWNvbnYnXS5yYXc7XG4gICAgICAgICAgICAgICAgICAgIC8vIGRlYnVnZ2VyO1xuICAgICAgICAgICAgICAgICAgICBpZiAoQVBQX05BTUVfUkVHRVhfQkxFTkRFUi50ZXN0KGFwcE5hbWUpIHx8IEFQUF9OQU1FX1JFR0VYX01JWEFNTy50ZXN0KGFwcE5hbWUpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocmF3RGF0YS50eXBlID09PSAncGhvbmcnKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NvbnZlcnRCbGVuZGVyUEJSTWF0ZXJpYWwoZ2x0Zk1hdGVyaWFsLCBpR2x0Zk1hdGVyaWFsLCBnbHRmQXNzZXRGaW5kZXIsIGVmZmVjdEdldHRlcik7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAoQVBQX05BTUVfUkVHRVhfTUFZQS50ZXN0KGFwcE5hbWUpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocmF3RGF0YS50eXBlID09PSAncGhvbmcnIHx8IHJhd0RhdGEudHlwZSA9PT0gJ2xhbWJlcnQnKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NvbnZlcnRQaG9uZ01hdGVyaWFsKGlHbHRmTWF0ZXJpYWwsIGdsdGZBc3NldEZpbmRlciwgZWZmZWN0R2V0dGVyLCBBcHBJZC5NQVlBLCByYXdEYXRhLnByb3BlcnRpZXMpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmIChyYXdEYXRhLnByb3BlcnRpZXMuTWF5YSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChyYXdEYXRhLnByb3BlcnRpZXMuTWF5YS52YWx1ZS5UeXBlSWQudmFsdWUgPT09IDEzOTgwMzE0NDMpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NvbnZlcnRNYXlhU3RhbmRhcmRTdXJmYWNlKFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaUdsdGZNYXRlcmlhbCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVmZmVjdEdldHRlcixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJhd0RhdGEucHJvcGVydGllcy5NYXlhLnZhbHVlLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmIChBUFBfTkFNRV9SRUdFWF8zRFNNQVgudGVzdChhcHBOYW1lKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHJhd0RhdGEudHlwZSA9PT0gJ3Bob25nJyB8fCByYXdEYXRhLnR5cGUgPT09ICdsYW1iZXJ0Jykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9jb252ZXJ0UGhvbmdNYXRlcmlhbChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaUdsdGZNYXRlcmlhbCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgZ2x0ZkFzc2V0RmluZGVyLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBlZmZlY3RHZXR0ZXIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIEFwcElkLkFEU0tfM0RTX01BWCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcmF3RGF0YS5wcm9wZXJ0aWVzLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocmF3RGF0YS5wcm9wZXJ0aWVzWyczZHNNYXgnXS52YWx1ZS5PUklHSU5BTF9NVEwpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAocmF3RGF0YS5wcm9wZXJ0aWVzWyczZHNNYXgnXS52YWx1ZS5PUklHSU5BTF9NVEwudmFsdWUgPT09ICdQSFlTSUNBTF9NVEwnKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9jb252ZXJ0TWF4UGh5c2ljYWxNYXRlcmlhbChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlHbHRmTWF0ZXJpYWwsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBnbHRmQXNzZXRGaW5kZXIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBlZmZlY3RHZXR0ZXIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICByYXdEYXRhLnByb3BlcnRpZXNbJzNkc01heCddLnZhbHVlLlBhcmFtZXRlcnMudmFsdWUsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9IGVsc2UgaWYgKEFQUF9OQU1FX1JFR0VYX0NJTkVNQTRELnRlc3QoYXBwTmFtZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChyYXdEYXRhLnR5cGUgPT09ICdwaG9uZycgfHwgcmF3RGF0YS50eXBlID09PSAnbGFtYmVydCcpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5fY29udmVydFBob25nTWF0ZXJpYWwoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlHbHRmTWF0ZXJpYWwsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgZWZmZWN0R2V0dGVyLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBBcHBJZC5DSU5FTUE0RCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcmF3RGF0YS5wcm9wZXJ0aWVzLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgaWYgKHJhd0RhdGEudHlwZSA9PT0gJ3Bob25nJyB8fCByYXdEYXRhLnR5cGUgPT09ICdsYW1iZXJ0Jykge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NvbnZlcnRQaG9uZ01hdGVyaWFsKGlHbHRmTWF0ZXJpYWwsIGdsdGZBc3NldEZpbmRlciwgZWZmZWN0R2V0dGVyLCBBcHBJZC5VTktOT1dOLCByYXdEYXRhLnByb3BlcnRpZXMpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnRmFpbGVkIHRvIHJlYWQgZmJ4IGhlYWRlciBpbmZvLCBkZWZhdWx0IG1hdGVyaWFsIHdhcyB1c2VkJyk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmRlYnVnKCdGYWlsZWQgdG8gcmVhZCBmYnggaW5mby4nKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnN0IHBoeXNpY2FsTWF0ZXJpYWwgPSAoKCk6IGNjLk1hdGVyaWFsIHwgbnVsbCA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKCFoYXNPcmlnaW5hbE1hdGVyaWFsRXh0cmFzKGdsdGZNYXRlcmlhbC5leHRyYXMpKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCB7IG9yaWdpbmFsTWF0ZXJpYWwgfSA9IGdsdGZNYXRlcmlhbC5leHRyYXNbJ0ZCWC1nbFRGLWNvbnYnXTtcbiAgICAgICAgICAgICAgICBpZiAoaXNBZHNrM2RzTWF4UGh5c2ljYWxNYXRlcmlhbChvcmlnaW5hbE1hdGVyaWFsKSkge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5fY29udmVydEFkc2tQaHlzaWNhbE1hdGVyaWFsKGdsdGZNYXRlcmlhbCwgaUdsdGZNYXRlcmlhbCwgZ2x0ZkFzc2V0RmluZGVyLCBlZmZlY3RHZXR0ZXIsIG9yaWdpbmFsTWF0ZXJpYWwpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgICBpZiAocGh5c2ljYWxNYXRlcmlhbCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBwaHlzaWNhbE1hdGVyaWFsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG1hdGVyaWFsID0gbmV3IGNjLk1hdGVyaWFsKCk7XG4gICAgICAgIG1hdGVyaWFsLm5hbWUgPSB0aGlzLl9nZXRHbHRmWFhOYW1lKEdsdGZBc3NldEtpbmQuTWF0ZXJpYWwsIGlHbHRmTWF0ZXJpYWwpO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fZWZmZWN0QXNzZXQgPSBlZmZlY3RHZXR0ZXIoYGRiOi8vaW50ZXJuYWwvZWZmZWN0cy8ke2lzVW5saXQgPyAnYnVpbHRpbi11bmxpdCcgOiAnYnVpbHRpbi1zdGFuZGFyZCd9LmVmZmVjdGApO1xuXG4gICAgICAgIGNvbnN0IGRlZmluZXM6IFBhcnRpYWw8Q3JlYXRvclN0ZE1hdGVyaWFsRGVmaW5lcyAmIENyZWF0b3JVbmxpdE1hdGVyaWFsRGVmaW5lcz4gPSB7fTtcbiAgICAgICAgY29uc3QgcHJvcHM6IFBhcnRpYWw8Q3JlYXRvclN0ZE1hdGVyaWFsUHJvcGVydGllcyAmIENyZWF0b3JVbmxpdE1hdGVyaWFsUHJvcGVydGllcz4gPSB7fTtcbiAgICAgICAgY29uc3Qgc3RhdGVzOiBjYy5NYXRlcmlhbFsnX3N0YXRlcyddWzBdID0ge1xuICAgICAgICAgICAgcmFzdGVyaXplclN0YXRlOiB7fSxcbiAgICAgICAgICAgIGJsZW5kU3RhdGU6IHsgdGFyZ2V0czogW3t9XSB9LFxuICAgICAgICAgICAgZGVwdGhTdGVuY2lsU3RhdGU6IHt9LFxuICAgICAgICB9O1xuXG4gICAgICAgIGlmICh0aGlzLl9nbHRmLm1lc2hlcykge1xuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLl9nbHRmLm1lc2hlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbnN0IG1lc2ggPSB0aGlzLl9nbHRmLm1lc2hlc1tpXTtcbiAgICAgICAgICAgICAgICBmb3IgKGxldCBqID0gMDsgaiA8IG1lc2gucHJpbWl0aXZlcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBwcmltID0gbWVzaC5wcmltaXRpdmVzW2pdO1xuICAgICAgICAgICAgICAgICAgICBpZiAocHJpbS5tYXRlcmlhbCA9PT0gaUdsdGZNYXRlcmlhbCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHByaW0uYXR0cmlidXRlc1tHbHRmU2VtYW50aWNOYW1lLkNPTE9SXzBdICYmIHVzZVZlcnRleENvbG9ycykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9WRVJURVhfQ09MT1InXSA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocHJpbS5hdHRyaWJ1dGVzW0dsdGZTZW1hbnRpY05hbWUuVEVYQ09PUkRfMV0pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBkZWZpbmVzWydIQVNfU0VDT05EX1VWJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIGdsdGYgTWF0ZXJpYWxzOiBodHRwczovL2dpdGh1Yi5jb20vS2hyb25vc0dyb3VwL2dsVEYvYmxvYi9tYWluL2V4dGVuc2lvbnMvMi4wL0FyY2hpdmVkL0tIUl9tYXRlcmlhbHNfcGJyU3BlY3VsYXJHbG9zc2luZXNzL1JFQURNRS5tZFxuICAgICAgICBsZXQgaGFzUGJyTWV0YWxsaWNSb3VnaG5lc3MgPSBmYWxzZTtcbiAgICAgICAgaWYgKGdsdGZNYXRlcmlhbC5wYnJNZXRhbGxpY1JvdWdobmVzcykge1xuICAgICAgICAgICAgY29uc3QgcGJyTWV0YWxsaWNSb3VnaG5lc3MgPSBnbHRmTWF0ZXJpYWwucGJyTWV0YWxsaWNSb3VnaG5lc3M7XG4gICAgICAgICAgICBpZiAocGJyTWV0YWxsaWNSb3VnaG5lc3MuYmFzZUNvbG9yVGV4dHVyZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgaGFzUGJyTWV0YWxsaWNSb3VnaG5lc3MgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGNvbnN0IG1haW5UZXh0dXJlID0gZ2x0ZkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGJyTWV0YWxsaWNSb3VnaG5lc3MuYmFzZUNvbG9yVGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKTtcbiAgICAgICAgICAgICAgICBkZWZpbmVzW2lzVW5saXQgPyAnVVNFX1RFWFRVUkUnIDogJ1VTRV9BTEJFRE9fTUFQJ10gPSBtYWluVGV4dHVyZSA/IHRydWUgOiBmYWxzZTtcbiAgICAgICAgICAgICAgICBwcm9wc1snbWFpblRleHR1cmUnXSA9IG1haW5UZXh0dXJlO1xuICAgICAgICAgICAgICAgIGlmIChwYnJNZXRhbGxpY1JvdWdobmVzcy5iYXNlQ29sb3JUZXh0dXJlLnRleENvb3JkKSB7XG4gICAgICAgICAgICAgICAgICAgIGRlZmluZXNbJ0FMQkVET19VViddID0gJ3ZfdXYxJztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaWYgKHBick1ldGFsbGljUm91Z2huZXNzLmJhc2VDb2xvclRleHR1cmUuZXh0ZW5zaW9ucyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChwYnJNZXRhbGxpY1JvdWdobmVzcy5iYXNlQ29sb3JUZXh0dXJlLmV4dGVuc2lvbnMuS0hSX3RleHR1cmVfdHJhbnNmb3JtKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBwcm9wc1sndGlsaW5nT2Zmc2V0J10gPSB0aGlzLl9raHJUZXh0dXJlVHJhbnNmb3JtVG9UaWxpbmcoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcGJyTWV0YWxsaWNSb3VnaG5lc3MuYmFzZUNvbG9yVGV4dHVyZS5leHRlbnNpb25zLktIUl90ZXh0dXJlX3RyYW5zZm9ybSxcbiAgICAgICAgICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAocGJyTWV0YWxsaWNSb3VnaG5lc3MuYmFzZUNvbG9yRmFjdG9yKSB7XG4gICAgICAgICAgICAgICAgaGFzUGJyTWV0YWxsaWNSb3VnaG5lc3MgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGNvbnN0IGMgPSBwYnJNZXRhbGxpY1JvdWdobmVzcy5iYXNlQ29sb3JGYWN0b3I7XG4gICAgICAgICAgICAgICAgaWYgKGlzVW5saXQpIHtcbiAgICAgICAgICAgICAgICAgICAgcHJvcHNbJ21haW5Db2xvciddID0gbmV3IFZlYzQoY1swXSwgY1sxXSwgY1syXSwgMSk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgcHJvcHNbJ2FsYmVkb1NjYWxlJ10gPSBuZXcgVmVjMyhjWzBdLCBjWzFdLCBjWzJdKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAocGJyTWV0YWxsaWNSb3VnaG5lc3MubWV0YWxsaWNSb3VnaG5lc3NUZXh0dXJlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBoYXNQYnJNZXRhbGxpY1JvdWdobmVzcyA9IHRydWU7XG4gICAgICAgICAgICAgICAgZGVmaW5lc1snVVNFX1BCUl9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICAgICAgcHJvcHNbJ3Bick1hcCddID0gZ2x0ZkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGJyTWV0YWxsaWNSb3VnaG5lc3MubWV0YWxsaWNSb3VnaG5lc3NUZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpO1xuICAgICAgICAgICAgICAgIHByb3BzWydtZXRhbGxpYyddID0gMTtcbiAgICAgICAgICAgICAgICBwcm9wc1sncm91Z2huZXNzJ10gPSAxO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHBick1ldGFsbGljUm91Z2huZXNzLm1ldGFsbGljRmFjdG9yICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBoYXNQYnJNZXRhbGxpY1JvdWdobmVzcyA9IHRydWU7XG4gICAgICAgICAgICAgICAgcHJvcHNbJ21ldGFsbGljJ10gPSBwYnJNZXRhbGxpY1JvdWdobmVzcy5tZXRhbGxpY0ZhY3RvcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChwYnJNZXRhbGxpY1JvdWdobmVzcy5yb3VnaG5lc3NGYWN0b3IgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGhhc1Bick1ldGFsbGljUm91Z2huZXNzID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wc1sncm91Z2huZXNzJ10gPSBwYnJNZXRhbGxpY1JvdWdobmVzcy5yb3VnaG5lc3NGYWN0b3I7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFoYXNQYnJNZXRhbGxpY1JvdWdobmVzcykge1xuICAgICAgICAgICAgaWYgKGdsdGZNYXRlcmlhbC5leHRlbnNpb25zPy5LSFJfbWF0ZXJpYWxzX3BiclNwZWN1bGFyR2xvc3NpbmVzcykge1xuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9jb252ZXJ0R2x0ZlBiclNwZWN1bGFyR2xvc3NpbmVzcyhcbiAgICAgICAgICAgICAgICAgICAgZ2x0Zk1hdGVyaWFsLFxuICAgICAgICAgICAgICAgICAgICBpR2x0Zk1hdGVyaWFsLFxuICAgICAgICAgICAgICAgICAgICBnbHRmQXNzZXRGaW5kZXIsXG4gICAgICAgICAgICAgICAgICAgIGVmZmVjdEdldHRlcixcbiAgICAgICAgICAgICAgICAgICAgZGVwdGhXcml0ZUluQWxwaGFNb2RlQmxlbmQsXG4gICAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoZ2x0Zk1hdGVyaWFsLm5vcm1hbFRleHR1cmUgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgY29uc3QgcGJyTm9ybWFsVGV4dHVyZSA9IGdsdGZNYXRlcmlhbC5ub3JtYWxUZXh0dXJlO1xuICAgICAgICAgICAgaWYgKHBick5vcm1hbFRleHR1cmUuaW5kZXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9OT1JNQUxfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BzWydub3JtYWxNYXAnXSA9IGdsdGZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBick5vcm1hbFRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCk7XG4gICAgICAgICAgICAgICAgaWYgKHBick5vcm1hbFRleHR1cmUuc2NhbGUgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgICAgICBwcm9wc1snbm9ybWFsU3RyZW50aCddID0gcGJyTm9ybWFsVGV4dHVyZS5zY2FsZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBwcm9wc1snb2NjbHVzaW9uJ10gPSAwLjA7XG4gICAgICAgIGlmIChnbHRmTWF0ZXJpYWwub2NjbHVzaW9uVGV4dHVyZSkge1xuICAgICAgICAgICAgY29uc3QgcGJyT2NjbHVzaW9uVGV4dHVyZSA9IGdsdGZNYXRlcmlhbC5vY2NsdXNpb25UZXh0dXJlO1xuICAgICAgICAgICAgaWYgKHBick9jY2x1c2lvblRleHR1cmUuaW5kZXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9PQ0NMVVNJT05fTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BzWydvY2NsdXNpb25NYXAnXSA9IGdsdGZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBick9jY2x1c2lvblRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCk7XG4gICAgICAgICAgICAgICAgaWYgKHBick9jY2x1c2lvblRleHR1cmUuc3RyZW5ndGggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgICAgICBwcm9wc1snb2NjbHVzaW9uJ10gPSBwYnJPY2NsdXNpb25UZXh0dXJlLnN0cmVuZ3RoO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChnbHRmTWF0ZXJpYWwuZW1pc3NpdmVUZXh0dXJlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9FTUlTU0lWRV9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBpZiAoZ2x0Zk1hdGVyaWFsLmVtaXNzaXZlVGV4dHVyZS50ZXhDb29yZCkge1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ0VNSVNTSVZFX1VWJ10gPSAndl91djEnO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcHJvcHNbJ2VtaXNzaXZlTWFwJ10gPSBnbHRmQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBnbHRmTWF0ZXJpYWwuZW1pc3NpdmVUZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGdsdGZNYXRlcmlhbC5lbWlzc2l2ZUZhY3RvciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBjb25zdCB2ID0gZ2x0Zk1hdGVyaWFsLmVtaXNzaXZlRmFjdG9yO1xuICAgICAgICAgICAgcHJvcHNbJ2VtaXNzaXZlJ10gPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcih2KVsxXTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChnbHRmTWF0ZXJpYWwuZG91YmxlU2lkZWQpIHtcbiAgICAgICAgICAgIHN0YXRlcy5yYXN0ZXJpemVyU3RhdGUhLmN1bGxNb2RlID0gZ2Z4LkN1bGxNb2RlLk5PTkU7XG4gICAgICAgIH1cblxuICAgICAgICBzd2l0Y2ggKGdsdGZNYXRlcmlhbC5hbHBoYU1vZGUpIHtcbiAgICAgICAgICAgIGNhc2UgJ0JMRU5EJzoge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJsZW5kU3RhdGUgPSBzdGF0ZXMuYmxlbmRTdGF0ZSEudGFyZ2V0cyFbMF07XG4gICAgICAgICAgICAgICAgYmxlbmRTdGF0ZS5ibGVuZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgYmxlbmRTdGF0ZS5ibGVuZFNyYyA9IGdmeC5CbGVuZEZhY3Rvci5TUkNfQUxQSEE7XG4gICAgICAgICAgICAgICAgYmxlbmRTdGF0ZS5ibGVuZERzdCA9IGdmeC5CbGVuZEZhY3Rvci5PTkVfTUlOVVNfU1JDX0FMUEhBO1xuICAgICAgICAgICAgICAgIGJsZW5kU3RhdGUuYmxlbmREc3RBbHBoYSA9IGdmeC5CbGVuZEZhY3Rvci5PTkVfTUlOVVNfU1JDX0FMUEhBO1xuICAgICAgICAgICAgICAgIHN0YXRlcy5kZXB0aFN0ZW5jaWxTdGF0ZSEuZGVwdGhXcml0ZSA9IGRlcHRoV3JpdGVJbkFscGhhTW9kZUJsZW5kO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2FzZSAnTUFTSyc6IHtcbiAgICAgICAgICAgICAgICBjb25zdCBhbHBoYUN1dG9mZiA9IGdsdGZNYXRlcmlhbC5hbHBoYUN1dG9mZiA9PT0gdW5kZWZpbmVkID8gMC41IDogZ2x0Zk1hdGVyaWFsLmFscGhhQ3V0b2ZmO1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9BTFBIQV9URVNUJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BzWydhbHBoYVRocmVzaG9sZCddID0gYWxwaGFDdXRvZmY7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXNlICdPUEFRVUUnOlxuICAgICAgICAgICAgY2FzZSB1bmRlZmluZWQ6XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIHRoaXMuX2xvZ2dlcihHbHRmQ29udmVydGVyLkxvZ0xldmVsLldhcm5pbmcsIEdsdGZDb252ZXJ0ZXIuQ29udmVydGVyRXJyb3IuVW5zdXBwb3J0ZWRBbHBoYU1vZGUsIHtcbiAgICAgICAgICAgICAgICAgICAgbW9kZTogZ2x0Zk1hdGVyaWFsLmFscGhhTW9kZSxcbiAgICAgICAgICAgICAgICAgICAgbWF0ZXJpYWw6IGlHbHRmTWF0ZXJpYWwsXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fZGVmaW5lcyA9IFtkZWZpbmVzXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX3Byb3BzID0gW3Byb3BzXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX3N0YXRlcyA9IFtzdGF0ZXNdO1xuXG4gICAgICAgIHJldHVybiBtYXRlcmlhbDtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0VGV4dHVyZVBhcmFtZXRlcnMoZ2x0ZlRleHR1cmU6IFRleHR1cmUsIHVzZXJEYXRhOiBUZXh0dXJlQmFzZUFzc2V0VXNlckRhdGEpIHtcbiAgICAgICAgY29uc3QgY29udmVydFdyYXBNb2RlID0gKGdsdGZXcmFwTW9kZT86IG51bWJlcik6IFdyYXBNb2RlID0+IHtcbiAgICAgICAgICAgIGlmIChnbHRmV3JhcE1vZGUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGdsdGZXcmFwTW9kZSA9IEdsdGZXcmFwTW9kZS5fX0RFRkFVTFQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzd2l0Y2ggKGdsdGZXcmFwTW9kZSkge1xuICAgICAgICAgICAgICAgIGNhc2UgR2x0ZldyYXBNb2RlLkNMQU1QX1RPX0VER0U6XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiAnY2xhbXAtdG8tZWRnZSc7XG4gICAgICAgICAgICAgICAgY2FzZSBHbHRmV3JhcE1vZGUuTUlSUk9SRURfUkVQRUFUOlxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gJ21pcnJvcmVkLXJlcGVhdCc7XG4gICAgICAgICAgICAgICAgY2FzZSBHbHRmV3JhcE1vZGUuUkVQRUFUOlxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gJ3JlcGVhdCc7XG4gICAgICAgICAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5fbG9nZ2VyKEdsdGZDb252ZXJ0ZXIuTG9nTGV2ZWwuV2FybmluZywgR2x0ZkNvbnZlcnRlci5Db252ZXJ0ZXJFcnJvci5VbnN1cHBvcnRlZFRleHR1cmVQYXJhbWV0ZXIsIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHR5cGU6ICd3cmFwTW9kZScsXG4gICAgICAgICAgICAgICAgICAgICAgICB2YWx1ZTogZ2x0ZldyYXBNb2RlLFxuICAgICAgICAgICAgICAgICAgICAgICAgZmFsbGJhY2s6IEdsdGZXcmFwTW9kZS5SRVBFQVQsXG4gICAgICAgICAgICAgICAgICAgICAgICBzYW1wbGVyOiBnbHRmVGV4dHVyZS5zYW1wbGVyISxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRleHR1cmU6IHRoaXMuX2dsdGYudGV4dHVyZXMhLmluZGV4T2YoZ2x0ZlRleHR1cmUpLFxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuICdyZXBlYXQnO1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IGNvbnZlcnRNYWdGaWx0ZXIgPSAoZ2x0ZkZpbHRlcjogbnVtYmVyKTogRmlsdGVyID0+IHtcbiAgICAgICAgICAgIHN3aXRjaCAoZ2x0ZkZpbHRlcikge1xuICAgICAgICAgICAgICAgIGNhc2UgR2x0ZlRleHR1cmVNYWdGaWx0ZXIuTkVBUkVTVDpcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuICduZWFyZXN0JztcbiAgICAgICAgICAgICAgICBjYXNlIEdsdGZUZXh0dXJlTWFnRmlsdGVyLkxJTkVBUjpcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuICdsaW5lYXInO1xuICAgICAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuX2xvZ2dlcihHbHRmQ29udmVydGVyLkxvZ0xldmVsLldhcm5pbmcsIEdsdGZDb252ZXJ0ZXIuQ29udmVydGVyRXJyb3IuVW5zdXBwb3J0ZWRUZXh0dXJlUGFyYW1ldGVyLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0eXBlOiAnbWFnRmlsdGVyJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIHZhbHVlOiBnbHRmRmlsdGVyLFxuICAgICAgICAgICAgICAgICAgICAgICAgZmFsbGJhY2s6IEdsdGZUZXh0dXJlTWFnRmlsdGVyLkxJTkVBUixcbiAgICAgICAgICAgICAgICAgICAgICAgIHNhbXBsZXI6IGdsdGZUZXh0dXJlLnNhbXBsZXIhLFxuICAgICAgICAgICAgICAgICAgICAgICAgdGV4dHVyZTogdGhpcy5fZ2x0Zi50ZXh0dXJlcyEuaW5kZXhPZihnbHRmVGV4dHVyZSksXG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gJ2xpbmVhcic7XG4gICAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gQWxzbyBjb252ZXJ0IG1pcCBmaWx0ZXIuXG4gICAgICAgIGNvbnN0IGNvbnZlcnRNaW5GaWx0ZXIgPSAoZ2x0ZkZpbHRlcjogbnVtYmVyKTogRmlsdGVyW10gPT4ge1xuICAgICAgICAgICAgc3dpdGNoIChnbHRmRmlsdGVyKSB7XG4gICAgICAgICAgICAgICAgY2FzZSBHbHRmVGV4dHVyZU1pbkZpbHRlci5ORUFSRVNUOlxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gWyduZWFyZXN0JywgJ25vbmUnXTtcbiAgICAgICAgICAgICAgICBjYXNlIEdsdGZUZXh0dXJlTWluRmlsdGVyLkxJTkVBUjpcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIFsnbGluZWFyJywgJ25vbmUnXTtcbiAgICAgICAgICAgICAgICBjYXNlIEdsdGZUZXh0dXJlTWluRmlsdGVyLk5FQVJFU1RfTUlQTUFQX05FQVJFU1Q6XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBbJ25lYXJlc3QnLCAnbmVhcmVzdCddO1xuICAgICAgICAgICAgICAgIGNhc2UgR2x0ZlRleHR1cmVNaW5GaWx0ZXIuTElORUFSX01JUE1BUF9ORUFSRVNUOlxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gWydsaW5lYXInLCAnbmVhcmVzdCddO1xuICAgICAgICAgICAgICAgIGNhc2UgR2x0ZlRleHR1cmVNaW5GaWx0ZXIuTkVBUkVTVF9NSVBNQVBfTElORUFSOlxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gWyduZWFyZXN0JywgJ2xpbmVhciddO1xuICAgICAgICAgICAgICAgIGNhc2UgR2x0ZlRleHR1cmVNaW5GaWx0ZXIuTElORUFSX01JUE1BUF9MSU5FQVI6XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBbJ2xpbmVhcicsICdsaW5lYXInXTtcbiAgICAgICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgICAgICB0aGlzLl9sb2dnZXIoR2x0ZkNvbnZlcnRlci5Mb2dMZXZlbC5XYXJuaW5nLCBHbHRmQ29udmVydGVyLkNvbnZlcnRlckVycm9yLlVuc3VwcG9ydGVkVGV4dHVyZVBhcmFtZXRlciwge1xuICAgICAgICAgICAgICAgICAgICAgICAgdHlwZTogJ21pbkZpbHRlcicsXG4gICAgICAgICAgICAgICAgICAgICAgICB2YWx1ZTogZ2x0ZkZpbHRlcixcbiAgICAgICAgICAgICAgICAgICAgICAgIGZhbGxiYWNrOiBHbHRmVGV4dHVyZU1pbkZpbHRlci5MSU5FQVIsXG4gICAgICAgICAgICAgICAgICAgICAgICBzYW1wbGVyOiBnbHRmVGV4dHVyZS5zYW1wbGVyISxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRleHR1cmU6IHRoaXMuX2dsdGYudGV4dHVyZXMhLmluZGV4T2YoZ2x0ZlRleHR1cmUpLFxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIFsnbGluZWFyJywgJ25vbmUnXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICBpZiAoZ2x0ZlRleHR1cmUuc2FtcGxlciA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICB1c2VyRGF0YS53cmFwTW9kZVMgPSAncmVwZWF0JztcbiAgICAgICAgICAgIHVzZXJEYXRhLndyYXBNb2RlVCA9ICdyZXBlYXQnO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgZ2x0ZlNhbXBsZXIgPSB0aGlzLl9nbHRmLnNhbXBsZXJzIVtnbHRmVGV4dHVyZS5zYW1wbGVyXTtcbiAgICAgICAgICAgIHVzZXJEYXRhLndyYXBNb2RlUyA9IGNvbnZlcnRXcmFwTW9kZShnbHRmU2FtcGxlci53cmFwUyk7XG4gICAgICAgICAgICB1c2VyRGF0YS53cmFwTW9kZVQgPSBjb252ZXJ0V3JhcE1vZGUoZ2x0ZlNhbXBsZXIud3JhcFQpO1xuICAgICAgICAgICAgdXNlckRhdGEubWFnZmlsdGVyID0gZ2x0ZlNhbXBsZXIubWFnRmlsdGVyID09PSB1bmRlZmluZWQgPyBkZWZhdWx0TWFnRmlsdGVyIDogY29udmVydE1hZ0ZpbHRlcihnbHRmU2FtcGxlci5tYWdGaWx0ZXIpO1xuICAgICAgICAgICAgdXNlckRhdGEubWluZmlsdGVyID0gZGVmYXVsdE1pbkZpbHRlcjtcbiAgICAgICAgICAgIGlmIChnbHRmU2FtcGxlci5taW5GaWx0ZXIgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IFttaW4sIG1pcF0gPSBjb252ZXJ0TWluRmlsdGVyKGdsdGZTYW1wbGVyLm1pbkZpbHRlcik7XG4gICAgICAgICAgICAgICAgdXNlckRhdGEubWluZmlsdGVyID0gbWluO1xuICAgICAgICAgICAgICAgIHVzZXJEYXRhLm1pcGZpbHRlciA9IG1pcDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBjcmVhdGVTY2VuZShpR2x0ZlNjZW5lOiBudW1iZXIsIGdsdGZBc3NldEZpbmRlcjogSUdsdGZBc3NldEZpbmRlciwgd2l0aFRyYW5zZm9ybSA9IHRydWUpOiBjYy5Ob2RlIHtcbiAgICAgICAgY29uc3Qgc2NlbmUgPSB0aGlzLl9nZXRTY2VuZU5vZGUoaUdsdGZTY2VuZSwgZ2x0ZkFzc2V0RmluZGVyLCB3aXRoVHJhbnNmb3JtKTtcbiAgICAgICAgLy8gdXBkYXRlIHNraW5uaW5nIHJvb3QgdG8gYW5pbWF0aW9uIHJvb3Qgbm9kZVxuICAgICAgICBzY2VuZS5nZXRDb21wb25lbnRzSW5DaGlsZHJlbihjYy5Ta2lubmVkTWVzaFJlbmRlcmVyKS5mb3JFYWNoKChjb21wKSA9PiAoY29tcC5za2lubmluZ1Jvb3QgPSBzY2VuZSkpO1xuICAgICAgICByZXR1cm4gc2NlbmU7XG4gICAgfVxuXG4gICAgcHVibGljIGNyZWF0ZVNvY2tldHMoc2NlbmVOb2RlOiBjYy5Ob2RlKSB7XG4gICAgICAgIGNvbnN0IHNvY2tldHM6IGNjLlNvY2tldFtdID0gW107XG4gICAgICAgIGZvciAoY29uc3QgcGFpciBvZiB0aGlzLl9zb2NrZXRNYXBwaW5ncykge1xuICAgICAgICAgICAgY29uc3Qgbm9kZSA9IHNjZW5lTm9kZS5nZXRDaGlsZEJ5UGF0aChwYWlyWzBdKSE7XG4gICAgICAgICAgICBkb0NyZWF0ZVNvY2tldChzY2VuZU5vZGUsIHNvY2tldHMsIG5vZGUpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBzb2NrZXRzO1xuICAgIH1cblxuICAgIHB1YmxpYyByZWFkSW1hZ2VJbkJ1ZmZlclZpZXcoYnVmZmVyVmlldzogQnVmZmVyVmlldykge1xuICAgICAgICByZXR1cm4gdGhpcy5fcmVhZEJ1ZmZlclZpZXcoYnVmZmVyVmlldyk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfd2FybklmRXh0ZW5zaW9uTm90U3VwcG9ydGVkKG5hbWU6IHN0cmluZywgcmVxdWlyZWQ6IGJvb2xlYW4pIHtcbiAgICAgICAgaWYgKCFzdXBwb3J0ZWRFeHRlbnNpb25zLmhhcyhuYW1lKSkge1xuICAgICAgICAgICAgdGhpcy5fbG9nZ2VyKEdsdGZDb252ZXJ0ZXIuTG9nTGV2ZWwuV2FybmluZywgR2x0ZkNvbnZlcnRlci5Db252ZXJ0ZXJFcnJvci5VbnN1cHBvcnRlZEV4dGVuc2lvbiwge1xuICAgICAgICAgICAgICAgIG5hbWUsXG4gICAgICAgICAgICAgICAgcmVxdWlyZWQsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHByaXZhdGUgX3Byb21vdGVTaW5nbGVSb290Tm9kZXMoKSB7XG4gICAgICAgIGlmICh0aGlzLl9nbHRmLm5vZGVzID09PSB1bmRlZmluZWQgfHwgdGhpcy5fZ2x0Zi5zY2VuZXMgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGZvciAoY29uc3QgZ2xURlNjZW5lIG9mIHRoaXMuX2dsdGYuc2NlbmVzKSB7XG4gICAgICAgICAgICBpZiAoZ2xURlNjZW5lLm5vZGVzICE9PSB1bmRlZmluZWQgJiYgZ2xURlNjZW5lLm5vZGVzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAgICAgICAgIC8vIElmIGl0J3MgdGhlIG9ubHkgcm9vdCBub2RlIGluIHRoZSBzY2VuZS5cbiAgICAgICAgICAgICAgICAvLyBXZSB3b3VsZCBwcm9tb3RlIGl0IHRvIHRoZSBwcmVmYWIncyByb290KGkuZSB0aGUgc2tpbm5pbmcgcm9vdCkuXG4gICAgICAgICAgICAgICAgLy8gU28gd2UgY2Fubm90IGluY2x1ZGUgaXQgYXMgcGFydCBvZiB0aGUgam9pbnQgcGF0aCBvciBhbmltYXRpb24gdGFyZ2V0IHBhdGguXG4gICAgICAgICAgICAgICAgY29uc3Qgcm9vdE5vZGVJbmRleCA9IGdsVEZTY2VuZS5ub2Rlc1swXTtcblxuICAgICAgICAgICAgICAgIC8vIFdlIGNhbid0IHBlcmZvcm0gdGhpcyBvcGVyYXRpb24gaWYgdGhlIHJvb3QgcGFydGljaXBhdGVzIGluIHNraW5uaW5nLCBvci0tXG4gICAgICAgICAgICAgICAgaWYgKHRoaXMuX2dsdGYuc2tpbnMgJiYgdGhpcy5fZ2x0Zi5za2lucy5zb21lKChza2luKSA9PiBza2luLmpvaW50cy5pbmNsdWRlcyhyb290Tm9kZUluZGV4KSkpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgLy8gYW5pbWF0aW9uLlxuICAgICAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5fZ2x0Zi5hbmltYXRpb25zICYmXG4gICAgICAgICAgICAgICAgICAgIHRoaXMuX2dsdGYuYW5pbWF0aW9ucy5zb21lKChhbmltYXRpb246IGFueSkgPT4gYW5pbWF0aW9uLmNoYW5uZWxzLnNvbWUoKGNoYW5uZWw6IGFueSkgPT4gY2hhbm5lbC50YXJnZXQubm9kZSA9PT0gcm9vdE5vZGVJbmRleCkpXG4gICAgICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIHRoaXMuX3Byb21vdGVkUm9vdE5vZGVzLnB1c2gocm9vdE5vZGVJbmRleCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIF9nZXROb2RlUm90YXRpb24ocm90YXRpb246IG51bWJlcltdLCBvdXQ6IFF1YXQpIHtcbiAgICAgICAgUXVhdC5zZXQob3V0LCByb3RhdGlvblswXSwgcm90YXRpb25bMV0sIHJvdGF0aW9uWzJdLCByb3RhdGlvblszXSk7XG4gICAgICAgIFF1YXQubm9ybWFsaXplKG91dCwgb3V0KTtcbiAgICAgICAgcmV0dXJuIG91dDtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9nbHRmQ2hhbm5lbFRvQ3VydmVEYXRhKFxuICAgICAgICBnbHRmQW5pbWF0aW9uOiBBbmltYXRpb24sXG4gICAgICAgIGdsdGZDaGFubmVsOiBBbmltYXRpb25DaGFubmVsLFxuICAgICAgICBqb2ludEN1cnZlRGF0YTogUmV0dXJuVHlwZTxHbFRGVHJzQW5pbWF0aW9uRGF0YVsnYWRkTm9kZUFuaW1hdGlvbiddPixcbiAgICAgICAgaW5wdXQ6IEZsb2F0QXJyYXksXG4gICAgKSB7XG4gICAgICAgIGxldCBwcm9wTmFtZTogJ3Bvc2l0aW9uJyB8ICdzY2FsZScgfCAncm90YXRpb24nO1xuICAgICAgICBpZiAoZ2x0ZkNoYW5uZWwudGFyZ2V0LnBhdGggPT09IEdsdGZBbmltYXRpb25DaGFubmVsVGFyZ2V0UGF0aC50cmFuc2xhdGlvbikge1xuICAgICAgICAgICAgcHJvcE5hbWUgPSAncG9zaXRpb24nO1xuICAgICAgICB9IGVsc2UgaWYgKGdsdGZDaGFubmVsLnRhcmdldC5wYXRoID09PSBHbHRmQW5pbWF0aW9uQ2hhbm5lbFRhcmdldFBhdGgucm90YXRpb24pIHtcbiAgICAgICAgICAgIHByb3BOYW1lID0gJ3JvdGF0aW9uJztcbiAgICAgICAgfSBlbHNlIGlmIChnbHRmQ2hhbm5lbC50YXJnZXQucGF0aCA9PT0gR2x0ZkFuaW1hdGlvbkNoYW5uZWxUYXJnZXRQYXRoLnNjYWxlKSB7XG4gICAgICAgICAgICBwcm9wTmFtZSA9ICdzY2FsZSc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLl9sb2dnZXIoR2x0ZkNvbnZlcnRlci5Mb2dMZXZlbC5FcnJvciwgR2x0ZkNvbnZlcnRlci5Db252ZXJ0ZXJFcnJvci5VbnN1cHBvcnRlZENoYW5uZWxQYXRoLCB7XG4gICAgICAgICAgICAgICAgY2hhbm5lbDogZ2x0ZkFuaW1hdGlvbi5jaGFubmVscy5pbmRleE9mKGdsdGZDaGFubmVsKSxcbiAgICAgICAgICAgICAgICBhbmltYXRpb246IHRoaXMuX2dsdGYuYW5pbWF0aW9ucyEuaW5kZXhPZihnbHRmQW5pbWF0aW9uKSxcbiAgICAgICAgICAgICAgICBwYXRoOiBnbHRmQ2hhbm5lbC50YXJnZXQucGF0aCxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgZ2x0ZlNhbXBsZXIgPSBnbHRmQW5pbWF0aW9uLnNhbXBsZXJzW2dsdGZDaGFubmVsLnNhbXBsZXJdO1xuXG4gICAgICAgIGNvbnN0IGludGVycG9sYXRpb24gPSBnbHRmU2FtcGxlci5pbnRlcnBvbGF0aW9uID8/IEdsVGZBbmltYXRpb25JbnRlcnBvbGF0aW9uLkxJTkVBUjtcbiAgICAgICAgc3dpdGNoIChpbnRlcnBvbGF0aW9uKSB7XG4gICAgICAgICAgICBjYXNlIEdsVGZBbmltYXRpb25JbnRlcnBvbGF0aW9uLlNURVA6XG4gICAgICAgICAgICBjYXNlIEdsVGZBbmltYXRpb25JbnRlcnBvbGF0aW9uLkxJTkVBUjpcbiAgICAgICAgICAgIGNhc2UgR2xUZkFuaW1hdGlvbkludGVycG9sYXRpb24uQ1VCSUNfU1BMSU5FOlxuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBvdXRwdXQgPSB0aGlzLl9yZWFkQWNjZXNzb3JJbnRvQXJyYXlBbmROb3JtYWxpemVBc0Zsb2F0KHRoaXMuX2dsdGYuYWNjZXNzb3JzIVtnbHRmU2FtcGxlci5vdXRwdXRdKTtcblxuICAgICAgICBqb2ludEN1cnZlRGF0YVtwcm9wTmFtZV0gPSBuZXcgR2xURlRyc1RyYWNrRGF0YShpbnRlcnBvbGF0aW9uLCBpbnB1dCwgb3V0cHV0KTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9nbFRGV2VpZ2h0Q2hhbm5lbFRvVHJhY2tzKGdsdGZBbmltYXRpb246IEFuaW1hdGlvbiwgZ2x0ZkNoYW5uZWw6IEFuaW1hdGlvbkNoYW5uZWwsIHRpbWVzOiBGbG9hdEFycmF5KTogY2MuYW5pbWF0aW9uLlRyYWNrW10ge1xuICAgICAgICBjb25zdCBnbHRmU2FtcGxlciA9IGdsdGZBbmltYXRpb24uc2FtcGxlcnNbZ2x0ZkNoYW5uZWwuc2FtcGxlcl07XG4gICAgICAgIGNvbnN0IG91dHB1dHMgPSB0aGlzLl9yZWFkQWNjZXNzb3JJbnRvQXJyYXlBbmROb3JtYWxpemVBc0Zsb2F0KHRoaXMuX2dsdGYuYWNjZXNzb3JzIVtnbHRmU2FtcGxlci5vdXRwdXRdKTtcbiAgICAgICAgY29uc3QgdGFyZ2V0Tm9kZSA9IHRoaXMuX2dsdGYubm9kZXMhW2dsdGZDaGFubmVsLnRhcmdldC5ub2RlIV07XG4gICAgICAgIGNvbnN0IHRhcmdldFByb2Nlc3NlZE1lc2ggPSB0aGlzLl9wcm9jZXNzZWRNZXNoZXNbdGFyZ2V0Tm9kZS5tZXNoIV07XG4gICAgICAgIGNvbnN0IHRyYWNrcyA9IG5ldyBBcnJheTxjYy5hbmltYXRpb24uVHJhY2s+KCk7XG4gICAgICAgIGNvbnN0IG5TdWJNZXNoZXMgPSB0YXJnZXRQcm9jZXNzZWRNZXNoLmdlb21ldHJpZXMubGVuZ3RoO1xuICAgICAgICBsZXQgblRhcmdldCA9IDA7XG4gICAgICAgIGZvciAobGV0IGlTdWJNZXNoID0gMDsgaVN1Yk1lc2ggPCBuU3ViTWVzaGVzOyArK2lTdWJNZXNoKSB7XG4gICAgICAgICAgICBjb25zdCBnZW9tZXRyeSA9IHRhcmdldFByb2Nlc3NlZE1lc2guZ2VvbWV0cmllc1tpU3ViTWVzaF07XG4gICAgICAgICAgICBpZiAoIWdlb21ldHJ5Lmhhc0F0dHJpYnV0ZShQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy5wb3NpdGlvbikpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHsgbW9ycGhzIH0gPSBnZW9tZXRyeS5nZXRBdHRyaWJ1dGUoUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MucG9zaXRpb24pO1xuICAgICAgICAgICAgaWYgKCFtb3JwaHMpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIG5UYXJnZXQgPSBtb3JwaHMubGVuZ3RoO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG5UYXJnZXQgPT09IDApIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoXG4gICAgICAgICAgICAgICAgYE1vcnBoIGFuaW1hdGlvbiBpbiAke2dsdGZBbmltYXRpb24ubmFtZX0gb24gbm9kZSAke3RoaXMuX2dsdGYubm9kZXMhW2dsdGZDaGFubmVsLnRhcmdldC5ub2RlIV19YCArXG4gICAgICAgICAgICAgICAgJ2lzIGdvaW5nIHRvIGJlIGlnbm9yZWQgZHVlIHRvIGxhY2sgb2YgbW9ycGggaW5mb3JtYXRpb24gaW4gbWVzaC4nLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB0cmFjayA9IG5ldyBSZWFsQXJyYXlUcmFjaygpO1xuICAgICAgICB0cmFja3MucHVzaCh0cmFjayk7XG4gICAgICAgIHRyYWNrLnBhdGggPSBuZXcgY2MuYW5pbWF0aW9uLlRyYWNrUGF0aCgpXG4gICAgICAgICAgICAudG9IaWVyYXJjaHkodGhpcy5fbWFwVG9Tb2NrZXRQYXRoKHRoaXMuX2dldE5vZGVQYXRoKGdsdGZDaGFubmVsLnRhcmdldC5ub2RlISkpKVxuICAgICAgICAgICAgLnRvQ29tcG9uZW50KGNjLmpzLmdldENsYXNzTmFtZShjYy5NZXNoUmVuZGVyZXIpKTtcbiAgICAgICAgdHJhY2sucHJveHkgPSBuZXcgY2MuYW5pbWF0aW9uLk1vcnBoV2VpZ2h0c0FsbFZhbHVlUHJveHkoKTtcbiAgICAgICAgdHJhY2suZWxlbWVudENvdW50ID0gblRhcmdldDtcbiAgICAgICAgZm9yIChsZXQgaVRhcmdldCA9IDA7IGlUYXJnZXQgPCBuVGFyZ2V0OyArK2lUYXJnZXQpIHtcbiAgICAgICAgICAgIGNvbnN0IHsgY3VydmUgfSA9IHRyYWNrLmNoYW5uZWxzKClbaVRhcmdldF07XG4gICAgICAgICAgICBjb25zdCBmcmFtZVZhbHVlczogUGFydGlhbDxjYy5SZWFsS2V5ZnJhbWVWYWx1ZT5bXSA9IEFycmF5LmZyb20oeyBsZW5ndGg6IHRpbWVzLmxlbmd0aCB9LCAoXywgaW5kZXgpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCB2YWx1ZSA9IG91dHB1dHNbblRhcmdldCAqIGluZGV4ICsgaVRhcmdldF07XG4gICAgICAgICAgICAgICAgY29uc3Qga2V5ZnJhbWVWYWx1ZSA9IHsgdmFsdWUsIGludGVycG9sYXRpb25Nb2RlOiBjYy5SZWFsSW50ZXJwb2xhdGlvbk1vZGUuTElORUFSIH07XG4gICAgICAgICAgICAgICAgcmV0dXJuIGtleWZyYW1lVmFsdWU7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGN1cnZlLmFzc2lnblNvcnRlZChBcnJheS5mcm9tKHRpbWVzKSwgZnJhbWVWYWx1ZXMpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0cmFja3M7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfZ2V0UGFyZW50KG5vZGU6IG51bWJlcikge1xuICAgICAgICByZXR1cm4gdGhpcy5fcGFyZW50c1tub2RlXTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9nZXRSb290UGFyZW50KG5vZGU6IG51bWJlcikge1xuICAgICAgICBmb3IgKGxldCBwYXJlbnQgPSBub2RlOyBwYXJlbnQgPj0gMDsgcGFyZW50ID0gdGhpcy5fZ2V0UGFyZW50KG5vZGUpKSB7XG4gICAgICAgICAgICBub2RlID0gcGFyZW50O1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBub2RlO1xuICAgIH1cblxuICAgIHByaXZhdGUgX2NvbW1vblJvb3Qobm9kZXM6IG51bWJlcltdKSB7XG4gICAgICAgIGxldCBtaW5QYXRoTGVuID0gSW5maW5pdHk7XG4gICAgICAgIGNvbnN0IHBhdGhzID0gbm9kZXMubWFwKChub2RlKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBwYXRoOiBudW1iZXJbXSA9IFtdO1xuICAgICAgICAgICAgbGV0IGN1ck5vZGUgPSBub2RlO1xuICAgICAgICAgICAgd2hpbGUgKGN1ck5vZGUgPj0gMCkge1xuICAgICAgICAgICAgICAgIHBhdGgudW5zaGlmdChjdXJOb2RlKTtcbiAgICAgICAgICAgICAgICBjdXJOb2RlID0gdGhpcy5fZ2V0UGFyZW50KGN1ck5vZGUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgbWluUGF0aExlbiA9IE1hdGgubWluKG1pblBhdGhMZW4sIHBhdGgubGVuZ3RoKTtcbiAgICAgICAgICAgIHJldHVybiBwYXRoO1xuICAgICAgICB9KTtcbiAgICAgICAgaWYgKHBhdGhzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgcmV0dXJuIC0xO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY29tbW9uUGF0aDogbnVtYmVyW10gPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtaW5QYXRoTGVuOyArK2kpIHtcbiAgICAgICAgICAgIGNvbnN0IG4gPSBwYXRoc1swXVtpXTtcbiAgICAgICAgICAgIGlmIChwYXRocy5ldmVyeSgocGF0aCkgPT4gcGF0aFtpXSA9PT0gbikpIHtcbiAgICAgICAgICAgICAgICBjb21tb25QYXRoLnB1c2gobik7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGNvbW1vblBhdGgubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICByZXR1cm4gLTE7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGNvbW1vblBhdGhbY29tbW9uUGF0aC5sZW5ndGggLSAxXTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9nZXRTa2luUm9vdChza2luOiBudW1iZXIpIHtcbiAgICAgICAgbGV0IHJlc3VsdCA9IHRoaXMuX3NraW5Sb290c1tza2luXTtcbiAgICAgICAgaWYgKHJlc3VsdCA9PT0gc2tpblJvb3ROb3RDYWxjdWxhdGVkKSB7XG4gICAgICAgICAgICByZXN1bHQgPSB0aGlzLl9jb21tb25Sb290KHRoaXMuX2dsdGYuc2tpbnMhW3NraW5dLmpvaW50cyk7XG4gICAgICAgICAgICB0aGlzLl9za2luUm9vdHNbc2tpbl0gPSByZXN1bHQ7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9yZWFkUHJpbWl0aXZlKGdsVEZQcmltaXRpdmU6IE1lc2hQcmltaXRpdmUsIG1lc2hJbmRleDogbnVtYmVyLCBwcmltaXRpdmVJbmRleDogbnVtYmVyKSB7XG4gICAgICAgIGxldCBkZWNvZGVkRHJhY29HZW9tZXRyeTogRGVjb2RlZERyYWNvR2VvbWV0cnkgfCBudWxsID0gbnVsbDtcbiAgICAgICAgaWYgKGdsVEZQcmltaXRpdmUuZXh0ZW5zaW9ucykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBleHRlbnNpb25OYW1lIG9mIE9iamVjdC5rZXlzKGdsVEZQcmltaXRpdmUuZXh0ZW5zaW9ucykpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBleHRlbnNpb24gPSBnbFRGUHJpbWl0aXZlLmV4dGVuc2lvbnNbZXh0ZW5zaW9uTmFtZV07XG4gICAgICAgICAgICAgICAgc3dpdGNoIChleHRlbnNpb25OYW1lKSB7XG4gICAgICAgICAgICAgICAgICAgIGNhc2UgJ0tIUl9kcmFjb19tZXNoX2NvbXByZXNzaW9uJzpcbiAgICAgICAgICAgICAgICAgICAgICAgIGRlY29kZWREcmFjb0dlb21ldHJ5ID0gdGhpcy5fZGVjb2RlRHJhY29HZW9tZXRyeShnbFRGUHJpbWl0aXZlLCBleHRlbnNpb24pO1xuICAgICAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcHJpbWl0aXZlTW9kZSA9IHRoaXMuX2dldFByaW1pdGl2ZU1vZGUoZ2xURlByaW1pdGl2ZS5tb2RlID09PSB1bmRlZmluZWQgPyBHbHRmUHJpbWl0aXZlTW9kZS5fX0RFRkFVTFQgOiBnbFRGUHJpbWl0aXZlLm1vZGUpO1xuXG4gICAgICAgIGxldCBpbmRpY2VzOiBQUEdlb21ldHJ5VHlwZWRBcnJheSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGdsVEZQcmltaXRpdmUuaW5kaWNlcyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBsZXQgZGF0YTogUFBHZW9tZXRyeVR5cGVkQXJyYXk7XG4gICAgICAgICAgICBpZiAoZGVjb2RlZERyYWNvR2VvbWV0cnkgJiYgZGVjb2RlZERyYWNvR2VvbWV0cnkuaW5kaWNlcykge1xuICAgICAgICAgICAgICAgIGRhdGEgPSBkZWNvZGVkRHJhY29HZW9tZXRyeS5pbmRpY2VzO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmRpY2VzQWNjZXNzb3IgPSB0aGlzLl9nbHRmLmFjY2Vzc29ycyFbZ2xURlByaW1pdGl2ZS5pbmRpY2VzXTtcbiAgICAgICAgICAgICAgICBkYXRhID0gdGhpcy5fcmVhZEFjY2Vzc29ySW50b0FycmF5KGluZGljZXNBY2Nlc3Nvcik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpbmRpY2VzID0gZGF0YTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghKEdsdGZTZW1hbnRpY05hbWUuUE9TSVRJT04gaW4gZ2xURlByaW1pdGl2ZS5hdHRyaWJ1dGVzKSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdUaGUgcHJpbWl0aXZlIGRvZXNuXFwndCBjb250YWlucyBwb3NpdGlvbnMuJyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBUT0RPOiBtaXNtYXRjaCBpbiBnbFRGLXNhbXBsZS1tb2R1bGU6TW9uc3Rlci1EcmFjbz9cbiAgICAgICAgY29uc3QgblZlcnRpY2VzID0gZGVjb2RlZERyYWNvR2VvbWV0cnlcbiAgICAgICAgICAgID8gZGVjb2RlZERyYWNvR2VvbWV0cnkudmVydGljZXNbR2x0ZlNlbWFudGljTmFtZS5QT1NJVElPTl0ubGVuZ3RoIC8gM1xuICAgICAgICAgICAgOiB0aGlzLl9nbHRmLmFjY2Vzc29ycyFbZ2xURlByaW1pdGl2ZS5hdHRyaWJ1dGVzW0dsdGZTZW1hbnRpY05hbWUuUE9TSVRJT05dXS5jb3VudDtcblxuICAgICAgICBjb25zdCBwcEdlb21ldHJ5OiBQUEdlb21ldHJ5ID0gbmV3IFBQR2VvbWV0cnkoblZlcnRpY2VzLCBwcmltaXRpdmVNb2RlLCBpbmRpY2VzKTtcblxuICAgICAgICBmb3IgKGNvbnN0IGF0dHJpYnV0ZU5hbWUgb2YgT2JqZWN0LmdldE93blByb3BlcnR5TmFtZXMoZ2xURlByaW1pdGl2ZS5hdHRyaWJ1dGVzKSkge1xuICAgICAgICAgICAgY29uc3QgYXR0cmlidXRlQWNjZXNzb3IgPSB0aGlzLl9nbHRmLmFjY2Vzc29ycyFbZ2xURlByaW1pdGl2ZS5hdHRyaWJ1dGVzW2F0dHJpYnV0ZU5hbWVdXTtcbiAgICAgICAgICAgIGxldCBkYXRhOiBQUEdlb21ldHJ5VHlwZWRBcnJheTtcbiAgICAgICAgICAgIGlmIChkZWNvZGVkRHJhY29HZW9tZXRyeSAmJiBhdHRyaWJ1dGVOYW1lIGluIGRlY29kZWREcmFjb0dlb21ldHJ5LnZlcnRpY2VzKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgZHJhY29EZWNvZGVkQXR0cmlidXRlID0gZGVjb2RlZERyYWNvR2VvbWV0cnkudmVydGljZXNbYXR0cmlidXRlTmFtZV07XG4gICAgICAgICAgICAgICAgZGF0YSA9IGRyYWNvRGVjb2RlZEF0dHJpYnV0ZTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc3QgcGxhaW5BdHRyaWJ1dGUgPSB0aGlzLl9yZWFkQWNjZXNzb3JJbnRvQXJyYXkoYXR0cmlidXRlQWNjZXNzb3IpO1xuICAgICAgICAgICAgICAgIGRhdGEgPSBwbGFpbkF0dHJpYnV0ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHNlbWFudGljID0gZ2xURkF0dHJpYnV0ZU5hbWVUb1BQKGF0dHJpYnV0ZU5hbWUpO1xuICAgICAgICAgICAgY29uc3QgY29tcG9uZW50cyA9IHRoaXMuX2dldENvbXBvbmVudHNQZXJBdHRyaWJ1dGUoYXR0cmlidXRlQWNjZXNzb3IudHlwZSk7XG4gICAgICAgICAgICBwcEdlb21ldHJ5LnNldEF0dHJpYnV0ZShzZW1hbnRpYywgZGF0YSwgY29tcG9uZW50cyk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZ2xURlByaW1pdGl2ZS50YXJnZXRzKSB7XG4gICAgICAgICAgICBjb25zdCBhdHRyaWJ1dGVzID0gT2JqZWN0LmdldE93blByb3BlcnR5TmFtZXMoZ2xURlByaW1pdGl2ZS50YXJnZXRzWzBdKTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgYXR0cmlidXRlIG9mIGF0dHJpYnV0ZXMpIHtcbiAgICAgICAgICAgICAgICAvLyBDaGVjayBpZiB0aGUgbW9ycGgtYXR0cmlidXRlcyBhcmUgdmFsaWQuXG4gICAgICAgICAgICAgICAgY29uc3Qgc2VtYW50aWMgPSBnbFRGQXR0cmlidXRlTmFtZVRvUFAoYXR0cmlidXRlKTtcbiAgICAgICAgICAgICAgICBpZiAoXG4gICAgICAgICAgICAgICAgICAgICFQUEdlb21ldHJ5LmlzU3RkU2VtYW50aWMoc2VtYW50aWMpIHx8XG4gICAgICAgICAgICAgICAgICAgICFbUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MucG9zaXRpb24sIFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLm5vcm1hbCwgUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MudGFuZ2VudF0uaW5jbHVkZXMoc2VtYW50aWMpXG4gICAgICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgT25seSBwb3NpdGlvbiwgbm9ybWFsLCB0YW5nZW50IGF0dHJpYnV0ZSBhcmUgbW9ycGgtYWJsZSwgYnV0IHByb3ZpZGUgJHthdHRyaWJ1dGV9YCk7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgYXNzZXJ0R2xURkNvbmZvcm1hbmNlKHBwR2VvbWV0cnkuaGFzQXR0cmlidXRlKHNlbWFudGljKSwgYFByaW1pdGl2ZSBkbyBub3QgaGF2ZSBhdHRyaWJ1dGUgJHthdHRyaWJ1dGV9IGZvciBtb3JwaC5gKTtcbiAgICAgICAgICAgICAgICBjb25zdCBwcEF0dHJpYnV0ZSA9IHBwR2VvbWV0cnkuZ2V0QXR0cmlidXRlKHNlbWFudGljKTtcblxuICAgICAgICAgICAgICAgIHBwQXR0cmlidXRlLm1vcnBocyA9IG5ldyBBcnJheShnbFRGUHJpbWl0aXZlLnRhcmdldHMubGVuZ3RoKTtcbiAgICAgICAgICAgICAgICBmb3IgKGxldCBpVGFyZ2V0ID0gMDsgaVRhcmdldCA8IGdsVEZQcmltaXRpdmUudGFyZ2V0cy5sZW5ndGg7ICsraVRhcmdldCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBtb3JwaFRhcmdldCA9IGdsVEZQcmltaXRpdmUudGFyZ2V0c1tpVGFyZ2V0XTtcbiAgICAgICAgICAgICAgICAgICAgLy8gQWxsIHRhcmdldHMgc2hhbGwgaGF2ZSBzYW1lIG1vcnBoLWF0dHJpYnV0ZXMuXG4gICAgICAgICAgICAgICAgICAgIGFzc2VydEdsVEZDb25mb3JtYW5jZShhdHRyaWJ1dGUgaW4gbW9ycGhUYXJnZXQsICdNb3JwaCBhdHRyaWJ1dGVzIGluIGFsbCB0YXJnZXQgbXVzdCBiZSBzYW1lLicpO1xuICAgICAgICAgICAgICAgICAgICAvLyBFeHRyYWN0cyB0aGUgZGlzcGxhY2VtZW50cy5cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgYXR0cmlidXRlQWNjZXNzb3IgPSB0aGlzLl9nbHRmLmFjY2Vzc29ycyFbbW9ycGhUYXJnZXRbYXR0cmlidXRlXV07XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IG1vcnBoRGlzcGxhY2VtZW50ID0gdGhpcy5fcmVhZEFjY2Vzc29ySW50b0FycmF5KGF0dHJpYnV0ZUFjY2Vzc29yKTtcbiAgICAgICAgICAgICAgICAgICAgcHBBdHRyaWJ1dGUubW9ycGhzW2lUYXJnZXRdID0gbW9ycGhEaXNwbGFjZW1lbnQ7XG4gICAgICAgICAgICAgICAgICAgIC8vIGNvbnN0IG1haW5EYXRhID0gcHBHZW9tZXRyeS5nZXRBdHRyaWJ1dGUoc2VtYW50aWMpLmRhdGE7XG4gICAgICAgICAgICAgICAgICAgIC8vIGFzc2VydEdsVEZDb25mb3JtYW5jZShwcEdlb21ldHJ5Lmxlbmd0aCA9PT0gZGF0YS5sZW5ndGgsXG4gICAgICAgICAgICAgICAgICAgIC8vICAgICBgQ291bnQgb2YgbW9ycGggYXR0cmlidXRlICR7dGFyZ2V0QXR0cmlidXRlfSBtaXNtYXRjaCB3aGljaCBpbiBwcmltaXRpdmUuYCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBJZiBhbGwgdGFyZ2V0cyBhcmUgemVybywgd2hpY2ggbWVhbnMgbm8gYW55IGRpc3BsYWNlbWVudCwgd2UgZXhjbHVkZSBpdCBmcm9tIG1vcnBoaW5nLlxuICAgICAgICAgICAgLy8gU2hvdWxkIHdlP1xuICAgICAgICAgICAgLy8gRWRpdDogaW4gY29jb3MvM2QtdGFza3MjMTE1ODUgd2UgY2FuIHNlZSB0aGF0XG4gICAgICAgICAgICAvLyBpbiBtZXNoIDAgdGhlcmUgYXJlIDExIHByaW1pdGl2ZXMsIDggb2YgdGhlbSBoYXZlIGVtcHR5IG1vcnBoIGRhdGEuXG4gICAgICAgICAgICAvLyBTbyBJIGRlY2lkZSB0byBzaWxlbmNlIHRoZSB3YXJuaW5nIGFuZCBsZWF2ZSBpdCBhcyBgdmVyYm9zZWAuXG4gICAgICAgICAgICBsZXQgbm9uRW1wdHlNb3JwaCA9IGZhbHNlO1xuICAgICAgICAgICAgcHBHZW9tZXRyeS5mb3JFYWNoQXR0cmlidXRlKChhdHRyaWJ1dGUpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoXG4gICAgICAgICAgICAgICAgICAgICFub25FbXB0eU1vcnBoICYmXG4gICAgICAgICAgICAgICAgICAgIGF0dHJpYnV0ZS5tb3JwaHMgJiZcbiAgICAgICAgICAgICAgICAgICAgYXR0cmlidXRlLm1vcnBocy5zb21lKChkaXNwbGFjZW1lbnQpID0+IGRpc3BsYWNlbWVudC5zb21lKCh2OiBudW1iZXIpID0+IHYgIT09IDApKVxuICAgICAgICAgICAgICAgICkge1xuICAgICAgICAgICAgICAgICAgICBub25FbXB0eU1vcnBoID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmICghbm9uRW1wdHlNb3JwaCkge1xuICAgICAgICAgICAgICAgIHRoaXMuX2xvZ2dlcihHbHRmQ29udmVydGVyLkxvZ0xldmVsLkRlYnVnLCBHbHRmQ29udmVydGVyLkNvbnZlcnRlckVycm9yLkVtcHR5TW9ycGgsIHtcbiAgICAgICAgICAgICAgICAgICAgbWVzaDogbWVzaEluZGV4LFxuICAgICAgICAgICAgICAgICAgICBwcmltaXRpdmU6IHByaW1pdGl2ZUluZGV4LFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHBwR2VvbWV0cnk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfZGVjb2RlRHJhY29HZW9tZXRyeShnbFRGUHJpbWl0aXZlOiBNZXNoUHJpbWl0aXZlLCBleHRlbnNpb246IEtIUkRyYWNvTWVzaENvbXByZXNzaW9uKSB7XG4gICAgICAgIGNvbnN0IGJ1ZmZlclZpZXcgPSB0aGlzLl9nbHRmLmJ1ZmZlclZpZXdzIVtleHRlbnNpb24uYnVmZmVyVmlld107XG4gICAgICAgIGNvbnN0IGJ1ZmZlciA9IHRoaXMuX2J1ZmZlcnNbYnVmZmVyVmlldy5idWZmZXJdO1xuICAgICAgICBjb25zdCBidWZmZXJWaWV3T2Zmc2V0ID0gYnVmZmVyVmlldy5ieXRlT2Zmc2V0ID09PSB1bmRlZmluZWQgPyAwIDogYnVmZmVyVmlldy5ieXRlT2Zmc2V0O1xuICAgICAgICBjb25zdCBjb21wcmVzc2VkRGF0YSA9IGJ1ZmZlci5zbGljZShidWZmZXJWaWV3T2Zmc2V0LCBidWZmZXJWaWV3T2Zmc2V0ICsgYnVmZmVyVmlldy5ieXRlTGVuZ3RoKTtcbiAgICAgICAgY29uc3Qgb3B0aW9uczogRGVjb2RlRHJhY29HZW9tZXRyeU9wdGlvbnMgPSB7XG4gICAgICAgICAgICBidWZmZXI6IG5ldyBJbnQ4QXJyYXkoY29tcHJlc3NlZERhdGEpLFxuICAgICAgICAgICAgYXR0cmlidXRlczoge30sXG4gICAgICAgIH07XG4gICAgICAgIGlmIChnbFRGUHJpbWl0aXZlLmluZGljZXMgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgb3B0aW9ucy5pbmRpY2VzID0gdGhpcy5fZ2V0QXR0cmlidXRlQmFzZVR5cGVTdG9yYWdlKHRoaXMuX2dsdGYuYWNjZXNzb3JzIVtnbFRGUHJpbWl0aXZlLmluZGljZXNdLmNvbXBvbmVudFR5cGUpO1xuICAgICAgICB9XG4gICAgICAgIGZvciAoY29uc3QgYXR0cmlidXRlTmFtZSBvZiBPYmplY3Qua2V5cyhleHRlbnNpb24uYXR0cmlidXRlcykpIHtcbiAgICAgICAgICAgIGlmIChhdHRyaWJ1dGVOYW1lIGluIGdsVEZQcmltaXRpdmUuYXR0cmlidXRlcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGFjY2Vzc29yID0gdGhpcy5fZ2x0Zi5hY2Nlc3NvcnMhW2dsVEZQcmltaXRpdmUuYXR0cmlidXRlc1thdHRyaWJ1dGVOYW1lXV07XG4gICAgICAgICAgICAgICAgb3B0aW9ucy5hdHRyaWJ1dGVzW2F0dHJpYnV0ZU5hbWVdID0ge1xuICAgICAgICAgICAgICAgICAgICB1bmlxdWVJZDogZXh0ZW5zaW9uLmF0dHJpYnV0ZXNbYXR0cmlidXRlTmFtZV0sXG4gICAgICAgICAgICAgICAgICAgIHN0b3JhZ2VDb25zdHJ1Y3RvcjogdGhpcy5fZ2V0QXR0cmlidXRlQmFzZVR5cGVTdG9yYWdlKGFjY2Vzc29yLmNvbXBvbmVudFR5cGUpLFxuICAgICAgICAgICAgICAgICAgICBjb21wb25lbnRzOiB0aGlzLl9nZXRDb21wb25lbnRzUGVyQXR0cmlidXRlKGFjY2Vzc29yLnR5cGUpLFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGRlY29kZURyYWNvR2VvbWV0cnkob3B0aW9ucyk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfcmVhZEJvdW5kcyhnbFRGUHJpbWl0aXZlOiBNZXNoUHJpbWl0aXZlLCBtaW5Qb3NpdGlvbjogVmVjMywgbWF4UG9zaXRpb246IFZlYzMpIHtcbiAgICAgICAgLy8gaHR0cHM6Ly9naXRodWIuY29tL0tocm9ub3NHcm91cC9nbFRGL3RyZWUvbWFzdGVyL3NwZWNpZmljYXRpb24vMi4wI2FjY2Vzc29ycy1ib3VuZHNcbiAgICAgICAgLy8gPiBKYXZhU2NyaXB0IGNsaWVudCBpbXBsZW1lbnRhdGlvbnMgc2hvdWxkIGNvbnZlcnQgSlNPTi1wYXJzZWQgZmxvYXRpbmctcG9pbnQgZG91YmxlcyB0byBzaW5nbGUgcHJlY2lzaW9uLFxuICAgICAgICAvLyA+IHdoZW4gY29tcG9uZW50VHlwZSBpcyA1MTI2IChGTE9BVCkuXG4gICAgICAgIGNvbnN0IGlQb3NpdGlvbkFjY2Vzc29yID0gZ2xURlByaW1pdGl2ZS5hdHRyaWJ1dGVzW0dsdGZTZW1hbnRpY05hbWUuUE9TSVRJT05dO1xuICAgICAgICBpZiAoaVBvc2l0aW9uQWNjZXNzb3IgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgY29uc3QgcG9zaXRpb25BY2Nlc3NvciA9IHRoaXMuX2dsdGYuYWNjZXNzb3JzIVtpUG9zaXRpb25BY2Nlc3Nvcl07XG4gICAgICAgICAgICBpZiAocG9zaXRpb25BY2Nlc3Nvci5taW4pIHtcbiAgICAgICAgICAgICAgICBpZiAocG9zaXRpb25BY2Nlc3Nvci5jb21wb25lbnRUeXBlID09PSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLkZMT0FUKSB7XG4gICAgICAgICAgICAgICAgICAgIG1pblBvc2l0aW9uLnggPSBNYXRoLmZyb3VuZChwb3NpdGlvbkFjY2Vzc29yLm1pblswXSk7XG4gICAgICAgICAgICAgICAgICAgIG1pblBvc2l0aW9uLnkgPSBNYXRoLmZyb3VuZChwb3NpdGlvbkFjY2Vzc29yLm1pblsxXSk7XG4gICAgICAgICAgICAgICAgICAgIG1pblBvc2l0aW9uLnogPSBNYXRoLmZyb3VuZChwb3NpdGlvbkFjY2Vzc29yLm1pblsyXSk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgbWluUG9zaXRpb24ueCA9IHBvc2l0aW9uQWNjZXNzb3IubWluWzBdO1xuICAgICAgICAgICAgICAgICAgICBtaW5Qb3NpdGlvbi55ID0gcG9zaXRpb25BY2Nlc3Nvci5taW5bMV07XG4gICAgICAgICAgICAgICAgICAgIG1pblBvc2l0aW9uLnogPSBwb3NpdGlvbkFjY2Vzc29yLm1pblsyXTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAocG9zaXRpb25BY2Nlc3Nvci5tYXgpIHtcbiAgICAgICAgICAgICAgICBpZiAocG9zaXRpb25BY2Nlc3Nvci5jb21wb25lbnRUeXBlID09PSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLkZMT0FUKSB7XG4gICAgICAgICAgICAgICAgICAgIG1heFBvc2l0aW9uLnggPSBNYXRoLmZyb3VuZChwb3NpdGlvbkFjY2Vzc29yLm1heFswXSk7XG4gICAgICAgICAgICAgICAgICAgIG1heFBvc2l0aW9uLnkgPSBNYXRoLmZyb3VuZChwb3NpdGlvbkFjY2Vzc29yLm1heFsxXSk7XG4gICAgICAgICAgICAgICAgICAgIG1heFBvc2l0aW9uLnogPSBNYXRoLmZyb3VuZChwb3NpdGlvbkFjY2Vzc29yLm1heFsyXSk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgbWF4UG9zaXRpb24ueCA9IHBvc2l0aW9uQWNjZXNzb3IubWF4WzBdO1xuICAgICAgICAgICAgICAgICAgICBtYXhQb3NpdGlvbi55ID0gcG9zaXRpb25BY2Nlc3Nvci5tYXhbMV07XG4gICAgICAgICAgICAgICAgICAgIG1heFBvc2l0aW9uLnogPSBwb3NpdGlvbkFjY2Vzc29yLm1heFsyXTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIF9hcHBseVNldHRpbmdzKFxuICAgICAgICBwcEdlb21ldHJ5OiBQUEdlb21ldHJ5LFxuICAgICAgICBub3JtYWxJbXBvcnRTZXR0aW5nOiBOb3JtYWxJbXBvcnRTZXR0aW5nLFxuICAgICAgICB0YW5nZW50SW1wb3J0U2V0dGluZzogVGFuZ2VudEltcG9ydFNldHRpbmcsXG4gICAgICAgIG1vcnBoTm9ybWFsc0ltcG9ydFNldHRpbmc6IE5vcm1hbEltcG9ydFNldHRpbmcuZXhjbHVkZSB8IE5vcm1hbEltcG9ydFNldHRpbmcub3B0aW9uYWwsXG4gICAgICAgIHByaW1pdGl2ZUluZGV4OiBudW1iZXIsXG4gICAgICAgIG1lc2hJbmRleDogbnVtYmVyLFxuICAgICkge1xuICAgICAgICBpZiAoXG4gICAgICAgICAgICBub3JtYWxJbXBvcnRTZXR0aW5nID09PSBOb3JtYWxJbXBvcnRTZXR0aW5nLnJlY2FsY3VsYXRlIHx8XG4gICAgICAgICAgICAobm9ybWFsSW1wb3J0U2V0dGluZyA9PT0gTm9ybWFsSW1wb3J0U2V0dGluZy5yZXF1aXJlICYmICFwcEdlb21ldHJ5Lmhhc0F0dHJpYnV0ZShQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy5ub3JtYWwpKVxuICAgICAgICApIHtcbiAgICAgICAgICAgIGNvbnN0IG5vcm1hbHMgPSBwcEdlb21ldHJ5LmNhbGN1bGF0ZU5vcm1hbHMoKTtcbiAgICAgICAgICAgIHBwR2VvbWV0cnkuc2V0QXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLm5vcm1hbCwgbm9ybWFscywgMyk7XG4gICAgICAgIH0gZWxzZSBpZiAobm9ybWFsSW1wb3J0U2V0dGluZyA9PT0gTm9ybWFsSW1wb3J0U2V0dGluZy5leGNsdWRlICYmIHBwR2VvbWV0cnkuaGFzQXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLm5vcm1hbCkpIHtcbiAgICAgICAgICAgIHBwR2VvbWV0cnkuZGVsZXRlQXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLm5vcm1hbCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoXG4gICAgICAgICAgICB0YW5nZW50SW1wb3J0U2V0dGluZyA9PT0gVGFuZ2VudEltcG9ydFNldHRpbmcucmVjYWxjdWxhdGUgfHxcbiAgICAgICAgICAgICh0YW5nZW50SW1wb3J0U2V0dGluZyA9PT0gVGFuZ2VudEltcG9ydFNldHRpbmcucmVxdWlyZSAmJiAhcHBHZW9tZXRyeS5oYXNBdHRyaWJ1dGUoUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MudGFuZ2VudCkpXG4gICAgICAgICkge1xuICAgICAgICAgICAgaWYgKCFwcEdlb21ldHJ5Lmhhc0F0dHJpYnV0ZShQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy5ub3JtYWwpKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5fbG9nZ2VyKEdsdGZDb252ZXJ0ZXIuTG9nTGV2ZWwuV2FybmluZywgR2x0ZkNvbnZlcnRlci5Db252ZXJ0ZXJFcnJvci5GYWlsZWRUb0NhbGN1bGF0ZVRhbmdlbnRzLCB7XG4gICAgICAgICAgICAgICAgICAgIHJlYXNvbjogJ25vcm1hbCcsXG4gICAgICAgICAgICAgICAgICAgIHByaW1pdGl2ZTogcHJpbWl0aXZlSW5kZXgsXG4gICAgICAgICAgICAgICAgICAgIG1lc2g6IG1lc2hJbmRleCxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIXBwR2VvbWV0cnkuaGFzQXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLnRleGNvb3JkKSkge1xuICAgICAgICAgICAgICAgIHRoaXMuX2xvZ2dlcihHbHRmQ29udmVydGVyLkxvZ0xldmVsLkRlYnVnLCBHbHRmQ29udmVydGVyLkNvbnZlcnRlckVycm9yLkZhaWxlZFRvQ2FsY3VsYXRlVGFuZ2VudHMsIHtcbiAgICAgICAgICAgICAgICAgICAgcmVhc29uOiAndXYnLFxuICAgICAgICAgICAgICAgICAgICBwcmltaXRpdmU6IHByaW1pdGl2ZUluZGV4LFxuICAgICAgICAgICAgICAgICAgICBtZXNoOiBtZXNoSW5kZXgsXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnN0IHRhbmdlbnRzID0gcHBHZW9tZXRyeS5jYWxjdWxhdGVUYW5nZW50cygpO1xuICAgICAgICAgICAgICAgIHBwR2VvbWV0cnkuc2V0QXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLnRhbmdlbnQsIHRhbmdlbnRzLCA0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICh0YW5nZW50SW1wb3J0U2V0dGluZyA9PT0gVGFuZ2VudEltcG9ydFNldHRpbmcuZXhjbHVkZSAmJiBwcEdlb21ldHJ5Lmhhc0F0dHJpYnV0ZShQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy50YW5nZW50KSkge1xuICAgICAgICAgICAgcHBHZW9tZXRyeS5kZWxldGVBdHRyaWJ1dGUoUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MudGFuZ2VudCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAobW9ycGhOb3JtYWxzSW1wb3J0U2V0dGluZyA9PT0gTm9ybWFsSW1wb3J0U2V0dGluZy5leGNsdWRlICYmIHBwR2VvbWV0cnkuaGFzQXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLm5vcm1hbCkpIHtcbiAgICAgICAgICAgIGNvbnN0IG5vcm1hbEF0dHJpYnV0ZSA9IHBwR2VvbWV0cnkuZ2V0QXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLm5vcm1hbCk7XG4gICAgICAgICAgICBub3JtYWxBdHRyaWJ1dGUubW9ycGhzID0gbnVsbDtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHByaXZhdGUgX3JlYWRCdWZmZXJWaWV3KGJ1ZmZlclZpZXc6IEJ1ZmZlclZpZXcpIHtcbiAgICAgICAgY29uc3QgYnVmZmVyID0gdGhpcy5fYnVmZmVyc1tidWZmZXJWaWV3LmJ1ZmZlcl07XG4gICAgICAgIHJldHVybiBCdWZmZXIuZnJvbShidWZmZXIuYnVmZmVyLCBidWZmZXIuYnl0ZU9mZnNldCArIChidWZmZXJWaWV3LmJ5dGVPZmZzZXQgfHwgMCksIGJ1ZmZlclZpZXcuYnl0ZUxlbmd0aCk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfcmVhZEFjY2Vzc29ySW50b0FycmF5KGdsdGZBY2Nlc3NvcjogQWNjZXNzb3IpIHtcbiAgICAgICAgY29uc3Qgc3RvcmFnZUNvbnN0cnVjdG9yID0gdGhpcy5fZ2V0QXR0cmlidXRlQmFzZVR5cGVTdG9yYWdlKGdsdGZBY2Nlc3Nvci5jb21wb25lbnRUeXBlKTtcbiAgICAgICAgY29uc3QgcmVzdWx0ID0gbmV3IHN0b3JhZ2VDb25zdHJ1Y3RvcihnbHRmQWNjZXNzb3IuY291bnQgKiB0aGlzLl9nZXRDb21wb25lbnRzUGVyQXR0cmlidXRlKGdsdGZBY2Nlc3Nvci50eXBlKSk7XG4gICAgICAgIHRoaXMuX3JlYWRBY2Nlc3NvcihnbHRmQWNjZXNzb3IsIGNyZWF0ZURhdGFWaWV3RnJvbVR5cGVkQXJyYXkocmVzdWx0KSk7XG4gICAgICAgIGlmIChnbHRmQWNjZXNzb3Iuc3BhcnNlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIHRoaXMuX2FwcGx5RGV2aWF0aW9uKGdsdGZBY2Nlc3NvciBhcyBGaWVsZHNSZXF1aXJlZDxBY2Nlc3NvciwgJ3NwYXJzZSc+LCByZXN1bHQpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfcmVhZEFjY2Vzc29ySW50b0FycmF5QW5kTm9ybWFsaXplQXNGbG9hdChnbHRmQWNjZXNzb3I6IEFjY2Vzc29yKSB7XG4gICAgICAgIGxldCBvdXRwdXRzID0gdGhpcy5fcmVhZEFjY2Vzc29ySW50b0FycmF5KGdsdGZBY2Nlc3Nvcik7XG4gICAgICAgIGlmICghKG91dHB1dHMgaW5zdGFuY2VvZiBGbG9hdDMyQXJyYXkpKSB7XG4gICAgICAgICAgICBjb25zdCBub3JtYWxpemVkT3V0cHV0ID0gbmV3IEZsb2F0MzJBcnJheShvdXRwdXRzLmxlbmd0aCk7XG4gICAgICAgICAgICBjb25zdCBub3JtYWxpemUgPSAoKCkgPT4ge1xuICAgICAgICAgICAgICAgIGlmIChvdXRwdXRzIGluc3RhbmNlb2YgSW50OEFycmF5KSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiAodmFsdWU6IG51bWJlcikgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIE1hdGgubWF4KHZhbHVlIC8gMTI3LjAsIC0xLjApO1xuICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAob3V0cHV0cyBpbnN0YW5jZW9mIFVpbnQ4QXJyYXkpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuICh2YWx1ZTogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdmFsdWUgLyAyNTUuMDtcbiAgICAgICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICB9IGVsc2UgaWYgKG91dHB1dHMgaW5zdGFuY2VvZiBJbnQxNkFycmF5KSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiAodmFsdWU6IG51bWJlcikgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIE1hdGgubWF4KHZhbHVlIC8gMzI3NjcuMCwgLTEuMCk7XG4gICAgICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgfSBlbHNlIGlmIChvdXRwdXRzIGluc3RhbmNlb2YgVWludDE2QXJyYXkpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuICh2YWx1ZTogbnVtYmVyKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdmFsdWUgLyA2NTUzNS4wO1xuICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiAodmFsdWU6IG51bWJlcikgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHZhbHVlO1xuICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG91dHB1dHMubGVuZ3RoOyArK2kpIHtcbiAgICAgICAgICAgICAgICBub3JtYWxpemVkT3V0cHV0W2ldID0gbm9ybWFsaXplKG91dHB1dHNbaV0pOyAvLyBEbyBub3JtYWxpemUuXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBvdXRwdXRzID0gbm9ybWFsaXplZE91dHB1dDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gb3V0cHV0cztcbiAgICB9XG5cbiAgICBwcml2YXRlIF9nZXRTY2VuZU5vZGUoaUdsdGZTY2VuZTogbnVtYmVyLCBnbHRmQXNzZXRGaW5kZXI6IElHbHRmQXNzZXRGaW5kZXIsIHdpdGhUcmFuc2Zvcm0gPSB0cnVlKSB7XG4gICAgICAgIGNvbnN0IHNjZW5lTmFtZSA9IHRoaXMuX2dldEdsdGZYWE5hbWUoR2x0ZkFzc2V0S2luZC5TY2VuZSwgaUdsdGZTY2VuZSk7XG4gICAgICAgIGNvbnN0IGdsdGZTY2VuZSA9IHRoaXMuX2dsdGYuc2NlbmVzIVtpR2x0ZlNjZW5lXTtcblxuICAgICAgICBsZXQgc2NlbmVOb2RlOiBjYy5Ob2RlO1xuICAgICAgICBpZiAoIWdsdGZTY2VuZS5ub2RlcyB8fCBnbHRmU2NlbmUubm9kZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICBzY2VuZU5vZGUgPSBuZXcgY2MuTm9kZShzY2VuZU5hbWUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgZ2xURlNjZW5lUm9vdE5vZGVzID0gZ2x0ZlNjZW5lLm5vZGVzO1xuICAgICAgICAgICAgY29uc3QgbWFwcGluZzogKGNjLk5vZGUgfCBudWxsKVtdID0gbmV3IEFycmF5KHRoaXMuX2dsdGYubm9kZXMhLmxlbmd0aCkuZmlsbChudWxsKTtcbiAgICAgICAgICAgIGlmIChnbHRmU2NlbmUubm9kZXMubGVuZ3RoID09PSAxICYmIHRoaXMuX3Byb21vdGVkUm9vdE5vZGVzLmluY2x1ZGVzKGdsdGZTY2VuZS5ub2Rlc1swXSkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBwcm9tb3RlZFJvb3ROb2RlID0gZ2x0ZlNjZW5lLm5vZGVzWzBdO1xuICAgICAgICAgICAgICAgIHNjZW5lTm9kZSA9IHRoaXMuX2NyZWF0ZUVtcHR5Tm9kZVJlY3Vyc2l2ZShwcm9tb3RlZFJvb3ROb2RlLCBtYXBwaW5nLCB3aXRoVHJhbnNmb3JtKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc2NlbmVOb2RlID0gbmV3IGNjLk5vZGUoc2NlbmVOYW1lKTtcbiAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IG5vZGUgb2YgZ2x0ZlNjZW5lLm5vZGVzKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHJvb3QgPSB0aGlzLl9jcmVhdGVFbXB0eU5vZGVSZWN1cnNpdmUobm9kZSwgbWFwcGluZywgd2l0aFRyYW5zZm9ybSk7XG4gICAgICAgICAgICAgICAgICAgIHJvb3QucGFyZW50ID0gc2NlbmVOb2RlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIG1hcHBpbmcuZm9yRWFjaCgobm9kZSwgaUdsdGZOb2RlKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5fc2V0dXBOb2RlKGlHbHRmTm9kZSwgbWFwcGluZywgZ2x0ZkFzc2V0RmluZGVyLCBzY2VuZU5vZGUsIGdsVEZTY2VuZVJvb3ROb2Rlcyk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzY2VuZU5vZGU7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY3JlYXRlRW1wdHlOb2RlUmVjdXJzaXZlKGlHbHRmTm9kZTogbnVtYmVyLCBtYXBwaW5nOiAoY2MuTm9kZSB8IG51bGwpW10sIHdpdGhUcmFuc2Zvcm0gPSB0cnVlKTogY2MuTm9kZSB7XG4gICAgICAgIGNvbnN0IGdsdGZOb2RlID0gdGhpcy5fZ2x0Zi5ub2RlcyFbaUdsdGZOb2RlXTtcbiAgICAgICAgY29uc3QgcmVzdWx0ID0gdGhpcy5fY3JlYXRlRW1wdHlOb2RlKGlHbHRmTm9kZSwgd2l0aFRyYW5zZm9ybSk7XG4gICAgICAgIGlmIChnbHRmTm9kZS5jaGlsZHJlbiAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIGdsdGZOb2RlLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGRSZXN1bHQgPSB0aGlzLl9jcmVhdGVFbXB0eU5vZGVSZWN1cnNpdmUoY2hpbGQsIG1hcHBpbmcsIHdpdGhUcmFuc2Zvcm0pO1xuICAgICAgICAgICAgICAgIGNoaWxkUmVzdWx0LnBhcmVudCA9IHJlc3VsdDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBtYXBwaW5nW2lHbHRmTm9kZV0gPSByZXN1bHQ7XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfc2V0dXBOb2RlKFxuICAgICAgICBpR2x0Zk5vZGU6IG51bWJlcixcbiAgICAgICAgbWFwcGluZzogKGNjLk5vZGUgfCBudWxsKVtdLFxuICAgICAgICBnbHRmQXNzZXRGaW5kZXI6IElHbHRmQXNzZXRGaW5kZXIsXG4gICAgICAgIHNjZW5lTm9kZTogY2MuTm9kZSxcbiAgICAgICAgZ2xURlNjZW5lUm9vdE5vZGVzOiBudW1iZXJbXSxcbiAgICApIHtcbiAgICAgICAgY29uc3Qgbm9kZSA9IG1hcHBpbmdbaUdsdGZOb2RlXTtcbiAgICAgICAgaWYgKG5vZGUgPT09IG51bGwpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBnbHRmTm9kZSA9IHRoaXMuX2dsdGYubm9kZXMhW2lHbHRmTm9kZV07XG4gICAgICAgIGlmIChnbHRmTm9kZS5tZXNoICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIGxldCBtb2RlbENvbXBvbmVudDogY2MuTWVzaFJlbmRlcmVyIHwgbnVsbCA9IG51bGw7XG4gICAgICAgICAgICBpZiAoZ2x0Zk5vZGUuc2tpbiA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgbW9kZWxDb21wb25lbnQgPSBub2RlLmFkZENvbXBvbmVudChjYy5NZXNoUmVuZGVyZXIpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zdCBza2lubmluZ01vZGVsQ29tcG9uZW50ID0gbm9kZS5hZGRDb21wb25lbnQoY2MuU2tpbm5lZE1lc2hSZW5kZXJlcikhO1xuICAgICAgICAgICAgICAgIGNvbnN0IHNrZWxldG9uID0gZ2x0ZkFzc2V0RmluZGVyLmZpbmQoJ3NrZWxldG9ucycsIGdsdGZOb2RlLnNraW4sIGNjLlNrZWxldG9uKTtcbiAgICAgICAgICAgICAgICBpZiAoc2tlbGV0b24pIHtcbiAgICAgICAgICAgICAgICAgICAgc2tpbm5pbmdNb2RlbENvbXBvbmVudC5za2VsZXRvbiA9IHNrZWxldG9uO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjb25zdCBza2luUm9vdCA9IG1hcHBpbmdbdGhpcy5fZ2V0U2tpblJvb3QoZ2x0Zk5vZGUuc2tpbildO1xuICAgICAgICAgICAgICAgIGlmIChza2luUm9vdCA9PT0gbnVsbCkge1xuICAgICAgICAgICAgICAgICAgICAvLyBUaGV5IGRvIG5vdCBoYXZlIGNvbW1vbiByb290LlxuICAgICAgICAgICAgICAgICAgICAvLyBUaGlzIG1heSBiZSBjYXVzZWQgYnkgcm9vdCBwYXJlbnQgbm9kZXMgb2YgdGhlbSBhcmUgZGlmZmVyZW50IGJ1dCB0aGV5IGFyZSBhbGwgdW5kZXIgc2FtZSBzY2VuZS5cbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZ2xURlNraW4gPSB0aGlzLmdsdGYuc2tpbnMhW2dsdGZOb2RlLnNraW5dO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBpc1VuZGVyU2FtZVNjZW5lID0gZ2xURlNraW4uam9pbnRzLmV2ZXJ5KChqb2ludDogYW55KSA9PiBnbFRGU2NlbmVSb290Tm9kZXMuaW5jbHVkZXModGhpcy5fZ2V0Um9vdFBhcmVudChqb2ludCkpKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGlzVW5kZXJTYW1lU2NlbmUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHNraW5uaW5nTW9kZWxDb21wb25lbnQuc2tpbm5pbmdSb290ID0gc2NlbmVOb2RlO1xuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5fbG9nZ2VyKEdsdGZDb252ZXJ0ZXIuTG9nTGV2ZWwuRXJyb3IsIEdsdGZDb252ZXJ0ZXIuQ29udmVydGVyRXJyb3IuUmVmZXJlbmNlU2tpbkluRGlmZmVyZW50U2NlbmUsIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBub2RlOiBpR2x0Zk5vZGUsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgc2tpbjogZ2x0Zk5vZGUuc2tpbixcbiAgICAgICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gYXNzaWduIGEgdGVtcG9yYXJ5IHJvb3RcbiAgICAgICAgICAgICAgICAgICAgc2tpbm5pbmdNb2RlbENvbXBvbmVudC5za2lubmluZ1Jvb3QgPSBza2luUm9vdDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgbW9kZWxDb21wb25lbnQgPSBza2lubmluZ01vZGVsQ29tcG9uZW50O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgbWVzaCA9IGdsdGZBc3NldEZpbmRlci5maW5kKCdtZXNoZXMnLCBnbHRmTm9kZS5tZXNoLCBjYy5NZXNoKTtcbiAgICAgICAgICAgIGlmIChtZXNoKSB7XG4gICAgICAgICAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgICAgICAgICBtb2RlbENvbXBvbmVudC5fbWVzaCA9IG1lc2g7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBnbHRmTWVzaCA9IHRoaXMuZ2x0Zi5tZXNoZXMhW2dsdGZOb2RlLm1lc2hdO1xuICAgICAgICAgICAgY29uc3QgcHJvY2Vzc2VkTWVzaCA9IHRoaXMuX3Byb2Nlc3NlZE1lc2hlc1tnbHRmTm9kZS5tZXNoXTtcbiAgICAgICAgICAgIGNvbnN0IG1hdGVyaWFscyA9IHByb2Nlc3NlZE1lc2gubWF0ZXJpYWxJbmRpY2VzLm1hcCgoaWR4KSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgZ2x0ZlByaW1pdGl2ZSA9IGdsdGZNZXNoLnByaW1pdGl2ZXNbaWR4XTtcbiAgICAgICAgICAgICAgICBpZiAoZ2x0ZlByaW1pdGl2ZS5tYXRlcmlhbCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IG1hdGVyaWFsID0gZ2x0ZkFzc2V0RmluZGVyLmZpbmQoJ21hdGVyaWFscycsIGdsdGZQcmltaXRpdmUubWF0ZXJpYWwsIGNjLk1hdGVyaWFsKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKG1hdGVyaWFsKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gbWF0ZXJpYWw7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgICAgICBtb2RlbENvbXBvbmVudC5fbWF0ZXJpYWxzID0gbWF0ZXJpYWxzO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY3JlYXRlRW1wdHlOb2RlKGlHbHRmTm9kZTogbnVtYmVyLCB3aXRoVHJhbnNmb3JtID0gdHJ1ZSkge1xuICAgICAgICBjb25zdCBnbHRmTm9kZSA9IHRoaXMuX2dsdGYubm9kZXMhW2lHbHRmTm9kZV07XG4gICAgICAgIGNvbnN0IG5vZGVOYW1lID0gdGhpcy5fZ2V0R2x0ZlhYTmFtZShHbHRmQXNzZXRLaW5kLk5vZGUsIGlHbHRmTm9kZSk7XG5cbiAgICAgICAgY29uc3Qgbm9kZSA9IG5ldyBjYy5Ob2RlKG5vZGVOYW1lKTtcbiAgICAgICAgaWYgKCF3aXRoVHJhbnNmb3JtKSB7XG4gICAgICAgICAgICByZXR1cm4gbm9kZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChnbHRmTm9kZS50cmFuc2xhdGlvbikge1xuICAgICAgICAgICAgbm9kZS5zZXRQb3NpdGlvbihnbHRmTm9kZS50cmFuc2xhdGlvblswXSwgZ2x0Zk5vZGUudHJhbnNsYXRpb25bMV0sIGdsdGZOb2RlLnRyYW5zbGF0aW9uWzJdKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZ2x0Zk5vZGUucm90YXRpb24pIHtcbiAgICAgICAgICAgIG5vZGUuc2V0Um90YXRpb24odGhpcy5fZ2V0Tm9kZVJvdGF0aW9uKGdsdGZOb2RlLnJvdGF0aW9uLCBuZXcgUXVhdCgpKSk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGdsdGZOb2RlLnNjYWxlKSB7XG4gICAgICAgICAgICBub2RlLnNldFNjYWxlKGdsdGZOb2RlLnNjYWxlWzBdLCBnbHRmTm9kZS5zY2FsZVsxXSwgZ2x0Zk5vZGUuc2NhbGVbMl0pO1xuICAgICAgICB9XG4gICAgICAgIGlmIChnbHRmTm9kZS5tYXRyaXgpIHtcbiAgICAgICAgICAgIGNvbnN0IG5zID0gZ2x0Zk5vZGUubWF0cml4O1xuICAgICAgICAgICAgY29uc3QgbSA9IHRoaXMuX3JlYWROb2RlTWF0cml4KG5zKTtcbiAgICAgICAgICAgIGNvbnN0IHQgPSBuZXcgVmVjMygpO1xuICAgICAgICAgICAgY29uc3QgciA9IG5ldyBRdWF0KCk7XG4gICAgICAgICAgICBjb25zdCBzID0gbmV3IFZlYzMoKTtcbiAgICAgICAgICAgIE1hdDQudG9SVFMobSwgciwgdCwgcyk7XG4gICAgICAgICAgICBub2RlLnNldFBvc2l0aW9uKHQpO1xuICAgICAgICAgICAgbm9kZS5zZXRSb3RhdGlvbihyKTtcbiAgICAgICAgICAgIG5vZGUuc2V0U2NhbGUocyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG5vZGU7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfcmVhZE5vZGVNYXRyaXgobnM6IG51bWJlcltdKSB7XG4gICAgICAgIHJldHVybiBuZXcgTWF0NChcbiAgICAgICAgICAgIG5zWzBdLFxuICAgICAgICAgICAgbnNbMV0sXG4gICAgICAgICAgICBuc1syXSxcbiAgICAgICAgICAgIG5zWzNdLFxuICAgICAgICAgICAgbnNbNF0sXG4gICAgICAgICAgICBuc1s1XSxcbiAgICAgICAgICAgIG5zWzZdLFxuICAgICAgICAgICAgbnNbN10sXG4gICAgICAgICAgICBuc1s4XSxcbiAgICAgICAgICAgIG5zWzldLFxuICAgICAgICAgICAgbnNbMTBdLFxuICAgICAgICAgICAgbnNbMTFdLFxuICAgICAgICAgICAgbnNbMTJdLFxuICAgICAgICAgICAgbnNbMTNdLFxuICAgICAgICAgICAgbnNbMTRdLFxuICAgICAgICAgICAgbnNbMTVdLFxuICAgICAgICApO1xuICAgIH1cblxuICAgIHByaXZhdGUgX2dldE5vZGVQYXRoKG5vZGU6IG51bWJlcikge1xuICAgICAgICByZXR1cm4gdGhpcy5fbm9kZVBhdGhUYWJsZVtub2RlXTtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9pc0FuY2VzdG9yT2YocGFyZW50OiBudW1iZXIsIGNoaWxkOiBudW1iZXIpIHtcbiAgICAgICAgaWYgKHBhcmVudCAhPT0gY2hpbGQpIHtcbiAgICAgICAgICAgIHdoaWxlIChjaGlsZCA+PSAwKSB7XG4gICAgICAgICAgICAgICAgaWYgKGNoaWxkID09PSBwYXJlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNoaWxkID0gdGhpcy5fZ2V0UGFyZW50KGNoaWxkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfbWFwVG9Tb2NrZXRQYXRoKHBhdGg6IHN0cmluZykge1xuICAgICAgICBmb3IgKGNvbnN0IHBhaXIgb2YgdGhpcy5fc29ja2V0TWFwcGluZ3MpIHtcbiAgICAgICAgICAgIGlmIChwYXRoICE9PSBwYWlyWzBdICYmICFwYXRoLnN0YXJ0c1dpdGgocGFpclswXSArICcvJykpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiBwYWlyWzFdICsgcGF0aC5zbGljZShwYWlyWzBdLmxlbmd0aCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHBhdGg7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY3JlYXRlTm9kZVBhdGhUYWJsZSgpIHtcbiAgICAgICAgaWYgKHRoaXMuX2dsdGYubm9kZXMgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcGFyZW50VGFibGUgPSBuZXcgQXJyYXk8bnVtYmVyPih0aGlzLl9nbHRmLm5vZGVzLmxlbmd0aCkuZmlsbCgtMSk7XG4gICAgICAgIHRoaXMuX2dsdGYubm9kZXMuZm9yRWFjaCgoZ2x0Zk5vZGU6IGFueSwgbm9kZUluZGV4OiBhbnkpID0+IHtcbiAgICAgICAgICAgIGlmIChnbHRmTm9kZS5jaGlsZHJlbikge1xuICAgICAgICAgICAgICAgIGdsdGZOb2RlLmNoaWxkcmVuLmZvckVhY2goKGlDaGlsZE5vZGU6IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBwYXJlbnRUYWJsZVtpQ2hpbGROb2RlXSA9IG5vZGVJbmRleDtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICBjb25zdCBuYW1lcyA9IGdsdGZOb2RlLmNoaWxkcmVuLm1hcCgoaUNoaWxkTm9kZTogYW55KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkTm9kZSA9IHRoaXMuX2dsdGYubm9kZXMhW2lDaGlsZE5vZGVdO1xuICAgICAgICAgICAgICAgICAgICBsZXQgbmFtZSA9IGNoaWxkTm9kZS5uYW1lO1xuICAgICAgICAgICAgICAgICAgICBpZiAodHlwZW9mIG5hbWUgIT09ICdzdHJpbmcnIHx8IG5hbWUubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBuYW1lID0gbnVsbDtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gbmFtZTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICBjb25zdCB1bmlxdWVOYW1lcyA9IG1ha2VVbmlxdWVOYW1lcyhuYW1lcywgdW5pcXVlQ2hpbGROb2RlTmFtZUdlbmVyYXRvcik7XG4gICAgICAgICAgICAgICAgdW5pcXVlTmFtZXMuZm9yRWFjaCgodW5pcXVlTmFtZSwgaVVuaXF1ZU5hbWUpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5fZ2x0Zi5ub2RlcyFbZ2x0Zk5vZGUuY2hpbGRyZW4hW2lVbmlxdWVOYW1lXV0ubmFtZSA9IHVuaXF1ZU5hbWU7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnN0IG5vZGVOYW1lcyA9IG5ldyBBcnJheTxzdHJpbmc+KHRoaXMuX2dsdGYubm9kZXMubGVuZ3RoKS5maWxsKCcnKTtcbiAgICAgICAgZm9yIChsZXQgaU5vZGUgPSAwOyBpTm9kZSA8IG5vZGVOYW1lcy5sZW5ndGg7ICsraU5vZGUpIHtcbiAgICAgICAgICAgIG5vZGVOYW1lc1tpTm9kZV0gPSB0aGlzLl9nZXRHbHRmWFhOYW1lKEdsdGZBc3NldEtpbmQuTm9kZSwgaU5vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcmVzdWx0ID0gbmV3IEFycmF5PHN0cmluZz4odGhpcy5fZ2x0Zi5ub2Rlcy5sZW5ndGgpLmZpbGwoJycpO1xuICAgICAgICB0aGlzLl9nbHRmLm5vZGVzLmZvckVhY2goKGdsdGZOb2RlOiBhbnksIG5vZGVJbmRleDogYW55KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBzZWdtZW50czogc3RyaW5nW10gPSBbXTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSBub2RlSW5kZXg7IGkgPj0gMDsgaSA9IHBhcmVudFRhYmxlW2ldKSB7XG4gICAgICAgICAgICAgICAgLy8gUHJvbW90ZWQgbm9kZSBpcyBub3QgcGFydCBvZiBub2RlIHBhdGhcbiAgICAgICAgICAgICAgICBpZiAoIXRoaXMuX3Byb21vdGVkUm9vdE5vZGVzLmluY2x1ZGVzKGkpKSB7XG4gICAgICAgICAgICAgICAgICAgIHNlZ21lbnRzLnVuc2hpZnQobm9kZU5hbWVzW2ldKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXN1bHRbbm9kZUluZGV4XSA9IHNlZ21lbnRzLmpvaW4oJy8nKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiBOb3RlLCBpZiBgYnVmZmVyVmlld2AgcHJvcGVydHkgaXMgbm90IGRlZmluZWQsIHRoaXMgbWV0aG9kIHdpbGwgZG8gbm90aGluZy5cbiAgICAgKiBTbyB5b3Ugc2hvdWxkIGVuc3VyZSB0aGF0IHRoZSBkYXRhIGFyZWEgb2YgYG91dHB1dEJ1ZmZlcmAgaXMgZmlsbGVkIHdpdGggYDBgcy5cbiAgICAgKiBAcGFyYW0gZ2x0ZkFjY2Vzc29yXG4gICAgICogQHBhcmFtIG91dHB1dEJ1ZmZlclxuICAgICAqIEBwYXJhbSBvdXRwdXRTdHJpZGVcbiAgICAgKi9cbiAgICBwcml2YXRlIF9yZWFkQWNjZXNzb3IoZ2x0ZkFjY2Vzc29yOiBBY2Nlc3Nvciwgb3V0cHV0QnVmZmVyOiBEYXRhVmlldywgb3V0cHV0U3RyaWRlID0gMCkge1xuICAgICAgICAvLyBXaGVuIG5vdCBkZWZpbmVkLCBhY2Nlc3NvciBtdXN0IGJlIGluaXRpYWxpemVkIHdpdGggemVyb3MuXG4gICAgICAgIGlmIChnbHRmQWNjZXNzb3IuYnVmZmVyVmlldyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBnbHRmQnVmZmVyVmlldyA9IHRoaXMuX2dsdGYuYnVmZmVyVmlld3MhW2dsdGZBY2Nlc3Nvci5idWZmZXJWaWV3XTtcblxuICAgICAgICBjb25zdCBjb21wb25lbnRzUGVyQXR0cmlidXRlID0gdGhpcy5fZ2V0Q29tcG9uZW50c1BlckF0dHJpYnV0ZShnbHRmQWNjZXNzb3IudHlwZSk7XG4gICAgICAgIGNvbnN0IGJ5dGVzUGVyRWxlbWVudCA9IHRoaXMuX2dldEJ5dGVzUGVyQ29tcG9uZW50KGdsdGZBY2Nlc3Nvci5jb21wb25lbnRUeXBlKTtcblxuICAgICAgICBpZiAob3V0cHV0U3RyaWRlID09PSAwKSB7XG4gICAgICAgICAgICBvdXRwdXRTdHJpZGUgPSBjb21wb25lbnRzUGVyQXR0cmlidXRlICogYnl0ZXNQZXJFbGVtZW50O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgaW5wdXRTdGFydE9mZnNldCA9XG4gICAgICAgICAgICAoZ2x0ZkFjY2Vzc29yLmJ5dGVPZmZzZXQgIT09IHVuZGVmaW5lZCA/IGdsdGZBY2Nlc3Nvci5ieXRlT2Zmc2V0IDogMCkgK1xuICAgICAgICAgICAgKGdsdGZCdWZmZXJWaWV3LmJ5dGVPZmZzZXQgIT09IHVuZGVmaW5lZCA/IGdsdGZCdWZmZXJWaWV3LmJ5dGVPZmZzZXQgOiAwKTtcblxuICAgICAgICBjb25zdCBpbnB1dEJ1ZmZlciA9IGNyZWF0ZURhdGFWaWV3RnJvbUJ1ZmZlcih0aGlzLl9idWZmZXJzW2dsdGZCdWZmZXJWaWV3LmJ1ZmZlcl0sIGlucHV0U3RhcnRPZmZzZXQpO1xuXG4gICAgICAgIGNvbnN0IGlucHV0U3RyaWRlID0gZ2x0ZkJ1ZmZlclZpZXcuYnl0ZVN0cmlkZSAhPT0gdW5kZWZpbmVkID8gZ2x0ZkJ1ZmZlclZpZXcuYnl0ZVN0cmlkZSA6IGNvbXBvbmVudHNQZXJBdHRyaWJ1dGUgKiBieXRlc1BlckVsZW1lbnQ7XG5cbiAgICAgICAgY29uc3QgY29tcG9uZW50UmVhZGVyID0gdGhpcy5fZ2V0Q29tcG9uZW50UmVhZGVyKGdsdGZBY2Nlc3Nvci5jb21wb25lbnRUeXBlKTtcbiAgICAgICAgY29uc3QgY29tcG9uZW50V3JpdGVyID0gdGhpcy5fZ2V0Q29tcG9uZW50V3JpdGVyKGdsdGZBY2Nlc3Nvci5jb21wb25lbnRUeXBlKTtcblxuICAgICAgICBmb3IgKGxldCBpQXR0cmlidXRlID0gMDsgaUF0dHJpYnV0ZSA8IGdsdGZBY2Nlc3Nvci5jb3VudDsgKytpQXR0cmlidXRlKSB7XG4gICAgICAgICAgICBjb25zdCBpID0gY3JlYXRlRGF0YVZpZXdGcm9tVHlwZWRBcnJheShpbnB1dEJ1ZmZlciwgaW5wdXRTdHJpZGUgKiBpQXR0cmlidXRlKTtcbiAgICAgICAgICAgIGNvbnN0IG8gPSBjcmVhdGVEYXRhVmlld0Zyb21UeXBlZEFycmF5KG91dHB1dEJ1ZmZlciwgb3V0cHV0U3RyaWRlICogaUF0dHJpYnV0ZSk7XG4gICAgICAgICAgICBmb3IgKGxldCBpQ29tcG9uZW50ID0gMDsgaUNvbXBvbmVudCA8IGNvbXBvbmVudHNQZXJBdHRyaWJ1dGU7ICsraUNvbXBvbmVudCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNvbXBvbmVudEJ5dGVzT2Zmc2V0ID0gYnl0ZXNQZXJFbGVtZW50ICogaUNvbXBvbmVudDtcbiAgICAgICAgICAgICAgICBjb25zdCB2YWx1ZSA9IGNvbXBvbmVudFJlYWRlcihpLCBjb21wb25lbnRCeXRlc09mZnNldCk7XG4gICAgICAgICAgICAgICAgY29tcG9uZW50V3JpdGVyKG8sIGNvbXBvbmVudEJ5dGVzT2Zmc2V0LCB2YWx1ZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIF9hcHBseURldmlhdGlvbihnbFRGQWNjZXNzb3I6IEZpZWxkc1JlcXVpcmVkPEFjY2Vzc29yLCAnc3BhcnNlJz4sIGJhc2VWYWx1ZXM6IEFjY2Vzc29yU3RvcmFnZSkge1xuICAgICAgICBjb25zdCB7IHNwYXJzZSB9ID0gZ2xURkFjY2Vzc29yO1xuXG4gICAgICAgIC8vIFNwYXJzZSBpbmRpY2VzXG4gICAgICAgIGNvbnN0IGluZGljZXNCdWZmZXJWaWV3ID0gdGhpcy5fZ2x0Zi5idWZmZXJWaWV3cyFbc3BhcnNlLmluZGljZXMuYnVmZmVyVmlld107XG4gICAgICAgIGNvbnN0IGluZGljZXNCdWZmZXIgPSB0aGlzLl9idWZmZXJzW2luZGljZXNCdWZmZXJWaWV3LmJ1ZmZlcl07XG4gICAgICAgIGNvbnN0IGluZGljZXNTYyA9IHRoaXMuX2dldEF0dHJpYnV0ZUJhc2VUeXBlU3RvcmFnZShzcGFyc2UuaW5kaWNlcy5jb21wb25lbnRUeXBlKTtcbiAgICAgICAgY29uc3Qgc3BhcnNlSW5kaWNlcyA9IG5ldyBpbmRpY2VzU2MoXG4gICAgICAgICAgICBpbmRpY2VzQnVmZmVyLmJ1ZmZlciBhcyB1bmtub3duIGFzIEFycmF5QnVmZmVyLFxuICAgICAgICAgICAgaW5kaWNlc0J1ZmZlci5ieXRlT2Zmc2V0ICsgKGluZGljZXNCdWZmZXJWaWV3LmJ5dGVPZmZzZXQgfHwgMCkgKyAoc3BhcnNlLmluZGljZXMuYnl0ZU9mZnNldCB8fCAwKSxcbiAgICAgICAgICAgIHNwYXJzZS5jb3VudCxcbiAgICAgICAgKTtcblxuICAgICAgICAvLyBTcGFyc2UgdmFsdWVzXG4gICAgICAgIGNvbnN0IHZhbHVlc0J1ZmZlclZpZXcgPSB0aGlzLl9nbHRmLmJ1ZmZlclZpZXdzIVtzcGFyc2UudmFsdWVzLmJ1ZmZlclZpZXddO1xuICAgICAgICBjb25zdCB2YWx1ZXNCdWZmZXIgPSB0aGlzLl9idWZmZXJzW3ZhbHVlc0J1ZmZlclZpZXcuYnVmZmVyXTtcbiAgICAgICAgY29uc3QgdmFsdWVzU2MgPSB0aGlzLl9nZXRBdHRyaWJ1dGVCYXNlVHlwZVN0b3JhZ2UoZ2xURkFjY2Vzc29yLmNvbXBvbmVudFR5cGUpO1xuICAgICAgICBjb25zdCBzcGFyc2VWYWx1ZXMgPSBuZXcgdmFsdWVzU2MoXG4gICAgICAgICAgICB2YWx1ZXNCdWZmZXIuYnVmZmVyIGFzIHVua25vd24gYXMgQXJyYXlCdWZmZXIsXG4gICAgICAgICAgICB2YWx1ZXNCdWZmZXIuYnl0ZU9mZnNldCArICh2YWx1ZXNCdWZmZXJWaWV3LmJ5dGVPZmZzZXQgfHwgMCkgKyAoc3BhcnNlLnZhbHVlcy5ieXRlT2Zmc2V0IHx8IDApLFxuICAgICAgICApO1xuXG4gICAgICAgIGNvbnN0IGNvbXBvbmVudHMgPSB0aGlzLl9nZXRDb21wb25lbnRzUGVyQXR0cmlidXRlKGdsVEZBY2Nlc3Nvci50eXBlKTtcbiAgICAgICAgZm9yIChsZXQgaUNvbXBvbmVudCA9IDA7IGlDb21wb25lbnQgPCBjb21wb25lbnRzOyArK2lDb21wb25lbnQpIHtcbiAgICAgICAgICAgIGZvciAobGV0IGlTcGFyc2VJbmRleCA9IDA7IGlTcGFyc2VJbmRleCA8IHNwYXJzZUluZGljZXMubGVuZ3RoOyArK2lTcGFyc2VJbmRleCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHNwYXJzZUluZGV4ID0gc3BhcnNlSW5kaWNlc1tpU3BhcnNlSW5kZXhdO1xuICAgICAgICAgICAgICAgIGJhc2VWYWx1ZXNbY29tcG9uZW50cyAqIHNwYXJzZUluZGV4ICsgaUNvbXBvbmVudF0gPSBzcGFyc2VWYWx1ZXNbY29tcG9uZW50cyAqIGlTcGFyc2VJbmRleCArIGlDb21wb25lbnRdO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfZ2V0UHJpbWl0aXZlTW9kZShtb2RlOiBudW1iZXIgfCB1bmRlZmluZWQpIHtcbiAgICAgICAgaWYgKG1vZGUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgbW9kZSA9IEdsdGZQcmltaXRpdmVNb2RlLl9fREVGQVVMVDtcbiAgICAgICAgfVxuICAgICAgICBzd2l0Y2ggKG1vZGUpIHtcbiAgICAgICAgICAgIGNhc2UgR2x0ZlByaW1pdGl2ZU1vZGUuUE9JTlRTOlxuICAgICAgICAgICAgICAgIHJldHVybiBnZnguUHJpbWl0aXZlTW9kZS5QT0lOVF9MSVNUO1xuICAgICAgICAgICAgY2FzZSBHbHRmUHJpbWl0aXZlTW9kZS5MSU5FUzpcbiAgICAgICAgICAgICAgICByZXR1cm4gZ2Z4LlByaW1pdGl2ZU1vZGUuTElORV9MSVNUO1xuICAgICAgICAgICAgY2FzZSBHbHRmUHJpbWl0aXZlTW9kZS5MSU5FX0xPT1A6XG4gICAgICAgICAgICAgICAgcmV0dXJuIGdmeC5QcmltaXRpdmVNb2RlLkxJTkVfTE9PUDtcbiAgICAgICAgICAgIGNhc2UgR2x0ZlByaW1pdGl2ZU1vZGUuTElORV9TVFJJUDpcbiAgICAgICAgICAgICAgICByZXR1cm4gZ2Z4LlByaW1pdGl2ZU1vZGUuTElORV9TVFJJUDtcbiAgICAgICAgICAgIGNhc2UgR2x0ZlByaW1pdGl2ZU1vZGUuVFJJQU5HTEVTOlxuICAgICAgICAgICAgICAgIHJldHVybiBnZnguUHJpbWl0aXZlTW9kZS5UUklBTkdMRV9MSVNUO1xuICAgICAgICAgICAgY2FzZSBHbHRmUHJpbWl0aXZlTW9kZS5UUklBTkdMRV9TVFJJUDpcbiAgICAgICAgICAgICAgICByZXR1cm4gZ2Z4LlByaW1pdGl2ZU1vZGUuVFJJQU5HTEVfU1RSSVA7XG4gICAgICAgICAgICBjYXNlIEdsdGZQcmltaXRpdmVNb2RlLlRSSUFOR0xFX0ZBTjpcbiAgICAgICAgICAgICAgICByZXR1cm4gZ2Z4LlByaW1pdGl2ZU1vZGUuVFJJQU5HTEVfRkFOO1xuICAgICAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYFVucmVjb2duaXplZCBwcmltaXRpdmUgbW9kZTogJHttb2RlfS5gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHByaXZhdGUgX2dldEF0dHJpYnV0ZUJhc2VUeXBlU3RvcmFnZShjb21wb25lbnRUeXBlOiBudW1iZXIpOiBBY2Nlc3NvclN0b3JhZ2VDb25zdHJ1Y3RvciB7XG4gICAgICAgIHN3aXRjaCAoY29tcG9uZW50VHlwZSkge1xuICAgICAgICAgICAgY2FzZSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLkJZVEU6XG4gICAgICAgICAgICAgICAgcmV0dXJuIEludDhBcnJheTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9CWVRFOlxuICAgICAgICAgICAgICAgIHJldHVybiBVaW50OEFycmF5O1xuICAgICAgICAgICAgY2FzZSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLlNIT1JUOlxuICAgICAgICAgICAgICAgIHJldHVybiBJbnQxNkFycmF5O1xuICAgICAgICAgICAgY2FzZSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLlVOU0lHTkVEX1NIT1JUOlxuICAgICAgICAgICAgICAgIHJldHVybiBVaW50MTZBcnJheTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9JTlQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIFVpbnQzMkFycmF5O1xuICAgICAgICAgICAgY2FzZSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLkZMT0FUOlxuICAgICAgICAgICAgICAgIHJldHVybiBGbG9hdDMyQXJyYXk7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgVW5yZWNvZ25pemVkIGNvbXBvbmVudCB0eXBlOiAke2NvbXBvbmVudFR5cGV9YCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIF9nZXRDb21wb25lbnRzUGVyQXR0cmlidXRlKHR5cGU6IHN0cmluZykge1xuICAgICAgICByZXR1cm4gZ2V0R2x0ZkFjY2Vzc29yVHlwZUNvbXBvbmVudHModHlwZSk7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfZ2V0Qnl0ZXNQZXJDb21wb25lbnQoY29tcG9uZW50VHlwZTogbnVtYmVyKSB7XG4gICAgICAgIHN3aXRjaCAoY29tcG9uZW50VHlwZSkge1xuICAgICAgICAgICAgY2FzZSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLkJZVEU6XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuVU5TSUdORURfQllURTpcbiAgICAgICAgICAgICAgICByZXR1cm4gMTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5TSE9SVDpcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9TSE9SVDpcbiAgICAgICAgICAgICAgICByZXR1cm4gMjtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9JTlQ6XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuRkxPQVQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIDQ7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgVW5yZWNvZ25pemVkIGNvbXBvbmVudCB0eXBlOiAke2NvbXBvbmVudFR5cGV9YCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBwcml2YXRlIF9nZXRDb21wb25lbnRSZWFkZXIoY29tcG9uZW50VHlwZTogbnVtYmVyKTogKGJ1ZmZlcjogRGF0YVZpZXcsIG9mZnNldDogbnVtYmVyKSA9PiBudW1iZXIge1xuICAgICAgICBzd2l0Y2ggKGNvbXBvbmVudFR5cGUpIHtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5CWVRFOlxuICAgICAgICAgICAgICAgIHJldHVybiAoYnVmZmVyLCBvZmZzZXQpID0+IGJ1ZmZlci5nZXRJbnQ4KG9mZnNldCk7XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuVU5TSUdORURfQllURTpcbiAgICAgICAgICAgICAgICByZXR1cm4gKGJ1ZmZlciwgb2Zmc2V0KSA9PiBidWZmZXIuZ2V0VWludDgob2Zmc2V0KTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5TSE9SVDpcbiAgICAgICAgICAgICAgICByZXR1cm4gKGJ1ZmZlciwgb2Zmc2V0KSA9PiBidWZmZXIuZ2V0SW50MTYob2Zmc2V0LCBEYXRhVmlld1VzZUxpdHRsZUVuZGlhbik7XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuVU5TSUdORURfU0hPUlQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIChidWZmZXIsIG9mZnNldCkgPT4gYnVmZmVyLmdldFVpbnQxNihvZmZzZXQsIERhdGFWaWV3VXNlTGl0dGxlRW5kaWFuKTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9JTlQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIChidWZmZXIsIG9mZnNldCkgPT4gYnVmZmVyLmdldFVpbnQzMihvZmZzZXQsIERhdGFWaWV3VXNlTGl0dGxlRW5kaWFuKTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5GTE9BVDpcbiAgICAgICAgICAgICAgICByZXR1cm4gKGJ1ZmZlciwgb2Zmc2V0KSA9PiBidWZmZXIuZ2V0RmxvYXQzMihvZmZzZXQsIERhdGFWaWV3VXNlTGl0dGxlRW5kaWFuKTtcbiAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBVbnJlY29nbml6ZWQgY29tcG9uZW50IHR5cGU6ICR7Y29tcG9uZW50VHlwZX1gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHByaXZhdGUgX2dldENvbXBvbmVudFdyaXRlcihjb21wb25lbnRUeXBlOiBudW1iZXIpOiAoYnVmZmVyOiBEYXRhVmlldywgb2Zmc2V0OiBudW1iZXIsIHZhbHVlOiBudW1iZXIpID0+IHZvaWQge1xuICAgICAgICBzd2l0Y2ggKGNvbXBvbmVudFR5cGUpIHtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5CWVRFOlxuICAgICAgICAgICAgICAgIHJldHVybiAoYnVmZmVyLCBvZmZzZXQsIHZhbHVlKSA9PiBidWZmZXIuc2V0SW50OChvZmZzZXQsIHZhbHVlKTtcbiAgICAgICAgICAgIGNhc2UgR2x0ZkFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9CWVRFOlxuICAgICAgICAgICAgICAgIHJldHVybiAoYnVmZmVyLCBvZmZzZXQsIHZhbHVlKSA9PiBidWZmZXIuc2V0VWludDgob2Zmc2V0LCB2YWx1ZSk7XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuU0hPUlQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIChidWZmZXIsIG9mZnNldCwgdmFsdWUpID0+IGJ1ZmZlci5zZXRJbnQxNihvZmZzZXQsIHZhbHVlLCBEYXRhVmlld1VzZUxpdHRsZUVuZGlhbik7XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuVU5TSUdORURfU0hPUlQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIChidWZmZXIsIG9mZnNldCwgdmFsdWUpID0+IGJ1ZmZlci5zZXRVaW50MTYob2Zmc2V0LCB2YWx1ZSwgRGF0YVZpZXdVc2VMaXR0bGVFbmRpYW4pO1xuICAgICAgICAgICAgY2FzZSBHbHRmQWNjZXNzb3JDb21wb25lbnRUeXBlLlVOU0lHTkVEX0lOVDpcbiAgICAgICAgICAgICAgICByZXR1cm4gKGJ1ZmZlciwgb2Zmc2V0LCB2YWx1ZSkgPT4gYnVmZmVyLnNldFVpbnQzMihvZmZzZXQsIHZhbHVlLCBEYXRhVmlld1VzZUxpdHRsZUVuZGlhbik7XG4gICAgICAgICAgICBjYXNlIEdsdGZBY2Nlc3NvckNvbXBvbmVudFR5cGUuRkxPQVQ6XG4gICAgICAgICAgICAgICAgcmV0dXJuIChidWZmZXIsIG9mZnNldCwgdmFsdWUpID0+IGJ1ZmZlci5zZXRGbG9hdDMyKG9mZnNldCwgdmFsdWUsIERhdGFWaWV3VXNlTGl0dGxlRW5kaWFuKTtcbiAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBVbnJlY29nbml6ZWQgY29tcG9uZW50IHR5cGU6ICR7Y29tcG9uZW50VHlwZX1gKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHByaXZhdGUgX2dldEdsdGZYWE5hbWUoYXNzZXRLaW5kOiBHbHRmQXNzZXRLaW5kLCBpbmRleDogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IGFzc2V0c0FycmF5TmFtZToge1xuICAgICAgICAgICAgW3g6IG51bWJlcl06IHN0cmluZztcbiAgICAgICAgfSA9IHtcbiAgICAgICAgICAgIFtHbHRmQXNzZXRLaW5kLkFuaW1hdGlvbl06ICdhbmltYXRpb25zJyxcbiAgICAgICAgICAgIFtHbHRmQXNzZXRLaW5kLkltYWdlXTogJ2ltYWdlcycsXG4gICAgICAgICAgICBbR2x0ZkFzc2V0S2luZC5NYXRlcmlhbF06ICdtYXRlcmlhbHMnLFxuICAgICAgICAgICAgW0dsdGZBc3NldEtpbmQuTm9kZV06ICdub2RlcycsXG4gICAgICAgICAgICBbR2x0ZkFzc2V0S2luZC5Ta2luXTogJ3NraW5zJyxcbiAgICAgICAgICAgIFtHbHRmQXNzZXRLaW5kLlRleHR1cmVdOiAndGV4dHVyZXMnLFxuICAgICAgICAgICAgW0dsdGZBc3NldEtpbmQuU2NlbmVdOiAnc2NlbmVzJyxcbiAgICAgICAgfTtcblxuICAgICAgICBjb25zdCBhc3NldHMgPSB0aGlzLl9nbHRmW2Fzc2V0c0FycmF5TmFtZVthc3NldEtpbmRdXTtcbiAgICAgICAgaWYgKCFhc3NldHMpIHtcbiAgICAgICAgICAgIHJldHVybiAnJztcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhc3NldCA9IGFzc2V0c1tpbmRleF07XG4gICAgICAgIGlmICh0eXBlb2YgYXNzZXQubmFtZSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHJldHVybiBhc3NldC5uYW1lO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIGAke0dsdGZBc3NldEtpbmRbYXNzZXRLaW5kXX0tJHtpbmRleH1gO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgLyoqXG4gICAgICogTm9ybWFsaXplIGEgbnVtYmVyIGFycmF5IGlmIG1heCB2YWx1ZSBpcyBncmVhdGVyIHRoYW4gMSxyZXR1cm5zIHRoZSBtYXggdmFsdWUgYW5kIHRoZSBub3JtYWxpemVkIGFycmF5LlxuICAgICAqIEBwYXJhbSBvcmdBcnJheVxuICAgICAqIEBwcml2YXRlXG4gICAgICovXG4gICAgcHJpdmF0ZSBfbm9ybWFsaXplQXJyYXlUb0NvY29zQ29sb3Iob3JnQXJyYXk6IG51bWJlcltdKTogW2ZhY3RvcjogbnVtYmVyLCBjb2xvcjogY2MuQ29sb3JdIHtcbiAgICAgICAgbGV0IGZhY3RvciA9IDE7XG4gICAgICAgIGlmIChNYXRoLm1heCguLi5vcmdBcnJheSkgPiAxKSB7XG4gICAgICAgICAgICBmYWN0b3IgPSBNYXRoLm1heCguLi5vcmdBcnJheSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3Qgbm9ybWFsaXplQXJyYXkgPSBvcmdBcnJheS5tYXAoKHYpID0+IGxpbmVhclRvU3JnYjhCaXQodiAvIGZhY3RvcikpO1xuICAgICAgICBpZiAobm9ybWFsaXplQXJyYXkubGVuZ3RoID09PSAzKSB7XG4gICAgICAgICAgICBub3JtYWxpemVBcnJheS5wdXNoKDI1NSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY29sb3IgPSBuZXcgY2MuQ29sb3Iobm9ybWFsaXplQXJyYXlbMF0sIG5vcm1hbGl6ZUFycmF5WzFdLCBub3JtYWxpemVBcnJheVsyXSwgbm9ybWFsaXplQXJyYXlbM10pO1xuICAgICAgICByZXR1cm4gW2ZhY3RvciwgY29sb3JdO1xuICAgIH1cblxuICAgIHByaXZhdGUgX2NvbnZlcnRBZHNrUGh5c2ljYWxNYXRlcmlhbChcbiAgICAgICAgX2dsVEZNYXRlcmlhbDogTWF0ZXJpYWwsXG4gICAgICAgIGdsVEZNYXRlcmlhbEluZGV4OiBudW1iZXIsXG4gICAgICAgIGdsVEZBc3NldEZpbmRlcjogSUdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgZWZmZWN0R2V0dGVyOiAobmFtZTogc3RyaW5nKSA9PiBjYy5FZmZlY3RBc3NldCxcbiAgICAgICAgb3JpZ2luYWxNYXRlcmlhbDoge1xuICAgICAgICAgICAgcHJvcGVydGllczogQWRzazNkc01heFBoeXNpY2FsTWF0ZXJpYWxQcm9wZXJ0aWVzO1xuICAgICAgICB9LFxuICAgICk6IGNjLk1hdGVyaWFsIHwgbnVsbCB7XG4gICAgICAgIGNvbnN0IGRlZmluZXM6IFBhcnRpYWw8Q3JlYXRvclN0ZE1hdGVyaWFsRGVmaW5lcz4gPSB7fTtcbiAgICAgICAgY29uc3QgcHJvcGVydGllczogUGFydGlhbDxDcmVhdG9yU3RkTWF0ZXJpYWxQcm9wZXJ0aWVzPiA9IHt9O1xuICAgICAgICBjb25zdCBzdGF0ZXM6IGNjLk1hdGVyaWFsWydfc3RhdGVzJ11bMF0gPSB7XG4gICAgICAgICAgICByYXN0ZXJpemVyU3RhdGU6IHt9LFxuICAgICAgICAgICAgYmxlbmRTdGF0ZTogeyB0YXJnZXRzOiBbe31dIH0sXG4gICAgICAgICAgICBkZXB0aFN0ZW5jaWxTdGF0ZToge30sXG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc3QgeyBQYXJhbWV0ZXJzOiBwaHlzaWNhbFBhcmFtcyB9ID0gb3JpZ2luYWxNYXRlcmlhbC5wcm9wZXJ0aWVzWyczZHNNYXgnXTtcbiAgICAgICAgLy8gTm90ZTogWW91IHNob3VsZCBzdXBwb3J0IGV2ZXJ5IHRoaW5nIGluIGBwaHlzaWNhbFBhcmFtc2Agb3B0aW9uYWxcblxuICAgICAgICBjb25zdCBwQmFzZUNvbG9yID0gcGh5c2ljYWxQYXJhbXMuYmFzZV9jb2xvciA/PyBBRFNLXzNEU19NQVhfUEhZU0lDQUxfTUFURVJJQUxfREVGQVVMVF9QQVJBTUVURVJTLmJhc2VfY29sb3I7XG4gICAgICAgIHByb3BlcnRpZXNbJ21haW5Db2xvciddID0gY2MuVmVjNC5zZXQobmV3IGNjLkNvbG9yKCksIHBCYXNlQ29sb3JbMF0sIHBCYXNlQ29sb3JbMV0sIHBCYXNlQ29sb3JbMl0sIHBCYXNlQ29sb3JbM10pO1xuXG4gICAgICAgIGNvbnN0IHBCYXNlV2VpZ2h0ID0gcGh5c2ljYWxQYXJhbXMuYmFzaWNfd2VpZ2h0ID8/IEFEU0tfM0RTX01BWF9QSFlTSUNBTF9NQVRFUklBTF9ERUZBVUxUX1BBUkFNRVRFUlMuYmFzaWNfd2VpZ2h0O1xuICAgICAgICBwcm9wZXJ0aWVzWydhbGJlZG9TY2FsZSddID0gbmV3IGNjLlZlYzMocEJhc2VXZWlnaHQsIHBCYXNlV2VpZ2h0LCBwQmFzZVdlaWdodCk7XG5cbiAgICAgICAgY29uc3QgcEJhc2VDb2xvck1hcE9uID0gcGh5c2ljYWxQYXJhbXMuYmFzZV9jb2xvcl9tYXBfb24gPz8gQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUy5iYXNlX2NvbG9yX21hcF9vbjtcbiAgICAgICAgY29uc3QgcEJhc2VDb2xvck1hcCA9IHBoeXNpY2FsUGFyYW1zLmJhc2VfY29sb3JfbWFwO1xuICAgICAgICBpZiAocEJhc2VDb2xvck1hcE9uICYmIHBCYXNlQ29sb3JNYXApIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9BTEJFRE9fTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbWFpblRleHR1cmUnXSA9IGdsVEZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBCYXNlQ29sb3JNYXAuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICAgICAgaWYgKHBCYXNlQ29sb3JNYXAudGV4Q29vcmQgPT09IDEpIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydBTEJFRE9fVVYnXSA9ICd2X3V2MSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoaGFzS0hSVGV4dHVyZVRyYW5zZm9ybUV4dGVuc2lvbihwQmFzZUNvbG9yTWFwKSkge1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ3RpbGluZ09mZnNldCddID0gdGhpcy5fa2hyVGV4dHVyZVRyYW5zZm9ybVRvVGlsaW5nKHBCYXNlQ29sb3JNYXAuZXh0ZW5zaW9ucy5LSFJfdGV4dHVyZV90cmFuc2Zvcm0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcE1ldGFsbmVzcyA9IHBoeXNpY2FsUGFyYW1zLm1ldGFsbmVzcyA/PyBBRFNLXzNEU19NQVhfUEhZU0lDQUxfTUFURVJJQUxfREVGQVVMVF9QQVJBTUVURVJTLm1ldGFsbmVzcztcbiAgICAgICAgcHJvcGVydGllc1snbWV0YWxsaWMnXSA9IHBNZXRhbG5lc3M7XG4gICAgICAgIGNvbnN0IHBSb3VnaG5lc3MgPSBwaHlzaWNhbFBhcmFtcy5yb3VnaG5lc3MgPz8gQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUy5yb3VnaG5lc3M7XG4gICAgICAgIGNvbnN0IHBJbnZSb3VnaG5lc3MgPSBwaHlzaWNhbFBhcmFtcy5yb3VnaG5lc3NfaW52ID8/IEFEU0tfM0RTX01BWF9QSFlTSUNBTF9NQVRFUklBTF9ERUZBVUxUX1BBUkFNRVRFUlMucm91Z2huZXNzX2ludjtcbiAgICAgICAgcHJvcGVydGllc1sncm91Z2huZXNzJ10gPSBwSW52Um91Z2huZXNzID8gMS4wIC0gcFJvdWdobmVzcyA6IHBSb3VnaG5lc3M7XG4gICAgICAgIGNvbnN0IHBNZXRhbG5lc3NNYXBPbiA9IHBoeXNpY2FsUGFyYW1zLm1ldGFsbmVzc19tYXBfb24gPz8gQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUy5tZXRhbG5lc3NfbWFwX29uO1xuICAgICAgICBjb25zdCBwTWV0YWxuZXNzTWFwID0gcGh5c2ljYWxQYXJhbXMubWV0YWxuZXNzX21hcDtcbiAgICAgICAgY29uc3QgcFJvdWdobmVzc01hcE9uID0gcGh5c2ljYWxQYXJhbXMucm91Z2huZXNzX21hcF9vbiA/PyBBRFNLXzNEU19NQVhfUEhZU0lDQUxfTUFURVJJQUxfREVGQVVMVF9QQVJBTUVURVJTLnJvdWdobmVzc19tYXBfb247XG4gICAgICAgIGNvbnN0IHBSb3VnaG5lc3NNYXAgPSBwaHlzaWNhbFBhcmFtcy5yb3VnaG5lc3NfbWFwO1xuICAgICAgICBpZiAocE1ldGFsbmVzc01hcE9uICYmIHBNZXRhbG5lc3NNYXApIHtcbiAgICAgICAgICAgIC8vIFRPRE9cbiAgICAgICAgICAgIC8vIGRlZmluZXMuVVNFX01FVEFMTElDX1JPVUdITkVTU19NQVAgPSB0cnVlO1xuICAgICAgICAgICAgLy8gcHJvcGVydGllcy5tZXRhbGxpY1JvdWdobmVzc01hcDtcbiAgICAgICAgfVxuICAgICAgICBpZiAocFJvdWdobmVzc01hcE9uICYmIHBSb3VnaG5lc3NNYXApIHtcbiAgICAgICAgICAgIC8vIFRPRE86IGFwcGx5IGludj9cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFRPRE86IGJ1bXAgbWFwICYgYnVtcCBtYXAgb24/XG4gICAgICAgIC8vIGNvbnN0IHBCdW1wTWFwID0gcGh5c2ljYWxQYXJhbXMuYnVtcF9tYXA7XG4gICAgICAgIC8vIGlmIChwQnVtcE1hcCkge1xuICAgICAgICAvLyB9XG5cbiAgICAgICAgY29uc3QgcEVtaXNzaW9uID0gcGh5c2ljYWxQYXJhbXMuZW1pc3Npb24gPz8gQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUy5lbWlzc2lvbjtcbiAgICAgICAgLy8gVE9ETzogZW1pc3NpdmUgc2NhbGVcbiAgICAgICAgLy8gcHJvcGVydGllc1snZW1pc3NpdmVTY2FsZSddID0gbmV3IFZlYzQocEVtaXNzaW9uLCBwRW1pc3Npb24sIHBFbWlzc2lvbiwgMS4wKTtcblxuICAgICAgICBjb25zdCBwRW1pc3NpdmVDb2xvciA9IHBoeXNpY2FsUGFyYW1zLmVtaXRfY29sb3IgPz8gQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUy5lbWl0X2NvbG9yO1xuICAgICAgICBwcm9wZXJ0aWVzWydlbWlzc2l2ZSddID0gbmV3IFZlYzQoXG4gICAgICAgICAgICBwRW1pc3NpdmVDb2xvclswXSAqIHBFbWlzc2lvbixcbiAgICAgICAgICAgIHBFbWlzc2l2ZUNvbG9yWzFdICogcEVtaXNzaW9uLFxuICAgICAgICAgICAgcEVtaXNzaXZlQ29sb3JbMl0gKiBwRW1pc3Npb24sXG4gICAgICAgICAgICBwRW1pc3NpdmVDb2xvclszXSAqIHBFbWlzc2lvbixcbiAgICAgICAgKTtcblxuICAgICAgICAvLyBjb25zdCBwRW1pc3Npb25NYXBPbiA9IHBoeXNpY2FsUGFyYW1zLmVtaXNzaW9uX21hcF9vbiA/PyBBRFNLXzNEU19NQVhfUEhZU0lDQUxfTUFURVJJQUxfREVGQVVMVF9QQVJBTUVURVJTLmVtaXNzaW9uX21hcF9vbjtcbiAgICAgICAgLy8gY29uc3QgcEVtaXNzaW9uTWFwID0gcGh5c2ljYWxQYXJhbXMuZW1pc3Npb25fbWFwO1xuICAgICAgICAvLyBXZSBkbyBub3Qgc3VwcG9ydCBlbWlzc2lvbiAoZmFjdG9yKSBtYXBcbiAgICAgICAgLy8gaWYgKChwRW1pc3Npb25NYXBPbiAmJiBwRW1pc3Npb25NYXApKSB7XG4gICAgICAgIC8vIH1cblxuICAgICAgICBjb25zdCBwRW1pc3NpdmVDb2xvck1hcE9uID0gcGh5c2ljYWxQYXJhbXMuZW1pdF9jb2xvcl9tYXBfb24gPz8gQURTS18zRFNfTUFYX1BIWVNJQ0FMX01BVEVSSUFMX0RFRkFVTFRfUEFSQU1FVEVSUy5lbWl0X2NvbG9yX21hcF9vbjtcbiAgICAgICAgY29uc3QgcEVtaXNzaXZlQ29sb3JNYXAgPSBwaHlzaWNhbFBhcmFtcy5lbWl0X2NvbG9yX21hcDtcbiAgICAgICAgaWYgKHBFbWlzc2l2ZUNvbG9yTWFwT24gJiYgcEVtaXNzaXZlQ29sb3JNYXApIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9FTUlTU0lWRV9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydlbWlzc2l2ZU1hcCddID0gZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcEVtaXNzaXZlQ29sb3JNYXAuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICAgICAgaWYgKHBFbWlzc2l2ZUNvbG9yTWFwLnRleENvb3JkID09PSAxKSB7XG4gICAgICAgICAgICAgICAgZGVmaW5lc1snRU1JU1NJVkVfVVYnXSA9ICd2X3V2MSc7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBUT0RPOlxuICAgICAgICAvLyBkZWZpbmVzWydVU0VfT0NDTFVTSU9OX01BUCddID0gdHJ1ZTtcbiAgICAgICAgLy8gcHJvcGVydGllc1snb2NjbHVzaW9uTWFwJ107XG4gICAgICAgIC8vIHByb3BlcnRpZXNbJ29jY2x1c2lvbiddO1xuXG4gICAgICAgIGNvbnN0IG1hdGVyaWFsID0gbmV3IGNjLk1hdGVyaWFsKCk7XG4gICAgICAgIG1hdGVyaWFsLm5hbWUgPSB0aGlzLl9nZXRHbHRmWFhOYW1lKEdsdGZBc3NldEtpbmQuTWF0ZXJpYWwsIGdsVEZNYXRlcmlhbEluZGV4KTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX2VmZmVjdEFzc2V0ID0gZWZmZWN0R2V0dGVyKCdkYjovL2ludGVybmFsL2VmZmVjdHMvYnVpbHRpbi1zdGFuZGFyZC5lZmZlY3QnKTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX2RlZmluZXMgPSBbZGVmaW5lc107XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9wcm9wcyA9IFtwcm9wZXJ0aWVzXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX3N0YXRlcyA9IFtzdGF0ZXNdO1xuICAgICAgICByZXR1cm4gbWF0ZXJpYWw7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY29udmVydE1heFBoeXNpY2FsTWF0ZXJpYWwoXG4gICAgICAgIGdsVEZNYXRlcmlhbEluZGV4OiBudW1iZXIsXG4gICAgICAgIGdsVEZBc3NldEZpbmRlcjogSUdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgZWZmZWN0R2V0dGVyOiAobmFtZTogc3RyaW5nKSA9PiBjYy5FZmZlY3RBc3NldCxcbiAgICAgICAgcGh5c2ljYWxNYXRlcmlhbDogTWF4UGh5c2ljYWxNYXRlcmlhbCxcbiAgICApOiBjYy5NYXRlcmlhbCB8IG51bGwge1xuICAgICAgICBjb25zdCBkZWZpbmVzOiBQYXJ0aWFsPENyZWF0b3JEQ0NNZXRhbGxpY1JvdWdobmVzc01hdGVyaWFsRGVmaW5lcz4gPSB7fTtcbiAgICAgICAgY29uc3QgcHJvcGVydGllczogUGFydGlhbDxDcmVhdG9yRENDTWV0YWxsaWNSb3VnaG5lc3NNYXRlcmlhbFByb3BlcnRpZXM+ID0ge307XG4gICAgICAgIGNvbnN0IHN0YXRlczogY2MuTWF0ZXJpYWxbJ19zdGF0ZXMnXVswXSA9IHtcbiAgICAgICAgICAgIHJhc3Rlcml6ZXJTdGF0ZToge30sXG4gICAgICAgICAgICBibGVuZFN0YXRlOiB7IHRhcmdldHM6IFt7fV0gfSxcbiAgICAgICAgICAgIGRlcHRoU3RlbmNpbFN0YXRlOiB7fSxcbiAgICAgICAgfTtcbiAgICAgICAgaWYgKHBoeXNpY2FsTWF0ZXJpYWwuYmFzZV9jb2xvcl9tYXAgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKHBoeXNpY2FsTWF0ZXJpYWwuYmFzZV9jb2xvcl9tYXAudmFsdWUuaW5kZXgpKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfQUxCRURPX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ21haW5UZXh0dXJlJ10gPVxuICAgICAgICAgICAgICAgIGdsVEZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBoeXNpY2FsTWF0ZXJpYWwuYmFzZV9jb2xvcl9tYXAudmFsdWUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgICAgIHByb3BlcnRpZXNbJ21haW5Db2xvciddID0gdGhpcy5fbm9ybWFsaXplQXJyYXlUb0NvY29zQ29sb3IocGh5c2ljYWxNYXRlcmlhbC5iYXNlX2NvbG9yLnZhbHVlKVsxXTtcblxuICAgICAgICBpZiAocGh5c2ljYWxNYXRlcmlhbC5iYXNlX3dlaWdodF9tYXAgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKHBoeXNpY2FsTWF0ZXJpYWwuYmFzZV93ZWlnaHRfbWFwLnZhbHVlLmluZGV4KSkge1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX1dFSUdIVF9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydiYXNlV2VpZ2h0TWFwJ10gPVxuICAgICAgICAgICAgICAgIGdsVEZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBoeXNpY2FsTWF0ZXJpYWwuYmFzZV93ZWlnaHRfbWFwLnZhbHVlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgICBwcm9wZXJ0aWVzWydhbGJlZG9TY2FsZSddID0gcGh5c2ljYWxNYXRlcmlhbC5iYXNlX3dlaWdodC52YWx1ZTtcblxuICAgICAgICBpZiAocGh5c2ljYWxNYXRlcmlhbC5tZXRhbG5lc3NfbWFwICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaHlzaWNhbE1hdGVyaWFsLm1ldGFsbmVzc19tYXAudmFsdWUuaW5kZXgpKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfTUVUQUxMSUNfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbWV0YWxsaWNNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGh5c2ljYWxNYXRlcmlhbC5tZXRhbG5lc3NfbWFwLnZhbHVlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgICBwcm9wZXJ0aWVzWydtZXRhbGxpYyddID0gcGh5c2ljYWxNYXRlcmlhbC5tZXRhbG5lc3MudmFsdWU7XG5cbiAgICAgICAgaWYgKHBoeXNpY2FsTWF0ZXJpYWwucm91Z2huZXNzX21hcCAmJiAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMocGh5c2ljYWxNYXRlcmlhbC5yb3VnaG5lc3NfbWFwLnZhbHVlLmluZGV4KSkge1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX1JPVUdITkVTU19NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydyb3VnaG5lc3NNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGh5c2ljYWxNYXRlcmlhbC5yb3VnaG5lc3NfbWFwLnZhbHVlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgICBwcm9wZXJ0aWVzWydyb3VnaG5lc3MnXSA9IHBoeXNpY2FsTWF0ZXJpYWwucm91Z2huZXNzLnZhbHVlO1xuXG4gICAgICAgIGlmIChwaHlzaWNhbE1hdGVyaWFsLmJ1bXBfbWFwICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaHlzaWNhbE1hdGVyaWFsLmJ1bXBfbWFwLnZhbHVlLmluZGV4KSkge1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX05PUk1BTF9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydub3JtYWxNYXAnXSA9IGdsVEZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBoeXNpY2FsTWF0ZXJpYWwuYnVtcF9tYXAudmFsdWUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHBoeXNpY2FsTWF0ZXJpYWwuZW1pc3Npb25fbWFwICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaHlzaWNhbE1hdGVyaWFsLmVtaXNzaW9uX21hcC52YWx1ZS5pbmRleCkpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9FTUlTU0lWRVNDQUxFX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ2VtaXNzaXZlU2NhbGVNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGh5c2ljYWxNYXRlcmlhbC5lbWlzc2lvbl9tYXAudmFsdWUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgICAgIHByb3BlcnRpZXNbJ2VtaXNzaXZlU2NhbGUnXSA9IHBoeXNpY2FsTWF0ZXJpYWwuZW1pc3Npb24udmFsdWU7XG5cbiAgICAgICAgaWYgKHBoeXNpY2FsTWF0ZXJpYWwuZW1pdF9jb2xvcl9tYXAgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKHBoeXNpY2FsTWF0ZXJpYWwuZW1pdF9jb2xvcl9tYXAudmFsdWUuaW5kZXgpKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfRU1JU1NJVkVfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmVNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGh5c2ljYWxNYXRlcmlhbC5lbWl0X2NvbG9yX21hcC52YWx1ZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmUnXSA9IHRoaXMuX25vcm1hbGl6ZUFycmF5VG9Db2Nvc0NvbG9yKHBoeXNpY2FsTWF0ZXJpYWwuZW1pdF9jb2xvci52YWx1ZSlbMV07XG5cbiAgICAgICAgLy8gc2V0IGFscGhhU291cmNlIGRlZmF1bHQgdmFsdWUuXG4gICAgICAgIHByb3BlcnRpZXNbJ2FscGhhU291cmNlJ10gPSAxO1xuICAgICAgICBsZXQgdGVjaCA9IDA7XG4gICAgICAgIGlmIChwaHlzaWNhbE1hdGVyaWFsLmN1dG91dF9tYXApIHtcbiAgICAgICAgICAgIHRlY2ggPSAxO1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX0FMUEhBX1RFU1QnXSA9IGZhbHNlO1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX09QQUNJVFlfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snYWxwaGFTb3VyY2VNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGh5c2ljYWxNYXRlcmlhbC5jdXRvdXRfbWFwLnZhbHVlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG1hdGVyaWFsID0gbmV3IGNjLk1hdGVyaWFsKCk7XG5cbiAgICAgICAgbWF0ZXJpYWwubmFtZSA9IHRoaXMuX2dldEdsdGZYWE5hbWUoR2x0ZkFzc2V0S2luZC5NYXRlcmlhbCwgZ2xURk1hdGVyaWFsSW5kZXgpO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fZWZmZWN0QXNzZXQgPSBlZmZlY3RHZXR0ZXIoJ2RiOi8vaW50ZXJuYWwvZWZmZWN0cy91dGlsL2RjYy9pbXBvcnRlZC1tZXRhbGxpYy1yb3VnaG5lc3MuZWZmZWN0Jyk7XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9kZWZpbmVzID0gW2RlZmluZXNdO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fcHJvcHMgPSBbcHJvcGVydGllc107XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9zdGF0ZXMgPSBbc3RhdGVzXTtcbiAgICAgICAgc2V0VGVjaG5pcXVlSW5kZXgobWF0ZXJpYWwsIHRlY2gpO1xuICAgICAgICByZXR1cm4gbWF0ZXJpYWw7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY29udmVydE1heWFTdGFuZGFyZFN1cmZhY2UoXG4gICAgICAgIGdsVEZNYXRlcmlhbEluZGV4OiBudW1iZXIsXG4gICAgICAgIGdsVEZBc3NldEZpbmRlcjogSUdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgZWZmZWN0R2V0dGVyOiAobmFtZTogc3RyaW5nKSA9PiBjYy5FZmZlY3RBc3NldCxcbiAgICAgICAgbWF5YVN0YW5kYXJkU3VyZmFjZTogTWF5YVN0YW5kYXJkU3VyZmFjZSxcbiAgICApOiBjYy5NYXRlcmlhbCB8IG51bGwge1xuICAgICAgICBjb25zdCBkZWZpbmVzOiBQYXJ0aWFsPENyZWF0b3JEQ0NNZXRhbGxpY1JvdWdobmVzc01hdGVyaWFsRGVmaW5lcz4gPSB7fTtcbiAgICAgICAgY29uc3QgcHJvcGVydGllczogUGFydGlhbDxDcmVhdG9yRENDTWV0YWxsaWNSb3VnaG5lc3NNYXRlcmlhbFByb3BlcnRpZXM+ID0ge307XG4gICAgICAgIGNvbnN0IHN0YXRlczogY2MuTWF0ZXJpYWxbJ19zdGF0ZXMnXVswXSA9IHtcbiAgICAgICAgICAgIHJhc3Rlcml6ZXJTdGF0ZToge30sXG4gICAgICAgICAgICBibGVuZFN0YXRlOiB7IHRhcmdldHM6IFt7fV0gfSxcbiAgICAgICAgICAgIGRlcHRoU3RlbmNpbFN0YXRlOiB7fSxcbiAgICAgICAgfTtcbiAgICAgICAgaWYgKG1heWFTdGFuZGFyZFN1cmZhY2UuYmFzZS50ZXh0dXJlICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhtYXlhU3RhbmRhcmRTdXJmYWNlLmJhc2UudGV4dHVyZS5pbmRleCkpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9XRUlHSFRfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snYmFzZVdlaWdodE1hcCddID1cbiAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBtYXlhU3RhbmRhcmRTdXJmYWNlLmJhc2UudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgICAgcHJvcGVydGllc1snYWxiZWRvU2NhbGUnXSA9IG1heWFTdGFuZGFyZFN1cmZhY2UuYmFzZS52YWx1ZTtcblxuICAgICAgICBpZiAobWF5YVN0YW5kYXJkU3VyZmFjZS5iYXNlQ29sb3IudGV4dHVyZSAmJiAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMobWF5YVN0YW5kYXJkU3VyZmFjZS5iYXNlQ29sb3IudGV4dHVyZS5pbmRleCkpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9BTEJFRE9fTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbWFpblRleHR1cmUnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgbWF5YVN0YW5kYXJkU3VyZmFjZS5iYXNlQ29sb3IudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgICAgcHJvcGVydGllc1snbWFpbkNvbG9yJ10gPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcihtYXlhU3RhbmRhcmRTdXJmYWNlLmJhc2VDb2xvci52YWx1ZSlbMV07XG5cbiAgICAgICAgaWYgKG1heWFTdGFuZGFyZFN1cmZhY2UubWV0YWxuZXNzLnRleHR1cmUgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKG1heWFTdGFuZGFyZFN1cmZhY2UubWV0YWxuZXNzLnRleHR1cmUuaW5kZXgpKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfTUVUQUxMSUNfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbWV0YWxsaWNNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgbWF5YVN0YW5kYXJkU3VyZmFjZS5tZXRhbG5lc3MudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgICAgcHJvcGVydGllc1snbWV0YWxsaWMnXSA9IG1heWFTdGFuZGFyZFN1cmZhY2UubWV0YWxuZXNzLnZhbHVlO1xuXG4gICAgICAgIGlmIChcbiAgICAgICAgICAgIG1heWFTdGFuZGFyZFN1cmZhY2Uuc3BlY3VsYXJSb3VnaG5lc3MudGV4dHVyZSAmJlxuICAgICAgICAgICAgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKG1heWFTdGFuZGFyZFN1cmZhY2Uuc3BlY3VsYXJSb3VnaG5lc3MudGV4dHVyZS5pbmRleClcbiAgICAgICAgKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfUk9VR0hORVNTX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ3JvdWdobmVzc01hcCddID1cbiAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBtYXlhU3RhbmRhcmRTdXJmYWNlLnNwZWN1bGFyUm91Z2huZXNzLnRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgICAgIHByb3BlcnRpZXNbJ3JvdWdobmVzcyddID0gbWF5YVN0YW5kYXJkU3VyZmFjZS5zcGVjdWxhclJvdWdobmVzcy52YWx1ZTtcbiAgICAgICAgcHJvcGVydGllc1snc3BlY3VsYXJJbnRlbnNpdHknXSA9IE1hdGgubWF4KC4uLm1heWFTdGFuZGFyZFN1cmZhY2Uuc3BlY3VsYXJDb2xvci52YWx1ZSkgKiAwLjU7XG5cbiAgICAgICAgaWYgKFxuICAgICAgICAgICAgbWF5YVN0YW5kYXJkU3VyZmFjZS5ub3JtYWxDYW1lcmEudGV4dHVyZSAhPT0gdW5kZWZpbmVkICYmXG4gICAgICAgICAgICAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMobWF5YVN0YW5kYXJkU3VyZmFjZS5ub3JtYWxDYW1lcmEudGV4dHVyZS5pbmRleClcbiAgICAgICAgKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfTk9STUFMX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ25vcm1hbE1hcCddID1cbiAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBtYXlhU3RhbmRhcmRTdXJmYWNlLm5vcm1hbENhbWVyYS50ZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChcbiAgICAgICAgICAgIG1heWFTdGFuZGFyZFN1cmZhY2UuZW1pc3Npb24udGV4dHVyZSAhPT0gdW5kZWZpbmVkICYmXG4gICAgICAgICAgICAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMobWF5YVN0YW5kYXJkU3VyZmFjZS5lbWlzc2lvbi50ZXh0dXJlLmluZGV4KVxuICAgICAgICApIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9FTUlTU0lWRVNDQUxFX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ2VtaXNzaXZlU2NhbGVNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgbWF5YVN0YW5kYXJkU3VyZmFjZS5lbWlzc2lvbi50ZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgICBwcm9wZXJ0aWVzWydlbWlzc2l2ZVNjYWxlJ10gPSBtYXlhU3RhbmRhcmRTdXJmYWNlLmVtaXNzaW9uLnZhbHVlO1xuXG4gICAgICAgIGlmIChcbiAgICAgICAgICAgIG1heWFTdGFuZGFyZFN1cmZhY2UuZW1pc3Npb25Db2xvci50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiZcbiAgICAgICAgICAgICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhtYXlhU3RhbmRhcmRTdXJmYWNlLmVtaXNzaW9uQ29sb3IudGV4dHVyZS5pbmRleClcbiAgICAgICAgKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfRU1JU1NJVkVfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmVNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgbWF5YVN0YW5kYXJkU3VyZmFjZS5lbWlzc2lvbkNvbG9yLnRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgICAgIHByb3BlcnRpZXNbJ2VtaXNzaXZlJ10gPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcihtYXlhU3RhbmRhcmRTdXJmYWNlLmVtaXNzaW9uQ29sb3IudmFsdWUpWzFdO1xuXG4gICAgICAgIGlmIChtYXlhU3RhbmRhcmRTdXJmYWNlLm9wYWNpdHkudGV4dHVyZSAmJiAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMobWF5YVN0YW5kYXJkU3VyZmFjZS5vcGFjaXR5LnRleHR1cmUuaW5kZXgpKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfQUxQSEFfVEVTVCddID0gZmFsc2U7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfT1BBQ0lUWV9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydhbHBoYVNvdXJjZU1hcCddID1cbiAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBtYXlhU3RhbmRhcmRTdXJmYWNlLm9wYWNpdHkudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH0gZWxzZSBpZiAoTWF0aC5tYXgoLi4ubWF5YVN0YW5kYXJkU3VyZmFjZS5vcGFjaXR5LnZhbHVlKSA8IDAuOTkpIHtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ2FscGhhU291cmNlJ10gPSBNYXRoLm1heCguLi5tYXlhU3RhbmRhcmRTdXJmYWNlLm9wYWNpdHkudmFsdWUpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG1hdGVyaWFsID0gbmV3IGNjLk1hdGVyaWFsKCk7XG4gICAgICAgIG1hdGVyaWFsLm5hbWUgPSB0aGlzLl9nZXRHbHRmWFhOYW1lKEdsdGZBc3NldEtpbmQuTWF0ZXJpYWwsIGdsVEZNYXRlcmlhbEluZGV4KTtcblxuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NShHbHRmQXNzZXRLaW5kLk1hdGVyaWFsXG4gICAgICAgIG1hdGVyaWFsLl9lZmZlY3RBc3NldCA9IGVmZmVjdEdldHRlcignZGI6Ly9pbnRlcm5hbC9lZmZlY3RzL3V0aWwvZGNjL2ltcG9ydGVkLW1ldGFsbGljLXJvdWdobmVzcy5lZmZlY3QnKTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX2RlZmluZXMgPSBbZGVmaW5lc107XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9wcm9wcyA9IFtwcm9wZXJ0aWVzXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX3N0YXRlcyA9IFtzdGF0ZXNdO1xuICAgICAgICByZXR1cm4gbWF0ZXJpYWw7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY29udmVydFBob25nTWF0ZXJpYWwoXG4gICAgICAgIGdsVEZNYXRlcmlhbEluZGV4OiBudW1iZXIsXG4gICAgICAgIGdsVEZBc3NldEZpbmRlcjogSUdsdGZBc3NldEZpbmRlcixcbiAgICAgICAgZWZmZWN0R2V0dGVyOiAobmFtZTogc3RyaW5nKSA9PiBjYy5FZmZlY3RBc3NldCxcbiAgICAgICAgYXBwSUQ6IEFwcElkLFxuICAgICAgICBwaG9uZ01hdDogRmJ4U3VyZmFjZUxhbWJlcnRPclBob25nUHJvcGVydGllcyxcbiAgICApOiBjYy5NYXRlcmlhbCB8IG51bGwge1xuICAgICAgICBjb25zdCBkZWZpbmVzOiBQYXJ0aWFsPENyZWF0b3JQaG9uZ01hdGVyaWFsRGVmaW5lcz4gPSB7fTtcbiAgICAgICAgY29uc3QgcHJvcGVydGllczogUGFydGlhbDxDcmVhdG9yUGhvbmdNYXRlcmlhbFByb3BlcnRpZXM+ID0ge307XG4gICAgICAgIGNvbnN0IHN0YXRlczogY2MuTWF0ZXJpYWxbJ19zdGF0ZXMnXVswXSA9IHtcbiAgICAgICAgICAgIHJhc3Rlcml6ZXJTdGF0ZToge30sXG4gICAgICAgICAgICBibGVuZFN0YXRlOiB7IHRhcmdldHM6IFt7fV0gfSxcbiAgICAgICAgICAgIGRlcHRoU3RlbmNpbFN0YXRlOiB7fSxcbiAgICAgICAgfTtcbiAgICAgICAgbGV0IHRlY2ggPSAwO1xuICAgICAgICBsZXQgYWxwaGFWYWx1ZSA9IDI1NTtcbiAgICAgICAgaWYgKHBob25nTWF0LnRyYW5zcGFyZW50Q29sb3IudGV4dHVyZSAhPT0gdW5kZWZpbmVkICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdC50cmFuc3BhcmVudENvbG9yLnRleHR1cmUuaW5kZXgpKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfQUxQSEFfVEVTVCddID0gZmFsc2U7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfVFJBTlNQQVJFTkNZX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ3RyYW5zcGFyZW5jeU1hcCddID1cbiAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBwaG9uZ01hdC50cmFuc3BhcmVudENvbG9yLnRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICAgICAgdGVjaCA9IDE7XG4gICAgICAgIH0gZWxzZSBpZiAocGhvbmdNYXQudHJhbnNwYXJlbmN5RmFjdG9yKSB7XG4gICAgICAgICAgICBjb25zdCB0aGVDb2xvciA9XG4gICAgICAgICAgICAgICAgKHBob25nTWF0LnRyYW5zcGFyZW50Q29sb3IudmFsdWVbMF0gKyBwaG9uZ01hdC50cmFuc3BhcmVudENvbG9yLnZhbHVlWzFdICsgcGhvbmdNYXQudHJhbnNwYXJlbnRDb2xvci52YWx1ZVsyXSkgLyAzLjA7XG4gICAgICAgICAgICBpZiAoXG4gICAgICAgICAgICAgICAgIShcbiAgICAgICAgICAgICAgICAgICAgcGhvbmdNYXQudHJhbnNwYXJlbnRDb2xvci52YWx1ZVswXSA9PT0gcGhvbmdNYXQudHJhbnNwYXJlbnRDb2xvci52YWx1ZVsxXSAmJlxuICAgICAgICAgICAgICAgICAgICBwaG9uZ01hdC50cmFuc3BhcmVudENvbG9yLnZhbHVlWzBdID09PSBwaG9uZ01hdC50cmFuc3BhcmVudENvbG9yLnZhbHVlWzJdXG4gICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAgICAgICAgICAgICBgTWF0ZXJpYWwgJHt0aGlzLl9nZXRHbHRmWFhOYW1lKFxuICAgICAgICAgICAgICAgICAgICAgICAgR2x0ZkFzc2V0S2luZC5NYXRlcmlhbCxcbiAgICAgICAgICAgICAgICAgICAgICAgIGdsVEZNYXRlcmlhbEluZGV4LFxuICAgICAgICAgICAgICAgICAgICApfSA6IFRyYW5zcGFyZW50IGNvbG9yIHByb3BlcnR5IGlzIG5vdCBzdXBwb3J0ZWQsIGF2ZXJhZ2UgdmFsdWUgd291bGQgYmUgdXNlZC5gLFxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCB0cmFuc3BhcmVuY3lWYWx1ZSA9IHBob25nTWF0LnRyYW5zcGFyZW5jeUZhY3Rvci52YWx1ZSAqIHRoZUNvbG9yO1xuICAgICAgICAgICAgaWYgKHRyYW5zcGFyZW5jeVZhbHVlICE9PSAwKSB7XG4gICAgICAgICAgICAgICAgdGVjaCA9IDE7XG4gICAgICAgICAgICAgICAgYWxwaGFWYWx1ZSA9IGxpbmVhclRvU3JnYjhCaXQoMSAtIHBob25nTWF0LnRyYW5zcGFyZW5jeUZhY3Rvci52YWx1ZSAqIHRoZUNvbG9yKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAocGhvbmdNYXQuZGlmZnVzZSkge1xuICAgICAgICAgICAgY29uc3QgZGlmZnVzZUNvbG9yID0gdGhpcy5fbm9ybWFsaXplQXJyYXlUb0NvY29zQ29sb3IocGhvbmdNYXQuZGlmZnVzZS52YWx1ZSk7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydhbGJlZG9TY2FsZSddID0gcGhvbmdNYXQuZGlmZnVzZUZhY3Rvci52YWx1ZSAqIGRpZmZ1c2VDb2xvclswXTtcbiAgICAgICAgICAgIGRpZmZ1c2VDb2xvclsxXS5hID0gYWxwaGFWYWx1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ21haW5Db2xvciddID0gZGlmZnVzZUNvbG9yWzFdOyAvL3VzZSBzcmdiIGlucHV0IGNvbG9yXG4gICAgICAgICAgICBpZiAocGhvbmdNYXQuZGlmZnVzZS50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKHBob25nTWF0LmRpZmZ1c2UudGV4dHVyZS5pbmRleCkpIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfQUxCRURPX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydtYWluVGV4dHVyZSddID0gZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXQuZGlmZnVzZS50ZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAocGhvbmdNYXQuc3BlY3VsYXIpIHtcbiAgICAgICAgICAgIGNvbnN0IHNwZWN1bGFyQ29sb3IgPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcihwaG9uZ01hdC5zcGVjdWxhci52YWx1ZSk7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydzcGVjdWxhckZhY3RvciddID0gcGhvbmdNYXQuc3BlY3VsYXJGYWN0b3IhLnZhbHVlICogc3BlY3VsYXJDb2xvclswXTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ3NwZWN1bGFyQ29sb3InXSA9IHNwZWN1bGFyQ29sb3JbMV07IC8vIHBob25nX21hdC5zcGVjdWxhci52YWx1ZTtcbiAgICAgICAgICAgIGlmIChwaG9uZ01hdC5zcGVjdWxhci50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKHBob25nTWF0LnNwZWN1bGFyLnRleHR1cmUuaW5kZXgpKSB7XG4gICAgICAgICAgICAgICAgZGVmaW5lc1snVVNFX1NQRUNVTEFSX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydzcGVjdWxhck1hcCddID0gZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXQuc3BlY3VsYXIudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHBob25nTWF0Lm5vcm1hbE1hcD8udGV4dHVyZSAhPT0gdW5kZWZpbmVkICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdC5ub3JtYWxNYXAudGV4dHVyZS5pbmRleCkpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9OT1JNQUxfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbm9ybWFsTWFwJ10gPSBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBwaG9uZ01hdC5ub3JtYWxNYXAudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH0gZWxzZSBpZiAocGhvbmdNYXQuYnVtcD8udGV4dHVyZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydVU0VfTk9STUFMX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ25vcm1hbE1hcCddID0gZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXQuYnVtcC50ZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgICBpZiAocGhvbmdNYXQuc2hpbmluZXNzKSB7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydzaGluaW5lc3NFeHBvbmVudCddID0gcGhvbmdNYXQuc2hpbmluZXNzLnZhbHVlO1xuICAgICAgICAgICAgaWYgKHBob25nTWF0LnNoaW5pbmVzcy50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiYgIXRoaXMuZmJ4TWlzc2luZ0ltYWdlc0lkLmluY2x1ZGVzKHBob25nTWF0LnNoaW5pbmVzcy50ZXh0dXJlLmluZGV4KSkge1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9TSElOSU5FU1NfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ3NoaW5pbmVzc0V4cG9uZW50TWFwJ10gPVxuICAgICAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBwaG9uZ01hdC5zaGluaW5lc3MudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHBob25nTWF0LmVtaXNzaXZlKSB7XG4gICAgICAgICAgICBjb25zdCBlbWlzc2l2ZUNvbG9yID0gdGhpcy5fbm9ybWFsaXplQXJyYXlUb0NvY29zQ29sb3IocGhvbmdNYXQuZW1pc3NpdmUudmFsdWUpO1xuICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmVTY2FsZSddID0gcGhvbmdNYXQuZW1pc3NpdmVGYWN0b3IudmFsdWUgKiBlbWlzc2l2ZUNvbG9yWzBdO1xuICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmUnXSA9IGVtaXNzaXZlQ29sb3JbMV07XG4gICAgICAgICAgICBpZiAocGhvbmdNYXQuZW1pc3NpdmUudGV4dHVyZSAhPT0gdW5kZWZpbmVkICYmICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdC5lbWlzc2l2ZS50ZXh0dXJlLmluZGV4KSkge1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9FTUlTU0lWRV9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmVNYXAnXSA9IGdsVEZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBob25nTWF0LmVtaXNzaXZlLnRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHBob25nTWF0LmVtaXNzaXZlRmFjdG9yLnRleHR1cmUgIT09IHVuZGVmaW5lZCAmJiAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMocGhvbmdNYXQuZW1pc3NpdmVGYWN0b3IudGV4dHVyZS5pbmRleCkpIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfRU1JU1NJVkVTQ0FMRV9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmVTY2FsZU1hcCddID1cbiAgICAgICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXQuZW1pc3NpdmVGYWN0b3IudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBkZWZpbmVzWydEQ0NfQVBQX05BTUUnXSA9IGFwcElEO1xuICAgICAgICBjb25zdCBtYXRlcmlhbCA9IG5ldyBjYy5NYXRlcmlhbCgpO1xuICAgICAgICBtYXRlcmlhbC5uYW1lID0gdGhpcy5fZ2V0R2x0ZlhYTmFtZShHbHRmQXNzZXRLaW5kLk1hdGVyaWFsLCBnbFRGTWF0ZXJpYWxJbmRleCk7XG4gICAgICAgIHNldFRlY2huaXF1ZUluZGV4KG1hdGVyaWFsLCB0ZWNoKTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX2VmZmVjdEFzc2V0ID0gZWZmZWN0R2V0dGVyKCdkYjovL2ludGVybmFsL2VmZmVjdHMvdXRpbC9kY2MvaW1wb3J0ZWQtc3BlY3VsYXItZ2xvc3NpbmVzcy5lZmZlY3QnKTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX2RlZmluZXMgPSBbZGVmaW5lc107XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9wcm9wcyA9IFtwcm9wZXJ0aWVzXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX3N0YXRlcyA9IFtzdGF0ZXNdO1xuICAgICAgICByZXR1cm4gbWF0ZXJpYWw7XG4gICAgfVxuXG4gICAgcHJpdmF0ZSBfY29udmVydEJsZW5kZXJQQlJNYXRlcmlhbChcbiAgICAgICAgZ2xURk1hdGVyaWFsOiBNYXRlcmlhbCxcbiAgICAgICAgZ2xURk1hdGVyaWFsSW5kZXg6IG51bWJlcixcbiAgICAgICAgZ2xURkFzc2V0RmluZGVyOiBJR2x0ZkFzc2V0RmluZGVyLFxuICAgICAgICBlZmZlY3RHZXR0ZXI6IChuYW1lOiBzdHJpbmcpID0+IGNjLkVmZmVjdEFzc2V0LFxuICAgICk6IGNjLk1hdGVyaWFsIHwgbnVsbCB7XG4gICAgICAgIGNvbnN0IGRlZmluZXM6IFBhcnRpYWw8Q3JlYXRvclBob25nTWF0ZXJpYWxEZWZpbmVzPiA9IHt9O1xuICAgICAgICBjb25zdCBwcm9wZXJ0aWVzOiBQYXJ0aWFsPENyZWF0b3JQaG9uZ01hdGVyaWFsUHJvcGVydGllcz4gPSB7fTtcbiAgICAgICAgY29uc3Qgc3RhdGVzOiBjYy5NYXRlcmlhbFsnX3N0YXRlcyddWzBdID0ge1xuICAgICAgICAgICAgcmFzdGVyaXplclN0YXRlOiB7fSxcbiAgICAgICAgICAgIGJsZW5kU3RhdGU6IHsgdGFyZ2V0czogW3t9XSB9LFxuICAgICAgICAgICAgZGVwdGhTdGVuY2lsU3RhdGU6IHt9LFxuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IHBob25nTWF0ZXJpYWxDb250YWluZXI6IEZieFN1cmZhY2VQaG9uZ1Byb3BlcnRpZXMgPSBnbFRGTWF0ZXJpYWwuZXh0cmFzWydGQlgtZ2xURi1jb252J10ucmF3LnByb3BlcnRpZXM7XG4gICAgICAgIGRlZmluZXNbJ0RDQ19BUFBfTkFNRSddID0gMjtcbiAgICAgICAgZGVmaW5lc1snSEFTX0VYUE9SVEVEX01FVEFMTElDJ10gPSB0cnVlO1xuICAgICAgICAvLyBiYXNlIGNvbG9yXG4gICAgICAgIGlmIChwaG9uZ01hdGVyaWFsQ29udGFpbmVyLmRpZmZ1c2UpIHtcbiAgICAgICAgICAgIGNvbnN0IGRpZmZ1c2VDb2xvciA9IHRoaXMuX25vcm1hbGl6ZUFycmF5VG9Db2Nvc0NvbG9yKHBob25nTWF0ZXJpYWxDb250YWluZXIuZGlmZnVzZS52YWx1ZSk7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydtYWluQ29sb3InXSA9IGRpZmZ1c2VDb2xvclsxXTsgLy8gcGhvbmdfbWF0LmRpZmZ1c2UudmFsdWU7XG4gICAgICAgICAgICBpZiAoXG4gICAgICAgICAgICAgICAgcGhvbmdNYXRlcmlhbENvbnRhaW5lci5kaWZmdXNlLnRleHR1cmUgIT09IHVuZGVmaW5lZCAmJlxuICAgICAgICAgICAgICAgICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdGVyaWFsQ29udGFpbmVyLmRpZmZ1c2UudGV4dHVyZS5pbmRleClcbiAgICAgICAgICAgICkge1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9BTEJFRE9fTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ21haW5UZXh0dXJlJ10gPVxuICAgICAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLmRpZmZ1c2UudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gbm9ybWFsXG4gICAgICAgIGlmIChcbiAgICAgICAgICAgIHBob25nTWF0ZXJpYWxDb250YWluZXIuYnVtcD8udGV4dHVyZSAhPT0gdW5kZWZpbmVkICYmXG4gICAgICAgICAgICAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMocGhvbmdNYXRlcmlhbENvbnRhaW5lci5idW1wLnRleHR1cmUuaW5kZXgpXG4gICAgICAgICkge1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX05PUk1BTF9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydub3JtYWxNYXAnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXRlcmlhbENvbnRhaW5lci5idW1wLnRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIHJvdWdobmVzc1xuICAgICAgICBpZiAocGhvbmdNYXRlcmlhbENvbnRhaW5lci5zaGluaW5lc3MpIHtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ3NoaW5pbmVzc0V4cG9uZW50J10gPSBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnNoaW5pbmVzcy52YWx1ZTtcbiAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnNoaW5pbmVzcy50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiZcbiAgICAgICAgICAgICAgICAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMocGhvbmdNYXRlcmlhbENvbnRhaW5lci5zaGluaW5lc3MudGV4dHVyZS5pbmRleClcbiAgICAgICAgICAgICkge1xuICAgICAgICAgICAgICAgIC8vIHJvdWdobmVzcyBtYXBcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfU0hJTklORVNTX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydzaGluaW5lc3NFeHBvbmVudE1hcCddID1cbiAgICAgICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXRlcmlhbENvbnRhaW5lci5zaGluaW5lc3MudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHBob25nTWF0ZXJpYWxDb250YWluZXIuZW1pc3NpdmUpIHtcbiAgICAgICAgICAgIGNvbnN0IGVtaXNzaXZlQ29sb3IgPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcihwaG9uZ01hdGVyaWFsQ29udGFpbmVyLmVtaXNzaXZlLnZhbHVlKTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ2VtaXNzaXZlU2NhbGUnXSA9IHBob25nTWF0ZXJpYWxDb250YWluZXIuZW1pc3NpdmVGYWN0b3IudmFsdWUgKiBlbWlzc2l2ZUNvbG9yWzBdO1xuICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmUnXSA9IGVtaXNzaXZlQ29sb3JbMV07XG4gICAgICAgICAgICBpZiAoXG4gICAgICAgICAgICAgICAgcGhvbmdNYXRlcmlhbENvbnRhaW5lci5lbWlzc2l2ZS50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiZcbiAgICAgICAgICAgICAgICAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMocGhvbmdNYXRlcmlhbENvbnRhaW5lci5lbWlzc2l2ZS50ZXh0dXJlLmluZGV4KVxuICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgZGVmaW5lc1snVVNFX0VNSVNTSVZFX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydlbWlzc2l2ZU1hcCddID1cbiAgICAgICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXRlcmlhbENvbnRhaW5lci5lbWlzc2l2ZS50ZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLmVtaXNzaXZlRmFjdG9yLnRleHR1cmUgIT09IHVuZGVmaW5lZCAmJlxuICAgICAgICAgICAgICAgICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdGVyaWFsQ29udGFpbmVyLmVtaXNzaXZlRmFjdG9yLnRleHR1cmUuaW5kZXgpXG4gICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfRU1JU1NJVkVTQ0FMRV9NQVAnXSA9IHRydWU7XG4gICAgICAgICAgICAgICAgcHJvcGVydGllc1snZW1pc3NpdmVTY2FsZU1hcCddID1cbiAgICAgICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXRlcmlhbENvbnRhaW5lci5lbWlzc2l2ZUZhY3Rvci50ZXh0dXJlLmluZGV4LCBjYy5UZXh0dXJlMkQpID8/IHVuZGVmaW5lZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyBtZXRhbGxpY1xuICAgICAgICBpZiAocGhvbmdNYXRlcmlhbENvbnRhaW5lci5yZWZsZWN0aW9uRmFjdG9yKSB7XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydtZXRhbGxpYyddID0gcGhvbmdNYXRlcmlhbENvbnRhaW5lci5yZWZsZWN0aW9uRmFjdG9yLnZhbHVlO1xuICAgICAgICAgICAgaWYgKFxuICAgICAgICAgICAgICAgIHBob25nTWF0ZXJpYWxDb250YWluZXIucmVmbGVjdGlvbkZhY3Rvci50ZXh0dXJlICE9PSB1bmRlZmluZWQgJiZcbiAgICAgICAgICAgICAgICAhdGhpcy5mYnhNaXNzaW5nSW1hZ2VzSWQuaW5jbHVkZXMocGhvbmdNYXRlcmlhbENvbnRhaW5lci5yZWZsZWN0aW9uRmFjdG9yLnRleHR1cmUuaW5kZXgpXG4gICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfTUVUQUxMSUNfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ21ldGFsbGljTWFwJ10gPVxuICAgICAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnJlZmxlY3Rpb25GYWN0b3IudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gc3BlY3VsYXJcbiAgICAgICAgaWYgKHBob25nTWF0ZXJpYWxDb250YWluZXIuc3BlY3VsYXJGYWN0b3IpIHtcbiAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnNwZWN1bGFyRmFjdG9yLnRleHR1cmUgIT09IHVuZGVmaW5lZCAmJlxuICAgICAgICAgICAgICAgICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnNwZWN1bGFyRmFjdG9yLnRleHR1cmUuaW5kZXgpXG4gICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfU1BFQ1VMQVJfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ3NwZWN1bGFyTWFwJ10gPVxuICAgICAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnNwZWN1bGFyRmFjdG9yLnRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydzcGVjdWxhckZhY3RvciddID0gcGhvbmdNYXRlcmlhbENvbnRhaW5lci5zcGVjdWxhckZhY3Rvci52YWx1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnRyYW5zcGFyZW5jeUZhY3Rvcikge1xuICAgICAgICAgICAgaWYgKFxuICAgICAgICAgICAgICAgIHBob25nTWF0ZXJpYWxDb250YWluZXIudHJhbnNwYXJlbmN5RmFjdG9yLnRleHR1cmUgIT09IHVuZGVmaW5lZCAmJlxuICAgICAgICAgICAgICAgICF0aGlzLmZieE1pc3NpbmdJbWFnZXNJZC5pbmNsdWRlcyhwaG9uZ01hdGVyaWFsQ29udGFpbmVyLnRyYW5zcGFyZW5jeUZhY3Rvci50ZXh0dXJlLmluZGV4KVxuICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgZGVmaW5lc1snVVNFX0FMUEhBX1RFU1QnXSA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9UUkFOU1BBUkVOQ1lfTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ3RyYW5zcGFyZW5jeU1hcCddID1cbiAgICAgICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgcGhvbmdNYXRlcmlhbENvbnRhaW5lci50cmFuc3BhcmVuY3lGYWN0b3IudGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHByb3BlcnRpZXNbJ3RyYW5zcGFyZW5jeUZhY3RvciddID0gcGhvbmdNYXRlcmlhbENvbnRhaW5lci50cmFuc3BhcmVuY3lGYWN0b3IudmFsdWU7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbWF0ZXJpYWwgPSBuZXcgY2MuTWF0ZXJpYWwoKTtcbiAgICAgICAgbWF0ZXJpYWwubmFtZSA9IHRoaXMuX2dldEdsdGZYWE5hbWUoR2x0ZkFzc2V0S2luZC5NYXRlcmlhbCwgZ2xURk1hdGVyaWFsSW5kZXgpO1xuXG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9lZmZlY3RBc3NldCA9IGVmZmVjdEdldHRlcignZGI6Ly9pbnRlcm5hbC9lZmZlY3RzL3V0aWwvZGNjL2ltcG9ydGVkLXNwZWN1bGFyLWdsb3NzaW5lc3MuZWZmZWN0Jyk7XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9kZWZpbmVzID0gW2RlZmluZXNdO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fcHJvcHMgPSBbcHJvcGVydGllc107XG4gICAgICAgIC8vIEB0cy1pZ25vcmUgVFMyNDQ1XG4gICAgICAgIG1hdGVyaWFsLl9zdGF0ZXMgPSBbc3RhdGVzXTtcbiAgICAgICAgcmV0dXJuIG1hdGVyaWFsO1xuICAgIH1cbiAgICBwcml2YXRlIF9jb252ZXJ0R2x0ZlBiclNwZWN1bGFyR2xvc3NpbmVzcyhcbiAgICAgICAgZ2xURk1hdGVyaWFsOiBNYXRlcmlhbCxcbiAgICAgICAgZ2xURk1hdGVyaWFsSW5kZXg6IG51bWJlcixcbiAgICAgICAgZ2xURkFzc2V0RmluZGVyOiBJR2x0ZkFzc2V0RmluZGVyLFxuICAgICAgICBlZmZlY3RHZXR0ZXI6IChuYW1lOiBzdHJpbmcpID0+IGNjLkVmZmVjdEFzc2V0LFxuICAgICAgICBkZXB0aFdyaXRlSW5BbHBoYU1vZGVCbGVuZDogYm9vbGVhbixcbiAgICApOiBjYy5NYXRlcmlhbCB8IG51bGwge1xuICAgICAgICBjb25zdCBkZWZpbmVzOiBQYXJ0aWFsPENyZWF0b3JQaG9uZ01hdGVyaWFsRGVmaW5lcz4gPSB7fTtcbiAgICAgICAgY29uc3QgcHJvcGVydGllczogUGFydGlhbDxDcmVhdG9yUGhvbmdNYXRlcmlhbFByb3BlcnRpZXM+ID0ge307XG4gICAgICAgIGNvbnN0IHN0YXRlczogY2MuTWF0ZXJpYWxbJ19zdGF0ZXMnXVswXSA9IHtcbiAgICAgICAgICAgIHJhc3Rlcml6ZXJTdGF0ZToge30sXG4gICAgICAgICAgICBibGVuZFN0YXRlOiB7IHRhcmdldHM6IFt7fV0gfSxcbiAgICAgICAgICAgIGRlcHRoU3RlbmNpbFN0YXRlOiB7fSxcbiAgICAgICAgfTtcblxuICAgICAgICBjb25zdCBnbHRmU3BlY3VsYXJHbG9zc2luZXNzID0gZ2xURk1hdGVyaWFsLmV4dGVuc2lvbnMuS0hSX21hdGVyaWFsc19wYnJTcGVjdWxhckdsb3NzaW5lc3M7XG4gICAgICAgIGRlZmluZXNbJ0RDQ19BUFBfTkFNRSddID0gNDtcbiAgICAgICAgLy8gYmFzZSBjb2xvclxuICAgICAgICBpZiAoZ2x0ZlNwZWN1bGFyR2xvc3NpbmVzcy5kaWZmdXNlRmFjdG9yKSB7XG4gICAgICAgICAgICBjb25zdCBkaWZmdXNlQ29sb3IgPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcihnbHRmU3BlY3VsYXJHbG9zc2luZXNzLmRpZmZ1c2VGYWN0b3IpO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbWFpbkNvbG9yJ10gPSBkaWZmdXNlQ29sb3JbMV07IC8vIHBob25nX21hdC5kaWZmdXNlLnZhbHVlO1xuICAgICAgICB9XG4gICAgICAgIGlmIChnbHRmU3BlY3VsYXJHbG9zc2luZXNzLmRpZmZ1c2VUZXh0dXJlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9BTEJFRE9fTUFQJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snbWFpblRleHR1cmUnXSA9XG4gICAgICAgICAgICAgICAgZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgZ2x0ZlNwZWN1bGFyR2xvc3NpbmVzcy5kaWZmdXNlVGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKSA/PyB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gc3BlY3VsYXJcbiAgICAgICAgaWYgKGdsdGZTcGVjdWxhckdsb3NzaW5lc3Muc3BlY3VsYXJGYWN0b3IpIHtcbiAgICAgICAgICAgIGNvbnN0IHNwZWN1bGFyQ29sb3IgPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcihnbHRmU3BlY3VsYXJHbG9zc2luZXNzLnNwZWN1bGFyRmFjdG9yKTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ3NwZWN1bGFyQ29sb3InXSA9IHNwZWN1bGFyQ29sb3JbMV07XG4gICAgICAgIH1cblxuICAgICAgICAvLyBnbG9zc2luZXNzXG4gICAgICAgIGlmIChnbHRmU3BlY3VsYXJHbG9zc2luZXNzLmdsb3NzaW5lc3NGYWN0b3IpIHtcbiAgICAgICAgICAgIGRlZmluZXNbJ0hBU19FWFBPUlRFRF9HTE9TU0lORVNTJ10gPSB0cnVlO1xuICAgICAgICAgICAgcHJvcGVydGllc1snZ2xvc3NpbmVzcyddID0gZ2x0ZlNwZWN1bGFyR2xvc3NpbmVzcy5nbG9zc2luZXNzRmFjdG9yO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGdsdGZTcGVjdWxhckdsb3NzaW5lc3Muc3BlY3VsYXJHbG9zc2luZXNzVGV4dHVyZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBkZWZpbmVzWydIQVNfRVhQT1JURURfR0xPU1NJTkVTUyddID0gdHJ1ZTtcbiAgICAgICAgICAgIGRlZmluZXNbJ1VTRV9TUEVDVUxBUl9HTE9TU0lORVNTX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ3NwZWN1bGFyR2xvc3NpbmVzc01hcCddID1cbiAgICAgICAgICAgICAgICBnbFRGQXNzZXRGaW5kZXIuZmluZCgndGV4dHVyZXMnLCBnbHRmU3BlY3VsYXJHbG9zc2luZXNzLnNwZWN1bGFyR2xvc3NpbmVzc1RleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCkgPz8gdW5kZWZpbmVkO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGdsVEZNYXRlcmlhbC5ub3JtYWxUZXh0dXJlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIGNvbnN0IHBick5vcm1hbFRleHR1cmUgPSBnbFRGTWF0ZXJpYWwubm9ybWFsVGV4dHVyZTtcbiAgICAgICAgICAgIGlmIChwYnJOb3JtYWxUZXh0dXJlLmluZGV4ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfTk9STUFMX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydub3JtYWxNYXAnXSA9IGdsVEZBc3NldEZpbmRlci5maW5kKCd0ZXh0dXJlcycsIHBick5vcm1hbFRleHR1cmUuaW5kZXgsIGNjLlRleHR1cmUyRCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGdsVEZNYXRlcmlhbC5lbWlzc2l2ZVRleHR1cmUgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgZGVmaW5lc1snVVNFX0VNSVNTSVZFX01BUCddID0gdHJ1ZTtcbiAgICAgICAgICAgIGlmIChnbFRGTWF0ZXJpYWwuZW1pc3NpdmVUZXh0dXJlLnRleENvb3JkKSB7XG4gICAgICAgICAgICAgICAgZGVmaW5lc1snRU1JU1NJVkVfVVYnXSA9ICd2X3V2MSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwcm9wZXJ0aWVzWydlbWlzc2l2ZU1hcCddID0gZ2xURkFzc2V0RmluZGVyLmZpbmQoJ3RleHR1cmVzJywgZ2xURk1hdGVyaWFsLmVtaXNzaXZlVGV4dHVyZS5pbmRleCwgY2MuVGV4dHVyZTJEKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChnbFRGTWF0ZXJpYWwuZW1pc3NpdmVGYWN0b3IgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgY29uc3QgdiA9IGdsVEZNYXRlcmlhbC5lbWlzc2l2ZUZhY3RvcjtcbiAgICAgICAgICAgIHByb3BlcnRpZXNbJ2VtaXNzaXZlJ10gPSB0aGlzLl9ub3JtYWxpemVBcnJheVRvQ29jb3NDb2xvcih2KVsxXTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChnbFRGTWF0ZXJpYWwuZG91YmxlU2lkZWQpIHtcbiAgICAgICAgICAgIHN0YXRlcy5yYXN0ZXJpemVyU3RhdGUhLmN1bGxNb2RlID0gZ2Z4LkN1bGxNb2RlLk5PTkU7XG4gICAgICAgIH1cbiAgICAgICAgc3dpdGNoIChnbFRGTWF0ZXJpYWwuYWxwaGFNb2RlKSB7XG4gICAgICAgICAgICBjYXNlICdCTEVORCc6IHtcbiAgICAgICAgICAgICAgICBjb25zdCBibGVuZFN0YXRlID0gc3RhdGVzLmJsZW5kU3RhdGUhLnRhcmdldHMhWzBdO1xuICAgICAgICAgICAgICAgIGJsZW5kU3RhdGUuYmxlbmQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGJsZW5kU3RhdGUuYmxlbmRTcmMgPSBnZnguQmxlbmRGYWN0b3IuU1JDX0FMUEhBO1xuICAgICAgICAgICAgICAgIGJsZW5kU3RhdGUuYmxlbmREc3QgPSBnZnguQmxlbmRGYWN0b3IuT05FX01JTlVTX1NSQ19BTFBIQTtcbiAgICAgICAgICAgICAgICBibGVuZFN0YXRlLmJsZW5kRHN0QWxwaGEgPSBnZnguQmxlbmRGYWN0b3IuT05FX01JTlVTX1NSQ19BTFBIQTtcbiAgICAgICAgICAgICAgICBzdGF0ZXMuZGVwdGhTdGVuY2lsU3RhdGUhLmRlcHRoV3JpdGUgPSBkZXB0aFdyaXRlSW5BbHBoYU1vZGVCbGVuZDtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhc2UgJ01BU0snOiB7XG4gICAgICAgICAgICAgICAgY29uc3QgYWxwaGFDdXRvZmYgPSBnbFRGTWF0ZXJpYWwuYWxwaGFDdXRvZmYgPT09IHVuZGVmaW5lZCA/IDAuNSA6IGdsVEZNYXRlcmlhbC5hbHBoYUN1dG9mZjtcbiAgICAgICAgICAgICAgICBkZWZpbmVzWydVU0VfQUxQSEFfVEVTVCddID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBwcm9wZXJ0aWVzWydhbHBoYVRocmVzaG9sZCddID0gYWxwaGFDdXRvZmY7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXNlICdPUEFRVUUnOlxuICAgICAgICAgICAgY2FzZSB1bmRlZmluZWQ6XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIHRoaXMuX2xvZ2dlcihHbHRmQ29udmVydGVyLkxvZ0xldmVsLldhcm5pbmcsIEdsdGZDb252ZXJ0ZXIuQ29udmVydGVyRXJyb3IuVW5zdXBwb3J0ZWRBbHBoYU1vZGUsIHtcbiAgICAgICAgICAgICAgICAgICAgbW9kZTogZ2xURk1hdGVyaWFsLmFscGhhTW9kZSxcbiAgICAgICAgICAgICAgICAgICAgbWF0ZXJpYWw6IGdsVEZNYXRlcmlhbEluZGV4LFxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgbWF0ZXJpYWwgPSBuZXcgY2MuTWF0ZXJpYWwoKTtcbiAgICAgICAgbWF0ZXJpYWwubmFtZSA9IHRoaXMuX2dldEdsdGZYWE5hbWUoR2x0ZkFzc2V0S2luZC5NYXRlcmlhbCwgZ2xURk1hdGVyaWFsSW5kZXgpO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fZWZmZWN0QXNzZXQgPSBlZmZlY3RHZXR0ZXIoJ2RiOi8vaW50ZXJuYWwvZWZmZWN0cy91dGlsL2RjYy9pbXBvcnRlZC1zcGVjdWxhci1nbG9zc2luZXNzLmVmZmVjdCcpO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fZGVmaW5lcyA9IFtkZWZpbmVzXTtcbiAgICAgICAgLy8gQHRzLWlnbm9yZSBUUzI0NDVcbiAgICAgICAgbWF0ZXJpYWwuX3Byb3BzID0gW3Byb3BlcnRpZXNdO1xuICAgICAgICAvLyBAdHMtaWdub3JlIFRTMjQ0NVxuICAgICAgICBtYXRlcmlhbC5fc3RhdGVzID0gW3N0YXRlc107XG4gICAgICAgIHJldHVybiBtYXRlcmlhbDtcbiAgICB9XG5cbiAgICBwcml2YXRlIF9raHJUZXh0dXJlVHJhbnNmb3JtVG9UaWxpbmcoa2hyVGV4dHVyZVRyYW5zZm9ybTogeyBzY2FsZT86IFtudW1iZXIsIG51bWJlcl07IG9mZnNldD86IFtudW1iZXIsIG51bWJlcl0gfSkge1xuICAgICAgICBjb25zdCByZXN1bHQgPSBuZXcgVmVjNCgxLCAxLCAwLCAwKTtcbiAgICAgICAgaWYgKGtoclRleHR1cmVUcmFuc2Zvcm0uc2NhbGUpIHtcbiAgICAgICAgICAgIHJlc3VsdC54ID0ga2hyVGV4dHVyZVRyYW5zZm9ybS5zY2FsZVswXTtcbiAgICAgICAgICAgIHJlc3VsdC55ID0ga2hyVGV4dHVyZVRyYW5zZm9ybS5zY2FsZVsxXTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoa2hyVGV4dHVyZVRyYW5zZm9ybS5vZmZzZXQpIHtcbiAgICAgICAgICAgIHJlc3VsdC56ID0ga2hyVGV4dHVyZVRyYW5zZm9ybS5vZmZzZXRbMF07XG4gICAgICAgICAgICByZXN1bHQudyA9IGtoclRleHR1cmVUcmFuc2Zvcm0ub2Zmc2V0WzFdO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxufVxuXG5pbnRlcmZhY2UgS0hSVGV4dHVyZVRyYW5zZm9ybUV4dGVuc2lvbiB7XG4gICAgc2NhbGU/OiBbbnVtYmVyLCBudW1iZXJdO1xuICAgIG9mZnNldD86IFtudW1iZXIsIG51bWJlcl07XG59XG5cbmZ1bmN0aW9uIGhhc0tIUlRleHR1cmVUcmFuc2Zvcm1FeHRlbnNpb24ob2JqOiB7IGV4dGVuc2lvbnM/OiB1bmtub3duIH0pOiBvYmogaXMge1xuICAgIGV4dGVuc2lvbnM6IHtcbiAgICAgICAgS0hSX3RleHR1cmVfdHJhbnNmb3JtOiBLSFJUZXh0dXJlVHJhbnNmb3JtRXh0ZW5zaW9uO1xuICAgIH07XG59IHtcbiAgICBjb25zdCB7IGV4dGVuc2lvbnMgfSA9IG9iajtcbiAgICByZXR1cm4gKFxuICAgICAgICB0eXBlb2YgZXh0ZW5zaW9ucyA9PT0gJ29iamVjdCcgJiZcbiAgICAgICAgZXh0ZW5zaW9ucyAhPT0gbnVsbCAmJlxuICAgICAgICB0eXBlb2YgKGV4dGVuc2lvbnMgYXMgeyBLSFJfdGV4dHVyZV90cmFuc2Zvcm0/OiB1bmtub3duIH0pWydLSFJfdGV4dHVyZV90cmFuc2Zvcm0nXSA9PT0gJ29iamVjdCdcbiAgICApO1xufVxuZnVuY3Rpb24gc2V0VGVjaG5pcXVlSW5kZXgobWF0ZXJpYWw6IGNjLk1hdGVyaWFsLCBpbmRleDogbnVtYmVyKSB7XG4gICAgLy8gQHRzLWV4cGVjdC1lcnJvciBUT0RPOiBmaXggdHlwZVxuICAgIG1hdGVyaWFsLl90ZWNoSWR4ID0gaW5kZXg7XG59XG5leHBvcnQgbmFtZXNwYWNlIEdsdGZDb252ZXJ0ZXIge1xuICAgIGV4cG9ydCBpbnRlcmZhY2UgT3B0aW9ucyB7XG4gICAgICAgIGxvZ2dlcj86IExvZ2dlcjtcbiAgICAgICAgdXNlckRhdGE/OiBPbWl0PEdsVEZVc2VyRGF0YSwgJ2ltYWdlTWV0YXMnPjtcbiAgICAgICAgcHJvbW90ZVNpbmdsZVJvb3ROb2RlPzogYm9vbGVhbjtcbiAgICAgICAgZ2VuZXJhdGVMaWdodG1hcFVWTm9kZT86IGJvb2xlYW47XG4gICAgfVxuXG4gICAgZXhwb3J0IHR5cGUgTG9nZ2VyID0gPEVycm9yVHlwZSBleHRlbmRzIENvbnZlcnRlckVycm9yPihcbiAgICAgICAgbGV2ZWw6IExvZ0xldmVsLFxuICAgICAgICBlcnJvcjogRXJyb3JUeXBlLFxuICAgICAgICBhcmdzOiBDb252ZXJ0ZXJFcnJvckFyZ3VtZW50Rm9ybWF0W0Vycm9yVHlwZV0sXG4gICAgKSA9PiB2b2lkO1xuXG4gICAgZXhwb3J0IGVudW0gTG9nTGV2ZWwge1xuICAgICAgICBJbmZvLFxuICAgICAgICBXYXJuaW5nLFxuICAgICAgICBFcnJvcixcbiAgICAgICAgRGVidWcsXG4gICAgfVxuXG4gICAgZXhwb3J0IGVudW0gQ29udmVydGVyRXJyb3Ige1xuICAgICAgICAvKipcbiAgICAgICAgICogZ2xUZiByZXF1aXJlcyB0aGF0IHNraW4gam9pbnRzIG11c3QgZXhpc3RzIGluIHNhbWUgc2NlbmUgYXMgbm9kZSByZWZlcmVuY2VzIGl0LlxuICAgICAgICAgKi9cbiAgICAgICAgUmVmZXJlbmNlU2tpbkluRGlmZmVyZW50U2NlbmUsXG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIFNwZWNpZmllZCBhbHBoYSBtb2RlIGlzIG5vdCBzdXBwb3J0ZWQgY3VycmVudGx5LlxuICAgICAgICAgKi9cbiAgICAgICAgVW5zdXBwb3J0ZWRBbHBoYU1vZGUsXG5cbiAgICAgICAgLyoqXG4gICAgICAgICAqIFVuc3VwcG9ydGVkIHRleHR1cmUgcGFyYW1ldGVyLlxuICAgICAgICAgKi9cbiAgICAgICAgVW5zdXBwb3J0ZWRUZXh0dXJlUGFyYW1ldGVyLFxuXG4gICAgICAgIC8qKlxuICAgICAgICAgKiBVbnN1cHBvcnRlZCBjaGFubmVsIHBhdGguXG4gICAgICAgICAqL1xuICAgICAgICBVbnN1cHBvcnRlZENoYW5uZWxQYXRoLFxuXG4gICAgICAgIERpc2FsbG93Q3ViaWNTcGxpbmVDaGFubmVsU3BsaXQsXG5cbiAgICAgICAgRmFpbGVkVG9DYWxjdWxhdGVUYW5nZW50cyxcblxuICAgICAgICAvKipcbiAgICAgICAgICogQWxsIHRhcmdldHMgb2YgdGhlIHNwZWNpZmllZCBzdWItbWVzaCBhcmUgemVyby1kaXNwbGFjZWQuXG4gICAgICAgICAqL1xuICAgICAgICBFbXB0eU1vcnBoLFxuXG4gICAgICAgIFVuc3VwcG9ydGVkRXh0ZW5zaW9uLFxuICAgIH1cblxuICAgIGV4cG9ydCBpbnRlcmZhY2UgQ29udmVydGVyRXJyb3JBcmd1bWVudEZvcm1hdCB7XG4gICAgICAgIFtDb252ZXJ0ZXJFcnJvci5VbnN1cHBvcnRlZEV4dGVuc2lvbl06IHtcbiAgICAgICAgICAgIG5hbWU6IHN0cmluZztcbiAgICAgICAgICAgIHJlcXVpcmVkPzogYm9vbGVhbjtcbiAgICAgICAgfTtcblxuICAgICAgICBbQ29udmVydGVyRXJyb3IuUmVmZXJlbmNlU2tpbkluRGlmZmVyZW50U2NlbmVdOiB7XG4gICAgICAgICAgICBza2luOiBudW1iZXI7XG4gICAgICAgICAgICBub2RlOiBudW1iZXI7XG4gICAgICAgIH07XG5cbiAgICAgICAgW0NvbnZlcnRlckVycm9yLlVuc3VwcG9ydGVkQWxwaGFNb2RlXToge1xuICAgICAgICAgICAgbW9kZTogc3RyaW5nO1xuICAgICAgICAgICAgbWF0ZXJpYWw6IG51bWJlcjtcbiAgICAgICAgfTtcblxuICAgICAgICBbQ29udmVydGVyRXJyb3IuVW5zdXBwb3J0ZWRUZXh0dXJlUGFyYW1ldGVyXToge1xuICAgICAgICAgICAgdHlwZTogJ21pbkZpbHRlcicgfCAnbWFnRmlsdGVyJyB8ICd3cmFwTW9kZSc7XG4gICAgICAgICAgICB2YWx1ZTogbnVtYmVyO1xuICAgICAgICAgICAgZmFsbGJhY2s/OiBudW1iZXI7XG4gICAgICAgICAgICB0ZXh0dXJlOiBudW1iZXI7XG4gICAgICAgICAgICBzYW1wbGVyOiBudW1iZXI7XG4gICAgICAgIH07XG5cbiAgICAgICAgW0NvbnZlcnRlckVycm9yLlVuc3VwcG9ydGVkQ2hhbm5lbFBhdGhdOiB7XG4gICAgICAgICAgICBjaGFubmVsOiBudW1iZXI7XG4gICAgICAgICAgICBhbmltYXRpb246IG51bWJlcjtcbiAgICAgICAgICAgIHBhdGg6IHN0cmluZztcbiAgICAgICAgfTtcblxuICAgICAgICBbQ29udmVydGVyRXJyb3IuRGlzYWxsb3dDdWJpY1NwbGluZUNoYW5uZWxTcGxpdF06IHtcbiAgICAgICAgICAgIGNoYW5uZWw6IG51bWJlcjtcbiAgICAgICAgICAgIGFuaW1hdGlvbjogbnVtYmVyO1xuICAgICAgICB9O1xuXG4gICAgICAgIFtDb252ZXJ0ZXJFcnJvci5GYWlsZWRUb0NhbGN1bGF0ZVRhbmdlbnRzXToge1xuICAgICAgICAgICAgcmVhc29uOiAnbm9ybWFsJyB8ICd1dic7XG4gICAgICAgICAgICBwcmltaXRpdmU6IG51bWJlcjtcbiAgICAgICAgICAgIG1lc2g6IG51bWJlcjtcbiAgICAgICAgfTtcblxuICAgICAgICBbQ29udmVydGVyRXJyb3IuRW1wdHlNb3JwaF06IHtcbiAgICAgICAgICAgIG1lc2g6IG51bWJlcjtcbiAgICAgICAgICAgIHByaW1pdGl2ZTogbnVtYmVyO1xuICAgICAgICB9O1xuICAgIH1cbn1cblxuaW50ZXJmYWNlIFBhcnNlZEFuZEJ1ZmZlclJlc29sdmVkR2xUZiB7XG4gICAgLyoqXG4gICAgICogVGhlIHBhcnNlZCBnbFRGIGRvY3VtZW50LlxuICAgICAqL1xuICAgIGdsVEY6IEdsVGY7XG5cbiAgICAvKipcbiAgICAgKiBCdWZmZXJzIG9mIHRoaXMgZ2xURiByZWZlcmVuY2VkLlxuICAgICAqL1xuICAgIGJ1ZmZlcnM6IFJlc29sdmVkQnVmZmVyW107XG59XG5cbi8qKlxuICogRWl0aGVyIGJ1ZmZlciBpdHNlbGYgb3IgZnVsbCBwYXRoIHRvIGV4dGVybmFsIGJ1ZmZlciBmaWxlLlxuICovXG50eXBlIFJlc29sdmVkQnVmZmVyID0gc3RyaW5nIHwgQnVmZmVyO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcmVhZEdsdGYoZ2x0ZkZpbGVQYXRoOiBzdHJpbmcpOiBQcm9taXNlPFBhcnNlZEFuZEJ1ZmZlclJlc29sdmVkR2xUZj4ge1xuICAgIHJldHVybiBwYXRoLmV4dG5hbWUoZ2x0ZkZpbGVQYXRoKSA9PT0gJy5nbGInID8gYXdhaXQgcmVhZEdsYihnbHRmRmlsZVBhdGgpIDogYXdhaXQgcmVhZEdsdGZKc29uKGdsdGZGaWxlUGF0aCk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRHbHRmSnNvbihwYXRoOiBzdHJpbmcpOiBQcm9taXNlPFBhcnNlZEFuZEJ1ZmZlclJlc29sdmVkR2xUZj4ge1xuICAgIGNvbnN0IGdsVEYgPSAoYXdhaXQgZnMucmVhZEpTT04ocGF0aCkpIGFzIEdsVGY7XG4gICAgY29uc3QgcmVzb2x2ZWRCdWZmZXJzID0gIWdsVEYuYnVmZmVyc1xuICAgICAgICA/IFtdXG4gICAgICAgIDogZ2xURi5idWZmZXJzLm1hcCgoZ2xURkJ1ZmZlcjogYW55KSA9PiB7XG4gICAgICAgICAgICBpZiAoZ2xURkJ1ZmZlci51cmkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzb2x2ZUJ1ZmZlclVyaShwYXRoLCBnbFRGQnVmZmVyLnVyaSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHJldHVybiBCdWZmZXIuYWxsb2MoMCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIHJldHVybiB7IGdsVEYsIGJ1ZmZlcnM6IHJlc29sdmVkQnVmZmVycyB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkR2xiKHBhdGg6IHN0cmluZyk6IFByb21pc2U8UGFyc2VkQW5kQnVmZmVyUmVzb2x2ZWRHbFRmPiB7XG4gICAgY29uc3QgYmFkR0xCRm9ybWF0ID0gKCk6IG5ldmVyID0+IHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdCYWQgZ2xiIGZvcm1hdC4nKTtcbiAgICB9O1xuXG4gICAgY29uc3QgZ2xiID0gYXdhaXQgZnMucmVhZEZpbGUocGF0aCk7XG4gICAgaWYgKGdsYi5sZW5ndGggPCAxMikge1xuICAgICAgICByZXR1cm4gYmFkR0xCRm9ybWF0KCk7XG4gICAgfVxuXG4gICAgY29uc3QgbWFnaWMgPSBnbGIucmVhZFVJbnQzMkxFKDApO1xuICAgIGlmIChtYWdpYyAhPT0gMHg0NjU0NmM2Nykge1xuICAgICAgICByZXR1cm4gYmFkR0xCRm9ybWF0KCk7XG4gICAgfVxuXG4gICAgY29uc3QgQ2h1bmtUeXBlSnNvbiA9IDB4NGU0ZjUzNGE7XG4gICAgY29uc3QgQ2h1bmtUeXBlQmluID0gMHgwMDRlNDk0MjtcbiAgICBjb25zdCB2ZXJzaW9uID0gZ2xiLnJlYWRVSW50MzJMRSg0KTtcbiAgICBjb25zdCBsZW5ndGggPSBnbGIucmVhZFVJbnQzMkxFKDgpO1xuICAgIGxldCBnbFRGOiBHbFRmIHwgdW5kZWZpbmVkO1xuICAgIGxldCBlbWJlZGRlZEJpbmFyeUJ1ZmZlcjogQnVmZmVyIHwgdW5kZWZpbmVkO1xuICAgIGZvciAobGV0IGlDaHVuayA9IDAsIG9mZnNldCA9IDEyOyBvZmZzZXQgKyA4IDw9IGdsYi5sZW5ndGg7ICsraUNodW5rKSB7XG4gICAgICAgIGNvbnN0IGNodW5rTGVuZ3RoID0gZ2xiLnJlYWRVSW50MzJMRShvZmZzZXQpO1xuICAgICAgICBvZmZzZXQgKz0gNDtcbiAgICAgICAgY29uc3QgY2h1bmtUeXBlID0gZ2xiLnJlYWRVSW50MzJMRShvZmZzZXQpO1xuICAgICAgICBvZmZzZXQgKz0gNDtcbiAgICAgICAgaWYgKG9mZnNldCArIGNodW5rTGVuZ3RoID4gZ2xiLmxlbmd0aCkge1xuICAgICAgICAgICAgcmV0dXJuIGJhZEdMQkZvcm1hdCgpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHBheWxvYWQgPSBCdWZmZXIuZnJvbShnbGIuYnVmZmVyLCBvZmZzZXQsIGNodW5rTGVuZ3RoKTtcbiAgICAgICAgb2Zmc2V0ICs9IGNodW5rTGVuZ3RoO1xuICAgICAgICBpZiAoaUNodW5rID09PSAwKSB7XG4gICAgICAgICAgICBpZiAoY2h1bmtUeXBlICE9PSBDaHVua1R5cGVKc29uKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGJhZEdMQkZvcm1hdCgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZ2xURkpzb24gPSBuZXcgVGV4dERlY29kZXIoJ3V0Zi04JykuZGVjb2RlKHBheWxvYWQpO1xuICAgICAgICAgICAgZ2xURiA9IEpTT04ucGFyc2UoZ2xURkpzb24pIGFzIEdsVGY7XG4gICAgICAgIH0gZWxzZSBpZiAoY2h1bmtUeXBlID09PSBDaHVua1R5cGVCaW4pIHtcbiAgICAgICAgICAgIC8vIFRPRE86IFNob3VsZCB3ZSBjb3B5P1xuICAgICAgICAgICAgLy8gZW1iZWRkZWRCaW5hcnlCdWZmZXIgPSBwYXlsb2FkLnNsaWNlKCk7XG4gICAgICAgICAgICBlbWJlZGRlZEJpbmFyeUJ1ZmZlciA9IHBheWxvYWQ7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIWdsVEYpIHtcbiAgICAgICAgcmV0dXJuIGJhZEdMQkZvcm1hdCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHJlc29sdmVkQnVmZmVycyA9ICFnbFRGLmJ1ZmZlcnNcbiAgICAgICAgICAgID8gW11cbiAgICAgICAgICAgIDogZ2xURi5idWZmZXJzLm1hcCgoZ2xURkJ1ZmZlcjogYW55LCBnbFRGQnVmZmVySW5kZXg6IGFueSkgPT4ge1xuICAgICAgICAgICAgICAgIGlmIChnbFRGQnVmZmVyLnVyaSkge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gcmVzb2x2ZUJ1ZmZlclVyaShwYXRoLCBnbFRGQnVmZmVyLnVyaSk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIGlmIChnbFRGQnVmZmVySW5kZXggPT09IDAgJiYgZW1iZWRkZWRCaW5hcnlCdWZmZXIpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGVtYmVkZGVkQmluYXJ5QnVmZmVyO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBCdWZmZXIuYWxsb2MoMCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiB7IGdsVEYsIGJ1ZmZlcnM6IHJlc29sdmVkQnVmZmVycyB9O1xuICAgIH1cbn1cblxuZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlclVyaShnbFRGRmlsZVBhdGg6IHN0cmluZywgdXJpOiBzdHJpbmcpOiBSZXNvbHZlZEJ1ZmZlciB7XG4gICAgY29uc3QgZGF0YVVSSSA9IERhdGFVUkkucGFyc2UodXJpKTtcbiAgICBpZiAoIWRhdGFVUkkpIHtcbiAgICAgICAgY29uc3QgYnVmZmVyUGF0aCA9IHBhdGgucmVzb2x2ZShwYXRoLmRpcm5hbWUoZ2xURkZpbGVQYXRoKSwgdXJpKTtcbiAgICAgICAgcmV0dXJuIGJ1ZmZlclBhdGg7XG4gICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIEJ1ZmZlci5mcm9tKHJlc29sdmVCdWZmZXJEYXRhVVJJKGRhdGFVUkkpKTtcbiAgICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc0RhdGFVcmkodXJpOiBzdHJpbmcpIHtcbiAgICByZXR1cm4gdXJpLnN0YXJ0c1dpdGgoJ2RhdGE6Jyk7XG59XG5cbmV4cG9ydCBjbGFzcyBCdWZmZXJCbG9iIHtcbiAgICBwcml2YXRlIF9hcnJheUJ1ZmZlck9yUGFkZGluZ3M6IChVaW50OEFycmF5IHwgQXJyYXlCdWZmZXIgfCBudW1iZXIpW10gPSBbXTtcbiAgICBwcml2YXRlIF9sZW5ndGggPSAwO1xuXG4gICAgcHVibGljIHNldE5leHRBbGlnbm1lbnQoYWxpZ246IG51bWJlcikge1xuICAgICAgICBpZiAoYWxpZ24gIT09IDApIHtcbiAgICAgICAgICAgIGNvbnN0IHJlbWFpbmRlciA9IHRoaXMuX2xlbmd0aCAlIGFsaWduO1xuICAgICAgICAgICAgaWYgKHJlbWFpbmRlciAhPT0gMCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHBhZGRpbmcgPSBhbGlnbiAtIHJlbWFpbmRlcjtcbiAgICAgICAgICAgICAgICB0aGlzLl9hcnJheUJ1ZmZlck9yUGFkZGluZ3MucHVzaChwYWRkaW5nKTtcbiAgICAgICAgICAgICAgICB0aGlzLl9sZW5ndGggKz0gcGFkZGluZztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIHB1YmxpYyBhZGRCdWZmZXIoYXJyYXlCdWZmZXI6IEFycmF5QnVmZmVyIHwgVWludDhBcnJheSkge1xuICAgICAgICBjb25zdCByZXN1bHQgPSB0aGlzLl9sZW5ndGg7XG4gICAgICAgIHRoaXMuX2FycmF5QnVmZmVyT3JQYWRkaW5ncy5wdXNoKGFycmF5QnVmZmVyKTtcbiAgICAgICAgdGhpcy5fbGVuZ3RoICs9IGFycmF5QnVmZmVyLmJ5dGVMZW5ndGg7XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgcHVibGljIGdldExlbmd0aCgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX2xlbmd0aDtcbiAgICB9XG5cbiAgICBwdWJsaWMgZ2V0Q29tYmluZWQoKSB7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IG5ldyBVaW50OEFycmF5KHRoaXMuX2xlbmd0aCk7XG4gICAgICAgIGxldCBjb3VudGVyID0gMDtcbiAgICAgICAgdGhpcy5fYXJyYXlCdWZmZXJPclBhZGRpbmdzLmZvckVhY2goKGFycmF5QnVmZmVyT3JQYWRkaW5nKSA9PiB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGFycmF5QnVmZmVyT3JQYWRkaW5nID09PSAnbnVtYmVyJykge1xuICAgICAgICAgICAgICAgIGNvdW50ZXIgKz0gYXJyYXlCdWZmZXJPclBhZGRpbmc7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHJlc3VsdC5zZXQobmV3IFVpbnQ4QXJyYXkoYXJyYXlCdWZmZXJPclBhZGRpbmcpLCBjb3VudGVyKTtcbiAgICAgICAgICAgICAgICBjb3VudGVyICs9IGFycmF5QnVmZmVyT3JQYWRkaW5nLmJ5dGVMZW5ndGg7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cbn1cblxuZnVuY3Rpb24gY3JlYXRlRGF0YVZpZXdGcm9tQnVmZmVyKGJ1ZmZlcjogQnVmZmVyLCBvZmZzZXQgPSAwKSB7XG4gICAgcmV0dXJuIG5ldyBEYXRhVmlldyhidWZmZXIuYnVmZmVyLCBidWZmZXIuYnl0ZU9mZnNldCArIG9mZnNldCk7XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZURhdGFWaWV3RnJvbVR5cGVkQXJyYXkodHlwZWRBcnJheTogQXJyYXlCdWZmZXJWaWV3LCBvZmZzZXQgPSAwKSB7XG4gICAgcmV0dXJuIG5ldyBEYXRhVmlldyh0eXBlZEFycmF5LmJ1ZmZlciwgdHlwZWRBcnJheS5ieXRlT2Zmc2V0ICsgb2Zmc2V0KTtcbn1cblxuY29uc3QgRGF0YVZpZXdVc2VMaXR0bGVFbmRpYW4gPSB0cnVlO1xuXG50eXBlIFVuaXF1ZU5hbWVHZW5lcmF0b3IgPSAob3JpZ2luYWw6IHN0cmluZyB8IG51bGwsIGxhc3Q6IHN0cmluZyB8IG51bGwsIGluZGV4OiBudW1iZXIsIGNvdW50OiBudW1iZXIpID0+IHN0cmluZztcblxuZnVuY3Rpb24gdW5pcXVlQ2hpbGROb2RlTmFtZUdlbmVyYXRvcihvcmlnaW5hbDogc3RyaW5nIHwgbnVsbCwgbGFzdDogc3RyaW5nIHwgbnVsbCwgaW5kZXg6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgcG9zdGZpeCA9IGNvdW50ID09PSAwID8gJycgOiBgLSR7Y291bnR9YDtcbiAgICByZXR1cm4gYCR7b3JpZ2luYWwgfHwgJyd9KF9fYXV0b2dlbiAke2luZGV4fSR7cG9zdGZpeH0pYDtcbn1cblxuZnVuY3Rpb24gbWFrZVVuaXF1ZU5hbWVzKG5hbWVzOiAoc3RyaW5nIHwgbnVsbClbXSwgZ2VuZXJhdG9yOiBVbmlxdWVOYW1lR2VuZXJhdG9yKTogc3RyaW5nW10ge1xuICAgIGNvbnN0IHVuaXF1ZU5hbWVzID0gbmV3IEFycmF5KG5hbWVzLmxlbmd0aCkuZmlsbCgnJyk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuYW1lcy5sZW5ndGg7ICsraSkge1xuICAgICAgICBsZXQgbmFtZSA9IG5hbWVzW2ldO1xuICAgICAgICBsZXQgY291bnQgPSAwO1xuXG4gICAgICAgIHdoaWxlICh0cnVlKSB7XG4gICAgICAgICAgICBjb25zdCBpc1VuaXF1ZSA9ICgpID0+XG4gICAgICAgICAgICAgICAgdW5pcXVlTmFtZXMuZXZlcnkoKHVuaXF1ZU5hbWUsIGluZGV4KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBpbmRleCA9PT0gaSB8fCBuYW1lICE9PSB1bmlxdWVOYW1lO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKG5hbWUgPT09IG51bGwgfHwgIWlzVW5pcXVlKCkpIHtcbiAgICAgICAgICAgICAgICBuYW1lID0gZ2VuZXJhdG9yKG5hbWVzW2ldLCBuYW1lLCBpLCBjb3VudCsrKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgdW5pcXVlTmFtZXNbaV0gPSBuYW1lO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiB1bmlxdWVOYW1lcztcbn1cblxuZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlckRhdGFVUkkodXJpOiBEYXRhVVJJLkRhdGFVUkkpOiBBcnJheUJ1ZmZlciB7XG4gICAgLy8gaHR0cHM6Ly9naXRodWIuY29tL0tocm9ub3NHcm91cC9nbFRGL2lzc3Vlcy85NDRcbiAgICBpZiAoXG4gICAgICAgICF1cmkuYmFzZTY0IHx8XG4gICAgICAgICF1cmkubWVkaWFUeXBlIHx8XG4gICAgICAgICEodXJpLm1lZGlhVHlwZS52YWx1ZSA9PT0gJ2FwcGxpY2F0aW9uL29jdGV0LXN0cmVhbScgfHwgdXJpLm1lZGlhVHlwZS52YWx1ZSA9PT0gJ2FwcGxpY2F0aW9uL2dsdGYtYnVmZmVyJylcbiAgICApIHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBDYW5ub3QgdW5kZXJzdGFuZCBkYXRhIHVyaShiYXNlNjQ6ICR7dXJpLmJhc2U2NH0sIG1lZGlhVHlwZTogJHt1cmkubWVkaWFUeXBlfSkgZm9yIGJ1ZmZlci5gKTtcbiAgICB9XG4gICAgcmV0dXJuIGRlY29kZUJhc2U2NFRvQXJyYXlCdWZmZXIodXJpLmRhdGEpO1xufVxuXG5jbGFzcyBEeW5hbWljQXJyYXlCdWZmZXIge1xuICAgIGdldCBhcnJheUJ1ZmZlcigpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuX2FycmF5QnVmZmVyO1xuICAgIH1cblxuICAgIHByaXZhdGUgX3NpemUgPSAwO1xuICAgIHByaXZhdGUgX2FycmF5QnVmZmVyOiBBcnJheUJ1ZmZlcjtcbiAgICBjb25zdHJ1Y3RvcihyZXNlcnZlPzogbnVtYmVyKSB7XG4gICAgICAgIHRoaXMuX2FycmF5QnVmZmVyID0gbmV3IEFycmF5QnVmZmVyKE1hdGgubWF4KHJlc2VydmUgfHwgMCwgNCkpO1xuICAgIH1cblxuICAgIHB1YmxpYyBncm93KGdyb3dTaXplOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3pCZWZvcmVHcm93ID0gdGhpcy5fc2l6ZTtcbiAgICAgICAgaWYgKGdyb3dTaXplKSB7XG4gICAgICAgICAgICBjb25zdCBjYXAgPSB0aGlzLl9hcnJheUJ1ZmZlci5ieXRlTGVuZ3RoO1xuICAgICAgICAgICAgY29uc3Qgc3BhY2UgPSBjYXAgLSBzekJlZm9yZUdyb3c7XG4gICAgICAgICAgICBjb25zdCByZXEgPSBzcGFjZSAtIGdyb3dTaXplO1xuICAgICAgICAgICAgaWYgKHJlcSA8IDApIHtcbiAgICAgICAgICAgICAgICAvLyBhc3NlcnQoY2FwID49IDQpXG4gICAgICAgICAgICAgICAgY29uc3QgbmV3Q2FwID0gKGNhcCArIC1yZXEpICogMS41O1xuICAgICAgICAgICAgICAgIGNvbnN0IG5ld0FycmF5QnVmZmVyID0gbmV3IEFycmF5QnVmZmVyKG5ld0NhcCk7XG4gICAgICAgICAgICAgICAgbmV3IFVpbnQ4QXJyYXkobmV3QXJyYXlCdWZmZXIsIDAsIGNhcCkuc2V0KG5ldyBVaW50OEFycmF5KHRoaXMuX2FycmF5QnVmZmVyKSk7XG4gICAgICAgICAgICAgICAgdGhpcy5fYXJyYXlCdWZmZXIgPSBuZXdBcnJheUJ1ZmZlcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuX3NpemUgKz0gZ3Jvd1NpemU7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHN6QmVmb3JlR3JvdztcbiAgICB9XG5cbiAgICBwdWJsaWMgc2hyaW5rKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5fYXJyYXlCdWZmZXIuc2xpY2UoMCwgdGhpcy5fc2l6ZSk7XG4gICAgfVxufVxuXG5mdW5jdGlvbiBnZXREYXRhdmlld1dyaXR0ZXJPZlR5cGVkQXJyYXkodHlwZWRBcnJheTogUFBHZW9tZXRyeVR5cGVkQXJyYXksIGxpdHRsZUVuZGlhbj86IGJvb2xlYW4pIHtcbiAgICBzd2l0Y2ggKHR5cGVkQXJyYXkuY29uc3RydWN0b3IpIHtcbiAgICAgICAgY2FzZSBJbnQ4QXJyYXk6XG4gICAgICAgICAgICByZXR1cm4gKGRhdGFWaWV3OiBEYXRhVmlldywgYnl0ZU9mZnNldDogbnVtYmVyLCB2YWx1ZTogbnVtYmVyKSA9PiBkYXRhVmlldy5zZXRJbnQ4KGJ5dGVPZmZzZXQsIHZhbHVlKTtcbiAgICAgICAgY2FzZSBVaW50OEFycmF5OlxuICAgICAgICAgICAgcmV0dXJuIChkYXRhVmlldzogRGF0YVZpZXcsIGJ5dGVPZmZzZXQ6IG51bWJlciwgdmFsdWU6IG51bWJlcikgPT4gZGF0YVZpZXcuc2V0VWludDgoYnl0ZU9mZnNldCwgdmFsdWUpO1xuICAgICAgICBjYXNlIEludDE2QXJyYXk6XG4gICAgICAgICAgICByZXR1cm4gKGRhdGFWaWV3OiBEYXRhVmlldywgYnl0ZU9mZnNldDogbnVtYmVyLCB2YWx1ZTogbnVtYmVyKSA9PiBkYXRhVmlldy5zZXRJbnQxNihieXRlT2Zmc2V0LCB2YWx1ZSwgbGl0dGxlRW5kaWFuKTtcbiAgICAgICAgY2FzZSBVaW50MTZBcnJheTpcbiAgICAgICAgICAgIHJldHVybiAoZGF0YVZpZXc6IERhdGFWaWV3LCBieXRlT2Zmc2V0OiBudW1iZXIsIHZhbHVlOiBudW1iZXIpID0+IGRhdGFWaWV3LnNldFVpbnQxNihieXRlT2Zmc2V0LCB2YWx1ZSwgbGl0dGxlRW5kaWFuKTtcbiAgICAgICAgY2FzZSBJbnQzMkFycmF5OlxuICAgICAgICAgICAgcmV0dXJuIChkYXRhVmlldzogRGF0YVZpZXcsIGJ5dGVPZmZzZXQ6IG51bWJlciwgdmFsdWU6IG51bWJlcikgPT4gZGF0YVZpZXcuc2V0SW50MzIoYnl0ZU9mZnNldCwgdmFsdWUsIGxpdHRsZUVuZGlhbik7XG4gICAgICAgIGNhc2UgVWludDMyQXJyYXk6XG4gICAgICAgICAgICByZXR1cm4gKGRhdGFWaWV3OiBEYXRhVmlldywgYnl0ZU9mZnNldDogbnVtYmVyLCB2YWx1ZTogbnVtYmVyKSA9PiBkYXRhVmlldy5zZXRVaW50MzIoYnl0ZU9mZnNldCwgdmFsdWUsIGxpdHRsZUVuZGlhbik7XG4gICAgICAgIGNhc2UgRmxvYXQzMkFycmF5OlxuICAgICAgICAgICAgcmV0dXJuIChkYXRhVmlldzogRGF0YVZpZXcsIGJ5dGVPZmZzZXQ6IG51bWJlciwgdmFsdWU6IG51bWJlcikgPT4gZGF0YVZpZXcuc2V0RmxvYXQzMihieXRlT2Zmc2V0LCB2YWx1ZSwgbGl0dGxlRW5kaWFuKTtcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcignQmFkIHN0b3JhZ2UgY29uc3RydWN0b3IuJyk7XG4gICAgfVxufVxuXG5mdW5jdGlvbiBpbnRlcmxlYXZlVmVydGljZXMocHBHZW9tZXRyeTogUFBHZW9tZXRyeSwgYkdlbmVyYXRlVVYgPSBmYWxzZSwgYkFkZFZlcnRleENvbG9yID0gZmFsc2UpIHtcbiAgICBjb25zdCB2ZXJ0ZXhDb3VudCA9IHBwR2VvbWV0cnkudmVydGV4Q291bnQ7XG4gICAgbGV0IGhhc1VWMSA9IGZhbHNlO1xuICAgIGxldCBoYXNDb2xvciA9IGZhbHNlO1xuICAgIGNvbnN0IHZhbGlkQXR0cmlidXRlczogQXJyYXk8W3N0cmluZywgUFBHZW9tZXRyeS5BdHRyaWJ1dGVdPiA9IFtdO1xuICAgIGZvciAoY29uc3QgYXR0cmlidXRlIG9mIHBwR2VvbWV0cnkuYXR0cmlidXRlcygpKSB7XG4gICAgICAgIGxldCBnZnhBdHRyaWJ1dGVOYW1lOiBzdHJpbmc7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBnZnhBdHRyaWJ1dGVOYW1lID0gZ2V0R2Z4QXR0cmlidXRlTmFtZShhdHRyaWJ1dGUpO1xuICAgICAgICAgICAgaWYgKGdmeEF0dHJpYnV0ZU5hbWUgPT09IGdmeC5BdHRyaWJ1dGVOYW1lLkFUVFJfVEVYX0NPT1JEMSkge1xuICAgICAgICAgICAgICAgIGhhc1VWMSA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoZ2Z4QXR0cmlidXRlTmFtZSA9PT0gZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9DT0xPUikge1xuICAgICAgICAgICAgICAgIGhhc0NvbG9yID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGVycik7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICB2YWxpZEF0dHJpYnV0ZXMucHVzaChbZ2Z4QXR0cmlidXRlTmFtZSwgYXR0cmlidXRlXSk7XG4gICAgfVxuXG4gICAgaWYgKGJBZGRWZXJ0ZXhDb2xvciAmJiAhaGFzQ29sb3IpIHtcbiAgICAgICAgY29uc3QgZmlsbENvbG9yID0gbmV3IFZlYzQoMSwgMSwgMSwgMSk7XG4gICAgICAgIGNvbnN0IGNvbG9yRGF0YSA9IG5ldyBGbG9hdDMyQXJyYXkodmVydGV4Q291bnQgKiA0KTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB2ZXJ0ZXhDb3VudDsgKytpKSB7XG4gICAgICAgICAgICBjb2xvckRhdGFbaSAqIDQgKyAwXSA9IGZpbGxDb2xvci54O1xuICAgICAgICAgICAgY29sb3JEYXRhW2kgKiA0ICsgMV0gPSBmaWxsQ29sb3IueTtcbiAgICAgICAgICAgIGNvbG9yRGF0YVtpICogNCArIDJdID0gZmlsbENvbG9yLno7XG4gICAgICAgICAgICBjb2xvckRhdGFbaSAqIDQgKyAzXSA9IGZpbGxDb2xvci53O1xuICAgICAgICB9XG4gICAgICAgIHZhbGlkQXR0cmlidXRlcy5wdXNoKFsnYV9jb2xvcicsIG5ldyBQUEdlb21ldHJ5LkF0dHJpYnV0ZShQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy5jb2xvciwgY29sb3JEYXRhLCA0KV0pO1xuICAgIH1cbiAgICBpZiAoYkdlbmVyYXRlVVYgJiYgIWhhc1VWMSkge1xuICAgICAgICB2YWxpZEF0dHJpYnV0ZXMucHVzaChbXG4gICAgICAgICAgICAnYV90ZXhDb29yZDEnLFxuICAgICAgICAgICAgbmV3IFBQR2VvbWV0cnkuQXR0cmlidXRlKFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLnRleGNvb3JkLCBuZXcgRmxvYXQzMkFycmF5KHZlcnRleENvdW50ICogMiksIDIpLFxuICAgICAgICBdKTtcbiAgICB9XG4gICAgbGV0IHZlcnRleFN0cmlkZSA9IDA7XG4gICAgZm9yIChjb25zdCBbXywgYXR0cmlidXRlXSBvZiB2YWxpZEF0dHJpYnV0ZXMpIHtcbiAgICAgICAgdmVydGV4U3RyaWRlICs9IGF0dHJpYnV0ZS5kYXRhLkJZVEVTX1BFUl9FTEVNRU5UICogYXR0cmlidXRlLmNvbXBvbmVudHM7XG4gICAgfVxuICAgIGNvbnN0IHZlcnRleEJ1ZmZlciA9IG5ldyBBcnJheUJ1ZmZlcih2ZXJ0ZXhDb3VudCAqIHZlcnRleFN0cmlkZSk7XG4gICAgY29uc3QgdmVydGV4QnVmZmVyVmlldyA9IG5ldyBEYXRhVmlldyh2ZXJ0ZXhCdWZmZXIpO1xuICAgIGxldCBjdXJyZW50Qnl0ZU9mZnNldCA9IDA7XG4gICAgY29uc3QgZm9ybWF0czogYW55W10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IFtnZnhBdHRyaWJ1dGVOYW1lLCBhdHRyaWJ1dGVdIG9mIHZhbGlkQXR0cmlidXRlcykge1xuICAgICAgICBjb25zdCBhdHRyaWJ1dGVEYXRhID0gYXR0cmlidXRlLmRhdGE7XG4gICAgICAgIGNvbnN0IGRhdGF2aWV3V3JpdHRlciA9IGdldERhdGF2aWV3V3JpdHRlck9mVHlwZWRBcnJheShhdHRyaWJ1dGVEYXRhLCBEYXRhVmlld1VzZUxpdHRsZUVuZGlhbik7XG4gICAgICAgIGZvciAobGV0IGlWZXJ0ZXggPSAwOyBpVmVydGV4IDwgdmVydGV4Q291bnQ7ICsraVZlcnRleCkge1xuICAgICAgICAgICAgY29uc3Qgb2Zmc2V0MSA9IGN1cnJlbnRCeXRlT2Zmc2V0ICsgdmVydGV4U3RyaWRlICogaVZlcnRleDtcbiAgICAgICAgICAgIGZvciAobGV0IGlDb21wb25lbnQgPSAwOyBpQ29tcG9uZW50IDwgYXR0cmlidXRlLmNvbXBvbmVudHM7ICsraUNvbXBvbmVudCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHZhbHVlID0gYXR0cmlidXRlRGF0YVthdHRyaWJ1dGUuY29tcG9uZW50cyAqIGlWZXJ0ZXggKyBpQ29tcG9uZW50XTtcbiAgICAgICAgICAgICAgICBkYXRhdmlld1dyaXR0ZXIodmVydGV4QnVmZmVyVmlldywgb2Zmc2V0MSArIGF0dHJpYnV0ZURhdGEuQllURVNfUEVSX0VMRU1FTlQgKiBpQ29tcG9uZW50LCB2YWx1ZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY3VycmVudEJ5dGVPZmZzZXQgKz0gYXR0cmlidXRlLmRhdGEuQllURVNfUEVSX0VMRU1FTlQgKiBhdHRyaWJ1dGUuY29tcG9uZW50cztcbiAgICAgICAgZm9ybWF0cy5wdXNoKHtcbiAgICAgICAgICAgIG5hbWU6IGdmeEF0dHJpYnV0ZU5hbWUsXG4gICAgICAgICAgICBmb3JtYXQ6IGF0dHJpYnV0ZS5nZXRHRlhGb3JtYXQoKSxcbiAgICAgICAgICAgIGlzTm9ybWFsaXplZDogYXR0cmlidXRlLmlzTm9ybWFsaXplZCxcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgICAgdmVydGV4Q291bnQsXG4gICAgICAgIHZlcnRleFN0cmlkZSxcbiAgICAgICAgZm9ybWF0cyxcbiAgICAgICAgdmVydGV4QnVmZmVyLFxuICAgIH07XG59XG5cbmNvbnN0IGdsVEZBdHRyaWJ1dGVOYW1lVG9QUCA9ICgoKSA9PiB7XG4gICAgcmV0dXJuIChhdHRyaWJ1dGVOYW1lOiBzdHJpbmcpOiBQUEdlb21ldHJ5LlNlbWFudGljID0+IHtcbiAgICAgICAgaWYgKGF0dHJpYnV0ZU5hbWUuc3RhcnRzV2l0aCgnXycpKSB7XG4gICAgICAgICAgICAvLyBBcHBsaWNhdGlvbi1zcGVjaWZpYyBzZW1hbnRpY3MgbXVzdCBzdGFydCB3aXRoIGFuIHVuZGVyc2NvcmVcbiAgICAgICAgICAgIHJldHVybiBhdHRyaWJ1dGVOYW1lO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgYXR0cmlidXRlTmFtZVJlZ2V4TWF0Y2hlcyA9IC8oW2EtekEtWl0rKSg/Ol8oXFxkKykpPy9nLmV4ZWMoYXR0cmlidXRlTmFtZSk7XG4gICAgICAgIGlmICghYXR0cmlidXRlTmFtZVJlZ2V4TWF0Y2hlcykge1xuICAgICAgICAgICAgcmV0dXJuIGF0dHJpYnV0ZU5hbWU7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhdHRyaWJ1dGVCYXNlTmFtZSA9IGF0dHJpYnV0ZU5hbWVSZWdleE1hdGNoZXNbMV07XG4gICAgICAgIGxldCBzdGRTZW1hbnRpYzogUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MgfCB1bmRlZmluZWQ7XG4gICAgICAgIGNvbnN0IHNldCA9IHBhcnNlSW50KGF0dHJpYnV0ZU5hbWVSZWdleE1hdGNoZXNbMl0gfHwgJzAnKTtcbiAgICAgICAgc3dpdGNoIChhdHRyaWJ1dGVCYXNlTmFtZSkge1xuICAgICAgICAgICAgY2FzZSAnUE9TSVRJT04nOlxuICAgICAgICAgICAgICAgIHN0ZFNlbWFudGljID0gUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MucG9zaXRpb247XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlICdOT1JNQUwnOlxuICAgICAgICAgICAgICAgIHN0ZFNlbWFudGljID0gUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3Mubm9ybWFsO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSAnVEFOR0VOVCc6XG4gICAgICAgICAgICAgICAgc3RkU2VtYW50aWMgPSBQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy50YW5nZW50O1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSAnQ09MT1InOlxuICAgICAgICAgICAgICAgIHN0ZFNlbWFudGljID0gUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3MuY29sb3I7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlICdURVhDT09SRCc6XG4gICAgICAgICAgICAgICAgc3RkU2VtYW50aWMgPSBQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy50ZXhjb29yZDtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgJ0pPSU5UUyc6XG4gICAgICAgICAgICAgICAgc3RkU2VtYW50aWMgPSBQUEdlb21ldHJ5LlN0ZFNlbWFudGljcy5qb2ludHM7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlICdXRUlHSFRTJzpcbiAgICAgICAgICAgICAgICBzdGRTZW1hbnRpYyA9IFBQR2VvbWV0cnkuU3RkU2VtYW50aWNzLndlaWdodHM7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc3RkU2VtYW50aWMgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgcmV0dXJuIGF0dHJpYnV0ZU5hbWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICByZXR1cm4gUFBHZW9tZXRyeS5TdGRTZW1hbnRpY3Muc2V0KHN0ZFNlbWFudGljLCBzZXQpO1xuICAgICAgICB9XG4gICAgfTtcbn0pKCk7XG5cbmV4cG9ydCBjbGFzcyBHbFRmQ29uZm9ybWFuY2VFcnJvciBleHRlbmRzIEVycm9yIHsgfVxuXG5mdW5jdGlvbiBhc3NlcnRHbFRGQ29uZm9ybWFuY2UoZXhwcjogYm9vbGVhbiwgbWVzc2FnZTogc3RyaW5nKSB7XG4gICAgaWYgKCFleHByKSB7XG4gICAgICAgIHRocm93IG5ldyBHbFRmQ29uZm9ybWFuY2VFcnJvcihgZ2xURiBub24tY29uZm9ybWFuY2UgZXJyb3I6ICR7bWVzc2FnZX1gKTtcbiAgICB9XG59XG4iXX0=