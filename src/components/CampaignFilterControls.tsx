// File: src/components/CampaignFilterControls.tsx
// Mobile-optimized campaign filter controls with enhanced UX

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
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ElaviewColors } from '../constants/design';

const { width: screenWidth } = Dimensions.get('window');

interface CampaignFilterControlsProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  dateRange: { from?: Date; to?: Date };
  setDateRange: (range: { from?: Date; to?: Date }) => void;
}

const CampaignFilterControls: React.FC<CampaignFilterControlsProps> = ({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  dateRange,
  setDateRange,
}) => {
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempDateRange, setTempDateRange] = useState(dateRange);

  const statusOptions = [
    { value: 'all', label: 'All Statuses', icon: 'apps', color: '#6B7280' },
    { value: 'active', label: 'Active', icon: 'rocket', color: '#059669' },
    { value: 'confirmed', label: 'Confirmed', icon: 'checkmark-circle', color: '#059669' },
    { value: 'pending', label: 'Pending', icon: 'time', color: '#D97706' },
    { value: 'pending_approval', label: 'Needs Approval', icon: 'search', color: '#2563EB' },
    { value: 'completed', label: 'Completed', icon: 'flag', color: '#7C3AED' },
    { value: 'cancelled', label: 'Cancelled', icon: 'close-circle', color: '#DC2626' },
  ];

  const handleStatusSelect = (status: string) => {
    Vibration.vibrate(50);
    setStatusFilter(status);
    setShowStatusModal(false);
  };

  const handleDateRangeApply = () => {
    Vibration.vibrate(50);
    setDateRange(tempDateRange);
    setShowDateModal(false);
  };

  const handleDateRangeClear = () => {
    Vibration.vibrate(50);
    const clearedRange = { from: undefined, to: undefined };
    setTempDateRange(clearedRange);
    setDateRange(clearedRange);
    setShowDateModal(false);
  };

  const getSelectedStatusLabel = () => {
    const selected = statusOptions.find(option => option.value === statusFilter);
    return selected ? selected.label : 'All Statuses';
  };

  const getDateRangeLabel = () => {
    if (dateRange.from && dateRange.to) {
      return `${format(dateRange.from, 'MMM dd')} - ${format(dateRange.to, 'MMM dd')}`;
    }
    if (dateRange.from) {
      return format(dateRange.from, 'MMM dd, yyyy');
    }
    return 'Select dates';
  };

  const renderStatusModal = () => (
    <Modal
      visible={showStatusModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowStatusModal(false)}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.modalBlur}>
          <TouchableOpacity
            style={styles.modalDismiss}
            onPress={() => setShowStatusModal(false)}
            activeOpacity={1}
          />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter by Status</Text>
              <TouchableOpacity
                onPress={() => setShowStatusModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={statusOptions}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.statusOption,
                    statusFilter === item.value && styles.selectedOption
                  ]}
                  onPress={() => handleStatusSelect(item.value)}
                  activeOpacity={0.7}
                >
                  <View style={styles.statusOptionContent}>
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                    <Text style={styles.statusLabel}>{item.label}</Text>
                  </View>
                  {statusFilter === item.value && (
                    <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                  )}
                </TouchableOpacity>
              )}
              style={styles.statusList}
            />
          </View>
        </BlurView>
      </View>
    </Modal>
  );

  const renderDateModal = () => (
    <Modal
      visible={showDateModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowDateModal(false)}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.modalBlur}>
          <TouchableOpacity
            style={styles.modalDismiss}
            onPress={() => setShowDateModal(false)}
            activeOpacity={1}
          />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date Range</Text>
              <TouchableOpacity
                onPress={() => setShowDateModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.dateContent}>
              <Text style={styles.dateLabel}>From Date</Text>
              <TouchableOpacity style={styles.dateInput}>
                <Ionicons name="calendar" size={20} color={ElaviewColors.primary} />
                <Text style={styles.dateText}>
                  {tempDateRange.from ? format(tempDateRange.from, 'MMM dd, yyyy') : 'Select start date'}
                </Text>
              </TouchableOpacity>
              
              <Text style={styles.dateLabel}>To Date</Text>
              <TouchableOpacity style={styles.dateInput}>
                <Ionicons name="calendar" size={20} color={ElaviewColors.primary} />
                <Text style={styles.dateText}>
                  {tempDateRange.to ? format(tempDateRange.to, 'MMM dd, yyyy') : 'Select end date'}
                </Text>
              </TouchableOpacity>
              
              <View style={styles.dateActions}>
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={handleDateRangeClear}
                  activeOpacity={0.8}
                >
                  <Text style={styles.clearButtonText}>Clear</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={handleDateRangeApply}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.applyGradient}
                  >
                    <Text style={styles.applyButtonText}>Apply</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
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
          placeholder="Search campaigns..."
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
            <Ionicons name="close-circle" size={20} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterButtons}>
        {/* Status Filter */}
        <TouchableOpacity
          style={[styles.filterButton, statusFilter !== 'all' && styles.activeFilterButton]}
          onPress={() => setShowStatusModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="funnel" size={16} color={statusFilter !== 'all' ? ElaviewColors.primary : '#6B7280'} />
          <Text style={[
            styles.filterButtonText,
            statusFilter !== 'all' && styles.activeFilterButtonText
          ]}>
            {getSelectedStatusLabel()}
          </Text>
          <Ionicons name="chevron-down" size={16} color={statusFilter !== 'all' ? ElaviewColors.primary : '#6B7280'} />
        </TouchableOpacity>

        {/* Date Range Filter */}
        <TouchableOpacity
          style={[styles.filterButton, (dateRange.from || dateRange.to) && styles.activeFilterButton]}
          onPress={() => setShowDateModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="calendar" size={16} color={(dateRange.from || dateRange.to) ? ElaviewColors.primary : '#6B7280'} />
          <Text style={[
            styles.filterButtonText,
            (dateRange.from || dateRange.to) && styles.activeFilterButtonText
          ]}>
            {getDateRangeLabel()}
          </Text>
          <Ionicons name="chevron-down" size={16} color={(dateRange.from || dateRange.to) ? ElaviewColors.primary : '#6B7280'} />
        </TouchableOpacity>
      </View>

      {/* Modals */}
      {renderStatusModal()}
      {renderDateModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
  },
  activeFilterButton: {
    backgroundColor: `${ElaviewColors.primary}15`,
    borderColor: ElaviewColors.primary,
  },
  filterButtonText: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: ElaviewColors.primary,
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
    maxHeight: '80%',
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  closeButton: {
    padding: 4,
  },
  statusList: {
    maxHeight: 300,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  selectedOption: {
    backgroundColor: `${ElaviewColors.primary}10`,
  },
  statusOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusLabel: {
    fontSize: 16,
    color: '#1F2937',
  },
  dateContent: {
    padding: 20,
    gap: 16,
  },
  dateLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dateText: {
    fontSize: 16,
    color: '#1F2937',
  },
  dateActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  clearButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  applyButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  applyGradient: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});

export default CampaignFilterControls;