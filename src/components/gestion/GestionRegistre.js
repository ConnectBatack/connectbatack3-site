"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TableauEcritures from "@/components/gestion/TableauEcritures";

export default function GestionRegistre({ ecrituresInitiales, projets = [], g, langue, peutValider }) {
  const router = useRouter();
  const [ecritures, setEcritures] = useState(ecrituresInitiales || []);
  const [enCoursId, setEnCoursId] = useState("");
  const [rejetOuvertId, setRejetOuvertId] = useState("");
  const [motifRejet, setMotifRejet] = useState("");
  const [message, setMessage] = useState(null);

  const [depenseOuverte, setDepenseOuverte] = useState(false);
  const [envoiDepense, setEnvoiDepense] = useState(false);
  const [factureFichier, setFactureFichier] = useState(null);
  const [depense, setDepense] = useState({
    entry_date: new Date().toISOString().slice(0, 10),
    label: "",
    amount: "",
    account: "Caisse",
    project_id: "",
    receipt_number: "",
  });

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

  async function enregistrerDepense(ev) {
    ev.preventDefault();
    setMessage(null);
    const montant = Number(depense.amount);
    if (!Number.isFinite(montant) || montant <= 0) {
      setMessage({
        type: "erreur",
        texte: estEn ? "Please enter a valid amount." : "Indiquez un montant valide en FCFA.",
      });
      return;
    }
    setEnvoiDepense(true);
    try {
      let justificatif_media_id = null;
      if (factureFichier) {
        const fd = new FormData();
        fd.append("file", factureFichier);
        fd.append("category", "justificatif");
        const up = await fetch("/api/admin/media", { method: "POST", body: fd });
        const upData = await up.json().catch(() => ({}));
        if (!up.ok) throw new Error(upData.detail || "Échec du téléversement de la facture.");
        justificatif_media_id = upData.id;
      }

      const res = await fetch("/api/admin/registry/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entry_date: depense.entry_date,
          label: depense.label.trim(),
          account: depense.account,
          direction: "sortie",
          amount: String(montant),
          currency: "FCFA",
          project_id: depense.project_id || null,
          justificatif_media_id,
          receipt_number: depense.receipt_number.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Enregistrement de la dépense impossible.");

      const nouvelle = {
        id: data.id,
        numero: data.entry_number,
        date: data.entry_date,
        libelle: data.label,
        compte: data.account,
        direction: "sortie",
        entree: 0,
        sortie: Number(data.amount || montant),
        devise: data.currency || "FCFA",
        montantFcfa: Number(data.amount_fcfa_equiv || montant),
        etat: data.status || "a_contresigner",
        hash:
          typeof data.entry_hash === "string" && data.entry_hash.length > 8
            ? `${data.entry_hash.slice(0, 4)}…${data.entry_hash.slice(-4)}`
            : data.entry_hash || "",
        justificatifMediaId: data.justificatif_media_id || null,
        receiptNumber: data.receipt_number || "",
      };
      setEcritures((liste) => [nouvelle, ...liste]);
      setDepense({
        entry_date: new Date().toISOString().slice(0, 10),
        label: "",
        amount: "",
        account: "Caisse",
        project_id: "",
        receipt_number: "",
      });
      setFactureFichier(null);
      setDepenseOuverte(false);
      setMessage({
        type: "ok",
        texte: estEn
          ? `Expense #${nouvelle.numero} recorded (awaiting countersignature).`
          : `Dépense #${nouvelle.numero} enregistrée avec justificatif (en attente de contresignature par un second membre du comité).`,
      });
      router.refresh();
    } catch (err) {
      setMessage({ type: "erreur", texte: err.message });
    } finally {
      setEnvoiDepense(false);
    }
  }

  return (
    <div className="gestion-sections">
      {peutValider && (
        <section className="gestion-carte">
          <div className="validation-entete">
            <div>
              <h2>{estEn ? "Record a village expense" : "Enregistrer une dépense du village"}</h2>
              <p className="aide" style={{ margin: 0 }}>
                {estEn
                  ? "Attach the invoice photo or PDF so donors can verify every expense."
                  : "Joignez la photo ou le PDF de la facture pour qu'elle apparaisse sur la page Transparence après contresignature."}
              </p>
            </div>
            <button
              type="button"
              className="bouton bouton-principal"
              onClick={() => setDepenseOuverte((v) => !v)}
            >
              {depenseOuverte
                ? estEn ? "Close" : "Fermer"
                : estEn ? "+ Add expense" : "+ Enregistrer une dépense"}
            </button>
          </div>

          {depenseOuverte && (
            <form className="gestion-grille-form" onSubmit={enregistrerDepense}>
              <label className="champ champ-large">
                {estEn ? "Expense description" : "Libellé de la dépense"}
                <input
                  required
                  minLength={2}
                  maxLength={255}
                  placeholder="Ex : Achat de 40 sacs de ciment pour le dispensaire"
                  value={depense.label}
                  onChange={(e) => setDepense((d) => ({ ...d, label: e.target.value }))}
                />
              </label>
              <label className="champ">
                {estEn ? "Amount (FCFA)" : "Montant (FCFA)"}
                <input
                  type="number"
                  required
                  min="1"
                  step="1"
                  placeholder="Ex : 250000"
                  value={depense.amount}
                  onChange={(e) => setDepense((d) => ({ ...d, amount: e.target.value }))}
                />
              </label>
              <label className="champ">
                {estEn ? "Date" : "Date"}
                <input
                  type="date"
                  required
                  value={depense.entry_date}
                  onChange={(e) => setDepense((d) => ({ ...d, entry_date: e.target.value }))}
                />
              </label>
              <label className="champ">
                {estEn ? "Account used" : "Compte utilisé"}
                <select
                  value={depense.account}
                  onChange={(e) => setDepense((d) => ({ ...d, account: e.target.value }))}
                >
                  <option value="Caisse">Caisse</option>
                  <option value="Mobile Money">Mobile Money</option>
                  <option value="Banque du COVIDEBA">Banque du COVIDEBA</option>
                </select>
              </label>
              <label className="champ">
                {estEn ? "Project (optional)" : "Projet concerné (facultatif)"}
                <select
                  value={depense.project_id}
                  onChange={(e) => setDepense((d) => ({ ...d, project_id: e.target.value }))}
                >
                  <option value="">{estEn ? "General village fund" : "Fonds général du village"}</option>
                  {projets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.titre}
                    </option>
                  ))}
                </select>
              </label>
              <label className="champ">
                {estEn ? "Invoice / receipt ref (optional)" : "N° de facture / reçu (facultatif)"}
                <input
                  maxLength={120}
                  placeholder="Ex : FACT-2026-014"
                  value={depense.receipt_number}
                  onChange={(e) => setDepense((d) => ({ ...d, receipt_number: e.target.value }))}
                />
              </label>
              <label className="champ champ-large">
                {estEn ? "Invoice photo or PDF (recommended)" : "Photo ou PDF de la facture (recommandé)"}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setFactureFichier(e.target.files?.[0] ?? null)}
                />
              </label>
              <div className="gestion-actions-carte champ-large">
                <button type="submit" className="bouton bouton-principal" disabled={envoiDepense}>
                  {envoiDepense
                    ? "..."
                    : estEn ? "Save expense" : "Enregistrer la dépense"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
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
