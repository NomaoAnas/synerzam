import { ExternalLink, Youtube, Download, FileText, Video, Link as LinkIcon, File } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MediaItem } from '@/types';
import { VideoPlayer } from './VideoPlayer';
import { FileViewerModal } from './FileViewerModal';
import { useState } from 'react';

interface MediaDisplayProps {
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  mediaUrls?: string[];
  isDownloadable?: boolean;
  canAccess: boolean;
  onDownload?: (url: string, name: string) => void;
}

const getMediaIcon = (type: string) => {
  const icons: Record<string, any> = {
    pdf: FileText,
    document: File,
    video: Video,
    link: LinkIcon,
    image: File,
    audio: File,
  };
  return icons[type] || File;
};

const convertToEmbedUrl = (url: string): string => {
  // Extraire l'ID de la vidéo YouTube
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/,
    /youtube\.com\/embed\/([^&\s]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      const videoId = match[1];
      return `https://www.youtube.com/embed/${videoId}`;
    }
  }
  
  // Si déjà une URL embed ou format inconnu, retourner tel quel
  return url;
};

export function MediaDisplay({ 
  mediaItems, 
  externalLinks, 
  youtubeLinks, 
  mediaUrls,
  isDownloadable,
  canAccess,
  onDownload 
}: MediaDisplayProps) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [currentFile, setCurrentFile] = useState<{ url: string; name: string; type: string } | null>(null);
  
  const allMediaItems: MediaItem[] = [];

  // Ajouter les mediaItems si disponibles
  if (mediaItems && mediaItems.length > 0) {
    allMediaItems.push(...mediaItems);
  }
  // Sinon, convertir les anciennes mediaUrls en mediaItems
  else if (mediaUrls && mediaUrls.length > 0) {
    mediaUrls.forEach((url, index) => {
      allMediaItems.push({
        id: `legacy_${index}`,
        sourceType: 'upload',
        url,
        name: `Fichier ${index + 1}`,
        type: 'document',
      });
    });
  }

  // Ajouter les liens externes legacy
  if (externalLinks && externalLinks.length > 0) {
    externalLinks.forEach((link, index) => {
      // Vérifier si ce lien n'est pas déjà dans mediaItems
      const exists = allMediaItems.some(item => item.url === link);
      if (!exists) {
        allMediaItems.push({
          id: `external_legacy_${index}`,
          sourceType: 'external_link',
          url: link,
          name: `Lien externe ${index + 1}`,
          type: 'link',
        });
      }
    });
  }

  // Ajouter les liens YouTube legacy
  if (youtubeLinks && youtubeLinks.length > 0) {
    youtubeLinks.forEach((link, index) => {
      // Vérifier si ce lien n'est pas déjà dans mediaItems
      const exists = allMediaItems.some(item => item.url === link);
      if (!exists) {
        allMediaItems.push({
          id: `youtube_legacy_${index}`,
          sourceType: 'youtube',
          url: link,
          name: `Vidéo YouTube ${index + 1}`,
          type: 'video',
        });
      }
    });
  }

  if (allMediaItems.length === 0) {
    return null;
  }

  const handleMediaClick = (item: MediaItem) => {
    if (!canAccess) return;
    
    // Pour les PDF et documents, ouvrir le viewer modal
    if (item.type === 'pdf' || item.type === 'document') {
      setCurrentFile({ url: item.url, name: item.name, type: item.type });
      setViewerOpen(true);
    } else if (item.sourceType === 'external_link') {
      // Liens externes s'ouvrent dans un nouvel onglet
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
    // Les vidéos et YouTube sont affichés directement, pas besoin de click handler
  };

  const handleDownloadClick = (item: MediaItem) => {
    if (!canAccess || !isDownloadable) return;
    if (onDownload) {
      onDownload(item.url, item.name);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Fichiers et médias</h3>
      
      <div className="grid gap-3">
        {allMediaItems.map((item) => {
          const Icon = getMediaIcon(item.type);
          
          // Affichage spécial pour YouTube
          if (item.sourceType === 'youtube') {
            return (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-100 dark:bg-red-950/30 rounded-lg">
                        <Youtube className="h-5 w-5 text-red-600" />
                      </div>
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <Badge variant="secondary" className="mt-1">Vidéo YouTube</Badge>
                      </div>
                    </div>
                  </div>
                  
                  {canAccess && (
                    <div className="aspect-video rounded-lg overflow-hidden border">
                      <iframe
                        src={convertToEmbedUrl(item.url)}
                        className="w-full h-full"
                        allowFullScreen
                        title={item.name}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          }

          // Affichage spécial pour les vidéos uploadées
          if (item.type === 'video' && item.sourceType === 'upload') {
            return (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 dark:bg-purple-950/30 rounded-lg">
                        <Video className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <Badge variant="secondary" className="mt-1">Vidéo</Badge>
                      </div>
                    </div>
                    {isDownloadable && canAccess && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownloadClick(item)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Télécharger
                      </Button>
                    )}
                  </div>
                  
                  {canAccess && (
                    <VideoPlayer
                      src={item.url}
                      title={item.name}
                      className="aspect-video"
                    />
                  )}
                </CardContent>
              </Card>
            );
          }

          // Affichage normal pour les autres types
          return (
            <Card key={item.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`p-2 rounded-lg ${
                      item.sourceType === 'external_link' 
                        ? 'bg-blue-100 dark:bg-blue-950/30' 
                        : 'bg-primary/10'
                    }`}>
                      <Icon className={`h-5 w-5 ${
                        item.sourceType === 'external_link' 
                          ? 'text-blue-600' 
                          : 'text-primary'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {item.sourceType === 'external_link' ? 'Lien externe' : 
                           item.sourceType === 'upload' ? 'Fichier' : 'Média'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {canAccess && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleMediaClick(item)}
                          className="shrink-0"
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Ouvrir
                        </Button>
                        {isDownloadable && item.sourceType === 'upload' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadClick(item)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* File Viewer Modal */}
      {currentFile && (
        <FileViewerModal
          open={viewerOpen}
          onOpenChange={setViewerOpen}
          fileUrl={currentFile.url}
          fileName={currentFile.name}
          fileType={currentFile.type}
          isDownloadable={isDownloadable && canAccess}
          onDownload={() => {
            if (onDownload) {
              onDownload(currentFile.url, currentFile.name);
            }
          }}
        />
      )}
    </div>
  );
}
