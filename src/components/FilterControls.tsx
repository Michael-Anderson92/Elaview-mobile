// File: src/components/FilterControls.tsx
// Mobile-optimized general filter controls with enhanced UX

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  Vibration,
  Dimensions,
  ScrollView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth } = Dimensions.get('window');

interface FilterControlsProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  dateRange?: { from?: Date; to?: Date };
  setDateRange?: (range: { from?: Date; to?: Date }) => void;
}

const FilterControls: React.FC<FilterControlsProps> = ({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  dateRange,
  setDateRange,
}) => {
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [tempDateRange, setTempDateRange] = useState(dateRange || { from: undefined, to: undefined });

  const statusOptions = [
    { value: 'all', label: 'All Statuses', icon: 'apps', color: '#6B7280' },
    { value: 'active', label: 'Active', icon: 'checkmark-circle', color: '#059669' },
    { value: 'booked', label: 'Booked', icon: 'calendar', color: '#2563EB' },
    { value: 'maintenance', label: 'Maintenance', icon: 'construct', color: '#D97706' },
    { value: 'inactive', label: 'Inactive', icon: 'pause-circle', color: '#6B7280' },
    { value: 'pending_removal', label: 'Pending Removal', icon: 'trash', color: '#DC2626' },
  ];

  const spaceTypes = [
    { label: 'Billboard', icon: 'rectangle' },
    { label: 'Digital Display', icon: 'tv' },
    { label: 'Transit', icon: 'bus' },
    { label: 'Street Furniture', icon: 'storefront' },
  ];

  const hasActiveFilters = searchTerm || statusFilter !== 'all' || (dateRange?.from && dateRange?.to);

  const handleStatusSelect = (status: string) => {
    Vibration.vibrate(50);
    setStatusFilter(status);
  };

  const handleDateRangeApply = () => {
    Vibration.vibrate(50);
    if (setDateRange) {
      setDateRange(tempDateRange);
    }
  };

  const handleDateRangeClear = () => {
    Vibration.vibrate(50);
    const clearedRange = { from: undefined, to: undefined };
    setTempDateRange(clearedRange);
    if (setDateRange) {
      setDateRange(clearedRange);
    }
  };

  const clearAllFilters = () => {
    Vibration.vibrate(50);
    setSearchTerm('');
    setStatusFilter('all');
    if (setDateRange) {
      setDateRange({ from: undefined, to: undefined });
    }
    setTempDateRange({ from: undefined, to: undefined });
  };

  const getSelectedStatusLabel = () => {
    const selected = statusOptions.find(option => option.value === statusFilter);
    return selected ? selected.label : 'All Statuses';
  };

  const getStatusIndicator = (status: string) => {
    const indicators = {
      'active': { color: '#059669', label: 'Active' },
      'booked': { color: '#2563EB', label: 'Booked' },
      'maintenance': { color: '#D97706', label: 'Maintenance' },
      'inactive': { color: '#6B7280', label: 'Inactive' },
      'pending_removal': { color: '#DC2626', label: 'Pending Removal' },
    };
    return indicators[status] || { color: '#6B7280', label: status };
  };

  const renderFiltersModal = () => (
    <Modal
      visible={showFiltersModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowFiltersModal(false)}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.modalBlur}>
          <TouchableOpacity
            style={styles.modalDismiss}
            onPress={() => setShowFiltersModal(false)}
            activeOpacity={1}
          />
          <View style={styles.modalContainer}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <LinearGradient
                colors={['#10B981', '#059669'] as [string, string]}
                style={styles.headerGradient}
              >
                <View style={styles.headerContent}>
                  <View style={styles.headerIcon}>
                    <Ionicons name="options" size={20} color="white" />
                  </View>
                  <View style={styles.headerText}>
                    <Text style={styles.headerTitle}>Space Filters</Text>
                    <Text style={styles.headerSubtitle}>Refine your view of advertising spaces</Text>
                  </View>
                </View>
              </LinearGradient>
              <TouchableOpacity
                onPress={() => setShowFiltersModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Status Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Status</Text>
                <View style={styles.statusGrid}>
                  {statusOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.statusOption,
                        statusFilter === option.value && styles.selectedStatusOption
                      ]}
                      onPress={() => handleStatusSelect(option.value)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.statusIndicator, { backgroundColor: option.color }]} />
                      <Text style={[
                        styles.statusLabel,
                        statusFilter === option.value && styles.selectedStatusLabel
                      ]}>
                        {option.label}
                      </Text>
                      {statusFilter === option.value && (
                        <Ionicons name="checkmark" size={16} color={ElaviewColors.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Date Range Filter */}
              {dateRange && setDateRange && (
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Date Range</Text>
                  <View style={styles.dateRangeContainer}>
                    <TouchableOpacity style={styles.dateInput}>
                      <Ionicons name="calendar" size={20} color="#10B981" />
                      <Text style={styles.dateText}>
                        {tempDateRange.from ? (
                          tempDateRange.to ? (
                            `${format(tempDateRange.from, "MMM d")} - ${format(tempDateRange.to, "MMM d")}`
                          ) : (
                            format(tempDateRange.from, "MMM d")
                          )
                        ) : (
                          'Select date range'
                        )}
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={styles.clearDateButton}
                      onPress={handleDateRangeClear}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.clearDateText}>Clear dates</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Active Filters Summary */}
              {hasActiveFilters && (
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Active Filters</Text>
                  <View style={styles.activeFiltersContainer}>
                    <View style={styles.activeFilters}>
                      {searchTerm && (
                        <View style={styles.activeFilterChip}>
                          <Ionicons name="search" size={12} color="#10B981" />
                          <Text style={styles.activeFilterText}>"{searchTerm}"</Text>
                        </View>
                      )}
                      {statusFilter !== 'all' && (
                        <View style={styles.activeFilterChip}>
                          <View style={[
                            styles.activeFilterDot,
                            { backgroundColor: getStatusIndicator(statusFilter).color }
                          ]} />
                          <Text style={styles.activeFilterText}>
                            {getStatusIndicator(statusFilter).label}
                          </Text>
                        </View>
                      )}
                      {dateRange?.from && dateRange?.to && (
                        <View style={styles.activeFilterChip}>
                          <Ionicons name="calendar" size={12} color="#10B981" />
                          <Text style={styles.activeFilterText}>
                            {format(dateRange.from, "MMM d")} - {format(dateRange.to, "MMM d")}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              )}

              {/* Quick Filters */}
              <View style={styles.filterSection}>
                <View style={styles.quickFiltersHeader}>
                  <Ionicons name="location" size={16} color="#10B981" />
                  <Text style={styles.quickFiltersTitle}>Quick Filters</Text>
                </View>
                <View style={styles.quickFiltersContainer}>
                  {spaceTypes.map((type) => (
                    <TouchableOpacity
                      key={type.label}
                      style={styles.quickFilterButton}
                      activeOpacity={0.7}
                    >
                      <Ionicons name={type.icon as any} size={16} color="#6B7280" />
                      <Text style={styles.quickFilterText}>{type.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Clear All Filters */}
              {hasActiveFilters && (
                <View style={styles.filterSection}>
                  <TouchableOpacity
                    style={styles.clearAllButton}
                    onPress={clearAllFilters}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="close" size={16} color="#DC2626" />
                    <Text style={styles.clearAllText}>Clear All Filters</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </BlurView>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search spaces..."
          placeholderTextColor="#9CA3AF"
          value={searchTerm}
          onChangeText={setSearchTerm}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchTerm.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchTerm('')}
            style={styles.clearSearchButton}
          >
            <Ionicons name="close" size={16} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters Button */}
      <TouchableOpacity
        style={[styles.filtersButton, hasActiveFilters && styles.activeFiltersButton]}
        onPress={() => setShowFiltersModal(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="funnel" size={16} color={hasActiveFilters ? '#10B981' : '#6B7280'} />
        <Text style={[
          styles.filtersButtonText,
          hasActiveFilters && styles.activeFiltersButtonText
        ]}>
          Filters
        </Text>
        {hasActiveFilters && (
          <View style={styles.filterIndicator} />
        )}
      </TouchableOpacity>

      {/* Filters Modal */}
      {renderFiltersModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    minWidth: 250,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  clearSearchButton: {
    padding: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  filtersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    gap: 8,
  },
  activeFiltersButton: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  filtersButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeFiltersButtonText: {
    color: '#10B981',
  },
  filterIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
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
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    minHeight: 400,
  },
  modalHeader: {
    position: 'relative',
    overflow: 'hidden',
  },
  headerGradient: {
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  modalContent: {
    padding: 20,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  statusGrid: {
    gap: 8,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  selectedStatusOption: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  selectedStatusLabel: {
    color: '#10B981',
    fontWeight: '600',
  },
  dateRangeContainer: {
    gap: 12,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    gap: 12,
  },
  dateText: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  clearDateButton: {
    alignItems: 'center',
    padding: 8,
  },
  clearDateText: {
    fontSize: 14,
    color: '#6B7280',
  },
  activeFiltersContainer: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 16,
  },
  activeFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    gap: 6,
  },
  activeFilterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeFilterText: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '500',
  },
  quickFiltersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  quickFiltersTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#10B981',
  },
  quickFiltersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  quickFilterText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  clearAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 8,
  },
  clearAllText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
});

export default FilterControls;