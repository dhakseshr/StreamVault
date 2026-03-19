'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { VideoCard } from '@/components/video-card';
import { VideoCardSkeleton } from '@/components/video-card-skeleton';

export default function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['videos'],
    queryFn: () => api.get('/videos').then(r => r.data),
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Trending Videos</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 12 }).map((_, i) => <VideoCardSkeleton key={i} />)
          : data?.videos?.map((v: any) => <VideoCard key={v.id} video={v} />)
        }
      </div>
    </div>
  );
}
