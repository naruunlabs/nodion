// CAFEDAY 직접 제조 규칙(화면과 분리). 기존 퍼즐(cafe-v2)과 저장을 섞지 않는다
(function (root) {
  const KEY = 'cafe-day-v1', PRICE = 10, MILK = 20, CUPS = 3, GUESTS = ['pair', 'cheese', 'calico'];
  const MENU = { ame: { name: '아메리카노', steps: ['cup', 'shot', 'water'] }, latte: { name: '라떼', steps: ['cup', 'shot', 'milk'] } };
  const FRESH = () => ({ v: 1, day: 1, phase: 'front', n: 0, step: 0, coins: 0, milk: false, sold: 0, latteDay: 0 });
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  // 저장분이 깨졌으면 새로 시작한다. phase: front 문 열기 전 · serve 영업 중 · closed 마감
  const valid = d => !!d && int(d.day, 1, 1e6) && ['front', 'serve', 'closed'].includes(d.phase) && int(d.n, 0, d.phase === 'serve' ? CUPS - 1 : CUPS) && int(d.step, 0, 3) && int(d.coins, 0, 1e9) && typeof d.milk === 'boolean' && int(d.sold, 0, CUPS) && int(d.latteDay, 0, d.day);
  class Cafe {
    constructor(box) { this.box = box; this.d = FRESH(); try { const d = JSON.parse(box.getItem(KEY)); if (valid(d)) Object.assign(this.d, d); } catch {} }
    save() { try { this.box.setItem(KEY, JSON.stringify(this.d)); } catch {} }
    // 우유를 산 다음 날 첫 손님은 라떼, 그 뒤로는 번갈아. 우유가 없으면 라떼 주문은 나오지 않는다
    get order() { const { day, n, milk, latteDay } = this.d, menu = milk && (n === 0 && !latteDay || (day + n) % 2) ? 'latte' : 'ame'; return { who: GUESTS[n % GUESTS.length], menu, ...MENU[menu] }; }
    get next() { return this.d.phase !== 'serve' ? null : this.order.steps[this.d.step] || 'serve'; }
    get first() { return this.d.day === 1 && this.d.n === 0; }
    start() { if (this.d.phase !== 'front') return false; Object.assign(this.d, { phase: 'serve', n: 0, step: 0, sold: 0 }); this.save(); return true; }
    use(tool) { if (this.d.phase !== 'serve' || tool === 'serve' || tool !== this.next) return false; this.d.step++; this.save(); return true; }
    serve() {
      const d = this.d; if (this.next !== 'serve') return null; const o = this.order; if (o.menu === 'latte' && !d.latteDay) d.latteDay = d.day;
      d.coins += PRICE; d.sold++; d.step = 0; d.n++; if (d.n >= CUPS) d.phase = 'closed'; this.save(); return { ...o, pay: PRICE, last: d.phase === 'closed' };
    }
    get canBuy() { return this.d.phase === 'closed' && !this.d.milk && this.d.coins >= MILK; }
    buy() { if (!this.canBuy) return false; this.d.coins -= MILK; this.d.milk = true; this.save(); return true; }
    tomorrow() { if (this.d.phase !== 'closed') return false; Object.assign(this.d, { day: this.d.day + 1, phase: 'front', n: 0, step: 0, sold: 0 }); this.save(); return true; }
    // 마감 창가의 하루: low 고개만 → paws 첫 라떼 날 앞발이 닿음 → sit 다음 마감에 올라앉음 → nap 그 뒤로는 나란히 잠
    get perch() { const { day, latteDay } = this.d; return !latteDay ? 'low' : day === latteDay ? 'paws' : day === latteDay + 1 ? 'sit' : 'nap'; }
  }
  root.CafeDay = { KEY, PRICE, MILK, CUPS, MENU, Cafe };
  if (typeof module !== 'undefined') module.exports = root.CafeDay;
})(typeof globalThis !== 'undefined' ? globalThis : this);
