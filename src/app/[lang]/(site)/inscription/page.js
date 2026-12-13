import { redirect } from "next/navigation";

export default async function RedirectionInscription({ params }) {
  const { lang } = await params;
  redirect(`/${lang}/connexion?mode=inscription`);
}
