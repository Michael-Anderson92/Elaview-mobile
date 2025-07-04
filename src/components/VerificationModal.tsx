// File: src/components/VerificationModal.tsx
// Mobile-optimized user verification modal for profile completion

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  Dimensions,
  ActivityIndicator,
  Image,
  Vibration,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { UserService } from '../entities/all';

// Mock User service for missing methods
const User = {
  me: async () => Promise.resolve({ id: '1', phone: '', company: '', address: '', bio: '', profile_image: '' }),
  updateMyUserData: async (data: any) => Promise.resolve({ id: '1', ...data })
};
import { UploadFile } from '../integrations/Core';
import { ElaviewColors } from '../constants/design';

const { width, height } = Dimensions.get('window');

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerificationComplete: () => void;
  action?: 'property' | 'campaign';
}

const VerificationModal: React.FC<VerificationModalProps> = ({
  isOpen,
  onClose,
  onVerificationComplete,
  action = 'property'
}) => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [verificationData, setVerificationData] = useState({
    phone: '',
    company: '',
    address: '',
    bio: '',
    profile_image: ''
  });
  const [verificationStatus, setVerificationStatus] = useState({
    hasPhone: false,
    hasCompany: false,
    hasAddress: false,
    hasBio: false,
    hasProfileImage: false
  });

  useEffect(() => {
    if (isOpen) {
      loadUserData();
    }
  }, [isOpen]);

  const loadUserData = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);
      
      const userData = {
        phone: user.phone || '',
        company: user.company || '',
        address: user.address || '',
        bio: user.bio || '',
        profile_image: user.profile_image || ''
      };
      
      setVerificationData(userData);
      
      // Check verification status
      setVerificationStatus({
        hasPhone: !!(user.phone && user.phone.trim()),
        hasCompany: !!(user.company && user.company.trim()),
        hasAddress: !!(user.address && user.address.trim()),
        hasBio: !!(user.bio && user.bio.trim()),
        hasProfileImage: !!(user.profile_image && user.profile_image.trim())
      });
    } catch (error) {
      console.error('Error loading user data:', error);
      Alert.alert('Error', 'Failed to load user data. Please try again.');
    }
    setIsLoading(false);
  };

  const handleImageUpload = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access photos is required to upload a profile image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploading(true);
        Vibration.vibrate(50);
        
        try {
          const { file_url } = await UploadFile({ file: result.assets[0] });
          setVerificationData(prev => ({ ...prev, profile_image: file_url }));
          setVerificationStatus(prev => ({ ...prev, hasProfileImage: true }));
          
          Alert.alert('Success', 'Profile image uploaded successfully!');
        } catch (error) {
          console.error('Error uploading image:', error);
          Alert.alert('Error', 'Failed to upload image. Please try again.');
        }
        setIsUploading(false);
      }
    } catch (error) {
      console.error('Error selecting image:', error);
      Alert.alert('Error', 'Failed to select image. Please try again.');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setVerificationData(prev => ({ ...prev, [field]: value }));
    setVerificationStatus(prev => ({ 
      ...prev, 
      [`has${field.charAt(0).toUpperCase() + field.slice(1)}`]: !!(value && value.trim())
    }));
  };

  const getRequiredFields = () => {
    if (action === 'campaign') {
      return ['hasPhone', 'hasCompany'];
    }
    return ['hasPhone', 'hasAddress'];
  };

  const isVerificationComplete = () => {
    const requiredFields = getRequiredFields();
    return requiredFields.every(field => verificationStatus[field]);
  };

  const getCompletionPercentage = () => {
    const totalFields = Object.keys(verificationStatus).length;
    const completedFields = Object.values(verificationStatus).filter(Boolean).length;
    return Math.round((completedFields / totalFields) * 100);
  };

  const handleSaveAndContinue = async () => {
    if (!isVerificationComplete()) {
      Alert.alert('Incomplete Profile', 'Please complete all required fields before continuing.');
      return;
    }

    setIsSaving(true);
    Vibration.vibrate(50);
    
    try {
      await User.updateMyUserData(verificationData);
      Alert.alert('Success', 'Profile updated successfully!', [
        { text: 'OK', onPress: onVerificationComplete }
      ]);
    } catch (error) {
      console.error('Error updating user data:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
    setIsSaving(false);
  };

  const getActionConfig = () => {
    switch (action) {
      case 'campaign':
        return {
          title: 'Verify Your Account to Create Campaigns',
          subtitle: 'Complete your profile to start advertising with us',
          reason: 'We need to verify advertisers to maintain platform quality and trust.',
          icon: 'sparkles',
          gradient: [ElaviewColors.secondary, ElaviewColors.primary] as [string, string]
        };
      case 'property':
        return {
          title: 'Verify Your Account to List Properties',
          subtitle: 'Complete your profile to start earning from your properties',
          reason: 'Property verification helps build trust with potential advertisers.',
          icon: 'business',
          gradient: [ElaviewColors.success, '#059669'] as [string, string]
        };
      default:
        return {
          title: 'Complete Your Profile',
          subtitle: 'Add missing information to continue',
          reason: 'Profile completion helps build trust on our platform.',
          icon: 'shield-checkmark',
          gradient: [ElaviewColors.primary, ElaviewColors.secondary] as [string, string]
        };
    }
  };

  const actionConfig = getActionConfig();
  const completionPercentage = getCompletionPercentage();
  const isComplete = isVerificationComplete();

  if (isLoading) {
    return (
      <Modal visible={isOpen} transparent animationType="fade">
        <BlurView intensity={20} style={styles.blurOverlay}>
          <View style={styles.loadingContainer}>
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={ElaviewColors.primary} />
              <Text style={styles.loadingText}>Loading verification status...</Text>
            </View>
          </View>
        </BlurView>
      </Modal>
    );
  }

  return (
    <Modal visible={isOpen} animationType="slide" transparent>
      <BlurView intensity={20} style={styles.blurOverlay}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingView}
        >
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.modalContainer}>
              <ScrollView 
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {/* Header */}
                <View style={styles.header}>
                  <LinearGradient
                    colors={actionConfig.gradient}
                    style={styles.iconContainer}
                  >
                    <Ionicons name={actionConfig.icon as any} size={32} color="white" />
                  </LinearGradient>
                  
                  <Text style={styles.title}>{actionConfig.title}</Text>
                  <Text style={styles.subtitle}>{actionConfig.subtitle}</Text>
                  
                  {/* Progress Bar */}
                  <View style={styles.progressContainer}>
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressLabel}>Profile Completion</Text>
                      <View style={[
                        styles.progressBadge,
                        { backgroundColor: completionPercentage === 100 ? ElaviewColors.success : ElaviewColors.primary }
                      ]}>
                        <Text style={styles.progressBadgeText}>{completionPercentage}%</Text>
                      </View>
                    </View>
                    <View style={styles.progressBarContainer}>
                      <View style={styles.progressBarBackground} />
                      <LinearGradient
                        colors={completionPercentage === 100 ? 
                          [ElaviewColors.success, '#059669'] : 
                          [ElaviewColors.primary, ElaviewColors.secondary] as [string, string]}
                        style={[styles.progressBar, { width: `${completionPercentage}%` }]}
                      />
                    </View>
                  </View>
                </View>

                {/* Why We Need This */}
                <View style={styles.infoCard}>
                  <View style={styles.infoContent}>
                    <Ionicons name="shield-checkmark" size={20} color={ElaviewColors.primary} />
                    <View style={styles.infoText}>
                      <Text style={styles.infoTitle}>Why do we need this?</Text>
                      <Text style={styles.infoSubtitle}>{actionConfig.reason}</Text>
                    </View>
                  </View>
                </View>

                {/* Form Fields */}
                <View style={styles.formContainer}>
                  {/* Profile Image */}
                  <View style={styles.imageSection}>
                    <View style={styles.fieldLabel}>
                      <Ionicons name="camera" size={18} color={ElaviewColors.text} />
                      <Text style={styles.fieldLabelText}>Profile Photo</Text>
                      {verificationStatus.hasProfileImage && (
                        <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                      )}
                    </View>
                    
                    <View style={styles.imageContainer}>
                      <LinearGradient
                        colors={[ElaviewColors.primary, ElaviewColors.secondary] as [string, string]}
                        style={styles.imageGradientBorder}
                      >
                        <Image
                          source={{
                            uri: verificationData.profile_image || 
                                `https://ui-avatars.com/api/?name=${currentUser?.full_name}&background=e574bc&color=fff&size=96`
                          }}
                          style={styles.profileImage}
                        />
                      </LinearGradient>
                      
                      <TouchableOpacity
                        style={styles.cameraButton}
                        onPress={handleImageUpload}
                        disabled={isUploading}
                      >
                        {isUploading ? (
                          <ActivityIndicator size="small" color={ElaviewColors.primary} />
                        ) : (
                          <Ionicons name="camera" size={16} color={ElaviewColors.primary} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Phone */}
                  <View style={styles.fieldContainer}>
                    <View style={styles.fieldLabel}>
                      <Ionicons name="call" size={18} color={ElaviewColors.text} />
                      <Text style={styles.fieldLabelText}>Phone Number</Text>
                      {getRequiredFields().includes('hasPhone') && (
                        <Text style={styles.required}>*</Text>
                      )}
                      {verificationStatus.hasPhone && (
                        <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                      )}
                    </View>
                    <TextInput
                      style={styles.textInput}
                      value={verificationData.phone}
                      onChangeText={(text) => handleInputChange('phone', text)}
                      placeholder="+1 (555) 123-4567"
                      placeholderTextColor={ElaviewColors.textSecondary}
                      keyboardType="phone-pad"
                    />
                  </View>

                  {/* Company */}
                  <View style={styles.fieldContainer}>
                    <View style={styles.fieldLabel}>
                      <Ionicons name="business" size={18} color={ElaviewColors.text} />
                      <Text style={styles.fieldLabelText}>Company</Text>
                      {getRequiredFields().includes('hasCompany') && (
                        <Text style={styles.required}>*</Text>
                      )}
                      {verificationStatus.hasCompany && (
                        <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                      )}
                    </View>
                    <TextInput
                      style={styles.textInput}
                      value={verificationData.company}
                      onChangeText={(text) => handleInputChange('company', text)}
                      placeholder="Your Company Inc."
                      placeholderTextColor={ElaviewColors.textSecondary}
                    />
                  </View>

                  {/* Address */}
                  <View style={styles.fieldContainer}>
                    <View style={styles.fieldLabel}>
                      <Ionicons name="location" size={18} color={ElaviewColors.text} />
                      <Text style={styles.fieldLabelText}>Address</Text>
                      {getRequiredFields().includes('hasAddress') && (
                        <Text style={styles.required}>*</Text>
                      )}
                      {verificationStatus.hasAddress && (
                        <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                      )}
                    </View>
                    <TextInput
                      style={styles.textInput}
                      value={verificationData.address}
                      onChangeText={(text) => handleInputChange('address', text)}
                      placeholder="123 Main St, City, State, Country"
                      placeholderTextColor={ElaviewColors.textSecondary}
                    />
                  </View>

                  {/* Bio */}
                  <View style={styles.fieldContainer}>
                    <View style={styles.fieldLabel}>
                      <Ionicons name="person" size={18} color={ElaviewColors.text} />
                      <Text style={styles.fieldLabelText}>About You</Text>
                      {verificationStatus.hasBio && (
                        <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                      )}
                    </View>
                    <TextInput
                      style={[styles.textInput, styles.bioInput]}
                      value={verificationData.bio}
                      onChangeText={(text) => handleInputChange('bio', text)}
                      placeholder="Tell us about yourself and your business..."
                      placeholderTextColor={ElaviewColors.textSecondary}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                    />
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={onClose}
                  >
                    <Text style={styles.secondaryButtonText}>Maybe Later</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      { opacity: (!isComplete || isSaving) ? 0.6 : 1 }
                    ]}
                    onPress={handleSaveAndContinue}
                    disabled={!isComplete || isSaving}
                  >
                    <LinearGradient
                      colors={isComplete ? 
                        [ElaviewColors.success, '#059669'] : 
                        [ElaviewColors.primary, ElaviewColors.secondary] as [string, string]}
                      style={styles.primaryButtonGradient}
                    >
                      {isSaving ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <Ionicons 
                          name={isComplete ? "checkmark-circle" : "save"} 
                          size={20} 
                          color="white" 
                        />
                      )}
                      <Text style={styles.primaryButtonText}>
                        {isSaving ? 'Saving...' : isComplete ? 'Complete & Continue' : 'Save Progress'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  blurOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  scrollView: {
    maxHeight: height * 0.9,
  },
  scrollContent: {
    paddingVertical: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingCard: {
    backgroundColor: ElaviewColors.background,
    padding: 32,
    borderRadius: 24,
    alignItems: 'center',
    minWidth: 200,
  },
  loadingText: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    marginTop: 16,
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  progressContainer: {
    width: '100%',
    backgroundColor: ElaviewColors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  progressBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  progressBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: ElaviewColors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: ElaviewColors.border,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  infoCard: {
    backgroundColor: ElaviewColors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  infoContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: 4,
  },
  infoSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    lineHeight: 20,
  },
  formContainer: {
    marginBottom: 24,
  },
  imageSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fieldLabelText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginLeft: 8,
  },
  required: {
    color: ElaviewColors.error,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  imageContainer: {
    position: 'relative',
    marginTop: 8,
  },
  imageGradientBorder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 46,
    backgroundColor: ElaviewColors.background,
  },
  cameraButton: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ElaviewColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: ElaviewColors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  textInput: {
    backgroundColor: ElaviewColors.background,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minHeight: 56,
  },
  bioInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  primaryButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 12,
    overflow: 'hidden',
  },
  primaryButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});

export default VerificationModal;