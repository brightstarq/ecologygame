/**
 * RandomEventEngine.js
 * SOLID (S): Only generates and resolves random ecological events.
 * SOLID (O): New events added by extending EVENTS array — no logic changes.
 */

const EVENTS = [
  {
    id:       'drought',
    title:    'Drought Warning',
    message:  'A severe dry spell grips the region. Soil moisture plummets.',
    icon:     '☀️',
    type:     'danger',
    chance:   0.18,
    delta:    { soilHydration: -18, vegetationCoverage: -8, heatIndex: 14 },
    narrative: 'The sun beats without mercy. Rivers crack. Your plants struggle to survive.',
  },
  {
    id:       'wildfire',
    title:    'Wildfire Outbreak',
    message:  'Dry conditions sparked a fire along the eastern edge. Vegetation lost.',
    icon:     '🔥',
    type:     'danger',
    chance:   0.12,
    delta:    { vegetationCoverage: -22, biodiversity: -15, heatIndex: 10 },
    narrative: 'Smoke on the horizon. The fire consumed what little green remained.',
  },
  {
    id:       'dust_storm',
    title:    'Dust Storm',
    message:  'A wall of dust has stripped topsoil and reduced visibility to zero.',
    icon:     '🌪️',
    type:     'warn',
    chance:   0.15,
    delta:    { soilHydration: -10, biodiversity: -8, heatIndex: 6 },
    narrative: 'The wind howls and carries the land away grain by grain.',
  },
  {
    id:       'locust_swarm',
    title:    'Locust Swarm',
    message:  'A swarm of desert locusts has decimated vegetation across the grid.',
    icon:     '🦗',
    type:     'warn',
    chance:   0.10,
    delta:    { vegetationCoverage: -16, biodiversity: -10 },
    narrative: 'They came in a cloud and left nothing but bare earth.',
  },
  {
    id:       'rain_shower',
    title:    'Unexpected Rain',
    message:  'An unusual rainfall blessed the region. Soil moisture recovers.',
    icon:     '🌧️',
    type:     'good',
    chance:   0.14,
    delta:    { soilHydration: 20, vegetationCoverage: 8, heatIndex: -10 },
    narrative: 'The clouds broke open. Every root drinks deep.',
  },
  {
    id:       'seed_dispersal',
    title:    'Natural Seed Dispersal',
    message:  'Wind and birds brought seeds from a distant fertile area.',
    icon:     '🌱',
    type:     'good',
    chance:   0.12,
    delta:    { vegetationCoverage: 10, biodiversity: 8 },
    narrative: 'Life finds a way. New shoots push through the sand.',
  },
  {
    id:       'international_aid',
    title:    'Conservation Grant',
    message:  'An international environmental fund has provided emergency resources.',
    icon:     '🏛️',
    type:     'good',
    chance:   0.08,
    budgetBonus: 200,
    delta:    {},
    narrative: 'The world watches. Support arrives just in time.',
  },
];

export class RandomEventEngine {
  constructor() {
    this._lastEventId = null;
  }

  /**
   * Roll for an event this turn. Returns an event object or null.
   * Prevents the same event back-to-back.
   * @param {number} turnNumber
   * @returns {object|null}
   */
  roll(turnNumber) {
    // No events on turn 1
    if (turnNumber <= 1) return null;

    const candidates = EVENTS.filter(e => e.id !== this._lastEventId);
    const rand = Math.random();
    let cumulative = 0;

    for (const event of candidates) {
      cumulative += event.chance;
      if (rand < cumulative) {
        this._lastEventId = event.id;
        return event;
      }
    }

    return null;
  }

  /**
   * Apply event effects to state.
   * @param {object} event
   * @param {import('../core/EcoState.js').EcoState} state
   */
  applyEvent(event, state) {
    if (event.delta) state.applyDelta(event.delta);
    if (event.budgetBonus) state.budget += event.budgetBonus;
  }
}
