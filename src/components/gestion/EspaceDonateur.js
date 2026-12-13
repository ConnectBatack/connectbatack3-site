import Link from "next/link";
import Image from "next/image";
import { formatEuroArrondi, formatFcfa } from "@/lib/monnaie";
import GraphiquesDons from "@/components/GraphiquesDons";
import BoutonRecuDon from "@/components/gestion/BoutonRecuDon";

const PARITE_FCFA = 655.957;

export default function EspaceDonateur({
  lang,
  session,
  mesDons = [],
  projets = [],
  ecritures = [],
  summary = null,
}) {
  const estEn = lang === "en";

  const totalCollecteFcfa = summary
    ? Math.round(Number(summary.total_validated_in_eur || 0) * PARITE_FCFA)
    : 0;
  const totalDepenseFcfa = summary
    ? Math.round(Number(summary.total_validated_out_eur || 0) * PARITE_FCFA)
    : 0;
  const soldeFcfa = summary ? Number(summary.available_balance_fcfa || 0) : 0;

  const mesDonsConfirmesFcfa = mesDons
    .filter((d) => d.status === "paid")
    .reduce((acc, d) => acc + Math.round(Number(d.amount_eur || 0) * PARITE_FCFA), 0);

  const depensesValidees = ecritures.filter((e) => e.etat === "validee" && (e.direction === "sortie" || e.sortie > 0));

  const formaterDate = (d) =>
    d ? new Intl.DateTimeFormat(estEn ? "en-GB" : "fr-FR", { dateStyle: "medium" }).format(new Date(d)) : "—";

  const statutLabel = (st) => {
    if (st === "paid") return estEn ? "Confirmed" : "Confirmé";
    if (st === "pending") return estEn ? "Pending treasurer verification" : "En attente de confirmation";
    if (st === "failed" || st === "cancelled") return estEn ? "Rejected" : "Rejeté";
    return st;
  };

  return (
    <div className="gestion-sections">
      <div className="donateur-entete">
        <div>
          <h1>{estEn ? `Welcome, ${session.nom}` : `Bonjour ${session.nom}`}</h1>
          <p className="gestion-intro" style={{ marginBottom: 0 }}>
            {estEn
              ? "Track your donations, monthly fund evolution, village projects and every validated expense."
              : "Suivez vos dons, l'évolution des fonds collectés, les projets du village de Batack et les dépenses réalisées."}
          </p>
        </div>
        <Link className="bouton bouton-principal" href={`/${lang}/don`}>
          {estEn ? "Make a new donation" : "Faire un nouveau don"}
        </Link>
      </div>

      <ul className="indicateurs">
        <li>
          <span>{estEn ? "My confirmed donations" : "Mes dons confirmés"}</span>
          <strong>{formatFcfa(lang, mesDonsConfirmesFcfa)}</strong>
        </li>
        <li>
          <span>{estEn ? "Total collected for Batack" : "Total collecté pour Batack"}</span>
          <strong>{formatFcfa(lang, totalCollecteFcfa)}</strong>
        </li>
        <li>
          <span>{estEn ? "Total spent on projects" : "Total dépensé pour le village"}</span>
          <strong>{formatFcfa(lang, totalDepenseFcfa)}</strong>
        </li>
        <li>
          <span>{estEn ? "Available balance" : "Solde disponible"}</span>
          <strong>{formatFcfa(lang, soldeFcfa)}</strong>
        </li>
      </ul>

      <GraphiquesDons
        ecritures={ecritures}
        totalCollecteFcfa={totalCollecteFcfa}
        totalDepenseFcfa={totalDepenseFcfa}
        soldeFcfa={soldeFcfa}
        lang={lang}
      />

      <section className="gestion-carte">
        <h2>{estEn ? "My donations history" : "Historique de mes dons"}</h2>
        {mesDons.length === 0 ? (
          <p className="aide">
            {estEn
              ? "No donation is linked to your email address yet. When you make a donation with this email, it will appear here automatically."
              : "Aucun don n'est encore associé à votre adresse e-mail. Dès que vous soumettrez un reçu de don avec cet e-mail, il apparaîtra ici avec son statut de confirmation."}
          </p>
        ) : (
          <div className="tableau-defilant">
            <table className="tableau">
              <thead>
                <tr>
                  <th scope="col">{estEn ? "Date" : "Date"}</th>
                  <th scope="col">{estEn ? "Reference" : "Référence"}</th>
                  <th scope="col" className="nombre">{estEn ? "Amount" : "Montant"}</th>
                  <th scope="col">{estEn ? "Status" : "Statut"}</th>
                  <th scope="col">{estEn ? "Receipt" : "Reçu"}</th>
                </tr>
              </thead>
              <tbody>
                {mesDons.map((d) => {
                  const fcfa = Math.round(Number(d.amount_eur || 0) * PARITE_FCFA);
                  return (
                    <tr key={d.id}>
                      <td>{formaterDate(d.created_at)}</td>
                      <td><code>{d.receipt_reference || "—"}</code></td>
                      <td className="nombre">
                        <strong>{formatFcfa(lang, fcfa)}</strong>{" "}
                        <small className="montant-euro">({formatEuroArrondi(lang, fcfa)})</small>
                      </td>
                      <td>
                        <span className={`statut-pilule statut-${d.status}`}>{statutLabel(d.status)}</span>
                      </td>
                      <td>
                        {d.status === "paid" ? (
                          <BoutonRecuDon don={d} nomDonateur={session.nom} amountFcfa={fcfa} lang={lang} />
                        ) : (
                          <span className="aide">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="gestion-carte">
        <h2>{estEn ? "Village projects progress" : "Avancement des projets du village"}</h2>
        <div className="donateur-projets-grille">
          {projets.map((p) => {
            const pct = p.objectif > 0 ? Math.min(100, Math.round((p.collecte / p.objectif) * 100)) : 0;
            const titre = p.textes?.title?.[lang] || p.textes?.title?.fr || p.slug;
            const cat = p.textes?.category?.[lang] || p.textes?.category?.fr || "";
            return (
              <article key={p.slug} className="donateur-projet-carte">
                <div className="donateur-projet-img">
                  <Image
                    src={p.photoSrc || "/images/batack-paysage.jpg"}
                    alt={titre}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    unoptimized={(p.photoSrc || "").startsWith("/api/")}
                  />
                </div>
                <div className="donateur-projet-corps">
                  {cat && <span className="admin-badge">{cat}</span>}
                  <h3>{titre}</h3>
                  <div className="progression" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <span className="progression-barre" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="aide" style={{ margin: "4px 0 10px" }}>
                    <strong>{formatFcfa(lang, p.collecte)}</strong> / {formatFcfa(lang, p.objectif)} ({pct} %)
                  </p>
                  <div className="donateur-projet-liens">
                    <Link className="lien-fleche" href={`/${lang}/projets/${p.slug}`}>
                      {estEn ? "Details" : "Voir le projet"}
                    </Link>
                    <Link className="bouton bouton-principal" style={{ padding: "7px 14px", fontSize: "0.86rem" }} href={`/${lang}/don?projet=${p.slug}`}>
                      {estEn ? "Support" : "Soutenir"}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="gestion-carte">
        <h2>{estEn ? "Validated expenses for the village" : "Dépenses réalisées pour le village"}</h2>
        {depensesValidees.length === 0 ? (
          <p className="aide">
            {estEn
              ? "No validated expense has been published yet."
              : "Aucune dépense validée n'a encore été publiée pour le moment."}
          </p>
        ) : (
          <div className="tableau-defilant">
            <table className="tableau">
              <thead>
                <tr>
                  <th scope="col">{estEn ? "Date" : "Date"}</th>
                  <th scope="col">{estEn ? "Description" : "Libellé de la dépense"}</th>
                  <th scope="col">{estEn ? "Account" : "Compte"}</th>
                  <th scope="col" className="nombre">{estEn ? "Amount" : "Montant"}</th>
                  <th scope="col">{estEn ? "Proof" : "Justificatif"}</th>
                </tr>
              </thead>
              <tbody>
                {depensesValidees.map((e) => (
                  <tr key={e.id || e.numero}>
                    <td>{formaterDate(e.date)}</td>
                    <td>{e.libelle}</td>
                    <td>{e.compte}</td>
                    <td className="nombre">
                      <strong>{formatFcfa(lang, e.montantFcfa || e.sortie)}</strong>
                    </td>
                    <td>
                      {e.justificatifMediaId ? (
                        <a
                          href={`/api/media/${encodeURIComponent(e.justificatifMediaId)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="lien-fleche"
                        >
                          {estEn ? "View" : "Voir"}
                        </a>
                      ) : (
                        <span className="aide">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
