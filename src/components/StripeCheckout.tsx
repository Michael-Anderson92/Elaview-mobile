// File: src/components/StripeCheckout.tsx
// Mobile-optimized Stripe payment integration

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CardField, useStripe, StripeProvider } from '@stripe/stripe-react-native';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';

// Types
interface PaymentSettings {
  id: string;
  stripe_publishable_key: string;
  is_enabled: boolean;
  environment: 'test' | 'live';
}

interface CustomerInfo {
  name: string;
  email: string;
  address?: {
    line1: string;
    city: string;
    state: string;
    postal_code: string;
    country?: string;
  };
}

interface PaymentResult {
  paymentMethod: any;
  paymentIntent: {
    id: string;
    status: string;
    amount: number;
    currency: string;
    created: number;
  };
  customer: CustomerInfo;
}

interface StripeCheckoutProps {
  amount: number;
  onSuccess: (result: PaymentResult) => void;
  onError: (error: Error) => void;
  customerInfo?: CustomerInfo;
  description?: string;
  isOpen?: boolean;
  onClose: () => void;
}

const { width, height } = Dimensions.get('window');

// Mock PaymentSettings class for demo
class PaymentSettings {
  static async list(): Promise<PaymentSettings[]> {
    // In real app, this would fetch from your API
    return [
      {
        id: '1',
        stripe_publishable_key: 'pk_test_51234567890abcdef', // Replace with your test key
        is_enabled: true,
        environment: 'test',
      },
    ];
  }
}

const CheckoutForm = ({
  amount,
  onSuccess,
  onError,
  customerInfo,
  description,
  onClose,
}: {
  amount: number;
  onSuccess: (result: PaymentResult) => void;
  onError: (error: Error) => void;
  customerInfo: CustomerInfo;
  description: string;
  onClose: () => void;
}) => {
  const { createPaymentMethod, confirmPayment } = useStripe();
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardDetails, setCardDetails] = useState<any>(null);

  const handlePayment = async () => {
    if (!cardComplete || !cardDetails) {
      Alert.alert('Error', 'Please complete your card information');
      return;
    }

    setIsProcessing(true);

    try {
      // Create payment method
      const { paymentMethod, error: paymentMethodError } = await createPaymentMethod({
        paymentMethodType: 'Card',
        paymentMethodData: {
          billingDetails: {
            name: customerInfo.name,
            email: customerInfo.email,
            address: customerInfo.address ? {
              line1: customerInfo.address.line1,
              city: customerInfo.address.city,
              state: customerInfo.address.state,
              postalCode: customerInfo.address.postal_code,
              country: customerInfo.address.country || 'US',
            } : undefined,
          },
        },
      });

      if (paymentMethodError) {
        throw new Error(paymentMethodError.message);
      }

      // For demo purposes, simulate a successful payment
      // In production, you'd create a payment intent on your backend
      await new Promise(resolve => setTimeout(resolve, 2000));

      const mockPaymentResult: PaymentResult = {
        paymentMethod: paymentMethod,
        paymentIntent: {
          id: `pi_${Date.now()}`,
          status: 'succeeded',
          amount: amount * 100, // Stripe uses cents
          currency: 'usd',
          created: Math.floor(Date.now() / 1000),
        },
        customer: customerInfo,
      };

      onSuccess(mockPaymentResult);
      onClose();
    } catch (err: any) {
      console.error('Payment error:', err);
      Alert.alert('Payment Error', err.message || 'An error occurred while processing your payment.');
      onError(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCardChange = (details: any) => {
    setCardComplete(details.complete);
    setCardDetails(details);
  };

  return (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.formContent}>
        {/* Header */}
        <View style={styles.formHeader}>
          <View style={styles.headerIconContainer}>
            <Ionicons name="card" size={24} color={ElaviewColors.primary} />
          </View>
          <Text style={styles.formTitle}>Payment Information</Text>
        </View>

        {/* Card Input */}
        <View style={styles.cardContainer}>
          <CardField
            postalCodeEnabled={true}
            placeholders={{
              number: '4242 4242 4242 4242',
              expiration: 'MM/YY',
              cvc: 'CVC',
              postalCode: '12345',
            }}
            cardStyle={{
              backgroundColor: '#FFFFFF',
              textColor: '#000000',
              fontSize: 16,
              placeholderColor: '#999999',
              borderRadius: 12,
            }}
            style={styles.cardField}
            onCardChange={handleCardChange}
          />
        </View>

        {/* Amount Display */}
        <View style={styles.amountContainer}>
          <LinearGradient
            colors={['#10b981', '#059669'] as [string, string]}
            style={styles.amountCard}
          >
            <View style={styles.amountContent}>
              <Text style={styles.amountLabel}>Total Amount:</Text>
              <Text style={styles.amountValue}>${amount.toLocaleString()}</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Pay Button */}
        <TouchableOpacity
          style={[styles.payButton, (!cardComplete || isProcessing) && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={!cardComplete || isProcessing}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
            style={styles.payButtonGradient}
          >
            <View style={styles.payButtonContent}>
              {isProcessing ? (
                <>
                  <ActivityIndicator size="small" color="white" />
                  <Text style={styles.payButtonText}>Processing Payment...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="lock-closed" size={20} color="white" />
                  <Text style={styles.payButtonText}>Pay ${amount.toLocaleString()}</Text>
                </>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Security Notice */}
        <View style={styles.securityNotice}>
          <Ionicons name="shield-checkmark" size={16} color="#10b981" />
          <Text style={styles.securityText}>Secured by Stripe • SSL Encrypted</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const StripeCheckout = ({
  amount,
  onSuccess,
  onError,
  customerInfo = { name: '', email: '' },
  description = 'Campaign Payment',
  isOpen = true,
  onClose,
}: StripeCheckoutProps) => {
  const [publishableKey, setPublishableKey] = useState<string>('');
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [slideAnim] = useState(new Animated.Value(height));

  useEffect(() => {
    if (isOpen) {
      loadPaymentSettings();
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen]);

  const loadPaymentSettings = async () => {
    try {
      const settings = await PaymentSettings.list();
      const activeSettings = settings.find(s => s.is_enabled) || settings[0];
      
      if (!activeSettings?.stripe_publishable_key) {
        setSetupError('Stripe payment is not configured. Please contact support.');
        setIsLoading(false);
        return;
      }

      setPaymentSettings(activeSettings);
      setPublishableKey(activeSettings.stripe_publishable_key);
    } catch (error) {
      console.error('Error loading payment settings:', error);
      setSetupError('Failed to load payment configuration.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: height,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  if (!isOpen) return null;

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
                transform: [{ translateY: slideAnim }],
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
                    <View style={styles.headerInfo}>
                      <Text style={styles.headerTitle}>Complete Your Payment</Text>
                      <Text style={styles.headerSubtitle}>{description}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={handleClose}
                      style={styles.closeButton}
                    >
                      <Ionicons name="close" size={24} color="white" />
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </View>

              {/* Content */}
              {isLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={ElaviewColors.primary} />
                  <Text style={styles.loadingText}>Loading payment system...</Text>
                </View>
              ) : setupError ? (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle" size={48} color="#ef4444" />
                  <Text style={styles.errorText}>{setupError}</Text>
                </View>
              ) : publishableKey ? (
                <StripeProvider publishableKey={publishableKey}>
                  <View style={styles.contentContainer}>
                    {paymentSettings?.environment === 'test' && (
                      <View style={styles.testModeNotice}>
                        <Ionicons name="flask" size={16} color="#f59e0b" />
                        <Text style={styles.testModeText}>
                          🧪 Test Mode - Use card 4242 4242 4242 4242 with any future date and CVC
                        </Text>
                      </View>
                    )}
                    
                    <CheckoutForm
                      amount={amount}
                      onSuccess={onSuccess}
                      onError={onError}
                      customerInfo={customerInfo}
                      description={description}
                      onClose={handleClose}
                    />
                  </View>
                </StripeProvider>
              ) : (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle" size={48} color="#f59e0b" />
                  <Text style={styles.errorText}>
                    Payment system is not available. Please try again later.
                  </Text>
                </View>
              )}
            </SafeAreaView>
          </Animated.View>
        </KeyboardAvoidingView>
      </BlurView>
    </Modal>
  );
};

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
  headerInfo: {
    flex: 1,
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
  contentContainer: {
    flex: 1,
    padding: ElaviewSpacing.lg,
  },
  testModeNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.lg,
    borderWidth: 1,
    borderColor: '#fbbf24',
  },
  testModeText: {
    fontSize: 14,
    color: '#92400e',
    fontWeight: '600',
    marginLeft: ElaviewSpacing.sm,
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
  },
  loadingText: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: ElaviewSpacing.md,
  },
  formContainer: {
    flex: 1,
  },
  formContent: {
    paddingBottom: ElaviewSpacing.xl,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ElaviewColors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.md,
  },
  cardContainer: {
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
  cardField: {
    width: '100%',
    height: 50,
    marginVertical: ElaviewSpacing.sm,
  },
  amountContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  amountCard: {
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  amountContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  amountValue: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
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
    opacity: 0.6,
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
    marginLeft: ElaviewSpacing.sm,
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

export default StripeCheckout;