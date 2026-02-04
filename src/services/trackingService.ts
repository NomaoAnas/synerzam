import { collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { ViewSession, TestPassed } from '../types';

// Generate session ID for view deduplication
export const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    sessionStorage.setItem('session_id', sessionId);
  }
  return sessionId;
};

// Get device/browser information
export const getDeviceInfo = () => {
  const userAgent = navigator.userAgent;
  let browser = 'Unknown';
  let os = 'Unknown';
  let device = 'Desktop';

  // Detect browser
  if (userAgent.indexOf('Firefox') > -1) {
    browser = 'Firefox';
  } else if (userAgent.indexOf('Chrome') > -1) {
    browser = 'Chrome';
  } else if (userAgent.indexOf('Safari') > -1) {
    browser = 'Safari';
  } else if (userAgent.indexOf('Edge') > -1) {
    browser = 'Edge';
  } else if (userAgent.indexOf('Opera') > -1 || userAgent.indexOf('OPR') > -1) {
    browser = 'Opera';
  }

  // Detect OS
  if (userAgent.indexOf('Win') > -1) {
    os = 'Windows';
  } else if (userAgent.indexOf('Mac') > -1) {
    os = 'MacOS';
  } else if (userAgent.indexOf('Linux') > -1) {
    os = 'Linux';
  } else if (userAgent.indexOf('Android') > -1) {
    os = 'Android';
  } else if (userAgent.indexOf('iOS') > -1) {
    os = 'iOS';
  }

  // Detect device type
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)) {
    device = 'Mobile';
  } else if (/iPad|Android/i.test(userAgent) && !/Mobile/i.test(userAgent)) {
    device = 'Tablet';
  }

  return { browser, os, device };
};

// Get IP and location data from ipapi.co (free, no API key needed)
export const getLocationData = async (): Promise<{
  ip: string;
  country?: string;
  region?: string;
  city?: string;
  location?: string;
}> => {
  try {
    const response = await fetch('https://ipapi.co/json/');
    if (!response.ok) {
      throw new Error('Failed to fetch location data');
    }
    const data = await response.json();
    return {
      ip: data.ip || 'Unknown',
      country: data.country_name,
      region: data.region,
      city: data.city,
      location: data.city && data.region ? `${data.city}, ${data.region}` : undefined,
    };
  } catch (error) {
    console.error('Error fetching location data:', error);
    return {
      ip: 'Unknown',
    };
  }
};

// Track view with session deduplication
export const trackView = async (
  contentId: string,
  contentType: 'course' | 'exercise' | 'test',
  userId?: string
): Promise<boolean> => {
  try {
    const sessionId = getSessionId();
    
    // Check if already viewed in this session
    const viewsRef = collection(db, 'views');
    const q = query(
      viewsRef,
      where('contentId', '==', contentId),
      where('sessionId', '==', sessionId)
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      // Already viewed in this session
      return false;
    }

    // Get location data
    const locationData = await getLocationData();
    
    // Track new view
    const viewData: Omit<ViewSession, 'id'> = {
      contentId,
      contentType,
      sessionId,
      userId,
      ipAddress: locationData.ip,
      country: locationData.country,
      region: locationData.region,
      city: locationData.city,
      timestamp: new Date().toISOString(),
    };

    await addDoc(viewsRef, {
      ...viewData,
      createdAt: serverTimestamp(),
    });

    return true; // Unique view
  } catch (error) {
    console.error('Error tracking view:', error);
    return false;
  }
};

// Track test completion
export const trackTestCompletion = async (
  testId: string,
  userId: string | undefined,
  score: number,
  totalPoints: number,
  answers: number[],
  isRestart: boolean
): Promise<void> => {
  try {
    const sessionId = getSessionId();
    const locationData = await getLocationData();
    const deviceInfo = getDeviceInfo();

    const testPassedData: Omit<TestPassed, 'id'> = {
      testId,
      userId,
      sessionId,
      score,
      totalPoints,
      answers,
      ipAddress: locationData.ip,
      country: locationData.country,
      region: locationData.region,
      city: locationData.city,
      location: locationData.location,
      browser: deviceInfo.browser,
      device: deviceInfo.device,
      os: deviceInfo.os,
      completedAt: new Date().toISOString(),
      isRestart,
    };

    const testPassedRef = collection(db, 'testPassed');
    await addDoc(testPassedRef, {
      ...testPassedData,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error tracking test completion:', error);
    throw error;
  }
};
