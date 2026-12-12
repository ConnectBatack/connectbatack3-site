"use client";

import { useState } from "react";
import Link from "next/link";

const TEXTES = {
  fr: {
    titre: "Comptes officiels de dépôt du COVIDEBA",
    intro:
      "Effectuez votre don directement sur l'un des comptes officiels ci-dessous, puis envoyez la preuve de votre dépôt pour qu'il soit vérifié et confirmé par le trésorier.",
    mtn: "MTN Mobile Money (MoMo)",
    orange: "Orange Money",
    banque: "Compte bancaire",
    nomAssocie: "Nom associé",
    banqueNom: "Banque",
    numero: "Numéro",
    copier: "Copier",
    copie: "Copié",
    vide: "Les numéros officiels de dépôt sont en cours de mise à jour par le comité.",
    cta: "J'ai fait mon dépôt : envoyer la preuve",
  },
  en: {
    titre: "Official COVIDEBA deposit accounts",
    intro:
      "Send your donation directly to one of the official accounts below, then upload your proof of payment so the treasurer can verify and confirm it.",
    mtn: "MTN Mobile Money (MoMo)",
    orange: "Orange Money",
    banque: "Bank account",
    nomAssocie: "Account holder",
    banqueNom: "Bank",
    numero: "Number",
    copier: "Copy",
    copie: "Copied",
    vide: "Official deposit numbers are currently being updated by the committee.",
    cta: "I made my deposit: submit proof",
  },
  es: {
    titre: "Cuentas oficiales de depósito de COVIDEBA",
    intro:
      "Realice su donación directamente en una de las cuentas oficiales y envíe el comprobante para que el tesorero lo verifique y confirme.",
    mtn: "MTN Mobile Money (MoMo)",
    orange: "Orange Money",
    banque: "Cuenta bancaria",
    nomAssocie: "Titular",
    banqueNom: "Banco",
    numero: "Número",
    copier: "Copiar",
    copie: "Copiado",
    vide: "Los números oficiales de depósito están siendo actualizados por el comité.",
    cta: "Ya hice mi depósito: enviar comprobante",
  },
  nl: {
    titre: "Officiële stortingsrekeningen van COVIDEBA",
    intro:
      "Doe uw gift rechtstreeks op een van onderstaande officiële rekeningen en stuur het betalingsbewijs zodat de penningmeester het kan bevestigen.",
    mtn: "MTN Mobile Money (MoMo)",
    orange: "Orange Money",
    banque: "Bankrekening",
    nomAssocie: "Naam rekeninghouder",
    banqueNom: "Bank",
    numero: "Nummer",
    copier: "Kopiëren",
    copie: "Gekopieerd",
    vide: "De officiële rekeningnummers worden momenteel bijgewerkt door het comité.",
    cta: "Ik heb gestort: bewijs indienen",
  },
};

export default function ComptesDepot({ comptes, lang = "fr", afficherLienDon = false }) {
  const t = TEXTES[lang] || TEXTES.fr;
  const [copieCle, setCopieCle] = useState("");

  const aMtn = Boolean(comptes?.mtnMomo);
  const aOrange = Boolean(comptes?.orangeMoney);
  const aBanque = Boolean(comptes?.compteBancaire || comptes?.banque || comptes?.titulaire);
  const aAuMoinsUn = aMtn || aOrange || aBanque;

  async function copier(cle, valeur) {
    if (!valeur) return;
    try {
      await navigator.clipboard.writeText(valeur);
      setCopieCle(cle);
      setTimeout(() => setCopieCle((prev) => (prev === cle ? "" : prev)), 2000);
    } catch {
      // Presse-papiers indisponible
    }
  }

  return (
    <div className="comptes-depot-bloc">
      <div className="comptes-depot-entete">
        <h3>{t.titre}</h3>
        <p className="aide">{t.intro}</p>
      </div>

      {!aAuMoinsUn ? (
        <p className="aide">{t.vide}</p>
      ) : (
        <div className="comptes-depot-grille">
          {aMtn && (
            <article className="compte-depot-carte compte-depot-mtn">
              <span className="compte-depot-badge">MTN MoMo</span>
              <h4>{t.mtn}</h4>
              <div className="compte-depot-numero">
                <code>{comptes.mtnMomo}</code>
                <button
                  type="button"
                  className="compte-depot-copier"
                  onClick={() => copier("mtn", comptes.mtnMomo)}
                >
                  {copieCle === "mtn" ? t.copie : t.copier}
                </button>
              </div>
              {comptes.mtnMomoNom && (
                <p className="compte-depot-nom">
                  <span>{t.nomAssocie} :</span> <strong>{comptes.mtnMomoNom}</strong>
                </p>
              )}
            </article>
          )}

          {aOrange && (
            <article className="compte-depot-carte compte-depot-orange">
              <span className="compte-depot-badge">Orange Money</span>
              <h4>{t.orange}</h4>
              <div className="compte-depot-numero">
                <code>{comptes.orangeMoney}</code>
                <button
                  type="button"
                  className="compte-depot-copier"
                  onClick={() => copier("orange", comptes.orangeMoney)}
                >
                  {copieCle === "orange" ? t.copie : t.copier}
                </button>
              </div>
              {comptes.orangeMoneyNom && (
                <p className="compte-depot-nom">
                  <span>{t.nomAssocie} :</span> <strong>{comptes.orangeMoneyNom}</strong>
                </p>
              )}
            </article>
          )}

          {aBanque && (
            <article className="compte-depot-carte compte-depot-banque">
              <span className="compte-depot-badge">{t.banque}</span>
              <h4>{comptes.banque || t.banque}</h4>
              {comptes.compteBancaire && (
                <div className="compte-depot-numero">
                  <code>{comptes.compteBancaire}</code>
                  <button
                    type="button"
                    className="compte-depot-copier"
                    onClick={() => copier("banque", comptes.compteBancaire)}
                  >
                    {copieCle === "banque" ? t.copie : t.copier}
                  </button>
                </div>
              )}
              {comptes.titulaire && (
                <p className="compte-depot-nom">
                  <span>{t.nomAssocie} :</span> <strong>{comptes.titulaire}</strong>
                </p>
              )}
            </article>
          )}
        </div>
      )}

      {comptes?.autresInfos && <p className="aide comptes-depot-note">{comptes.autresInfos}</p>}

      {afficherLienDon && (
        <div className="comptes-depot-actions">
          <Link className="bouton bouton-principal" href={`/${lang}/don`}>
            {t.cta}
          </Link>
        </div>
      )}
    </div>
  );
}
