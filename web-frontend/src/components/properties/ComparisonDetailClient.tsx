'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PageShell } from '@/components/layout/SiteShell';
import Image from '@/components/common/PropertyImage';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { SubscriptionPassCard } from '@/components/services/SubscriptionPassCard';

interface ComparisonDetailClientProps {
  slug: string;
  fallbackItem: any | null;
}

export default function ComparisonDetailClient({ slug, fallbackItem }: ComparisonDetailClientProps) {
  const { user, loading: authLoading } = useAuth();
  const [hasPass, setHasPass] = useState<boolean>(false);
  const [checkingPass, setCheckingPass] = useState<boolean>(true);
  const [liveProp, setLiveProp] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(!fallbackItem);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setHasPass(false);
      setCheckingPass(false);
      return;
    }
    setCheckingPass(true);
    api.subscriptions
      .getStatus()
      .then((res) => setHasPass(Boolean(res?.active)))
      .catch(() => setHasPass(false))
      .finally(() => setCheckingPass(false));
  }, [user, authLoading]);

  useEffect(() => {
    let cancelled = false;
    api.properties
      .getById(slug)
      .then((res) => {
        if (!cancelled && res && res.id) {
          setLiveProp(res);
        }
        if (!cancelled) setLoading(false);
      })
      .catch((err: any) => {
        if (!cancelled) {
          if (!fallbackItem) setError(err?.message || 'Property not found');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug, fallbackItem]);

  if (authLoading || checkingPass || loading) {
    return (
      <PageShell>
        <main className="mx-auto max-w-4xl px-5 py-12 text-sm text-seed-muted">Loading property comparison...</main>
      </PageShell>
    );
  }

  if (!user || !hasPass) {
    return (
      <PageShell>
        <main className="mx-auto max-w-xl px-5 py-12">
          <Link href="/buy" className="mb-6 inline-flex min-h-11 items-center text-sm font-medium underline">
            ← Back to listings
          </Link>
          <SubscriptionPassCard />
        </main>
      </PageShell>
    );
  }

  const item = liveProp || fallbackItem;
  if (!item) {
    return (
      <PageShell>
        <main className="mx-auto max-w-4xl px-5 py-12">
          <Link href="/buy" className="inline-flex min-h-11 items-center text-sm font-medium underline">
            ← Back to listings
          </Link>
          <p className="mt-6 text-base text-red-700">{error || 'Property not found.'}</p>
        </main>
      </PageShell>
    );
  }

  const title = item.title || 'Property';
  const location = item.location || item.city || 'Hyderabad';
  const image = (Array.isArray(item.images) && item.images[0]) || item.image || '';
  const price = item.priceLabel || (item.price ? `₹${Number(item.price).toLocaleString('en-IN')}` : 'Price on request');
  const status = item.status || 'PUBLISHED';
  const details: Array<[string, string]> = liveProp
    ? [
        ['Price', price],
        ['Type', liveProp.propertyType || 'Not provided'],
        ['Listing', liveProp.listingType || 'Not provided'],
        ['Area', liveProp.area ? `${liveProp.area} sq.ft` : 'Not provided'],
        ['Bedrooms', liveProp.bhk ? `${liveProp.bhk} BHK` : 'Not provided'],
        ['Bathrooms', liveProp.bathrooms ? String(liveProp.bathrooms) : 'Not provided'],
        ['Furnishing', liveProp.furnishing || 'Not provided'],
        ['Parking', liveProp.parking ? 'Available' : 'Not available'],
      ]
    : [
        ['Price', price],
        ...Object.entries(item.facts || {}).map(([k, v]) => [k, String(v ?? 'Not provided')] as [string, string]),
      ];

  const amenitiesList: string[] = Array.isArray(liveProp?.amenities)
    ? liveProp.amenities
    : Object.entries(item.amenities || {})
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k);

  return (
    <PageShell>
      <main className="mx-auto max-w-4xl px-5 py-8">
        <Link href="/property/sunridge-residences" className="inline-flex min-h-11 items-center text-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2">
          ← Back to property
        </Link>
        <p className="mt-4 text-sm text-seed-muted">{liveProp ? 'Live listing' : 'Sample listing'} · {status}</p>
        <h1 className="mt-2 text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-base text-seed-muted">{location}</p>
        {image && (
          <div className="relative mt-5 aspect-[2/1] overflow-hidden rounded-2xl bg-stone-200">
            <Image src={image} alt={title} fill sizes="(min-width: 900px) 860px, 100vw" className="object-cover" />
          </div>
        )}
        <h2 className="mb-3 mt-6 text-xl font-medium">Property details</h2>
        <dl className="overflow-hidden rounded-xl border border-seed-line bg-white">
          {details.map(([label, val]) => (
            <div key={label} className="grid grid-cols-2 gap-3 border-b border-seed-line px-4 py-3 text-sm last:border-0">
              <dt className="text-seed-muted">{label}</dt>
              <dd className="font-medium">{val}</dd>
            </div>
          ))}
        </dl>
        {amenitiesList.length > 0 && (
          <>
            <h2 className="mb-3 mt-6 text-xl font-medium">Amenities</h2>
            <div className="flex flex-wrap gap-2">
              {amenitiesList.map((a) => (
                <span key={a} className="rounded-full border border-seed-line bg-white px-3.5 py-1.5 text-xs font-medium">
                  {a}
                </span>
              ))}
            </div>
          </>
        )}
      </main>
    </PageShell>
  );
}
