// File: src/constants/design.ts
// Fixed Elaview Mobile Design System - Preserves Elaview Branding

// Elaview Mobile Design System
export const ElaviewColors = {
  // Primary Brand Colors (Elaview Pink Branding)
  primary: '#e574bc',           // Signature pink
  primaryLight: '#ea84c9',      // Light pink
  primaryDark: '#d963aa',       // Dark pink
  secondary: '#ef94d5',         // Secondary pink
  
  // Background Colors
  background: '#ffffff',        // Main background
  backgroundDark: '#0f172a',    // Dark mode background
  backgroundSecondary: '#f8fafc', // Secondary background
  
  // Text Colors
  text: '#1f2937',             // Primary text
  textSecondary: '#6b7280',    // Secondary text
  textLight: '#9ca3af',        // Light text
  
  // UI Colors
  border: '#e5e7eb',           // Border color
  success: '#10b981',          // Success green
  error: '#ef4444',            // Error red
  warning: '#f59e0b',          // Warning yellow
  info: '#3b82f6',             // Info blue
  
  // Surface Colors
  surface: '#ffffff',          // Card/surface background
  surfaceSecondary: '#f9fafb', // Secondary surface
  
  // Shadow Colors
  shadowLight: 'rgba(0, 0, 0, 0.1)',
  shadowMedium: 'rgba(0, 0, 0, 0.15)',
  shadowHeavy: 'rgba(0, 0, 0, 0.25)',
};

export const ElaviewGradients = {
  primary: ['#e574bc', '#ea84c9'] as const,    // Main brand gradient
  secondary: ['#ef94d5', '#e574bc'] as const,   // Secondary gradient
  surface: ['#ffffff', '#f8fafc'] as const,     // Surface gradient
  overlay: ['transparent', 'rgba(0,0,0,0.4)'] as const, // Overlay gradient
  
  // Additional gradients using existing colors
  success: ['#10b981', '#059669'] as const,     // Success gradient
  info: ['#3b82f6', '#2563eb'] as const,        // Info gradient
  warning: ['#f59e0b', '#d97706'] as const,     // Warning gradient
  error: ['#ef4444', '#dc2626'] as const,       // Error gradient
};

export const ElaviewSpacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const ElaviewBorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const ElaviewFontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const ElaviewFontWeights = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

// Shadow presets
export const ElaviewShadows = {
  small: {
    shadowColor: ElaviewColors.shadowLight,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: ElaviewColors.shadowMedium,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: ElaviewColors.shadowHeavy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
};

// Typography system
export const ElaviewTypography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 36,
  },
  h3: {
    fontSize: 24,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  h4: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  h5: {
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
};

// Keep this for backward compatibility, but use Elaview branding
export const ElaviewTheme = {
  colors: ElaviewColors,
  typography: ElaviewTypography,
  spacing: ElaviewSpacing,
  borderRadius: ElaviewBorderRadius,
  shadows: ElaviewShadows,
};