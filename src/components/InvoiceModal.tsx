// File: src/components/InvoiceModal.tsx
// Mobile-optimized invoice display and payment management modal

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../constants/design';
import { User as UserEntity, MessageService } from '../entities/all';

interface InvoiceModalProps {
  invoice: any;
  isOpen: boolean;
  onClose: () => void;
  onMarkPaid: (invoiceId: string, paymentData: PaymentData) => Promise<void>;
  onPayOnline: (invoice: any) => void;
  currentUser: any;
  booking: any;
  space: any;
  otherUser: any;
}

interface PaymentData {
  payment_method: string;
  payment_reference: string;
}

const paymentMethods = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'check', label: 'Check' },
  { value: 'paypal', label: 'PayPal' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'other', label: 'Other' },
];

export default function InvoiceModal({
  invoice,
  isOpen,
  onClose,
  onMarkPaid,
  onPayOnline,
  currentUser,
  booking,
  space,
  otherUser
}: InvoiceModalProps) {
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showPaymentMethodPicker, setShowPaymentMethodPicker] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentData>({
    payment_method: '',
    payment_reference: ''
  });

  if (!invoice) return null;

  const canMarkPaid = invoice.advertiser_id === currentUser?.id && invoice.status !== 'paid';
  const canPayOnline = invoice.advertiser_id === currentUser?.id && invoice.status !== 'paid';
  const isMyInvoice = invoice.owner_id === currentUser?.id;

  const handleMarkPaid = async () => {
    if (!paymentData.payment_method.trim()) {
      Alert.alert('Validation Error', 'Please select a payment method.');
      return;
    }

    setIsProcessing(true);
    try {
      await onMarkPaid(invoice.id, paymentData);
      
      // Create system message for manual payment marking
      await MessageService.create({
        sender_id: invoice.advertiser_id,
        recipient_id: invoice.owner_id,
        content: `✅ Payment Marked as Paid: $${invoice.amount.toLocaleString()}\n\nInvoice: ${invoice.invoice_number}\nPayment Method: ${paymentData.payment_method}\nReference: ${paymentData.payment_reference}\n\nMarked as paid by ${currentUser.full_name}`,
        message_type: 'payment_received',
        booking_id: booking?.id,
        space_id: space?.id,
        system_data: {
          campaign_name: booking?.campaign_name,
          amount: invoice.amount,
          payment_method: paymentData.payment_method,
          payment_reference: paymentData.payment_reference,
          invoice_number: invoice.invoice_number
        }
      });
      
      Alert.alert('Success', 'Payment has been marked as paid successfully.');
      setShowPaymentForm(false);
      setPaymentData({ payment_method: '', payment_reference: '' });
    } catch (error) {
      console.error('Error marking payment:', error);
      Alert.alert('Error', 'Failed to mark payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const shareInvoice = async () => {
    const invoiceContent = `
ELAVIEW INVOICE ${invoice.invoice_number}

From: ${isMyInvoice ? currentUser?.full_name : otherUser?.full_name}
To: ${isMyInvoice ? otherUser?.full_name : currentUser?.full_name}

Space: ${space?.title}
Location: ${space?.location?.address}

Campaign Period: ${format(new Date(booking?.start_date), 'MMM d, yyyy')} - ${format(new Date(booking?.end_date), 'MMM d, yyyy')}

Amount: $${invoice.amount.toLocaleString()}
Due Date: ${format(new Date(invoice.due_date), 'MMM d, yyyy')}

Status: ${invoice.status}
${invoice.paid_date ? `Paid Date: ${format(new Date(invoice.paid_date), 'MMM d, yyyy')}` : ''}
${invoice.payment_method ? `Payment Method: ${invoice.payment_method}` : ''}
${invoice.payment_reference ? `Reference: ${invoice.payment_reference}` : ''}

Notes: ${invoice.notes || 'N/A'}
    `;

    try {
      await Share.share({
        message: invoiceContent,
        title: `Invoice ${invoice.invoice_number}`,
      });
    } catch (error) {
      console.error('Error sharing invoice:', error);
      Alert.alert('Error', 'Failed to share invoice.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return ElaviewColors.success;
      case 'overdue':
        return ElaviewColors.error;
      default:
        return ElaviewColors.warning;
    }
  };

  const getStatusBackgroundColor = (status: string) => {
    switch (status) {
      case 'paid':
        return `${ElaviewColors.success}20`;
      case 'overdue':
        return `${ElaviewColors.error}20`;
      default:
        return `${ElaviewColors.warning}20`;
    }
  };

  const renderPaymentMethodPicker = () => (
    <Modal
      visible={showPaymentMethodPicker}
      animationType="slide"
      transparent
    >
      <View style={styles.pickerOverlay}>
        <BlurView intensity={95} style={styles.pickerContainer}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Select Payment Method</Text>
            <TouchableOpacity onPress={() => setShowPaymentMethodPicker(false)}>
              <Ionicons name="close" size={24} color={ElaviewColors.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.pickerOptions}>
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method.value}
                style={[
                  styles.pickerOption,
                  paymentData.payment_method === method.value && styles.pickerOptionSelected
                ]}
                onPress={() => {
                  setPaymentData(prev => ({ ...prev, payment_method: method.value }));
                  setShowPaymentMethodPicker(false);
                }}
              >
                <Text style={[
                  styles.pickerOptionText,
                  paymentData.payment_method === method.value && styles.pickerOptionTextSelected
                ]}>
                  {method.label}
                </Text>
                {paymentData.payment_method === method.value && (
                  <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </BlurView>
      </View>
    </Modal>
  );

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.background}>
          
          {/* Header */}
          <BlurView intensity={95} style={styles.header}>
            <View style={styles.headerContent}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={ElaviewColors.text} />
              </TouchableOpacity>
              <View style={styles.headerTitleContainer}>
                <LinearGradient colors={['#3b82f6', '#06b6d4'] as [string, string]} style={styles.headerIcon}>
                  <Ionicons name="document-text" size={20} color="white" />
                </LinearGradient>
                <View style={styles.headerTextContainer}>
                  <Text style={styles.headerTitle}>Invoice {invoice.invoice_number}</Text>
                  <Text style={styles.headerSubtitle}>Elaview Advertising Services</Text>
                </View>
              </View>
            </View>
          </BlurView>

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >

            {/* Status and User Info */}
            <BlurView intensity={95} style={styles.card}>
              <View style={styles.statusUserContainer}>
                <View style={styles.userInfo}>
                  <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.userIcon}>
                    <Ionicons name="person" size={20} color="white" />
                  </LinearGradient>
                  <View style={styles.userDetails}>
                    <Text style={styles.userLabel}>
                      {isMyInvoice ? 'Invoice To:' : 'Invoice From:'}
                    </Text>
                    <Text style={styles.userName}>{otherUser?.full_name}</Text>
                    <Text style={styles.userEmail}>{otherUser?.email}</Text>
                  </View>
                </View>
                
                <View style={styles.statusContainer}>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusBackgroundColor(invoice.status) }
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: getStatusColor(invoice.status) }
                    ]}>
                      {invoice.status.toUpperCase()}
                    </Text>
                  </View>
                  {invoice.status === 'overdue' && (
                    <View style={styles.overdueWarning}>
                      <Ionicons name="warning" size={16} color={ElaviewColors.error} />
                      <Text style={styles.overdueText}>Payment Overdue</Text>
                    </View>
                  )}
                </View>
              </View>
            </BlurView>

            {/* Space and Campaign Details */}
            <View style={styles.row}>
              <BlurView intensity={95} style={[styles.card, styles.halfCard]}>
                <View style={styles.cardHeader}>
                  <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.cardIcon}>
                    <Ionicons name="business" size={16} color="white" />
                  </LinearGradient>
                  <Text style={styles.cardTitle}>Advertising Space</Text>
                </View>
                <Text style={styles.spaceTitle}>{space?.title}</Text>
                <View style={styles.locationContainer}>
                  <Ionicons name="location" size={14} color={ElaviewColors.success} />
                  <Text style={styles.locationText}>{space?.location?.address}</Text>
                </View>
              </BlurView>

              <BlurView intensity={95} style={[styles.card, styles.halfCard]}>
                <View style={styles.cardHeader}>
                  <LinearGradient colors={ElaviewGradients.info as [string, string]} style={styles.cardIcon}>
                    <Ionicons name="radio-button-on" size={16} color="white" />
                  </LinearGradient>
                  <Text style={styles.cardTitle}>Campaign Details</Text>
                </View>
                <Text style={styles.campaignTitle}>
                  {booking?.campaign_name || 'Campaign'}
                </Text>
                <View style={styles.dateContainer}>
                  <Ionicons name="calendar" size={14} color={ElaviewColors.info} />
                  <Text style={styles.dateText}>
                    {format(new Date(booking?.start_date), 'MMM d')} - {format(new Date(booking?.end_date), 'MMM d, yyyy')}
                  </Text>
                </View>
              </BlurView>
            </View>

            {/* Amount and Dates */}
            <BlurView intensity={95} style={styles.card}>
              <View style={styles.amountDatesContainer}>
                <View style={styles.amountSection}>
                  <View style={styles.cardHeader}>
                    <LinearGradient colors={ElaviewGradients.warning as [string, string]} style={styles.cardIcon}>
                      <Ionicons name="cash" size={16} color="white" />
                    </LinearGradient>
                    <Text style={styles.cardTitle}>Amount Due</Text>
                  </View>
                  <Text style={styles.amountValue}>${invoice.amount.toLocaleString()}</Text>
                  {invoice.tax_amount > 0 && (
                    <Text style={styles.taxText}>Tax: ${invoice.tax_amount.toLocaleString()}</Text>
                  )}
                  <View style={styles.totalContainer}>
                    <Text style={styles.totalText}>
                      Total: ${((invoice.amount || 0) + (invoice.tax_amount || 0)).toLocaleString()}
                    </Text>
                  </View>
                </View>

                <View style={styles.datesSection}>
                  <View style={styles.cardHeader}>
                    <LinearGradient colors={ElaviewGradients.warning as [string, string]} style={styles.cardIcon}>
                      <Ionicons name="calendar" size={16} color="white" />
                    </LinearGradient>
                    <Text style={styles.cardTitle}>Important Dates</Text>
                  </View>
                  <View style={styles.dateItem}>
                    <Text style={styles.dateLabel}>Due Date:</Text>
                    <Text style={styles.dateValue}>
                      {format(new Date(invoice.due_date), 'MMM d, yyyy')}
                    </Text>
                  </View>
                  {invoice.paid_date && (
                    <View style={styles.dateItem}>
                      <Text style={styles.dateLabel}>Paid Date:</Text>
                      <Text style={styles.dateValue}>
                        {format(new Date(invoice.paid_date), 'MMM d, yyyy')}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </BlurView>

            {/* Payment Information */}
            {invoice.status === 'paid' && (
              <BlurView intensity={95} style={styles.card}>
                <View style={styles.cardHeader}>
                  <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.cardIcon}>
                    <Ionicons name="checkmark-circle" size={16} color="white" />
                  </LinearGradient>
                  <Text style={styles.cardTitle}>Payment Information</Text>
                </View>
                <View style={styles.paymentInfoContainer}>
                  <View style={styles.paymentInfoItem}>
                    <Text style={styles.paymentInfoLabel}>Method:</Text>
                    <Text style={styles.paymentInfoValue}>{invoice.payment_method}</Text>
                  </View>
                  {invoice.payment_reference && (
                    <View style={styles.paymentInfoItem}>
                      <Text style={styles.paymentInfoLabel}>Reference:</Text>
                      <Text style={styles.paymentInfoValue}>{invoice.payment_reference}</Text>
                    </View>
                  )}
                </View>
              </BlurView>
            )}

            {/* Notes */}
            {invoice.notes && (
              <BlurView intensity={95} style={styles.card}>
                <View style={styles.cardHeader}>
                  <LinearGradient colors={['#6b7280', '#9ca3af'] as [string, string]} style={styles.cardIcon}>
                    <Ionicons name="document" size={16} color="white" />
                  </LinearGradient>
                  <Text style={styles.cardTitle}>Notes</Text>
                </View>
                <Text style={styles.notesText}>{invoice.notes}</Text>
              </BlurView>
            )}

            {/* Payment Form */}
            {showPaymentForm && (
              <BlurView intensity={95} style={styles.card}>
                <View style={styles.cardHeader}>
                  <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.cardIcon}>
                    <Ionicons name="card" size={16} color="white" />
                  </LinearGradient>
                  <Text style={styles.cardTitle}>Mark as Paid</Text>
                </View>
                
                <View style={styles.formContainer}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Payment Method *</Text>
                    <TouchableOpacity
                      style={styles.selector}
                      onPress={() => setShowPaymentMethodPicker(true)}
                    >
                      <Text style={[
                        styles.selectorText,
                        !paymentData.payment_method && styles.placeholderText
                      ]}>
                        {paymentData.payment_method ? 
                          paymentMethods.find(m => m.value === paymentData.payment_method)?.label :
                          'Select payment method'
                        }
                      </Text>
                      <Ionicons name="chevron-down" size={20} color={ElaviewColors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Payment Reference/Transaction ID</Text>
                    <TextInput
                      style={styles.input}
                      value={paymentData.payment_reference}
                      onChangeText={(text) => setPaymentData(prev => ({ ...prev, payment_reference: text }))}
                      placeholder="Transaction ID, check number, etc."
                      placeholderTextColor={ElaviewColors.textLight}
                    />
                  </View>

                  <View style={styles.formActions}>
                    <TouchableOpacity 
                      style={styles.cancelButton}
                      onPress={() => setShowPaymentForm(false)}
                      disabled={isProcessing}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.confirmButton, isProcessing && styles.confirmButtonDisabled]}
                      onPress={handleMarkPaid}
                      disabled={isProcessing}
                    >
                      <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.confirmButtonGradient}>
                        {isProcessing ? (
                          <>
                            <ActivityIndicator size="small" color="white" style={styles.buttonIcon} />
                            <Text style={styles.confirmButtonText}>Processing...</Text>
                          </>
                        ) : (
                          <>
                            <Ionicons name="checkmark" size={20} color="white" style={styles.buttonIcon} />
                            <Text style={styles.confirmButtonText}>Confirm Payment</Text>
                          </>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              </BlurView>
            )}

            {/* Action Buttons */}
            <View style={styles.actionsContainer}>
              <TouchableOpacity style={styles.shareButton} onPress={shareInvoice}>
                <View style={styles.shareButtonContent}>
                  <Ionicons name="share" size={20} color={ElaviewColors.textSecondary} />
                  <Text style={styles.shareButtonText}>Share Invoice</Text>
                </View>
              </TouchableOpacity>
              
              <View style={styles.primaryActions}>
                {canPayOnline && (
                  <TouchableOpacity style={styles.payOnlineButton} onPress={() => onPayOnline(invoice)}>
                    <LinearGradient colors={['#3b82f6', '#06b6d4'] as [string, string]} style={styles.actionButtonGradient}>
                      <Ionicons name="card" size={20} color="white" />
                      <Text style={styles.actionButtonText}>Pay Online</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
                
                {canMarkPaid && !showPaymentForm && (
                  <TouchableOpacity style={styles.markPaidButton} onPress={() => setShowPaymentForm(true)}>
                    <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.actionButtonGradient}>
                      <Ionicons name="cash" size={20} color="white" />
                      <Text style={styles.actionButtonText}>Mark as Paid</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            </View>

          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
      
      {renderPaymentMethodPicker()}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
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
  closeButton: {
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xxl,
  },
  card: {
    padding: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.small,
  },
  row: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  halfCard: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  cardIcon: {
    width: 24,
    height: 24,
    borderRadius: ElaviewBorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.sm,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  statusUserContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: ElaviewSpacing.md,
  },
  userIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  userDetails: {
    flex: 1,
  },
  userLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  userEmail: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.full,
    marginBottom: ElaviewSpacing.sm,
  },
  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  overdueWarning: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overdueText: {
    fontSize: 12,
    color: ElaviewColors.error,
    fontWeight: '600',
    marginLeft: ElaviewSpacing.xs,
  },
  spaceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.xs,
    flex: 1,
  },
  campaignTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.xs,
  },
  amountDatesContainer: {
    flexDirection: 'row',
    gap: ElaviewSpacing.lg,
  },
  amountSection: {
    flex: 1,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: ElaviewColors.success,
    marginBottom: ElaviewSpacing.sm,
  },
  taxText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.md,
  },
  totalContainer: {
    backgroundColor: `${ElaviewColors.success}20`,
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
  },
  totalText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.success,
  },
  datesSection: {
    flex: 1,
  },
  dateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.info}15`,
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.sm,
  },
  dateLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  paymentInfoContainer: {
    gap: ElaviewSpacing.sm,
  },
  paymentInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: `${ElaviewColors.success}15`,
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
  },
  paymentInfoLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  paymentInfoValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  notesText: {
    fontSize: 16,
    color: ElaviewColors.text,
    lineHeight: 24,
  },
  formContainer: {
    gap: ElaviewSpacing.lg,
  },
  inputGroup: {
    gap: ElaviewSpacing.sm,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
  },
  selector: {
    backgroundColor: `${ElaviewColors.surface}70`,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectorText: {
    fontSize: 16,
    color: ElaviewColors.text,
    flex: 1,
  },
  placeholderText: {
    color: ElaviewColors.textLight,
  },
  input: {
    backgroundColor: `${ElaviewColors.surface}70`,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
  },
  formActions: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
  },
  confirmButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  confirmButtonDisabled: {
    opacity: 0.7,
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  buttonIcon: {
    marginRight: ElaviewSpacing.xs,
  },
  actionsContainer: {
    gap: ElaviewSpacing.md,
    marginTop: ElaviewSpacing.lg,
  },
  shareButton: {
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  shareButtonContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.sm,
  },
  primaryActions: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  payOnlineButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  markPaidButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: ElaviewSpacing.sm,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerContainer: {
    backgroundColor: ElaviewColors.surface,
    borderTopLeftRadius: ElaviewBorderRadius.lg,
    borderTopRightRadius: ElaviewBorderRadius.lg,
    maxHeight: '70%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  pickerOptions: {
    maxHeight: 300,
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  pickerOptionSelected: {
    backgroundColor: `${ElaviewColors.primary}20`,
  },
  pickerOptionText: {
    fontSize: 16,
    color: ElaviewColors.text,
    flex: 1,
  },
  pickerOptionTextSelected: {
    color: ElaviewColors.primary,
    fontWeight: '600',
  },
});