import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface WalletBalanceCardProps {
  balance: number;
  variant?: 'simple' | 'full';
  totalEarnings?: number;
  todayEarnings?: number;
}

export function WalletBalanceCard({
  balance,
  variant = 'simple',
  totalEarnings,
  todayEarnings,
}: WalletBalanceCardProps) {
  const primaryColor = useThemeColor({}, 'primary');

  return (
    <View style={[styles.card, { backgroundColor: primaryColor }]}>
      <View style={styles.topRow}>
        <View style={styles.balanceContainer}>
          <ThemedText style={styles.label}>Available Balance</ThemedText>
          <ThemedText style={styles.amount}>₹{balance.toLocaleString()}</ThemedText>
        </View>
        <IconSymbol name="wallet" size={48} color="#FFFFFF" />
      </View>

      {variant === 'full' && totalEarnings !== undefined && todayEarnings !== undefined && (
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <ThemedText style={styles.statLabel}>Total Earned</ThemedText>
            <ThemedText style={styles.statValue}>₹{totalEarnings.toLocaleString()}</ThemedText>
          </View>
          <View style={styles.stat}>
            <ThemedText style={styles.statLabel}>This Month</ThemedText>
            <ThemedText style={styles.statValue}>₹{todayEarnings.toLocaleString()}</ThemedText>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 24,
    borderRadius: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  balanceContainer: {
    flex: 1,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    opacity: 0.9,
  },
  amount: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 8,
    lineHeight: 44,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    gap: 16,
  },
  stat: {
    flex: 1,
  },
  statLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    opacity: 0.8,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
});