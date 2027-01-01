# Changelog

## 1.1.3 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.1.2 - 2026-12-27

### Fixes
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.1.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.1.0 - 2026-12-24

### Features
- **Tiered prices** in your own offers: `tiers` gives the price per kWh by monthly consumption (for example 0-120 kWh, 120-300 kWh, then the rest). The count starts again each calendar month, and an hour that crosses a limit is shared between the two prices.
- **`currency`** on both cards: any currency code, euro by default. In another currency only your own offers are compared (the regulated French ones are in euros), the Tempo calendar is not read, and the subscribed power is not checked. Amounts follow the currency's decimals, and the gap under which two offers cost the same follows it too.
- The visual editor has the `currency` field, in the 22 languages.
- With no offer to compare (another currency and no `offers` yet), the cards ask for one instead of saying that the meter has no statistics.

## 1.0.1 - 2026-12-22

### Fixes
- A Tempo calendar that stops before yesterday is asked again during the day, not only the day after.

### Performance
- The year is worked out seven times faster, and once for all the cards of the page.

## 1.0.0 - 2026-12-22

### Features
- **Tariff Card** (`custom:tariff-card`): the French electricity offers priced on your own last twelve months, hour by hour, from Home Assistant's long-term statistics. The best one and what it saves, month by month against your contract, with the months where it costs more.
- **Base, peak / off-peak and Tempo** built in at every subscribed power (prices of 1 December 2026), and **offers of your own** by day and hour.
- **Tempo** with each past day's real colour: the red days of the dearest month, and what moving half of their use to the night would save.
- **Subscribed power** checked against your highest draw.
- **Illustrated header**: a Linky meter and the offers' sheets swaying on a line, the cheapest one ticked; night with a dark theme.
- **Tariff Mini Card** (`custom:tariff-mini-card`): the answer on two lines, with a zoom to the full card.
- Visual editor for both cards, light and dark themes, 22 languages.
