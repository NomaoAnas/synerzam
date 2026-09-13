import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Signalements, dans la collection `reports` : c'est elle que prévoient les
 * règles Firestore, et celle qu'utilise l'application mobile. L'auteur du
 * signalement doit être l'utilisateur connecté, et la date un horodatage
 * serveur.
 */
const REPORTS_COLLECTION = 'reports';

export type ContentType = 'course' | 'exercise' | 'test';

export const reportService = {
  /**
   * Signaler un contenu (cours, exercice ou sujet).
   *
   * Le compteur du document signalé n'est plus incrémenté ici : seul son
   * auteur a le droit de modifier le document.
   */
  async reportContent(
    contentType: ContentType,
    contentId: string,
    userId: string,
    userName: string,
    reason: string,
    contentTitle?: string
  ): Promise<void> {
    try {
      await addDoc(collection(db, REPORTS_COLLECTION), {
        reporterId: userId,
        reporterName: userName,
        contentType,
        contentId,
        ...(contentTitle ? { contentTitle } : {}),
        reason,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error reporting content:', error);
      throw new Error('Erreur lors du signalement du contenu');
    }
  },
};
