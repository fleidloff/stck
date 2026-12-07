import { writeFileSync, mkdirSync } from "node:fs";

export type Close = { date: string; close: number };
export type State = "ON" | "OFF";

export const SYMBOL = "^SP500TR";
const SMA_DAYS = 200;
const ON_BAND = 1.02;
const OFF_BAND = 0.98;

export function computeSignal(closes: Close[]) {
  if (closes.length < SMA_DAYS) throw new Error(`need ${SMA_DAYS} closes, got ${closes.length}`);
  let sum = 0;
  let state: State | null = null;
  let since = "";
  let prev: State | null = null;
  let sma = 0;
  for (let i = 0; i < closes.length; i++) {
    sum += closes[i].close;
    if (i >= SMA_DAYS) sum -= closes[i - SMA_DAYS].close;
    if (i < SMA_DAYS - 1) continue;
    sma = sum / SMA_DAYS;
    const ratio = closes[i].close / sma;
    const next: State | null = ratio > ON_BAND ? "ON" : ratio < OFF_BAND ? "OFF" : state;
    prev = state;
    if (next !== state) since = closes[i].date;
    state = next;
  }
  if (!state) throw new Error("price never left the band, state unknown");
  const { date, close } = closes.at(-1)!;
  const onLine = ON_BAND * sma;
  const offLine = OFF_BAND * sma;
  const flipLine = state === "ON" ? offLine : onLine;
  return {
    symbol: SYMBOL,
    date,
    close,
    sma200: sma,
    ratio: close / sma,
    onLine,
    offLine,
    state,
    since,
    flipped: prev !== null && prev !== state,
    nextFlip: { to: state === "ON" ? "OFF" : "ON", line: flipLine, distancePct: (flipLine / close - 1) * 100 },
  };
}

export async function fetchCloses(): Promise<Close[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(SYMBOL)}?period1=0&period2=${Math.floor(Date.now() / 1000)}&interval=1d`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Yahoo ${res.status} ${res.statusText}`);
  const r = (await res.json()).chart?.result?.[0];
  const ts: number[] | undefined = r?.timestamp;
  const cl: (number | null)[] | undefined = r?.indicators?.quote?.[0]?.close;
  if (!ts || !cl || ts.length !== cl.length) throw new Error("Yahoo answer has no price series");
  const tz: string = r.meta.exchangeTimezoneName;
  const session = r.meta.currentTradingPeriod?.regular;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const now = Date.now() / 1000;
  const out: Close[] = [];
  for (let i = 0; i < ts.length; i++) {
    const c = cl[i];
    if (c == null || !(c > 0)) continue;
    if (session && now < session.end && ts[i] >= session.start) continue;
    const date = day.format(new Date(ts[i] * 1000));
    if (out.length && date <= out.at(-1)!.date) throw new Error(`dates out of order at ${date}`);
    out.push({ date, close: c });
  }
  return out;
}

if (import.meta.main) {
  const signal = { ...computeSignal(await fetchCloses()), generatedAt: new Date().toISOString() };
  mkdirSync("site", { recursive: true });
  writeFileSync("site/signal.json", JSON.stringify(signal, null, 2) + "\n");
  console.log(signal);
}
