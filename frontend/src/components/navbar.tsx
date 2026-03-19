'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { Search, Upload, User, LogOut } from 'lucide-react';

export function Navbar() {
  const router = useRouter();
  const { token, user, logout } = useAuthStore();
  const [q, setQ] = useState('');

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
      <div className="container mx-auto px-4 h-14 flex items-center gap-4">
        <Link href="/" className="text-xl font-bold text-primary shrink-0">StreamVault</Link>
        <form onSubmit={handleSearch} className="flex-1 max-w-xl">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search videos..."
              className="w-full pl-9 pr-4 py-1.5 bg-muted rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        </form>
        <div className="flex items-center gap-2 shrink-0">
          {token ? (
            <>
              <Link href="/upload" className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90">
                <Upload size={14} />Upload
              </Link>
              <Link href="/dashboard" className="p-2 hover:bg-muted rounded-md"><User size={18} /></Link>
              <button onClick={logout} className="p-2 hover:bg-muted rounded-md text-muted-foreground"><LogOut size={18} /></button>
            </>
          ) : (
            <Link href="/auth/login" className="px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90">Sign In</Link>
          )}
        </div>
      </div>
    </nav>
  );
}
