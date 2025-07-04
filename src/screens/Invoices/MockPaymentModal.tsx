// File: src/screens/Invoices/InvoiceDetailsModal.tsx
// Mobile Invoice Details Modal for Elaview

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  status: string;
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

interface InvoiceDetailsModalProps {
  visible: boolean;
  invoice: Invoice | null;
  currentUser: User | null;
  otherUser: User | null;
  onClose: () => void;
  onMarkPaid: (invoice: Invoice) => void;
  onPayOnline: (invoice: Invoice) => void;
}

export default function InvoiceDetailsModal({
  visible,
  invoice,
  currentUser,
  otherUser,
  onClose,
  onMarkPaid,
  onPayOnline
}: InvoiceDetailsModalProps) {
  if (!invoice) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric',
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return { bg: `${ElaviewColors.success}20`, text: ElaviewColors.success };
      case 'sent':
        return { bg: `${ElaviewColors.info}20`, text: ElaviewColors.info };
      case 'viewed':
        return { bg: `${ElaviewColors.warning}20`, text: ElaviewColors.warning };
      case 'overdue':
        return { bg: `${ElaviewColors.error}20`, text: ElaviewColors.error };
      default:
        return { bg: `${ElaviewColors.textSecondary}20`, text: ElaviewColors.textSecondary };
    }
  };

  const statusColors = getStatusColor(invoice.status);
  const isOwner = currentUser?.id === invoice.owner_id;
  const canMarkPaid = isOwner && invoice.status !== 'paid';

  const handleMarkPaid = () => {
    Alert.alert(
      'Mark as Paid',
      'Are you sure you want to mark this invoice as paid?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark Paid', onPress: () => onMarkPaid(invoice) }
      ]
    );
  };

  const handlePayOnline = () => {
    Alert.alert(
      'Pay Online',
      'This will open the payment process for this invoice.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', onPress: () => onPayOnline(invoice) }
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <BlurView intensity={30} style={styles.header}>
          <View style={styles.headerContent}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
              style={styles.headerIcon}
            >
              <Ionicons name="document-text" size={24} color="white" />
            </LinearGradient>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Invoice Details</Text>
              <Text style={styles.headerSubtitle}>{invoice.invoice_number}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color={ElaviewColors.text} />
          </TouchableOpacity>
        </BlurView>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Status and Amount */}
          <BlurView intensity={20} style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
                <Text style={[styles.statusText, { color: statusColors.text }]}>
                  {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                </Text>
              </View>
              <Text style={styles.amount}>{formatCurrency(invoice.amount)}</Text>
            </View>
            
            <View style={styles.datesContainer}>
              <View style={styles.dateItem}>
                <Ionicons name="calendar" size={16} color={ElaviewColors.primary} />
                <Text style={styles.dateLabel}>Created</Text>
                <Text style={styles.dateValue}>{formatDate(invoice.created_date)}</Text>
              </View>
              <View style={styles.dateItem}>
                <Ionicons name="time" size={16} color={ElaviewColors.warning} />
                <Text style={styles.dateLabel}>Due Date</Text>
                <Text style={styles.dateValue}>{formatDate(invoice.due_date)}</Text>
              </View>
              {invoice.paid_date && (
                <View style={styles.dateItem}>
                  <Ionicons name="checkmark-circle" size={16} color={ElaviewColors.success} />
                  <Text style={styles.dateLabel}>Paid</Text>
                  <Text style={styles.dateValue}>{formatDate(invoice.paid_date)}</Text>
                </View>
              )}
            </View>
          </BlurView>

          {/* Parties Information */}
          <BlurView intensity={20} style={styles.partiesCard}>
            <Text style={styles.sectionTitle}>Invoice Parties</Text>
            
            <View style={styles.partyItem}>
              <View style={styles.partyIcon}>
                <Ionicons name="business" size={20} color={ElaviewColors.primary} />
              </View>
              <View style={styles.partyInfo}>
                <Text style={styles.partyLabel}>Space Owner</Text>
                <Text style={styles.partyName}>
                  {isOwner ? 'You' : otherUser?.full_name || 'Unknown'}
                </Text>
              </View>
            </View>

            <View style={styles.partyItem}>
              <View style={styles.partyIcon}>
                <Ionicons name="person" size={20} color={ElaviewColors.info} />
              </View>
              <View style={styles.partyInfo}>
                <Text style={styles.partyLabel}>Advertiser</Text>
                <Text style={styles.partyName}>
                  {!isOwner ? 'You' : otherUser?.full_name || 'Unknown'}
                </Text>
              </View>
            </View>
          </BlurView>

          {/* Payment Information */}
          {invoice.status === 'paid' && (
            <BlurView intensity={20} style={styles.paymentCard}>
              <Text style={styles.sectionTitle}>Payment Information</Text>
              
              <View style={styles.paymentItem}>
                <Ionicons name="card" size={16} color={ElaviewColors.success} />
                <Text style={styles.paymentLabel}>Method</Text>
                <Text style={styles.paymentValue}>
                  {invoice.payment_method || 'Not specified'}
                </Text>
              </View>

              {invoice.payment_reference && (
                <View style={styles.paymentItem}>
                  <Ionicons name="document-text" size={16} color={ElaviewColors.success} />
                  <Text style={styles.paymentLabel}>Reference</Text>
                  <Text style={styles.paymentValue}>{invoice.payment_reference}</Text>
                </View>
              )}
            </BlurView>
          )}

          {/* Invoice Details */}
          <BlurView intensity={20} style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>Invoice Details</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Invoice Number</Text>
              <Text style={styles.detailValue}>{invoice.invoice_number}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Booking ID</Text>
              <Text style={styles.detailValue}>{invoice.booking_id}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Amount</Text>
              <Text style={[styles.detailValue, styles.amountText]}>
                {formatCurrency(invoice.amount)}
              </Text>
            </View>
          </BlurView>
        </ScrollView>

        {/* Action Buttons */}
        {canMarkPaid && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.markPaidButton} onPress={handleMarkPaid}>
              <LinearGradient
                colors={[ElaviewColors.success, '#059669']}
                style={styles.actionButtonGradient}
              >
                <Ionicons name="checkmark-circle" size={20} color="white" />
                <Text style={styles.actionButtonText}>Mark as Paid</Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.payOnlineButton} onPress={handlePayOnline}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
                style={styles.actionButtonGradient}
              >
                <Ionicons name="card" size={20} color="white" />
                <Text style={styles.actionButtonText}>Pay Online</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingTop: ElaviewSpacing.lg,
    paddingBottom: ElaviewSpacing.md,
    overflow: 'hidden',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${ElaviewColors.textSecondary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: ElaviewSpacing.md,
  },
  statusCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.md,
    overflow: 'hidden',
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  amount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ElaviewColors.success,
  },
  datesContainer: {
    gap: ElaviewSpacing.md,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
  },
  dateLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    minWidth: 60,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  partiesCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.md,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  partyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  partyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${ElaviewColors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  partyInfo: {
    flex: 1,
  },
  partyLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 2,
  },
  partyName: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  paymentCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.md,
    overflow: 'hidden',
  },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
    gap: ElaviewSpacing.sm,
  },
  paymentLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    minWidth: 80,
  },
  paymentValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
    flex: 1,
  },
  detailsCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.xl,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: `${ElaviewColors.border}30`,
  },
  detailLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  amountText: {
    color: ElaviewColors.success,
    fontSize: 16,
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.lg,
    gap: ElaviewSpacing.md,
  },
  markPaidButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    shadowColor: ElaviewColors.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  payOnlineButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ElaviewSpacing.md,
    gap: ElaviewSpacing.sm,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});