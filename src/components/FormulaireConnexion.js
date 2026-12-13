"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ChampMotDePasse from "@/components/ChampMotDePasse";

const TEXTES_INSCRIPTION = {
  fr: {
    ongletConnexion: "Se connecter",
    ongletInscription: "Créer un compte donateur",
    aideConnexion: "Accédez à votre espace (donateur, trésorier, gestionnaire ou administrateur).",
    aideInscription: "Suivez l'évolution de vos dons, les dépenses et l'avancement des projets du village.",
    nom: "Nom complet",
    nomPh: "Ex : Marie Kamga",
    email: "Adresse e-mail",
    emailPh: "nom@exemple.com",
    tel: "Téléphone (facultatif)",
    telPh: "+237 6XX XXX XXX",
    mdp: "Mot de passe",
    mdpPh: "Au moins 12 caractères (majuscule, minuscule, chiffre)",
    confirmer: "Confirmer le mot de passe",
    confirmerPh: "Répétez votre mot de passe",
    boutonInscrire: "Créer mon compte donateur",
    envoiInscrire: "Création en cours...",
    errMdpDiff: "Les deux mots de passe ne correspondent pas.",
    errServeur: "Impossible de créer le compte pour le moment.",
  },
  en: {
    ongletConnexion: "Sign in",
    ongletInscription: "Create a donor account",
    aideConnexion: "Access your account (donor, treasurer, site manager or admin).",
    aideInscription: "Track your donations, village expenses and project progress.",
    nom: "Full name",
    nomPh: "e.g. Marie Kamga",
    email: "Email address",
    emailPh: "name@example.com",
    tel: "Phone (optional)",
    telPh: "+237 6XX XXX XXX",
    mdp: "Password",
    mdpPh: "At least 12 characters (letters and numbers)",
    confirmer: "Confirm password",
    confirmerPh: "Repeat your password",
    boutonInscrire: "Create my donor account",
    envoiInscrire: "Creating account...",
    errMdpDiff: "Passwords do not match.",
    errServeur: "Unable to create account right now.",
  },
};

export default function FormulaireConnexion({ t, lang, modeInitial = "connexion" }) {
  const router = useRouter();
  const ui = TEXTES_INSCRIPTION[lang] || TEXTES_INSCRIPTION.fr;

  const [mode, setMode] = useState(modeInitial === "inscription" ? "inscription" : "connexion");

  // État connexion
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [besoinTotp, setBesoinTotp] = useState(false);
  const [oubli, setOubli] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  // État inscription donateur
  const [insc, setInsc] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });

  async function seConnecter(e) {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          ...(totpCode.trim() ? { totp_code: totpCode.trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.detail || "Connexion refusée.";
        if (msg.toLowerCase().includes("totp")) setBesoinTotp(true);
        setErreur(msg);
        return;
      }
      const cible = data.user?.must_change_password ? `/${lang}/gestion/parametres` : `/${lang}/gestion`;
      router.push(cible);
      router.refresh();
    } catch {
      setErreur("Impossible de contacter le serveur de connexion.");
    } finally {
      setEnvoi(false);
    }
  }

  async function sinscrire(e) {
    e.preventDefault();
    setErreur("");
    if (insc.password !== insc.confirm) {
      setErreur(ui.errMdpDiff);
      return;
    }
    setEnvoi(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: insc.full_name.trim(),
          email: insc.email.trim(),
          phone: insc.phone.trim(),
          password: insc.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErreur(data.detail || ui.errServeur);
        return;
      }
      router.push(`/${lang}/gestion`);
      router.refresh();
    } catch {
      setErreur(ui.errServeur);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="don-carte-form">
      <div className="admin-onglets-nav" role="tablist" style={{ marginBottom: 20 }}>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "connexion"}
          className={`bouton ${mode === "connexion" ? "bouton-principal" : "bouton-contour"}`}
          onClick={() => {
            setErreur("");
            setMode("connexion");
          }}
        >
          {ui.ongletConnexion}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "inscription"}
          className={`bouton ${mode === "inscription" ? "bouton-principal" : "bouton-contour"}`}
          onClick={() => {
            setErreur("");
            setMode("inscription");
          }}
        >
          {ui.ongletInscription}
        </button>
      </div>

      {mode === "connexion" ? (
        <form onSubmit={seConnecter}>
          <p className="aide" style={{ marginBottom: 18 }}>
            {ui.aideConnexion}
          </p>
          <label className="champ">
            {t.email}
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              maxLength={254}
              placeholder={ui.emailPh}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="champ">
            {t.motDePasse}
            <ChampMotDePasse
              name="motDePasse"
              autoComplete="current-password"
              required
              maxLength={200}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {besoinTotp && (
            <label className="champ">
              Code TOTP (2FA)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={12}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
              />
            </label>
          )}
          {!besoinTotp && (
            <button type="button" className="bouton-texte" onClick={() => setBesoinTotp(true)}>
              Code TOTP (si 2FA active)
            </button>
          )}
          {erreur && (
            <p className="message message-erreur" role="alert">
              {erreur}
            </p>
          )}
          <div className="gestion-actions-carte" style={{ marginTop: 14 }}>
            <button type="submit" className="bouton bouton-principal bouton-grand" disabled={envoi}>
              {envoi ? "..." : t.bouton}
            </button>
            <button type="button" className="bouton-texte" onClick={() => setOubli(true)}>
              {t.oubli}
            </button>
          </div>
          {oubli && (
            <p className="aide" role="status" style={{ marginTop: 10 }}>
              {t.oubliTexte}
            </p>
          )}
        </form>
      ) : (
        <form onSubmit={sinscrire}>
          <p className="aide" style={{ marginBottom: 18 }}>
            {ui.aideInscription}
          </p>
          <div className="gestion-grille-form">
            <label className="champ champ-large">
              {ui.nom}
              <input
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                placeholder={ui.nomPh}
                value={insc.full_name}
                onChange={(e) => setInsc((f) => ({ ...f, full_name: e.target.value }))}
              />
            </label>
            <label className="champ">
              {ui.email}
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder={ui.emailPh}
                value={insc.email}
                onChange={(e) => setInsc((f) => ({ ...f, email: e.target.value }))}
              />
            </label>
            <label className="champ">
              {ui.tel}
              <input
                type="tel"
                maxLength={32}
                autoComplete="tel"
                placeholder={ui.telPh}
                value={insc.phone}
                onChange={(e) => setInsc((f) => ({ ...f, phone: e.target.value }))}
              />
            </label>
            <label className="champ">
              {ui.mdp}
              <ChampMotDePasse
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                placeholder={ui.mdpPh}
                value={insc.password}
                onChange={(e) => setInsc((f) => ({ ...f, password: e.target.value }))}
              />
            </label>
            <label className="champ">
              {ui.confirmer}
              <ChampMotDePasse
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                placeholder={ui.confirmerPh}
                value={insc.confirm}
                onChange={(e) => setInsc((f) => ({ ...f, confirm: e.target.value }))}
              />
            </label>
          </div>
          {erreur && (
            <p className="message message-erreur" role="alert">
              {erreur}
            </p>
          )}
          <div className="gestion-actions-carte" style={{ marginTop: 18 }}>
            <button type="submit" className="bouton bouton-principal bouton-grand" disabled={envoi}>
              {envoi ? ui.envoiInscrire : ui.boutonInscrire}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
