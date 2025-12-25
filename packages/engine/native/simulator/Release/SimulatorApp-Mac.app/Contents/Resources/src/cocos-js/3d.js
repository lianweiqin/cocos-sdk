System.register(['./index-Cu_LbVLH.js', './mesh-renderer-D6bwC5FP.js', './mesh.jsb-WTD0vmEq.js', './index-DWVB3RuA.js', './skeleton.jsb-1ArUw9UQ.js', './deprecated-CBfhCrel.js', './find-9rPA5i6o.js', './system-info-i27D3xtL.js', './create-mesh.jsb-BbRkXA1D.js', './index.jsb-BZt-_ZqE.js', './device-DIYeNSen.js', './pipeline-sub-state.jsb-BvyAyMa-.js', './buffer-DvDMCNAE.js', './util-BydrH860.js', './capsule-C1PuFUQ2.js', './murmurhash2_gc-CyPc09FF.js', './component-B54EjE_d.js', './asset.jsb-CpkGJOOj.js', './decorators-BD4uGSMM.js', './builtin-res-mgr.jsb-MUO-6b92.js', './touch-XDalv_xp.js', './node-event-COLE_h0Z.js', './define-BauX-_Ro.js', './asset-enum-B7bpoWoZ.js', './depend-util-WMlqS4Hk.js', './deprecated-DKHkGRJc.js', './renderer-ChPhzrCZ.js', './rendering-sub-mesh.jsb-CJRs4w1U.js', './render-texture.jsb-BkcdVYfx.js', './scene-asset.jsb-CAhLPpcl.js', './camera-component-CqaQrnGk.js', './model-renderer-BR2rEU29.js'], (function (exports) {
    'use strict';
    var MeshRenderer, Mesh, Mat4;
    return {
        setters: [function (module) {
            exports({ DirectionalLight: module.D, DirectionalLightComponent: module.D, LOD: module.b, LODGroup: module.c, Light: module.L, LightComponent: module.L, PointLight: module.P, RangedDirectionalLight: module.R, ReflectionProbe: module.d, ReflectionProbeManager: module.e, SphereLight: module.S, SphereLightComponent: module.S, SpotLight: module.a, SpotLightComponent: module.a, utils: module.u });
        }, function (module) {
            MeshRenderer = module.M;
            exports({ MeshRenderer: module.M, ModelComponent: module.M, ReflectionProbeType: module.R });
        }, function (module) {
            Mesh = module.M;
            exports("Mesh", module.M);
        }, function (module) {
            Mat4 = module.M;
        }, function (module) {
            exports("Skeleton", module.S);
        }, function (module) {
            exports({ BatchedSkinningModelComponent: module.a, SkinnedMeshBatchRenderer: module.a, SkinnedMeshRenderer: module.S, SkinnedMeshUnit: module.b, SkinningModelComponent: module.S, SkinningModelUnit: module.b });
        }, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
        execute: (function () {

            function checkMaterialisSame(comp1, comp2) {
              const matNum = comp1.sharedMaterials.length;
              if (matNum !== comp2.sharedMaterials.length) {
                return false;
              }
              for (let i = 0; i < matNum; i++) {
                if (comp1.getRenderMaterial(i) !== comp2.getRenderMaterial(i)) {
                  return false;
                }
              }
              return true;
            }
            class BatchingUtility {
              static batchStaticModel(staticModelRoot, batchedRoot) {
                const models = staticModelRoot.getComponentsInChildren(MeshRenderer);
                if (models.length < 2) {
                  console.error('the number of static models to batch is less than 2,it needn\'t batch.');
                  return false;
                }
                for (let i = 1; i < models.length; i++) {
                  if (!models[0].mesh.validateMergingMesh(models[i].mesh)) {
                    console.error(`the meshes of ${models[0].node.name} and ${models[i].node.name} can't be merged`);
                    return false;
                  }
                  if (!checkMaterialisSame(models[0], models[i])) {
                    console.error(`the materials of ${models[0].node.name} and ${models[i].node.name} can't be merged`);
                    return false;
                  }
                }
                const batchedMesh = new Mesh();
                const worldMat = new Mat4();
                const rootWorldMatInv = new Mat4();
                staticModelRoot.getWorldMatrix(rootWorldMatInv);
                Mat4.invert(rootWorldMatInv, rootWorldMatInv);
                for (let i = 0; i < models.length; i++) {
                  const comp = models[i];
                  comp.node.getWorldMatrix(worldMat);
                  Mat4.multiply(worldMat, rootWorldMatInv, worldMat);
                  batchedMesh.merge(models[i].mesh, worldMat);
                  comp.enabled = false;
                }
                const batchedModel = batchedRoot.addComponent(MeshRenderer);
                batchedModel.mesh = batchedMesh;
                batchedModel.sharedMaterials = models[0].sharedMaterials;
                return true;
              }
              static unbatchStaticModel(staticModelRoot, batchedRoot) {
                const models = staticModelRoot.getComponentsInChildren(MeshRenderer);
                for (let i = 0; i < models.length; i++) {
                  const comp = models[i];
                  comp.enabled = true;
                }
                const batchedModel = batchedRoot.getComponent(MeshRenderer);
                if (batchedModel) {
                  if (batchedModel.mesh) {
                    batchedModel.mesh.destroyRenderingMesh();
                  }
                  batchedModel.destroy();
                }
                return true;
              }
            } exports("BatchingUtility", BatchingUtility);

        })
    };
}));
