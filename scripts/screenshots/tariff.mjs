// Renders the Tariff cards with a mock home and saves the README screenshots.
// Usage: npm install && npm run build && node scripts/screenshots/tariff.mjs
// Renders tariff-save, tariff-offers, tariff-month, tariff-best, tariff-short, tariff-tight, tariff-narrow,
// tariff-mini-save, tariff-mini-best and tariff-mini-zoom, each with its -dark twin (the swaying sheets' GIFs:
// animations.mjs).
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false stops the sheets, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
await shoot({
  prefix: "tariff",
  tag: "tariff-card",
  shots: [
    ...still("save", { scene: "save" }),
    ...still("offers", { scene: "save", open: '[data-fold="offers"]' }),
    ...still("month", { scene: "save", open: '[data-month="1"]' }),
    ...still("best", { scene: "best" }),
    ...still("short", { scene: "short" }),
    ...still("tight", { scene: "tight" }),
    ...still("narrow", { scene: "save", width: 300 }),
  ],
  setup,
  icons: ["mdi:calendar-weekend"],
  ws: pageScript(),
});
await shoot({
  prefix: "tariff-mini",
  tag: "tariff-mini-card",
  shots: [...still("save", { scene: "save" }), ...still("best", { scene: "best" }), ...still("zoom", { scene: "save", open: ".zoom" })],
  setup,
  icons: ["mdi:calendar-weekend"],
  ws: pageScript(),
});
