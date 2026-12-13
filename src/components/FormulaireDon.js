"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MONTANT_MAX,
  MONTANT_MIN,
  TAILLE_MAX_RECU,
  TYPES_RECU_AUTORISES,
  montantsProposes,
  moyensDepot,
  verifierDon,
} from "@/lib/regles-don";
import { obtenirListePays } from "@/donnees/pays";
import { formatEuroArrondi, formatEuroExact, formatFcfa } from "@/lib/monnaie";
import { covidebaComptes } from "@/donnees/covideba";
import ChampMotDePasse from "@/components/ChampMotDePasse";

const champsParEtape = {
  1: ["montant", "projet"],
  2: ["nom", "email", "telephone", "prenom", "pays", "motDePasse"],
  3: ["moyen", "referenceRecu", "conditions", "langue"],
};

const champDeErreur = {
  montant: "don-autre",
  nom: "don-nom",
  email: "don-email",
  telephone: "don-telephone",
  pays: "don-pays",
  motDePasse: "don-mdp",
  referenceRecu: "don-reference",
  conditions: "don-conditions",
};

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TEXTES_UI = {
  fr: {
    etapes: ["Montant", "Coordonnées", "Preuve de dépôt"],
    anonymeLabel: "Faire un don anonyme",
    anonymeAide: "Votre nom, adresse e-mail, téléphone et pays ne vous seront pas demandés.",
    anonymeActif: "Don anonyme activé : vous pouvez passer directement à l'étape suivante pour joindre votre preuve de dépôt.",
    paysFrequents: "Pays fréquents",
    paysTous: "Tous les pays",
    compteTitre: "Suivre l'utilisation de vos dons",
    compteLabel: "Créer automatiquement un compte avec mon adresse e-mail pour suivre l'usage de mes dons",
    compteAide: "Facultatif : si vous ne cochez pas cette case, aucun compte ne sera créé.",
    mdpLabel: "Choisissez un mot de passe pour votre compte",
    mdpPlaceholder: "Au moins 12 caractères (lettres et chiffres)",
    mdpErreur: "Le mot de passe doit contenir au moins 12 caractères.",
    fichierSelectionne: "Fichier sélectionné :",
  },
  en: {
    etapes: ["Amount", "Details", "Proof of deposit"],
    anonymeLabel: "Make an anonymous donation",
    anonymeAide: "Your name, email, phone number and country will not be requested.",
    anonymeActif: "Anonymous donation enabled: you can proceed directly to the next step to upload your proof of payment.",
    paysFrequents: "Popular countries",
    paysTous: "All countries",
    compteTitre: "Track how your donations are used",
    compteLabel: "Automatically create an account with my email to track how my donations are used",
    compteAide: "Optional: if unchecked, no account will be created.",
    mdpLabel: "Choose a password for your account",
    mdpPlaceholder: "At least 12 characters (letters and numbers)",
    mdpErreur: "Password must be at least 12 characters long.",
    fichierSelectionne: "Selected file:",
  },
};

export function FormulaireDonDepuisAdresse(props) {
  const recherche = useSearchParams();
  const projet = recherche.get("projet");
  const montant = recherche.get("montant") ?? "";
  return (
    <FormulaireDon
      {...props}
      projetInitial={Object.hasOwn(props.titresProjets, projet ?? "") ? projet : ""}
      montantInitial={/^\d{1,9}$/.test(montant) ? Number(montant) : null}
    />
  );
}

export default function FormulaireDon({
  t,
  exemple,
  titresProjets,
  langue,
  liens,
  comptes = covidebaComptes,
  projetInitial = "",
  montantInitial = null,
}) {
  const router = useRouter();
  const ui = TEXTES_UI[langue] || TEXTES_UI.fr;
  const listePays = useMemo(() => obtenirListePays(langue), [langue]);
  const proposeInitial = montantsProposes.ponctuel.includes(montantInitial);

  const [etape, setEtape] = useState(1);
  const [don, setDon] = useState({
    frequence: "ponctuel",
    montant: montantInitial && proposeInitial ? montantInitial : 25000,
    autre: montantInitial && !proposeInitial ? String(montantInitial) : "",
    projet: projetInitial,
    anonyme: false,
    prenom: "",
    nom: "",
    email: "",
    telephone: "",
    pays: "CM",
    creerCompte: false,
    motDePasse: "",
    conditions: false,
    moyen: "mobile_money",
    referenceRecu: "",
  });
  const [fichierRecu, setFichierRecu] = useState(null);
  const [erreurFichier, setErreurFichier] = useState("");
  const [erreurs, setErreurs] = useState([]);
  const [envoi, setEnvoi] = useState(false);
  const [erreurServeur, setErreurServeur] = useState("");
  const titreEtape = useRef(null);
  const etapeAffichee = useRef(1);

  useEffect(() => {
    if (etapeAffichee.current !== etape) titreEtape.current?.focus();
    etapeAffichee.current = etape;
  }, [etape]);

  useEffect(() => {
    const id = erreurs.map((e) => champDeErreur[e]).find(Boolean);
    if (id) document.getElementById(id)?.focus();
  }, [erreurs]);

  const maj = (champ, valeur) => setDon((d) => ({ ...d, [champ]: valeur }));
  const montant = don.autre !== "" ? Number(don.autre) : don.montant;
  const donComplet = { ...don, montant, langue };
  const emailValide = RE_EMAIL.test(don.email.trim());
  const format = (n) => formatFcfa(langue, n);
  const euro = (n) => <small className="montant-euro">({formatEuroArrondi(langue, n)})</small>;

  function erreursEtape(n) {
    return verifierDon(donComplet).filter((e) => champsParEtape[n].includes(e));
  }

  function suivant() {
    const e = erreursEtape(etape);
    setErreurs(e);
    if (e.length === 0) setEtape(etape + 1);
  }

  function changerFichier(file) {
    setErreurFichier("");
    if (!file) {
      setFichierRecu(null);
      return;
    }
    if (!TYPES_RECU_AUTORISES.includes(file.type)) {
      setFichierRecu(null);
      setErreurFichier(t.erreurs.recuType);
      return;
    }
    if (file.size > TAILLE_MAX_RECU) {
      setFichierRecu(null);
      setErreurFichier(t.erreurs.recuTaille);
      return;
    }
    setFichierRecu(file);
  }

  async function confirmer() {
    const e = erreursEtape(3);
    setErreurs(e);
    if (!fichierRecu) {
      setErreurFichier(t.erreurs.recuObligatoire);
      document.getElementById("don-recu")?.focus();
      return;
    }
    if (e.length > 0) return;

    setEnvoi(true);
    setErreurServeur("");
    try {
      const formData = new FormData();
      formData.append("montant_fcfa", String(montant));
      formData.append("moyen", don.moyen);
      formData.append("receipt_reference", don.referenceRecu.trim());
      formData.append("anonyme", String(don.anonyme === true));
      formData.append("nom", don.anonyme ? "" : don.nom.trim());
      formData.append("prenom", don.anonyme ? "" : don.prenom.trim());
      formData.append("email", don.anonyme ? "" : don.email.trim());
      formData.append("telephone", don.anonyme ? "" : don.telephone.trim());
      formData.append("pays", don.anonyme ? "" : don.pays);
      formData.append("creer_compte", String(!don.anonyme && emailValide && don.creerCompte === true));
      formData.append("mot_de_passe", !don.anonyme && emailValide && don.creerCompte === true ? don.motDePasse : "");
      formData.append("conditions", String(don.conditions === true));
      formData.append("langue", langue);
      formData.append("projet", don.projet || "");
      formData.append("receipt_file", fichierRecu);

      const reponse = await fetch("/api/don", {
        method: "POST",
        body: formData,
      });
      const resultat = await reponse.json();
      if (reponse.ok && resultat.ok) {
        const ref = encodeURIComponent(resultat.receipt_reference || don.referenceRecu.trim());
        const compteParam = resultat.account_created ? "&compte=1" : "";
        router.push(`/${langue}/don/merci?ref=${ref}${compteParam}`);
        return;
      }
      setErreurServeur(resultat.erreur === "nonActive" ? t.erreurs.nonConfigure : resultat.detail || t.erreurs.serveur);
    } catch {
      setErreurServeur(t.erreurs.serveur);
    }
    setEnvoi(false);
  }

  function envoyer(e) {
    e.preventDefault();
    if (etape < 3) suivant();
    else confirmer();
  }

  const texteErreur = (champ) => {
    if (champ === "motDePasse") return ui.mdpErreur;
    return (t.erreurs[champ] ?? t.erreurs.autre).replace("{min}", format(MONTANT_MIN));
  };
  const enErreur = (champ) => erreurs.includes(champ);
  const aria = (champ) => (enErreur(champ) ? { "aria-invalid": true, "aria-describedby": `erreur-${champ}` } : {});
  const messageErreur = (champ) =>
    enErreur(champ) && (
      <p className="erreur-champ" id={`erreur-${champ}`} role="alert">
        {texteErreur(champ)}
      </p>
    );
  const autres = erreurs.filter((e) => !champDeErreur[e]);

  const contexte = don.autre === "" ? t.contextes.ponctuel[don.montant] : t.contexteAutre;
  const titre = (texte) => (
    <legend ref={titreEtape} tabIndex={-1}>
      {texte}
    </legend>
  );

  const phraseConditions = t.conditions.split(/(\{conditions\}|\{confidentialite\})/).map((morceau, k) => {
    if (morceau === "{conditions}")
      return (
        <a key={k} href={liens.conditions} target="_blank" rel="noopener">
          {t.lienConditions}
        </a>
      );
    if (morceau === "{confidentialite}")
      return (
        <a key={k} href={liens.confidentialite} target="_blank" rel="noopener">
          {t.lienConfidentialite}
        </a>
      );
    return morceau;
  });

  return (
    <form className="formulaire-don don-carte-form" onSubmit={envoyer} noValidate>
      <ol className="don-stepper" aria-label={t.etape.replace("{n}", etape)}>
        {ui.etapes.map((label, idx) => {
          const num = idx + 1;
          const actif = etape === num;
          const termine = etape > num;
          return (
            <li key={label} className={`don-step ${actif ? "actif" : ""} ${termine ? "termine" : ""}`}>
              <span className="don-step-num">{termine ? "✓" : num}</span>
              <span className="don-step-label">{label}</span>
            </li>
          );
        })}
      </ol>

      {etape === 1 && (
        <fieldset>
          {titre(t.montantTitre)}
          <div className="choix-montant">
            {montantsProposes.ponctuel.map((m) => (
              <button
                key={m}
                type="button"
                className={don.autre === "" && don.montant === m ? "actif" : ""}
                aria-pressed={don.autre === "" && don.montant === m}
                onClick={() => setDon((d) => ({ ...d, montant: m, autre: "" }))}
              >
                <span>{format(m)}</span>
                {euro(m)}
              </button>
            ))}
          </div>
          <p className="contexte-montant" aria-live="polite">
            {don.autre === "" && (
              <>
                <strong>{format(don.montant)}</strong> {euro(don.montant)}{" "}
              </>
            )}
            {contexte} <span className="note-exemple">({exemple})</span>
          </p>

          <label className="champ">
            {t.autreMontant}
            <input
              id="don-autre"
              type="number"
              inputMode="numeric"
              min={MONTANT_MIN}
              max={MONTANT_MAX}
              step="1"
              placeholder="Ex : 15000"
              value={don.autre}
              onChange={(e) => maj("autre", e.target.value)}
              {...aria("montant")}
            />
          </label>
          {messageErreur("montant")}

          <label className="champ">
            {t.projetTitre}
            <select value={don.projet} onChange={(e) => maj("projet", e.target.value)}>
              <option value="">{t.projetGeneral}</option>
              {Object.entries(titresProjets).map(([id, titreProjet]) => (
                <option key={id} value={id}>
                  {titreProjet}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
      )}

      {etape === 2 && (
        <fieldset>
          {titre(t.infosTitre)}

          <div className={`don-anonyme-boite ${don.anonyme ? "actif" : ""}`}>
            <label className="case">
              <input
                type="checkbox"
                checked={don.anonyme}
                onChange={(e) => {
                  const coche = e.target.checked;
                  setErreurs([]);
                  setDon((d) => ({
                    ...d,
                    anonyme: coche,
                    creerCompte: coche ? false : d.creerCompte,
                  }));
                }}
              />
              <span>
                <strong>{ui.anonymeLabel}</strong>
                <small className="aide" style={{ display: "block", marginTop: 2 }}>
                  {ui.anonymeAide}
                </small>
              </span>
            </label>
          </div>

          {don.anonyme ? (
            <p className="don-anonyme-info">{ui.anonymeActif}</p>
          ) : (
            <>
              <div className="champs-deux">
                <label className="champ">
                  {t.prenom}
                  <input
                    autoComplete="given-name"
                    maxLength={100}
                    placeholder="Ex : Marie"
                    value={don.prenom}
                    onChange={(e) => maj("prenom", e.target.value)}
                  />
                </label>
                <div>
                  <label className="champ">
                    <span>
                      {t.nom} <span className="obligatoire">({t.obligatoire})</span>
                    </span>
                    <input
                      id="don-nom"
                      autoComplete="family-name"
                      maxLength={100}
                      required
                      placeholder="Ex : Kamga"
                      value={don.nom}
                      onChange={(e) => maj("nom", e.target.value)}
                      {...aria("nom")}
                    />
                  </label>
                  {messageErreur("nom")}
                </div>
              </div>

              <div className="champs-deux">
                <div>
                  <label className="champ">
                    {t.email}
                    <input
                      id="don-email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      placeholder="nom@exemple.com"
                      value={don.email}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDon((d) => ({
                          ...d,
                          email: val,
                          creerCompte: RE_EMAIL.test(val.trim()) ? d.creerCompte : false,
                        }));
                      }}
                      {...aria("email")}
                    />
                  </label>
                  {messageErreur("email")}
                </div>
                <div>
                  <label className="champ">
                    {t.telephone}
                    <input
                      id="don-telephone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={32}
                      placeholder="+237 6XX XXX XXX"
                      value={don.telephone}
                      onChange={(e) => maj("telephone", e.target.value)}
                      {...aria("telephone")}
                    />
                  </label>
                  {messageErreur("telephone")}
                </div>
              </div>
              <p className="aide">{t.contactAide}</p>

              <label className="champ">
                <span>
                  {t.pays} <span className="obligatoire">({t.obligatoire})</span>
                </span>
                <select
                  id="don-pays"
                  value={don.pays}
                  onChange={(e) => maj("pays", e.target.value)}
                  {...aria("pays")}
                >
                  <option value="">{t.paysChoisir}</option>
                  <optgroup label={ui.paysFrequents}>
                    {listePays.prioritaires.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.nom}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={ui.paysTous}>
                    {listePays.autres.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.nom}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              {messageErreur("pays")}

              {emailValide && (
                <div className={`don-compte-boite ${don.creerCompte ? "actif" : ""}`}>
                  <p className="don-compte-titre">{ui.compteTitre}</p>
                  <label className="case">
                    <input
                      type="checkbox"
                      checked={don.creerCompte}
                      onChange={(e) => maj("creerCompte", e.target.checked)}
                    />
                    <span>
                      {ui.compteLabel}
                      <small className="aide" style={{ display: "block", marginTop: 2 }}>
                        {ui.compteAide}
                      </small>
                    </span>
                  </label>
                  {don.creerCompte && (
                    <div style={{ marginTop: 12 }}>
                      <label className="champ" style={{ marginBottom: 4 }}>
                        <span>
                          {ui.mdpLabel} <span className="obligatoire">({t.obligatoire})</span>
                        </span>
                        <ChampMotDePasse
                          id="don-mdp"
                          minLength={12}
                          maxLength={128}
                          autoComplete="new-password"
                          placeholder={ui.mdpPlaceholder}
                          value={don.motDePasse}
                          onChange={(e) => maj("motDePasse", e.target.value)}
                          {...aria("motDePasse")}
                        />
                      </label>
                      {messageErreur("motDePasse")}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </fieldset>
      )}

      {etape === 3 && (
        <fieldset>
          {titre(t.paiementTitre)}
          <div className="recapitulatif">
            <strong>{t.recapitulatif}</strong>
            <p>
              {format(montant)} · {don.projet ? titresProjets[don.projet] : t.projetGeneral}
              {don.anonyme ? ` · ${ui.anonymeLabel}` : ""}
            </p>
            <p className="aide">{t.preleve.replace("{euros}", formatEuroExact(langue, montant))}</p>
          </div>

          <div className="comptes-covideba">
            <h3>{t.comptesTitre}</h3>
            <p className="aide">{t.comptesIntro}</p>
            <dl>
              {comptes.mtnMomo && (
                <div>
                  <dt>{t.compteMtn}</dt>
                  <dd>
                    <code>{comptes.mtnMomo}</code>
                    {comptes.mtnMomoNom ? ` — ${comptes.mtnMomoNom}` : ""}
                  </dd>
                </div>
              )}
              {comptes.orangeMoney && (
                <div>
                  <dt>{t.compteOrange}</dt>
                  <dd>
                    <code>{comptes.orangeMoney}</code>
                    {comptes.orangeMoneyNom ? ` — ${comptes.orangeMoneyNom}` : ""}
                  </dd>
                </div>
              )}
              {comptes.titulaire && (
                <div>
                  <dt>{t.compteTitulaire}</dt>
                  <dd>{comptes.titulaire}</dd>
                </div>
              )}
              {comptes.banque && (
                <div>
                  <dt>{t.compteBanque}</dt>
                  <dd>{comptes.banque}</dd>
                </div>
              )}
              {comptes.compteBancaire && (
                <div>
                  <dt>{t.compteNumero}</dt>
                  <dd>
                    <code>{comptes.compteBancaire}</code>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="choix-moyen">
            {moyensDepot.map((m) => (
              <label key={m} className={`option-moyen ${don.moyen === m ? "actif" : ""}`}>
                <input
                  type="radio"
                  name="moyen"
                  value={m}
                  checked={don.moyen === m}
                  onChange={() => maj("moyen", m)}
                />
                {t[m]}
              </label>
            ))}
          </div>

          <label className="champ">
            <span>
              {t.referenceRecu} <span className="obligatoire">({t.obligatoire})</span>
            </span>
            <input
              id="don-reference"
              maxLength={120}
              required
              placeholder={t.referencePlaceholder}
              value={don.referenceRecu}
              onChange={(e) => maj("referenceRecu", e.target.value)}
              {...aria("referenceRecu")}
            />
          </label>
          {messageErreur("referenceRecu")}

          <label className="champ champ-fichier">
            <span>
              {t.fichierRecu} <span className="obligatoire">({t.obligatoire})</span>
            </span>
            <input
              id="don-recu"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => changerFichier(e.target.files?.[0] ?? null)}
            />
            {fichierRecu && (
              <span className="don-fichier-ok">
                {ui.fichierSelectionne} <strong>{fichierRecu.name}</strong>
              </span>
            )}
            <small className="aide">{t.fichierRecuAide}</small>
          </label>
          {erreurFichier && (
            <p className="erreur-champ" role="alert">
              {erreurFichier}
            </p>
          )}

          <label className="case">
            <input
              id="don-conditions"
              type="checkbox"
              checked={don.conditions}
              onChange={(e) => maj("conditions", e.target.checked)}
              {...aria("conditions")}
            />
            <span>
              {phraseConditions} <span className="obligatoire">({t.obligatoire})</span>
            </span>
          </label>
          {messageErreur("conditions")}
          <p className="aide aide-securite">{t.securite}</p>
          {erreurServeur && (
            <p className="message message-erreur" role="alert">
              {erreurServeur}
            </p>
          )}
        </fieldset>
      )}

      {autres.length > 0 && (
        <p className="message message-erreur" role="alert">
          {t.erreurs.autre}
        </p>
      )}

      <div className="actions-don">
        {etape > 1 && (
          <button
            type="button"
            className="bouton bouton-contour"
            onClick={() => {
              setErreurs([]);
              setEtape(etape - 1);
            }}
          >
            {t.precedent}
          </button>
        )}
        <button type="submit" className="bouton bouton-principal bouton-grand" disabled={envoi}>
          {etape < 3 ? t.suivant : envoi ? t.envoi : t.confirmer}
        </button>
      </div>
    </form>
  );
}
