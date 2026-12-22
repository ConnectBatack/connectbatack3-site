import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PARITE_EUR_FCFA,
  centimesEuro,
  formatEuroArrondi,
  formatEuroExact,
  formatFcfa,
} from "../src/lib/monnaie.js";
import { obtenirListePays } from "../src/donnees/pays.js";
import {
  alternatesPage,
  estLangue,
  langueParDefaut,
  langues,
  nomsLangues,
} from "../src/i18n/config.js";

test("conversion FCFA vers centimes d'euro avec la parité fixe", () => {
  assert.equal(PARITE_EUR_FCFA, 655.957);
  assert.equal(centimesEuro(655957), 100000);
  assert.equal(centimesEuro(10000), 1524);
});

test("formats monétaires en français et en anglais", () => {
  assert.match(formatFcfa("fr", 10000), /10.*000.*FCFA/);
  assert.match(formatEuroArrondi("en", 655957), /1,000/);
  assert.match(formatEuroExact("en", 655957), /1,000\.00/);
});

test("liste des pays : prioritaires en tête, pays uniques et noms localisés", () => {
  const liste = obtenirListePays("fr");
  assert.deepEqual(liste.prioritaires.slice(0, 3).map(({ code }) => code), ["CM", "BE", "FR"]);
  assert.equal(new Set(liste.autres.map(({ code }) => code)).size, liste.autres.length);
  assert.ok(liste.prioritaires.every(({ nom }) => nom.length > 0));
});

test("configuration i18n : langues prises en charge et langue par défaut", () => {
  assert.deepEqual(langues, ["fr", "en", "es", "nl"]);
  assert.equal(langueParDefaut, "fr");
  assert.equal(estLangue("fr"), true);
  assert.equal(estLangue("de"), false);
  assert.deepEqual(Object.keys(nomsLangues), langues);
});

test("alternatesPage crée les versions linguistiques et le x-default", () => {
  assert.deepEqual(alternatesPage("en", "/don"), {
    canonical: "/en/don",
    languages: {
      fr: "/fr/don",
      en: "/en/don",
      es: "/es/don",
      nl: "/nl/don",
      "x-default": "/fr/don",
    },
  });
});
