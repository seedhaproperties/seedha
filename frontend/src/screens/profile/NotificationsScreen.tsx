import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ChevronLeft,
  MessageSquare,
  Calendar,
  Building2,
  Landmark,
  CheckCircle2,
  Bell,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { api, isDummyNotification } from '../../services/api';
import { userSocket } from '../../services/socket';

export interface NotificationItem {
  id: string;
  type: 'message' | 'visit' | 'property' | 'loan' | 'verified';
  title: string;
  body: string;
  time: string;
  unread: boolean;
  screen?: string;
  params?: any;
  createdAt?: string | Date;
}

const READ_STORAGE_KEY = 'seedha_read_notifications';


function getLocalReadIds(): Set<string> {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(READ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {}
  }
  return new Set();
}

async function getLocalReadIdsAsync(): Promise<Set<string>> {
  if (typeof window !== 'undefined' && window.localStorage) {
    return getLocalReadIds();
  }
  try {
    const raw = await AsyncStorage.getItem(READ_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {}
  return new Set();
}

function persistLocalReadIds(ids: Set<string>) {
  const payload = JSON.stringify(Array.from(ids).slice(-200));
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, payload);
    } catch {}
    return;
  }
  AsyncStorage.setItem(READ_STORAGE_KEY, payload).catch(() => {});
}

export default function NotificationsScreen() {
  const { pop, push, setTab, user, token, setNotificationsCount } = useApp();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const syncUnreadCount = useCallback(
    (items: NotificationItem[]) => {
      const count = items.filter((n) => n.unread).length;
      setNotificationsCount(count);
    },
    [setNotificationsCount],
  );

  const fetchNotifications = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      try {
        const res: any = await api.notifications.getUserNotifications(user?.id);
        const list = Array.isArray(res) ? res : res?.data || [];
        const localRead = getLocalReadIds();
        const realItems: NotificationItem[] = Array.isArray(list)
          ? list
              .filter((item: any) => !isDummyNotification(item))
              .map((item: any) => ({
                id: String(item.id),
                type: item.type || 'property',
                title: item.title || 'Notification',
                body: item.body || '',
                time: item.time || 'Recent',
                unread: localRead.has(String(item.id)) ? false : Boolean(item.unread),
                screen: item.screen,
                params: item.params,
                createdAt: item.createdAt,
              }))
          : [];

        setNotifications(realItems);
        syncUnreadCount(realItems);
      } catch (err: any) {
        console.warn('[Notifications] Failed loading live feed:', err?.message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user?.id, syncUnreadCount],
  );

  useEffect(() => {
    let isMounted = true;
    fetchNotifications();

    // Real-time Socket.IO updates for live notifications
    userSocket.connect(user?.id, token || undefined);

    const unsubNotif = userSocket.onNotification((evt) => {
      if (!isMounted || isDummyNotification(evt)) return;
      const incoming: NotificationItem = {
        id: evt.id,
        type: evt.type || 'property',
        title: evt.title,
        body: evt.body,
        time: evt.time || 'Just now',
        unread: evt.unread !== false,
        screen: evt.screen,
        params: evt.params,
        createdAt: evt.createdAt,
      };
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        const next = [incoming, ...prev];
        syncUnreadCount(next);
        return next;
      });
    });

    const unsubStatus = userSocket.onStatusUpdated((evt) => {
      if (!isMounted || isDummyNotification(evt)) return;
      const item: NotificationItem = {
        id: evt.eventId || `status_${evt.propertyId}_${Date.now()}`,
        type: evt.status === 'PUBLISHED' || evt.verified ? 'verified' : 'property',
        title: evt.status === 'PUBLISHED' ? 'Property Approved & Live' : `Property ${evt.status}`,
        body: evt.message || `${evt.title} status updated to ${evt.status}.`,
        time: 'Just now',
        unread: true,
        screen: 'propertyDetail',
        params: { id: evt.propertyId },
        createdAt: evt.timestamp,
      };
      setNotifications((prev) => {
        if (prev.some((n) => n.id === item.id)) return prev;
        const next = [item, ...prev];
        syncUnreadCount(next);
        return next;
      });
    });

    const unsubChat = userSocket.onChatMessage((evt) => {
      if (!isMounted || !evt.message || evt.message.from !== 'owner') return;
      const item: NotificationItem = {
        id: `live_chat_${evt.message.id || Date.now()}`,
        type: 'message',
        title: `Message from ${evt.message.senderName || 'Property Owner'}`,
        body: evt.message.text || '📷 Shared a photo',
        time: 'Just now',
        unread: true,
        screen: 'chat',
        params: { property: { id: evt.propertyId, ownerName: evt.message.senderName } },
        createdAt: evt.timestamp,
      };
      setNotifications((prev) => {
        if (prev.some((n) => n.id === item.id)) return prev;
        const next = [item, ...prev];
        syncUnreadCount(next);
        return next;
      });
    });

    return () => {
      isMounted = false;
      unsubNotif();
      unsubStatus();
      unsubChat();
    };
  }, [user?.id, token, fetchNotifications, syncUnreadCount]);

  const markAllRead = () => {
    const ids = notifications.map((n) => n.id);
    const localRead = getLocalReadIds();
    ids.forEach((id) => localRead.add(id));
    persistLocalReadIds(localRead);

    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, unread: false }));
      syncUnreadCount(next);
      return next;
    });

    api.notifications.markAllRead(ids, user?.id).catch(() => {});
  };

  const handleNotificationPress = (item: NotificationItem) => {
    const localRead = getLocalReadIds();
    localRead.add(item.id);
    persistLocalReadIds(localRead);

    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n));
      syncUnreadCount(next);
      return next;
    });

    api.notifications.markRead(item.id, user?.id).catch(() => {});

    if (item.screen) {
      push({ name: item.screen as any, params: item.params });
    }
  };

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'message':
        return <MessageSquare size={16} color="#64748B" strokeWidth={2.2} />;
      case 'visit':
        return <Calendar size={16} color="#10B981" strokeWidth={2.2} />;
      case 'property':
        return <Building2 size={16} color="#8B5CF6" strokeWidth={2.2} />;
      case 'loan':
        return <Landmark size={16} color="#D97706" strokeWidth={2.2} />;
      case 'verified':
        return <CheckCircle2 size={16} color="#10B981" strokeWidth={2.2} />;
    }
  };

  const getIconBg = (type: NotificationItem['type']) => {
    switch (type) {
      case 'message':
        return '#F1F5F9';
      case 'visit':
        return '#DCFCE7';
      case 'property':
        return '#EDE9FE';
      case 'loan':
        return '#FEF3C7';
      case 'verified':
        return '#DCFCE7';
    }
  };

  const newItems = notifications.filter((n) => n.unread);
  const earlierItems = notifications.filter((n) => !n.unread);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (pop) pop();
              else setTab('home');
            }}
            activeOpacity={0.8}
          >
            <ChevronLeft size={20} color="#1E293B" strokeWidth={2.4} />
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Notifications</Text>
          </View>

          <View style={{ width: 40 }} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              fetchNotifications(true);
            }}
            tintColor="#0F172A"
          />
        }
      >
        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="small" color="#0F172A" />
            <Text style={styles.emptySubtitle}>Loading real-time notifications...</Text>
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.centerState}>
            <View style={styles.emptyIconCircle}>
              <Bell size={24} color="#64748B" strokeWidth={2} />
            </View>
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptySubtitle}>
              Real-time alerts for your property approvals, site visits, chat replies, and payments will appear here.
            </Text>
          </View>
        ) : (
          <>
            {/* NEW SECTION */}
            {newItems.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeading}>NEW · {newItems.length}</Text>
                <View style={styles.cardsList}>
                  {newItems.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.card}
                      onPress={() => handleNotificationPress(item)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.iconBox, { backgroundColor: getIconBg(item.type) }]}>
                        {getIcon(item.type)}
                      </View>
                      <View style={styles.cardTextCol}>
                        <Text style={styles.cardTitle}>{item.title}</Text>
                        <Text style={styles.cardBody}>{item.body}</Text>
                        <Text style={styles.cardTime}>{item.time}</Text>
                      </View>
                      <View style={styles.unreadDot} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* EARLIER SECTION */}
            {earlierItems.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeading}>EARLIER</Text>
                <View style={styles.cardsList}>
                  {earlierItems.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.card}
                      onPress={() => handleNotificationPress(item)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.iconBox, { backgroundColor: getIconBg(item.type) }]}>
                        {getIcon(item.type)}
                      </View>
                      <View style={styles.cardTextCol}>
                        <Text style={styles.cardTitleRead}>{item.title}</Text>
                        <Text style={styles.cardBody}>{item.body}</Text>
                        <Text style={styles.cardTime}>{item.time}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F5',
  },
  header: {
    backgroundColor: '#F7F7F5',
    paddingTop: 10,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EAEAE7',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#EAEAE7',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#111827',
    letterSpacing: -0.3,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#234638',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#EDF2E8',
  },
  liveText: {
    fontSize: 9,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  scrollArea: {
    flex: 1,
  },
  scrollInner: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 20,
    flexGrow: 1,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 72,
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
  section: {
    gap: 10,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  cardsList: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardTextCol: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  cardTitleRead: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155',
  },
  cardBody: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  cardTime: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#0F172A',
    marginLeft: 8,
    marginTop: 6,
  },
});
