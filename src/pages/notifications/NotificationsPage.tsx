import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/services/api';
import { notificationService } from '@/services/endpoints';
import { AppNotification } from '@/types';
import { formatDate } from '@/utils/dates';

export function NotificationsPage() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationService.list(false);
      setItems(res.items);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationService.markRead(id);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      toast.success('All notifications marked as read');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationService.remove(id);
      toast.success('Notification deleted');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={`Budget threshold alerts (75%, 90%, 100%), recurring reminders, and savings milestones. (${unreadCount} unread)`}
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </Button>
          ) : null
        }
      />

      {loading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Budget alerts, upcoming recurring bill reminders, and goal completions will appear here."
        />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y">
            {items.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 p-4 transition-colors ${
                  n.isRead ? 'opacity-75' : 'bg-primary/[0.03]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{n.title}</p>
                    {!n.isRead ? <Badge>Unread</Badge> : null}
                  </div>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(n.createdAt)}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleMarkRead(n.id)}
                      title="Mark as read"
                    >
                      <Check className="h-4 w-4 text-primary" />
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => void handleDelete(n.id)}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
