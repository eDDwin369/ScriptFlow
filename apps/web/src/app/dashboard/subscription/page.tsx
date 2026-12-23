'use client';

import type { EntitlementLimits } from '@scriptflow/shared-types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { apiRequest, ApiClientError } from '@/lib/api';

interface SubscriptionResponse extends EntitlementLimits {
  pricing: {
    monthlyInr: number;
    yearlyInr: number;
  };
}

export default function SubscriptionPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(
    'monthly',
  );
  const [message, setMessage] = useState<string | null>(null);

  const { data: sub, isLoading } = useQuery({
    queryKey: ['subscriptions', 'current'],
    queryFn: () => apiRequest<SubscriptionResponse>('/subscriptions/current'),
  });

  const checkoutMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ checkoutUrl: string | null }>('/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify({ billingCycle }),
      }),
    onSuccess: (res) => {
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else {
        setMessage('Subscription checkout initialized.');
      }
    },
    onError: (err) => {
      setMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to start checkout.',
      );
    },
  });

  if (isLoading) {
    return <p className="text-sm text-zinc-500">Loading subscription...</p>;
  }

  const isPro = sub?.plan === 'pro';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-medium text-zinc-900">
            Subscription &amp; Plans
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Current plan:{' '}
            <span className="font-semibold capitalize text-zinc-900">
              {sub?.plan ?? 'free'}
            </span>
          </p>
        </div>

        <div className="inline-flex rounded-md border border-zinc-200 bg-white p-1 text-xs">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`rounded px-3 py-1.5 font-medium ${
              billingCycle === 'monthly'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`rounded px-3 py-1.5 font-medium ${
              billingCycle === 'yearly'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600'
            }`}
          >
            Yearly (Save 16%)
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {message}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <h2 className="text-lg font-medium text-zinc-900">Free</h2>
          <p className="mt-1 text-xs text-zinc-500">
            For aspiring and solo storytellers
          </p>
          <p className="mt-4 font-serif text-3xl font-medium">₹0</p>
          <ul className="mt-5 space-y-2.5 text-xs text-zinc-700">
            {[
              'Up to 2 active projects',
              'Malayalam & bilingual screenplay editor',
              'IndexedDB offline recovery & cloud autosave',
              'Basic A4 PDF export',
              '30-day version history',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-zinc-900" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-zinc-900 bg-zinc-900 p-6 text-white">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium">Pro</h2>
            <Sparkles className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-1 text-xs text-zinc-300">
            For working screenwriters &amp; production teams
          </p>
          <p className="mt-4 font-serif text-3xl font-medium">
            ₹{billingCycle === 'monthly' ? 149 : 1499}
            <span className="text-sm font-normal text-zinc-300">
              {' '}
              / {billingCycle === 'monthly' ? 'month' : 'year'}
            </span>
          </p>
          <ul className="mt-5 space-y-2.5 text-xs text-zinc-200">
            {[
              'Unlimited active projects',
              'Unlimited version history',
              'Advanced PDF & DOCX export',
              'Custom screenplay templates',
              'Priority support',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-white" />
                {item}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={isPro || checkoutMutation.isPending}
            onClick={() => checkoutMutation.mutate()}
            className="mt-6 w-full rounded-md bg-white py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-60"
          >
            {isPro
              ? 'Current Plan'
              : checkoutMutation.isPending
                ? 'Starting checkout...'
                : 'Upgrade to Pro'}
          </button>
        </div>
      </div>
    </div>
  );
}
