'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

export function SubscriptionPassCard() {
  const { user } = useAuth();
  const [active, setActive] = useState(false);
  const [subscription, setSubscription] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setActive(false);
      setSubscription(null);
      return;
    }
    setLoading(true);
    api.subscriptions
      .getStatus()
      .then((res) => {
        setActive(Boolean(res?.active));
        setSubscription(res?.subscription || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleActivate = async () => {
    if (!user) return;
    setError(null);
    setActivating(true);
    try {
      const res = await api.subscriptions.activate({
        planId: 'seedha_property_pass',
        amount: 200,
        gateway: 'in_app',
        paymentTxnId: `pass_web_${Date.now()}`,
      });
      setActive(Boolean(res?.active ?? true));
      setSubscription(res?.subscription || null);
    } catch (err: any) {
      setError(err?.message || 'Unable to activate Seedha Property Pass.');
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="rounded-2xl border border-seed-line bg-white p-6 shadow-seed-card">
      <div className="rounded-xl bg-black p-5 text-white">
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#dce8cd]">One pass · Four features</p>
        <h3 className="mt-2 text-2xl font-medium">Seedha Property Pass</h3>
        <p className="mt-1 text-sm text-neutral-300">Unlock Compare, Chat, Book a Visit, and View Owner Details.</p>
        <p className="mt-4 text-3xl font-medium">
          ₹200 <span className="text-sm font-normal text-neutral-400">one-time · 30 days</span>
        </p>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-seed-muted">Checking subscription status...</p>
      ) : active ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Seedha Property Pass Active</p>
          {subscription?.expiresAt && (
            <p className="mt-1 text-xs">Valid until {new Date(subscription.expiresAt).toLocaleDateString('en-IN')}</p>
          )}
        </div>
      ) : !user ? (
        <Link
          href="/login"
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#234638] px-5 text-sm font-semibold text-white hover:bg-[#16382a]"
        >
          Sign in to unlock pass
        </Link>
      ) : (
        <>
          {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button
            type="button"
            disabled={activating}
            onClick={handleActivate}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#234638] px-5 text-sm font-semibold text-white hover:bg-[#16382a] disabled:opacity-60"
          >
            {activating ? 'Activating...' : 'Unlock Pass · ₹200'}
          </button>
        </>
      )}
    </div>
  );
}
