import { ViewSyncQueue } from '@/types';
import { statisticsService } from './statisticsService';

/**
 * Service de synchronisation des vues en file d'attente
 * Gère la synchronisation des vues locales vers Firestore
 */
class ViewSyncService {
  private readonly STORAGE_KEY = 'view_sync_queue';
  private readonly SYNC_INTERVAL = 30000; // 30 secondes
  private syncTimer: NodeJS.Timeout | null = null;
  private isSyncing = false;
  
  /**
   * Démarrer le service de synchronisation
   */
  start(): void {
    if (this.syncTimer) {
      return; // Déjà démarré
    }
    
    // Synchroniser immédiatement
    this.syncPendingViews();
    
    // Puis synchroniser périodiquement
    this.syncTimer = setInterval(() => {
      this.syncPendingViews();
    }, this.SYNC_INTERVAL);
    
    console.log('View sync service started');
  }
  
  /**
   * Arrêter le service de synchronisation
   */
  stop(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
      console.log('View sync service stopped');
    }
  }
  
  /**
   * Ajouter une vue et mettre à jour immédiatement les statistiques
   */
  async queueView(
    contentId: string,
    contentType: 'course' | 'exercise' | 'test',
    userId?: string
  ): Promise<void> {
    const sessionId = this.getOrCreateSessionId();
    
    // Vérifier si cette vue a déjà été enregistrée dans cette session
    const queue = this.getQueue();
    const existingView = queue.find(
      view => view.contentId === contentId && 
              view.contentType === contentType && 
              view.sessionId === sessionId
    );
    
    if (existingView) {
      console.log('View already recorded for this session, skipping');
      return;
    }
    
    // Mettre à jour immédiatement les statistiques
    try {
      const isUniqueView = true; // Chaque session = vue unique
      
      switch (contentType) {
        case 'course':
          await statisticsService.incrementCourseViews(contentId, isUniqueView);
          break;
        case 'exercise':
          await statisticsService.incrementExerciseViews(contentId, isUniqueView);
          break;
        case 'test':
          await statisticsService.incrementTestViews(contentId, isUniqueView);
          break;
      }
      
      console.log(`✅ View recorded and statistics updated for ${contentType} ${contentId}`);
      
      // Enregistrer dans la queue pour éviter les doublons
      const newView: ViewSyncQueue = {
        contentId,
        contentType,
        sessionId,
        userId,
        timestamp: Date.now(),
        synced: true, // Déjà synchronisé
      };
      
      queue.push(newView);
      this.saveQueue(queue);
      
    } catch (error) {
      console.error('Error updating statistics:', error);
      
      // En cas d'erreur, ajouter à la queue pour réessayer plus tard
      const newView: ViewSyncQueue = {
        contentId,
        contentType,
        sessionId,
        userId,
        timestamp: Date.now(),
        synced: false,
      };
      
      queue.push(newView);
      this.saveQueue(queue);
      
      // Essayer de synchroniser plus tard
      this.syncPendingViews();
    }
  }
  
  /**
   * Synchroniser les vues en attente
   */
  private async syncPendingViews(): Promise<void> {
    if (this.isSyncing) {
      return; // Synchronisation déjà en cours
    }
    
    this.isSyncing = true;
    
    try {
      const queue = this.getQueue();
      const pendingViews = queue.filter(view => !view.synced);
      
      if (pendingViews.length === 0) {
        this.isSyncing = false;
        return;
      }
      
      console.log(`Syncing ${pendingViews.length} pending views...`);
      
      // Synchroniser chaque vue
      for (const view of pendingViews) {
        try {
          await this.syncView(view);
          view.synced = true;
        } catch (error) {
          console.error('Error syncing view:', error);
          // Laisser la vue en attente pour un prochain essai
        }
      }
      
      // Mettre à jour la queue
      this.saveQueue(queue);
      
      // Nettoyer les vues synchronisées anciennes (> 24h)
      this.cleanOldViews();
      
    } finally {
      this.isSyncing = false;
    }
  }
  
  /**
   * Synchroniser une vue unique vers Firestore
   */
  private async syncView(view: ViewSyncQueue): Promise<void> {
    const isUniqueView = true; // On considère chaque session comme une vue unique
    
    switch (view.contentType) {
      case 'course':
        await statisticsService.incrementCourseViews(view.contentId, isUniqueView);
        break;
      case 'exercise':
        await statisticsService.incrementExerciseViews(view.contentId, isUniqueView);
        break;
      case 'test':
        await statisticsService.incrementTestViews(view.contentId, isUniqueView);
        break;
    }
    
    console.log('View synced successfully:', view);
  }
  
  /**
   * Récupérer la file d'attente depuis localStorage
   */
  private getQueue(): ViewSyncQueue[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading sync queue:', error);
      return [];
    }
  }
  
  /**
   * Sauvegarder la file d'attente dans localStorage
   */
  private saveQueue(queue: ViewSyncQueue[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error saving sync queue:', error);
    }
  }
  
  /**
   * Nettoyer les vues anciennes synchronisées
   */
  private cleanOldViews(): void {
    const queue = this.getQueue();
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    
    const cleanedQueue = queue.filter(view => {
      // Garder les vues non synchronisées ou récentes
      return !view.synced || view.timestamp > oneDayAgo;
    });
    
    if (cleanedQueue.length < queue.length) {
      this.saveQueue(cleanedQueue);
      console.log(`Cleaned ${queue.length - cleanedQueue.length} old views from queue`);
    }
  }
  
  /**
   * Obtenir ou créer un ID de session unique
   */
  private getOrCreateSessionId(): string {
    const SESSION_KEY = 'view_session_id';
    
    let sessionId = sessionStorage.getItem(SESSION_KEY);
    
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
    
    return sessionId;
  }
  
  /**
   * Obtenir les statistiques de la file d'attente
   */
  getQueueStats(): { total: number; pending: number; synced: number } {
    const queue = this.getQueue();
    return {
      total: queue.length,
      pending: queue.filter(v => !v.synced).length,
      synced: queue.filter(v => v.synced).length,
    };
  }
  
  /**
   * Forcer la synchronisation immédiate
   */
  async forceSyncNow(): Promise<void> {
    console.log('Forcing immediate sync...');
    await this.syncPendingViews();
  }
  
  /**
   * Vider complètement la file d'attente
   */
  clearQueue(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    console.log('Sync queue cleared');
  }
}

export const viewSyncService = new ViewSyncService();

// Démarrer automatiquement le service au chargement
if (typeof window !== 'undefined') {
  viewSyncService.start();
}
