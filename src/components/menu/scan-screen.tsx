/**
 * Shown on /menu/[restaurant]/[branch] without a table: the menu only opens
 * from the QR on the table (docs/UI_REDESIGN.md §2). No camera here — the
 * phone's own camera reads the QR, which encodes the table's URL.
 */

export function brandInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "S"
  );
}

export function ScanScreen({
  state,
  restaurant,
}: {
  state: "nominal" | "not-found" | "loading";
  restaurant?: { name: string; logo_url: string | null };
}) {
  if (state === "loading") {
    return (
      <div className="scan-screen" aria-busy="true">
        <span className="scan-spinner" role="status" aria-label="Chargement" />
      </div>
    );
  }

  if (state === "not-found" || !restaurant) {
    return (
      <div className="scan-screen">
        <div className="scan-message">
          <h1>Restaurant introuvable</h1>
          <p>Ce lien ne correspond à aucun restaurant ouvert. Scannez à nouveau le QR posé sur votre table.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="scan-screen">
      <div className="scan-brand">
        {restaurant.logo_url ? (
          <img src={restaurant.logo_url} alt="" className="scan-logo" />
        ) : (
          <span className="scan-logo scan-initials">{brandInitials(restaurant.name)}</span>
        )}
        <strong>{restaurant.name}</strong>
      </div>

      <div className="scan-frame" aria-hidden>
        <span className="scan-corner tl" />
        <span className="scan-corner tr" />
        <span className="scan-corner bl" />
        <span className="scan-corner br" />
        <span className="scan-line" />
      </div>

      <div className="scan-message">
        <h1>Scannez le QR de votre table</h1>
        <p>Le code QR se trouve sur votre table.</p>
      </div>
    </div>
  );
}
