// File: src/components/BookingManagementCard.tsx
// Mobile-optimized booking management card with approval actions

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Animated,
  Vibration,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';
import { Booking, Message, BookingService, MessageService } from '../entities/all';

interface CampaignGroup {
  campaignId: string;
  campaignName: string;
  brandName: string;
  advertiser: {
    id: string;
    full_name: string;
  };
  status: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  bookings: Array<{
    id: string;
    area?: {
      title: string;
    };
    total_amount: number;
    status: string;
    owner_id: string;
  }>;
}

interface BookingManagementCardProps {
  campaignGroup: CampaignGroup;
  onUpdate: () => void;
}

export default function BookingManagementCard({ 
  campaignGroup, 
  onUpdate 
}: BookingManagementCardProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedSpaces, setExpandedSpaces] = useState(false);
  const [scaleAnim] = useState(new Animated.Value(1));
  const navigation = useNavigation();

  const handleResponse = async (newStatus: string) => {
    Alert.alert(
      newStatus === 'confirmed' ? 'Approve Campaign' : 'Decline Campaign',
      `Are you sure you want to ${newStatus === 'confirmed' ? 'approve' : 'decline'} "${campaignGroup.campaignName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: newStatus === 'confirmed' ? 'Approve' : 'Decline', 
          style: newStatus === 'confirmed' ? 'default' : 'destructive',
          onPress: () => processResponse(newStatus)
        }
      ]
    );
  };

  const processResponse = async (newStatus: string) => {
    setIsProcessing(true);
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

    try {
      const updatePromises = campaignGroup.bookings.map(booking => 
        BookingService.update(booking.id, { status: newStatus })
      );
      await Promise.all(updatePromises);
      
      const messageContent = newStatus === 'confirmed'
        ? `🚀 Great news! Your campaign "${campaignGroup.campaignName}" has been approved.`
        : `⚠️ Update on your campaign "${campaignGroup.campaignName}": The property owner has declined the request.`;

      // Send one message for the whole campaign
      await MessageService.create({
        sender_id: campaignGroup.bookings[0].owner_id,
        recipient_id: campaignGroup.advertiser.id,
        content: messageContent,
        message_type: newStatus === 'confirmed' ? 'booking_approved' : 'booking_declined',
        booking_id: campaignGroup.bookings[0].id,
        system_data: { campaign_id: campaignGroup.campaignId }
      });

      // Success feedback
      if (newStatus === 'confirmed') {
        Vibration.vibrate([100, 50, 100]);
      }

      onUpdate();
    } catch (error) {
      console.error(`Error ${newStatus === 'confirmed' ? 'approving' : 'declining'} campaign:`, error);
      Alert.alert(
        'Error',
        `Failed to ${newStatus === 'confirmed' ? 'approve' : 'decline'} the campaign. Please try again.`
      );
    }
    setIsProcessing(false);
  };

  const handleMessageAdvertiser = () => {
    (navigation as any).navigate('Messages', {
      recipient_id: campaignGroup.advertiser.id,
      campaign_id: campaignGroup.campaignId
    });
  };

  const getStatusDetails = (status: string) => {
    const details = {
      'pending_approval': { 
        text: 'Approval Required', 
        color: '#f59e0b', 
        bgColor: '#fef3c7', 
        icon: 'warning' as const
      },
      'pending': { 
        text: 'Pending', 
        color: '#f59e0b', 
        bgColor: '#fef3c7', 
        icon: 'time' as const
      },
      'confirmed': { 
        text: 'Confirmed', 
        color: '#10b981', 
        bgColor: '#d1fae5', 
        icon: 'checkmark-circle' as const
      },
      'active': { 
        text: 'Active', 
        color: '#3b82f6', 
        bgColor: '#dbeafe', 
        icon: 'play-circle' as const
      },
    };
    return details[status] || { 
      text: 'Unknown', 
      color: '#6b7280', 
      bgColor: '#f3f4f6', 
      icon: 'help-circle' as const
    };
  };

  const statusDetails = getStatusDetails(campaignGroup.status);

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient
            colors={[ElaviewColors.primary + '20', ElaviewColors.primaryLight + '20'] as [string, string]}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <View style={[styles.statusBadge, { backgroundColor: statusDetails.bgColor }]}>
                  <Ionicons name={statusDetails.icon} size={16} color={statusDetails.color} />
                  <Text style={[styles.statusText, { color: statusDetails.color }]}>
                    {statusDetails.text}
                  </Text>
                </View>
                <Text style={styles.campaignName}>{campaignGroup.campaignName}</Text>
                <Text style={styles.brandName}>Brand: {campaignGroup.brandName}</Text>
              </View>
              <View style={styles.headerRight}>
                <View style={styles.infoRow}>
                  <Ionicons name="person" size={16} color={ElaviewColors.textSecondary} />
                  <Text style={styles.infoText}>{campaignGroup.advertiser.full_name}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="cash" size={16} color={ElaviewColors.textSecondary} />
                  <Text style={styles.infoText}>${campaignGroup.totalAmount.toLocaleString()}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="calendar" size={16} color={ElaviewColors.textSecondary} />
                  <Text style={styles.infoText}>
                    {format(new Date(campaignGroup.startDate), 'MMM d')} - {format(new Date(campaignGroup.endDate), 'MMM d, yyyy')}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Expandable Spaces Section */}
        <View style={styles.spacesSection}>
          <TouchableOpacity
            style={styles.spacesToggle}
            onPress={() => setExpandedSpaces(!expandedSpaces)}
            activeOpacity={0.7}
          >
            <Text style={styles.spacesToggleText}>
              Show Booked Spaces ({campaignGroup.bookings.length})
            </Text>
            <Ionicons 
              name={expandedSpaces ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={ElaviewColors.primary} 
            />
          </TouchableOpacity>

          {expandedSpaces && (
            <View style={styles.spacesContent}>
              {campaignGroup.bookings.map((booking, index) => (
                <View key={booking.id} style={styles.spaceItem}>
                  <View style={styles.spaceInfo}>
                    <Text style={styles.spaceTitle}>
                      {booking.area?.title || 'Loading...'}
                    </Text>
                    <Text style={styles.spaceAmount}>
                      ${booking.total_amount.toLocaleString()}
                    </Text>
                  </View>
                  <View style={[
                    styles.spaceStatusBadge,
                    { backgroundColor: booking.status === 'confirmed' ? '#d1fae5' : '#fef3c7' }
                  ]}>
                    <Text style={[
                      styles.spaceStatusText,
                      { color: booking.status === 'confirmed' ? '#10b981' : '#f59e0b' }
                    ]}>
                      {booking.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Action Buttons */}
        {campaignGroup.status !== 'confirmed' && campaignGroup.status !== 'active' && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.messageButton}
              onPress={handleMessageAdvertiser}
              activeOpacity={0.7}
            >
              <Ionicons name="chatbubbles" size={18} color={ElaviewColors.primary} />
              <Text style={styles.messageButtonText}>Message</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.declineButton}
              onPress={() => handleResponse('declined')}
              disabled={isProcessing}
              activeOpacity={0.7}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <Ionicons name="close" size={18} color="#ef4444" />
              )}
              <Text style={styles.declineButtonText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.approveButton}
              onPress={() => handleResponse('confirmed')}
              disabled={isProcessing}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={['#10b981', '#059669'] as [string, string]}
                style={styles.approveButtonGradient}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Ionicons name="checkmark" size={18} color="white" />
                )}
                <Text style={styles.approveButtonText}>Approve</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: ElaviewSpacing.lg,
  },
  card: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  header: {
    overflow: 'hidden',
  },
  headerGradient: {
    padding: ElaviewSpacing.lg,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    marginRight: ElaviewSpacing.md,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
    marginBottom: ElaviewSpacing.sm,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: ElaviewSpacing.xs,
  },
  campaignName: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  brandName: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.xs,
  },
  infoText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.xs,
  },
  spacesSection: {
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  spacesToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    backgroundColor: ElaviewColors.primary + '10',
  },
  spacesToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  spacesContent: {
    backgroundColor: ElaviewColors.primary + '05',
    padding: ElaviewSpacing.md,
  },
  spaceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: ElaviewColors.background,
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  spaceInfo: {
    flex: 1,
    marginRight: ElaviewSpacing.md,
  },
  spaceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  spaceAmount: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
  },
  spaceStatusBadge: {
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
  },
  spaceStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  actionsContainer: {
    flexDirection: 'row',
    padding: ElaviewSpacing.lg,
    backgroundColor: ElaviewColors.background,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
    gap: ElaviewSpacing.md,
  },
  messageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: ElaviewColors.primary + '10',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: ElaviewColors.primary + '30',
  },
  messageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.primary,
    marginLeft: ElaviewSpacing.xs,
  },
  declineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: '#fef2f2',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ef4444',
    marginLeft: ElaviewSpacing.xs,
  },
  approveButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  approveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
  },
  approveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginLeft: ElaviewSpacing.xs,
  },
});