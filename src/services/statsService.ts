import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './firebase';

interface ViewStats {
  total: number;
  byCountry: { [country: string]: number };
  byDevice: { [deviceType: string]: number };
  byBrowser: { [browser: string]: number };
  timeline: { date: string; count: number }[];
}

interface TestParticipationStats {
  totalParticipants: number;
  totalAttempts: number;
  averageAttempts: number;
  byCountry: { [country: string]: number };
  byDevice: { [deviceType: string]: number };
  topPerformers: { userId: string; userName: string; attempts: number }[];
}

// Récupérer les statistiques de vues pour un contenu
export const getViewStats = async (
  contentId: string,
  contentType: 'course' | 'exercise' | 'test'
): Promise<ViewStats> => {
  try {
    const viewsRef = collection(db, 'views');
    const q = query(
      viewsRef,
      where('contentId', '==', contentId),
      where('contentType', '==', contentType)
    );
    
    const querySnapshot = await getDocs(q);
    
    const byCountry: { [country: string]: number } = {};
    const byDevice: { [deviceType: string]: number } = {};
    const byBrowser: { [browser: string]: number } = {};
    const byDate: { [date: string]: number } = {};
    
    querySnapshot.forEach(doc => {
      const data = doc.data();
      
      // Par pays
      if (data.country) {
        byCountry[data.country] = (byCountry[data.country] || 0) + 1;
      }
      
      // Par type de device
      if (data.deviceType) {
        byDevice[data.deviceType] = (byDevice[data.deviceType] || 0) + 1;
      }
      
      // Par navigateur
      if (data.browser) {
        byBrowser[data.browser] = (byBrowser[data.browser] || 0) + 1;
      }
      
      // Par date
      if (data.timestamp) {
        const date = new Date(data.timestamp.seconds * 1000).toLocaleDateString('fr-FR');
        byDate[date] = (byDate[date] || 0) + 1;
      }
    });
    
    // Convertir byDate en timeline
    const timeline = Object.entries(byDate)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return {
      total: querySnapshot.size,
      byCountry,
      byDevice,
      byBrowser,
      timeline
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des stats de vues:', error);
    return {
      total: 0,
      byCountry: {},
      byDevice: {},
      byBrowser: {},
      timeline: []
    };
  }
};

// Récupérer les statistiques de participation à un test
export const getTestParticipationStats = async (testId: string): Promise<TestParticipationStats> => {
  try {
    const participantsRef = collection(db, 'participantsTest');
    const q = query(participantsRef, where('testId', '==', testId));
    const querySnapshot = await getDocs(q);
    
    const byCountry: { [country: string]: number } = {};
    const byDevice: { [deviceType: string]: number } = {};
    const performers: { [userId: string]: { userName: string; attempts: number } } = {};
    let totalAttempts = 0;
    
    querySnapshot.forEach(doc => {
      const data = doc.data();
      
      totalAttempts += data.attemptCount || 1;
      
      // Par pays
      if (data.country) {
        byCountry[data.country] = (byCountry[data.country] || 0) + 1;
      }
      
      // Par type de device
      if (data.deviceType) {
        byDevice[data.deviceType] = (byDevice[data.deviceType] || 0) + 1;
      }
      
      // Top performers
      if (data.userId && data.userName) {
        if (!performers[data.userId]) {
          performers[data.userId] = {
            userName: data.userName,
            attempts: data.attemptCount || 1
          };
        }
      }
    });
    
    const topPerformers = Object.entries(performers)
      .map(([userId, data]) => ({
        userId,
        userName: data.userName,
        attempts: data.attempts
      }))
      .sort((a, b) => b.attempts - a.attempts)
      .slice(0, 10);
    
    return {
      totalParticipants: querySnapshot.size,
      totalAttempts,
      averageAttempts: querySnapshot.size > 0 ? totalAttempts / querySnapshot.size : 0,
      byCountry,
      byDevice,
      topPerformers
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des stats de participation:', error);
    return {
      totalParticipants: 0,
      totalAttempts: 0,
      averageAttempts: 0,
      byCountry: {},
      byDevice: {},
      topPerformers: []
    };
  }
};

// Récupérer toutes les statistiques pour un utilisateur (ses publications)
export const getUserContentStats = async (userId: string) => {
  try {
    const viewsRef = collection(db, 'views');
    const q = query(viewsRef);
    const querySnapshot = await getDocs(q);
    
    const stats = {
      totalViews: 0,
      courseViews: 0,
      exerciseViews: 0,
      testViews: 0,
      byCountry: {} as { [country: string]: number },
      recentViews: [] as any[]
    };
    
    querySnapshot.forEach(doc => {
      const data = doc.data();
      stats.totalViews++;
      
      if (data.contentType === 'course') stats.courseViews++;
      if (data.contentType === 'exercise') stats.exerciseViews++;
      if (data.contentType === 'test') stats.testViews++;
      
      if (data.country) {
        stats.byCountry[data.country] = (stats.byCountry[data.country] || 0) + 1;
      }
    });
    
    return stats;
  } catch (error) {
    console.error('Erreur lors de la récupération des stats utilisateur:', error);
    return {
      totalViews: 0,
      courseViews: 0,
      exerciseViews: 0,
      testViews: 0,
      byCountry: {},
      recentViews: []
    };
  }
};
