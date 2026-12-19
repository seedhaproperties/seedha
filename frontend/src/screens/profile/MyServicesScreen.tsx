import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { ChevronLeft, ChevronRight, Plus, Download, FileSignature, BadgeIndianRupee, CheckCircle2, Clock } from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';

const formatShortDate = (iso?: string) => {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function MyServicesScreen() {
  const { pop, push, setTab, user, currentScreen } = useApp();
  const [activeTab, setActiveTab] = useState<'pm' | 'agreements' | 'loans' | 'reports'>('pm');
  const [agrFilter, setAgrFilter] = useState<'all' | 'active' | 'pending' | 'expired'>('all');
  const [loading, setLoading] = useState(true);
  const [pmApps, setPmApps] = useState<Array<{ id: string; title: string; sub: string; tags: string[]; ref: string; assignedGuide?: string; status: string }>>([]);
  const [agreementsList, setAgreementsList] = useState<Array<{ id: string; title: string; parties: string; rent: string; start: string; end: string; status: 'Active' | 'Pending' | 'Expired' }>>([]);
  const [homeLoansList, setHomeLoansList] = useState<Array<{ id: string; bank: string; sub: string; amount: string; emi: string; tenure: string; rate: string; property: string; docs: string }>>([]);
  const [reportsList, setReportsList] = useState<Array<{ id: string; title: string; loc: string; ref: string; statusLabel: string }>>([]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let mounted = true;
    const loadServices = async () => {
      setLoading(true);
      try {
        const [pmRes, agrRes, loanRes, repRes] = await Promise.allSettled([
          api.propertyManagement.getMy(),
          api.rentalAgreements.getMy(),
          api.homeLoans.getMy(),
          api.ownerBackground.getMy(),
        ]);
        if (!mounted) return;

        if (pmRes.status === 'fulfilled' && Array.isArray(pmRes.value)) {
          setPmApps(
            pmRes.value.map((item: any, idx: number) => ({
              id: String(item.id || `pm-${idx}`),
              title: item.flatDetails || item.propertyTitle || 'Property Management',
              sub: `${[item.locality, item.city].filter(Boolean).join(', ') || item.address || 'India'} · Applied ${formatShortDate(item.createdAt)}`,
              ref: `TVG-${String(item.id || idx).slice(0, 12)}`,
              assignedGuide: item.assignedGuide || item.guideName || item.staffName || item.assignedTo || item.assignedStaff || item.assignedStaffName || undefined,
              status: String(item.status || 'PENDING').toUpperCase(),
              tags: item.serviceRequested
                ? String(item.serviceRequested).split(',').map((s: string) => s.trim()).filter(Boolean)
                : ['Property management'],
            }))
          );
        }

        if (agrRes.status === 'fulfilled' && Array.isArray(agrRes.value)) {
          setAgreementsList(
            agrRes.value.map((item: any, idx: number) => {
              const rawStatus = String(item.status || '').toUpperCase();
              const status: 'Active' | 'Pending' | 'Expired' =
                rawStatus === 'EXPIRED' ? 'Expired' : rawStatus === 'PENDING' || rawStatus === 'DRAFT' ? 'Pending' : 'Active';
              const d = item.details || item;
              return {
                id: String(item.id || `agr-${idx}`),
                title: d.propertyAddress || d.propertyTitle || item.title || 'Rental Agreement',
                parties: [d.ownerName || d.landlordName, d.tenantName].filter(Boolean).join(' · ') || 'Owner · Tenant',
                rent: d.monthlyRent ? `₹${Number(d.monthlyRent).toLocaleString('en-IN')}` : '₹—',
                start: d.startDate ? formatShortDate(d.startDate) : status === 'Pending' ? 'Draft saved' : formatShortDate(item.createdAt),
                end: d.endDate ? formatShortDate(d.endDate) : status === 'Pending' ? 'Signing pending' : '11 Months',
                status,
              };
            })
          );
        }

        if (loanRes.status === 'fulfilled' && Array.isArray(loanRes.value)) {
          setHomeLoansList(
            loanRes.value.map((item: any, idx: number) => ({
              id: String(item.id || `hl-${idx}`),
              bank: item.bankName || item.preferredBank || item.loanType || 'Home Loan',
              sub: `${item.referenceCode || `HL-${String(item.id || idx).slice(-5).toUpperCase()}`} · Applied ${formatShortDate(item.createdAt)}`,
              amount: item.loanAmount ? `₹${Number(item.loanAmount).toLocaleString('en-IN')}` : '₹—',
              emi: item.estimatedEmi ? `₹${Number(item.estimatedEmi).toLocaleString('en-IN')}` : '—',
              tenure: item.tenureYears ? `${item.tenureYears} years` : '20 years',
              rate: item.interestRate ? `${item.interestRate}%` : '8.5%',
              property: item.propertyLocation || item.city || item.propertyTitle || 'Property',
              docs: item.documentsCount ? `${item.documentsCount}/3 documents received` : 'Submitted',
            }))
          );
        }

        if (repRes.status === 'fulfilled' && Array.isArray(repRes.value)) {
          setReportsList(
            repRes.value.map((item: any, idx: number) => ({
              id: String(item.id || `vr-${idx}`),
              title: item.buildingName || item.flatNumber || 'Property Verification',
              loc: [item.propertyAddress, item.city].filter(Boolean).join(', ') || 'India',
              ref: `VR-${String(item.id || idx).slice(-6).toUpperCase()} · Requested ${formatShortDate(item.createdAt)}`,
              statusLabel: String(item.status || '').toUpperCase() === 'COMPLETED' || item.reportReady ? 'Report ready' : (item.status || 'In progress'),
            }))
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadServices();
    return () => {
      mounted = false;
    };
  }, [user, currentScreen.name]);

  const filteredAgreements = agreementsList.filter((a) => agrFilter === 'all' || a.status.toLowerCase() === agrFilter);

  const handleApply = () => {
    if (activeTab === 'pm') push({ name: 'propertyManagement' });
    else if (activeTab === 'agreements') push({ name: 'rentalAgreement' });
    else push({ name: 'homeLoan' });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (pop) pop();
            else setTab('profile');
          }}
        >
          <ChevronLeft size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>My Services</Text>
          <Text style={styles.subtitle}>Property management, agreements & loans</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabsRow}>
        <TouchableOpacity style={[styles.tabPill, activeTab === 'pm' && styles.tabPillActive]} onPress={() => setActiveTab('pm')}>
          <Text style={[styles.tabText, activeTab === 'pm' && styles.tabTextActive]}>Property Management</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabPill, activeTab === 'agreements' && styles.tabPillActive]} onPress={() => setActiveTab('agreements')}>
          <Text style={[styles.tabText, activeTab === 'agreements' && styles.tabTextActive]}>Rental Agreements {agreementsList.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabPill, activeTab === 'loans' && styles.tabPillActive]} onPress={() => setActiveTab('loans')}>
          <Text style={[styles.tabText, activeTab === 'loans' && styles.tabTextActive]}>Home Loans {homeLoansList.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabPill, activeTab === 'reports' && styles.tabPillActive]} onPress={() => setActiveTab('reports')}>
          <Text style={[styles.tabText, activeTab === 'reports' && styles.tabTextActive]}>Verified Reports {reportsList.length}</Text>
        </TouchableOpacity>
        {activeTab === 'reports' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.countText}>{reportsList.length} reports</Text>
            {reportsList.map((rep) => (
              <TouchableOpacity
                key={rep.id}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => push({ name: 'ownerVerification' })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                    <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={20} color="#16A34A" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{rep.title}</Text>
                      <Text style={styles.cardSub}>{rep.loc}</Text>
                      <Text style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>{rep.ref}</Text>
                    </View>
                  </View>
                  <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                    <Text style={{ fontSize: 11, fontWeight: '400', color: '#16A34A' }}>{rep.statusLabel}</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                  <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>View verified details</Text>
                  <ChevronRight size={16} color="#0F172A" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 14 }}>
        <View style={styles.topActionRow}>
          <Text style={styles.countText}>
            {activeTab === 'pm' ? `${pmApps.length} applications` : activeTab === 'agreements' ? '4 agreements' : '0 applications'}
          </Text>
          <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.applyBtnText}>Apply</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'pm' &&
          pmApps.map((item) => (
            <View key={item.id} style={styles.card}>
              {item.assignedGuide ? (
                <View style={{ backgroundColor: '#ECFDF5', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={16} color="#16A34A" />
                    <Text style={{ fontSize: 13.5, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                      Local guide assigned
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
                    Your Seedha guide: {item.assignedGuide}
                  </Text>
                </View>
              ) : (
                <View style={{ backgroundColor: '#FEFCE8', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FEF08A', marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Clock size={16} color="#854D0E" />
                    <Text style={{ fontSize: 13.5, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                      Awaiting guide assignment
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
                    Your request is saved. No local guide is assigned yet.
                  </Text>
                </View>
              )}

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={[styles.cardTitle, { flex: 1 }]}>{item.title}</Text>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 12,
                    backgroundColor:
                      item.status === 'PUBLISHED'
                        ? '#DCFCE7'
                        : item.status === 'APPROVED' || item.status === 'VERIFIED'
                          ? '#DBEAFE'
                          : item.status === 'REJECTED'
                            ? '#FEE2E2'
                            : '#F1F5F9',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontFamily: 'Poppins_400Regular',
                      color:
                        item.status === 'PUBLISHED'
                          ? '#15803D'
                          : item.status === 'APPROVED' || item.status === 'VERIFIED'
                            ? '#1D4ED8'
                            : item.status === 'REJECTED'
                              ? '#B91C1C'
                              : '#475569',
                    }}
                  >
                    {item.status === 'PUBLISHED'
                      ? 'Published'
                      : item.status === 'GUIDE_ASSIGNED'
                        ? 'Guide Assigned'
                        : item.status === 'COMPLETED'
                          ? 'Completed'
                          : item.status === 'CANCELLED'
                            ? 'Cancelled'
                            : item.status === 'APPROVED' || item.status === 'VERIFIED'
                              ? 'Approved'
                              : item.status === 'REJECTED'
                                ? 'Rejected'
                                : 'Pending'}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardSub}>{item.sub}</Text>
              <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
                Reference: {item.ref}
              </Text>
              <View style={styles.tagsWrap}>
                {item.tags.map((t) => (
                  <View key={t} style={styles.tagPill}>
                    <Text style={styles.tagText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}

        {activeTab === 'agreements' && (
          <View style={{ gap: 12 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {([
                { key: 'all', label: 'All 4' },
                { key: 'active', label: 'Active 2' },
                { key: 'pending', label: 'Pending 1' },
                { key: 'expired', label: 'Expired 1' },
              ] as const).map((f) => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.tabPill, agrFilter === f.key && styles.tabPillActive]}
                  onPress={() => setAgrFilter(f.key)}
                >
                  <Text style={[styles.tabText, agrFilter === f.key && styles.tabTextActive]}>{f.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {filteredAgreements.map((agr) => (
              <View key={agr.id} style={styles.card}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' }}>
                    <FileSignature size={18} color="#7C3AED" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{agr.title}</Text>
                    <Text style={styles.cardSub}>{agr.parties}</Text>
                  </View>
                  <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: agr.status === 'Active' ? '#DCFCE7' : '#FEF3C7' }}>
                    <Text style={{ fontSize: 11, fontWeight: '400', color: agr.status === 'Active' ? '#15803D' : '#B45309' }}>
                      {agr.status}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, marginTop: 12, justifyContent: 'space-between' }}>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>{agr.rent}</Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>Rent</Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>{agr.start}</Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>Start</Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>{agr.end}</Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>End</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' }}
                    onPress={() => push({ name: 'rentalAgreement' })}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>
                      {agr.status === 'Pending' ? 'Continue' : 'View'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center', gap: 6, opacity: agr.status === 'Pending' ? 0.5 : 1 }}
                    disabled={agr.status === 'Pending'}
                    onPress={() => push({ name: 'myDocuments' })}
                  >
                    <Download size={14} color="#0F172A" />
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>Download</Text>
                  </TouchableOpacity>
                  {agr.status === 'Expired' && (
                    <TouchableOpacity
                      style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' }}
                      onPress={() => push({ name: 'rentalAgreement' })}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>Renew</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}

            <TouchableOpacity
              style={{ marginTop: 6, backgroundColor: '#0F172A', borderRadius: 24, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              onPress={() => push({ name: 'rentalAgreement' })}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '400' }}>Create new agreement</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'loans' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.countText}>Your {homeLoansList.length} submitted home-loan applications</Text>
            {homeLoansList.map((loan) => (
              <TouchableOpacity
                key={loan.id}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => push({ name: 'homeLoan' })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}>
                      <BadgeIndianRupee size={20} color="#0F172A" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{loan.bank}</Text>
                      <Text style={styles.cardSub}>{loan.sub}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '400', color: '#0F172A' }}>{loan.amount}</Text>
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                  {[
                    { label: 'EMI', value: loan.emi },
                    { label: 'Tenure', value: loan.tenure },
                    { label: 'Rate', value: loan.rate },
                  ].map((m) => (
                    <View
                      key={m.label}
                      style={{ flex: 1, backgroundColor: '#F1F5F9', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center' }}
                    >
                      <Text style={{ fontSize: 13.5, fontWeight: '400', color: '#0F172A' }}>{m.value}</Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{m.label}</Text>
                    </View>
                  ))}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                  <View>
                    <Text style={{ fontSize: 11, color: '#64748B' }}>Property</Text>
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A', marginTop: 2 }}>{loan.property}</Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: '#64748B' }}>{loan.docs}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {activeTab === 'reports' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.countText}>{reportsList.length} reports</Text>
            {reportsList.map((rep) => (
              <TouchableOpacity
                key={rep.id}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => push({ name: 'ownerVerification' })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                    <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={20} color="#16A34A" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{rep.title}</Text>
                      <Text style={styles.cardSub}>{rep.loc}</Text>
                      <Text style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>{rep.ref}</Text>
                    </View>
                  </View>
                  <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                    <Text style={{ fontSize: 11, fontWeight: '400', color: '#16A34A' }}>{rep.statusLabel}</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                  <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>View verified details</Text>
                  <ChevronRight size={16} color="#0F172A" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  title: { fontSize: 18, fontWeight: '400', color: '#0F172A', fontFamily: 'Poppins_400Regular' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2, fontFamily: 'Poppins_400Regular' },
  tabsScroll: { maxHeight: 54 },
  tabsRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' },
  tabPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFFFF' },
  tabPillActive: { backgroundColor: '#0F172A' },
  tabText: { fontSize: 12.5, fontWeight: '400', color: '#475569', fontFamily: 'Poppins_400Regular' },
  tabTextActive: { color: '#FFFFFF' },
  topActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countText: { fontSize: 13, color: '#64748B', fontWeight: '400', fontFamily: 'Poppins_400Regular' },
  applyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0F172A', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  applyBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '400', fontFamily: 'Poppins_400Regular' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTitle: { fontSize: 15.5, fontWeight: '400', color: '#0F172A', fontFamily: 'Poppins_400Regular' },
  cardSub: { fontSize: 12, color: '#64748B', marginTop: 3, fontFamily: 'Poppins_400Regular' },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tagPill: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  tagText: { fontSize: 11, color: '#475569', fontFamily: 'Poppins_400Regular' },
});
