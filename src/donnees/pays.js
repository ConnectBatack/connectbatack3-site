// Liste complète des pays (codes ISO 3166-1 alpha-2).
export const PAYS_PRIORITAIRES = ["CM", "BE", "FR", "CH", "CA", "US", "DE", "GB", "LU", "NL"];

export const CODES_PAYS = [
  "AF", "ZA", "AL", "DZ", "DE", "AD", "AO", "AG", "SA", "AR", "AM", "AU", "AT", "AZ",
  "BS", "BH", "BD", "BB", "BE", "BZ", "BJ", "BT", "BY", "MM", "BO", "BA", "BW", "BR",
  "BN", "BG", "BF", "BI", "KH", "CM", "CA", "CV", "CF", "CL", "CN", "CY", "CO", "KM",
  "CG", "CD", "KR", "KP", "CR", "CI", "HR", "CU", "DK", "DJ", "DM", "EG", "AE", "EC",
  "ER", "ES", "EE", "SZ", "US", "ET", "FJ", "FI", "FR", "GA", "GM", "GE", "GH", "GR",
  "GD", "GT", "GN", "GQ", "GW", "GY", "HT", "HN", "HU", "IN", "ID", "IQ", "IR", "IE",
  "IS", "IL", "IT", "JM", "JP", "JO", "KZ", "KE", "KG", "KI", "KW", "LA", "LS", "LV",
  "LB", "LR", "LY", "LI", "LT", "LU", "MK", "MG", "MY", "MW", "MV", "ML", "MT", "MA",
  "MH", "MU", "MR", "MX", "FM", "MD", "MC", "MN", "ME", "MZ", "NA", "NR", "NP", "NI",
  "NE", "NG", "NO", "NZ", "OM", "UG", "UZ", "PK", "PW", "PS", "PA", "PG", "PY", "NL",
  "PE", "PH", "PL", "PT", "QA", "DO", "CZ", "RO", "GB", "RU", "RW", "KN", "SM", "VC",
  "LC", "SV", "WS", "ST", "SN", "RS", "SC", "SL", "SG", "SK", "SI", "SO", "SD", "SS",
  "LK", "SE", "CH", "SR", "SY", "TJ", "TZ", "TD", "TH", "TL", "TG", "TO", "TT", "TN",
  "TM", "TR", "TV", "UA", "UY", "VU", "VA", "VE", "VN", "YE", "ZM", "ZW",
];

export const ENSEMBLE_CODES_PAYS = new Set(CODES_PAYS);

export function obtenirListePays(langue = "fr") {
  let formatter = null;
  try {
    formatter = new Intl.DisplayNames([langue], { type: "region" });
  } catch {
    formatter = null;
  }

  const nomDe = (code) => {
    try {
      return formatter?.of(code) || code;
    } catch {
      return code;
    }
  };

  const prioritaires = PAYS_PRIORITAIRES.map((code) => ({ code, nom: nomDe(code) }));
  const setPrio = new Set(PAYS_PRIORITAIRES);
  const autres = CODES_PAYS.filter((c) => !setPrio.has(c))
    .map((code) => ({ code, nom: nomDe(code) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, langue));

  return { prioritaires, autres };
}
