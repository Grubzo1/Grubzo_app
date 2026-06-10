import { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useStaffOrders, useAllStaffOrders } from '@/api/hooks';
import type { DateFilter, Order, OrderItem } from '@/api/orders';

const ORANGE = '#FF6B35';

const DATE_FILTERS: { key: DateFilter; labelKey: string }[] = [
  { key: 'today', labelKey: 'orders.today' },
  { key: 'yesterday', labelKey: 'orders.yesterday' },
  { key: 'last7days', labelKey: 'orders.last7Days' },
  { key: 'last15days', labelKey: 'orders.last15Days' },
  { key: 'last30days', labelKey: 'orders.last30Days' },
];

const STATUS_COLORS: Record<string, string> = {
  OPEN: '#2196F3',
  ACCEPT: '#4CAF50',
  'READY FOR DELIVERY': '#FF9800',
  DELIVERED: '#4CAF50',
  CANCELLED: '#F44336',
  REJECTED: '#F44336',
  COMPLETED: '#4CAF50',
};

function getOrderItems(order: Order): OrderItem[] {
  return order.items || order.orderItems || [];
}

function getOrderAmount(order: Order): number {
  if (order.orderAmount !== undefined && order.orderAmount !== null) return order.orderAmount;
  const totalStr = order.totalAmount;
  if (typeof totalStr === 'string') return parseFloat(totalStr) || 0;
  if (typeof totalStr === 'number') return totalStr;
  return 0;
}

function getCommission(order: Order): number {
  if (order.commission !== undefined && order.commission !== null) return order.commission;
  const incentive = order.hotelIncentiveCredit;
  if (incentive && incentive !== 'null') return parseFloat(incentive) || 0;
  return 0;
}

function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getOrderStatus(order: Order): string {
  return order.orderStatus || order.kitchenAssignmentStatus || '';
}

const PAYMENT_MODE_COLORS: Record<string, string> = {
  ONLINE: '#4CAF50',
  COD: '#FF9800',
  UPI: '#4CAF50',
  CARD: '#2196F3',
  CASH: '#FF9800',
};

function getPaymentModeLabel(mode: string | null | undefined, orderType: string | null | undefined): string {
  const m = (mode || orderType || 'COD').toUpperCase();
  switch (m) {
    case 'ONLINE': return 'Online';
    case 'UPI': return 'UPI';
    case 'CARD': return 'Card';
    case 'CASH': return 'Cash';
    case 'COD': return 'COD';
    default: return mode || orderType || 'COD';
  }
}

function getPaymentStatusColor(status: string): string {
  const s = status.toUpperCase();
  if (s === 'PAID' || s === 'ACCEPT' || s === 'DELIVERED' || s === 'COMPLETED') return '#4CAF50';
  if (s === 'PENDING' || s === 'OPEN' || s === 'READY FOR DELIVERY') return '#FF9800';
  if (s === 'CANCELLED' || s === 'REJECTED' || s === 'UNPAID') return '#F44336';
  return '#757575';
}

export default function OrdersScreen() {
  const { t } = useTranslation();
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const cardColor = useThemeColor({}, 'card');
  const mutedTextColor = useThemeColor({}, 'mutedText');

  const [activeTab, setActiveTab] = useState<'my' | 'all'>('all');
  const [activeFilter, setActiveFilter] = useState<DateFilter>('today');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const { data: ordersData, isLoading: myLoading, isFetching: myFetching, refetch: refetchMy } = useStaffOrders({
    page: 0,
    size: 100,
    dateFilter: activeFilter,
  });

  const { data: allOrdersData, isLoading: allLoading, isFetching: allFetching, refetch: refetchAll } = useAllStaffOrders();

  const myOrders: Order[] = ordersData?.content || [];
  const allOrders: Order[] = allOrdersData?.content || [];
  const totalElements = ordersData?.totalElements ?? 0;

  const handleFilterChange = useCallback((filter: DateFilter) => {
    setActiveFilter(filter);
  }, []);

const handleRefresh = useCallback(async () => {
    if (activeTab === 'my') {
      await refetchMy();
    } else {
      await refetchAll();
    }
  }, [activeTab, refetchMy, refetchAll]);

  const isLoading = activeTab === 'my' ? myLoading : allLoading;
  const isFetching = activeTab === 'my' ? myFetching : allFetching;
  const displayOrders = activeTab === 'my' ? myOrders : allOrders;
  const showLoading = isLoading && displayOrders.length === 0;

  const handleTrackOrder = (url: string) => {
    if (url) {
      router.push({ pathname: '/track-order', params: { url: encodeURIComponent(url) } });
    }
  };

  const renderMyOrderCard = (order: Order) => {
    const isExpanded = expandedOrder === order.orderId;
    const items = getOrderItems(order);
    const amount = getOrderAmount(order);
    const commission = getCommission(order);

    return (
      <TouchableOpacity
        key={order.orderId}
        style={[styles.orderCard, { borderColor }]}
        onPress={() => setExpandedOrder(isExpanded ? null : order.orderId)}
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
                {formatDate(items[0]?.createdDate || order.createdDate || '')}
              </ThemedText>
            </View>
          </View>
          <View style={styles.orderHeaderRight}>
            <ThemedText style={styles.orderAmount}>{formatCurrency(amount)}</ThemedText>
            {commission > 0 ? (
              <View style={[styles.commissionBadge, { backgroundColor: '#43A04720' }]}>
                <ThemedText style={styles.commissionText}>+{formatCurrency(commission)}</ThemedText>
              </View>
            ) : null}
          </View>
        </View>

        {isExpanded && items.length > 0 && (
          <View style={[styles.orderItems, { borderTopColor: borderColor }]}>
            <ThemedText style={styles.itemsTitle}>{t('orders.items')}</ThemedText>
            {items.map((item) => (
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
  };

  const renderAllOrderCard = (order: Order) => {
    const isExpanded = expandedOrder === order.orderId;
    const items = getOrderItems(order);
    const amount = getOrderAmount(order);
    const status = getOrderStatus(order);
    const statusColor = STATUS_COLORS[status] || '#757575';
    const trackingUrl = order.orderTrackingUrl;

    return (
      <TouchableOpacity
        key={order.orderId}
        style={[styles.orderCard, { borderColor }]}
        onPress={() => setExpandedOrder(isExpanded ? null : order.orderId)}
        activeOpacity={0.7}
      >
        <View style={styles.orderTopRow}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '18' }]}>
            <ThemedText style={[styles.statusText, { color: statusColor }]}>{status}</ThemedText>
          </View>
          <ThemedText style={styles.orderId}>#{order.orderId.slice(-6)}</ThemedText>
        </View>

        <View style={styles.orderMetaRow}>
          {order.roomNo ? (
            <View style={styles.metaItem}>
              <IconSymbol name="bed.double" size={14} color={mutedTextColor} />
              <ThemedText style={[styles.metaText, { color: mutedTextColor }]}>{t('orders.roomNo')}: {order.roomNo}</ThemedText>
            </View>
          ) : null}
        </View>

        <View style={styles.paymentRow}>
          <View style={[styles.paymentBadge, { backgroundColor: (PAYMENT_MODE_COLORS[getPaymentModeLabel(order.paymentMode, order.orderType).toUpperCase()] || '#757575') + '18' }]}>
            <ThemedText style={[styles.paymentBadgeText, { color: PAYMENT_MODE_COLORS[getPaymentModeLabel(order.paymentMode, order.orderType).toUpperCase()] || '#757575' }]}>
              {getPaymentModeLabel(order.paymentMode, order.orderType)}
            </ThemedText>
          </View>
          {order.paymentStatus && (
            <View style={[styles.paymentBadge, { backgroundColor: getPaymentStatusColor(order.paymentStatus) + '18' }]}>
              <ThemedText style={[styles.paymentBadgeText, { color: getPaymentStatusColor(order.paymentStatus) }]}>
                {order.paymentStatus}
              </ThemedText>
            </View>
          )}
        </View>

        <View style={styles.orderAmountRow}>
          <ThemedText style={styles.orderAmount}>{formatCurrency(amount)}</ThemedText>
          <ThemedText style={styles.orderSmallDate}>
            {formatDate(order.createdDate || items[0]?.createdDate || '')}
          </ThemedText>
        </View>

        {isExpanded && (
          <View style={[styles.expandedSection, { borderTopColor: borderColor }]}>
            {items.length > 0 && (
              <>
                <ThemedText style={styles.itemsTitle}>{t('orders.items')}</ThemedText>
                {items.map((item) => (
                  <View key={item.foItemId} style={styles.itemRow}>
                    <View style={styles.itemInfo}>
                      <ThemedText style={styles.itemName}>{item.itemName}</ThemedText>
                      <ThemedText style={styles.itemQty}>x{item.itemQty}</ThemedText>
                    </View>
                    <ThemedText style={styles.itemAmount}>
                      {formatCurrency(parseFloat(item.itemRate) * parseInt(item.itemQty || '1'))}
                    </ThemedText>
                  </View>
                ))}
              </>
            )}

            {(order.subAmount || order.orderTotalAmount) && (() => {
              const sub = order.subAmount && order.subAmount !== '0' && order.subAmount !== 'null'
                ? order.subAmount
                : order.orderTotalAmount != null ? String(order.orderTotalAmount) : null;
              return sub && (
                <View style={styles.billRow}>
                  <ThemedText style={[styles.billLabel, { color: mutedTextColor }]}>{t('orders.subTotal')}</ThemedText>
                  <ThemedText style={styles.billValue}>₹{sub}</ThemedText>
                </View>
              );
            })()}
            {order.gst && order.gst !== '0' && order.gst !== 'null' && (
              <View style={styles.billRow}>
                <ThemedText style={[styles.billLabel, { color: mutedTextColor }]}>{t('orders.gst')}</ThemedText>
                <ThemedText style={styles.billValue}>₹{order.gst}</ThemedText>
              </View>
            )}
            {order.handlingCharge && order.handlingCharge !== '0' && order.handlingCharge !== 'null' && (
              <View style={styles.billRow}>
                <ThemedText style={[styles.billLabel, { color: mutedTextColor }]}>{t('orders.handling')}</ThemedText>
                <ThemedText style={styles.billValue}>₹{order.handlingCharge}</ThemedText>
              </View>
            )}
            {order.totalAmount && (
              <View style={[styles.billRow, styles.billRowTotal]}>
                <ThemedText style={styles.billLabelTotal}>{t('orders.total')}</ThemedText>
                <ThemedText style={styles.billValueTotal}>{formatCurrency(getOrderAmount(order))}</ThemedText>
              </View>
            )}

            {trackingUrl && (
              <TouchableOpacity
                style={[styles.trackButton, { backgroundColor: primaryColor }]}
                onPress={() => handleTrackOrder(trackingUrl)}
                activeOpacity={0.8}
              >
                <IconSymbol name="location.fill" size={16} color="#FFFFFF" />
                <ThemedText style={styles.trackButtonText}>{t('orders.trackOrder')}</ThemedText>
              </TouchableOpacity>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.headerTitle}>{t('orders.title')}</ThemedText>
      </View>

      <View style={[styles.tabRow, { borderColor }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all' && { borderBottomColor: primaryColor }]}
          onPress={() => { setActiveTab('all'); setExpandedOrder(null); }}
          activeOpacity={0.7}
        >
          <ThemedText style={[styles.tabText, activeTab === 'all' && { color: primaryColor, fontWeight: '700' }]}>
            {t('orders.tabAllOrders')}
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my' && { borderBottomColor: primaryColor }]}
          onPress={() => { setActiveTab('my'); setExpandedOrder(null); }}
          activeOpacity={0.7}
        >
          <ThemedText style={[styles.tabText, activeTab === 'my' && { color: primaryColor, fontWeight: '700' }]}>
            {t('orders.tabMyOrders')}
          </ThemedText>
        </TouchableOpacity>
      </View>

      {activeTab === 'my' && (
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
                {t(f.labelKey)}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={handleRefresh} />}
      >
        {showLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={primaryColor} />
            <ThemedText style={styles.loadingText}>{t('orders.loading')}</ThemedText>
          </View>
        ) : displayOrders.length > 0 ? displayOrders.map((order) => (
          activeTab === 'my' ? renderMyOrderCard(order) : renderAllOrderCard(order)
        )) : (
          <View style={styles.emptyState}>
            <IconSymbol name="receipt" size={48} color={placeholderColor} />
            <ThemedText style={styles.emptyTitle}>{t('orders.noOrders')}</ThemedText>
            <ThemedText style={styles.emptySubtitle}>{t('orders.noOrdersMsg')}</ThemedText>
          </View>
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
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '500',
    opacity: 0.6,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  orderMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  orderAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
    marginTop: 4,
  },
  paymentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  orderSmallDate: {
    fontSize: 12,
    opacity: 0.6,
  },
  expandedSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  billLabel: {
    fontSize: 13,
  },
  billValue: {
    fontSize: 13,
    fontWeight: '500',
  },
  billRowTotal: {
    borderTopWidth: 1,
    marginTop: 4,
    paddingTop: 8,
  },
  billLabelTotal: {
    fontSize: 14,
    fontWeight: '700',
  },
  billValueTotal: {
    fontSize: 14,
    fontWeight: '800',
  },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 12,
  },
  trackButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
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