export function Skeleton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`animate-pulse bg-surface-600 rounded ${className}`} style={style} />;
}

export function SkeletonRing({ size = 48 }: { size?: number }) {
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <div className="w-full h-full rounded-full animate-pulse bg-surface-600" />
    </div>
  );
}

export function SkeletonBar({ className = "" }: { className?: string }) {
  return <Skeleton className={`h-2 rounded-sm ${className}`} />;
}

export function SkeletonLine({ width = "w-full", className = "" }: { width?: string; className?: string }) {
  return <Skeleton className={`h-4 ${width} ${className}`} />;
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-3 ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={`bg-surface-800 border border-surface-700 rounded-xl p-4 space-y-3 ${className}`}>
      {children ?? (
        <>
          <Skeleton className="h-5 w-1/3" />
          <SkeletonText lines={2} />
        </>
      )}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-xl p-4 space-y-3">
      <Skeleton className="h-4 w-1/4" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-surface-800/50 border border-surface-700">
          <Skeleton className="w-3 h-3 rounded-sm shrink-0" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-3 w-10 shrink-0" />
          <Skeleton className="w-5 h-5 rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonGrid({ cols = 3, rows = 2, cardClass = "" }: { cols?: number; rows?: number; cardClass?: string }) {
  const colsClass = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[cols] ?? "grid-cols-3";
  return (
    <div className={`grid ${colsClass} gap-3`}>
      {Array.from({ length: cols * rows }).map((_, i) => (
        <SkeletonCard key={i} className={cardClass}>
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-8 w-full" />
        </SkeletonCard>
      ))}
    </div>
  );
}

export function SkeletonChart({ height = 160 }: { height?: number }) {
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-xl p-4">
      <Skeleton className="h-4 w-1/3 mb-3" />
      <Skeleton className="rounded-lg" style={{ height }} />
    </div>
  );
}
