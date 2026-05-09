/* global THREE */
/**
 * SceneRenderer.js — Three.js plumbing only.
 * SOLID (S): Renderer, scene, camera, lights. Nothing else.
 */
export class SceneRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initLights();
    this.resize();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xd4804a, 1);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xc8784a, 0.02);
  }

  _initCamera() {
    const d = 16;
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.OrthographicCamera(-d*aspect, d*aspect, d, -d, 0.1, 400);
    this.camera.position.set(30, 24, 30);
    this.camera.lookAt(0, 0, 0);
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight(0xffe8c8, 0.5);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffcc88, 1.5);
    this.sunLight.position.set(20, 35, 15);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far  = 200;
    this.sunLight.shadow.camera.left = -30;
    this.sunLight.shadow.camera.right = 30;
    this.sunLight.shadow.camera.top  = 30;
    this.sunLight.shadow.camera.bottom = -30;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xd0e8ff, 0.25);
    this.fillLight.position.set(-15, 10, -10);
    this.scene.add(this.fillLight);
  }

  resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.renderer.setSize(W, H);
    const d = 16, aspect = W / H;
    this.camera.left   = -d * aspect;
    this.camera.right  =  d * aspect;
    this.camera.updateProjectionMatrix();
  }

  setSkyColor(hex) {
    this.renderer.setClearColor(hex, 1);
    this.scene.fog.color.set(hex);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
