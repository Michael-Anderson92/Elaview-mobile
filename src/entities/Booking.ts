// File: src/entities/Booking.ts
// Mobile-optimized Booking entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IBooking {
  id?: string;
  campaign_id: string;
  area_id: string;
  property_id: string;
  advertiser_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  payment_due_date?: string;
  campaign_name?: string;
  brand_name?: string;
  notes?: string;
  approval_required?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type BookingStatus = 
  | 'draft'
  | 'pending'
  | 'pending_approval'
  | 'confirmed'
  | 'active'
  | 'completed'
  | 'cancelled'
  | 'declined';

export type PaymentStatus = 
  | 'unpaid'
  | 'pending'
  | 'invoice_sent'
  | 'partial_paid'
  | 'paid'
  | 'refunded'
  | 'overdue';

export interface BookingFilters {
  status?: BookingStatus;
  payment_status?: PaymentStatus;
  campaign_id?: string;
  advertiser_id?: string;
  owner_id?: string;
  start_date?: string;
  end_date?: string;
}

export interface CreateBookingData {
  campaign_id: string;
  area_id: string;
  property_id: string;
  advertiser_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  campaign_name?: string;
  brand_name?: string;
  notes?: string;
  approval_required?: boolean;
}

export class Booking implements IBooking {
  id?: string;
  campaign_id: string;
  area_id: string;
  property_id: string;
  advertiser_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  payment_due_date?: string;
  campaign_name?: string;
  brand_name?: string;
  notes?: string;
  approval_required?: boolean;
  created_at?: string;
  updated_at?: string;

  constructor(data: IBooking) {
    this.id = data.id;
    this.campaign_id = data.campaign_id;
    this.area_id = data.area_id;
    this.property_id = data.property_id;
    this.advertiser_id = data.advertiser_id;
    this.owner_id = data.owner_id;
    this.start_date = data.start_date;
    this.end_date = data.end_date;
    this.total_amount = data.total_amount;
    this.status = data.status || 'draft';
    this.payment_status = data.payment_status || 'unpaid';
    this.payment_due_date = data.payment_due_date;
    this.campaign_name = data.campaign_name;
    this.brand_name = data.brand_name;
    this.notes = data.notes;
    this.approval_required = data.approval_required || false;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreateBookingData): Promise<Booking> {
    try {
      const bookingData: IBooking = {
        ...data,
        status: 'draft',
        payment_status: 'unpaid',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // API call would go here
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create booking: ${response.statusText}`);
      }

      const createdBooking = await response.json();
      
      // Cache booking locally
      await Booking.cacheBooking(createdBooking);
      
      return new Booking(createdBooking);
    } catch (error) {
      console.error('Error creating booking:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<Booking | null> {
    try {
      // Try cache first
      const cached = await Booking.getCachedBooking(id);
      if (cached) return cached;

      // API call
      const response = await fetch(`/api/bookings/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch booking: ${response.statusText}`);
      }

      const bookingData = await response.json();
      const booking = new Booking(bookingData);
      
      // Cache the result
      await Booking.cacheBooking(bookingData);
      
      return booking;
    } catch (error) {
      console.error('Error fetching booking:', error);
      throw error;
    }
  }

  static async findAll(filters?: BookingFilters): Promise<Booking[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/bookings?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch bookings: ${response.statusText}`);
      }

      const bookingsData = await response.json();
      return bookingsData.map((data: IBooking) => new Booking(data));
    } catch (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }
  }

  static async findByAdvertiser(advertiserId: string): Promise<Booking[]> {
    return Booking.findAll({ advertiser_id: advertiserId });
  }

  static async findByOwner(ownerId: string): Promise<Booking[]> {
    return Booking.findAll({ owner_id: ownerId });
  }

  static async findByCampaign(campaignId: string): Promise<Booking[]> {
    return Booking.findAll({ campaign_id: campaignId });
  }

  // Instance methods
  async save(): Promise<Booking> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/bookings/${this.id}` : '/api/bookings';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save booking: ${response.statusText}`);
      }

      const savedBooking = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedBooking);
      
      // Cache the saved booking
      await Booking.cacheBooking(savedBooking);
      
      return this;
    } catch (error) {
      console.error('Error saving booking:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete booking without ID');
      }

      const response = await fetch(`/api/bookings/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete booking: ${response.statusText}`);
      }

      // Remove from cache
      await Booking.removeCachedBooking(this.id);
    } catch (error) {
      console.error('Error deleting booking:', error);
      throw error;
    }
  }

  // Status management methods
  async approve(): Promise<Booking> {
    if (this.status !== 'pending_approval') {
      throw new Error('Booking is not in pending_approval status');
    }
    
    this.status = 'confirmed';
    return this.save();
  }

  async decline(): Promise<Booking> {
    if (this.status !== 'pending_approval') {
      throw new Error('Booking is not in pending_approval status');
    }
    
    this.status = 'declined';
    return this.save();
  }

  async cancel(): Promise<Booking> {
    if (['completed', 'cancelled', 'declined'].includes(this.status)) {
      throw new Error('Cannot cancel booking in current status');
    }
    
    this.status = 'cancelled';
    return this.save();
  }

  async markPaid(): Promise<Booking> {
    this.payment_status = 'paid';
    return this.save();
  }

  // Validation methods
  static validate(data: Partial<IBooking>): string[] {
    const errors: string[] = [];

    if (!data.campaign_id) errors.push('Campaign ID is required');
    if (!data.area_id) errors.push('Area ID is required');
    if (!data.property_id) errors.push('Property ID is required');
    if (!data.advertiser_id) errors.push('Advertiser ID is required');
    if (!data.owner_id) errors.push('Owner ID is required');
    if (!data.start_date) errors.push('Start date is required');
    if (!data.end_date) errors.push('End date is required');
    if (!data.total_amount || data.total_amount <= 0) errors.push('Total amount must be greater than 0');

    if (data.start_date && data.end_date) {
      if (new Date(data.start_date) >= new Date(data.end_date)) {
        errors.push('Start date must be before end date');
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

  isOverdue(): boolean {
    return this.payment_status === 'overdue' || 
           (this.payment_due_date && new Date() > new Date(this.payment_due_date) && this.payment_status !== 'paid');
  }

  // Cache management
  private static async cacheBooking(booking: IBooking): Promise<void> {
    try {
      if (booking.id) {
        const key = `booking_${booking.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(booking));
      }
    } catch (error) {
      console.error('Error caching booking:', error);
    }
  }

  private static async getCachedBooking(id: string): Promise<Booking | null> {
    try {
      const key = `booking_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new Booking(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached booking:', error);
      return null;
    }
  }

  private static async removeCachedBooking(id: string): Promise<void> {
    try {
      const key = `booking_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached booking:', error);
    }
  }
}

export default Booking;