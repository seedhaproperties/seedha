import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  ChevronLeft,
  Lock,
  BarChart2,
  MessageCircle,
  Calendar,
  User,
  Check,
  CreditCard,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { PaymentGatewayModal } from '../../components/PaymentGatewayModal';

const PASS_FEATURES = [
  { key: 'compare', title: 'Compare', sub: 'Compare listings side by side.', Icon: BarChart2 },
  { key: 'chat', title: 'Chat', sub: 'Message the person who listed the property.', Icon: MessageCircle },
  { key: 'bookVisit', title: 'Book a Visit', sub: 'Choose a time to see the property.', Icon: Calendar },
  { key: 'viewDetails', title: 'View Owner Details', sub: 'See the listing contact details.', Icon: User },
];

export default function SubscriptionPassScreen() {
  const { pop, currentScreen, refreshSubscription, user } = useApp();
  const params = (currentScreen.params as any) || {};
  const onSuccessAction: (() => void) | undefined = params.onSuccessAction;
  const [showGateway, setShowGateway] = useState(false);
  const [activating, setActivating] = useState(false);

  const handlePaymentSuccess = async (paymentTxnId: string) => {
    setShowGateway(false);
    setActivating(true);
    try {
      await api.subscriptions.activate({
        planId: 'seedha_property_pass',
        amount: 200,
        paymentTxnId,
      });
      await refreshSubscription();
      pop();
      if (onSuccessAction) {
        setTimeout(() => onSuccessAction(), 100);
      }
    } catch (err: any) {
      Alert.alert('Activation Error', err?.message || 'Unable to activate subscription.');
    } finally {
      setActivating(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={pop} activeOpacity={0.8}>
          <ChevronLeft size={20} color="#0F172A" strokeWidth={2.2} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Seedha Property Pass</Text>
          <Text style={styles.headerSub}>One pass · 30 days</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.heroBadgeRow}>
            <Lock size={14} color="#FFFFFF" />
            <Text style={styles.heroBadgeText}>One pass · Four features</Text>
          </View>
          <Text style={styles.heroTitle}>Unlock property features</Text>
          <Text style={styles.heroSub}>
            Compare is included along with three other features. No separate purchases.
          </Text>
          <View style={styles.heroDivider} />
          <View style={styles.priceRow}>
            <Text style={styles.priceAmount}>₹200</Text>
            <Text style={styles.pricePeriod}>one-time · 30 days</Text>
          </View>
        </View>

        <View style={styles.featuresCard}>
          {PASS_FEATURES.map((f, idx) => {
            const IconComp = f.Icon;
            return (
              <View
                key={f.key}
                style={[styles.featureRow, idx < PASS_FEATURES.length - 1 && styles.featureBorder]}
              >
                <View style={styles.featureIconBox}>
                  <IconComp size={18} color="#0F172A" strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureSub}>{f.sub}</Text>
                </View>
                <Check size={16} color="#16A34A" strokeWidth={2.5} />
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.payBtn}
          onPress={() => setShowGateway(true)}
          disabled={activating}
          activeOpacity={0.88}
        >
          {activating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <CreditCard size={17} color="#FFFFFF" />
              <Text style={styles.payBtnText}>Pay ₹200 · Unlock Pass</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <PaymentGatewayModal
        visible={showGateway}
        amount={200}
        purpose="seedha_property_pass"
        onClose={() => setShowGateway(false)}
        onSuccess={(txn) => handlePaymentSuccess(txn.transactionId)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#0F172A' },
  headerSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 32 },
  heroCard: {
    backgroundColor: '#0A0A14',
    borderRadius: 20,
    padding: 20,
  },
  heroBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  heroBadgeText: { color: '#CBD5E1', fontSize: 12 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '600' },
  heroSub: { color: '#94A3B8', fontSize: 12.5, lineHeight: 18, marginTop: 6 },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 16 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  priceAmount: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  pricePeriod: { color: '#94A3B8', fontSize: 13 },
  featuresCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  featureBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  featureIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  featureSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  footer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  payBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '600' },
});
