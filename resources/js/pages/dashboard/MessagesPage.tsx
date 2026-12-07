import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications, DealershipNotification } from '../../context/NotificationContext';
import { Button } from '../../components/ui/button';
import { MessageFilterBar } from '../../components/messages/MessageFilterBar';
import { MessageList } from '../../components/messages/MessageList';
import { CheckCheck } from 'lucide-react';

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const isCustomer = user?.role === 'CUSTOMER';
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return notifications.filter((item) => {
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.sourceModule.toLowerCase().includes(q) ||
        item.sender.accountName.toLowerCase().includes(q) ||
        (item.metadata?.customerName && item.metadata.customerName.toLowerCase().includes(q)) ||
        (item.metadata?.referenceNo && item.metadata.referenceNo.toLowerCase().includes(q)) ||
        (item.metadata?.vehicleName && item.metadata.vehicleName.toLowerCase().includes(q));

      if (selectedCategory === 'ALL') return matchesSearch;
      if (selectedCategory === 'UNREAD') return matchesSearch && !item.read;
      return matchesSearch && item.category === selectedCategory;
    });
  }, [notifications, searchQuery, selectedCategory]);

  const handleOpenMessage = (item: DealershipNotification) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    if (isCustomer && item.actionUrl) {
      navigate(item.actionUrl);
      return;
    }
    navigate(`/dashboard/messages/${item.id}`);
  };

  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Pesan</h1>
          <p className="text-sm text-muted-foreground">
            Pusat pesan masuk, notifikasi operasional, dan pembaruan status transaksi.
          </p>
        </div>
        <Button type="button" variant="outline" disabled={unreadCount === 0} onClick={markAllAsRead}>
          <CheckCheck className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Tandai Semua Dibaca
        </Button>
      </div>

      <MessageFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        unreadCount={unreadCount}
        onReset={handleReset}
      />

      <MessageList
        items={filteredNotifications}
        hasActiveFilter={searchQuery.trim().length > 0 || selectedCategory !== 'ALL'}
        onOpenMessage={handleOpenMessage}
        onResetFilter={handleReset}
      />
    </div>
  );
};

export default MessagesPage;
