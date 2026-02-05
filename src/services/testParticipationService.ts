import { collection, query, where, getDocs, addDoc, updateDoc, increment, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import axios from 'axios';
import { UAParser } from 'ua-parser-js';

interface ParticipantData {
  testId: string;
  testTitle: string;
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
  attemptCount: number;
  firstAttempt: Timestamp;
  lastAttempt: Timestamp;
}

// Générer un ID de session unique pour l'utilisateur (stocké dans sessionStorage)
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('test_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('test_session_id', sessionId);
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

// Enregistrer une participation au test
export const trackTestParticipation = async (
  testId: string,
  testTitle: string,
  userId?: string,
  userName?: string
): Promise<void> => {
  try {
    const sessionId = getSessionId();
    const ipAddress = await getIPAddress();
    const { country, city } = await getLocationFromIP(ipAddress);
    const deviceInfo = getDeviceInfo();

    // Chercher si un participant avec la même session ou IP existe déjà
    const participantsRef = collection(db, 'participantsTest');
    const q = query(
      participantsRef,
      where('testId', '==', testId),
      where('sessionId', '==', sessionId)
    );
    
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // Le participant existe déjà, on incrémente le nombre de recommencements
      const docRef = querySnapshot.docs[0].ref;
      await updateDoc(docRef, {
        attemptCount: increment(1),
        lastAttempt: Timestamp.now()
      });
      console.log('Recommencement du test enregistré');
    } else {
      // Nouveau participant, on crée un nouveau document
      const participantData: ParticipantData = {
        testId,
        testTitle,
        userId,
        userName,
        sessionId,
        ipAddress,
        country,
        city,
        ...deviceInfo,
        attemptCount: 1,
        firstAttempt: Timestamp.now(),
        lastAttempt: Timestamp.now()
      };

      await addDoc(participantsRef, participantData);
      console.log('Nouveau participant enregistré');
    }
  } catch (error) {
    console.error('Erreur lors de l\'enregistrement de la participation:', error);
  }
};

// Récupérer les statistiques d'un test
export const getTestStats = async (testId: string) => {
  try {
    const participantsRef = collection(db, 'participantsTest');
    const q = query(participantsRef, where('testId', '==', testId));
    const querySnapshot = await getDocs(q);

    const participants = querySnapshot.size;
    let totalAttempts = 0;

    querySnapshot.forEach(doc => {
      const data = doc.data();
      totalAttempts += data.attemptCount || 1;
    });

    return {
      participants,
      totalAttempts,
      averageAttempts: participants > 0 ? totalAttempts / participants : 0
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    return {
      participants: 0,
      totalAttempts: 0,
      averageAttempts: 0
    };
  }
};
