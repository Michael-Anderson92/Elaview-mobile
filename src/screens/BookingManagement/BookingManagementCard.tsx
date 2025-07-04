// File: src/screens/BookingManagement/BookingManagementCard.tsx
// Campaign Booking Management Card Component for Elaview

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

interface Booking {
  id: string;
  campaign_id: string;
  campaign_name: string;
  brand_name: string;
  advertiser_id: string;
  area_id: string;
  owner_id: string;
  status: 'pending' | 'pending_approval' | 'confirmed' | 'active' | 'completed' | 'cancelled';
  start_date: string;
  end_date: string;
  total_amount: number;
}

interface User {
  id: string;
  full_name: string;
  email: string;
}

interface AdvertisingArea {
  id: string;
  name: string;
  property_id: string;
  dimensions: string;
  type: string;
}

interface CampaignGroup {
  campaignId: string;
  campaignName: string;
  brandName: string;
  advertiser: User;
  bookings: (Booking & { area: AdvertisingArea })[];
  totalAmount: number;
  startDate: string;
  endDate: string;
  status: string;
}

interface BookingManagementCardProps {
  campaignGroup: CampaignGroup;
  onUpdate: () => void;
}

export default function BookingManagementCard({ campaignGroup, onUpdate }: BookingManagementCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_approval':
        return { bg: `${ElaviewColors.warning}20`, text: ElaviewColors.warning, icon: 'time' };
      case 'pending':
        return { bg: `${ElaviewColors.info}20`, text: ElaviewColors.info, icon: 'hourglass' };
      case 'confirmed':
        return { bg: `${ElaviewColors.success}20`, text: ElaviewColors.success, icon: 'checkmark-circle' };
      case 'active':
        return { bg: `${ElaviewColors.primary}20`, text: ElaviewColors.primary, icon: 'play-circle' };
      default:
        return { bg: `${ElaviewColors.textSecondary}20`, text: ElaviewColors.textSecondary, icon: 'help-circle' };
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  const handleApprove = async () => {
    Alert.alert(
      'Approve Campaign',
      `Are you sure you want to approve "${campaignGroup.campaignName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            setIsProcessing(true);
            try {
              // Mock API call - replace with actual booking approval logic
              await new Promise(resolve => setTimeout(resolve, 1000));
              Alert.alert('Success', 'Campaign approved successfully!');
              onUpdate();
            } catch (error) {
              Alert.alert('Error', 'Failed to approve campaign');
            }
            setIsProcessing(false);
          }
        }
      ]
    );
  };

  const handleReject = async () => {
    Alert.alert(
      'Reject Campaign',
      `Are you sure you want to reject "${campaignGroup.campaignName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            setIsProcessing(true);
            try {
              // Mock API call - replace with actual booking rejection logic
              await new Promise(resolve => setTimeout(resolve, 1000));
              Alert.alert('Success', 'Campaign rejected');
              onUpdate();
            } catch (error) {
              Alert.alert('Error', 'Failed to reject campaign');
            }
            setIsProcessing(false);
          }
        }
      ]
    );
  };

  const statusColors = getStatusColor(campaignGroup.status);

  return (
    <BlurView intensity={20} style={styles.card}>
      <View style={styles.cardContent}>
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient
            colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
            style={styles.campaignIcon}
          >
            <Ionicons name="megaphone" size={20} color="white" />
          </LinearGradient>
          
          <View style={styles.headerInfo}>
            <Text style={styles.campaignName}>{campaignGroup.campaignName}</Text>
            <Text style={styles.brandName}>{campaignGroup.brandName}</Text>
            <Text style={styles.advertiserName}>by {campaignGroup.advertiser?.full_name}</Text>
          </View>
          
          <View style={styles.headerRight}>
            <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
              <Ionicons 
                name={statusColors.icon as keyof typeof Ionicons.glyphMap} 
                size={14} 
                color={statusColors.text} 
              />
              <Text style={[styles.statusText, { color: statusColors.text }]}>
                {campaignGroup.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.expandButton}
              onPress={() => setIsExpanded(!isExpanded)}
            >
              <Ionicons 
                name={isExpanded ? "chevron-up" : "chevron-down"} 
                size={20} 
                color={ElaviewColors.textSecondary} 
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Ionicons name="calendar" size={16} color={ElaviewColors.primary} />
            <Text style={styles.summaryLabel}>Duration</Text>
            <Text style={styles.summaryValue}>
              {formatDate(campaignGroup.startDate)} - {formatDate(campaignGroup.endDate)}
            </Text>
          </View>
          
          <View style={styles.summaryItem}>
            <Ionicons name="cash" size={16} color={ElaviewColors.success} />
            <Text style={styles.summaryLabel}>Total</Text>
            <Text style={[styles.summaryValue, styles.amountText]}>
              {formatCurrency(campaignGroup.totalAmount)}
            </Text>
          </View>
          
          <View style={styles.summaryItem}>
            <Ionicons name="location" size={16} color={ElaviewColors.info} />
            <Text style={styles.summaryLabel}>Spaces</Text>
            <Text style={styles.summaryValue}>
              {campaignGroup.bookings.length} space{campaignGroup.bookings.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        {/* Expanded Details */}
        {isExpanded && (
          <View style={styles.expandedContent}>
            <Text style={styles.spacesTitle}>Requested Spaces:</Text>
            {campaignGroup.bookings.map((booking, index) => (
              <View key={booking.id} style={styles.spaceItem}>
                <LinearGradient
                  colors={[`${ElaviewColors.info}30`, `${ElaviewColors.info}10`] as [string, string]}
                  style={styles.spaceIcon}
                >
                  <Ionicons name="square-outline" size={16} color={ElaviewColors.info} />
                </LinearGradient>
                <View style={styles.spaceInfo}>
                  <Text style={styles.spaceName}>{booking.area.name}</Text>
                  <Text style={styles.spaceDetails}>
                    {booking.area.type} • {booking.area.dimensions}
                  </Text>
                </View>
                <Text style={styles.spaceAmount}>{formatCurrency(booking.total_amount)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Action Buttons */}
        {campaignGroup.status === 'pending_approval' && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity 
              style={[styles.actionButton, styles.rejectButton]}
              onPress={handleReject}
              disabled={isProcessing}
            >
              <Ionicons name="close-circle" size={18} color={ElaviewColors.error} />
              <Text style={[styles.actionButtonText, { color: ElaviewColors.error }]}>
                Reject
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.approveButton]}
              onPress={handleApprove}
              disabled={isProcessing}
            >
              <LinearGradient
                colors={[ElaviewColors.success, '#059669'] as [string, string]}
                style={styles.approveButtonGradient}
              >
                <Ionicons name="checkmark-circle" size={18} color="white" />
                <Text style={styles.approveButtonText}>
                  {isProcessing ? 'Processing...' : 'Approve'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardContent: {
    padding: ElaviewSpacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: ElaviewSpacing.md,
  },
  campaignIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  headerInfo: {
    flex: 1,
  },
  campaignName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 2,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.primary,
    marginBottom: 2,
  },
  advertiserName: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: ElaviewSpacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  expandButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${ElaviewColors.textSecondary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summary: {
    gap: ElaviewSpacing.sm,
    marginBottom: ElaviewSpacing.md,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
  },
  summaryLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    minWidth: 60,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
    flex: 1,
  },
  amountText: {
    color: ElaviewColors.success,
    fontSize: 16,
  },
  expandedContent: {
    marginTop: ElaviewSpacing.md,
    paddingTop: ElaviewSpacing.md,
    borderTopWidth: 1,
    borderTopColor: `${ElaviewColors.border}30`,
  },
  spacesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  spaceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
    padding: ElaviewSpacing.sm,
    backgroundColor: `${ElaviewColors.surface}50`,
    borderRadius: ElaviewBorderRadius.md,
  },
  spaceIcon: {
    width: 32,
    height: 32,
    borderRadius: ElaviewBorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  spaceInfo: {
    flex: 1,
  },
  spaceName: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: 2,
  },
  spaceDetails: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
  },
  spaceAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.success,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
    marginTop: ElaviewSpacing.lg,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    gap: ElaviewSpacing.sm,
  },
  rejectButton: {
    backgroundColor: `${ElaviewColors.error}20`,
    borderWidth: 1,
    borderColor: `${ElaviewColors.error}30`,
  },
  approveButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    shadowColor: ElaviewColors.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  approveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ElaviewSpacing.md,
    gap: ElaviewSpacing.sm,
    width: '100%',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  approveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});