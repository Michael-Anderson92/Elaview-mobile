// File: src/components/ApprovalModal.tsx
// Mobile-optimized property approval modal with document upload

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions,
  ActivityIndicator,
  Vibration,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { PropertyApproval, Property, PropertyApprovalService, PropertyService } from '../entities/all';
import { UploadFile, SendEmail } from '../integrations/Core';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth } = Dimensions.get('window');

interface ApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: any;
  onApprovalSubmitted: (approval: any) => void;
  onSkipApproval: () => void;
}

const ApprovalModal: React.FC<ApprovalModalProps> = ({
  isOpen,
  onClose,
  property,
  onApprovalSubmitted,
  onSkipApproval,
}) => {
  const [approvalChoice, setApprovalChoice] = useState<'approved' | 'needs_approval' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedDocuments, setUploadedDocuments] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [additionalNotes, setAdditionalNotes] = useState('');

  const handleFileUpload = async () => {
    try {
      setIsUploading(true);
      Vibration.vibrate(50);
      
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/*'],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setIsUploading(false);
        return;
      }

      const uploadPromises = result.assets.map(async (asset) => {
        const uploadResult = await UploadFile({ file: asset });
        return {
          url: uploadResult.file_url,
          name: asset.name,
          size: asset.size,
          type: asset.mimeType,
        };
      });

      const uploadResults = await Promise.all(uploadPromises);
      setUploadedDocuments(prev => [...prev, ...uploadResults]);
      Vibration.vibrate(50);
    } catch (error) {
      console.error('Error uploading documents:', error);
      Alert.alert('Upload Error', 'Failed to upload documents. Please try again.');
      Vibration.vibrate(100);
    } finally {
      setIsUploading(false);
    }
  };

  const removeDocument = (index: number) => {
    Vibration.vibrate(50);
    setUploadedDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitForApproval = async () => {
    setIsSubmitting(true);
    try {
      // Create approval request
      const approvalRequest = await PropertyApprovalService.create({
        property_id: property.id,
        owner_id: property.owner_id,
        submission_type: 'new_property',
        submitted_documents: uploadedDocuments.map(doc => doc.url),
        compliance_notes: additionalNotes,
      });

      // Update property status to pending approval
      await PropertyService.update(property.id, {
        status: 'pending_approval',
      });

      // Send email notification to admin
      await SendEmail({
        to: 'admin@elaview.com',
        subject: `New Property Approval Required - ${property.name}`,
        body: `
          <h2>New Property Approval Request</h2>
          
          <p>A new property has been submitted for approval and requires your review.</p>
          
          <h3>Property Details:</h3>
          <ul>
            <li><strong>Property Name:</strong> ${property.name}</li>
            <li><strong>Owner:</strong> ${property.owner_email || 'Not specified'}</li>
            <li><strong>Type:</strong> ${property.type}</li>
            <li><strong>Location:</strong> ${property.location?.address || 'Not specified'}</li>
            <li><strong>Description:</strong> ${property.description || 'No description provided'}</li>
          </ul>
          
          ${uploadedDocuments.length > 0 ? `
          <h3>Submitted Documents:</h3>
          <ul>
            ${uploadedDocuments.map(doc => `<li><a href="${doc.url}">${doc.name}</a></li>`).join('')}
          </ul>
          ` : ''}
          
          ${additionalNotes ? `
          <h3>Additional Notes:</h3>
          <p>${additionalNotes}</p>
          ` : ''}
          
          <p>Please review this submission in the admin panel and approve or reject accordingly.</p>
        `,
      });

      Vibration.vibrate(50);
      onApprovalSubmitted(approvalRequest);
      onClose();
    } catch (error) {
      console.error('Error submitting for approval:', error);
      Alert.alert('Submission Error', 'Failed to submit approval request. Please try again.');
      Vibration.vibrate(100);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAlreadyApproved = async () => {
    setIsSubmitting(true);
    try {
      // Update property to listed status
      await PropertyService.update(property.id, {
        status: 'listed',
      });

      Vibration.vibrate(50);
      onSkipApproval();
      onClose();
    } catch (error) {
      console.error('Error updating property status:', error);
      Alert.alert('Update Error', 'Failed to update property. Please try again.');
      Vibration.vibrate(100);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    Vibration.vibrate(50);
    onClose();
  };

  const handleChoiceSelect = (choice: 'approved' | 'needs_approval') => {
    Vibration.vibrate(50);
    setApprovalChoice(choice);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!property) return null;

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient
            colors={['#3B82F6', '#1E40AF'] as [string, string]}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Ionicons name="shield-checkmark" size={24} color="white" />
                </View>
                <View style={styles.headerText}>
                  <Text style={styles.headerTitle}>Property Approval Required</Text>
                  <Text style={styles.headerSubtitle} numberOfLines={1}>
                    Before listing "{property.name}" on our platform
                  </Text>
                </View>
              </View>
              
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeButton}
                activeOpacity={0.8}
              >
                <View style={styles.closeButtonBackground}>
                  <Ionicons name="close" size={20} color="#3B82F6" />
                </View>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Info Alert */}
          <View style={styles.infoAlert}>
            <BlurView intensity={10} style={styles.infoBlur}>
              <View style={styles.infoContent}>
                <Ionicons name="information-circle" size={24} color="#3B82F6" />
                <View style={styles.infoText}>
                  <Text style={styles.infoTitle}>Compliance Check Required</Text>
                  <Text style={styles.infoDescription}>
                    All advertising spaces must be properly permitted and compliant with local regulations before being listed on our platform.
                  </Text>
                </View>
              </View>
            </BlurView>
          </View>

          {/* Choice Selection */}
          {!approvalChoice && (
            <View style={styles.choiceSection}>
              <Text style={styles.choiceTitle}>
                Is your property already approved and permitted for advertising?
              </Text>
              
              <View style={styles.choiceGrid}>
                <TouchableOpacity
                  style={styles.choiceCard}
                  onPress={() => handleChoiceSelect('approved')}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#10B981', '#059669'] as [string, string]}
                    style={styles.choiceGradient}
                  >
                    <Ionicons name="checkmark-circle" size={48} color="white" />
                    <Text style={styles.choiceCardTitle}>Yes, Already Approved</Text>
                    <Text style={styles.choiceCardDescription}>
                      I have all necessary permits and approvals for advertising on this property
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.choiceCard}
                  onPress={() => handleChoiceSelect('needs_approval')}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#F59E0B', '#D97706'] as [string, string]}
                    style={styles.choiceGradient}
                  >
                    <Ionicons name="time" size={48} color="white" />
                    <Text style={styles.choiceCardTitle}>Need Approval</Text>
                    <Text style={styles.choiceCardDescription}>
                      I need help obtaining permits or want Elaview to review my property
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Already Approved Flow */}
          {approvalChoice === 'approved' && (
            <View style={styles.approvedSection}>
              <View style={styles.approvedCard}>
                <View style={styles.approvedHeader}>
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                  <Text style={styles.approvedTitle}>Confirm Compliance</Text>
                </View>
                
                <Text style={styles.approvedDescription}>
                  By proceeding, you confirm that:
                </Text>
                
                <View style={styles.checklistContainer}>
                  {[
                    'You have all necessary permits for advertising on this property',
                    'The property complies with local zoning and advertising regulations',
                    'You have authorization from property owners (if applicable)',
                    'All safety and accessibility requirements are met',
                  ].map((item, index) => (
                    <View key={index} style={styles.checklistItem}>
                      <Ionicons name="checkmark" size={16} color="#10B981" />
                      <Text style={styles.checklistText}>{item}</Text>
                    </View>
                  ))}
                </View>
                
                <View style={styles.approvedActions}>
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => setApprovalChoice(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.backButtonText}>Back</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.publishButton}
                    onPress={handleAlreadyApproved}
                    disabled={isSubmitting}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#10B981', '#059669'] as [string, string]}
                      style={styles.publishGradient}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                      )}
                      <Text style={styles.publishButtonText}>
                        {isSubmitting ? 'Publishing...' : 'Publish Property'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Needs Approval Flow */}
          {approvalChoice === 'needs_approval' && (
            <View style={styles.approvalSection}>
              <View style={styles.approvalCard}>
                <View style={styles.approvalHeader}>
                  <Ionicons name="mail" size={24} color="#F59E0B" />
                  <Text style={styles.approvalTitle}>Submit for Review</Text>
                </View>
                
                <Text style={styles.approvalDescription}>
                  Our team will review your property and help ensure it meets all regulatory requirements. Please upload any relevant documents you may have.
                </Text>

                {/* Document Upload */}
                <View style={styles.uploadSection}>
                  <Text style={styles.uploadTitle}>Upload Documents (Optional)</Text>
                  
                  <TouchableOpacity
                    style={styles.uploadArea}
                    onPress={handleFileUpload}
                    disabled={isUploading}
                    activeOpacity={0.8}
                  >
                    <BlurView intensity={10} style={styles.uploadBlur}>
                      {isUploading ? (
                        <View style={styles.uploadingState}>
                          <ActivityIndicator size="large" color="#F59E0B" />
                          <Text style={styles.uploadingText}>Uploading...</Text>
                        </View>
                      ) : (
                        <View style={styles.uploadContent}>
                          <Ionicons name="cloud-upload" size={48} color="#F59E0B" />
                          <Text style={styles.uploadText}>
                            Tap to upload permits, licenses, or property documents
                          </Text>
                          <Text style={styles.uploadSubtext}>
                            PDF, DOC, or image files
                          </Text>
                        </View>
                      )}
                    </BlurView>
                  </TouchableOpacity>

                  {/* Uploaded Documents List */}
                  {uploadedDocuments.length > 0 && (
                    <View style={styles.documentsContainer}>
                      {uploadedDocuments.map((doc, index) => (
                        <View key={index} style={styles.documentItem}>
                          <BlurView intensity={10} style={styles.documentBlur}>
                            <View style={styles.documentContent}>
                              <Ionicons name="document-text" size={20} color="#F59E0B" />
                              <View style={styles.documentInfo}>
                                <Text style={styles.documentName} numberOfLines={1}>
                                  {doc.name}
                                </Text>
                                {doc.size && (
                                  <Text style={styles.documentSize}>
                                    {formatFileSize(doc.size)}
                                  </Text>
                                )}
                              </View>
                              <TouchableOpacity
                                onPress={() => removeDocument(index)}
                                style={styles.removeButton}
                                activeOpacity={0.8}
                              >
                                <Ionicons name="close" size={16} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </BlurView>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                {/* Additional Notes */}
                <View style={styles.notesSection}>
                  <Text style={styles.notesTitle}>Additional Information (Optional)</Text>
                  <TextInput
                    style={styles.notesInput}
                    value={additionalNotes}
                    onChangeText={setAdditionalNotes}
                    placeholder="Any additional context about your property, existing permits, or specific questions for our team..."
                    placeholderTextColor="#9CA3AF"
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>

                <View style={styles.approvalActions}>
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => setApprovalChoice(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.backButtonText}>Back</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleSubmitForApproval}
                    disabled={isSubmitting}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#F59E0B', '#D97706'] as [string, string]}
                      style={styles.submitGradient}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <Ionicons name="mail" size={20} color="white" />
                      )}
                      <Text style={styles.submitButtonText}>
                        {isSubmitting ? 'Submitting...' : 'Submit for Review'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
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
    padding: 20,
  },
  infoAlert: {
    marginBottom: 24,
    borderRadius: 16,
    overflow: 'hidden',
  },
  infoBlur: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 14,
    color: '#3B82F6',
    lineHeight: 20,
  },
  choiceSection: {
    marginBottom: 24,
  },
  choiceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  choiceGrid: {
    gap: 16,
  },
  choiceCard: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  choiceGradient: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  choiceCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  choiceCardDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
  },
  approvedSection: {
    marginBottom: 24,
  },
  approvedCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  approvedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  approvedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#065F46',
  },
  approvedDescription: {
    fontSize: 14,
    color: '#047857',
    marginBottom: 16,
  },
  checklistContainer: {
    gap: 12,
    marginBottom: 20,
  },
  checklistItem: {
    flexDirection: 'row',
    gap: 8,
  },
  checklistText: {
    fontSize: 14,
    color: '#047857',
    flex: 1,
    lineHeight: 20,
  },
  approvedActions: {
    flexDirection: 'row',
    gap: 12,
  },
  backButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  publishButton: {
    flex: 2,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  publishGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  publishButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  approvalSection: {
    marginBottom: 24,
  },
  approvalCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  approvalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  approvalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#92400E',
  },
  approvalDescription: {
    fontSize: 14,
    color: '#D97706',
    marginBottom: 20,
    lineHeight: 20,
  },
  uploadSection: {
    marginBottom: 20,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 12,
  },
  uploadArea: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FCD34D',
    borderStyle: 'dashed',
    overflow: 'hidden',
    marginBottom: 16,
  },
  uploadBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: 24,
  },
  uploadingState: {
    alignItems: 'center',
    gap: 12,
  },
  uploadingText: {
    fontSize: 16,
    color: '#D97706',
    fontWeight: '600',
  },
  uploadContent: {
    alignItems: 'center',
    gap: 12,
  },
  uploadText: {
    fontSize: 16,
    color: '#B45309',
    fontWeight: '600',
    textAlign: 'center',
  },
  uploadSubtext: {
    fontSize: 12,
    color: '#D97706',
    textAlign: 'center',
  },
  documentsContainer: {
    gap: 8,
  },
  documentItem: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  documentBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  documentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  documentInfo: {
    flex: 1,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
  },
  documentSize: {
    fontSize: 12,
    color: '#D97706',
    marginTop: 2,
  },
  removeButton: {
    width: 24,
    height: 24,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesSection: {
    marginBottom: 20,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 12,
  },
  notesInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
    fontSize: 14,
    color: '#1F2937',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  approvalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  submitButton: {
    flex: 2,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#F59E0B',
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
});

export default ApprovalModal;