import { useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AlertModal } from '@/components/alert-modal';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';
import { useWalletSummary, useWalletTransactions } from '@/api/hooks';

export default function WalletScreen() {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'CREDIT' | 'DEBIT'>('all');
  const [alert, setAlert] = useState({ visible: false, type: "error" as "success" | "error" | "warning" | "info", title: "", message: "" });

  const { user } = useAuth();
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');

  const { data: walletData, isLoading: summaryLoading, refetch: refetchSummary } = useWalletSummary();
  const { data: txData, isLoading: txLoading, refetch: refetchTx } = useWalletTransactions(0, 20);

  const transactions = txData?.content || [];
  const balance = walletData?.balance ?? 0;
  const totalCredited = walletData?.totalCredited ?? 0;
  const totalDebited = walletData?.totalDebited ?? 0;

  const filteredTransactions = transactions.filter(tx => {
    if (selectedFilter === 'all') return true;
    return tx.type === selectedFilter;
  });

  const onRefresh = async () => {
    await Promise.all([refetchSummary(), refetchTx()]);
  };

  const getTransactionIcon = (type: string) => {
    return type === 'CREDIT' ? 'trending-up' : 'arrow-down';
  };

  const getTransactionColor = (type: string) => {
    return type === 'CREDIT' ? '#43A047' : '#E53935';
  };

  const formatSource = (source: string) => {
    return source.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.headerTitle}>Wallet</ThemedText>
        <TouchableOpacity onPress={onRefresh}>
          <IconSymbol name="history" size={24} color={primaryColor} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={summaryLoading || txLoading} onRefresh={onRefresh} />}
      >
        <View style={[styles.balanceCard, { backgroundColor: primaryColor }]}>
          <View style={styles.balanceTop}>
            <View>
              <ThemedText style={styles.balanceLabel}>Available Balance</ThemedText>
              <ThemedText style={styles.balanceAmount}>₹{balance.toLocaleString()}</ThemedText>
            </View>
            <IconSymbol name="wallet" size={48} color="#FFFFFF" />
          </View>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <ThemedText style={styles.statLabel}>Total Credited</ThemedText>
              <ThemedText style={styles.statValue}>₹{totalCredited.toLocaleString()}</ThemedText>
            </View>
            <View style={styles.stat}>
              <ThemedText style={styles.statLabel}>Total Debited</ThemedText>
              <ThemedText style={styles.statValue}>₹{totalDebited.toLocaleString()}</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.transactions}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">Transactions</ThemedText>
          </View>

          <View style={[styles.filterRow, { borderColor }]}>
            {(['all', 'CREDIT', 'DEBIT'] as const).map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  selectedFilter === filter && { backgroundColor: primaryColor },
                ]}
                onPress={() => setSelectedFilter(filter)}
              >
                <ThemedText
                  style={[
                    styles.filterText,
                    selectedFilter === filter && { color: '#FFFFFF', fontWeight: '600' },
                  ]}
                >
                  {filter === 'all' ? 'All' : filter === 'CREDIT' ? 'Credit' : 'Debit'}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          {filteredTransactions.length > 0 ? filteredTransactions.map((transaction) => (
            <View key={transaction.id} style={[styles.transactionCard, { borderColor }]}>
              <View style={[styles.transactionIcon, { backgroundColor: getTransactionColor(transaction.type) + '20' }]}>
                <IconSymbol
                  name={getTransactionIcon(transaction.type) as any}
                  size={20}
                  color={getTransactionColor(transaction.type)}
                />
              </View>
              <View style={styles.transactionInfo}>
                <ThemedText style={styles.transactionDesc}>{formatSource(transaction.source)}</ThemedText>
                <ThemedText style={styles.transactionDate}>{formatDate(transaction.createdDate)}</ThemedText>
              </View>
              <ThemedText
                style={[
                  styles.transactionAmount,
                  { color: transaction.type === 'CREDIT' ? '#43A047' : '#E53935' },
                ]}
              >
                {transaction.type === 'CREDIT' ? '+' : '-'}₹{transaction.amount.toLocaleString()}
              </ThemedText>
            </View>
          )) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No transactions found</ThemedText>
            </View>
          )}
        </View>
      </ScrollView>

      <AlertModal
        visible={alert.visible}
        type={alert.type}
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert((prev) => ({ ...prev, visible: false }))}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  balanceCard: {
    padding: 24,
    borderRadius: 24,
    marginBottom: 24,
    overflow: 'visible',
  },
  balanceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  balanceLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    opacity: 0.9,
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 8,
    lineHeight: 42,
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
  transactions: {
    marginBottom: 20,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
    borderBottomWidth: 1,
    paddingBottom: 12,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterText: {
    fontSize: 14,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  transactionDesc: {
    fontWeight: '500',
  },
  transactionDate: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  transactionAmount: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    opacity: 0.6,
  },
});