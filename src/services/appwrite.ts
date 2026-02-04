import { Client, Storage, ID } from 'appwrite';

// Appwrite configuration
const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '69825dcf000fd7634ef5';
const APPWRITE_BUCKET_ID = '69825ddc003ada7dad73';

// Initialize Appwrite Client
const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

// Initialize Storage
const storage = new Storage(client);

export interface UploadProgress {
  $id: string;
  progress: number;
  chunksTotal: number;
  chunksUploaded: number;
}

export interface FileUploadResult {
  fileId: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

class AppwriteService {
  /**
   * Upload a file to Appwrite Storage
   * @param file - The file to upload
   * @param onProgress - Optional callback for upload progress
   * @returns Promise with file details
   */
  async uploadFile(
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<FileUploadResult> {
    try {
      const fileId = ID.unique();
      
      const response = await storage.createFile(
        APPWRITE_BUCKET_ID,
        fileId,
        file,
        undefined,
        onProgress
      );

      const fileUrl = this.getFileUrl(response.$id);

      return {
        fileId: response.$id,
        fileUrl,
        fileName: response.name,
        fileSize: response.sizeOriginal,
        mimeType: response.mimeType,
      };
    } catch (error) {
      console.error('Error uploading file to Appwrite:', error);
      throw new Error('Failed to upload file');
    }
  }

  /**
   * Upload multiple files
   * @param files - Array of files to upload
   * @param onProgress - Optional callback for individual file progress
   * @returns Promise with array of file details
   */
  async uploadMultipleFiles(
    files: File[],
    onProgress?: (fileIndex: number, progress: UploadProgress) => void
  ): Promise<FileUploadResult[]> {
    const uploadPromises = files.map((file, index) =>
      this.uploadFile(file, (progress) => {
        if (onProgress) {
          onProgress(index, progress);
        }
      })
    );

    return Promise.all(uploadPromises);
  }

  /**
   * Get file URL for viewing/downloading
   * @param fileId - The ID of the file
   * @returns URL string
   */
  getFileUrl(fileId: string): string {
    return `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;
  }

  /**
   * Get file download URL
   * @param fileId - The ID of the file
   * @returns Download URL string
   */
  getFileDownloadUrl(fileId: string): string {
    return `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}/download?project=${APPWRITE_PROJECT_ID}`;
  }

  /**
   * Delete a file from storage
   * @param fileId - The ID of the file to delete
   */
  async deleteFile(fileId: string): Promise<void> {
    try {
      await storage.deleteFile(APPWRITE_BUCKET_ID, fileId);
    } catch (error) {
      console.error('Error deleting file from Appwrite:', error);
      throw new Error('Failed to delete file');
    }
  }

  /**
   * Delete multiple files
   * @param fileIds - Array of file IDs to delete
   */
  async deleteMultipleFiles(fileIds: string[]): Promise<void> {
    const deletePromises = fileIds.map((fileId) => this.deleteFile(fileId));
    await Promise.all(deletePromises);
  }

  /**
   * Get file preview URL (for images, videos, etc.)
   * @param fileId - The ID of the file
   * @param width - Optional width
   * @param height - Optional height
   * @returns Preview URL string
   */
  getFilePreviewUrl(fileId: string, width?: number, height?: number): string {
    let url = `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}/preview?project=${APPWRITE_PROJECT_ID}`;
    
    if (width) url += `&width=${width}`;
    if (height) url += `&height=${height}`;
    
    return url;
  }

  /**
   * Extract file ID from Appwrite URL
   * @param url - The Appwrite file URL
   * @returns File ID or null
   */
  extractFileIdFromUrl(url: string): string | null {
    const match = url.match(/files\/([^\/]+)\/(view|download|preview)/);
    return match ? match[1] : null;
  }
}

export const appwriteService = new AppwriteService();
export { client, storage };
