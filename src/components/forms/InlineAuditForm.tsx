import { useState, useEffect } from "react";

export default function InlineAuditForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [auditResult, setAuditResult] = useState<any>(null);

  // Debuggoláshoz: szól a konzolban, ha betöltött a React
  useEffect(() => {
    console.log("🚀 Inline React űrlap sikeresen betöltve!");
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    
    const formData = new FormData(e.currentTarget);
    const data = { url: formData.get("url") };

    try {
      const response = await fetch("/api/speed-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        setAuditResult(result);
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch (error) {
      setStatus("error");
    }
  };

  // Sikeres küldés után ez jelenik meg az űrlap helyett

  if (status === "success" && auditResult) {
    return (


      <div className="w-full max-w-2xl mx-auto mt-8 p-6 bg-brand/10 border border-brand/30 rounded-xl text-brand">
        <h3 className="text-xl font-bold mb-4">Audit Eredmény</h3>
        <div className="space-y-3">
          <div>
            <span className="font-semibold">URL:</span> {auditResult.url}
          </div>
          <div>
            <span className="font-semibold">Láthatóság:</span> {auditResult.lighthouseScore}
          </div>
          <div>
            <span className="font-semibold">Teljesítmény:</span> {auditResult.performanceScore}
          </div>
          <div>
            <span className="font-semibold">Következtetés:</span> {auditResult.conclusion}
          </div>
        </div>
        <button
          onClick={() => setAuditResult(null)}
          className="mt-4 px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand/90 transition-colors"
        >
          Új Audit
      </button>
      </div>


  );
}

  // Maga az űrlap
  return (


    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-2xl mx-auto mt-8 bg-[#0a0a0a] border border-zinc-800 rounded-full p-2 focus-within:border-brand/50 transition-colors"
    >






      <input
        type="url"
        name="url"
        required
        placeholder="google.com"
        className="flex-1 bg-transparent text-white px-6 focus:outline-none placeholder-zinc-500"
      />


      <button
        type="submit"
        disabled={status === "loading"}
        className="px-8 py-3 bg-[#3b82f6] text-white font-bold rounded-full hover:bg-[#2563eb] transition-colors disabled:opacity-50"
      >
        {status === "loading" ? "Küldés..." : "Ingyenes Sebesség Audit"}
      </button>
    </form>
  );
}
