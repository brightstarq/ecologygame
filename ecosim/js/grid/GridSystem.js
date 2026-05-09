/**
 * GridSystem.js
 * SOLID (S): Manages only the DOM grid overlay for click-to-place.
 * SOLID (D): Depends on EventBus, not on GameController directly.
 */
export class GridSystem {
  /**
   * @param {HTMLElement}  container
   * @param {EventBus}     bus
   * @param {number}       cols
   * @param {number}       rows
   */
  constructor(container, bus, cols = 12, rows = 10) {
    this._container = container;
    this._bus       = bus;
    this._cols      = cols;
    this._rows      = rows;
    this._cells     = new Map(); // cellId → { el, occupied, actionId }
    this._selectedAction = null;

    this._build();
    this._bus.on('action:selected', ({ actionId, icon }) => {
      this._selectedAction = { actionId, icon };
      this._updateCellCursors();
    });
    this._bus.on('action:deselected', () => {
      this._selectedAction = null;
      this._updateCellCursors();
    });
  }

  _cellId(col, row) { return `${col}_${row}`; }

  _build() {
    this._container.style.gridTemplateColumns = `repeat(${this._cols}, 1fr)`;
    this._container.style.gridTemplateRows    = `repeat(${this._rows}, 1fr)`;

    for (let r = 0; r < this._rows; r++) {
      for (let c = 0; c < this._cols; c++) {
        const id  = this._cellId(c, r);
        const el  = document.createElement('div');
        el.className = 'grid-cell';
        el.dataset.col = c;
        el.dataset.row = r;

        el.addEventListener('click', () => this._onCellClick(c, r));
        el.addEventListener('mouseenter', () => this._onCellHover(el));
        el.addEventListener('mouseleave', () => this._onCellLeave(el));

        this._container.appendChild(el);
        this._cells.set(id, { el, occupied: false, actionId: null });
      }
    }
  }

  _onCellClick(col, row) {
    if (!this._selectedAction) return;
    const id   = this._cellId(col, row);
    const cell = this._cells.get(id);
    if (!cell || cell.occupied) return;

    // Mark occupied
    cell.occupied = true;
    cell.actionId = this._selectedAction.actionId;
    cell.el.classList.add('occupied');
    cell.el.dataset.actionIcon = this._selectedAction.icon;

    // Emit placement event
    this._bus.emit('grid:placed', {
      cellId:   id,
      col, row,
      actionId: this._selectedAction.actionId,
    });

    // Deselect
    this._selectedAction = null;
    this._updateCellCursors();
  }

  _onCellHover(el) {
    if (!this._selectedAction) return;
    el.dataset.previewIcon = this._selectedAction.icon;
    el.classList.add('can-place');
  }

  _onCellLeave(el) {
    el.classList.remove('can-place');
  }

  _updateCellCursors() {
    this._cells.forEach(({ el, occupied }) => {
      el.style.cursor = this._selectedAction && !occupied ? 'crosshair' : 'default';
    });
  }

  /** Mark a cell occupied externally (e.g. loaded save) */
  occupyCell(col, row, actionId, icon) {
    const id   = this._cellId(col, row);
    const cell = this._cells.get(id);
    if (!cell) return;
    cell.occupied  = true;
    cell.actionId  = actionId;
    cell.el.classList.add('occupied');
    cell.el.dataset.actionIcon = icon;
  }

  reset() {
    this._cells.forEach(({ el }) => {
      el.classList.remove('occupied', 'can-place');
      delete el.dataset.actionIcon;
    });
    this._cells.forEach(cell => {
      cell.occupied = false;
      cell.actionId = null;
    });
    this._selectedAction = null;
  }
}
