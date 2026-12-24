// ── Offers ───────────────────────────────────────────────────────────────────
// The last twelve months replayed hour by hour, from Home Assistant's long-term statistics, against each offer: what
// the same consumption would have cost with it.
import { rcDayStart, rcParts, rcWall } from "./zone.js";

// The regulated tariff (Tarif Bleu, taxes included). Subscriptions per month by subscribed power (kVA), prices per kWh.
// The same subscriptions for Base and peak / off-peak; Tempo starts at 6 kVA.
export const TF_TARIFF = {
  since: "2026-12-01",
  monthly: { 3: 12.13, 6: 15.86, 9: 19.88, 12: 23.76, 15: 27.4, 18: 31.14, 24: 39.14, 30: 46.47, 36: 53.88 },
  tempo_monthly: { 6: 15.8, 9: 19.7, 12: 23.5, 15: 27.01, 18: 30.69, 24: 38.21, 30: 45.82, 36: 53.76 },
  // Up to 6 kVA, then above.
  base: [0.2001, 0.1985],
  peak: 0.2142,
  off_peak: 0.1589,
  tempo: { blue: [0.1654, 0.1356], white: [0.1921, 0.1536], red: [0.7295, 0.1615] },
};
export const TF_POWERS = Object.keys(TF_TARIFF.monthly).map(Number);
export const TF_OFF_PEAK = "22:00-06:00";

// The regulated power for a number of kVA: the smallest one that covers it.
export const tfPower = (v) => TF_POWERS.find((p) => p >= (Number(v) || 6)) ?? TF_POWERS.at(-1);

// "22:00-06:00, 12:30-14:30" (or a list of them) → [[from, to], …] in minutes; a range over midnight is cut in two.
export const tfRanges = (text) => {
  const out = [];
  for (const m of [text].flat().join(",").matchAll(/(\d{1,2})[:hH]?(\d{2})?\s*[-–]\s*(\d{1,2})[:hH]?(\d{2})?/g)) {
    const a = (Number(m[1]) * 60 + Number(m[2] || 0)) % 1440;
    const b = Number(m[3]) * 60 + Number(m[4] || 0);
    if (b > a) out.push([a, Math.min(b, 1440)]);
    else if (b < a) out.push([a, 1440], [0, b]);
  }
  return out;
};

// The share of each hour of the day in the ranges: off-peak hours often start at half past.
export const tfShares = (ranges) =>
  Array.from({ length: 24 }, (_, h) => Math.min(1, ranges.reduce((s, [a, b]) => s + Math.max(0, Math.min(b, h * 60 + 60) - Math.max(a, h * 60)), 0) / 60));

const TF_DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const TF_TEMPO_OFF = tfShares(tfRanges(TF_OFF_PEAK));
const tfNum = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

// The card's currency: its ISO code (EUR when missing or invalid), its decimals, and the gap under which two totals are
// the same price (one euro, so 100 for a currency without decimals).
const tfCurrencies = new Map();
export const tfCurrency = (v) => {
  const key = typeof v === "string" ? v.trim().toUpperCase() : "";
  let c = tfCurrencies.get(key);
  if (!c) {
    let code = "EUR";
    let digits = 2;
    try {
      digits = new Intl.NumberFormat("en", { style: "currency", currency: key }).resolvedOptions().maximumFractionDigits;
      code = key;
    } catch {
      // Missing or invalid: euros.
    }
    c = { code, digits, unit: 10 ** (2 - digits), eur: code === "EUR" };
    tfCurrencies.set(key, c);
  }
  return c;
};

// The tiers of an offer, by monthly kWh: `bounds` (upper limits, ascending) and one more price than bounds, the one
// beyond the last limit (the open tier, else the last price goes on). Entries without a valid price are ignored.
const tfTiers = (o) => {
  const bounded = new Map();
  let open = null;
  for (const t of Array.isArray(o?.tiers) ? o.tiers : []) {
    const price = tfNum(t?.price);
    if (price == null || price < 0) continue;
    const to = t.up_to ?? t.up_to_kwh;
    if (to == null || to === "") open = price;
    else if (tfNum(to) > 0) bounded.set(tfNum(to), price);
  }
  const bounds = [...bounded.keys()].sort((a, b) => a - b);
  if (!bounds.length && open == null) return null;
  const prices = bounds.map((b) => bounded.get(b));
  prices.push(open ?? prices.at(-1));
  return { bounds, prices, lines: prices.map((p, i) => ["tier", p, undefined, [bounds[i - 1] ?? 0, bounds[i] ?? null]]) };
};

// What `kwh` more cost when `used` kWh of the month are already counted: the hour that crosses a limit is shared.
const tfTierCost = ({ bounds, prices }, used, kwh) => {
  let cost = 0;
  let left = kwh;
  for (let i = 0; left > 0; i++) {
    const room = i < bounds.length ? bounds[i] - used : Infinity;
    if (room <= 0) continue;
    const part = Math.min(left, room);
    cost += part * prices[i];
    used += part;
    left -= part;
  }
  return cost;
};

// An offer of the config: `price` at any other time, `off_peak` during the off-peak hours, `weekend` on Saturdays and
// Sundays, or `rates` (price, days, hours), the first that matches. With `tiers` (the price by monthly kWh) it has one
// price per tier: no other price applies.
const tfOwn = (o, i, base, shares) => {
  const price = tfNum(o?.price);
  const tiers = tfTiers(o);
  if ((price == null && !tiers) || !o.name) return null;
  if (tiers) {
    // `price` is the first tier's: the replay works out the cost from `tiers`.
    return { key: `own-${i}`, name: String(o.name), icon: o.icon || "mdi:file-document-outline", monthly: tfNum(o.monthly) ?? base, lines: tiers.lines, price: () => tiers.prices[0], tiers };
  }
  const rates = (Array.isArray(o.rates) ? o.rates : [])
    .map((r) => ({ price: tfNum(r?.price), days: r?.days ? [r.days].flat().map((d) => TF_DAYS.indexOf(String(d).slice(0, 3).toLowerCase())) : null, shares: r?.hours ? tfShares(tfRanges(r.hours)) : null, label: r?.name }))
    .filter((r) => r.price != null);
  if (tfNum(o.weekend) != null) rates.push({ price: tfNum(o.weekend), days: [0, 6], key: "weekend" });
  if (tfNum(o.off_peak) != null) rates.push({ price: tfNum(o.off_peak), shares, key: "off_peak" });
  return {
    key: `own-${i}`,
    name: String(o.name),
    icon: o.icon || "mdi:file-document-outline",
    monthly: tfNum(o.monthly) ?? base,
    lines: [[rates.length ? "peak" : "", price], ...rates.map((r) => [r.key || "", r.price, r.label])],
    price: (h) => {
      let left = 1;
      let sum = 0;
      for (const r of rates) {
        if (left <= 0 || (r.days && !r.days.includes(h.dow))) continue;
        const part = Math.min(left, r.shares ? r.shares[h.h] : 1);
        sum += part * r.price;
        left -= part;
      }
      return sum + left * price;
    },
  };
};

// The offers compared: the regulated ones at this power (euros: none in another currency), then the config's own.
// `tempo`: whether its calendar is known.
export const tfOffers = (config, { tempo = true, power = tfPower(config.power) } = {}) => {
  const T = TF_TARIFF;
  const eur = tfCurrency(config.currency).eur;
  const shares = tfShares(tfRanges(config.off_peak || TF_OFF_PEAK));
  const only = Array.isArray(config.compare) ? config.compare : ["base", "hphc", "tempo"];
  const base = T.base[power > 6 ? 1 : 0];
  const all = [
    { key: "base", icon: "mdi:flash", monthly: T.monthly[power], lines: [["", base]], price: () => base },
    { key: "hphc", icon: "mdi:theme-light-dark", monthly: T.monthly[power], lines: [["peak", T.peak], ["off_peak", T.off_peak]], price: (h) => T.peak + (T.off_peak - T.peak) * shares[h.h] },
    {
      key: "tempo",
      icon: "mdi:calendar-star",
      monthly: T.tempo_monthly[power],
      lines: Object.entries(T.tempo).map(([k, v]) => [k, v]),
      price: (h) => {
        const [p, o] = T.tempo[h.color];
        return p + (o - p) * TF_TEMPO_OFF[h.h];
      },
    },
  ].filter((o) => eur && only.includes(o.key) && o.monthly && (o.key !== "tempo" || tempo));
  // The regulated subscription is in euros: no default in another currency.
  const own = (Array.isArray(config.offers) ? config.offers : []).map((o, i) => tfOwn(o, i, eur ? T.monthly[power] : 0, shares)).filter(Boolean);
  return [...all, ...own];
};

const tfPad = (n) => String(n).padStart(2, "0");
const tfDay = (y, mo, d) => {
  const t = new Date(Date.UTC(y, mo, d));
  return `${t.getUTCFullYear()}-${tfPad(t.getUTCMonth() + 1)}-${tfPad(t.getUTCDate())}`;
};

// ── History ──────────────────────────────────────────────────────────────────
// The hours of the statistics as the offers read them. With a whole year behind, the last twelve full months; else
// everything there is, up to last night (`full: false`). A Tempo day starts at 6: the night before belongs to the
// colour of the day before.
const tfHoursKept = new WeakMap();
export const tfHours = (rows, now, tz) => {
  // Shared by the cards of the page: the year is read once, its hours are worked out once.
  const key = `${tz ?? ""} ${rcDayStart(now, tz)}`;
  const kept = tfHoursKept.get(rows);
  if (kept?.key === key) return kept.value;
  const value = tfHoursOf(rows, now, tz);
  tfHoursKept.set(rows, { key, value });
  return value;
};

// The wall clock of the hours of a year, in order: the zone is asked once a day, and at each hour of the days when the
// clocks change (8,760 questions otherwise, a tenth of a second on a fast computer).
const tfClock = (tz) => {
  let from = 0;
  let to = 0;
  let shift = 0;
  const off = (t) => {
    const w = rcParts(t, tz);
    return Date.UTC(w.y, w.mo, w.d, w.h, w.mi) - Math.floor(t / 60e3) * 60e3;
  };
  return (t) => {
    if (t < from || t >= to) {
      shift = off(t);
      from = t;
      to = off(t + 864e5) === shift ? t + 864e5 : t + 1;
    }
    const d = new Date(t + shift);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), dow: d.getUTCDay() };
  };
};

const tfHoursOf = (rows, now, tz) => {
  const p = rcParts(now, tz);
  const start = rcWall(p.y, p.mo - 12, 1, 0, 0, tz);
  const month = rcWall(p.y, p.mo, 1, 0, 0, tz);
  const sums = new Map();
  for (const r of rows) {
    const t = typeof r.start === "number" ? r.start : Date.parse(r.start);
    // A meter set back (replaced, corrected) counts for nothing in that hour.
    if (t >= start && Number.isFinite(r.change)) sums.set(t, (sums.get(t) || 0) + Math.max(0, r.change));
  }
  const times = [...sums.keys()].sort((a, b) => a - b);
  const full = times.length > 0 && times[0] < start + 3 * 864e5;
  const end = full ? month : rcDayStart(now, tz);
  const hours = [];
  const clock = tfClock(tz);
  let last = null;
  for (const t of times) {
    if (t >= end) break;
    const w = clock(t);
    if (last?.d !== w.d || last.mo !== w.mo || last.y !== w.y) last = { y: w.y, mo: w.mo, d: w.d, month: `${w.y}-${tfPad(w.mo + 1)}`, day: tfDay(w.y, w.mo, w.d), before: tfDay(w.y, w.mo, w.d - 1) };
    hours.push({ kwh: sums.get(t), h: w.h, dow: w.dow, month: last.month, day: last.day, tempo: w.h < 6 ? last.before : last.day });
  }
  return { hours, full };
};

// Where the grid's energy is read from: the config's sensors, else the Energy dashboard's grid consumption.
export const tfMeters = async (hass, energy) => {
  const own = [energy ?? []].flat().filter(Boolean);
  if (own.length) return own;
  const prefs = await hass.callWS({ type: "energy/get_prefs" }).catch(() => null);
  const grid = (prefs?.energy_sources || []).filter((s) => s.type === "grid");
  return [...new Set(grid.flatMap((s) => [s.stat_energy_from, ...(s.flow_from || []).map((f) => f.stat_energy_from)]).filter(Boolean))];
};

const tfKva = (unit) => (/^k(va|w)$/i.test(unit || "") ? 1 : 1 / 1000);

// The year read once per day for every card of the page: `{ rows, peak }`, peak being the highest draw and its day.
const tfReads = new Map();
export const tfRead = (hass, { energy, power_sensor }, now, tz) => {
  const p = rcParts(now, tz);
  const key = JSON.stringify([energy ?? null, power_sensor ?? null, tfDay(p.y, p.mo, p.d)]);
  if (tfReads.has(key)) return tfReads.get(key);
  const range = { type: "recorder/statistics_during_period", start_time: new Date(rcWall(p.y, p.mo - 12, 1, 0, 0, tz)).toISOString(), end_time: new Date(rcDayStart(now, tz)).toISOString() };
  const read = (async () => {
    const ids = await tfMeters(hass, energy);
    if (!ids.length) return { rows: [], peak: null };
    const [r, w] = await Promise.all([
      hass.callWS({ ...range, statistic_ids: ids, period: "hour", types: ["change"], units: { energy: "kWh" } }),
      power_sensor ? hass.callWS({ ...range, statistic_ids: [power_sensor], period: "day", types: ["max"] }).catch(() => null) : null,
    ]);
    const k = tfKva(hass.states[power_sensor]?.attributes?.unit_of_measurement);
    let peak = null;
    for (const d of w?.[power_sensor] || []) {
      if (Number.isFinite(d.max) && (!peak || d.max * k > peak.kva)) peak = { kva: d.max * k, at: typeof d.start === "number" ? d.start : Date.parse(d.start) };
    }
    return { rows: ids.flatMap((id) => r?.[id] || []), peak };
  })();
  tfReads.set(key, read);
  // Not kept when it failed or found nothing (the Energy dashboard not loaded yet, or set up later): read again at the
  // next try.
  read.then((d) => d.rows.length || tfReads.delete(key)).catch(() => tfReads.delete(key));
  return read;
};

// ── Tempo calendar ───────────────────────────────────────────────────────────
// The colour of each past day (RTE's, published by Jour Tempo: one file, one line per day since 2014). Kept in the
// browser and read again only when yesterday is not in it.
const TF_CALENDAR = "https://jourtempo.fr/api/v1/tempo-historique.csv";
const TF_STORE = "ha-tariff-card-tempo";
const TF_COLORS = { bleu: "blue", blanc: "white", rouge: "red" };
const TF_RETRY = 60 * 60e3;
// The card waits this long at most for the calendar, then goes on without Tempo.
const TF_WAIT = 15e3;

export const tfCalendar = (csv, from = "") => {
  const out = {};
  for (const m of String(csv).matchAll(/^(\d{4}-\d{2}-\d{2})[,;]"?(bleu|blanc|rouge)\b/gim)) if (m[1] >= from) out[m[1]] = TF_COLORS[m[2].toLowerCase()];
  return out;
};

// Whether the calendar goes up to yesterday.
export const tfUpToDate = (days, now, tz) => {
  const p = rcParts(now, tz);
  return !!days?.[tfDay(p.y, p.mo, p.d - 1)];
};

let tfTempoRead = null;
export const tfTempo = (now, tz) => {
  const p = rcParts(now, tz);
  const last = tfDay(p.y, p.mo, p.d - 1);
  if (tfTempoRead && (tfTempoRead.last === last ? !tfTempoRead.failed || now - tfTempoRead.at < TF_RETRY : false)) return tfTempoRead.read;
  const entry = { last, at: now, failed: false };
  tfTempoRead = entry;
  entry.read = (async () => {
    let kept = null;
    try {
      kept = JSON.parse(localStorage.getItem(TF_STORE));
      if (kept?.[last]) return kept;
    } catch {
      // Nothing kept, or no storage.
    }
    const r = await fetch(TF_CALENDAR, { signal: AbortSignal.timeout?.(TF_WAIT) }).catch(() => null);
    const days = r?.ok ? tfCalendar(await r.text().catch(() => ""), tfDay(p.y, p.mo - 13, 1)) : {};
    if (!days[last]) entry.failed = true;
    else
      try {
        localStorage.setItem(TF_STORE, JSON.stringify(days));
      } catch {
        // Storage full or refused: read again next time.
      }
    // The site down: the days already known are enough for the full months.
    return Object.keys(days).length ? days : kept || {};
  })();
  return entry.read;
};

// ── Replay ───────────────────────────────────────────────────────────────────
// Each offer's cost over the hours, by month; the subscription counts for the days that have a reading. An offer with
// tiers counts the month's kWh offer by offer, here: the hours are shared by the cards.
export const tfReplay = (hours, offers) => {
  const months = new Map();
  for (const h of hours) {
    let m = months.get(h.month);
    if (!m) months.set(h.month, (m = { key: h.month, days: new Set(), red: new Set(), kwh: 0 }));
    m.days.add(h.day);
    m.kwh += h.kwh;
    if (h.color === "red" && h.h >= 6) m.red.add(h.day);
  }
  const list = [...months.values()];
  const index = new Map(list.map((m, i) => [m.key, i]));
  const costs = offers.map((o) => {
    const by = list.map((m) => {
      const [y, mo] = m.key.split("-").map(Number);
      return (o.monthly * m.days.size) / new Date(Date.UTC(y, mo, 0)).getUTCDate();
    });
    if (o.tiers) {
      const used = new Float64Array(list.length);
      for (const h of hours) {
        const i = index.get(h.month);
        by[i] += tfTierCost(o.tiers, used[i], h.kwh);
        used[i] += h.kwh;
      }
    } else for (const h of hours) by[index.get(h.month)] += h.kwh * o.price(h);
    return { ...o, months: by, total: by.reduce((a, b) => a + b, 0) };
  });
  return {
    months: list.map((m) => ({ key: m.key, days: m.days.size, red: m.red.size, kwh: m.kwh })),
    offers: costs.sort((a, b) => a.total - b.total),
    kwh: list.reduce((s, m) => s + m.kwh, 0),
    days: list.reduce((s, m) => s + m.days.size, 0),
  };
};

// What moving half of the red days' peak use to their off-peak hours would save.
export const tfRedSaving = (hours) => {
  const [p, o] = TF_TARIFF.tempo.red;
  return hours.reduce((s, h) => s + (h.color === "red" ? h.kwh * (1 - TF_TEMPO_OFF[h.h]) : 0), 0) * 0.5 * (p - o);
};

// The subscribed power against the highest draw: `tight` within 5 % of it, `lower` when a smaller one keeps 10 % of room.
export const tfFit = (power, kva) => {
  if (kva == null) return null;
  if (kva > power * 0.95) return { kind: "tight", power };
  const lower = TF_POWERS.find((p) => p < power && kva <= p * 0.9);
  return lower ? { kind: "lower", power: lower } : { kind: "ok", power };
};

// Everything the card shows, from the year read and the Tempo calendar (null: not compared).
export const tfModel = (config, data, days, now, tz) => {
  const { hours, full } = tfHours(data.rows, now, tz);
  const money = tfCurrency(config.currency);
  const known = money.eur && !!days && hours.length > 0 && hours.every((h) => days[h.tempo]);
  // Shared hours: without Tempo, no colour left by another card.
  for (const h of hours) h.color = known ? days[h.tempo] : undefined;
  const offers = tfOffers(config, { tempo: known });
  const r = tfReplay(hours, offers);
  const wanted = String(config.contract ?? "");
  const current = wanted ? r.offers.find((o) => o.key === wanted || (o.name && o.name === wanted)) : null;
  const ref = current || r.offers.find((o) => o.key === "base") || r.offers.at(-1);
  const best = r.offers[0];
  // Less than one euro apart: the same price, no reason to change.
  const same = !best || ref.total - best.total < money.unit;
  const power = tfPower(config.power);
  // The subscribed power is French (kVA): nothing to say in another currency.
  const fit = money.eur ? tfFit(power, data.peak?.kva) : null;
  if (fit?.kind === "lower" && ref) {
    const less = tfOffers(config, { tempo: known, power: fit.power }).find((o) => o.key === ref.key);
    // An offer of the config has its own subscription: no price known at another power.
    if (less && !ref.key.startsWith("own-")) fit.saving = ref.total - tfReplay(hours, [less]).offers[0].total;
  }
  const other = same ? r.offers.find((o) => o !== ref) : best;
  let worst = null;
  if (!same)
    best.months.forEach((v, i) => {
      const more = v - ref.months[i];
      if (more >= money.unit && (!worst || more > worst.more)) worst = { i, more };
    });
  return { ...r, full, known, current, ref, best: same ? ref : best, other, same, saving: same ? 0 : ref.total - best.total, worst, fit, peak: data.peak, power, unit: money.unit, red: known ? tfRedSaving(hours) : 0 };
};
