import assert from "node:assert/strict";
import { test } from "node:test";
import { calendar, makeHass, rowsOf } from "./hass.mjs";
import { load } from "./load.mjs";

const NOW = Date.UTC(2026, 11, 20, 14, 30);
const START = Date.UTC(2025, 11, 1);
const RED = ["2026-01-05", "2026-01-06", "2026-01-07", "2026-01-08", "2026-01-09"];
const json = (v) => JSON.parse(JSON.stringify(v));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ""} ${a} ≠ ${b}`);
const settle = async () => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};

// A sandbox of its own (the year read is shared by the cards of a page), with the Tempo calendar's site.
const page = ({ csv = calendar(START - 40 * 864e5, NOW, { red: RED }), store = {} } = {}) => {
  const tf = load({ now: NOW });
  tf.fetched = 0;
  tf.window.fetch = async () => {
    tf.fetched++;
    if (csv == null) throw new Error("offline");
    return { ok: true, text: async () => csv };
  };
  tf.window.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) };
  return tf;
};
const make = async (tf, tag, config = {}, hass = makeHass()) => {
  const card = new tf.cards[tag]();
  card.setConfig({ type: `custom:${tag}`, energy: "sensor.linky", ...config });
  card.hass = hass;
  card.connectedCallback();
  await settle();
  return card;
};
const html = (card) => card.shadowRoot.innerHTML.replace(/<style>[\s\S]*?<\/style>/, "");
const tf = page();
const T = tf.TF_TARIFF;
const hour = (h, extra = {}) => ({ h, dow: 1, color: "blue", ...extra });

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["tariff-card", "tariff-mini-card"]) {
    assert.ok(tf.customElements.get(tag), tag);
    assert.ok(tf.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(tf.window.customCards.map((c) => [c.type, c.preview])), [["tariff-card", true], ["tariff-mini-card", true]]);
});

test("off-peak hours: ranges over midnight, half hours, several ranges, the French notation", () => {
  assert.deepEqual(json(tf.tfRanges("22:30-06:30")), [[1350, 1440], [0, 390]]);
  const s = tf.tfShares(tf.tfRanges("22:30-06:30"));
  assert.equal(s[22], 0.5);
  assert.equal(s[6], 0.5);
  assert.equal(s[3], 1);
  assert.equal(s[12], 0);
  near(s.reduce((a, b) => a + b, 0), 8);
  assert.deepEqual(json(tf.tfRanges(["1h-6h", "13h00-16h00"])), [[60, 360], [780, 960]]);
  assert.deepEqual(json(tf.tfRanges("22:00-24:00")), [[1320, 1440]]);
  assert.deepEqual(json(tf.tfRanges("nights")), []);
});

test("the regulated offers: prices by power, Tempo from 6 kVA, its own off-peak hours", () => {
  const by = (c, o) => Object.fromEntries(tf.tfOffers(c, o).map((x) => [x.key, x]));
  const six = by({ power: 6, off_peak: "12:00-14:00" });
  assert.equal(six.base.price(hour(12)), 0.2001);
  assert.equal(six.hphc.price(hour(12)), T.off_peak);
  assert.equal(six.hphc.price(hour(23)), T.peak);
  near(six.tempo.price(hour(12, { color: "red" })), 0.7295);
  near(six.tempo.price(hour(23, { color: "red" })), 0.1615);
  assert.equal(six.tempo.monthly, 15.8);
  const nine = by({ power: 9 });
  assert.equal(nine.base.price(hour(1)), 0.1985);
  assert.equal(nine.base.monthly, 19.88);
  assert.equal(by({ power: 3 }).tempo, undefined);
  assert.equal(by({ power: 6 }, { tempo: false }).tempo, undefined);
  assert.deepEqual(Object.keys(by({ power: 6, compare: ["tempo"] })), ["tempo"]);
  assert.equal(tf.tfPower(7), 9);
  assert.equal(tf.tfPower(undefined), 6);
  assert.equal(tf.tfPower(99), 36);
});

test("offers of the config: weekend, off-peak, rates in their order, the regulated subscription by default", () => {
  const own = (o) => tf.tfOffers({ power: 6, compare: [], offers: [o] })[0];
  const we = own({ name: "W", price: 0.2, weekend: 0.1, off_peak: 0.15 });
  assert.equal(we.monthly, 15.86);
  near(we.price(hour(12)), 0.2);
  near(we.price(hour(23)), 0.15);
  near(we.price(hour(12, { dow: 6 })), 0.1);
  const rates = own({ name: "R", monthly: 10, price: 0.3, rates: [{ price: 0.1, days: ["wed"], hours: "12:30-14:00" }, { price: 0.2, days: "wednesday" }] });
  near(rates.price(hour(12, { dow: 3 })), 0.15);
  near(rates.price(hour(9, { dow: 3 })), 0.2);
  near(rates.price(hour(12)), 0.3);
  assert.equal(own({ name: "no price" }), undefined);
  assert.equal(own({ price: 0.2 }), undefined);
});

test("the hours: the last twelve full months; less than a year, up to last night; meters added, set back ones ignored", () => {
  const year = tf.tfHours([...rowsOf(START, NOW), ...rowsOf(START, NOW, 2)], NOW, "UTC");
  assert.equal(year.full, true);
  assert.equal(year.hours.length, 365 * 24);
  assert.equal(year.hours[0].kwh, 3);
  assert.equal(year.hours[0].month, "2025-12");
  assert.equal(year.hours[0].tempo, "2025-11-30", "before 6, the colour of the day before");
  assert.equal(year.hours[6].tempo, "2025-12-01");
  assert.equal(year.hours.at(-1).day, "2026-11-30");
  const short = tf.tfHours(rowsOf(Date.UTC(2026, 10, 1), NOW), NOW, "UTC");
  assert.equal(short.full, false);
  assert.equal(short.hours.at(-1).day, "2026-12-19");
  assert.equal(tf.tfHours([{ start: START, change: -500 }], NOW, "UTC").hours[0].kwh, 0);
  assert.equal(tf.tfHours([{ start: new Date(START).toISOString(), change: 1 }], NOW, "UTC").hours.length, 1);
});

test("the hours follow the home's time zone, summer time included", () => {
  const { hours } = tf.tfHours(rowsOf(START - 36e5, NOW), NOW, "Europe/Paris");
  assert.equal(hours[0].h, 0);
  assert.equal(hours[0].day, "2025-12-01");
  assert.equal(hours.length, 365 * 24);
  assert.equal(hours.filter((h) => h.day === "2026-03-29").length, 23);
  assert.equal(hours.filter((h) => h.day === "2026-10-25").length, 25);
});

test("the replay: a year at one kWh an hour, worked out by hand", () => {
  const rows = rowsOf(START, NOW);
  const m = tf.tfModel({ power: 6, contract: "hphc", off_peak: "22:00-06:00" }, { rows, peak: null }, tf.tfCalendar(calendar(START - 864e5, NOW, { red: RED })), NOW, "UTC");
  const by = Object.fromEntries(m.offers.map((o) => [o.key, o.total]));
  const [d, h] = [365, 365 * 24];
  near(by.base, 12 * 15.86 + h * 0.2001, "base");
  near(by.hphc, 12 * 15.86 + d * (16 * 0.2142 + 8 * 0.1589), "hphc");
  near(by.tempo, 12 * 15.8 + (d - 5) * (16 * 0.1654 + 8 * 0.1356) + 5 * (16 * 0.7295 + 8 * 0.1615), "tempo");
  assert.equal(m.best.key, "tempo");
  assert.equal(m.current.key, "hphc");
  near(m.saving, by.hphc - by.tempo);
  assert.equal(m.months.length, 12);
  assert.equal(m.months[1].red, 5);
  assert.equal(m.months[m.worst.i].key, "2026-01");
  near(m.red, 5 * 16 * 0.5 * (0.7295 - 0.1615));
  for (const o of m.offers) near(o.months.reduce((a, b) => a + b, 0), o.total);
});

test("Tempo is left out when a day's colour is missing", () => {
  const days = tf.tfCalendar(calendar(START - 864e5, NOW));
  delete days["2026-05-01"];
  const m = tf.tfModel({ power: 6 }, { rows: rowsOf(START, NOW), peak: null }, days, NOW, "UTC");
  assert.equal(m.known, false);
  assert.deepEqual(json(m.offers.map((o) => o.key).sort()), ["base", "hphc"]);
});

test("the calendar's file: ISO dates, the three colours, nothing else", () => {
  assert.deepEqual(json(tf.tfCalendar("date,couleur,saison\r\n2026-01-01,bleu,x\r\n2026-01-02,Rouge,x\r\n2026-01-03,inconnu,x\r\n2020-01-01,blanc,x", "2026-01-01")), { "2026-01-01": "blue", "2026-01-02": "red" });
  assert.deepEqual(json(tf.tfCalendar("<html>404</html>")), {});
});

test("the subscribed power: enough, tight, or more than needed", () => {
  assert.deepEqual(json(tf.tfFit(6, 4.9)), { kind: "ok", power: 6 });
  assert.deepEqual(json(tf.tfFit(6, 5.8)), { kind: "tight", power: 6 });
  assert.deepEqual(json(tf.tfFit(12, 5)), { kind: "lower", power: 6 });
  assert.equal(tf.tfFit(6, null), null);
  const m = tf.tfModel({ power: 12, contract: "hphc" }, { rows: rowsOf(START, NOW), peak: { kva: 5, at: START } }, null, NOW, "UTC");
  near(m.fit.saving, 12 * (23.76 - 15.86));
});

test("the meter: the config's sensors, else the Energy dashboard's grid, in both of its formats", async () => {
  assert.deepEqual(json(await tf.tfMeters(makeHass(), ["sensor.a", "sensor.b"])), ["sensor.a", "sensor.b"]);
  const prefs = { energy_sources: [{ type: "solar", stat_energy_from: "sensor.sun" }, { type: "grid", flow_from: [{ stat_energy_from: "sensor.hp" }, { stat_energy_from: "sensor.hc" }] }, { type: "grid", stat_energy_from: "sensor.linky" }] };
  assert.deepEqual(json(await tf.tfMeters(makeHass({ prefs }))), ["sensor.hp", "sensor.hc", "sensor.linky"]);
  assert.deepEqual(json(await tf.tfMeters(makeHass())), []);
});

test("card: the saving, the dearest month, the red days, the power, the folded sections", async () => {
  const p = page();
  const hass = makeHass();
  const card = await make(p, "tariff-card", { contract: "hphc", power_sensor: "sensor.power" }, hass);
  const h = html(card);
  assert.match(h, /lvl-save/);
  assert.match(h, /Save €\d+/);
  assert.match(h, /12 months · 8,760 kWh/);
  assert.match(h, /Best offer for your home.*Tempo.*−€\d+<small> \/ year/s);
  assert.match(h, /January costs more: \+€\d+/);
  assert.match(h, /Red days: 5, at €0\.73 per peak kWh/);
  assert.match(h, /6 kVA fits your home.*Highest draw 4\.9 kVA on December 2/s);
  assert.equal(h.match(/data-month=/g).length, 12);
  assert.match(h, /aria-expanded="false".*All offers/s);
  assert.doesNotMatch(h, /class="ofs"/);
  card._open.add("offers").add("prices");
  card._month = 1;
  card._sig = null;
  card.hass = hass;
  const open = html(card);
  assert.match(open, /class="of mine"/);
  assert.match(open, /January 2026 · 744 kWh/);
  assert.match(open, /€0\.7295 \/ €0\.1615/);
  assert.match(open, /jourtempo\.fr/);
  card._fold();
  assert.doesNotMatch(html(card), /class="ofs"|January 2026/);
});

test("card: the best offer already, no contract given, a short history, no statistics, a recorder that fails", async () => {
  const state = async (config, opts) => html(await make(page(), "tariff-card", config, makeHass(opts)));
  const best = await state({ contract: "tempo" });
  assert.match(best, /lvl-best.*You already have the best offer/s);
  assert.match(best, /less than .*, the next one/);
  const pick = await state({});
  assert.match(pick, /lvl-pick/);
  assert.match(pick, /instead of €[\d,]+ with Base/);
  const short = await state({ contract: "hphc" }, { from: Date.UTC(2026, 10, 1) });
  assert.match(short, /49 days ·/);
  assert.match(short, /over 49 days/);
  assert.match(short, /Less than a year of history/);
  assert.match(await state({}, { from: NOW }), /lvl-none.*No hourly energy statistics/s);
  assert.match(await state({}, { fail: true }), /lvl-none/);
  assert.match(await state({ energy: undefined }), /lvl-none/);
});

test("card: without the calendar, the other offers are compared and the card says so; tempo_calendar: false asks nothing", async () => {
  const off = page({ csv: null });
  assert.match(html(await make(off, "tariff-card", { contract: "hphc" })), /Tempo is not compared/);
  const no = page();
  const h = html(await make(no, "tariff-card", { contract: "hphc", tempo_calendar: false }));
  assert.equal(no.fetched, 0);
  assert.doesNotMatch(h, /Tempo is not compared/);
});

test("the year and the calendar are read once for every card of the page, the calendar kept in the browser", async () => {
  const store = {};
  const p = page({ store });
  const hass = makeHass();
  const card = await make(p, "tariff-card", {}, hass);
  await make(p, "tariff-mini-card", {}, hass);
  card.hass = { ...hass };
  p.window.tick();
  await settle();
  assert.equal(hass.ws.length, 1);
  assert.equal(p.fetched, 1);
  const again = page({ store });
  await make(again, "tariff-card");
  assert.equal(again.fetched, 0);
});

test("a year read empty is read again, not kept for the day", async () => {
  const p = page();
  const hass = makeHass({ from: NOW });
  assert.equal((await p.tfRead(hass, { energy: "sensor.linky" }, NOW, "UTC")).rows.length, 0);
  await settle();
  const ready = makeHass();
  assert.ok((await p.tfRead(ready, { energy: "sensor.linky" }, NOW, "UTC")).rows.length);
});

test("the calendar's site down: the days kept in the browser still serve", async () => {
  const p = page({ csv: null, store: { "ha-tariff-card-tempo": JSON.stringify({ "2026-11-02": "red" }) } });
  assert.deepEqual(json(await p.tfTempo(NOW, "UTC")), { "2026-11-02": "red" });
});

test("names of the config are escaped; offers that are not a list are refused", async () => {
  const p = page();
  const card = await make(p, "tariff-card", { title: "<b>x</b>", offers: [{ name: "<img src=x>", price: 0.01 }] });
  card._open.add("offers").add("prices");
  card._sig = null;
  card.hass = card._hass;
  assert.doesNotMatch(html(card), /<img src=x>|<b>x<\/b>/);
  assert.throws(() => card.setConfig({ offers: { name: "x" } }), /list/);
});

test("mini card: the answer in chips; zoomed it is the full card", async () => {
  const card = await make(page(), "tariff-mini-card", { contract: "hphc" });
  assert.match(html(card), /class="lvl-save bn"/);
  assert.match(html(card), /<span>Tempo<\/span>/);
  assert.match(html(card), /8,760 kWh/);
  assert.doesNotMatch(html(card), /Month by month/);
  card._zoomed = true;
  card._sig = null;
  card.hass = card._hass;
  assert.match(html(card), /Month by month/);
});

test("every language has every text of the card, with the same placeholders", () => {
  const en = tf.TF_I18N.en;
  const holes = (s) => [...s.matchAll(/\{\w+\}/g)].map((x) => x[0]).sort().join();
  assert.equal(Object.keys(tf.TF_I18N).length, 22);
  for (const [lang, t] of Object.entries(tf.TF_I18N)) {
    assert.deepEqual(Object.keys(t).sort(), Object.keys(en).sort(), lang);
    for (const k of Object.keys(en)) assert.equal(holes(t[k]), holes(en[k]), `${lang}.${k}`);
  }
});

test("charter: no filled button, tiles of 10 px, a 90 px banner", () => {
  const css = tf.cards["tariff-card"].styles;
  assert.match(css, /\.banner \{[^}]*height: 90px/);
  assert.match(css, /\.row \{[^}]*border-radius: 10px/);
  assert.doesNotMatch(css, /\.btn[^{]*\{[^}]*background: var\(--(c|primary-color)\)/);
});

test("the status pill is placed again once the page's font is loaded, and after ha-card has drawn itself", async () => {
  const p = page();
  const card = await make(p, "tariff-card");
  const heard = new Map();
  p.window.document.fonts = { addEventListener: (type, fn) => heard.set(type, fn), removeEventListener: (type) => heard.delete(type) };
  let fitted = 0;
  card._fitPill = () => fitted++;
  card.connectedCallback();
  heard.get("loadingdone")();
  assert.equal(fitted, 1);
  // Home Assistant's ha-card has no size before its own drawing: measured after it.
  let drawn;
  card.shadowRoot.querySelector = () => ({ updateComplete: new Promise((r) => (drawn = r)) });
  card._fitDrawn();
  assert.equal(fitted, 1);
  drawn();
  await settle();
  assert.equal(fitted, 2);
  card.disconnectedCallback();
  assert.equal(heard.size, 0);
  delete p.window.document.fonts;
});

test("the hours of a year read in the zone's wall clock, over both clock changes", () => {
  const p = page();
  const tz = "Europe/Paris";
  const now = Date.UTC(2026, 11, 20, 14, 30);
  const { hours } = p.tfHours(rowsOf(Date.UTC(2025, 10, 30, 23), now), now, tz);
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit" });
  let t = Date.UTC(2025, 10, 30, 23);
  for (const h of hours) {
    const x = Object.fromEntries(f.formatToParts(t).map((v) => [v.type, v.value]));
    assert.equal(`${h.day} ${h.h}`, `${x.year}-${x.month}-${x.day} ${Number(x.hour)}`);
    assert.equal(h.dow, new Date(`${h.day}T12:00:00Z`).getUTCDay());
    t += 36e5;
  }
  assert.equal(hours.length, 8760);
});

test("a calendar that stops before yesterday is asked again", async () => {
  const store = { "ha-tariff-card-tempo": JSON.stringify({ "2026-11-02": "red" }) };
  const card = await make(page({ csv: null, store }), "tariff-card");
  assert.ok(card._retryAt);
  assert.equal((await make(page(), "tariff-card"))._retryAt, null);
});
