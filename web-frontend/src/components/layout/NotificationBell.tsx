'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      setItems([]);
      return;
    }
    setLoading(true);
    api.notifications
      .getFeed(user.id)
      .then((rows) => {
        if (Array.isArray(rows)) setItems(rows);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (!user) return null;

  const unreadCount = items.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await api.notifications.markRead(id, user.id).catch(() => {});
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative flex size-10 items-center justify-center rounded-full border border-seed-line bg-white text-black hover:bg-seed-paper"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-5">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#234638] px-1 text-[10px] font-semibold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-seed-line bg-white p-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-seed-line pb-2">
            <p className="text-sm font-semibold">Notifications</p>
            <button type="button" onClick={() => setOpen(false)} className="text-xs text-seed-muted hover:text-black">
              Close
            </button>
          </div>
          {loading ? (
            <p className="py-6 text-center text-xs text-seed-muted">Loading notifications...</p>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-xs text-seed-muted">No notifications yet.</p>
          ) : (
            <ul className="mt-2 max-h-72 divide-y divide-seed-line overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleMarkRead(item.id)}
                    className={`w-full py-2.5 text-left ${item.read ? 'opacity-65' : 'font-medium'}`}
                  >
                    <p className="text-xs font-semibold text-black">{item.title || 'Update'}</p>
                    <p className="mt-0.5 text-xs text-seed-muted">{item.body || item.message}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
