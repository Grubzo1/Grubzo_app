import { useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AlertModal } from '@/components/alert-modal';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const [logoutAlert, setLogoutAlert] = useState(false);
  const [infoAlert, setInfoAlert] = useState({ visible: false, title: '', message: '' });

  const confirmLogout = async () => {
    setLogoutAlert(false);
    await logout();
    router.replace('/login');
  };

  const showInfo = (title: string, message: string) => {
    setInfoAlert({ visible: true, title, message });
  };

  const menuItems = [
    {
      icon: 'wallet',
      title: 'Wallet',
      onPress: () => router.push('/(tabs)/wallet'),
    },
    {
      icon: 'receipt',
      title: 'My Orders',
      onPress: () => router.push('/(tabs)/orders'),
    },
  ];

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={[styles.avatar, { backgroundColor: primaryColor }]}>
            <ThemedText style={styles.avatarText}>
              {user?.name?.charAt(0) || 'S'}
            </ThemedText>
          </View>
          <ThemedText type="title" style={styles.userName}>{user?.name || 'Staff Member'}</ThemedText>
          <ThemedText style={styles.userMobile}>+91 {user?.mobile || ''}</ThemedText>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Information</ThemedText>
          <View style={[styles.infoCard, { borderColor }]}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Name</ThemedText>
              <ThemedText style={styles.infoValue}>{user?.name || '-'}</ThemedText>
            </View>
            <View style={[styles.infoDivider, { borderColor }]} />
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Mobile</ThemedText>
              <ThemedText style={styles.infoValue}>+91 {user?.mobile || '-'}</ThemedText>
            </View>
            {user?.hotelName ? (
              <>
                <View style={[styles.infoDivider, { borderColor }]} />
                <View style={styles.infoRow}>
                  <ThemedText style={styles.infoLabel}>Hotel</ThemedText>
                  <ThemedText style={styles.infoValue}>{user.hotelName}</ThemedText>
                </View>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Menu</ThemedText>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.menuItem, { borderColor }]}
              onPress={item.onPress}
            >
              <View style={[styles.menuIcon, { backgroundColor: primaryColor + '20' }]}>
                <IconSymbol name={item.icon as any} size={20} color={primaryColor} />
              </View>
              <ThemedText style={styles.menuTitle}>{item.title}</ThemedText>
              <IconSymbol name="chevron.right" size={20} color={placeholderColor} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.logoutButton, { borderColor: '#E53935' }]}
          onPress={() => setLogoutAlert(true)}
        >
          <IconSymbol name="logout" size={20} color="#E53935" />
          <ThemedText style={styles.logoutText}>Logout</ThemedText>
        </TouchableOpacity>

        <ThemedText style={styles.version}>Version 1.0.0</ThemedText>
      </ScrollView>

      <AlertModal
        visible={logoutAlert}
        type="warning"
        title="Logout"
        message="Are you sure you want to logout?"
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Logout', style: 'destructive', onPress: confirmLogout },
        ]}
        onClose={() => setLogoutAlert(false)}
      />

      <AlertModal
        visible={infoAlert.visible}
        type="info"
        title={infoAlert.title}
        message={infoAlert.message}
        onClose={() => setInfoAlert({ visible: false, title: '', message: '' })}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
  },
  userName: {
    marginBottom: 4,
  },
  userMobile: {
    fontSize: 14,
    opacity: 0.7,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  infoCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    opacity: 0.7,
  },
  infoValue: {
    fontWeight: '600',
  },
  infoDivider: {
    height: 1,
    marginVertical: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: {
    flex: 1,
    marginLeft: 12,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
  },
  logoutText: {
    color: '#E53935',
    fontWeight: '600',
    marginLeft: 8,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    opacity: 0.5,
    marginTop: 24,
  },
});