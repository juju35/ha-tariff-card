import assert from "node:assert/strict";
import { test } from "node:test";
import { calendar, makeHass, rowsOf } from "./hass.mjs";
import { load } from "./load.mjs";

const NOW = Date.UTC(2026, 11, 20, 14, 30);
const START = Date.UTC(2025, 11, 1);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ""} ${a} ≠ ${b}`);
const settle = async () => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};
const json = (v) => JSON.parse(JSON.stringify(v));

const page = () => {
  const tf = load({ now: NOW });
  tf.fetched = 0;
  tf.window.fetch = async () => {
    tf.fetched++;
    return { ok: true, text: async () => calendar(START - 40 * 864e5, NOW) };
  };
  tf.window.localStorage = { getItem: () => null, setItem() {} };
  return tf;
};
const tf = page();
const html = (card) => card.shadowRoot.innerHTML.replace(/<style>[\s\S]*?<\/style>/, "");
const make = async (p, tag, config = {}, hass = makeHass()) => {
  const card = new p.cards[tag]();
  card.setConfig({ type: `custom:${tag}`, energy: "sensor.linky", ...config });
  card.hass = hass;
  card.connectedCallback();
  await settle();
  return card;
};
// The card drawn again with its sections open.
const open = (card, ...keys) => {
  for (const k of keys) card._open.add(k);
  card._sig = null;
  card.hass = card._hass;
  return html(card);
};

const TEPCO = [{ up_to: 120, price: 29.85 }, { up_to: 300, price: 36.45 }, { price: 40.54 }];
const jp = (tiers = TEPCO, extra = {}) => ({ currency: "JPY", offers: [{ name: "T", monthly: 0, tiers, ...extra }] });
// One hour per entry: its kWh and its month.
const hrs = (list) => list.map(([kwh, month], i) => ({ kwh, month, day: `${month}-${String((i % 28) + 1).padStart(2, "0")}`, h: 0, dow: 1 }));
const cost = (config, list) => {
  const r = tf.tfReplay(hrs(list), tf.tfOffers(config));
  return { total: r.offers[0].total, months: r.offers[0].months };
};

test("tiers: 200 kWh in a month, with no subscription, cost 6498", () => {
  near(cost(jp(), Array(200).fill([1, "2026-01"])).total, 6498);
  near(cost(jp(), Array(400).fill([1, "2026-01"])).total, 120 * 29.85 + 180 * 36.45 + 100 * 40.54);
});

test("tiers: an hour that crosses a limit is shared between the two prices", () => {
  near(cost(jp(), [[119.5, "2026-01"], [1, "2026-01"]]).total, 120 * 29.85 + 0.5 * 36.45);
  near(cost(jp(), [[250, "2026-01"], [100, "2026-01"]]).total, 120 * 29.85 + 180 * 36.45 + 50 * 40.54);
});

test("tiers: the count starts again each month, for each offer", () => {
  const list = [...Array(150).fill([1, "2026-01"]), ...Array(150).fill([1, "2026-02"])];
  const c = cost(jp(), list);
  near(c.months[0], 120 * 29.85 + 30 * 36.45);
  near(c.months[1], c.months[0]);
  const config = { currency: "JPY", offers: [{ name: "A", tiers: TEPCO }, { name: "B", price: 30 }] };
  const r = tf.tfReplay(hrs(list), tf.tfOffers(config));
  near(r.offers.find((o) => o.name === "B").total, 9000);
  near(r.offers.find((o) => o.name === "A").total, 2 * c.months[0]);
});

test("tiers: the hours are not written to, and the same replay gives the same figures", () => {
  const hours = hrs(Array(200).fill([1, "2026-01"]));
  const before = JSON.stringify(hours);
  const first = tf.tfReplay(hours, tf.tfOffers(jp())).offers[0].total;
  assert.equal(JSON.stringify(hours), before);
  near(tf.tfReplay(hours, tf.tfOffers(jp())).offers[0].total, first);
});

test("tiers: unsorted, without an open tier, up_to_kwh, invalid entries", () => {
  const list = Array(400).fill([1, "2026-01"]);
  const sorted = cost(jp(), list).total;
  near(cost(jp([{ price: 40.54 }, { up_to: 300, price: 36.45 }, { up_to: 120, price: 29.85 }]), list).total, sorted, "unsorted");
  near(cost(jp([{ up_to: 120, price: 29.85 }, { up_to: 300, price: 36.45 }]), list).total, 120 * 29.85 + 280 * 36.45, "the last price goes on");
  near(cost(jp([{ up_to_kwh: 120, price: 29.85 }, { up_to_kwh: 300, price: 36.45 }, { up_to: null, price: 40.54 }]), list).total, sorted, "up_to_kwh and null");
  const bad = jp([{ up_to: 120, price: 29.85 }, { up_to: 200, price: -1 }, { up_to: 250, price: "x" }, { up_to: 280, price: Infinity }, { up_to: 0, price: 5 }, { up_to: "abc", price: 5 }, null, { up_to: 300, price: 36.45 }, { price: 40.54 }]);
  near(cost(bad, list).total, sorted, "invalid entries ignored");
  assert.equal(tf.tfOffers(jp([{ price: -1 }, { up_to: 10, price: "x" }, null, "a"]))[0], undefined, "no valid tier and no price");
  near(cost(jp([{ price: 31 }]), list).total, 400 * 31, "a single open tier");
});

test("tiers: an offer with tiers needs no price, and ignores rates, weekend and off-peak", () => {
  const [o] = tf.tfOffers({ currency: "JPY", offers: [{ name: "T", price: 99, weekend: 1, off_peak: 2, rates: [{ price: 3 }], tiers: TEPCO }] });
  assert.equal(o.monthly, 0);
  assert.equal(o.price({ h: 23, dow: 0 }), 29.85);
  near(tf.tfReplay(hrs(Array(200).fill([1, "2026-01"])), [o]).offers[0].total, 6498);
  assert.equal(tf.tfOffers({ currency: "JPY", offers: [{ name: "none" }] }).length, 0);
  assert.deepEqual(json(o.lines.map((l) => l[3])), [[0, 120], [120, 300], [300, null]]);
});

test("currency: the regulated subscription is not the default outside euros", () => {
  assert.equal(tf.tfOffers({ power: 6, compare: [], offers: [{ name: "x", price: 1 }] })[0].monthly, 15.86);
  assert.equal(tf.tfOffers({ currency: "JPY", offers: [{ name: "x", price: 1 }] })[0].monthly, 0);
  assert.deepEqual(json(tf.tfOffers({ currency: "JPY" })), []);
  assert.deepEqual(json(tf.tfOffers({ currency: "eur" }).map((o) => o.key)), ["base", "hphc", "tempo"]);
});

test("currency: code, decimals, a threshold of one euro or 100 yen; an invalid code is euros", () => {
  assert.deepEqual(json(tf.tfCurrency(undefined)), { code: "EUR", digits: 2, unit: 1, eur: true });
  assert.deepEqual(json(tf.tfCurrency(" jpy ")), { code: "JPY", digits: 0, unit: 100, eur: false });
  for (const v of ["euro?", "EU", "", 5, null, {}, "12 3"]) assert.equal(tf.tfCurrency(v).code, "EUR", String(v));
  assert.equal(tf.tfCurrency("USD").unit, 1);
});

test("currency: two offers less than 100 yen apart are the same price, less than a euro in euros", () => {
  const rows = rowsOf(START, NOW);
  const model = (config) => tf.tfModel(config, { rows, peak: null }, null, NOW, "UTC");
  // A full year: the subscriptions add up to twelve times the monthly one.
  const two = (currency, gap) => model({ currency, compare: [], contract: "A", offers: [{ name: "A", monthly: gap / 12 + 1, price: 10 }, { name: "B", monthly: 1, price: 10 }] });
  assert.equal(two("JPY", 96).same, true);
  assert.equal(two("JPY", 108).same, false);
  assert.equal(two("EUR", 0.9).same, true);
  assert.equal(two("EUR", 1.2).same, false);
  // Dearer by 67 in the quiet months: worth a warning in euros, not in yen.
  const quiet = rowsOf(START, NOW, (d) => (d.getUTCMonth() === 11 ? 1 : 0.05));
  const dearer = (currency) => tf.tfModel({ currency, compare: [], offers: [{ name: "A", price: 10 }, { name: "B", monthly: 250, price: 5 }] }, { rows: quiet, peak: null }, null, NOW, "UTC");
  assert.equal(dearer("JPY").best.name, "B");
  assert.equal(dearer("JPY").worst, null);
  assert.ok(dearer("EUR").worst.more > 60);
  assert.equal(model({ currency: "JPY", offers: [{ name: "A", price: 10 }] }).fit, null);
});

test("card in yen: no euro, no French offer, no calendar read, no subscribed power, tiers by line", async () => {
  const p = page();
  const card = await make(p, "tariff-card", { ...jp(TEPCO, { monthly: 1247 }), contract: "T", power_sensor: "sensor.power" });
  const h = open(card, "offers", "prices");
  assert.equal(p.fetched, 0);
  assert.doesNotMatch(h, /€|kVA|Tempo|Base|Peak/);
  assert.doesNotMatch(h, /December 1, 2026/);
  assert.match(h, /¥1,247 \/ month/);
  assert.match(h, /≤ 120 kWh<\/span><b>¥29\.85</);
  assert.match(h, /120–300 kWh<\/span><b>¥36\.45</);
  assert.match(h, /&gt; 300 kWh<\/span><b>¥40\.54</);
  assert.match(h, /Compared: 1/);
  // one offer: the total and the prices are shown
  assert.match(h, /8,760 kWh/);
  assert.match(h, /class="of mine".*¥[\d,]+<\/b>/s);
});

test("card in yen: the amounts have no decimals, the prices per kWh two", async () => {
  const card = await make(page(), "tariff-card", jp());
  assert.equal(card._money(1234.56), "¥1,235");
  assert.equal(card._money(1234.56, 2), "¥1,235");
  assert.equal(card._money(29.85, 4), "¥29.85");
  const eur = await make(page(), "tariff-card", {});
  assert.equal(eur._money(1234.56), "€1,235");
  assert.equal(eur._money(1234.56, 2), "€1,234.56");
  assert.equal(eur._money(0.2001, 4), "€0.2001");
});

test("card in yen: the mini card works too, and the Tempo calendar is not asked", async () => {
  const p = page();
  const card = await make(p, "tariff-mini-card", jp());
  assert.equal(p.fetched, 0);
  assert.match(html(card), /¥[\d,]+/);
  assert.doesNotMatch(html(card), /€/);
});

test("card: an invalid currency falls back to euros without failing", async () => {
  const card = await make(page(), "tariff-card", { currency: "not a currency", contract: "hphc" });
  assert.match(html(card), /Save €\d+/);
  const mini = await make(page(), "tariff-mini-card", { currency: 42 });
  assert.match(html(mini), /€/);
});

test("card in euros: the same with currency EUR as without", async () => {
  const a = html(await make(page(), "tariff-card", { contract: "hphc", power_sensor: "sensor.power" }));
  const b = html(await make(page(), "tariff-card", { contract: "hphc", power_sensor: "sensor.power", currency: "EUR" }));
  assert.equal(b, a);
  assert.match(a, /kVA/);
});

test("card: a single offer shows its total and its price", async () => {
  const card = await make(page(), "tariff-card", { compare: [], tempo_calendar: false, offers: [{ name: "Solo", price: 0.2, monthly: 10 }] });
  const h = open(card, "offers", "prices");
  assert.match(h, /Solo/);
  assert.match(h, /€1,872/);
  assert.match(h, /€0\.2000/);
});

test("card in yen without any offer: it asks for one, the statistics are there", async () => {
  for (const tag of ["tariff-card", "tariff-mini-card"]) {
    const h = html(await make(page(), tag, { currency: "JPY" }));
    assert.match(h, /No offer to compare/);
    assert.doesNotMatch(h, /No hourly energy statistics/);
  }
  const none = html(await make(page(), "tariff-card", { currency: "JPY" }, makeHass({ kwh: 0 })));
  assert.match(none, /No hourly energy statistics/);
});
