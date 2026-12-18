export function SkeletonBlock({ className = "" }) {
  return <div className={"soft-pulse rounded-2xl bg-muted " + className} />;
}

export default function SkeletonCard({ rows = 3 }) {
  return (
    <div className="space-y-3">
      <SkeletonBlock className="h-[132px] rounded-3xl" />
      <div className="grid grid-cols-3 gap-2.5">
        <SkeletonBlock className="h-[78px]" />
        <SkeletonBlock className="h-[78px]" />
        <SkeletonBlock className="h-[78px]" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBlock key={i} className="h-[112px]" />
      ))}
    </div>
  );
}