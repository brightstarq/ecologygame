/**
 * EcoState.js — Single source of truth for all game state.
 * SOLID (S): Only holds and mutates data. No rendering or UI.
 */
export class EcoState {
  constructor(config = {}) {
    // ── Ecological indicators ──
    this.soilHydration       = config.soilHydration      ?? 5;
    this.vegetationCoverage  = config.vegetationCoverage ?? 3;
    this.heatIndex           = config.heatIndex          ?? 88;
    this.biodiversity        = config.biodiversity       ?? 2;

    // ── Turn & economy ──
    this.turn        = 1;
    this.maxTurns    = config.maxTurns    ?? 20;
    this.budget      = config.budget      ?? 1200;
    this.targetHealth = config.targetHealth ?? 65;

    // ── Grid placements: Map<cellId, actionId> ──
    this.placements = new Map();

    // ── Active random events this turn ──
    this.activeEvent = null;

    // ── Game status ──
    this.status = 'playing'; // 'playing' | 'won' | 'lost'
  }

  // ── Computed ──────────────────────────────────────────────

  get ecosystemHealth() {
    return Math.round(
      this.soilHydration      * 0.28 +
      this.vegetationCoverage * 0.30 +
      (100 - this.heatIndex)  * 0.22 +
      this.biodiversity       * 0.20
    );
  }

  get turnsRemaining() { return this.maxTurns - this.turn + 1; }

  get isGameOver() { return this.status !== 'playing'; }

  // ── Mutations ─────────────────────────────────────────────

  applyDelta(delta) {
    const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
    if (delta.soilHydration      !== undefined) this.soilHydration      = clamp(this.soilHydration      + delta.soilHydration);
    if (delta.vegetationCoverage !== undefined) this.vegetationCoverage = clamp(this.vegetationCoverage + delta.vegetationCoverage);
    if (delta.heatIndex          !== undefined) this.heatIndex          = clamp(this.heatIndex          + delta.heatIndex);
    if (delta.biodiversity       !== undefined) this.biodiversity       = clamp(this.biodiversity       + delta.biodiversity);
  }

  /** Natural degradation per turn without enough investment */
  applyNaturalDecay() {
    const placementCount = this.placements.size;
    // More placements = slower decay
    const factor = Math.max(0, 1 - placementCount * 0.08);
    this.applyDelta({
      soilHydration:      -(1.5 * factor),
      vegetationCoverage: -(1.0 * factor),
      heatIndex:           (1.2 * factor),
      biodiversity:       -(0.8 * factor),
    });
  }

  spendBudget(amount) {
    this.budget = Math.max(0, this.budget - amount);
  }

  canAfford(cost) { return this.budget >= cost; }

  placeAction(cellId, actionId) {
    this.placements.set(cellId, actionId);
  }

  advanceTurn() {
    this.turn += 1;
  }

  checkWinLose() {
    if (this.ecosystemHealth >= this.targetHealth) {
      this.status = 'won';
    } else if (this.turn > this.maxTurns || this.ecosystemHealth <= 0) {
      this.status = 'lost';
    }
  }

  snapshot() {
    return {
      soilHydration:      this.soilHydration,
      vegetationCoverage: this.vegetationCoverage,
      heatIndex:          this.heatIndex,
      biodiversity:       this.biodiversity,
      ecosystemHealth:    this.ecosystemHealth,
      turn:               this.turn,
      budget:             this.budget,
      placementCount:     this.placements.size,
      status:             this.status,
    };
  }
}
