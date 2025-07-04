// File: src/screens/BookingManagement/BookingManagementScreen.tsx
// Mobile Booking Management Screen for Elaview

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';
// import BookingManagementCard from './BookingManagementCard';

const { width: screenWidth } = Dimensions.get('window');

// Mock data interfaces (replace with your actual entities)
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

export default function BookingManagementScreen() {
  const [campaignGroups, setCampaignGroups] = useState<Record<string, CampaignGroup>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadBookingData();
  }, []);

  const loadBookingData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Mock current user - replace with actual API call
      const currentUser = { id: '1', full_name: 'John Doe', email: 'john@example.com' };

      // Mock bookings data - replace with actual API calls
      const mockBookings: Booking[] = [
        {
          id: '1',
          campaign_id: 'camp-001',
          campaign_name: 'Summer Fashion Campaign',
          brand_name: 'StyleCorp',
          advertiser_id: '2',
          area_id: 'area-001',
          owner_id: '1',
          status: 'pending_approval',
          start_date: '2024-07-01',
          end_date: '2024-07-31',
          total_amount: 5000
        },
        {
          id: '2',
          campaign_id: 'camp-002',
          campaign_name: 'Tech Product Launch',
          brand_name: 'TechCorp',
          advertiser_id: '3',
          area_id: 'area-002',
          owner_id: '1',
          status: 'pending',
          start_date: '2024-08-01',
          end_date: '2024-08-15',
          total_amount: 3500
        }
      ];

      // Mock users and areas data
      const mockUsers: Record<string, User> = {
        '2': { id: '2', full_name: 'Jane Smith', email: 'jane@stylecorp.com' },
        '3': { id: '3', full_name: 'Bob Johnson', email: 'bob@techcorp.com' }
      };

      const mockAreas: Record<string, AdvertisingArea> = {
        'area-001': { id: 'area-001', name: 'Billboard A1', property_id: 'prop-001', dimensions: '14x48', type: 'Billboard' },
        'area-002': { id: 'area-002', name: 'Digital Screen B2', property_id: 'prop-002', dimensions: '10x20', type: 'Digital' }
      };

      if (!mockBookings || mockBookings.length === 0) {
        setCampaignGroups({});
        setIsLoading(false);
        return;
      }

      // Group bookings by campaign
      const groupedByCampaign = mockBookings.reduce((acc, booking) => {
        const campaignId = booking.campaign_id;
        if (!acc[campaignId]) {
          acc[campaignId] = {
            campaignId,
            campaignName: booking.campaign_name,
            brandName: booking.brand_name,
            advertiser: mockUsers[booking.advertiser_id],
            bookings: [],
            totalAmount: 0,
            startDate: booking.start_date,
            endDate: booking.end_date,
            status: 'pending_approval'
          };
        }

        acc[campaignId].bookings.push({
          ...booking,
          area: mockAreas[booking.area_id]
        });
        acc[campaignId].totalAmount += booking.total_amount;

        // Determine overall status
        if (acc[campaignId].bookings.some(b => b.status === 'pending_approval')) {
          acc[campaignId].status = 'pending_approval';
        } else if (acc[campaignId].bookings.some(b => b.status === 'pending')) {
          acc[campaignId].status = 'pending';
        } else {
          acc[campaignId].status = 'confirmed';
        }

        return acc;
      }, {} as Record<string, CampaignGroup>);

      setCampaignGroups(groupedByCampaign);
    } catch (e) {
      console.error("Error loading booking data:", e);
      setError("Failed to load booking requests.");
      Alert.alert('Error', 'Failed to load booking requests.');
    }
    setIsLoading(false);
  };

  const handleUpdateRequest = async () => {
    await loadBookingData();
  };

  const filteredCampaigns = useMemo(() => {
    if (!searchTerm) return Object.values(campaignGroups);
    const lowercasedFilter = searchTerm.toLowerCase();
    return Object.values(campaignGroups).filter(group => {
      return (
        group.campaignName?.toLowerCase().includes(lowercasedFilter) ||
        group.brandName?.toLowerCase().includes(lowercasedFilter) ||
        group.advertiser?.full_name.toLowerCase().includes(lowercasedFilter)
      );
    });
  }, [searchTerm, campaignGroups]);

  const renderCampaignGroup = ({ item }: { item: CampaignGroup }) => (
    <View style={{ padding: 16, backgroundColor: 'white', marginBottom: 8, borderRadius: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{item.campaignName}</Text>
      <Text style={{ fontSize: 14, color: '#666' }}>{item.brandName}</Text>
    </View>
  );

  const renderEmptyState = () => (
    <BlurView intensity={20} style={styles.emptyState}>
      <Ionicons name="archive" size={64} color={ElaviewColors.textSecondary} />
      <Text style={styles.emptyStateTitle}>All Caught Up!</Text>
      <Text style={styles.emptyStateText}>
        You have no new booking requests at the moment.
      </Text>
    </BlurView>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
            style={styles.loadingIcon}
          >
            <ActivityIndicator size="large" color="white" />
          </LinearGradient>
          <Text style={styles.loadingText}>Loading booking requests...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ElaviewColors.background} />
      
      {/* Header */}
      <BlurView intensity={30} style={styles.header}>
        <LinearGradient
          colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
          style={styles.headerIcon}
        >
          <Ionicons name="locate" size={24} color="white" />
        </LinearGradient>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Booking Requests</Text>
          <Text style={styles.headerSubtitle}>
            Manage incoming campaign requests for your properties
          </Text>
        </View>
      </BlurView>

      {/* Search Bar */}
      <BlurView intensity={20} style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={ElaviewColors.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search campaigns..."
            placeholderTextColor={ElaviewColors.textSecondary}
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
        </View>
      </BlurView>

      {/* Content */}
      <View style={styles.content}>
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        
        {filteredCampaigns.length > 0 ? (
          <FlatList
            data={filteredCampaigns}
            renderItem={renderCampaignGroup}
            keyExtractor={(item) => item.campaignId}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          renderEmptyState()
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.lg,
    marginHorizontal: ElaviewSpacing.md,
    marginTop: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    lineHeight: 18,
  },
  searchContainer: {
    marginHorizontal: ElaviewSpacing.md,
    marginTop: ElaviewSpacing.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.surface}80`,
    borderRadius: ElaviewBorderRadius.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    gap: ElaviewSpacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: ElaviewColors.text,
  },
  content: {
    flex: 1,
    paddingHorizontal: ElaviewSpacing.md,
    paddingTop: ElaviewSpacing.md,
  },
  errorContainer: {
    padding: ElaviewSpacing.md,
    backgroundColor: `${ElaviewColors.error}20`,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.md,
  },
  errorText: {
    fontSize: 14,
    color: ElaviewColors.error,
    textAlign: 'center',
  },
  listContainer: {
    paddingBottom: ElaviewSpacing.xl,
    gap: ElaviewSpacing.md,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.sm,
  },
  emptyStateText: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});