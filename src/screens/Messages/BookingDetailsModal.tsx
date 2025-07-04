import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewGradients } from '../../constants/design';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Booking {
  id: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  status: string;
  created_date: string;
  notes?: string;
}

interface AdvertisingSpace {
  id: string;
  title: string;
  description?: string;
  type: string;
  pricing?: {
    daily_rate: number;
  };
  images?: string[];
}

interface Property {
  id: string;
  name: string;
  location: {
    address?: string;
    city?: string;
  };
  description?: string;
  primary_image?: string;
}

interface User {
  id: string;
  full_name: string;
  profile_image?: string;
}

interface BookingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  space: AdvertisingSpace;
  property: Property;
  currentUser: User;
}

export default function BookingDetailsModal({
  isOpen,
  onClose,
  booking,
  space,
  property,
  currentUser
}: BookingDetailsModalProps) {

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const calculateDuration = () => {
    const start = new Date(booking.start_date);
    const end = new Date(booking.end_date);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return '#10B981';
      case 'pending':
        return '#F59E0B';
      case 'cancelled':
        return '#EF4444';
      case 'completed':
        return '#6366F1';
      default:
        return '#6B7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return 'checkmark-circle';
      case 'pending':
        return 'time';
      case 'cancelled':
        return 'close-circle';
      case 'completed':
        return 'trophy';
      default:
        return 'document-text';
    }
  };

  const duration = calculateDuration();

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <BlurView intensity={100} style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color={ElaviewColors.text} />
          </TouchableOpacity>
          
          <View style={styles.headerTitle}>
            <LinearGradient
              colors={ElaviewGradients.primary}
              style={styles.headerIcon}
            >
              <MaterialIcons name="campaign" size={24} color="white" />
            </LinearGradient>
            <Text style={styles.headerTitleText}>Booking Details</Text>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Property Image */}
          {property.primary_image && (
            <View style={styles.imageContainer}>
              <Image 
                source={{ uri: property.primary_image }}
                style={styles.propertyImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.6)']}
                style={styles.imageOverlay}
              >
                <Text style={styles.propertyName}>{property.name}</Text>
                <Text style={styles.propertyLocation}>
                  {property.location.address ? 
                    `${property.location.address}, ${property.location.city}` : 
                    property.location.city}
                </Text>
              </LinearGradient>
            </View>
          )}

          {/* Booking Status Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Booking #{booking.id.slice(-8).toUpperCase()}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.status) }]}>
                <Ionicons 
                  name={getStatusIcon(booking.status)} 
                  size={16} 
                  color="white" 
                  style={styles.statusIcon}
                />
                <Text style={styles.statusText}>{booking.status.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.bookingOverview}>
              <View style={styles.overviewItem}>
                <Text style={styles.overviewLabel}>Campaign Duration</Text>
                <Text style={styles.overviewValue}>{duration} day{duration !== 1 ? 's' : ''}</Text>
              </View>
              <View style={styles.overviewItem}>
                <Text style={styles.overviewLabel}>Total Amount</Text>
                <Text style={styles.overviewValue}>{formatCurrency(booking.total_amount)}</Text>
              </View>
            </View>
          </View>

          {/* Campaign Dates Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Campaign Schedule</Text>
            
            <View style={styles.dateSection}>
              <View style={styles.dateItem}>
                <View style={styles.dateIconContainer}>
                  <Ionicons name="play-circle" size={24} color="#10B981" />
                </View>
                <View style={styles.dateDetails}>
                  <Text style={styles.dateLabel}>Start Date</Text>
                  <Text style={styles.dateValue}>{formatDate(booking.start_date)}</Text>
                </View>
              </View>

              <View style={styles.dateDivider}>
                <View style={styles.dateLine} />
                <View style={styles.dateArrow}>
                  <Ionicons name="arrow-down" size={16} color={ElaviewColors.textSecondary} />
                </View>
                <View style={styles.dateLine} />
              </View>

              <View style={styles.dateItem}>
                <View style={styles.dateIconContainer}>
                  <Ionicons name="stop-circle" size={24} color="#EF4444" />
                </View>
                <View style={styles.dateDetails}>
                  <Text style={styles.dateLabel}>End Date</Text>
                  <Text style={styles.dateValue}>{formatDate(booking.end_date)}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Advertising Space Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Advertising Space</Text>
            
            <View style={styles.spaceInfo}>
              <View style={styles.spaceHeader}>
                <LinearGradient
                  colors={ElaviewGradients.primary}
                  style={styles.spaceIcon}
                >
                  <Ionicons name="location" size={20} color="white" />
                </LinearGradient>
                <View style={styles.spaceDetails}>
                  <Text style={styles.spaceTitle}>{space.title}</Text>
                  <Text style={styles.spaceType}>{space.type}</Text>
                </View>
              </View>

              {space.description && (
                <View style={styles.spaceDescription}>
                  <Text style={styles.descriptionText}>{space.description}</Text>
                </View>
              )}

              {space.pricing && (
                <View style={styles.pricingInfo}>
                  <View style={styles.pricingItem}>
                    <Ionicons name="cash" size={16} color={ElaviewColors.primary} />
                    <Text style={styles.pricingText}>
                      {formatCurrency(space.pricing.daily_rate)} per day
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Space Images */}
            {space.images && space.images.length > 0 && (
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.imageGallery}
              >
                {space.images.map((image, index) => (
                  <Image 
                    key={index}
                    source={{ uri: image }}
                    style={styles.spaceImage}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            )}
          </View>

          {/* Property Details Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Property Information</Text>
            
            <View style={styles.propertyInfo}>
              <View style={styles.propertyHeader}>
                <View style={styles.propertyIconContainer}>
                  <Ionicons name="business" size={24} color={ElaviewColors.primary} />
                </View>
                <View style={styles.propertyDetails}>
                  <Text style={styles.propertyTitle}>{property.name}</Text>
                  <Text style={styles.propertyAddress}>
                    {property.location.address ? 
                      `${property.location.address}, ${property.location.city}` : 
                      property.location.city}
                  </Text>
                </View>
              </View>

              {property.description && (
                <View style={styles.propertyDescription}>
                  <Text style={styles.propertyDescriptionLabel}>About this property</Text>
                  <Text style={styles.propertyDescriptionText}>{property.description}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Booking Notes */}
          {booking.notes && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Booking Notes</Text>
              <View style={styles.notesContainer}>
                <Text style={styles.notesText}>{booking.notes}</Text>
              </View>
            </View>
          )}

          {/* Booking Timeline */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Booking Timeline</Text>
            <View style={styles.timelineItem}>
              <View style={styles.timelineIcon}>
                <Ionicons name="add-circle" size={20} color="#10B981" />
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Booking Created</Text>
                <Text style={styles.timelineDate}>{formatDate(booking.created_date)}</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton} onPress={onClose}>
            <LinearGradient
              colors={ElaviewGradients.primary}
              style={styles.actionButtonGradient}
            >
              <Ionicons name="checkmark" size={20} color="white" />
              <Text style={styles.actionButtonText}>Got it</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  
  // Header
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  closeButton: {
    marginRight: 16,
  },
  headerTitle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  headerTitleText: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },

  // Content
  content: {
    flex: 1,
  },

  // Property Image
  imageContainer: {
    height: 200,
    position: 'relative' as const,
  },
  propertyImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
  },
  propertyName: {
    fontSize: 24,
    fontWeight: 'bold' as const,
    color: 'white',
    marginBottom: 4,
  },
  propertyLocation: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },

  // Cards
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  cardHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },

  // Status Badge
  statusBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusIcon: {
    marginRight: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold' as const,
    color: 'white',
  },

  // Booking Overview
  bookingOverview: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: 'rgba(229, 116, 188, 0.05)',
    padding: 16,
    borderRadius: 12,
  },
  overviewItem: {
    alignItems: 'center' as const,
  },
  overviewLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
  },
  overviewValue: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: ElaviewColors.primary,
  },

  // Date Section
  dateSection: {
    paddingVertical: 8,
  },
  dateItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 16,
    paddingVertical: 12,
  },
  dateIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  dateDetails: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: 2,
  },
  dateValue: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },
  dateDivider: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingLeft: 24,
    gap: 8,
  },
  dateLine: {
    flex: 1,
    height: 1,
    backgroundColor: ElaviewColors.border,
  },
  dateArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(107, 114, 128, 0.1)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },

  // Space Info
  spaceInfo: {
    gap: 16,
  },
  spaceHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  spaceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  spaceDetails: {
    flex: 1,
  },
  spaceTitle: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },
  spaceType: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textTransform: 'capitalize' as const,
  },
  spaceDescription: {
    backgroundColor: 'rgba(229, 116, 188, 0.05)',
    padding: 12,
    borderRadius: 8,
  },
  descriptionText: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
  },
  pricingInfo: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  pricingItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  pricingText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: ElaviewColors.text,
  },

  // Image Gallery
  imageGallery: {
    marginTop: 16,
  },
  spaceImage: {
    width: 120,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },

  // Property Info
  propertyInfo: {
    gap: 16,
  },
  propertyHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  propertyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(229, 116, 188, 0.1)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  propertyDetails: {
    flex: 1,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },
  propertyAddress: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginTop: 2,
  },
  propertyDescription: {
    backgroundColor: 'rgba(107, 114, 128, 0.05)',
    padding: 12,
    borderRadius: 8,
  },
  propertyDescriptionLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
    fontWeight: '500' as const,
  },
  propertyDescriptionText: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
  },

  // Notes
  notesContainer: {
    backgroundColor: 'rgba(229, 116, 188, 0.05)',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: ElaviewColors.primary,
  },
  notesText: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
    fontStyle: 'italic' as const,
  },

  // Timeline
  timelineItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  timelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: ElaviewColors.text,
  },
  timelineDate: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginTop: 2,
  },

  // Actions
  actions: {
    padding: 20,
    paddingBottom: 40,
  },
  actionButton: {
    width: '100%',
  },
  actionButtonGradient: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: 'white',
  },
});