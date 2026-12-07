# stck

A static page that shows the daily ON/OFF signal of one fixed ETF rule: a 50/50 S&P 500 core plus a 2x leg, switched by ^SP500TR against its 200-day average with a ±2 % band. See [docs/strategy.md](docs/strategy.md).

- `signal.ts` fetches the full ^SP500TR history from Yahoo, computes the signal and writes `site/signal.json`.
- `site/index.html` shows it.
- `.github/workflows/pages.yml` runs every weekday evening after the US close (and once more before the European morning), then deploys `site/` to GitHub Pages.

```sh
npm test        # Node 24+, no dependencies
npm run build   # writes site/signal.json
```

Not financial advice.
