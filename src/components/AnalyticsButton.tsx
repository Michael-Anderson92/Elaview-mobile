// File: src/components/AnalyticsButton.tsx
// Mobile-optimized analytics button with multiple style variants

import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
  Vibration,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnalyticsModal from './AnalyticsModal';
import { ElaviewColors } from '../constants/design';

interface AnalyticsButtonProps {
  space: any;
  variant?: 'outline' | 'filled' | 'ghost';
  size?: 'sm' | 'default' | 'lg';
  style?: ViewStyle;
  children?: React.ReactNode;
  showIcon?: boolean;
  fullWidth?: boolean;
  buttonStyle?: 'default' | 'premium' | 'gradient' | 'minimal';
}

const AnalyticsButton: React.FC<AnalyticsButtonProps> = ({
  space,
  variant = 'outline',
  size = 'sm',
  style,
  children,
  showIcon = true,
  fullWidth = false,
  buttonStyle = 'default',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!space) return null;

  const handlePress = () => {
    Vibration.vibrate(50);
    setIsModalOpen(true);
  };

  // Get size-specific styles
  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          paddingHorizontal: 12,
          paddingVertical: 8,
          fontSize: 14,
          iconSize: 16,
          height: 36,
        };
      case 'lg':
        return {
          paddingHorizontal: 24,
          paddingVertical: 16,
          fontSize: 18,
          iconSize: 20,
          height: 52,
        };
      default:
        return {
          paddingHorizontal: 16,
          paddingVertical: 12,
          fontSize: 16,
          iconSize: 18,
          height: 44,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  // Get icon based on style
  const getIcon = () => {
    if (!showIcon) return null;
    
    switch (buttonStyle) {
      case 'premium':
        return 'flash';
      case 'gradient':
        return 'trending-up';
      case 'minimal':
        return 'pulse';
      default:
        return 'bar-chart';
    }
  };

  // Get default content based on style
  const getDefaultContent = () => {
    const iconName = getIcon();
    
    switch (buttonStyle) {
      case 'premium':
        return (
          <View style={styles.buttonContent}>
            {iconName && <Ionicons name={iconName as any} size={sizeStyles.iconSize} color="white" />}
            <Text style={[styles.buttonText, { fontSize: sizeStyles.fontSize, color: 'white' }]}>
              Advanced Analytics
            </Text>
          </View>
        );
      case 'gradient':
        return (
          <View style={styles.buttonContent}>
            {iconName && <Ionicons name={iconName as any} size={sizeStyles.iconSize} color="white" />}
            <Text style={[styles.buttonText, { fontSize: sizeStyles.fontSize, color: 'white' }]}>
              Performance Insights
            </Text>
          </View>
        );
      case 'minimal':
        return (
          <View style={styles.buttonContent}>
            {iconName && <Ionicons name={iconName as any} size={sizeStyles.iconSize} color={ElaviewColors.primary} />}
            <Text style={[styles.buttonText, { fontSize: sizeStyles.fontSize, color: ElaviewColors.primary }]}>
              Analytics
            </Text>
          </View>
        );
      default:
        return (
          <View style={styles.buttonContent}>
            {iconName && <Ionicons name={iconName as any} size={sizeStyles.iconSize} color="#3B82F6" />}
            <Text style={[styles.buttonText, { fontSize: sizeStyles.fontSize, color: '#3B82F6' }]}>
              View Analytics
            </Text>
          </View>
        );
    }
  };

  // Render button based on style
  const renderButton = () => {
    const buttonContent = children || getDefaultContent();
    
    const baseButtonStyle = [
      styles.baseButton,
      {
        paddingHorizontal: sizeStyles.paddingHorizontal,
        paddingVertical: sizeStyles.paddingVertical,
        height: sizeStyles.height,
        width: fullWidth ? '100%' as const : undefined,
      },
      style,
    ];

    switch (buttonStyle) {
      case 'premium':
        return (
          <TouchableOpacity
            style={[baseButtonStyle, styles.premiumButton]}
            onPress={handlePress}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.gradientButton}
            >
              {buttonContent}
            </LinearGradient>
          </TouchableOpacity>
        );

      case 'gradient':
        return (
          <TouchableOpacity
            style={[baseButtonStyle, styles.gradientButtonContainer]}
            onPress={handlePress}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#3B82F6', '#8B5CF6'] as [string, string]}
              style={styles.gradientButton}
            >
              {buttonContent}
            </LinearGradient>
          </TouchableOpacity>
        );

      case 'minimal':
        return (
          <TouchableOpacity
            style={[baseButtonStyle, styles.minimalButton]}
            onPress={handlePress}
            activeOpacity={0.7}
          >
            {buttonContent}
          </TouchableOpacity>
        );

      default:
        return (
          <TouchableOpacity
            style={[baseButtonStyle, styles.defaultButton]}
            onPress={handlePress}
            activeOpacity={0.7}
          >
            {buttonContent}
          </TouchableOpacity>
        );
    }
  };

  return (
    <>
      {renderButton()}
      
      <AnalyticsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        space={space}
      />
    </>
  );
};

// Preset button components for common use cases
export const PremiumAnalyticsButton: React.FC<Omit<AnalyticsButtonProps, 'buttonStyle'>> = (props) => (
  <AnalyticsButton {...props} buttonStyle="premium" />
);

export const GradientAnalyticsButton: React.FC<Omit<AnalyticsButtonProps, 'buttonStyle'>> = (props) => (
  <AnalyticsButton {...props} buttonStyle="gradient" />
);

export const MinimalAnalyticsButton: React.FC<Omit<AnalyticsButtonProps, 'buttonStyle'>> = (props) => (
  <AnalyticsButton {...props} buttonStyle="minimal" />
);

// Usage examples as named exports
export const QuickAnalyticsButton: React.FC<{ space: any; style?: ViewStyle }> = ({ space, style }) => (
  <AnalyticsButton 
    space={space} 
    buttonStyle="minimal" 
    size="sm"
    style={style}
  />
);

export const FeatureAnalyticsButton: React.FC<{ space: any; style?: ViewStyle }> = ({ space, style }) => (
  <AnalyticsButton 
    space={space} 
    buttonStyle="premium" 
    size="default"
    fullWidth={false}
    style={style}
  />
);

export const FullWidthAnalyticsButton: React.FC<{ space: any; style?: ViewStyle }> = ({ space, style }) => (
  <AnalyticsButton 
    space={space} 
    buttonStyle="gradient" 
    size="default"
    fullWidth={true}
    style={style}
  />
);

const styles = StyleSheet.create({
  baseButton: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    fontWeight: '600',
  },
  premiumButton: {
    elevation: 8,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  gradientButtonContainer: {
    elevation: 8,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  gradientButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  minimalButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}50`,
  },
  defaultButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: '#3B82F650',
  },
});

export default AnalyticsButton;