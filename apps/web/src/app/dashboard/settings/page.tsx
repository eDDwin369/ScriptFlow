'use client';

import type { SupportedLanguage, UserProfile } from '@scriptflow/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>('ml');
  const [savedMessage, setSavedMessage] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => apiRequest<UserProfile>('/users/me'),
  });

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPreferredLanguage(user.preferredLanguage);
    }
  }, [user]);

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<UserProfile>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, preferredLanguage }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      setSavedMessage(true);
      setTimeout(() => setSavedMessage(false), 2500);
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium text-zinc-900">Settings</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Manage your writer profile and default screenplay language.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6"
      >
        <div>
          <label className="block text-sm font-medium text-zinc-700">
            Writer Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700">
            Default Language
          </label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          >
            <option value="ml">Malayalam (മലയാളം)</option>
            <option value="ml-en">Malayalam + English</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {mutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
          {savedMessage && (
            <span className="text-xs font-medium text-emerald-700">
              Preferences saved.
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
