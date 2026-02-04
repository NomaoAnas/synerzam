import { FileType } from '@/types';

export const getDefaultImage = (fileType: FileType): string => {
  const defaultImages: Record<FileType, string> = {
    pdf: '/defaults/pdf-default.svg',
    video: '/defaults/video-default.svg',
    audio: '/defaults/audio-default.svg',
    document: '/defaults/document-default.svg',
    image: '/defaults/document-default.svg',
    link: '/defaults/link-default.svg',
  };

  return defaultImages[fileType] || '/defaults/document-default.svg';
};

export const getCourseImage = (mainImageUrl?: string, fileType?: FileType): string => {
  if (mainImageUrl) return mainImageUrl;
  if (fileType) return getDefaultImage(fileType);
  return '/defaults/document-default.svg';
};
