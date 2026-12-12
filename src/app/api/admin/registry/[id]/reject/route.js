import { revalidatePath } from "next/cache";
import {
  RegistreFinancierChaNService,
  executerAvecSessionLib2,
  lireCorpsMutation,
} from "@/lib2/serveur";

export async function POST(request, { params }) {
  const { corps, erreur } = await lireCorpsMutation(request);
  if (erreur) return erreur;
  const { id } = await params;
  const res = await executerAvecSessionLib2(
    () =>
      RegistreFinancierChaNService.rejectEntryEndpointApiV1RegistryEntriesEntryIdRejectPost(id, {
        reason: String(corps.reason || "").trim(),
      }),
    request,
  );
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}
