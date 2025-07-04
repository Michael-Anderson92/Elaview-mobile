// File: src/screens/Admin/DataSeederScreen.tsx
// Mobile Data Seeder Screen for Elaview - Generate demo properties and areas

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Animated,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

// Mock data for seeding
const mockProperties = [
  {
    name: 'Times Square Digital Tower',
    type: 'building',
    location: { address: '1540 Broadway', city: 'New York', zipcode: '10036', latitude: 40.7589, longitude: -73.9851 },
    primary_image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?q=80&w=500&h=400&auto=format&fit=crop',
    photos: ['https://images.unsplash.com/photo-1542987934-2900a8c2014b?q=80&w=500&auto=format&fit=crop', 'https://images.unsplash.com/photo-1517935706615-2717063c2225?q=80&w=500&auto=format&fit=crop'],
    description: 'Prime Times Square location with massive digital billboards visible to millions of tourists and locals daily.'
  },
  {
    name: 'Hollywood Boulevard Marquee',
    type: 'building',
    location: { address: '6801 Hollywood Blvd', city: 'Los Angeles', zipcode: '90028', latitude: 34.1022, longitude: -118.3406 },
    primary_image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?q=80&w=500&h=400&auto=format&fit=crop',
    photos: ['https://images.unsplash.com/photo-1503891450248-b27e53086121?q=80&w=500&auto=format&fit=crop'],
    description: 'Iconic Hollywood Boulevard building with vintage marquee and modern digital displays.'
  },
  {
    name: 'Chicago Riverwalk Displays',
    type: 'event_venue',
    location: { address: '305-329 E Wacker Dr', city: 'Chicago', zipcode: '60601', latitude: 41.8880, longitude: -87.6221 },
    primary_image: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=500&h=400&auto=format&fit=crop',
    photos: ['https://images.unsplash.com/photo-1596241064953-6a8d7d824823?q=80&w=500&auto=format&fit=crop'],
    description: 'Digital displays along the scenic Chicago Riverwalk, capturing both tourist and local traffic.'
  },
  {
    name: 'Miami Wynwood Walls Artvertising',
    type: 'building',
    location: { address: '2516 NW 2nd Ave', city: 'Miami', zipcode: '33127', latitude: 25.8015, longitude: -80.1991 },
    primary_image: 'https://images.unsplash.com/photo-1549476464-373922b01248?q=80&w=500&h=400&auto=format&fit=crop',
    photos: ['https://images.unsplash.com/photo-1555431184-eb7ed6c0ff21?q=80&w=500&auto=format&fit=crop'],
    description: 'Integrate your brand with the world-famous art of Wynwood. Projections and digital boards available.'
  }
];

// Custom Progress Bar Component
const ProgressBar = ({ progress, height = 8 }) => {
  const progressAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  return (
    <View style={[styles.progressContainer, { height }]}>
      <Animated.View 
        style={[
          styles.progressBar,
          {
            width: progressAnim.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
              extrapolate: 'clamp',
            }),
          }
        ]}
      />
    </View>
  );
};

// Status Card Component
const StatusCard = ({ status, message, progress, createdData, onNavigate, onTryAgain, onClearData, existingData }) => {
  switch (status) {
    case 'seeding':
      return (
        <View style={styles.statusContainer}>
          <View style={styles.seedingIcon}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.seedingIconGradient}
            >
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
          </View>
          <Text style={styles.statusTitle}>Creating Your Property Portfolio...</Text>
          <View style={styles.progressSection}>
            <ProgressBar progress={progress} height={12} />
            <View style={styles.progressLabels}>
              <Text style={styles.progressLabel}>0%</Text>
              <Text style={styles.progressLabel}>50%</Text>
              <Text style={styles.progressLabel}>100%</Text>
            </View>
          </View>
          <Text style={styles.statusMessage}>{message}</Text>
        </View>
      );

    case 'clearing':
      return (
        <View style={styles.statusContainer}>
          <View style={styles.clearingIcon}>
            <LinearGradient
              colors={[ElaviewColors.warning, ElaviewColors.error] as [string, string]}
              style={styles.clearingIconGradient}
            >
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
          </View>
          <Text style={styles.statusTitle}>Clearing Data...</Text>
          <Text style={styles.statusMessage}>{message}</Text>
        </View>
      );

    case 'success':
      return (
        <View style={styles.statusContainer}>
          <View style={styles.successIcon}>
            <LinearGradient
              colors={[ElaviewColors.success, ElaviewColors.success + '80'] as [string, string]}
              style={styles.successIconGradient}
            >
              <Ionicons name="checkmark-circle" size={40} color="white" />
            </LinearGradient>
          </View>
          <Text style={styles.statusTitle}>Property Portfolio Complete!</Text>
          <Text style={styles.statusMessage}>{message}</Text>
          
          <View style={styles.createdDataGrid}>
            {Object.entries(createdData).filter(([k, v]) => (v as number) > 0).map(([key, value]) => (
              <View key={key} style={styles.createdDataCard}>
                <LinearGradient
                  colors={[ElaviewColors.success + '20', ElaviewColors.success + '10'] as [string, string]}
                  style={styles.createdDataCardGradient}
                >
                  <Text style={styles.createdDataLabel}>{key}</Text>
                  <Text style={styles.createdDataValue}>{value as number}</Text>
                </LinearGradient>
              </View>
            ))}
          </View>
          
          <View style={styles.successActions}>
            <TouchableOpacity style={styles.dashboardButton} onPress={() => onNavigate('Dashboard')}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                style={styles.dashboardButtonGradient}
              >
                <Text style={styles.dashboardButtonText}>Go to Dashboard</Text>
                <Ionicons name="arrow-forward" size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity style={styles.browseButton} onPress={() => onNavigate('Browse')}>
              <Text style={styles.browseButtonText}>Browse Properties</Text>
            </TouchableOpacity>
          </View>
        </View>
      );

    case 'error':
      return (
        <View style={styles.statusContainer}>
          <View style={styles.errorIcon}>
            <LinearGradient
              colors={[ElaviewColors.error, ElaviewColors.error + '80'] as [string, string]}
              style={styles.errorIconGradient}
            >
              <Ionicons name="warning" size={40} color="white" />
            </LinearGradient>
          </View>
          <Text style={styles.statusTitle}>An Error Occurred</Text>
          <Text style={styles.statusMessage}>{message}</Text>
          <TouchableOpacity style={styles.tryAgainButton} onPress={onTryAgain}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.tryAgainButtonGradient}
            >
              <Text style={styles.tryAgainButtonText}>Try Again</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      );

    default: // idle
      return (
        <ScrollView style={styles.idleContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.idleContent}>
            <View style={styles.idleIcon}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                style={styles.idleIconGradient}
              >
                <Ionicons name="server" size={40} color="white" />
              </LinearGradient>
            </View>
            <Text style={styles.idleTitle}>Create Elaview Property Portfolio</Text>
            <Text style={styles.idleDescription}>
              Generate premium properties with advertising areas for your account.
            </Text>

            {/* Existing Data Warning */}
            {(existingData.properties > 0 || existingData.areas > 0) && (
              <View style={styles.existingDataCard}>
                <BlurView intensity={20} style={styles.existingDataBlur}>
                  <View style={styles.existingDataHeader}>
                    <Ionicons name="warning" size={20} color={ElaviewColors.warning} />
                    <Text style={styles.existingDataTitle}>Existing Data Found</Text>
                  </View>
                  <View style={styles.existingDataGrid}>
                    {Object.entries(existingData).map(([key, value]) => (
                      (value as number) > 0 && (
                        <View key={key} style={styles.existingDataItem}>
                          <Text style={styles.existingDataItemLabel}>{key}:</Text>
                          <View style={styles.existingDataBadge}>
                            <Text style={styles.existingDataBadgeText}>{value as number}</Text>
                          </View>
                        </View>
                      )
                    ))}
                  </View>
                </BlurView>
              </View>
            )}

            {/* Features Card */}
            <View style={styles.featuresCard}>
              <BlurView intensity={20} style={styles.featuresBlur}>
                <View style={styles.featuresHeader}>
                  <Ionicons name="sparkles" size={20} color={ElaviewColors.info} />
                  <Text style={styles.featuresTitle}>What you'll get:</Text>
                </View>
                <View style={styles.featuresGrid}>
                  {[
                    { icon: 'business', text: '4 Premium properties in major cities' },
                    { icon: 'target', text: 'Multiple advertising areas per property' },
                    { icon: 'chatbubble', text: 'Sample campaigns ready for booking' },
                    { icon: 'trophy', text: 'Complete property management setup' }
                  ].map((feature, index) => (
                    <View key={index} style={styles.featureItem}>
                      <Ionicons name={feature.icon as any} size={20} color={ElaviewColors.info} />
                      <Text style={styles.featureText}>{feature.text}</Text>
                    </View>
                  ))}
                </View>
                
                <View style={styles.proTipCard}>
                  <Text style={styles.proTipTitle}>💡 Pro Tip:</Text>
                  <Text style={styles.proTipText}>
                    To test messaging with advertisers, invite another user to your workspace and they can book your properties.
                  </Text>
                </View>
              </BlurView>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.createButton} onPress={() => {}}>
                <LinearGradient
                  colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                  style={styles.createButtonGradient}
                >
                  <Ionicons name="trophy" size={24} color="white" />
                  <Text style={styles.createButtonText}>Create Property Portfolio</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              {(existingData.properties > 0 || existingData.areas > 0) && (
                <TouchableOpacity style={styles.clearButton} onPress={onClearData}>
                  <View style={styles.clearButtonContent}>
                    <Ionicons name="trash" size={20} color={ElaviewColors.warning} />
                    <Text style={styles.clearButtonText}>Clear Data</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </ScrollView>
      );
  }
};

// Main Component
export default function DataSeederScreen({ navigation }) {
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [user, setUser] = useState(null);
  const [createdData, setCreatedData] = useState({ properties: 0, areas: 0, campaigns: 0 });
  const [existingData, setExistingData] = useState({ 
    users: 0, properties: 0, areas: 0, bookings: 0, messages: 0, invoices: 0, campaigns: 0 
  });

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      // Simulate user check
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockUser = {
        id: 'user123',
        full_name: 'John Doe',
        email: 'john@example.com'
      };
      setUser(mockUser);
      await loadExistingData();
    } catch (e) {
      setStatus('error');
      setMessage('You must be logged in to seed data.');
    }
  };

  const loadExistingData = async () => {
    try {
      // Simulate loading existing data
      await new Promise(resolve => setTimeout(resolve, 500));
      setExistingData({ 
        users: 1, 
        properties: 2, 
        areas: 3, 
        bookings: 1, 
        messages: 5, 
        invoices: 2, 
        campaigns: 1 
      });
    } catch (error) {
      console.error('Error loading existing data:', error);
    }
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const handleSeedData = async () => {
    if (!user) {
      setStatus('error');
      setMessage('User not found. Please log in again.');
      return;
    }

    setStatus('seeding');
    let totalProgress = 0;

    try {
      // Step 1: Create Properties (40%)
      setProgress(0);
      setMessage('Creating premium properties for your account...');
      await sleep(1500);
      setCreatedData(prev => ({ ...prev, properties: mockProperties.length }));
      setProgress(totalProgress += 40);

      // Step 2: Create Advertising Areas (40%)
      setMessage('Setting up advertising spaces with detailed information...');
      await sleep(1500);
      setCreatedData(prev => ({ ...prev, areas: 6 }));
      setProgress(totalProgress += 40);

      // Step 3: Create Sample Campaigns (20%)
      setMessage('Creating sample advertising campaigns...');
      await sleep(1000);
      setCreatedData(prev => ({ ...prev, campaigns: 2 }));
      setProgress(100);

      setStatus('success');
      setMessage('🎉 Elaview property portfolio created successfully! Your account now has premium properties with advertising areas ready for booking.');
      await loadExistingData();

    } catch (error) {
      console.error("Data seeding error:", error);
      setStatus('error');
      setMessage(`An error occurred: ${error.message || 'Unknown error'}`);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear Demo Data',
      'Are you sure you want to clear demo data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            setStatus('clearing');
            setMessage('Clearing existing data...');

            try {
              await sleep(2000);
              setExistingData({ users: 0, properties: 0, areas: 0, bookings: 0, messages: 0, invoices: 0, campaigns: 0 });
              setCreatedData({ properties: 0, areas: 0, campaigns: 0 });
              setStatus('idle');
              setMessage('Demo data has been cleared. You can now seed fresh data.');
              await loadExistingData();
            } catch (error) {
              console.error("Error clearing data:", error);
              setStatus('error');
              setMessage(`Error clearing data: ${error.message || 'Unknown error'}. Please try again.`);
            }
          }
        }
      ]
    );
  };

  const handleNavigate = (screen) => {
    if (screen === 'Dashboard') {
      navigation.navigate('Main', { screen: 'Dashboard' });
    } else if (screen === 'Browse') {
      navigation.navigate('Main', { screen: 'Browse' });
    }
  };

  const handleTryAgain = () => {
    setStatus('idle');
    setMessage('');
    setProgress(0);
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[ElaviewColors.background, ElaviewColors.backgroundSecondary] as [string, string]}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <BlurView intensity={20} style={styles.headerBlur}>
            <View style={styles.headerContent}>
              <View style={styles.headerIcon}>
                <Ionicons name="flash" size={24} color="white" />
              </View>
              <Text style={styles.headerTitle}>Elaview Demo Data</Text>
            </View>
          </BlurView>
        </View>

        {/* Status Content */}
        <View style={styles.content}>
          <StatusCard
            status={status}
            message={message}
            progress={progress}
            createdData={createdData}
            existingData={existingData}
            onNavigate={handleNavigate}
            onTryAgain={handleTryAgain}
            onClearData={handleClearData}
          />
        </View>

        {/* Seed Button (only in idle state) */}
        {status === 'idle' && (
          <View style={styles.bottomButton}>
            <TouchableOpacity
              style={styles.seedButton}
              onPress={handleSeedData}
              disabled={!user}
            >
              <LinearGradient
                colors={user 
                  ? [ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]
                  : [ElaviewColors.textSecondary, ElaviewColors.textLight] as [string, string]
                }
                style={styles.seedButtonGradient}
              >
                {user ? (
                  <>
                    <Ionicons name="trophy" size={24} color="white" />
                    <Text style={styles.seedButtonText}>Create Property Portfolio</Text>
                  </>
                ) : (
                  <>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.seedButtonText}>Loading User...</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    margin: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  headerBlur: {
    padding: ElaviewSpacing.lg,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ElaviewSpacing.md,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.lg,
    backgroundColor: ElaviewColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    margin: ElaviewSpacing.lg,
  },
  statusContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.lg,
  },
  seedingIcon: {
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
  },
  seedingIconGradient: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearingIcon: {
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
  },
  clearingIconGradient: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIcon: {
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
  },
  successIconGradient: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorIcon: {
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
  },
  errorIconGradient: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  statusMessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  progressSection: {
    width: '100%',
    marginVertical: ElaviewSpacing.lg,
  },
  progressContainer: {
    backgroundColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.full,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.sm,
  },
  progressBar: {
    height: '100%',
    backgroundColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.full,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
  },
  createdDataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ElaviewSpacing.md,
    marginVertical: ElaviewSpacing.lg,
    justifyContent: 'center',
  },
  createdDataCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    minWidth: 100,
  },
  createdDataCardGradient: {
    padding: ElaviewSpacing.lg,
    alignItems: 'center',
  },
  createdDataLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.success,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  createdDataValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ElaviewColors.success,
    marginTop: ElaviewSpacing.sm,
  },
  successActions: {
    width: '100%',
    gap: ElaviewSpacing.md,
  },
  dashboardButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  dashboardButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.xl,
  },
  dashboardButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  browseButton: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingVertical: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.xl,
    alignItems: 'center',
  },
  browseButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  tryAgainButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    marginTop: ElaviewSpacing.lg,
  },
  tryAgainButtonGradient: {
    paddingVertical: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.xl,
    alignItems: 'center',
  },
  tryAgainButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  idleContainer: {
    flex: 1,
  },
  idleContent: {
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
  },
  idleIcon: {
    borderRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
  },
  idleIconGradient: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  idleDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.xl,
  },
  existingDataCard: {
    width: '100%',
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.warning + '40',
  },
  existingDataBlur: {
    padding: ElaviewSpacing.lg,
  },
  existingDataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    marginBottom: ElaviewSpacing.md,
  },
  existingDataTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.warning,
  },
  existingDataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ElaviewSpacing.sm,
  },
  existingDataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ElaviewColors.warning + '20',
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.lg,
    gap: ElaviewSpacing.xs,
  },
  existingDataItemLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textTransform: 'capitalize',
  },
  existingDataBadge: {
    backgroundColor: ElaviewColors.textSecondary,
    paddingHorizontal: ElaviewSpacing.xs,
    paddingVertical: 2,
    borderRadius: ElaviewBorderRadius.sm,
  },
  existingDataBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  featuresCard: {
    width: '100%',
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.info + '40',
  },
  featuresBlur: {
    padding: ElaviewSpacing.lg,
  },
  featuresHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    marginBottom: ElaviewSpacing.md,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.info,
  },
  featuresGrid: {
    gap: ElaviewSpacing.sm,
    marginBottom: ElaviewSpacing.lg,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    backgroundColor: ElaviewColors.info + '10',
    padding: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.lg,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '500',
    color: ElaviewColors.text,
    flex: 1,
  },
  proTipCard: {
    backgroundColor: ElaviewColors.warning + '10',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.warning + '40',
  },
  proTipTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.warning,
    marginBottom: ElaviewSpacing.xs,
  },
  proTipText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    lineHeight: 18,
  },
  actionButtons: {
    width: '100%',
    gap: ElaviewSpacing.md,
  },
  createButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.xl,
  },
  createButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  clearButton: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.warning + '40',
    borderRadius: ElaviewBorderRadius.lg,
    paddingVertical: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.xl,
  },
  clearButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ElaviewSpacing.sm,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.warning,
  },
  bottomButton: {
    padding: ElaviewSpacing.lg,
  },
  seedButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  seedButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.lg,
    paddingHorizontal: ElaviewSpacing.xl,
  },
  seedButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
});