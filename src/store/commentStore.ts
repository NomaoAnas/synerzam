import { create } from 'zustand';
import { collection, addDoc, query, where, orderBy, onSnapshot, deleteDoc, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { Comment } from '@/types';

interface CommentStore {
  comments: Comment[];
  loading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;
  
  subscribeToComments: (contentType: 'course' | 'exercise' | 'test', contentId: string) => () => void;
  addComment: (contentType: 'course' | 'exercise' | 'test', contentId: string, text: string, userId: string, userName: string, userAvatar?: string) => Promise<void>;
  updateComment: (commentId: string, text: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;
}

export const useCommentStore = create<CommentStore>((set, get) => ({
  comments: [],
  loading: false,
  error: null,
  unsubscribe: null,

  subscribeToComments: (contentType, contentId) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    set({ loading: true, error: null });

    const q = query(
      collection(db, 'comments'),
      where('contentType', '==', contentType),
      where('contentId', '==', contentId),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const comments = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          updatedAt: doc.data().updatedAt?.toDate?.()?.toISOString(),
        })) as Comment[];

        set({ comments, loading: false });
      },
      (error) => {
        console.error('Error fetching comments:', error);
        set({ error: error.message, loading: false });
      }
    );

    set({ unsubscribe: unsub });
    return unsub;
  },

  addComment: async (contentType, contentId, text, userId, userName, userAvatar) => {
    try {
      set({ loading: true, error: null });

      await addDoc(collection(db, 'comments'), {
        userId,
        userName,
        userAvatar: userAvatar || '',
        contentType,
        contentId,
        text,
        createdAt: Timestamp.now(),
      });

      set({ loading: false });
    } catch (error: any) {
      console.error('Error adding comment:', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  updateComment: async (commentId, text) => {
    try {
      set({ loading: true, error: null });

      await updateDoc(doc(db, 'comments', commentId), {
        text,
        updatedAt: Timestamp.now(),
      });

      set({ loading: false });
    } catch (error: any) {
      console.error('Error updating comment:', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deleteComment: async (commentId) => {
    try {
      set({ loading: true, error: null });

      await deleteDoc(doc(db, 'comments', commentId));

      set({ loading: false });
    } catch (error: any) {
      console.error('Error deleting comment:', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },
}));
