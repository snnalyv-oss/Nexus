'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import {
  Home,
  Search,
  PlusSquare,
  Trophy,
  User as UserIcon,
  Heart,
  MessageCircle,
  Repeat2,
  Bookmark,
  ShieldCheck,
  AlertTriangle,
  Globe,
  LogOut,
} from 'lucide-react';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

type PostItem = {
  id: string;
  title: string;
  content: string;
  category: 'For You' | 'Latest' | 'Trending' | 'World';
  authorEmail: string;
  likes: number;
  reposts: number;
  duplicateFlag?: boolean;
  verificationStatus?: 'Confirmed' | 'Unverified' | 'Needs Review';
};

const TABS = ['For You', 'Latest', 'Trending', 'World'] as const;

export default function NexusPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [nav, setNav] = useState<'home' | 'search' | 'create' | 'ranking' | 'profile'>('home');
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('For You');
  const [searchTerm, setSearchTerm] = useState('');

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<(typeof TABS)[number]>('Latest');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => setUser(u));
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50));
    const unsubPosts = onSnapshot(q, (snap) => {
      const list: PostItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title || '',
          content: data.content || '',
          category: data.category || 'Latest',
          authorEmail: data.authorEmail || 'anonim',
          likes: data.likes || 0,
          reposts: data.reposts || 0,
          duplicateFlag: Boolean(data.duplicateFlag),
          verificationStatus: data.verificationStatus || 'Unverified',
        };
      });
      setPosts(list);
    });
    return () => {
      unsubAuth();
      unsubPosts();
    };
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Giriş xətası');
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !title.trim() || !content.trim()) return;
    setSubmitting(true);
    try {
      const normalized = title.toLowerCase().trim();
      const isDuplicate = posts.some((p) => p.title.toLowerCase().trim() === normalized);

      await addDoc(collection(db, 'posts'), {
        title: title.trim(),
        content: content.trim(),
        category,
        authorId: user.uid,
        authorEmail: user.email || 'istifadəçi',
        likes: 0,
        reposts: 0,
        duplicateFlag: isDuplicate,
        verificationStatus: isDuplicate ? 'Needs Review' : 'Unverified',
        createdAt: serverTimestamp(),
      });

      setTitle('');
      setContent('');
      setNav('home');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLike(id: string) {
    await updateDoc(doc(db, 'posts', id), { likes: increment(1) });
  }

  async function handleRepost(id: string) {
    await updateDoc(doc(db, 'posts', id), { reposts: increment(1) });
  }

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const matchesSearch =
        !searchTerm.trim() ||
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.content.toLowerCase().includes(searchTerm.toLowerCase());
      if (nav === 'search') return matchesSearch;
      if (activeTab === 'Trending') return matchesSearch && p.likes + p.reposts >= 0;
      if (activeTab === 'World') return matchesSearch && p.category === 'World';
      return matchesSearch;
    });
  }, [posts, searchTerm, nav, activeTab]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#060b18]">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0c1427] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-white">NEXUS</h1>
            <span className="rounded-full bg-rose-600/20 px-3 py-1 text-xs font-semibold text-rose-400">
              AI Xəbər Şəbəkəsi
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#060b18] p-1">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`rounded-lg py-2 text-sm font-medium ${
                authMode === 'login' ? 'bg-rose-600 text-white' : 'text-slate-400'
              }`}
            >
              Daxil ol
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`rounded-lg py-2 text-sm font-medium ${
                authMode === 'register' ? 'bg-rose-600 text-white' : 'text-slate-400'
              }`}
            >
              Qeydiyyat
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-poçt"
              className="w-full rounded-xl border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Şifrə (min. 6 simvol)"
              className="w-full rounded-xl border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
            {authError && <p className="text-xs text-rose-400">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
            >
              {authMode === 'login' ? 'Daxil ol' : 'Hesab yarat'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060b18] text-slate-100 pb-20">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#060b18]/90 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            <span className="text-lg font-bold tracking-wide text-white">NEXUS</span>
          </div>
          <button
            onClick={() => signOut(auth)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Çıxış
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-4 space-y-4">
        {(nav === 'home' || nav === 'search') && (
          <>
            {nav === 'search' && (
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Xəbər və ya mövzu axtar..."
                className="w-full rounded-xl border border-slate-800 bg-[#0c1427] px-4 py-2.5 text-sm text-white outline-none focus:border-rose-500"
              />
            )}

            {nav === 'home' && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {TABS.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      activeTab === tab
                        ? 'bg-rose-600 text-white'
                        : 'bg-[#0c1427] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {tab === 'For You'
                      ? 'Sənin üçün'
                      : tab === 'Latest'
                        ? 'Ən son'
                        : tab === 'Trending'
                          ? 'Trendlər'
                          : 'Dünya'}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {filteredPosts.length === 0 && (
                <div className="rounded-2xl border border-slate-800 bg-[#0c1427] p-6 text-center text-sm text-slate-400">
                  Hələ xəbər yoxdur. Aşağıdakı <strong>+</strong> düyməsi ilə ilk xəbəri paylaşın.
                </div>
              )}

              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-slate-800 bg-[#0c1427] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="truncate font-medium text-slate-200">{post.authorEmail}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px]">
                      <Globe className="h-3 w-3" />
                      {post.category}
                    </span>
                  </div>

                  {post.duplicateFlag && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Oxşar xəbər aşkarlandı — moderasiya qeydi var.
                    </div>
                  )}

                  <h2 className="text-base font-bold text-white">{post.title}</h2>
                  <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">{post.content}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/70 text-xs text-slate-400">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => handleLike(post.id)}
                        className="flex items-center gap-1 hover:text-rose-400"
                      >
                        <Heart className="h-4 w-4" />
                        {post.likes}
                      </button>
                      <button
                        onClick={() => handleRepost(post.id)}
                        className="flex items-center gap-1 hover:text-emerald-400"
                      >
                        <Repeat2 className="h-4 w-4" />
                        {post.reposts}
                      </button>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" />0
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <ShieldCheck className="h-3.5 w-3.5 text-rose-400" />
                      {post.verificationStatus}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {nav === 'create' && (
          <form
            onSubmit={handlePublish}
            className="rounded-2xl border border-slate-800 bg-[#0c1427] p-4 space-y-3"
          >
            <h2 className="text-base font-bold text-white">Yeni xəbər paylaş</h2>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof TABS)[number])}
              className="w-full rounded-xl border border-slate-700 bg-[#060b18] px-3 py-2 text-sm text-white"
            >
              <option value="Latest">Ən son</option>
              <option value="For You">Sənin üçün</option>
              <option value="Trending">Trendlər</option>
              <option value="World">Dünya</option>
            </select>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Xəbər başlığı"
              className="w-full rounded-xl border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white"
            />
            <textarea
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Xəbər mətni..."
              className="w-full rounded-xl border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Paylaşılır...' : 'Yayımla'}
            </button>
          </form>
        )}

        {nav === 'ranking' && (
          <div className="rounded-2xl border border-slate-800 bg-[#0c1427] p-4 space-y-3">
            <h2 className="text-base font-bold text-white">Həftəlik Reytinq</h2>
            {[...posts]
              .sort((a, b) => b.likes + b.reposts - (a.likes + a.reposts))
              .slice(0, 10)
              .map((p, idx) => (
                <div key={p.id} className="flex items-center justify-between text-sm border-b border-slate-800/60 pb-2">
                  <span className="truncate">
                    <strong>#{idx + 1}</strong> {p.title}
                  </span>
                  <span className="text-xs text-rose-400">{p.likes + p.reposts} xal</span>
                </div>
              ))}
          </div>
        )}

        {nav === 'profile' && (
          <div className="rounded-2xl border border-slate-800 bg-[#0c1427] p-5 space-y-2">
            <h2 className="text-base font-bold text-white">Profil</h2>
            <p className="text-sm text-slate-300">{user.email}</p>
            <p className="text-xs text-slate-400">
              Paylaşılan xəbərlər: {posts.filter((p) => p.authorEmail === user.email).length}
            </p>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 border-t border-slate-800 bg-[#060b18]/95 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-5 py-2 text-xs">
          <button onClick={() => setNav('home')} className={`flex flex-col items-center gap-1 ${nav === 'home' ? 'text-rose-400' : 'text-slate-400'}`}>
            <Home className="h-5 w-5" /> Ana
          </button>
          <button onClick={() => setNav('search')} className={`flex flex-col items-center gap-1 ${nav === 'search' ? 'text-rose-400' : 'text-slate-400'}`}>
            <Search className="h-5 w-5" /> Axtar
          </button>
          <button onClick={() => setNav('create')} className={`flex flex-col items-center gap-1 ${nav === 'create' ? 'text-rose-400' : 'text-slate-400'}`}>
            <PlusSquare className="h-5 w-5" /> Paylaş
          </button>
          <button onClick={() => setNav('ranking')} className={`flex flex-col items-center gap-1 ${nav === 'ranking' ? 'text-rose-400' : 'text-slate-400'}`}>
            <Trophy className="h-5 w-5" /> Reytinq
          </button>
          <button onClick={() => setNav('profile')} className={`flex flex-col items-center gap-1 ${nav === 'profile' ? 'text-rose-400' : 'text-slate-400'}`}>
            <UserIcon className="h-5 w-5" /> Profil
          </button>
        </div>
      </nav>
    </div>
  );
}
