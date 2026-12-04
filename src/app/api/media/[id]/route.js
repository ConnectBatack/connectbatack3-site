import { NextResponse } from "next/server";
import { chargerMediaBinaire } from "@/lib2/serveur";

export async function GET(_request, { params }) {
  const { id } = await params;
  try {
    const res = await chargerMediaBinaire(id);
    if (!res.ok) {
      return NextResponse.json({ detail: "Média introuvable." }, { status: res.status });
    }
    const buf = await res.arrayBuffer();
    const contentType = res.headers.get("content-type") || "application/octet-stream";
    // On reprend la règle de cache du backend : « public » pour les photos publiques,
    // « private, no-store » pour les reçus et justificatifs. Par défaut : rien en cache.
    const cache = res.headers.get("cache-control") || "private, no-store";
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": cache,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ detail: "Média indisponible." }, { status: 503 });
  }
}

