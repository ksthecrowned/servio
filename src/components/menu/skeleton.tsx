/** Placeholder while the menu loads (§10): hero, pills, six cards. */
export function MenuSkeleton() {
  return (
    <div className="menu-skeleton" aria-busy="true" aria-label="Chargement du menu">
      <div className="skeleton-header">
        <span className="skeleton-block round" />
        <span className="skeleton-lines">
          <span className="skeleton-block line" style={{ width: 140 }} />
          <span className="skeleton-block line short" style={{ width: 96 }} />
        </span>
      </div>
      <div className="skeleton-block skeleton-hero" />
      <div className="skeleton-pills">
        {[52, 78, 64, 90].map((width) => (
          <span key={width} className="skeleton-block pill" style={{ width }} />
        ))}
      </div>
      <div className="skeleton-cards">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="skeleton-card">
            <span className="skeleton-block image" />
            <span className="skeleton-block line" style={{ width: "62%" }} />
            <span className="skeleton-block line short" style={{ width: "34%" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
