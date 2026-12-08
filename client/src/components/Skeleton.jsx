// Shimmer placeholders shown while a list is in flight, so pages keep their
// shape instead of collapsing to a line of text and jumping when data lands.
export const SkeletonCards = ({ count = 6 }) => (
  <>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="skeleton skeleton-card" />
    ))}
  </>
);

export const SkeletonRows = ({ count = 6 }) => (
  <div style={{ padding: "1rem" }}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="skeleton skeleton-row" />
    ))}
  </div>
);

export const SkeletonStats = ({ count = 5 }) => (
  <>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="skeleton skeleton-stat" />
    ))}
  </>
);
