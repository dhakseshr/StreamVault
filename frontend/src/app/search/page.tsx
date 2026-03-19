'use client';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { VideoCard } from '@/components/video-card';
import { VideoCardSkeleton } from '@/components/video-card-skeleton';

export default function SearchPage() {
  const params = useSearchParams();
  const q = params.get('q') || '';

  const { data, isLoading } = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.get(`/videos/search?q=${encodeURIComponent(q)}`).then(r => r.data),
    enabled: !!q,
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Search results for "{q}"</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading ? Array.from({ length: 8 }).map((_, i) => <VideoCardSkeleton key={i} />)
          : data?.map((v: any) => <VideoCard key={v.id} video={v} />)}
        {!isLoading && !data?.length && <p className="col-span-full text-muted-foreground">No videos found.</p>}
      </div>
    </div>
  );
}
