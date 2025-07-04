// File: src/entities/AdvertisingArea.ts
// Mobile-optimized AdvertisingArea entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IAdvertisingArea {
  id?: string;
  property_id: string;
  title: string;
  description?: string;
  type: AreaType;
  dimensions: AreaDimensions;
  pricing: AreaPricing;
  images?: string[];
  availability: AreaAvailability;
  features?: string[];
  content_restrictions?: ContentRestrictions;
  traffic_score?: number;
  status: AreaStatus;
  created_at?: string;
  updated_at?: string;
}

export type AreaType = 
  | 'billboard'
  | 'digital_display'
  | 'transit_shelter'
  | 'street_furniture'
  | 'building_wrap'
  | 'mall_display'
  | 'stadium_board'
  | 'window_display'
  | 'rooftop'
  | 'vehicle_wrap'
  | 'poster'
  | 'other';

export type AreaStatus = 
  | 'active'
  | 'booked'
  | 'maintenance'
  | 'inactive';

export interface AreaDimensions {
  width: number;
  height: number;
  unit: string;
}

export interface AreaPricing {
  daily_rate?: number;
  weekly_rate?: number;
  monthly_rate?: number;
  currency: string;
}

export interface AreaAvailability {
  is_available: boolean;
  available_from?: string;
  minimum_duration_weeks?: number;
  maximum_duration_weeks?: number;
}

export interface ContentRestrictions {
  prohibited_content?: string[];
  prohibited_brands?: string[];
  additional_restrictions?: string;
}

export interface AreaFilters {
  property_id?: string;
  type?: AreaType;
  status?: AreaStatus;
  min_price?: number;
  max_price?: number;
  min_traffic_score?: number;
  is_available?: boolean;
  city?: string;
  zipcode?: string;
}

export interface CreateAreaData {
  property_id: string;
  title: string;
  description?: string;
  type: AreaType;
  dimensions: AreaDimensions;
  pricing: AreaPricing;
  images?: string[];
  availability: AreaAvailability;
  features?: string[];
  content_restrictions?: ContentRestrictions;
  traffic_score?: number;
}

export interface AreaWithProperty extends IAdvertisingArea {
  property?: any; // Property
}

export interface AreaAnalytics {
  total_views: number;
  total_inquiries: number;
  total_bookings: number;
  total_revenue: number;
  average_booking_value: number;
  occupancy_rate: number;
  popular_months: any[];
  recent_bookings: any[];
}

export class AdvertisingArea implements IAdvertisingArea {
  id?: string;
  property_id: string;
  title: string;
  description?: string;
  type: AreaType;
  dimensions: AreaDimensions;
  pricing: AreaPricing;
  images?: string[];
  availability: AreaAvailability;
  features?: string[];
  content_restrictions?: ContentRestrictions;
  traffic_score?: number;
  status: AreaStatus;
  created_at?: string;
  updated_at?: string;

  constructor(data: IAdvertisingArea) {
    this.id = data.id;
    this.property_id = data.property_id;
    this.title = data.title;
    this.description = data.description;
    this.type = data.type;
    this.dimensions = data.dimensions;
    this.pricing = data.pricing;
    this.images = data.images || [];
    this.availability = data.availability;
    this.features = data.features || [];
    this.content_restrictions = data.content_restrictions;
    this.traffic_score = data.traffic_score;
    this.status = data.status || 'active';
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreateAreaData): Promise<AdvertisingArea> {
    try {
      const areaData: IAdvertisingArea = {
        ...data,
        status: 'active',
        images: data.images || [],
        features: data.features || [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/advertising-areas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(areaData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create advertising area: ${response.statusText}`);
      }

      const createdArea = await response.json();
      
      // Cache area locally
      await AdvertisingArea.cacheArea(createdArea);
      
      return new AdvertisingArea(createdArea);
    } catch (error) {
      console.error('Error creating advertising area:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<AdvertisingArea | null> {
    try {
      // Try cache first
      const cached = await AdvertisingArea.getCachedArea(id);
      if (cached) return cached;

      const response = await fetch(`/api/advertising-areas/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch advertising area: ${response.statusText}`);
      }

      const areaData = await response.json();
      const area = new AdvertisingArea(areaData);
      
      // Cache the result
      await AdvertisingArea.cacheArea(areaData);
      
      return area;
    } catch (error) {
      console.error('Error fetching advertising area:', error);
      throw error;
    }
  }

  static async findAll(filters?: AreaFilters): Promise<AdvertisingArea[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/advertising-areas?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch advertising areas: ${response.statusText}`);
      }

      const areasData = await response.json();
      return areasData.map((data: IAdvertisingArea) => new AdvertisingArea(data));
    } catch (error) {
      console.error('Error fetching advertising areas:', error);
      throw error;
    }
  }

  static async findByProperty(propertyId: string): Promise<AdvertisingArea[]> {
    return AdvertisingArea.findAll({ property_id: propertyId });
  }

  static async findByType(type: AreaType): Promise<AdvertisingArea[]> {
    return AdvertisingArea.findAll({ type });
  }

  static async findAvailable(): Promise<AdvertisingArea[]> {
    return AdvertisingArea.findAll({ is_available: true });
  }

  static async findByStatus(status: AreaStatus): Promise<AdvertisingArea[]> {
    return AdvertisingArea.findAll({ status });
  }

  static async search(query: string): Promise<AdvertisingArea[]> {
    try {
      const response = await fetch(`/api/advertising-areas/search?q=${encodeURIComponent(query)}`);
      if (!response.ok) {
        throw new Error(`Failed to search advertising areas: ${response.statusText}`);
      }

      const areasData = await response.json();
      return areasData.map((data: IAdvertisingArea) => new AdvertisingArea(data));
    } catch (error) {
      console.error('Error searching advertising areas:', error);
      throw error;
    }
  }

  // Instance methods
  async save(): Promise<AdvertisingArea> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/advertising-areas/${this.id}` : '/api/advertising-areas';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save advertising area: ${response.statusText}`);
      }

      const savedArea = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedArea);
      
      // Cache the saved area
      await AdvertisingArea.cacheArea(savedArea);
      
      return this;
    } catch (error) {
      console.error('Error saving advertising area:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete advertising area without ID');
      }

      const response = await fetch(`/api/advertising-areas/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete advertising area: ${response.statusText}`);
      }

      // Remove from cache
      await AdvertisingArea.removeCachedArea(this.id);
    } catch (error) {
      console.error('Error deleting advertising area:', error);
      throw error;
    }
  }

  // Status management
  async activate(): Promise<AdvertisingArea> {
    this.status = 'active';
    return this.save();
  }

  async deactivate(): Promise<AdvertisingArea> {
    this.status = 'inactive';
    return this.save();
  }

  async markAsBooked(): Promise<AdvertisingArea> {
    this.status = 'booked';
    this.availability.is_available = false;
    return this.save();
  }

  async markAsAvailable(): Promise<AdvertisingArea> {
    this.status = 'active';
    this.availability.is_available = true;
    return this.save();
  }

  async markUnderMaintenance(): Promise<AdvertisingArea> {
    this.status = 'maintenance';
    this.availability.is_available = false;
    return this.save();
  }

  // Pricing management
  async updatePricing(newPricing: AreaPricing): Promise<AdvertisingArea> {
    this.pricing = { ...this.pricing, ...newPricing };
    return this.save();
  }

  async updateDailyRate(rate: number): Promise<AdvertisingArea> {
    this.pricing.daily_rate = rate;
    return this.save();
  }

  async updateWeeklyRate(rate: number): Promise<AdvertisingArea> {
    this.pricing.weekly_rate = rate;
    return this.save();
  }

  async updateMonthlyRate(rate: number): Promise<AdvertisingArea> {
    this.pricing.monthly_rate = rate;
    return this.save();
  }

  // Image management
  async addImage(imageUrl: string): Promise<AdvertisingArea> {
    if (!this.images) {
      this.images = [];
    }
    this.images.push(imageUrl);
    return this.save();
  }

  async removeImage(imageUrl: string): Promise<AdvertisingArea> {
    if (this.images) {
      this.images = this.images.filter(url => url !== imageUrl);
      return this.save();
    }
    return this;
  }

  // Feature management
  async addFeature(feature: string): Promise<AdvertisingArea> {
    if (!this.features) {
      this.features = [];
    }
    if (!this.features.includes(feature)) {
      this.features.push(feature);
      return this.save();
    }
    return this;
  }

  async removeFeature(feature: string): Promise<AdvertisingArea> {
    if (this.features) {
      this.features = this.features.filter(f => f !== feature);
      return this.save();
    }
    return this;
  }

  // Content restrictions
  async addContentRestriction(contentType: string): Promise<AdvertisingArea> {
    if (!this.content_restrictions) {
      this.content_restrictions = {};
    }
    if (!this.content_restrictions.prohibited_content) {
      this.content_restrictions.prohibited_content = [];
    }
    if (!this.content_restrictions.prohibited_content.includes(contentType)) {
      this.content_restrictions.prohibited_content.push(contentType);
      return this.save();
    }
    return this;
  }

  async removeContentRestriction(contentType: string): Promise<AdvertisingArea> {
    if (this.content_restrictions && this.content_restrictions.prohibited_content) {
      this.content_restrictions.prohibited_content = 
        this.content_restrictions.prohibited_content.filter(c => c !== contentType);
      return this.save();
    }
    return this;
  }

  // Analytics and reporting
  async getAnalytics(): Promise<AreaAnalytics> {
    try {
      if (!this.id) {
        throw new Error('Area must have an ID to fetch analytics');
      }

      const response = await fetch(`/api/advertising-areas/${this.id}/analytics`);
      if (!response.ok) {
        throw new Error(`Failed to fetch area analytics: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching area analytics:', error);
      throw error;
    }
  }

  async getBookings(): Promise<any[]> {
    try {
      if (!this.id) {
        throw new Error('Area must have an ID to fetch bookings');
      }

      const response = await fetch(`/api/advertising-areas/${this.id}/bookings`);
      if (!response.ok) {
        throw new Error(`Failed to fetch area bookings: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching area bookings:', error);
      throw error;
    }
  }

  // Validation methods
  static validate(data: Partial<IAdvertisingArea>): string[] {
    const errors: string[] = [];

    if (!data.property_id) errors.push('Property ID is required');
    if (!data.title || data.title.trim().length === 0) errors.push('Area title is required');
    if (!data.type) errors.push('Area type is required');
    
    if (!data.dimensions) {
      errors.push('Dimensions are required');
    } else {
      if (!data.dimensions.width || data.dimensions.width <= 0) {
        errors.push('Width must be greater than 0');
      }
      if (!data.dimensions.height || data.dimensions.height <= 0) {
        errors.push('Height must be greater than 0');
      }
      if (!data.dimensions.unit || data.dimensions.unit.trim().length === 0) {
        errors.push('Dimension unit is required');
      }
    }

    if (!data.pricing) {
      errors.push('Pricing information is required');
    } else {
      if (!data.pricing.daily_rate && !data.pricing.weekly_rate && !data.pricing.monthly_rate) {
        errors.push('At least one pricing rate (daily, weekly, or monthly) is required');
      }
      if (data.pricing.daily_rate && data.pricing.daily_rate <= 0) {
        errors.push('Daily rate must be greater than 0');
      }
      if (data.pricing.weekly_rate && data.pricing.weekly_rate <= 0) {
        errors.push('Weekly rate must be greater than 0');
      }
      if (data.pricing.monthly_rate && data.pricing.monthly_rate <= 0) {
        errors.push('Monthly rate must be greater than 0');
      }
    }

    if (!data.availability) {
      errors.push('Availability information is required');
    } else {
      if (data.availability.minimum_duration_weeks && data.availability.minimum_duration_weeks < 0) {
        errors.push('Minimum duration cannot be negative');
      }
      if (data.availability.maximum_duration_weeks && data.availability.maximum_duration_weeks < 0) {
        errors.push('Maximum duration cannot be negative');
      }
      if (data.availability.minimum_duration_weeks && data.availability.maximum_duration_weeks &&
          data.availability.minimum_duration_weeks > data.availability.maximum_duration_weeks) {
        errors.push('Minimum duration cannot be greater than maximum duration');
      }
    }

    if (data.traffic_score && (data.traffic_score < 1 || data.traffic_score > 100)) {
      errors.push('Traffic score must be between 1 and 100');
    }

    return errors;
  }

  // Utility methods
  getArea(): number {
    return this.dimensions.width * this.dimensions.height;
  }

  getDimensionsString(): string {
    return `${this.dimensions.width}' × ${this.dimensions.height}' ${this.dimensions.unit}`;
  }

  getBestRate(): number {
    if (this.pricing.daily_rate) return this.pricing.daily_rate;
    if (this.pricing.weekly_rate) return this.pricing.weekly_rate / 7;
    if (this.pricing.monthly_rate) return this.pricing.monthly_rate / 30;
    return 0;
  }

  getLowestRate(): { rate: number; period: string } {
    const rates = [
      { rate: this.pricing.daily_rate, period: 'daily' },
      { rate: this.pricing.weekly_rate ? this.pricing.weekly_rate / 7 : undefined, period: 'weekly' },
      { rate: this.pricing.monthly_rate ? this.pricing.monthly_rate / 30 : undefined, period: 'monthly' }
    ].filter(r => r.rate !== undefined) as { rate: number; period: string }[];

    if (rates.length === 0) return { rate: 0, period: 'daily' };
    
    return rates.reduce((lowest, current) => 
      current.rate < lowest.rate ? current : lowest
    );
  }

  isAvailable(): boolean {
    return this.availability.is_available && this.status === 'active';
  }

  isBooked(): boolean {
    return this.status === 'booked';
  }

  hasContentRestrictions(): boolean {
    return !!(this.content_restrictions && 
      (this.content_restrictions.prohibited_content?.length || 
       this.content_restrictions.prohibited_brands?.length || 
       this.content_restrictions.additional_restrictions));
  }

  canDisplayContent(contentTypes: string[]): boolean {
    if (!this.content_restrictions || !this.content_restrictions.prohibited_content) {
      return true;
    }
    
    return !contentTypes.some(type => 
      this.content_restrictions!.prohibited_content!.includes(type)
    );
  }

  getTypeLabel(): string {
    const typeLabels = {
      'billboard': 'Billboard',
      'digital_display': 'Digital Display',
      'transit_shelter': 'Transit Shelter',
      'street_furniture': 'Street Furniture',
      'building_wrap': 'Building Wrap',
      'mall_display': 'Mall Display',
      'stadium_board': 'Stadium Board',
      'window_display': 'Window Display',
      'rooftop': 'Rooftop',
      'vehicle_wrap': 'Vehicle Wrap',
      'poster': 'Poster',
      'other': 'Other'
    };
    return typeLabels[this.type] || 'Unknown';
  }

  // Cache management
  private static async cacheArea(area: IAdvertisingArea): Promise<void> {
    try {
      if (area.id) {
        const key = `area_${area.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(area));
      }
    } catch (error) {
      console.error('Error caching advertising area:', error);
    }
  }

  private static async getCachedArea(id: string): Promise<AdvertisingArea | null> {
    try {
      const key = `area_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new AdvertisingArea(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached advertising area:', error);
      return null;
    }
  }

  private static async removeCachedArea(id: string): Promise<void> {
    try {
      const key = `area_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached advertising area:', error);
    }
  }

  // Static utility methods
  static getAreaTypes(): { value: AreaType; label: string }[] {
    return [
      { value: 'billboard', label: 'Billboard' },
      { value: 'digital_display', label: 'Digital Display' },
      { value: 'transit_shelter', label: 'Transit Shelter' },
      { value: 'street_furniture', label: 'Street Furniture' },
      { value: 'building_wrap', label: 'Building Wrap' },
      { value: 'mall_display', label: 'Mall Display' },
      { value: 'stadium_board', label: 'Stadium Board' },
      { value: 'window_display', label: 'Window Display' },
      { value: 'rooftop', label: 'Rooftop' },
      { value: 'vehicle_wrap', label: 'Vehicle Wrap' },
      { value: 'poster', label: 'Poster' },
      { value: 'other', label: 'Other' }
    ];
  }

  static getCommonFeatures(): string[] {
    return [
      'Illuminated',
      'Digital',
      'LED',
      'Backlit',
      'Rotating',
      'Double-sided',
      'Weather-resistant',
      'High-traffic',
      'Prime location',
      'Landmark visible'
    ];
  }
}

export default AdvertisingArea;