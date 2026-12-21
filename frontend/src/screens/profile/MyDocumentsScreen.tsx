import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { api } from '../../services/api';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Image,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  Alert,
  Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import {
  ChevronLeft,
  Upload,
  CheckCircle2,
  Fingerprint,
  Building2,
  FileText,
  Eye,
  X,
  Clock,
  Trash2,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';

export interface DocumentItem {
  id: string;
  name: string;
  category: 'KYC' | 'Property' | 'Agreement';
  meta: string;
  status: 'Verified' | 'Pending';
}

const INITIAL_DOCS: DocumentItem[] = [
  {
    id: 'doc-1',
    name: 'Aadhaar Card',
    category: 'KYC',
    meta: 'Updated 12 Jan 2026',
    status: 'Verified',
  },
  {
    id: 'doc-2',
    name: 'PAN Card',
    category: 'KYC',
    meta: 'Updated 12 Jan 2026',
    status: 'Verified',
  },
  {
    id: 'doc-3',
    name: 'Sale Deed - Madhurawada flat',
    category: 'Property',
    meta: 'PDF · 2.4 MB',
    status: 'Verified',
  },
  {
    id: 'doc-4',
    name: 'Property Tax Receipt 2026',
    category: 'Property',
    meta: 'PDF · 480 KB',
    status: 'Pending',
  },
  {
    id: 'doc-5',
    name: 'Rental Agreement - B-1204',
    category: 'Agreement',
    meta: 'Signed 1 Apr 2026',
    status: 'Verified',
  },
  {
    id: 'doc-6',
    name: 'Rental Agreement - Plot 18',
    category: 'Agreement',
    meta: 'Draft',
    status: 'Pending',
  },
];

export default function MyDocumentsScreen() {
  const { pop, setTab } = useApp();
  const insets = useSafeAreaInsets();

  const [activeFilter, setActiveFilter] = useState<'All' | 'KYC' | 'Property' | 'Agreements'>('All');
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCS);

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [docNameInput, setDocNameInput] = useState('');
  const [docTypeInput, setDocTypeInput] = useState<'KYC' | 'Property' | 'Agreement'>('Property');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileUri, setUploadedFileUri] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);

  const filteredDocs = documents.filter((d) => {
    if (activeFilter === 'KYC') return d.category === 'KYC';
    if (activeFilter === 'Property') return d.category === 'Property';
    if (activeFilter === 'Agreements') return d.category === 'Agreement';
    return true;
  });

  const { user } = useApp();
  const [viewDoc, setViewDoc] = useState<DocumentItem | null>(null);
  const [webPdfData, setWebPdfData] = useState<Uint8Array | null>(null);
  const [webPdfNumPages, setWebPdfNumPages] = useState<number>(0);
  const [webPdfLoading, setWebPdfLoading] = useState(false);
  const [webPdfError, setWebPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || !viewDoc) {
      setWebPdfData(null);
      setWebPdfNumPages(0);
      setWebPdfLoading(false);
      setWebPdfError(null);
      return;
    }

    const rawUrl = (viewDoc as any)?.uri || (viewDoc as any)?.url || (viewDoc as any)?.fileUrl;
    const isPdf =
      !!rawUrl &&
      (String(rawUrl).toLowerCase().includes('.pdf') ||
        String(rawUrl).startsWith('data:application/pdf') ||
        String(viewDoc?.meta || '').toLowerCase().includes('pdf'));

    if (!isPdf || !rawUrl) {
      setWebPdfData(null);
      setWebPdfNumPages(0);
      setWebPdfLoading(false);
      setWebPdfError(null);
      return;
    }

    let cancelled = false;
    setWebPdfLoading(true);
    setWebPdfError(null);
    setWebPdfNumPages(0);

    const resolvePdf = async () => {
      try {
        const src = String(rawUrl);
        let bytes: Uint8Array;
        if (src.startsWith('data:')) {
          const b64 = src.split(',')[1] || '';
          const bin = atob(b64);
          bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        } else {
          const res = await fetch(src);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          bytes = new Uint8Array(await res.arrayBuffer());
        }
        if (bytes.length < 4) {
          throw new Error('Empty or invalid PDF file');
        }
        if (!cancelled) {
          setWebPdfData(bytes);
          setWebPdfLoading(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          setWebPdfError(err?.message || 'Failed to load PDF preview');
          setWebPdfLoading(false);
        }
      }
    };

    resolvePdf();

    return () => {
      cancelled = true;
    };
  }, [viewDoc]);

  useEffect(() => {
    if (!user) return;
    api.documents
      .getMy()
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setDocuments(
            rows.map((r: any) => ({
              id: r.id,
              name: r.name,
              category: r.category || 'KYC',
              meta: r.fileName || 'Uploaded document',
              status: (r.status === 'Verified' ? 'Verified' : 'Pending') as 'Verified' | 'Pending',
              uri: r.fileUrl,
            }))
          );
        }
      })
      .catch(() => {});
  }, [user]);

  const handleOpenDocument = (doc: DocumentItem) => {
    const fileUrl = (doc as any).uri || (doc as any).url || (doc as any).fileUrl;
    if (!fileUrl) {
      Alert.alert('Unavailable', 'No uploaded file found for this document.');
      return;
    }
    setViewDoc(doc);
  };

  const handleSaveDocument = async () => {
    if (!docNameInput.trim()) {
      Alert.alert('Required', 'Please enter a document name.');
      return;
    }
    let finalUrl = uploadedFileUri || undefined;
    if (uploadedFileUri && (uploadedFileUri.startsWith('blob:') || uploadedFileUri.startsWith('data:'))) {
      try {
        let base64Payload = uploadedFileUri;
        if (uploadedFileUri.startsWith('blob:') && typeof fetch !== 'undefined') {
          const blob = await (await fetch(uploadedFileUri)).blob();
          base64Payload = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        }
        if (base64Payload) {
          finalUrl = base64Payload;
        }
        const upRes = await api.uploads.uploadImage({
          imageBase64: base64Payload,
          folder: 'documents',
        });
        if (upRes?.url) finalUrl = upRes.url;
      } catch {
        // Keep base64Payload as finalUrl for non-image files (e.g. PDF)
      }
    }
    let createdDoc: any = null;
    if (user && finalUrl) {
      try {
        createdDoc = await api.documents.create({
          name: docNameInput.trim(),
          category: docTypeInput,
          fileName: uploadedFileName || docNameInput.trim(),
          fileType: uploadedFileName?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
          fileUrl: finalUrl,
        });
      } catch (err: any) {
        Alert.alert('Save Error', err?.message || 'Could not save document to database.');
        return;
      }
    }
    const newDoc: DocumentItem & { uri?: string } = {
      id: createdDoc?.id || `doc-${Date.now()}`,
      name: docNameInput.trim(),
      category: docTypeInput,
      meta: uploadedFileName ? `${uploadedFileName}` : 'Uploaded today',
      status: 'Pending',
      uri: createdDoc?.fileUrl || finalUrl,
    };
    setDocuments((prev) => [newDoc, ...prev]);
    setShowUploadModal(false);
    setDocNameInput('');
    setUploadedFileName(null);
    setUploadedFileUri(null);
    Alert.alert('Success', 'Document uploaded and saved.');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header Bar */}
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
            <Text style={styles.pageTitle}>My Documents</Text>
            <Text style={styles.subtitle}>KYC vault, deeds & agreements</Text>
          </View>

          {/* Upload Button */}
          <TouchableOpacity
            style={styles.uploadBtn}
            onPress={() => setShowUploadModal(true)}
            activeOpacity={0.85}
          >
            <Upload size={14} color="#FFFFFF" strokeWidth={2.4} />
            <Text style={styles.uploadBtnText}>Upload</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}
      >
        {/* Filter Pills Row */}
        <View style={styles.filterPillsRow}>
          {(['All', 'KYC', 'Property', 'Agreements'] as const).map((filter) => {
            const isActive = activeFilter === filter;
            const count = filter === 'All' ? documents.length : documents.filter((d) => (filter === 'Agreements' ? d.category === 'Agreement' : d.category === filter)).length;

            return (
              <TouchableOpacity
                key={filter}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setActiveFilter(filter)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {filter} {filter === 'All' ? count : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Documents List */}
        <View style={styles.docsList}>
          {filteredDocs.map((doc) => {
            const isVerified = doc.status === 'Verified';

            return (
              <TouchableOpacity
                key={doc.id}
                style={styles.docCard}
                onPress={() => handleOpenDocument(doc)}
                activeOpacity={0.8}
              >
                {/* Icon box */}
                <View style={styles.docIconBox}>
                  {doc.category === 'KYC' ? (
                    <Fingerprint size={19} color="#64748B" strokeWidth={2} />
                  ) : doc.category === 'Property' ? (
                    <Building2 size={19} color="#64748B" strokeWidth={2} />
                  ) : (
                    <FileText size={19} color="#64748B" strokeWidth={2} />
                  )}
                </View>

                {/* Details */}
                <View style={styles.docInfo}>
                  <Text style={styles.docName} numberOfLines={1}>
                    {doc.name}
                  </Text>
                  <Text style={styles.docMeta}>{doc.meta}</Text>
                </View>

                {/* Action buttons */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TouchableOpacity
                    style={[styles.downloadBtn, { backgroundColor: '#FEF2F2' }]}
                    onPress={() => {
                      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
                      if (user && !doc.id.startsWith('doc-')) {
                        api.documents.delete(doc.id).catch(() => {});
                      }
                    }}
                    activeOpacity={0.75}
                  >
                    <Trash2 size={16} color="#EF4444" strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Full-Screen In-App Document Viewer Modal */}
      <Modal
        visible={!!selectedDoc}
        animationType="slide"
        onRequestClose={() => setSelectedDoc(null)}
      >
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 48, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
            <TouchableOpacity onPress={() => setSelectedDoc(null)} style={{ padding: 6 }}>
              <ChevronLeft size={22} color="#0F172A" />
            </TouchableOpacity>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#0F172A', marginLeft: 8 }} numberOfLines={1}>
              {selectedDoc?.name}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: selectedDoc?.status === 'Verified' ? '#059669' : '#D97706' }}>
              {selectedDoc?.status}
            </Text>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
            <Text style={{ fontSize: 12, color: '#64748B', marginBottom: 16 }}>
              Category: {selectedDoc?.category} · {selectedDoc?.meta}
            </Text>
            <View style={{ padding: 16, borderRadius: 14, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }}>
              <Text style={{ fontSize: 14, color: '#1E293B', lineHeight: 22 }}>
                {selectedDoc?.content || `SEEDHA PROPERTIES — VERIFIED DOCUMENT\n\nDocument Title: ${selectedDoc?.name}\nCategory: ${selectedDoc?.category}\nStatus: ${selectedDoc?.status}\nDetails: ${selectedDoc?.meta}\n\nThis document is stored securely inside your Seedha Properties private vault and is accessible only to your authenticated account.`}
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL: Upload document (Screen 2)                         */}
      {/* ========================================================= */}
      <Modal
        visible={showUploadModal}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowUploadModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20), maxHeight: '90%' }]}>
              {/* Header */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Upload document</Text>
                <TouchableOpacity
                  onPress={() => setShowUploadModal(false)}
                  style={styles.closeBtn}
                  activeOpacity={0.8}
                >
                  <X size={18} color="#64748B" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
              >

            {/* Document name */}
            <Text style={styles.inputLabel}>Document name</Text>
            <TextInput
              style={styles.inputBox}
              value={docNameInput}
              onChangeText={setDocNameInput}
              placeholder="e.g. Sale deed, Aadhaar card"
              placeholderTextColor="#94A3B8"
            />

            {/* Document type */}
            <Text style={[styles.inputLabel, { marginTop: 14 }]}>Document type</Text>
            <View style={styles.typeSelectorRow}>
              {(['KYC', 'Property', 'Agreement'] as const).map((t) => {
                const isSelected = docTypeInput === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.typePill, isSelected && styles.typePillActive]}
                    onPress={() => setDocTypeInput(t)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.typePillText, isSelected && styles.typePillTextActive]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* File Dropzone */}
            <TouchableOpacity
              style={styles.dropzoneBox}
              onPress={async () => {
                try {
                  const res = await DocumentPicker.getDocumentAsync({
                    type: ['application/pdf', 'image/*'],
                    copyToCacheDirectory: true,
                  });
                  if (!res.canceled && res.assets?.[0]) {
                    const asset = res.assets[0];
                    setUploadedFileName(asset.name || 'Selected_Document');
                    setUploadedFileUri(asset.uri || null);
                    if (!docNameInput.trim() && asset.name) {
                      setDocNameInput(asset.name.replace(/\.[^/.]+$/, ''));
                    }
                  }
                } catch {
                  Alert.alert('Error', 'Unable to open file picker.');
                }
              }}
              activeOpacity={0.8}
            >
              <View style={styles.dropzoneIconBox}>
                <Upload size={18} color="#64748B" strokeWidth={2.2} />
              </View>
              <Text style={styles.dropzoneTitle}>
                {uploadedFileName || 'Choose a file'}
              </Text>
              <Text style={styles.dropzoneSub}>PDF, JPG or PNG up to 10 MB</Text>
            </TouchableOpacity>

            {/* Save document Button */}
            <TouchableOpacity
              style={styles.saveDocBtn}
              onPress={handleSaveDocument}
              activeOpacity={0.85}
            >
              <Text style={styles.saveDocBtnText}>Save document</Text>
            </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* View Document Modal */}
      <Modal
        visible={!!viewDoc}
        transparent
        animationType="fade"
        onRequestClose={() => setViewDoc(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#0F172A', flex: 1 }} numberOfLines={1}>
                {viewDoc?.name}
              </Text>
              <TouchableOpacity onPress={() => setViewDoc(null)} style={{ padding: 4 }}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12.5, color: '#64748B', marginBottom: 12 }}>
              {viewDoc?.meta}
            </Text>
            {(() => {
              const fileUrl = (viewDoc as any)?.uri || (viewDoc as any)?.url || (viewDoc as any)?.fileUrl;
              const isPdf =
                !!fileUrl &&
                (String(fileUrl).toLowerCase().includes('.pdf') ||
                  String(fileUrl).startsWith('data:application/pdf') ||
                  String(viewDoc?.meta || '').toLowerCase().includes('pdf'));
              if (!fileUrl) {
                return (
                  <View style={{ padding: 24, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center' }}>
                    <FileText size={32} color="#64748B" />
                    <Text style={{ fontSize: 13, color: '#475569', marginTop: 8, textAlign: 'center' }}>
                      {viewDoc?.name} ({viewDoc?.category})
                    </Text>
                  </View>
                );
              }
              if (isPdf && Platform.OS === 'web') {
                if (webPdfLoading) {
                  return (
                    <View style={{ width: '100%', height: 420, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                      <ActivityIndicator size="large" color="#0F172A" />
                      <Text style={{ fontSize: 13, color: '#64748B', marginTop: 10 }}>Loading PDF...</Text>
                    </View>
                  );
                }
                if (webPdfError || !webPdfData) {
                  return (
                    <View style={{ width: '100%', height: 320, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 10 }}>
                      <FileText size={36} color="#0F172A" />
                      <Text style={{ fontSize: 13, color: '#475569', textAlign: 'center' }}>
                        {webPdfError ? `Unable to preview PDF (${webPdfError}).` : 'PDF preview unavailable.'}
                      </Text>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(fileUrl).catch(() => {})}
                        style={{ backgroundColor: '#0F172A', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 }}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#FFFFFF' }}>Open PDF</Text>
                      </TouchableOpacity>
                    </View>
                  );
                }
                // eslint-disable-next-line @typescript-eslint/no-var-requires
                const { Document, Page, pdfjs } = require('react-pdf');
                pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
                const pageWidth = typeof window !== 'undefined' ? Math.min(window.innerWidth - 84, 480) : 340;
                return (
                  <ScrollView
                    style={{ width: '100%', height: 420, borderRadius: 12, backgroundColor: '#FFFFFF' }}
                    contentContainerStyle={{ alignItems: 'center', paddingVertical: 8, backgroundColor: '#FFFFFF' }}
                  >
                    <Document
                      file={{ data: webPdfData }}
                      onLoadSuccess={({ numPages }: { numPages: number }) => setWebPdfNumPages(numPages)}
                      onLoadError={(err: Error) => setWebPdfError(err?.message || 'Invalid PDF document')}
                      loading={
                        <View style={{ padding: 40, alignItems: 'center' }}>
                          <ActivityIndicator size="large" color="#0F172A" />
                        </View>
                      }
                    >
                      {Array.from({ length: webPdfNumPages || 0 }, (_, idx) => (
                        <View key={`page_${idx + 1}`} style={{ marginBottom: 10, backgroundColor: '#FFFFFF' }}>
                          <Page
                            pageNumber={idx + 1}
                            width={pageWidth}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                          />
                        </View>
                      ))}
                    </Document>
                  </ScrollView>
                );
              }
              if (isPdf) {
                const handleOpenAndroidPdf = async () => {
                  try {
                    const src = String(fileUrl);
                    if (src.startsWith('data:')) {
                      const b64 = src.split(',')[1] || '';
                      const safeName = (viewDoc?.name || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
                      const cacheDir = (FileSystem as any).cacheDirectory || '';
                      const target = `${cacheDir}${safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`}`;
                      await FileSystem.writeAsStringAsync(target, b64, { encoding: (FileSystem as any).EncodingType?.Base64 || 'base64' });
                      await Sharing.shareAsync(target, { mimeType: 'application/pdf' });
                    } else {
                      await Linking.openURL(src);
                    }
                  } catch {
                    Alert.alert('Error', 'Unable to open PDF on this device.');
                  }
                };
                return (
                  <View style={{ padding: 24, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center', gap: 10 }}>
                    <FileText size={36} color="#0F172A" />
                    <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#0F172A', textAlign: 'center' }}>
                      {viewDoc?.name}
                    </Text>
                    <TouchableOpacity
                      onPress={handleOpenAndroidPdf}
                      style={{ backgroundColor: '#0F172A', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 }}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#FFFFFF' }}>Open PDF</Text>
                    </TouchableOpacity>
                  </View>
                );
              }
              return (
                <Image
                  source={{ uri: fileUrl }}
                  style={{ width: '100%', height: 320, borderRadius: 12, backgroundColor: '#F1F5F9' }}
                  resizeMode="contain"
                />
              );
            })()}
            <TouchableOpacity
              onPress={() => setViewDoc(null)}
              style={{ marginTop: 16, backgroundColor: '#0F172A', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600' }}>Close</Text>
            </TouchableOpacity>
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
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 5,
  },
  uploadBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  scrollArea: {
    flex: 1,
  },
  scrollInner: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 14,
  },
  kycBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  kycIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kycTextCol: {
    flex: 1,
  },
  kycTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#15803D',
  },
  kycSubtitle: {
    fontSize: 11,
    color: '#166534',
    marginTop: 1,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  docsList: {
    gap: 10,
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDF2F7',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  docIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfo: {
    flex: 1,
    marginLeft: 12,
  },
  docName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
  },
  docMeta: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusRow: {
    marginTop: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '500',
  },
  statusVerified: {
    color: '#10B981',
  },
  statusPending: {
    color: '#D97706',
  },
  downloadBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1E293B',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 6,
  },
  inputBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typePill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 12,
  },
  typePillActive: {
    backgroundColor: '#0F172A',
  },
  typePillText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  typePillTextActive: {
    color: '#FFFFFF',
  },
  dropzoneBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    backgroundColor: '#F8FAFC',
  },
  dropzoneIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  dropzoneTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
  },
  dropzoneSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  saveDocBtn: {
    width: '100%',
    backgroundColor: '#0F172A',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  saveDocBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
});
