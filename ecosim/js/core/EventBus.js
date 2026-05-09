/**
 * EventBus.js — Pub/Sub decoupling layer
 * SOLID (D): All systems depend on this abstraction.
 */
export class EventBus {
  constructor() { this._map = new Map(); }

  on(event, cb)  {
    if (!this._map.has(event)) this._map.set(event, []);
    this._map.get(event).push(cb);
    return this;
  }

  emit(event, data) {
    (this._map.get(event) || []).forEach(cb => cb(data));
    return this;
  }

  off(event, cb) {
    if (this._map.has(event))
      this._map.set(event, this._map.get(event).filter(f => f !== cb));
    return this;
  }
}
