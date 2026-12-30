import React, { useState } from "react";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    const res = await fetch("/api/contact", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) setStatus("success");
    else setStatus("error");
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
            <input name="name" type="text" placeholder="Neved" required />
            <input name="email" type="email" placeholder="E-mail címed" required />
            <textarea
              name="message"
              placeholder="Röviden a projektedről"
              rows={5}
              required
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
