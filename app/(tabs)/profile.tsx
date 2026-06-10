import { useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AlertModal } from '@/components/alert-modal';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';
import { useLanguageStore } from '@/store/language';
import { SUPPORTED_LANGUAGES, type AppLanguage } from '@/i18n';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const { language, setLanguage } = useLanguageStore();
  const [logoutAlert, setLogoutAlert] = useState(false);
  const [infoAlert, setInfoAlert] = useState({ visible: false, title: '', message: '' });
  const [langPickerVisible, setLangPickerVisible] = useState(false);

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
      title: t('profile.wallet'),
      onPress: () => router.push('/(tabs)/wallet'),
    },
    {
      icon: 'receipt',
      title: t('profile.myOrders'),
      onPress: () => router.push('/(tabs)/orders'),
    },
  ];

  const handleLanguageChange = async (lang: AppLanguage) => {
    await setLanguage(lang);
    setLangPickerVisible(false);
  };

  const currentLangLabel = SUPPORTED_LANGUAGES.find((l) => l.code === language)?.nativeLabel ?? 'English';

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={[styles.avatar, { backgroundColor: primaryColor }]}>
            <ThemedText style={styles.avatarText}>
              {user?.name?.charAt(0) || 'S'}
            </ThemedText>
          </View>
          <ThemedText type="title" style={styles.userName}>{user?.name || t('profile.staffMember')}</ThemedText>
          <ThemedText style={styles.userMobile}>+91 {user?.mobile || ''}</ThemedText>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>{t('profile.information')}</ThemedText>
          <View style={[styles.infoCard, { borderColor }]}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>{t('profile.name')}</ThemedText>
              <ThemedText style={styles.infoValue}>{user?.name || '-'}</ThemedText>
            </View>
            <View style={[styles.infoDivider, { borderColor }]} />
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>{t('profile.mobile')}</ThemedText>
              <ThemedText style={styles.infoValue}>+91 {user?.mobile || '-'}</ThemedText>
            </View>
            {user?.hotelName ? (
              <>
                <View style={[styles.infoDivider, { borderColor }]} />
                <View style={styles.infoRow}>
                  <ThemedText style={styles.infoLabel}>{t('profile.hotel')}</ThemedText>
                  <ThemedText style={styles.infoValue}>{user.hotelName}</ThemedText>
                </View>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>{t('profile.language')}</ThemedText>
          <TouchableOpacity
            style={[styles.languageCard, { borderColor }]}
            onPress={() => setLangPickerVisible(!langPickerVisible)}
            activeOpacity={0.7}
          >
            <View style={[styles.languageIcon, { backgroundColor: primaryColor + '20' }]}>
              <IconSymbol name="globe" size={20} color={primaryColor} />
            </View>
            <ThemedText style={styles.languageText}>{currentLangLabel}</ThemedText>
            <IconSymbol name={langPickerVisible ? 'chevron.up' : 'chevron.down'} size={20} color={placeholderColor} />
          </TouchableOpacity>

          {langPickerVisible && (
            <View style={[styles.languageOptions, { borderColor }]}>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageOption,
                    language === lang.code && { backgroundColor: primaryColor + '15' },
                    { borderColor },
                  ]}
                  onPress={() => handleLanguageChange(lang.code)}
                  activeOpacity={0.6}
                >
                  <ThemedText style={[
                    styles.languageOptionLabel,
                    language === lang.code && { color: primaryColor, fontWeight: '600' },
                  ]}>
                    {lang.nativeLabel}
                  </ThemedText>
                  <ThemedText style={styles.languageOptionSublabel}>
                    {lang.label}
                  </ThemedText>
                  {language === lang.code && (
                    <IconSymbol name="checkmark" size={18} color={primaryColor} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>{t('profile.menu')}</ThemedText>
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
          <ThemedText style={styles.logoutText}>{t('profile.logout')}</ThemedText>
        </TouchableOpacity>

        <ThemedText style={styles.version}>{t('profile.version')}</ThemedText>
      </ScrollView>

      <AlertModal
        visible={logoutAlert}
        type="warning"
        title={t('profile.logout')}
        message={t('profile.logoutConfirm')}
        buttons={[
          { text: t('profile.cancel'), style: 'cancel' },
          { text: t('profile.logout'), style: 'destructive', onPress: confirmLogout },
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
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  languageIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  languageText: {
    flex: 1,
    marginLeft: 12,
    fontWeight: '500',
  },
  languageOptions: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
  },
  languageOptionLabel: {
    fontWeight: '500',
    fontSize: 16,
    flex: 1,
  },
  languageOptionSublabel: {
    fontSize: 13,
    opacity: 0.6,
    marginRight: 8,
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