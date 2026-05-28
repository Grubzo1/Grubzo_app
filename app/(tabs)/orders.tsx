import { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useStaffOrders } from '@/api/hooks';
import type { DateFilter, Order } from '@/api/orders';

const DATE_FILTERS: { key: DateFilter; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7days', label: 'Last 7 Days' },
  { key: 'last15days', label: 'Last 15 Days' },
  { key: 'last30days', label: 'Last 30 Days' },
];

export default function OrdersScreen() {
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const [activeFilter, setActiveFilter] = useState<DateFilter>('today');
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [accumulatedOrders, setAccumulatedOrders] = useState<Order[]>([]);

  const { data: ordersData, isLoading, isFetching, refetch } = useStaffOrders({
    page,
    size: 10,
    dateFilter: activeFilter,
  });

  const currentOrders = ordersData?.content || [];
  const totalPages = ordersData?.totalPages ?? 1;
  const hasNextPage = page < totalPages - 1;
  const totalElements = ordersData?.totalElements ?? 0;

  useEffect(() => {
    if (currentOrders.length === 0 && !isLoading) return;
    if (page === 0) {
      setAccumulatedOrders(currentOrders);
    } else {
      setAccumulatedOrders(prev => {
        const existingIds = new Set(prev.map(o => o.orderId));
        const newOrders = currentOrders.filter(o => !existingIds.has(o.orderId));
        if (newOrders.length === 0) return prev;
        return [...prev, ...newOrders];
      });
    }
  }, [ordersData, page, isLoading]);

  useEffect(() => {
    setPage(0);
    setExpandedOrder(null);
  }, [activeFilter]);

  const handleFilterChange = useCallback((filter: DateFilter) => {
    setActiveFilter(filter);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage) {
      setPage(prev => prev + 1);
    }
  }, [hasNextPage]);

  const handleRefresh = useCallback(async () => {
    setPage(0);
    setAccumulatedOrders([]);
    await refetch();
  }, [refetch]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatCurrency = (amount: number) => {
    return '₹' + amount.toLocaleString('en-IN');
  };

  const showLoading = isLoading && accumulatedOrders.length === 0;

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.headerTitle}>My Orders</ThemedText>
        <ThemedText style={styles.orderCount}>
          {totalElements} order{totalElements !== 1 ? 's' : ''}
        </ThemedText>
      </View>

      <View style={styles.filterWrap}>
        {DATE_FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[
              styles.filterPill,
              activeFilter === f.key && { backgroundColor: primaryColor },
            ]}
            onPress={() => handleFilterChange(f.key)}
          >
            <ThemedText
              style={[
                styles.filterPillText,
                activeFilter === f.key && styles.filterPillTextActive,
              ]}
            >
              {f.label}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={handleRefresh} />}
      >
        {showLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={primaryColor} />
            <ThemedText style={styles.loadingText}>Loading orders...</ThemedText>
          </View>
        ) : accumulatedOrders.length > 0 ? accumulatedOrders.map((order, index) => {
          const isExpanded = expandedOrder === index;
          return (
            <TouchableOpacity
              key={`${order.orderId}-${index}`}
              style={[styles.orderCard, { borderColor }]}
              onPress={() => setExpandedOrder(isExpanded ? null : index)}
              activeOpacity={0.7}
            >
              <View style={styles.orderHeader}>
                <View style={styles.orderHeaderLeft}>
                  <View style={[styles.orderIcon, { backgroundColor: primaryColor + '20' }]}>
                    <IconSymbol name="receipt" size={20} color={primaryColor} />
                  </View>
                  <View style={styles.orderInfo}>
                    <ThemedText style={styles.orderId}>#{order.orderId.slice(-6)}</ThemedText>
                    <ThemedText style={styles.orderDate}>
                      {formatDate(order.orderItems[0]?.createdDate || '')}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.orderHeaderRight}>
                  <ThemedText style={styles.orderAmount}>{formatCurrency(order.orderAmount)}</ThemedText>
                  <View style={[styles.commissionBadge, { backgroundColor: '#43A04720' }]}>
                    <ThemedText style={styles.commissionText}>+{formatCurrency(order.commission)}</ThemedText>
                  </View>
                </View>
              </View>

              {isExpanded && (
                <View style={[styles.orderItems, { borderTopColor: borderColor }]}>
                  <ThemedText style={styles.itemsTitle}>Items</ThemedText>
                  {order.orderItems.map((item) => (
                    <View key={item.foItemId} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <ThemedText style={styles.itemName}>{item.itemName}</ThemedText>
                        <ThemedText style={styles.itemQty}>x{item.itemQty}</ThemedText>
                      </View>
                      <ThemedText style={styles.itemAmount}>{formatCurrency(Number(item.itemNetAmount))}</ThemedText>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        }) : (
          <View style={styles.emptyState}>
            <IconSymbol name="receipt" size={48} color={placeholderColor} />
            <ThemedText style={styles.emptyTitle}>No Orders</ThemedText>
            <ThemedText style={styles.emptySubtitle}>No orders found for this period</ThemedText>
          </View>
        )}

        {hasNextPage && accumulatedOrders.length > 0 && (
          <TouchableOpacity
            style={[styles.loadMoreButton, { borderColor: primaryColor }]}
            onPress={handleLoadMore}
            disabled={isLoading}
          >
            {isLoading && page > 0 ? (
              <ActivityIndicator size="small" color={primaryColor} />
            ) : (
              <ThemedText style={[styles.loadMoreText, { color: primaryColor }]}>
                Load More Orders
              </ThemedText>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  orderCount: {
    fontSize: 14,
    opacity: 0.6,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterPillText: {
    fontSize: 13,
  },
  filterPillTextActive: {
    color: '#333333',
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  orderCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderInfo: {
    marginLeft: 12,
    flex: 1,
  },
  orderId: {
    fontWeight: '600',
    fontSize: 15,
  },
  orderDate: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  orderHeaderRight: {
    alignItems: 'flex-end',
  },
  orderAmount: {
    fontWeight: '700',
    fontSize: 18,
  },
  commissionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  commissionText: {
    color: '#43A047',
    fontWeight: '600',
    fontSize: 12,
  },
  orderItems: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  itemsTitle: {
    fontWeight: '600',
    fontSize: 13,
    opacity: 0.6,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemName: {
    fontWeight: '500',
    flex: 1,
  },
  itemQty: {
    fontSize: 13,
    opacity: 0.6,
    marginLeft: 8,
  },
  itemAmount: {
    fontWeight: '600',
    marginLeft: 12,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    opacity: 0.6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    opacity: 0.6,
    marginTop: 4,
  },
  loadMoreButton: {
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  loadMoreText: {
    fontWeight: '600',
    fontSize: 14,
  },
});