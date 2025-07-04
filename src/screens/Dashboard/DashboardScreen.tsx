import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { Bell, Target, Building, DollarSign, TrendingUp, Plus, Clock, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { ElaviewTheme } from '../../theme';
import { ElaviewButton } from '../../components/ui/Button';
import { DashboardStackScreenProps } from '../../navigation/types';

type Props = DashboardStackScreenProps<'DashboardHome'>;

const DashboardScreen: React.FC<Props> = ({ navigation }) => {
  // Mock data for stats
  const stats = {
    activeCampaigns: 12,
    properties: 8,
    totalRevenue: 45250,
    monthlyGrowth: 12.5,
  };

  // Mock recent activity data
  const recentActivity = [
    {
      id: '1',
      type: 'campaign',
      title: 'Summer Sale Campaign',
      description: 'Campaign started for Villa Marina',
      time: '2 hours ago',
      icon: Target,
    },
    {
      id: '2',
      type: 'property',
      title: 'New Property Listed',
      description: 'Beach House added to portfolio',
      time: '5 hours ago',
      icon: Building,
    },
    {
      id: '3',
      type: 'revenue',
      title: 'Payment Received',
      description: '$3,500 from Ocean View Resort',
      time: '1 day ago',
      icon: DollarSign,
    },
  ];

  const handleNotificationPress = () => {
    navigation.navigate('Notifications');
  };

  const handleCreateCampaign = () => {
    navigation.navigate('CampaignCreate');
  };

  const handleViewCampaign = (campaignId: string) => {
    navigation.navigate('CampaignDetails', { campaignId });
  };

  const renderStatCard = (
    title: string,
    value: string | number,
    icon: React.ComponentType<any>,
    color: string,
    trend?: number
  ) => (
    <View style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        {React.createElement(icon, { size: 24, color })}
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {trend && (
        <View style={styles.trendContainer}>
          <TrendingUp size={16} color={ElaviewTheme.colors.success} />
          <Text style={[styles.trendText, { color: ElaviewTheme.colors.success }]}>
            {trend}%
          </Text>
        </View>
      )}
    </View>
  );

  const renderActivityItem = (item: typeof recentActivity[0]) => (
    <Pressable
      key={item.id}
      style={styles.activityItem}
      onPress={() => item.type === 'campaign' && handleViewCampaign('1')}
    >
      <View style={[styles.activityIcon, { backgroundColor: `${ElaviewTheme.colors.primary}10` }]}>
        <item.icon size={20} color={ElaviewTheme.colors.primary} />
      </View>
      <View style={styles.activityContent}>
        <Text style={styles.activityTitle}>{item.title}</Text>
        <Text style={styles.activityDescription}>{item.description}</Text>
        <View style={styles.activityTime}>
          <Clock size={12} color={ElaviewTheme.colors.textTertiary} />
          <Text style={styles.activityTimeText}>{item.time}</Text>
        </View>
      </View>
      <ChevronRight size={20} color={ElaviewTheme.colors.textTertiary} />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <TouchableOpacity onPress={handleNotificationPress} style={styles.notificationButton}>
            <Bell size={24} color={ElaviewTheme.colors.text} />
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>3</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {renderStatCard(
            'Active Campaigns',
            stats.activeCampaigns,
            Target,
            ElaviewTheme.colors.primary,
            stats.monthlyGrowth
          )}
          {renderStatCard(
            'Properties',
            stats.properties,
            Building,
            ElaviewTheme.colors.secondary
          )}
          {renderStatCard(
            'Total Revenue',
            `$${(stats.totalRevenue / 1000).toFixed(1)}k`,
            DollarSign,
            ElaviewTheme.colors.tertiary
          )}
          {renderStatCard(
            'Growth',
            `+${stats.monthlyGrowth}%`,
            TrendingUp,
            ElaviewTheme.colors.info
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActions}>
            <ElaviewButton
              title="Create Campaign"
              onPress={handleCreateCampaign}
              variant="primary"
              style={styles.primaryButton}
            />
            <TouchableOpacity style={styles.secondaryAction}>
              <LinearGradient
                colors={[`${ElaviewTheme.colors.secondary}10`, `${ElaviewTheme.colors.secondary}05`]}
                style={styles.secondaryActionGradient}
              >
                <Plus size={20} color={ElaviewTheme.colors.secondary} />
                <Text style={styles.secondaryActionText}>Add Property</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.activityList}>
            {recentActivity.map(renderActivityItem)}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewTheme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ElaviewTheme.spacing.md,
    paddingVertical: ElaviewTheme.spacing.md,
  },
  headerTitle: {
    ...ElaviewTheme.typography.h2,
    color: ElaviewTheme.colors.text,
  },
  notificationButton: {
    position: 'relative',
    padding: ElaviewTheme.spacing.sm,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: ElaviewTheme.colors.error,
    borderRadius: ElaviewTheme.borderRadius.full,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: ElaviewTheme.spacing.md,
    gap: ElaviewTheme.spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: ElaviewTheme.colors.surface,
    borderRadius: ElaviewTheme.borderRadius.lg,
    padding: ElaviewTheme.spacing.md,
    ...ElaviewTheme.shadows.sm,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: ElaviewTheme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ElaviewTheme.spacing.sm,
  },
  statTitle: {
    ...ElaviewTheme.typography.bodySmall,
    color: ElaviewTheme.colors.textSecondary,
    marginBottom: ElaviewTheme.spacing.xs,
  },
  statValue: {
    ...ElaviewTheme.typography.h4,
    color: ElaviewTheme.colors.text,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: ElaviewTheme.spacing.xs,
    gap: ElaviewTheme.spacing.xs,
  },
  trendText: {
    ...ElaviewTheme.typography.caption,
    fontWeight: '600',
  },
  section: {
    marginTop: ElaviewTheme.spacing.lg,
    paddingHorizontal: ElaviewTheme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewTheme.spacing.md,
  },
  sectionTitle: {
    ...ElaviewTheme.typography.h5,
    color: ElaviewTheme.colors.text,
  },
  viewAllText: {
    ...ElaviewTheme.typography.bodySmall,
    color: ElaviewTheme.colors.primary,
    fontWeight: '600',
  },
  quickActions: {
    gap: ElaviewTheme.spacing.md,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryAction: {
    width: '100%',
  },
  secondaryActionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewTheme.spacing.md,
    borderRadius: ElaviewTheme.borderRadius.md,
    gap: ElaviewTheme.spacing.sm,
    borderWidth: 1,
    borderColor: ElaviewTheme.colors.border,
  },
  secondaryActionText: {
    ...ElaviewTheme.typography.body,
    color: ElaviewTheme.colors.text,
    fontWeight: '600',
  },
  activityList: {
    gap: ElaviewTheme.spacing.sm,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ElaviewTheme.colors.surface,
    padding: ElaviewTheme.spacing.md,
    borderRadius: ElaviewTheme.borderRadius.md,
    ...ElaviewTheme.shadows.sm,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewTheme.borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewTheme.spacing.md,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    ...ElaviewTheme.typography.body,
    color: ElaviewTheme.colors.text,
    fontWeight: '600',
    marginBottom: 2,
  },
  activityDescription: {
    ...ElaviewTheme.typography.bodySmall,
    color: ElaviewTheme.colors.textSecondary,
    marginBottom: ElaviewTheme.spacing.xs,
  },
  activityTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewTheme.spacing.xs,
  },
  activityTimeText: {
    ...ElaviewTheme.typography.caption,
    color: ElaviewTheme.colors.textTertiary,
  },
});

export default DashboardScreen;