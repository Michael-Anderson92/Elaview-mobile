// File: src/screens/Property/CreatePropertyScreen.tsx
// Mobile Property Creation Screen for Elaview - Multi-step wizard

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  Image,
  Dimensions,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

const { width: screenWidth } = Dimensions.get('window');

// Default area template
const defaultArea = {
  title: '',
  description: '',
  type: '',
  pricing: { daily_rate: '' },
  dimensions: { width: '', height: '' },
  features: [],
  content_restrictions: { prohibited_content: [] },
  images: []
};

interface PropertyLocation {
  address: string;
  city: string;
  zipcode: string;
  latitude: number | null;
  longitude: number | null;
}

interface PropertyFormData {
  name: string;
  type: string;
  description: string;
  location: PropertyLocation;
  photos: string[];
}

type PropertyFormErrors = {
  name?: string;
  type?: string;
  location_address?: string;
  location?: string;
  photos?: string;
  areas?: string;
  [key: string]: string | undefined;
};

// Photo Uploader Component
const PhotoUploader = ({ photos, onPhotosChange, maxPhotos = 5, required = false, label = "Photos" }) => {
  const [uploading, setUploading] = useState(false);

  const pickImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets) {
        setUploading(true);
        // Simulate upload delay
        setTimeout(() => {
          const newUrls = result.assets.map(asset => asset.uri);
          const updatedPhotos = [...photos, ...newUrls].slice(0, maxPhotos);
          onPhotosChange(updatedPhotos);
          setUploading(false);
        }, 1000);
      }
    } catch (error) {
      console.error('Image picking failed:', error);
      Alert.alert('Error', 'Failed to pick images. Please try again.');
      setUploading(false);
    }
  };

  const removePhoto = (index) => {
    const updatedPhotos = photos.filter((_, i) => i !== index);
    onPhotosChange(updatedPhotos);
  };

  return (
    <View style={styles.photoUploaderContainer}>
      <Text style={styles.photoLabel}>
        {label} {required && '*'} ({photos.length}/{maxPhotos})
      </Text>
      
      <View style={styles.photoGrid}>
        {photos.map((photo, index) => (
          <View key={index} style={styles.photoContainer}>
            <Image source={{ uri: photo }} style={styles.photoImage} />
            <TouchableOpacity
              style={styles.removePhotoButton}
              onPress={() => removePhoto(index)}
            >
              <Ionicons name="trash" size={16} color="white" />
            </TouchableOpacity>
          </View>
        ))}
        
        {photos.length < maxPhotos && (
          <TouchableOpacity
            style={styles.addPhotoButton}
            onPress={pickImages}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator size={24} color={ElaviewColors.primary} />
            ) : (
              <>
                <LinearGradient
                  colors={[ElaviewColors.primary + '20', ElaviewColors.primaryLight + '20'] as [string, string]}
                  style={styles.addPhotoIcon}
                >
                  <Ionicons name="camera" size={24} color={ElaviewColors.primary} />
                </LinearGradient>
                <Text style={styles.addPhotoText}>Add Photo</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
      
      {required && photos.length === 0 && (
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={16} color={ElaviewColors.error} />
          <Text style={styles.errorText}>At least one photo is required</Text>
        </View>
      )}
    </View>
  );
};

// Custom Select Modal Component
const SelectModal = ({ visible, options, value, onSelect, onClose, placeholder }) => {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <BlurView intensity={50} style={styles.modalBlur}>
          <View style={styles.selectModal}>
            <View style={styles.selectModalHeader}>
              <Text style={styles.selectModalTitle}>Select Option</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={ElaviewColors.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.selectOption,
                    value === item.value && styles.selectOptionSelected
                  ]}
                  onPress={() => {
                    onSelect(item.value);
                    onClose();
                  }}
                >
                  <Text style={[
                    styles.selectOptionText,
                    value === item.value && styles.selectOptionTextSelected
                  ]}>
                    {item.label}
                  </Text>
                  {value === item.value && (
                    <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </BlurView>
      </View>
    </Modal>
  );
};

// Custom Checkbox Component
const CustomCheckbox = ({ checked, onToggle, label }) => {
  return (
    <TouchableOpacity style={styles.checkboxContainer} onPress={onToggle}>
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Ionicons name="checkmark" size={16} color="white" />}
      </View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </TouchableOpacity>
  );
};

// Step 1: Property Basics
const PropertyBasicsStep = ({ formData, setFormData, errors, setErrors }) => {
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);

  const propertyTypes = [
    { value: 'building', label: 'Commercial Building' },
    { value: 'vehicle_fleet', label: 'Vehicle Fleet' },
    { value: 'event_venue', label: 'Event Venue' },
    { value: 'transit_station', label: 'Transit Station' },
    { value: 'other', label: 'Other' },
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleLocationChange = (field, value) => {
    setFormData(prev => ({ ...prev, location: { ...prev.location, [field]: value } }));
  };

  const handlePhotosChange = (photos) => {
    setFormData(prev => ({ ...prev, photos: photos }));
    if (errors.photos) setErrors(prev => ({ ...prev, photos: null }));
  };

  const handleMapPress = (event) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setFormData(prev => ({
      ...prev,
      location: { ...prev.location, latitude, longitude }
    }));
    if (errors.location) setErrors(prev => ({ ...prev, location: null }));
  };

  return (
    <ScrollView style={styles.stepContainer} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.stepHeader}>
        <LinearGradient
          colors={[ElaviewColors.info, ElaviewColors.info + '80'] as [string, string]}
          style={styles.stepIconContainer}
        >
          <Ionicons name="business" size={32} color="white" />
        </LinearGradient>
        <Text style={styles.stepTitle}>Tell us about your property</Text>
        <Text style={styles.stepDescription}>We'll start with the basic information and showcase photos</Text>
      </View>

      {/* Form Fields */}
      <View style={styles.formContainer}>
        {/* Property Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Property Name *</Text>
          <TextInput
            style={[styles.textInput, errors.name && styles.inputError]}
            value={formData.name}
            onChangeText={(value) => handleInputChange('name', value)}
            placeholder="e.g., The Grand Metro Building"
            placeholderTextColor={ElaviewColors.textSecondary}
          />
          {errors.name && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning" size={16} color={ElaviewColors.error} />
              <Text style={styles.errorText}>{errors.name}</Text>
            </View>
          )}
        </View>

        {/* Property Type */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Property Type *</Text>
          <TouchableOpacity
            style={[styles.selectInput, errors.type && styles.inputError]}
            onPress={() => setShowTypeModal(true)}
          >
            <Text style={[
              styles.selectInputText,
              !formData.type && styles.selectInputPlaceholder
            ]}>
              {formData.type ? propertyTypes.find(t => t.value === formData.type)?.label : 'Select property type'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={ElaviewColors.textSecondary} />
          </TouchableOpacity>
          {errors.type && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning" size={16} color={ElaviewColors.error} />
              <Text style={styles.errorText}>{errors.type}</Text>
            </View>
          )}
        </View>

        {/* Property Photos */}
        <PhotoUploader
          photos={formData.photos || []}
          onPhotosChange={handlePhotosChange}
          maxPhotos={5}
          required={true}
          label="Property Photos"
        />
        {errors.photos && (
          <View style={styles.errorContainer}>
            <Ionicons name="warning" size={16} color={ElaviewColors.error} />
            <Text style={styles.errorText}>{errors.photos}</Text>
          </View>
        )}

        {/* Address */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Street Address *</Text>
          <TextInput
            style={[styles.textInput, errors.location_address && styles.inputError]}
            value={formData.location.address}
            onChangeText={(value) => handleLocationChange('address', value)}
            placeholder="123 Main Street"
            placeholderTextColor={ElaviewColors.textSecondary}
          />
          {errors.location_address && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning" size={16} color={ElaviewColors.error} />
              <Text style={styles.errorText}>{errors.location_address}</Text>
            </View>
          )}
        </View>

        {/* City and Zip */}
        <View style={styles.inputRow}>
          <View style={styles.inputHalf}>
            <Text style={styles.inputLabel}>City</Text>
            <TextInput
              style={styles.textInput}
              value={formData.location.city}
              onChangeText={(value) => handleLocationChange('city', value)}
              placeholder="New York"
              placeholderTextColor={ElaviewColors.textSecondary}
            />
          </View>
          <View style={styles.inputHalf}>
            <Text style={styles.inputLabel}>Zip Code</Text>
            <TextInput
              style={styles.textInput}
              value={formData.location.zipcode}
              onChangeText={(value) => handleLocationChange('zipcode', value)}
              placeholder="10001"
              placeholderTextColor={ElaviewColors.textSecondary}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Map */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Property Location on Map *</Text>
          <Text style={styles.inputDescription}>Tap on the map to set your property location</Text>
          <View style={[styles.mapContainer, errors.location && styles.inputError]}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: formData.location.latitude || 39.8283,
                longitude: formData.location.longitude || -98.5795,
                latitudeDelta: 0.0922,
                longitudeDelta: 0.0421,
              }}
              onPress={handleMapPress}
            >
              {formData.location.latitude && formData.location.longitude && (
                <Marker
                  coordinate={{
                    latitude: formData.location.latitude,
                    longitude: formData.location.longitude,
                  }}
                />
              )}
            </MapView>
            {isGeocoding && (
              <View style={styles.geocodingOverlay}>
                <BlurView intensity={80} style={styles.geocodingBlur}>
                  <ActivityIndicator size="large" color={ElaviewColors.primary} />
                  <Text style={styles.geocodingText}>Finding location...</Text>
                </BlurView>
              </View>
            )}
          </View>
          {errors.location && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning" size={16} color={ElaviewColors.error} />
              <Text style={styles.errorText}>{errors.location}</Text>
            </View>
          )}
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Property Description</Text>
          <TextInput
            style={[styles.textArea]}
            value={formData.description}
            onChangeText={(value) => handleInputChange('description', value)}
            placeholder="Describe your property, its location benefits, target audience reach, and any unique features..."
            placeholderTextColor={ElaviewColors.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </View>

      {/* Select Modal */}
      <SelectModal
        visible={showTypeModal}
        options={propertyTypes}
        value={formData.type}
        onSelect={(value) => handleInputChange('type', value)}
        onClose={() => setShowTypeModal(false)}
        placeholder="Select property type"
      />
    </ScrollView>
  );
};

// Step 2: Advertising Areas (Simplified for length - full implementation would include all area management)
const AdvertisingAreasStep = ({ areas, setAreas, currentArea, setCurrentArea, isEditing, setIsEditing }) => {
  const [showForm, setShowForm] = useState(false);

  const handleAddArea = () => {
    setCurrentArea(defaultArea);
    setIsEditing(false);
    setShowForm(true);
  };

  return (
    <ScrollView style={styles.stepContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.stepHeader}>
        <LinearGradient
          colors={[ElaviewColors.success, ElaviewColors.success + '80'] as [string, string]}
          style={styles.stepIconContainer}
        >
          <Ionicons name="radio-button-on" size={32} color="white" />
        </LinearGradient>
        <Text style={styles.stepTitle}>Add Advertising Spaces</Text>
        <Text style={styles.stepDescription}>Define the specific areas where advertisers can showcase their content</Text>
      </View>

      {/* Add Space Options */}
      <View style={styles.addSpaceOptions}>
        <TouchableOpacity style={styles.addSpaceCard} onPress={handleAddArea}>
          <LinearGradient
            colors={[ElaviewColors.primary + '10', ElaviewColors.primaryLight + '10'] as [string, string]}
            style={styles.addSpaceCardGradient}
          >
            <View style={styles.addSpaceCardIcon}>
              <Ionicons name="add" size={40} color={ElaviewColors.primary} />
            </View>
            <Text style={styles.addSpaceCardTitle}>Add a Single Space</Text>
            <Text style={styles.addSpaceCardDescription}>
              Define a unique advertising opportunity on your property.
            </Text>
            <View style={styles.addSpaceButton}>
              <Text style={styles.addSpaceButtonText}>Add One Space</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {areas.length === 0 && (
        <View style={styles.warningContainer}>
          <Ionicons name="warning" size={24} color={ElaviewColors.warning} />
          <Text style={styles.warningText}>
            You need to add at least one advertising space to complete your property listing.
          </Text>
        </View>
      )}
    </ScrollView>
  );
};

// Step 3: Review
const ReviewStep = ({ formData, areas }) => {
  return (
    <ScrollView style={styles.stepContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.stepHeader}>
        <LinearGradient
          colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
          style={styles.stepIconContainer}
        >
          <Ionicons name="trophy" size={32} color="white" />
        </LinearGradient>
        <Text style={styles.stepTitle}>Review Your Listing</Text>
        <Text style={styles.stepDescription}>Please review all information before publishing your property</Text>
      </View>

      <View style={styles.reviewCard}>
        <BlurView intensity={20} style={styles.reviewCardBlur}>
          <View style={styles.reviewCardContent}>
            <View style={styles.reviewCardHeader}>
              <Ionicons name="business" size={24} color={ElaviewColors.info} />
              <Text style={styles.reviewCardTitle}>Property Information</Text>
            </View>
            
            <View style={styles.reviewInfoItem}>
              <Text style={styles.reviewInfoLabel}>Property Name</Text>
              <Text style={styles.reviewInfoValue}>{formData.name}</Text>
            </View>

            <View style={styles.reviewInfoItem}>
              <Text style={styles.reviewInfoLabel}>Type</Text>
              <Text style={styles.reviewInfoValue}>{formData.type?.replace('_', ' ')}</Text>
            </View>

            <View style={styles.reviewInfoItem}>
              <Text style={styles.reviewInfoLabel}>Address</Text>
              <Text style={styles.reviewInfoValue}>
                {formData.location.address}
                {formData.location.city && `, ${formData.location.city}`}
                {formData.location.zipcode && `, ${formData.location.zipcode}`}
              </Text>
            </View>

            {formData.description && (
              <View style={styles.reviewInfoItem}>
                <Text style={styles.reviewInfoLabel}>Description</Text>
                <Text style={styles.reviewInfoValue}>{formData.description}</Text>
              </View>
            )}
          </View>
        </BlurView>
      </View>

      <View style={styles.successContainer}>
        <Ionicons name="checkmark-circle" size={24} color={ElaviewColors.success} />
        <Text style={styles.successText}>
          Once submitted, your property will be visible to advertisers on Elaview. You can always edit your listing later from your dashboard.
        </Text>
      </View>
    </ScrollView>
  );
};

// Main Component
export default function CreatePropertyScreen({ navigation }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSavedData, setHasSavedData] = useState(false);
  const [formData, setFormData] = useState<PropertyFormData>({
    name: '',
    type: '',
    description: '',
    location: {
      address: '',
      city: '',
      zipcode: '',
      latitude: null,
      longitude: null,
    },
    photos: []
  });
  const [areas, setAreas] = useState<typeof defaultArea[]>([]);
  const [currentArea, setCurrentArea] = useState(defaultArea);
  const [isEditing, setIsEditing] = useState(false);
  const [errors, setErrors] = useState<PropertyFormErrors>({});

  const steps = [
    { number: 1, title: 'Property Info', description: 'Basic details & photos', icon: 'business' },
    { number: 2, title: 'Ad Spaces', description: 'Define spaces', icon: 'radio-button-on' },
    { number: 3, title: 'Review', description: 'Final check', icon: 'trophy' }
  ];

  const validateStep = (step: number) => {
    const newErrors: PropertyFormErrors = {};

    if (step === 1) {
      if (!formData.name.trim()) newErrors.name = 'Property name is required.';
      if (!formData.type) newErrors.type = 'Property type is required.';
      if (!formData.location.address.trim()) newErrors.location_address = 'Address is required.';
      if (formData.location.latitude === null || formData.location.longitude === null) {
        newErrors.location = 'Please select a location on the map.';
      }
      if (!formData.photos || formData.photos.length === 0) {
        newErrors.photos = 'At least one property photo is required.';
      }
    } else if (step === 2) {
      if (areas.length === 0) {
        newErrors.areas = 'Please add at least one advertising space.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 3));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      Alert.alert(
        'Success!',
        'Your property has been listed successfully.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Failed to create property:', error);
      Alert.alert('Error', 'Failed to create property. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <PropertyBasicsStep
            formData={formData}
            setFormData={setFormData}
            errors={errors}
            setErrors={setErrors}
          />
        );
      case 2:
        return (
          <AdvertisingAreasStep
            areas={areas}
            setAreas={setAreas}
            currentArea={currentArea}
            setCurrentArea={setCurrentArea}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
          />
        );
      case 3:
        return <ReviewStep formData={formData} areas={areas} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[ElaviewColors.background, ElaviewColors.backgroundSecondary] as [string, string]}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={ElaviewColors.text} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.headerIcon}
            >
              <Ionicons name="business" size={32} color="white" />
            </LinearGradient>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>List Your Property</Text>
              <Text style={styles.headerSubtitle}>Create your property listing and start earning</Text>
            </View>
          </View>
        </View>

        {/* Progress Steps */}
        <View style={styles.progressContainer}>
          <BlurView intensity={20} style={styles.progressBlur}>
            <View style={styles.progressContent}>
              {steps.map((step, index) => (
                <View key={step.number} style={styles.progressStep}>
                  <View style={styles.progressStepContent}>
                    <View style={[
                      styles.progressStepIcon,
                      currentStep >= step.number && styles.progressStepIconActive
                    ]}>
                      <LinearGradient
                        colors={currentStep >= step.number 
                          ? [ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]
                          : ['transparent', 'transparent'] as [string, string]
                        }
                        style={styles.progressStepIconGradient}
                      >
                        {currentStep > step.number ? (
                          <Ionicons name="checkmark" size={24} color="white" />
                        ) : (
                          <Ionicons 
                            name={step.icon as any} 
                            size={24} 
                            color={currentStep >= step.number ? "white" : ElaviewColors.textSecondary} 
                          />
                        )}
                      </LinearGradient>
                    </View>
                    <View style={styles.progressStepText}>
                      <Text style={[
                        styles.progressStepTitle,
                        currentStep >= step.number && styles.progressStepTitleActive
                      ]}>
                        {step.title}
                      </Text>
                      <Text style={styles.progressStepDescription}>{step.description}</Text>
                    </View>
                  </View>
                  {index < steps.length - 1 && (
                    <View style={[
                      styles.progressStepConnector,
                      currentStep > step.number && styles.progressStepConnectorActive
                    ]} />
                  )}
                </View>
              ))}
            </View>
          </BlurView>
        </View>

        {/* Step Content */}
        <View style={styles.stepContent}>
          {renderStep()}
        </View>

        {/* Navigation */}
        <View style={styles.navigation}>
          <TouchableOpacity
            style={[styles.navButton, styles.backNavButton, currentStep === 1 && styles.navButtonDisabled]}
            onPress={handleBack}
            disabled={currentStep === 1}
          >
            <Ionicons name="arrow-back" size={20} color={currentStep === 1 ? ElaviewColors.textSecondary : ElaviewColors.text} />
            <Text style={[styles.navButtonText, currentStep === 1 && styles.navButtonTextDisabled]}>Back</Text>
          </TouchableOpacity>

          {currentStep < 3 ? (
            <TouchableOpacity
              style={[styles.navButton, styles.nextNavButton]}
              onPress={handleNext}
            >
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                style={styles.nextNavButtonGradient}
              >
                <Text style={styles.nextNavButtonText}>Continue</Text>
                <Ionicons name="arrow-forward" size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.navButton, styles.submitNavButton]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              <LinearGradient
                colors={[ElaviewColors.success, ElaviewColors.success + '80'] as [string, string]}
                style={styles.submitNavButtonGradient}
              >
                {isLoading ? (
                  <>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.submitNavButtonText}>Creating Listing...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="sparkles" size={20} color="white" />
                    <Text style={styles.submitNavButtonText}>Complete Listing</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    gap: ElaviewSpacing.md,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: ElaviewBorderRadius.full,
    backgroundColor: ElaviewColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: ElaviewSpacing.md,
  },
  headerIcon: {
    width: 60,
    height: 60,
    borderRadius: ElaviewBorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
  },
  progressContainer: {
    marginHorizontal: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  progressBlur: {
    padding: ElaviewSpacing.lg,
  },
  progressContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressStep: {
    flex: 1,
    alignItems: 'center',
  },
  progressStepContent: {
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  progressStepIcon: {
    width: 60,
    height: 60,
    borderRadius: ElaviewBorderRadius.xl,
    borderWidth: 2,
    borderColor: ElaviewColors.border,
    marginBottom: ElaviewSpacing.md,
    overflow: 'hidden',
  },
  progressStepIconActive: {
    borderColor: ElaviewColors.primary,
  },
  progressStepIconGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressStepText: {
    alignItems: 'center',
  },
  progressStepTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },
  progressStepTitleActive: {
    color: ElaviewColors.primary,
  },
  progressStepDescription: {
    fontSize: 10,
    color: ElaviewColors.textLight,
    textAlign: 'center',
    marginTop: 2,
  },
  progressStepConnector: {
    position: 'absolute',
    top: 30,
    left: '50%',
    right: '-50%',
    height: 2,
    backgroundColor: ElaviewColors.border,
    zIndex: -1,
  },
  progressStepConnectorActive: {
    backgroundColor: ElaviewColors.primary,
  },
  stepContent: {
    flex: 1,
  },
  stepContainer: {
    flex: 1,
    padding: ElaviewSpacing.lg,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: ElaviewSpacing.xl,
  },
  stepIconContainer: {
    width: 80,
    height: 80,
    borderRadius: ElaviewSpacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  stepDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  formContainer: {
    gap: ElaviewSpacing.lg,
  },
  inputGroup: {
    gap: ElaviewSpacing.sm,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
  },
  inputDescription: {
    fontSize: 14,
    color: ElaviewColors.textLight,
    marginTop: 4,
  },
  textInput: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
  },
  textArea: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    minHeight: 100,
  },
  selectInput: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectInputText: {
    fontSize: 16,
    color: ElaviewColors.text,
  },
  selectInputPlaceholder: {
    color: ElaviewColors.textSecondary,
  },
  inputError: {
    borderColor: ElaviewColors.error,
  },
  inputRow: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  inputHalf: {
    flex: 1,
    gap: ElaviewSpacing.sm,
  },
  mapContainer: {
    height: 250,
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  geocodingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  geocodingBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  geocodingText: {
    marginTop: ElaviewSpacing.sm,
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    marginTop: ElaviewSpacing.sm,
  },
  errorText: {
    fontSize: 14,
    color: ElaviewColors.error,
  },
  photoUploaderContainer: {
    gap: ElaviewSpacing.sm,
  },
  photoLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ElaviewSpacing.md,
  },
  photoContainer: {
    position: 'relative',
    width: (screenWidth - ElaviewSpacing.lg * 2 - ElaviewSpacing.md * 2) / 3,
  },
  photoImage: {
    width: '100%',
    height: 100,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  removePhotoButton: {
    position: 'absolute',
    top: ElaviewSpacing.sm,
    right: ElaviewSpacing.sm,
    width: 24,
    height: 24,
    borderRadius: ElaviewBorderRadius.full,
    backgroundColor: ElaviewColors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoButton: {
    width: (screenWidth - ElaviewSpacing.lg * 2 - ElaviewSpacing.md * 2) / 3,
    height: 100,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ElaviewSpacing.sm,
  },
  addPhotoIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewBorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
    textAlign: 'center',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    padding: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    backgroundColor: ElaviewColors.surface,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: ElaviewColors.border,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: ElaviewColors.primary,
    borderColor: ElaviewColors.primary,
  },
  checkboxLabel: {
    fontSize: 14,
    color: ElaviewColors.text,
    flex: 1,
  },
  addSpaceOptions: {
    gap: ElaviewSpacing.lg,
  },
  addSpaceCard: {
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: ElaviewColors.primary,
  },
  addSpaceCardGradient: {
    padding: ElaviewSpacing.xl,
    alignItems: 'center',
  },
  addSpaceCardIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    backgroundColor: ElaviewColors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  addSpaceCardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  addSpaceCardDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: ElaviewSpacing.lg,
  },
  addSpaceButton: {
    backgroundColor: ElaviewColors.primary,
    paddingHorizontal: ElaviewSpacing.xl,
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
  },
  addSpaceButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.md,
    backgroundColor: ElaviewColors.warning + '20',
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.warning + '40',
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: ElaviewColors.warning,
    fontWeight: '500',
  },
  reviewCard: {
    marginBottom: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  reviewCardBlur: {
    padding: ElaviewSpacing.lg,
  },
  reviewCardContent: {
    gap: ElaviewSpacing.lg,
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
  },
  reviewCardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  reviewInfoItem: {
    gap: ElaviewSpacing.xs,
  },
  reviewInfoLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
    textTransform: 'uppercase',
  },
  reviewInfoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    lineHeight: 24,
  },
  successContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.md,
    backgroundColor: ElaviewColors.success + '20',
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.success + '40',
  },
  successText: {
    flex: 1,
    fontSize: 14,
    color: ElaviewColors.success,
    lineHeight: 20,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: ElaviewSpacing.lg,
    gap: ElaviewSpacing.md,
  },
  navButton: {
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  backNavButton: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  navButtonTextDisabled: {
    color: ElaviewColors.textSecondary,
  },
  nextNavButton: {
    overflow: 'hidden',
  },
  nextNavButtonGradient: {
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
  },
  nextNavButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  submitNavButton: {
    overflow: 'hidden',
  },
  submitNavButtonGradient: {
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
  },
  submitNavButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalBlur: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  selectModal: {
    backgroundColor: ElaviewColors.surface,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    maxHeight: '70%',
  },
  selectModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  selectModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  selectOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  selectOptionSelected: {
    backgroundColor: ElaviewColors.primary + '10',
  },
  selectOptionText: {
    fontSize: 16,
    color: ElaviewColors.text,
  },
  selectOptionTextSelected: {
    color: ElaviewColors.primary,
    fontWeight: 'bold',
  },
});