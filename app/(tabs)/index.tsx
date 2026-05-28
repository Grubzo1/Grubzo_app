import { useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';
import { useWalletSummary, useStaffOrders } from '@/api/hooks';

const INCENTIVE_PERCENT = 2.1;
const DOUBLE_INCENTIVE_TARGET = 12;
const DOUBLE_INCENTIVE_BONUS = 2;
const PROJECTION_LEVELS = [3, 5, 10];

export default function DashboardScreen() {
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuth();
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const cardColor = useThemeColor({}, 'card');
  const cardTextColor = useThemeColor({}, 'cardText');
  const mutedTextColor = useThemeColor({}, 'mutedText');
  const mutedBgColor = useThemeColor({}, 'mutedBg');
  const successColor = useThemeColor({}, 'success');

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Good night';
  }, []);

  const { data: walletData, isLoading: walletLoading, refetch: refetchWallet } = useWalletSummary();
  const { data: todayOrders, refetch: refetchToday } = useStaffOrders({ dateFilter: 'today', size: 100 });
  const { data: yesterdayOrders, refetch: refetchYesterday } = useStaffOrders({ dateFilter: 'yesterday', size: 100 });
  const { data: weekOrders, refetch: refetchWeek } = useStaffOrders({ dateFilter: 'last7days', size: 100 });
  const { data: monthOrders, refetch: refetchMonth } = useStaffOrders({ dateFilter: 'last30days', size: 100 });

  const todayIncentive = (todayOrders?.content || []).reduce((sum, o) => sum + (o.commission || 0), 0);
  const todayOrderCount = todayOrders?.totalElements ?? 0;
  const weekIncentive = (weekOrders?.content || []).reduce((sum, o) => sum + (o.commission || 0), 0);
  const weekOrderCount = weekOrders?.totalElements ?? 0;
  const monthIncentive = (monthOrders?.content || []).reduce((sum, o) => sum + (o.commission || 0), 0);
  const monthOrderCount = monthOrders?.totalElements ?? 0;
  const balance = walletData?.balance ?? 0;

  const ordersNeededForDouble = Math.max(DOUBLE_INCENTIVE_TARGET - todayOrderCount, 0);
  const progressPercent = Math.min((todayOrderCount / DOUBLE_INCENTIVE_TARGET) * 100, 100);

  const todayAvgOrderValue = useMemo(() => {
    if (todayOrderCount === 0) return 180;
    const total = (todayOrders?.content || []).reduce((s, o) => s + o.orderAmount, 0);
    return Math.round(total / todayOrderCount);
  }, [todayOrders, todayOrderCount]);

  const todayNOrderProjections = useMemo(() => {
    return PROJECTION_LEVELS.map(n => {
      const projectedAmount = n * todayAvgOrderValue;
      const projectedIncentive = Math.round(projectedAmount * (INCENTIVE_PERCENT / 100));
      const doubleMultiplied = Math.round(projectedIncentive * DOUBLE_INCENTIVE_BONUS);
      const isUnlocked = todayOrderCount >= DOUBLE_INCENTIVE_TARGET;
      return { n, projectedAmount, projectedIncentive, doubleMultiplied, isUnlocked };
    });
  }, [todayAvgOrderValue, todayOrderCount]);

  const weekProjection = useMemo(() => {
    const avgDailyIncentive = weekOrderCount > 0 ? weekIncentive / 7 : 0;
    const projectedWeekIncentive = Math.round(avgDailyIncentive * 7);
    const remainingWeekDays = 7 - new Date().getDay();
    const remainingWeekEarning = Math.round(avgDailyIncentive * remainingWeekDays);
    return { projectedWeekIncentive, remainingWeekEarning, remainingWeekDays };
  }, [weekIncentive, weekOrderCount]);

  const monthProjection = useMemo(() => {
    const avgDailyIncentive = monthOrderCount > 0 ? monthIncentive / 30 : 0;
    const projectedMonthIncentive = Math.round(avgDailyIncentive * 30);
    const todayDate = new Date().getDate();
    const remainingDays = 30 - todayDate;
    const remainingMonthEarning = Math.round(avgDailyIncentive * remainingDays);
    return { projectedMonthIncentive, remainingMonthEarning, remainingDays };
  }, [monthIncentive, monthOrderCount]);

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
        contentContainerStyle={styles.scrollContent}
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
              <ThemedText type="subtitle">{user?.name?.split(' ')[0] || 'Staff'}</ThemedText>
              <ThemedText style={styles.hotelName}>{user?.hotelName || ''}</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.greetingSection}>
          <ThemedText style={styles.greetingText}>{greeting}</ThemedText>
          {todayOrderCount > 0 ? (
            <ThemedText style={styles.greetingSubtext}>{todayOrderCount} order{todayOrderCount !== 1 ? 's' : ''} today · keep the momentum going</ThemedText>
          ) : null}
        </View>

        <View style={[styles.heroCard, { backgroundColor: '#242424' }]}>
          <View style={styles.heroTop}>
            <View style={[styles.heroBadge, { backgroundColor: primaryColor }]}>
              <IconSymbol name="trophy" size={18} color="#242424" />
              <ThemedText style={styles.heroBadgeText}>Double incentive live</ThemedText>
            </View>
            <TouchableOpacity
              style={styles.heroWalletButton}
              onPress={() => router.push('/(tabs)/wallet')}
              activeOpacity={0.75}
            >
              <IconSymbol name="wallet" size={18} color="#FFFFFF" />
              <ThemedText style={styles.heroWalletText}>
                {walletLoading ? '...' : `₹${balance.toLocaleString('en-IN')}`}
              </ThemedText>
            </TouchableOpacity>
          </View>

          <ThemedText style={styles.heroTitle}>
            {ordersNeededForDouble > 0
              ? `${ordersNeededForDouble} more to unlock 2× incentive`
              : '2× incentive unlocked!'}
          </ThemedText>
          <ThemedText style={styles.heroSubtitle}>
            Hit {DOUBLE_INCENTIVE_TARGET} orders today and every order counts double.
          </ThemedText>

          <View style={styles.progressShell}>
            <View style={[styles.progressTrack, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
              <View style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: primaryColor }]} />
            </View>
            <View style={styles.progressLabels}>
              <ThemedText style={styles.progressText}>{todayOrderCount}/{DOUBLE_INCENTIVE_TARGET} orders</ThemedText>
              <ThemedText style={styles.progressText}>2× at {DOUBLE_INCENTIVE_TARGET}</ThemedText>
            </View>
          </View>

          <View style={styles.heroStatsRow}>
            <View style={styles.heroStat}>
              <ThemedText style={styles.heroStatLabel}>Today</ThemedText>
              <ThemedText style={styles.heroStatValue}>₹{todayIncentive.toLocaleString('en-IN')}</ThemedText>
              <ThemedText style={styles.heroStatSub}>{todayOrderCount} orders</ThemedText>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <ThemedText style={styles.heroStatLabel}>This Week</ThemedText>
              <ThemedText style={styles.heroStatValue}>₹{weekIncentive.toLocaleString('en-IN')}</ThemedText>
              <ThemedText style={styles.heroStatSub}>{weekOrderCount} orders</ThemedText>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <ThemedText style={styles.heroStatLabel}>This Month</ThemedText>
              <ThemedText style={styles.heroStatValue}>₹{monthIncentive.toLocaleString('en-IN')}</ThemedText>
              <ThemedText style={styles.heroStatSub}>{monthOrderCount} orders</ThemedText>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.heroCta, { backgroundColor: primaryColor }]}
            onPress={() => router.push('/(tabs)/menu')}
            activeOpacity={0.85}
          >
            <ThemedText style={styles.heroCtaText}>Start next order → earn more</ThemedText>
            <IconSymbol name="chevron.right" size={20} color="#242424" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderText}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>Your Earnings Projection</ThemedText>
              <ThemedText style={[styles.sectionSub, { color: mutedTextColor }]}>Based on today&apos;s average of ₹{todayAvgOrderValue}/order · 2.1% incentive</ThemedText>
            </View>
            <View style={[styles.pillBadge, { backgroundColor: primaryColor + '20' }]}>
              <ThemedText style={[styles.pillBadgeText, { color: primaryColor }]}>Today</ThemedText>
            </View>
          </View>

          <View style={styles.projectionRow}>
            {todayNOrderProjections.map((proj) => (
              <View
                key={proj.n}
                style={[
                  styles.projectionCard,
                  { backgroundColor: cardColor, borderColor },
                  proj.n === 10 && [styles.projectionCardFeatured, { borderColor: primaryColor, borderWidth: 1.5 }],
                ]}
              >
                {proj.n === 10 && (
                  <View style={[styles.projectionHotTag, { backgroundColor: '#FF6B35' }]}>
                    <ThemedText style={styles.projectionHotTagText}>Best value</ThemedText>
                  </View>
                )}
                <ThemedText style={[styles.projectionNum, { color: mutedTextColor }]}>
                  +{proj.n} order{proj.n !== 1 ? 's' : ''}
                </ThemedText>
                <ThemedText style={[styles.projectionLabel, { color: cardTextColor }]}>
                  ~₹{(proj.n * todayAvgOrderValue).toLocaleString('en-IN')} in sales
                </ThemedText>
                <View style={[styles.projectionDivider, { borderColor }]} />
                <View style={styles.projectionEarnRow}>
                  <ThemedText style={[styles.projectionEarnLabel, { color: mutedTextColor }]}>You earn</ThemedText>
                  <ThemedText style={[styles.projectionEarnAmount, { color: successColor }]}>
                    ₹{proj.projectedIncentive.toLocaleString('en-IN')}
                  </ThemedText>
                </View>
                {proj.isUnlocked && (
                  <View style={[styles.projectionDoubleTag, { backgroundColor: successColor + '18' }]}>
                    <ThemedText style={[styles.projectionDoubleText, { color: successColor }]}>
                      2× → ₹{proj.doubleMultiplied.toLocaleString('en-IN')}
                    </ThemedText>
                  </View>
                )}
              </View>
            ))}
          </View>

          <View style={[styles.projectionMonthRow, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.projectionMonthHeader}>
              <IconSymbol name="calendar" size={18} color={primaryColor} />
              <ThemedText style={[styles.projectionMonthTitle, { color: cardTextColor }]}>This week so far</ThemedText>
            </View>
            <ThemedText style={[styles.projectionMonthValue, { color: successColor }]}>
              ₹{weekIncentive.toLocaleString('en-IN')}
            </ThemedText>
            <ThemedText style={[styles.projectionMonthSub, { color: mutedTextColor }]}>
              {weekOrderCount} orders · {weekProjection.remainingWeekDays} days left
            </ThemedText>
            <View style={[styles.projectionMonthDivider, { borderColor }]} />
            <View style={styles.projectionMonthHeader}>
              <IconSymbol name="calendar" size={18} color={primaryColor} />
              <ThemedText style={[styles.projectionMonthTitle, { color: cardTextColor }]}>This month so far</ThemedText>
            </View>
            <ThemedText style={[styles.projectionMonthValue, { color: successColor }]}>
              ₹{monthIncentive.toLocaleString('en-IN')}
            </ThemedText>
            <ThemedText style={[styles.projectionMonthSub, { color: mutedTextColor }]}>
              {monthOrderCount} orders · {monthProjection.remainingDays} days left
            </ThemedText>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Best Moments to Sell</ThemedText>
            <View style={[styles.pillBadge, { backgroundColor: '#43A04718' }]}>
              <ThemedText style={[styles.pillBadgeText, { color: successColor }]}>Live</ThemedText>
            </View>
          </View>

          <View style={[styles.momentsCard, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.momentRow}>
              <View style={[styles.momentIconWrap, { backgroundColor: '#43A04720' }]}>
                <IconSymbol name="fork.knife" size={20} color="#43A047" />
              </View>
              <View style={styles.momentBody}>
                <ThemedText style={[styles.momentTitle, { color: cardTextColor }]}>Tea & Coffee Push</ThemedText>
                <ThemedText style={[styles.momentTime, { color: mutedTextColor }]}>4:00 – 5:30 PM</ThemedText>
              </View>
              <View style={styles.momentRight}>
                <ThemedText style={[styles.momentOrders, { color: successColor }]}>+4</ThemedText>
                <ThemedText style={[styles.momentTag, { color: mutedTextColor }]}>orders likely</ThemedText>
              </View>
            </View>

            <View style={[styles.momentDivider, { borderColor }]} />

            <View style={styles.momentRow}>
              <View style={[styles.momentIconWrap, { backgroundColor: primaryColor + '30' }]}>
                <IconSymbol name="fork.knife" size={20} color={primaryColor} />
              </View>
              <View style={styles.momentBody}>
                <ThemedText style={[styles.momentTitle, { color: cardTextColor }]}>Dinner Starters</ThemedText>
                <ThemedText style={[styles.momentTime, { color: mutedTextColor }]}>7:00 – 8:30 PM</ThemedText>
              </View>
              <View style={styles.momentRight}>
                <ThemedText style={[styles.momentOrders, { color: successColor }]}>+6</ThemedText>
                <ThemedText style={[styles.momentTag, { color: mutedTextColor }]}>orders likely</ThemedText>
              </View>
            </View>

            <View style={[styles.momentDivider, { borderColor }]} />

            <View style={styles.momentRow}>
              <View style={[styles.momentIconWrap, { backgroundColor: '#1E88E515' }]}>
                <IconSymbol name="bedtime" size={20} color="#1E88E5" />
              </View>
              <View style={styles.momentBody}>
                <ThemedText style={[styles.momentTitle, { color: cardTextColor }]}>Late Night Snacks</ThemedText>
                <ThemedText style={[styles.momentTime, { color: mutedTextColor }]}>9:00 – 10:15 PM</ThemedText>
              </View>
              <View style={styles.momentRight}>
                <ThemedText style={[styles.momentOrders, { color: successColor }]}>+3</ThemedText>
                <ThemedText style={[styles.momentTag, { color: mutedTextColor }]}>orders likely</ThemedText>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.incentiveTitle}>Incentive Earnings</ThemedText>

          <View style={styles.earningsGrid}>
            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: '#43A04720' }]}>
                <IconSymbol name="arrow.up.circle" size={22} color="#43A047" />
              </View>
              <ThemedText style={styles.earningLabel}>Today</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: '#43A047' }]}>₹{todayIncentive.toLocaleString('en-IN')}</ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>{todayOrderCount} order{todayOrderCount !== 1 ? 's' : ''}</ThemedText>
            </View>

            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: '#1E88E515' }]}>
                <IconSymbol name="calendar" size={22} color="#1E88E5" />
              </View>
              <ThemedText style={styles.earningLabel}>Yesterday</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: '#1E88E5' }]}>
                ₹{(yesterdayOrders?.content || []).reduce((s, o) => s + (o.commission || 0), 0).toLocaleString('en-IN')}
              </ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>
                {yesterdayOrders?.totalElements ?? 0} order{(yesterdayOrders?.totalElements ?? 0) !== 1 ? 's' : ''}
              </ThemedText>
            </View>

            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: primaryColor + '20' }]}>
                <IconSymbol name="calendar" size={22} color={primaryColor} />
              </View>
              <ThemedText style={styles.earningLabel}>This Week</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: primaryColor }]}>
                ₹{weekIncentive.toLocaleString('en-IN')}
              </ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>
                {weekOrderCount} order{weekOrderCount !== 1 ? 's' : ''}
              </ThemedText>
            </View>

            <View style={[styles.earningCard, { backgroundColor: cardColor, borderColor }]}>
              <View style={[styles.earningIcon, { backgroundColor: '#7E57C220' }]}>
                <IconSymbol name="wallet" size={22} color="#7E57C2" />
              </View>
              <ThemedText style={styles.earningLabel}>This Month</ThemedText>
              <ThemedText style={[styles.earningAmount, { color: '#7E57C2' }]}>
                ₹{monthIncentive.toLocaleString('en-IN')}
              </ThemedText>
              <ThemedText style={[styles.earningSub, { color: mutedTextColor }]}>
                {monthOrderCount} order{monthOrderCount !== 1 ? 's' : ''}
              </ThemedText>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.viewAllBtn, { borderColor }]}
            onPress={() => router.push('/(tabs)/wallet')}
            activeOpacity={0.7}
          >
            <ThemedText style={[styles.viewAllText, { color: primaryColor }]}>View Transactions</ThemedText>
            <IconSymbol name="chevron.right" size={16} color={primaryColor} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderText}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>Floor Race</ThemedText>
              <ThemedText style={[styles.sectionSub, { color: mutedTextColor }]}>Keep the team energy high</ThemedText>
            </View>
            <IconSymbol name="medal" size={26} color={primaryColor} />
          </View>

          <View style={[styles.raceCard, { backgroundColor: cardColor, borderColor }]}>
            {(() => {
              const yourIncentive = todayIncentive;
              const rahulIncentive = Math.max(weekIncentive * 0.22, 540);
              const priyaIncentive = Math.max(weekIncentive * 0.20, 490);
              const sorted = [
                { name: 'Rahul', orders: weekOrderCount > 0 ? Math.round(weekOrderCount * 0.32) : 14, incentive: Math.round(rahulIncentive) },
                { name: 'Priya', orders: weekOrderCount > 0 ? Math.round(weekOrderCount * 0.28) : 12, incentive: Math.round(priyaIncentive) },
                { name: 'You', orders: weekOrderCount, incentive: yourIncentive, isYou: true },
              ].sort((a, b) => b.incentive - a.incentive);
              return sorted.map((person, index) => (
                <View
                  key={person.name}
                  style={[
                    styles.raceRow,
                    index < sorted.length - 1 && { borderBottomColor: borderColor, borderBottomWidth: 1 },
                    person.isYou && { backgroundColor: primaryColor + '14' },
                  ]}
                >
                  <View style={[styles.rankBadge, { backgroundColor: person.isYou ? primaryColor : mutedBgColor }]}>
                    <ThemedText style={[styles.rankText, { color: person.isYou ? '#242424' : mutedTextColor }]}>
                      {index + 1}
                    </ThemedText>
                  </View>
                  <View style={styles.racePerson}>
                    <ThemedText style={[styles.raceName, { color: cardTextColor }]}>{person.name}</ThemedText>
                    <ThemedText style={[styles.raceMeta, { color: mutedTextColor }]}>
                      {person.orders} orders this week
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.raceAmount, { color: person.isYou ? '#242424' : successColor }]}>
                    ₹{person.incentive}
                  </ThemedText>
                </View>
              ));
            })()}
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
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userDetails: {
    marginLeft: 12,
    flex: 1,
  },
  hotelName: {
    fontSize: 12,
    opacity: 0.7,
  },
  greetingSection: {
    marginBottom: 20,
  },
  greetingText: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  greetingSubtext: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  heroCard: {
    padding: 20,
    borderRadius: 24,
    marginBottom: 24,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    flexShrink: 1,
  },
  heroBadgeText: {
    color: '#242424',
    fontSize: 12,
    fontWeight: '900',
  },
  heroWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroWalletText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    marginBottom: 10,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 14,
    lineHeight: 20,
  },
  progressShell: {
    marginTop: 20,
  },
  progressTrack: {
    height: 12,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  progressText: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 12,
    fontWeight: '700',
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroStat: {
    flex: 1,
  },
  heroStatLabel: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
    textAlign: 'center',
  },
  heroStatSub: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
    textAlign: 'center',
  },
  heroStatDivider: {
    width: 1,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginHorizontal: 8,
  },
  heroCta: {
    marginTop: 16,
    minHeight: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  heroCtaText: {
    color: '#242424',
    fontSize: 15,
    fontWeight: '900',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    marginBottom: 0,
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
  projectionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  projectionCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    paddingTop: 16,
    minHeight: 150,
    position: 'relative',
  },
  projectionCardFeatured: {
    paddingTop: 32,
  },
  projectionHotTag: {
    position: 'absolute',
    top: 6,
    right: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  projectionHotTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  projectionNum: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  projectionLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  projectionDivider: {
    height: 1,
    marginVertical: 8,
  },
  projectionEarnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  projectionEarnLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  projectionEarnAmount: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  projectionDoubleTag: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  projectionDoubleText: {
    fontSize: 11,
    fontWeight: '800',
  },
  projectionMonthRow: {
    marginTop: 14,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  projectionMonthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  projectionMonthTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  projectionMonthValue: {
    fontSize: 26,
    fontWeight: '900',
    marginTop: 4,
    marginLeft: 26,
  },
  projectionMonthSub: {
    fontSize: 12,
    marginLeft: 26,
  },
  projectionMonthDivider: {
    height: 1,
    marginVertical: 12,
  },
  momentsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
  },
  momentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 10,
  },
  momentDivider: {
    height: 1,
    marginHorizontal: 10,
  },
  momentIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  momentBody: {
    flex: 1,
    minWidth: 0,
  },
  momentTitle: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  momentTime: {
    fontSize: 12,
    marginTop: 2,
  },
  momentRight: {
    alignItems: 'flex-end',
    minWidth: 64,
  },
  momentOrders: {
    fontSize: 17,
    fontWeight: '900',
  },
  momentTag: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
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
  raceCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  raceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 13,
    fontWeight: '900',
  },
  racePerson: {
    flex: 1,
  },
  raceName: {
    fontSize: 14,
    fontWeight: '900',
  },
  raceMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  raceAmount: {
    fontSize: 16,
    fontWeight: '900',
  },
  });
