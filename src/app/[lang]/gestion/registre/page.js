import { exigerSession } from "@/lib/session";
import { chargerGestion, langueGestion } from "@/i18n/gestion";
import { ProjetsService, chargerRegistreGestion } from "@/lib2/serveur";
import GestionRegistre from "@/components/gestion/GestionRegistre";

export default async function Registre({ params }) {
  const { lang } = await params;
  const session = await exigerSession(lang);
  const [g, reg, projetsList] = await Promise.all([
    chargerGestion(lang),
    chargerRegistreGestion(100),
    ProjetsService.listProjectsApiV1ProjectsGet(false).catch(() => []),
  ]);
  const r = g.registre;
  const peutValider =
    (session.role === "tresorier" || session.role === "admin") && !session.mustChangePassword;
  const projets = (Array.isArray(projetsList) ? projetsList : []).map((p) => ({
    id: p.id,
    slug: p.slug,
    titre: p.title?.[lang] || p.title?.fr || p.slug,
  }));

  return (
    <>
      <h1>{r.titre}</h1>
      <p className="gestion-intro">{r.intro}</p>
      {!reg.depuisBackend && <p className="note-exemple">{g.exempleMaquette}</p>}
      <GestionRegistre
        ecrituresInitiales={reg.ecritures}
        projets={projets}
        g={g}
        langue={langueGestion(lang)}
        peutValider={peutValider}
      />
      <p className="aide">{r.parite}</p>
    </>
  );
}
