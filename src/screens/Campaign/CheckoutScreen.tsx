// File: src/screens/Campaign/CheckoutScreen.tsx
// Mobile payment checkout flow with credit card form and order summary

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../../constants/design';


const { width: screenWidth } = Dimensions.get('window');

// Define interfaces for the mock data
interface Campaign {
  id: string;
  name: string;
  brand_name: string;
  status: string;
  start_date: string;
  end_date: string;
}

interface Booking {
  id: string;
  campaign_id: string;
  campaign_name: string;
  area_id: string;
  property_id: string;
  owner_id: string;
  total_amount: number;
  payment_status: string;
  status: string;
  approval_required: boolean;
}

interface AdvertisingArea {
  id: string;
  title: string;
  type: string;
  pricing: { daily_rate: number };
}

interface Property {
  id: string;
  name: string;
}

interface User {
  id: string;
  full_name: string;
  email: string;
}

interface Invoice {
  id: string;
  campaign_id: string;
  booking_id: string;
  invoice_number: string;
  advertiser_id: string;
  owner_id: string;
  amount: number;
  due_date: string;
  status: string;
  paid_date?: string;
  payment_method?: string;
  payment_reference?: string;
}

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: string;
  booking_id: string;
  area_id: string;
  property_id: string;
  system_data: any;
}

// Mock services
const CampaignService = {
  get: async (id: string): Promise<Campaign> => Promise.resolve({
    id,
    name: 'Sample Campaign',
    brand_name: 'Sample Brand',
    status: 'draft',
    start_date: '2024-01-01',
    end_date: '2024-12-31'
  }),
  update: async (id: string, data: any): Promise<void> => Promise.resolve()
};

const BookingService = {
  filter: async (criteria: any): Promise<Booking[]> => Promise.resolve([]),
  update: async (id: string, data: any): Promise<void> => Promise.resolve()
};

const AdvertisingAreaService = {
  get: async (id: string): Promise<AdvertisingArea> => Promise.resolve({
    id,
    title: 'Sample Space',
    type: 'billboard',
    pricing: { daily_rate: 100 }
  })
};

const PropertyService = {
  get: async (id: string): Promise<Property> => Promise.resolve({
    id,
    name: 'Sample Property'
  })
};

const UserService = {
  me: async (): Promise<User> => Promise.resolve({
    id: '1',
    full_name: 'John Doe',
    email: 'john@example.com'
  })
};

const InvoiceService = {
  create: async (data: any): Promise<Invoice> => Promise.resolve({
    id: '1',
    ...data
  })
};

const MessageService = {
  create: async (data: any): Promise<Message> => Promise.resolve({
    id: '1',
    ...data
  })
};

interface CardData {
  name: string;
  number: string;
  expiry: string;
  cvv: string;
}

interface BookingWithDetails extends Booking {
  space?: AdvertisingArea | { id: string; title: string; type?: string; pricing: { daily_rate: number } };
  property?: Property | { id: string; name: string };
}

export default function CheckoutScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { campaignId } = route.params as { campaignId: string };

  const [campaign, setCampaign] = useState<any>(null);
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const [cardData, setCardData] = useState<CardData>({
    name: '',
    number: '',
    expiry: '',
    cvv: ''
  });

  const [cardErrors, setCardErrors] = useState<Partial<CardData>>({});

  useEffect(() => {
    if (campaignId) {
      loadCheckoutData();
    } else {
      setIsLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    if (paymentSuccess && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (paymentSuccess && countdown === 0) {
      (navigation as any).navigate('CampaignDetails', { campaignId });
    }
  }, [paymentSuccess, countdown, navigation, campaignId]);

  const loadCheckoutData = async () => {
    setIsLoading(true);
    try {
      const [camp, campaignBookings] = await Promise.all([
        CampaignService.get(campaignId),
        BookingService.filter({ campaign_id: campaignId, status: 'draft' })
      ]);

      if (!campaignBookings || campaignBookings.length === 0) {
        Alert.alert(
          'No Items to Purchase',
          'There are no pending items in your campaign to pay for.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        return;
      }

      setCampaign(camp);

      // Load space and property details for each booking
      const bookingsWithDetails = await Promise.all(
        campaignBookings.map(async (booking) => {
          try {
            const [space, property] = await Promise.all([
              AdvertisingAreaService.get(booking.area_id).catch(() => ({ 
                id: booking.area_id, 
                title: 'Unknown Space',
                type: 'unknown',
                pricing: { daily_rate: 0 } 
              })),
              PropertyService.get(booking.property_id).catch(() => ({ 
                id: booking.property_id, 
                name: 'Unknown Property' 
              }))
            ]);
            
            return { ...booking, space, property };
          } catch (error) {
            console.warn(`Failed to load details for booking ${booking.id}:`, error);
            return {
              ...booking,
              space: { id: booking.area_id, title: 'Unknown Space', pricing: { daily_rate: 0 } },
              property: { id: booking.property_id, name: 'Unknown Property' }
            };
          }
        })
      );

      setBookings(bookingsWithDetails);
      setTotalAmount(campaignBookings.reduce((sum, b) => sum + (b.total_amount || 0), 0));
    } catch (error) {
      console.error("Error loading checkout data:", error);
      Alert.alert('Error', 'Failed to load checkout data. Please try again.');
      navigation.goBack();
    }
    setIsLoading(false);
  };

  const validateCardData = (): boolean => {
    const errors: Partial<CardData> = {};
    
    if (!cardData.name.trim()) {
      errors.name = 'Cardholder name is required';
    }
    
    if (!cardData.number.trim() || cardData.number.replace(/\s/g, '').length < 13) {
      errors.number = 'Valid card number is required';
    }
    
    if (!cardData.expiry.trim() || !/^\d{2}\/\d{2}$/.test(cardData.expiry)) {
      errors.expiry = 'Valid expiry date is required (MM/YY)';
    }
    
    if (!cardData.cvv.trim() || cardData.cvv.length < 3) {
      errors.cvv = 'Valid CVV is required';
    }
    
    setCardErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, '');
    const formatted = cleaned.replace(/(.{4})/g, '$1 ').trim();
    return formatted.substring(0, 19); // Max 16 digits + 3 spaces
  };

  const formatExpiry = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.substring(0, 2) + '/' + cleaned.substring(2, 4);
    }
    return cleaned;
  };

  const handlePayment = async () => {
    if (!validateCardData()) {
      Alert.alert('Validation Error', 'Please fill in all payment details correctly.');
      return;
    }

    setIsProcessing(true);
    try {
      const currentUser = await UserService.me();
      const paymentReference = `PAY-${Date.now()}`;
      const paidDate = new Date().toISOString().split('T')[0];

      // Process each booking
      await Promise.all(bookings.map(async (booking) => {
        try {
          // Create paid invoice
          await InvoiceService.create({
            campaign_id: booking.campaign_id,
            booking_id: booking.id,
            invoice_number: `INV-${booking.id.slice(-6)}`,
            advertiser_id: currentUser.id,
            owner_id: booking.owner_id,
            amount: booking.total_amount,
            due_date: paidDate,
            status: 'paid',
            paid_date: paidDate,
            payment_method: 'credit_card',
            payment_reference: paymentReference
          });

          // Update booking status
          const newStatus = booking.approval_required ? 'pending_approval' : 'confirmed';
          await BookingService.update(booking.id, {
            payment_status: 'paid',
            status: newStatus
          });

          // Send notification to property owner
          const space = booking.space || { title: 'Unknown Space' };
          await MessageService.create({
            sender_id: currentUser.id,
            recipient_id: booking.owner_id,
            content: `✅ Payment Received & Booking Confirmed for "${booking.campaign_name}" on space "${space.title}". Amount: $${(booking.total_amount || 0).toLocaleString()}`,
            message_type: 'payment_received',
            booking_id: booking.id,
            area_id: booking.area_id,
            property_id: booking.property_id,
            system_data: { campaign_id: booking.campaign_id, booking_id: booking.id }
          });
        } catch (error) {
          console.error(`Error processing booking ${booking.id}:`, error);
        }
      }));

      // Update campaign status
      await CampaignService.update(campaignId, {
        status: 'active',
        aggregated_cost: totalAmount
      });

      setPaymentSuccess(true);
    } catch (error) {
      console.error('Error processing payment:', error);
      Alert.alert('Payment Error', 'There was an error processing your payment. Please try again.');
    }
    setIsProcessing(false);
  };

  const renderPaymentForm = () => (
    <BlurView intensity={95} style={styles.paymentCard}>
      <View style={styles.cardHeader}>
        <Ionicons name="card" size={24} color={ElaviewColors.primary} />
        <Text style={styles.cardTitle}>Payment Details</Text>
      </View>
      <Text style={styles.cardSubtitle}>Enter your credit card information below</Text>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Cardholder Name</Text>
          <TextInput
            style={[styles.input, cardErrors.name && styles.inputError]}
            value={cardData.name}
            onChangeText={(text) => {
              setCardData(prev => ({ ...prev, name: text }));
              if (cardErrors.name) {
                setCardErrors(prev => ({ ...prev, name: undefined }));
              }
            }}
            placeholder="John Doe"
            placeholderTextColor={ElaviewColors.textLight}
            autoCapitalize="words"
          />
          {cardErrors.name && (
            <Text style={styles.errorText}>{cardErrors.name}</Text>
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Card Number</Text>
          <TextInput
            style={[styles.input, cardErrors.number && styles.inputError]}
            value={cardData.number}
            onChangeText={(text) => {
              const formatted = formatCardNumber(text);
              setCardData(prev => ({ ...prev, number: formatted }));
              if (cardErrors.number) {
                setCardErrors(prev => ({ ...prev, number: undefined }));
              }
            }}
            placeholder="0000 0000 0000 0000"
            placeholderTextColor={ElaviewColors.textLight}
            keyboardType="numeric"
            maxLength={19}
          />
          {cardErrors.number && (
            <Text style={styles.errorText}>{cardErrors.number}</Text>
          )}
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.inputLabel}>Expiry Date</Text>
            <TextInput
              style={[styles.input, cardErrors.expiry && styles.inputError]}
              value={cardData.expiry}
              onChangeText={(text) => {
                const formatted = formatExpiry(text);
                setCardData(prev => ({ ...prev, expiry: formatted }));
                if (cardErrors.expiry) {
                  setCardErrors(prev => ({ ...prev, expiry: undefined }));
                }
              }}
              placeholder="MM/YY"
              placeholderTextColor={ElaviewColors.textLight}
              keyboardType="numeric"
              maxLength={5}
            />
            {cardErrors.expiry && (
              <Text style={styles.errorText}>{cardErrors.expiry}</Text>
            )}
          </View>

          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.inputLabel}>CVV</Text>
            <TextInput
              style={[styles.input, cardErrors.cvv && styles.inputError]}
              value={cardData.cvv}
              onChangeText={(text) => {
                const cleaned = text.replace(/\D/g, '').substring(0, 4);
                setCardData(prev => ({ ...prev, cvv: cleaned }));
                if (cardErrors.cvv) {
                  setCardErrors(prev => ({ ...prev, cvv: undefined }));
                }
              }}
              placeholder="123"
              placeholderTextColor={ElaviewColors.textLight}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />
            {cardErrors.cvv && (
              <Text style={styles.errorText}>{cardErrors.cvv}</Text>
            )}
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.payButton, isProcessing && styles.payButtonDisabled]} 
          onPress={handlePayment}
          disabled={isProcessing}
        >
          <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.payButtonGradient}>
            {isProcessing ? (
              <>
                <ActivityIndicator size="small" color="white" style={styles.buttonIcon} />
                <Text style={styles.payButtonText}>Processing Payment...</Text>
              </>
            ) : (
              <>
                <Ionicons name="card" size={20} color="white" style={styles.buttonIcon} />
                <Text style={styles.payButtonText}>
                  Complete Payment - ${totalAmount.toLocaleString()}
                </Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.securityNote}>
          <Ionicons name="lock-closed" size={16} color={ElaviewColors.textSecondary} />
          <Text style={styles.securityText}>Payments are secure and encrypted</Text>
        </View>
      </View>
    </BlurView>
  );

  const renderOrderSummary = () => (
    <BlurView intensity={95} style={styles.summaryCard}>
      <View style={styles.cardHeader}>
        <Ionicons name="receipt" size={24} color={ElaviewColors.primary} />
        <Text style={styles.cardTitle}>Order Summary</Text>
      </View>
      <Text style={styles.cardSubtitle}>A breakdown of your campaign costs</Text>

      <ScrollView style={styles.orderItems} showsVerticalScrollIndicator={false}>
        {bookings.map((booking) => (
          <View key={booking.id} style={styles.orderItem}>
            <View style={styles.orderItemInfo}>
              <Text style={styles.orderItemTitle} numberOfLines={1}>
                {booking.space?.title || 'Unknown Space'}
              </Text>
              <Text style={styles.orderItemProperty} numberOfLines={1}>
                {booking.property?.name || 'Unknown Property'}
              </Text>
            </View>
            <Text style={styles.orderItemPrice}>
              ${(booking.total_amount || 0).toLocaleString()}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.summaryFooter}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>${totalAmount.toLocaleString()}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Taxes & Fees</Text>
          <Text style={styles.summaryValue}>$0.00</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>${totalAmount.toLocaleString()}</Text>
        </View>
      </View>
    </BlurView>
  );

  const renderSuccessScreen = () => (
    <View style={styles.successContainer}>
      <LinearGradient colors={ElaviewGradients.success as [string, string]} style={styles.successIcon}>
        <Ionicons name="checkmark" size={64} color="white" />
      </LinearGradient>
      
      <Text style={styles.successTitle}>Payment Successful!</Text>
      <Text style={styles.successMessage}>
        Your campaign is now active. Property owners have been notified.
      </Text>
      <Text style={styles.successSubmessage}>
        Bookings requiring content approval are now pending review by the property owner.
      </Text>
      
      <View style={styles.countdownContainer}>
        <Ionicons name="time" size={24} color={ElaviewColors.primary} />
        <Text style={styles.countdownText}>
          Redirecting to your campaign details in{' '}
          <Text style={styles.countdownNumber}>{countdown}</Text> seconds...
        </Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.loadingIcon}>
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
            <Text style={styles.loadingText}>Loading Your Order...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!campaign || bookings.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.errorContainer}>
          <View style={styles.errorContent}>
            <Ionicons name="warning" size={64} color={ElaviewColors.warning} />
            <Text style={styles.errorTitle}>No Items to Purchase</Text>
            <Text style={styles.errorMessage}>
              There are no pending items in your campaign to pay for. You may have already completed this payment.
            </Text>
            <TouchableOpacity style={styles.errorButton} onPress={() => navigation.goBack()}>
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.buttonGradient}>
                <Text style={styles.buttonText}>Return to Dashboard</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={ElaviewGradients.surface as [string, string]} style={styles.background}>
        
        {/* Header */}
        <BlurView intensity={95} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={ElaviewColors.text} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.headerIcon}>
                <Ionicons name="card" size={20} color="white" />
              </LinearGradient>
              <View>
                <Text style={styles.headerTitle}>Secure Checkout</Text>
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {campaign?.name || 'Campaign Payment'}
                </Text>
              </View>
            </View>
          </View>
        </BlurView>

        {paymentSuccess ? (
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.successScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {renderSuccessScreen()}
          </ScrollView>
        ) : (
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.formContainer}
          >
            <ScrollView 
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {renderPaymentForm()}
              {renderOrderSummary()}
            </ScrollView>
          </KeyboardAvoidingView>
        )}

      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
  },
  errorContent: {
    alignItems: 'center',
    maxWidth: 300,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginVertical: ElaviewSpacing.md,
  },
  errorMessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.xl,
  },
  errorButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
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
  backButton: {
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginTop: ElaviewSpacing.xs,
  },
  formContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xxl,
    gap: ElaviewSpacing.lg,
  },
  successScrollContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
  },
  paymentCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.medium,
  },
  summaryCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.medium,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.sm,
  },
  cardSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.lg,
  },
  inputGroup: {
    marginBottom: ElaviewSpacing.md,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.xs,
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
  inputError: {
    borderColor: ElaviewColors.error,
  },
  errorText: {
    fontSize: 14,
    color: ElaviewColors.error,
    marginTop: ElaviewSpacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  halfWidth: {
    flex: 1,
  },
  payButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    marginTop: ElaviewSpacing.md,
  },
  payButtonDisabled: {
    opacity: 0.7,
  },
  payButtonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
  },
  payButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  buttonIcon: {
    marginRight: ElaviewSpacing.sm,
  },
  securityNote: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: ElaviewSpacing.lg,
  },
  securityText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.xs,
  },
  orderItems: {
    maxHeight: 200,
    marginBottom: ElaviewSpacing.lg,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
    backgroundColor: `${ElaviewColors.primary}10`,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.sm,
  },
  orderItemInfo: {
    flex: 1,
    marginRight: ElaviewSpacing.md,
  },
  orderItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  orderItemProperty: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  orderItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.success,
  },
  summaryFooter: {
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
    paddingTop: ElaviewSpacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  summaryLabel: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  divider: {
    height: 1,
    backgroundColor: ElaviewColors.border,
    marginVertical: ElaviewSpacing.sm,
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  successContainer: {
    alignItems: 'center',
    maxWidth: 320,
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: ElaviewBorderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.xl,
    ...ElaviewShadows.large,
  },
  successTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: ElaviewColors.success,
    marginBottom: ElaviewSpacing.md,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 18,
    color: ElaviewColors.text,
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: ElaviewSpacing.sm,
  },
  successSubmessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.xl,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${ElaviewColors.primary}15`,
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
  },
  countdownText: {
    fontSize: 16,
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.sm,
    textAlign: 'center',
  },
  countdownNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
  },
  buttonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});