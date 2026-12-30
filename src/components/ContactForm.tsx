import React, { useState } from "react";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");

    const form = e.currentTarget;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        throw new Error("Az üzenet küldése sikertelen volt.");
      }

      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="contact-section">
      <div className="contact-card section-shell">
        <div className="contact-copy">
          <p className="eyebrow">KAPCSOLAT</p>
          {status === "success" ? (
            <div className="contact-success">
              <h3>Megkaptam az üzeneted.</h3>
              <p>Hamarosan válaszolok a megadott e-mail címen.</p>
            </div>
          ) : (
            <>
              <h2>Van egy ötleted?</h2>
              <p>Írd meg, min dolgozol, és felveszem veled a kapcsolatot.</p>
            </>
          )}
        </div>

        {status !== "success" && (
          <form onSubmit={handleSubmit} className="contact-form">
            <input
              name="name"
              type="text"
              placeholder="Neved"
              autoComplete="name"
              maxLength={100}
              required
            />
            <input
              name="email"
              type="email"
              placeholder="E-mail címed"
              autoComplete="email"
              maxLength={254}
              required
            />
            <textarea
              name="message"
              placeholder="Röviden a projektedről"
              rows={5}
              maxLength={5000}
              required
            />

            {/* Honeypot spamvédelem: embernek nem látható. */}
            <input
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ display: "none" }}
            />

            {status === "error" && (
              <p className="contact-error" role="alert">
                Az üzenetet most nem sikerült elküldeni. Próbáld újra később.
              </p>
            )}
            <button type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Küldés..." : "Üzenet küldése"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
