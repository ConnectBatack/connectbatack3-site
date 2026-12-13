import { NextResponse } from "next/server";
import { OpenAPI, appliquerCookiesSession, lireCorpsMutation } from "@/lib2/serveur";

export async function POST(request) {
  const { corps, erreur } = await lireCorpsMutation(request);
  if (erreur) return erreur;

  const full_name = typeof corps.full_name === "string" ? corps.full_name.trim() : "";
  const email = typeof corps.email === "string" ? corps.email.trim() : "";
  const phone = typeof corps.phone === "string" ? corps.phone.trim() : "";
  const password = typeof corps.password === "string" ? corps.password : "";

  if (full_name.length < 2 || !email || password.length < 12) {
    return NextResponse.json(
      { detail: "Indiquez votre nom complet, une adresse e-mail valide et un mot de passe d'au moins 12 caractères." },
      { status: 400 },
    );
  }

  try {
    const res = await fetch(`${OpenAPI.BASE}/api/v1/auth/register-donor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name,
        email,
        phone: phone || null,
        password,
      }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ detail: data.detail || "Création du compte impossible." }, { status: res.status });
    }
    const response = NextResponse.json({ ok: true, user: data.user }, { status: 201 });
    appliquerCookiesSession(response, request, data);
    return response;
  } catch {
    return NextResponse.json({ detail: "Serveur temporairement indisponible." }, { status: 503 });
  }
}
