'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { formatDistanceToNow } from 'date-fns';
import { ThumbsUp, Reply, Trash2 } from 'lucide-react';

export function CommentSection({ videoId }: { videoId: string }) {
  const { token, user } = useAuthStore();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const headers = { Authorization: `Bearer ${token}` };

  const { data: comments } = useQuery({
    queryKey: ['comments', videoId],
    queryFn: () => api.get(`/comments/video/${videoId}`).then(r => r.data),
  });

  const addComment = useMutation({
    mutationFn: (content: string) => api.post(`/comments/video/${videoId}`, { content }, { headers }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['comments', videoId] }); setText(''); },
  });

  const deleteComment = useMutation({
    mutationFn: (id: string) => api.delete(`/comments/${id}`, { headers }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', videoId] }),
  });

  return (
    <div className="mt-6">
      <h2 className="font-semibold mb-4">{comments?.length || 0} Comments</h2>
      {token && (
        <form onSubmit={e => { e.preventDefault(); if (text.trim()) addComment.mutate(text); }} className="flex gap-3 mb-6">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold shrink-0">
            {user?.email?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="flex-1">
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..."
              className="w-full px-3 py-1.5 bg-transparent border-b border-border focus:outline-none focus:border-primary text-sm" />
            {text && (
              <div className="flex gap-2 mt-2 justify-end">
                <button type="button" onClick={() => setText('')} className="px-3 py-1 text-sm hover:bg-muted rounded">Cancel</button>
                <button type="submit" className="px-3 py-1 text-sm bg-primary text-primary-foreground rounded">Comment</button>
              </div>
            )}
          </div>
        </form>
      )}
      <div className="space-y-4">
        {comments?.map((c: any) => (
          <div key={c.id} className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold shrink-0">
              {c.user?.username?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{c.user?.username}</span>
                <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(c.createdAt))} ago</span>
              </div>
              <p className="text-sm mt-0.5">{c.content}</p>
              <div className="flex items-center gap-3 mt-1">
                <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                  <ThumbsUp size={12} />{c.likeCount}
                </button>
                {user?.sub === c.user?.id && (
                  <button onClick={() => deleteComment.mutate(c.id)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-500">
                    <Trash2 size={12} />Delete
                  </button>
                )}
              </div>
              {c.replies?.length > 0 && (
                <div className="mt-2 pl-4 border-l border-border space-y-2">
                  {c.replies.map((r: any) => (
                    <div key={r.id} className="text-sm">
                      <span className="font-medium">{r.user?.username}: </span>
                      <span className="text-muted-foreground">{r.content}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
