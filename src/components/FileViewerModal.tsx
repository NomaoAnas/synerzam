import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, ExternalLink, X } from 'lucide-react';

import { t } from '@/i18n';
interface FileViewerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileUrl: string;
  fileName: string;
  fileType: string;
  isDownloadable?: boolean;
  onDownload?: () => void;
}

export function FileViewerModal({
  open,
  onOpenChange,
  fileUrl,
  fileName,
  fileType,
  isDownloadable,
  onDownload,
}: FileViewerModalProps) {
  const isPDF = fileType === 'pdf' || fileUrl.toLowerCase().endsWith('.pdf');
  const isDocument = ['document', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(fileType) || 
                     /\.(doc|docx|ppt|pptx|xls|xlsx)$/i.test(fileUrl);
  
  // Pour les documents Office, on utilise Google Docs Viewer
  const viewerUrl = isDocument && !isPDF
    ? `https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`
    : fileUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold truncate pr-4">
              {fileName}
            </DialogTitle>
            <div className="flex items-center gap-2">
              {isDownloadable && onDownload && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onDownload}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {t('Télécharger')}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(fileUrl, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                {t('Ouvrir')}
              </Button>
            </div>
          </div>
        </DialogHeader>
        
        <div className="flex-1 overflow-hidden">
          {isPDF || isDocument ? (
            <iframe
              src={viewerUrl}
              className="w-full h-full border-0"
              title={fileName}
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-muted/20">
              <div className="text-center space-y-4">
                <p className="text-muted-foreground">
                  {t('Aperçu non disponible pour ce type de fichier')}
                </p>
                <Button onClick={() => window.open(fileUrl, '_blank', 'noopener,noreferrer')}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  {t('Ouvrir dans un nouvel onglet')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
