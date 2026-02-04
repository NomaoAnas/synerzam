import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { messageService } from '@/services/messageService';
import { userService } from '@/services/userService';
import { presenceService } from '@/services/presenceService';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Conversation, Message, User } from '@/types';
import {
  Send,
  Paperclip,
  Search,
  MoreVertical,
  Check,
  CheckCheck,
  Loader2,
  X,
  Image as ImageIcon,
  FileText,
  Film,
  Music,
} from 'lucide-react';
import { toast } from 'sonner';
import { appwriteService } from '@/services/appwrite';

const Messages = () => {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [users, setUsers] = useState<Map<string, User>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle conversation selection from URL
  useEffect(() => {
    const conversationId = searchParams.get('conversation');
    if (conversationId && conversations.some(c => c.id === conversationId)) {
      setSelectedConversation(conversationId);
      // Remove the param from URL
      searchParams.delete('conversation');
      setSearchParams(searchParams);
    }
  }, [searchParams, conversations, setSearchParams]);

  // Charger les conversations
  useEffect(() => {
    if (!user?.id) return;

    const unsubscribe = messageService.subscribeToConversations(
      user.id,
      async (convs) => {
        setConversations(convs);
        
        // Fetch user data for all conversation participants
        const userIds = new Set<string>();
        convs.forEach(conv => {
          conv.participants.forEach(participantId => {
            if (participantId !== user.id) {
              userIds.add(participantId);
            }
          });
        });
        
        if (userIds.size > 0) {
          const fetchedUsers = await userService.getUsers(Array.from(userIds));
          setUsers(fetchedUsers);
        }
      }
    );

    return () => unsubscribe();
  }, [user?.id]);

  // Écouter les changements de statut en ligne des utilisateurs dans les conversations
  useEffect(() => {
    if (users.size === 0) return;

    const unsubscribes: (() => void)[] = [];

    users.forEach((userData, userId) => {
      const unsubscribe = presenceService.subscribeToUserPresence(
        userId,
        (isOnline, lastSeen) => {
          setUsers((prevUsers) => {
            const newUsers = new Map(prevUsers);
            const user = newUsers.get(userId);
            if (user) {
              newUsers.set(userId, { ...user, isOnline, lastSeen });
            }
            return newUsers;
          });
        }
      );
      unsubscribes.push(unsubscribe);
    });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [users.size]); // Only re-run when the number of users changes

  // Charger les messages de la conversation sélectionnée
  useEffect(() => {
    if (!selectedConversation) {
      setMessages([]);
      return;
    }

    const unsubscribe = messageService.subscribeToMessages(
      selectedConversation,
      (msgs) => {
        setMessages(msgs);
        scrollToBottom();
        
        // Marquer comme lu
        if (user?.id) {
          messageService.markMessagesAsRead(selectedConversation, user.id);
        }
      }
    );

    return () => unsubscribe();
  }, [selectedConversation, user?.id]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConversation || !user) return;

    const currentConv = conversations.find((c) => c.id === selectedConversation);
    if (!currentConv) return;

    const receiverId = currentConv.participants.find((p) => p !== user.id);
    if (!receiverId) return;

    try {
      await messageService.sendMessage(
        selectedConversation,
        user.id,
        receiverId,
        messageInput.trim()
      );
      setMessageInput('');
    } catch (error) {
      toast.error('Erreur lors de l\'envoi du message');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedConversation || !user) return;

    const currentConv = conversations.find((c) => c.id === selectedConversation);
    if (!currentConv) return;

    const receiverId = currentConv.participants.find((p) => p !== user.id);
    if (!receiverId) return;

    // Vérifier la taille (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Le fichier est trop volumineux (max 10MB)');
      return;
    }

    try {
      setUploading(true);
      
      // Upload file to Appwrite
      const result = await appwriteService.uploadFile(file, (progress) => {
        const percent = (progress.chunksUploaded / progress.chunksTotal) * 100;
        setUploadProgress(percent);
      });

      // Get file type from mime type
      const fileType = result.mimeType.split('/')[0]; // image, video, audio, application

      // Send message with file info
      await messageService.sendMessage(
        selectedConversation,
        user.id,
        receiverId,
        '',
        result.fileUrl,
        fileType,
        result.fileName
      );

      setUploading(false);
      setUploadProgress(0);
      toast.success('Fichier envoyé !');
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Erreur lors de l\'envoi du fichier');
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Hier';
    } else if (days < 7) {
      return date.toLocaleDateString('fr-FR', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }
  };

  const getFileIcon = (fileType?: string) => {
    if (!fileType) return <FileText className="h-5 w-5" />;
    if (fileType === 'image') return <ImageIcon className="h-5 w-5" />;
    if (fileType === 'video') return <Film className="h-5 w-5" />;
    if (fileType === 'audio') return <Music className="h-5 w-5" />;
    return <FileText className="h-5 w-5" />;
  };

  if (!user) {
    return (
      <PageWrapper>
        <div className="text-center py-20">
          <p>Vous devez être connecté pour accéder à la messagerie.</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="h-[calc(100vh-80px)] flex gap-4 mt-5">
        {/* Liste des conversations */}
        <Card className="w-96 flex-shrink-0 flex flex-col overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="text-xl font-bold mb-3">Messages</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher une conversation..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="text-center py-12 px-4 text-muted-foreground">
                <p>Aucune conversation</p>
              </div>
            ) : (
              conversations
                .filter((conv) =>
                  conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((conv) => {
                  const otherUserId = conv.participants.find((p) => p !== user.id);
                  const otherUser = otherUserId ? users.get(otherUserId) : null;
                  const unreadCount = conv.unreadCount[user.id] || 0;

                  return (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv.id)}
                      className={`w-full p-4 flex gap-3 hover:bg-muted/50 transition-colors border-b ${
                        selectedConversation === conv.id ? 'bg-muted' : ''
                      }`}
                    >
                      <Avatar className="h-12 w-12 relative">
                        <AvatarImage src={otherUser?.avatar} alt={otherUser?.firstName} />
                        <AvatarFallback className="bg-violet-100 text-violet-600">
                          {otherUser 
                            ? `${otherUser.firstName[0]}${otherUser.lastName[0]}`.toUpperCase()
                            : otherUserId?.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                        {/* Indicateur de statut en ligne */}
                        {otherUser?.isOnline && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white"></span>
                        )}
                      </Avatar>
                      <div className="flex-1 text-left overflow-hidden">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium truncate">
                            {otherUser 
                              ? `${otherUser.firstName} ${otherUser.lastName}`
                              : 'Utilisateur'}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {formatTime(conv.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-muted-foreground truncate flex-1">
                            {conv.lastMessage}
                          </p>
                          {unreadCount > 0 && (
                            <span className="ml-2 bg-violet-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                              {unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
            )}
          </div>
        </Card>

        {/* Zone de chat */}
        <Card className="flex-1 flex flex-col overflow-hidden">
          {selectedConversation ? (
            <>
              {/* En-tête du chat */}
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {(() => {
                    const currentConv = conversations.find((c) => c.id === selectedConversation);
                    const otherUserId = currentConv?.participants.find((p) => p !== user.id);
                    const otherUser = otherUserId ? users.get(otherUserId) : null;
                    
                    return (
                      <>
                        <Avatar className="relative">
                          <AvatarImage src={otherUser?.avatar} alt={otherUser?.firstName} />
                          <AvatarFallback className="bg-violet-100 text-violet-600">
                            {otherUser 
                              ? `${otherUser.firstName[0]}${otherUser.lastName[0]}`.toUpperCase()
                              : 'U'}
                          </AvatarFallback>
                          {/* Indicateur de statut en ligne */}
                          {otherUser?.isOnline && (
                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white"></span>
                          )}
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {otherUser 
                              ? `${otherUser.firstName} ${otherUser.lastName}`
                              : 'Utilisateur'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {otherUser?.isOnline ? (
                              <span className="flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                                En ligne
                              </span>
                            ) : (
                              otherUser?.lastSeen 
                                ? `Vu ${new Date(otherUser.lastSeen).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                                : 'Hors ligne'
                            )}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message) => {
                  const isOwn = message.senderId === user.id;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                          isOwn
                            ? 'bg-violet-600 text-white'
                            : 'bg-muted text-foreground'
                        }`}
                      >
                        {message.fileUrl ? (
                          <div className="space-y-2">
                            {message.fileType === 'image' ? (
                              <img
                                src={message.fileUrl}
                                alt={message.fileName}
                                className="rounded-lg max-w-full"
                              />
                            ) : (
                              <a
                                href={message.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 hover:underline"
                              >
                                {getFileIcon(message.fileType)}
                                <span className="text-sm">{message.fileName}</span>
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        )}
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <span className="text-xs opacity-70">
                            {formatTime(message.createdAt)}
                          </span>
                          {isOwn && (
                            message.read ? (
                              <CheckCheck className="h-3 w-3" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Indicateur d'upload */}
              {uploading && (
                <div className="px-4 py-2 border-t bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <div className="flex-1">
                      <div className="text-sm font-medium">Envoi en cours...</div>
                      <div className="h-1 bg-muted rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-violet-600 transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Input de message */}
              <div className="p-4 border-t">
                <div className="flex items-end gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleFileSelect}
                    disabled={uploading}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    <Paperclip className="h-5 w-5" />
                  </Button>
                  <Input
                    placeholder="Écrivez votre message..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                    className="flex-1"
                    disabled={uploading}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim() || uploading}
                    className="bg-violet-600 hover:bg-violet-700"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <Send className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p>Sélectionnez une conversation pour commencer</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </PageWrapper>
  );
};

export default Messages;
