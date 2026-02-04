import { doc, updateDoc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const presenceService = {
  /**
   * Écouter les changements de statut en ligne d'un utilisateur
   */
  subscribeToUserPresence(
    userId: string,
    callback: (isOnline: boolean, lastSeen?: string) => void
  ): Unsubscribe {
    const userRef = doc(db, 'users', userId);
    
    return onSnapshot(userRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        callback(data.isOnline || false, data.lastSeen);
      }
    });
  },

  /**
   * Mettre à jour le statut en ligne de l'utilisateur
   */
  async updatePresence(userId: string, isOnline: boolean): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        isOnline,
        lastSeen: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error updating presence:', error);
    }
  },
};
