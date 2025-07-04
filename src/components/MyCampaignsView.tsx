// File: src/components/MyCampaignsView.tsx
// Mobile-optimized campaign management view with enhanced UX

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
  RefreshControl,
  Animated,
  Vibration,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format, differenceInDays, isAfter, isBefore, isPast, isWithinInterval } from 'date-fns';
import RequestChangeModal from './RequestChangeModal';
import CampaignFilterControls from './CampaignFilterControls';
import { ElaviewColors } from '@/constants/design';

const { width: screenWidth } = Dimensions.get('window');

interface MyCampaignsViewProps {
  bookings?: any[];
  invoices?: any[];
  allUsers?: Record<string, any>;
  allAreasMap?: Record<string, any>;
  allPropertiesMap?: Record<string, any>;
  currentUser?: any;
}

const MyCampaignsView: React.FC<MyCampaignsViewProps> = ({
  bookings = [],
  invoices = [],
  allUsers = {},
  allAreasMap = {},
  allPropertiesMap = {},
  currentUser,
}) => {
  const navigation = useNavigation();
  const [changeRequest, setChangeRequest] = useState({ isOpen: false, booking: null, space: null });
  const [dateRange, setDateRange] = useState({ from: undefined, to: undefined });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [animatedValue] = useState(new Animated.Value(0));

  const userBookings = useMemo(() => {
    if (!currentUser || !Array.isArray(bookings)) return [];
    return bookings.filter(b => b && b.advertiser_id === currentUser.id);
  }, [bookings, currentUser]);

  const getStatusDetails = (status: string) => {
    const statusMap = {
      'draft': { text: 'Draft', color: '#6B7280', bgColor: '#F3F4F6', icon: 'document-text' },
      'pending': { text: 'Pending', color: '#D97706', bgColor: '#FEF3C7', icon: 'time' },
      'pending_approval': { text: 'Under Review', color: '#2563EB', bgColor: '#DBEAFE', icon: 'search' },
      'confirmed': { text: 'Confirmed', color: '#059669', bgColor: '#D1FAE5', icon: 'checkmark-circle' },
      'active': { text: 'Running', color: ElaviewColors.primary, bgColor: '#FCE7F3', icon: 'rocket' },
      'completed': { text: 'Completed', color: '#7C3AED', bgColor: '#EDE9FE', icon: 'flag' },
      'cancelled': { text: 'Cancelled', color: '#DC2626', bgColor: '#FEE2E2', icon: 'close-circle' },
      'declined': { text: 'Declined', color: '#DC2626', bgColor: '#FEE2E2', icon: 'warning' }
    };
    return statusMap[status] || { text: 'Unknown', color: '#6B7280', bgColor: '#F3F4F6', icon: 'help-circle' };
  };

  const getPaymentStatusDetails = (status: string) => {
    const statusMap = {
      'unpaid': { text: 'Unpaid', color: '#DC2626', bgColor: '#FEE2E2', icon: 'card' },
      'pending': { text: 'Pending', color: '#D97706', bgColor: '#FEF3C7', icon: 'time' },
      'invoice_sent': { text: 'Invoice Sent', color: '#2563EB', bgColor: '#DBEAFE', icon: 'mail' },
      'partial_paid': { text: 'Partial', color: '#EA580C', bgColor: '#FED7AA', icon: 'cash' },
      'paid': { text: 'Paid', color: '#059669', bgColor: '#D1FAE5', icon: 'checkmark-circle' },
      'refunded': { text: 'Refunded', color: '#7C3AED', bgColor: '#EDE9FE', icon: 'return-up-back' },
      'overdue': { text: 'Overdue', color: '#DC2626', bgColor: '#FEE2E2', icon: 'warning' }
    };
    return statusMap[status] || { text: 'Unknown', color: '#6B7280', bgColor: '#F3F4F6', icon: 'help-circle' };
  };

  const getCampaignRunStatus = (booking: any) => {
    if (!booking || !booking.start_date || !booking.end_date) return 'Unknown';
    
    const today = new Date();
    const startDate = new Date(booking.start_date);
    const endDate = new Date(booking.end_date);
    
    if (isBefore(today, startDate)) return 'Scheduled';
    if (isWithinInterval(today, { start: startDate, end: endDate })) return 'Running';
    if (isAfter(today, endDate)) return 'Ended';
    return 'Unknown';
  };

  const filteredBookings = useMemo(() => {
    return userBookings.filter(booking => {
      if (!booking) return false;
      
      const statusMatch = statusFilter === 'all' || booking.status === statusFilter;
      
      const area = allAreasMap[booking.area_id] || {};
      const property = allPropertiesMap[booking.property_id] || {};
      const searchMatch = !searchTerm || 
        (booking.campaign_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (area.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (property.name || '').toLowerCase().includes(searchTerm.toLowerCase());

      let dateMatch = true;
      if (dateRange.from && dateRange.to && booking.start_date && booking.end_date) {
        const bookingStart = new Date(booking.start_date);
        const bookingEnd = new Date(booking.end_date);
        dateMatch = isWithinInterval(bookingStart, { start: dateRange.from, end: dateRange.to }) ||
               isWithinInterval(bookingEnd, { start: dateRange.from, end: dateRange.to }) ||
               (isBefore(bookingStart, dateRange.from) && isAfter(bookingEnd, dateRange.to));
      }

      return statusMatch && searchMatch && dateMatch;
    });
  }, [userBookings, searchTerm, statusFilter, dateRange, allAreasMap, allPropertiesMap]);

  const getCampaignImage = (booking: any) => {
    if (!booking) return 'https://via.placeholder.com/300x200/e574bc/ffffff?text=Campaign';
    
    const area = allAreasMap[booking.area_id];
    if (area && area.images && area.images.length > 0) {
      return area.images[0];
    }
    return `https://via.placeholder.com/300x200/e574bc/ffffff?text=${encodeURIComponent(booking.campaign_name || 'Campaign')}`;
  };

  const getRunStatusColor = (status: string) => {
    const colors = {
      'Scheduled': { color: '#2563EB', bgColor: '#DBEAFE' },
      'Running': { color: '#059669', bgColor: '#D1FAE5' },
      'Ended': { color: '#6B7280', bgColor: '#F3F4F6' },
      'Unknown': { color: '#6B7280', bgColor: '#F3F4F6' }
    };
    return colors[status] || colors['Unknown'];
  };

  const handleRequestChange = (booking: any) => {
    Vibration.vibrate(50);
    const space = allAreasMap[booking.area_id] || { title: 'Unknown Space' };
    setChangeRequest({ isOpen: true, booking, space });
  };

  const handleCloseChangeRequest = () => {
    setChangeRequest({ isOpen: false, booking: null, space: null });
  };

  const canRequestChange = (booking: any) => {
    if (!booking) return false;
    
    const validStatuses = ['confirmed', 'pending_approval', 'active'];
    const runStatus = getCampaignRunStatus(booking);
    return validStatuses.includes(booking.status) && ['Scheduled', 'Running'].includes(runStatus);
  };

  const handleCampaignPress = (booking: any) => {
    Vibration.vibrate(50);
    (navigation as any).navigate('CampaignDetails', { id: booking.campaign_id || booking.id });
  };

  const handleMessagePress = (booking: any) => {
    Vibration.vibrate(50);
    (navigation as any).navigate('Messages', { 
      recipient_id: booking.owner_id, 
      booking_id: booking.id 
    });
  };

  const handleCreateCampaign = () => {
    Vibration.vibrate(50);
    (navigation as any).navigate('CreateCampaign');
  };

  const onRefresh = () => {
    setRefreshing(true);
    // Add refresh logic here
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const renderStatusBadge = (text: string, color: string, bgColor: string, icon: string) => (
    <View style={[styles.badge, { backgroundColor: bgColor }]}>
      <Ionicons name={icon as any} size={12} color={color} />
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );

  const renderCampaignCard = (booking: any) => {
    const statusDetails = getStatusDetails(booking.status);
    const paymentDetails = getPaymentStatusDetails(booking.payment_status);
    const runStatus = getCampaignRunStatus(booking);
    const runStatusColors = getRunStatusColor(runStatus);
    const area = allAreasMap[booking.area_id] || {};
    const property = allPropertiesMap[booking.property_id] || {};

    return (
      <View key={booking.id} style={styles.campaignCard}>
        <BlurView intensity={20} style={styles.cardBlur}>
          <View style={styles.cardContent}>
            {/* Image Section */}
            <View style={styles.imageContainer}>
              <Image 
                source={{ uri: getCampaignImage(booking) }}
                style={styles.campaignImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.6)'] as [string, string]}
                style={styles.imageOverlay}
              />
              
              {/* Status Badges */}
              <View style={styles.statusContainer}>
                {renderStatusBadge(statusDetails.text, statusDetails.color, statusDetails.bgColor, statusDetails.icon)}
                {renderStatusBadge(runStatus, runStatusColors.color, runStatusColors.bgColor, 'time')}
              </View>
              
              {/* Payment Badge */}
              <View style={styles.paymentContainer}>
                {renderStatusBadge(paymentDetails.text, paymentDetails.color, paymentDetails.bgColor, paymentDetails.icon)}
              </View>
            </View>

            {/* Content Section */}
            <View style={styles.contentSection}>
              <Text style={styles.campaignTitle} numberOfLines={2}>
                {booking.campaign_name || 'Untitled Campaign'}
              </Text>
              <Text style={styles.brandName} numberOfLines={1}>
                {booking.brand_name || 'Unknown Brand'}
              </Text>

              {/* Details */}
              <View style={styles.detailsContainer}>
                <View style={styles.detailRow}>
                  <Ionicons name="location" size={16} color={ElaviewColors.primary} />
                  <Text style={styles.detailText} numberOfLines={1}>
                    {area.title || 'Unknown Area'}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Ionicons name="calendar" size={16} color={ElaviewColors.primary} />
                  <Text style={styles.detailText} numberOfLines={1}>
                    {booking.start_date && booking.end_date 
                      ? `${format(new Date(booking.start_date), 'MMM d')} - ${format(new Date(booking.end_date), 'MMM d, yyyy')}`
                      : 'Dates not set'
                    }
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons name="cash" size={16} color="#059669" />
                  <Text style={styles.priceText}>
                    ${(booking.total_amount || 0).toLocaleString()}
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.viewButton]}
                  onPress={() => handleCampaignPress(booking)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="eye" size={16} color="#6B7280" />
                  <Text style={styles.actionButtonText}>View</Text>
                </TouchableOpacity>

                {canRequestChange(booking) && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.editButton]}
                    onPress={() => handleRequestChange(booking)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="create" size={16} color="#EA580C" />
                    <Text style={styles.actionButtonText}>Edit</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.actionButton, styles.messageButton]}
                  onPress={() => handleMessagePress(booking)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.messageGradient}
                  >
                    <Ionicons name="chatbubble" size={16} color="white" />
                    <Text style={styles.messageButtonText}>Message</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </BlurView>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <BlurView intensity={20} style={styles.emptyBlur}>
        <View style={styles.emptyContent}>
          <View style={styles.emptyIcon}>
            <Ionicons name="rocket" size={40} color="#6B7280" />
          </View>
          <Text style={styles.emptyTitle}>No Campaigns Yet</Text>
          <Text style={styles.emptyDescription}>
            Start your advertising journey by creating your first campaign. Browse available spaces and launch your brand!
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateCampaign}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.createGradient}
            >
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.createButtonText}>Create Campaign</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </BlurView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Filter Controls */}
        <View style={styles.filterContainer}>
          <CampaignFilterControls
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            dateRange={dateRange}
            setDateRange={setDateRange as any}
          />
        </View>

        {/* Campaigns Grid */}
        <View style={styles.campaignsContainer}>
          {filteredBookings.length > 0 ? (
            filteredBookings.map(booking => renderCampaignCard(booking))
          ) : (
            renderEmptyState()
          )}
        </View>
      </ScrollView>

      {/* Request Change Modal */}
      <RequestChangeModal
        isOpen={changeRequest.isOpen}
        onClose={handleCloseChangeRequest}
        booking={changeRequest.booking}
        space={changeRequest.space}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  filterContainer: {
    marginBottom: 20,
  },
  campaignsContainer: {
    gap: 16,
  },
  campaignCard: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 8,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  cardBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  cardContent: {
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 200,
  },
  campaignImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  statusContainer: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    gap: 8,
  },
  paymentContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  contentSection: {
    padding: 20,
  },
  campaignTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  brandName: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  detailsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#059669',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  viewButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderColor: '#D1D5DB',
  },
  editButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderColor: '#FED7AA',
  },
  messageButton: {
    borderWidth: 0,
  },
  messageGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  messageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  emptyContainer: {
    marginTop: 40,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  emptyBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  emptyContent: {
    alignItems: 'center',
    padding: 48,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#F3F4F6',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    maxWidth: 300,
  },
  createButton: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  createGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
    gap: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});

export default MyCampaignsView;