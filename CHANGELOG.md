# Changelog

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
