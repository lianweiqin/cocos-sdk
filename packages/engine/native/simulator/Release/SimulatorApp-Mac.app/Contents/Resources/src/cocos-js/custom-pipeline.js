System.register(['./system-info-i27D3xtL.js', './index.jsb-QrMA7ZIH.js', './index-DWVB3RuA.js', './zlib.min-CSSqgreA.js', './define-BauX-_Ro.js', './index.jsb-BZt-_ZqE.js', './device-DIYeNSen.js', './pipeline-sub-state.jsb-BvyAyMa-.js', './recycle-pool-bRL_VJHV.js'], (function (exports) {
	'use strict';
	var legacyCC, AccessType, AttachmentType, ClearValueType, CopyPair, Descriptor, DescriptorBlock, DescriptorBlockFlattened, DescriptorBlockIndex, DescriptorTypeOrder, INVALID_ID, LightInfo, LightingMode, MovePair, ParameterType, PipelineCapabilities, PipelineStatistics, PipelineType, QueueHint, RenderCommonObjectPool, ResolveFlags, ResolvePair, ResourceDimension, ResourceFlags, ResourceResidency, SceneFlags, SubpassCapabilities, TaskType, UpdateFrequency, UploadPair, completePhaseName, createCustomPipeline, customPipelineBuilderMap, defaultWindowResize, destroy, dispatchResizeEvents, enableEffectImport, forceResizeAllWindows, getCustomPipeline, getEditorPipelineSettings, getPassID, getPhaseID, getSubpassID, init, loadCopyPair, loadDescriptor, loadDescriptorBlock, loadDescriptorBlockFlattened, loadDescriptorBlockIndex, loadLightInfo, loadMovePair, loadPipelineStatistics, loadResolvePair, saveCopyPair, saveDescriptor, saveDescriptorBlock, saveDescriptorBlockFlattened, saveDescriptorBlockIndex, saveLightInfo, saveMovePair, savePipelineStatistics, saveResolvePair, setCustomPipeline, setEditorPipelineSettings, packRGBE;
	return {
		setters: [function (module) {
			legacyCC = module.k;
		}, function (module) {
			AccessType = module.A;
			AttachmentType = module.a;
			ClearValueType = module.C;
			CopyPair = module.b;
			Descriptor = module.D;
			DescriptorBlock = module.c;
			DescriptorBlockFlattened = module.d;
			DescriptorBlockIndex = module.e;
			DescriptorTypeOrder = module.f;
			INVALID_ID = module.I;
			LightInfo = module.L;
			LightingMode = module.g;
			MovePair = module.M;
			ParameterType = module.P;
			PipelineCapabilities = module.h;
			PipelineStatistics = module.i;
			PipelineType = module.j;
			QueueHint = module.Q;
			RenderCommonObjectPool = module.R;
			ResolveFlags = module.k;
			ResolvePair = module.l;
			ResourceDimension = module.m;
			ResourceFlags = module.n;
			ResourceResidency = module.o;
			SceneFlags = module.S;
			SubpassCapabilities = module.p;
			TaskType = module.T;
			UpdateFrequency = module.U;
			UploadPair = module.q;
			completePhaseName = module.r;
			createCustomPipeline = module.s;
			customPipelineBuilderMap = module.t;
			defaultWindowResize = module.u;
			destroy = module.v;
			dispatchResizeEvents = module.w;
			enableEffectImport = module.x;
			forceResizeAllWindows = module.y;
			getCustomPipeline = module.z;
			getEditorPipelineSettings = module.B;
			getPassID = module.E;
			getPhaseID = module.F;
			getSubpassID = module.G;
			init = module.H;
			loadCopyPair = module.J;
			loadDescriptor = module.K;
			loadDescriptorBlock = module.N;
			loadDescriptorBlockFlattened = module.O;
			loadDescriptorBlockIndex = module.V;
			loadLightInfo = module.W;
			loadMovePair = module.X;
			loadPipelineStatistics = module.Y;
			loadResolvePair = module.Z;
			saveCopyPair = module._;
			saveDescriptor = module.$;
			saveDescriptorBlock = module.a0;
			saveDescriptorBlockFlattened = module.a1;
			saveDescriptorBlockIndex = module.a2;
			saveLightInfo = module.a3;
			saveMovePair = module.a4;
			savePipelineStatistics = module.a5;
			saveResolvePair = module.a6;
			setCustomPipeline = module.a7;
			setEditorPipelineSettings = module.a8;
		}, function (module) {
			packRGBE = module.A;
		}, null, null, null, null, null, null],
		execute: (function () {

			var rendering = /*#__PURE__*/Object.freeze({
				__proto__: null,
				get AccessType () { return AccessType; },
				AttachmentType: AttachmentType,
				ClearValueType: ClearValueType,
				CopyPair: CopyPair,
				Descriptor: Descriptor,
				DescriptorBlock: DescriptorBlock,
				DescriptorBlockFlattened: DescriptorBlockFlattened,
				DescriptorBlockIndex: DescriptorBlockIndex,
				DescriptorTypeOrder: DescriptorTypeOrder,
				INVALID_ID: INVALID_ID,
				LightInfo: LightInfo,
				LightingMode: LightingMode,
				MovePair: MovePair,
				ParameterType: ParameterType,
				PipelineCapabilities: PipelineCapabilities,
				PipelineStatistics: PipelineStatistics,
				get PipelineType () { return PipelineType; },
				get QueueHint () { return QueueHint; },
				RenderCommonObjectPool: RenderCommonObjectPool,
				ResolveFlags: ResolveFlags,
				ResolvePair: ResolvePair,
				get ResourceDimension () { return ResourceDimension; },
				get ResourceFlags () { return ResourceFlags; },
				get ResourceResidency () { return ResourceResidency; },
				get SceneFlags () { return SceneFlags; },
				get SubpassCapabilities () { return SubpassCapabilities; },
				TaskType: TaskType,
				get UpdateFrequency () { return UpdateFrequency; },
				UploadPair: UploadPair,
				completePhaseName: completePhaseName,
				createCustomPipeline: createCustomPipeline,
				customPipelineBuilderMap: customPipelineBuilderMap,
				defaultWindowResize: defaultWindowResize,
				destroy: destroy,
				dispatchResizeEvents: dispatchResizeEvents,
				enableEffectImport: enableEffectImport,
				forceResizeAllWindows: forceResizeAllWindows,
				getCustomPipeline: getCustomPipeline,
				getEditorPipelineSettings: getEditorPipelineSettings,
				getPassID: getPassID,
				getPhaseID: getPhaseID,
				getSubpassID: getSubpassID,
				init: init,
				loadCopyPair: loadCopyPair,
				loadDescriptor: loadDescriptor,
				loadDescriptorBlock: loadDescriptorBlock,
				loadDescriptorBlockFlattened: loadDescriptorBlockFlattened,
				loadDescriptorBlockIndex: loadDescriptorBlockIndex,
				loadLightInfo: loadLightInfo,
				loadMovePair: loadMovePair,
				loadPipelineStatistics: loadPipelineStatistics,
				loadResolvePair: loadResolvePair,
				packRGBE: packRGBE,
				saveCopyPair: saveCopyPair,
				saveDescriptor: saveDescriptor,
				saveDescriptorBlock: saveDescriptorBlock,
				saveDescriptorBlockFlattened: saveDescriptorBlockFlattened,
				saveDescriptorBlockIndex: saveDescriptorBlockIndex,
				saveLightInfo: saveLightInfo,
				saveMovePair: saveMovePair,
				savePipelineStatistics: savePipelineStatistics,
				saveResolvePair: saveResolvePair,
				setCustomPipeline: setCustomPipeline,
				setEditorPipelineSettings: setEditorPipelineSettings
			});
			exports("rendering", rendering);

			legacyCC.rendering = rendering;

		})
	};
}));
