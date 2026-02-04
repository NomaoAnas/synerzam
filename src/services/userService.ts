import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { User } from '@/types';

const USERS_COLLECTION = 'users';

// Cache to avoid multiple fetches of the same user
const userCache = new Map<string, User>();

export const userService = {
  /**
   * Get user by ID
   */
  async getUser(userId: string): Promise<User | null> {
    try {
      // Check cache first
      if (userCache.has(userId)) {
        return userCache.get(userId)!;
      }

      const userDoc = await getDoc(doc(db, USERS_COLLECTION, userId));
      
      if (!userDoc.exists()) {
        return null;
      }

      const userData = userDoc.data() as User;
      // Store in cache
      userCache.set(userId, userData);
      
      return userData;
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  },

  /**
   * Get multiple users by IDs
   */
  async getUsers(userIds: string[]): Promise<Map<string, User>> {
    const users = new Map<string, User>();
    
    await Promise.all(
      userIds.map(async (id) => {
        const user = await this.getUser(id);
        if (user) {
          users.set(id, user);
        }
      })
    );

    return users;
  },

  /**
   * Clear user cache
   */
  clearCache() {
    userCache.clear();
  },
};
