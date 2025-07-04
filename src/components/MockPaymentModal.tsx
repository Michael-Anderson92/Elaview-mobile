// File: src/components/MockPaymentModal.tsx
// Mobile-optimized mock payment modal with enhanced UX

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Vibration,
  Animated,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';

interface MockPaymentModalProps {
  invoice: {
    id: string;
    invoice_number: string;
    amount: number;
    tax_amount?: number;
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onPaymentComplete: (result: { payment_method: string; payment_reference: string }) => void;
}

const { width, height } = Dimensions.get('window');

export default function MockPaymentModal({
  invoice,
  isOpen,
  onClose,
  onPaymentComplete,
}: MockPaymentModalProps) {
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: '',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [slideAnim] = useState(new Animated.Value(height));
  const [scaleAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: height,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (!isProcessing) {
      setIsProcessing(false);
      setPaymentSuccess(false);
      setTransactionId('');
      setCardDetails({ number: '', expiry: '', cvv: '', name: '' });
      onClose();
    }
  };

  const handlePayment = async () => {
    // Validation
    if (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvv || !cardDetails.name) {
      Alert.alert('Error', 'Please fill in all card details');
      return;
    }

    Vibration.vibrate(50);
    setIsProcessing(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    const mockTransactionId = `TXN-${Date.now()}`;
    setTransactionId(mockTransactionId);
    setIsProcessing(false);
    setPaymentSuccess(true);

    // Vibrate on success
    Vibration.vibrate([100, 50, 100]);

    // Auto-close after success
    setTimeout(() => {
      onPaymentComplete({
        payment_method: 'stripe',
        payment_reference: mockTransactionId,
      });
      handleClose();
    }, 2000);
  };

  const formatCardNumber = (value: string) => {
    return value
      .replace(/\s/g, '')
      .replace(/(.{4})/g, '$1 ')
      .trim()
      .substring(0, 19);
  };

  const formatExpiry = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '$1/$2')
      .substring(0, 5);
  };

  const formatCVV = (value: string) => {
    return value.replace(/\D/g, '').substring(0, 3);
  };

  if (!invoice) return null;

  const totalAmount = invoice.amount + (invoice.tax_amount || 0);

  return (
    <Modal
      visible={isOpen}
      animationType="none"
      transparent={true}
      onRequestClose={handleClose}
    >
      <BlurView intensity={50} style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={handleClose}
          />
          
          <Animated.View
            style={[
              styles.modalContainer,
              {
                transform: [
                  { translateY: slideAnim },
                  { scale: scaleAnim },
                ],
              },
            ]}
          >
            <SafeAreaView style={styles.modalContent}>
              {/* Header */}
              <View style={styles.header}>
                <LinearGradient
                  colors={[ElaviewColors.primaryLight, ElaviewColors.primary] as [string, string]}
                  style={styles.headerGradient}
                >
                  <View style={styles.headerContent}>
                    <View style={styles.headerIcon}>
                      <Ionicons name="lock-closed" size={20} color="white" />
                    </View>
                    <View style={styles.headerText}>
                      <Text style={styles.headerTitle}>Secure Payment</Text>
                      <Text style={styles.headerSubtitle}>Powered by Elaview</Text>
                    </View>
                    <TouchableOpacity
                      onPress={handleClose}
                      style={styles.closeButton}
                      disabled={isProcessing}
                    >
                      <Ionicons name="close" size={24} color="white" />
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {paymentSuccess ? (
                  <View style={styles.successContainer}>
                    <View style={styles.successIconContainer}>
                      <LinearGradient
                        colors={['#10b981', '#059669'] as [string, string]}
                        style={styles.successIcon}
                      >
                        <Ionicons name="checkmark" size={40} color="white" />
                      </LinearGradient>
                    </View>
                    
                    <Text style={styles.successTitle}>Payment Successful!</Text>
                    <Text style={styles.successSubtitle}>
                      Transaction ID: {transactionId}
                    </Text>
                    
                    <View style={styles.successCard}>
                      <View style={styles.successCardContent}>
                        <Ionicons name="star" size={20} color="#10b981" />
                        <Text style={styles.successCardText}>
                          Payment processed successfully
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : (
                  <>
                    {/* Amount Display */}
                    <View style={styles.amountContainer}>
                      <LinearGradient
                        colors={[ElaviewColors.primaryLight + '20', ElaviewColors.primary + '20'] as [string, string]}
                        style={styles.amountCard}
                      >
                        <View style={styles.amountHeader}>
                          <Ionicons name="cash" size={20} color={ElaviewColors.primary} />
                          <Text style={styles.amountLabel}>Amount to Pay</Text>
                        </View>
                        <Text style={styles.amountValue}>
                          ${totalAmount.toLocaleString()}
                        </Text>
                        <View style={styles.invoiceInfo}>
                          <Text style={styles.invoiceNumber}>
                            Invoice: {invoice.invoice_number}
                          </Text>
                        </View>
                      </LinearGradient>
                    </View>

                    {/* Payment Form */}
                    <View style={styles.formContainer}>
                      <View style={styles.formHeader}>
                        <Ionicons name="card" size={20} color={ElaviewColors.text} />
                        <Text style={styles.formTitle}>Payment Details</Text>
                      </View>

                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Card Number</Text>
                        <TextInput
                          style={styles.input}
                          value={cardDetails.number}
                          onChangeText={(text) =>
                            setCardDetails(prev => ({
                              ...prev,
                              number: formatCardNumber(text)
                            }))
                          }
                          placeholder="0000 0000 0000 0000"
                          placeholderTextColor={ElaviewColors.textSecondary}
                          keyboardType="numeric"
                          maxLength={19}
                        />
                      </View>

                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Cardholder Name</Text>
                        <TextInput
                          style={styles.input}
                          value={cardDetails.name}
                          onChangeText={(text) =>
                            setCardDetails(prev => ({ ...prev, name: text }))
                          }
                          placeholder="John Doe"
                          placeholderTextColor={ElaviewColors.textSecondary}
                          autoCapitalize="words"
                        />
                      </View>

                      <View style={styles.inputRow}>
                        <View style={styles.inputHalf}>
                          <Text style={styles.inputLabel}>Expiry Date</Text>
                          <TextInput
                            style={styles.input}
                            value={cardDetails.expiry}
                            onChangeText={(text) =>
                              setCardDetails(prev => ({
                                ...prev,
                                expiry: formatExpiry(text)
                              }))
                            }
                            placeholder="MM/YY"
                            placeholderTextColor={ElaviewColors.textSecondary}
                            keyboardType="numeric"
                            maxLength={5}
                          />
                        </View>
                        <View style={styles.inputHalf}>
                          <Text style={styles.inputLabel}>CVV</Text>
                          <TextInput
                            style={styles.input}
                            value={cardDetails.cvv}
                            onChangeText={(text) =>
                              setCardDetails(prev => ({
                                ...prev,
                                cvv: formatCVV(text)
                              }))
                            }
                            placeholder="123"
                            placeholderTextColor={ElaviewColors.textSecondary}
                            keyboardType="numeric"
                            maxLength={3}
                            secureTextEntry
                          />
                        </View>
                      </View>
                    </View>

                    {/* Pay Button */}
                    <TouchableOpacity
                      style={[styles.payButton, isProcessing && styles.payButtonDisabled]}
                      onPress={handlePayment}
                      disabled={isProcessing}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                        style={styles.payButtonGradient}
                      >
                        <View style={styles.payButtonContent}>
                          {isProcessing ? (
                            <>
                              <Ionicons name="time" size={20} color="white" />
                              <Text style={styles.payButtonText}>Processing Payment...</Text>
                            </>
                          ) : (
                            <>
                              <Ionicons name="card" size={20} color="white" />
                              <Text style={styles.payButtonText}>
                                Pay ${totalAmount.toLocaleString()}
                              </Text>
                              <Ionicons name="sparkles" size={20} color="white" />
                            </>
                          )}
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>

                    {/* Security Notice */}
                    <View style={styles.securityNotice}>
                      <Ionicons name="shield-checkmark" size={16} color="#10b981" />
                      <Text style={styles.securityText}>
                        🔒 This is a secure, mock transaction for demonstration
                      </Text>
                    </View>
                  </>
                )}
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        </KeyboardAvoidingView>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: ElaviewColors.background,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    maxHeight: height * 0.9,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 12,
  },
  modalContent: {
    flex: 1,
  },
  header: {
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  headerGradient: {
    padding: ElaviewSpacing.lg,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: ElaviewSpacing.md,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flex: 1,
    padding: ElaviewSpacing.lg,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.xl,
  },
  successIconContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#10b981',
    marginBottom: ElaviewSpacing.sm,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.lg,
    textAlign: 'center',
  },
  successCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.md,
    width: '100%',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  successCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCardText: {
    fontSize: 16,
    color: '#166534',
    fontWeight: '600',
    marginLeft: ElaviewSpacing.sm,
  },
  amountContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  amountCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.primary + '20',
    alignItems: 'center',
  },
  amountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  amountLabel: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    fontWeight: '600',
    marginLeft: ElaviewSpacing.sm,
  },
  amountValue: {
    fontSize: 36,
    fontWeight: '700',
    color: ElaviewColors.primary,
    marginBottom: ElaviewSpacing.md,
  },
  invoiceInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.md,
  },
  invoiceNumber: {
    fontSize: 14,
    color: ElaviewColors.primary,
    fontWeight: '600',
  },
  formContainer: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.sm,
  },
  inputContainer: {
    marginBottom: ElaviewSpacing.md,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.sm,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minHeight: 50,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputHalf: {
    flex: 1,
    marginRight: ElaviewSpacing.sm,
  },
  payButton: {
    marginBottom: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  payButtonDisabled: {
    opacity: 0.7,
  },
  payButtonGradient: {
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    minHeight: 60,
    justifyContent: 'center',
  },
  payButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginHorizontal: ElaviewSpacing.sm,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0fdf4',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  securityText: {
    fontSize: 14,
    color: '#166534',
    fontWeight: '600',
    marginLeft: ElaviewSpacing.sm,
  },
});