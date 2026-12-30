// 블루투스 심박을 읽는다. 표준 심박 서비스(0x180D)를 내보내는 워치와 가슴띠면 된다. 되는 기기는 README.md
// 심박은 이 화면의 메모리에만 둔다. 저장하거나 보내지 않는다.
const OLD = 10e3; // 10초 넘게 새 값이 없으면 모르는 것으로 본다
// 심박 측정값(0x2A37) 한 개. 몸에서 떨어졌다고 하거나 0이면 null
export function parseHeart(v) {
  if (!v || v.byteLength < 2) return null;
  const f = v.getUint8(0), wide = f & 1; if (wide && v.byteLength < 3) return null;
  if ((f & 6) === 4) return null; // 접촉을 볼 수 있는 기기가 "안 닿음"이라고 함
  const n = wide ? v.getUint16(1, true) : v.getUint8(1); return n >= 25 && n <= 250 ? n : null;
}
export class Watch {
  constructor({ bluetooth = globalThis.navigator?.bluetooth, now = Date.now, wait = ms => new Promise(r => setTimeout(r, ms)), onState = () => {} } = {}) { Object.assign(this, { bluetooth, now, wait, onState, state: "연결 안 됨", hr: null, at: -Infinity, device: null, closed: false }); }
  get can() { return Boolean(this.bluetooth); }
  set(s) { this.state = s; this.onState(s); }
  // 단추를 눌렀을 때만 부를 수 있다(브라우저 규칙). 고르기를 그만두면 false
  async connect() {
    if (!this.can) throw new Error("이 브라우저는 블루투스 심박을 읽지 못해. 안드로이드 크롬에서 열어 줘.");
    let d; try { d = await this.bluetooth.requestDevice({ filters: [{ services: ["heart_rate"] }] }); } catch (e) { if (e.name === "NotFoundError") return false; throw new Error("블루투스를 쓸 수 없어. 휴대폰의 블루투스와 권한을 확인해 줘."); }
    this.close(); this.closed = false; this.device = d;
    this.lost = () => { this.hr = null; if (!this.closed) this.again(); };
    d.addEventListener("gattserverdisconnected", this.lost);
    try { await this.open(); } catch { this.close(); throw new Error("연결하지 못했어. 워치에서 심박 보내기를 켰는지 봐 줘."); }
    return true;
  }
  async open() {
    const d = this.device; this.set("연결하는 중");
    const c = await (await (await d.gatt.connect()).getPrimaryService("heart_rate")).getCharacteristic("heart_rate_measurement");
    if (this.closed || this.device !== d) { if (d.gatt.connected) d.gatt.disconnect(); return; }
    this.stop?.(); const read = e => { this.hr = parseHeart(e.target.value); this.at = this.now(); };
    c.addEventListener("characteristicvaluechanged", read); this.stop = () => c.removeEventListener("characteristicvaluechanged", read);
    await c.startNotifications(); this.set("연결됨");
  }
  // 끊기면 다시 잇는다. 3분쯤 해 보고 안 되면 멈춘다.
  async again() {
    if (this.busy) return; this.busy = true; const d = this.device;
    try {
      for (let i = 0; i < 12 && !this.closed && this.device === d; i++) {
        this.set("다시 연결하는 중"); await this.wait(Math.min(15e3, 2e3 * (i + 1)));
        if (this.closed || this.device !== d) return;
        try { await this.open(); if (d.gatt.connected !== false) return; } catch {}
      }
      if (!this.closed && this.device === d) this.set("끊어짐");
    } finally { this.busy = false; }
  }
  read() { return this.now() - this.at <= OLD ? this.hr : null; }
  close() {
    this.closed = true; this.stop?.(); this.stop = null; this.hr = null; const d = this.device; this.device = null;
    if (d) { d.removeEventListener("gattserverdisconnected", this.lost); if (d.gatt.connected) d.gatt.disconnect(); this.set("연결 안 됨"); }
  }
}
