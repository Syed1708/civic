"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          background: "#faf9f8",
          color: "#1c1917",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        <div style={{ maxWidth: 420, margin: "15vh auto 0", padding: "0 20px", textAlign: "center" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Une erreur est survenue</h1>
          <p style={{ marginTop: 10, fontSize: 14, lineHeight: 1.6, color: "#57534e" }}>
            Un problème inattendu est survenu. Vous pouvez réessayer.
          </p>
          {error.digest ? (
            <p style={{ marginTop: 8, fontSize: 11, color: "#78716c", fontFamily: "monospace" }}>
              {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 20,
              height: 44,
              padding: "0 20px",
              borderRadius: 12,
              border: "none",
              background: "#c2410c",
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Réessayer
          </button>
        </div>
      </body>
    </html>
  );
}
