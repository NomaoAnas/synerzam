import { create } from 'zustand';
import { collection, addDoc, query, where, orderBy, onSnapshot, deleteDoc, doc, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { Subscription } from '@/types';

interface SubscriptionStore {
  subscriptions: Subscription[];
  subscribedTo: string[]; // IDs of users current user is subscribed to
  subscribers: string[]; // IDs of users subscribed to current user
  loading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;

  subscribeToUserSubscriptions: (userId: string) => () => void;
  isSubscribed: (userId: string, targetUserId: string) => boolean;
  subscribe: (subscriberId: string, subscribedToId: string) => Promise<void>;
  unsubscribeFrom: (subscriberId: string, subscribedToId: string) => Promise<void>;
  getSubscribersCount: (userId: string) => Promise<number>;
  getSubscribedToCount: (userId: string) => Promise<number>;
}

export const useSubscriptionStore = create<SubscriptionStore>((set, get) => ({
  subscriptions: [],
  subscribedTo: [],
  subscribers: [],
  loading: false,
  error: null,
  unsubscribe: null,

  subscribeToUserSubscriptions: (userId) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    set({ loading: true, error: null });

    // Subscribe to subscriptions where user is the subscriber
    const q = query(
      collection(db, 'subscriptions'),
      where('subscriberId', '==', userId)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const subscriptions = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          subscribedAt: doc.data().subscribedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        })) as Subscription[];

        const subscribedTo = subscriptions.map((sub) => sub.subscribedToId);
        set({ subscriptions, subscribedTo, loading: false });
      },
      (error) => {
        console.error('Error fetching subscriptions:', error);
        set({ error: error.message, loading: false });
      }
    );

    // Also get subscribers (users who subscribe to current user)
    const subscribersQuery = query(
      collection(db, 'subscriptions'),
      where('subscribedToId', '==', userId)
    );

    onSnapshot(subscribersQuery, (snapshot) => {
      const subscribers = snapshot.docs.map((doc) => doc.data().subscriberId as string);
      set({ subscribers });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  isSubscribed: (userId, targetUserId) => {
    const { subscribedTo } = get();
    return subscribedTo.includes(targetUserId);
  },

  subscribe: async (subscriberId, subscribedToId) => {
    try {
      set({ loading: true, error: null });

      // Check if subscription already exists
      const q = query(
        collection(db, 'subscriptions'),
        where('subscriberId', '==', subscriberId),
        where('subscribedToId', '==', subscribedToId)
      );
      
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        set({ loading: false });
        return; // Already subscribed
      }

      await addDoc(collection(db, 'subscriptions'), {
        subscriberId,
        subscribedToId,
        subscribedAt: Timestamp.now(),
      });

      set({ loading: false });
    } catch (error: any) {
      console.error('Error subscribing:', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  unsubscribeFrom: async (subscriberId, subscribedToId) => {
    try {
      set({ loading: true, error: null });

      const q = query(
        collection(db, 'subscriptions'),
        where('subscriberId', '==', subscriberId),
        where('subscribedToId', '==', subscribedToId)
      );

      const snapshot = await getDocs(q);
      
      // Delete all matching subscriptions
      const deletePromises = snapshot.docs.map((docSnapshot) =>
        deleteDoc(doc(db, 'subscriptions', docSnapshot.id))
      );

      await Promise.all(deletePromises);

      set({ loading: false });
    } catch (error: any) {
      console.error('Error unsubscribing:', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  getSubscribersCount: async (userId) => {
    try {
      const q = query(
        collection(db, 'subscriptions'),
        where('subscribedToId', '==', userId)
      );
      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('Error getting subscribers count:', error);
      return 0;
    }
  },

  getSubscribedToCount: async (userId) => {
    try {
      const q = query(
        collection(db, 'subscriptions'),
        where('subscriberId', '==', userId)
      );
      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('Error getting subscribed to count:', error);
      return 0;
    }
  },
}));
