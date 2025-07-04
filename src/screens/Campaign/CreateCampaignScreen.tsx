// File: src/screens/Campaign/CreateCampaignScreen.tsx
// Mobile Campaign Creation Screen for Elaview

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

const { width: screenWidth } = Dimensions.get('window');

// Mock data interfaces (replace with your actual entities)
interface User {
  id: string;
  full_name: string;
  email: string;
}

interface CampaignData {
  name: string;
  brand_name: string;
  start_date: Date | null;
  end_date: Date | null;
  content_type: string[];
  content_description: string;
  notes: string;
  total_budget: string;
}

const contentTypeOptions = [
  { value: 'alcohol', label: 'Alcohol & Beverages' },
  { value: 'tobacco', label: 'Tobacco & Smoking' },
  { value: 'gambling', label: 'Gambling & Betting' },
  { value: 'adult_content', label: 'Adult Content' },
  { value: 'political', label: 'Political Campaigns' },
  { value: 'religious', label: 'Religious Content' },
  { value: 'pharmaceutical', label: 'Pharmaceutical Products' },
  { value: 'weapons', label: 'Weapons & Military' },
  { value: 'fast_food', label: 'Fast Food & Restaurants' },
  { value: 'other', label: 'Other' }
];

export default function CreateCampaignScreen({ navigation }: any) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState<'start' | 'end' | null>(null);
  
  const [formData, setFormData] = useState<CampaignData>({
    name: '',
    brand_name: '',
    start_date: null,
    end_date: null,
    content_type: [],
    content_description: '',
    notes: '',
    total_budget: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      // Mock user loading - replace with actual API call
      const mockUser: User = { id: '1', full_name: 'John Doe', email: 'john@example.com' };
      setCurrentUser(mockUser);
    } catch (error) {
      console.error('Error loading user:', error);
      Alert.alert('Error', 'Failed to load user data');
      navigation.goBack();
    }
    setIsLoading(false);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) newErrors.name = 'Campaign name is required';
    if (!formData.brand_name.trim()) newErrors.brand_name = 'Brand name is required';
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (formData.start_date && formData.end_date && formData.end_date <= formData.start_date) {
      newErrors.end_date = 'End date must be after start date';
    }
    if (formData.content_type.length === 0) newErrors.content_type = 'Select at least one content type';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContentTypeChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      content_type: prev.content_type.includes(value)
        ? prev.content_type.filter(type => type !== value)
        : [...prev.content_type, value]
    }));
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || (showDatePicker === 'start' ? formData.start_date : formData.end_date);
    
    if (Platform.OS === 'android') {
      setShowDatePicker(null);
    }
    
    if (currentDate) {
      if (showDatePicker === 'start') {
        setFormData(prev => ({ ...prev, start_date: currentDate }));
      } else if (showDatePicker === 'end') {
        setFormData(prev => ({ ...prev, end_date: currentDate }));
      }
    }
  };

  const handleSaveDraft = async () => {
    if (!currentUser) return;
    
    setIsSaving(true);
    try {
      // Mock API call - replace with actual campaign creation
      const campaignData = {
        ...formData,
        advertiser_id: currentUser.id,
        status: 'draft',
        start_date: formData.start_date?.toISOString().split('T')[0] || null,
        end_date: formData.end_date?.toISOString().split('T')[0] || null,
        total_budget: formData.total_budget ? parseFloat(formData.total_budget) : 0
      };

      console.log('Saving draft campaign:', campaignData);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      Alert.alert('Success', 'Campaign saved as draft!');
      navigation.goBack();
    } catch (error) {
      console.error('Error saving campaign:', error);
      Alert.alert('Error', 'Failed to save campaign. Please try again.');
    }
    setIsSaving(false);
  };

  const handleCreateAndContinue = async () => {
    if (!validateForm() || !currentUser) return;
    
    setIsSaving(true);
    try {
      // Mock API call - replace with actual campaign creation
      const campaignData = {
        ...formData,
        advertiser_id: currentUser.id,
        status: 'planning',
        start_date: formData.start_date!.toISOString().split('T')[0],
        end_date: formData.end_date!.toISOString().split('T')[0],
        total_budget: formData.total_budget ? parseFloat(formData.total_budget) : 0
      };

      console.log('Creating campaign:', campaignData);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      Alert.alert('Success', 'Campaign created! Now select your properties.', [
        { text: 'OK', onPress: () => navigation.navigate('Browse') }
      ]);
    } catch (error) {
      console.error('Error creating campaign:', error);
      Alert.alert('Error', 'Failed to create campaign. Please try again.');
    }
    setIsSaving(false);
  };

  const formatDate = (date: Date | null): string => {
    if (!date) return 'Select date';
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const calculateDuration = (): number => {
    if (!formData.start_date || !formData.end_date) return 0;
    const diffTime = formData.end_date.getTime() - formData.start_date.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const ContentTypeCheckbox = ({ option }: { option: typeof contentTypeOptions[0] }) => {
    const isSelected = formData.content_type.includes(option.value);
    
    return (
      <TouchableOpacity
        style={[styles.contentTypeOption, isSelected && styles.contentTypeOptionSelected]}
        onPress={() => handleContentTypeChange(option.value)}
        activeOpacity={0.8}
      >
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && <Ionicons name="radio-button-on" size={16} color="white" />}
        </View>
        <Text style={[styles.contentTypeLabel, isSelected && styles.contentTypeLabelSelected]}>
          {option.label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
            style={styles.loadingIcon}
          >
            <ActivityIndicator size="large" color="white" />
          </LinearGradient>
          <Text style={styles.loadingText}>Setting up your campaign...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ElaviewColors.background} />
      
      {/* Header */}
      <BlurView intensity={30} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={ElaviewColors.text} />
        </TouchableOpacity>
        
        <LinearGradient
          colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
          style={styles.headerIcon}
        >
          <Ionicons name="radio-button-on" size={24} color="white" />
        </LinearGradient>
        
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Create Campaign</Text>
          <Text style={styles.headerSubtitle}>Define your advertising campaign details</Text>
        </View>
      </BlurView>

      <KeyboardAvoidingView 
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Campaign Information */}
          <BlurView intensity={20} style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <LinearGradient
                colors={[ElaviewColors.info, '#2563eb'] as [string, string]}
                style={styles.sectionIcon}
              >
                <Ionicons name="radio-button-on" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.sectionTitle}>Campaign Information</Text>
            </View>
            
            <View style={styles.sectionContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Campaign Name *</Text>
                <TextInput
                  style={[styles.input, errors.name && styles.inputError]}
                  value={formData.name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                  placeholder="Summer Product Launch 2024"
                  placeholderTextColor={ElaviewColors.textSecondary}
                />
                {errors.name && (
                  <View style={styles.errorContainer}>
                    <Ionicons name="warning" size={16} color={ElaviewColors.error} />
                    <Text style={styles.errorText}>{errors.name}</Text>
                  </View>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Brand Name *</Text>
                <TextInput
                  style={[styles.input, errors.brand_name && styles.inputError]}
                  value={formData.brand_name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, brand_name: text }))}
                  placeholder="Your Brand Inc."
                  placeholderTextColor={ElaviewColors.textSecondary}
                />
                {errors.brand_name && (
                  <View style={styles.errorContainer}>
                    <Ionicons name="warning" size={16} color={ElaviewColors.error} />
                    <Text style={styles.errorText}>{errors.brand_name}</Text>
                  </View>
                )}
              </View>

              <View style={styles.dateRow}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: ElaviewSpacing.sm }]}>
                  <Text style={styles.inputLabel}>Start Date *</Text>
                  <TouchableOpacity
                    style={[styles.dateButton, errors.start_date && styles.inputError]}
                    onPress={() => setShowDatePicker('start')}
                  >
                    <Ionicons name="radio-button-on" size={20} color={ElaviewColors.primary} />
                    <Text style={styles.dateButtonText}>{formatDate(formData.start_date)}</Text>
                  </TouchableOpacity>
                  {errors.start_date && (
                    <View style={styles.errorContainer}>
                      <Ionicons name="warning" size={16} color={ElaviewColors.error} />
                      <Text style={styles.errorText}>{errors.start_date}</Text>
                    </View>
                  )}
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: ElaviewSpacing.sm }]}>
                  <Text style={styles.inputLabel}>End Date *</Text>
                  <TouchableOpacity
                    style={[styles.dateButton, errors.end_date && styles.inputError]}
                    onPress={() => setShowDatePicker('end')}
                  >
                    <Ionicons name="radio-button-on" size={20} color={ElaviewColors.primary} />
                    <Text style={styles.dateButtonText}>{formatDate(formData.end_date)}</Text>
                  </TouchableOpacity>
                  {errors.end_date && (
                    <View style={styles.errorContainer}>
                      <Ionicons name="warning" size={16} color={ElaviewColors.error} />
                      <Text style={styles.errorText}>{errors.end_date}</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Total Budget (Optional)</Text>
                <View style={styles.budgetInputContainer}>
                  <Ionicons name="cash" size={20} color={ElaviewColors.success} />
                  <TextInput
                    style={styles.budgetInput}
                    value={formData.total_budget}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, total_budget: text }))}
                    placeholder="50000"
                    placeholderTextColor={ElaviewColors.textSecondary}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.tipContainer}>
                  <Ionicons name="bulb" size={16} color={ElaviewColors.warning} />
                  <Text style={styles.tipText}>Set your overall campaign budget for tracking</Text>
                </View>
              </View>
            </View>
          </BlurView>

          {/* Content Details */}
          <BlurView intensity={20} style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <LinearGradient
                colors={[ElaviewColors.success, '#059669'] as [string, string]}
                style={styles.sectionIcon}
              >
                <Ionicons name="radio-button-on" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.sectionTitle}>Content Details</Text>
            </View>
            
            <View style={styles.sectionContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Content Types *</Text>
                <View style={styles.contentTypesGrid}>
                  {contentTypeOptions.map((option) => (
                    <ContentTypeCheckbox key={option.value} option={option} />
                  ))}
                </View>
                {errors.content_type && (
                  <View style={styles.errorContainer}>
                    <Ionicons name="warning" size={16} color={ElaviewColors.error} />
                    <Text style={styles.errorText}>{errors.content_type}</Text>
                  </View>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Content Description</Text>
                <TextInput
                  style={styles.textArea}
                  value={formData.content_description}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, content_description: text }))}
                  placeholder="Describe your advertising content, creative approach, target audience, and key messages..."
                  placeholderTextColor={ElaviewColors.textSecondary}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Additional Notes</Text>
                <TextInput
                  style={styles.textArea}
                  value={formData.notes}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, notes: text }))}
                  placeholder="Any additional information about your campaign, special requirements, or preferences..."
                  placeholderTextColor={ElaviewColors.textSecondary}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </BlurView>

          {/* Campaign Summary */}
          {(formData.start_date && formData.end_date) && (
            <BlurView intensity={20} style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <LinearGradient
                  colors={[ElaviewColors.warning, '#d97706'] as [string, string]}
                  style={styles.sectionIcon}
                >
                  <Ionicons name="radio-button-on" size={20} color="white" />
                </LinearGradient>
                <Text style={styles.sectionTitle}>Campaign Summary</Text>
              </View>
              
              <View style={styles.summaryContent}>
                <View style={styles.summaryItem}>
                  <Ionicons name="time" size={16} color={ElaviewColors.info} />
                  <Text style={styles.summaryLabel}>Duration:</Text>
                  <Text style={styles.summaryValue}>{calculateDuration()} days</Text>
                </View>
                
                {formData.total_budget && (
                  <View style={styles.summaryItem}>
                    <Ionicons name="cash" size={16} color={ElaviewColors.success} />
                    <Text style={styles.summaryLabel}>Budget:</Text>
                    <Text style={styles.summaryValue}>
                      ${parseFloat(formData.total_budget).toLocaleString()}
                    </Text>
                  </View>
                )}
                
                {formData.content_type.length > 0 && (
                  <View style={styles.summaryItem}>
                    <Ionicons name="radio-button-on" size={16} color={ElaviewColors.primary} />
                    <Text style={styles.summaryLabel}>Content Types:</Text>
                    <Text style={styles.summaryValue}>{formData.content_type.length} selected</Text>
                  </View>
                )}
              </View>
            </BlurView>
          )}

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.draftButton}
              onPress={handleSaveDraft}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              <Ionicons name="save" size={20} color={ElaviewColors.primary} />
              <Text style={styles.draftButtonText}>Save as Draft</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.primaryButton, isSaving && styles.primaryButtonDisabled]}
              onPress={handleCreateAndContinue}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isSaving 
                  ? [ElaviewColors.textSecondary, ElaviewColors.textLight] as [string, string]
                  : [ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]
                }
                style={styles.primaryButtonGradient}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Ionicons name="rocket" size={20} color="white" />
                )}
                <Text style={styles.primaryButtonText}>
                  {isSaving ? 'Creating...' : 'Create & Select Properties'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Help Card */}
          <BlurView intensity={20} style={styles.helpCard}>
            <Ionicons name="bulb" size={32} color={ElaviewColors.info} />
            <Text style={styles.helpTitle}>Need Help?</Text>
            <Text style={styles.helpText}>
              Our team is here to help you create the perfect campaign. Contact support for personalized assistance.
            </Text>
          </BlurView>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <Modal
          visible={true}
          transparent
          animationType="slide"
          onRequestClose={() => setShowDatePicker(null)}
        >
          <View style={styles.datePickerOverlay}>
            <BlurView intensity={20} style={styles.datePickerModal}>
              <View style={styles.datePickerHeader}>
                <Text style={styles.datePickerTitle}>
                  Select {showDatePicker === 'start' ? 'Start' : 'End'} Date
                </Text>
                <TouchableOpacity onPress={() => setShowDatePicker(null)}>
                  <Ionicons name="close" size={24} color={ElaviewColors.text} />
                </TouchableOpacity>
              </View>
              
              <DateTimePicker
                value={showDatePicker === 'start' ? formData.start_date || new Date() : formData.end_date || new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
                minimumDate={showDatePicker === 'start' ? new Date() : formData.start_date || new Date()}
                textColor={ElaviewColors.text}
                themeVariant="light"
              />
              
              {Platform.OS === 'ios' && (
                <TouchableOpacity
                  style={styles.datePickerDoneButton}
                  onPress={() => setShowDatePicker(null)}
                >
                  <Text style={styles.datePickerDoneText}>Done</Text>
                </TouchableOpacity>
              )}
            </BlurView>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    overflow: 'hidden',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${ElaviewColors.textSecondary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xl,
  },
  sectionCard: {
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.lg,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    backgroundColor: `${ElaviewColors.primary}10`,
    borderBottomWidth: 1,
    borderBottomColor: `${ElaviewColors.border}30`,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  sectionContent: {
    padding: ElaviewSpacing.lg,
  },
  inputGroup: {
    marginBottom: ElaviewSpacing.lg,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
  },
  input: {
    backgroundColor: `${ElaviewColors.surface}80`,
    borderRadius: ElaviewBorderRadius.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  inputError: {
    borderColor: ElaviewColors.error,
  },
  textArea: {
    backgroundColor: `${ElaviewColors.surface}80`,
    borderRadius: ElaviewBorderRadius.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minHeight: 100,
  },
  budgetInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.surface}80`,
    borderRadius: ElaviewBorderRadius.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    gap: ElaviewSpacing.sm,
  },
  budgetInput: {
    flex: 1,
    fontSize: 16,
    color: ElaviewColors.text,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.surface}80`,
    borderRadius: ElaviewBorderRadius.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    gap: ElaviewSpacing.sm,
  },
  dateButtonText: {
    fontSize: 16,
    color: ElaviewColors.text,
    flex: 1,
  },
  contentTypesGrid: {
    gap: ElaviewSpacing.sm,
  },
  contentTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    backgroundColor: `${ElaviewColors.surface}50`,
    gap: ElaviewSpacing.md,
  },
  contentTypeOptionSelected: {
    borderColor: ElaviewColors.primary,
    backgroundColor: `${ElaviewColors.primary}10`,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: ElaviewColors.border,
    backgroundColor: ElaviewColors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    borderColor: ElaviewColors.primary,
    backgroundColor: ElaviewColors.primary,
  },
  contentTypeLabel: {
    fontSize: 14,
    color: ElaviewColors.text,
    flex: 1,
  },
  contentTypeLabelSelected: {
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: ElaviewSpacing.sm,
    gap: ElaviewSpacing.xs,
  },
  errorText: {
    fontSize: 14,
    color: ElaviewColors.error,
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: ElaviewSpacing.sm,
    gap: ElaviewSpacing.sm,
  },
  tipText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    flex: 1,
  },
  summaryCard: {
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.lg,
    overflow: 'hidden',
    shadowColor: ElaviewColors.warning,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    backgroundColor: `${ElaviewColors.warning}10`,
    borderBottomWidth: 1,
    borderBottomColor: `${ElaviewColors.border}30`,
  },
  summaryContent: {
    padding: ElaviewSpacing.lg,
    gap: ElaviewSpacing.md,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
    backgroundColor: `${ElaviewColors.surface}50`,
    borderRadius: ElaviewBorderRadius.md,
    gap: ElaviewSpacing.sm,
  },
  summaryLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    flex: 1,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  actionsContainer: {
    gap: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
  },
  draftButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    borderWidth: 1,
    borderColor: ElaviewColors.primary,
    backgroundColor: `${ElaviewColors.primary}10`,
    gap: ElaviewSpacing.sm,
  },
  draftButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  primaryButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButtonDisabled: {
    shadowOpacity: 0.1,
  },
  primaryButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ElaviewSpacing.md,
    gap: ElaviewSpacing.sm,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  helpCard: {
    padding: ElaviewSpacing.xl,
    borderRadius: ElaviewBorderRadius.lg,
    alignItems: 'center',
    overflow: 'hidden',
  },
  helpTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.sm,
  },
  helpText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  datePickerModal: {
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    paddingTop: ElaviewSpacing.lg,
    paddingBottom: ElaviewSpacing.xl,
    overflow: 'hidden',
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingBottom: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  datePickerDoneButton: {
    alignSelf: 'center',
    paddingHorizontal: ElaviewSpacing.xl,
    paddingVertical: ElaviewSpacing.md,
    backgroundColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.md,
    marginTop: ElaviewSpacing.lg,
  },
  datePickerDoneText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});