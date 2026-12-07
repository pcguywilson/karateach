// Sends the latest TV snapshot to the relay. Only the newest pending snapshot is sent,
// and sends never overlap, so the TV always ends on the latest state.

export const RELAY_URL = "https://karateach.karateach.workers.dev";
const SEND_TIMEOUT_MS = 6000;

export class Link {
  constructor({ onStatus = () => {} } = {}) {
    this.code = "";
    this.lastRev = 0;
    this.pending = null;
    this.busy = false;
    this.onStatus = onStatus;
    this.ok = null;
  }

  setCode(code) {
    this.code = String(code || "").trim().toUpperCase();
  }

  nextRev() {
    this.lastRev = Math.max(Date.now(), this.lastRev + 1);
    return this.lastRev;
  }

  // x is the game snapshot. It rides inside a valid v1 envelope.
  send(x) {
    if (!/^[A-Z0-9]{4,6}$/.test(this.code)) return;
    this.pending = {
      v: 1,
      rev: this.nextRev(),
      screen: "tier",
      prompt: "",
      choices: [],
      tier: null,
      banner: null,
      x,
    };
    this.pump();
  }

  async pump() {
    if (this.busy || !this.pending) return;
    this.busy = true;
    const body = this.pending;
    this.pending = null;
    try {
      // Give up after a few seconds so one stuck request can't hold up every later one.
      const res = await fetch(`${RELAY_URL}/rooms/${this.code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(SEND_TIMEOUT_MS) : undefined,
      });
      this.ok = res.ok || res.status === 409;
      if (!this.ok) this.onStatus(`TV link error ${res.status}`);
      else this.onStatus("");
    } catch (err) {
      this.ok = false;
      this.onStatus("TV link offline");
    }
    this.busy = false;
    if (this.pending) this.pump();
  }
}
