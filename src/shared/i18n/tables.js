// One file per language; scripts/bundle.mjs inlines them back into a single object literal at build, which
// scripts/i18n-split.mjs then splits per language (English stays in the bundle).
import en from "./en.js";
import fr from "./fr.js";
import de from "./de.js";
import es from "./es.js";
import sr from "./sr.js";
import srLatn from "./sr-Latn.js";
import it from "./it.js";
import nl from "./nl.js";
import pt from "./pt.js";
import pl from "./pl.js";
import ro from "./ro.js";
import da from "./da.js";
import sv from "./sv.js";
import bg from "./bg.js";
import ru from "./ru.js";
import uk from "./uk.js";
import hu from "./hu.js";
import sk from "./sk.js";
import cs from "./cs.js";
import sl from "./sl.js";
import lv from "./lv.js";
import el from "./el.js";

// Strings shared by the cards; a card's own dictionary wins over these.
export const RC_I18N = {
  en: en.RC_I18N,
  fr: fr.RC_I18N,
  de: de.RC_I18N,
  es: es.RC_I18N,
  sr: sr.RC_I18N,
  "sr-Latn": srLatn.RC_I18N,
  it: it.RC_I18N,
  nl: nl.RC_I18N,
  pt: pt.RC_I18N,
  pl: pl.RC_I18N,
  ro: ro.RC_I18N,
  da: da.RC_I18N,
  sv: sv.RC_I18N,
  bg: bg.RC_I18N,
  ru: ru.RC_I18N,
  uk: uk.RC_I18N,
  hu: hu.RC_I18N,
  sk: sk.RC_I18N,
  cs: cs.RC_I18N,
  sl: sl.RC_I18N,
  lv: lv.RC_I18N,
  el: el.RC_I18N,
};

// Strings of the Tariff cards; the shared ones above (editor basics) complete them.
export const TF_I18N = {
  en: en.TF_I18N,
  fr: fr.TF_I18N,
  de: de.TF_I18N,
  es: es.TF_I18N,
  sr: sr.TF_I18N,
  "sr-Latn": srLatn.TF_I18N,
  it: it.TF_I18N,
  nl: nl.TF_I18N,
  pt: pt.TF_I18N,
  pl: pl.TF_I18N,
  ro: ro.TF_I18N,
  da: da.TF_I18N,
  sv: sv.TF_I18N,
  bg: bg.TF_I18N,
  ru: ru.TF_I18N,
  uk: uk.TF_I18N,
  hu: hu.TF_I18N,
  sk: sk.TF_I18N,
  cs: cs.TF_I18N,
  sl: sl.TF_I18N,
  lv: lv.TF_I18N,
  el: el.TF_I18N,
};
