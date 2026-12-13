import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { OpenAPI, executerAvecSessionLib2, lireCorpsMutation } from "@/lib2/serveur";

export async function GET(_request, { params }) {
  const { slug } = await params;
  try {
    const res = await fetch(`${OpenAPI.BASE}/api/v1/projects/${encodeURIComponent(slug)}/updates`, {
      cache: "no-store",
    });
    const data = await res.json().catch(() => []);
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(request, { params }) {
  const { corps, erreur } = await lireCorpsMutation(request);
  if (erreur) return erreur;
  const { slug } = await params;
  const res = await executerAvecSessionLib2(async () => {
    const token =
      typeof OpenAPI.TOKEN === "function" ? await OpenAPI.TOKEN({ method: "POST", url: "" }) : OpenAPI.TOKEN;
    const r = await fetch(`${OpenAPI.BASE}/api/v1/projects/${encodeURIComponent(slug)}/updates`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(typeof token === "string" && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(corps),
      cache: "no-store",
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.detail || "Publication impossible.");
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
