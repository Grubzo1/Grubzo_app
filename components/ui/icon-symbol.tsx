// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight } from 'expo-symbols';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconSymbolName = keyof typeof MAPPING | 'visibility' | 'visibility-off';

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'visibility': 'visibility',
  'visibility-off': 'visibility-off',
  'fork.knife': 'restaurant',
  'bag': 'shopping-bag',
  'cube': 'apps',
  'square.and.arrow.up': 'share',
  'ellipsis': 'more-vert',
  'trash': 'delete',
  'receipt': 'receipt-long',
  'cash': 'payments',
  'flame': 'local-fire-department',
  'medal': 'military-tech',
  'wallet': 'account-balance-wallet',
  'star': 'star',
  'trophy': 'emoji-events',
  'logout': 'logout',
  'person': 'person',
  'home': 'home',
  'trending-up': 'trending-up',
  'trending-down': 'trending-down',
  'arrow-down': 'keyboard-arrow-down',
  'arrow.left': 'arrow-back',
  'history': 'history',
  'arrow-up': 'keyboard-arrow-up',
  'magnifyingglass': 'search',
  'checkmark.circle': 'check-circle',
  'xmark.circle': 'cancel',
  'exclamationmark.triangle': 'warning',
  'info.circle': 'info',
  'arrow.up.circle': 'arrow-circle-up',
  'calendar': 'calendar-today',
  'indian.rupeesign': 'currency-rupee',
  'sum': 'calculate',
  'bedtime': 'bedtime',
  'globe': 'language',
  'chevron.up': 'expand-less',
  'chevron.down': 'expand-more',
  'checkmark': 'check',
  'tag': 'label',
  'location.fill': 'location-on',
  'bed.double': 'king-bed',
  'person.2': 'groups',
  'xmark': 'close',
  'ticket': 'confirmation-number',
  'chevron.left': 'arrow-back-ios',
  'location.slash': 'location-off',
} as const;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
