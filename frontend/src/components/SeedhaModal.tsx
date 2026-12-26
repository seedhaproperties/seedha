import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { X } from 'lucide-react-native';
import { dsColors, dsRadii, dsShadows, dsTypography } from '../theme/designSystem';

export interface SeedhaModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: number;
}

export default function SeedhaModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 540,
}: SeedhaModalProps) {
  const { width, height } = useWindowDimensions();
  const isCenteredDialog = width >= 640;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isCenteredDialog ? 'fade' : 'slide'}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          isCenteredDialog ? styles.backdropCentered : styles.backdropBottom,
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            isCenteredDialog
              ? [styles.dialogSheet, { maxWidth, maxHeight: height * 0.86 }]
              : [styles.mobileSheet, { maxHeight: height * 0.88 }],
          ]}
        >
          {(title || subtitle) && (
            <View style={styles.header}>
              <View style={styles.headerText}>
                {title ? <Text style={styles.title}>{title}</Text> : null}
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeButton}
                activeOpacity={0.75}
                accessibilityLabel="Close modal"
              >
                <X size={18} color={dsColors.textPrimary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          )}

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    ...dsShadows.modalBackdrop,
  },
  backdropCentered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  backdropBottom: {
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
    overflow: 'hidden',
  },
  dialogSheet: {
    borderRadius: dsRadii.cardLg,
    ...dsShadows.card,
  },
  mobileSheet: {
    borderTopLeftRadius: dsRadii.cardLg,
    borderTopRightRadius: dsRadii.cardLg,
    ...dsShadows.bottomSheet,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: dsColors.borderLight,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 17,
    fontWeight: '700',
    color: dsColors.textPrimary,
  },
  subtitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12.5,
    color: dsColors.textMuted,
    marginTop: 2,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: dsRadii.full,
    backgroundColor: dsColors.canvas,
    borderWidth: 1,
    borderColor: dsColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: dsColors.borderLight,
    backgroundColor: dsColors.canvas,
  },
});
