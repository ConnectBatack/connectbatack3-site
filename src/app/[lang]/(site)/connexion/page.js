import Link from "next/link";
import { chargerDictionnaire } from "@/i18n/dictionnaires";
import FormulaireConnexion from "@/components/FormulaireConnexion";

export const metadata = { robots: { index: false, follow: false } };

// Page unique de connexion (donateurs & équipe COVIDEBA) avec onglet de création de compte donateur.
export default async function PageConnexion({ params, searchParams }) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  const dict = await chargerDictionnaire(lang);
  const c = dict.connexion;
  const estEn = lang === "en";
  const modeInitial = query?.mode === "inscription" ? "inscription" : "connexion";

  return (
    <>
      <section className="don-entete-bandeau">
        <div className="don-entete-inner">
          <span className="surtitre">COVIDEBA · Batack</span>
          <h1>{estEn ? "Sign in" : "Connexion"}</h1>
          <p>
            {estEn
              ? "Sign in to your account (donor or committee) or create a donor account to follow how donations are used."
              : "Connectez-vous à votre espace (donateur ou comité COVIDEBA) ou créez un compte donateur pour suivre l'utilisation des dons."}
          </p>
        </div>
      </section>

      <section className="section section-don don-page-corps">
        <FormulaireConnexion t={c} lang={lang} modeInitial={modeInitial} />
        <p className="aide-donateur">
          {c.donateur}{" "}
          <Link className="lien-fleche" href={`/${lang}/don`}>
            {dict.nav.don}
          </Link>
        </p>
      </section>
    </>
  );
}
