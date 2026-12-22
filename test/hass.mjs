// A mock Home Assistant whose recorder answers with hourly statistics: `kwh` per hour, a number or a function of the
// time, over the twelve months before `now` (or from `from`).
export const HOUR = 36e5;

export const rowsOf = (from, to, kwh = 1) => {
  const rows = [];
  for (let t = from; t < to; t += HOUR) rows.push({ start: t, end: t + HOUR, change: typeof kwh === "function" ? kwh(new Date(t)) : kwh });
  return rows;
};

// The Tempo calendar's file, every day blue but the `red` and `white` ones.
export const calendar = (from, to, { red = [], white = [] } = {}) => {
  let csv = "date,couleur,saison\n";
  for (let t = from; t < to; t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10);
    csv += `${d},${red.includes(d) ? "rouge" : white.includes(d) ? "blanc" : "bleu"},2025-2026\n`;
  }
  return csv;
};

export const makeHass = ({ kwh = 1, from = 0, prefs = null, peak = 4900, unit = "VA", fail = false, ...overrides } = {}) => {
  const hass = {
    language: "en",
    locale: { language: "en", time_format: "24" },
    config: { time_zone: "UTC" },
    themes: { darkMode: false },
    states: { "sensor.power": { entity_id: "sensor.power", state: "1000", attributes: { unit_of_measurement: unit } } },
    ws: [],
    callWS: async (msg) => {
      hass.ws.push(msg);
      if (fail) throw new Error("recorder");
      if (msg.type === "energy/get_prefs") return prefs;
      const start = Math.max(from, Date.parse(msg.start_time));
      const end = Date.parse(msg.end_time);
      if (msg.period === "day") return { [msg.statistic_ids[0]]: [{ start, max: peak / 2 }, { start: start + 864e5, max: peak }, { start: start + 2 * 864e5, max: null }] };
      return Object.fromEntries(msg.statistic_ids.map((id) => [id, rowsOf(start, end, kwh)]));
    },
    ...overrides,
  };
  return hass;
};
