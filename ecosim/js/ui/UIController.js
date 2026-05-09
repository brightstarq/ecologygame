/**
 * UIController.js
 * SOLID (S): Only reads/writes DOM. No game logic.
 * SOLID (D): Depends on EventBus abstraction.
 */
export class UIController {
  constructor(bus) {
    this._bus = bus;
    this._prevHealth = 0;
    this._bindStaticButtons();
    this._bindActionCards();
    this._selectedCardId = null;
  }

  // ── Button wiring ─────────────────────────────────────────

  _bindStaticButtons() {
    document.getElementById('btn-end-turn')
      ?.addEventListener('click', () => {
        this._bus.emit('turn:end', {});
        document.getElementById('btn-end-turn').classList.add('turn-ripple');
        setTimeout(() => document.getElementById('btn-end-turn').classList.remove('turn-ripple'), 700);
      });

    document.getElementById('toast-close')
      ?.addEventListener('click', () => this.hideToast());

    document.getElementById('btn-restart')
      ?.addEventListener('click', () => this._bus.emit('game:restart', {}));

    document.getElementById('btn-start')
      ?.addEventListener('click', () => this._bus.emit('game:start', {}));
  }

  _bindActionCards() {
    document.querySelectorAll('.action-card').forEach(card => {
      card.addEventListener('click', () => {
        const actionId = card.dataset.action;
        const cost     = parseInt(card.dataset.cost, 10);
        const icon     = card.querySelector('.ac-icon')?.textContent?.trim();

        if (this._selectedCardId === actionId) {
          // Deselect
          this._selectedCardId = null;
          card.classList.remove('selected');
          this._bus.emit('action:deselected', {});
          return;
        }

        // Deselect previous
        document.querySelectorAll('.action-card.selected').forEach(c => c.classList.remove('selected'));

        this._selectedCardId = actionId;
        card.classList.add('selected');
        this._bus.emit('action:selected', { actionId, cost, icon });
      });
    });
  }

  // ── Metric updates ────────────────────────────────────────

  updateMetrics(state) {
    this._setStatPill('hydration',    state.soilHydration,      `${Math.round(state.soilHydration)}%`);
    this._setStatPill('vegetation',   state.vegetationCoverage, `${Math.round(state.vegetationCoverage)}%`);
    this._setStatPill('biodiversity', state.biodiversity,       `${Math.round(state.biodiversity)}%`);
    this._setHealthPill(state.ecosystemHealth);

    this._setText('stat-turn',   `${state.turn} / ${state.maxTurns}`);
    this._setText('stat-budget', `${state.budget.toLocaleString()} ¢`);
    this._setText('narr-turn-display', `Turn ${state.turn}`);

    // Budget low warning
    const budgetEl = document.getElementById('stat-budget');
    if (budgetEl) {
      budgetEl.classList.toggle('budget-low', state.budget < 200);
    }

    // Disable unaffordable cards
    document.querySelectorAll('.action-card').forEach(card => {
      const cost = parseInt(card.dataset.cost, 10);
      card.classList.toggle('disabled', !state.canAfford(cost));
    });

    this._prevHealth = state.ecosystemHealth;
  }

  _setStatPill(id, pct, label) {
    const barEl = document.getElementById(`bar-${id}`);
    const valEl = document.getElementById(`stat-${id}`);
    if (barEl) {
      barEl.style.width      = `${Math.max(2, pct)}%`;
      barEl.style.background =
        pct < 25 ? 'var(--danger)' :
        pct < 55 ? 'var(--warn)'   :
                   'var(--good)';
    }
    if (valEl) valEl.textContent = label;
  }

  _setHealthPill(health) {
    const pill = document.getElementById('pill-health');
    const val  = document.getElementById('stat-health');
    if (val) val.textContent = `${health}%`;
    if (pill) {
      pill.classList.remove('pulse-good', 'pulse-bad');
      if (health > this._prevHealth + 2) {
        pill.classList.add('pulse-good');
        setTimeout(() => pill.classList.remove('pulse-good'), 1200);
      } else if (health < this._prevHealth - 2) {
        pill.classList.add('pulse-bad');
        setTimeout(() => pill.classList.remove('pulse-bad'), 1200);
      }
    }
    const barEl = document.getElementById('bar-health');
    if (barEl) {
      barEl.style.width      = `${Math.max(2, health)}%`;
      barEl.style.background =
        health < 25 ? 'var(--danger)' :
        health < 55 ? 'var(--warn)'   :
                      'var(--good)';
    }
  }

  // ── Narrative ─────────────────────────────────────────────

  setNarrative(text) {
    const el = document.getElementById('narrative-text');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => { el.textContent = text; el.style.opacity = '1'; }, 300);
  }

  // ── Toast ─────────────────────────────────────────────────

  showToast(event) {
    const toast = document.getElementById('event-toast');
    if (!toast) return;
    toast.className = `event-toast toast-${event.type}`;
    document.getElementById('toast-icon').textContent  = event.icon;
    document.getElementById('toast-title').textContent = event.title;
    document.getElementById('toast-msg').textContent   = event.message;
    toast.classList.remove('hidden');

    // Auto-dismiss after 5s
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.hideToast(), 5000);
  }

  hideToast() {
    document.getElementById('event-toast')?.classList.add('hidden');
  }

  // ── Screen transitions ────────────────────────────────────

  showGame() {
    document.getElementById('intro-screen').style.opacity = '0';
    document.getElementById('intro-screen').style.pointerEvents = 'none';
    setTimeout(() => {
      document.getElementById('intro-screen').style.display = 'none';
      const gs = document.getElementById('game-screen');
      gs.classList.remove('hidden');
      gs.classList.add('entering');
    }, 600);
  }

  // ── Result modal ──────────────────────────────────────────

  showResult(state, isWin) {
    const modal  = document.getElementById('result-modal');
    const snap   = state.snapshot();

    document.getElementById('result-icon').textContent  = isWin ? '🌍' : '💀';
    document.getElementById('result-label').textContent = isWin ? 'Victory' : 'Defeat';
    document.getElementById('result-title').textContent = isWin ? 'Desert Reclaimed' : 'The Land Was Lost';
    document.getElementById('result-body').textContent  = isWin
      ? 'Through careful stewardship, you restored balance to this land. Life returns.'
      : 'The degradation was too severe. The desert claimed what remained.';

    document.getElementById('result-stats').innerHTML = `
      <div class="result-stat"><span class="rs-val">${snap.ecosystemHealth}%</span><span class="rs-label">Health</span></div>
      <div class="result-stat"><span class="rs-val">${snap.turn}</span><span class="rs-label">Turns Used</span></div>
      <div class="result-stat"><span class="rs-val">${snap.placementCount}</span><span class="rs-label">Interventions</span></div>
    `;

    modal.classList.remove('hidden');
  }

  // ── Deselect card ─────────────────────────────────────────

  deselectCard() {
    document.querySelectorAll('.action-card.selected').forEach(c => c.classList.remove('selected'));
    this._selectedCardId = null;
  }

  // ── Helpers ───────────────────────────────────────────────

  _setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  dismissLoading() {
    // handled inline for intro
  }
}
