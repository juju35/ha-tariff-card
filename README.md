# ha-tariff-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-tariff-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-tariff-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-tariff-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-tariff-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-tariff-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-tariff-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-tariff-card)](https://github.com/juju35/ha-tariff-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-tariff-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/icon.svg" alt="Tariff Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-tariff-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.zigbee2mqtt.io"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/zigbee2mqtt.png" alt="Zigbee2MQTT" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/zha/"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/zha.png" alt="ZHA" height="48"></a>&nbsp;&nbsp;
  <a href="https://esphome.io"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/esphome.svg" alt="ESPHome" height="48"></a>&nbsp;&nbsp;
  <a href="https://github.com/MyElectricalData/myelectricaldata_new"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/myelectricaldata.png" alt="MyElectricalData" height="48"></a>&nbsp;&nbsp;
  <a href="https://github.com/bokub/ha-linky"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/ha-linky.png" alt="HA Linky" height="48"></a>&nbsp;&nbsp;
  <a href="https://github.com/hekmon/linkytic"><img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/linkytic.png" alt="Linky TIC" height="48"></a>
</p>

An illustrated Lovelace card for **French electricity offers**: Base, peak / off-peak, Tempo and your own offers priced on your last twelve months, hour by hour, to know which one costs the least.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-tariff-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Tariff](#screenshots) | `custom:tariff-card` | The best offer for your home and what it saves, month by month against your contract, the dearest month, the red days, the subscribed power and every offer compared. |
| [Tariff mini](#tariff-mini) | `custom:tariff-mini-card` | The answer on two lines: the best offer, what it saves and what the year costs, with a zoom to the full card. |

| The best offer | Every offer |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-save.png" alt="The best offer" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-offers.png" alt="Every offer" width="400"> |

## Features

- **Your own year replayed**: the last twelve months of your meter, hour by hour, priced with each offer
- **One answer**: the best offer, what it saves over a year, or that you already have it
- **Month by month**: your contract beside the best offer, the months where it costs more in red; a tap on a month gives its figures
- **The regulated offers built in**: Base, peak / off-peak and Tempo, at every subscribed power
- **Offers of your own**: weekend, off-peak, a chosen day, any price by day and hour, or a price by tier of monthly kWh, in any currency (see [Your own offers](#your-own-offers))
- **Tempo with its real colours**: each past day's colour, how many red days in the dearest month, and what moving half of their use to the night would save
- **Subscribed power**: your highest draw against your kVA, and what a smaller subscription would save
- **Illustrated header**: a Linky meter on its board and the offers' sheets on a line, **swaying**, the cheapest one ticked; night with a dark theme
- **Mini card**: two lines, a zoom button opens the full card in place
- Visual editor for both cards, light and dark themes, 22 languages, no external dependency

## Supported integrations

Any energy sensor with hourly long-term statistics works, the ones of your Energy dashboard first:

| | Integration | What the cards use |
|:---:|---|---|
| | [Energy dashboard](https://www.home-assistant.io/docs/energy/) (built in) | Its grid consumption, without any option |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/zigbee2mqtt.png" alt="Zigbee2MQTT" width="16"> | [Zigbee2MQTT](https://www.zigbee2mqtt.io) with a ZLinky | The meter's indexes and apparent power |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/zha.png" alt="ZHA" width="16"> | [ZHA](https://www.home-assistant.io/integrations/zha/) with a ZLinky | The meter's indexes and apparent power |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/esphome.svg" alt="ESPHome" width="16"> | [ESPHome](https://esphome.io/components/teleinfo.html) (Teleinfo) | The meter's indexes and apparent power |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/linkytic.png" alt="Linky TIC" width="16"> | [Linky TIC](https://github.com/hekmon/linkytic) | The meter's indexes and apparent power |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/myelectricaldata.png" alt="MyElectricalData" width="16"> | [MyElectricalData](https://github.com/MyElectricalData/myelectricaldata_new) | The hourly consumption it imports, once it is in the Energy dashboard |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/images/ha-linky.png" alt="HA Linky" width="16"> | [HA Linky](https://github.com/bokub/ha-linky) | The hourly consumption it imports, once it is in the Energy dashboard |

## Prerequisites

- Home Assistant 2024.8 or later, with the recorder's long-term statistics (on by default)
- A meter in the Energy dashboard, or an energy sensor (kWh, `state_class: total_increasing`). A year of history gives the full answer; with less, the card compares what there is and says so

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-tariff-card&category=plugin)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-tariff-card` — Type: **Dashboard**
3. Open **Tariff Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-tariff-card/ha-tariff-card.js`.

### Manual

1. Download `ha-tariff-card.js` and the `ha-tariff-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-tariff-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-tariff-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Card types

| Card | Type |
|---|---|
| Tariff Card | `custom:tariff-card` |
| Tariff Mini Card | `custom:tariff-mini-card` |

### Visual editor

Edit a dashboard, click **Add card** and search for **Tariff Card** or **Tariff Mini Card**. The meter of your Energy dashboard is used as it is; choose your contract, the subscribed power, the currency and the off-peak hours, other energy sensors if you wish, the apparent power sensor, Tempo or not, the title, the illustration and the language. The preview updates live, and options left at their default are kept out of the generated YAML. The options marked *YAML only* below are set in YAML.

### Minimal

```yaml
type: custom:tariff-card
```

```yaml
type: custom:tariff-mini-card
```

With your contract, the savings are counted against it:

```yaml
type: custom:tariff-card
contract: hphc
off_peak: 22:30-06:30
```

### Full options

A 9 kVA Tempo contract read from its six indexes, the subscribed power checked:

```yaml
type: custom:tariff-card
title: Tariffs
contract: tempo
power: 9
off_peak: 22:00-06:00
energy:
  - sensor.linky_blue_off_peak
  - sensor.linky_blue_peak
  - sensor.linky_white_off_peak
  - sensor.linky_white_peak
  - sensor.linky_red_off_peak
  - sensor.linky_red_peak
power_sensor: sensor.linky_apparent_power
tempo_calendar: true
compare:
  - base
  - hphc
  - tempo
offers:
  - name: Weekend
    monthly: 15.86
    price: 0.2180
    weekend: 0.1610
show_title: true
show_subtitle: true
navigation_path: /energy
illustration: true
illustration_theme: auto
animations: true
language: fr
```

```yaml
type: custom:tariff-mini-card
contract: base
zoom: true
```

### Options reference

| Option | Card | Type | Default | Description |
|---|---|---|---|---|
| `contract` | both | string | — | Your contract, `base`, `hphc` (peak / off-peak), `tempo` or the `name` of one of your `offers`. Without it, the best offer is compared with Base |
| `power` | both | number | `6` | Subscribed power in kVA (3, 6, 9, 12, 15, 18, 24, 30 or 36) |
| `currency` | both | string | `EUR` | The currency code of your offers (`JPY`, `CHF`…); an invalid one is read as `EUR`. In another currency than `EUR` only your own `offers` are compared: see [Your own offers](#your-own-offers) |
| `off_peak` | both | string | `22:00-06:00` | Your off-peak hours; several ranges separated by commas |
| `energy` | both | string or list | Energy dashboard | The meter's energy sensors (or statistics); several indexes are added up |
| `power_sensor` | both | string | — | The home's apparent power (VA) or power (W), for the subscribed power |
| `tempo_calendar` | both | boolean | `true` | Compare Tempo, reading the past days' colours on [Jour Tempo](https://jourtempo.fr/) |
| `offers` | both | list | — | YAML only. [your own offers](#your-own-offers) |
| `compare` | both | list | `[base, hphc, tempo]` | YAML only. The regulated offers compared |
| `title` | both | string | `Tariffs` | Card title |
| `show_title` | both | boolean | `true` | Show the title |
| `show_subtitle` | both | boolean | `true` | The time covered and the consumption under the title |
| `navigation_path` | both | string | — | A tap on the header opens this dashboard path |
| `illustration` | both | boolean | `true` | The illustrated header (`false`: the classic header) |
| `illustration_theme` | both | string | `auto` | `auto` (follows the Home Assistant theme), `day` or `night` |
| `animations` | both | boolean | `true` | The offers' sheets swaying. `false` stops everything that moves in this card, its transitions too |
| `zoom` | mini | boolean | `true` | The zoom button |
| `language` | both | string | Home Assistant's | One of the [languages](#translations) |

"Both": the mini card uses the option in its opened view, and its visual editor offers it too, unless it is YAML only.

### Your own offers

Prices with taxes, per kWh, from the supplier's price sheet (the ones below are examples):

```yaml
type: custom:tariff-card
contract: hphc
offers:
  - name: Weekend
    icon: mdi:calendar-weekend
    monthly: 15.86
    price: 0.2180
    weekend: 0.1610
  - name: Weekend + Wednesday
    monthly: 15.86
    price: 0.2250
    rates:
      - price: 0.1640
        days: [sat, sun, wed]
      - price: 0.1700
        hours: 22:00-06:00
```

| Key | Description |
|---|---|
| `name` | Required: the offer's name |
| `price` | Required, unless `tiers` is given: the price per kWh when nothing else applies |
| `monthly` | The subscription per month; the regulated one by default (`0` when `currency` is not `EUR`) |
| `off_peak` | The price during the card's `off_peak` hours |
| `weekend` | The price on Saturdays and Sundays, all day |
| `rates` | Prices by `days` (`mon` to `sun`) and `hours`, each optional; the first that matches wins, before `weekend` and `off_peak` |
| `tiers` | The price per kWh by tier of monthly consumption, see [Prices by tier](#prices-by-tier-and-other-currencies) |
| `icon` | An `mdi:` icon |

#### Prices by tier and other currencies

`tiers` lists the tiers of the month: each has a `price` per kWh and the `up_to` limit in kWh (`up_to_kwh` works too). The last one, without `up_to`, is the price beyond; if there is none, the last price goes on. The tiers are sorted for you, and an entry with a price that is not a number, or negative, is ignored. An offer with tiers has one price per tier: its `price`, `rates`, `weekend` and `off_peak` are not used (and `price` is not required).

The count starts again at each calendar month, for each offer, in the order of the hours; an hour that crosses a limit is shared between the two prices. The first month of a history shorter than a year starts at the first hour known, so its tiers are counted on a partial month.

`currency` sets the currency of the card. The regulated French offers (`base`, `hphc`, `tempo`) are in euros: in another currency they are not compared, the Tempo calendar is not downloaded, the subscribed power is not checked, and the *Prices used* date of the French grid is hidden. Until you add an offer, the card asks for one. A currency without decimals (such as `JPY`) shows amounts without them, and two offers less than 100 of that currency apart count as the same price.

An example for Japan, TEPCO's *Juryo Denryoku B* (prices are examples; check your own bill):

```yaml
type: custom:tariff-card
currency: JPY
contract: TEPCO B
offers:
  - name: TEPCO B
    monthly: 1568.24
    tiers:
      - up_to: 120
        price: 29.85
      - up_to: 300
        price: 36.45
      - price: 40.54
```

The fuel cost adjustment and the renewable energy levy are not in these prices, and the tiers follow the calendar month, not your billing period (a meter read in the middle of the month shifts them). The figures are an estimate.

## Screenshots

| The best offer | Every offer | A month's figures |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-save.png" alt="The best offer" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-offers.png" alt="Every offer" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-month.png" alt="A month's figures" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-save-dark.png" alt="The best offer, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-offers-dark.png" alt="Every offer, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-month-dark.png" alt="A month's figures, dark" width="400"> |

| The best offer already | Less than a year of history | Subscribed power too tight |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-best.png" alt="The best offer already" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-short.png" alt="Less than a year of history" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-tight.png" alt="Subscribed power too tight" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-best-dark.png" alt="The best offer already, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-short-dark.png" alt="Less than a year of history, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-tight-dark.png" alt="Subscribed power too tight, dark" width="400"> |

| Narrow |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-narrow.png" alt="Narrow" width="260"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-narrow-dark.png" alt="Narrow, dark" width="260"> |

### Animations

**Offers**: the sheets sway on their line, the cheapest one ticked (still with `animations: false`, or when the system asks for reduced motion).

| Offers |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-offers.gif" alt="Offers" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-offers-dark.gif" alt="Offers, dark" width="400"> |

### Tariff mini

| A better offer | The best offer already | Zoomed in |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-mini-save.png" alt="A better offer" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-mini-best.png" alt="The best offer already" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-mini-zoom.png" alt="Zoomed in" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-mini-save-dark.png" alt="A better offer, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-mini-best-dark.png" alt="The best offer already, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-tariff-card/main/screenshots/tariff-mini-zoom-dark.png" alt="Zoomed in, dark" width="320"> |

## How it works

- **The period**: the last twelve full months. With less than a year of history, everything there is up to last night, and the card says so: Tempo's red days fall in winter, so a summer alone makes it look better than it is
- **The cost**: each hour's kWh at the price of that hour, plus the subscription. A half hour off-peak counts for half of its hour
- **The prices**: today's prices on last year's consumption, so the offers are compared for the year to come; it is not a copy of your past bills. The regulated prices (taxes included) and their date are in the *Prices used* section; a release follows each change
- **Tempo**: the days' colours come from RTE, read through [Jour Tempo](https://jourtempo.fr/) (an independent site) at most once a day and kept in the browser; nothing about your home is sent. If they cannot be read, Tempo is left out. A Tempo day runs from 6:00 to 6:00, its off-peak hours are always 22:00 to 6:00
- **Subscribed power**: the daily maximum of `power_sensor`. *Tight* within 5 % of the subscription, *Lower* when a smaller one keeps 10 % of room
- **Reading**: once a day, when the card comes on screen, shared by every Tariff card of the page
- The card is an estimate to help you choose, not a quote: check the supplier's price sheet before you change

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-tariff-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with a mock home into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the card in `src/tariff-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from. The screenshots are rendered by the **Screenshots** workflow on each pull request and committed to its branch by the screenshots bot.

### Releasing

1. Bump `version` in `package.json` and run `npm install` so that `package-lock.json` follows
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-tariff-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-tariff-card.js` and its translation files

## Translations

The card's texts follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## Credits

EDF and Tempo are trademarks of Électricité de France; RTE is Réseau de Transport d'Électricité, publisher of the Tempo calendar; Linky is a trademark of Enedis. The days' colours are read through [Jour Tempo](https://jourtempo.fr/), an independent site. This project is not affiliated with any of them, nor with any electricity supplier. Thanks to the authors of the integrations the cards read.

## License

[MIT](https://github.com/juju35/ha-tariff-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
