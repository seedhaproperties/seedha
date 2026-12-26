/**
 * Seedha Properties Design System
 * 
 * Standardized across the entire application using the Rental Agreement page
 * as the master visual styling and layout reference.
 */

import { Platform, StyleSheet } from 'react-native';

export const dsColors = {
  // Canvases & Backgrounds (Figma Design Language)
  canvas: '#F7F7F5',           // Master warm paper canvas
  canvasAlt: '#F3F3F0',        // Secondary warm background
  surface: '#FFFFFF',          // Master white card surface
  surfaceSubtle: '#F7F7F5',    // Inset sub-cards, dropdown backgrounds, secondary rows
  surfaceHover: '#EFEFEA',     // Icon backgrounds, pill hover

  // Typography Colors
  textPrimary: '#111111',      // Primary Ink (headings, key values, primary CTAs)
  textSecondary: '#475569',    // Refined Slate (body copy, field titles)
  textMuted: '#737373',        // Muted neutral (captions, subheadings, placeholders)
  textWhite: '#FFFFFF',        // White text on dark buttons & cards

  // Borders & Dividers
  border: '#EAEAE7',           // Standard 1px warm card and input border
  borderLight: '#F2F2EE',      // Subtle separator border
  borderDark: '#D6D6D1',       // Focus/hover border

  // Brand Accents
  primary: '#111111',          // Primary Ink / CTA
  primaryDark: '#111111',      // Deep ink
  primaryBlack: '#111111',     // Master button ink (#111111)
  forestGreen: '#234638',      // Figma Forest Green
  forestGreenHover: '#16382A', // Forest Green pressed/hover
  softSage: '#EDF2E8',         // Figma Soft Sage tint
  softSageBorder: '#E4EEDF',   // Soft Sage border
  accent: '#FF385C',           // Coral accent (favorites, high-priority alerts)

  // Status & Utility Colors
  success: '#234638',          // Forest green verified / success badge
  successBg: '#EDF2E8',        // Soft sage tint background
  warning: '#D97706',          // Alert amber / attention notice
  warningBg: '#FFFBEB',        // Amber tint background
  error: '#DC2626',            // Danger red
  errorBg: '#FEF2F2',          // Danger red background
};

export const dsTypography = {
  fontFamily: Platform.select({
    ios: 'Poppins, System',
    android: 'Poppins, sans-serif',
    default: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  }),

  // Font Sizes
  sizeHero: 24,
  sizeH1: 20,
  sizeH2: 18,
  sizeH3: 16,
  sizeBody: 14,
  sizeSub: 13,
  sizeCaption: 12,
  sizeMicro: 11,
  sizeNano: 10,

  // Weights
  weightRegular: '400' as const,
  weightMedium: '500' as const,
  weightSemiBold: '600' as const,
  weightBold: '700' as const,
  weightExtraBold: '800' as const,
};

export const dsSpacing = {
  nano: 4,
  micro: 6,
  sm: 8,
  md: 12,
  lg: 16,      // Standard screen horizontal padding
  xl: 20,
  xxl: 24,
  section: 20, // Standard gap between major cards/sections
};

export const dsRadii = {
  badge: 8,
  sm: 10,
  md: 12,
  input: 14,   // Standard input & pill button radius (14px)
  cardSub: 16, // Sub-card / inner card radius (16px)
  card: 20,    // Standard card radius (20px)
  cardLg: 24,  // Major party / hero card radius (24px)
  full: 9999,  // Circular buttons & badges
};

export const dsShadows = {
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  card: {
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  modalBackdrop: {
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(2px)' } as any) : {}),
  },
  bottomSheet: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(15, 23, 42, 0.08)',
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0px -10px 32px rgba(0, 0, 0, 0.28), 0px -2px 10px rgba(0, 0, 0, 0.12)' } as any)
      : {}),
  },
};

/**
 * Common pre-composed component styles strictly matching RentalAgreementScreen
 */
export const commonStyles = StyleSheet.create({
  // Screen Container
  screenContainer: {
    flex: 1,
    backgroundColor: dsColors.canvas,
  },
  scrollContent: {
    paddingHorizontal: dsSpacing.lg,
    paddingTop: dsSpacing.sm,
    paddingBottom: dsSpacing.xxl + 16,
  },

  // Standard Header Bar (Back circle + Title + Subtitle)
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: dsSpacing.lg,
    paddingTop: dsSpacing.sm,
    paddingBottom: dsSpacing.md,
    backgroundColor: dsColors.canvas,
    gap: 12,
  },
  backButtonCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: dsColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: dsColors.border,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    fontSize: dsTypography.sizeH2,
    fontWeight: dsTypography.weightBold,
    color: dsColors.textPrimary,
  },
  headerSub: {
    fontSize: dsTypography.sizeCaption,
    color: dsColors.textMuted,
    marginTop: 2,
  },

  // Major Surface Card (Master reference from Rental Agreement)
  card: {
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.cardLg,
    padding: 18,
    borderWidth: 1,
    borderColor: dsColors.border,
    marginBottom: dsSpacing.section,
    ...dsShadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: dsTypography.sizeH3,
    fontWeight: dsTypography.weightBold,
    color: dsColors.textPrimary,
  },

  // Inset / Secondary Card
  subCard: {
    backgroundColor: dsColors.surfaceSubtle,
    borderRadius: dsRadii.cardSub,
    padding: 14,
    borderWidth: 1,
    borderColor: dsColors.border,
    marginTop: 10,
    marginBottom: 10,
  },

  // Input Field Container & Label
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: dsTypography.sizeSub,
    fontWeight: dsTypography.weightSemiBold,
    color: dsColors.textPrimary,
    marginBottom: 6,
  },
  textInput: {
    height: 48,
    borderRadius: dsRadii.input,
    borderWidth: 1,
    borderColor: dsColors.border,
    paddingHorizontal: 14,
    fontSize: dsTypography.sizeBody,
    color: dsColors.textPrimary,
    backgroundColor: dsColors.surface,
  },

  // Primary Action Button (Master reference: height 52, radius 16, black/primary background)
  primaryButton: {
    height: 52,
    borderRadius: 16,
    backgroundColor: dsColors.primaryBlack,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...dsShadows.subtle,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: dsTypography.weightBold,
    color: dsColors.textWhite,
  },

  // Secondary / Outlined Button
  secondaryButton: {
    height: 48,
    borderRadius: dsRadii.input,
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: dsTypography.sizeBody,
    fontWeight: dsTypography.weightSemiBold,
    color: dsColors.textPrimary,
  },

  // Pill / Segment Button
  pillButton: {
    height: 44,
    borderRadius: dsRadii.input,
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  pillButtonActive: {
    backgroundColor: dsColors.primaryBlack,
    borderColor: dsColors.primaryBlack,
  },
  pillButtonText: {
    fontSize: dsTypography.sizeSub,
    fontWeight: dsTypography.weightSemiBold,
    color: dsColors.textPrimary,
  },
  pillButtonTextActive: {
    color: dsColors.textWhite,
  },

  // Bottom Fixed Action Bar
  bottomBar: {
    backgroundColor: dsColors.canvas,
    paddingHorizontal: dsSpacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'android' ? 16 : 24,
    borderTopWidth: 1,
    borderTopColor: dsColors.border,
  },
});

export interface ListingGridMetrics {
  numColumns: 1 | 2 | 3;
  gap: number;
  maxWidth: number;
  cardWidth: number | undefined;
}

export function getListingGridMetrics(
  windowWidth: number,
  horizontalPadding: number = 16,
  gap: number = 16,
  maxWidth: number = 1120,
): ListingGridMetrics {
  const numColumns: 1 | 2 | 3 =
    windowWidth >= 1024 ? 3 : windowWidth >= 600 ? 2 : 1;
  if (numColumns === 1) {
    return { numColumns, gap, maxWidth, cardWidth: undefined };
  }
  const innerWidth = Math.max(0, Math.min(windowWidth, maxWidth) - horizontalPadding * 2);
  const cardWidth = Math.floor((innerWidth - gap * (numColumns - 1)) / numColumns);
  return { numColumns, gap, maxWidth, cardWidth };
}

export default {
  colors: dsColors,
  typography: dsTypography,
  spacing: dsSpacing,
  radii: dsRadii,
  shadows: dsShadows,
  commonStyles,
  getListingGridMetrics,
};
