"use client";

import { useState } from "react";

// Partage d'un projet : bouton direct WhatsApp + partage natif / copie du lien.
export default function BoutonPartage({ t, titre }) {
  const [copie, setCopie] = useState(false);

  function partagerWhatsApp() {
    const url = window.location.href;
    const texte = `${t.texte} ${titre} — ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, "_blank", "noopener,noreferrer");
  }

  async function partager() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: titre, text: `${t.texte} ${titre}`, url });
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
    } catch {
      window.prompt(t.bouton, url);
    }
  }

  return (
    <>
      <button type="button" className="bouton bouton-whatsapp" onClick={partagerWhatsApp}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        WhatsApp
      </button>
      <button type="button" className="bouton bouton-contour bouton-sombre" onClick={partager}>
        {t.bouton}
      </button>
      {copie && <p className="aide" role="status">{t.copie}</p>}
    </>
  );
}
