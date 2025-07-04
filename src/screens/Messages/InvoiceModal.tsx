import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Dimensions,
  TextInput,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewGradients } from '../../constants/design';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  due_date: string;
  status: string;
  notes?: string;
  created_date: string;
  owner_id: string;
  advertiser_id: string;
}

interface Booking {
  id: string;
  start_date: string;
  end_date: string;
  total_amount: number;
}

interface AdvertisingSpace {
  id: string;
  title: string;
  description?: string;
}

interface User {
  id: string;
  full_name: string;
  profile_image?: string;
}

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMarkPaid: (invoiceId: string, paymentData: any) => Promise<void>;
  onPayOnline: (invoice: Invoice) => void;
  invoice: Invoice;
  booking: Booking;
  space: AdvertisingSpace;
  otherUser: User;
  currentUser: User;
}

export default function InvoiceModal({
  isOpen,
  onClose,
  onMarkPaid,
  onPayOnline,
  invoice,
  booking,
  space,
  otherUser,
  currentUser
}: InvoiceModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentReference, setPaymentReference] = useState('');

  const isOwner = invoice.owner_id === currentUser.id;
  const isAdvertiser = invoice.advertiser_id === currentUser.id;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return '#10B981';
      case 'sent':
        return '#F59E0B';
      case 'overdue':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'checkmark-circle';
      case 'sent':
        return 'time';
      case 'overdue':
        return 'warning';
      default:
        return 'document-text';
    }
  };

  const handleMarkAsPaid = async () => {
    if (!paymentMethod || !paymentReference) {
      Alert.alert('Error', 'Please fill in all payment details');
      return;
    }

    setIsProcessing(true);
    try {
      await onMarkPaid(invoice.id, {
        payment_method: paymentMethod,
        payment_reference: paymentReference
      });
      setShowPaymentForm(false);
      setPaymentMethod('');
      setPaymentReference('');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to mark invoice as paid');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayOnline = () => {
    onPayOnline(invoice);
  };

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <BlurView intensity={100} style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color={ElaviewColors.text} />
          </TouchableOpacity>
          
          <View style={styles.headerTitle}>
            <LinearGradient
              colors={ElaviewGradients.primary}
              style={styles.headerIcon}
            >
              <MaterialIcons name="receipt" size={24} color="white" />
            </LinearGradient>
            <Text style={styles.headerTitleText}>Invoice Details</Text>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Invoice Info Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Invoice #{invoice.invoice_number}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(invoice.status) }]}>
                <Ionicons 
                  name={getStatusIcon(invoice.status)} 
                  size={16} 
                  color="white" 
                  style={styles.statusIcon}
                />
                <Text style={styles.statusText}>{invoice.status.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Amount Due</Text>
              <Text style={styles.amountValue}>{formatCurrency(invoice.amount)}</Text>
            </View>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Issue Date</Text>
                <Text style={styles.detailValue}>{formatDate(invoice.created_date)}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Due Date</Text>
                <Text style={[
                  styles.detailValue,
                  new Date(invoice.due_date) < new Date() && invoice.status !== 'paid' && styles.overdue
                ]}>
                  {formatDate(invoice.due_date)}
                </Text>
              </View>
            </View>

            {invoice.notes && (
              <View style={styles.notesSection}>
                <Text style={styles.notesLabel}>Notes</Text>
                <Text style={styles.notesText}>{invoice.notes}</Text>
              </View>
            )}
          </View>

          {/* Booking Details Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Campaign Details</Text>
            
            <View style={styles.campaignInfo}>
              <View style={styles.campaignItem}>
                <Ionicons name="location" size={20} color={ElaviewColors.primary} />
                <Text style={styles.campaignText}>{space.title}</Text>
              </View>
              
              <View style={styles.campaignItem}>
                <Ionicons name="calendar" size={20} color={ElaviewColors.primary} />
                <Text style={styles.campaignText}>
                  {formatDate(booking.start_date)} - {formatDate(booking.end_date)}
                </Text>
              </View>
              
              <View style={styles.campaignItem}>
                <Ionicons name="cash" size={20} color={ElaviewColors.primary} />
                <Text style={styles.campaignText}>
                  Campaign Total: {formatCurrency(booking.total_amount)}
                </Text>
              </View>
            </View>

            {space.description && (
              <View style={styles.descriptionSection}>
                <Text style={styles.descriptionLabel}>Space Description</Text>
                <Text style={styles.descriptionText}>{space.description}</Text>
              </View>
            )}
          </View>

          {/* User Info Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isOwner ? 'Billed To' : 'Property Owner'}
            </Text>
            
            <View style={styles.userInfo}>
              <View style={styles.userAvatar}>
                <Text style={styles.userInitials}>
                  {otherUser.full_name.split(' ').map(n => n[0]).join('')}
                </Text>
              </View>
              <View style={styles.userDetails}>
                <Text style={styles.userName}>{otherUser.full_name}</Text>
                <Text style={styles.userRole}>
                  {isOwner ? 'Advertiser' : 'Property Owner'}
                </Text>
              </View>
            </View>
          </View>

          {/* Payment Form */}
          {showPaymentForm && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Mark as Paid</Text>
              
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Payment Method</Text>
                <View style={styles.paymentMethods}>
                  {['Bank Transfer', 'Credit Card', 'PayPal', 'Check', 'Cash'].map((method) => (
                    <TouchableOpacity
                      key={method}
                      style={[
                        styles.paymentMethodOption,
                        paymentMethod === method && styles.paymentMethodSelected
                      ]}
                      onPress={() => setPaymentMethod(method)}
                    >
                      <Text style={[
                        styles.paymentMethodText,
                        paymentMethod === method && styles.paymentMethodTextSelected
                      ]}>
                        {method}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Payment Reference</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Transaction ID, check number, etc."
                    placeholderTextColor={ElaviewColors.textSecondary}
                    value={paymentReference}
                    onChangeText={setPaymentReference}
                  />
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actions}>
          {invoice.status !== 'paid' && (
            <>
              {isAdvertiser && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handlePayOnline}
                >
                  <LinearGradient
                    colors={ElaviewGradients.primary}
                    style={styles.actionButtonGradient}
                  >
                    <Ionicons name="card" size={20} color="white" />
                    <Text style={styles.actionButtonText}>Pay Online</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}

              {isOwner && (
                <>
                  {!showPaymentForm ? (
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => setShowPaymentForm(true)}
                    >
                      <LinearGradient
                        colors={['#10B981', '#059669']}
                        style={styles.actionButtonGradient}
                      >
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                        <Text style={styles.actionButtonText}>Mark as Paid</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.paymentActions}>
                      <TouchableOpacity
                        style={[styles.actionButton, styles.cancelButton]}
                        onPress={() => {
                          setShowPaymentForm(false);
                          setPaymentMethod('');
                          setPaymentReference('');
                        }}
                      >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity
                        style={[styles.actionButton, styles.confirmButton]}
                        onPress={handleMarkAsPaid}
                        disabled={isProcessing || !paymentMethod || !paymentReference}
                      >
                        <LinearGradient
                          colors={isProcessing || !paymentMethod || !paymentReference ? 
                            ['#ccc', '#ccc'] : ['#10B981', '#059669']}
                          style={styles.actionButtonGradient}
                        >
                          {isProcessing ? (
                            <ActivityIndicator size="small" color="white" />
                          ) : (
                            <>
                              <Ionicons name="checkmark" size={20} color="white" />
                              <Text style={styles.actionButtonText}>Confirm Payment</Text>
                            </>
                          )}
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              )}
            </>
          )}
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  
  // Header
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  closeButton: {
    marginRight: 16,
  },
  headerTitle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  headerTitleText: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },

  // Content
  content: {
    flex: 1,
    padding: 20,
  },

  // Cards
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  cardHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },

  // Status Badge
  statusBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusIcon: {
    marginRight: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold' as const,
    color: 'white',
  },

  // Amount Section
  amountSection: {
    alignItems: 'center' as const,
    marginBottom: 20,
    padding: 16,
    backgroundColor: 'rgba(229, 116, 188, 0.05)',
    borderRadius: 12,
  },
  amountLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: 'bold' as const,
    color: ElaviewColors.primary,
  },

  // Details Grid
  detailsGrid: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 16,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
    fontWeight: '500' as const,
  },
  detailValue: {
    fontSize: 14,
    color: ElaviewColors.text,
    fontWeight: '600' as const,
  },
  overdue: {
    color: '#EF4444',
  },

  // Notes Section
  notesSection: {
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(107, 114, 128, 0.05)',
    borderRadius: 8,
  },
  notesLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
    fontWeight: '500' as const,
  },
  notesText: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
  },

  // Campaign Info
  campaignInfo: {
    gap: 12,
  },
  campaignItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  campaignText: {
    fontSize: 14,
    color: ElaviewColors.text,
    flex: 1,
  },

  // Description Section
  descriptionSection: {
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(229, 116, 188, 0.05)',
    borderRadius: 8,
  },
  descriptionLabel: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
    fontWeight: '500' as const,
  },
  descriptionText: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
  },

  // User Info
  userInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ElaviewColors.primary,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  userInitials: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: 'white',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: ElaviewColors.text,
  },
  userRole: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },

  // Form
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: ElaviewColors.text,
    marginBottom: 8,
  },
  paymentMethods: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  paymentMethodOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    backgroundColor: 'white',
  },
  paymentMethodSelected: {
    borderColor: ElaviewColors.primary,
    backgroundColor: 'rgba(229, 116, 188, 0.1)',
  },
  paymentMethodText: {
    fontSize: 14,
    color: ElaviewColors.text,
  },
  paymentMethodTextSelected: {
    color: ElaviewColors.primary,
    fontWeight: '600' as const,
  },
  inputContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  textInput: {
    padding: 16,
    fontSize: 16,
    color: ElaviewColors.text,
  },

  // Actions
  actions: {
    padding: 20,
    paddingBottom: 40,
  },
  actionButton: {
    marginBottom: 12,
  },
  actionButtonGradient: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: 'white',
  },
  paymentActions: {
    flexDirection: 'row' as const,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'rgba(107, 114, 128, 0.1)',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center' as const,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: ElaviewColors.textSecondary,
  },
  confirmButton: {
    flex: 2,
  },
});