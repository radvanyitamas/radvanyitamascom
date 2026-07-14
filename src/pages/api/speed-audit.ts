/**
 * FÁJL: src/pages/api/speed-audit.ts
 * FUNKCIÓ: Biztonságos API végpont az audit űrlaphoz.
 */

import type { APIRoute } from "astro";

// A prerender = false biztosítja, hogy ez az API mindig a szerveren fusson.
export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    // 1. Megpróbáljuk kinyerni a szöveges tartalmat a kérésből
    const textBody = await request.text();
    
    // Ha üres, ne kezdjünk el JSON-t parsolni
    if (!textBody) {
      return new Response(JSON.stringify({ message: "Üres kérés" }), { status: 400 });
    }

    // 2. Biztonságos JSON konverzió
    const data = JSON.parse(textBody);
    console.log("✅ [BACKEND] Beérkezett URL:", data.url);

    // 3. Sikeres válasz visszaküldése
    return new Response(
      JSON.stringify({ message: "Sikeresen megérkezett az adat!" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("❌ [BACKEND HIBA]:", err);
    return new Response(
      JSON.stringify({ message: "Szerveroldali hiba történt." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};