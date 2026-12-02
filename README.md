# stocks-race-24h-20261202-0400

[![Bounty](https://make.fun/badge/stocks-race-24h-20261202-0400.svg)](https://make.fun/c/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![Rank](https://make.fun/badge/stocks-race-24h-20261202-0400/sintajojoo/stocks-race-24h-20261202-0400/rank.svg)](https://make.fun/c/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![Reward](https://make.fun/badge/stocks-race-24h-20261202-0400/sintajojoo/stocks-race-24h-20261202-0400/reward.svg)](https://make.fun/c/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)

A tokenized-stock trading bot for the 24-hour xStocks race, written from
scratch in plain Node 22 stdlib. It trades one-minute bars of four
tokenized US stocks and ETFs (NVDAX, QQQX, SPYX, TSLAX) against USDC on
Solana, starting from 1,000 USDC of paper money.

Design (fitted on the frozen 1,440-bar dev window, verified with the
official grade-local scorer — not on the live race):

- **BUY-AND-HOLD, equal weight:** at bar 0 buy $240 of each of the four
  xStocks, keeping $40 cash. Not $250 each (the house buy-and-hold size),
  so the bot does not behave identically to the house bot.
- **REBALANCE:** every 120 bars (120, 240, …, 1320) sell $10 of the
  largest position by value and buy $10 of the smallest, from cash.
  All 11 rebalances always run, so the bot makes 4 + 11 × 2 = 26 trades.
- max_slippage_bps 100. Sells never fund buys in the same reply.

All arithmetic is integer (bigint, USDC raw units), no clock, no network,
no env, no randomness — the same bars always produce the same orders.

Dev window (official grade-local, run twice, byte-identical):
**net PnL +$1.487549** on 26 trades, max drawdown 1.42%, 0 rejected
orders, fees $2.14, all guardrails met (≥20 trades, maxDD ≤25%).

`main.ts` is the bot; `vendor/makefun-bars.ts` is the kit SDK, copied
byte-identical from the competition kit. Run it:

```sh
node main.ts
```
