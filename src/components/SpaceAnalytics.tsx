// File: src/components/analytics/SpaceAnalytics.tsx
// Mobile-optimized analytics dashboard with charts and insights

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
// Mock chart components since react-native-chart-kit is not installed
const LineChart = ({ data, width, height, chartConfig, style, bezier }: any) => (
  <View style={[style, { width, height, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }]}>
    <Text style={{ color: '#666' }}>Chart: {data.labels.join(', ')}</Text>
  </View>
);

const BarChart = ({ data, width, height, chartConfig, style }: any) => (
  <View style={[style, { width, height, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }]}>
    <Text style={{ color: '#666' }}>Bar Chart: {data.labels.join(', ')}</Text>
  </View>
);

const PieChart = ({ data, width, height, chartConfig, style }: any) => (
  <View style={[style, { width, height, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }]}>
    <Text style={{ color: '#666' }}>Pie Chart: {data.length} segments</Text>
  </View>
);
import { ElaviewColors } from '../constants/design';

const { width: screenWidth } = Dimensions.get('window');
const chartWidth = screenWidth - 40; // Account for padding

// Mock analytics data generator
const generateAnalyticsData = (space: any) => {
  const baseTraffic = space.traffic_score || 75;
  const monthlyData = [];
  const hourlyData = [];
  const demographicData = [];
  
  // Generate monthly performance data
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  months.forEach((month, index) => {
    monthlyData.push({
      month,
      impressions: Math.floor((baseTraffic * 1000) + (Math.random() * 500)),
      engagement: Math.floor(baseTraffic * 0.8 + (Math.random() * 20)),
      revenue: Math.floor((space.pricing?.daily_rate || 100) * 30 * (0.8 + Math.random() * 0.4))
    });
  });
  
  // Generate hourly traffic pattern
  for (let hour = 0; hour < 24; hour++) {
    let traffic = baseTraffic;
    
    // Simulate realistic traffic patterns
    if (hour >= 7 && hour <= 9) traffic *= 1.5; // Morning rush
    if (hour >= 17 && hour <= 19) traffic *= 1.7; // Evening rush
    if (hour >= 22 || hour <= 5) traffic *= 0.3; // Late night/early morning
    
    hourlyData.push({
      hour: `${hour}:00`,
      traffic: Math.floor(traffic + (Math.random() * 20))
    });
  }
  
  // Generate demographic data
  demographicData.push(
    { name: 'Adults 25-45', population: 40, color: '#8884d8', legendFontColor: '#7F7F7F', legendFontSize: 12 },
    { name: 'Young Adults 18-25', population: 25, color: '#82ca9d', legendFontColor: '#7F7F7F', legendFontSize: 12 },
    { name: 'Adults 45-65', population: 20, color: '#ffc658', legendFontColor: '#7F7F7F', legendFontSize: 12 },
    { name: 'Seniors 65+', population: 10, color: '#ff7c7c', legendFontColor: '#7F7F7F', legendFontSize: 12 },
    { name: 'Teens 13-18', population: 5, color: '#8dd1e1', legendFontColor: '#7F7F7F', legendFontSize: 12 }
  );
  
  return { monthlyData, hourlyData, demographicData };
};

interface SpaceAnalyticsProps {
  space: any;
}

const SpaceAnalytics: React.FC<SpaceAnalyticsProps> = ({ space }) => {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  
  useEffect(() => {
    if (space) {
      setAnalyticsData(generateAnalyticsData(space));
    }
  }, [space]);
  
  if (!space || !analyticsData) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading analytics...</Text>
      </View>
    );
  }
  
  const { monthlyData, hourlyData, demographicData } = analyticsData;
  
  const totalImpressions = monthlyData.reduce((sum: number, data: any) => sum + data.impressions, 0);
  const avgEngagement = monthlyData.reduce((sum: number, data: any) => sum + data.engagement, 0) / monthlyData.length;
  const totalRevenue = monthlyData.reduce((sum: number, data: any) => sum + data.revenue, 0);
  const projectedAnnualRevenue = totalRevenue * 2; // 6 months * 2

  // Chart configuration
  const chartConfig = {
    backgroundGradientFrom: '#ffffff',
    backgroundGradientFromOpacity: 0,
    backgroundGradientTo: '#ffffff',
    backgroundGradientToOpacity: 0,
    color: (opacity = 1) => `rgba(134, 65, 244, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#ffa726'
    }
  };

  // Monthly performance chart data
  const monthlyChartData = {
    labels: monthlyData.map((item: any) => item.month),
    datasets: [
      {
        data: monthlyData.map((item: any) => item.impressions / 1000), // Scale down for readability
        color: (opacity = 1) => `rgba(134, 65, 244, ${opacity})`,
        strokeWidth: 2
      }
    ]
  };

  // Hourly traffic chart data
  const hourlyChartData = {
    labels: hourlyData.filter((_, index) => index % 4 === 0).map((item: any) => item.hour.split(':')[0]),
    datasets: [
      {
        data: hourlyData.filter((_, index) => index % 4 === 0).map((item: any) => item.traffic),
        color: (opacity = 1) => `rgba(46, 204, 113, ${opacity})`,
        strokeWidth: 2
      }
    ]
  };

  const renderMetricCard = (title: string, value: string, subtitle: string, iconName: string, gradientColors: [string, string]) => (
    <View style={styles.metricCard}>
      <LinearGradient
        colors={gradientColors}
        style={styles.metricGradient}
      >
        <View style={styles.metricContent}>
          <View style={styles.metricInfo}>
            <Text style={styles.metricTitle}>{title}</Text>
            <Text style={styles.metricValue}>{value}</Text>
            <Text style={styles.metricSubtitle}>{subtitle}</Text>
          </View>
          <Ionicons name={iconName as any} size={32} color="rgba(255, 255, 255, 0.8)" />
        </View>
      </LinearGradient>
    </View>
  );

  const renderInsightCard = (icon: string, title: string, description: string, color: string) => (
    <View style={styles.insightCard}>
      <BlurView intensity={10} style={styles.insightBlur}>
        <View style={styles.insightContent}>
          <View style={[styles.insightIcon, { backgroundColor: color }]}>
            <Ionicons name={icon as any} size={16} color="white" />
          </View>
          <View style={styles.insightText}>
            <Text style={[styles.insightTitle, { color }]}>{title}</Text>
            <Text style={styles.insightDescription}>{description}</Text>
          </View>
        </View>
      </BlurView>
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <LinearGradient
          colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{space.title}</Text>
            <View style={styles.headerDetails}>
              <View style={styles.headerDetail}>
                <Ionicons name="location" size={16} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.headerDetailText}>{space.type?.replace('_', ' ')}</Text>
              </View>
              <View style={styles.headerDetail}>
                <Ionicons name="cash" size={16} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.headerDetailText}>${space.pricing?.daily_rate}/day</Text>
              </View>
              <View style={styles.headerDetail}>
                <Ionicons name="star" size={16} color="rgba(255, 255, 255, 0.8)" />
                <Text style={styles.headerDetailText}>{space.traffic_score}/100 Traffic Score</Text>
              </View>
            </View>
          </View>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{space.status}</Text>
          </View>
        </LinearGradient>
      </View>

      {/* Key Metrics */}
      <View style={styles.metricsContainer}>
        <View style={styles.metricsGrid}>
          {renderMetricCard(
            'Total Impressions',
            totalImpressions.toLocaleString(),
            'Last 6 months',
            'eye',
            ['#3B82F6', '#1E40AF']
          )}
          {renderMetricCard(
            'Avg Engagement',
            `${Math.round(avgEngagement)}%`,
            'Monthly average',
            'target',
            ['#10B981', '#047857']
          )}
        </View>
        <View style={styles.metricsGrid}>
          {renderMetricCard(
            'Revenue (6mo)',
            `$${totalRevenue.toLocaleString()}`,
            'Actual earnings',
            'cash',
            ['#8B5CF6', '#6D28D9']
          )}
          {renderMetricCard(
            'Projected Annual',
            `$${projectedAnnualRevenue.toLocaleString()}`,
            'Based on trend',
            'trending-up',
            ['#F59E0B', '#D97706']
          )}
        </View>
      </View>

      {/* Charts */}
      <View style={styles.chartsContainer}>
        {/* Monthly Performance */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="bar-chart" size={20} color={ElaviewColors.primary} />
            <Text style={styles.chartTitle}>Monthly Performance</Text>
          </View>
          <LineChart
            data={monthlyChartData}
            width={chartWidth - 32}
            height={220}
            chartConfig={chartConfig}
            bezier
            style={styles.chart}
          />
        </View>

        {/* Hourly Traffic Pattern */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="people" size={20} color={ElaviewColors.primary} />
            <Text style={styles.chartTitle}>Daily Traffic Pattern</Text>
          </View>
          <LineChart
            data={hourlyChartData}
            width={chartWidth - 32}
            height={220}
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => `rgba(46, 204, 113, ${opacity})`,
            }}
            style={styles.chart}
          />
        </View>

        {/* Demographics */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="people" size={20} color={ElaviewColors.primary} />
            <Text style={styles.chartTitle}>Audience Demographics</Text>
          </View>
          <PieChart
            data={demographicData}
            width={chartWidth - 32}
            height={220}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            center={[10, 10]}
            absolute
            style={styles.chart}
          />
        </View>

        {/* Insights & Recommendations */}
        <View style={styles.insightsContainer}>
          <View style={styles.insightsHeader}>
            <LinearGradient
              colors={['#6366F1', '#8B5CF6'] as [string, string]}
              style={styles.insightsHeaderGradient}
            >
              <Ionicons name="bulb" size={20} color="white" />
              <Text style={styles.insightsTitle}>Performance Insights</Text>
            </LinearGradient>
          </View>
          
          <View style={styles.insightsList}>
            {renderInsightCard(
              'checkmark-circle',
              'Strong Performance',
              `Your traffic score of ${space.traffic_score}/100 is above average for ${space.type?.replace('_', ' ')} spaces.`,
              '#10B981'
            )}
            
            {renderInsightCard(
              'trending-up',
              'Peak Hours',
              'Highest engagement occurs during 5-7 PM. Consider premium pricing during these hours.',
              '#3B82F6'
            )}
            
            {renderInsightCard(
              'people',
              'Target Audience',
              'Primary audience is adults 25-45. Consider content that appeals to working professionals.',
              '#8B5CF6'
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  header: {
    margin: 16,
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerGradient: {
    padding: 20,
  },
  headerContent: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 12,
  },
  headerDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  headerDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerDetailText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    textTransform: 'capitalize',
  },
  metricsContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
    gap: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  metricGradient: {
    padding: 20,
  },
  metricContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricInfo: {
    flex: 1,
  },
  metricTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 2,
  },
  metricSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  chartsContainer: {
    marginHorizontal: 16,
    gap: 20,
  },
  chartCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  insightsContainer: {
    marginBottom: 20,
  },
  insightsHeader: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  insightsHeaderGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 8,
  },
  insightsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  insightsList: {
    gap: 12,
  },
  insightCard: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  insightBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  insightContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  insightIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightText: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  insightDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});

export default SpaceAnalytics;