import { Platform } from 'react-native';

const primaryColor = '#FFC915';
const tintColorLight = '#FFC915';
const tintColorDark = '#FFC915';

export const Colors = {
  light: {
    text: '#333333',
    background: '#FFFFFF',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    primary: '#FFC915',
    secondary: '#f3f4f6',
    border: '#e5e7eb',
    placeholder: '#9ca3af',
    error: '#E53935',
    success: '#43A047',
    yellow: '#FFC915',
    green: '#43A047',
    charcoal: '#333333',
    tomatoRed: '#E53935',
    white: '#FFFFFF',
    card: '#FFFFFF',
    cardText: '#1a1a1a',
    mutedText: '#666666',
    mutedBg: '#f5f5f5',
    overlay: '#fafafa',
  },
  dark: {
    text: '#FFFFFF',
    background: '#1a1a1a',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    primary: '#FFC915',
    secondary: '#2d2d2d',
    border: '#404040',
    placeholder: '#6b7280',
    error: '#E53935',
    success: '#43A047',
    yellow: '#FFC915',
    green: '#43A047',
    charcoal: '#333333',
    tomatoRed: '#E53935',
    white: '#FFFFFF',
    card: '#2d2d2d',
    cardText: '#e5e5e5',
    mutedText: '#9ca3af',
    mutedBg: '#333333',
    overlay: '#1a1a1a',
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
