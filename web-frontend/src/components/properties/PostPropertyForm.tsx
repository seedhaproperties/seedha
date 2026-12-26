'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PageShell } from '@/components/layout/SiteShell';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

const CATEGORIES = [
  { id: 'buy', label: 'Buy / Sell' },
  { id: 'rent', label: 'Rent' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'flatmates', label: 'Sharing Flat' },
] as const;

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Independent House', 'Commercial', 'PG / Hostel'];
const FURNISHING_OPTIONS = ['Unfurnished', 'Semi Furnished', 'Fully Furnished'];
const AMENITIES_LIST = ['Lift', 'Power Backup', 'Gym', 'Swimming Pool', '24/7 Security', 'Covered Parking', 'Wi-Fi'];

const inputCls =
  'min-h-12 w-full rounded-xl border border-seed-line bg-white px-4 text-sm text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]';

export default function PostPropertyForm() {
  const { user, loading: authLoading } = useAuth();
  const [listingType, setListingType] = useState<'buy' | 'rent' | 'commercial' | 'flatmates'>('buy');
  const [propertyType, setPropertyType] = useState('Apartment');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Hyderabad');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [areaSqft, setAreaSqft] = useState('');
  const [bhk, setBhk] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [furnishing, setFurnishing] = useState('Semi Furnished');
  const [parking, setParking] = useState(true);
  const [amenities, setAmenities] = useState<string[]>(['Lift', '24/7 Security']);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdProperty, setCreatedProperty] = useState<any | null>(null);

  const toggleAmenity = (item: string) => {
    setAmenities((prev) => (prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          throw new Error(`Unsupported file type: ${file.name}`);
        }
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`File too large (max 10MB): ${file.name}`);
        }
        const res = await api.properties.uploadImage(file);
        if (res?.url) uploadedUrls.push(res.url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
    } catch (err: any) {
      setError(err?.message || 'Image upload failed. Please try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      setError('Please sign in to post a property.');
      return;
    }
    if (!title.trim() || !location.trim() || !price.trim()) {
      setError('Please fill in Property Title, Location, and Price / Rent.');
      return;
    }
    const numericPrice = Number(price.replace(/[^0-9.]/g, ''));
    if (!numericPrice || numericPrice <= 0) {
      setError('Please enter a valid numeric price.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.properties.create({
        title: title.trim(),
        description: description.trim() || `${title.trim()} in ${location.trim()}, ${city.trim()}`,
        listingType: listingType === 'flatmates' ? 'RENT' : listingType.toUpperCase(),
        propertyType: listingType === 'flatmates' ? 'PG / Hostel' : propertyType,
        city: city.trim(),
        location: `${location.trim()}, ${city.trim()}`,
        price: numericPrice,
        priceLabel:
          listingType === 'rent' || listingType === 'flatmates'
            ? `₹${numericPrice.toLocaleString('en-IN')}/month`
            : `₹${numericPrice.toLocaleString('en-IN')}`,
        area: Number(areaSqft) || 1200,
        bhk: Number(bhk) || 2,
        bathrooms: Number(bathrooms) || 2,
        furnishing,
        parking,
        amenities,
        images,
        ownerName: user.name || 'Seedha Owner',
        ownerPhone: user.phone || '9876543210',
      });
      setCreatedProperty(created);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit property. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <main className="bg-seed-paper px-4 py-10 text-black sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-[1040px]">
          <p className="text-sm font-semibold uppercase tracking-[.16em] text-[#355d49]">List with Seedha</p>
          <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] sm:text-4xl">Post a property</h1>
          <p className="mt-2 text-sm text-seed-muted sm:text-base">
            Submit your property details and photos for verification. Approved listings go live across Seedha Web &amp; Mobile.
          </p>

          {!authLoading && !user && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <p className="font-medium">Sign in required</p>
              <p className="mt-1">You need to be signed in to post a property to your account.</p>
              <Link
                href="/login"
                className="mt-3 inline-flex min-h-10 items-center rounded-full bg-[#234638] px-5 text-sm font-semibold text-white hover:bg-[#16382a]"
              >
                Sign in to continue
              </Link>
            </div>
          )}

          {createdProperty ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 shadow-seed-card sm:p-8">
              <p className="text-sm font-semibold text-emerald-700">Submission received</p>
              <h2 className="mt-2 text-2xl font-medium">{createdProperty.title || title}</h2>
              <p className="mt-2 text-sm text-seed-muted">
                Property ID: <span className="font-medium text-black">{createdProperty.id}</span> · Status:{' '}
                <span className="font-medium text-black">{createdProperty.status || 'PENDING'}</span>
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/profile"
                  className="inline-flex min-h-11 items-center rounded-full bg-[#234638] px-6 text-sm font-semibold text-white hover:bg-[#16382a]"
                >
                  View in My Properties
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedProperty(null);
                    setTitle('');
                    setDescription('');
                    setLocation('');
                    setPrice('');
                    setImages([]);
                  }}
                  className="inline-flex min-h-11 items-center rounded-full border border-seed-line px-6 text-sm font-medium hover:bg-seed-paper"
                >
                  Post another property
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 grid gap-6 rounded-2xl border border-seed-line bg-white p-6 shadow-seed-card sm:p-8">
              <div>
                <p className="mb-2 text-sm font-semibold">Category</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setListingType(cat.id)}
                      className={`min-h-11 rounded-xl border px-3 text-sm font-medium transition-colors ${
                        listingType === cat.id
                          ? 'border-[#234638] bg-[#234638] text-white'
                          : 'border-seed-line bg-seed-paper text-black hover:bg-stone-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">
                  Property Title *
                  <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 3 BHK Apartment in Jubilee Hills" className={inputCls} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Property Type
                  <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className={inputCls}>
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="grid gap-1.5 text-sm font-semibold">
                  {listingType === 'rent' || listingType === 'flatmates' ? 'Monthly Rent (₹) *' : 'Expected Price (₹) *'}
                  <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 35000" className={inputCls} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  City *
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Hyderabad" className={inputCls} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Locality / Address *
                  <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Madhapur, HITEC City" className={inputCls} />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <label className="grid gap-1.5 text-sm font-semibold">
                  Built-up Area (sq.ft)
                  <input type="number" value={areaSqft} onChange={(e) => setAreaSqft(e.target.value)} placeholder="1450" className={inputCls} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Bedrooms (BHK)
                  <input type="number" value={bhk} onChange={(e) => setBhk(e.target.value)} className={inputCls} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Bathrooms
                  <input type="number" value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className={inputCls} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Furnishing
                  <select value={furnishing} onChange={(e) => setFurnishing(e.target.value)} className={inputCls}>
                    {FURNISHING_OPTIONS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="grid gap-1.5 text-sm font-semibold">
                Description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe highlights, nearby landmarks, floor, facing, and availability..."
                  className="w-full rounded-xl border border-seed-line bg-white p-4 text-sm text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]"
                />
              </label>

              <div>
                <p className="mb-2 text-sm font-semibold">Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {AMENITIES_LIST.map((item) => {
                    const active = amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleAmenity(item)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                          active ? 'border-[#234638] bg-[#234638] text-white' : 'border-seed-line bg-seed-paper text-black'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setParking((p) => !p)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                      parking ? 'border-[#234638] bg-[#234638] text-white' : 'border-seed-line bg-seed-paper text-black'
                    }`}
                  >
                    Parking: {parking ? 'Available' : 'None'}
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Property Photos</p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="block w-full text-sm text-seed-muted file:mr-4 file:rounded-full file:border-0 file:bg-[#234638] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-[#16382a]"
                />
                {uploading && <p className="mt-2 text-xs text-seed-muted">Uploading images to Cloudinary...</p>}
                {images.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {images.map((url, idx) => (
                      <div key={`${url}_${idx}`} className="relative overflow-hidden rounded-xl border border-seed-line">
                        <img src={url} alt={`Property ${idx + 1}`} className="h-24 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

              <button
                type="submit"
                disabled={submitting || uploading}
                className="min-h-12 rounded-full bg-[#234638] px-6 text-sm font-semibold text-white hover:bg-[#16382a] disabled:opacity-60"
              >
                {submitting ? 'Submitting property...' : 'Submit Property for Review'}
              </button>
            </form>
          )}
        </div>
      </main>
    </PageShell>
  );
}
