import { useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';
import { useWalletSummary, useStaffOrders, useEarningProjections } from '@/api/hooks';

export default function DashboardScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const { user } = useAuth();
  const isHotelAdmin = user?.userType === 'HOTEL_ADMIN';
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const cardColor = useThemeColor({}, 'card');
  const cardTextColor = useThemeColor({}, 'cardText');
  const mutedTextColor = useThemeColor({}, 'mutedText');
  const successColor = useThemeColor({}, 'success');

  const { data: walletData, isLoading: walletLoading, refetch: refetchWallet } = useWalletSummary();
  const { data: todayOrders, refetch: refetchToday } = useStaffOrders({ dateFilter: 'today', size: 100 });
  const { data: yesterdayOrders, refetch: refetchYesterday } = useStaffOrders({ dateFilter: 'yesterday', size: 100 });
  const { data: weekOrders, refetch: refetchWeek } = useStaffOrders({ dateFilter: 'last7days', size: 100 });
  const { data: monthOrders, refetch: refetchMonth } = useStaffOrders({ dateFilter: 'last30days', size: 100 });

  const todayCommission = (todayOrders?.content || []).reduce((sum, o) => sum + (o.commission || 0), 0);
  const todayOrderCount = todayOrders?.totalElements ?? 0;
  const weekCommission = (weekOrders?.content || []).reduce((sum, o) => sum + (o.commission || 0), 0);
  const weekOrderCount = weekOrders?.totalElements ?? 0;
  const monthCommission = (monthOrders?.content || []).reduce((sum, o) => sum + (o.commission || 0), 0);
  const monthOrderCount = monthOrders?.totalElements ?? 0;
  const balance = walletData?.balance ?? 0;

  const todayTotalAmount = useMemo(() => {
    return (todayOrders?.content || []).reduce((s, o) => s + (o.orderAmount ?? 0), 0);
  }, [todayOrders]);

  const { data: projectionsData, refetch: refetchProjections } = useEarningProjections(Math.round(todayTotalAmount));

  useFocusEffect(
    useCallback(() => {
      refetchWallet();
      refetchToday();
      refetchYesterday();
      refetchWeek();
      refetchMonth();
    }, [refetchWallet, refetchToday, refetchYesterday, refetchWeek, refetchMonth])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchWallet(), refetchToday(), refetchYesterday(), refetchWeek(), refetchMonth()]);
    setRefreshing(false);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <View style={[styles.avatar, { backgroundColor: primaryColor }]}>
              <ThemedText style={styles.avatarText}>
                {user?.name?.charAt(0) || 'S'}
              </ThemedText>
            </View>
            <View style={styles.userDetails}>
              <ThemedText type="subtitle">{user?.name?.split(' ')[0] || t('dashboard.staff')}</ThemedText>
              <ThemedText style={styles.hotelName}>{user?.hotelName || ''}</ThemedText>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.walletChip, { borderColor }]}
            onPress={() => router.push('/(tabs)/wallet')}
            activeOpacity={0.7}>
            <IconSymbol name="wallet" size={16} color={primaryColor} />
            <ThemedText style={[styles.walletChipText, { color: primaryColor }]}>
              {walletLoading ? '...' : `₹${balance.toLocaleString('en-IN')}`}
            </ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.incentiveTitle}>{t(isHotelAdmin ? 'dashboard.commissionEarnings' : 'dashboard.incentiveEarnings')}</ThemedText>

          <View style={styles.earningsGrid}>
            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: '#43A04720' }]}>
                <IconSymbol name="arrow.up.circle" size={22} color="#43A047" />
              </View>
              <ThemedText style={styles.earningLabel}>{t('dashboard.today')}</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: '#43A047' }]}>₹{todayCommission.toLocaleString('en-IN')}</ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>{t('dashboard.orderCount', { count: todayOrderCount })}</ThemedText>
            </View>

            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: '#1E88E515' }]}>
                <IconSymbol name="calendar" size={22} color="#1E88E5" />
              </View>
              <ThemedText style={styles.earningLabel}>{t('dashboard.yesterday')}</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: '#1E88E5' }]}>
                ₹{(yesterdayOrders?.content || []).reduce((s, o) => s + (o.commission || 0), 0).toLocaleString('en-IN')}
              </ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>
                {t('dashboard.orderCount', { count: yesterdayOrders?.totalElements ?? 0 })}
              </ThemedText>
            </View>

            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: primaryColor + '20' }]}>
                <IconSymbol name="calendar" size={22} color={primaryColor} />
              </View>
              <ThemedText style={styles.earningLabel}>{t('dashboard.thisWeek')}</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: primaryColor }]}>
                ₹{weekCommission.toLocaleString('en-IN')}
              </ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>
                {t('dashboard.orderCount', { count: weekOrderCount })}
              </ThemedText>
            </View>

            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: '#7E57C220' }]}>
                <IconSymbol name="wallet" size={22} color="#7E57C2" />
              </View>
              <ThemedText style={styles.earningLabel}>{t('dashboard.thisMonth')}</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: '#7E57C2' }]}>
                ₹{monthCommission.toLocaleString('en-IN')}
              </ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>
                {t('dashboard.orderCount', { count: monthOrderCount })}
              </ThemedText>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.viewAllBtn, { borderColor }]}
            onPress={() => router.push('/(tabs)/orders')}
            activeOpacity={0.7}
          >
            <ThemedText style={[styles.viewAllText, { color: primaryColor }]}>{t('dashboard.viewTransactions')}</ThemedText>
            <IconSymbol name="chevron.right" size={16} color={primaryColor} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderText}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>{t('dashboard.earningsProjection')}</ThemedText>
              <ThemedText style={[styles.sectionSub, { color: mutedTextColor }]}>
                {t('dashboard.avgOrderIncentive', { amount: todayTotalAmount.toLocaleString('en-IN') })}
              </ThemedText>
            </View>
            <View style={[styles.pillBadge, { backgroundColor: primaryColor + '20' }]}>
              <ThemedText style={[styles.pillBadgeText, { color: primaryColor }]}>{t('dashboard.todayPill')}</ThemedText>
            </View>
          </View>

          <View style={styles.projectionList}>
            {projectionsData?.projections && projectionsData.projections.length > 0 ? projectionsData.projections.map((proj, index) => (
              <View
                key={proj.ordersCount + '-' + index}
                style={[
                  styles.projectionCard,
                  { backgroundColor: cardColor, borderColor },
                  index === projectionsData.projections.length - 1 && [styles.projectionCardFeatured, { borderColor: primaryColor, borderWidth: 1.5 }],
                ]}
              >
                <View style={styles.projectionMain}>
                  <ThemedText style={[styles.projectionNum, { color: cardTextColor }]}>
                    +{proj.ordersCount} {proj.ordersCount === 1 ? 'order' : 'orders'}
                  </ThemedText>
                  <ThemedText style={[styles.projectionLabel, { color: mutedTextColor }]}>
                    ~₹{proj.orderAmount.toLocaleString('en-IN')} sales
                  </ThemedText>
                </View>
                <View style={styles.projectionEarnBlock}>
                  {index === projectionsData.projections.length - 1 && (
                    <View style={[styles.projectionHotTag, { backgroundColor: '#FF6B35' }]}>
                      <ThemedText style={styles.projectionHotTagText}>{t('dashboard.bestValue')}</ThemedText>
                    </View>
                  )}
                  <ThemedText style={[styles.projectionEarnLabel, { color: mutedTextColor }]}>{t('dashboard.youEarn')}</ThemedText>
                  <ThemedText style={[styles.projectionEarnAmount, { color: successColor }]}>
                    ₹{proj.potentialEarning.toLocaleString('en-IN')}
                  </ThemedText>
                </View>
              </View>
            )) : (
              <View style={[styles.projectionCard, { backgroundColor: cardColor, borderColor }]}>
                <ThemedText style={[styles.projectionLabel, { color: mutedTextColor }]}>
                  {todayOrderCount > 0 ? 'Loading projections...' : 'Place orders to see projections'}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  userDetails: {
    marginLeft: 10,
    flex: 1,
  },
  hotelName: {
    fontSize: 12,
    opacity: 0.7,
  },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  walletChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    marginBottom: 28,
  },
  incentiveTitle: {
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    marginBottom: 0,
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  pillBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    flexShrink: 0,
  },
  pillBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  earningsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  earningCard: {
    width: '48%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    paddingBottom: 14,
    minHeight: 138,
  },
  earningIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  earningLabel: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    opacity: 0.6,
    marginBottom: 4,
  },
  earningAmount: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
  },
  earningSub: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '700',
  },
  projectionList: {
    gap: 10,
  },
  projectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    minHeight: 82,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  projectionCardFeatured: {
    minHeight: 92,
  },
  projectionMain: {
    flex: 1,
    minWidth: 0,
  },
  projectionNum: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '900',
  },
  projectionLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    marginTop: 2,
  },
  projectionEarnBlock: {
    alignItems: 'flex-end',
    minWidth: 84,
  },
  projectionHotTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 4,
    alignSelf: 'flex-end',
  },
  projectionHotTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  projectionEarnLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  projectionEarnAmount: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '900',
  },
});