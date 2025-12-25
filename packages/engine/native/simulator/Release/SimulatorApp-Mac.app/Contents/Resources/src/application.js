System.register([], function (_export, _context) {
  "use strict";
  let cc;
  class Application {
    constructor () {
      this.settingsPath = 'src/settings.json';
      this.projectPath = '/Users/wzm/Downloads/xforge-ui-master';
      this.libraryPath = '/Users/wzm/Downloads/xforge-ui-master/library';
      this.showFPS = true;
      this.previewServer = 'http://192.168.52.25:7456';
      this.designResolution = {
        width: 750,
        height: 1334,
        policy: 4
      };
    }
    
    init (engine) {
      cc = engine;
      cc.game.onPostBaseInitDelegate.add(this.onPostInitBase.bind(this));
      cc.game.onPostSubsystemInitDelegate.add(this.onPostSystemInit.bind(this));
    }

    onPostInitBase () {
      // cc.settings.overrideSettings('assets', 'server', '');
      // do custom logic
    }

    onPostSystemInit () {
      // do custom logic
    }

    start () {
      return cc.game.init({
        debugMode: cc.DebugMode.INFO,
        settingsPath: this.settingsPath,
        overrideSettings: {
          assets: {
            importBase: this.libraryPath,
            nativeBase: this.libraryPath,
          },
          path: {
            projectPath: this.projectPath,
            previewServer: this.previewServer,
          },
          profiling: {
            showFPS: this.showFPS,
          },
          screen: {
            designResolution: this.designResolution,
          }
        }
      }).then(() => cc.game.run(this.onGameStarted.bind(this)));
    }

    onGameStarted () {
      // launch scene
      let previewSceneJson = jsb.fileUtils.getStringFromFile('/Users/wzm/Documents/wzm/creator/cocos-editor-change/resources/3d/engine/native/simulator/Release/SimulatorApp-Mac.app/Contents/Resources/preview-scene.json');
      let previewSceneJsonObject = JSON.parse(previewSceneJson);
      cc.assetManager.loadWithJson(previewSceneJsonObject, (err, sceneAsset) => {
        if (err) {
          console.error(error);
          return;
        }
        cc.director.runSceneImmediate(sceneAsset);
      });
    }
  }

  _export("Application", Application);

  return {
    setters: [],
    execute: function () {}
  };
});
