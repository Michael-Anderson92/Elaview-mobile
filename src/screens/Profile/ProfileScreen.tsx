import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import {
  Ionicons,
  MaterialIcons,
  FontAwesome,
  AntDesign,
} from '@expo/vector-icons';

import { ElaviewColors, ElaviewGradients } from '../../constants/design';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Mock user interface (replace with your actual types)
interface User {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  bio?: string;
  profile_image?: string;
}

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    company: '',
    address: '',
    bio: '',
    profile_image: ''
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    setIsLoading(true);
    try {
      // Mock user data - replace with your actual API call
      const userData: User = {
        id: '1',
        full_name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1 (555) 123-4567',
        company: 'Elaview Inc.',
        address: '123 Main St, Orange, CA',
        bio: 'Passionate about outdoor advertising and helping businesses reach their audiences.',
        profile_image: null
      };
      
      setUser(userData);
      setFormData({
        full_name: userData.full_name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        company: userData.company || '',
        address: userData.address || '',
        bio: userData.bio || '',
        profile_image: userData.profile_image || ''
      });
    } catch (error) {
      console.error('Error loading user:', error);
      Alert.alert('Error', 'Failed to load profile data');
    }
    setIsLoading(false);
  };

  const handleImageUpload = async () => {
    try {
      // Request permission
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to upload a profile image.');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setIsUploading(true);
        
        try {
          // Mock upload - replace with your actual upload logic
          await new Promise(resolve => setTimeout(resolve, 2000));
          const uploadedUrl = result.assets[0].uri; // In real app, this would be the server URL
          
          setFormData(prev => ({ ...prev, profile_image: uploadedUrl }));
        } catch (error) {
          console.error('Error uploading image:', error);
          Alert.alert('Upload Error', 'Failed to upload image. Please try again.');
        } finally {
          setIsUploading(false);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Mock save - replace with your actual API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Update user data
      // await User.updateMyUserData({
      //   phone: formData.phone,
      //   company: formData.company,
      //   address: formData.address,
      //   bio: formData.bio,
      //   profile_image: formData.profile_image
      // });
      
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
    setIsSaving(false);
  };

  const calculateProfileCompletion = () => {
    const fields = [formData.phone, formData.company, formData.address, formData.bio, formData.profile_image];
    const completedFields = fields.filter(field => field && field.trim() !== '').length;
    return Math.round((completedFields / fields.length) * 100);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={ElaviewGradients.primary}
            style={styles.loadingIcon}
          >
            <ActivityIndicator size="large" color="white" />
          </LinearGradient>
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const completionPercentage = calculateProfileCompletion();

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Header */}
          <BlurView intensity={20} style={styles.headerContainer}>
            <LinearGradient
              colors={['rgba(229, 116, 188, 0.1)', 'rgba(234, 132, 201, 0.1)']}
              style={styles.headerGradient}
            >
              <View style={styles.profileImageContainer}>
                <LinearGradient
                  colors={ElaviewGradients.primary}
                  style={styles.imageGradientBorder}
                >
                  <Image
                    source={{
                      uri: formData.profile_image || 
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.full_name || 'User')}&background=e574bc&color=fff&size=144`
                    }}
                    style={styles.profileImage}
                  />
                </LinearGradient>
                
                <TouchableOpacity
                  style={styles.cameraButton}
                  onPress={handleImageUpload}
                  disabled={isUploading}
                >
                  <BlurView intensity={90} style={styles.cameraButtonBlur}>
                    {isUploading ? (
                      <ActivityIndicator size="small" color={ElaviewColors.primary} />
                    ) : (
                      <Ionicons name="camera" size={20} color={ElaviewColors.primary} />
                    )}
                  </BlurView>
                </TouchableOpacity>
              </View>

              <Text style={styles.userName}>{user?.full_name}</Text>
              <Text style={styles.userEmail}>{user?.email}</Text>

              {/* Status Badges */}
              <View style={styles.statusBadges}>
                <BlurView intensity={80} style={styles.badge}>
                  <Ionicons name="shield-checkmark" size={16} color="#10B981" />
                  <Text style={styles.badgeTextVerified}>Verified</Text>
                </BlurView>
                <BlurView intensity={80} style={styles.badge}>
                  <Ionicons name="star" size={16} color="#F59E0B" />
                  <Text style={styles.badgeText}>4.9 Rating</Text>
                </BlurView>
              </View>
            </LinearGradient>
          </BlurView>

          {/* Edit Profile Form */}
          <View style={styles.formContainer}>
            <BlurView intensity={80} style={styles.card}>
              <View style={styles.cardHeader}>
                <LinearGradient
                  colors={ElaviewGradients.primary}
                  style={styles.cardIcon}
                >
                  <Ionicons name="create" size={20} color="white" />
                </LinearGradient>
                <View style={styles.cardHeaderText}>
                  <Text style={styles.cardTitle}>Edit Profile</Text>
                  <Text style={styles.cardDescription}>Update your personal information</Text>
                </View>
              </View>

              <View style={styles.formFields}>
                {/* Phone and Company Row */}
                <View style={styles.formRow}>
                  <View style={styles.formField}>
                    <View style={styles.labelContainer}>
                      <View style={styles.labelIcon}>
                        <Ionicons name="call" size={16} color={ElaviewColors.primary} />
                      </View>
                      <Text style={styles.label}>Phone</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      value={formData.phone}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
                      placeholder="+1 (555) 123-4567"
                      placeholderTextColor={ElaviewColors.textSecondary}
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.formField}>
                    <View style={styles.labelContainer}>
                      <View style={styles.labelIcon}>
                        <Ionicons name="business" size={16} color={ElaviewColors.primary} />
                      </View>
                      <Text style={styles.label}>Company</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      value={formData.company}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, company: text }))}
                      placeholder="Your Company Inc."
                      placeholderTextColor={ElaviewColors.textSecondary}
                    />
                  </View>
                </View>

                {/* Address */}
                <View style={styles.formFieldFull}>
                  <View style={styles.labelContainer}>
                    <View style={styles.labelIcon}>
                      <Ionicons name="location" size={16} color={ElaviewColors.primary} />
                    </View>
                    <Text style={styles.label}>Address</Text>
                  </View>
                  <TextInput
                    style={styles.input}
                    value={formData.address}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, address: text }))}
                    placeholder="123 Main St, City, State, Country"
                    placeholderTextColor={ElaviewColors.textSecondary}
                  />
                </View>

                {/* Bio */}
                <View style={styles.formFieldFull}>
                  <View style={styles.labelContainer}>
                    <View style={styles.labelIcon}>
                      <Ionicons name="person" size={16} color={ElaviewColors.primary} />
                    </View>
                    <Text style={styles.label}>About You</Text>
                  </View>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={formData.bio}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, bio: text }))}
                    placeholder="Tell us about yourself, your business, and what makes you unique..."
                    placeholderTextColor={ElaviewColors.textSecondary}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>

                {/* Save Button */}
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  <LinearGradient
                    colors={isSaving ? ['#ccc', '#ccc'] : ElaviewGradients.primary}
                    style={styles.saveButtonGradient}
                  >
                    {isSaving ? (
                      <>
                        <ActivityIndicator size="small" color="white" style={styles.buttonIcon} />
                        <Text style={styles.saveButtonText}>Saving Changes...</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="save" size={20} color="white" style={styles.buttonIcon} />
                        <Text style={styles.saveButtonText}>Save Changes</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </BlurView>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActionsContainer}>
            <BlurView intensity={80} style={styles.card}>
              <View style={styles.cardHeader}>
                <LinearGradient
                  colors={ElaviewGradients.primary}
                  style={styles.cardIcon}
                >
                  <Ionicons name="flash" size={20} color="white" />
                </LinearGradient>
                <View style={styles.cardHeaderText}>
                  <Text style={styles.cardTitle}>Quick Actions</Text>
                </View>
              </View>

              <View style={styles.quickActionsGrid}>
                <TouchableOpacity style={styles.quickActionButton}>
                  <View style={styles.quickActionIcon}>
                    <Ionicons name="shield-checkmark" size={24} color={ElaviewColors.primary} />
                  </View>
                  <Text style={styles.quickActionTitle}>Privacy Settings</Text>
                  <Text style={styles.quickActionSubtitle}>Manage your privacy</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickActionButton}>
                  <View style={styles.quickActionIcon}>
                    <Ionicons name="trophy" size={24} color={ElaviewColors.primary} />
                  </View>
                  <Text style={styles.quickActionTitle}>Achievements</Text>
                  <Text style={styles.quickActionSubtitle}>View your progress</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickActionButton}>
                  <View style={styles.quickActionIcon}>
                    <Ionicons name="settings" size={24} color={ElaviewColors.primary} />
                  </View>
                  <Text style={styles.quickActionTitle}>Account Settings</Text>
                  <Text style={styles.quickActionSubtitle}>Advanced options</Text>
                </TouchableOpacity>
              </View>
            </BlurView>
          </View>

          {/* Profile Completion */}
          <View style={styles.completionContainer}>
            <LinearGradient
              colors={['rgba(16, 185, 129, 0.1)', 'rgba(5, 150, 105, 0.1)']}
              style={styles.completionCard}
            >
              <View style={styles.completionContent}>
                <View style={styles.completionLeft}>
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.completionIcon}
                  >
                    <Ionicons name="trophy" size={24} color="white" />
                  </LinearGradient>
                  <View style={styles.completionText}>
                    <Text style={styles.completionTitle}>Profile Completion</Text>
                    <Text style={styles.completionSubtitle}>
                      {completionPercentage}% complete - {completionPercentage >= 80 ? 'Looking great!' : 'Almost there!'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.completionRight}>
                  <View style={styles.progressBarContainer}>
                    <View style={styles.progressBarBackground}>
                      <LinearGradient
                        colors={['#10B981', '#059669']}
                        style={[styles.progressBarFill, { width: `${completionPercentage}%` }]}
                      />
                    </View>
                  </View>
                  <Text style={styles.progressText}>{completionPercentage}%</Text>
                </View>
              </View>
            </LinearGradient>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    fontWeight: '500',
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Header
  headerContainer: {
    margin: 20,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 116, 188, 0.2)',
  },
  headerGradient: {
    padding: 32,
    alignItems: 'center',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  imageGradientBorder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    padding: 3,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 57,
    backgroundColor: 'white',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  cameraButtonBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  statusBadges: {
    flexDirection: 'row',
    // gap: 12, // Not supported in React Native StyleSheet
    // Instead, use marginRight on children
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(229, 116, 188, 0.2)',
    marginRight: 12,
  },
  badgeTextVerified: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: ElaviewColors.text,
  },

  // Form
  formContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 116, 188, 0.2)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(229, 116, 188, 0.05)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(229, 116, 188, 0.2)',
    // gap: 12, // Not supported
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 2,
  },
  cardDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  formFields: {
    padding: 24,
    // gap: 20, // Not supported
  },
  formRow: {
    flexDirection: 'row',
    // gap: 12, // Not supported
  },
  formField: {
    flex: 1,
    marginRight: 12,
    // gap: 8, // Not supported
  },
  formFieldFull: {
    marginTop: 8,
    marginBottom: 8,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 8, // Not supported
  },
  labelIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(229, 116, 188, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(229, 116, 188, 0.3)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: ElaviewColors.text,
    marginTop: 4,
    marginBottom: 4,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  saveButton: {
    marginTop: 8,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    // gap: 8, // Not supported
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  buttonIcon: {
    marginRight: 4,
  },

  // Quick Actions
  quickActionsContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  quickActionsGrid: {
    padding: 20,
    // gap: 16, // Not supported
  },
  quickActionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(229, 116, 188, 0.2)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(229, 116, 188, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  quickActionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
  },
  quickActionSubtitle: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },

  // Profile Completion
  completionContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  completionCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  completionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  completionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  completionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  completionText: {
    flex: 1,
  },
  completionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 2,
  },
  completionSubtitle: {
    fontSize: 14,
    color: '#10B981',
  },
  completionRight: {
    alignItems: 'flex-end',
    // gap: 4, // Not supported
  },
  progressBarContainer: {
    width: 80,
    height: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarBackground: {
    flex: 1,
  },
  progressBarFill: {
    height: 6,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#059669',
  },
});