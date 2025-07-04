// File: src/components/PaymentSettingsPanel.tsx
// Mobile-optimized payment settings panel with Stripe configuration

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  Modal,
  ActivityIndicator,
  Vibration,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
// Mock PaymentSettings service since it's not available in entities
const PaymentSettings = {
  async list() {
    return Promise.resolve([]);
  },
  async create(data: any) {
    return Promise.resolve({ id: '1', ...data });
  },
  async update(id: string, data: any) {
    return Promise.resolve({ id, ...data });
  }
};
import { ElaviewColors } from '../constants/design';

interface PaymentSettingsPanelProps {}

const PaymentSettingsPanel: React.FC<PaymentSettingsPanelProps> = () => {
  const [settings, setSettings] = useState({
    stripe_publishable_key: '',
    stripe_secret_key: '',
    environment: 'test',
    currency: 'USD',
    tax_rate: 0,
    is_enabled: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [showEnvironmentPicker, setShowEnvironmentPicker] = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [saveMessage, setSaveMessage] = useState({ type: '', message: '' });
  const [existingSettingsId, setExistingSettingsId] = useState<string | null>(null);

  const environments = [
    { value: 'test', label: 'Test Mode' },
    { value: 'live', label: 'Live Mode' },
  ];

  const currencies = [
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'GBP', label: 'GBP - British Pound' },
    { value: 'CAD', label: 'CAD - Canadian Dollar' },
  ];

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settingsList = await PaymentSettings.list();
      if (settingsList.length > 0) {
        const existing = settingsList[0];
        setSettings(existing);
        setExistingSettingsId(existing.id);
      }
    } catch (error) {
      console.error('Error loading payment settings:', error);
    }
    setIsLoading(false);
  };

  const showMessage = (type: 'success' | 'error', message: string) => {
    setSaveMessage({ type, message });
    setTimeout(() => setSaveMessage({ type: '', message: '' }), 3000);
  };

  const validateSettings = () => {
    if (!settings.stripe_publishable_key.trim()) {
      throw new Error('Stripe publishable key is required');
    }

    if (settings.is_enabled && !settings.stripe_secret_key.trim()) {
      throw new Error('Stripe secret key is required when payments are enabled');
    }

    // Validate key formats
    if (settings.environment === 'test') {
      if (!settings.stripe_publishable_key.startsWith('pk_test_')) {
        throw new Error('Test publishable key should start with pk_test_');
      }
      if (settings.stripe_secret_key && !settings.stripe_secret_key.startsWith('sk_test_')) {
        throw new Error('Test secret key should start with sk_test_');
      }
    } else {
      if (!settings.stripe_publishable_key.startsWith('pk_live_')) {
        throw new Error('Live publishable key should start with pk_live_');
      }
      if (settings.stripe_secret_key && !settings.stripe_secret_key.startsWith('sk_live_')) {
        throw new Error('Live secret key should start with sk_live_');
      }
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    Vibration.vibrate(50);

    try {
      validateSettings();

      const settingsData = {
        ...settings,
        tax_rate: parseFloat(settings.tax_rate.toString()) || 0,
      };

      if (existingSettingsId) {
        await PaymentSettings.update(existingSettingsId, settingsData);
      } else {
        const newSettings = await PaymentSettings.create(settingsData);
        setExistingSettingsId(newSettings.id);
      }

      showMessage('success', 'Payment settings saved successfully!');
      Vibration.vibrate(50);
    } catch (error) {
      console.error('Error saving payment settings:', error);
      showMessage('error', error.message || 'Failed to save payment settings');
      Vibration.vibrate(100);
    }
    setIsSaving(false);
  };

  const handleTestConnection = async () => {
    if (!settings.stripe_publishable_key) {
      showMessage('error', 'Please enter a publishable key first');
      return;
    }

    setIsTesting(true);
    Vibration.vibrate(50);

    try {
      // Mock Stripe test - replace with actual Stripe integration when package is installed
      if (settings.stripe_publishable_key.startsWith('pk_test_') || settings.stripe_publishable_key.startsWith('pk_live_')) {
        showMessage('success', 'Stripe key format is valid!');
        Vibration.vibrate(50);
      } else {
        throw new Error('Invalid Stripe key format');
      }
    } catch (error) {
      showMessage('error', `Connection test failed: ${error.message}`);
      Vibration.vibrate(100);
    }
    setIsTesting(false);
  };

  const handleEnvironmentSelect = (environment: string) => {
    Vibration.vibrate(50);
    setSettings(prev => ({ ...prev, environment }));
    setShowEnvironmentPicker(false);
  };

  const handleCurrencySelect = (currency: string) => {
    Vibration.vibrate(50);
    setSettings(prev => ({ ...prev, currency }));
    setShowCurrencyPicker(false);
  };

  const getSelectedEnvironmentLabel = () => {
    const selected = environments.find(env => env.value === settings.environment);
    return selected ? selected.label : 'Select Environment';
  };

  const getSelectedCurrencyLabel = () => {
    const selected = currencies.find(curr => curr.value === settings.currency);
    return selected ? selected.label : 'Select Currency';
  };

  const renderPicker = (
    visible: boolean,
    onClose: () => void,
    title: string,
    options: { value: string; label: string }[],
    selectedValue: string,
    onSelect: (value: string) => void
  ) => (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.pickerOverlay}>
        <BlurView intensity={20} style={styles.pickerBlur}>
          <TouchableOpacity
            style={styles.pickerDismiss}
            onPress={onClose}
            activeOpacity={1}
          />
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{title}</Text>
              <TouchableOpacity onPress={onClose} style={styles.pickerClose}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.pickerContent}>
              {options.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.pickerOption,
                    selectedValue === option.value && styles.selectedPickerOption
                  ]}
                  onPress={() => onSelect(option.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    selectedValue === option.value && styles.selectedPickerOptionText
                  ]}>
                    {option.label}
                  </Text>
                  {selectedValue === option.value && (
                    <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </BlurView>
      </View>
    </Modal>
  );

  const renderAlert = () => {
    if (!saveMessage.message) return null;

    return (
      <View style={[
        styles.alert,
        saveMessage.type === 'success' ? styles.successAlert : styles.errorAlert
      ]}>
        <BlurView intensity={10} style={styles.alertBlur}>
          <View style={styles.alertContent}>
            <Ionicons 
              name={saveMessage.type === 'success' ? 'checkmark-circle' : 'warning'}
              size={20}
              color={saveMessage.type === 'success' ? '#10B981' : '#EF4444'}
            />
            <Text style={[
              styles.alertText,
              saveMessage.type === 'success' ? styles.successText : styles.errorText
            ]}>
              {saveMessage.message}
            </Text>
          </View>
        </BlurView>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={ElaviewColors.primary} />
        <Text style={styles.loadingText}>Loading payment settings...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="card" size={32} color={ElaviewColors.primary} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Payment Settings</Text>
            <Text style={styles.headerSubtitle}>Configure Stripe payment integration</Text>
          </View>
        </View>

        {/* Alert */}
        {renderAlert()}

        {/* Settings Card */}
        <View style={styles.settingsCard}>
          <BlurView intensity={20} style={styles.settingsBlur}>
            <View style={styles.settingsContent}>
              <Text style={styles.cardTitle}>Stripe Configuration</Text>

              {/* Enable Payments Toggle */}
              <View style={styles.toggleContainer}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleLabel}>Enable Stripe Payments</Text>
                  <Text style={styles.toggleDescription}>Allow users to pay with credit cards</Text>
                </View>
                <Switch
                  value={settings.is_enabled}
                  onValueChange={(value) => {
                    Vibration.vibrate(50);
                    setSettings(prev => ({ ...prev, is_enabled: value }));
                  }}
                  trackColor={{ false: '#E5E7EB', true: ElaviewColors.primary }}
                  thumbColor={settings.is_enabled ? 'white' : '#F3F4F6'}
                />
              </View>

              {/* Environment and Currency */}
              <View style={styles.selectRow}>
                <View style={styles.selectContainer}>
                  <Text style={styles.inputLabel}>Environment</Text>
                  <TouchableOpacity
                    style={styles.selectInput}
                    onPress={() => setShowEnvironmentPicker(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.selectText}>{getSelectedEnvironmentLabel()}</Text>
                    <Ionicons name="chevron-down" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.selectContainer}>
                  <Text style={styles.inputLabel}>Currency</Text>
                  <TouchableOpacity
                    style={styles.selectInput}
                    onPress={() => setShowCurrencyPicker(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.selectText}>{getSelectedCurrencyLabel()}</Text>
                    <Ionicons name="chevron-down" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Publishable Key */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Stripe Publishable Key *</Text>
                <TextInput
                  style={styles.textInput}
                  value={settings.stripe_publishable_key}
                  onChangeText={(text) => setSettings(prev => ({ ...prev, stripe_publishable_key: text }))}
                  placeholder={settings.environment === 'test' ? 'pk_test_...' : 'pk_live_...'}
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.inputHelp}>This key is safe to use in client-side code</Text>
              </View>

              {/* Secret Key */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>
                  Stripe Secret Key {settings.is_enabled && '*'}
                </Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    value={settings.stripe_secret_key}
                    onChangeText={(text) => setSettings(prev => ({ ...prev, stripe_secret_key: text }))}
                    placeholder={settings.environment === 'test' ? 'sk_test_...' : 'sk_live_...'}
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showSecretKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowSecretKey(!showSecretKey)}
                    activeOpacity={0.8}
                  >
                    <Ionicons 
                      name={showSecretKey ? 'eye-off' : 'eye'} 
                      size={20} 
                      color="#6B7280" 
                    />
                  </TouchableOpacity>
                </View>
                <Text style={styles.inputHelp}>
                  Keep this key secure and never expose it in client-side code
                </Text>
              </View>

              {/* Tax Rate */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Tax Rate (%)</Text>
                <TextInput
                  style={styles.textInput}
                  value={settings.tax_rate.toString()}
                  onChangeText={(text) => setSettings(prev => ({ ...prev, tax_rate: parseFloat(text) || 0 }))}
                  placeholder="0.00"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                />
              </View>

              {/* Test Mode Warning */}
              {settings.environment === 'test' && (
                <View style={styles.warningContainer}>
                  <BlurView intensity={10} style={styles.warningBlur}>
                    <View style={styles.warningContent}>
                      <Ionicons name="warning" size={20} color="#3B82F6" />
                      <View style={styles.warningText}>
                        <Text style={styles.warningTitle}>Test Mode</Text>
                        <Text style={styles.warningDescription}>
                          Use test card 4242 4242 4242 4242 with any future expiry date and any 3-digit CVC.
                        </Text>
                      </View>
                    </View>
                  </BlurView>
                </View>
              )}

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={styles.testButton}
                  onPress={handleTestConnection}
                  disabled={!settings.stripe_publishable_key || isTesting}
                  activeOpacity={0.8}
                >
                  {isTesting ? (
                    <ActivityIndicator size="small" color={ElaviewColors.primary} />
                  ) : (
                    <Text style={styles.testButtonText}>Test Connection</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSave}
                  disabled={isSaving}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.saveGradient}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Ionicons name="save" size={20} color="white" />
                    )}
                    <Text style={styles.saveButtonText}>
                      {isSaving ? 'Saving...' : 'Save Settings'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </BlurView>
        </View>
      </ScrollView>

      {/* Pickers */}
      {renderPicker(
        showEnvironmentPicker,
        () => setShowEnvironmentPicker(false),
        'Select Environment',
        environments,
        settings.environment,
        handleEnvironmentSelect
      )}

      {renderPicker(
        showCurrencyPicker,
        () => setShowCurrencyPicker(false),
        'Select Currency',
        currencies,
        settings.currency,
        handleCurrencySelect
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
  },
  headerIcon: {
    width: 64,
    height: 64,
    backgroundColor: `${ElaviewColors.primary}20`,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  alert: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  successAlert: {
    borderWidth: 1,
    borderColor: '#10B981',
  },
  errorAlert: {
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  alertBlur: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  alertContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  alertText: {
    fontSize: 14,
    flex: 1,
  },
  successText: {
    color: '#065F46',
  },
  errorText: {
    color: '#991B1B',
  },
  settingsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  settingsBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  settingsContent: {
    padding: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  toggleInfo: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  toggleDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  selectRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  selectContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    fontSize: 14,
    color: '#1F2937',
  },
  selectInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 14,
    color: '#1F2937',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1F2937',
  },
  eyeButton: {
    padding: 12,
  },
  inputHelp: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  warningContainer: {
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  warningBlur: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    gap: 12,
  },
  warningText: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 4,
  },
  warningDescription: {
    fontSize: 12,
    color: '#3B82F6',
    lineHeight: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  testButton: {
    flex: 1,
    height: 48,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ElaviewColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  saveButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  saveGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  pickerBlur: {
    flex: 1,
  },
  pickerDismiss: {
    flex: 1,
  },
  pickerContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  pickerClose: {
    padding: 4,
  },
  pickerContent: {
    maxHeight: 300,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  selectedPickerOption: {
    backgroundColor: `${ElaviewColors.primary}15`,
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#1F2937',
  },
  selectedPickerOptionText: {
    color: ElaviewColors.primary,
    fontWeight: '600',
  },
});

export default PaymentSettingsPanel;