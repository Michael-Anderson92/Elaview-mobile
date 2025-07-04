// File: src/hooks/useVerification.ts
// Mobile verification hook for user profile completion status

import { useState, useEffect, useCallback } from 'react';
import { UserService } from '../entities/all';

// Mock User service for missing methods
const User = {
  me: async () => Promise.resolve({ 
    id: '1', 
    phone: '', 
    company: '', 
    address: '', 
    bio: '', 
    profile_image: '' 
  })
};

export interface VerificationStatus {
  hasPhone: boolean;
  hasCompany: boolean;
  hasAddress: boolean;
  hasBio: boolean;
  hasProfileImage: boolean;
}

export interface VerificationData {
  user: any | null;
  status: VerificationStatus;
  basicVerified: boolean;
}

export const useVerification = () => {
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>({
    hasPhone: false,
    hasCompany: false,
    hasAddress: false,
    hasBio: false,
    hasProfileImage: false
  });

  const checkVerificationStatus = useCallback(async (): Promise<VerificationData> => {
    setIsLoading(true);
    try {
      const user = await User.me();
      
      const status: VerificationStatus = {
        hasPhone: !!(user.phone && user.phone.trim()),
        hasCompany: !!(user.company && user.company.trim()),
        hasAddress: !!(user.address && user.address.trim()),
        hasBio: !!(user.bio && user.bio.trim()),
        hasProfileImage: !!(user.profile_image && user.profile_image.trim())
      };
      
      setVerificationStatus(status);
      
      // Basic verification requires at least a phone number
      const basicVerified = status.hasPhone;
      setIsVerified(basicVerified);
      
      return { user, status, basicVerified };
    } catch (error) {
      console.error('Error checking verification status:', error);
      setIsVerified(false);
      return { 
        user: null, 
        status: verificationStatus, 
        basicVerified: false 
      };
    } finally {
      setIsLoading(false);
    }
  }, [verificationStatus]);

  const isVerifiedForAction = useCallback((action: 'campaign' | 'property' | 'default' = 'default'): boolean => {
    switch (action) {
      case 'campaign':
        return verificationStatus.hasPhone && verificationStatus.hasCompany;
      case 'property':
        return verificationStatus.hasPhone && verificationStatus.hasAddress;
      default:
        return verificationStatus.hasPhone;
    }
  }, [verificationStatus]);

  const getCompletionPercentage = useCallback((): number => {
    const totalFields = Object.keys(verificationStatus).length;
    const completedFields = Object.values(verificationStatus).filter(Boolean).length;
    return Math.round((completedFields / totalFields) * 100);
  }, [verificationStatus]);

  const getRequiredFieldsForAction = useCallback((action: 'campaign' | 'property' | 'default' = 'default'): string[] => {
    switch (action) {
      case 'campaign':
        return ['phone', 'company'];
      case 'property':
        return ['phone', 'address'];
      default:
        return ['phone'];
    }
  }, []);

  const getMissingFieldsForAction = useCallback((action: 'campaign' | 'property' | 'default' = 'default'): string[] => {
    const requiredFields = getRequiredFieldsForAction(action);
    const statusKeys = Object.keys(verificationStatus);
    
    return requiredFields.filter(field => {
      const statusKey = `has${field.charAt(0).toUpperCase() + field.slice(1)}`;
      return statusKeys.includes(statusKey) && !verificationStatus[statusKey as keyof VerificationStatus];
    });
  }, [verificationStatus, getRequiredFieldsForAction]);

  useEffect(() => {
    checkVerificationStatus();
  }, [checkVerificationStatus]);

  return {
    isVerified,
    isLoading,
    verificationStatus,
    checkVerificationStatus,
    isVerifiedForAction,
    getCompletionPercentage,
    getRequiredFieldsForAction,
    getMissingFieldsForAction
  };
};

export default useVerification;