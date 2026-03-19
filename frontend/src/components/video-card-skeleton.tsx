export function VideoCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-video bg-muted rounded-lg mb-2" />
      <div className="flex gap-2">
        <div className="w-8 h-8 rounded-full bg-muted shrink-0" />
        <div className="flex-1 space-y-1">
          <div className="h-3 bg-muted rounded w-4/5" />
          <div className="h-3 bg-muted rounded w-1/2" />
        </div>
      </div>
    </div>
  );
}
