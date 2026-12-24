/**
 * tariff-card / tariff-mini-card: the electricity offers compared on the home's own last twelve months, illustrated.
 * The best one and what it saves, month by month against the contract, the red days, the subscribed power, every offer.
 * https://github.com/juju35/ha-tariff-card
 */

// Read again when the day changes; a failed read is tried again after a while.
const TF_TICK = 10 * 60e3;

// ── Banner ───────────────────────────────────────────────────────────────────
// The illustrated header's scene: 230 × 80, drawn to the banner's right edge. A Linky meter (the one of ha-zlinky-card)
// on its wooden board, the offers' sheets clipped on a line, swaying (animated), the cheapest one ticked, and a shelf
// with a bill and coins.
const TF_SHEETS = [
  ["base", 172, 12, -3, "#1f62c4", "BASE"],
  ["hphc", 191, 13, 2, "#6f42c1", "HP/HC"],
  ["tempo", 210, 11, -2, "#1f7a44", "TEMPO"],
];
const tfScene = ({ night, on, best, reading, animate }) => {
  const [wood, grain, edge] = night ? ["#3a3029", "#2c241e", "#4a3d33"] : ["#c9a57c", "#a98459", "#d9bb95"];
  const cable = night ? "#121419" : "#3a3f48";
  const paper = night ? "#d5d9e0" : "#ffffff";
  const board = `<rect x="96" y="-1" width="66" height="81" fill="${wood}"/><path d="M96 16h66M96 42h66M96 62h66" stroke="${grain}" stroke-width=".7"/><path d="M102 6q12 3 26 0M134 30q12 -3 24 0M100 52q9 2 18 0M132 72q12 3 26 0" stroke="${grain}" stroke-width=".5" fill="none"/><path d="M96 -1v81" stroke="${edge}" stroke-width="1.4"/>`;
  const wires = `<path d="M118 56V80M140 56V80" stroke="${cable}" stroke-width="3.4"/><path d="M129 -4V6" stroke="${cable}" stroke-width="4"/>`;
  const lcd = `<rect x="21" y="33" width="38" height="31" rx="2.5" fill="#20260f"/><rect x="22" y="34" width="36" height="29" rx="2" fill="${on ? "#cdd3bd" : "#8e9482"}"/>${on && reading ? `<text x="24" y="42" font-family="monospace" font-size="5.5" fill="#20260f">kWh</text><text x="56" y="56" text-anchor="end" font-family="monospace" font-size="8" font-weight="700" fill="#20260f">${rcEsc(reading)}</text>` : ""}`;
  const meter = `<g transform="translate(101 1) scale(.7)"><rect x="5" y="2" width="70" height="95" rx="10" fill="${night ? "#a9bd22" : "#b6d01f"}" stroke="#8aa30c"/><circle class="led" cx="40" cy="13" r="2.6" fill="${on ? "#2f8f3b" : "#6d7a2a"}"/><text x="40" y="25.5" text-anchor="middle" font-family="sans-serif" font-size="8" font-weight="700" fill="#5d6d12">Linky</text><rect x="18" y="30" width="44" height="47" rx="4" fill="#e6e6e0" stroke="#b9b9b0"/>${lcd}<path d="M28 71.5h5M47 71.5h5M49.5 69v5M40 84v7M35 91h10" stroke="#55602c" stroke-width="1.6"/></g>`;
  const line = `<path d="M164 9Q196 14 230 8" stroke="${night ? "#8b93a3" : "#6b7280"}" stroke-width=".9" fill="none"/>`;
  const sheets = TF_SHEETS.map(([key, x, y, r, c, t], i) => {
    const tick = key === best ? `<circle cx="11" cy="35" r="5.4" fill="#1f8a4c" stroke="#fff"/><path d="M8.5 35l2 2 3.2 -3.8" stroke="#fff" stroke-width="1.4" fill="none"/>` : "";
    return `<g transform="translate(${x} ${y}) rotate(${r})"><g class="sheet${animate ? " sway" : ""}" style="animation-delay:-${i * 1.3}s"><rect x="-2" width="18" height="38" fill="${paper}" stroke="#9aa3b1" stroke-width=".4"/><rect x="-2" width="18" height="7" fill="${c}"/><text x="7" y="5.2" text-anchor="middle" font-family="sans-serif" font-size="4.6" font-weight="700" fill="#fff">${t}</text><path d="M1 11.5h12M1 14.5h9M1 17.5h11" stroke="#a3aab8" stroke-width=".9"/><path d="M1 33V29M4 33V26M7 33V28M10 33V23M13 33V27" stroke="${c}" stroke-width="1.8"/>${tick}</g><rect x="5" y="-3" width="4" height="6" rx=".7" fill="#c89a5b"/></g>`;
  }).join("");
  const coins = [[206, 4], [213, 2]].map(([x, n]) => Array.from({ length: n }, (_, k) => `<ellipse cx="${x}" cy="${61 - k * 1.7}" rx="3.4" ry="1.1" fill="${k % 2 ? "#b98a2b" : "#e0b148"}" stroke="#8a6620" stroke-width=".35"/>`).join("")).join("");
  const shelf = `<rect x="170" y="62" width="56" height="18" fill="${wood}"/><path d="M170 62h56" stroke="${edge}" stroke-width="1.6"/><path d="M184 62v-6q0 -2 2 -2h11q2 0 2 2v6Z" fill="${night ? "#8f99a8" : "#fff"}" stroke="#9aa3b1" stroke-width=".5"/><path d="M186.5 57h10M186.5 59.5h7" stroke="#1f62c4" stroke-width=".8"/>`;
  return `${board}${wires}${meter}${line}${shelf}${coins}${sheets}`;
};

// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line). When the label is still cut there, or the text
// block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the title row (its label
// stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS), beside the title.
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
const tfTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
const tfPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? tfTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (tfTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

// ── Card ─────────────────────────────────────────────────────────────────────
class TariffCard extends RcCard {
  static tag = "tariff-card";
  static i18n = TF_I18N;
  static defaults = {
    power: 6,
    currency: "EUR",
    off_peak: TF_OFF_PEAK,
    tempo_calendar: true,
    illustration: true,
    illustration_theme: "auto",
    show_subtitle: true,
    animations: true,
  };

  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this._open = new Set();
    this._onAway = (ev) => {
      if (rcOutside(this, ev)) this._fold();
    };
  }

  setConfig(config) {
    if (config.offers != null && !Array.isArray(config.offers)) throw new Error("offers: a list is expected");
    super.setConfig(config);
    this._load();
  }

  set hass(hass) {
    super.hass = hass;
    this._load();
  }

  getCardSize() {
    return 9;
  }

  connectedCallback() {
    super.connectedCallback?.();
    this._outside ??= watchOutside(this, this._onAway);
    this._outside.on();
    this._timer ??= setInterval(() => this._load(), TF_TICK);
    // The year is read once the card is on screen.
    if (typeof IntersectionObserver === "function") {
      this._io ??= new IntersectionObserver((entries) => {
        this._seen = entries.at(-1).isIntersecting;
        this._load();
      });
      this._io.observe(this);
    } else this._seen = true;
    if (typeof ResizeObserver === "function") {
      this._resize ??= new ResizeObserver((entries) => {
        const w = entries.at(-1).contentRect.width;
        if (w === this._fitWidth) return;
        this._fitWidth = w;
        cancelAnimationFrame(this._fitFrame);
        this._fitFrame = requestAnimationFrame(() => this._fitPill());
      });
      this._resize.observe(this);
    }
    // The page's font can come after the first drawing: the title is wider with it, the pill is placed again.
    this._onFonts ??= () => this._fitPill();
    document.fonts?.addEventListener?.("loadingdone", this._onFonts);
    this._load();
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    this._outside?.off();
    clearInterval(this._timer);
    this._timer = undefined;
    this._io?.disconnect();
    this._resize?.disconnect();
    document.fonts?.removeEventListener?.("loadingdone", this._onFonts);
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
    this._seen = false;
    this._fold();
  }

  // Back to the folded sections and no month selected.
  _fold() {
    if (this._month == null && !this._open.size) return;
    this._month = null;
    this._open.clear();
    this._sig = null;
    this._render();
  }

  // The year's statistics and the Tempo calendar, once per day and per sensors (see tfRead and tfTempo).
  async _load() {
    const h = this._hass;
    const c = this._config;
    if (!h?.callWS || !c || !this._seen) return;
    const tz = rcZone(h);
    const now = Date.now();
    const key = JSON.stringify([c.energy, c.power_sensor, c.tempo_calendar, c.currency, rcDayStart(now, tz)]);
    if (key === this._key && (!this._retryAt || now < this._retryAt)) return;
    this._key = key;
    this._retryAt = null;
    // Tempo is a French offer in euros: in another currency its calendar is not read.
    const wantsTempo = tfCurrency(c.currency).eur && c.tempo_calendar !== false && (!Array.isArray(c.compare) || c.compare.includes("tempo"));
    const [data, days] = await Promise.all([tfRead(h, c, now, tz).catch(() => null), wantsTempo ? tfTempo(now, tz) : null]);
    if (key !== this._key) return;
    // A failure is tried again; what was shown stays meanwhile.
    if (!data?.rows.length || (wantsTempo && !tfUpToDate(days, now, tz))) this._retryAt = now + TF_TICK;
    // The same answer again (a retry): the year is not worked out once more.
    if (this._data && this._days === days && (!data || data === this._read)) return;
    this._read = data || this._read;
    this._data = this._read || { rows: [], peak: null };
    this._days = days;
    this._now = now;
    this._sig = null;
    this._render();
  }

  _fmt(v, digits = 0) {
    return new Intl.NumberFormat(this._lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
  }

  // An amount in the card's currency, with the digits asked for; a currency without decimals shows amounts without them
  // and prices per kWh with two.
  _money(v, digits = 0) {
    const { code, digits: own } = tfCurrency(this._config.currency);
    const d = own === 0 ? (digits > 2 ? 2 : 0) : digits;
    return new Intl.NumberFormat(this._lang(), { style: "currency", currency: code, minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  }

  // The kWh a tier covers in the month: "≤ 120 kWh", "120–300 kWh", "> 300 kWh" (a single price: "kWh").
  _tier([from, to]) {
    const n = (v) => new Intl.NumberFormat(this._lang(), { maximumFractionDigits: 2 }).format(v);
    if (to == null) return from ? `> ${n(from)} kWh` : "kWh";
    return from ? `${n(from)}–${n(to)} kWh` : `≤ ${n(to)} kWh`;
  }

  _unit(v, unit) {
    return new Intl.NumberFormat(this._lang(), { style: "unit", unit, unitDisplay: "long", maximumFractionDigits: 0 }).format(v);
  }

  _date(t, options, timeZone = rcZone(this._hass)) {
    return new Intl.DateTimeFormat(this._lang(), { ...options, timeZone }).format(new Date(t));
  }

  _monthName(key, month = "long") {
    return this._date(`${key}-15T12:00:00Z`, { month }, "UTC");
  }

  // The time covered: "12 months", or the days when there is less than a year.
  _period(m) {
    return m.full ? this._unit(12, "month") : this._unit(m.days, "day");
  }

  _name(o) {
    return o.name || this._t(`of_${o.key}`);
  }

  _collect() {
    const c = this._config;
    const name = c.title || this._t("title");
    if (!this._data) return { state: "load", name };
    const m = rcMemo((this._memo ||= {}), "model", [c, this._data, this._days], () => tfModel(c, this._data, this._days, this._now, rcZone(this._hass)));
    // Readings but no offer: outside the euro, the config's own offers are the only ones.
    if (!m.kwh || !m.ref) return { state: "none", name, noOffer: m.kwh > 0 };
    return { ...m, name, state: !m.current ? "pick" : m.same ? "best" : "save", noTempo: !m.known && this._days != null };
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _nightTheme() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  _animate() {
    if (this._config.animations === false) return false;
    try {
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  }

  // What to do when there is nothing to show.
  _hint(m) {
    return this._t(m.state === "load" ? "hint_load" : m.noOffer ? "hint_offers" : "hint_none");
  }

  _status(m) {
    if (m.state === "save") return this._t("st_save", { v: this._money(m.saving) });
    if (m.state === "pick") return this._name(m.best);
    return this._t(`st_${m.state}`);
  }

  _sub(m) {
    return m.kwh ? `${this._period(m)} · ${this._fmt(m.kwh)} kWh` : "";
  }

  // The header: the illustrated banner, or the classic one (`illustration: false`).
  _head(m, sub) {
    const c = this._config;
    const nav = c.navigation_path;
    const status = rcEsc(this._status(m));
    const attrs = nav ? ' role="link" tabindex="0"' : "";
    const badge = '<div class="badge"><ha-icon icon="mdi:scale-balance"></ha-icon></div>';
    const row = (pill) => `<div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${pill}</div>${sub}</div>`;
    if (c.illustration === false)
      return `<div class="head${nav ? " nav" : ""}"${attrs}>${badge}${row(`<span class="pill" title="${status}" aria-label="${status}"><span class="pt">${status}</span></span>`)}</div>`;
    const night = this._nightTheme();
    const scene = tfScene({ night, on: !!m.kwh, best: m.best?.key, reading: m.kwh ? this._fmt(m.kwh) : "", animate: this._animate() });
    return `
      <div class="banner${night ? " night" : ""}">
        <div class="head${nav ? " nav" : ""}"${attrs}>${badge}${row(`<span class="bpill" title="${status}" aria-label="${status}"><span class="bdot"></span><span class="bpt">${status}</span></span>`)}</div>
        <svg class="room" viewBox="0 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${scene}</svg>
        <div class="ground"></div>
      </div>`;
  }

  // The status pill's place, on the banner and on the classic header (see tfPlacePill).
  _fitPill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      tfPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  // After a drawing: Home Assistant's ha-card draws itself a moment after it is created, nothing has a size before.
  _fitDrawn() {
    const drawn = this.shadowRoot.querySelector?.("ha-card")?.updateComplete;
    if (drawn?.then) drawn.then(() => this._fitPill());
    else this._fitPill();
  }

  // The answer: the best offer and what it saves, or the contract kept and how far the next one is.
  _verdict(m) {
    const per = m.full ? this._t("per_year") : this._t("over", { d: this._period(m) });
    const total = this._money(m.best.total);
    const big = m.same ? total : `−${this._money(m.saving)}`;
    let text = "";
    if (!m.same) text = this._t(m.current ? "instead_mine" : "instead", { a: total, b: this._money(m.ref.total), name: this._name(m.ref) });
    else if (m.other) text = this._t("less_than", { v: this._money(Math.max(0, m.other.total - m.best.total)), name: this._name(m.other) });
    return `<div class="vd"><span class="vl">${rcEsc(this._t(m.state === "best" ? "already" : "best_for"))}</span><div class="vr"><b class="vn">${rcEsc(this._name(m.best))}</b><b class="va">${rcEsc(big)}<small> ${rcEsc(per)}</small></b></div>${text ? `<span class="vt">${rcEsc(text)}</span>` : ""}${m.full ? "" : `<span class="vt">${rcEsc(this._t("short"))}</span>`}</div>`;
  }

  // Month by month: the contract beside the best offer (or the next one); a tap on a month gives its figures.
  _months(m) {
    if (!m.other || !m.months.length) return "";
    const a = m.ref;
    const b = m.other;
    const top = Math.max(...a.months, ...b.months) || 1;
    const bars = m.months
      .map((x, i) => {
        const h = (v) => `${((v / top) * 100).toFixed(1)}%`;
        const text = `${this._monthName(x.key)}: ${this._name(a)} ${this._money(a.months[i])}, ${this._name(b)} ${this._money(b.months[i])}`;
        return `<button class="mo${this._month === i ? " on" : ""}" data-month="${i}" data-k="m-${i}" aria-pressed="${this._month === i}" aria-label="${rcEsc(text)}" title="${rcEsc(text)}"><span class="bars"><i style="height:${h(a.months[i])}"></i><i class="${b.months[i] <= a.months[i] ? "lo" : "hi"}" style="height:${h(b.months[i])}"></i></span><span class="ml">${rcEsc(this._monthName(x.key, "narrow"))}</span></button>`;
      })
      .join("");
    const legend = `<span class="lg"><i></i>${rcEsc(m.current ? this._t("current") : this._name(a))}</span><span class="lg ${b.total <= a.total ? "lo" : "hi"}"><i></i>${rcEsc(this._name(b))}</span>`;
    return `<div class="sec"><div class="sh"><span class="st">${rcEsc(this._t("months"))}</span><span class="sd">${legend}</span></div><div class="chart" style="--n:${m.months.length}">${bars}</div>${this._detail(m, a, b)}</div>`;
  }

  // The month selected.
  _detail(m, a, b) {
    const x = m.months[this._month];
    if (!x) return "";
    const head = [this._date(`${x.key}-15T12:00:00Z`, { month: "long", year: "numeric" }, "UTC"), `${this._fmt(x.kwh)} kWh`].join(" · ");
    const line = (o) => `<div class="or"><span class="on2">${rcEsc(this._name(o))}</span><b>${rcEsc(this._money(o.months[this._month], 2))}</b></div>`;
    return `<div class="box dt"><span class="vl">${rcEsc(head)}</span>${line(a)}${line(b)}</div>`;
  }

  _tile(kind, icon, name, text, badge = "", more = "") {
    const tag = more ? "button" : "div";
    return `<${tag} class="row k-${kind}"${more ? ` data-more="${rcEsc(more)}" data-k="r-${icon}"` : ""}><span class="ri"><ha-icon icon="${icon}"></ha-icon></span><span class="rx"><span class="rn">${rcEsc(name)}</span><span class="rs2">${rcEsc(text)}</span></span>${badge ? `<span class="rb">${rcEsc(badge)}</span>` : ""}</${tag}>`;
  }

  // What to know before changing: the dearest month, the red days, the subscribed power.
  _tips(m) {
    let out = "";
    const red = TF_TARIFF.tempo.red[0];
    if (m.worst) {
      const x = m.months[m.worst.i];
      const why = m.best.key === "tempo" && x.red ? this._t("red_days", { n: this._fmt(x.red), p: this._money(red, 2) }) : `${this._fmt(x.kwh)} kWh`;
      const month = this._monthName(x.key);
      out += this._tile("warn", "mdi:alert", this._t("dearer", { m: month.charAt(0).toLocaleUpperCase(this._lang()) + month.slice(1), v: this._money(m.worst.more) }), why);
    }
    if (m.best.key === "tempo" && m.red >= m.unit) out += this._tile("ok", "mdi:trending-down", this._t("cut"), this._t("cut_sub", { v: this._money(m.red) }));
    if (m.fit) {
      const { kind, power, saving } = m.fit;
      const draw = this._t("draw", { v: `${this._fmt(m.peak.kva, 1)} kVA`, d: this._date(m.peak.at, { day: "numeric", month: "long" }) });
      const text = saving >= m.unit ? `${draw} · −${this._money(saving)}` : draw;
      out += this._tile(kind === "tight" ? "warn" : kind === "lower" ? "info" : "ok", "mdi:meter-electric", this._t(`fit_${kind}`, { n: power }), text, this._t(`b_${kind}`), this._config.power_sensor);
    }
    if (m.noTempo) out += `<div class="hint">${rcEsc(this._t("no_tempo"))}</div>`;
    return out ? `<div class="tips">${out}</div>` : "";
  }

  // A foldable section: chevron right when folded, down when open.
  _section(key, title, value, body, open = this._open.has(key)) {
    return `<div class="sec"><button class="fd" data-fold="${key}" data-k="d-${key}" aria-expanded="${open}"><span class="st">${rcEsc(title)}</span><span class="sd">${rcEsc(value)}</span><ha-icon icon="${open ? "mdi:chevron-down" : "mdi:chevron-right"}"></ha-icon></button>${open ? body : ""}</div>`;
  }

  _offers(m) {
    const top = m.offers.at(-1).total || 1;
    const rows = m.offers
      .map((o) => {
        const d = o.total - m.ref.total;
        const mine = o === m.current;
        const gap = o === m.ref ? "" : `<span class="gap ${d <= 0 ? "lo" : "hi"}">${d <= 0 ? "−" : "+"}${rcEsc(this._money(Math.abs(d)))}</span>`;
        return `<div class="of${mine ? " mine" : ""}"><ha-icon icon="${rcEsc(o.icon)}"></ha-icon><div class="ox"><div class="or"><span class="on2">${rcEsc(this._name(o))}</span>${mine ? `<span class="rb">${rcEsc(this._t("current"))}</span>` : gap}<b>${rcEsc(this._money(o.total))}</b></div><i style="width:${((o.total / top) * 100).toFixed(1)}%"></i></div></div>`;
      })
      .join("");
    return this._section("offers", this._t("offers"), this._t("compared", { n: this._fmt(m.offers.length) }), `<div class="ofs">${rows}</div>`);
  }

  // The prices behind the figures: the subscription, then each price per kWh (Tempo: peak / off-peak by colour).
  _prices(m) {
    const label = (k, own, range) => (range ? this._tier(range) : own || (k ? this._t(`p_${k}`) : "kWh"));
    const rows = m.offers
      .map((o) => {
        const lines = o.lines.map(([k, v, own, range]) => `<span>${rcEsc(label(k, own, range))}</span><b>${rcEsc([v].flat().map((x) => this._money(x, 4)).join(" / "))}</b>`).join("");
        return `<div class="box pr"><span class="on2">${rcEsc(this._name(o))}</span><b>${rcEsc(this._t("a_month", { v: this._money(o.monthly, 2) }))}</b>${lines}</div>`;
      })
      .join("");
    const source = m.known ? `<div class="src">${rcEsc(this._t("source"))} <a href="https://jourtempo.fr/" target="_blank" rel="noreferrer">Jour Tempo</a></div>` : "";
    // The date of the French grid: nothing to show when none of its offers is compared.
    const regulated = m.offers.some((o) => !o.key.startsWith("own-"));
    const since = regulated || tfCurrency(this._config.currency).eur ? this._date(`${TF_TARIFF.since}T12:00:00Z`, { day: "numeric", month: "long", year: "numeric" }, "UTC") : "";
    return this._section("prices", this._t("prices"), since, `<div class="prs">${rows}</div>${source}`);
  }

  _parts(m) {
    return [m.state, m.name, m.kwh, m.offers?.map((o) => [o.key, o.total]), m.peak, m.noTempo, m.noOffer, this._month, [...this._open], this._nightTheme(), this._dark(), this._config.currency];
  }

  _draw(m) {
    if (!this._changed(this._parts(m))) return;
    const sub = this._sub(m);
    const head = this._head(m, this._config.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "");
    const body = m.kwh ? this._verdict(m) + this._months(m) + this._tips(m) + this._offers(m) + this._prices(m) : `<div class="hint">${rcEsc(this._hint(m))}</div>`;
    this._paint(m.state, head + body, "", this._dark() ? " dk" : "");
    this._fitDrawn();
  }

  _bindAfter(root) {
    const on = (sel, fn) => {
      for (const el of root.querySelectorAll(sel)) el.addEventListener("click", () => fn(el));
    };
    const redraw = () => {
      this._sig = null;
      this._render();
    };
    on("[data-more]", (el) => rcMoreInfo(this, el.dataset.more));
    on("[data-month]", (el) => {
      const i = Number(el.dataset.month);
      this._month = this._month === i ? null : i;
      redraw();
    });
    on("[data-fold]", (el) => {
      if (!this._open.delete(el.dataset.fold)) this._open.add(el.dataset.fold);
      redraw();
    });
  }

  static styles = `
    ha-card.lvl-save, ha-card.lvl-pick { --c: #1f8a4c; }
    ha-card.lvl-best { --c: #1f6fd0; }
    ha-card.lvl-load, ha-card.lvl-none { --c: var(--rc-idle); }
    :host { --tf-lo: #1f7a44; --tf-hi: #c62f2f; --tf-ref: #9fb9e2; }
    .dk { --tf-lo: #5fd39b; --tf-hi: #f58a8a; --tf-ref: #5b7bb0; }
    button { font: inherit; }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .tt { visibility: hidden; }
    .hint { margin-top: 10px; border-radius: 10px; padding: 10px 12px; font-size: 13px; color: var(--secondary-text-color); background: var(--tf-bg); }
    :host { --tf-bg: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .sec { margin-top: 12px; }
    .sh, .fd { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 0 2px 8px; }
    .st { flex: 1 1 auto; margin: 0; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sd { flex: none; display: flex; gap: 10px; font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
    .fd { all: unset; box-sizing: border-box; width: 100%; display: flex; align-items: center; gap: 4px; min-height: 32px; padding: 0 2px; cursor: pointer; border-radius: 8px; }
    .fd ha-icon { --mdc-icon-size: 18px; color: var(--secondary-text-color); }
    .fd:focus-visible, .mo:focus-visible, .row:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
    .box { border-radius: 10px; padding: 10px; background: var(--tf-bg); }
    /* The answer. */
    .vd { display: flex; flex-direction: column; gap: 2px; margin-top: 12px; padding: 12px 14px; border-radius: 10px; color: var(--primary-text-color); background: color-mix(in srgb, var(--c) 12%, transparent); }
    .vl { font-size: 12px; color: var(--secondary-text-color); }
    .vr { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 12px; font-size: 24px; line-height: 1.25; letter-spacing: -.02em; }
    .vn { min-width: 0; overflow-wrap: anywhere; }
    .va { white-space: nowrap; color: color-mix(in srgb, var(--c) 75%, var(--primary-text-color)); }
    .va small { font-size: 13px; font-weight: 500; letter-spacing: 0; }
    .vt { font-size: 13px; }
    /* Month by month. */
    .lg { display: inline-flex; align-items: center; gap: 4px; }
    .lg i { width: 8px; height: 8px; border-radius: 50%; background: var(--tf-ref); }
    .lg.lo i { background: var(--tf-lo); } .lg.hi i { background: var(--tf-hi); }
    .chart { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); height: 128px; }
    .mo { all: unset; box-sizing: border-box; display: flex; flex-direction: column; min-width: 0; padding: 4px 1px 0; border-radius: 6px; cursor: pointer; }
    .mo:hover, .mo.on { background: var(--tf-bg); }
    .bars { flex: 1; display: flex; justify-content: center; align-items: flex-end; gap: 1.5px; min-height: 0; }
    .bars i { flex: 0 1 11px; min-height: 1px; border-radius: 2px 2px 0 0; background: var(--tf-ref); }
    .bars .lo { background: var(--tf-lo); } .bars .hi { background: var(--tf-hi); }
    .ml { text-align: center; font-size: 11px; line-height: 18px; color: var(--secondary-text-color); }
    .mo.on .ml { font-weight: 700; color: var(--primary-text-color); }
    .dt { display: grid; gap: 4px; margin-top: 8px; }
    .or { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--primary-text-color); }
    .on2 { flex: 1; min-width: 0; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    /* What to know before changing. */
    .tips { display: grid; gap: 8px; margin-top: 12px; }
    .tips .hint { margin: 0; }
    .row { all: unset; box-sizing: border-box; width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: var(--tf-bg); }
    button.row { cursor: pointer; }
    .k-ok { --t: #1f8a4c; } .k-warn { --t: #b86a00; } .k-info { --t: #1f6fd0; }
    .ri { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: color-mix(in srgb, var(--t) 80%, var(--primary-text-color)); background: color-mix(in srgb, var(--t) 16%, transparent); }
    .ri ha-icon { --mdc-icon-size: 18px; }
    .rx { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .rn { font-size: 13px; font-weight: 600; color: var(--primary-text-color); }
    .rs2 { font-size: 12px; color: color-mix(in srgb, var(--t) 60%, var(--primary-text-color)); }
    .rb { --t: #1f6fd0; flex: none; padding: 1px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; color: color-mix(in srgb, var(--t) 60%, var(--primary-text-color)); border: 1px solid color-mix(in srgb, var(--t) 60%, transparent); }
    .row .rb { --t: inherit; }
    /* Every offer, the cheapest first. */
    .ofs, .prs { display: grid; gap: 8px; margin-top: 4px; }
    .of { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: var(--tf-bg); }
    .of.mine { box-shadow: inset 0 0 0 1.5px #1f6fd0; }
    .of ha-icon { flex: none; --mdc-icon-size: 20px; color: var(--secondary-text-color); }
    .ox { flex: 1; min-width: 0; display: grid; gap: 6px; }
    .ox > i { height: 5px; border-radius: 3px; background: color-mix(in srgb, #1f6fd0 70%, var(--primary-text-color)); }
    .gap { font-size: 12px; font-weight: 600; } .gap.lo { color: var(--tf-lo); } .gap.hi { color: var(--tf-hi); }
    .pr { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; font-size: 12px; color: var(--primary-text-color); }
    .pr > .on2 { font-size: 13px; }
    .pr > b { text-align: end; font-variant-numeric: tabular-nums; }
    .src { margin: 8px 2px 0; font-size: 12px; color: var(--secondary-text-color); }
    .src a { color: inherit; }
    /* The offers' sheets sway on their line. */
    .sheet { transform-box: fill-box; transform-origin: 50% 0; }
    .sheet.sway { animation: tf-sway 4s ease-in-out infinite; }
    @keyframes tf-sway { 0%, 100% { transform: rotate(-2.5deg) } 50% { transform: rotate(2.5deg) } }
    @media (prefers-reduced-motion: reduce) { .sheet.sway { animation: none; } }
    /* Illustrated header (banner): 90 px, edge to edge, the title on the sky at the left, the meter and the offers at the right,
       a brick wall behind, a 10 px ground strip at the bottom. The badge's icon is in the state's colour, grey when idle. */
    .banner { position: relative; display: flex; height: 90px; margin: -12px -12px 0; overflow: hidden; background: #e9e6df url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='24'%3E%3Cpath d='M0 .7H22M0 12.7H22M4 0V12M13 12V24' stroke='%23dfdbd2' stroke-width='1.4'/%3E%3C/svg%3E");
              --bt: #0d2a45; --bs: #3b5b78; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: min(230px, 60%); }
    .banner.night { background: #262b34 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='24'%3E%3Cpath d='M0 .7H22M0 12.7H22M4 0V12M13 12V24' stroke='%232d333d' stroke-width='1.4'/%3E%3C/svg%3E"); --bt: #fff; --bs: rgba(255,255,255,.78); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .lvl-load .banner, .lvl-none .banner { --ic: #6b7680; }
    .lvl-load .banner.night, .lvl-none .banner.night { --ic: #a7b0b8; }
    .banner .head { position: relative; z-index: 1; flex: 1; min-width: 0; height: 80px; box-sizing: border-box;
                    padding: 0 calc(var(--sw) + 4px) 0 14px; flex-wrap: nowrap; }
    .banner .head::after { content: none; }
    .banner .badge { position: relative; color: var(--ic); background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(13,42,69,.12); }
    .banner.night .badge { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); font-size: 13px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: calc(80px * var(--sk, 1)); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #a98459; box-shadow: inset 0 1px 0 #c9a57c; }
    .banner.night .ground { background: #4a3d33; box-shadow: inset 0 1px 0 #5d4d40; }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see tfPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    :host([hide-title]) .trow .title { visibility: hidden; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-wrap] .subt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    /* The mini card: the banner alone, its readings as chips. */
    ha-card.bn { padding: 0; }
    ha-card.bn > .banner { margin: 0; --sw: min(230px, 50%); }
    /* Narrower cards: the scene is drawn smaller (75 %, 62 %, then 50 % of its height, its left part cropped). */
    @container (max-width: 420px) { .banner, ha-card.bn > .banner { --sw: 172px; --sk: .75; } }
    @container (max-width: 340px) { .banner, ha-card.bn > .banner { --sw: 129px; --sk: .62; } }
    @container (max-width: 260px) { .banner, ha-card.bn > .banner { --sw: 80px; --sk: .5; } }
    /* The chips that do not fit wrap to a second line, hidden: never a chip cut to "R…". */
    .banner .rs { display: flex; flex-wrap: wrap; gap: 4px; height: 20px; margin: 3px 0 0 -2px; min-width: 0; overflow: hidden; }
    .banner .r { flex: none; line-height: 20px; padding: 0 7px; color: var(--bt); background: rgba(255,255,255,.62); }
    .banner.night .r { background: rgba(10,20,40,.4); }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const tfSchema = (booleans) => (lang, _hass, config) => {
  const t = (k) => rcT(TF_I18N, lang, k);
  const own = (Array.isArray(config?.offers) ? config.offers : []).map((o) => o?.name).filter(Boolean);
  return [
    { name: "contract", selector: { select: { mode: "dropdown", options: [...["base", "hphc", "tempo"].map((value) => ({ value, label: t(`of_${value}`) })), ...own.map((n) => ({ value: String(n), label: String(n) }))] } } },
    { name: "power", selector: { number: { min: 3, max: 36, step: 1, mode: "box", unit_of_measurement: "kVA" } } },
    { name: "currency", selector: { text: {} } },
    { name: "off_peak", selector: { text: {} } },
    { name: "energy", selector: { entity: { multiple: true, filter: { domain: "sensor", device_class: "energy" } } } },
    { name: "power_sensor", selector: { entity: { filter: [{ domain: "sensor", device_class: "apparent_power" }, { domain: "sensor", device_class: "power" }] } } },
    ...rcBooleans("tempo_calendar"),
    { name: "title", selector: { text: {} } },
    { name: "navigation_path", selector: { navigation: {} } },
    ...rcBooleans(...booleans),
    {
      name: "illustration_theme",
      selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((value) => ({ value, label: t(`ed_theme_${value}`) })) } },
    },
    ...rcAdvanced(TF_I18N, lang, "language"),
  ];
};

const TF_HELPERS = ["contract", "power", "currency", "off_peak", "energy", "power_sensor", "tempo_calendar", "zoom", "language"];

const TariffCardEditor = rcEditor({
  card: TariffCard,
  helpers: TF_HELPERS,
  schema: tfSchema(["show_title", "show_subtitle", "illustration", "animations"]),
});

rcRegister(TariffCard, TariffCardEditor, "Tariff Card", "The French electricity offers compared on your own last twelve months: the best one, month by month, the red days and the subscribed power");

// ── Mini card ────────────────────────────────────────────────────────────────
// The answer on two lines: the banner alone, the best offer and the year's cost as chips; the zoom button opens the
// full card.
class TariffMiniCard extends rcMini(TariffCard, "tariff-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 1;
  }

  _drawMini(m) {
    if (!this._changed(["mini", this._parts(m)])) return;
    const chip = (text) => `<span class="r" title="${rcEsc(text)}"><span>${rcEsc(text)}</span></span>`;
    const chips = m.kwh
      ? [m.state !== "pick" && this._name(m.best), this._money(m.best.total), `${this._fmt(m.kwh)} kWh`].filter(Boolean).map(chip).join("")
      : chip(this._hint(m));
    const c = this._config;
    const dk = this._dark() ? " dk" : "";
    if (c.illustration !== false)
      this.shadowRoot.innerHTML = `<style>${RC_BASE_STYLES}${this.constructor.styles}</style>
      <ha-card class="lvl-${m.state} bn${dk}">${this._head(m, `<div class="rs">${chips}</div>`)}</ha-card>`;
    else this._paintMini({ level: m.state, icon: "mdi:scale-balance", status: this._status(m), chips, cls: dk, bindChips: false, title: m.name });
    if (c.illustration !== false && c.navigation_path) rcBindNav(this.shadowRoot.querySelector(".head"), c.navigation_path);
    this._fitDrawn();
  }
}

const TariffMiniCardEditor = rcEditor({
  card: TariffMiniCard,
  helpers: TF_HELPERS,
  schema: tfSchema(["show_title", "show_subtitle", "illustration", "animations", "zoom"]),
});

rcRegister(TariffMiniCard, TariffMiniCardEditor, "Tariff Mini Card", "The best electricity offer on two lines, what it saves and what the year costs, with a zoom to the full card");
