import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { FileText } from 'lucide-react-native';
import { Document, Page, pdfjs } from 'react-pdf';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfPreviewProps {
  fileUrl: string;
  name?: string;
}

export const PdfPreview: React.FC<PdfPreviewProps> = ({ fileUrl, name }) => {
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNumPages(0);

    const load = async () => {
      try {
        const src = String(fileUrl);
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
        if (bytes.length < 4) throw new Error('Empty or invalid PDF file');
        if (!cancelled) {
          setPdfData(bytes);
          setLoading(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || 'Failed to load PDF preview');
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fileUrl]);

  if (loading) {
    return (
      <View style={{ width: '100%', height: 420, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#0F172A" />
        <Text style={{ fontSize: 13, color: '#64748B', marginTop: 10 }}>Loading PDF...</Text>
      </View>
    );
  }

  if (error || !pdfData) {
    return (
      <View style={{ width: '100%', height: 320, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 10 }}>
        <FileText size={36} color="#0F172A" />
        <Text style={{ fontSize: 13, color: '#475569', textAlign: 'center' }}>
          {error ? `Unable to preview PDF (${error}).` : 'PDF preview unavailable.'}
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

  const pageWidth = typeof window !== 'undefined' ? Math.min(window.innerWidth - 84, 480) : 340;

  return (
    <ScrollView
      style={{ width: '100%', height: 420, borderRadius: 12, backgroundColor: '#FFFFFF' }}
      contentContainerStyle={{ alignItems: 'center', paddingVertical: 8, backgroundColor: '#FFFFFF' }}
    >
      <Document
        file={{ data: pdfData }}
        onLoadSuccess={({ numPages: count }: { numPages: number }) => setNumPages(count)}
        onLoadError={(err: Error) => setError(err?.message || 'Invalid PDF document')}
        loading={
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0F172A" />
          </View>
        }
      >
        {Array.from({ length: numPages || 0 }, (_, idx) => (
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
};
