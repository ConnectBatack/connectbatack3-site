import { NextResponse } from "next/server";
import { OpenAPI } from "@/lib2/serveur";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const ref = (searchParams.get("ref") || "").trim();
  if (ref.length < 2) {
    return NextResponse.json({ detail: "Saisissez une référence de reçu valide." }, { status: 400 });
  }
  try {
    const res = await fetch(`${OpenAPI.BASE}/api/v1/donations/track?ref=${encodeURIComponent(ref)}`, {
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: "Service temporairement indisponible." }, { status: 503 });
  }
}
