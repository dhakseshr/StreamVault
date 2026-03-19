'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { VideoCard } from '@/components/video-card';
import { Eye, ThumbsUp, Users, Video } from 'lucide-react';

export default function DashboardPage() {
  const { user, token } = useAuthStore();
  const headers = { Authorization: `Bearer ${token}` };

  const { data: analytics } = useQuery({
    queryKey: ['creator-analytics'],
    queryFn: () => api.get('/analytics/creator', { headers }).then(r => r.data),
    enabled: !!token,
  });

  const { data: videos } = useQuery({
    queryKey: ['my-videos'],
    queryFn: () => api.get(`/videos/creator/${user?.sub}`).then(r => r.data),
    enabled: !!user,
  });

  const stats = [
    { label: 'Total Views', value: analytics?.totalViews || 0, icon: Eye },
    { label: 'Total Likes', value: analytics?.totalLikes || 0, icon: ThumbsUp },
    { label: 'Subscribers', value: analytics?.subscribers || 0, icon: Users },
    { label: 'Videos', value: analytics?.videoCount || 0, icon: Video },
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Creator Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1"><Icon size={16} /><span className="text-sm">{label}</span></div>
            <p className="text-2xl font-bold">{value.toLocaleString()}</p>
          </div>
        ))}
      </div>
      <h2 className="text-lg font-semibold mb-4">Your Videos</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {videos?.map((v: any) => <VideoCard key={v.id} video={v} />)}
      </div>
    </div>
  );
}
