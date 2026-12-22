import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, Alert, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ChevronLeft, ChevronRight, Plus, Download, FileSignature, BadgeIndianRupee, CheckCircle2, Clock } from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';

const servicesCacheByUser: Record<string, {
  pmApps: any[];
  agreementsList: any[];
  homeLoansList: any[];
  reportsList: any[];
}> = {};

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
  const [pmFilter, setPmFilter] = useState<'all' | 'full_support' | 'tenant_guide'>('all');
  const [viewAgreement, setViewAgreement] = useState<any | null>(null);
  const [viewPmItem, setViewPmItem] = useState<any | null>(null);

  const handleDownloadAgreement = async (agr: any) => {
    try {
      const safeName = (agr.title || 'Rental_Agreement').replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${safeName}.txt`;
      const content = [
        'SEEDHA PROPERTIES — RENTAL AGREEMENT SUMMARY',
        '============================================',
        `Property: ${agr.title || 'N/A'}`,
        `Parties: ${agr.parties || 'N/A'}`,
        `Monthly Rent: ${agr.rent || 'N/A'}`,
        `Start Date: ${agr.start || 'N/A'}`,
        `Duration / End: ${agr.end || 'N/A'}`,
        `Status: ${agr.status || 'Active'}`,
        `Agreement ID: ${agr.id || 'N/A'}`,
        `Downloaded At: ${new Date().toLocaleString()}`,
      ].join('\n');

      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const cacheDir = (FileSystem as any).cacheDirectory || '';
        const localUri = `${cacheDir}${fileName}`;
        await FileSystem.writeAsStringAsync(localUri, content);
        await Sharing.shareAsync(localUri, { mimeType: 'text/plain', dialogTitle: 'Save Rental Agreement' });
      }

      await api.documents.create({
        name: agr.title,
        category: 'Agreements',
        fileName: `${agr.title}.pdf`,
        fileType: 'application/pdf',
        fileUrl: `https://seedhaproperties.com/agreements/${agr.id}`,
      });
      Alert.alert(
        'Download Completed',
        'Agreement downloaded to your device and saved to Profile → My Documents.',
        [
          { text: 'OK', style: 'cancel' },
          { text: 'View in My Documents', onPress: () => push({ name: 'myDocuments' }) },
        ]
      );
    } catch (err: any) {
      Alert.alert('Download Failed', err?.message || 'Unable to download agreement.');
    }
  };
  const cached = user?.id ? servicesCacheByUser[user.id] : undefined;
  const [loading, setLoading] = useState(!cached);
  const [pmApps, setPmApps] = useState<Array<{ id: string; title: string; sub: string; tags: string[]; ref: string; assignedGuide?: string; status: string }>>(cached?.pmApps || []);
  const [agreementsList, setAgreementsList] = useState<Array<{ id: string; title: string; parties: string; rent: string; start: string; end: string; status: 'Active' | 'Pending' | 'Expired' }>>(cached?.agreementsList || []);
  const [homeLoansList, setHomeLoansList] = useState<Array<{ id: string; bank: string; sub: string; amount: string; emi: string; tenure: string; rate: string; property: string; docs: string }>>(cached?.homeLoansList || []);
  const [reportsList, setReportsList] = useState<Array<{ id: string; title: string; loc: string; ref: string; statusLabel: string }>>(cached?.reportsList || []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let mounted = true;
    const loadServices = async () => {
      if (!user?.id || !servicesCacheByUser[user.id]) setLoading(true);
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
          const nextReports = repRes.value.map((item: any, idx: number) => ({
              id: String(item.id || `vr-${idx}`),
              title: item.buildingName || item.flatNumber || 'Property Verification',
              loc: [item.propertyAddress, item.city].filter(Boolean).join(', ') || 'India',
              ref: `VR-${String(item.id || idx).slice(-6).toUpperCase()} · Requested ${formatShortDate(item.createdAt)}`,
              statusLabel: String(item.status || '').toUpperCase() === 'COMPLETED' || item.reportReady ? 'Report ready' : (item.status || 'In progress'),
            }));
          setReportsList(nextReports);
          if (user?.id) {
            servicesCacheByUser[user.id] = {
              pmApps: pmRes.status === 'fulfilled' && Array.isArray(pmRes.value) ? servicesCacheByUser[user.id]?.pmApps || pmApps : pmApps,
              agreementsList: agrRes.status === 'fulfilled' && Array.isArray(agrRes.value) ? servicesCacheByUser[user.id]?.agreementsList || agreementsList : agreementsList,
              homeLoansList: loanRes.status === 'fulfilled' && Array.isArray(loanRes.value) ? servicesCacheByUser[user.id]?.homeLoansList || homeLoansList : homeLoansList,
              reportsList: nextReports,
            };
          }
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

  const filteredPmApps = pmApps.filter((item) => {
    if (pmFilter === 'all') return true;
    const joined = item.tags.join(' ').toLowerCase();
    const isTenantGuide =
      joined.includes('visiting') ||
      joined.includes('guide') ||
      joined.includes('tenant_visiting') ||
      joined.includes('visit guide');
    return pmFilter === 'tenant_guide' ? isTenantGuide : !isTenantGuide;
  });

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

        {activeTab === 'pm' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {[
                { key: 'all', label: 'All' },
                { key: 'full_support', label: 'Full Support' },
                { key: 'tenant_guide', label: 'Tenant Guide' },
              ].map((f) => (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setPmFilter(f.key as any)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: pmFilter === f.key ? '#0F172A' : '#FFFFFF',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: pmFilter === f.key ? '#FFFFFF' : '#475569',
                      fontFamily: 'Poppins_400Regular',
                    }}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {activeTab === 'pm' &&
          filteredPmApps.map((item) => (
            <TouchableOpacity key={item.id} style={styles.card} activeOpacity={0.85} onPress={() => setViewPmItem(item)}>
              {item.assignedGuide ? (
                <View style={{ backgroundColor: '#ECFDF5', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={18} color="#16A34A" />
                    <Text style={{ fontSize: 15, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                      Local guide assigned
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 18, fontFamily: 'Poppins_400Regular' }}>
                    Your local guide can show this flat to multiple prospective tenants.
                  </Text>
                  <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#BBF7D0' }}>
                    <Text style={{ fontSize: 11.5, color: '#64748B', fontFamily: 'Poppins_400Regular' }}>
                      Your Seedha guide
                    </Text>
                    <Text style={{ fontSize: 14, color: '#0F172A', marginTop: 2, fontFamily: 'Poppins_400Regular' }}>
                      {item.assignedGuide}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#0F172A', marginTop: 8, fontFamily: 'Poppins_400Regular' }}>
                      What happens next
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
                      • Agree on safe property access with Seedha before viewings.
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 2, fontFamily: 'Poppins_400Regular' }}>
                      • Confirm viewing times. No tenant visits have been scheduled yet.
                    </Text>
                  </View>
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
            </TouchableOpacity>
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
                    onPress={() => {
                      if (agr.status === 'Pending') push({ name: 'rentalAgreement' });
                      else setViewAgreement(agr);
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '400', color: '#0F172A' }}>
                      {agr.status === 'Pending' ? 'Continue' : 'View'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center', gap: 6, opacity: agr.status === 'Pending' ? 0.5 : 1 }}
                    disabled={agr.status === 'Pending'}
                    onPress={() => handleDownloadAgreement(agr)}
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

      <Modal visible={!!viewAgreement} transparent animationType="fade" onRequestClose={() => setViewAgreement(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18 }}>
            <Text style={{ fontSize: 16, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
              {viewAgreement?.title}
            </Text>
            <Text style={{ fontSize: 12.5, color: '#64748B', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
              {viewAgreement?.parties}
            </Text>
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, marginTop: 14, gap: 6 }}>
              <Text style={{ fontSize: 13, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                Rent: {viewAgreement?.rent}
              </Text>
              <Text style={{ fontSize: 13, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                Start: {viewAgreement?.start}
              </Text>
              <Text style={{ fontSize: 13, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                End: {viewAgreement?.end}
              </Text>
              <Text style={{ fontSize: 13, color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                Status: {viewAgreement?.status}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setViewAgreement(null)}
              style={{ marginTop: 16, backgroundColor: '#0F172A', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontFamily: 'Poppins_400Regular' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={!!viewPmItem} animationType="slide" onRequestClose={() => setViewPmItem(null)}>
        <View style={{ flex: 1, backgroundColor: '#F5F6FA', paddingTop: 48, paddingHorizontal: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
            <TouchableOpacity
              onPress={() => setViewPmItem(null)}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
                borderWidth: 1,
                borderColor: '#E2E8F0',
              }}
            >
              <ChevronLeft size={20} color="#0F172A" />
            </TouchableOpacity>
            <View>
              <Text style={{ fontSize: 17, fontWeight: '600', color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
                Property Management
              </Text>
              <Text style={{ fontSize: 12, color: '#64748B', fontFamily: 'Poppins_400Regular' }}>
                Reliable care for your property
              </Text>
            </View>
          </View>

          {viewPmItem?.assignedGuide ? (
            <View
              style={{
                backgroundColor: '#ECFDF5',
                borderColor: '#A7F3D0',
                borderWidth: 1,
                borderRadius: 16,
                padding: 16,
                marginBottom: 14,
              }}
            >
              <CheckCircle2 size={20} color="#059669" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#065F46', marginTop: 8, fontFamily: 'Poppins_400Regular' }}>
                Local guide assigned
              </Text>
              <Text style={{ fontSize: 13, color: '#047857', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
                Your Seedha guide {viewPmItem.assignedGuide} is assigned to this property.
              </Text>
            </View>
          ) : (
            <View
              style={{
                backgroundColor: '#FEF9C3',
                borderColor: '#FDE047',
                borderWidth: 1,
                borderRadius: 16,
                padding: 16,
                marginBottom: 14,
              }}
            >
              <Clock size={20} color="#854D0E" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#713F12', marginTop: 8, fontFamily: 'Poppins_400Regular' }}>
                Awaiting guide assignment
              </Text>
              <Text style={{ fontSize: 13, color: '#854D0E', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
                Your request is saved. No local guide is assigned yet.
              </Text>
            </View>
          )}

          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '600', color: '#0F172A', fontFamily: 'Poppins_400Regular' }}>
              {viewPmItem?.title || 'Rental property'}
            </Text>
            <Text style={{ fontSize: 13, color: '#475569', fontFamily: 'Poppins_400Regular' }}>
              {viewPmItem?.sub}
            </Text>
            <Text style={{ fontSize: 12.5, color: '#64748B', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
              Reference: {viewPmItem?.ref}
            </Text>
          </View>
        </View>
      </Modal>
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
