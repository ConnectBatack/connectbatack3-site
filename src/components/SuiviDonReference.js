"use client";

import { useState } from "react";
import { formatEuroArrondi, formatFcfa } from "@/lib/monnaie";

export default function SuiviDonReference({ lang = "fr" }) {
  const estEn = lang === "en";
  const [ref, setRef] = useState("");
  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  async function verifier(e) {
    e.preventDefault();
    const cleaned = ref.trim();
    if (cleaned.length < 2) return;
    setErreur("");
    setResultat(null);
    setChargement(true);
    try {
      const res = await fetch(`/api/don/suivi?ref=${encodeURIComponent(cleaned)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErreur(
          data.detail ||
            (estEn
              ? "No donation found with this reference."
              : "Aucun don trouvé avec cette référence."),
        );
        return;
      }
      setResultat(data);
    } catch {
      setErreur(estEn ? "Service temporarily unavailable." : "Service temporairement indisponible.");
    } finally {
      setChargement(false);
    }
  }

  const statutTexte = (st) => {
    if (st === "paid") return estEn ? "Confirmed by treasurer" : "Confirmé par le trésorier";
    if (st === "pending") return estEn ? "Pending treasurer verification" : "En attente de confirmation";
    return estEn ? "Rejected / not retained" : "Non retenu / rejeté";
  };

  return (
    <div className="suivi-ref-carte">
      <h3>{estEn ? "Check a donation status without an account" : "Vérifier le statut de mon don (sans compte)"}</h3>
      <p className="aide">
        {estEn
          ? "Enter your receipt reference to check whether your donation has been confirmed by the treasurer."
          : "Saisissez la référence de votre reçu de dépôt pour vérifier si le trésorier a confirmé votre don (aucune donnée personnelle n'est affichée)."}
      </p>
      <form className="suivi-ref-form" onSubmit={verifier}>
        <input
          type="text"
          required
          minLength={2}
          maxLength={120}
          placeholder={estEn ? "e.g. MOMO-2026-4812" : "Ex : MOMO-2026-4812"}
          value={ref}
          onChange={(e) => setRef(e.target.value)}
        />
        <button type="submit" className="bouton bouton-principal" disabled={chargement}>
          {chargement ? "..." : estEn ? "Check status" : "Vérifier"}
        </button>
      </form>

      {erreur && (
        <p className="message message-erreur" role="alert" style={{ marginTop: 10 }}>
          {erreur}
        </p>
      )}

      {resultat && (
        <div className="suivi-ref-resultat" role="status">
          <div className="validation-ligne-haut">
            <code>{resultat.receipt_reference}</code>
            <span className={`statut-pilule statut-${resultat.status}`}>
              {statutTexte(resultat.status)}
            </span>
          </div>
          <p style={{ margin: "8px 0 0" }}>
            <strong>{formatFcfa(lang, resultat.amount_fcfa)}</strong>{" "}
            <small className="montant-euro">({formatEuroArrondi(lang, resultat.amount_fcfa)})</small>
          </p>
        </div>
      )}
    </div>
  );
}
