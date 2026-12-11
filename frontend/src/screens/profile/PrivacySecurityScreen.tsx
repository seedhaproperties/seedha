import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Platform,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  ChevronLeft,
  ChevronRight,
  Shield,
  Lock,
  Smartphone,
  Laptop,
  LogOut,
  FileText,
  Trash2,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';

export default function PrivacySecurityScreen() {
  const { pop, setTab, signOut } = useApp();

  const [loginAlerts, setLoginAlerts] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem('seedha_login_alerts') !== 'false';
    }
    return true;
  });
  const [activePolicy, setActivePolicy] = useState<'terms' | 'privacy' | 'refund' | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const handleToggleLoginAlerts = (val: boolean) => {
    setLoginAlerts(val);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('seedha_login_alerts', String(val));
      } catch {}
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Required', 'Please enter your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }
    try {
      setChangingPassword(true);
      const token =
        (typeof window !== 'undefined' && window.localStorage?.getItem('seedha_token')) || '';
      const baseUrl =
        process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
      const res = await fetch(`${baseUrl}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        Alert.alert('Error', data?.message || 'Failed to update password.');
        return;
      }
      setShowChangePassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', 'Your password has been updated.');
    } catch {
      Alert.alert('Error', 'Unable to reach server. Please try again.');
    } finally {
      setChangingPassword(false);
    }
  };
  const [sessions, setSessions] = useState([
    {
      id: 's-1',
      device: 'This device · Chrome on Android',
      location: 'Hyderabad, IN · Active now',
      isCurrent: true,
    },
    {
      id: 's-2',
      device: 'MacBook Air · Safari',
      location: 'Hyderabad, IN · 2 days ago',
      isCurrent: false,
    },
  ]);

  const handleTerminateSession = (id: string, device: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Log out of ${device}?`)) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
      }
      return;
    }
    Alert.alert('Terminate Session', `Log out of ${device}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          setSessions((prev) => prev.filter((s) => s.id !== id));
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to permanently delete your account and all associated listings? This action cannot be undone.')) {
        signOut();
        setTab('home');
      }
      return;
    }
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your account and all associated listings? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: () => {
            signOut();
            setTab('home');
          },
        },
      ]
    );
  };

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
              else setTab('profile');
            }}
            activeOpacity={0.8}
          >
            <ChevronLeft size={20} color="#1E293B" strokeWidth={2.4} />
          </TouchableOpacity>

          <View style={styles.headerTitles}>
            <Text style={styles.pageTitle}>Privacy & Security</Text>
            <Text style={styles.subtitle}>2FA, active sessions & data</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}
      >
        {/* Security Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Shield size={16} color="#1E293B" strokeWidth={2.2} />
            <Text style={styles.sectionHeading}>Security</Text>
          </View>

          {/* Login alerts */}
          <View style={styles.prefRow}>
            <View style={styles.prefTextCol}>
              <Text style={styles.prefTitle}>Login alerts</Text>
              <Text style={styles.prefSub}>Notify me about new sign-ins</Text>
            </View>
            <Switch
              value={loginAlerts}
              onValueChange={handleToggleLoginAlerts}
              trackColor={{ false: '#E2E8F0', true: '#0F172A' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Change password */}
          <View style={[styles.prefRow, { borderBottomWidth: 0 }]}>
            <View style={styles.lockRow}>
              <Lock size={15} color="#64748B" strokeWidth={2.2} />
              <Text style={styles.prefTitle}>Change password</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowChangePassword(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.updateLink}>Update</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Active sessions */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Active sessions</Text>

          <View style={styles.sessionsList}>
            {sessions.map((s) => (
              <View key={s.id} style={styles.sessionItem}>
                <View style={styles.deviceIconBox}>
                  {s.isCurrent ? (
                    <Smartphone size={17} color="#64748B" strokeWidth={2} />
                  ) : (
                    <Laptop size={17} color="#64748B" strokeWidth={2} />
                  )}
                </View>

                <View style={styles.sessionTextCol}>
                  <Text style={styles.sessionDevice}>{s.device}</Text>
                  <Text style={styles.sessionLoc}>{s.location}</Text>
                </View>

                {!s.isCurrent && (
                  <TouchableOpacity
                    style={styles.logoutBtn}
                    onPress={() => handleTerminateSession(s.id, s.device)}
                    activeOpacity={0.8}
                  >
                    <LogOut size={15} color="#EF4444" strokeWidth={2.2} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Legal & about */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <FileText size={16} color="#1E293B" strokeWidth={2.2} />
            <Text style={styles.sectionHeading}>Legal & about</Text>
          </View>

          <TouchableOpacity style={styles.legalItem} activeOpacity={0.75} onPress={() => setActivePolicy('terms')}>
            <Text style={styles.legalText}>Terms & Conditions</Text>
            <ChevronRight size={16} color="#CBD5E1" strokeWidth={2} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.legalItem} activeOpacity={0.75} onPress={() => setActivePolicy('privacy')}>
            <Text style={styles.legalText}>Privacy Policy</Text>
            <ChevronRight size={16} color="#CBD5E1" strokeWidth={2} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.legalItem} activeOpacity={0.75} onPress={() => setActivePolicy('refund')}>
            <Text style={styles.legalText}>Refund & Cancellation Policy</Text>
            <ChevronRight size={16} color="#CBD5E1" strokeWidth={2} />
          </TouchableOpacity>

          <View style={[styles.legalItem, { borderBottomWidth: 0 }]}>
            <Text style={styles.legalText}>App version</Text>
            <Text style={styles.versionText}>v3.4.2</Text>
          </View>
        </View>

        {/* Your data - Delete account */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Your data</Text>
          <TouchableOpacity
            style={styles.deleteBox}
            onPress={handleDeleteAccount}
            activeOpacity={0.85}
          >
            <Trash2 size={15} color="#EF4444" strokeWidth={2.2} />
            <Text style={styles.deleteText}>Delete my account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Full-Screen Policy Viewer Modal */}
      <Modal visible={!!activePolicy} animationType="slide" onRequestClose={() => setActivePolicy(null)}>
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 48, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
            <TouchableOpacity onPress={() => setActivePolicy(null)} style={{ padding: 6 }}>
              <ChevronLeft size={22} color="#0F172A" />
            </TouchableOpacity>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#0F172A', marginLeft: 8 }}>
              {activePolicy === 'terms'
                ? 'Terms & Conditions'
                : activePolicy === 'privacy'
                ? 'Privacy Policy'
                : 'Refund & Cancellation Policy'}
            </Text>
            <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500' }}>v1.0</Text>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
            <Text style={{ fontSize: 12, color: '#64748B', marginBottom: 16 }}>
              Version 1.0 · Last Updated: December 2026
            </Text>
            {activePolicy === 'privacy' && (
              <Text style={{ fontSize: 14, color: '#1E293B', lineHeight: 22 }}>
                {`1. Information We Collect\nWe collect your name, phone number, email address, profile photo, property details, uploaded documents/photos, and location data (when permitted) to provide Seedha Properties services.\n\n2. Storage & Security\nData is stored in PostgreSQL (Supabase) with JWT authentication, role-based access control, and encrypted transport.\n\n3. Payments (Razorpay)\nPayments are processed securely via Razorpay. We do not store card or UPI credentials on our servers.\n\n4. Communications & OTP\nWe use MSG91 for OTP verification, SMTP email for payment receipts, and Firebase Cloud Messaging for notifications.\n\n5. Your Rights (DPDP Act, 2023)\nYou may access, update, or request deletion of your personal data anytime via Profile → Account Settings or by contacting support@seedha.com.`}
              </Text>
            )}
            {activePolicy === 'terms' && (
              <Text style={{ fontSize: 14, color: '#1E293B', lineHeight: 22 }}>
                {`1. Account Responsibilities\nUsers must provide accurate registration details and keep login credentials secure.\n\n2. Property Listings & Approval\nAll submitted properties undergo admin review before publication. Misleading, duplicate, or fraudulent listings are prohibited and may result in suspension.\n\n3. Owner Verification & Services\nOwner Verification, Rental Agreements, and Tenant Visiting Guide services are subject to applicable service fees and verification checks.\n\n4. Visits & Conduct\nOwners and tenants must conduct site visits and communications respectfully and lawfully.\n\n5. Governing Law\nThese terms are governed by the laws of India, including the Digital Personal Data Protection Act, 2023.`}
              </Text>
            )}
            {activePolicy === 'refund' && (
              <Text style={{ fontSize: 14, color: '#1E293B', lineHeight: 22 }}>
                {`1. Service Fees\nPayments for Owner Verification, Rental Agreements, Tenant Visiting Guide, and Direct Chat Unlock are processed via Razorpay.\n\n2. Cancellations & Refunds\nIf a paid service cannot be fulfilled due to a technical failure or duplicate charge, eligible refunds are processed to the original payment method within 5–7 business days.\n\n3. Contact\nFor billing or refund queries, contact support@seedha.com with your Razorpay Payment ID.`}
              </Text>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showChangePassword} transparent animationType="fade" onRequestClose={() => setShowChangePassword(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 17, fontWeight: '600', color: '#0F172A' }}>Change Password</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>Update your account password</Text>
            <TextInput
              style={{ marginTop: 14, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0F172A' }}
              placeholder="Current password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <TextInput
              style={{ marginTop: 10, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0F172A' }}
              placeholder="New password (min 6 chars)"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TextInput
              style={{ marginTop: 10, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0F172A' }}
              placeholder="Confirm new password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' }}
                onPress={() => setShowChangePassword(false)}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#334155' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#0F172A', alignItems: 'center' }}
                onPress={handleChangePassword}
                disabled={changingPassword}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#FFFFFF' }}>
                  {changingPassword ? 'Updating...' : 'Update'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5F9',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  headerTitles: {
    marginLeft: 14,
    flex: 1,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1E293B',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  scrollArea: {
    flex: 1,
  },
  scrollInner: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 16,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: '#EDF2F7',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E293B',
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  prefTextCol: {
    flex: 1,
    marginRight: 12,
  },
  prefTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
  },
  prefSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  updateLink: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F172A',
  },
  sessionsList: {
    marginTop: 10,
    gap: 10,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
  },
  deviceIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionTextCol: {
    flex: 1,
    marginLeft: 12,
  },
  sessionDevice: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
  },
  sessionLoc: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  logoutBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  legalText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
  },
  versionText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  deleteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 12,
    marginBottom: 6,
    gap: 8,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#EF4444',
  },
});
