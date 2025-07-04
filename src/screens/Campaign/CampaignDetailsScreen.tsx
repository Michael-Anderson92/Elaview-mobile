// File: src/screens/Campaign/CampaignDetailsScreen.tsx
// Mobile campaign details view with bookings, financials, and status management

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../../constants/design';


// Define interfaces for the mock data
interface Campaign {
  id: string;
  name: string;
  brand_name: string;
  status: string;
  start_date: string;
  end_date: string;
}

interface Booking {
  id: string;
  area_id: string;
  property_id: string;
  total_amount: number;
  payment_status: string;
}

interface AdvertisingArea {
  id: string;
  title: string;
  type: string;
  images: string[];
}

interface Property {
  id: string;
  name: string;
}

// Mock services for missing methods
const CampaignService = {
  get: async (id: string): Promise<Campaign> => Promise.resolve({ 
    id, 
    name: 'Sample Campaign', 
    brand_name: 'Sample Brand',
    status: 'active',
    start_date: '2024-01-01',
    end_date: '2024-12-31'
  })
};

const BookingService = {
  filter: async (criteria: any): Promise<Booking[]> => Promise.resolve([])
};

const AdvertisingAreaService = {
  get: async (id: string): Promise<AdvertisingArea> => Promise.resolve({ 
    id, 
    title: 'Sample Space',
    type: 'billboard',
    images: ['https://via.placeholder.com/100x75/e574bc/ffffff?text=Space']
  })
};

const PropertyService = {
  get: async (id: string): Promise<Property> => Promise.resolve({ 
    id, 
    name: 'Sample Property'
  })
};

interface BookingWithDetails extends Booking {
  space?: AdvertisingArea;
  property?: Property;
}

const getStatusDetails = (status: string) => {
  switch (status) {
    case 'draft':
      return { 
        text: 'Draft', 
        color: ElaviewColors.textSecondary, 
        icon: 'create-outline' as const
      };
    case 'active':
      return { 
        text: 'Active', 
        color: ElaviewColors.success, 
        icon: 'checkmark-circle' as const
      };
    case 'completed':
      return { 
        text: 'Completed', 
        color: ElaviewColors.info, 
        icon: 'checkmark-done-circle' as const
      };
    case 'cancelled':
      return { 
        text: 'Cancelled', 
        color: ElaviewColors.error, 
        icon: 'close-circle' as const
      };
    default:
      return { 
        text: 'Planning', 
        color: ElaviewColors.warning, 
        icon: 'hourglass-outline' as const
      };
  }
};

export default function CampaignDetailsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { campaignId } = route.params as { campaignId: string };

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Reload data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadCampaignDetails();
    }, [campaignId])
  );

  const loadCampaignDetails = async () => {
    if (!isLoading) setIsRefreshing(true);
    
    try {
      const camp = await CampaignService.get(campaignId);
      setCampaign(camp);

      const campaignBookings = await BookingService.filter({ campaign_id: campaignId });
      
      // Load space and property details for each booking
      const bookingsWithDetails = await Promise.all(
        (campaignBookings || []).map(async (booking) => {
          try {
            const [space, property] = await Promise.all([
              AdvertisingAreaService.get(booking.area_id).catch(() => null),
              PropertyService.get(booking.property_id).catch(() => null)
            ]);
            
            return { 
              ...booking, 
              space: space || { id: booking.area_id, title: 'Unknown Space' },
              property: property || { id: booking.property_id, name: 'Unknown Property' }
            };
          } catch (error) {
            console.warn(`Failed to load details for booking ${booking.id}:`, error);
            return {
              ...booking,
              space: { id: booking.area_id, title: 'Unknown Space' },
              property: { id: booking.property_id, name: 'Unknown Property' }
            };
          }
        })
      );

      setBookings(bookingsWithDetails);
    } catch (error) {
      console.error("Error loading campaign details:", error);
      Alert.alert('Error', 'Failed to load campaign details. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handlePayNow = () => {
    (navigation as any).navigate('Checkout', { campaignId });
  };

  const handleViewOnMap = (propertyId: string) => {
    (navigation as any).navigate('Map', { propertyId });
  };

  const totalCost = bookings.reduce((sum, b) => sum + (b.total_amount || 0), 0);
  const paidBookings = bookings.filter(b => b.payment_status === 'paid');
  const isFullyPaid = paidBookings.length === bookings.length && bookings.length > 0;

  const statusDetails = campaign ? getStatusDetails(campaign.status) : null;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.loadingIcon}>
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
            <Text style={styles.loadingText}>Loading campaign...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!campaign) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.errorContainer}>
          <View style={styles.errorContent}>
            <Ionicons name="warning" size={64} color={ElaviewColors.error} />
            <Text style={styles.errorTitle}>Campaign Not Found</Text>
            <Text style={styles.errorMessage}>
              The requested campaign could not be found.
            </Text>
            <TouchableOpacity style={styles.errorButton} onPress={() => navigation.goBack()}>
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.buttonGradient}>
                <Text style={styles.buttonText}>Go Back</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.background}>
        
        {/* Header */}
        <BlurView intensity={95} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={ElaviewColors.text} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.headerIcon}>
                <Ionicons name="radio-button-on" size={20} color="white" />
              </LinearGradient>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {campaign.name}
                </Text>
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {campaign.brand_name}
                </Text>
              </View>
            </View>
            {!isFullyPaid && (
              <TouchableOpacity style={styles.payNowButton} onPress={handlePayNow}>
                <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.payNowGradient}>
                  <Ionicons name="card" size={16} color="white" />
                  <Text style={styles.payNowText}>Pay</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        </BlurView>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={loadCampaignDetails}
              tintColor={ElaviewColors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        >

          {/* Campaign Overview Card */}
          <BlurView intensity={95} style={styles.overviewCard}>
            <View style={styles.campaignHeader}>
              <View style={styles.campaignTitleSection}>
                <Text style={styles.campaignTitle}>{campaign.name}</Text>
                <Text style={styles.campaignBrand}>{campaign.brand_name}</Text>
              </View>
              
              {statusDetails && (
                <View style={[styles.statusBadge, { backgroundColor: statusDetails.color }]}>
                  <Ionicons name={statusDetails.icon} size={16} color="white" />
                  <Text style={styles.statusText}>{statusDetails.text}</Text>
                </View>
              )}
            </View>

            <View style={styles.campaignDetails}>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="calendar" size={20} color={ElaviewColors.primary} />
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Campaign Dates</Text>
                    <Text style={styles.detailValue}>
                      {format(new Date(campaign.start_date), 'MMM d, yyyy')} - {format(new Date(campaign.end_date), 'MMM d, yyyy')}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="business" size={20} color={ElaviewColors.primary} />
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Advertising Spaces</Text>
                    <Text style={styles.detailValue}>{bookings.length} spaces booked</Text>
                  </View>
                </View>
              </View>
            </View>
          </BlurView>

          {/* Financial Summary */}
          <View style={styles.financialSection}>
            <BlurView intensity={95} style={styles.financialCard}>
              <View style={styles.financialHeader}>
                <Ionicons name="cash" size={24} color={ElaviewColors.success} />
                <Text style={styles.financialTitle}>Financial Summary</Text>
              </View>
              
              <View style={styles.financialDetails}>
                <View style={styles.financialRow}>
                  <Text style={styles.financialLabel}>Total Campaign Cost</Text>
                  <Text style={styles.financialValue}>${totalCost.toLocaleString()}</Text>
                </View>
                
                <View style={styles.financialRow}>
                  <Text style={styles.financialLabel}>Payment Status</Text>
                  <View style={[
                    styles.paymentStatusBadge,
                    { backgroundColor: isFullyPaid ? ElaviewColors.success : ElaviewColors.warning }
                  ]}>
                    <Ionicons 
                      name={isFullyPaid ? "checkmark-circle" : "time"} 
                      size={16} 
                      color="white" 
                    />
                    <Text style={styles.paymentStatusText}>
                      {isFullyPaid ? 'Fully Paid' : 'Payment Due'}
                    </Text>
                  </View>
                </View>
              </View>
            </BlurView>
          </View>

          {/* Booked Spaces */}
          <View style={styles.spacesSection}>
            <View style={styles.spacesSectionHeader}>
              <Text style={styles.spacesTitle}>
                Booked Advertising Spaces ({bookings.length})
              </Text>
            </View>

            {bookings.length > 0 ? (
              <View style={styles.spacesGrid}>
                {bookings.map((booking) => (
                  <BlurView key={booking.id} intensity={95} style={styles.spaceCard}>
                    <View style={styles.spaceContent}>
                      <Image
                        source={{
                          uri: booking.space?.images?.[0] || 'https://via.placeholder.com/100x75/e574bc/ffffff?text=Space'
                        }}
                        style={styles.spaceImage}
                        resizeMode="cover"
                      />
                      
                      <View style={styles.spaceInfo}>
                        <Text style={styles.spaceTitle} numberOfLines={1}>
                          {booking.space?.title || 'Unknown Space'}
                        </Text>
                        <Text style={styles.spaceProperty} numberOfLines={1}>
                          {booking.property?.name || 'Unknown Property'}
                        </Text>
                        
                        <View style={styles.spaceFooter}>
                          <View style={styles.spaceType}>
                            <Text style={styles.spaceTypeText}>
                              {booking.space?.type?.replace('_', ' ') || 'Unknown'}
                            </Text>
                          </View>
                          <Text style={styles.spacePrice}>
                            ${(booking.total_amount || 0).toLocaleString()}
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity 
                        style={styles.viewButton}
                        onPress={() => handleViewOnMap(booking.property_id)}
                      >
                        <Ionicons name="eye" size={16} color={ElaviewColors.primary} />
                        <Text style={styles.viewButtonText}>View</Text>
                      </TouchableOpacity>
                    </View>
                  </BlurView>
                ))}
              </View>
            ) : (
              <BlurView intensity={95} style={styles.noSpacesCard}>
                <Ionicons name="business-outline" size={48} color={ElaviewColors.textLight} />
                <Text style={styles.noSpacesTitle}>No Spaces Booked</Text>
                <Text style={styles.noSpacesMessage}>
                  This campaign doesn't have any advertising spaces booked yet.
                </Text>
              </BlurView>
            )}
          </View>

          {/* Action Button */}
          {!isFullyPaid && bookings.length > 0 && (
            <TouchableOpacity style={styles.paymentButton} onPress={handlePayNow}>
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.paymentButtonGradient}>
                <Ionicons name="card" size={20} color="white" />
                <Text style={styles.paymentButtonText}>
                  Complete Payment - ${totalCost.toLocaleString()}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
  },
  errorContent: {
    alignItems: 'center',
    maxWidth: 300,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginVertical: ElaviewSpacing.md,
  },
  errorMessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.xl,
  },
  errorButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  header: {
    paddingTop: ElaviewSpacing.sm,
    paddingBottom: ElaviewSpacing.md,
    paddingHorizontal: ElaviewSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ElaviewBorderRadius.sm,
  },
  headerTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: ElaviewSpacing.md,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: ElaviewBorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.sm,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.xs,
  },
  payNowButton: {
    borderRadius: ElaviewBorderRadius.sm,
    overflow: 'hidden',
  },
  payNowGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
  },
  payNowText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: ElaviewSpacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xxl,
  },
  overviewCard: {
    padding: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.medium,
  },
  campaignHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: ElaviewSpacing.lg,
  },
  campaignTitleSection: {
    flex: 1,
    marginRight: ElaviewSpacing.md,
  },
  campaignTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  campaignBrand: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.full,
  },
  statusText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: ElaviewSpacing.xs,
    textTransform: 'capitalize',
  },
  campaignDetails: {
    gap: ElaviewSpacing.md,
  },
  detailRow: {
    flexDirection: 'row',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailText: {
    marginLeft: ElaviewSpacing.md,
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.xs,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  financialSection: {
    marginBottom: ElaviewSpacing.lg,
  },
  financialCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.success}20`,
    ...ElaviewShadows.small,
  },
  financialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  financialTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.sm,
  },
  financialDetails: {
    gap: ElaviewSpacing.md,
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  financialLabel: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
  },
  financialValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  paymentStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  paymentStatusText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: ElaviewSpacing.xs,
  },
  spacesSection: {
    marginBottom: ElaviewSpacing.lg,
  },
  spacesSectionHeader: {
    marginBottom: ElaviewSpacing.md,
  },
  spacesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  spacesGrid: {
    gap: ElaviewSpacing.md,
  },
  spaceCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}15`,
    ...ElaviewShadows.small,
  },
  spaceContent: {
    flexDirection: 'row',
    padding: ElaviewSpacing.md,
    alignItems: 'center',
  },
  spaceImage: {
    width: 80,
    height: 60,
    borderRadius: ElaviewBorderRadius.sm,
    marginRight: ElaviewSpacing.md,
  },
  spaceInfo: {
    flex: 1,
  },
  spaceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  spaceProperty: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.sm,
  },
  spaceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spaceType: {
    backgroundColor: `${ElaviewColors.primary}15`,
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
  },
  spaceTypeText: {
    fontSize: 12,
    color: ElaviewColors.primary,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  spacePrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.success,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.sm,
    marginLeft: ElaviewSpacing.sm,
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.primary,
    marginLeft: ElaviewSpacing.xs,
  },
  noSpacesCard: {
    alignItems: 'center',
    padding: ElaviewSpacing.xxl,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 2,
    borderColor: `${ElaviewColors.primary}20`,
    borderStyle: 'dashed',
  },
  noSpacesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.sm,
  },
  noSpacesMessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  paymentButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    marginTop: ElaviewSpacing.lg,
  },
  paymentButtonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
  },
  paymentButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: ElaviewSpacing.sm,
  },
  buttonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});