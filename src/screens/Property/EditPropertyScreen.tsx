// File: src/screens/Browse/MapScreen.tsx
// Interactive map with property search, filters, and booking functionality

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  ScrollView,
  Modal,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../../constants/design';


const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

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
}

interface Booking {
  id: string;
  campaign_id: string;
  area_id: string;
  property_id: string;
  total_amount: number;
  payment_status: string;
  status: string;
}

interface User {
  id: string;
  full_name: string;
  email: string;
}

interface Campaign {
  id: string;
  name: string;
  brand_name: string;
  status: string;
  start_date: string;
  end_date: string;
}

// Mock services
const PropertyService = {
  filter: async (criteria: any): Promise<Property[]> => Promise.resolve([])
};

const AdvertisingAreaService = {
  filter: async (criteria: any): Promise<AdvertisingArea[]> => Promise.resolve([])
};

const UserService = {
  me: async (): Promise<User> => Promise.resolve({ id: '1', full_name: 'Test User', email: 'test@example.com' })
};

const CampaignService = {
  get: async (id: string): Promise<Campaign> => Promise.resolve({ id, name: 'Test Campaign', brand_name: 'Test Brand', status: 'active', start_date: '2024-01-01', end_date: '2024-12-31' })
};

interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface PropertyWithAreas extends Property {
  areas: AdvertisingArea[];
  minPrice?: number;
  isAvailable?: boolean;
}

const initialRegion: MapRegion = {
  latitude: 40.7128,
  longitude: -74.0060,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

export default function MapScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const mapRef = useRef<MapView>(null);

  // Core state
  const [properties, setProperties] = useState<PropertyWithAreas[]>([]);
  const [allAreas, setAllAreas] = useState<AdvertisingArea[]>([]);
  const [filteredProperties, setFilteredProperties] = useState<PropertyWithAreas[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<PropertyWithAreas | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [mapRegion, setMapRegion] = useState<MapRegion>(initialRegion);

  // Search and filters
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    areaType: 'all',
    priceRange: 'all',
    location: 'all'
  });

  // Campaign selection mode
  const [selectMode, setSelectMode] = useState(false);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<any>(null);
  const [activeTool, setActiveTool] = useState<'point' | 'radius'>('point');
  const [radiusCenter, setRadiusCenter] = useState<{latitude: number, longitude: number} | null>(null);
  const [radiusSize, setRadiusSize] = useState(5);

  // Modal states
  const [showPropertyDetails, setShowPropertyDetails] = useState(false);
  const [showCampaignTools, setShowCampaignTools] = useState(false);

  useEffect(() => {
    loadInitialData();
    
    // Check if we're in campaign selection mode
    const params = route.params as any;
    if (params?.campaign_id && params?.select_mode === 'true') {
      loadCampaign(params.campaign_id);
      setSelectMode(true);
      setShowCampaignTools(true);
    }
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredProperties(properties);
      return;
    }
    
    const searchLower = searchTerm.toLowerCase();
    const filtered = properties.filter(prop =>
      prop.name?.toLowerCase().includes(searchLower) ||
      prop.location?.address?.toLowerCase().includes(searchLower) ||
      prop.location?.city?.toLowerCase().includes(searchLower)
    );
    setFilteredProperties(filtered);
  }, [searchTerm, properties]);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const user = await UserService.me().catch(() => null);
      setCurrentUser(user);
      
      const [allPropertiesData, areasData] = await Promise.all([
        PropertyService.filter({ status: 'listed' }),
        AdvertisingAreaService.filter({ status: { $in: ['active', 'booked'] } })
      ]);

      let validProperties = (allPropertiesData || []).filter(p => 
        p.location?.latitude != null && p.location?.longitude != null
      );

      // If in campaign selection mode, exclude user's own properties
      if (selectMode && user) {
        validProperties = validProperties.filter(p => p.owner_id !== user.id);
      }

      // Enhance properties with area information
      const enhancedProperties = validProperties.map(property => {
        const propertyAreas = (areasData || []).filter(area => area.property_id === property.id);
        const activeAreas = propertyAreas.filter(area => area.status === 'active');
        const minPrice = activeAreas.length > 0 
          ? Math.min(...activeAreas.map(a => a.pricing?.daily_rate || Infinity))
          : null;
        
        return {
          ...property,
          areas: propertyAreas,
          minPrice: minPrice !== Infinity ? minPrice : null,
          isAvailable: activeAreas.length > 0
        };
      });
      
      setProperties(enhancedProperties);
      setFilteredProperties(enhancedProperties);
      setAllAreas(areasData || []);
      
      // Set initial map region based on properties
      if (enhancedProperties.length > 0) {
        const avgLat = enhancedProperties.reduce((sum, p) => sum + p.location.latitude, 0) / enhancedProperties.length;
        const avgLng = enhancedProperties.reduce((sum, p) => sum + p.location.longitude, 0) / enhancedProperties.length;
        
        setMapRegion({
          latitude: avgLat,
          longitude: avgLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    } catch (error) {
      console.error("Error loading data:", error);
      Alert.alert('Error', 'Failed to load map data. Please try again.');
    }
    setIsLoading(false);
  };

  const loadCampaign = async (campaignId: string) => {
    try {
      const campaign = await CampaignService.get(campaignId);
      setActiveCampaign(campaign);
    } catch (error) {
      console.error('Error loading campaign:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    
    setIsSearching(true);
    try {
      // In a real app, you'd use a geocoding service here
      // For now, we'll simulate it
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock search result - in reality you'd call a geocoding service
      // const result = await geocodeLocation(searchTerm);
      
      Alert.alert('Search', `Searching for: ${searchTerm}`);
    } catch (error) {
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleMarkerPress = (property: PropertyWithAreas) => {
    setSelectedProperty(property);
    setShowPropertyDetails(true);
    
    // Center map on selected property
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: property.location.latitude,
        longitude: property.location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    }
  };

  const handleAreaSelection = (areaId: string) => {
    setSelectedAreaIds(prev => 
      prev.includes(areaId) 
        ? prev.filter(id => id !== areaId)
        : [...prev, areaId]
    );
  };

  const handleRadiusSelect = () => {
    if (!radiusCenter) return;

    const areaIdsInRadius = allAreas
      .filter(area => {
        const property = properties.find(p => p.id === area.property_id);
        if (!property?.location?.latitude || !property?.location?.longitude) return false;
        
        const distance = getDistanceInKm(
          radiusCenter.latitude,
          radiusCenter.longitude,
          property.location.latitude,
          property.location.longitude
        );
        return distance <= radiusSize;
      })
      .map(area => area.id);

    const newSelectedIds = [...new Set([...selectedAreaIds, ...areaIdsInRadius])];
    setSelectedAreaIds(newSelectedIds);
    setRadiusCenter(null);
    setActiveTool('point');
  };

  const handleCancelCampaignMode = () => {
    setSelectMode(false);
    setSelectedAreaIds([]);
    setActiveCampaign(null);
    setActiveTool('point');
    setRadiusCenter(null);
    setShowCampaignTools(false);
    loadInitialData(); // Reload to show all properties again
  };

  const handleBookArea = (area: AdvertisingArea) => {
    // Navigate to booking screen
    (navigation as any).navigate('Booking', { 
      areaId: area.id,
      propertyId: area.property_id 
    });
  };

  const handleMultiBooking = () => {
    if (selectedAreaIds.length === 0) {
      Alert.alert('No Selection', 'Please select at least one advertising space.');
      return;
    }
    
    // Navigate to multi-booking screen
    (navigation as any).navigate('MultiBooking', {
      campaignId: activeCampaign?.id,
      areaIds: selectedAreaIds
    });
  };

  const getDistanceInKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const deg2rad = (deg: number) => deg * (Math.PI / 180);
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const renderMarker = (property: PropertyWithAreas) => {
    const markerColor = property.isAvailable ? ElaviewColors.primary : ElaviewColors.textLight;
    
    return (
      <Marker
        key={property.id}
        coordinate={{
          latitude: property.location.latitude,
          longitude: property.location.longitude,
        }}
        onPress={() => handleMarkerPress(property)}
        pinColor={markerColor}
      >
        <View style={[styles.customMarker, { backgroundColor: markerColor }]}>
          <Text style={styles.markerText}>
            {property.minPrice ? `$${property.minPrice}` : 'N/A'}
          </Text>
        </View>
      </Marker>
    );
  };

  const renderPropertyDetails = () => (
    <Modal
      visible={showPropertyDetails}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowPropertyDetails(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.modalBackground}>
          
          {/* Modal Header */}
          <BlurView intensity={95} style={styles.modalHeader}>
            <View style={styles.modalHeaderContent}>
              <TouchableOpacity 
                onPress={() => setShowPropertyDetails(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={ElaviewColors.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Property Details</Text>
              <View style={styles.placeholder} />
            </View>
          </BlurView>

          {selectedProperty && (
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              
              {/* Property Image */}
              <Image
                source={{ 
                  uri: selectedProperty.primary_image || 
                       selectedProperty.photos?.[0] || 
                       'https://via.placeholder.com/400x200/e574bc/ffffff?text=Property'
                }}
                style={styles.propertyImage}
              />

              {/* Property Info */}
              <View style={styles.propertyInfo}>
                <Text style={styles.propertyName}>{selectedProperty.name}</Text>
                <View style={styles.propertyLocationRow}>
                  <Ionicons name="location" size={16} color={ElaviewColors.primary} />
                  <Text style={styles.propertyLocation}>
                    {selectedProperty.location?.address}
                  </Text>
                </View>
                
                <View style={styles.propertyMeta}>
                  <View style={styles.propertyBadge}>
                    <Text style={styles.badgeText}>
                      {selectedProperty.type?.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                  {selectedProperty.minPrice && (
                    <View style={styles.priceContainer}>
                      <Ionicons name="cash" size={16} color={ElaviewColors.success} />
                      <Text style={styles.priceText}>From ${selectedProperty.minPrice}/day</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.propertyDescription}>
                  {selectedProperty.description}
                </Text>
              </View>

              {/* Available Areas */}
              <View style={styles.areasSection}>
                <Text style={styles.areasTitle}>
                  Available Advertising Areas ({selectedProperty.areas.filter(a => a.status === 'active').length})
                </Text>
                
                {selectedProperty.areas.filter(a => a.status === 'active').map(area => (
                  <BlurView key={area.id} intensity={95} style={styles.areaCard}>
                    <View style={styles.areaContent}>
                      <Image
                        source={{
                          uri: area.images?.[0] || 'https://via.placeholder.com/80x60/e574bc/ffffff?text=Area'
                        }}
                        style={styles.areaImage}
                      />
                      
                      <View style={styles.areaInfo}>
                        <Text style={styles.areaTitle}>{area.title}</Text>
                        <Text style={styles.areaDescription} numberOfLines={2}>
                          {area.description}
                        </Text>
                        
                        <View style={styles.areaFooter}>
                          <View style={styles.areaType}>
                            <Text style={styles.areaTypeText}>
                              {area.type?.replace('_', ' ')}
                            </Text>
                          </View>
                          <View style={styles.areaPrice}>
                            <Ionicons name="cash" size={14} color={ElaviewColors.success} />
                            <Text style={styles.areaPriceText}>
                              ${area.pricing?.daily_rate}/day
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.areaActions}>
                        {selectMode ? (
                          <TouchableOpacity
                            style={[
                              styles.selectButton,
                              selectedAreaIds.includes(area.id) && styles.selectButtonSelected
                            ]}
                            onPress={() => handleAreaSelection(area.id)}
                          >
                            <Ionicons 
                              name={selectedAreaIds.includes(area.id) ? "checkmark-circle" : "add-circle-outline"} 
                              size={24} 
                              color={selectedAreaIds.includes(area.id) ? "white" : ElaviewColors.primary} 
                            />
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity 
                            style={styles.bookButton}
                            onPress={() => handleBookArea(area)}
                          >
                            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.bookButtonGradient}>
                              <Text style={styles.bookButtonText}>Book</Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </BlurView>
                ))}

                {selectedProperty.areas.filter(a => a.status === 'active').length === 0 && (
                  <View style={styles.noAreasContainer}>
                    <Ionicons name="warning-outline" size={48} color={ElaviewColors.textLight} />
                    <Text style={styles.noAreasText}>No areas currently available</Text>
                  </View>
                )}
              </View>

            </ScrollView>
          )}
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );

  const renderCampaignTools = () => (
    <Modal
      visible={showCampaignTools}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={handleCancelCampaignMode}
    >
      <SafeAreaView style={styles.campaignModalContainer}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.campaignModalBackground}>
          
          {/* Campaign Header */}
          <BlurView intensity={95} style={styles.campaignHeader}>
            <View style={styles.campaignHeaderContent}>
              <TouchableOpacity 
                onPress={handleCancelCampaignMode}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={ElaviewColors.text} />
              </TouchableOpacity>
              <Text style={styles.campaignTitle}>Campaign: {activeCampaign?.name}</Text>
              <View style={styles.placeholder} />
            </View>
          </BlurView>

          {/* Selection Tools */}
          <BlurView intensity={95} style={styles.toolsContainer}>
            <Text style={styles.toolsTitle}>Selection Tools</Text>
            <View style={styles.toolsButtons}>
              <TouchableOpacity
                style={[
                  styles.toolButton,
                  activeTool === 'point' && styles.toolButtonActive
                ]}
                onPress={() => setActiveTool('point')}
              >
                <Ionicons 
                  name="hand-left" 
                  size={20} 
                  color={activeTool === 'point' ? "white" : ElaviewColors.primary} 
                />
                <Text style={[
                  styles.toolButtonText,
                  activeTool === 'point' && styles.toolButtonTextActive
                ]}>
                  Point Select
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.toolButton,
                  activeTool === 'radius' && styles.toolButtonActive
                ]}
                onPress={() => setActiveTool('radius')}
              >
                <Ionicons 
                  name="radio-button-on" 
                  size={20} 
                  color={activeTool === 'radius' ? "white" : ElaviewColors.primary} 
                />
                <Text style={[
                  styles.toolButtonText,
                  activeTool === 'radius' && styles.toolButtonTextActive
                ]}>
                  Radius Select
                </Text>
              </TouchableOpacity>
            </View>

            {activeTool === 'radius' && (
              <View style={styles.radiusControls}>
                <Text style={styles.radiusLabel}>Radius: {radiusSize} km</Text>
                {/* Add slider component here if available */}
              </View>
            )}
          </BlurView>

          {/* Selected Areas */}
          <View style={styles.selectedAreasContainer}>
            <Text style={styles.selectedAreasTitle}>
              Selected Areas ({selectedAreaIds.length})
            </Text>
            
            <ScrollView style={styles.selectedAreasList}>
              {selectedAreaIds.map(areaId => {
                const area = allAreas.find(a => a.id === areaId);
                const property = properties.find(p => p.id === area?.property_id);
                
                if (!area || !property) return null;
                
                return (
                  <View key={areaId} style={styles.selectedAreaItem}>
                    <View style={styles.selectedAreaInfo}>
                      <Text style={styles.selectedAreaName}>{area.title}</Text>
                      <Text style={styles.selectedAreaProperty}>{property.name}</Text>
                      <Text style={styles.selectedAreaPrice}>
                        ${area.pricing?.daily_rate}/day
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleAreaSelection(areaId)}
                      style={styles.removeAreaButton}
                    >
                      <Ionicons name="close" size={20} color={ElaviewColors.error} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>

            {selectedAreaIds.length === 0 && (
              <View style={styles.noSelectionContainer}>
                <Ionicons name="basket-outline" size={48} color={ElaviewColors.textLight} />
                <Text style={styles.noSelectionText}>No spaces selected yet</Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.campaignActions}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSelectedAreaIds([])}
              disabled={selectedAreaIds.length === 0}
            >
              <Text style={styles.clearButtonText}>Clear All</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.bookSelectedButton,
                selectedAreaIds.length === 0 && styles.bookSelectedButtonDisabled
              ]}
              onPress={handleMultiBooking}
              disabled={selectedAreaIds.length === 0}
            >
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.bookSelectedGradient}>
                <Text style={styles.bookSelectedText}>
                  Book Selected ({selectedAreaIds.length})
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.loadingIcon}>
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
            <Text style={styles.loadingText}>Loading map...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.mapContainer}>
        
        {/* Search Bar */}
        <BlurView intensity={95} style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color={ElaviewColors.textLight} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search city, address, or property..."
              placeholderTextColor={ElaviewColors.textLight}
              value={searchTerm}
              onChangeText={setSearchTerm}
              onSubmitEditing={handleSearch}
            />
            <TouchableOpacity onPress={handleSearch} disabled={isSearching}>
              {isSearching ? (
                <ActivityIndicator size="small" color={ElaviewColors.primary} />
              ) : (
                <Text style={styles.searchButton}>Go</Text>
              )}
            </TouchableOpacity>
          </View>
        </BlurView>

        {/* Campaign Tools Button */}
        {selectMode && (
          <TouchableOpacity
            style={styles.campaignToolsButton}
            onPress={() => setShowCampaignTools(true)}
          >
            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.campaignToolsGradient}>
              <Ionicons name="settings" size={20} color="white" />
              <Text style={styles.campaignToolsText}>Tools ({selectedAreaIds.length})</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Map */}
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          region={mapRegion}
          onRegionChangeComplete={setMapRegion}
          onPress={(event) => {
            if (selectMode && activeTool === 'radius') {
              setRadiusCenter(event.nativeEvent.coordinate);
            }
          }}
        >
          {filteredProperties.map(renderMarker)}
          
          {radiusCenter && (
            <Circle
              center={radiusCenter}
              radius={radiusSize * 1000}
              strokeColor={ElaviewColors.primary}
              fillColor={`${ElaviewColors.primary}20`}
            />
          )}
        </MapView>

        {/* Radius Select Button */}
        {radiusCenter && (
          <TouchableOpacity
            style={styles.radiusSelectButton}
            onPress={handleRadiusSelect}
          >
            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.radiusSelectGradient}>
              <Ionicons name="checkmark" size={20} color="white" />
              <Text style={styles.radiusSelectText}>Select All in Radius</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

      </View>

      {renderPropertyDetails()}
      {renderCampaignTools()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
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
  searchContainer: {
    position: 'absolute',
    top: ElaviewSpacing.sm,
    left: ElaviewSpacing.md,
    right: ElaviewSpacing.md,
    zIndex: 1000,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  searchIcon: {
    marginRight: ElaviewSpacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: ElaviewColors.text,
  },
  searchButton: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.primary,
    paddingHorizontal: ElaviewSpacing.md,
  },
  campaignToolsButton: {
    position: 'absolute',
    top: 80,
    left: ElaviewSpacing.md,
    zIndex: 1000,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  campaignToolsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  campaignToolsText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: ElaviewSpacing.xs,
  },
  radiusSelectButton: {
    position: 'absolute',
    bottom: 100,
    left: ElaviewSpacing.md,
    right: ElaviewSpacing.md,
    zIndex: 1000,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  radiusSelectGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  radiusSelectText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: ElaviewSpacing.xs,
  },
  customMarker: {
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
    shadowColor: ElaviewColors.shadowMedium,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  markerText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
  },
  modalBackground: {
    flex: 1,
  },
  modalHeader: {
    paddingTop: ElaviewSpacing.sm,
    paddingBottom: ElaviewSpacing.md,
    paddingHorizontal: ElaviewSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ElaviewBorderRadius.sm,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  placeholder: {
    width: 40,
  },
  modalContent: {
    flex: 1,
  },
  propertyImage: {
    width: '100%',
    height: 200,
  },
  propertyInfo: {
    padding: ElaviewSpacing.lg,
  },
  propertyName: {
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
  propertyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.md,
  },
  propertyBadge: {
    backgroundColor: `${ElaviewColors.primary}20`,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.full,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.success,
    marginLeft: ElaviewSpacing.xs,
  },
  propertyDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    lineHeight: 24,
  },
  areasSection: {
    padding: ElaviewSpacing.lg,
    paddingTop: 0,
  },
  areasTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  areaCard: {
    marginBottom: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  areaContent: {
    flexDirection: 'row',
    padding: ElaviewSpacing.md,
  },
  areaImage: {
    width: 80,
    height: 60,
    borderRadius: ElaviewBorderRadius.sm,
    marginRight: ElaviewSpacing.md,
  },
  areaInfo: {
    flex: 1,
  },
  areaTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  areaDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.sm,
  },
  areaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  areaType: {
    backgroundColor: `${ElaviewColors.primary}15`,
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
  },
  areaTypeText: {
    fontSize: 12,
    color: ElaviewColors.primary,
    fontWeight: '500',
  },
  areaPrice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  areaPriceText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.success,
    marginLeft: ElaviewSpacing.xs,
  },
  areaActions: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: ElaviewSpacing.sm,
  },
  selectButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ElaviewBorderRadius.full,
    borderWidth: 2,
    borderColor: ElaviewColors.primary,
  },
  selectButtonSelected: {
    backgroundColor: ElaviewColors.primary,
  },
  bookButton: {
    borderRadius: ElaviewBorderRadius.sm,
    overflow: 'hidden',
  },
  bookButtonGradient: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
  },
  bookButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  noAreasContainer: {
    alignItems: 'center',
    padding: ElaviewSpacing.xxl,
  },
  noAreasText: {
    fontSize: 16,
    color: ElaviewColors.textLight,
    marginTop: ElaviewSpacing.md,
  },
  campaignModalContainer: {
    flex: 1,
  },
  campaignModalBackground: {
    flex: 1,
  },
  campaignHeader: {
    paddingTop: ElaviewSpacing.sm,
    paddingBottom: ElaviewSpacing.md,
    paddingHorizontal: ElaviewSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  campaignHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  campaignTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    flex: 1,
    textAlign: 'center',
  },
  toolsContainer: {
    margin: ElaviewSpacing.md,
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  toolsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  toolsButtons: {
    flexDirection: 'row',
    gap: ElaviewSpacing.sm,
  },
  toolButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.sm,
  },
  toolButtonActive: {
    backgroundColor: ElaviewColors.primary,
  },
  toolButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.primary,
    marginLeft: ElaviewSpacing.xs,
  },
  toolButtonTextActive: {
    color: 'white',
  },
  radiusControls: {
    marginTop: ElaviewSpacing.md,
    alignItems: 'center',
  },
  radiusLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  selectedAreasContainer: {
    flex: 1,
    margin: ElaviewSpacing.md,
    marginTop: 0,
  },
  selectedAreasTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  selectedAreasList: {
    flex: 1,
  },
  selectedAreaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
    backgroundColor: `${ElaviewColors.primary}10`,
    borderRadius: ElaviewBorderRadius.sm,
    marginBottom: ElaviewSpacing.sm,
  },
  selectedAreaInfo: {
    flex: 1,
  },
  selectedAreaName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  selectedAreaProperty: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
  },
  selectedAreaPrice: {
    fontSize: 12,
    fontWeight: '600',
    color: ElaviewColors.success,
  },
  removeAreaButton: {
    padding: ElaviewSpacing.xs,
  },
  noSelectionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noSelectionText: {
    fontSize: 16,
    color: ElaviewColors.textLight,
    marginTop: ElaviewSpacing.md,
  },
  campaignActions: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
    padding: ElaviewSpacing.md,
  },
  clearButton: {
    flex: 1,
    padding: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.sm,
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
  },
  bookSelectedButton: {
    flex: 2,
    borderRadius: ElaviewBorderRadius.sm,
    overflow: 'hidden',
  },
  bookSelectedButtonDisabled: {
    opacity: 0.5,
  },
  bookSelectedGradient: {
    padding: ElaviewSpacing.md,
    alignItems: 'center',
  },
  bookSelectedText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});