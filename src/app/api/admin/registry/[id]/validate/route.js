import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { origineAutorisee } from "@/lib/requete";
import { RegistreFinancierChaNService, executerAvecSessionLib2 } from "@/lib2/serveur";

export async function POST(request, { params }) {
  if (!origineAutorisee(request)) {
    return NextResponse.json({ detail: "Origine non autorisée." }, { status: 403 });
  }
  const { id } = await params;
  const res = await executerAvecSessionLib2(
    () => RegistreFinancierChaNService.validateEntryEndpointApiV1RegistryEntriesEntryIdValidatePost(id),
    request,
  );
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}
