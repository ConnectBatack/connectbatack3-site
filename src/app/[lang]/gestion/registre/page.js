import { exigerSession } from "@/lib/session";
import { chargerGestion, langueGestion } from "@/i18n/gestion";
import { chargerRegistreGestion } from "@/lib2/serveur";
import GestionRegistre from "@/components/gestion/GestionRegistre";

export default async function Registre({ params }) {
  const { lang } = await params;
  const session = await exigerSession(lang);
  const [g, reg] = await Promise.all([chargerGestion(lang), chargerRegistreGestion(100)]);
  const r = g.registre;
  const peutValider =
    (session.role === "tresorier" || session.role === "admin") && !session.mustChangePassword;

  return (
    <>
      <h1>{r.titre}</h1>
      <p className="gestion-intro">{r.intro}</p>
      {!reg.depuisBackend && <p className="note-exemple">{g.exempleMaquette}</p>}
      <GestionRegistre
        ecrituresInitiales={reg.ecritures}
        g={g}
        langue={langueGestion(lang)}
        peutValider={peutValider}
      />
      <p className="aide">{r.parite}</p>
    </>
  );
}
