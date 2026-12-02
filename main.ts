import { runBars } from './vendor/makefun-bars.ts';

// P5b — buy-and-hold equal-weight dengan rebalance kecil tiap 120 bar.
//
// Bar 0: beli $240 dari masing-masing dari 4 xStocks (NVDAX, QQQX, SPYX,
// TSLAX), sisakan $40 cash. Setiap bar ke-120 (120, 240, ..., 1320):
// jual $10 posisi terbesar (by value di close terakhir) dan beli $10
// posisi terkecil, dari cash. Tanpa threshold: ke-11 rebalance selalu
// jalan, jadi total 4 + 11 x 2 = 26 trade — di atas guardrail race
// (>= 20 trade). Jual tidak pernah mendanai beli di reply yang sama,
// karena itulah cash $40 dipertahankan.
//
// Semua jumlah integer (USDC raw units, 1 USDC = 1_000_000). Deterministik:
// tidak membaca clock, environment, atau Math.random — keputusan hanya dari
// bar dan state yang dikirim harness.

const SYMBOLS = ['NVDAX', 'QQQX', 'SPYX', 'TSLAX'] as const;
const BUY_EACH = 240_000_000n; // $240 per aset di bar 0
const REBALANCE = 10_000_000n; // $10 per kaki rebalance
const EVERY = 120; // rebalance tiap 120 bar
const LAST_REBALANCE = 1320; // rebalance terakhir
const MAX_SLIPPAGE_BPS = 100;

await runBars({
  onBatch(state) {
    if (state.warmingUp) return [];
    // bar dihitung dari batch tradable pertama (seq == warmupBars),
    // jadi bar 0 = batch pertama yang boleh trading.
    const bar = state.seq - state.warmupBars;

    if (bar === 0) {
      return SYMBOLS.map((symbol) => ({
        side: 'buy' as const,
        symbol,
        notional_quote_units: BUY_EACH,
        max_slippage_bps: MAX_SLIPPAGE_BPS,
      }));
    }

    if (bar % EVERY === 0 && bar <= LAST_REBALANCE) {
      let largest: string | null = null;
      let smallest: string | null = null;
      let largestValue = -1n;
      let smallestValue: bigint | null = null;
      for (const symbol of SYMBOLS) {
        const pos = state.positions.get(symbol);
        if (!pos) continue;
        const value = state.value(symbol, pos.qty);
        if (value > largestValue) {
          largestValue = value;
          largest = symbol;
        }
        if (smallestValue === null || value < smallestValue) {
          smallestValue = value;
          smallest = symbol;
        }
      }
      if (largest === null || smallest === null || largest === smallest) return [];
      const largestPos = state.positions.get(largest)!;
      // qty yang nilainya $10 di close terakhir (dibulatkan ke bawah).
      // Validasi runtime: jangan pernah jual melebihi posisi yang dipegang
      // (bila nilainya jatuh di bawah $10, kosongkan posisi saja — itu
      // diizinkan), dan jangan beli melebihi cash yang ada; bila cash di
      // bawah min notional $1, lewati kaki beli rebalance ini.
      let sellQty = (largestPos.qty * REBALANCE) / largestValue;
      if (sellQty > largestPos.qty) sellQty = largestPos.qty;
      if (sellQty <= 0n) return [];
      const buyAmount = state.cash < REBALANCE ? state.cash : REBALANCE;
      const orders = [
        { side: 'sell' as const, symbol: largest, qty: sellQty, max_slippage_bps: MAX_SLIPPAGE_BPS },
      ];
      if (buyAmount >= 1_000_000n) {
        orders.push({ side: 'buy' as const, symbol: smallest, notional_quote_units: buyAmount, max_slippage_bps: MAX_SLIPPAGE_BPS });
      }
      return orders;
    }

    return [];
  },
});
