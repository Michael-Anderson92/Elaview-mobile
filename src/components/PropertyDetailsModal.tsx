// File: src/components/PropertyDetailsModal.tsx
// Mobile-optimized property details modal with area listings

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions,
  Image,
  Animated,
  Vibration,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface PropertyDetailsModalProps {
  property: any;
  areas: any[];
  isOpen: boolean;
  onClose: () => void;
  onBookArea: (area: any) => void;
  selectMode?: boolean;
  onAreaSelect?: (areaId: string) => void;
  selectedAreaIds?: string[];
  currentUserId?: string;
  onUnlistProperty?: (propertyId: string) => void;
  onDeleteProperty?: (propertyId: string) => void;
}

const PropertyDetailsModal: React.FC<PropertyDetailsModalProps> = ({
  property,
  areas,
  isOpen,
  onClose,
  onBookArea,
  selectMode = false,
  onAreaSelect,
  selectedAreaIds = [],
  currentUserId,
  onUnlistProperty,
  onDeleteProperty,
}) => {
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.95));

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen]);

  if (!isOpen || !property) return null;

  const availableAreas = areas.filter(a => a.status === 'active');
  const minPrice = availableAreas.length > 0 
    ? Math.min(...availableAreas.map(a => a.pricing?.daily_rate || Infinity)) 
    : null;
  const isOwner = currentUserId && property.owner_id === currentUserId;

  const handleClose = () => {
    Vibration.vibrate(50);
    onClose();
  };

  const handleBookArea = (area: any) => {
    Vibration.vibrate(50);
    onBookArea(area);
  };

  const handleAreaSelect = (areaId: string) => {
    Vibration.vibrate(50);
    if (onAreaSelect) {
      onAreaSelect(areaId);
    }
  };

  const handleUnlistProperty = () => {
    Vibration.vibrate(50);
    Alert.alert(
      'Unlist Property',
      'Are you sure you want to unlist this property? It will no longer be visible to advertisers.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unlist',
          style: 'destructive',
          onPress: () => {
            if (onUnlistProperty) {
              onUnlistProperty(property.id);
            }
          },
        },
      ]
    );
  };

  const handleDeleteProperty = () => {
    Vibration.vibrate(100);
    Alert.alert(
      'Delete Property',
      'Are you sure you want to delete this property? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (onDeleteProperty) {
              onDeleteProperty(property.id);
            }
          },
        },
      ]
    );
  };

  const renderBadge = (text: string, color: string = ElaviewColors.primary) => (
    <View style={[styles.badge, { backgroundColor: `${color}20` }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );

  const renderCheckbox = (checked: boolean, onPress: () => void) => (
    <TouchableOpacity 
      style={[styles.checkbox, checked && styles.checkboxChecked]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {checked && <Ionicons name="checkmark" size={16} color="white" />}
    </TouchableOpacity>
  );

  const renderAreaItem = ({ item: area, index }: { item: any; index: number }) => (
    <Animated.View
      style={[
        styles.areaItem,
        {
          opacity: fadeAnim,
          transform: [
            {
              translateY: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        },
      ]}
    >
      <BlurView intensity={20} style={styles.areaBlur}>
        <View style={styles.areaContent}>
          <Image
            source={{
              uri: area.images?.[0] || 'https://via.placeholder.com/80x60/e574bc/ffffff?text=Area',
            }}
            style={styles.areaImage}
            resizeMode="cover"
          />
          
          <View style={styles.areaInfo}>
            <View style={styles.areaHeader}>
              <Text style={styles.areaTitle} numberOfLines={1}>
                {area.title}
              </Text>
              {selectMode && renderCheckbox(
                selectedAreaIds.includes(area.id),
                () => handleAreaSelect(area.id)
              )}
            </View>
            
            <Text style={styles.areaDescription} numberOfLines={2}>
              {area.description}
            </Text>
            
            <View style={styles.areaFooter}>
              <View style={styles.areaBadges}>
                {renderBadge(area.type, '#8B5CF6')}
                <View style={styles.priceContainer}>
                  <Ionicons name="cash" size={12} color="#10B981" />
                  <Text style={styles.priceText}>
                    ${area.pricing?.daily_rate}/day
                  </Text>
                </View>
              </View>
              
              {!selectMode && (
                <TouchableOpacity
                  style={styles.bookButton}
                  onPress={() => handleBookArea(area)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.bookGradient}
                  >
                    <Text style={styles.bookButtonText}>Book Now</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </BlurView>
    </Animated.View>
  );

  const renderEmptyAreas = () => (
    <View style={styles.emptyAreas}>
      <Ionicons name="business" size={48} color="#9CA3AF" />
      <Text style={styles.emptyAreasText}>
        No areas currently available for this property.
      </Text>
    </View>
  );

  return (
    <Modal
      visible={isOpen}
      animationType="none"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.modalBlur}>
          <TouchableOpacity
            style={styles.modalDismiss}
            onPress={handleClose}
            activeOpacity={1}
          />
          
          <Animated.View
            style={[
              styles.modalContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <SafeAreaView style={styles.modalContent}>
              {/* Header */}
              <View style={styles.header}>
                <LinearGradient
                  colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                  style={styles.headerGradient}
                >
                  <View style={styles.headerContent}>
                    <View style={styles.headerLeft}>
                      <Text style={styles.headerTitle} numberOfLines={1}>
                        {property.name}
                      </Text>
                      <View style={styles.headerDetails}>
                        <View style={styles.headerDetail}>
                          <Ionicons name="location" size={16} color="rgba(255, 255, 255, 0.8)" />
                          <Text style={styles.headerDetailText} numberOfLines={1}>
                            {property.location?.address}
                          </Text>
                        </View>
                        {renderBadge(property.type?.replace('_', ' ') || 'Property', 'white')}
                      </View>
                    </View>
                    
                    <View style={styles.headerActions}>
                      {isOwner && (
                        <>
                          <TouchableOpacity
                            style={styles.headerActionButton}
                            onPress={handleUnlistProperty}
                            activeOpacity={0.8}
                          >
                            <Ionicons name="eye-off" size={16} color="#F59E0B" />
                            <Text style={styles.headerActionText}>Unlist</Text>
                          </TouchableOpacity>
                          
                          <TouchableOpacity
                            style={[styles.headerActionButton, styles.deleteButton]}
                            onPress={handleDeleteProperty}
                            activeOpacity={0.8}
                          >
                            <Ionicons name="trash" size={16} color="#EF4444" />
                            <Text style={[styles.headerActionText, styles.deleteButtonText]}>Delete</Text>
                          </TouchableOpacity>
                        </>
                      )}
                      
                      <TouchableOpacity
                        onPress={handleClose}
                        style={styles.closeButton}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="close" size={20} color="white" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </LinearGradient>
              </View>

              {/* Content */}
              <View style={styles.content}>
                <ScrollView
                  style={styles.scrollView}
                  showsVerticalScrollIndicator={false}
                >
                  {/* Property Info */}
                  <View style={styles.propertyInfo}>
                    <BlurView intensity={20} style={styles.propertyInfoBlur}>
                      <View style={styles.propertyInfoContent}>
                        <View style={styles.propertyInfoHeader}>
                          <Ionicons name="business" size={20} color={ElaviewColors.primary} />
                          <Text style={styles.propertyInfoTitle}>About Property</Text>
                        </View>
                        
                        <Text style={styles.propertyDescription}>
                          {property.description}
                        </Text>
                        
                        {minPrice && minPrice !== Infinity && (
                          <View style={styles.priceInfo}>
                            <Ionicons name="cash" size={20} color="#10B981" />
                            <Text style={styles.priceInfoText}>
                              From ${minPrice}/day
                            </Text>
                          </View>
                        )}
                      </View>
                    </BlurView>
                  </View>

                  {/* Available Areas */}
                  <View style={styles.areasSection}>
                    <View style={styles.areasSectionHeader}>
                      <Ionicons name="star" size={20} color="#F59E0B" />
                      <Text style={styles.areasSectionTitle}>
                        Available Areas ({availableAreas.length})
                      </Text>
                    </View>
                    
                    {availableAreas.length > 0 ? (
                      <FlatList
                        data={availableAreas}
                        renderItem={renderAreaItem}
                        keyExtractor={(item) => item.id}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.areasList}
                        ItemSeparatorComponent={() => <View style={styles.areaSeparator} />}
                      />
                    ) : (
                      renderEmptyAreas()
                    )}
                  </View>
                </ScrollView>
              </View>
            </SafeAreaView>
          </Animated.View>
        </BlurView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalBlur: {
    flex: 1,
  },
  modalDismiss: {
    flex: 1,
  },
  modalContainer: {
    position: 'absolute',
    top: '5%',
    left: '2.5%',
    right: '2.5%',
    bottom: '5%',
    backgroundColor: 'white',
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  modalContent: {
    flex: 1,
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  headerDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  headerDetailText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  headerActionText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  deleteButtonText: {
    color: '#FCA5A5',
  },
  closeButton: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  propertyInfo: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  propertyInfoBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  propertyInfoContent: {
    padding: 20,
  },
  propertyInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  propertyInfoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  propertyDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  priceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceInfoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10B981',
  },
  areasSection: {
    flex: 1,
    margin: 16,
    marginTop: 0,
  },
  areasSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  areasSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  areasList: {
    paddingBottom: 20,
  },
  areaSeparator: {
    height: 12,
  },
  areaItem: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  areaBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  areaContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  areaImage: {
    width: 80,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  areaInfo: {
    flex: 1,
  },
  areaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  areaTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  areaDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
    marginBottom: 8,
  },
  areaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  areaBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priceText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#10B981',
  },
  bookButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bookGradient: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bookButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: ElaviewColors.primary,
    borderColor: ElaviewColors.primary,
  },
  emptyAreas: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyAreasText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 12,
  },
});

export default PropertyDetailsModal;