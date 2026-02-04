import { collection, doc, addDoc, updateDoc, increment, Timestamp } from 'firebase/firestore';
import { db } from './firebase';

const REPORTS_COLLECTION = 'signalements';

export type ContentType = 'course' | 'exercise' | 'test';

export interface ReportData {
  contentType: ContentType;
  contentId: string;
  userId: string;
  userName: string;
  reason: string;
  createdAt: string;
}

export const reportService = {
  /**
   * Signaler un contenu (cours, exercice ou test)
   */
  async reportContent(
    contentType: ContentType,
    contentId: string,
    userId: string,
    userName: string,
    reason: string
  ): Promise<void> {
    try {
      // Créer le signalement
      const reportData: ReportData = {
        contentType,
        contentId,
        userId,
        userName,
        reason,
        createdAt: Timestamp.now().toDate().toISOString(),
      };

      await addDoc(collection(db, REPORTS_COLLECTION), reportData);

      // Incrémenter le compteur reportCount dans le document signalé
      const collectionName = contentType === 'course' ? 'courses' : contentType === 'exercise' ? 'exercises' : 'tests';
      const contentRef = doc(db, collectionName, contentId);
      
      await updateDoc(contentRef, {
        reportCount: increment(1),
      });
    } catch (error) {
      console.error('Error reporting content:', error);
      throw new Error('Erreur lors du signalement du contenu');
    }
  },
};
