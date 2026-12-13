import Link from "next/link";
import { chargerDictionnaire } from "@/i18n/dictionnaires";

export default async function PageMerci({ params, searchParams }) {
  const { lang } = await params;
  const { ref, compte } = await searchParams;
  const dict = await chargerDictionnaire(lang);
  const compteCree = compte === "1";

  return (
    <section className="section section-etroite">
      <div className="don-carte-form">
        <h1>{dict.merci.titre}</h1>
        <p>{dict.merci.texte}</p>
        {ref && (
          <p className="aide">
            <strong>{dict.merci.reference}</strong> <code>{ref}</code>
          </p>
        )}
        {compteCree && (
          <div className="don-compte-boite actif" role="status">
            <p className="don-compte-titre">
              {lang === "en" ? "Your donor account has been created" : "Votre compte donateur a été créé"}
            </p>
            <p className="aide" style={{ marginBottom: 0 }}>
              {lang === "en"
                ? "You can now sign in with your email and password to follow how your donations are used."
                : "Vous pouvez vous connecter à tout moment avec votre adresse e-mail et votre mot de passe pour suivre la confirmation et l'utilisation de vos dons."}
            </p>
          </div>
        )}
        <div className="gestion-actions-carte" style={{ marginTop: 18 }}>
          <Link className="bouton bouton-principal" href={`/${lang}`}>
            {dict.nav.accueil}
          </Link>
          {compteCree && (
            <Link className="bouton bouton-contour" href={`/${lang}/connexion`}>
              {lang === "en" ? "Sign in to track my donations" : "Me connecter pour suivre mes dons"}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
