import { formatFcfa } from "@/lib/monnaie";

function grouperParMois(ecritures, langue) {
  const map = new Map();
  for (const e of ecritures || []) {
    if (e.etat && e.etat !== "validee") continue;
    const rawDate = e.date || e.entry_date;
    if (!rawDate) continue;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) continue;
    const cle = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat(langue === "en" ? "en-GB" : "fr-FR", {
      month: "short",
      year: "2-digit",
    }).format(d);
    if (!map.has(cle)) {
      map.set(cle, { cle, label, entrees: 0, sorties: 0 });
    }
    const item = map.get(cle);
    const montantFcfa = Number(
      e.montantFcfa ||
        (e.devise === "FCFA" ? e.entree || e.sortie : Math.round((e.entree || e.sortie || 0) * 655.957)) ||
        Math.round(Number(e.amount_eur_equiv || 0) * 655.957) ||
        0,
    );
    const dir = e.direction || (e.sortie > 0 ? "sortie" : "entree");
    if (dir === "sortie") item.sorties += montantFcfa;
    else item.entrees += montantFcfa;
  }
  return Array.from(map.values())
    .sort((a, b) => a.cle.localeCompare(b.cle))
    .slice(-6);
}

export default function GraphiquesDons({
  ecritures = [],
  totalCollecteFcfa = 0,
  totalDepenseFcfa = 0,
  soldeFcfa = 0,
  lang = "fr",
}) {
  const estEn = lang === "en";
  const mois = grouperParMois(ecritures, lang);
  const maxVal = Math.max(1, ...mois.map((m) => Math.max(m.entrees, m.sorties)));

  const totalMouvements = Math.max(0, totalDepenseFcfa) + Math.max(0, soldeFcfa);
  const pctDepense = totalMouvements > 0 ? Math.round((totalDepenseFcfa / totalMouvements) * 100) : 0;
  const pctDisponible = Math.max(0, 100 - pctDepense);

  const rayon = 56;
  const circonference = 2 * Math.PI * rayon;
  const dashDepense = (pctDepense / 100) * circonference;

  return (
    <div className="graphiques-grille">
      <article className="graphique-carte">
        <div className="graphique-entete">
          <div>
            <h3>{estEn ? "Monthly donations vs expenses" : "Évolution mensuelle : dons reçus et dépenses"}</h3>
            <p className="aide" style={{ margin: 0 }}>
              {estEn
                ? "Validated entries and expenses over the last active months (in FCFA)"
                : "Entrées de dons confirmées et dépenses réalisées (en FCFA)"}
            </p>
          </div>
          <div className="graphique-legende-ligne">
            <span><i className="point-entree" /> {estEn ? "Donations" : "Dons reçus"}</span>
            <span><i className="point-sortie" /> {estEn ? "Expenses" : "Dépenses"}</span>
          </div>
        </div>

        {mois.length === 0 ? (
          <p className="aide" style={{ marginTop: 18 }}>
            {estEn
              ? "Charts will appear automatically as soon as donations are confirmed by the treasurer."
              : "Le graphique s'alimentera automatiquement dès que les premiers dons seront confirmés par le trésorier."}
          </p>
        ) : (
          <div className="graphique-barres-zone" role="img" aria-label={estEn ? "Monthly donations and expenses bar chart" : "Graphique en barres des dons reçus et des dépenses"}>
            {mois.map((m) => {
              const hIn = Math.max(m.entrees > 0 ? 8 : 0, Math.round((m.entrees / maxVal) * 100));
              const hOut = Math.max(m.sorties > 0 ? 8 : 0, Math.round((m.sorties / maxVal) * 100));
              return (
                <div key={m.cle} className="graphique-col">
                  <div className="graphique-barres-paire">
                    <div
                      className="barre-col barre-entree"
                      style={{ height: `${hIn}%` }}
                      title={`${m.label} — ${estEn ? "Donations" : "Dons"}: ${formatFcfa(lang, m.entrees)}`}
                    />
                    <div
                      className="barre-col barre-sortie"
                      style={{ height: `${hOut}%` }}
                      title={`${m.label} — ${estEn ? "Expenses" : "Dépenses"}: ${formatFcfa(lang, m.sorties)}`}
                    />
                  </div>
                  <span className="graphique-mois-label">{m.label}</span>
                  <small className="graphique-mois-val">{formatFcfa(lang, m.entrees)}</small>
                </div>
              );
            })}
          </div>
        )}
      </article>

      <article className="graphique-carte">
        <div className="graphique-entete">
          <div>
            <h3>{estEn ? "Use of funds" : "Utilisation des fonds du village"}</h3>
            <p className="aide" style={{ margin: 0 }}>
              {estEn ? "Share spent on village works vs available balance" : "Part engagée sur le terrain et solde disponible"}
            </p>
          </div>
        </div>

        <div className="graphique-donut-wrap">
          <svg
            viewBox="0 0 150 150"
            className="graphique-donut-svg"
            role="img"
            aria-label={`${pctDepense}% ${estEn ? "spent" : "dépensé"}, ${pctDisponible}% ${estEn ? "available" : "disponible"}`}
          >
            <circle cx="75" cy="75" r={rayon} fill="none" stroke="#e6f2ec" strokeWidth="18" />
            <circle
              cx="75"
              cy="75"
              r={rayon}
              fill="none"
              stroke="var(--principal)"
              strokeWidth="18"
              strokeDasharray={`${circonference} ${circonference}`}
              transform="rotate(-90 75 75)"
            />
            {pctDepense > 0 && (
              <circle
                cx="75"
                cy="75"
                r={rayon}
                fill="none"
                stroke="var(--or)"
                strokeWidth="18"
                strokeDasharray={`${dashDepense} ${circonference}`}
                transform="rotate(-90 75 75)"
              />
            )}
            <text x="75" y="71" textAnchor="middle" className="donut-pct">
              {pctDepense} %
            </text>
            <text x="75" y="90" textAnchor="middle" className="donut-sous">
              {estEn ? "invested" : "engagé"}
            </text>
          </svg>

          <ul className="graphique-donut-legende">
            <li>
              <i className="point-entree" />
              <div>
                <span>{estEn ? "Total donations received" : "Total dons reçus"}</span>
                <strong>{formatFcfa(lang, totalCollecteFcfa)}</strong>
              </div>
            </li>
            <li>
              <i className="point-sortie" />
              <div>
                <span>{estEn ? "Expenses paid for village" : "Dépenses réalisées"} ({pctDepense} %)</span>
                <strong>{formatFcfa(lang, totalDepenseFcfa)}</strong>
              </div>
            </li>
            <li>
              <i className="point-solde" />
              <div>
                <span>{estEn ? "Available for next works" : "Solde disponible"} ({pctDisponible} %)</span>
                <strong>{formatFcfa(lang, soldeFcfa)}</strong>
              </div>
            </li>
          </ul>
        </div>
      </article>
    </div>
  );
}
