import { revalidatePath } from "next/cache";
import {
  RegistreFinancierChaNService,
  executerAvecSessionLib2,
  lireCorpsMutation,
} from "@/lib2/serveur";

export async function POST(request) {
  const { corps, erreur } = await lireCorpsMutation(request);
  if (erreur) return erreur;
  const res = await executerAvecSessionLib2(
    () => RegistreFinancierChaNService.createEntryApiV1RegistryEntriesPost(corps),
    request,
  );
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}
