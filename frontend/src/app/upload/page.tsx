'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { Upload, X } from 'lucide-react';

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks

export default function UploadPage() {
  const router = useRouter();
  const { token } = useAuthStore();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(false);

  const headers = { Authorization: `Bearer ${token}` };

  async function createVideo() {
    const res = await api.post('/videos', { title, description, tags: tags.split(',').map(t => t.trim()).filter(Boolean) }, { headers });
    return res.data.id;
  }

  async function uploadChunked(videoId: string) {
    const totalChunks = Math.ceil(file!.size / CHUNK_SIZE);
    await api.post(`/upload/${videoId}/init`, { filename: file!.name, totalChunks, fileSize: file!.size }, { headers });

    for (let i = 0; i < totalChunks; i++) {
      if (abortRef.current) throw new Error('Upload cancelled');
      const chunk = file!.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      const form = new FormData();
      form.append('chunk', chunk);
      await api.post(`/upload/${videoId}/chunk?index=${i}`, form, { headers });
      setProgress(Math.round(((i + 1) / totalChunks) * 90));
    }

    await api.post(`/upload/${videoId}/finalize`, { mimeType: file!.type }, { headers });
    setProgress(100);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title) return;
    setUploading(true);
    setError('');
    abortRef.current = false;
    try {
      const videoId = await createVideo();
      await uploadChunked(videoId);
      router.push(`/watch/${videoId}`);
    } catch (err: any) {
      setError(err.message || 'Upload failed');
      setUploading(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Upload Video</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
          {file ? (
            <div className="flex items-center justify-between">
              <span className="text-sm truncate">{file.name} ({(file.size / 1e9).toFixed(2)}GB)</span>
              <button type="button" onClick={() => setFile(null)} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
            </div>
          ) : (
            <label className="cursor-pointer flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground">
              <Upload size={32} />
              <span>Click to select video (mp4, mkv, mov, webm, max 5GB)</span>
              <input type="file" className="hidden" accept="video/mp4,video/x-matroska,video/quicktime,video/webm" onChange={e => setFile(e.target.files?.[0] || null)} />
            </label>
          )}
        </div>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title *" required
          className="w-full px-3 py-2 bg-card border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" rows={4}
          className="w-full px-3 py-2 bg-card border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
        <input value={tags} onChange={e => setTags(e.target.value)} placeholder="Tags (comma-separated)"
          className="w-full px-3 py-2 bg-card border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
        {uploading && (
          <div className="space-y-1">
            <div className="flex justify-between text-sm"><span>Uploading...</span><span>{progress}%</span></div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={uploading || !file || !title}
            className="flex-1 py-2 bg-primary text-primary-foreground rounded-md font-medium disabled:opacity-50 hover:opacity-90 transition-opacity">
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
          {uploading && (
            <button type="button" onClick={() => { abortRef.current = true; }} className="px-4 py-2 border border-border rounded-md hover:bg-muted">
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
