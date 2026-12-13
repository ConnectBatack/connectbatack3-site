import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { origineAutorisee } from "@/lib/requete";
import { OpenAPI, executerAvecSessionLib2 } from "@/lib2/serveur";

export async function DELETE(request, { params }) {
  if (!origineAutorisee(request)) {
    return NextResponse.json({ detail: "Origine non autorisée." }, { status: 403 });
  }
  const { slug, id } = await params;
  const res = await executerAvecSessionLib2(async () => {
    const token =
      typeof OpenAPI.TOKEN === "function" ? await OpenAPI.TOKEN({ method: "DELETE", url: "" }) : OpenAPI.TOKEN;
    const r = await fetch(
      `${OpenAPI.BASE}/api/v1/projects/${encodeURIComponent(slug)}/updates/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          ...(typeof token === "string" && token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
      },
    );
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.detail || "Suppression impossible.");
      err.status = r.status;
      err.body = data;
      throw err;
    }
    return data;
  }, request);
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}
