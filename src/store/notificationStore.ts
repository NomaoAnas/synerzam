import { create } from 'zustand';
import { collection, addDoc, query, where, orderBy, onSnapshot, updateDoc, doc, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { Notification, NotificationType } from '@/types';

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;

  subscribeToNotifications: (userId: string) => () => void;
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt'>) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: (userId: string) => Promise<void>;
  getUnreadCount: (userId: string) => Promise<number>;
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
  unsubscribe: null,

  subscribeToNotifications: (userId) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    set({ loading: true, error: null });

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const notifications = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        })) as Notification[];

        const unreadCount = notifications.filter((n) => !n.read).length;

        set({ notifications, unreadCount, loading: false });
      },
      (error) => {
        console.error('Error fetching notifications:', error);
        set({ error: error.message, loading: false });
      }
    );

    set({ unsubscribe: unsub });
    return unsub;
  },

  addNotification: async (notification) => {
    try {
      await addDoc(collection(db, 'notifications'), {
        ...notification,
        createdAt: Timestamp.now(),
      });
    } catch (error: any) {
      console.error('Error adding notification:', error);
      throw error;
    }
  },

  markAsRead: async (notificationId) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
      });
    } catch (error: any) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  },

  markAllAsRead: async (userId) => {
    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        where('read', '==', false)
      );

      const snapshot = await getDocs(q);

      const updatePromises = snapshot.docs.map((docSnapshot) =>
        updateDoc(doc(db, 'notifications', docSnapshot.id), {
          read: true,
        })
      );

      await Promise.all(updatePromises);
    } catch (error: any) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  },

  getUnreadCount: async (userId) => {
    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        where('read', '==', false)
      );
      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  },
}));

// Helper function to send notifications to subscribers
export const notifySubscribers = async (
  publisherId: string,
  publisherName: string,
  publisherAvatar: string | undefined,
  contentType: 'course' | 'exercise' | 'test',
  contentId: string,
  contentTitle: string
) => {
  try {
    // Get all subscribers
    const q = query(
      collection(db, 'subscriptions'),
      where('subscribedToId', '==', publisherId)
    );

    const snapshot = await getDocs(q);

    // Create notification for each subscriber
    const notificationPromises = snapshot.docs.map((docSnapshot) => {
      const subscription = docSnapshot.data();
      return addDoc(collection(db, 'notifications'), {
        userId: subscription.subscriberId,
        type: `new_${contentType}` as NotificationType,
        title: `Nouveau ${contentType === 'course' ? 'cours' : contentType === 'exercise' ? 'exercice' : 'test'}`,
        message: `${publisherName} a publié un nouveau ${contentType === 'course' ? 'cours' : contentType === 'exercise' ? 'exercice' : 'test'}: ${contentTitle}`,
        contentType,
        contentId,
        fromUserId: publisherId,
        fromUserName: publisherName,
        fromUserAvatar: publisherAvatar,
        read: false,
        createdAt: Timestamp.now(),
      });
    });

    await Promise.all(notificationPromises);
  } catch (error) {
    console.error('Error notifying subscribers:', error);
  }
};
