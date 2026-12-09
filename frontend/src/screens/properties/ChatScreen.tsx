import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  Linking,
  Alert,
  KeyboardAvoidingView,
  Keyboard,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  Phone,
  Home,
  Paperclip,
  Send,
  ShieldCheck,
  CheckCircle2,
  Lock,
  CheckCheck,
  Camera,
  X,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import type { Property } from '../../types';
import { properties } from '../../data/properties';
import { api } from '../../services/api';
import { userSocket } from '../../services/socket';
import { PaymentGatewayModal } from '../../components/PaymentGatewayModal';

let fallbackGuestId = '';
function getOrCreateGuestChatId(): string {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const existing = window.localStorage.getItem('seedha_guest_chat_id');
      if (existing) return existing;
      const generated = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      window.localStorage.setItem('seedha_guest_chat_id', generated);
      return generated;
    } catch {}
  }
  if (!fallbackGuestId) {
    fallbackGuestId = `guest_${Date.now()}`;
  }
  return fallbackGuestId;
}

interface Message {
  id: string;
  text: string;
  from: 'user' | 'owner';
  time: string;
  imageUrl?: string;
  isUploading?: boolean;
  isPaymentPrompt?: boolean;
  paymentAmount?: number;
  paymentStatus?: 'PENDING' | 'COMPLETED';
  paymentTxnId?: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: '1',
    text: 'Hi! I am interested in this property. Can you share more details?',
    from: 'user',
    time: '10:30 AM',
  },
  {
    id: '2',
    text: "Hello! Thank you for your interest. Yes, the property is available. It's a well-maintained space with great amenities.",
    from: 'owner',
    time: '10:32 AM',
  },
  {
    id: '3',
    text: 'Is the price negotiable?',
    from: 'user',
    time: '10:33 AM',
  },
  {
    id: '4',
    text: 'We can discuss. The listed price is our best offer, but we can work out on the furnishing or registration charges.',
    from: 'owner',
    time: '10:35 AM',
  },
  {
    id: '5',
    text: 'You can reserve this property immediately with a Seedha 100% refundable token advance of ₹2,000.',
    from: 'owner',
    time: '10:36 AM',
    isPaymentPrompt: true,
    paymentAmount: 2000,
    paymentStatus: 'PENDING',
  },
];

const getInitials = (name: string): string => {
  const clean = name.replace(/\(.*?\)/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (clean.slice(0, 2) || 'SO').toUpperCase();
};

const QUICK_REPLIES = [
  'Is this still available?',
  'What is the final price?',
  'Can we schedule a visit today?',
  '💳 Pay ₹2,000 Token Advance',
  '🛡️ Verify Owner (₹799)',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const { currentScreen, pop, push, user, isPropertyPaid, markPropertyPaid } = useApp();
  const chatUserId = user?.id || getOrCreateGuestChatId();
  const property = (currentScreen.params?.property as Property) || properties[0];
  const flatmateParam = currentScreen.params?.flatmate as
    | {
        name: string;
        firstName?: string;
        age?: number;
        role?: string;
        gender?: string;
        profession?: string;
        phone?: string;
        email?: string;
        tags?: string[];
        initial?: string;
      }
    | undefined;

  const flowParam = currentScreen.params?.flow as string | undefined;
  const isFlatmateChat =
    flowParam === 'flatmates' ||
    Boolean(flatmateParam) ||
    Boolean(currentScreen.params?.flatmateName) ||
    (property as any).roomType !== undefined ||
    (property.id && property.id.startsWith('fm-'));

  // Flatmate profile details
  const flatmateName =
    flatmateParam?.firstName ||
    flatmateParam?.name?.split(',')[0]?.trim() ||
    (currentScreen.params?.flatmateName as string) ||
    'Rohit';

  const flatmateInitial = flatmateParam?.initial || flatmateName.charAt(0).toUpperCase();
  const flatmatePhone = flatmateParam?.phone || '+91 99175 57138';
  const rawPartnerName = isFlatmateChat ? flatmateName : property.ownerName || 'Rajesh Kumar';
  const chatPartnerName = rawPartnerName.replace(/\(.*?\)/g, '').trim() || rawPartnerName;
  const partnerInitials = isFlatmateChat ? flatmateInitial : getInitials(chatPartnerName);
  const partnerRoleLabel = isFlatmateChat ? 'Flatmate' : 'Owner';

  const ownerAvatar =
    property.ownerAvatar ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&auto=format';

  // Initial messages tailored for flatmate or owner
  const initialChatMessages: Message[] = isFlatmateChat
    ? [
        {
          id: '1',
          text: 'Hi! I am interested in this flatmate listing. Can you share more details?',
          from: 'user',
          time: '10:30 AM',
        },
        {
          id: '2',
          text: `Hello! Thank you for reaching out. Yes, the room is available in our flat. It is a quiet, comfortable space with great roommates.`,
          from: 'owner',
          time: '10:32 AM',
        },
        {
          id: '3',
          text: 'Is the rent negotiable?',
          from: 'user',
          time: '10:33 AM',
        },
        {
          id: '4',
          text: 'We can discuss that when you come over to see the flat and meet us!',
          from: 'owner',
          time: '10:35 AM',
        },
      ]
    : INITIAL_MESSAGES;

  const [messages, setMessages] = useState<Message[]>(initialChatMessages);
  const [inputText, setInputText] = useState('');
  const hasPaidForProperty = isPropertyPaid(property?.id);
  const [isChatUnlocked, setIsChatUnlocked] = useState(() =>
    Boolean(currentScreen.params?.isUnlocked || hasPaidForProperty)
  );
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentData, setPaymentData] = useState<{ amount: number; purpose: string; propertyId?: string }>({
    amount: 99,
    purpose: 'Direct Owner Chat & Contact Unlock',
    propertyId: property.id,
  });
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const scrollViewRef = useRef<any>(null);
  const fileInputRef = useRef<any>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [isPartnerOnline, setIsPartnerOnline] = useState(true);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const typingTimeoutRef = useRef<any>(null);
  const remoteTypingTimeoutRef = useRef<any>(null);

  const availablePropertyPhotos = (property?.images && property.images.length > 0)
    ? property.images
    : [
        property?.image || 'https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?w=800',
        'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
      ];

  // Auto-scroll when keyboard opens or hides
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setIsKeyboardVisible(true);
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 120);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setIsKeyboardVisible(false);
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Check if chat is already unlocked for this property
  useEffect(() => {
    let isMounted = true;
    if (currentScreen.params?.isUnlocked || hasPaidForProperty) {
      setIsChatUnlocked(true);
      return;
    }

    if (property?.id) {
      api.chat
        .getStatus(property.id, chatUserId)
        .then((res) => {
          if (isMounted && res?.isUnlocked) {
            setIsChatUnlocked(true);
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [property?.id, chatUserId, currentScreen.params?.isUnlocked, hasPaidForProperty]);

  // Load chat conversation from backend, join Socket.IO room, and sync updates
  useEffect(() => {
    let isMounted = true;
    if (!property?.id) return;

    const mapBackendMessage = (m: any): Message => ({
      id: m.id,
      text: m.text || m.message || '',
      from: m.senderType === 'OWNER' || m.senderRole === 'OWNER' ? 'owner' : 'user',
      time: new Date(m.createdAt || Date.now()).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
      imageUrl: m.imageUrl || m.photoUrl || m.image,
      isPaymentPrompt: Boolean(m.isPaymentPrompt),
      paymentAmount: m.paymentAmount,
      paymentStatus: m.paymentStatus,
      paymentTxnId: m.paymentTxnId,
    });

    const fetchConversation = async () => {
      try {
        const conv = await api.chat.getConversation(property.id, chatUserId);
        if (!isMounted || !conv) return;
        if (conv.isUnlocked) {
          setIsChatUnlocked(true);
        }
        if (conv.messages && conv.messages.length > 0) {
          const mapped = conv.messages.map(mapBackendMessage);
          setMessages((prev) => {
            if (prev.length === mapped.length && prev[prev.length - 1]?.id === mapped[mapped.length - 1]?.id) {
              return prev;
            }
            return mapped;
          });
        }
      } catch {}
    };

    fetchConversation();
    userSocket.joinChatRoom(property.id, chatUserId);
    const unsubSocket = userSocket.onChatMessage((evt) => {
      if (!isMounted || evt.propertyId !== property.id) return;
      if (evt.isUnlocked) {
        setIsChatUnlocked(true);
      }
      if (evt.message && evt.message.id) {
        const mappedMsg = mapBackendMessage(evt.message);
        setMessages((prev) => {
          if (prev.some((m) => m.id === mappedMsg.id)) return prev;
          return [...prev, mappedMsg];
        });
      }
    });

    const unsubTyping = userSocket.onTyping((evt) => {
      if (!isMounted || evt.propertyId !== property.id || evt.userId === chatUserId) return;
      setIsPartnerTyping(evt.isTyping);
      if (remoteTypingTimeoutRef.current) clearTimeout(remoteTypingTimeoutRef.current);
      if (evt.isTyping) {
        remoteTypingTimeoutRef.current = setTimeout(() => {
          if (isMounted) setIsPartnerTyping(false);
        }, 2800);
      }
    });

    const unsubPresence = userSocket.onPresenceUpdate((evt) => {
      if (!isMounted || !evt.userId) return;
      if (evt.userId === (property as any).ownerId) {
        setIsPartnerOnline(evt.online);
      }
    });

    const pollTimer = setInterval(fetchConversation, 4500);

    return () => {
      isMounted = false;
      unsubSocket();
      unsubTyping();
      unsubPresence();
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (remoteTypingTimeoutRef.current) clearTimeout(remoteTypingTimeoutRef.current);
      userSocket.emitTyping(property.id, chatUserId, false, user?.name || 'Customer');
      userSocket.leaveChatRoom(property.id, chatUserId);
      clearInterval(pollTimer);
    };
  }, [property?.id, chatUserId]);

  const handleCall = () => {
    if (!isChatUnlocked) {
      openPaymentForUnlock();
      return;
    }
    const rawNumber = isFlatmateChat ? flatmatePhone : '+919853424560';
    const cleanNumber = rawNumber.replace(/\s+/g, '');
    Linking.openURL(`tel:${cleanNumber}`).catch(() => {
      Alert.alert('Phone Call', `Calling ${rawNumber}`);
    });
  };

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (readerEvent: any) => {
        const rawData = readerEvent?.target?.result;
        if (typeof rawData !== 'string') {
          resolve('');
          return;
        }
        if (typeof document === 'undefined') {
          resolve(rawData);
          return;
        }
        const img = document.createElement('img');
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const MAX_DIM = 1200;
            let width = img.width;
            let height = img.height;
            if (width > height && width > MAX_DIM) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else if (height > MAX_DIM) {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg', 0.8));
            } else {
              resolve(rawData);
            }
          } catch {
            resolve(rawData);
          }
        };
        img.onerror = () => resolve(rawData);
        img.src = rawData;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const sendPhotoMessage = async (photoUrlOrBase64: string, caption = '') => {
    const tempId = 'photo-' + Date.now();
    const currentTime = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    const pendingMsg: Message = {
      id: tempId,
      text: caption,
      from: 'user',
      time: currentTime,
      imageUrl: photoUrlOrBase64,
      isUploading: true,
    };

    setMessages((prev) => [...prev, pendingMsg]);
    setInputText('');
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      let finalUrl = photoUrlOrBase64;
      // If base64 data, upload to Cloudinary via existing API integration
      if (photoUrlOrBase64.startsWith('data:image')) {
        const uploadRes = await api.uploads.uploadImage({
          imageBase64: photoUrlOrBase64,
          folder: 'seedha-properties/chat',
        });
        if (uploadRes?.url) {
          finalUrl = uploadRes.url;
        }
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, imageUrl: finalUrl, isUploading: false } : m))
      );

      // Send to backend chat API
      const res = await api.chat.send({
        propertyId: property.id,
        userId: chatUserId,
        propertyTitle: property.title,
        text: caption || '📷 Shared a property photo',
        message: caption || '📷 Shared a property photo',
        imageUrl: finalUrl,
        senderName: user?.name || 'Customer',
        senderType: 'USER',
        senderRole: 'CUSTOMER',
        ownerName: property.ownerName,
        ownerPhone: property.ownerPhone,
      });

      if (res?.userMessage?.id) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: res.userMessage.id } : m))
        );
      }

      if (res && res.ownerReply) {
        const replyTime = new Date(res.ownerReply.createdAt || Date.now()).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });

        const ownerReply: Message = {
          id: res.ownerReply.id || (Date.now() + 1).toString(),
          text: res.ownerReply.text || res.ownerReply.message,
          from: 'owner',
          time: replyTime,
          imageUrl: res.ownerReply.imageUrl,
          isPaymentPrompt: res.ownerReply.isPaymentPrompt,
          paymentAmount: res.ownerReply.paymentAmount,
          paymentStatus: res.ownerReply.paymentStatus,
        };
        setMessages((prev) => (prev.some((m) => m.id === ownerReply.id) ? prev : [...prev, ownerReply]));
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, isUploading: false } : m))
      );
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            text: 'Thank you for sharing this photo! I am reviewing it and will get back to you shortly.',
            from: 'owner',
            time: new Date().toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            }),
          },
        ]);
      }, 1000);
    } finally {
      setIsUploadingPhoto(false);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  };

  const handlePickPhoto = () => {
    if (!isChatUnlocked) {
      openPaymentForUnlock();
      return;
    }
    if (Platform.OS === 'web' && fileInputRef.current) {
      fileInputRef.current.click();
      return;
    }
    if (typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.onchange = async (e: any) => {
        const file = e.target?.files?.[0];
        if (file) {
          setIsUploadingPhoto(true);
          const compressed = await compressImage(file);
          if (compressed) {
            await sendPhotoMessage(compressed, inputText.trim());
          }
        }
        setTimeout(() => {
          if (input.parentNode) input.parentNode.removeChild(input);
        }, 1000);
      };
      input.click();
    } else {
      setShowPhotoModal(true);
    }
  };

  const handleAttachment = () => {
    handlePickPhoto();
  };

  const openPaymentForUnlock = () => {
    setActivePromptId('chat-unlock');
    setPaymentData({
      amount: 99,
      purpose: 'Direct Owner Chat & Contact Unlock',
      propertyId: property.id,
    });
    setPaymentModalVisible(true);
  };

  const openPaymentForPrompt = (msgId: string, amount: number = 2000, purpose: string = 'Property Token Advance') => {
    setActivePromptId(msgId);
    setPaymentData({
      amount,
      purpose,
      propertyId: property.id,
    });
    setPaymentModalVisible(true);
  };

  const handlePaymentSuccess = (txn: { transactionId: string; amount: number; purpose: string; gateway: string }) => {
    const confirmTime = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    // ── 1. If this was a Chat Unlock payment ──
    if (activePromptId === 'chat-unlock' || txn.purpose.includes('Unlock') || txn.amount === 99) {
      setIsChatUnlocked(true);
      if (property?.id) {
        markPropertyPaid(property.id);
      }

      const tempUnlockId = `unlock_${Date.now()}`;
      const unlockNotice: Message = {
        id: tempUnlockId,
        text: `[System] Chat unlocked · ₹${txn.amount} paid`,
        from: 'user',
        time: confirmTime,
      };

      setMessages((prev) => [...prev, unlockNotice]);

      // Persist unlock state + system message in backend DB
      api.chat
        .unlock({
          propertyId: property.id,
          userId: chatUserId,
          paymentTxnId: txn.transactionId,
          amount: txn.amount,
          ownerName: property.ownerName,
          ownerPhone: property.ownerPhone,
          senderName: user?.name || 'Customer',
          propertyTitle: property.title,
        })
        .then((res) => {
          if (res?.systemMessage?.id) {
            setMessages((prev) =>
              prev.map((m) => (m.id === tempUnlockId ? { ...m, id: res.systemMessage.id } : m))
            );
          }
        })
        .catch(() => {});

      return;
    }

    // ── 2. In-Chat Token Deposit Payment ──
    if (activePromptId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === activePromptId
            ? { ...m, paymentStatus: 'COMPLETED', paymentTxnId: txn.transactionId }
            : m
        )
      );
      api.chat
        .markPaid({
          propertyId: property.id,
          messageId: activePromptId,
          paymentTxnId: txn.transactionId,
          amount: txn.amount,
          userId: chatUserId,
        })
        .catch(() => {});
    }

    const tempPayMsgId = `pay_${Date.now()}`;
    const successMessage: Message = {
      id: tempPayMsgId,
      text: `✅ Payment of ₹${txn.amount.toLocaleString('en-IN')} for "${txn.purpose}" completed via ${txn.gateway}!\nTransaction ID: ${txn.transactionId}\nFunds held securely in Seedha Escrow.`,
      from: 'user',
      time: confirmTime,
    };

    setMessages((prev) => [...prev, successMessage]);

    // Save payment confirmation in DB
    api.chat
      .send({
        propertyId: property.id,
        userId: chatUserId,
        propertyTitle: property.title,
        text: successMessage.text,
        message: successMessage.text,
        senderName: user?.name || 'Customer',
        senderType: 'USER',
        ownerName: property.ownerName,
        ownerPhone: property.ownerPhone,
      })
      .then((res) => {
        if (res?.userMessage?.id) {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempPayMsgId ? { ...m, id: res.userMessage.id } : m))
          );
        }
      })
      .catch(() => {});
  };

  const handleSend = async (textToSend?: string) => {
    const content = textToSend !== undefined ? textToSend : inputText;
    if (!content.trim()) return;

    // Check if quick reply triggers payment gateway directly
    if (content.includes('Pay ₹2,000 Token Advance')) {
      openPaymentForPrompt('quick-token', 2000, 'Property Token Advance Deposit');
      return;
    }
    if (content.includes('Verify Owner (₹799)')) {
      openPaymentForPrompt('quick-verify', 799, 'Owner Legal Background Verification');
      return;
    }

    // Chat Gating: If chat is not unlocked, trigger unlock payment
    if (!isChatUnlocked) {
      openPaymentForUnlock();
      return;
    }

    const currentTime = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    const tempMsgId = `local_${Date.now()}`;
    const userMessage: Message = {
      id: tempMsgId,
      text: content.trim(),
      from: 'user',
      time: currentTime,
    };

    setMessages((prev) => [...prev, userMessage]);
    if (textToSend === undefined) {
      setInputText('');
    }

    try {
      const res = await api.chat.send({
        propertyId: property.id,
        userId: chatUserId,
        propertyTitle: property.title,
        text: content.trim(),
        message: content.trim(),
        senderName: user?.name || 'Customer',
        senderType: 'USER',
        senderRole: 'CUSTOMER',
        ownerName: property.ownerName,
        ownerPhone: property.ownerPhone,
      });

      if (res?.userMessage?.id) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempMsgId ? { ...m, id: res.userMessage.id } : m))
        );
      }

      if (res && res.ownerReply) {
        const replyTime = new Date(res.ownerReply.createdAt || Date.now()).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });

        const ownerReply: Message = {
          id: res.ownerReply.id || (Date.now() + 1).toString(),
          text: res.ownerReply.text || res.ownerReply.message,
          from: 'owner',
          time: replyTime,
          isPaymentPrompt: res.ownerReply.isPaymentPrompt,
          paymentAmount: res.ownerReply.paymentAmount,
          paymentStatus: res.ownerReply.paymentStatus,
        };
        setMessages((prev) => (prev.some((m) => m.id === ownerReply.id) ? prev : [...prev, ownerReply]));
      }
    } catch {
      // Offline fallback simulation
      setTimeout(() => {
        const replyTime = new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });

        const replies = isFlatmateChat
          ? [
              `Sounds good! Happy to show you around the room and apartment.`,
              `Sure thing, feel free to drop by anytime this weekend!`,
              `Yes, all amenities including high-speed internet and washing machine are included.`,
            ]
          : [
              'Sure, let me check the schedule and get back to you shortly.',
              'Yes, you can schedule a physical site visit anytime between 10 AM to 6 PM.',
              'We can certainly discuss that during a property visit.',
            ];
        const randomReply = replies[Math.floor(Math.random() * replies.length)];

        const ownerReply: Message = {
          id: (Date.now() + 1).toString(),
          text: randomReply,
          from: 'owner',
          time: replyTime,
        };

        setMessages((prev) => [...prev, ownerReply]);
      }, 1000);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View style={styles.container}>
        {/* ── 1. Dark Monochrome Header ── */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={pop}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.4} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerPartnerRow}
            onPress={() => push({ name: 'propertyDetail', params: { property } })}
            activeOpacity={0.8}
          >
            <View style={styles.headerInitialsCircle}>
              <Text style={styles.headerInitialsText}>{partnerInitials}</Text>
            </View>

            <View style={styles.headerInfoCol}>
              <Text style={styles.headerOwnerName} numberOfLines={1}>
                {chatPartnerName}
              </Text>
              <View style={styles.headerStatusRow}>
                <View
                  style={[
                    styles.headerOnlineDot,
                    !isPartnerOnline && !isPartnerTyping && { backgroundColor: '#6B7280' },
                  ]}
                />
                <Text style={styles.headerOnlineStatus}>
                  {isPartnerTyping
                    ? 'Typing...'
                    : `${partnerRoleLabel} · ${isPartnerOnline ? 'online' : 'offline'}`}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleCall}
            style={styles.callBtn}
            activeOpacity={0.75}
          >
            <Phone size={17} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* ── 2. Scrollable Chat Body ── */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd({ animated: true })
          }
        >
          {/* Shared Property Card at Top */}
          <TouchableOpacity
            style={styles.propertyCard}
            onPress={() => push({ name: 'propertyDetail', params: { property } })}
            activeOpacity={0.9}
          >
            <View style={styles.propertyIconBox}>
              <Home size={22} color="#111827" strokeWidth={1.8} />
            </View>
            <View style={styles.propertyDetailsCol}>
              <Text style={styles.propertyTitle} numberOfLines={1}>
                {property.title}
              </Text>
              <Text style={styles.propertyLocationText} numberOfLines={2}>
                {property.location} · {property.bedrooms || 3} bed · {property.bathrooms || 2} bath · {property.area || 1450} sq ft
              </Text>
              <Text style={styles.propertyPriceText}>
                {property.priceLabel || `₹${(property.price || 0).toLocaleString('en-IN')}`}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Messages Stream */}
          {messages.map((msg) => {
            const isUser = msg.from === 'user';
            const isSystemMessage =
              msg.text.startsWith('[System]') ||
              msg.text.includes('Direct Owner Chat Unlocked') ||
              msg.text.includes('unlocked direct real-time chat');

            // ── Centered System Notice Pill ──
            if (isSystemMessage) {
              const cleanText = msg.text.includes('unlocked direct real-time chat')
                ? 'Chat unlocked · ₹99 paid'
                : msg.text
                    .replace(/^\[System\]\s*/i, '')
                    .replace(/[\r\n]+/g, ' ');
              return (
                <View key={msg.id} style={styles.systemPillContainer}>
                  <View style={styles.systemPill}>
                    <ShieldCheck size={13} color="#111827" strokeWidth={2.2} style={{ marginRight: 6 }} />
                    <Text style={styles.systemPillText}>{cleanText}</Text>
                  </View>
                </View>
              );
            }

            return (
              <View
                key={msg.id}
                style={[
                  styles.messageRow,
                  isUser ? styles.userMessageRow : styles.ownerMessageRow,
                ]}
              >
                {/* Clean Monochrome Chat Bubble */}
                <View
                  style={[
                    styles.messageBubble,
                    isUser ? styles.userBubble : styles.ownerBubble,
                    msg.imageUrl ? { padding: 6 } : undefined,
                  ]}
                >
                  {/* Photo inside chat message */}
                  {Boolean(msg.imageUrl) && (
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => setPreviewImage(msg.imageUrl || null)}
                      style={styles.chatImageWrap}
                    >
                      <Image
                        source={{ uri: msg.imageUrl }}
                        style={styles.chatBubbleImage}
                        resizeMode="cover"
                      />
                      {msg.isUploading && (
                        <View style={styles.imageUploadingOverlay}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                          <Text style={styles.uploadingText}>Sending photo...</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                  {Boolean(msg.text) && (
                    <Text
                      style={[
                        styles.messageText,
                        isUser ? styles.userMessageText : styles.ownerMessageText,
                        msg.imageUrl ? { paddingHorizontal: 6, paddingTop: 4 } : undefined,
                      ]}
                    >
                      {msg.text}
                    </Text>
                  )}

                  {/* In-Chat Payment Prompt Card (Seedha 100% Refundable Escrow) */}
                  {msg.isPaymentPrompt && (
                    <View style={styles.promptCard}>
                      <View style={styles.promptHeader}>
                        <ShieldCheck size={14} color="#111827" strokeWidth={2.2} />
                        <Text style={styles.promptHeaderText}>SEEDHA 100% REFUNDABLE ESCROW</Text>
                      </View>
                      <View style={styles.promptAmountRow}>
                        <Text style={styles.promptAmountLabel}>Required token</Text>
                        <Text style={styles.promptAmountValue}>
                          ₹{(msg.paymentAmount || 2000).toLocaleString('en-IN')}
                        </Text>
                      </View>
                      {msg.paymentStatus === 'COMPLETED' ? (
                        <View style={styles.promptPaidBadge}>
                          <CheckCircle2 size={16} color="#111827" />
                          <Text style={styles.promptPaidText}>Payment Verified & Held in Escrow</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.promptPayBtn}
                          onPress={() =>
                            openPaymentForPrompt(
                              msg.id,
                              msg.paymentAmount || 2000,
                              `Token Advance for ${property.title}`
                            )
                          }
                          activeOpacity={0.85}
                        >
                          <Text style={styles.promptPayBtnText}>
                            Pay ₹{(msg.paymentAmount || 2000).toLocaleString('en-IN')} now
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}

                  {/* Bottom Meta Row inside bubble: Time + Checks */}
                  <View
                    style={[
                      styles.bubbleMetaRow,
                      !isUser && { justifyContent: 'flex-start', alignSelf: 'flex-start' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleTimeText,
                        isUser ? styles.userTimeText : styles.ownerTimeText,
                      ]}
                    >
                      {msg.time}
                    </Text>
                    {isUser && (
                      <CheckCheck size={14} color="#6B7280" strokeWidth={2.2} style={styles.checkIcon} />
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* ── 3. Floating Dark Lock Card (when locked) ── */}
        {!isChatUnlocked && (
          <View style={styles.unlockBanner}>
            <View style={styles.unlockLeft}>
              <View style={styles.lockCircle}>
                <Lock size={16} color="#0D0E12" strokeWidth={2.2} />
              </View>
              <View style={styles.unlockTextCol}>
                <Text style={styles.unlockTitle}>Direct owner chat locked</Text>
                <Text style={styles.unlockSubtitle}>One-time ₹99 for real-time chat</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.unlockPayBtn}
              onPress={openPaymentForUnlock}
              activeOpacity={0.85}
            >
              <Text style={styles.unlockPayBtnText}>Unlock ₹99</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── 4. Quick Replies Carousel ── */}
        <View style={styles.quickRepliesContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickRepliesScroll}
            keyboardShouldPersistTaps="handled"
          >
            {QUICK_REPLIES.map((reply) => (
              <TouchableOpacity
                key={reply}
                style={styles.quickReplyPill}
                onPress={() => handleSend(reply)}
                activeOpacity={0.75}
              >
                <Text style={styles.quickReplyText}>{reply}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── 5. Floating Monochrome Bottom Input Bar ── */}
        <View
          style={[
            styles.inputBar,
            { paddingBottom: isKeyboardVisible ? 10 : Math.max(insets.bottom, 10) },
          ]}
        >
          {/* White Input Capsule */}
          <View style={styles.inputPillContainer}>
            {isChatUnlocked ? (
              <>
                <TextInput
                  style={[
                    styles.textInput,
                    { maxHeight: 110 },
                    Platform.select({
                      web: { outlineWidth: 0 } as any,
                    }),
                  ]}
                  placeholder="Type a message..."
                  placeholderTextColor="#9CA3AF"
                  value={inputText}
                  onChangeText={(txt) => {
                    setInputText(txt);
                    if (property?.id) {
                      userSocket.emitTyping(property.id, chatUserId, txt.trim().length > 0, user?.name || 'Customer');
                      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                      if (txt.trim().length > 0) {
                        typingTimeoutRef.current = setTimeout(() => {
                          userSocket.emitTyping(property.id, chatUserId, false, user?.name || 'Customer');
                        }, 1500);
                      }
                    }
                  }}
                  multiline
                  onFocus={() => {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                  onSubmitEditing={() => handleSend()}
                  returnKeyType="default"
                />

                {/* Photo / Camera upload buttons */}
                <TouchableOpacity
                  style={styles.inputInnerIconBtn}
                  onPress={handlePickPhoto}
                  activeOpacity={0.7}
                >
                  <Camera size={19} color="#6B7280" strokeWidth={2} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.inputInnerIconBtn}
                  onPress={() => setShowPhotoModal(true)}
                  activeOpacity={0.7}
                >
                  <Paperclip size={19} color="#6B7280" strokeWidth={2} />
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={styles.lockedInputTouchable}
                onPress={openPaymentForUnlock}
                activeOpacity={0.8}
              >
                <Lock size={15} color="#6B7280" strokeWidth={2} style={{ marginRight: 8 }} />
                <Text style={styles.lockedInputPlaceholder} numberOfLines={1}>
                  Unlock for ₹99 to chat in real time
                </Text>
              </TouchableOpacity>
            )}

            {Platform.OS === 'web' && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={async (e: any) => {
                  const file = e.target?.files?.[0];
                  if (file) {
                    setIsUploadingPhoto(true);
                    const compressed = await compressImage(file);
                    if (compressed) {
                      await sendPhotoMessage(compressed, inputText.trim());
                    }
                  }
                  if (e.target) e.target.value = '';
                }}
              />
            )}
          </View>

          {/* Circular Dark Action Button (Lock when locked, Send when unlocked) */}
          <TouchableOpacity
            style={styles.actionCircleBtn}
            onPress={() => (isChatUnlocked ? handleSend() : openPaymentForUnlock())}
            activeOpacity={0.85}
          >
            {isChatUnlocked ? (
              <Send size={18} color="#FFFFFF" strokeWidth={2.2} />
            ) : (
              <Lock size={17} color="#FFFFFF" strokeWidth={2.2} />
            )}
          </TouchableOpacity>
        </View>

        {/* ── Photo Selection & Property Photos Modal ── */}
        <Modal
          visible={showPhotoModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPhotoModal(false)}
        >
          <TouchableOpacity
            style={styles.photoModalBackdrop}
            activeOpacity={1}
            onPress={() => setShowPhotoModal(false)}
          >
            <View style={styles.photoModalContent} onStartShouldSetResponder={() => true}>
              <View style={styles.photoModalHeader}>
                <Text style={styles.photoModalTitle}>Share Property Photos</Text>
                <TouchableOpacity onPress={() => setShowPhotoModal(false)} style={styles.photoModalCloseBtn}>
                  <X size={18} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Action Buttons: Choose from Device */}
              <TouchableOpacity
                style={styles.deviceUploadBtn}
                onPress={() => {
                  setShowPhotoModal(false);
                  setTimeout(() => handlePickPhoto(), 200);
                }}
                activeOpacity={0.85}
              >
                <Camera size={18} color="#FFFFFF" />
                <Text style={styles.deviceUploadBtnText}>Upload Photo from Device / Camera</Text>
              </TouchableOpacity>

              <Text style={styles.orSelectLabel}>Or select from this property's photos:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.samplePhotosScroll}>
                {availablePropertyPhotos.map((url, idx) => (
                  <TouchableOpacity
                    key={`prop-photo-${idx}`}
                    style={styles.samplePhotoCard}
                    activeOpacity={0.85}
                    onPress={() => {
                      setShowPhotoModal(false);
                      sendPhotoMessage(url, `Property Photo #${idx + 1}`);
                    }}
                  >
                    <Image source={{ uri: url }} style={styles.samplePhotoImg} resizeMode="cover" />
                    <View style={styles.samplePhotoBadge}>
                      <Text style={styles.samplePhotoBadgeText}>Photo {idx + 1}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* ── Fullscreen Photo Preview Modal ── */}
        <Modal
          visible={Boolean(previewImage)}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewImage(null)}
        >
          <View style={styles.previewBackdrop}>
            <TouchableOpacity
              style={styles.previewCloseBtn}
              onPress={() => setPreviewImage(null)}
              activeOpacity={0.8}
            >
              <X size={24} color="#FFFFFF" />
            </TouchableOpacity>
            {previewImage && (
              <Image
                source={{ uri: previewImage }}
                style={styles.previewFullImage}
                resizeMode="contain"
              />
            )}
          </View>
        </Modal>

        {/* Payment Gateway Modal with Terms & Conditions */}
        <PaymentGatewayModal
          visible={paymentModalVisible}
          amount={paymentData.amount}
          purpose={paymentData.purpose}
          propertyId={paymentData.propertyId}
          onClose={() => setPaymentModalVisible(false)}
          onSuccess={handlePaymentSuccess}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },

  /* ── Dark Monochrome Header ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: '#0D0E12',
    zIndex: 10,
  },
  backBtn: {
    padding: 6,
    marginRight: 4,
  },
  headerPartnerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerInitialsCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1B1D24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerInitialsText: {
    color: '#FFFFFF',
    fontWeight: '500',
    fontSize: 13.5,
    letterSpacing: 0.4,
  },
  headerInfoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  headerOwnerName: {
    fontSize: 15.5,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  headerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 5,
  },
  headerOnlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D4D4D8',
  },
  headerOnlineStatus: {
    fontSize: 12,
    color: '#A1A1AA',
    fontWeight: '500',
  },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1F2128',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  /* ── Chat Scroll ── */
  chatScroll: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  chatScrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
  },

  /* ── Shared Property Card at Top ── */
  propertyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#ECEEF2',
  },
  propertyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#F1F2F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  propertyDetailsCol: {
    flex: 1,
    marginLeft: 12,
  },
  propertyTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 3,
  },
  propertyLocationText: {
    fontSize: 11.5,
    color: '#6B7280',
    lineHeight: 16,
    marginBottom: 5,
  },
  propertyPriceText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },

  /* ── Messages Stream ── */
  messageRow: {
    flexDirection: 'row',
    marginVertical: 5,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  ownerMessageRow: {
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },

  /* ── Monochrome Message Bubbles ── */
  messageBubble: {
    maxWidth: '84%',
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 9,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: '#E9EBEF',
    borderBottomRightRadius: 4,
    alignSelf: 'flex-end',
  },
  ownerBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#ECEEF2',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#111827',
  },
  ownerMessageText: {
    color: '#111827',
  },

  /* ── Bubble Meta Row (Time + Checks) ── */
  bubbleMetaRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 5,
    alignSelf: 'flex-end',
  },
  bubbleTimeText: {
    fontSize: 11,
    color: '#6B7280',
  },
  userTimeText: {
    color: '#6B7280',
  },
  ownerTimeText: {
    color: '#6B7280',
  },
  checkIcon: {
    marginLeft: 4,
  },

  /* ── Centered System Notice Pill ── */
  systemPillContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  systemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    maxWidth: '90%',
  },
  systemPillText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
    lineHeight: 16,
    flexShrink: 1,
  },

  /* ── In-Chat Escrow Prompt Card ── */
  promptCard: {
    marginTop: 10,
    backgroundColor: '#F8F9FB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 14,
  },
  promptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  promptHeaderText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#111827',
    letterSpacing: 0.5,
  },
  promptAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  promptAmountLabel: {
    fontSize: 12.5,
    color: '#6B7280',
    fontWeight: '500',
  },
  promptAmountValue: {
    fontSize: 20,
    fontWeight: '500',
    color: '#111827',
  },
  promptPayBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D0E12',
    paddingVertical: 12,
    borderRadius: 12,
  },
  promptPayBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  promptPaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECEEF2',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  promptPaidText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#111827',
  },

  /* ── Floating Dark Lock Card ── */
  unlockBanner: {
    backgroundColor: '#0D0E12',
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 6,
  },
  unlockLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  lockCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockTextCol: {
    marginLeft: 10,
    flex: 1,
  },
  unlockTitle: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  unlockSubtitle: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
    lineHeight: 15,
  },
  unlockPayBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockPayBtnText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#0D0E12',
  },

  /* ── Quick Replies ── */
  quickRepliesContainer: {
    paddingVertical: 6,
    backgroundColor: '#F4F5F7',
  },
  quickRepliesScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickReplyPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickReplyText: {
    fontSize: 12.5,
    color: '#111827',
    fontWeight: '500',
  },

  /* ── Floating Bottom Input Bar ── */
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F5F7',
    paddingHorizontal: 12,
    paddingTop: 6,
    gap: 8,
  },
  inputPillContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 14,
    minHeight: 46,
    maxHeight: 110,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  inputInnerIconBtn: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#111827',
    paddingVertical: 10,
    paddingRight: 6,
  },
  lockedInputTouchable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  lockedInputPlaceholder: {
    fontSize: 13,
    color: '#6B7280',
    flexShrink: 1,
  },
  actionCircleBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#0D0E12',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Chat Photo Message & Upload Styles ── */
  chatImageWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 4,
  },
  chatBubbleImage: {
    width: 220,
    height: 165,
    borderRadius: 10,
    backgroundColor: '#CBD5E1',
  },
  imageUploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  uploadingText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 6,
  },

  /* ── Photo Selector Bottom Sheet Modal ── */
  photoModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  photoModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  photoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  photoModalTitle: {
    fontSize: 17,
    fontWeight: '500',
    color: '#0F172A',
  },
  photoModalCloseBtn: {
    padding: 6,
  },
  deviceUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D0E12',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  deviceUploadBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
  orSelectLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 12,
  },
  samplePhotosScroll: {
    flexDirection: 'row',
    gap: 12,
  },
  samplePhotoCard: {
    width: 100,
    height: 100,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    marginRight: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  samplePhotoImg: {
    width: '100%',
    height: '100%',
  },
  samplePhotoBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 4,
    paddingVertical: 2,
    alignItems: 'center',
  },
  samplePhotoBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '500',
  },

  /* ── Fullscreen Image Preview Modal ── */
  previewBackdrop: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCloseBtn: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  previewFullImage: {
    width: '92%',
    height: '80%',
  },
});
