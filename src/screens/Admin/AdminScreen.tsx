// File: src/screens/Admin/AdminScreen.tsx
// Mobile Admin Dashboard for Elaview - System administration and management

import React, { useState, useEffect } from 'react';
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
  Image,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

// Custom Tab Component
const AdminTabs = ({ activeTab, onTabChange, tabs }) => {
  return (
    <View style={styles.tabsContainer}>
      <BlurView intensity={20} style={styles.tabsBlur}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onTabChange(tab.key)}
              style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            >
              {activeTab === tab.key ? (
                <LinearGradient
                  colors={[tab.color.replace('from-', '').replace(' to-', ',').split(',')[0] + '500', 
                          tab.color.replace('from-', '').replace(' to-', ',').split(',')[1] + '500'] as [string, string]}
                  style={styles.activeTabGradient}
                >
                  <Ionicons name={tab.icon as any} size={20} color="white" />
                  <Text style={styles.activeTabText}>{tab.label}</Text>
                </LinearGradient>
              ) : (
                <>
                  <Ionicons name={tab.icon as any} size={20} color={ElaviewColors.textSecondary} />
                  <Text style={styles.tabText}>{tab.label}</Text>
                </>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </BlurView>
    </View>
  );
};

// Stats Card Component
const StatsCard = ({ title, value, icon, color, bgColor, change }) => {
  return (
    <View style={styles.statsCard}>
      <LinearGradient
        colors={[bgColor + '20', bgColor + '10'] as [string, string]}
        style={styles.statsCardGradient}
      >
        <View style={styles.statsCardHeader}>
          <View style={[styles.statsIcon, { backgroundColor: color }]}>
            <Ionicons name={icon as any} size={24} color="white" />
          </View>
          <View style={[styles.changeBadge, { 
            backgroundColor: change.includes('needed') || change.includes('+') ? ElaviewColors.error + '20' : ElaviewColors.success + '20' 
          }]}>
            <Text style={[styles.changeBadgeText, { 
              color: change.includes('needed') || change.includes('+') ? ElaviewColors.error : ElaviewColors.success 
            }]}>
              {change}
            </Text>
          </View>
        </View>
        <Text style={styles.statsTitle}>{title}</Text>
        <Text style={styles.statsValue}>{value}</Text>
      </LinearGradient>
    </View>
  );
};

// User Card Component
const UserCard = ({ user, onRoleUpdate }) => {
  const [showRoleModal, setShowRoleModal] = useState(false);

  const handleRoleChange = (newRole) => {
    setShowRoleModal(false);
    onRoleUpdate(user.id, newRole);
  };

  return (
    <View style={styles.userCard}>
      <BlurView intensity={20} style={styles.userCardBlur}>
        <View style={styles.userCardContent}>
          <View style={styles.userInfo}>
            <View style={styles.userAvatarContainer}>
              <Image 
                source={{ 
                  uri: user.profile_image || `https://ui-avatars.com/api/?name=${user.full_name}&background=e574bc&color=fff&size=48`
                }}
                style={styles.userAvatar}
              />
              <View style={[styles.userRoleIndicator, { 
                backgroundColor: user.role === 'admin' ? ElaviewColors.primary : ElaviewColors.success 
              }]} />
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{user.full_name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
            </View>
          </View>
          <View style={styles.userActions}>
            <View style={[styles.roleBadge, { 
              backgroundColor: user.role === 'admin' ? ElaviewColors.primary + '20' : ElaviewColors.success + '20',
              borderColor: user.role === 'admin' ? ElaviewColors.primary + '40' : ElaviewColors.success + '40'
            }]}>
              <Text style={[styles.roleBadgeText, { 
                color: user.role === 'admin' ? ElaviewColors.primary : ElaviewColors.success 
              }]}>
                {user.role}
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.roleButton}
              onPress={() => setShowRoleModal(true)}
            >
              <Ionicons name="chevron-down" size={16} color={ElaviewColors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>

      {/* Role Selection Modal */}
      <Modal visible={showRoleModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <BlurView intensity={50} style={styles.modalBlur}>
            <View style={styles.roleModal}>
              <View style={styles.roleModalHeader}>
                <Text style={styles.roleModalTitle}>Change Role</Text>
                <TouchableOpacity onPress={() => setShowRoleModal(false)}>
                  <Ionicons name="close" size={24} color={ElaviewColors.text} />
                </TouchableOpacity>
              </View>
              {['user', 'admin'].map(role => (
                <TouchableOpacity
                  key={role}
                  style={[styles.roleOption, user.role === role && styles.selectedRoleOption]}
                  onPress={() => handleRoleChange(role)}
                >
                  <Text style={[styles.roleOptionText, user.role === role && styles.selectedRoleOptionText]}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </Text>
                  {user.role === role && (
                    <Ionicons name="checkmark" size={20} color={ElaviewColors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </BlurView>
        </View>
      </Modal>
    </View>
  );
};

// Property Card Component
const PropertyCard = ({ property, areas, bookings, owner, onView, onDelete }) => {
  return (
    <View style={styles.propertyCard}>
      <BlurView intensity={20} style={styles.propertyCardBlur}>
        <View style={styles.propertyCardContent}>
          <View style={styles.propertyInfo}>
            <Image 
              source={{ 
                uri: property.primary_image || 'https://via.placeholder.com/100x80/e574bc/ffffff?text=Property'
              }}
              style={styles.propertyImage}
            />
            <View style={styles.propertyDetails}>
              <Text style={styles.propertyName}>{property.name}</Text>
              <View style={styles.propertyOwner}>
                <Ionicons name="people" size={16} color={ElaviewColors.success} />
                <Text style={styles.propertyOwnerText}>Owner: {owner?.full_name || 'Unknown'}</Text>
              </View>
              <Text style={styles.propertyAddress}>{property.location?.address}</Text>
              <View style={styles.propertyStats}>
                <View style={styles.propertyStat}>
                  <Ionicons name="radio-button-on" size={16} color={ElaviewColors.info} />
                  <Text style={styles.propertyStatText}>{areas.length} areas</Text>
                </View>
                <View style={styles.propertyStat}>
                  <Ionicons name="bar-chart" size={16} color={ElaviewColors.primary} />
                  <Text style={styles.propertyStatText}>{bookings.length} bookings</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.propertyActions}>
            <TouchableOpacity style={styles.propertyViewButton} onPress={() => onView(property.id)}>
              <Ionicons name="eye" size={16} color={ElaviewColors.info} />
              <Text style={styles.propertyActionText}>View</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.propertyDeleteButton} onPress={() => onDelete(property.id)}>
              <Ionicons name="trash" size={16} color={ElaviewColors.error} />
              <Text style={[styles.propertyActionText, styles.propertyDeleteText]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </View>
  );
};

// Main Component
export default function AdminScreen({ navigation }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [areas, setAreas] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('users');

  const adminTabs = [
    { key: 'users', label: 'Users', icon: 'people', color: 'blue-cyan' },
    { key: 'properties', label: 'Properties', icon: 'business', color: 'green-emerald' },
    { key: 'bookings', label: 'Bookings', icon: 'bar-chart', color: 'purple-pink' },
    { key: 'messages', label: 'Messages', icon: 'chatbubble', color: 'orange-red' },
    { key: 'data', label: 'Mock Data', icon: 'server', color: 'indigo-purple' },
    { key: 'system', label: 'System', icon: 'settings', color: 'gray-gray' },
  ];

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      // Simulate admin check
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockUser = {
        id: 'admin123',
        full_name: 'Admin User',
        email: 'admin@elaview.com',
        role: 'admin'
      };
      
      if (mockUser.role !== 'admin') {
        navigation.navigate('Main', { screen: 'Dashboard' });
        return;
      }
      
      setCurrentUser(mockUser);
      await loadAllData();
    } catch (error) {
      console.error('Error checking admin access:', error);
      navigation.navigate('Main', { screen: 'Dashboard' });
    }
    setIsLoading(false);
  };

  const loadAllData = async () => {
    try {
      // Simulate API calls
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock data
      const mockUsers = [
        {
          id: '1',
          full_name: 'John Doe',
          email: 'john@example.com',
          role: 'user',
          profile_image: null
        },
        {
          id: '2',
          full_name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'admin',
          profile_image: null
        },
        {
          id: '3',
          full_name: 'Bob Johnson',
          email: 'bob@example.com',
          role: 'user',
          profile_image: null
        }
      ];

      const mockProperties = [
        {
          id: '1',
          name: 'Times Square Digital Tower',
          location: { address: '1540 Broadway, New York, NY 10036' },
          owner_id: '1',
          primary_image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?q=80&w=100&h=80&auto=format&fit=crop'
        },
        {
          id: '2',
          name: 'Hollywood Boulevard Marquee',
          location: { address: '6801 Hollywood Blvd, Los Angeles, CA 90028' },
          owner_id: '2',
          primary_image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?q=80&w=100&h=80&auto=format&fit=crop'
        }
      ];

      setUsers(mockUsers);
      setProperties(mockProperties);
      setAreas([
        { id: '1', property_id: '1' },
        { id: '2', property_id: '1' },
        { id: '3', property_id: '2' }
      ]);
      setBookings([
        { id: '1', property_id: '1', status: 'active' },
        { id: '2', property_id: '2', status: 'pending' }
      ]);
      setMessages([
        { id: '1', is_read: false },
        { id: '2', is_read: true },
        { id: '3', is_read: false }
      ]);
      setInvoices([
        { id: '1', amount: 5000, status: 'paid' },
        { id: '2', amount: 3000, status: 'pending' }
      ]);
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadAllData();
    setIsRefreshing(false);
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ));
      Alert.alert('Success', `User role updated to ${newRole}`);
    } catch (error) {
      console.error('Error updating user role:', error);
      Alert.alert('Error', 'Failed to update user role');
    }
  };

  const handleDeleteProperty = (propertyId) => {
    Alert.alert(
      'Delete Property',
      'Are you sure you want to delete this property and all its advertising areas? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Simulate API call
              await new Promise(resolve => setTimeout(resolve, 500));
              setProperties(properties.filter(p => p.id !== propertyId));
              setAreas(areas.filter(a => a.property_id !== propertyId));
              Alert.alert('Success', 'Property deleted successfully');
            } catch (error) {
              console.error('Error deleting property:', error);
              Alert.alert('Error', 'Failed to delete property');
            }
          }
        }
      ]
    );
  };

  const getSystemStats = () => {
    const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.amount || 0), 0);
    const activeBookings = bookings.filter(b => b.status === 'active').length;
    const pendingApprovals = bookings.filter(b => b.status === 'pending' || b.status === 'pending_approval').length;
    const unreadMessages = messages.filter(m => !m.is_read).length;
    
    return { totalRevenue, activeBookings, pendingApprovals, unreadMessages };
  };

  const filteredUsers = users.filter(user => 
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[ElaviewColors.background, ElaviewColors.backgroundSecondary] as [string, string]}
          style={styles.loadingContainer}
        >
          <View style={styles.loadingContent}>
            <LinearGradient
              colors={[ElaviewColors.warning, ElaviewColors.warning + '80'] as [string, string]}
              style={styles.loadingIcon}
            >
              <ActivityIndicator size="large" color="white" />
            </LinearGradient>
            <Text style={styles.loadingText}>Loading admin dashboard...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[ElaviewColors.background, ElaviewColors.backgroundSecondary] as [string, string]}
          style={styles.container}
        >
          <View style={styles.accessDeniedContainer}>
            <BlurView intensity={20} style={styles.accessDeniedBlur}>
              <View style={styles.accessDeniedContent}>
                <View style={styles.accessDeniedIcon}>
                  <Ionicons name="shield" size={40} color={ElaviewColors.error} />
                </View>
                <Text style={styles.accessDeniedTitle}>Access Denied</Text>
                <Text style={styles.accessDeniedDescription}>
                  You don't have permission to access the admin area.
                </Text>
                <TouchableOpacity
                  style={styles.accessDeniedButton}
                  onPress={() => navigation.navigate('Main', { screen: 'Dashboard' })}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.accessDeniedButtonGradient}
                  >
                    <Text style={styles.accessDeniedButtonText}>Return to Dashboard</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </BlurView>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  const stats = getSystemStats();

  const renderTabContent = () => {
    switch (activeTab) {
      case 'users':
        return (
          <View style={styles.tabContent}>
            {/* Search */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={ElaviewColors.textSecondary} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search users..."
                placeholderTextColor={ElaviewColors.textSecondary}
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
            </View>
            
            {/* Users List */}
            <FlatList
              data={filteredUsers}
              renderItem={({ item }) => (
                <UserCard user={item} onRoleUpdate={handleUpdateUserRole} />
              )}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.usersList}
              showsVerticalScrollIndicator={false}
            />
          </View>
        );

      case 'properties':
        return (
          <View style={styles.tabContent}>
            <FlatList
              data={properties}
              renderItem={({ item }) => {
                const propertyAreas = areas.filter(area => area.property_id === item.id);
                const propertyBookings = bookings.filter(booking => booking.property_id === item.id);
                const owner = users.find(u => u.id === item.owner_id);
                
                return (
                  <PropertyCard
                    property={item}
                    areas={propertyAreas}
                    bookings={propertyBookings}
                    owner={owner}
                    onView={(id) => navigation.navigate('PropertyManagement', { propertyId: id })}
                    onDelete={handleDeleteProperty}
                  />
                );
              }}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.propertiesList}
              showsVerticalScrollIndicator={false}
            />
          </View>
        );

      case 'system':
        return (
          <View style={styles.tabContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.systemSection}>
                <View style={styles.systemSectionHeader}>
                  <Ionicons name="server" size={24} color={ElaviewColors.info} />
                  <Text style={styles.systemSectionTitle}>Data Management</Text>
                </View>
                <View style={styles.systemActions}>
                  <TouchableOpacity style={styles.systemButton} onPress={handleRefresh}>
                    <Ionicons name="refresh" size={20} color={ElaviewColors.text} />
                    <Text style={styles.systemButtonText}>Refresh All Data</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.systemButton}>
                    <Ionicons name="download" size={20} color={ElaviewColors.text} />
                    <Text style={styles.systemButtonText}>Export System Data</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.systemSection}>
                <View style={styles.systemSectionHeader}>
                  <Ionicons name="pulse" size={24} color={ElaviewColors.success} />
                  <Text style={styles.systemSectionTitle}>System Monitoring</Text>
                </View>
                <View style={styles.statusCards}>
                  <View style={styles.statusCard}>
                    <LinearGradient
                      colors={[ElaviewColors.success + '20', ElaviewColors.success + '10'] as [string, string]}
                      style={styles.statusCardGradient}
                    >
                      <View style={styles.statusIndicator}>
                        <View style={styles.statusDot} />
                        <Text style={styles.statusText}>All Systems Operational</Text>
                      </View>
                    </LinearGradient>
                  </View>
                  <View style={styles.statusCard}>
                    <LinearGradient
                      colors={[ElaviewColors.info + '20', ElaviewColors.info + '10'] as [string, string]}
                      style={styles.statusCardGradient}
                    >
                      <View style={styles.statusIndicator}>
                        <View style={[styles.statusDot, { backgroundColor: ElaviewColors.info }]} />
                        <Text style={styles.statusText}>Connected & Optimized</Text>
                      </View>
                    </LinearGradient>
                  </View>
                </View>
              </View>

              <View style={styles.dataSeederSection}>
                <TouchableOpacity
                  style={styles.dataSeederButton}
                  onPress={() => navigation.navigate('DataSeeder')}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.dataSeederButtonGradient}
                  >
                    <Ionicons name="server" size={20} color="white" />
                    <Text style={styles.dataSeederButtonText}>Access Data Seeder</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <Text style={styles.dataSeederDescription}>
                  Generate sample properties and advertising areas for testing
                </Text>
              </View>
            </ScrollView>
          </View>
        );

      default:
        return (
          <View style={styles.tabContent}>
            <View style={styles.comingSoonContainer}>
              <Ionicons name="construct" size={40} color={ElaviewColors.textSecondary} />
              <Text style={styles.comingSoonTitle}>Coming Soon</Text>
              <Text style={styles.comingSoonDescription}>
                This section is under development and will be available soon.
              </Text>
            </View>
          </View>
        );
    }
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
                <Ionicons name="trophy" size={32} color="white" />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.headerTitle}>Admin Dashboard</Text>
                <Text style={styles.headerSubtitle}>System administration for Elaview</Text>
              </View>
            </View>
          </BlurView>
        </View>

        {/* Stats Cards */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.statsContainer}
          contentContainerStyle={styles.statsContent}
        >
          <StatsCard
            title="Total Users"
            value={users.length}
            icon="people"
            color={ElaviewColors.info}
            bgColor={ElaviewColors.info}
            change="+12"
          />
          <StatsCard
            title="Total Properties"
            value={properties.length}
            icon="business"
            color={ElaviewColors.success}
            bgColor={ElaviewColors.success}
            change="+8"
          />
          <StatsCard
            title="Total Revenue"
            value={`$${stats.totalRevenue.toLocaleString()}`}
            icon="cash"
            color={ElaviewColors.primary}
            bgColor={ElaviewColors.primary}
            change="+24%"
          />
          <StatsCard
            title="Pending Approvals"
            value={stats.pendingApprovals}
            icon="warning"
            color={stats.pendingApprovals > 0 ? ElaviewColors.error : ElaviewColors.success}
            bgColor={stats.pendingApprovals > 0 ? ElaviewColors.error : ElaviewColors.success}
            change={stats.pendingApprovals > 0 ? "Action needed" : "All clear"}
          />
        </ScrollView>

        {/* Tabs */}
        <AdminTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          tabs={adminTabs}
        />

        {/* Tab Content */}
        <ScrollView
          style={styles.contentContainer}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          {renderTabContent()}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
  },
  accessDeniedContainer: {
    flex: 1,
    padding: ElaviewSpacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accessDeniedBlur: {
    borderRadius: ElaviewBorderRadius.xl,
    padding: ElaviewSpacing.xl,
    alignItems: 'center',
  },
  accessDeniedContent: {
    alignItems: 'center',
  },
  accessDeniedIcon: {
    width: 80,
    height: 80,
    borderRadius: ElaviewBorderRadius.xl,
    backgroundColor: ElaviewColors.error + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  accessDeniedTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
    textAlign: 'center',
  },
  accessDeniedDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.lg,
    lineHeight: 24,
  },
  accessDeniedButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  accessDeniedButtonGradient: {
    paddingHorizontal: ElaviewSpacing.xl,
    paddingVertical: ElaviewSpacing.md,
  },
  accessDeniedButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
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
    gap: ElaviewSpacing.md,
  },
  headerIcon: {
    width: 60,
    height: 60,
    borderRadius: ElaviewBorderRadius.xl,
    backgroundColor: ElaviewColors.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ElaviewColors.warning,
  },
  headerSubtitle: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    marginTop: 4,
  },
  statsContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  statsContent: {
    paddingHorizontal: ElaviewSpacing.lg,
    gap: ElaviewSpacing.md,
  },
  statsCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    width: 200,
  },
  statsCardGradient: {
    padding: ElaviewSpacing.lg,
    position: 'relative',
  },
  statsCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  statsIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeBadge: {
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: 4,
    borderRadius: ElaviewBorderRadius.full,
  },
  changeBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  statsTitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: 4,
  },
  statsValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  tabsContainer: {
    marginHorizontal: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  tabsBlur: {
    padding: ElaviewSpacing.sm,
  },
  tabsContent: {
    gap: ElaviewSpacing.sm,
    paddingHorizontal: ElaviewSpacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    minWidth: 120,
  },
  activeTab: {
    overflow: 'hidden',
  },
  activeTabGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  activeTabText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  tabText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
  },
  contentContainer: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    padding: ElaviewSpacing.lg,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingHorizontal: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
  },
  searchIcon: {
    marginRight: ElaviewSpacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
  },
  usersList: {
    gap: ElaviewSpacing.md,
  },
  userCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  userCardBlur: {
    padding: ElaviewSpacing.lg,
  },
  userCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.md,
    flex: 1,
  },
  userAvatarContainer: {
    position: 'relative',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.lg,
  },
  userRoleIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: ElaviewBorderRadius.full,
    borderWidth: 2,
    borderColor: 'white',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  userEmail: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.md,
  },
  roleBadge: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.full,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  roleButton: {
    width: 32,
    height: 32,
    borderRadius: ElaviewBorderRadius.lg,
    backgroundColor: ElaviewColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalBlur: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  roleModal: {
    backgroundColor: ElaviewColors.surface,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    maxHeight: '50%',
  },
  roleModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  roleModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  roleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  selectedRoleOption: {
    backgroundColor: ElaviewColors.primary + '10',
  },
  roleOptionText: {
    fontSize: 16,
    color: ElaviewColors.text,
  },
  selectedRoleOptionText: {
    color: ElaviewColors.primary,
    fontWeight: 'bold',
  },
  propertiesList: {
    gap: ElaviewSpacing.lg,
  },
  propertyCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  propertyCardBlur: {
    padding: ElaviewSpacing.lg,
  },
  propertyCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  propertyInfo: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
    flex: 1,
  },
  propertyImage: {
    width: 80,
    height: 60,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  propertyDetails: {
    flex: 1,
  },
  propertyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.sm,
  },
  propertyOwner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.xs,
    marginBottom: ElaviewSpacing.sm,
  },
  propertyOwnerText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
  },
  propertyAddress: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.sm,
  },
  propertyStats: {
    flexDirection: 'row',
    gap: ElaviewSpacing.lg,
  },
  propertyStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  propertyStatText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  propertyActions: {
    gap: ElaviewSpacing.sm,
  },
  propertyViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.xs,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
  },
  propertyDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.xs,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    backgroundColor: ElaviewColors.error + '10',
    borderWidth: 1,
    borderColor: ElaviewColors.error + '40',
    borderRadius: ElaviewBorderRadius.lg,
  },
  propertyActionText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  propertyDeleteText: {
    color: ElaviewColors.error,
  },
  systemSection: {
    marginBottom: ElaviewSpacing.xl,
  },
  systemSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    marginBottom: ElaviewSpacing.lg,
  },
  systemSectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  systemActions: {
    gap: ElaviewSpacing.md,
  },
  systemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
  },
  systemButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  statusCards: {
    gap: ElaviewSpacing.md,
  },
  statusCard: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  statusCardGradient: {
    padding: ElaviewSpacing.lg,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: ElaviewBorderRadius.full,
    backgroundColor: ElaviewColors.success,
  },
  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  dataSeederSection: {
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
    paddingTop: ElaviewSpacing.lg,
  },
  dataSeederButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
    marginBottom: ElaviewSpacing.sm,
  },
  dataSeederButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.sm,
    paddingHorizontal: ElaviewSpacing.xl,
    paddingVertical: ElaviewSpacing.md,
  },
  dataSeederButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  dataSeederDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  comingSoonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.xl,
  },
  comingSoonTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.sm,
  },
  comingSoonDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});