/**
 * GameController.js
 * SOLID (S): Orchestrates turn flow, event resolution, win/lose.
 * SOLID (D): All deps injected. Never touches DOM or THREE directly.
 */
/* global THREE */
import { ACTION_REGISTRY } from '../actions/index.js';

export class GameController {
  constructor({ state, eventEngine, uiController, sceneRenderer,
                terrain, vegetation, water, solar, dust, bus }) {
    this._state      = state;
    this._events     = eventEngine;
    this._ui         = uiController;
    this._renderer   = sceneRenderer;
    this._terrain    = terrain;
    this._vegetation = vegetation;
    this._water      = water;
    this._solar      = solar;
    this._dust       = dust;
    this._bus        = bus;

    this._clock       = new THREE.Clock();
    this._camAngle    = 0;
    this._solarItems  = [];

    this._wireEvents();
  }

  // ── Event wiring ──────────────────────────────────────────

  _wireEvents() {
    this._bus.on('game:start',   () => this._onStart());
    this._bus.on('game:restart', () => this._onRestart());
    this._bus.on('turn:end',     () => this._onTurnEnd());

    this._bus.on('grid:placed',  ({ cellId, actionId }) =>
      this._onPlacement(cellId, actionId)
    );

    this._bus.on('action:selected', ({ actionId }) => {
      // Verify player can afford it
      const action = ACTION_REGISTRY.get(actionId);
      if (action && !action.canPlace(this._state)) {
        this._ui.setNarrative('Not enough budget for this intervention.');
        this._bus.emit('action:deselected', {});
        this._ui.deselectCard();
      }
    });
  }

  // ── Game lifecycle ────────────────────────────────────────

  _onStart() {
    this._ui.showGame();
    this._ui.updateMetrics(this._state);
    this._updateSky();
    this._tick();
    setTimeout(() => {
      this._ui.setNarrative('Select an intervention card, then click a grid cell to place it.');
    }, 1000);
  }

  _onRestart() {
    // Reload the page — cleanest reset
    window.location.reload();
  }

  // ── Turn resolution ───────────────────────────────────────

  _onTurnEnd() {
    if (this._state.isGameOver) return;

    // 1. Apply passive deltas from all placed interventions
    this._state.placements.forEach((actionId) => {
      const action = ACTION_REGISTRY.get(actionId);
      if (action) this._state.applyDelta(action.getPassiveDelta());
    });

    // 2. Natural decay
    this._state.applyNaturalDecay();

    // 3. Roll for random event
    const event = this._events.roll(this._state.turn);
    if (event) {
      this._events.applyEvent(event, this._state);
      this._ui.showToast(event);
      this._ui.setNarrative(event.narrative);
    }

    // 4. Advance turn
    this._state.advanceTurn();

    // 5. Check win/lose
    this._state.checkWinLose();

    // 6. Update visuals
    this._terrain.transitionToGreen(this._state.vegetationCoverage / 100);
    this._updateSky();
    this._ui.updateMetrics(this._state);

    if (!event) {
      this._ui.setNarrative(this._turnNarrative());
    }

    // 7. Handle game over
    if (this._state.isGameOver) {
      setTimeout(() => {
        this._ui.showResult(this._state, this._state.status === 'won');
      }, 1200);
    }
  }

  // ── Placement handling ────────────────────────────────────

  _onPlacement(cellId, actionId) {
    const action = ACTION_REGISTRY.get(actionId);
    if (!action) return;

    // Deduct budget
    this._state.spendBudget(action.cost);

    // Record placement
    this._state.placeAction(cellId, actionId);

    // Immediate ecological delta
    this._state.applyDelta(action.getPlacementDelta());

    // Scene effect
    this._applySceneEffect(action.getSceneEffect());

    // Terrain response
    this._terrain.transitionToGreen(this._state.vegetationCoverage / 100);
    this._updateSky();

    // UI
    this._ui.deselectCard();
    this._bus.emit('action:deselected', {});
    this._ui.updateMetrics(this._state);
    this._ui.setNarrative(action.getNarrative());
  }

  _applySceneEffect(effect) {
    switch (effect.type) {
      case 'ADD_TREES':      this._vegetation.addTrees(effect.count, effect.color); break;
      case 'ADD_SHRUBS':     this._vegetation.addShrubs(effect.count, effect.color); break;
      case 'ADD_WATER':      this._water.addWater(); break;
      case 'ENRICH_TERRAIN': /* handled visually by terrain transition */ break;
      case 'ADD_SOLAR':
        const item = this._solar.addPanel();
        if (item) this._solarItems.push(item);
        break;
    }
  }

  // ── Sky transition ────────────────────────────────────────

  _updateSky() {
    const t    = this._state.heatIndex / 100;
    const hot  = new THREE.Color(0xd4804a);
    const cool = new THREE.Color(0x78b8e0);
    this._renderer.setSkyColor(cool.clone().lerp(hot, t));

    // Also adjust ambient and sun color
    const warmAmb = new THREE.Color(0xffe8c8);
    const coolAmb = new THREE.Color(0xd0e8ff);
    this._renderer.ambientLight.color.copy(coolAmb.clone().lerp(warmAmb, t));
  }

  // ── Narrative generation ──────────────────────────────────

  _turnNarrative() {
    const h = this._state.ecosystemHealth;
    const t = this._state.turn;
    if (h >= 60) return 'The ecosystem responds. Green returns to the horizon.';
    if (h >= 40) return 'Slow progress. Keep building. The land is listening.';
    if (h >= 25) return `Turn ${t}. The desert holds on. More intervention needed.`;
    if (t > 15)  return 'Time is running short. Act with urgency.';
    return 'The land is still mostly barren. Place more interventions.';
  }

  // ── Render loop ───────────────────────────────────────────

  _tick() {
    requestAnimationFrame(() => this._tick());
    const dt = this._clock.getDelta();

    // Orbital camera
    this._camAngle += dt * 0.035;
    const cam = this._renderer.camera;
    cam.position.x = Math.cos(this._camAngle) * 30 * 0.8;
    cam.position.z = Math.sin(this._camAngle) * 30 * 0.8;
    cam.position.y = 24;
    cam.lookAt(0, 0, 0);

    // System updates
    this._vegetation.update(dt);
    this._water.update(dt);
    this._dust.update(dt, this._state.heatIndex);

    // Solar panel grow-in
    this._solarItems.forEach(item => {
      if (item.mesh.scale.x < item.targetScale)
        item.mesh.scale.setScalar(Math.min(item.targetScale, item.mesh.scale.x + dt * 0.8));
    });

    this._renderer.render();
  }
}
