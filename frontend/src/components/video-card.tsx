'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Eye } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function VideoCard({ video, compact = false }: { video: any; compact?: boolean }) {
  const thumb = video.thumbnailUrl ? `${API_URL}/api/${video.thumbnailUrl}` : null;

  if (compact) return (
    <Link href={`/watch/${video.id}`} className="flex gap-2 hover:opacity-80 transition-opacity">
      <div className="w-32 h-18 bg-muted rounded shrink-0 overflow-hidden relative">
        {thumb ? <Image src={thumb} alt={video.title} fill className="object-cover" unoptimized /> : <div className="w-full h-full bg-muted" />}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium line-clamp-2">{video.title}</p>
        <p className="text-xs text-muted-foreground">{video.creator?.username}</p>
        <p className="text-xs text-muted-foreground">{video.viewCount?.toLocaleString()} views</p>
      </div>
    </Link>
  );

  return (
    <Link href={`/watch/${video.id}`} className="group">
      <div className="aspect-video bg-muted rounded-lg overflow-hidden relative mb-2">
        {thumb ? <Image src={thumb} alt={video.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" unoptimized />
          : <div className="w-full h-full bg-gradient-to-br from-muted to-muted/50" />}
        {video.duration && (
          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
            {Math.floor(video.duration / 60)}:{String(Math.floor(video.duration % 60)).padStart(2, '0')}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold shrink-0">
          {video.creator?.username?.[0]?.toUpperCase() || '?'}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-sm line-clamp-2 leading-snug">{video.title}</p>
          <p className="text-xs text-muted-foreground">{video.creator?.username}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Eye size={10} />{video.viewCount?.toLocaleString()} · {video.createdAt ? formatDistanceToNow(new Date(video.createdAt)) + ' ago' : ''}
          </p>
        </div>
      </div>
    </Link>
  );
}
