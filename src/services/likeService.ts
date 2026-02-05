import { collection, addDoc, query, where, getDocs, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import axios from 'axios';
import { UAParser } from 'ua-parser-js';

interface LikeData {
  contentType: 'course' | 'exercise' | 'test';
  contentId: string;
  contentTitle: string;
  userId: string;
  userName: string;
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

// Générer un ID de session unique
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('like_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('like_session_id', sessionId);
  }
  return sessionId;
};

// Récupérer les informations de localisation via l'IP
const getLocationFromIP = async (ip: string): Promise<{ country?: string; city?: string }> => {
  try {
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
    deviceVendor: result.device.vendor
  };
};

// Enregistrer un like
export const trackLike = async (
  contentType: 'course' | 'exercise' | 'test',
  contentId: string,
  contentTitle: string,
  userId: string,
  userName: string
): Promise<void> => {
  try {
    const sessionId = getSessionId();
    const ipAddress = await getIPAddress();
    const { country, city } = await getLocationFromIP(ipAddress);
    const deviceInfo = getDeviceInfo();

    const likeData: LikeData = {
      contentType,
      contentId,
      contentTitle,
      userId,
      userName,
      sessionId,
      ipAddress,
      country,
      city,
      ...deviceInfo,
      timestamp: Timestamp.now()
    };

    await addDoc(collection(db, 'likes'), likeData);
    console.log('Like enregistré avec succès');
  } catch (error) {
    console.error('Erreur lors de l\'enregistrement du like:', error);
  }
};

// Supprimer un like
export const trackUnlike = async (
  contentId: string,
  userId: string
): Promise<void> => {
  try {
    const likesRef = collection(db, 'likes');
    const q = query(
      likesRef,
      where('contentId', '==', contentId),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    
    // Supprimer tous les likes de cet utilisateur pour ce contenu
    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    console.log('Unlike enregistré avec succès');
  } catch (error) {
    console.error('Erreur lors de la suppression du like:', error);
  }
};

// Vérifier si l'utilisateur a liké
export const checkUserLike = async (
  contentId: string,
  userId: string
): Promise<boolean> => {
  try {
    const likesRef = collection(db, 'likes');
    const q = query(
      likesRef,
      where('contentId', '==', contentId),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Erreur lors de la vérification du like:', error);
    return false;
  }
};
