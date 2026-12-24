// The mock home of the screenshots and animations: twelve months of hourly statistics (5 420 kWh, more in winter and at
// night), the Tempo calendar of a mock season and the power's daily maximum. The clock is fixed, so that a capture only
// changes when the card does.
const NOW = Date.UTC(2026, 11, 20, 14, 30);
const st = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes, last_changed: "2026-12-20T14:00:00Z", last_updated: "2026-12-20T14:00:00Z" });

const WEEKEND = { name: "Weekend", icon: "mdi:calendar-weekend", monthly: 15.86, price: 0.218, weekend: 0.161 };

// `scene`: save (peak / off-peak, Tempo is cheaper), best (Tempo already), pick (no contract given), short (three months
// of history), tight (the power near its limit), none (no statistics), load (still reading).
export const setup = (s) => ({
  hass: {
    language: "en", locale: { language: "en", time_format: "24" }, config: { time_zone: "Europe/Paris" }, user: { is_admin: true }, areas: {}, devices: {}, entities: {},
    states: { "sensor.linky_apparent_power": st("sensor.linky_apparent_power", "1640", { unit_of_measurement: "VA", device_class: "apparent_power" }) },
  },
  config: {
    energy: `sensor.linky_${s.scene === "none" || s.scene === "load" || s.scene === "short" ? s.scene : "total"}`,
    ...(["none", "load", "short"].includes(s.scene) ? {} : { power_sensor: `sensor.linky_${s.scene === "tight" ? "tight" : "apparent"}_power` }),
    ...(s.scene === "pick" ? {} : { contract: s.scene === "best" ? "tempo" : "hphc" }),
    offers: [WEEKEND],
    ...s.config,
  },
  open: s.open,
});

// The page's side: the fixed clock, the statistics and the Tempo calendar.
export const pageScript = () => `
{
  const Real = Date;
  window.Date = class extends Real {
    constructor(...a) { super(...(a.length ? a : [${NOW}])); }
    static now() { return ${NOW}; }
  };
  const MONTH = [690, 610, 540, 430, 350, 300, 290, 280, 330, 420, 540, 640];
  const LOAD = [.5, .48, .8, .92, .9, .66, .4, .55, .54, .37, .34, .36, .55, .44, .32, .3, .34, .44, .69, .84, .82, .62, .78, .6];
  const SUM = LOAD.reduce((a, b) => a + b, 0);
  const DAY = 864e5;
  const pad = (n) => String(n).padStart(2, "0");
  // Mock seasons: red days on winter weekdays, white ones around them.
  const color = (d) => {
    const m = d.getUTCMonth(), w = d.getUTCDay(), n = d.getUTCDate();
    if (w === 0) return "bleu";
    if (w < 6 && ((m === 0 && n >= 5 && n <= 15) || (m === 1 && n >= 2 && n <= 11) || (m === 2 && n >= 2 && n <= 3))) return "rouge";
    return (m <= 1 || m >= 10) && n >= 17 && n <= 24 ? "blanc" : m === 2 && n >= 4 && n <= 12 ? "blanc" : "bleu";
  };
  // The harness compares its pictures with fetch("data:..."): only the calendar is mocked.
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts) => {
    if (String(url).startsWith("data:")) return realFetch(url, opts);
    let csv = "date,couleur,saison\\n";
    for (let t = Real.UTC(2025, 9, 1); t < ${NOW}; t += DAY) { const d = new Real(t); csv += d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()) + "," + color(d) + ",\\n"; }
    return { ok: true, text: async () => csv };
  };
  window.__ws = async (msg) => {
    if (msg.type !== "recorder/statistics_during_period") return null;
    const id = msg.statistic_ids[0];
    if (id.endsWith("_load")) return new Promise(() => {});
    if (id.endsWith("_none")) return {};
    const from = id.endsWith("_short") ? Real.UTC(2026, 8, 24) : Real.parse(msg.start_time), to = Real.parse(msg.end_time);
    const rows = [];
    if (msg.period === "day") for (let t = from; t < to; t += DAY) {
      const d = new Real(t);
      const top = d.getUTCMonth() === 0 && d.getUTCDate() === 13;
      rows.push({ start: t, end: t + DAY, max: (id.includes("tight") ? 5700 : 4900) - (top ? 0 : 900) });
    }
    else for (let t = from; t < to; t += 36e5) {
      const d = new Real(t);
      const m = d.getUTCMonth();
      const days = new Real(Real.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate();
      const paris = (d.getUTCHours() + (m > 2 && m < 10 ? 2 : 1)) % 24;
      rows.push({ start: t, end: t + 36e5, change: (MONTH[m] / days) * (LOAD[paris] / SUM) });
    }
    return { [id]: rows };
  };
}`;
