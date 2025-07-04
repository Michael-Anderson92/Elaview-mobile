// File: src/screens/Property/PropertyManagementScreen.tsx
// Mobile property management with areas, analytics, and comprehensive property controls

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../../constants/design';


const { width: screenWidth } = Dimensions.get('window');

// Define interfaces for the mock data
interface Property {
  id: string;
  name: string;
  type: string;
  description: string;
  location: {
    address?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  primary_image?: string;
  photos?: string[];
  owner_id: string;
  status: string;
}

interface AdvertisingArea {
  id: string;
  title: string;
  description: string;
  type: string;
  property_id: string;
  status: string;
  images?: string[];
  pricing?: {
    daily_rate: number;
  };
  traffic_score?: number;
  dimensions: {
    width: number;
    height: number;
  };
}

interface User {
  id: string;
  full_name: string;
  email: string;
}

// Mock services
const UserService = {
  me: async () => Promise.resolve({ 
    id: '1', 
    full_name: 'John Doe', 
    email: 'john@example.com' 
  })
};

const PropertyService = {
  get: async (id: string) => Promise.resolve({ 
    id, 
    name: 'Sample Property',
    type: 'commercial',
    description: 'A great property for advertising',
    location: { address: '123 Main St', city: 'Los Angeles' },
    primary_image: 'https://via.placeholder.com/400x300/e574bc/ffffff?text=Property',
    photos: ['https://via.placeholder.com/400x300/e574bc/ffffff?text=Photo1'],
    owner_id: '1',
    status: 'active'
  }),
  update: async (id: string, data: any) => Promise.resolve({ id, ...data }),
  delete: async (id: string) => Promise.resolve()
};

const AdvertisingAreaService = {
  filter: async (criteria: any) => Promise.resolve([]),
  delete: async (id: string) => Promise.resolve()
};

interface PropertyWithStats extends Property {
  areas: AdvertisingArea[];
  totalRevenue: number;
  averageTrafficScore: number;
}

export default function PropertyManagementScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { propertyId } = route.params as { propertyId: string };

  const [property, setProperty] = useState<PropertyWithStats | null>(null);
  const [areas, setAreas] = useState<AdvertisingArea[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Reload data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [propertyId])
  );

  const loadData = async () => {
    if (!isLoading) setIsRefreshing(true);
    
    try {
      const [user, propertyData] = await Promise.all([
        UserService.me().catch(() => null),
        PropertyService.get(propertyId)
      ]);

      setCurrentUser(user);

      if (!propertyData) {
        Alert.alert('Error', 'Property not found', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        return;
      }

      const areasData = await AdvertisingAreaService.filter({ property_id: propertyId });
      const propertyAreas = areasData || [];

      // Calculate stats
      const totalRevenue = propertyAreas.reduce((sum, area) => 
        sum + ((area.pricing?.daily_rate || 0) * 30), 0
      );
      const averageTrafficScore = propertyAreas.length > 0
        ? propertyAreas.reduce((sum, area) => sum + (area.traffic_score || 0), 0) / propertyAreas.length
        : 0;

      const enhancedProperty: PropertyWithStats = {
        ...propertyData,
        areas: propertyAreas,
        totalRevenue,
        averageTrafficScore
      };

      setProperty(enhancedProperty);
      setAreas(propertyAreas);
    } catch (error) {
      console.error("Error loading property data:", error);
      Alert.alert('Error', 'Failed to load property data. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleAddNewArea = () => {
    (navigation as any).navigate('CreateArea', { propertyId });
  };

  const handleEditArea = (area: AdvertisingArea) => {
    (navigation as any).navigate('EditArea', { 
      areaId: area.id,
      propertyId 
    });
  };

  const handleDeleteArea = (areaId: string) => {
    Alert.alert(
      'Delete Area',
      'Are you sure you want to delete this advertising area? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await AdvertisingAreaService.delete(areaId);
              await loadData(); // Refresh data
            } catch (error) {
              console.error("Error deleting area:", error);
              Alert.alert('Error', 'Failed to delete area. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleToggleListing = async () => {
    if (!property) return;
    
    const newStatus = property.status === 'listed' ? 'unlisted' : 'listed';
    const actionText = newStatus === 'listed' ? 'list' : 'unlist';
    
    Alert.alert(
      `${actionText.charAt(0).toUpperCase() + actionText.slice(1)} Property`,
      `Are you sure you want to ${actionText} this property?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: actionText.charAt(0).toUpperCase() + actionText.slice(1), 
          onPress: async () => {
            try {
              await PropertyService.update(property.id, { status: newStatus });
              await loadData();
            } catch (error) {
              console.error("Failed to update property status:", error);
              Alert.alert('Error', 'Failed to update property status. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleDeleteProperty = () => {
    if (!property) return;
    
    Alert.alert(
      'Delete Property',
      'Are you sure you want to permanently delete this property and all its associated advertising areas? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              // First, delete all associated advertising areas
              await Promise.all(areas.map(area => AdvertisingAreaService.delete(area.id)));
              // Then, delete the property itself
              await PropertyService.delete(property.id);
              // Navigate back to dashboard
              (navigation as any).navigate('Dashboard');
            } catch (error) {
              console.error("Failed to delete property:", error);
              Alert.alert('Error', 'Failed to delete property. It might have active bookings. Please resolve them and try again.');
            }
          }
        }
      ]
    );
  };

  const handleEditProperty = () => {
    (navigation as any).navigate('EditProperty', { propertyId });
  };

  const getAreaTypeColor = (type: string) => {
    const colors = {
      billboard: ElaviewColors.info,
      digital_display: ElaviewColors.primary,
      window_display: ElaviewColors.success,
      vehicle_wrap: '#ff6b35',
      poster: '#e91e63',
      building_wrap: '#f44336',
      street_furniture: '#009688',
      transit_shelter: '#00bcd4',
      other: ElaviewColors.textSecondary
    };
    return colors[type as keyof typeof colors] || colors.other;
  };

  const getStatusColor = (status: string) => {
    const colors = {
      active: ElaviewColors.success,
      booked: ElaviewColors.info,
      maintenance: ElaviewColors.warning,
      inactive: ElaviewColors.textSecondary
    };
    return colors[status as keyof typeof colors] || colors.inactive;
  };

  const renderPropertyGallery = () => {
    const images = property?.photos || [property?.primary_image].filter(Boolean);
    
    if (images.length === 0) {
      return (
        <View style={styles.noPhotosContainer}>
          <Ionicons name="camera-outline" size={48} color={ElaviewColors.textLight} />
          <Text style={styles.noPhotosText}>No photos available</Text>
          <Text style={styles.noPhotosSubtext}>Add photos to showcase your property</Text>
        </View>
      );
    }

    return (
      <View style={styles.galleryContainer}>
        <Image 
          source={{ uri: images[selectedImageIndex] }}
          style={styles.mainImage}
          resizeMode="cover"
        />
        
        {images.length > 1 && (
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>
              {selectedImageIndex + 1} / {images.length}
            </Text>
          </View>
        )}
        
        {images.length > 1 && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.thumbnailsContainer}
            contentContainerStyle={styles.thumbnailsContent}
          >
            {images.map((image, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => setSelectedImageIndex(index)}
                style={[
                  styles.thumbnail,
                  selectedImageIndex === index && styles.thumbnailSelected
                ]}
              >
                <Image 
                  source={{ uri: image }}
                  style={styles.thumbnailImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    );
  };

  const renderAreaCard = (area: AdvertisingArea) => (
    <BlurView key={area.id} intensity={95} style={styles.areaCard}>
      <View style={styles.areaImageContainer}>
        <Image
          source={{
            uri: area.images?.[0] || 'https://via.placeholder.com/300x200/e574bc/ffffff?text=Area'
          }}
          style={styles.areaImage}
          resizeMode="cover"
        />
        
        {/* Status Badge */}
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(area.status) }]}>
          <Text style={styles.statusBadgeText}>{area.status}</Text>
        </View>
        
        {/* Type Badge */}
        <View style={[styles.typeBadge, { backgroundColor: getAreaTypeColor(area.type) }]}>
          <Text style={styles.typeBadgeText}>
            {area.type?.replace('_', ' ')}
          </Text>
        </View>
        
        {/* Traffic Score */}
        {area.traffic_score && (
          <View style={styles.trafficBadge}>
            <Ionicons name="people" size={12} color="white" />
            <Text style={styles.trafficBadgeText}>{area.traffic_score}/100</Text>
          </View>
        )}
      </View>

      <View style={styles.areaContent}>
        <Text style={styles.areaTitle}>{area.title}</Text>
        <Text style={styles.areaDescription} numberOfLines={2}>
          {area.description}
        </Text>
        
        <View style={styles.areaFooter}>
          <View style={styles.priceContainer}>
            <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.priceIcon}>
              <Ionicons name="cash" size={16} color="white" />
            </LinearGradient>
            <Text style={styles.priceText}>${area.pricing?.daily_rate}</Text>
            <Text style={styles.priceUnit}>/day</Text>
          </View>
          
          {area.dimensions && (
            <View style={styles.dimensionsContainer}>
              <Text style={styles.dimensionsText}>
                {area.dimensions.width}×{area.dimensions.height} ft
              </Text>
            </View>
          )}
        </View>

        <View style={styles.areaActions}>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => handleEditArea(area)}
          >
            <Ionicons name="create" size={16} color={ElaviewColors.primary} />
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.analyticsButton}
            onPress={() => {
              // Navigate to analytics or show analytics modal
              Alert.alert('Analytics', `Analytics for ${area.title} coming soon!`);
            }}
          >
            <Ionicons name="bar-chart" size={16} color={ElaviewColors.info} />
            <Text style={styles.analyticsButtonText}>Analytics</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => handleDeleteArea(area.id)}
          >
            <Ionicons name="trash" size={16} color={ElaviewColors.error} />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </BlurView>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.loadingIcon}>
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
            <Text style={styles.loadingText}>Loading your property...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!property) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.errorContainer}>
          <View style={styles.errorContent}>
            <Ionicons name="warning" size={64} color={ElaviewColors.error} />
            <Text style={styles.errorTitle}>Property Not Found</Text>
            <Text style={styles.errorMessage}>
              The property you're looking for doesn't exist or you don't have access to it.
            </Text>
            <TouchableOpacity style={styles.errorButton} onPress={() => navigation.goBack()}>
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.buttonGradient}>
                <Text style={styles.buttonText}>Return to Dashboard</Text>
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
                <Ionicons name="business" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.headerTitle}>Property Management</Text>
            </View>
            <TouchableOpacity onPress={handleEditProperty} style={styles.editPropertyButton}>
              <Ionicons name="create" size={20} color={ElaviewColors.primary} />
            </TouchableOpacity>
          </View>
        </BlurView>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={loadData}
              tintColor={ElaviewColors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        >

          {/* Property Info Card */}
          <BlurView intensity={95} style={styles.propertyCard}>
            <View style={styles.propertyHeader}>
              <View style={styles.propertyTitleContainer}>
                <Text style={styles.propertyTitle}>{property.name}</Text>
                <View style={styles.propertyLocationRow}>
                  <Ionicons name="location" size={16} color={ElaviewColors.primary} />
                  <Text style={styles.propertyLocation}>{property.location?.address}</Text>
                </View>
                <View style={styles.propertyBadges}>
                  <View style={styles.propertyTypeBadge}>
                    <Text style={styles.propertyTypeBadgeText}>
                      {property.type?.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadgeLarge,
                    { backgroundColor: property.status === 'listed' ? ElaviewColors.success : ElaviewColors.textSecondary }
                  ]}>
                    <Ionicons 
                      name={property.status === 'listed' ? "eye" : "eye-off"} 
                      size={16} 
                      color="white" 
                    />
                    <Text style={styles.statusBadgeLargeText}>
                      {property.status === 'listed' ? 'Listed' : 'Unlisted'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {renderPropertyGallery()}

            <Text style={styles.propertyDescription}>{property.description}</Text>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <BlurView intensity={95} style={styles.statCard}>
                <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.statIcon}>
                  <Ionicons name="cash" size={20} color="white" />
                </LinearGradient>
                <Text style={styles.statValue}>${property.totalRevenue.toLocaleString()}</Text>
                <Text style={styles.statLabel}>Monthly Potential</Text>
              </BlurView>
              
              <BlurView intensity={95} style={styles.statCard}>
                <LinearGradient colors={ElaviewGradients.info as [string, string]} style={styles.statIcon}>
                  <Ionicons name="trending-up" size={20} color="white" />
                </LinearGradient>
                <Text style={styles.statValue}>{Math.round(property.averageTrafficScore)}</Text>
                <Text style={styles.statLabel}>Avg Traffic Score</Text>
              </BlurView>
            </View>

            {/* Property Actions */}
            <View style={styles.propertyActions}>
              <TouchableOpacity style={styles.toggleButton} onPress={handleToggleListing}>
                <LinearGradient colors={ElaviewGradients.info as [string, string]} style={styles.buttonGradient}>
                  <Ionicons 
                    name={property.status === 'listed' ? "eye-off" : "eye"} 
                    size={18} 
                    color="white" 
                  />
                  <Text style={styles.buttonText}>
                    {property.status === 'listed' ? 'Unlist Property' : 'Relist Property'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.deletePropertyButton} onPress={handleDeleteProperty}>
                <LinearGradient colors={['#f44336', '#d32f2f'] as [string, string]} style={styles.buttonGradient}>
                  <Ionicons name="trash" size={18} color="white" />
                  <Text style={styles.buttonText}>Delete</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </BlurView>

          {/* Areas Section */}
          <View style={styles.areasSection}>
            <View style={styles.areasSectionHeader}>
              <View style={styles.areasTitleContainer}>
                <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.areasIcon}>
                  <Ionicons name="radio-button-on" size={20} color="white" />
                </LinearGradient>
                <View>
                  <Text style={styles.areasTitle}>Advertising Areas</Text>
                  <Text style={styles.areasSubtitle}>
                    Manage your property's advertising spaces
                  </Text>
                </View>
              </View>
              
              <TouchableOpacity style={styles.addAreaButton} onPress={handleAddNewArea}>
                <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.addAreaGradient}>
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.addAreaText}>Add Area</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Areas Grid */}
            {areas.length > 0 ? (
              <View style={styles.areasGrid}>
                {areas.map(renderAreaCard)}
              </View>
            ) : (
              <BlurView intensity={95} style={styles.noAreasCard}>
                <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.noAreasIcon}>
                  <Ionicons name="radio-button-on" size={32} color="white" />
                </LinearGradient>
                <Text style={styles.noAreasTitle}>No advertising areas yet</Text>
                <Text style={styles.noAreasMessage}>
                  Create your first advertising space to start earning revenue from your property
                </Text>
                <TouchableOpacity style={styles.firstAreaButton} onPress={handleAddNewArea}>
                  <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.buttonGradient}>
                    <Ionicons name="add" size={18} color="white" />
                    <Text style={styles.buttonText}>Add the first area</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </BlurView>
            )}
          </View>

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
    justifyContent: 'space-between',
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
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  editPropertyButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ElaviewBorderRadius.sm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xxl,
  },
  propertyCard: {
    padding: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.medium,
  },
  propertyHeader: {
    marginBottom: ElaviewSpacing.lg,
  },
  propertyTitleContainer: {
    flex: 1,
  },
  propertyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
  },
  propertyLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  propertyLocation: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.xs,
    flex: 1,
  },
  propertyBadges: {
    flexDirection: 'row',
    gap: ElaviewSpacing.sm,
  },
  propertyTypeBadge: {
    backgroundColor: `${ElaviewColors.primary}20`,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  propertyTypeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  statusBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  statusBadgeLargeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    marginLeft: ElaviewSpacing.xs,
  },
  galleryContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  mainImage: {
    width: '100%',
    height: 200,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.md,
  },
  imageCounter: {
    position: 'absolute',
    top: ElaviewSpacing.md,
    right: ElaviewSpacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  imageCounterText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  thumbnailsContainer: {
    height: 60,
  },
  thumbnailsContent: {
    gap: ElaviewSpacing.sm,
  },
  thumbnail: {
    width: 80,
    height: 60,
    borderRadius: ElaviewBorderRadius.sm,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailSelected: {
    borderColor: ElaviewColors.primary,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  noPhotosContainer: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.primary}10`,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.lg,
    borderWidth: 2,
    borderColor: `${ElaviewColors.primary}20`,
    borderStyle: 'dashed',
  },
  noPhotosText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.md,
  },
  noPhotosSubtext: {
    fontSize: 14,
    color: ElaviewColors.textLight,
    marginTop: ElaviewSpacing.xs,
  },
  propertyDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    lineHeight: 24,
    marginBottom: ElaviewSpacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.md,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}15`,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  statLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },
  propertyActions: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  toggleButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  deletePropertyButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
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
    marginLeft: ElaviewSpacing.xs,
  },
  areasSection: {
    marginBottom: ElaviewSpacing.lg,
  },
  areasSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ElaviewSpacing.lg,
  },
  areasTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  areasIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  areasTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  areasSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.xs,
  },
  addAreaButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  addAreaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
  },
  addAreaText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: ElaviewSpacing.xs,
  },
  areasGrid: {
    gap: ElaviewSpacing.md,
  },
  areaCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}15`,
    ...ElaviewShadows.small,
  },
  areaImageContainer: {
    position: 'relative',
  },
  areaImage: {
    width: '100%',
    height: 180,
  },
  statusBadge: {
    position: 'absolute',
    top: ElaviewSpacing.md,
    left: ElaviewSpacing.md,
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  statusBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  typeBadge: {
    position: 'absolute',
    top: ElaviewSpacing.md,
    right: ElaviewSpacing.md,
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  typeBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  trafficBadge: {
    position: 'absolute',
    bottom: ElaviewSpacing.md,
    left: ElaviewSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  trafficBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: ElaviewSpacing.xs,
  },
  areaContent: {
    padding: ElaviewSpacing.lg,
  },
  areaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
  },
  areaDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    lineHeight: 20,
    marginBottom: ElaviewSpacing.md,
  },
  areaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceIcon: {
    width: 24,
    height: 24,
    borderRadius: ElaviewBorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.sm,
  },
  priceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  priceUnit: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.xs,
  },
  dimensionsContainer: {
    backgroundColor: `${ElaviewColors.primary}15`,
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  dimensionsText: {
    fontSize: 12,
    color: ElaviewColors.primary,
    fontWeight: '600',
  },
  areaActions: {
    flexDirection: 'row',
    gap: ElaviewSpacing.sm,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.sm,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.primary,
    marginLeft: ElaviewSpacing.xs,
  },
  analyticsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.info,
    borderRadius: ElaviewBorderRadius.sm,
  },
  analyticsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.info,
    marginLeft: ElaviewSpacing.xs,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.error,
    borderRadius: ElaviewBorderRadius.sm,
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.error,
    marginLeft: ElaviewSpacing.xs,
  },
  noAreasCard: {
    alignItems: 'center',
    padding: ElaviewSpacing.xxl,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 2,
    borderColor: `${ElaviewColors.primary}20`,
    borderStyle: 'dashed',
  },
  noAreasIcon: {
    width: 64,
    height: 64,
    borderRadius: ElaviewBorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  noAreasTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  noAreasMessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.xl,
    maxWidth: 280,
  },
  firstAreaButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
});