/**
 * main.js — Composition Root
 * SOLID (D): Only place where concrete classes are instantiated and wired.
 */

import { EventBus }          from './core/EventBus.js';
import { EcoState }          from './core/EcoState.js';
import { GameController }    from './core/GameController.js';
import { RandomEventEngine } from './events/RandomEventEngine.js';
import { SceneRenderer }     from './systems/SceneRenderer.js';
import { TerrainSystem, VegetationSystem,
         WaterSystem, SolarSystem,
         DustParticles }     from './systems/scene.js';
import { GridSystem }        from './grid/GridSystem.js';
import { UIController }      from './ui/UIController.js';

// ── Intro particles ───────────────────────────────────────────
function spawnIntroParticles() {
  const container = document.getElementById('intro-particles');
  if (!container) return;
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'dust-particle';
    const left     = Math.random() * 100;
    const delay    = Math.random() * 8;
    const duration = 6 + Math.random() * 8;
    const drift    = `${(Math.random() - 0.5) * 80}px`;
    p.style.cssText = `
      left: ${left}%;
      bottom: -5px;
      animation-delay: ${delay}s;
      animation-duration: ${duration}s;
      --drift: ${drift};
      width: ${1 + Math.random() * 2}px;
      height: ${1 + Math.random() * 2}px;
      opacity: 0;
    `;
    container.appendChild(p);
  }
}

// ── Bootstrap ─────────────────────────────────────────────────
window.addEventListener('load', () => {
  spawnIntroParticles();

  const canvas = document.getElementById('eco-canvas');

  // Core
  const bus   = new EventBus();
  const state = new EcoState({
    soilHydration:      5,
    vegetationCoverage: 3,
    heatIndex:          88,
    biodiversity:       2,
    maxTurns:           20,
    budget:             1200,
    targetHealth:       65,
  });

  // Rendering (canvas is hidden until game starts)
  const sceneRenderer = new SceneRenderer(canvas);

  // Scene systems
  const terrain    = new TerrainSystem(sceneRenderer.scene);
  const vegetation = new VegetationSystem(sceneRenderer.scene);
  const water      = new WaterSystem(sceneRenderer.scene);
  const solar      = new SolarSystem(sceneRenderer.scene);
  const dust       = new DustParticles(sceneRenderer.scene);

  // Grid overlay
  const gridContainer = document.getElementById('grid-overlay');
  const grid          = new GridSystem(gridContainer, bus, 12, 10);

  // UI
  const uiController = new UIController(bus);

  // Events
  const eventEngine = new RandomEventEngine();

  // Game controller — composition root
  new GameController({
    state, eventEngine, uiController,
    sceneRenderer, terrain, vegetation, water, solar, dust, bus,
  });

  // Resize handler
  window.addEventListener('resize', () => sceneRenderer.resize());
});
