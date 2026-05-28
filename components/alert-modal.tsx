import { Modal, View, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { IconSymbol } from './ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface AlertModalProps {
  visible: boolean;
  type?: AlertType;
  title: string;
  message: string;
  buttons?: AlertButton[];
  onClose?: () => void;
}

const iconMap: Record<AlertType, { name: string; color: string }> = {
  success: { name: 'checkmark.circle', color: '#43A047' },
  error: { name: 'xmark.circle', color: '#E53935' },
  warning: { name: 'exclamationmark.triangle', color: '#FFC915' },
  info: { name: 'info.circle', color: '#2196F3' },
};

export function AlertModal({ visible, type = 'info', title, message, buttons, onClose }: AlertModalProps) {
  const backgroundColor = useThemeColor({}, 'background');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = useThemeColor({}, 'primary');
  const textColor = useThemeColor({}, 'text');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const { name: iconName, color: iconColor } = iconMap[type];

  const defaultButtons: AlertButton[] = buttons || [{ text: 'OK', style: 'default', onPress: onClose }];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor, borderColor }]}>
          <View style={[styles.iconCircle, { backgroundColor: iconColor + '20' }]}>
            <IconSymbol name={iconName as any} size={32} color={iconColor} />
          </View>

          <ThemedText style={styles.title}>{title}</ThemedText>
          <ThemedText style={styles.message}>{message}</ThemedText>

          <View style={styles.buttonRow}>
            {defaultButtons.map((btn, i) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';
              const isPrimary = !isCancel && !isDestructive && defaultButtons.length === 1;

              const bgColor = isDestructive
                ? '#E53935'
                : isPrimary
                  ? primaryColor
                  : 'transparent';
              const btnTextColor = isCancel
                ? placeholderColor
                : isDestructive
                  ? '#FFFFFF'
                  : isPrimary
                    ? '#333333'
                    : primaryColor;

              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.button,
                    { backgroundColor: bgColor },
                    !isPrimary && !isDestructive && { borderColor: borderColor, borderWidth: 1 },
                  ]}
                  onPress={() => {
                    btn.onPress?.();
                    onClose?.();
                  }}
                >
                  <ThemedText style={[styles.buttonText, { color: btnTextColor }]}>
                    {btn.text}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});