// File: src/components/PropertyApprovalsPanel.tsx
// Mobile-optimized property approvals panel for admin review

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Linking,
  FlatList,
  Modal,
  TextInput,
  Vibration,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PropertyApprovalService, PropertyService, UserService } from '../entities/all';

// Mock services for missing methods
const PropertyApproval = {
  list: async () => Promise.resolve([]),
  update: async (id: string, data: any) => Promise.resolve({ id, ...data })
};

const Property = {
  list: async () => Promise.resolve([]),
  update: async (id: string, data: any) => Promise.resolve({ id, ...data })
};

const User = {
  list: async () => Promise.resolve([]),
  me: async () => Promise.resolve({ id: '1', full_name: 'Admin User', email: 'admin@example.com' })
};
import { SendEmail } from '@/integrations/Core';
import { format } from 'date-fns';
import { ElaviewColors } from '../constants/design';

const PropertyApprovalsPanel: React.FC = () => {
  const [approvals, setApprovals] = useState<any[]>([]);
  const [properties, setProperties] = useState<Record<string, any>>({});
  const [users, setUsers] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingApproval, setRejectingApproval] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    setIsLoading(true);
    try {
      const [approvalsData, propertiesData, usersData] = await Promise.all([
        PropertyApproval.list(),
        Property.list(),
        User.list(),
      ]);

      setApprovals(approvalsData || []);
      
      const propertiesMap: Record<string, any> = {};
      (propertiesData || []).forEach(prop => {
        propertiesMap[prop.id] = prop;
      });
      setProperties(propertiesMap);

      const usersMap: Record<string, any> = {};
      (usersData || []).forEach(user => {
        usersMap[user.id] = user;
      });
      setUsers(usersMap);
    } catch (error) {
      console.error('Error loading approvals:', error);
      Alert.alert('Error', 'Failed to load approvals. Please try again.');
    }
    setIsLoading(false);
  };

  const handleApprove = async (approval: any) => {
    setProcessingId(approval.id);
    Vibration.vibrate(50);
    
    try {
      const currentUser = await User.me();
      
      // Update approval status
      await PropertyApproval.update(approval.id, {
        status: 'approved',
        reviewed_by: currentUser.id,
        reviewed_date: new Date().toISOString(),
      });

      // Update property status to listed
      await Property.update(approval.property_id, {
        status: 'listed',
      });

      // Send approval email to property owner
      const property = properties[approval.property_id];
      const owner = users[approval.owner_id];
      
      if (owner && property) {
        await SendEmail({
          to: owner.email,
          subject: `Property Approved - ${property.name}`,
          body: `
            <h2>Great News! Your Property Has Been Approved</h2>
            
            <p>Hello ${owner.full_name},</p>
            
            <p>We're excited to inform you that your property "<strong>${property.name}</strong>" has been approved and is now live on the Elaview platform!</p>
            
            <h3>What's Next?</h3>
            <ul>
              <li>Your property is now visible to advertisers browsing our platform</li>
              <li>You can manage your listing through your dashboard</li>
              <li>You'll receive notifications when advertisers are interested in your spaces</li>
            </ul>
            
            <p>Thank you for choosing Elaview for your advertising space needs. We look forward to helping you connect with great brands!</p>
            
            <p>Best regards,<br>The Elaview Team</p>
          `,
        });
      }

      await loadApprovals();
      Alert.alert('Success', 'Property approved and published successfully!');
      Vibration.vibrate(50);
    } catch (error) {
      console.error('Error approving property:', error);
      Alert.alert('Error', 'Failed to approve property. Please try again.');
      Vibration.vibrate(100);
    }
    setProcessingId(null);
  };

  const handleReject = async () => {
    if (!rejectingApproval || !rejectionReason.trim()) {
      Alert.alert('Error', 'Please provide a reason for rejection.');
      return;
    }

    setProcessingId(rejectingApproval.id);
    Vibration.vibrate(50);
    
    try {
      const currentUser = await User.me();
      
      // Update approval status
      await PropertyApproval.update(rejectingApproval.id, {
        status: 'rejected',
        reviewed_by: currentUser.id,
        reviewed_date: new Date().toISOString(),
        rejection_reason: rejectionReason,
      });

      // Update property status to rejected
      await Property.update(rejectingApproval.property_id, {
        status: 'rejected',
      });

      // Send rejection email to property owner
      const property = properties[rejectingApproval.property_id];
      const owner = users[rejectingApproval.owner_id];
      
      if (owner && property) {
        await SendEmail({
          to: owner.email,
          subject: `Property Review Update - ${property.name}`,
          body: `
            <h2>Property Review Update</h2>
            
            <p>Hello ${owner.full_name},</p>
            
            <p>Thank you for submitting your property "<strong>${property.name}</strong>" for review.</p>
            
            <p>After careful consideration, we need some additional information or modifications before we can approve your listing.</p>
            
            <h3>Feedback:</h3>
            <p>${rejectionReason}</p>
            
            <h3>Next Steps:</h3>
            <ul>
              <li>Please review the feedback above</li>
              <li>Make any necessary adjustments to your property or documentation</li>
              <li>You can resubmit your property through your dashboard</li>
            </ul>
            
            <p>If you have any questions, please don't hesitate to reach out to our support team.</p>
            
            <p>Best regards,<br>The Elaview Team</p>
          `,
        });
      }

      await loadApprovals();
      setShowRejectModal(false);
      setRejectingApproval(null);
      setRejectionReason('');
      Alert.alert('Success', 'Property review feedback sent successfully!');
      Vibration.vibrate(50);
    } catch (error) {
      console.error('Error rejecting property:', error);
      Alert.alert('Error', 'Failed to send rejection feedback. Please try again.');
      Vibration.vibrate(100);
    }
    setProcessingId(null);
  };

  const handleOpenDocument = async (documentUrl: string) => {
    try {
      const canOpen = await Linking.canOpenURL(documentUrl);
      if (canOpen) {
        await Linking.openURL(documentUrl);
      } else {
        Alert.alert('Error', 'Unable to open document. Please check the URL.');
      }
    } catch (error) {
      console.error('Error opening document:', error);
      Alert.alert('Error', 'Failed to open document.');
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: { bg: '#FEF3C7', text: '#92400E', border: '#F59E0B' },
      approved: { bg: '#D1FAE5', text: '#065F46', border: '#10B981' },
      rejected: { bg: '#FEE2E2', text: '#991B1B', border: '#EF4444' },
      needs_revision: { bg: '#DBEAFE', text: '#1E40AF', border: '#3B82F6' },
    };
    return colors[status] || colors.pending;
  };

  const handleRejectPress = (approval: any) => {
    setRejectingApproval(approval);
    setShowRejectModal(true);
  };

  const renderApprovalCard = ({ item: approval }: { item: any }) => {
    const property = properties[approval.property_id];
    const owner = users[approval.owner_id];
    
    if (!property || !owner) return null;

    const statusColors = getStatusColor(approval.status);
    const isProcessing = processingId === approval.id;

    return (
      <View style={styles.approvalCard}>
        <BlurView intensity={20} style={styles.approvalBlur}>
          <View style={styles.approvalContent}>
            {/* Header */}
            <View style={styles.approvalHeader}>
              <LinearGradient
                colors={['#F59E0B', '#D97706'] as [string, string]}
                style={styles.approvalHeaderGradient}
              >
                <View style={styles.approvalHeaderContent}>
                  <View style={styles.approvalHeaderLeft}>
                    <View style={styles.approvalHeaderIcon}>
                      <Ionicons name="business" size={24} color="white" />
                    </View>
                    <View style={styles.approvalHeaderText}>
                      <Text style={styles.approvalTitle}>{property.name}</Text>
                      <View style={styles.approvalMeta}>
                        <View style={styles.approvalMetaItem}>
                          <Ionicons name="person" size={16} color="rgba(255, 255, 255, 0.8)" />
                          <Text style={styles.approvalMetaText}>{owner.full_name}</Text>
                        </View>
                        <View style={styles.approvalMetaItem}>
                          <Ionicons name="calendar" size={16} color="rgba(255, 255, 255, 0.8)" />
                          <Text style={styles.approvalMetaText}>
                            {format(new Date(approval.created_date), 'MMM d, yyyy')}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: statusColors.bg, borderColor: statusColors.border }
                  ]}>
                    <Ionicons name="time" size={12} color={statusColors.text} />
                    <Text style={[styles.statusText, { color: statusColors.text }]}>
                      {approval.status}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </View>

            {/* Details */}
            <View style={styles.approvalDetails}>
              <View style={styles.detailsGrid}>
                <View style={styles.detailsSection}>
                  <Text style={styles.detailsSectionTitle}>Property Information</Text>
                  <View style={styles.detailItem}>
                    <Ionicons name="location" size={16} color={ElaviewColors.primary} />
                    <Text style={styles.detailText}>
                      {property.location?.address || 'Address not provided'}
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Type:</Text>
                    <Text style={styles.detailValue}>{property.type}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Description:</Text>
                    <Text style={styles.detailValue} numberOfLines={3}>
                      {property.description || 'No description provided'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailsSection}>
                  <Text style={styles.detailsSectionTitle}>Owner Contact</Text>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Name:</Text>
                    <Text style={styles.detailValue}>{owner.full_name}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Email:</Text>
                    <Text style={styles.detailValue}>{owner.email}</Text>
                  </View>
                  {owner.phone && (
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Phone:</Text>
                      <Text style={styles.detailValue}>{owner.phone}</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Documents */}
              {approval.submitted_documents && approval.submitted_documents.length > 0 && (
                <View style={styles.documentsSection}>
                  <Text style={styles.detailsSectionTitle}>Submitted Documents</Text>
                  <View style={styles.documentsList}>
                    {approval.submitted_documents.map((doc: string, index: number) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.documentItem}
                        onPress={() => handleOpenDocument(doc)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="document-text" size={16} color={ElaviewColors.primary} />
                        <Text style={styles.documentName}>Document {index + 1}</Text>
                        <Ionicons name="open" size={12} color="#6B7280" />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Additional Notes */}
              {approval.compliance_notes && (
                <View style={styles.notesSection}>
                  <Text style={styles.detailsSectionTitle}>Additional Notes</Text>
                  <View style={styles.notesContainer}>
                    <Text style={styles.notesText}>{approval.compliance_notes}</Text>
                  </View>
                </View>
              )}
            </View>

            {/* Actions */}
            <View style={styles.approvalActions}>
              <TouchableOpacity
                style={styles.approveButton}
                onPress={() => handleApprove(approval)}
                disabled={isProcessing}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#10B981', '#059669'] as [string, string]}
                  style={styles.approveGradient}
                >
                  {isProcessing ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Ionicons name="checkmark-circle" size={20} color="white" />
                  )}
                  <Text style={styles.approveButtonText}>Approve & Publish</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.rejectButton}
                onPress={() => handleRejectPress(approval)}
                disabled={isProcessing}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#EF4444', '#DC2626'] as [string, string]}
                  style={styles.rejectGradient}
                >
                  <Ionicons name="close-circle" size={20} color="white" />
                  <Text style={styles.rejectButtonText}>Request Changes</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>
      </View>
    );
  };

  const renderRejectModal = () => (
    <Modal
      visible={showRejectModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowRejectModal(false)}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.modalBlur}>
          <TouchableOpacity
            style={styles.modalDismiss}
            onPress={() => setShowRejectModal(false)}
            activeOpacity={1}
          />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Changes</Text>
              <TouchableOpacity
                onPress={() => setShowRejectModal(false)}
                style={styles.modalClose}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalDescription}>
                Please provide specific feedback about what needs to be changed or improved:
              </Text>
              
              <TextInput
                style={styles.reasonInput}
                value={rejectionReason}
                onChangeText={setRejectionReason}
                placeholder="Enter your feedback here..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setShowRejectModal(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.sendButton}
                  onPress={handleReject}
                  disabled={!rejectionReason.trim() || !!processingId}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#EF4444', '#DC2626'] as [string, string]}
                    style={styles.sendGradient}
                  >
                    {processingId ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Ionicons name="send" size={16} color="white" />
                    )}
                    <Text style={styles.sendButtonText}>Send Feedback</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </BlurView>
      </View>
    </Modal>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <BlurView intensity={20} style={styles.emptyBlur}>
        <View style={styles.emptyContent}>
          <Ionicons name="checkmark-circle" size={64} color="#10B981" />
          <Text style={styles.emptyTitle}>All Caught Up!</Text>
          <Text style={styles.emptyDescription}>
            No property approvals pending at this time.
          </Text>
        </View>
      </BlurView>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={ElaviewColors.primary} />
        <Text style={styles.loadingText}>Loading approvals...</Text>
      </View>
    );
  }

  const pendingApprovals = approvals.filter(a => a.status === 'pending');

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Property Approvals</Text>
        <View style={styles.pendingBadge}>
          <Text style={styles.pendingText}>{pendingApprovals.length} Pending</Text>
        </View>
      </View>

      {/* Content */}
      {pendingApprovals.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={pendingApprovals}
          renderItem={renderApprovalCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {/* Reject Modal */}
      {renderRejectModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  pendingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  separator: {
    height: 16,
  },
  approvalCard: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  approvalBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  approvalContent: {
    overflow: 'hidden',
  },
  approvalHeader: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  approvalHeaderGradient: {
    padding: 16,
  },
  approvalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  approvalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  approvalHeaderIcon: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approvalHeaderText: {
    flex: 1,
  },
  approvalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  approvalMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  approvalMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  approvalMetaText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  approvalDetails: {
    padding: 20,
  },
  detailsGrid: {
    gap: 20,
    marginBottom: 20,
  },
  detailsSection: {
    gap: 12,
  },
  detailsSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    minWidth: 80,
  },
  detailValue: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  documentsSection: {
    marginBottom: 20,
  },
  documentsList: {
    gap: 8,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  documentName: {
    fontSize: 14,
    color: ElaviewColors.primary,
    flex: 1,
  },
  notesSection: {
    marginBottom: 20,
  },
  notesContainer: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
  },
  notesText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  approvalActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 20,
  },
  approveButton: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  approveGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  approveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  rejectButton: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  rejectGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rejectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 24,
    padding: 48,
    width: '100%',
    alignItems: 'center',
  },
  emptyContent: {
    alignItems: 'center',
    gap: 16,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalBlur: {
    flex: 1,
  },
  modalDismiss: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalClose: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  reasonInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    fontSize: 14,
    color: '#1F2937',
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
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
  sendButton: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  sendGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});

export default PropertyApprovalsPanel;