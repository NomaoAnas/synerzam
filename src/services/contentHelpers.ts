import { doc, getDoc, updateDoc, increment, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Generic like/unlike toggle for any content type
 */
export async function toggleLike<T extends { likedBy?: string[]; likeCount?: number }>(
  collectionName: string,
  contentId: string,
  userId: string
): Promise<{ liked: boolean; likeCount: number }> {
  try {
    const contentRef = doc(db, collectionName, contentId);
    const contentDoc = await getDoc(contentRef);
    
    if (!contentDoc.exists()) {
      throw new Error('Content not found');
    }

    const content = contentDoc.data() as T;
    const likedBy = content.likedBy || [];
    const isLiked = likedBy.includes(userId);

    if (isLiked) {
      // Unlike
      await updateDoc(contentRef, {
        likeCount: increment(-1),
        likedBy: likedBy.filter(id => id !== userId),
      });
      return { liked: false, likeCount: (content.likeCount || 0) - 1 };
    } else {
      // Like
      await updateDoc(contentRef, {
        likeCount: increment(1),
        likedBy: [...likedBy, userId],
      });
      return { liked: true, likeCount: (content.likeCount || 0) + 1 };
    }
  } catch (error) {
    console.error('Error toggling like:', error);
    throw new Error('Failed to toggle like');
  }
}

/**
 * Check if user has liked content
 */
export async function hasUserLiked<T extends { likedBy?: string[] }>(
  collectionName: string,
  contentId: string,
  userId: string
): Promise<boolean> {
  try {
    const contentRef = doc(db, collectionName, contentId);
    const contentDoc = await getDoc(contentRef);
    
    if (!contentDoc.exists()) {
      return false;
    }

    const content = contentDoc.data() as T;
    return (content.likedBy || []).includes(userId);
  } catch (error) {
    console.error('Error checking like status:', error);
    return false;
  }
}

/**
 * Generic delete with teacher verification
 */
export async function deleteContent<T extends { teacherId: string }>(
  collectionName: string,
  contentId: string,
  teacherId: string
): Promise<void> {
  try {
    const contentRef = doc(db, collectionName, contentId);
    const contentDoc = await getDoc(contentRef);
    
    if (!contentDoc.exists()) {
      throw new Error('Content not found');
    }

    const content = contentDoc.data() as T;
    if (content.teacherId !== teacherId) {
      throw new Error('Unauthorized: You can only delete your own content');
    }

    await deleteDoc(contentRef);
  } catch (error) {
    console.error('Error deleting content:', error);
    throw error;
  }
}
