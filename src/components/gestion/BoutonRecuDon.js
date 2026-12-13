"use client";

import { formatEuroArrondi, formatFcfa } from "@/lib/monnaie";

function echapperHtml(texte) {
  return String(texte || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function BoutonRecuDon({ don, nomDonateur, amountFcfa, lang = "fr" }) {
  const estEn = lang === "en";

  function telechargerRecu() {
    const w = window.open("", "_blank", "width=760,height=720");
    if (!w) return;
    const dateStr = new Intl.DateTimeFormat(estEn ? "en-GB" : "fr-FR", {
      dateStyle: "long",
    }).format(new Date(don.paid_at || don.created_at));
    const montantFcfa = formatFcfa(lang, amountFcfa);
    const montantEur = formatEuroArrondi(lang, amountFcfa);

    const html = `<!doctype html>
<html lang="${estEn ? "en" : "fr"}">
<head>
  <meta charset="utf-8" />
  <title>${estEn ? "Donation Receipt" : "Reçu de don"} — COVIDEBA Batack</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #173e35; margin: 40px; line-height: 1.6; }
    .cadre { max-width: 640px; margin: 0 auto; border: 2px solid #087b51; border-radius: 12px; padding: 32px; }
    .entete { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #e6f2ec; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 1.5rem; color: #063d30; }
    .badge { background: #e6f2ec; color: #06613f; padding: 4px 12px; border-radius: 999px; font-weight: 700; font-size: 0.85rem; }
    dl { display: grid; grid-template-columns: 180px 1fr; gap: 10px 16px; margin: 20px 0; }
    dt { color: #4a5d57; font-weight: 600; }
    dd { margin: 0; font-weight: 700; }
    .pied { margin-top: 28px; padding-top: 16px; border-top: 1px solid #d5e0d3; font-size: 0.9rem; color: #4a5d57; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="cadre">
    <div class="entete">
      <div>
        <h1>COVIDEBA · Village de Batack</h1>
        <small>${estEn ? "Official Donation Confirmation Receipt" : "Reçu de confirmation de don"}</small>
      </div>
      <span class="badge">${estEn ? "Confirmed" : "Confirmé"}</span>
    </div>
    <dl>
      <dt>${estEn ? "Donor" : "Donateur"}</dt>
      <dd>${echapperHtml(nomDonateur)}</dd>
      <dt>${estEn ? "Reference" : "Référence du reçu"}</dt>
      <dd>${echapperHtml(don.receipt_reference || don.id.slice(0, 8))}</dd>
      <dt>${estEn ? "Amount" : "Montant confirmé"}</dt>
      <dd>${echapperHtml(montantFcfa)} (${echapperHtml(montantEur)})</dd>
      <dt>${estEn ? "Confirmation date" : "Date de confirmation"}</dt>
      <dd>${echapperHtml(dateStr)}</dd>
    </dl>
    <p class="pied">
      ${
        estEn
          ? "Thank you for supporting the development projects of Batack village. This donation has been verified by the COVIDEBA treasurer and recorded in the transparent ledger."
          : "Merci pour votre soutien aux projets du village de Batack. Ce don a été vérifié par le trésorier du COVIDEBA et inscrit au registre transparent du comité."
      }
    </p>
    <p class="no-print"><button onclick="window.print()">${estEn ? "Print / Save as PDF" : "Imprimer / Enregistrer en PDF"}</button></p>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  return (
    <button
      type="button"
      className="bouton bouton-contour"
      style={{ padding: "5px 12px", fontSize: "0.82rem" }}
      onClick={telechargerRecu}
    >
      {estEn ? "Receipt (PDF)" : "Reçu (PDF)"}
    </button>
  );
}
