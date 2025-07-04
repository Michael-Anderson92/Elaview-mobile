// File: src/components/AreaFormModal.tsx
// Mobile-optimized area form modal with enhanced UX

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AdvertisingArea, AdvertisingAreaService } from '../entities/all';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface AreaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  propertyId: string;
  initialData?: any;
}

const AreaFormModal: React.FC<AreaFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  propertyId,
  initialData,
}) => {
  const isEditing = !!initialData;
  const [formData, setFormData] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const areaTypes = [
    { value: 'billboard', label: 'Billboard', icon: 'rectangle' },
    { value: 'digital_display', label: 'Digital Display', icon: 'tv' },
    { value: 'window_display', label: 'Window Display', icon: 'storefront' },
    { value: 'vehicle_wrap', label: 'Vehicle Wrap', icon: 'car' },
    { value: 'poster', label: 'Poster', icon: 'image' },
    { value: 'other', label: 'Other', icon: 'ellipsis-horizontal' },
  ];

  useEffect(() => {
    if (isEditing && initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        title: '',
        description: '',
        type: '',
        pricing: { daily_rate: '' },
        dimensions: { width: '', height: '' },
        status: 'active',
      });
    }
    setErrors({});
  }, [initialData, isEditing, isOpen]);

  const handleChange = (path: string, value: any) => {
    setFormData((prev: any) => {
      const keys = path.split('.');
      if (keys.length === 1) {
        return { ...prev, [keys[0]]: value };
      }
      
      const newForm = { ...prev };
      let current = newForm;
      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...current[keys[i]] };
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      return newForm;
    });

    // Clear error for this field
    if (errors[path]) {
      setErrors(prev => ({ ...prev, [path]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title?.trim()) {
      newErrors.title = 'Area title is required';
    }
    if (!formData.type) {
      newErrors.type = 'Area type is required';
    }
    if (!formData.pricing?.daily_rate || formData.pricing.daily_rate <= 0) {
      newErrors['pricing.daily_rate'] = 'Daily rate must be greater than 0';
    }
    if (!formData.dimensions?.width?.trim()) {
      newErrors['dimensions.width'] = 'Width is required';
    }
    if (!formData.dimensions?.height?.trim()) {
      newErrors['dimensions.height'] = 'Height is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Vibration.vibrate(100);
      return;
    }

    setIsLoading(true);
    try {
      if (isEditing) {
        await AdvertisingAreaService.update(initialData.id, formData);
      } else {
        await AdvertisingAreaService.create({ ...formData, property_id: propertyId });
      }
      Vibration.vibrate(50);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to save area:', error);
      Alert.alert('Error', 'Failed to save area. Please try again.');
      Vibration.vibrate(100);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    Vibration.vibrate(50);
    onClose();
  };

  const handleTypeSelect = (type: string) => {
    Vibration.vibrate(50);
    handleChange('type', type);
    setShowTypePicker(false);
  };

  const getSelectedTypeLabel = () => {
    const selected = areaTypes.find(t => t.value === formData.type);
    return selected ? selected.label : 'Select area type';
  };

  const renderFormField = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    placeholder: string,
    error?: string,
    keyboardType: any = 'default',
    multiline = false
  ) => (
    <View style={styles.formField}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
          error && styles.inputError
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );

  const renderTypePicker = () => (
    <Modal
      visible={showTypePicker}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowTypePicker(false)}
    >
      <View style={styles.pickerOverlay}>
        <BlurView intensity={20} style={styles.pickerBlur}>
          <TouchableOpacity
            style={styles.pickerDismiss}
            onPress={() => setShowTypePicker(false)}
            activeOpacity={1}
          />
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Area Type</Text>
              <TouchableOpacity
                onPress={() => setShowTypePicker(false)}
                style={styles.pickerClose}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.pickerContent}>
              {areaTypes.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.typeOption,
                    formData.type === type.value && styles.selectedTypeOption
                  ]}
                  onPress={() => handleTypeSelect(type.value)}
                  activeOpacity={0.7}
                >
                  <Ionicons 
                    name={type.icon as any} 
                    size={24} 
                    color={formData.type === type.value ? ElaviewColors.primary : '#6B7280'} 
                  />
                  <Text style={[
                    styles.typeLabel,
                    formData.type === type.value && styles.selectedTypeLabel
                  ]}>
                    {type.label}
                  </Text>
                  {formData.type === type.value && (
                    <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </BlurView>
      </View>
    </Modal>
  );

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Header */}
          <View style={styles.header}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.headerGradient}
            >
              <View style={styles.headerContent}>
                <View style={styles.headerLeft}>
                  <View style={styles.headerIcon}>
                    <Ionicons name="location" size={24} color="white" />
                  </View>
                  <Text style={styles.headerTitle}>
                    {isEditing ? 'Edit' : 'Add New'} Advertising Area
                  </Text>
                </View>
                
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeButton}
                  activeOpacity={0.8}
                >
                  <View style={styles.closeButtonBackground}>
                    <Ionicons name="close" size={20} color={ElaviewColors.primary} />
                  </View>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>

          {/* Form Content */}
          <ScrollView 
            style={styles.content}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Area Title */}
            {renderFormField(
              'Area Title',
              formData.title || '',
              (text) => handleChange('title', text),
              'e.g., Rooftop Billboard - North Face',
              errors.title
            )}

            {/* Area Type */}
            <View style={styles.formField}>
              <Text style={styles.label}>Area Type</Text>
              <TouchableOpacity
                style={[styles.input, errors.type && styles.inputError]}
                onPress={() => setShowTypePicker(true)}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.inputText,
                  !formData.type && styles.placeholderText
                ]}>
                  {getSelectedTypeLabel()}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </TouchableOpacity>
              {errors.type && <Text style={styles.errorText}>{errors.type}</Text>}
            </View>

            {/* Daily Rate */}
            {renderFormField(
              'Daily Rate ($)',
              formData.pricing?.daily_rate?.toString() || '',
              (text) => handleChange('pricing.daily_rate', parseFloat(text) || 0),
              'e.g., 250',
              errors['pricing.daily_rate'],
              'numeric'
            )}

            {/* Dimensions */}
            <View style={styles.formField}>
              <Text style={styles.label}>Dimensions</Text>
              <View style={styles.dimensionsContainer}>
                <View style={styles.dimensionField}>
                  <TextInput
                    style={[styles.input, errors['dimensions.width'] && styles.inputError]}
                    value={formData.dimensions?.width || ''}
                    onChangeText={(text) => handleChange('dimensions.width', text)}
                    placeholder="Width (ft)"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                  />
                </View>
                <Text style={styles.dimensionSeparator}>×</Text>
                <View style={styles.dimensionField}>
                  <TextInput
                    style={[styles.input, errors['dimensions.height'] && styles.inputError]}
                    value={formData.dimensions?.height || ''}
                    onChangeText={(text) => handleChange('dimensions.height', text)}
                    placeholder="Height (ft)"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                  />
                </View>
              </View>
              {(errors['dimensions.width'] || errors['dimensions.height']) && (
                <Text style={styles.errorText}>
                  {errors['dimensions.width'] || errors['dimensions.height']}
                </Text>
              )}
            </View>

            {/* Description */}
            {renderFormField(
              'Description',
              formData.description || '',
              (text) => handleChange('description', text),
              'Specific details about this area',
              errors.description,
              'default',
              true
            )}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <BlurView intensity={10} style={styles.footerBlur}>
              <View style={styles.footerContent}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={handleSubmit}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.submitGradient}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Ionicons name="checkmark" size={20} color="white" />
                    )}
                    <Text style={styles.submitButtonText}>
                      {isLoading ? 'Saving...' : (isEditing ? 'Save Changes' : 'Create Area')}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </BlurView>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Type Picker Modal */}
      {renderTypePicker()}
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  headerIcon: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
  },
  closeButton: {
    marginLeft: 12,
  },
  closeButtonBackground: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  formField: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    fontSize: 16,
    color: '#1F2937',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  inputText: {
    fontSize: 16,
    color: '#1F2937',
    flex: 1,
  },
  placeholderText: {
    color: '#9CA3AF',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  dimensionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dimensionField: {
    flex: 1,
  },
  dimensionSeparator: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  footerContent: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  submitButton: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  submitGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  pickerBlur: {
    flex: 1,
  },
  pickerDismiss: {
    flex: 1,
  },
  pickerContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  pickerClose: {
    padding: 4,
  },
  pickerContent: {
    maxHeight: 300,
  },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  selectedTypeOption: {
    backgroundColor: `${ElaviewColors.primary}15`,
  },
  typeLabel: {
    fontSize: 16,
    color: '#1F2937',
    flex: 1,
  },
  selectedTypeLabel: {
    color: ElaviewColors.primary,
    fontWeight: '600',
  },
});

export default AreaFormModal;