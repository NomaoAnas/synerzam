import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useSubscriptionStore } from '@/store/subscriptionStore';
import { useAuthStore } from '@/store/authStore';
import { UserPlus, UserMinus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface SubscribeButtonProps {
  targetUserId: string;
  targetUserName: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  showCount?: boolean;
}

export function SubscribeButton({
  targetUserId,
  targetUserName,
  variant = 'default',
  size = 'default',
  showCount = false,
}: SubscribeButtonProps) {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const {
    subscribedTo,
    subscribe,
    unsubscribeFrom,
    getSubscribersCount,
    subscribeToUserSubscriptions,
  } = useSubscriptionStore();
  
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingCount, setLoadingCount] = useState(true);

  const isSubscribed = user ? subscribedTo.includes(targetUserId) : false;

  useEffect(() => {
    if (user) {
      subscribeToUserSubscriptions(user.id);
    }
  }, [user]);

  useEffect(() => {
    const fetchCount = async () => {
      setLoadingCount(true);
      const count = await getSubscribersCount(targetUserId);
      setSubscribersCount(count);
      setLoadingCount(false);
    };
    fetchCount();
  }, [targetUserId, getSubscribersCount]);

  const handleClick = async () => {
    if (!user) {
      toast.error('Vous devez être connecté pour vous abonner');
      navigate('/login');
      return;
    }

    if (user.id === targetUserId) {
      toast.error('Vous ne pouvez pas vous abonner à vous-même');
      return;
    }

    setLoading(true);
    try {
      if (isSubscribed) {
        await unsubscribeFrom(user.id, targetUserId);
        toast.success(`Vous ne suivez plus ${targetUserName}`);
        setSubscribersCount((prev) => Math.max(0, prev - 1));
      } else {
        await subscribe(user.id, targetUserId);
        toast.success(`Vous suivez maintenant ${targetUserName}`);
        setSubscribersCount((prev) => prev + 1);
      }
    } catch (error) {
      toast.error('Une erreur est survenue');
      console.error('Subscription error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Don't show button if it's the current user's profile
  if (user && user.id === targetUserId) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={isSubscribed ? 'outline' : variant}
        size={size}
        onClick={handleClick}
        disabled={loading}
        className={isSubscribed ? '' : 'gradient-primary'}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : isSubscribed ? (
          <UserMinus className="h-4 w-4 mr-2" />
        ) : (
          <UserPlus className="h-4 w-4 mr-2" />
        )}
        {isSubscribed ? 'Se désabonner' : 'S\'abonner'}
      </Button>
      
      {showCount && (
        <span className="text-sm text-muted-foreground">
          {loadingCount ? '...' : `${subscribersCount} abonné${subscribersCount > 1 ? 's' : ''}`}
        </span>
      )}
    </div>
  );
}
