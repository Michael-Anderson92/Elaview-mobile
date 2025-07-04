// File: src/components/MyPropertiesView.tsx
// Mobile-optimized properties grid view with enhanced UX

import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  FlatList,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth } = Dimensions.get('window');
const cardWidth = (screenWidth - 48) / 2; // 16px padding on each side + 16px gap

interface MyPropertiesViewProps {
  properties: any[];
  allAreasMap: Record<string, any>;
}

const MyPropertiesView: React.FC<MyPropertiesViewProps> = ({ properties, allAreasMap }) => {
  const navigation = useNavigation();

  const areaCounts = useMemo(() => {
    const counts = {};
    if (!properties) return counts;

    if (!allAreasMap) {
      properties.forEach(prop => { counts[prop.id] = 0; });
      return counts;
    }

    const allAreasList = Object.values(allAreasMap);
    properties.forEach(prop => {
      counts[prop.id] = allAreasList.filter(area => area.property_id === prop.id).length;
    });

    return counts;
  }, [properties, allAreasMap]);

  const handlePropertyPress = (propertyId: string) => {
    Vibration.vibrate(50);
    (navigation as any).navigate('PropertyManagement', { id: propertyId });
  };

  const handleCreateProperty = () => {
    Vibration.vibrate(50);
    (navigation as any).navigate('CreateProperty');
  };

  const renderStatusBadge = (status: string) => {
    const isListed = status === 'listed';
    return (
      <View style={[styles.statusBadge, isListed ? styles.listedBadge : styles.unlistedBadge]}>
        <Ionicons 
          name={isListed ? 'eye' : 'eye-off'} 
          size={14} 
          color={isListed ? '#059669' : '#6B7280'} 
        />
        <Text style={[styles.statusBadgeText, isListed ? styles.listedText : styles.unlistedText]}>
          {status}
        </Text>
      </View>
    );
  };

  const renderPropertyCard = ({ item: property, index }) => (
    <TouchableOpacity
      style={[
        styles.propertyCard,
        index % 2 === 0 ? styles.leftCard : styles.rightCard
      ]}
      onPress={() => handlePropertyPress(property.id)}
      activeOpacity={0.8}
    >
      <BlurView intensity={20} style={styles.cardBlur}>
        <View style={styles.cardContent}>
          {/* Image Section */}
          <View style={styles.imageContainer}>
            <Image
              source={{
                uri: property.primary_image || 'https://images.unsplash.com/photo-1582407947304-586724b13a8a?q=80&w=800&auto=format&fit=crop'
              }}
              style={styles.propertyImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.6)'] as [string, string]}
              style={styles.imageOverlay}
            />
            
            {/* Status Badge */}
            <View style={styles.statusContainer}>
              {renderStatusBadge(property.status || 'listed')}
            </View>
            
            {/* Property Info Overlay */}
            <View style={styles.propertyInfoOverlay}>
              <Text style={styles.propertyTitle} numberOfLines={2}>
                {property.name}
              </Text>
              <Text style={styles.propertyLocation} numberOfLines={1}>
                {property.location?.city || 'Unknown Location'}
              </Text>
            </View>
          </View>

          {/* Content Section */}
          <View style={styles.contentSection}>
            <Text style={styles.propertyDescription} numberOfLines={2}>
              {property.description || 'No description available'}
            </Text>
            
            <View style={styles.badgeContainer}>
              {/* Area Count Badge */}
              <View style={styles.areaBadge}>
                <Ionicons name="location" size={12} color={ElaviewColors.primary} />
                <Text style={styles.areaBadgeText}>
                  {areaCounts[property.id] || 0} Space{areaCounts[property.id] !== 1 ? 's' : ''}
                </Text>
              </View>
              
              {/* Property Type Badge */}
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>
                  {property.type?.replace('_', ' ') || 'Unknown Type'}
                </Text>
              </View>
            </View>
          </View>

          {/* Action Section */}
          <View style={styles.actionSection}>
            <TouchableOpacity
              style={styles.manageButton}
              onPress={() => handlePropertyPress(property.id)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                style={styles.manageGradient}
              >
                <Text style={styles.manageButtonText}>Manage Property</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </TouchableOpacity>
  );

  const renderAddPropertyCard = () => (
    <TouchableOpacity
      style={[styles.propertyCard, styles.addPropertyCard]}
      onPress={handleCreateProperty}
      activeOpacity={0.8}
    >
      <BlurView intensity={10} style={styles.cardBlur}>
        <View style={styles.addPropertyContent}>
          <View style={styles.addPropertyIcon}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.addIconGradient}
            >
              <Ionicons name="add" size={32} color="white" />
            </LinearGradient>
          </View>
          <Text style={styles.addPropertyTitle}>Add New Property</Text>
          <Text style={styles.addPropertySubtitle}>
            Create a new listing for your advertising spaces
          </Text>
        </View>
      </BlurView>
    </TouchableOpacity>
  );

  if (!properties || properties.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <BlurView intensity={20} style={styles.emptyBlur}>
            <View style={styles.emptyContent}>
              <View style={styles.emptyIcon}>
                <Ionicons name="business" size={40} color="#6B7280" />
              </View>
              <Text style={styles.emptyTitle}>No Properties Yet</Text>
              <Text style={styles.emptyDescription}>
                Start by creating your first property to list advertising spaces
              </Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateProperty}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                  style={styles.createGradient}
                >
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.createButtonText}>Create Property</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </SafeAreaView>
    );
  }

  // Create data array with properties + add card
  const data = [...properties, { id: 'add-new', isAddCard: true }];

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={data}
        renderItem={({ item, index }) => {
          if (item.isAddCard) {
            return renderAddPropertyCard();
          }
          return renderPropertyCard({ item, index });
        }}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.rowSeparator} />}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  listContent: {
    padding: 16,
  },
  row: {
    justifyContent: 'space-between',
  },
  rowSeparator: {
    height: 16,
  },
  propertyCard: {
    width: cardWidth,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 8,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  leftCard: {
    marginRight: 8,
  },
  rightCard: {
    marginLeft: 8,
  },
  addPropertyCard: {
    borderWidth: 2,
    borderColor: ElaviewColors.primary,
    borderStyle: 'dashed',
    elevation: 0,
    shadowOpacity: 0,
  },
  cardBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  cardContent: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
    height: 120,
  },
  propertyImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '70%',
  },
  statusContainer: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    borderWidth: 1,
  },
  listedBadge: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
  },
  unlistedBadge: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  listedText: {
    color: '#059669',
  },
  unlistedText: {
    color: '#6B7280',
  },
  propertyInfoOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 2,
  },
  propertyLocation: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  contentSection: {
    padding: 16,
    gap: 12,
  },
  propertyDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  badgeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  areaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.primary}15`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    flex: 1,
  },
  areaBadgeText: {
    fontSize: 12,
    color: ElaviewColors.primary,
    fontWeight: '600',
  },
  typeBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  typeBadgeText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  actionSection: {
    padding: 16,
    paddingTop: 0,
  },
  manageButton: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  manageGradient: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  addPropertyContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 12,
  },
  addPropertyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  addIconGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPropertyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
  },
  addPropertySubtitle: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 24,
    padding: 48,
    width: '100%',
    alignItems: 'center',
  },
  emptyContent: {
    alignItems: 'center',
    gap: 16,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#F3F4F6',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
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

export default MyPropertiesView;