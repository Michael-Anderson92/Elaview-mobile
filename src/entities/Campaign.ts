// File: src/entities/Campaign.ts
// Mobile-optimized Campaign entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ICampaign {
  id?: string;
  name: string;
  brand_name: string;
  advertiser_id: string;
  start_date: string;
  end_date: string;
  content_type?: ContentType[];
  content_description?: string;
  notes?: string;
  status: CampaignStatus;
  total_budget?: number;
  aggregated_cost?: number;
  campaign_image_url?: string;
  media_type?: string;
  media_dimensions?: MediaDimensions;
  media_files?: string[];
  created_at?: string;
  updated_at?: string;
}

export type CampaignStatus = 
  | 'draft'
  | 'planning'
  | 'active'
  | 'completed'
  | 'cancelled';

export type ContentType = 
  | 'alcohol'
  | 'tobacco'
  | 'gambling'
  | 'adult_content'
  | 'political'
  | 'religious'
  | 'pharmaceutical'
  | 'weapons'
  | 'fast_food'
  | 'other';

export interface MediaDimensions {
  width: number;
  height: number;
  unit: string;
}

export interface CampaignFilters {
  status?: CampaignStatus;
  advertiser_id?: string;
  start_date?: string;
  end_date?: string;
  content_type?: ContentType;
  media_type?: string;
}

export interface CreateCampaignData {
  name: string;
  brand_name: string;
  advertiser_id: string;
  start_date: string;
  end_date: string;
  content_type?: ContentType[];
  content_description?: string;
  notes?: string;
  total_budget?: number;
  campaign_image_url?: string;
  media_type?: string;
  media_dimensions?: MediaDimensions;
  media_files?: string[];
}

export interface CampaignSummary {
  total_bookings: number;
  total_cost: number;
  total_properties: number;
  total_areas: number;
  start_date: string;
  end_date: string;
  days_remaining: number;
  completion_percentage: number;
}

export class Campaign implements ICampaign {
  id?: string;
  name: string;
  brand_name: string;
  advertiser_id: string;
  start_date: string;
  end_date: string;
  content_type?: ContentType[];
  content_description?: string;
  notes?: string;
  status: CampaignStatus;
  total_budget?: number;
  aggregated_cost?: number;
  campaign_image_url?: string;
  media_type?: string;
  media_dimensions?: MediaDimensions;
  media_files?: string[];
  created_at?: string;
  updated_at?: string;

  constructor(data: ICampaign) {
    this.id = data.id;
    this.name = data.name;
    this.brand_name = data.brand_name;
    this.advertiser_id = data.advertiser_id;
    this.start_date = data.start_date;
    this.end_date = data.end_date;
    this.content_type = data.content_type || [];
    this.content_description = data.content_description;
    this.notes = data.notes;
    this.status = data.status || 'draft';
    this.total_budget = data.total_budget;
    this.aggregated_cost = data.aggregated_cost || 0;
    this.campaign_image_url = data.campaign_image_url;
    this.media_type = data.media_type;
    this.media_dimensions = data.media_dimensions;
    this.media_files = data.media_files || [];
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreateCampaignData): Promise<Campaign> {
    try {
      const campaignData: ICampaign = {
        ...data,
        status: 'draft',
        aggregated_cost: 0,
        media_files: data.media_files || [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(campaignData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create campaign: ${response.statusText}`);
      }

      const createdCampaign = await response.json();
      
      // Cache campaign locally
      await Campaign.cacheCampaign(createdCampaign);
      
      return new Campaign(createdCampaign);
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<Campaign | null> {
    try {
      // Try cache first
      const cached = await Campaign.getCachedCampaign(id);
      if (cached) return cached;

      const response = await fetch(`/api/campaigns/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch campaign: ${response.statusText}`);
      }

      const campaignData = await response.json();
      const campaign = new Campaign(campaignData);
      
      // Cache the result
      await Campaign.cacheCampaign(campaignData);
      
      return campaign;
    } catch (error) {
      console.error('Error fetching campaign:', error);
      throw error;
    }
  }

  static async findAll(filters?: CampaignFilters): Promise<Campaign[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/campaigns?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch campaigns: ${response.statusText}`);
      }

      const campaignsData = await response.json();
      return campaignsData.map((data: ICampaign) => new Campaign(data));
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      throw error;
    }
  }

  static async findByAdvertiser(advertiserId: string): Promise<Campaign[]> {
    return Campaign.findAll({ advertiser_id: advertiserId });
  }

  static async findActive(): Promise<Campaign[]> {
    return Campaign.findAll({ status: 'active' });
  }

  static async findByStatus(status: CampaignStatus): Promise<Campaign[]> {
    return Campaign.findAll({ status });
  }

  // Instance methods
  async save(): Promise<Campaign> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/campaigns/${this.id}` : '/api/campaigns';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save campaign: ${response.statusText}`);
      }

      const savedCampaign = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedCampaign);
      
      // Cache the saved campaign
      await Campaign.cacheCampaign(savedCampaign);
      
      return this;
    } catch (error) {
      console.error('Error saving campaign:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete campaign without ID');
      }

      const response = await fetch(`/api/campaigns/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete campaign: ${response.statusText}`);
      }

      // Remove from cache
      await Campaign.removeCachedCampaign(this.id);
    } catch (error) {
      console.error('Error deleting campaign:', error);
      throw error;
    }
  }

  // Status management methods
  async activate(): Promise<Campaign> {
    if (this.status !== 'planning') {
      throw new Error('Campaign must be in planning status to activate');
    }
    
    this.status = 'active';
    return this.save();
  }

  async complete(): Promise<Campaign> {
    if (this.status !== 'active') {
      throw new Error('Campaign must be active to complete');
    }
    
    this.status = 'completed';
    return this.save();
  }

  async cancel(): Promise<Campaign> {
    if (['completed', 'cancelled'].includes(this.status)) {
      throw new Error('Cannot cancel campaign in current status');
    }
    
    this.status = 'cancelled';
    return this.save();
  }

  // Media management
  async addMediaFile(fileUrl: string): Promise<Campaign> {
    if (!this.media_files) {
      this.media_files = [];
    }
    
    this.media_files.push(fileUrl);
    return this.save();
  }

  async removeMediaFile(fileUrl: string): Promise<Campaign> {
    if (this.media_files) {
      this.media_files = this.media_files.filter(url => url !== fileUrl);
      return this.save();
    }
    return this;
  }

  // Budget management
  async updateBudget(newBudget: number): Promise<Campaign> {
    if (newBudget < 0) {
      throw new Error('Budget cannot be negative');
    }
    
    this.total_budget = newBudget;
    return this.save();
  }

  async updateAggregatedCost(newCost: number): Promise<Campaign> {
    this.aggregated_cost = newCost;
    return this.save();
  }

  // Analytics and reporting
  async getSummary(): Promise<CampaignSummary> {
    try {
      const response = await fetch(`/api/campaigns/${this.id}/summary`);
      if (!response.ok) {
        throw new Error(`Failed to fetch campaign summary: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching campaign summary:', error);
      throw error;
    }
  }

  async getBookings(): Promise<any[]> {
    try {
      const response = await fetch(`/api/campaigns/${this.id}/bookings`);
      if (!response.ok) {
        throw new Error(`Failed to fetch campaign bookings: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching campaign bookings:', error);
      throw error;
    }
  }

  // Validation methods
  static validate(data: Partial<ICampaign>): string[] {
    const errors: string[] = [];

    if (!data.name || data.name.trim().length === 0) errors.push('Campaign name is required');
    if (!data.brand_name || data.brand_name.trim().length === 0) errors.push('Brand name is required');
    if (!data.advertiser_id) errors.push('Advertiser ID is required');
    if (!data.start_date) errors.push('Start date is required');
    if (!data.end_date) errors.push('End date is required');

    if (data.start_date && data.end_date) {
      if (new Date(data.start_date) >= new Date(data.end_date)) {
        errors.push('Start date must be before end date');
      }
    }

    if (data.total_budget && data.total_budget < 0) {
      errors.push('Budget cannot be negative');
    }

    if (data.media_dimensions) {
      if (data.media_dimensions.width <= 0 || data.media_dimensions.height <= 0) {
        errors.push('Media dimensions must be positive values');
      }
    }

    return errors;
  }

  // Utility methods
  getDurationInDays(): number {
    const start = new Date(this.start_date);
    const end = new Date(this.end_date);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }

  isActive(): boolean {
    const now = new Date();
    const start = new Date(this.start_date);
    const end = new Date(this.end_date);
    return now >= start && now <= end && this.status === 'active';
  }

  isUpcoming(): boolean {
    const now = new Date();
    const start = new Date(this.start_date);
    return now < start;
  }

  isPast(): boolean {
    const now = new Date();
    const end = new Date(this.end_date);
    return now > end;
  }

  getDaysRemaining(): number {
    const now = new Date();
    const end = new Date(this.end_date);
    const diffTime = end.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getCompletionPercentage(): number {
    const totalDays = this.getDurationInDays();
    const daysRemaining = this.getDaysRemaining();
    
    if (daysRemaining <= 0) return 100;
    if (daysRemaining >= totalDays) return 0;
    
    return Math.round(((totalDays - daysRemaining) / totalDays) * 100);
  }

  getBudgetUtilization(): number {
    if (!this.total_budget || this.total_budget === 0) return 0;
    return Math.round((this.aggregated_cost! / this.total_budget) * 100);
  }

  hasRestrictedContent(): boolean {
    const restrictedTypes: ContentType[] = ['alcohol', 'tobacco', 'gambling', 'adult_content', 'weapons'];
    return this.content_type ? this.content_type.some(type => restrictedTypes.includes(type)) : false;
  }

  // Cache management
  private static async cacheCampaign(campaign: ICampaign): Promise<void> {
    try {
      if (campaign.id) {
        const key = `campaign_${campaign.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(campaign));
      }
    } catch (error) {
      console.error('Error caching campaign:', error);
    }
  }

  private static async getCachedCampaign(id: string): Promise<Campaign | null> {
    try {
      const key = `campaign_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new Campaign(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached campaign:', error);
      return null;
    }
  }

  private static async removeCachedCampaign(id: string): Promise<void> {
    try {
      const key = `campaign_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached campaign:', error);
    }
  }
}

export default Campaign;