'use client';

import type { SupportedLanguage, UserProfile } from '@scriptflow/shared-types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>('ml');
  const [writingExperience, setWritingExperience] = useState('independent');
  const [preferredTemplate, setPreferredTemplate] = useState('malayalam-film-v1');

  const { data: profile } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => apiRequest<UserProfile>('/users/me'),
  });

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setPreferredLanguage(profile.preferredLanguage);
      setPreferredTemplate(profile.preferredTemplate);
      if (profile.writingExperience) {
        setWritingExperience(profile.writingExperience);
      }
    }
  }, [profile]);

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<UserProfile>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim() || undefined,
          preferredLanguage,
          writingExperience,
          preferredTemplate,
          onboardingCompleted: true,
        }),
      }),
    onSuccess: () => {
      router.push('/dashboard');
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
          Welcome to ScriptFlow
        </span>
        <h1 className="mt-2 font-serif text-2xl font-medium text-zinc-900">
          Tailor your writing workspace
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          You can change these preferences anytime in Settings.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="mt-6 space-y-5"
        >
          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Writer Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Preferred Writing Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            >
              <option value="ml">Malayalam (മലയാളം)</option>
              <option value="ml-en">Malayalam + English Mixed</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Writing Experience (Optional)
            </label>
            <select
              value={writingExperience}
              onChange={(e) => setWritingExperience(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            >
              <option value="aspiring">Aspiring Screenwriter</option>
              <option value="independent">Independent Filmmaker / Writer</option>
              <option value="professional">Professional Screenwriter</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Default Screenplay Template
            </label>
            <select
              value={preferredTemplate}
              onChange={(e) => setPreferredTemplate(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            >
              <option value="malayalam-film-v1">Malayalam Film Screenplay</option>
              <option value="standard-feature-v1">Standard Feature Screenplay</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full rounded-md bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {mutation.isPending ? 'Saving...' : 'Enter Workspace'}
          </button>
        </form>
      </div>
    </div>
  );
}
