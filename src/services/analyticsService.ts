import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from './firebase';

export interface AnalyticsOverview {
  totalViews: number;
  uniqueVisitors: number;
  totalParticipants: number;
  totalLikes: number;
  totalDownloads: number;
  totalTests: number;
  totalCourses: number;
  totalExercises: number;
}

export interface GeographicData {
  country: string;
  views: number;
  percentage: number;
}

export interface CityData {
  city: string;
  country: string;
  views: number;
}

export interface BrowserData {
  browser: string;
  views: number;
  percentage: number;
}

export interface DeviceData {
  device: string;
  views: number;
  percentage: number;
}

export interface TimelineData {
  date: string;
  views: number;
  participants: number;
}

export interface ContentPerformance {
  contentId: string;
  contentTitle: string;
  contentType: 'course' | 'exercise' | 'test';
  views: number;
  participants?: number;
}

// Récupérer l'overview global pour l'utilisateur
export const getAnalyticsOverview = async (userId: string): Promise<AnalyticsOverview> => {
  try {
    // Récupérer toutes les vues pour le contenu de l'utilisateur
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    // Récupérer les participants aux tests
    const participantsRef = collection(db, 'participantsTest');
    const participantsSnapshot = await getDocs(participantsRef);
    
    // Récupérer les likes
    const likesRef = collection(db, 'likes');
    const likesSnapshot = await getDocs(likesRef);
    
    // Récupérer les téléchargements
    const downloadsRef = collection(db, 'downloads');
    const downloadsSnapshot = await getDocs(downloadsRef);
    
    const uniqueSessions = new Set<string>();
    let totalViews = 0;
    const contentTypes = { course: 0, exercise: 0, test: 0 };
    
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      totalViews++;
      if (data.sessionId) uniqueSessions.add(data.sessionId);
      if (data.contentType) contentTypes[data.contentType as keyof typeof contentTypes]++;
    });
    
    return {
      totalViews,
      uniqueVisitors: uniqueSessions.size,
      totalParticipants: participantsSnapshot.size,
      totalLikes: likesSnapshot.size,
      totalDownloads: downloadsSnapshot.size,
      totalTests: Math.ceil(contentTypes.test / 3), // Estimation
      totalCourses: Math.ceil(contentTypes.course / 5),
      totalExercises: Math.ceil(contentTypes.exercise / 4),
    };
  } catch (error) {
    console.error('Erreur analytics overview:', error);
    return {
      totalViews: 0,
      uniqueVisitors: 0,
      totalParticipants: 0,
      totalLikes: 0,
      totalDownloads: 0,
      totalTests: 0,
      totalCourses: 0,
      totalExercises: 0,
    };
  }
};

// Récupérer les données géographiques (par pays)
export const getGeographicData = async (): Promise<GeographicData[]> => {
  try {
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    const countryMap = new Map<string, number>();
    let totalViews = 0;
    
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.country) {
        totalViews++;
        countryMap.set(data.country, (countryMap.get(data.country) || 0) + 1);
      }
    });
    
    return Array.from(countryMap.entries())
      .map(([country, views]) => ({
        country,
        views,
        percentage: totalViews > 0 ? (views / totalViews) * 100 : 0,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10); // Top 10 pays
  } catch (error) {
    console.error('Erreur geographic data:', error);
    return [];
  }
};

// Récupérer les données par ville
export const getCityData = async (): Promise<CityData[]> => {
  try {
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    const cityMap = new Map<string, { country: string; views: number }>();
    
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.city && data.country) {
        const key = `${data.city}, ${data.country}`;
        const existing = cityMap.get(key) || { country: data.country, views: 0 };
        cityMap.set(key, { ...existing, views: existing.views + 1 });
      }
    });
    
    return Array.from(cityMap.entries())
      .map(([city, data]) => ({
        city: city.split(',')[0],
        country: data.country,
        views: data.views,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 15); // Top 15 villes
  } catch (error) {
    console.error('Erreur city data:', error);
    return [];
  }
};

// Récupérer les données par navigateur
export const getBrowserData = async (): Promise<BrowserData[]> => {
  try {
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    const browserMap = new Map<string, number>();
    let totalViews = 0;
    
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.browser) {
        totalViews++;
        browserMap.set(data.browser, (browserMap.get(data.browser) || 0) + 1);
      }
    });
    
    return Array.from(browserMap.entries())
      .map(([browser, views]) => ({
        browser,
        views,
        percentage: totalViews > 0 ? (views / totalViews) * 100 : 0,
      }))
      .sort((a, b) => b.views - a.views);
  } catch (error) {
    console.error('Erreur browser data:', error);
    return [];
  }
};

// Récupérer les données par type de device
export const getDeviceData = async (): Promise<DeviceData[]> => {
  try {
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    const deviceMap = new Map<string, number>();
    let totalViews = 0;
    
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.deviceType) {
        totalViews++;
        const deviceType = data.deviceType === 'desktop' ? 'Ordinateur' :
                          data.deviceType === 'mobile' ? 'Mobile' :
                          data.deviceType === 'tablet' ? 'Tablette' : data.deviceType;
        deviceMap.set(deviceType, (deviceMap.get(deviceType) || 0) + 1);
      }
    });
    
    return Array.from(deviceMap.entries())
      .map(([device, views]) => ({
        device,
        views,
        percentage: totalViews > 0 ? (views / totalViews) * 100 : 0,
      }))
      .sort((a, b) => b.views - a.views);
  } catch (error) {
    console.error('Erreur device data:', error);
    return [];
  }
};

// Récupérer les données temporelles (timeline des 30 derniers jours)
export const getTimelineData = async (days: number = 30): Promise<TimelineData[]> => {
  try {
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    const participantsRef = collection(db, 'participantsTest');
    const participantsSnapshot = await getDocs(participantsRef);
    
    const dateMap = new Map<string, { views: number; participants: number }>();
    
    // Process views
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.timestamp) {
        const date = new Date(data.timestamp.seconds * 1000).toLocaleDateString('fr-FR');
        const existing = dateMap.get(date) || { views: 0, participants: 0 };
        dateMap.set(date, { ...existing, views: existing.views + 1 });
      }
    });
    
    // Process participants
    participantsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.timestamp) {
        const date = new Date(data.timestamp.seconds * 1000).toLocaleDateString('fr-FR');
        const existing = dateMap.get(date) || { views: 0, participants: 0 };
        dateMap.set(date, { ...existing, participants: existing.participants + 1 });
      }
    });
    
    return Array.from(dateMap.entries())
      .map(([date, data]) => ({
        date,
        views: data.views,
        participants: data.participants,
      }))
      .sort((a, b) => {
        const [dayA, monthA, yearA] = a.date.split('/').map(Number);
        const [dayB, monthB, yearB] = b.date.split('/').map(Number);
        return new Date(yearA, monthA - 1, dayA).getTime() - new Date(yearB, monthB - 1, dayB).getTime();
      })
      .slice(-days); // Derniers X jours
  } catch (error) {
    console.error('Erreur timeline data:', error);
    return [];
  }
};

// Récupérer les données des likes par période
export const getLikesTimelineData = async (days: number = 30): Promise<{ date: string; likes: number }[]> => {
  try {
    const likesRef = collection(db, 'likes');
    const likesSnapshot = await getDocs(likesRef);
    
    const dateMap = new Map<string, number>();
    
    likesSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.timestamp) {
        const date = new Date(data.timestamp.seconds * 1000).toLocaleDateString('fr-FR');
        dateMap.set(date, (dateMap.get(date) || 0) + 1);
      }
    });
    
    return Array.from(dateMap.entries())
      .map(([date, likes]) => ({ date, likes }))
      .sort((a, b) => {
        const [dayA, monthA, yearA] = a.date.split('/').map(Number);
        const [dayB, monthB, yearB] = b.date.split('/').map(Number);
        return new Date(yearA, monthA - 1, dayA).getTime() - new Date(yearB, monthB - 1, dayB).getTime();
      })
      .slice(-days);
  } catch (error) {
    console.error('Erreur likes timeline data:', error);
    return [];
  }
};

// Récupérer les données des téléchargements par période
export const getDownloadsTimelineData = async (days: number = 30): Promise<{ date: string; downloads: number }[]> => {
  try {
    const downloadsRef = collection(db, 'downloads');
    const downloadsSnapshot = await getDocs(downloadsRef);
    
    const dateMap = new Map<string, number>();
    
    downloadsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.timestamp) {
        const date = new Date(data.timestamp.seconds * 1000).toLocaleDateString('fr-FR');
        dateMap.set(date, (dateMap.get(date) || 0) + 1);
      }
    });
    
    return Array.from(dateMap.entries())
      .map(([date, downloads]) => ({ date, downloads }))
      .sort((a, b) => {
        const [dayA, monthA, yearA] = a.date.split('/').map(Number);
        const [dayB, monthB, yearB] = b.date.split('/').map(Number);
        return new Date(yearA, monthA - 1, dayA).getTime() - new Date(yearB, monthB - 1, dayB).getTime();
      })
      .slice(-days);
  } catch (error) {
    console.error('Erreur downloads timeline data:', error);
    return [];
  }
};

// Récupérer les données géographiques pour les likes
export const getLikesGeographicData = async (): Promise<GeographicData[]> => {
  try {
    const likesRef = collection(db, 'likes');
    const likesSnapshot = await getDocs(likesRef);
    
    const countryMap = new Map<string, number>();
    let totalLikes = 0;
    
    likesSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.country) {
        totalLikes++;
        countryMap.set(data.country, (countryMap.get(data.country) || 0) + 1);
      }
    });
    
    return Array.from(countryMap.entries())
      .map(([country, views]) => ({
        country,
        views,
        percentage: totalLikes > 0 ? (views / totalLikes) * 100 : 0,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);
  } catch (error) {
    console.error('Erreur likes geographic data:', error);
    return [];
  }
};

// Récupérer les données géographiques pour les téléchargements
export const getDownloadsGeographicData = async (): Promise<GeographicData[]> => {
  try {
    const downloadsRef = collection(db, 'downloads');
    const downloadsSnapshot = await getDocs(downloadsRef);
    
    const countryMap = new Map<string, number>();
    let totalDownloads = 0;
    
    downloadsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.country) {
        totalDownloads++;
        countryMap.set(data.country, (countryMap.get(data.country) || 0) + 1);
      }
    });
    
    return Array.from(countryMap.entries())
      .map(([country, views]) => ({
        country,
        views,
        percentage: totalDownloads > 0 ? (views / totalDownloads) * 100 : 0,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);
  } catch (error) {
    console.error('Erreur downloads geographic data:', error);
    return [];
  }
};

// Récupérer les performances par contenu
export const getContentPerformance = async (): Promise<ContentPerformance[]> => {
  try {
    const viewsRef = collection(db, 'views');
    const viewsSnapshot = await getDocs(viewsRef);
    
    const contentMap = new Map<string, { title: string; type: string; views: number }>();
    
    viewsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.contentId) {
        const existing = contentMap.get(data.contentId) || {
          title: data.contentTitle || 'Sans titre',
          type: data.contentType,
          views: 0,
        };
        contentMap.set(data.contentId, { ...existing, views: existing.views + 1 });
      }
    });
    
    // Add participants for tests
    const participantsRef = collection(db, 'participantsTest');
    const participantsSnapshot = await getDocs(participantsRef);
    const testParticipants = new Map<string, number>();
    
    participantsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.testId) {
        testParticipants.set(data.testId, (testParticipants.get(data.testId) || 0) + 1);
      }
    });
    
    return Array.from(contentMap.entries())
      .map(([contentId, data]) => ({
        contentId,
        contentTitle: data.title,
        contentType: data.type as 'course' | 'exercise' | 'test',
        views: data.views,
        participants: data.type === 'test' ? testParticipants.get(contentId) : undefined,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10); // Top 10 contenus
  } catch (error) {
    console.error('Erreur content performance:', error);
    return [];
  }
};
