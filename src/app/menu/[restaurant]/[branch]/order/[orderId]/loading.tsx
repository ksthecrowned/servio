// Keeps the order page off the dark scan-screen spinner of the branch route.
export default function Loading() {
  return (
    <div className="page-loading" aria-busy="true">
      <span className="scan-spinner" role="status" aria-label="Chargement" />
    </div>
  );
}
