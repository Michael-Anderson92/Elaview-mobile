// File: src/components/ThemeToggle.tsx
// Mobile theme toggle with light default and modal selection

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert,
  Animated,
  Vibration,
  Appearance,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';
import { UserService } from '../entities/all';

// Mock User service for missing methods
const User = {
  me: async () => Promise.resolve({ id: '1', theme: 'light' }),
  updateMyUserData: async (data: any) => Promise.resolve({ id: '1', ...data })
};

interface ThemeToggleProps {
  onThemeChange?: (theme: 'light' | 'dark' | 'system') => void;
}

type ThemeType = 'light' | 'dark' | 'system';

export default function ThemeToggle({ onThemeChange }: ThemeToggleProps) {
  const [theme, setTheme] = useState<ThemeType>('light'); // Default to light
  const [isLoading, setIsLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [scaleAnim] = useState(new Animated.Value(1));
  const [modalAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      // First try to get from user preferences
      const user = await User.me();
              const userTheme = (user.theme as ThemeType) || 'light'; // Default to light if no preference
        setTheme(userTheme);
        applyTheme(userTheme);
    } catch (error) {
      // User not logged in, try AsyncStorage
      try {
        const storedTheme = await AsyncStorage.getItem('theme-preference');
        const finalTheme = storedTheme as ThemeType || 'light'; // Default to light
        setTheme(finalTheme);
        applyTheme(finalTheme);
      } catch (storageError) {
        // Fallback to light theme
        setTheme('light');
        applyTheme('light');
      }
    }
  };

  const applyTheme = (newTheme: ThemeType) => {
    let appliedTheme: 'light' | 'dark';
    
    if (newTheme === 'system') {
      // For system theme, still default to light if we can't determine system preference
      appliedTheme = Appearance.getColorScheme() || 'light';
    } else {
      appliedTheme = newTheme;
    }

    // Notify parent component of theme change
    if (onThemeChange) {
      onThemeChange(appliedTheme);
    }

    // Update your app's theme context here
    // This would typically update a theme context provider
    console.log('Applied theme:', appliedTheme);
  };

  const handleThemeChange = async (newTheme: ThemeType) => {
    setIsLoading(true);
    Vibration.vibrate(50);
    
    // Animate button press
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    setTheme(newTheme);
    applyTheme(newTheme);

    // Save to user preferences if logged in
    try {
      await User.updateMyUserData({ theme: newTheme });
    } catch (error) {
      // User not logged in, store in AsyncStorage
      try {
        await AsyncStorage.setItem('theme-preference', newTheme);
      } catch (storageError) {
        console.error('Failed to save theme preference:', storageError);
      }
    }
    
    setIsLoading(false);
    setModalVisible(false);
  };

  const openModal = () => {
    setModalVisible(true);
    Animated.spring(modalAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(modalAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
    });
  };

  const getThemeIcon = (themeType: ThemeType) => {
    switch (themeType) {
      case 'light':
        return 'sunny';
      case 'dark':
        return 'moon';
      case 'system':
        return 'laptop';
      default:
        return 'sunny';
    }
  };

  const getThemeColors = (themeType: ThemeType) => {
    switch (themeType) {
      case 'light':
        return {
          gradient: ['#fef3c7', '#fed7aa'] as [string, string],
          iconColor: '#f59e0b',
          textColor: '#92400e',
        };
      case 'dark':
        return {
          gradient: ['#e0e7ff', '#c7d2fe'] as [string, string],
          iconColor: '#6366f1',
          textColor: '#4338ca',
        };
      case 'system':
        return {
          gradient: [ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string],
          iconColor: 'white',
          textColor: 'white',
        };
      default:
        return {
          gradient: ['#fef3c7', '#fed7aa'] as [string, string],
          iconColor: '#f59e0b',
          textColor: '#92400e',
        };
    }
  };

  const getCurrentThemeIcon = () => {
    if (isLoading) {
      return 'sparkles';
    }
    return getThemeIcon(theme);
  };

  const themeOptions = [
    { key: 'light', label: 'Light', description: 'Clean and bright interface' },
    { key: 'dark', label: 'Dark', description: 'Easy on the eyes' },
    { key: 'system', label: 'System', description: 'Match device settings' },
  ] as const;

  return (
    <>
      <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            theme !== 'light' && styles.toggleButtonActive
          ]}
          onPress={openModal}
          disabled={isLoading}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={theme !== 'light' 
              ? [ElaviewColors.primary + '30', ElaviewColors.primaryLight + '30'] 
              : ['transparent', 'transparent']
            }
            style={styles.toggleButtonGradient}
          >
            <View style={[styles.iconContainer, isLoading && styles.iconContainerLoading]}>
              <Ionicons 
                name={getCurrentThemeIcon()} 
                size={20} 
                color={theme !== 'light' ? ElaviewColors.primary : ElaviewColors.textSecondary} 
              />
            </View>
            {isLoading && (
              <View style={styles.loadingOverlay}>
                <LinearGradient
                  colors={[ElaviewColors.primary + '20', ElaviewColors.primaryLight + '20']}
                  style={styles.loadingGradient}
                />
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="none"
        onRequestClose={closeModal}
      >
        <BlurView intensity={50} style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismissArea}
            activeOpacity={1}
            onPress={closeModal}
          />
          
          <Animated.View
            style={[
              styles.modalContainer,
              {
                transform: [
                  { scale: modalAnim },
                  { translateY: modalAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }) },
                ],
                opacity: modalAnim,
              },
            ]}
          >
            <SafeAreaView style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choose Theme</Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={closeModal}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close" size={24} color={ElaviewColors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.themeOptions}>
                {themeOptions.map((option) => {
                  const colors = getThemeColors(option.key);
                  const isSelected = theme === option.key;
                  
                  return (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        styles.themeOption,
                        isSelected && styles.themeOptionSelected
                      ]}
                      onPress={() => handleThemeChange(option.key)}
                      activeOpacity={0.7}
                    >
                      <LinearGradient
                        colors={isSelected ? colors.gradient : ['transparent', 'transparent']}
                        style={styles.themeOptionGradient}
                      >
                        <View style={styles.themeOptionContent}>
                          <View style={[
                            styles.themeIconContainer,
                            isSelected && { backgroundColor: colors.iconColor + '20' }
                          ]}>
                            <Ionicons
                              name={getThemeIcon(option.key)}
                              size={24}
                              color={isSelected ? colors.iconColor : ElaviewColors.textSecondary}
                            />
                          </View>
                          <View style={styles.themeOptionText}>
                            <Text style={[
                              styles.themeOptionLabel,
                              isSelected && { color: colors.textColor }
                            ]}>
                              {option.label}
                            </Text>
                            <Text style={[
                              styles.themeOptionDescription,
                              isSelected && { color: colors.textColor, opacity: 0.8 }
                            ]}>
                              {option.description}
                            </Text>
                          </View>
                          {isSelected && (
                            <View style={styles.selectedIndicator}>
                              <Ionicons
                                name="checkmark-circle"
                                size={20}
                                color={colors.iconColor}
                              />
                            </View>
                          )}
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.modalFooter}>
                <Text style={styles.footerText}>
                  Theme preference will be saved to your account
                </Text>
              </View>
            </SafeAreaView>
          </Animated.View>
        </BlurView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ElaviewColors.background,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleButtonActive: {
    borderColor: ElaviewColors.primary + '40',
    shadowColor: ElaviewColors.primary,
    shadowOpacity: 0.2,
  },
  toggleButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerLoading: {
    transform: [{ scale: 1.1 }],
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 22,
    overflow: 'hidden',
  },
  loadingGradient: {
    flex: 1,
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.xl,
    margin: ElaviewSpacing.lg,
    maxWidth: 400,
    width: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
  modalContent: {
    padding: ElaviewSpacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ElaviewColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  themeOptions: {
    gap: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
  },
  themeOption: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  themeOptionSelected: {
    borderColor: ElaviewColors.primary + '40',
    shadowColor: ElaviewColors.primary,
    shadowOpacity: 0.2,
  },
  themeOptionGradient: {
    padding: ElaviewSpacing.md,
  },
  themeOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ElaviewColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  themeOptionText: {
    flex: 1,
  },
  themeOptionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  themeOptionDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  selectedIndicator: {
    marginLeft: ElaviewSpacing.sm,
  },
  modalFooter: {
    paddingTop: ElaviewSpacing.md,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  footerText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },
});