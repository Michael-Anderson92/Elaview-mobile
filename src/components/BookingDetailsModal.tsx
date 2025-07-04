// File: src/components/BookingDetailsModal.tsx
// Mobile-optimized booking details modal with comprehensive information display

import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Image,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth } = Dimensions.get('window');

interface BookingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
  space: any;
  property: any;
  currentUser: any;
}

const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({
  isOpen,
  onClose,
  booking,
  space,
  property,
  currentUser,
}) => {
  const navigation = useNavigation();

  if (!booking || !space) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
      case 'active':
        return { bg: '#D1FAE5', text: '#065F46', border: '#10B981' };
      case 'pending_approval':
        return { bg: '#FEF3C7', text: '#92400E', border: '#F59E0B' };
      case 'cancelled':
      case 'declined':
        return { bg: '#FEE2E2', text: '#991B1B', border: '#EF4444' };
      default:
        return { bg: '#DBEAFE', text: '#1E40AF', border: '#3B82F6' };
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
      case 'active':
        return 'checkmark-circle';
      case 'pending_approval':
      case 'pending':
        return 'time';
      case 'cancelled':
      case 'declined':
        return 'warning';
      default:
        return 'time';
    }
  };

  const handleClose = () => {
    Vibration.vibrate(50);
    onClose();
  };

  const handleViewAllBookings = () => {
    Vibration.vibrate(50);
    (navigation as any).navigate('Dashboard');
    onClose();
  };

  const statusDetails = getStatusColor(booking.status);
  const statusIcon = getStatusIcon(booking.status);

  const renderInfoCard = (
    title: string,
    icon: string,
    gradientColors: [string, string],
    children: React.ReactNode
  ) => (
    <View style={styles.infoCard}>
      <LinearGradient
        colors={gradientColors}
        style={styles.infoCardGradient}
      >
        <View style={styles.infoCardHeader}>
          <View style={styles.infoCardIcon}>
            <Ionicons name={icon as any} size={20} color="white" />
          </View>
          <Text style={styles.infoCardTitle}>{title}</Text>
        </View>
        {children}
      </LinearGradient>
    </View>
  );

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
                  <Ionicons name="radio-button-on" size={24} color="white" />
                </View>
                <View style={styles.headerText}>
                  <Text style={styles.headerTitle}>Booking Details</Text>
                  <Text style={styles.headerSubtitle} numberOfLines={1}>
                    Campaign: {booking.campaign_name}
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
          {/* Status Card */}
          <View style={styles.statusCard}>
            <BlurView intensity={20} style={styles.statusBlur}>
              <View style={styles.statusContent}>
                <View style={styles.statusHeader}>
                  <Text style={styles.statusTitle}>Status</Text>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: statusDetails.bg, borderColor: statusDetails.border }
                  ]}>
                    <Ionicons name={statusIcon as any} size={16} color={statusDetails.text} />
                    <Text style={[styles.statusText, { color: statusDetails.text }]}>
                      {booking.status.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
            </BlurView>
          </View>

          {/* Space Details */}
          <View style={styles.spaceCard}>
            <LinearGradient
              colors={['#10B981', '#059669'] as [string, string]}
              style={styles.spaceGradient}
            >
              <View style={styles.spaceContent}>
                <View style={styles.spaceImageContainer}>
                  {space.images?.[0] ? (
                    <Image
                      source={{ uri: space.images[0] }}
                      style={styles.spaceImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.spaceImagePlaceholder}>
                      <Ionicons name="business" size={24} color="white" />
                    </View>
                  )}
                </View>
                
                <View style={styles.spaceInfo}>
                  <Text style={styles.spaceTitle}>{space.title}</Text>
                  <View style={styles.spaceDetail}>
                    <Ionicons name="location" size={16} color="rgba(255, 255, 255, 0.8)" />
                    <Text style={styles.spaceDetailText}>{property?.name}</Text>
                  </View>
                  <View style={styles.spaceTypeBadge}>
                    <Text style={styles.spaceTypeText}>
                      {space.type?.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* Campaign & Dates */}
          <View style={styles.detailsGrid}>
            {renderInfoCard(
              'Campaign Dates',
              'calendar',
              ['#3B82F6', '#1E40AF'],
              <View style={styles.datesContent}>
                <View style={styles.dateRow}>
                  <Text style={styles.dateLabel}>Start:</Text>
                  <Text style={styles.dateValue}>
                    {format(new Date(booking.start_date), 'MMM d, yyyy')}
                  </Text>
                </View>
                <View style={styles.dateRow}>
                  <Text style={styles.dateLabel}>End:</Text>
                  <Text style={styles.dateValue}>
                    {format(new Date(booking.end_date), 'MMM d, yyyy')}
                  </Text>
                </View>
              </View>
            )}

            {renderInfoCard(
              'Cost',
              'cash',
              ['#F59E0B', '#D97706'],
              <View style={styles.costContent}>
                <Text style={styles.costAmount}>
                  ${booking.total_amount?.toLocaleString()}
                </Text>
                <Text style={styles.costLabel}>Total Amount</Text>
              </View>
            )}
          </View>

          {/* Brand Info */}
          {booking.brand_name && (
            <View style={styles.brandCard}>
              <BlurView intensity={20} style={styles.brandBlur}>
                <View style={styles.brandContent}>
                  <View style={styles.brandHeader}>
                    <Ionicons name="business" size={20} color="#6B7280" />
                    <Text style={styles.brandTitle}>Brand Information</Text>
                  </View>
                  <Text style={styles.brandName}>{booking.brand_name}</Text>
                </View>
              </BlurView>
            </View>
          )}
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <BlurView intensity={10} style={styles.footerBlur}>
            <View style={styles.footerContent}>
              <TouchableOpacity
                style={styles.closeActionButton}
                onPress={handleClose}
                activeOpacity={0.8}
              >
                <Text style={styles.closeActionText}>Close</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={handleViewAllBookings}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                  style={styles.viewAllGradient}
                >
                  <Text style={styles.viewAllText}>View All Bookings</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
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
    fontSize: 20,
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
  statusCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  statusBlur: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  statusContent: {
    padding: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#8B5CF6',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  spaceCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  spaceGradient: {
    padding: 20,
  },
  spaceContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  spaceImageContainer: {
    width: 64,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  spaceImage: {
    width: '100%',
    height: '100%',
  },
  spaceImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spaceInfo: {
    flex: 1,
  },
  spaceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  spaceDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  spaceDetailText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  spaceTypeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  spaceTypeText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  infoCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  infoCardGradient: {
    padding: 16,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  infoCardIcon: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  datesContent: {
    gap: 8,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  costContent: {
    alignItems: 'center',
  },
  costAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 4,
  },
  costLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  brandCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  brandBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  brandContent: {
    padding: 16,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
  },
  brandName: {
    fontSize: 14,
    color: '#6B7280',
  },
  footer: {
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
  closeActionButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  closeActionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  viewAllButton: {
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
  viewAllGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});

export default BookingDetailsModal;