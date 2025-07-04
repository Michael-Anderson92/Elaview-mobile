// File: src/screens/Invoices/InvoicesScreen.tsx
// Mobile Invoices Management Screen for Elaview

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
  Modal,
  Dimensions,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';
// import InvoiceDetailsModal from './InvoiceDetailsModal';
// import MockPaymentModal from './MockPaymentModal';

const { width: screenWidth } = Dimensions.get('window');

// Mock data interfaces (replace with your actual entities)
interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  status: 'draft' | 'sent' | 'viewed' | 'paid' | 'overdue' | 'cancelled';
  due_date: string;
  created_date: string;
  advertiser_id: string;
  owner_id: string;
  booking_id: string;
  paid_date?: string;
  payment_method?: string;
  payment_reference?: string;
}

interface User {
  id: string;
  full_name: string;
  email: string;
}

interface Booking {
  id: string;
  space_id: string;
  advertiser_id: string;
  owner_id: string;
}

export default function InvoicesScreen() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<Record<string, User>>({});
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceToPay, setInvoiceToPay] = useState<Invoice | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showFilterModal, setShowFilterModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Mock data loading - replace with actual API calls
      const mockUser = { id: '1', full_name: 'John Doe', email: 'john@example.com' };
      setCurrentUser(mockUser);

      const mockInvoices: Invoice[] = [
        {
          id: '1',
          invoice_number: 'INV-001',
          amount: 5000,
          status: 'paid',
          due_date: '2024-07-15',
          created_date: '2024-06-15',
          advertiser_id: '2',
          owner_id: '1',
          booking_id: '1'
        },
        {
          id: '2',
          invoice_number: 'INV-002',
          amount: 3500,
          status: 'sent',
          due_date: '2024-07-20',
          created_date: '2024-06-20',
          advertiser_id: '3',
          owner_id: '1',
          booking_id: '2'
        }
      ];

      const mockUsers = {
        '1': { id: '1', full_name: 'John Doe', email: 'john@example.com' },
        '2': { id: '2', full_name: 'Jane Smith', email: 'jane@example.com' },
        '3': { id: '3', full_name: 'Bob Johnson', email: 'bob@example.com' }
      };

      setInvoices(mockInvoices);
      setUsers(mockUsers);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load invoices');
    }
    setIsLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return { bg: `${ElaviewColors.textSecondary}20`, text: ElaviewColors.textSecondary };
      case 'sent':
        return { bg: `${ElaviewColors.info}20`, text: ElaviewColors.info };
      case 'viewed':
        return { bg: `${ElaviewColors.warning}20`, text: ElaviewColors.warning };
      case 'paid':
        return { bg: `${ElaviewColors.success}20`, text: ElaviewColors.success };
      case 'overdue':
        return { bg: `${ElaviewColors.error}20`, text: ElaviewColors.error };
      case 'cancelled':
        return { bg: `${ElaviewColors.textLight}20`, text: ElaviewColors.textLight };
      default:
        return { bg: `${ElaviewColors.textSecondary}20`, text: ElaviewColors.textSecondary };
    }
  };

  const isPastDue = (dueDate: string) => {
    return new Date(dueDate) < new Date() && new Date(dueDate).toDateString() !== new Date().toDateString();
  };

  const filteredInvoices = useMemo(() => {
    let filtered = invoices;

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        invoice =>
          invoice.invoice_number.toLowerCase().includes(lower) ||
          users[invoice.advertiser_id]?.full_name.toLowerCase().includes(lower) ||
          users[invoice.owner_id]?.full_name.toLowerCase().includes(lower)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(invoice => {
        const actualStatus = isPastDue(invoice.due_date) && invoice.status !== 'paid' ? 'overdue' : invoice.status;
        return actualStatus === statusFilter;
      });
    }

    return filtered;
  }, [invoices, searchTerm, statusFilter, users]);

  const stats = useMemo(() => {
    const total = filteredInvoices.length;
    const paid = filteredInvoices.filter(i => i.status === 'paid').length;
    const pending = filteredInvoices.filter(i => ['sent', 'viewed'].includes(i.status)).length;
    const overdue = filteredInvoices.filter(i => isPastDue(i.due_date) && i.status !== 'paid').length;
    const totalRevenue = filteredInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.amount || 0), 0);
    return { total, paid, pending, overdue, totalRevenue };
  }, [filteredInvoices]);

  const handleMarkAsPaid = async (invoice: Invoice, paymentData?: { payment_method: string; payment_reference: string }) => {
    const confirmationText = paymentData ? 
      'Complete this payment?' : 
      'Are you sure you want to mark this invoice as paid?';
    
    Alert.alert(
      'Mark as Paid',
      confirmationText,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Paid',
          onPress: async () => {
            try {
              // Update invoice status - replace with actual API call
              const updatedInvoices = invoices.map(inv =>
                inv.id === invoice.id
                  ? { 
                      ...inv, 
                      status: 'paid' as const, 
                      paid_date: new Date().toISOString().split('T')[0],
                      payment_method: paymentData?.payment_method || 'Manual Mark',
                      payment_reference: paymentData?.payment_reference || 'N/A'
                    }
                  : inv
              );
              setInvoices(updatedInvoices);
              Alert.alert('Success', 'Invoice marked as paid');
            } catch (error) {
              Alert.alert('Error', 'Failed to mark invoice as paid');
            }
          }
        }
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  const statusOptions = [
    { label: 'All Status', value: 'all' },
    { label: 'Draft', value: 'draft' },
    { label: 'Sent', value: 'sent' },
    { label: 'Viewed', value: 'viewed' },
    { label: 'Paid', value: 'paid' },
    { label: 'Overdue', value: 'overdue' }
  ];

  const StatCard = ({ title, value, icon, gradient }: { 
    title: string; 
    value: number; 
    icon: keyof typeof Ionicons.glyphMap; 
    gradient: string[] 
  }) => (
    <BlurView intensity={20} style={styles.statCard}>
      <LinearGradient colors={[`${gradient[0]}15`, `${gradient[1]}05`]} style={styles.statCardGradient}>
        <LinearGradient colors={gradient as [string, string]} style={styles.statIcon}>
          <Ionicons name={icon} size={20} color="white" />
        </LinearGradient>
        <Text style={styles.statTitle}>{title}</Text>
        <Text style={styles.statValue}>{value}</Text>
      </LinearGradient>
    </BlurView>
  );

  const InvoiceItem = ({ item }: { item: Invoice }) => {
    const actualStatus = isPastDue(item.due_date) && item.status !== 'paid' ? 'overdue' : item.status;
    const statusColors = getStatusColor(actualStatus);

    return (
      <TouchableOpacity
        style={styles.invoiceCard}
        onPress={() => setSelectedInvoice(item)}
        activeOpacity={0.8}
      >
        <BlurView intensity={20} style={styles.invoiceCardBlur}>
          <View style={styles.invoiceCardContent}>
            <View style={styles.invoiceHeader}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
                style={styles.invoiceIcon}
              >
                <Ionicons name="document-text" size={20} color="white" />
              </LinearGradient>
              <View style={styles.invoiceInfo}>
                <Text style={styles.invoiceNumber}>{item.invoice_number}</Text>
                <Text style={styles.invoiceUser}>
                  {users[item.advertiser_id]?.full_name || 'Unknown User'}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
                <Text style={[styles.statusText, { color: statusColors.text }]}>
                  {actualStatus.charAt(0).toUpperCase() + actualStatus.slice(1)}
                </Text>
              </View>
            </View>
            
            <View style={styles.invoiceFooter}>
              <Text style={styles.invoiceAmount}>{formatCurrency(item.amount)}</Text>
              <Text style={styles.invoiceDueDate}>Due: {formatDate(item.due_date)}</Text>
            </View>
            
            {currentUser?.id === item.owner_id && item.status !== 'paid' && (
              <TouchableOpacity
                style={styles.markPaidButton}
                onPress={() => handleMarkAsPaid(item)}
              >
                <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                <Text style={styles.markPaidText}>Mark as Paid</Text>
              </TouchableOpacity>
            )}
          </View>
        </BlurView>
      </TouchableOpacity>
    );
  };

  const FilterModal = () => (
    <Modal
      visible={showFilterModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowFilterModal(false)}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.filterModal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter by Status</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Ionicons name="close" size={24} color={ElaviewColors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.filterOptions}>
            {statusOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.filterOption,
                  statusFilter === option.value && styles.filterOptionSelected
                ]}
                onPress={() => {
                  setStatusFilter(option.value);
                  setShowFilterModal(false);
                }}
              >
                <Text style={[
                  styles.filterOptionText,
                  statusFilter === option.value && styles.filterOptionTextSelected
                ]}>
                  {option.label}
                </Text>
                {statusFilter === option.value && (
                  <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </BlurView>
      </View>
    </Modal>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
            style={styles.loadingIcon}
          >
            <ActivityIndicator size="large" color="white" />
          </LinearGradient>
          <Text style={styles.loadingText}>Loading your invoices...</Text>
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
          colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
          style={styles.headerIcon}
        >
          <Ionicons name="document-text" size={24} color="white" />
        </LinearGradient>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Invoice Management</Text>
          <Text style={styles.headerSubtitle}>Track payments and manage billing</Text>
        </View>
      </BlurView>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Stats Cards */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsContainer}
        >
          <StatCard
            title="Total"
            value={stats.total}
            icon="document-text"
            gradient={[ElaviewColors.info, '#2563eb']}
          />
          <StatCard
            title="Pending"
            value={stats.pending}
            icon="time"
            gradient={[ElaviewColors.warning, '#d97706']}
          />
          <StatCard
            title="Paid"
            value={stats.paid}
            icon="checkmark-circle"
            gradient={[ElaviewColors.success, '#059669']}
          />
          <StatCard
            title="Overdue"
            value={stats.overdue}
            icon="warning"
            gradient={[ElaviewColors.error, '#dc2626']}
          />
        </ScrollView>

        {/* Search and Filter */}
        <BlurView intensity={20} style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color={ElaviewColors.primary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search invoices..."
              placeholderTextColor={ElaviewColors.textSecondary}
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
          </View>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
          >
            <Ionicons name="filter" size={20} color={ElaviewColors.primary} />
          </TouchableOpacity>
        </BlurView>

        {/* Invoices List */}
        <View style={styles.invoicesContainer}>
          {filteredInvoices.length === 0 ? (
            <BlurView intensity={20} style={styles.emptyState}>
              <Ionicons name="document-text" size={48} color={ElaviewColors.textSecondary} />
              <Text style={styles.emptyStateTitle}>No invoices found</Text>
              <Text style={styles.emptyStateText}>
                {searchTerm || statusFilter !== 'all'
                  ? 'Try adjusting your filters.'
                  : 'Invoices will appear here automatically after bookings are approved.'}
              </Text>
            </BlurView>
          ) : (
            <FlatList
              data={filteredInvoices}
              renderItem={InvoiceItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.invoicesList}
            />
          )}
        </View>
      </ScrollView>

      <FilterModal />
      
      {/* Invoice Details Modal */}
      {/* <InvoiceDetailsModal
        visible={!!selectedInvoice}
        invoice={selectedInvoice}
        currentUser={currentUser}
        otherUser={selectedInvoice ? users[selectedInvoice.advertiser_id] || users[selectedInvoice.owner_id] : null}
        onClose={() => setSelectedInvoice(null)}
        onMarkPaid={handleMarkAsPaid}
        onPayOnline={(invoice) => {
          setSelectedInvoice(null);
          setInvoiceToPay(invoice);
        }}
      /> */}
      
      {/* Payment Modal */}
      {/* <MockPaymentModal
        visible={!!invoiceToPay}
        invoice={invoiceToPay}
        onClose={() => setInvoiceToPay(null)}
        onPaymentComplete={(paymentData) => {
          if (invoiceToPay) {
            const updatedInvoices = invoices.map(inv =>
              inv.id === invoiceToPay.id
                ? { 
                    ...inv, 
                    status: 'paid' as const, 
                    paid_date: new Date().toISOString().split('T')[0],
                    payment_method: paymentData.payment_method,
                    payment_reference: paymentData.payment_reference
                  }
                : inv
            );
            setInvoices(updatedInvoices);
            setInvoiceToPay(null);
          }
        }}
      /> */}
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
  },
  scrollView: {
    flex: 1,
  },
  statsContainer: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.lg,
    gap: ElaviewSpacing.md,
  },
  statCard: {
    width: 140,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statCardGradient: {
    padding: ElaviewSpacing.md,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  statTitle: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    gap: ElaviewSpacing.md,
  },
  searchInputContainer: {
    flex: 1,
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
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: ElaviewBorderRadius.md,
    backgroundColor: `${ElaviewColors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  invoicesContainer: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xl,
  },
  invoicesList: {
    gap: ElaviewSpacing.md,
  },
  invoiceCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  invoiceCardBlur: {
    overflow: 'hidden',
  },
  invoiceCardContent: {
    padding: ElaviewSpacing.md,
  },
  invoiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  invoiceIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 2,
  },
  invoiceUser: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  invoiceAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.success,
  },
  invoiceDueDate: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    backgroundColor: `${ElaviewColors.primary}10`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  markPaidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${ElaviewColors.success}20`,
    paddingVertical: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.md,
    gap: 6,
  },
  markPaidText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.success,
  },
  emptyState: {
    padding: ElaviewSpacing.xl,
    alignItems: 'center',
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.sm,
  },
  emptyStateText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModal: {
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    paddingTop: ElaviewSpacing.lg,
    paddingBottom: ElaviewSpacing.xl,
    maxHeight: '60%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingBottom: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  filterOptions: {
    paddingHorizontal: ElaviewSpacing.lg,
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: `${ElaviewColors.border}50`,
  },
  filterOptionSelected: {
    backgroundColor: `${ElaviewColors.primary}10`,
    marginHorizontal: -ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.md,
  },
  filterOptionText: {
    fontSize: 16,
    color: ElaviewColors.text,
  },
  filterOptionTextSelected: {
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
});