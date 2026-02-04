import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  updateDoc,
  doc,
  getDocs,
  serverTimestamp,
  Timestamp,
  limit,
  deleteDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { Message, Conversation } from '@/types';

const MESSAGES_COLLECTION = 'messages';
const CONVERSATIONS_COLLECTION = 'conversations';

export const messageService = {
  // Créer ou récupérer une conversation
  async getOrCreateConversation(userId1: string, userId2: string): Promise<string> {
    const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
    
    // Chercher une conversation existante entre les deux utilisateurs
    const q = query(
      conversationsRef,
      where('participants', 'array-contains', userId1)
    );
    
    const snapshot = await getDocs(q);
    const existingConv = snapshot.docs.find(doc => {
      const data = doc.data();
      return data.participants.includes(userId2);
    });

    if (existingConv) {
      return existingConv.id;
    }

    // Créer une nouvelle conversation
    const newConv = await addDoc(conversationsRef, {
      participants: [userId1, userId2],
      createdAt: serverTimestamp(),
      lastMessageAt: serverTimestamp(),
      lastMessage: '',
      unreadCount: { [userId1]: 0, [userId2]: 0 },
    });

    return newConv.id;
  },

  // Envoyer un message
  async sendMessage(
    conversationId: string,
    senderId: string,
    receiverId: string,
    content: string,
    fileUrl?: string,
    fileType?: string,
    fileName?: string
  ): Promise<void> {
    const messagesRef = collection(db, MESSAGES_COLLECTION);
    
    await addDoc(messagesRef, {
      conversationId,
      senderId,
      receiverId,
      content,
      fileUrl: fileUrl || null,
      fileType: fileType || null,
      fileName: fileName || null,
      createdAt: serverTimestamp(),
      read: false,
    });

    // Mettre à jour la conversation
    const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
    await updateDoc(convRef, {
      lastMessage: fileUrl ? `📎 ${fileName || 'Fichier'}` : content,
      lastMessageAt: serverTimestamp(),
      [`unreadCount.${receiverId}`]: (await getDocs(query(
        collection(db, MESSAGES_COLLECTION),
        where('conversationId', '==', conversationId),
        where('receiverId', '==', receiverId),
        where('read', '==', false)
      ))).size + 1,
    });
  },

  // Écouter les messages d'une conversation en temps réel
  subscribeToMessages(
    conversationId: string,
    callback: (messages: Message[]) => void
  ): () => void {
    const messagesRef = collection(db, MESSAGES_COLLECTION);
    const q = query(
      messagesRef,
      where('conversationId', '==', conversationId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messages: Message[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          conversationId: data.conversationId,
          senderId: data.senderId,
          receiverId: data.receiverId,
          content: data.content,
          fileUrl: data.fileUrl,
          fileType: data.fileType,
          fileName: data.fileName,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          read: data.read,
        } as Message;
      });
      callback(messages);
    });

    return unsubscribe;
  },

  // Écouter les conversations d'un utilisateur
  subscribeToConversations(
    userId: string,
    callback: (conversations: Conversation[]) => void
  ): () => void {
    const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
    const q = query(
      conversationsRef,
      where('participants', 'array-contains', userId),
      orderBy('lastMessageAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const conversations: Conversation[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          participants: data.participants,
          lastMessage: data.lastMessage,
          lastMessageAt: data.lastMessageAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          unreadCount: data.unreadCount || {},
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        } as Conversation;
      });
      callback(conversations);
    });

    return unsubscribe;
  },

  // Marquer les messages comme lus
  async markMessagesAsRead(conversationId: string, userId: string): Promise<void> {
    const messagesRef = collection(db, MESSAGES_COLLECTION);
    const q = query(
      messagesRef,
      where('conversationId', '==', conversationId),
      where('receiverId', '==', userId),
      where('read', '==', false)
    );

    const snapshot = await getDocs(q);
    const updatePromises = snapshot.docs.map((document) =>
      updateDoc(doc(db, MESSAGES_COLLECTION, document.id), { read: true })
    );

    await Promise.all(updatePromises);

    // Réinitialiser le compteur non lu
    const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
    await updateDoc(convRef, {
      [`unreadCount.${userId}`]: 0,
    });
  },

  // Supprimer une conversation
  async deleteConversation(conversationId: string): Promise<void> {
    // Supprimer tous les messages
    const messagesRef = collection(db, MESSAGES_COLLECTION);
    const q = query(messagesRef, where('conversationId', '==', conversationId));
    const snapshot = await getDocs(q);
    
    const deletePromises = snapshot.docs.map((document) =>
      deleteDoc(doc(db, MESSAGES_COLLECTION, document.id))
    );
    await Promise.all(deletePromises);

    // Supprimer la conversation
    await deleteDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId));
  },
};
