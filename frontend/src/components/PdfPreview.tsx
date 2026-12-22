import React from 'react';
import { View, Text, TouchableOpacity, Linking, Alert } from 'react-native';
import { FileText } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

interface PdfPreviewProps {
  fileUrl: string;
  name?: string;
}

export const PdfPreview: React.FC<PdfPreviewProps> = ({ fileUrl, name }) => {
  const handleOpenAndroidPdf = async () => {
    try {
      const src = String(fileUrl);
      if (src.startsWith('data:')) {
        const b64 = src.split(',')[1] || '';
        const safeName = (name || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
        const cacheDir = (FileSystem as any).cacheDirectory || '';
        const target = `${cacheDir}${safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`}`;
        await FileSystem.writeAsStringAsync(target, b64, {
          encoding: (FileSystem as any).EncodingType?.Base64 || 'base64',
        });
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
        {name}
      </Text>
      <TouchableOpacity
        onPress={handleOpenAndroidPdf}
        style={{ backgroundColor: '#0F172A', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 }}
      >
        <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#FFFFFF' }}>Open PDF</Text>
      </TouchableOpacity>
    </View>
  );
};
