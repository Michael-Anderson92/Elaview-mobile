// File: src/entities/Property.ts
// Mobile-optimized Property entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IProperty {
  id?: string;
  owner_id: string;
  name: string;
  type: PropertyType;
  status: PropertyStatus;
  location: PropertyLocation;
  description?: string;
  primary_image?: string;
  created_at?: string;
  updated_at?: string;
}

export type PropertyType = 
  | 'building'
  | 'vehicle_fleet'
  | 'event_venue'
  | 'transit_station'
  | 'other';

export type PropertyStatus = 
  | 'listed'
  | 'unlisted';

export interface PropertyLocation {
  address: string;
  city: string;
  zipcode: string;
  latitude: number;
  longitude: number;
}

export interface PropertyFilters {
  owner_id?: string;
  type?: PropertyType;
  status?: PropertyStatus;
  city?: string;
  zipcode?: string;
  latitude?: number;
  longitude?: number;
  radius?: number; // in miles
}

export interface CreatePropertyData {
  owner_id: string;
  name: string;
  type: PropertyType;
  location: PropertyLocation;
  description?: string;
  primary_image?: string;
}

export interface PropertyWithAreas extends IProperty {
  areas?: any[]; // AdvertisingArea[]
  total_areas?: number;
  active_areas?: number;
  total_revenue?: number;
}

export interface PropertyAnalytics {
  total_views: number;
  total_inquiries: number;
  total_bookings: number;
  total_revenue: number;
  average_booking_value: number;
  occupancy_rate: number;
  popular_areas: any[];
  monthly_stats: any[];
}

export class Property implements IProperty {
  id?: string;
  owner_id: string;
  name: string;
  type: PropertyType;
  status: PropertyStatus;
  location: PropertyLocation;
  description?: string;
  primary_image?: string;
  created_at?: string;
  updated_at?: string;

  constructor(data: IProperty) {
    this.id = data.id;
    this.owner_id = data.owner_id;
    this.name = data.name;
    this.type = data.type;
    this.status = data.status || 'listed';
    this.location = data.location;
    this.description = data.description;
    this.primary_image = data.primary_image;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreatePropertyData): Promise<Property> {
    try {
      const propertyData: IProperty = {
        ...data,
        status: 'listed',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(propertyData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create property: ${response.statusText}`);
      }

      const createdProperty = await response.json();
      
      // Cache property locally
      await Property.cacheProperty(createdProperty);
      
      return new Property(createdProperty);
    } catch (error) {
      console.error('Error creating property:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<Property | null> {
    try {
      // Try cache first
      const cached = await Property.getCachedProperty(id);
      if (cached) return cached;

      const response = await fetch(`/api/properties/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch property: ${response.statusText}`);
      }

      const propertyData = await response.json();
      const property = new Property(propertyData);
      
      // Cache the result
      await Property.cacheProperty(propertyData);
      
      return property;
    } catch (error) {
      console.error('Error fetching property:', error);
      throw error;
    }
  }

  static async findAll(filters?: PropertyFilters): Promise<Property[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/properties?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch properties: ${response.statusText}`);
      }

      const propertiesData = await response.json();
      return propertiesData.map((data: IProperty) => new Property(data));
    } catch (error) {
      console.error('Error fetching properties:', error);
      throw error;
    }
  }

  static async findByOwner(ownerId: string): Promise<Property[]> {
    return Property.findAll({ owner_id: ownerId });
  }

  static async findByType(type: PropertyType): Promise<Property[]> {
    return Property.findAll({ type });
  }

  static async findByLocation(city: string, zipcode?: string): Promise<Property[]> {
    const filters: PropertyFilters = { city };
    if (zipcode) filters.zipcode = zipcode;
    return Property.findAll(filters);
  }

  static async findNearby(latitude: number, longitude: number, radius: number = 10): Promise<Property[]> {
    return Property.findAll({ latitude, longitude, radius });
  }

  static async findListed(): Promise<Property[]> {
    return Property.findAll({ status: 'listed' });
  }

  // Instance methods
  async save(): Promise<Property> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/properties/${this.id}` : '/api/properties';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save property: ${response.statusText}`);
      }

      const savedProperty = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedProperty);
      
      // Cache the saved property
      await Property.cacheProperty(savedProperty);
      
      return this;
    } catch (error) {
      console.error('Error saving property:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete property without ID');
      }

      const response = await fetch(`/api/properties/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete property: ${response.statusText}`);
      }

      // Remove from cache
      await Property.removeCachedProperty(this.id);
    } catch (error) {
      console.error('Error deleting property:', error);
      throw error;
    }
  }

  // Status management
  async list(): Promise<Property> {
    this.status = 'listed';
    return this.save();
  }

  async unlist(): Promise<Property> {
    this.status = 'unlisted';
    return this.save();
  }

  // Area management
  async getAreas(): Promise<any[]> {
    try {
      if (!this.id) {
        throw new Error('Property must have an ID to fetch areas');
      }

      const response = await fetch(`/api/properties/${this.id}/areas`);
      if (!response.ok) {
        throw new Error(`Failed to fetch property areas: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching property areas:', error);
      throw error;
    }
  }

  async addArea(areaData: any): Promise<any> {
    try {
      if (!this.id) {
        throw new Error('Property must have an ID to add area');
      }

      const response = await fetch(`/api/properties/${this.id}/areas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(areaData)
      });

      if (!response.ok) {
        throw new Error(`Failed to add area: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error adding area:', error);
      throw error;
    }
  }

  // Analytics and reporting
  async getAnalytics(): Promise<PropertyAnalytics> {
    try {
      if (!this.id) {
        throw new Error('Property must have an ID to fetch analytics');
      }

      const response = await fetch(`/api/properties/${this.id}/analytics`);
      if (!response.ok) {
        throw new Error(`Failed to fetch property analytics: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching property analytics:', error);
      throw error;
    }
  }

  async getBookings(): Promise<any[]> {
    try {
      if (!this.id) {
        throw new Error('Property must have an ID to fetch bookings');
      }

      const response = await fetch(`/api/properties/${this.id}/bookings`);
      if (!response.ok) {
        throw new Error(`Failed to fetch property bookings: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching property bookings:', error);
      throw error;
    }
  }

  // Image management
  async updatePrimaryImage(imageUrl: string): Promise<Property> {
    this.primary_image = imageUrl;
    return this.save();
  }

  async removePrimaryImage(): Promise<Property> {
    this.primary_image = undefined;
    return this.save();
  }

  // Location management
  async updateLocation(newLocation: PropertyLocation): Promise<Property> {
    this.location = newLocation;
    return this.save();
  }

  // Validation methods
  static validate(data: Partial<IProperty>): string[] {
    const errors: string[] = [];

    if (!data.owner_id) errors.push('Owner ID is required');
    if (!data.name || data.name.trim().length === 0) errors.push('Property name is required');
    if (!data.type) errors.push('Property type is required');
    
    if (!data.location) {
      errors.push('Location is required');
    } else {
      if (!data.location.address || data.location.address.trim().length === 0) {
        errors.push('Address is required');
      }
      if (!data.location.city || data.location.city.trim().length === 0) {
        errors.push('City is required');
      }
      if (!data.location.zipcode || data.location.zipcode.trim().length === 0) {
        errors.push('Zipcode is required');
      }
      if (typeof data.location.latitude !== 'number' || 
          data.location.latitude < -90 || data.location.latitude > 90) {
        errors.push('Valid latitude is required (-90 to 90)');
      }
      if (typeof data.location.longitude !== 'number' || 
          data.location.longitude < -180 || data.location.longitude > 180) {
        errors.push('Valid longitude is required (-180 to 180)');
      }
    }

    return errors;
  }

  // Utility methods
  getFullAddress(): string {
    return `${this.location.address}, ${this.location.city}, ${this.location.zipcode}`;
  }

  getDistance(latitude: number, longitude: number): number {
    // Calculate distance using Haversine formula
    const R = 3959; // Radius of Earth in miles
    const dLat = this.toRadians(latitude - this.location.latitude);
    const dLon = this.toRadians(longitude - this.location.longitude);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.toRadians(this.location.latitude)) * Math.cos(this.toRadians(latitude)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI/180);
  }

  isListed(): boolean {
    return this.status === 'listed';
  }

  getPropertyTypeLabel(): string {
    const typeLabels = {
      'building': 'Building',
      'vehicle_fleet': 'Vehicle Fleet',
      'event_venue': 'Event Venue',
      'transit_station': 'Transit Station',
      'other': 'Other'
    };
    return typeLabels[this.type] || 'Unknown';
  }

  // Cache management
  private static async cacheProperty(property: IProperty): Promise<void> {
    try {
      if (property.id) {
        const key = `property_${property.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(property));
      }
    } catch (error) {
      console.error('Error caching property:', error);
    }
  }

  private static async getCachedProperty(id: string): Promise<Property | null> {
    try {
      const key = `property_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new Property(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached property:', error);
      return null;
    }
  }

  private static async removeCachedProperty(id: string): Promise<void> {
    try {
      const key = `property_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached property:', error);
    }
  }

  // Static utility methods
  static getPropertyTypes(): { value: PropertyType; label: string }[] {
    return [
      { value: 'building', label: 'Building' },
      { value: 'vehicle_fleet', label: 'Vehicle Fleet' },
      { value: 'event_venue', label: 'Event Venue' },
      { value: 'transit_station', label: 'Transit Station' },
      { value: 'other', label: 'Other' }
    ];
  }

  static async searchProperties(query: string): Promise<Property[]> {
    try {
      const response = await fetch(`/api/properties/search?q=${encodeURIComponent(query)}`);
      if (!response.ok) {
        throw new Error(`Failed to search properties: ${response.statusText}`);
      }

      const propertiesData = await response.json();
      return propertiesData.map((data: IProperty) => new Property(data));
    } catch (error) {
      console.error('Error searching properties:', error);
      throw error;
    }
  }
}

export default Property;