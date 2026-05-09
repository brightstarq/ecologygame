/**
 * actions/index.js
 * SOLID (O/L): Each action extends InterventionAction.
 * Adding new ones never touches GameController.
 */

export class InterventionAction {
  constructor({ id, label, icon, cost, description }) {
    if (new.target === InterventionAction) throw new Error('Abstract');
    this.id          = id;
    this.label       = label;
    this.icon        = icon;
    this.cost        = cost;
    this.description = description;
  }

  /** Delta applied to EcoState immediately on placement */
  getPlacementDelta() { throw new Error('Not implemented'); }

  /** Delta applied each turn this cell is active */
  getPassiveDelta()   { return {}; }

  /** Three.js scene effect descriptor */
  getSceneEffect()    { throw new Error('Not implemented'); }

  /** Narrative shown when placed */
  getNarrative()      { return 'Intervention applied.'; }

  canPlace(state)     { return state.canAfford(this.cost); }
}

export class AgroforestryAction extends InterventionAction {
  constructor() {
    super({ id:'agroforestry', label:'Agroforestry', icon:'🌳', cost:200,
            description:'Plant drought-resistant trees and intercrop native species.' });
  }
  getPlacementDelta() { return { soilHydration:12, vegetationCoverage:20, heatIndex:-10, biodiversity:8 }; }
  getPassiveDelta()   { return { soilHydration:0.8, vegetationCoverage:0.6 }; }
  getSceneEffect()    { return { type:'ADD_TREES', count:3, color:0x2e7a2e }; }
  getNarrative()      { return 'Trees take root. Their shade begins to cool the land around them.'; }
}

export class WaterRetentionAction extends InterventionAction {
  constructor() {
    super({ id:'water_retention', label:'Water Retention', icon:'💧', cost:250,
            description:'Terraces and check dams that harvest rainwater into the soil.' });
  }
  getPlacementDelta() { return { soilHydration:28, heatIndex:-15, vegetationCoverage:6 }; }
  getPassiveDelta()   { return { soilHydration:1.2 }; }
  getSceneEffect()    { return { type:'ADD_WATER' }; }
  getNarrative()      { return 'Water channels carved into the earth. The soil drinks for the first time in years.'; }
}

export class NativeSpeciesAction extends InterventionAction {
  constructor() {
    super({ id:'native_species', label:'Native Species', icon:'🦎', cost:180,
            description:'Reintroduce endemic flora and fauna. Restore the food web.' });
  }
  getPlacementDelta() { return { biodiversity:28, vegetationCoverage:14, soilHydration:4 }; }
  getPassiveDelta()   { return { biodiversity:0.9, vegetationCoverage:0.4 }; }
  getSceneEffect()    { return { type:'ADD_SHRUBS', count:5, color:0x5a8c3a }; }
  getNarrative()      { return 'Ancient species return. The silence of the desert fills with life.'; }
}

export class SoilRestorationAction extends InterventionAction {
  constructor() {
    super({ id:'soil_restoration', label:'Soil Restoration', icon:'🪨', cost:150,
            description:'Biochar and compost application to rebuild degraded soil structure.' });
  }
  getPlacementDelta() { return { soilHydration:16, biodiversity:12, heatIndex:-5 }; }
  getPassiveDelta()   { return { soilHydration:0.6, biodiversity:0.5 }; }
  getSceneEffect()    { return { type:'ENRICH_TERRAIN' }; }
  getNarrative()      { return 'The soil darkens and softens. Earthworms return to the depths.'; }
}

export class SolarPumpsAction extends InterventionAction {
  constructor() {
    super({ id:'solar_pumps', label:'Solar Pumps', icon:'☀️', cost:300,
            description:'Solar-powered irrigation. High investment, reliable water delivery.' });
  }
  getPlacementDelta() { return { soilHydration:22, vegetationCoverage:10, heatIndex:-8 }; }
  getPassiveDelta()   { return { soilHydration:1.8, vegetationCoverage:0.5 }; }
  getSceneEffect()    { return { type:'ADD_SOLAR' }; }
  getNarrative()      { return 'The panels catch the same sun that burns — and turn it into water.'; }
}

/** Registry: id → instance */
export const ACTION_REGISTRY = new Map([
  ['agroforestry',    new AgroforestryAction()],
  ['water_retention', new WaterRetentionAction()],
  ['native_species',  new NativeSpeciesAction()],
  ['soil_restoration',new SoilRestorationAction()],
  ['solar_pumps',     new SolarPumpsAction()],
]);
