import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import axios from 'axios';
import { UAParser } from 'ua-parser-js';

interface ViewData {
  contentType: 'course' | 'exercise' | 'test';
  contentId: string;
  contentTitle: string;
  userId?: string;
  userName?: string;
  sessionId: string;
  ipAddress: string;
  country?: string;
  city?: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  device: string;
  deviceType: string;
  deviceVendor?: string;
  timestamp: Timestamp;
}

// Générer un ID de session unique pour l'utilisateur (stocké dans sessionStorage)
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('view_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('view_session_id', sessionId);
  }
  return sessionId;
};

// Récupérer les informations de localisation via l'IP
const getLocationFromIP = async (ip: string): Promise<{ country?: string; city?: string }> => {
  try {
    // Utilisation de l'API gratuite ip-api.com
    const response = await axios.get(`http://ip-api.com/json/${ip}`, {
      timeout: 5000
    });
    
    if (response.data.status === 'success') {
      return {
        country: response.data.country,
        city: response.data.city
      };
    }
  } catch (error) {
    console.error('Erreur lors de la récupération de la localisation:', error);
  }
  return {};
};

// Récupérer l'adresse IP de l'utilisateur
const getIPAddress = async (): Promise<string> => {
  try {
    // Utilisation de l'API gratuite ipify
    const response = await axios.get('https://api.ipify.org?format=json', {
      timeout: 5000
    });
    return response.data.ip;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'IP:', error);
    return 'unknown';
  }
};

// Récupérer les informations du device/navigateur
const getDeviceInfo = () => {
  const parser = new UAParser();
  const result = parser.getResult();
  
  return {
    browser: result.browser.name || 'Unknown',
    browserVersion: result.browser.version || 'Unknown',
    os: result.os.name || 'Unknown',
    osVersion: result.os.version || 'Unknown',
    device: result.device.model || 'Desktop',
    deviceType: result.device.type || 'desktop',
    deviceVendor: result.device.vendor || 'Unknown'
  };
};

// Enregistrer une vue
export const trackView = async (
  contentType: 'course' | 'exercise' | 'test',
  contentId: string,
  contentTitle: string,
  userId?: string,
  userName?: string
): Promise<void> => {
  try {
    const sessionId = getSessionId();
    const ipAddress = await getIPAddress();
    const { country, city } = await getLocationFromIP(ipAddress);
    const deviceInfo = getDeviceInfo();

    const viewData: ViewData = {
      contentType,
      contentId,
      contentTitle,
      userId: userId || null,
      userName: userName || null,
      sessionId,
      ipAddress,
      country,
      city,
      ...deviceInfo,
      timestamp: Timestamp.now()
    };

    await addDoc(collection(db, 'views'), viewData);
    console.log('Vue enregistrée avec succès');
  } catch (error) {
    console.error('Erreur lors de l\'enregistrement de la vue:', error);
  }
};
