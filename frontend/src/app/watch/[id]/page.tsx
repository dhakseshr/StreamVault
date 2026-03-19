'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { VideoPlayer } from '@/components/video-player';
import { CommentSection } from '@/components/comment-section';
import { VideoCard } from '@/components/video-card';
import { useAuthStore } from '@/store/auth';
import { ThumbsUp, Eye, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function WatchPage({ params }: { params: { id: string } }) {
  const { user, token } = useAuthStore();
  const qc = useQueryClient();

  const { data: video } = useQuery({
    queryKey: ['video', params.id],
    queryFn: () => api.get(`/videos/${params.id}`).then(r => r.data),
  });

  const { data: related } = useQuery({
    queryKey: ['related', params.id],
    queryFn: () => api.get(`/recommendations/related/${params.id}`).then(r => r.data),
  });

  const likeMutation = useMutation({
    mutationFn: () => api.post(`/videos/${params.id}/like`, {}, { headers: { Authorization: `Bearer ${token}` } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['video', params.id] }),
  });

  if (!video) return <div className="container mx-auto px-4 py-8 animate-pulse h-96 bg-muted rounded-lg" />;

  return (
    <div className="container mx-auto px-4 py-6 flex gap-6">
      <div className="flex-1 min-w-0">
        <VideoPlayer videoId={params.id} />
        <div className="mt-4">
          <h1 className="text-xl font-bold">{video.title}</h1>
          <div className="flex items-center gap-4 mt-2 text-muted-foreground text-sm">
            <span className="flex items-center gap-1"><Eye size={14} />{video.viewCount} views</span>
            <span className="flex items-center gap-1"><Calendar size={14} />{formatDistanceToNow(new Date(video.createdAt))} ago</span>
            <button onClick={() => likeMutation.mutate()} className="flex items-center gap-1 hover:text-primary transition-colors">
              <ThumbsUp size={14} />{video.likeCount} likes
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold">
              {video.creator?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-medium">{video.creator?.username}</p>
            </div>
          </div>
          {video.description && <p className="mt-3 text-muted-foreground text-sm whitespace-pre-wrap">{video.description}</p>}
        </div>
        <CommentSection videoId={params.id} />
      </div>
      <aside className="w-80 shrink-0 hidden lg:block">
        <h2 className="font-semibold mb-3">Related Videos</h2>
        <div className="space-y-3">
          {related?.map((v: any) => <VideoCard key={v.id} video={v} compact />)}
        </div>
      </aside>
    </div>
  );
}
