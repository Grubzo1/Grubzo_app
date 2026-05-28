import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Image,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';
import { useFoodItemList, useKitchenSettings } from '@/api/hooks';
import { useCartStore } from '@/store/cart';
import type { FoodItemEntity, FoodItemVariant, NewFoodItemEntity } from '@/api/food-menu';
import CartScreen from '@/components/cart-screen';
import { router } from 'expo-router';

const ORANGE = '#FF6B35';
const ORANGE_SOFT = '#FFF3EC';
const TOP_PICK_GOLD = '#FFC94A';

const formatClock = (hour: number, min: number) => {
  const period = hour >= 12 ? 'PM' : 'AM';
  const normalizedHour = hour % 12 || 12;
  return `${normalizedHour}:${String(min).padStart(2, '0')} ${period}`;
};

const formatCategoryLabel = (value: string) => {
  if (value === 'all') {
    return 'All';
  }

  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

export default function MenuScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const cardTextColor = useThemeColor({}, 'cardText');
  const mutedTextColor = useThemeColor({}, 'mutedText');
  const mutedBgColor = useThemeColor({}, 'mutedBg');
  const secondaryColor = useThemeColor({}, 'secondary');

  const staffFoodQuery = useFoodItemList(user?.hotelId || '');
  const staffKitchenQuery = useKitchenSettings(user?.shortId || '');

  const foodItemData = staffFoodQuery.data;
  const kitchenData = staffKitchenQuery.data;
  const isLoading = staffFoodQuery.isLoading;

  const cartItems = useCartStore((s) => s.cartItems);
  const addToCart = useCartStore((s) => s.addToCart);
  const decrementQuantity = useCartStore((s) => s.decrementQuantity);
  const isOrderFormOpen = useCartStore((s) => s.isOrderFormOpen);
  const setIsOrderFormOpen = useCartStore((s) => s.setIsOrderFormOpen);

  const { logout } = useAuth();

  useEffect(() => {
    if (staffFoodQuery.error?.message === 'SESSION_EXPIRED') {
      logout();
      router.replace('/login');
    }
  }, [staffFoodQuery.error]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [variantModal, setVariantModal] = useState<FoodItemEntity | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState('');

  const featuredCardWidth = Math.min(260, width * 0.72);

  const { foodItems, topPicks, categories, variantsByItemId, categoryCounts } = useMemo(() => {
    const apiItems: NewFoodItemEntity[] = foodItemData || [];
    const topPickIdSet = new Set<string>();
    const uniqueMap = new Map<string, FoodItemEntity>();

    apiItems.forEach(({ foodItem }) => {
      const itemId = foodItem.itemId;
      if (foodItem.itemSubType === 'TOP_PICKS') {
        topPickIdSet.add(itemId);
      }

      const existing = uniqueMap.get(itemId);
      if (!existing) {
        uniqueMap.set(itemId, foodItem);
      } else if (existing.itemSubType === 'TOP_PICKS' && foodItem.itemSubType !== 'TOP_PICKS') {
        uniqueMap.set(itemId, foodItem);
      }
    });

    const categorySet = new Set<string>();
    const counts: Record<string, number> = { all: 0 };

    uniqueMap.forEach((item) => {
      counts.all += 1;
      if (item.itemSubType && item.itemSubType !== 'TOP_PICKS') {
        categorySet.add(item.itemSubType);
        counts[item.itemSubType] = (counts[item.itemSubType] || 0) + 1;
      }
    });

    const vars: Record<string, FoodItemVariant[]> = {};
    apiItems.forEach((item) => {
      vars[item.foodItem.itemId] = (item.variants || []).filter((variant) => variant.active);
    });

    const picks = Array.from(uniqueMap.values()).filter(
      (item) => topPickIdSet.has(item.itemId) || item.itemSubType === 'TOP_PICKS',
    );

    return {
      foodItems: Array.from(uniqueMap.values()),
      topPicks: picks,
      categories: ['all', ...Array.from(categorySet).sort()],
      variantsByItemId: vars,
      categoryCounts: counts,
    };
  }, [foodItemData]);

  const filteredItems = useMemo(() => {
    let items = foodItems;

    if (selectedCategory !== 'all') {
      items = items.filter((item) => item.itemSubType === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      items = items.filter(
        (item) =>
          item.itemName.toLowerCase().includes(query) ||
          item.itemSubType.toLowerCase().includes(query),
      );
    }

    return items;
  }, [foodItems, searchQuery, selectedCategory]);

  const isKitchenOpen = useMemo(() => {
    if (!kitchenData) {
      return true;
    }

    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const morningOn = kitchenData.morningOnHour * 60 + kitchenData.morningOnMin;
    const morningOff = kitchenData.morningOffHour * 60 + kitchenData.morningOffMin;
    const eveningOn = kitchenData.eveningOnHour * 60 + kitchenData.eveningOnMin;
    const eveningOff = kitchenData.eveningOffHour * 60 + kitchenData.eveningOffMin;

    return (
      (currentMins >= morningOn && currentMins < morningOff) ||
      (currentMins >= eveningOn && currentMins < eveningOff)
    );
  }, [kitchenData]);

  const kitchenHoursLabel = useMemo(() => {
    if (!kitchenData) {
      return null;
    }

    return `${formatClock(kitchenData.morningOnHour, kitchenData.morningOnMin)} - ${formatClock(
      kitchenData.morningOffHour,
      kitchenData.morningOffMin,
    )}  |  ${formatClock(kitchenData.eveningOnHour, kitchenData.eveningOnMin)} - ${formatClock(
      kitchenData.eveningOffHour,
      kitchenData.eveningOffMin,
    )}`;
  }, [kitchenData]);

  const activeCategoryLabel = formatCategoryLabel(selectedCategory);
  const resultSummary = searchQuery.trim()
    ? `${filteredItems.length} result${filteredItems.length === 1 ? '' : 's'} for "${searchQuery.trim()}"`
    : selectedCategory === 'all'
      ? `${foodItems.length} dishes ready to explore`
      : `${filteredItems.length} ${activeCategoryLabel.toLowerCase()} dish${filteredItems.length === 1 ? '' : 'es'}`;

  const getQuantity = useCallback(
    (itemId: string, hasVariants: boolean) => {
      if (hasVariants) {
        return cartItems
          .filter((cartItem) => cartItem.baseItemId === itemId)
          .reduce((sum, cartItem) => sum + cartItem.quantity, 0);
      }

      return cartItems.find((cartItem) => cartItem.itemId === itemId)?.quantity || 0;
    },
    [cartItems],
  );

  const handleAdd = useCallback(
    (item: FoodItemEntity) => {
      const variants = variantsByItemId[item.itemId];

      if (variants && variants.length > 1) {
        setVariantModal(item);
        setSelectedVariantId(variants[0]?.variantId || '');
      } else if (variants && variants.length === 1) {
        addToCart(item, variants[0]);
      } else {
        addToCart(item);
      }
    },
    [addToCart, variantsByItemId],
  );

  const confirmVariant = useCallback(() => {
    if (!variantModal) {
      return;
    }

    const variants = variantsByItemId[variantModal.itemId] || [];
    const variant = variants.find((value) => value.variantId === selectedVariantId);

    if (variant) {
      addToCart(variantModal, variant);
    }

    setVariantModal(null);
    setSelectedVariantId('');
  }, [addToCart, selectedVariantId, variantModal, variantsByItemId]);

  const getDisplayPrice = useCallback(
    (item: FoodItemEntity) => {
      const variants = variantsByItemId[item.itemId] || [];

      if (variants.length === 1) {
        return `₹${variants[0].price}`;
      }

      if (variants.length > 1) {
        return `₹${variants[0].price}+`;
      }

      return `₹${item.itemRate}`;
    },
    [variantsByItemId],
  );

  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cartItems.reduce(
    (sum, item) => sum + (parseFloat(item.itemRate) || 0) * item.quantity,
    0,
  );

  const renderFoodCard = (item: FoodItemEntity, style?: StyleProp<ViewStyle>) => {
    const variants = variantsByItemId[item.itemId] || [];
    const hasVariants = variants.length > 0;
    const quantity = getQuantity(item.itemId, hasVariants);
    const imageUrl = item.foodPhoto && item.foodPhoto.length > 0 ? item.foodPhoto[0] : null;
    const helperLabel =
      variants.length > 1
        ? `${variants.length} sizes`
        : variants.length === 1
          ? variants[0].portionName
          : formatCategoryLabel(item.itemSubType);

    return (
      <View
        key={item.itemId}
        style={[
          styles.card,
          {
            backgroundColor: cardColor,
            borderColor,
            shadowColor: '#000000',
          },
          style,
        ]}>
        <View style={[styles.cardImageWrap, { backgroundColor: mutedBgColor }]}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.cardImage} resizeMode="cover" />
          ) : (
            <View style={[styles.cardPlaceholder, { backgroundColor: mutedBgColor }]}>
              <IconSymbol name="fork.knife" size={24} color={mutedTextColor} />
            </View>
          )}

          {item.itemSubType === 'TOP_PICKS' && (
            <View style={styles.topBadge}>
              <IconSymbol name="star" size={9} color="#4B2E00" />
              <ThemedText style={styles.topBadgeText}>Pick</ThemedText>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardMetaRow}>
            <View style={[styles.cardMetaPill, { backgroundColor: mutedBgColor }]}>
              <ThemedText style={[styles.cardMetaPillText, { color: mutedTextColor }]}>
                {formatCategoryLabel(item.itemSubType)}
              </ThemedText>
            </View>
            {hasVariants ? (
              <ThemedText style={[styles.cardMetaHint, { color: ORANGE }]}>
                {helperLabel}
              </ThemedText>
            ) : null}
          </View>

          <ThemedText style={[styles.cardName, { color: cardTextColor }]} numberOfLines={1}>
            {item.itemName}
          </ThemedText>

          {item.itemDesc && item.itemDesc !== 'NA' ? (
            <ThemedText style={[styles.cardDesc, { color: mutedTextColor }]} numberOfLines={1}>
              {item.itemDesc}
            </ThemedText>
          ) : null}

          <View style={styles.cardFooter}>
            <ThemedText style={[styles.cardPrice, { color: cardTextColor }]}>
              {getDisplayPrice(item)}
            </ThemedText>

            {quantity === 0 ? (
              <TouchableOpacity
                style={[
                  styles.addBtn,
                  {
                    backgroundColor: isKitchenOpen ? ORANGE : secondaryColor,
                    opacity: isKitchenOpen ? 1 : 0.6,
                  },
                ]}
                onPress={() => handleAdd(item)}
                disabled={!isKitchenOpen}
                activeOpacity={0.8}>
                <ThemedText style={styles.addBtnText}>ADD</ThemedText>
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyRow}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => decrementQuantity(item.itemId)}
                  activeOpacity={0.8}>
                  <ThemedText style={styles.qtyBtnText}>−</ThemedText>
                </TouchableOpacity>
                <ThemedText style={styles.qtyNum}>{quantity}</ThemedText>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => handleAdd(item)}
                  activeOpacity={0.8}>
                  <ThemedText style={styles.qtyBtnText}>+</ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderFeaturedCard = (item: FoodItemEntity) => {
    const variants = variantsByItemId[item.itemId] || [];
    const hasVariants = variants.length > 0;
    const quantity = getQuantity(item.itemId, hasVariants);
    const imageUrl = item.foodPhoto && item.foodPhoto.length > 0 ? item.foodPhoto[0] : null;

    return (
      <View
        key={item.itemId}
        style={[
          styles.featuredCard,
          {
            backgroundColor: cardColor,
            borderColor,
            shadowColor: '#000000',
          },
        ]}>
        <View style={[styles.featuredImageWrap, { backgroundColor: mutedBgColor }]}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.featuredImage} resizeMode="cover" />
          ) : (
            <View style={[styles.featuredPlaceholder, { backgroundColor: mutedBgColor }]}>
              <IconSymbol name="fork.knife" size={28} color={mutedTextColor} />
            </View>
          )}

          <View style={styles.featuredImageShade} />

          {item.itemSubType === 'TOP_PICKS' && (
            <View style={styles.featuredBadge}>
              <IconSymbol name="star" size={10} color="#4B2E00" />
              <ThemedText style={styles.featuredBadgeText}>Top Pick</ThemedText>
            </View>
          )}

          {quantity > 0 && (
            <View style={styles.featuredQtyBadge}>
              <ThemedText style={styles.featuredQtyBadgeText}>{quantity}</ThemedText>
            </View>
          )}
        </View>

        <View style={styles.featuredBody}>
          <ThemedText style={[styles.featuredName, { color: cardTextColor }]} numberOfLines={1}>
            {item.itemName}
          </ThemedText>

          <View style={styles.featuredFooter}>
            <View>
              <ThemedText style={[styles.featuredPriceLabel, { color: mutedTextColor }]}>
                Starting at
              </ThemedText>
              <ThemedText style={[styles.featuredPrice, { color: cardTextColor }]}>
                {getDisplayPrice(item)}
              </ThemedText>
            </View>

            {quantity === 0 ? (
              <TouchableOpacity
                style={[
                  styles.featuredAddBtn,
                  {
                    backgroundColor: isKitchenOpen ? ORANGE_SOFT : secondaryColor,
                    borderColor: isKitchenOpen ? ORANGE : borderColor,
                    opacity: isKitchenOpen ? 1 : 0.6,
                  },
                ]}
                onPress={() => handleAdd(item)}
                disabled={!isKitchenOpen}
                activeOpacity={0.8}>
                <ThemedText
                  style={[
                    styles.featuredAddBtnText,
                    { color: isKitchenOpen ? ORANGE : mutedTextColor },
                  ]}>
                  ADD
                </ThemedText>
              </TouchableOpacity>
            ) : (
              <View style={styles.featuredQtyRow}>
                <TouchableOpacity
                  style={styles.featuredQtyBtn}
                  onPress={() => decrementQuantity(item.itemId)}
                  activeOpacity={0.8}>
                  <ThemedText style={styles.featuredQtyBtnText}>−</ThemedText>
                </TouchableOpacity>
                <ThemedText style={styles.featuredQtyNum}>{quantity}</ThemedText>
                <TouchableOpacity
                  style={styles.featuredQtyBtn}
                  onPress={() => handleAdd(item)}
                  activeOpacity={0.8}>
                  <ThemedText style={styles.featuredQtyBtnText}>+</ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ORANGE} />
          <ThemedText style={styles.loadingText}>Loading today&apos;s menu...</ThemedText>
        </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.backgroundGlow, styles.backgroundGlowPrimary]} />
      <View style={[styles.backgroundGlow, styles.backgroundGlowSecondary]} />

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 12,
            paddingBottom: totalCartItems > 0 ? insets.bottom + 176 : insets.bottom + 120,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroHeader}>
          <View style={styles.heroCopy}>
            <ThemedText style={[styles.heroEyebrow, { color: mutedTextColor }]}>
              Freshly prepared
            </ThemedText>
            <ThemedText style={[styles.headerTitle, { color: cardTextColor }]}>Menu</ThemedText>
            <ThemedText style={[styles.heroSubtext, { color: mutedTextColor }]}>
              {foodItems.length} dishes across {Math.max(categories.length - 1, 0)} categories
            </ThemedText>
          </View>

          <View
            style={[
              styles.heroStatusChip,
              {
                backgroundColor: isKitchenOpen ? '#E9F7EF' : '#FFF1F0',
                borderColor: isKitchenOpen ? '#B7E4C7' : '#F7C8C4',
              },
            ]}>
            <IconSymbol
              name={isKitchenOpen ? 'checkmark.circle' : 'info.circle'}
              size={16}
              color={isKitchenOpen ? '#2E7D32' : '#C62828'}
            />
            <ThemedText
              style={[
                styles.heroStatusChipText,
                { color: isKitchenOpen ? '#2E7D32' : '#C62828' },
              ]}>
              {isKitchenOpen ? 'Open now' : 'Closed now'}
            </ThemedText>
          </View>
        </View>

        {kitchenHoursLabel ? (
          <View
            style={[
              styles.infoStrip,
              {
                backgroundColor: cardColor,
                borderColor,
              },
            ]}>
            <View style={[styles.infoStripIcon, { backgroundColor: ORANGE_SOFT }]}>
              <IconSymbol name="history" size={16} color={ORANGE} />
            </View>
            <View style={styles.infoStripCopy}>
              <ThemedText style={[styles.infoStripTitle, { color: cardTextColor }]}>
                Kitchen Hours
              </ThemedText>
              <ThemedText style={[styles.infoStripValue, { color: mutedTextColor }]}>
                {kitchenHoursLabel}
              </ThemedText>
            </View>
          </View>
        ) : null}

        <View
          style={[
            styles.searchWrap,
            {
              borderColor,
              backgroundColor: cardColor,
            },
          ]}>
          <View style={[styles.searchIconWrap, { backgroundColor: mutedBgColor }]}>
            <IconSymbol name="magnifyingglass" size={18} color={placeholderColor} />
          </View>

          <TextInput
            style={[styles.searchInput, { color: cardTextColor }]}
            placeholder="Search biryani, breads, curry..."
            placeholderTextColor={placeholderColor}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {searchQuery ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={[styles.searchCountChip, { backgroundColor: mutedBgColor }]}
              activeOpacity={0.8}>
              <IconSymbol name="xmark.circle" size={16} color={mutedTextColor} />
            </TouchableOpacity>
          ) : (
            <View style={[styles.searchCountChip, { backgroundColor: mutedBgColor }]}>
              <ThemedText style={[styles.searchCountText, { color: mutedTextColor }]}>
                {foodItems.length}
              </ThemedText>
            </View>
          )}
        </View>

        {topPicks.length > 0 && !searchQuery && selectedCategory === 'all' ? (
          <View
            style={[
              styles.topPicksSection,
              {
                backgroundColor: cardColor,
                borderColor,
              },
            ]}>
            <View style={styles.topPicksHeader}>
              <View style={styles.topPicksHeaderLeft}>
                <View style={styles.topPicksIconWrap}>
                  <IconSymbol name="star" size={17} color="#5A3D00" />
                </View>
                <View>
                  <ThemedText style={[styles.topPicksTitle, { color: cardTextColor }]}>
                    Top Picks
                  </ThemedText>
                  <ThemedText style={[styles.topPicksSub, { color: mutedTextColor }]}>
                    Chef&apos;s special picks for today
                  </ThemedText>
                </View>
              </View>
              <View style={[styles.topPicksCount, { backgroundColor: ORANGE_SOFT }]}>
                <ThemedText style={styles.topPicksCountText}>{topPicks.length}</ThemedText>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.topPicksScroll}>
              {topPicks.map((item) => (
                  <View key={item.itemId} style={{ width: featuredCardWidth }}>
                    {renderFeaturedCard(item)}
                  </View>
                ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.sectionHeadingRow}>
          <View style={styles.sectionHeadingCopy}>
            <ThemedText style={[styles.sectionTitle, { color: cardTextColor }]}>
              {selectedCategory === 'all' && !searchQuery
                ? 'All Dishes'
                : searchQuery
                  ? 'Search Results'
                  : activeCategoryLabel}
            </ThemedText>
            <ThemedText style={[styles.sectionSubtext, { color: mutedTextColor }]}>
              {resultSummary}
            </ThemedText>
          </View>
        </View>

        <View style={styles.gridWrap}>
          {filteredItems.length === 0 ? (
            <View
              style={[
                styles.emptyState,
                {
                  backgroundColor: cardColor,
                  borderColor,
                },
              ]}>
              <View style={[styles.emptyStateIcon, { backgroundColor: ORANGE_SOFT }]}>
                <IconSymbol name="fork.knife" size={30} color={ORANGE} />
              </View>
              <ThemedText style={[styles.emptyTitle, { color: cardTextColor }]}>
                No dishes found
              </ThemedText>
              <ThemedText style={[styles.emptySub, { color: mutedTextColor }]}>
                Try a different search or pick another category.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.grid}>
              {filteredItems.map((item) => (
                <View key={item.itemId}>
                  {renderFoodCard(item)}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View
        style={[
          styles.stickyCategories,
          {
            backgroundColor: backgroundColor,
            borderBottomColor: borderColor,
          },
        ]}>
        <View style={styles.sectionHeadingRow}>
          <View>
            <ThemedText style={[styles.sectionTitle, { color: cardTextColor }]}>
              Browse Categories
            </ThemedText>
            <ThemedText style={[styles.sectionSubtext, { color: mutedTextColor }]}>
              Jump into what you&apos;re craving
            </ThemedText>
          </View>
          <View style={[styles.sectionCountBadge, { backgroundColor: ORANGE_SOFT }]}>
            <ThemedText style={styles.sectionCountBadgeText}>
              {Math.max(categories.length - 1, 0)}
            </ThemedText>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catWrap}>
          {categories.map((category) => {
            const selected = selectedCategory === category;

            return (
              <TouchableOpacity
                key={category}
                style={[
                  styles.catPill,
                  {
                    backgroundColor: selected ? ORANGE : cardColor,
                    borderColor: selected ? ORANGE : borderColor,
                  },
                ]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.85}>
                <ThemedText
                  style={[
                    styles.catPillLabel,
                    { color: selected ? '#FFFFFF' : cardTextColor },
                  ]}>
                  {formatCategoryLabel(category)}
                </ThemedText>
                <View
                  style={[
                    styles.catCount,
                    {
                      backgroundColor: selected ? 'rgba(255,255,255,0.18)' : mutedBgColor,
                    },
                  ]}>
                  <ThemedText
                    style={[
                      styles.catCountText,
                      { color: selected ? '#FFFFFF' : mutedTextColor },
                    ]}>
                    {categoryCounts[category] || 0}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {totalCartItems > 0 ? (
        <TouchableOpacity
          style={[
            styles.cartBar,
            {
              bottom: insets.bottom + 76,
            },
          ]}
          onPress={() => setIsOrderFormOpen(true)}
          activeOpacity={0.92}>
          <View style={styles.cartBarLeft}>
            <View style={styles.cartBarIcon}>
              <IconSymbol name="bag" size={20} color="#FFFFFF" />
            </View>
            <View>
              <ThemedText style={styles.cartBarCount}>
                {totalCartItems} item{totalCartItems !== 1 ? 's' : ''} in cart
              </ThemedText>
              <ThemedText style={styles.cartBarCaption}>Ready to review</ThemedText>
            </View>
          </View>

          <View style={styles.cartBarRight}>
            <ThemedText style={styles.cartBarAmt}>
              ₹{totalCartAmount.toLocaleString('en-IN')}
            </ThemedText>
            <View style={styles.cartBarBtn}>
              <ThemedText style={styles.cartBarBtnLabel}>View Cart</ThemedText>
            </View>
          </View>
        </TouchableOpacity>
      ) : null}

      {variantModal ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => {
            setVariantModal(null);
            setSelectedVariantId('');
          }}>
          <View style={styles.overlay}>
            <View
              style={[
                styles.variantSheet,
                {
                  backgroundColor: backgroundColor,
                  borderColor,
                },
              ]}>
              <View style={styles.variantSheetHeader}>
                <View>
                  <ThemedText style={[styles.variantSheetTitle, { color: cardTextColor }]}>
                    Select Portion
                  </ThemedText>
                  <ThemedText style={[styles.variantSheetSub, { color: mutedTextColor }]}>
                    Choose the right serving for {variantModal.itemName}
                  </ThemedText>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setVariantModal(null);
                    setSelectedVariantId('');
                  }}
                  activeOpacity={0.8}>
                  <IconSymbol name="xmark.circle" size={24} color={placeholderColor} />
                </TouchableOpacity>
              </View>

              {selectedVariantId ? (
                <View style={styles.variantSelected}>
                  <ThemedText style={styles.variantSelectedText}>
                    {
                      (variantsByItemId[variantModal.itemId] || []).find(
                        (variant) => variant.variantId === selectedVariantId,
                      )?.portionName
                    }{' '}
                    - ₹
                    {
                      (variantsByItemId[variantModal.itemId] || []).find(
                        (variant) => variant.variantId === selectedVariantId,
                      )?.price
                    }
                  </ThemedText>
                </View>
              ) : null}

              {(variantsByItemId[variantModal.itemId] || []).map((variant) => {
                const selected = selectedVariantId === variant.variantId;

                return (
                  <TouchableOpacity
                    key={variant.variantId}
                    style={[
                      styles.variantOption,
                      {
                        borderColor: selected ? ORANGE : borderColor,
                        backgroundColor: selected ? ORANGE_SOFT : cardColor,
                      },
                    ]}
                    onPress={() => setSelectedVariantId(variant.variantId)}
                    activeOpacity={0.85}>
                    <View style={styles.variantOptionCopy}>
                      <ThemedText style={[styles.variantOptionName, { color: cardTextColor }]}>
                        {variant.portionName}
                      </ThemedText>
                      <ThemedText
                        style={[styles.variantOptionHint, { color: mutedTextColor }]}>
                        {selected ? 'Selected portion' : 'Tap to select'}
                      </ThemedText>
                    </View>
                    <View style={styles.variantOptionRight}>
                      <ThemedText style={styles.variantOptionPrice}>₹{variant.price}</ThemedText>
                      {selected ? (
                        <IconSymbol name="checkmark.circle" size={20} color={ORANGE} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[
                  styles.variantConfirmBtn,
                  { opacity: selectedVariantId ? 1 : 0.55 },
                ]}
                onPress={confirmVariant}
                disabled={!selectedVariantId}
                activeOpacity={0.9}>
                <ThemedText style={styles.variantConfirmBtnText}>
                  {selectedVariantId
                    ? `Add ${
                        (variantsByItemId[variantModal.itemId] || []).find(
                          (variant) => variant.variantId === selectedVariantId,
                        )?.portionName || ''
                      }`
                    : 'Select a portion'}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}

      <Modal
        visible={isOrderFormOpen}
        animationType="slide"
        onRequestClose={() => setIsOrderFormOpen(false)}>
        <CartScreen />
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  stickyCategories: {
    borderBottomWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  backgroundGlow: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.18,
  },
  backgroundGlowPrimary: {
    width: 240,
    height: 240,
    top: -80,
    right: -70,
    backgroundColor: '#FF8A50',
  },
  backgroundGlowSecondary: {
    width: 180,
    height: 180,
    top: 150,
    left: -90,
    backgroundColor: '#FFC279',
    opacity: 0.1,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 12,
  },
  heroCopy: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
  },
  heroSubtext: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  heroStatusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 4,
  },
  heroStatusChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  infoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    gap: 12,
  },
  infoStripIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoStripCopy: {
    flex: 1,
  },
  infoStripTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  infoStripValue: {
    fontSize: 12,
    lineHeight: 18,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 22,
    marginBottom: 20,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 10,
  },
  searchIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  searchCountChip: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  searchCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionHeadingCopy: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  sectionSubtext: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  sectionCountBadge: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  sectionCountBadgeText: {
    color: ORANGE,
    fontSize: 13,
    fontWeight: '800',
  },
  catWrap: {
    paddingBottom: 8,
    paddingRight: 20,
    gap: 10,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
  },
  catPillLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  catCount: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  catCountText: {
    fontSize: 11,
    fontWeight: '800',
  },
  topPicksSection: {
    borderWidth: 1,
    borderRadius: 28,
    paddingVertical: 18,
    marginTop: 8,
    marginBottom: 22,
    overflow: 'hidden',
  },
  topPicksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 16,
    gap: 12,
  },
  topPicksHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  topPicksIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: TOP_PICK_GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topPicksTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  topPicksSub: {
    fontSize: 12,
    marginTop: 2,
  },
  topPicksCount: {
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  topPicksCountText: {
    color: ORANGE,
    fontSize: 12,
    fontWeight: '800',
  },
  topPicksScroll: {
    paddingHorizontal: 18,
    gap: 14,
    paddingBottom: 6,
  },
  gridWrap: {
    paddingBottom: 8,
  },
  grid: {
    flexDirection: 'column',
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  cardImageWrap: {
    width: 110,
    height: 130,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: TOP_PICK_GOLD,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  topBadgeText: {
    color: '#4B2E00',
    fontSize: 8,
    fontWeight: '800',
  },
  cardBody: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    justifyContent: 'space-between',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 4,
  },
  cardMetaPill: {
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cardMetaPillText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardMetaHint: {
    fontSize: 10,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  cardName: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  cardDesc: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  cardPrice: {
    fontSize: 16,
    lineHeight: 19,
    fontWeight: '800',
  },
  addBtn: {
    backgroundColor: ORANGE,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ORANGE,
    borderRadius: 8,
    paddingHorizontal: 2,
    paddingVertical: 2,
    gap: 2,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  qtyBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '800',
  },
  qtyNum: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
  },
  featuredCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  featuredImageWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 1.1,
  },
  featuredImage: {
    width: '100%',
    height: '100%',
  },
  featuredImageShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  featuredPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: TOP_PICK_GOLD,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  featuredBadgeText: {
    color: '#4B2E00',
    fontSize: 10,
    fontWeight: '800',
  },
  featuredQtyBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  featuredQtyBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  featuredBody: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  featuredName: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  featuredPriceLabel: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 1,
  },
  featuredPrice: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '800',
  },
  featuredFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  featuredAddBtn: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  featuredAddBtnText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  featuredQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ORANGE,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 3,
    gap: 4,
  },
  featuredQtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  featuredQtyBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '800',
  },
  featuredQtyNum: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 34,
  },
  emptyStateIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  cartBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#151515',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 10,
    gap: 12,
  },
  cartBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  cartBarIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBarCount: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cartBarCaption: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    marginTop: 2,
  },
  cartBarRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  cartBarAmt: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cartBarBtn: {
    backgroundColor: ORANGE,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  cartBarBtnLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
  },
  variantSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    borderWidth: 1,
  },
  variantSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  variantSheetTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  variantSheetSub: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
    maxWidth: '92%',
  },
  variantSelected: {
    backgroundColor: ORANGE_SOFT,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  variantSelectedText: {
    color: ORANGE,
    fontSize: 13,
    fontWeight: '700',
  },
  variantOption: {
    borderWidth: 1.5,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  variantOptionCopy: {
    flex: 1,
  },
  variantOptionName: {
    fontSize: 15,
    fontWeight: '700',
  },
  variantOptionHint: {
    fontSize: 12,
    marginTop: 4,
  },
  variantOptionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  variantOptionPrice: {
    color: ORANGE,
    fontSize: 15,
    fontWeight: '800',
  },
  variantConfirmBtn: {
    backgroundColor: ORANGE,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  variantConfirmBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
