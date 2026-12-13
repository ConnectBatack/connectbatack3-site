"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const LANGUES_SUPPORTEES = ["fr", "en", "es", "nl"];

const CATEGORIES_SUGGEREES = {
  fr: ["Santé", "Énergie", "Éducation", "Eau", "Économie", "Infrastructure"],
  en: ["Health", "Energy", "Education", "Water", "Economy", "Infrastructure"],
  es: ["Salud", "Energía", "Educación", "Agua", "Economía", "Infraestructura"],
  nl: ["Gezondheid", "Energie", "Onderwijs", "Water", "Economie", "Infrastructuur"],
};

const PHOTOS_STATIQUES = [
  "dispensaire-facade",
  "panneau-solaire",
  "salle-de-classe",
  "batack-paysage",
  "marche",
  "accueil-chants",
  "installation-electrique",
  "ecole-publique",
];

const PARITE_FCFA = 655.957;

function srcPhotoProjet(photoSlug, photoId) {
  if (photoSlug && PHOTOS_STATIQUES.includes(photoSlug)) {
    return `/images/${photoSlug}.jpg`;
  }
  if (photoId) {
    return `/api/media/${encodeURIComponent(photoId)}`;
  }
  return "/images/batack-paysage.jpg";
}

function lireTexte(dictionnaire, langue) {
  if (!dictionnaire || typeof dictionnaire !== "object") return "";
  return dictionnaire[langue] || dictionnaire.fr || dictionnaire.en || Object.values(dictionnaire)[0] || "";
}

function etatInitialProjet(p, langue) {
  if (!p) {
    return {
      target_fcfa: "1000000",
      target_amount_eur: "1524.49",
      display_order: 10,
      status: "active",
      is_featured_need: false,
      photo_slug: "batack-paysage",
      photo_id: "",
      category: "",
      title: "",
      tagline: "",
      description: "",
    };
  }
  const eur = Number(p.target_amount_eur || 0);
  return {
    target_fcfa: String(Math.round(eur * PARITE_FCFA)),
    target_amount_eur: String(p.target_amount_eur || "0.00"),
    display_order: Number(p.display_order || 0),
    status: p.status || "active",
    is_featured_need: Boolean(p.is_featured_need),
    photo_slug: p.photo_slug || "",
    photo_id: p.photo_id || "",
    category: lireTexte(p.category, langue),
    title: lireTexte(p.title, langue),
    tagline: lireTexte(p.tagline, langue),
    description: lireTexte(p.description, langue),
  };
}

export default function GestionProjets({
  t,
  lang,
  projetsInitiaux,
  mediasInitiaux,
  nouveauInitial = false,
  peutModifier,
  estAdmin,
}) {
  const router = useRouter();
  const langueSource = LANGUES_SUPPORTEES.includes(lang) ? lang : "fr";

  const [projets, setProjets] = useState(projetsInitiaux || []);
  const [medias, setMedias] = useState(mediasInitiaux || []);
  const premierSlug = nouveauInitial && peutModifier ? "__nouveau__" : projetsInitiaux?.[0]?.slug || "__nouveau__";
  const [selectionSlug, setSelectionSlug] = useState(premierSlug);
  const [form, setForm] = useState(() =>
    etatInitialProjet(premierSlug === "__nouveau__" ? null : projetsInitiaux?.[0] || null, langueSource),
  );
  const [etat, setEtat] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  // Nouvelles du terrain (journal d'avancement avec photos)
  const [nouvelles, setNouvelles] = useState([]);
  const [nouvelleForm, setNouvelleForm] = useState({ title: "", body: "" });
  const [nouvellePhoto, setNouvellePhoto] = useState(null);
  const [envoiNouvelle, setEnvoiNouvelle] = useState(false);
  const [etatNouvelle, setEtatNouvelle] = useState(null);

  const enCreation = selectionSlug === "__nouveau__";
  const projetCourant = projets.find((p) => p.slug === selectionSlug) || null;
  const collecteFcfa = Math.round(Number(projetCourant?.collected_amount_eur || 0) * PARITE_FCFA);

  useEffect(() => {
    if (!selectionSlug || selectionSlug === "__nouveau__") {
      return;
    }
    let actif = true;
    fetch(`/api/admin/projects/${encodeURIComponent(selectionSlug)}/updates`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (actif && Array.isArray(data)) setNouvelles(data);
      })
      .catch(() => {
        if (actif) setNouvelles([]);
      });
    return () => {
      actif = false;
    };
  }, [selectionSlug]);

  async function publierNouvelle(ev) {
    ev.preventDefault();
    if (enCreation) return;
    setEtatNouvelle(null);
    setEnvoiNouvelle(true);
    try {
      let photo_id = null;
      if (nouvellePhoto) {
        const fd = new FormData();
        fd.append("file", nouvellePhoto);
        fd.append("category", "photo");
        const up = await fetch("/api/admin/media", { method: "POST", body: fd });
        const upData = await up.json().catch(() => ({}));
        if (!up.ok) throw new Error(upData.detail || "Échec de l'envoi de la photo.");
        photo_id = upData.id;
      }
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(selectionSlug)}/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: nouvelleForm.title.trim(),
          body: nouvelleForm.body.trim(),
          photo_id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Publication impossible.");
      setNouvelles((liste) => [data, ...liste]);
      setNouvelleForm({ title: "", body: "" });
      setNouvellePhoto(null);
      setEtatNouvelle({
        type: "ok",
        texte:
          langueSource === "en"
            ? "Progress update published on the project page."
            : "Nouvelle du terrain publiée sur la page du projet.",
      });
      router.refresh();
    } catch (err) {
      setEtatNouvelle({ type: "erreur", texte: err.message });
    } finally {
      setEnvoiNouvelle(false);
    }
  }

  async function supprimerNouvelle(id) {
    if (enCreation) return;
    setEtatNouvelle(null);
    try {
      const res = await fetch(
        `/api/admin/projects/${encodeURIComponent(selectionSlug)}/updates/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Suppression impossible.");
      setNouvelles((liste) => liste.filter((n) => n.id !== id));
      router.refresh();
    } catch (err) {
      setEtatNouvelle({ type: "erreur", texte: err.message });
    }
  }

  function choisirProjet(slug) {
    setSelectionSlug(slug);
    setEtat(null);
    setEtatNouvelle(null);
    if (slug === "__nouveau__") {
      setNouvelles([]);
      setForm(etatInitialProjet(null, langueSource));
      return;
    }
    const trouve = projets.find((p) => p.slug === slug);
    setForm(etatInitialProjet(trouve || null, langueSource));
  }

  function majChamp(champ, valeur) {
    setForm((f) => ({ ...f, [champ]: valeur }));
  }

  function majMontantFcfa(valeur) {
    const fcfa = Math.max(0, Number(valeur || 0));
    const eur = (fcfa / PARITE_FCFA).toFixed(2);
    setForm((f) => ({ ...f, target_fcfa: valeur, target_amount_eur: eur }));
  }

  function majMontantEur(valeur) {
    const eur = Math.max(0, Number(valeur || 0));
    const fcfa = String(Math.round(eur * PARITE_FCFA));
    setForm((f) => ({ ...f, target_amount_eur: valeur, target_fcfa: fcfa }));
  }

  async function televerserPhoto(file) {
    if (!file) return;
    setEtat(null);
    const body = new FormData();
    body.append("file", file);
    if (!enCreation && selectionSlug) body.append("slug", `${selectionSlug}-${Date.now()}`);
    try {
      const res = await fetch("/api/admin/media", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Échec du téléversement.");
      setMedias((liste) => [data, ...liste]);
      setForm((f) => ({ ...f, photo_id: data.id, photo_slug: data.slug || "" }));
      setEtat({ type: "ok", texte: t.photoUploadOk });
    } catch (err) {
      setEtat({ type: "erreur", texte: err.message });
    }
  }

  async function enregistrer(e) {
    e.preventDefault();
    setEtat(null);
    setEnvoi(true);

    // Saisie dans une seule langue : le backend traduit automatiquement en FR, EN, ES et NL via Google Translate.
    const payload = {
      source_language: langueSource,
      auto_translate: true,
      overwrite_translations: true,
      category: { [langueSource]: form.category.trim() },
      title: { [langueSource]: form.title.trim() },
      tagline: { [langueSource]: form.tagline.trim() },
      description: { [langueSource]: form.description.trim() },
      target_amount_eur: form.target_amount_eur || "0.00",
      display_order: Number(form.display_order || 0),
      status: form.status,
      is_featured_need: Boolean(form.is_featured_need),
      photo_slug: form.photo_slug || null,
      photo_id: form.photo_id || null,
    };

    try {
      const url = enCreation
        ? "/api/admin/projects"
        : `/api/admin/projects/${encodeURIComponent(selectionSlug)}`;
      const method = enCreation ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Erreur lors de l'enregistrement.");

      if (enCreation) {
        setProjets((liste) => [...liste, data]);
        setSelectionSlug(data.slug);
        setForm(etatInitialProjet(data, langueSource));
        setEtat({ type: "ok", texte: t.creeOk });
      } else {
        setProjets((liste) => liste.map((p) => (p.slug === data.slug ? data : p)));
        setForm(etatInitialProjet(data, langueSource));
        setEtat({ type: "ok", texte: t.enregistreOk });
      }
      router.refresh();
    } catch (err) {
      setEtat({ type: "erreur", texte: err.message });
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer() {
    if (enCreation || !window.confirm(t.confirmerSuppression)) return;
    setEtat(null);
    setEnvoi(true);
    try {
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(selectionSlug)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Suppression impossible.");
      const restants = projets.filter((p) => p.slug !== selectionSlug);
      setProjets(restants);
      const suivant = restants[0] || null;
      setSelectionSlug(suivant ? suivant.slug : "__nouveau__");
      setForm(etatInitialProjet(suivant, langueSource));
      setEtat({ type: "ok", texte: t.supprimeOk });
      router.refresh();
    } catch (err) {
      setEtat({ type: "erreur", texte: err.message });
    } finally {
      setEnvoi(false);
    }
  }

  const photosGalerie = [
    ...PHOTOS_STATIQUES.map((s) => ({
      cle: s,
      slug: s,
      id: medias.find((m) => m.slug === s)?.id || "",
      src: `/images/${s}.jpg`,
      label: s.replace(/-/g, " "),
    })),
    ...medias
      .filter((m) => !PHOTOS_STATIQUES.includes(m.slug))
      .map((m) => ({
        cle: m.id,
        slug: m.slug || "",
        id: m.id,
        src: `/api/media/${encodeURIComponent(m.id)}`,
        label: m.slug || m.original_filename || "Photo",
      })),
  ];

  const categoriesPills = CATEGORIES_SUGGEREES[langueSource] || CATEGORIES_SUGGEREES.fr;

  return (
    <div className="gestion-sections">
      {!peutModifier && <p className="avertissement">{t.lectureSeule}</p>}

      <div className="admin-projets-grille" role="tablist" aria-label={t.titre}>
        {projets.map((p) => {
          const objFcfa = Math.round(Number(p.target_amount_eur || 0) * PARITE_FCFA);
          const src = srcPhotoProjet(p.photo_slug, p.photo_id);
          return (
            <button
              key={p.slug}
              type="button"
              className={`admin-projet-vignette ${selectionSlug === p.slug ? "actif" : ""}`}
              onClick={() => choisirProjet(p.slug)}
            >
              <Image src={src} alt="" width={56} height={56} unoptimized={src.startsWith("/api/")} />
              <span>
                <strong>{lireTexte(p.title, langueSource) || p.slug}</strong>
                <small>{objFcfa.toLocaleString("fr-FR")} FCFA</small>
              </span>
            </button>
          );
        })}
        {peutModifier && (
          <button
            type="button"
            className={`admin-projet-vignette admin-projet-nouveau ${enCreation ? "actif" : ""}`}
            onClick={() => choisirProjet("__nouveau__")}
          >
            {t.nouveau}
          </button>
        )}
      </div>

      <form className="gestion-carte" onSubmit={enregistrer}>
        {projetCourant && (
          <p className="aide">
            {t.collecteInfo
              .replace("{fcfa}", collecteFcfa.toLocaleString("fr-FR"))
              .replace("{count}", String(projetCourant.contributors_count))}
          </p>
        )}

        <div className="admin-etape-entete">
          <span className="admin-etape-badge">1</span>
          <h2>{t.etape1}</h2>
        </div>

        <div className="admin-info-traduction">
          {langueSource === "en"
            ? "Write in a single language: Google Translate automatically translates your project into French, English, Spanish and Dutch when you save."
            : "Écrivez dans une seule langue : Google Translate traduit automatiquement votre projet en français, anglais, espagnol et néerlandais à l'enregistrement."}
        </div>

        <div className="gestion-grille-form">
          <label className="champ champ-large">
            {t.titreProjet}
            <input
              required
              disabled={!peutModifier}
              maxLength={200}
              placeholder="Ex : Forage d'eau potable à Batack"
              value={form.title}
              onChange={(e) => majChamp("title", e.target.value)}
            />
          </label>

          <div className="champ champ-large">
            <label className="champ">
              {t.categorie}
              <input
                disabled={!peutModifier}
                maxLength={120}
                placeholder="Ex : Santé, Eau, Éducation..."
                value={form.category}
                onChange={(e) => majChamp("category", e.target.value)}
              />
            </label>
            {peutModifier && (
              <div className="admin-pilules">
                {categoriesPills.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`admin-pilule ${form.category === cat ? "actif" : ""}`}
                    onClick={() => majChamp("category", cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="champ champ-large">
            {t.accroche}
            <input
              disabled={!peutModifier}
              maxLength={300}
              placeholder="Ex : Apporter de l'eau potable près de chaque famille"
              value={form.tagline}
              onChange={(e) => majChamp("tagline", e.target.value)}
            />
          </label>

          <label className="champ champ-large">
            {t.description}
            <textarea
              rows={4}
              disabled={!peutModifier}
              maxLength={4000}
              placeholder="Décrivez simplement la situation actuelle et à quoi serviront les dons."
              value={form.description}
              onChange={(e) => majChamp("description", e.target.value)}
            />
          </label>
        </div>

        <div className="admin-etape-entete">
          <span className="admin-etape-badge">2</span>
          <h2>{t.etape2}</h2>
        </div>

        <div className="gestion-grille-form">
          <label className="champ">
            {t.objectifFcfa}
            <input
              type="number"
              step="100"
              min="0"
              required
              disabled={!peutModifier}
              value={form.target_fcfa}
              onChange={(e) => majMontantFcfa(e.target.value)}
            />
          </label>

          <label className="champ">
            {t.objectifEur}
            <input
              type="number"
              step="0.01"
              min="0"
              required
              disabled={!peutModifier}
              value={form.target_amount_eur}
              onChange={(e) => majMontantEur(e.target.value)}
            />
          </label>
        </div>

        <div className="champ">
          <span>{t.photoSlug}</span>
          <div className="admin-photos-grille">
            {photosGalerie.map((ph) => {
              const estActive =
                (ph.id && form.photo_id === ph.id) || (ph.slug && form.photo_slug === ph.slug);
              return (
                <button
                  key={ph.cle}
                  type="button"
                  disabled={!peutModifier}
                  className={`admin-photo-choix ${estActive ? "actif" : ""}`}
                  onClick={() =>
                    setForm((f) => ({ ...f, photo_slug: ph.slug, photo_id: ph.id || "" }))
                  }
                >
                  <Image
                    src={ph.src}
                    alt={ph.label}
                    width={140}
                    height={105}
                    unoptimized={ph.src.startsWith("/api/")}
                  />
                  <span>{ph.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {peutModifier && (
          <label className="champ">
            {t.uploadPhoto}
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => televerserPhoto(e.target.files?.[0] ?? null)}
            />
          </label>
        )}

        <div className="admin-etape-entete">
          <span className="admin-etape-badge">3</span>
          <h2>{t.etape3}</h2>
        </div>

        <div className="gestion-grille-form">
          <label className="champ">
            {t.statut}
            <select
              disabled={!peutModifier}
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="active">{t.statutActive}</option>
              <option value="completed">{t.statutCompleted}</option>
              <option value="archived">{t.statutArchived}</option>
            </select>
          </label>
          <label className="champ">
            {t.ordre}
            <input
              type="number"
              min="0"
              max="1000"
              disabled={!peutModifier}
              value={form.display_order}
              onChange={(e) => setForm((f) => ({ ...f, display_order: Number(e.target.value) }))}
            />
          </label>
          <label className="case champ-large">
            <input
              type="checkbox"
              disabled={!peutModifier}
              checked={Boolean(form.is_featured_need)}
              onChange={(e) => setForm((f) => ({ ...f, is_featured_need: e.target.checked }))}
            />
            {t.besoinAvant}
          </label>
        </div>

        {etat?.texte && (
          <p
            className={etat.type === "erreur" ? "message message-erreur" : "message"}
            role={etat.type === "erreur" ? "alert" : "status"}
          >
            {etat.texte}
          </p>
        )}

        {peutModifier && (
          <div className="gestion-actions-carte">
            <button type="submit" className="bouton bouton-principal bouton-grand" disabled={envoi}>
              {envoi ? "..." : enCreation ? t.creer : t.enregistrer}
            </button>
            {estAdmin && !enCreation && (
              <button
                type="button"
                className="bouton bouton-contour"
                disabled={envoi}
                onClick={supprimer}
              >
                {t.supprimer}
              </button>
            )}
          </div>
        )}
      </form>

      {!enCreation && (
        <section className="gestion-carte">
          <h2>
            {langueSource === "en"
              ? "Field progress updates (photos & news)"
              : "Nouvelles du terrain (photos d'avancement)"}
          </h2>
          <p className="aide" style={{ margin: 0 }}>
            {langueSource === "en"
              ? "Share dated progress updates and photos so donors can see the concrete work done in Batack."
              : "Publiez des nouvelles datées avec photo (ex : livraison du ciment, pose des panneaux) visibles directement sur la fiche du projet."}
          </p>

          {peutModifier && (
            <form className="gestion-grille-form" onSubmit={publierNouvelle}>
              <label className="champ champ-large">
                {langueSource === "en" ? "Update title" : "Titre de la nouvelle"}
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  placeholder="Ex : Livraison des matériaux sur le chantier"
                  value={nouvelleForm.title}
                  onChange={(e) => setNouvelleForm((n) => ({ ...n, title: e.target.value }))}
                />
              </label>
              <label className="champ champ-large">
                {langueSource === "en" ? "Details" : "Détails de l'avancement"}
                <textarea
                  rows={3}
                  maxLength={4000}
                  placeholder="Expliquez brièvement ce qui a été réalisé cette semaine..."
                  value={nouvelleForm.body}
                  onChange={(e) => setNouvelleForm((n) => ({ ...n, body: e.target.value }))}
                />
              </label>
              <label className="champ champ-large">
                {langueSource === "en" ? "Field photo (optional)" : "Photo du terrain (facultatif)"}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => setNouvellePhoto(e.target.files?.[0] ?? null)}
                />
              </label>
              {etatNouvelle?.texte && (
                <p
                  className={`champ-large ${etatNouvelle.type === "erreur" ? "message message-erreur" : "message message-info"}`}
                  role={etatNouvelle.type === "erreur" ? "alert" : "status"}
                >
                  {etatNouvelle.texte}
                </p>
              )}
              <div className="gestion-actions-carte champ-large">
                <button type="submit" className="bouton bouton-principal" disabled={envoiNouvelle}>
                  {envoiNouvelle
                    ? "..."
                    : langueSource === "en"
                      ? "Publish update"
                      : "Publier la nouvelle"}
                </button>
              </div>
            </form>
          )}

          {nouvelles.length === 0 ? (
            <p className="aide">
              {langueSource === "en"
                ? "No field update published for this project yet."
                : "Aucune nouvelle du terrain publiée pour ce projet pour le moment."}
            </p>
          ) : (
            <div className="validation-liste">
              {nouvelles.map((n) => (
                <article key={n.id} className="validation-carte">
                  <div className="validation-entete">
                    <strong>{n.title}</strong>
                    <span className="aide">
                      {new Intl.DateTimeFormat(langueSource === "en" ? "en-GB" : "fr-FR", {
                        dateStyle: "medium",
                      }).format(new Date(n.published_at || n.created_at))}
                    </span>
                  </div>
                  {n.body && <p style={{ margin: 0 }}>{n.body}</p>}
                  {n.photo_id && (
                    <a
                      href={`/api/media/${encodeURIComponent(n.photo_id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lien-fleche"
                    >
                      {langueSource === "en" ? "View photo" : "Voir la photo"}
                    </a>
                  )}
                  {peutModifier && (
                    <div className="validation-actions">
                      <button
                        type="button"
                        className="bouton bouton-contour validation-btn-rejet"
                        onClick={() => supprimerNouvelle(n.id)}
                      >
                        {langueSource === "en" ? "Delete" : "Supprimer"}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
