"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TableauEcritures from "@/components/gestion/TableauEcritures";

export default function GestionRegistre({ ecrituresInitiales, g, langue, peutValider }) {
  const router = useRouter();
  const [ecritures, setEcritures] = useState(ecrituresInitiales || []);
  const [enCoursId, setEnCoursId] = useState("");
  const [rejetOuvertId, setRejetOuvertId] = useState("");
  const [motifRejet, setMotifRejet] = useState("");
  const [message, setMessage] = useState(null);

  const enAttente = ecritures.filter((e) => e.etat === "a_contresigner");
  const estEn = langue === "en";

  const formaterMontant = (e) => {
    const val = e.entree || e.sortie || 0;
    const devise = e.devise === "FCFA" ? "XAF" : "EUR";
    return new Intl.NumberFormat(langue, {
      style: "currency",
      currency: devise,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formaterDate = (d) =>
    new Intl.DateTimeFormat(langue, { dateStyle: "medium" }).format(new Date(d));

  async function confirmer(entry) {
    if (!entry?.id) return;
    setMessage(null);
    setEnCoursId(entry.id);
    try {
      const res = await fetch(`/api/admin/registry/${encodeURIComponent(entry.id)}/validate`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Impossible de confirmer cette écriture.");
      }
      setEcritures((liste) =>
        liste.map((item) => (item.id === entry.id ? { ...item, etat: "validee" } : item)),
      );
      setMessage({
        type: "ok",
        texte: estEn
          ? `Entry #${entry.numero} confirmed and counted on the platform.`
          : `Don / écriture #${entry.numero} confirmé et pris en compte sur la plateforme.`,
      });
      router.refresh();
    } catch (err) {
      setMessage({ type: "erreur", texte: err.message });
    } finally {
      setEnCoursId("");
    }
  }

  async function rejeter(entry) {
    if (!entry?.id) return;
    const raison = motifRejet.trim();
    if (raison.length < 3) {
      setMessage({
        type: "erreur",
        texte: estEn
          ? "Please enter a short reason (at least 3 characters)."
          : "Indiquez un motif de rejet (au moins 3 caractères).",
      });
      return;
    }
    setMessage(null);
    setEnCoursId(entry.id);
    try {
      const res = await fetch(`/api/admin/registry/${encodeURIComponent(entry.id)}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: raison }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Impossible de rejeter cette écriture.");
      }
      setEcritures((liste) =>
        liste.map((item) =>
          item.id === entry.id ? { ...item, etat: "rejetee", rejectionReason: raison } : item,
        ),
      );
      setRejetOuvertId("");
      setMotifRejet("");
      setMessage({
        type: "ok",
        texte: estEn
          ? `Entry #${entry.numero} rejected.`
          : `Écriture #${entry.numero} rejetée (non comptabilisée).`,
      });
      router.refresh();
    } catch (err) {
      setMessage({ type: "erreur", texte: err.message });
    } finally {
      setEnCoursId("");
    }
  }

  return (
    <div className="gestion-sections">
      <section className="gestion-carte">
        <div className="validation-entete">
          <h2>
            {estEn
              ? `Pending donations & receipts (${enAttente.length})`
              : `Dons et preuves en attente de confirmation (${enAttente.length})`}
          </h2>
          {!peutValider && (
            <span className="admin-badge">
              {estEn ? "Read-only (Treasurer only)" : "Lecture seule (réservé au trésorier)"}
            </span>
          )}
        </div>

        {message?.texte && (
          <p
            className={message.type === "erreur" ? "message message-erreur" : "message message-info"}
            role={message.type === "erreur" ? "alert" : "status"}
          >
            {message.texte}
          </p>
        )}

        {enAttente.length === 0 ? (
          <p className="aide">
            {estEn
              ? "No donation receipt is currently waiting for verification."
              : "Aucun don ni aucune écriture en attente de confirmation pour le moment."}
          </p>
        ) : (
          <div className="validation-liste">
            {enAttente.map((e) => {
              const occupe = enCoursId === e.id;
              const rejetOuvert = rejetOuvertId === e.id;
              return (
                <article key={e.id || e.numero} className="validation-carte">
                  <div className="validation-infos">
                    <div className="validation-ligne-haut">
                      <span className="admin-badge">#{e.numero}</span>
                      <strong>{formaterMontant(e)}</strong>
                      <span className="aide">{formaterDate(e.date)}</span>
                    </div>
                    <p className="validation-libelle">{e.libelle}</p>
                    <p className="aide validation-meta">
                      <span>{e.compte}</span>
                      {e.receiptNumber && (
                        <>
                          {" · "}
                          <span>
                            {estEn ? "Ref:" : "Réf. reçu :"} <code>{e.receiptNumber}</code>
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="validation-actions">
                    {e.justificatifMediaId && (
                      <a
                        href={`/api/media/${encodeURIComponent(e.justificatifMediaId)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bouton bouton-contour"
                      >
                        {estEn ? "View proof" : "Voir la preuve"}
                      </a>
                    )}
                    {peutValider && e.id && (
                      <>
                        <button
                          type="button"
                          className="bouton bouton-principal"
                          disabled={occupe}
                          onClick={() => confirmer(e)}
                        >
                          {occupe
                            ? "..."
                            : estEn
                              ? "Confirm donation"
                              : "Confirmer le don"}
                        </button>
                        <button
                          type="button"
                          className="bouton bouton-contour validation-btn-rejet"
                          disabled={occupe}
                          onClick={() => {
                            setRejetOuvertId(rejetOuvert ? "" : e.id);
                            setMotifRejet("");
                          }}
                        >
                          {estEn ? "Reject" : "Rejeter"}
                        </button>
                      </>
                    )}
                  </div>

                  {peutValider && rejetOuvert && (
                    <div className="validation-rejet-form">
                      <input
                        type="text"
                        placeholder={
                          estEn
                            ? "Reason (e.g. receipt unreadable or transfer not received)"
                            : "Motif du rejet (ex : reçu illisible ou virement non reçu)"
                        }
                        value={motifRejet}
                        onChange={(ev) => setMotifRejet(ev.target.value)}
                      />
                      <button
                        type="button"
                        className="bouton bouton-principal"
                        disabled={occupe}
                        onClick={() => rejeter(e)}
                      >
                        {estEn ? "Confirm rejection" : "Valider le rejet"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="gestion-carte">
        <h2>{estEn ? "Full financial ledger" : "Historique complet du registre"}</h2>
        <TableauEcritures ecritures={ecritures} g={g} langue={langue} />
      </section>
    </div>
  );
}
