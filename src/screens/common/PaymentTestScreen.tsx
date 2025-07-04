// File: src/screens/common/PaymentTestScreen.tsx
// Mobile payment system testing interface with automated test flows

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../../constants/design';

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
  area_id: string;
  property_id: string;
  total_amount: number;
  payment_status: string;
  status: string;
  approval_required: boolean;
}

interface Invoice {
  id: string;
  campaign_id: string;
  booking_id: string;
  invoice_number: string;
  amount: number;
  status: string;
}

interface AdvertisingArea {
  id: string;
  title: string;
  property_id: string;
  status: string;
  pricing?: { daily_rate: number };
}

interface Property {
  id: string;
  name: string;
  owner_id: string;
}

interface User {
  id: string;
  full_name: string;
  email: string;
}

// Mock services
const CampaignService = {
  create: async (data: any): Promise<Campaign> => Promise.resolve({ id: '1', ...data }),
  update: async (id: string, data: any): Promise<void> => Promise.resolve()
};

const BookingService = {
  create: async (data: any): Promise<Booking> => Promise.resolve({ id: '1', ...data }),
  update: async (id: string, data: any): Promise<void> => Promise.resolve(),
  get: async (id: string): Promise<Booking> => Promise.resolve({ id, campaign_id: '1', area_id: '1', property_id: '1', total_amount: 1000, payment_status: 'paid', status: 'confirmed', approval_required: false })
};

const InvoiceService = {
  create: async (data: any): Promise<Invoice> => Promise.resolve({ id: '1', ...data }),
  filter: async (criteria: any): Promise<Invoice[]> => Promise.resolve([])
};

const AdvertisingAreaService = {
  filter: async (criteria: any): Promise<AdvertisingArea[]> => Promise.resolve([])
};

const PropertyService = {
  get: async (id: string): Promise<Property> => Promise.resolve({ id, name: 'Sample Property', owner_id: '1' })
};

const UserService = {
  me: async (): Promise<User> => Promise.resolve({ id: '1', full_name: 'Test User', email: 'test@example.com' })
};

interface TestResult {
  step: string;
  status: 'success' | 'error' | 'info' | 'warning';
  message: string;
  data?: any;
  timestamp: string;
}

interface TestData {
  campaign_id: string;
  booking_ids: string[];
  invoice_ids: string[];
}

export default function PaymentTestScreen() {
  const navigation = useNavigation();

  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [testData, setTestData] = useState<TestData | null>(null);

  const addResult = (step: string, status: TestResult['status'], message: string, data?: any) => {
    setTestResults(prev => [...prev, { 
      step, 
      status, 
      message, 
      data, 
      timestamp: new Date().toISOString() 
    }]);
  };

  const runPaymentTest = async () => {
    setIsRunning(true);
    setTestResults([]);

    try {
      const currentUser = await UserService.me();
      addResult("Setup", "success", `Test user: ${currentUser.full_name}`);

      // Step 1: Create test campaign
      addResult("Step 1", "info", "Creating test campaign...");
      const campaign = await CampaignService.create({
        name: "Payment Test Campaign",
        brand_name: "Test Brand",
        advertiser_id: currentUser.id,
        start_date: "2024-02-01",
        end_date: "2024-02-07",
        content_type: ["other"],
        content_description: "Test campaign for payment flow",
        status: "draft",
        total_budget: 5000
      });
      addResult("Step 1", "success", "Campaign created", { campaign_id: campaign.id });

      // Step 2: Get available spaces for testing
      addResult("Step 2", "info", "Finding available advertising spaces...");
      const availableSpaces = await AdvertisingAreaService.filter({ status: 'active' });
      if (availableSpaces.length < 2) {
        addResult("Step 2", "error", "Not enough available spaces for testing");
        return;
      }
      
      const testSpaces = availableSpaces.slice(0, 2);
      addResult("Step 2", "success", `Found ${testSpaces.length} spaces for testing`);

      // Step 3: Create draft bookings (before payment)
      addResult("Step 3", "info", "Creating draft bookings...");
      const bookings = [];
      for (const space of testSpaces) {
        const property = await PropertyService.get(space.property_id);
        const booking = await BookingService.create({
          campaign_id: campaign.id,
          area_id: space.id,
          property_id: space.property_id,
          advertiser_id: currentUser.id,
          owner_id: property.owner_id,
          start_date: campaign.start_date,
          end_date: campaign.end_date,
          total_amount: (space.pricing?.daily_rate || 100) * 7, // 7 days
          campaign_name: campaign.name,
          brand_name: campaign.brand_name,
          status: 'draft',
          payment_status: 'unpaid',
          approval_required: false
        });
        bookings.push(booking);
      }
      addResult("Step 3", "success", `Created ${bookings.length} draft bookings`);

      // Step 4: Verify no invoices exist yet
      addResult("Step 4", "info", "Checking invoice status before payment...");
      const prePaymentInvoices = await InvoiceService.filter({ campaign_id: campaign.id });
      if (prePaymentInvoices.length > 0) {
        addResult("Step 4", "error", `Found ${prePaymentInvoices.length} invoices before payment - should be 0`);
      } else {
        addResult("Step 4", "success", "Correctly no invoices before payment");
      }

      // Step 5: Simulate payment processing
      addResult("Step 5", "info", "Processing payment...");
      const paymentReference = `TEST-${Date.now()}`;
      const paymentDate = new Date().toISOString().split('T')[0];
      let totalPaid = 0;

      const invoiceIds = [];
      for (const booking of bookings) {
        // Create invoice
        const invoice = await InvoiceService.create({
          booking_id: booking.id,
          campaign_id: campaign.id,
          invoice_number: `INV-TEST-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          advertiser_id: currentUser.id,
          owner_id: booking.owner_id,
          amount: booking.total_amount,
          due_date: paymentDate,
          status: 'paid',
          paid_date: paymentDate,
          payment_method: 'test',
          payment_reference: paymentReference
        });
        invoiceIds.push(invoice.id);

        // Update booking
        await BookingService.update(booking.id, {
          payment_status: 'paid',
          status: booking.approval_required ? 'pending_approval' : 'confirmed'
        });

        totalPaid += booking.total_amount;
      }

      addResult("Step 5", "success", `Payment processed: $${totalPaid}`);

      // Step 6: Verify invoices were created correctly
      addResult("Step 6", "info", "Verifying invoice creation...");
      const postPaymentInvoices = await InvoiceService.filter({ campaign_id: campaign.id });
      if (postPaymentInvoices.length !== bookings.length) {
        addResult("Step 6", "error", `Expected ${bookings.length} invoices, found ${postPaymentInvoices.length}`);
      } else {
        const allPaid = postPaymentInvoices.every(inv => inv.status === 'paid');
        if (allPaid) {
          addResult("Step 6", "success", `All ${postPaymentInvoices.length} invoices marked as paid`);
        } else {
          addResult("Step 6", "error", "Some invoices not marked as paid");
        }
      }

      // Step 7: Verify booking statuses
      addResult("Step 7", "info", "Verifying booking statuses...");
      const updatedBookings = await Promise.all(
        bookings.map(b => BookingService.get(b.id))
      );
      
      const paidBookings = updatedBookings.filter(b => b.payment_status === 'paid');
      if (paidBookings.length === bookings.length) {
        addResult("Step 7", "success", "All bookings marked as paid");
      } else {
        addResult("Step 7", "error", `Only ${paidBookings.length}/${bookings.length} bookings marked as paid`);
      }

      // Step 8: Update campaign status
      addResult("Step 8", "info", "Updating campaign status...");
      await CampaignService.update(campaign.id, {
        status: 'active',
        aggregated_cost: totalPaid
      });
      addResult("Step 8", "success", "Campaign updated to active status");

      // Store test data for cleanup
      setTestData({
        campaign_id: campaign.id,
        booking_ids: bookings.map(b => b.id),
        invoice_ids: invoiceIds
      });

      addResult("Complete", "success", "🎉 Payment flow test completed successfully!");

    } catch (error) {
      addResult("Error", "error", `Test failed: ${error.message}`);
      console.error("Payment test error:", error);
    } finally {
      setIsRunning(false);
    }
  };

  const cleanupTestData = async () => {
    if (!testData) return;
    
    try {
      addResult("Cleanup", "info", "Test data cleanup would happen here in production");
      addResult("Cleanup", "success", "Cleanup completed (simulated)");
      Alert.alert('Cleanup', 'In a production environment, test data would be cleaned up here.');
    } catch (error) {
      addResult("Cleanup", "error", `Cleanup failed: ${error.message}`);
    }
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'close-circle';
      case 'info': return 'information-circle';
      case 'warning': return 'warning';
      default: return 'help-circle';
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return ElaviewColors.success;
      case 'error': return ElaviewColors.error;
      case 'info': return ElaviewColors.info;
      case 'warning': return ElaviewColors.warning;
      default: return ElaviewColors.textSecondary;
    }
  };

  const getStatusBackgroundColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return `${ElaviewColors.success}15`;
      case 'error': return `${ElaviewColors.error}15`;
      case 'info': return `${ElaviewColors.info}15`;
      case 'warning': return `${ElaviewColors.warning}15`;
      default: return `${ElaviewColors.textSecondary}15`;
    }
  };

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
                <Ionicons name="flask" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.headerTitle}>Payment System Test</Text>
            </View>
          </View>
        </BlurView>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >

          {/* Test Controls */}
          <BlurView intensity={95} style={styles.controlsCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="settings" size={24} color={ElaviewColors.primary} />
              <Text style={styles.cardTitle}>Test Controls</Text>
            </View>
            
            <View style={styles.controlsContainer}>
              <TouchableOpacity 
                style={[styles.testButton, isRunning && styles.testButtonDisabled]}
                onPress={runPaymentTest}
                disabled={isRunning}
              >
                <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.testButtonGradient}>
                  {isRunning ? (
                    <>
                      <ActivityIndicator size="small" color="white" style={styles.buttonIcon} />
                      <Text style={styles.testButtonText}>Running Test...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="flask" size={20} color="white" style={styles.buttonIcon} />
                      <Text style={styles.testButtonText}>Run Payment Test</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {testData && (
                <TouchableOpacity style={styles.cleanupButton} onPress={cleanupTestData}>
                  <View style={styles.cleanupButtonContent}>
                    <Ionicons name="trash" size={20} color={ElaviewColors.textSecondary} />
                    <Text style={styles.cleanupButtonText}>Cleanup Test Data</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </BlurView>

          {/* Expected Flow Info */}
          <BlurView intensity={95} style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="information-circle" size={24} color={ElaviewColors.info} />
              <Text style={styles.cardTitle}>Expected Payment Flow</Text>
            </View>
            
            <View style={styles.flowSteps}>
              <Text style={styles.flowStep}>1. Create campaign with draft status</Text>
              <Text style={styles.flowStep}>2. Create bookings with status: 'draft', payment_status: 'unpaid'</Text>
              <Text style={styles.flowStep}>3. Verify no invoices exist before payment</Text>
              <Text style={styles.flowStep}>4. Process payment → Create invoices with status: 'paid'</Text>
              <Text style={styles.flowStep}>5. Update bookings to payment_status: 'paid', status: 'confirmed'</Text>
              <Text style={styles.flowStep}>6. Update campaign to 'active' status</Text>
              <Text style={styles.flowStep}>7. Notify property owners</Text>
            </View>
          </BlurView>

          {/* Test Results */}
          {testResults.length > 0 && (
            <BlurView intensity={95} style={styles.resultsCard}>
              <View style={styles.cardHeader}>
                <Ionicons name="document-text" size={24} color={ElaviewColors.primary} />
                <Text style={styles.cardTitle}>Test Results</Text>
              </View>
              
              <ScrollView style={styles.resultsContainer} nestedScrollEnabled>
                {testResults.map((result, index) => (
                  <View 
                    key={index}
                    style={[
                      styles.resultItem,
                      { backgroundColor: getStatusBackgroundColor(result.status) }
                    ]}
                  >
                    <View style={styles.resultHeader}>
                      <Ionicons 
                        name={getStatusIcon(result.status)} 
                        size={20} 
                        color={getStatusColor(result.status)} 
                      />
                      <View style={styles.resultInfo}>
                        <View style={styles.resultMeta}>
                          <View style={styles.stepBadge}>
                            <Text style={styles.stepBadgeText}>{result.step}</Text>
                          </View>
                          <Text style={styles.resultTimestamp}>
                            {new Date(result.timestamp).toLocaleTimeString()}
                          </Text>
                        </View>
                        <Text style={styles.resultMessage}>{result.message}</Text>
                      </View>
                    </View>
                    
                    {result.data && (
                      <View style={styles.resultData}>
                        <Text style={styles.resultDataText}>
                          {JSON.stringify(result.data, null, 2)}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>
            </BlurView>
          )}

        </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xxl,
    gap: ElaviewSpacing.lg,
  },
  controlsCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.medium,
  },
  infoCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.info}20`,
    ...ElaviewShadows.small,
  },
  resultsCard: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.medium,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.sm,
  },
  controlsContainer: {
    gap: ElaviewSpacing.md,
  },
  testButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  testButtonDisabled: {
    opacity: 0.7,
  },
  testButtonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
  },
  testButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  buttonIcon: {
    marginRight: ElaviewSpacing.sm,
  },
  cleanupButton: {
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  cleanupButtonContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  cleanupButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.sm,
  },
  flowSteps: {
    gap: ElaviewSpacing.sm,
  },
  flowStep: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
    marginLeft: ElaviewSpacing.md,
  },
  resultsContainer: {
    maxHeight: 400,
  },
  resultItem: {
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.sm,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  resultInfo: {
    flex: 1,
    marginLeft: ElaviewSpacing.md,
  },
  resultMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.xs,
  },
  stepBadge: {
    backgroundColor: `${ElaviewColors.primary}20`,
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  resultTimestamp: {
    fontSize: 12,
    color: ElaviewColors.textLight,
  },
  resultMessage: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  resultData: {
    marginTop: ElaviewSpacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.sm,
  },
  resultDataText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: ElaviewColors.textSecondary,
    lineHeight: 16,
  },
});