'use client';
import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, Settings } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function VideoPlayer({ videoId }: { videoId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [quality, setQuality] = useState('auto');
  const [showControls, setShowControls] = useState(true);
  const [levels, setLevels] = useState<string[]>([]);
  const controlsTimeout = useRef<any>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const src = `${API_URL}/api/stream/${videoId}/master.m3u8`;

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setLevels(data.levels.map((l: any) => `${l.height}p`));
        video.play().then(() => setPlaying(true)).catch(() => {});
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      video.addEventListener('loadedmetadata', () => video.play().then(() => setPlaying(true)).catch(() => {}));
    }

    return () => { hlsRef.current?.destroy(); };
  }, [videoId]);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  }

  function handleMouseMove() {
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
  }

  function seekTo(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const v = videoRef.current;
    if (v) v.currentTime = pct * v.duration;
  }

  function toggleFullscreen() {
    const el = videoRef.current?.parentElement;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen();
    else document.exitFullscreen();
  }

  function fmt(s: number) {
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  return (
    <div className="relative bg-black rounded-lg overflow-hidden aspect-video group" onMouseMove={handleMouseMove}>
      <video ref={videoRef} className="w-full h-full" onClick={togglePlay}
        onTimeUpdate={e => setProgress((e.currentTarget.currentTime / e.currentTarget.duration) * 100 || 0)}
        onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)} />
      <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-200 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        <div className="h-1 bg-white/30 rounded cursor-pointer mb-3" onClick={seekTo}>
          <div className="h-full bg-primary rounded transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex items-center gap-3 text-white">
          <button onClick={togglePlay}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>
          <button onClick={() => { setMuted(m => !m); if (videoRef.current) videoRef.current.muted = !muted; }}>
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <input type="range" min="0" max="1" step="0.1" value={volume} className="w-20"
            onChange={e => { const v = parseFloat(e.target.value); setVolume(v); if (videoRef.current) videoRef.current.volume = v; }} />
          <span className="text-sm ml-1">{fmt(duration * progress / 100)} / {fmt(duration)}</span>
          <div className="ml-auto flex items-center gap-2">
            {levels.length > 0 && (
              <select value={quality} onChange={e => setQuality(e.target.value)} className="bg-transparent text-sm cursor-pointer">
                <option value="auto">Auto</option>
                {levels.map((l, i) => <option key={i} value={l}>{l}</option>)}
              </select>
            )}
            <button onClick={toggleFullscreen}><Maximize size={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
