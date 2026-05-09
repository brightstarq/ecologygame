/* global THREE */
/**
 * systems/scene.js — All Three.js scene subsystems.
 * Each class: single responsibility, injectable.
 */

// ── TerrainSystem ─────────────────────────────────────────────
export class TerrainSystem {
  constructor(scene) {
    this._scene  = scene;
    this._group  = new THREE.Group();
    this._tiles  = [];
    this._scene.add(this._group);
    this._build();
  }

  _build() {
    const COLS = 16, ROWS = 16, TILE = 1.6;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const h   = 0.06 + Math.random() * 0.12;
        const geo = new THREE.BoxGeometry(TILE - 0.04, h, TILE - 0.04);
        const mat = new THREE.MeshLambertMaterial({ color: this._desertColor() });
        const m   = new THREE.Mesh(geo, mat);
        m.position.set((c - COLS/2) * TILE, -h/2, (r - ROWS/2) * TILE);
        m.receiveShadow = true;
        this._group.add(m);
        this._tiles.push(m);
      }
    }
    this._addRocks();
    this._addSandDunes();
  }

  _desertColor() {
    const palette = [0xd4a060, 0xc89050, 0xdaaa70, 0xb87840, 0xe0b870, 0xc8906a];
    return palette[Math.floor(Math.random() * palette.length)];
  }

  _addRocks() {
    for (let i = 0; i < 14; i++) {
      const geo  = new THREE.SphereGeometry(0.2 + Math.random()*0.4, 6, 4);
      const mat  = new THREE.MeshLambertMaterial({ color: 0x9a8068 });
      const rock = new THREE.Mesh(geo, mat);
      rock.position.set((Math.random()-0.5)*24, 0.14, (Math.random()-0.5)*24);
      rock.scale.y = 0.55 + Math.random()*0.3;
      rock.rotation.y = Math.random()*Math.PI;
      rock.castShadow  = true;
      rock.receiveShadow = true;
      this._group.add(rock);
    }
  }

  _addSandDunes() {
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.SphereGeometry(1.2 + Math.random()*1.4, 8, 5);
      const mat = new THREE.MeshLambertMaterial({ color: 0xd4a870 });
      const dune = new THREE.Mesh(geo, mat);
      dune.position.set((Math.random()-0.5)*22, -0.6, (Math.random()-0.5)*22);
      dune.scale.y = 0.28 + Math.random()*0.18;
      dune.scale.x = 1.2 + Math.random()*0.8;
      dune.receiveShadow = true;
      this._group.add(dune);
    }
  }

  transitionToGreen(t) {
    const desert = new THREE.Color(0xc89050);
    const green  = new THREE.Color(0x5a8e40);
    const target = desert.clone().lerp(green, Math.min(1, t));
    this._tiles.forEach(tile => tile.material.color.copy(target));
  }

  enrichCell(col, row) {
    const idx = row * 16 + col;
    if (this._tiles[idx]) {
      this._tiles[idx].material.color.set(0x6a7a40);
    }
  }
}

// ── VegetationSystem ──────────────────────────────────────────
export class VegetationSystem {
  constructor(scene) {
    this._scene = scene;
    this._group = new THREE.Group();
    this._items = [];
    this._scene.add(this._group);
    this._addDeadTrees();
  }

  _rnd(lo, hi) { return lo + Math.random() * (hi - lo); }

  _randomPos(spread = 11) {
    return new THREE.Vector3(this._rnd(-spread, spread), 0, this._rnd(-spread, spread));
  }

  _deadTree() {
    const g    = new THREE.Group();
    const tmat = new THREE.MeshLambertMaterial({ color: 0x7a5838 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.4, 6), tmat);
    trunk.position.y = 0.7;
    g.add(trunk);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 4), tmat);
      const a = (i / 4) * Math.PI * 2;
      b.position.set(Math.cos(a)*0.28, 1.15, Math.sin(a)*0.28);
      b.rotation.z = Math.PI/4 * (i%2===0 ? 1 : -1);
      g.add(b);
    }
    return g;
  }

  _liveTree(color) {
    const g    = new THREE.Group();
    const tmat = new THREE.MeshLambertMaterial({ color: 0x5a3820 });
    const lmat = new THREE.MeshLambertMaterial({ color });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 1.7, 7), tmat);
    trunk.position.y = 0.85; trunk.castShadow = true;
    g.add(trunk);
    [1.9, 2.45, 2.9].forEach((y, i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i*0.2, 1.05, 7), lmat);
      cone.position.y = y; cone.castShadow = true;
      g.add(cone);
    });
    return g;
  }

  _shrub(color) {
    const g   = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color });
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(this._rnd(0.15, 0.28), 7, 5), mat);
      s.position.set(this._rnd(-0.32, 0.32), this._rnd(0.12, 0.28), this._rnd(-0.32, 0.32));
      s.castShadow = true;
      g.add(s);
    }
    return g;
  }

  _addDeadTrees() {
    for (let i = 0; i < 7; i++) {
      const t = this._deadTree();
      t.position.copy(this._randomPos());
      this._group.add(t);
      this._items.push({ mesh: t, targetScale: 1.0 });
    }
  }

  addTrees(count, color) {
    for (let i = 0; i < count; i++) {
      const t = this._liveTree(color);
      t.position.copy(this._randomPos());
      t.scale.setScalar(0.01);
      this._group.add(t);
      this._items.push({ mesh: t, targetScale: this._rnd(0.85, 1.2) });
    }
  }

  addShrubs(count, color) {
    for (let i = 0; i < count; i++) {
      const s = this._shrub(color);
      s.position.copy(this._randomPos());
      s.scale.setScalar(0.01);
      this._group.add(s);
      this._items.push({ mesh: s, targetScale: this._rnd(0.9, 1.4) });
    }
  }

  update(dt) {
    this._items.forEach(item => {
      const cur = item.mesh.scale.x;
      if (cur < item.targetScale)
        item.mesh.scale.setScalar(Math.min(item.targetScale, cur + dt * 0.9));
    });
  }
}

// ── WaterSystem ───────────────────────────────────────────────
export class WaterSystem {
  constructor(scene) {
    this._scene   = scene;
    this._group   = new THREE.Group();
    this._waters  = [];
    this._active  = false;
    this._time    = 0;
    this._scene.add(this._group);
  }

  addWater() {
    if (this._active) return;
    this._active = true;

    const pondMat = new THREE.MeshPhongMaterial({
      color: 0x3a8fcc, transparent: true, opacity: 0, shininess: 140
    });
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 24), pondMat);
    pond.position.set(-4, 0.06, 3);
    this._group.add(pond);
    this._waters.push({ mesh: pond, baseY: 0.06, targetOpacity: 0.85, isPond: true });

    [-1, 2.5, -3.5, 5].forEach(z => {
      const mat = new THREE.MeshPhongMaterial({ color: 0x4aaadf, transparent: true, opacity: 0, shininess: 90 });
      const ch  = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 0.28), mat);
      ch.position.set(1, 0.04, z);
      this._group.add(ch);
      this._waters.push({ mesh: ch, baseY: 0.04, targetOpacity: 0.65, isPond: false });
    });
  }

  update(dt) {
    this._time += dt;
    this._waters.forEach(w => {
      if (w.mesh.material.opacity < w.targetOpacity)
        w.mesh.material.opacity = Math.min(w.targetOpacity, w.mesh.material.opacity + dt * 0.5);
      if (w.isPond)
        w.mesh.position.y = w.baseY + Math.sin(this._time * 1.1) * 0.016;
    });
  }
}

// ── SolarSystem ───────────────────────────────────────────────
export class SolarSystem {
  constructor(scene) {
    this._scene = scene;
    this._group = new THREE.Group();
    this._scene.add(this._group);
  }

  addPanel(position) {
    const g    = new THREE.Group();
    const pmat = new THREE.MeshLambertMaterial({ color: 0x2244aa });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.6), pmat);
    panel.rotation.x = -0.4;
    panel.position.y = 0.8;
    panel.castShadow = true;

    const polemat = new THREE.MeshLambertMaterial({ color: 0x888888 });
    const pole    = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), polemat);
    pole.position.y = 0.4;

    g.add(pole); g.add(panel);
    g.position.set(
      position ? position.x : (Math.random()-0.5)*16,
      0,
      position ? position.z : (Math.random()-0.5)*16
    );
    g.scale.setScalar(0.01);
    this._group.add(g);
    return { mesh: g, targetScale: 1 };
  }
}

// ── DustParticles ─────────────────────────────────────────────
export class DustParticles {
  constructor(scene) {
    this._scene = scene;
    this._pts   = null;
    this._build();
  }

  _build() {
    const N   = 320;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i*3]   = (Math.random()-0.5)*28;
      pos[i*3+1] =  Math.random()*7;
      pos[i*3+2] = (Math.random()-0.5)*28;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color:0xd4a86a, size:0.08, transparent:true, opacity:0.6 });
    this._pts = new THREE.Points(geo, mat);
    this._scene.add(this._pts);
  }

  update(dt, heatIndex) {
    const arr   = this._pts.geometry.attributes.position.array;
    const speed = (heatIndex / 100) * 0.022;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i]   += (Math.random()-0.5)*speed;
      arr[i+1] += (Math.random()-0.46)*speed*0.35;
      arr[i+2] += (Math.random()-0.5)*speed;
      if (arr[i+1] > 8)        arr[i+1] = 0.1;
      if (Math.abs(arr[i])   > 15) arr[i]   *= -0.9;
      if (Math.abs(arr[i+2]) > 15) arr[i+2] *= -0.9;
    }
    this._pts.geometry.attributes.position.needsUpdate = true;
    this._pts.material.opacity = 0.6 * (heatIndex / 100);
  }
}
