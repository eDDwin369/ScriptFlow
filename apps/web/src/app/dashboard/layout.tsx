'use client';

import type { UserProfile } from '@scriptflow/shared-types';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { apiRequest, ApiClientError } from '@/lib/api';
import { authClient } from '@/lib/auth-client';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/projects', label: 'My Projects', icon: FolderKanban },
  { href: '/dashboard/recent', label: 'Recent Scripts', icon: Clock },
  { href: '/dashboard/templates', label: 'Templates', icon: FileText },
  { href: '/dashboard/trash', label: 'Trash', icon: Trash2 },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: user, error, isLoading } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => apiRequest<UserProfile>('/users/me'),
    retry: false,
  });

  useEffect(() => {
    if (error instanceof ApiClientError && error.statusCode === 401) {
      router.replace('/login');
    }
  }, [error, router]);

  async function handleSignOut() {
    await authClient.signOut();
    router.push('/login');
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-zinc-500">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
        <div className="flex h-[72px] items-center gap-2.5 border-b border-zinc-200 px-6">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-xs font-semibold text-white">
            SF
          </span>
          <span className="font-serif text-lg font-semibold tracking-tight">
            ScriptFlow
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 p-4">
          <Link
            href="/dashboard/subscription"
            className="block rounded-lg border border-zinc-200 bg-paper p-3 transition-colors hover:border-zinc-300"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {user.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}
              </span>
              <Sparkles className="h-3.5 w-3.5 text-zinc-700" />
            </div>
            <p className="mt-1 text-xs text-zinc-600">
              {user.plan === 'pro'
                ? 'Unlimited active projects'
                : 'Up to 2 active projects · Upgrade'}
            </p>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-3 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-60 flex-col bg-white shadow-xl">
            <div className="flex h-[72px] items-center justify-between border-b border-zinc-200 px-5">
              <span className="font-serif text-lg font-semibold">ScriptFlow</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-5 w-5 text-zinc-600" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header (72px) */}
        <header className="flex h-[72px] items-center justify-between border-b border-zinc-200 bg-white/80 px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm text-zinc-500">
              Workspace / <span className="font-medium text-zinc-900">{user.name}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-zinc-200 bg-paper px-3 py-1 text-xs font-medium text-zinc-700 sm:inline-block">
              {user.preferredLanguage === 'ml'
                ? 'Malayalam'
                : user.preferredLanguage === 'ml-en'
                  ? 'Malayalam + English'
                  : 'English'}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-xs font-medium text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
