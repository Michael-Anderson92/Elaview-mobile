// File: src/components/MultiSpaceBookingModal.tsx
// Mobile-optimized multi-space booking confirmation modal

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  ScrollView,
  Animated,
  ActivityIndicator,
  Vibration,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format, differenceInDays } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';
import { BookingService, UserService } from '../entities/all';

interface Area {
  id: string;
  title: string;
  property_id: string;
  pricing: {
    daily_rate: number;
  };
  content_restrictions?: {
    prohibited_content?: string[];
  };
}

interface CampaignData {
  id: string;
  name: string;
  brand_name: string;
  start_date: string;
  end_date: string;
  content_type?: string[];
}

interface Property {
  id: string;
  name: string;
  owner_id: string;
}

interface MultiSpaceBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAreas: Area[];
  campaign: CampaignData | null;
  properties: { [key: string]: Property };
  onConfirm: () => void;
}

const { width, height } = Dimensions.get('window');

export default function MultiSpaceBookingModal({
  isOpen,
  onClose,
  selectedAreas,
  campaign,
  properties,
  onConfirm
}: MultiSpaceBookingModalProps) {
  const [bookingDetails, setBookingDetails] = useState<Array<{
    area: Area;
    totalAmount: number;
    needsApproval: boolean;
  }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slideAnim] = useState(new Animated.Value(height));
  const navigation = useNavigation();

  useEffect(() => {
    if (isOpen) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
      
      if (campaign && selectedAreas.length > 0) {
        calculateBookingDetails();
      }
    } else {
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen, campaign, selectedAreas]);

  const calculateBookingDetails = () => {
    if (!campaign) return;
    
    const details = selectedAreas.map(area => {
      const dailyRate = area.pricing?.daily_rate || 100;
      const duration = differenceInDays(new Date(campaign.end_date), new Date(campaign.start_date)) + 1;
      const totalAmount = dailyRate * duration;
      
      const prohibited = area.content_restrictions?.prohibited_content || [];
      const campaignContent = campaign.content_type || [];
      const needsApproval = campaignContent.some(type => prohibited.includes(type));

      return { area, totalAmount, needsApproval };
    });
    
    setBookingDetails(details);
  };

  const handleConfirm = async () => {
    if (!campaign || !selectedAreas.length) return;
    
    Alert.alert(
      'Confirm Booking',
      'Are you sure you want to proceed with this campaign booking?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: processBooking }
      ]
    );
  };

  const processBooking = async () => {
    setIsSubmitting(true);
    Vibration.vibrate(50);
    
    try {
      const currentUser = await UserService.me();
      
      await Promise.all(
        bookingDetails.map(async (detail) => {
          const property = properties[detail.area.property_id];
          await BookingService.create({
            campaign_id: campaign!.id,
            area_id: detail.area.id,
            property_id: detail.area.property_id,
            advertiser_id: currentUser.id,
            owner_id: property?.owner_id,
            start_date: format(new Date(campaign!.start_date), 'yyyy-MM-dd'),
            end_date: format(new Date(campaign!.end_date), 'yyyy-MM-dd'),
            total_amount: detail.totalAmount,
            campaign_name: campaign!.name,
            brand_name: campaign!.brand_name,
            status: 'draft',
            payment_status: 'unpaid',
            approval_required: detail.needsApproval
          });
        })
      );

      // Update campaign status - removed since Campaign service doesn't exist

      // Success feedback
      Vibration.vibrate([100, 50, 100]);
      
      onClose();
      (navigation as any).navigate('Checkout', { campaign_id: campaign!.id });

    } catch (error) {
      console.error('Error creating draft bookings:', error);
      Alert.alert('Error', 'Error creating bookings. Please try again.');
    }
    setIsSubmitting(false);
  };

  if (!isOpen || !campaign) return null;

  const totalCampaignCost = bookingDetails.reduce((sum, detail) => sum + detail.totalAmount, 0);
  const campaignDuration = differenceInDays(new Date(campaign.end_date), new Date(campaign.start_date)) + 1;

  return (
    <Modal
      visible={isOpen}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <BlurView intensity={50} style={styles.overlay}>
        <SafeAreaView style={styles.safeArea}>
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={onClose}
          />
          
          <Animated.View
            style={[
              styles.modalContainer,
              {
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                style={styles.headerGradient}
              >
                <View style={styles.headerContent}>
                  <View style={styles.headerLeft}>
                    <Ionicons name="radio-button-on" size={24} color="white" />
                    <View style={styles.headerText}>
                      <Text style={styles.headerTitle}>Confirm Your Campaign</Text>
                      <Text style={styles.headerSubtitle}>
                        Review your selections for "{campaign.name}"
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={onClose}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={24} color="white" />
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>

            <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.contentContainer}>
                {/* Campaign Summary */}
                <View style={styles.campaignSummary}>
                  <Text style={styles.sectionTitle}>Campaign Summary</Text>
                  <View style={styles.summaryGrid}>
                    <View style={styles.summaryItem}>
                      <Ionicons name="calendar" size={18} color={ElaviewColors.primary} />
                      <Text style={styles.summaryLabel}>Duration</Text>
                      <Text style={styles.summaryValue}>
                        {format(new Date(campaign.start_date), 'MMM d')} - {format(new Date(campaign.end_date), 'MMM d, yyyy')}
                      </Text>
                      <Text style={styles.summarySubValue}>{campaignDuration} days</Text>
                    </View>
                    <View style={styles.summaryItem}>
                      <Ionicons name="sparkles" size={18} color={ElaviewColors.primary} />
                      <Text style={styles.summaryLabel}>Brand</Text>
                      <Text style={styles.summaryValue}>{campaign.brand_name}</Text>
                    </View>
                  </View>
                </View>

                {/* Selected Spaces */}
                <View style={styles.spacesSection}>
                  <Text style={styles.sectionTitle}>
                    Selected Spaces ({bookingDetails.length})
                  </Text>
                  
                  {bookingDetails.map((detail, index) => (
                    <View key={index} style={styles.spaceCard}>
                      <View style={styles.spaceHeader}>
                        <View style={styles.spaceInfo}>
                          <View style={styles.spaceIconContainer}>
                            <Ionicons name="location" size={16} color={ElaviewColors.primary} />
                          </View>
                          <View style={styles.spaceDetails}>
                            <Text style={styles.spaceTitle}>{detail.area.title}</Text>
                            <Text style={styles.spaceProperty}>
                              {properties[detail.area.property_id]?.name || 'Loading...'}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.spacePrice}>
                          <Text style={styles.spacePriceAmount}>
                            ${detail.totalAmount.toLocaleString()}
                          </Text>
                          <Text style={styles.spacePriceLabel}>
                            for {campaignDuration} days
                          </Text>
                        </View>
                      </View>
                      
                      {detail.needsApproval && (
                        <View style={styles.approvalWarning}>
                          <Ionicons name="warning" size={16} color="#f59e0b" />
                          <Text style={styles.approvalWarningText}>
                            Owner Approval Required
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>

                {/* Booking Summary */}
                <View style={styles.bookingSummary}>
                  <Text style={styles.sectionTitle}>Booking Summary</Text>
                  <View style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryRowLabel}>Total Spaces:</Text>
                      <Text style={styles.summaryRowValue}>{bookingDetails.length}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryRowLabel}>Campaign Duration:</Text>
                      <Text style={styles.summaryRowValue}>{campaignDuration} days</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryRowLabel}>Spaces requiring approval:</Text>
                      <Text style={styles.summaryRowValue}>
                        {bookingDetails.filter(d => d.needsApproval).length}
                      </Text>
                    </View>
                    <View style={styles.summaryRowTotal}>
                      <Text style={styles.summaryRowTotalLabel}>Total Campaign Cost:</Text>
                      <Text style={styles.summaryRowTotalValue}>
                        ${totalCampaignCost.toLocaleString()}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Important Notes */}
                <View style={styles.notesContainer}>
                  <View style={styles.noteItem}>
                    <Ionicons name="information-circle" size={16} color={ElaviewColors.primary} />
                    <Text style={styles.noteText}>
                      Bookings will be created as drafts until payment is completed
                    </Text>
                  </View>
                  <View style={styles.noteItem}>
                    <Ionicons name="shield-checkmark" size={16} color="#10b981" />
                    <Text style={styles.noteText}>
                      Property owners will be notified of your booking requests
                    </Text>
                  </View>
                  {bookingDetails.some(d => d.needsApproval) && (
                    <View style={styles.noteItem}>
                      <Ionicons name="warning" size={16} color="#f59e0b" />
                      <Text style={styles.noteText}>
                        Some spaces require owner approval due to content restrictions
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
              <View style={styles.footerContent}>
                <View style={styles.totalContainer}>
                  <Text style={styles.totalLabel}>Total Campaign Cost</Text>
                  <Text style={styles.totalAmount}>
                    ${totalCampaignCost.toLocaleString()}
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={[styles.proceedButton, isSubmitting && styles.proceedButtonDisabled]}
                  onPress={handleConfirm}
                  disabled={isSubmitting}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.proceedButtonGradient}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Ionicons name="cash" size={20} color="white" />
                    )}
                    <Text style={styles.proceedButtonText}>
                      {isSubmitting ? 'Processing...' : 'Proceed to Payment'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </SafeAreaView>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  safeArea: {
    flex: 1,
  },
  dismissArea: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: ElaviewColors.background,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    maxHeight: height * 0.9,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 12,
  },
  header: {
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  headerGradient: {
    padding: ElaviewSpacing.lg,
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
  },
  headerText: {
    marginLeft: ElaviewSpacing.md,
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flex: 1,
  },
  contentContainer: {
    padding: ElaviewSpacing.lg,
  },
  
  // Campaign Summary
  campaignSummary: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: ElaviewColors.primary + '10',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    borderWidth: 1,
    borderColor: ElaviewColors.primary + '20',
  },
  summaryLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.xs,
    marginBottom: ElaviewSpacing.xs,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
    textAlign: 'center',
  },
  summarySubValue: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.xs,
  },
  
  // Spaces Section
  spacesSection: {
    marginBottom: ElaviewSpacing.lg,
  },
  spaceCard: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  spaceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spaceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  spaceIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ElaviewColors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.sm,
  },
  spaceDetails: {
    flex: 1,
  },
  spaceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  spaceProperty: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginTop: 2,
  },
  spacePrice: {
    alignItems: 'flex-end',
  },
  spacePriceAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10b981',
  },
  spacePriceLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginTop: 2,
  },
  approvalWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    padding: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.sm,
    marginTop: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  approvalWarningText: {
    fontSize: 12,
    color: '#92400e',
    fontWeight: '600',
    marginLeft: ElaviewSpacing.xs,
  },
  
  // Booking Summary
  bookingSummary: {
    marginBottom: ElaviewSpacing.lg,
  },
  summaryCard: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.sm,
  },
  summaryRowLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  summaryRowValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  summaryRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.md,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
    marginTop: ElaviewSpacing.sm,
  },
  summaryRowTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
  summaryRowTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: ElaviewColors.primary,
  },
  
  // Notes
  notesContainer: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: ElaviewSpacing.md,
  },
  noteText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.sm,
    flex: 1,
    lineHeight: 20,
  },
  
  // Footer
  footer: {
    padding: ElaviewSpacing.lg,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
    backgroundColor: ElaviewColors.background,
  },
  footerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalContainer: {
    flex: 1,
    marginRight: ElaviewSpacing.lg,
  },
  totalLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.xs,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: ElaviewColors.primary,
  },
  proceedButton: {
    borderRadius: ElaviewBorderRadius.lg,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  proceedButtonDisabled: {
    opacity: 0.5,
  },
  proceedButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    minHeight: 56,
    minWidth: 180,
  },
  proceedButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginLeft: ElaviewSpacing.sm,
  },
});