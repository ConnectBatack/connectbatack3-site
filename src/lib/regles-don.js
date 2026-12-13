// Règles du don, partagées par le formulaire (navigateur) et par la route serveur (/api/don).
// Le don se fait par dépôt ou virement sur le compte du COVIDEBA, puis soumission du reçu.
import { idsProjets } from "@/donnees/projets";
import { ENSEMBLE_CODES_PAYS } from "@/donnees/pays";
import { langues } from "@/i18n/config";

export const DON_MENSUEL_ACTIF = false;
export const frequences = ["ponctuel"];

// Montants en FCFA (minimum : 5 000 FCFA).
export const MONTANT_MIN = 5000;
export const MONTANT_MAX = 655000000;

export const montantsProposes = {
  ponctuel: [10000, 25000, 50000, 100000],
  mensuel: [5000, 10000, 25000, 50000],
};

export const moyensDepot = ["mobile_money", "virement", "depot_bancaire"];
export const TAILLE_MAX_RECU = 10 * 1024 * 1024; // 10 Mo
export const TYPES_RECU_AUTORISES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

const reEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const estTexte = (v, max) => typeof v === "string" && v.length <= max;

export function verifierDon(don) {
  if (!don || typeof don !== "object" || Array.isArray(don)) return ["requete"];
  const erreurs = [];
  const m = don.montant;
  if (typeof m !== "number" || !Number.isInteger(m) || m < MONTANT_MIN || m > MONTANT_MAX) erreurs.push("montant");
  if (!frequences.includes(don.frequence ?? "ponctuel")) erreurs.push("frequence");
  if (!moyensDepot.includes(don.moyen)) erreurs.push("moyen");
  if (don.projet !== undefined && don.projet !== "" && !idsProjets.includes(don.projet)) erreurs.push("projet");

  const anonyme = don.anonyme === true;
  if (!anonyme) {
    if (!estTexte(don.nom, 100) || don.nom.trim().length < 1) erreurs.push("nom");
    if (don.prenom !== undefined && !estTexte(don.prenom, 100)) erreurs.push("prenom");

    const email = (don.email ?? "").trim();
    const tel = (don.telephone ?? "").trim();
    if (email !== "" && (!estTexte(email, 254) || !reEmail.test(email))) erreurs.push("email");
    if (tel !== "" && !estTexte(tel, 32)) erreurs.push("telephone");
    if (email === "" && tel === "") erreurs.push("email");

    const pays = (don.pays ?? "").trim().toUpperCase();
    if (!pays || (!ENSEMBLE_CODES_PAYS.has(pays) && pays !== "AUTRE")) erreurs.push("pays");

    if (don.creerCompte === true) {
      if (email === "" || !reEmail.test(email)) {
        if (!erreurs.includes("email")) erreurs.push("email");
      }
      const mdp = typeof don.motDePasse === "string" ? don.motDePasse : "";
      if (mdp.length < 12 || mdp.length > 128) erreurs.push("motDePasse");
    }
  }

  if (!estTexte(don.referenceRecu, 120) || don.referenceRecu.trim().length < 2) erreurs.push("referenceRecu");
  if (don.conditions !== true) erreurs.push("conditions");
  if (!langues.includes(don.langue)) erreurs.push("langue");
  return erreurs;
}

export function nettoyerDon(don) {
  const anonyme = don.anonyme === true;
  return {
    montant: don.montant,
    frequence: "ponctuel",
    moyen: don.moyen,
    projet: don.projet || "",
    anonyme,
    prenom: anonyme ? "" : (don.prenom ?? "").trim(),
    nom: anonyme ? "Anonyme" : (don.nom ?? "").trim(),
    email: anonyme ? "" : (don.email ?? "").trim(),
    telephone: anonyme ? "" : (don.telephone ?? "").trim(),
    pays: anonyme ? "" : (don.pays ?? "").trim().toUpperCase(),
    creerCompte: !anonyme && don.creerCompte === true,
    motDePasse: !anonyme && don.creerCompte === true ? String(don.motDePasse ?? "") : "",
    referenceRecu: don.referenceRecu.trim(),
    langue: don.langue,
  };
}
