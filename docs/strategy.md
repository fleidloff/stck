# Strategy: 50/50 S&P 500 with a banded 2x leg

Not financial advice. Taxes are ignored.

## Rule

- **Core, 50 %:** iShares Core S&P 500 UCITS ETF Acc (SXR8, IE00B5BMR087). Never sold by the rule.
- **Leg, 50 %:** Xtrackers S&P 500 2x Leveraged Daily Swap UCITS ETF 1C (DBPG, LU0411078552). Held only while the signal is ON. While OFF, this half is cash.
- **Signal:** the daily close of ^SP500TR (S&P 500 Total Return, USD) against its 200-day simple moving average.
  - Ratio above 1.02: ON.
  - Ratio below 0.98: OFF.
  - Otherwise: no change.
- The state is recomputed from the full index history on every run, so it needs no stored state.

## Orders

- Evening, after the US close: read the signal.
- Next morning, Tradegate 9:15–10:00, day orders, whole shares.
- OFF → ON: buy DBPG for half of the total value, limit = last price + 0.5 %. Trade SXR8 only if it is 500 € or more away from the other half.
- ON → OFF: sell all DBPG, limit = last price − 0.5 %. Keep the cash.
- No stop-loss, no profit target.
- Not filled: place the order again next morning. If the signal turned back first, cancel it.

## Why this rule

A 2x S&P 500 fund held without a filter fell more than 80 % in past crashes. Most deep falls began with the index below its 200-day average, so the band switches the leverage off early. The ±2 % band is the whipsaw guard: a market that moves sideways inside it causes no orders. The core half keeps the plan invested when the signal lags.

## Evidence

Backtest in EUR, 2006–2025. Brackets: 1989+ in local currency. P = chance of a drawdown over 50 % within 5 years, from block bootstraps of index returns.

| Candidate | CAGR | Max drawdown | Worst year | P | Orders/yr |
|---|---|---|---|---|---|
| **50/50 band (this rule)** | **13.1 %** | **37–39 % (41 %)** | −29 % | **1.0–3.5 %** | 2.3 |
| 2x band, full | 14.1–14.7 % | 37–40 % (42 %) | −33 % | 4.5–24 % | 1.7 |
| S&P 500 1x buy and hold | 11.1 % | 51 % (55 %) | −34 % | 1.7–10 % | 0 |
| S&P 500 2x buy and hold | 14.8 % | 83 % (88 %) | −66 % | 42–50 % | 0 |

Rejected along the way: dip-buying and dual momentum (lower return after fees), unfiltered 2x (drawdowns of 59–73 %), and re-tuning the band (a re-tuned version fell 55 %).

## Caveats

- The 2x fund resets daily and loses value in sideways markets.
- It uses swaps, so it carries counterparty risk.
- TER and swap costs: the model is about 0.7 pt/yr too kind. With 1 pt more drag the drawdown risk rises by at most 0.4 pt.
- Backtest engines differed by up to 3 pts CAGR. The 1989+ series ignores currency.
- The rule was chosen knowing 2008, 2020 and 2022. Only results from now on count. Expect years like 2026, when the full 2x band trailed plain holding by 27 points.
