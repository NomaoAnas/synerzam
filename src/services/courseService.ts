import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  increment,
  Timestamp,
  QueryConstraint
} from 'firebase/firestore';
import { db } from './firebase';
import { BookInfo, Course, ContentVisibility, Discipline, FileType, MediaItem } from '../types';
import { SHARED_VISIBILITIES } from '../lib/visibility';

const COURSES_COLLECTION = 'courses';

export interface CreateCourseData {
  title: string;
  description: string;
  visibility: ContentVisibility;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
  mainImageUrl?: string;
  invitationCode?: string;
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  /** Ouvrages : « book », avec leur fiche et la déclaration de droits. */
  docType?: 'course' | 'book';
  book?: BookInfo;
  rightsConfirmed?: boolean;
}

class CourseService {
  /**
   * Create a new course
   */
  async createCourse(
    courseData: CreateCourseData,
    teacherId: string,
    teacherName: string,
    teacherAvatar?: string
  ): Promise<string> {
    try {
      const courseRef = doc(collection(db, COURSES_COLLECTION));
      const now = Timestamp.now().toDate().toISOString();

      const course: Course = {
        id: courseRef.id,
        ...courseData,
        reportCount: 0,
        publishedAt: now,
        teacherId,
        teacherName,
        teacherAvatar,
        createdAt: now,
      };

      // Remove undefined fields to avoid Firestore errors
      const courseToSave = Object.fromEntries(
        Object.entries(course).filter(([_, v]) => v !== undefined)
      );

      await setDoc(courseRef, courseToSave);
      return courseRef.id;
    } catch (error) {
      console.error('Error creating course:', error);
      throw new Error('Failed to create course');
    }
  }

  /**
   * Get a course by ID
   */
  async getCourse(courseId: string): Promise<Course | null> {
    try {
      const courseRef = doc(db, COURSES_COLLECTION, courseId);
      const courseDoc = await getDoc(courseRef);

      if (!courseDoc.exists()) {
        return null;
      }

      return courseDoc.data() as Course;
    } catch (error) {
      console.error('Error getting course:', error);
      throw new Error('Failed to get course');
    }
  }

  /**
   * Get all courses (public and private)
   */
  async getAllCourses(
    disciplineFilter?: Discipline,
    limitCount: number = 50
  ): Promise<Course[]> {
    try {
      // Jamais les documents personnels : les règles refuseraient la requête.
      const constraints: QueryConstraint[] = [
        where('visibility', 'in', SHARED_VISIBILITIES),
        orderBy('publishedAt', 'desc'),
        limit(limitCount)
      ];

      if (disciplineFilter) {
        constraints.unshift(where('discipline', '==', disciplineFilter));
      }

      const q = query(collection(db, COURSES_COLLECTION), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => doc.data() as Course);
    } catch (error) {
      console.error('Error getting courses:', error);
      throw new Error('Failed to get courses');
    }
  }

  /**
   * Get courses by teacher ID
   */
  async getCoursesByTeacher(teacherId: string): Promise<Course[]> {
    try {
      const q = query(
        collection(db, COURSES_COLLECTION),
        where('teacherId', '==', teacherId)
      );
      
      const snapshot = await getDocs(q);
      const courses = snapshot.docs.map((doc) => {
        const data = doc.data() as Course;
        return data;
      });
      // Sort manually by createdAt
      courses.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
      return courses;
    } catch (error) {
      console.error('Error getting teacher courses:', error);
      throw new Error('Failed to get teacher courses');
    }
  }

  /**
   * Get private course by invitation code
   */
  async getCourseByInvitationCode(code: string): Promise<Course | null> {
    try {
      const q = query(
        collection(db, COURSES_COLLECTION),
        where('invitationCode', '==', code),
        where('visibility', '==', 'private'),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      return snapshot.docs[0].data() as Course;
    } catch (error) {
      console.error('Error getting course by invitation code:', error);
      throw new Error('Failed to get course by invitation code');
    }
  }

  /**
   * Increment view count
   */
  async incrementViewCount(courseId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const courseRef = doc(db, COURSES_COLLECTION, courseId);
      const updates: Record<string, ReturnType<typeof increment>> = {
        viewsCount: increment(1),
      };

      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }

      await updateDoc(courseRef, updates);
    } catch (error) {
      console.error('Error incrementing view count:', error);
      throw new Error('Failed to increment view count');
    }
  }

  /**
   * Increment download count
   */
  async incrementDownloadCount(courseId: string): Promise<void> {
    try {
      const courseRef = doc(db, COURSES_COLLECTION, courseId);
      await updateDoc(courseRef, {
        downloadCount: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing download count:', error);
      throw new Error('Failed to increment download count');
    }
  }

  /**
   * Increment report count
   */
  async incrementReportCount(courseId: string): Promise<void> {
    try {
      const courseRef = doc(db, COURSES_COLLECTION, courseId);
      await updateDoc(courseRef, {
        reportCount: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing report count:', error);
      throw new Error('Failed to increment report count');
    }
  }

  /**
   * Generate a unique invitation code
   */
  generateInvitationCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Toggle like on a course (like if not liked, unlike if already liked)
   */
  async toggleLike(courseId: string, userId: string): Promise<{ liked: boolean; likeCount: number }> {
    try {
      // Utiliser la collection de statistiques séparée
      const statsRef = doc(db, 'courseStatistics', courseId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        // Créer les statistiques si elles n'existent pas
        await setDoc(statsRef, {
          id: courseId,
          courseId: courseId,
          viewsCount: 0,
          uniqueViewsCount: 0,
          downloadCount: 0,
          likeCount: 1,
          likedBy: [userId],
          updatedAt: new Date().toISOString()
        });
        return { liked: true, likeCount: 1 };
      }

      const stats = statsDoc.data();
      const likedBy = stats.likedBy || [];
      const isLiked = likedBy.includes(userId);

      if (isLiked) {
        // Unlike
        await updateDoc(statsRef, {
          likeCount: increment(-1),
          likedBy: likedBy.filter((id: string) => id !== userId),
          updatedAt: new Date().toISOString()
        });
        return { liked: false, likeCount: Math.max(0, (stats.likeCount || 0) - 1) };
      } else {
        // Like
        await updateDoc(statsRef, {
          likeCount: increment(1),
          likedBy: [...likedBy, userId],
          updatedAt: new Date().toISOString()
        });
        return { liked: true, likeCount: (stats.likeCount || 0) + 1 };
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      throw new Error('Failed to toggle like');
    }
  }

  /**
   * Check if user has liked a course
   */
  async hasUserLiked(courseId: string, userId: string): Promise<boolean> {
    try {
      const statsRef = doc(db, 'courseStatistics', courseId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        return false;
      }

      const stats = statsDoc.data();
      return (stats.likedBy || []).includes(userId);
    } catch (error) {
      console.error('Error checking like status:', error);
      return false;
    }
  }

  /**
   * Delete a course
   */
  async deleteCourse(courseId: string, teacherId: string): Promise<void> {
    try {
      const courseRef = doc(db, COURSES_COLLECTION, courseId);
      const courseDoc = await getDoc(courseRef);
      
      if (!courseDoc.exists()) {
        throw new Error('Course not found');
      }

      const course = courseDoc.data() as Course;
      if (course.teacherId !== teacherId) {
        throw new Error('Unauthorized: You can only delete your own courses');
      }

      await deleteDoc(courseRef);
    } catch (error) {
      console.error('Error deleting course:', error);
      throw error;
    }
  }

  /**
   * Update a course
   */
  async updateCourse(
    courseId: string,
    teacherId: string,
    updates: Partial<CreateCourseData>
  ): Promise<void> {
    try {
      const courseRef = doc(db, COURSES_COLLECTION, courseId);
      const courseDoc = await getDoc(courseRef);
      
      if (!courseDoc.exists()) {
        throw new Error('Course not found');
      }

      const course = courseDoc.data() as Course;
      if (course.teacherId !== teacherId) {
        throw new Error('Unauthorized: You can only update your own courses');
      }

      // Filter out undefined values
      const filteredUpdates = Object.fromEntries(
        Object.entries({
          ...updates,
          updatedAt: new Date().toISOString(),
        }).filter(([_, value]) => value !== undefined)
      );

      await updateDoc(courseRef, filteredUpdates);
    } catch (error) {
      console.error('Error updating course:', error);
      throw error;
    }
  }
}

export const courseService = new CourseService();
