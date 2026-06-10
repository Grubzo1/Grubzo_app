import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image as ExpoImage } from 'expo-image';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/contexts/auth-context';
import { useFoodItemList, useKitchenSettings } from '@/api/hooks';
import { useCartStore } from '@/store/cart';
import type { FoodItemEntity, FoodItemVariant, NewFoodItemEntity } from '@/api/food-menu';
import CartScreen from '@/components/cart-screen';

const formatClock = (hour: number, min: number) => {
  const period = hour >= 12 ? 'PM' : 'AM';
  const normalizedHour = hour % 12 || 12;
  return `${normalizedHour}:${String(min).padStart(2, '0')} ${period}`;
};

const formatCategoryLabel = (value: string) => {
  if (value === 'TOP_PICKS') return 'Top Picks';
  return value.toLowerCase().split('_').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
};

const isUsefulDescription = (value?: string) => Boolean(value && value.trim() && value !== 'NA');

export default function MenuScreen() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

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

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [variantModal, setVariantModal] = useState<FoodItemEntity | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [detailItem, setDetailItem] = useState<FoodItemEntity | null>(null);

  useEffect(() => {
    if (staffFoodQuery.error?.message === 'SESSION_EXPIRED') {
      logout();
      router.replace('/login');
    }
  }, [logout, staffFoodQuery.error]);

  const { foodItems, categories, variantsByItemId, categoryCounts } = useMemo(() => {
    const apiItems: NewFoodItemEntity[] = foodItemData || [];
    const uniqueMap = new Map<string, FoodItemEntity>();

    apiItems.forEach(({ foodItem }) => {
      const existing = uniqueMap.get(foodItem.itemId);
      if (!existing || (existing.itemSubType === 'TOP_PICKS' && foodItem.itemSubType !== 'TOP_PICKS')) {
        uniqueMap.set(foodItem.itemId, foodItem);
      }
    });

    const categorySet = new Set<string>();
    let topPicksCount = 0;
    const counts: Record<string, number> = {};

    uniqueMap.forEach((item) => {
      if (item.itemSubType === 'TOP_PICKS') {
        topPicksCount += 1;
      } else if (item.itemSubType) {
        categorySet.add(item.itemSubType);
        counts[item.itemSubType] = (counts[item.itemSubType] || 0) + 1;
      }
    });

    if (topPicksCount > 0) {
      counts['TOP_PICKS'] = topPicksCount;
      categorySet.add('TOP_PICKS');
    }

    const vars: Record<string, FoodItemVariant[]> = {};
    apiItems.forEach((item) => {
      vars[item.foodItem.itemId] = (item.variants || []).filter((v) => v.active);
    });

    const sortedCategories = Array.from(categorySet).sort();
    const topPicksIdx = sortedCategories.indexOf('TOP_PICKS');
    if (topPicksIdx > -1) {
      sortedCategories.splice(topPicksIdx, 1);
      sortedCategories.unshift('TOP_PICKS');
    }

    return {
      foodItems: Array.from(uniqueMap.values()),
      categories: sortedCategories,
      variantsByItemId: vars,
      categoryCounts: counts,
    };
  }, [foodItemData]);

  const topPicksItems = useMemo(() => {
    return foodItems.filter((item) => item.itemSubType === 'TOP_PICKS');
  }, [foodItems]);

  const filteredItems = useMemo(() => {
    let items = foodItems;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      items = items.filter(
        (item) =>
          item.itemName.toLowerCase().includes(query) ||
          item.itemSubType.toLowerCase().includes(query) ||
          item.itemDesc.toLowerCase().includes(query),
      );
    } else if (selectedCategory) {
      items = items.filter((item) => item.itemSubType === selectedCategory);
    }

    return items;
  }, [foodItems, searchQuery, selectedCategory]);

  const isKitchenOpen = useMemo(() => {
    if (!kitchenData) return true;
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const morningOn = kitchenData.morningOnHour * 60 + kitchenData.morningOnMin;
    const morningOff = kitchenData.morningOffHour * 60 + kitchenData.morningOnMin;
    const eveningOn = kitchenData.eveningOnHour * 60 + kitchenData.eveningOnMin;
    const eveningOff = kitchenData.eveningOffHour * 60 + kitchenData.eveningOffMin;
    return (currentMins >= morningOn && currentMins < morningOff) || (currentMins >= eveningOn && currentMins < eveningOff);
  }, [kitchenData]);

  const kitchenHoursLabel = useMemo(() => {
    if (!kitchenData) return null;
    return `${formatClock(kitchenData.morningOnHour, kitchenData.morningOnMin)}-${formatClock(kitchenData.morningOffHour, kitchenData.morningOffMin)} | ${formatClock(kitchenData.eveningOnHour, kitchenData.eveningOnMin)}-${formatClock(kitchenData.eveningOffHour, kitchenData.eveningOffMin)}`;
  }, [kitchenData]);

  const restaurantName = user?.hotelName || 'Grubzo Kitchen';
  const activeCategoryLabel = selectedCategory ? formatCategoryLabel(selectedCategory) : 'Menu';

  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cartItems.reduce((sum, item) => sum + (parseFloat(item.itemRate) || 0) * item.quantity, 0);

  const getQuantity = useCallback(
    (itemId: string, hasVariants: boolean) => {
      if (hasVariants) {
        return cartItems.filter((ci) => ci.baseItemId === itemId).reduce((sum, ci) => sum + ci.quantity, 0);
      }
      return cartItems.find((ci) => ci.itemId === itemId)?.quantity || 0;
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
    if (!variantModal) return;
    const variants = variantsByItemId[variantModal.itemId] || [];
    const variant = variants.find((v) => v.variantId === selectedVariantId);
    if (variant) addToCart(variantModal, variant);
    setVariantModal(null);
    setSelectedVariantId('');
  }, [addToCart, selectedVariantId, variantModal, variantsByItemId]);

  const getDisplayPrice = useCallback(
    (item: FoodItemEntity) => {
      const variants = variantsByItemId[item.itemId] || [];
      if (variants.length >= 1) return `₹${variants[0].price}`;
      return `₹${item.itemRate}`;
    },
    [variantsByItemId],
  );

  const renderQuantityControl = (item: FoodItemEntity, quantity: number, disabled = false) => {
    if (quantity === 0) {
      return (
        <TouchableOpacity
          style={[styles.addButton, disabled && styles.disabledButton]}
          onPress={(e) => { e.stopPropagation(); handleAdd(item); }}
          disabled={disabled}
          activeOpacity={0.85}>
          <ThemedText style={styles.addButtonText}>{t('menu.add')}</ThemedText>
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.qtyControl}>
        <TouchableOpacity style={styles.qtyBtn} onPress={(e) => { e.stopPropagation(); decrementQuantity(item.itemId); }} activeOpacity={0.85}>
          <ThemedText style={styles.qtyBtnText}>-</ThemedText>
        </TouchableOpacity>
        <ThemedText style={styles.qtyValue}>{quantity}</ThemedText>
        <TouchableOpacity style={styles.qtyBtn} onPress={(e) => { e.stopPropagation(); handleAdd(item); }} activeOpacity={0.85}>
          <ThemedText style={styles.qtyBtnText}>+</ThemedText>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMenuItem = (item: FoodItemEntity) => {
    const variants = variantsByItemId[item.itemId] || [];
    const hasVariants = variants.length > 0;
    const quantity = getQuantity(item.itemId, hasVariants);
    const imageUrl = (item.foodPhoto || []).find((url) => url && url.trim()) || undefined;

    return (
      <TouchableOpacity
        key={item.itemId}
        style={styles.menuItem}
        onPress={() => setDetailItem(item)}
        activeOpacity={0.7}>
        <View style={styles.itemInfo}>
          <ThemedText style={styles.itemName} numberOfLines={2}>{item.itemName}</ThemedText>
          <ThemedText style={styles.itemPrice}>{getDisplayPrice(item)}</ThemedText>
          {isUsefulDescription(item.itemDesc) ? (
            <ThemedText style={styles.itemDesc} numberOfLines={2}>{item.itemDesc}</ThemedText>
          ) : null}
        </View>

        <View style={styles.itemRight}>
          <View style={styles.itemImageWrap}>
            {imageUrl ? (
              <ExpoImage source={{ uri: imageUrl }} style={styles.itemImage} contentFit="cover" placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t6D**0o#DgR4' }} />
            ) : (
              <View style={styles.itemPlaceholder}>
                <IconSymbol name="fork.knife" size={20} color="#555" />
              </View>
            )}
          </View>
          {renderQuantityControl(item, quantity, !isKitchenOpen)}
          {hasVariants ? <ThemedText style={styles.customisable}>customisable</ThemedText> : null}
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#13a861" />
        <ThemedText style={styles.loadingText}>{t('menu.loadingMenu')}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.headerBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.82}>
          <IconSymbol name="arrow.left" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <IconSymbol name="magnifyingglass" size={16} color="#888" />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${restaurantName}`}
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.8}>
              <IconSymbol name="xmark.circle" size={16} color="#888" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: totalCartItems > 0 ? insets.bottom + 120 : insets.bottom + 60 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.kitchenInfo}>
          <View style={styles.kitchenRow}>
            <ThemedText style={styles.restaurantNameText} numberOfLines={1}>{restaurantName}</ThemedText>
          </View>
          <View style={styles.kitchenMeta}>
            <IconSymbol name="flame" size={14} color={isKitchenOpen ? '#4ade80' : '#ef4444'} />
            <ThemedText style={[styles.kitchenStatus, { color: isKitchenOpen ? '#4ade80' : '#ef4444' }]}>
              {isKitchenOpen ? 'Open' : t('menu.closedNow')}
            </ThemedText>
            {kitchenHoursLabel ? (
              <ThemedText style={styles.kitchenHours}>{kitchenHoursLabel}</ThemedText>
            ) : null}
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          <TouchableOpacity
            style={[styles.categoryChip, !selectedCategory && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(null)}
            activeOpacity={0.82}>
            <ThemedText style={[styles.categoryChipText, !selectedCategory && styles.categoryChipTextActive]}>
              All
            </ThemedText>
          </TouchableOpacity>
          {categories.map((category) => {
            const selected = selectedCategory === category;
            const isTopPicks = category === 'TOP_PICKS';
            return (
              <TouchableOpacity
                key={category}
                style={[styles.categoryChip, selected && styles.categoryChipActive, isTopPicks && !selected && styles.categoryChipTopPicks]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.82}>
                <ThemedText style={[styles.categoryChipText, selected && styles.categoryChipTextActive, isTopPicks && !selected && styles.categoryChipTextTopPicks]}>
                  {isTopPicks ? '★ ' : ''}{formatCategoryLabel(category)}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {!selectedCategory && topPicksItems.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderText}>
                <IconSymbol name="star" size={14} color="#d6aa42" />
                <ThemedText style={styles.sectionTitle}>Top Picks</ThemedText>
              </View>
              <ThemedText style={styles.sectionCount}>{topPicksItems.length}</ThemedText>
            </View>
            {topPicksItems.map(renderMenuItem)}

            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>All Items</ThemedText>
              <ThemedText style={styles.sectionCount}>{filteredItems.length}</ThemedText>
            </View>
            {filteredItems.length === 0 ? (
              <View style={styles.emptyState}>
                <IconSymbol name="fork.knife" size={28} color="#555" />
                <ThemedText style={styles.emptyTitle}>{t('menu.noDishes')}</ThemedText>
                <ThemedText style={styles.emptySub}>{t('menu.tryDifferent')}</ThemedText>
              </View>
            ) : (
              filteredItems.map(renderMenuItem)
            )}
          </>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>{activeCategoryLabel}</ThemedText>
              <ThemedText style={styles.sectionCount}>{filteredItems.length}</ThemedText>
            </View>

            {filteredItems.length === 0 ? (
              <View style={styles.emptyState}>
                <IconSymbol name="fork.knife" size={28} color="#555" />
                <ThemedText style={styles.emptyTitle}>{t('menu.noDishes')}</ThemedText>
                <ThemedText style={styles.emptySub}>{t('menu.tryDifferent')}</ThemedText>
              </View>
            ) : (
              filteredItems.map(renderMenuItem)
            )}
          </>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.menuButton, { bottom: totalCartItems > 0 ? insets.bottom + 60 : insets.bottom + 16 }]}
        onPress={() => setIsCategoryMenuOpen(true)}
        activeOpacity={0.9}>
        <IconSymbol name="fork.knife" size={16} color="#fff" />
        <ThemedText style={styles.menuButtonText}>Menu</ThemedText>
      </TouchableOpacity>

      {totalCartItems > 0 && (
        <TouchableOpacity
          style={[styles.cartBar, { bottom: insets.bottom + 8 }]}
          onPress={() => setIsOrderFormOpen(true)}
          activeOpacity={0.92}>
          <View style={styles.cartBarContent}>
            <IconSymbol name="bag" size={18} color="#fff" />
            <ThemedText style={styles.cartBarText}>
              {t('menu.itemsInCart', { count: totalCartItems })} | ₹{totalCartAmount.toLocaleString('en-IN')}
            </ThemedText>
          </View>
          <IconSymbol name="chevron.right" size={18} color="#fff" />
        </TouchableOpacity>
      )}

      <Modal
        visible={isCategoryMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCategoryMenuOpen(false)}>
        <TouchableOpacity
          style={styles.categoryOverlay}
          activeOpacity={1}
          onPress={() => setIsCategoryMenuOpen(false)}>
          <View style={styles.categorySheet}>
            {categories.map((category) => {
              const selected = selectedCategory === category;
              return (
                <TouchableOpacity
                  key={category}
                  style={styles.categoryOption}
                  onPress={() => {
                    setSelectedCategory(category);
                    setIsCategoryMenuOpen(false);
                  }}
                  activeOpacity={0.82}>
                  <ThemedText style={[styles.categoryName, selected && styles.categoryNameActive]}>
                    {formatCategoryLabel(category)}
                  </ThemedText>
                  <ThemedText style={[styles.categoryCount, selected && styles.categoryNameActive]}>
                    {categoryCounts[category] || 0}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            style={styles.closeCategory}
            onPress={() => setIsCategoryMenuOpen(false)}
            activeOpacity={0.86}>
            <ThemedText style={styles.closeCategoryText}>Close</ThemedText>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {detailItem ? (
        <Modal
          visible
          transparent
          animationType="slide"
          onRequestClose={() => setDetailItem(null)}>
          <TouchableOpacity
            style={styles.detailOverlay}
            activeOpacity={1}
            onPress={() => setDetailItem(null)}>
            <TouchableOpacity
              style={[styles.detailSheet, { paddingBottom: insets.bottom + 16 }]}
              activeOpacity={1}>
              <View style={styles.detailHandle} />
              <ScrollView showsVerticalScrollIndicator={false}>
                {(() => {
                  const detailImageUrl = (detailItem.foodPhoto || []).find((url) => url && url.trim());
                  return detailImageUrl ? (
                    <ExpoImage
                      source={{ uri: detailImageUrl }}
                      style={styles.detailImage}
                      contentFit="cover"
                      placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t6D**0o#DgR4' }}
                    />
                  ) : (
                    <View style={styles.detailImagePlaceholder}>
                      <IconSymbol name="fork.knife" size={40} color="#666" />
                    </View>
                  );
                })()}
                <View style={styles.detailContent}>
                  <ThemedText style={styles.detailName}>{detailItem.itemName}</ThemedText>
                  <ThemedText style={styles.detailPrice}>{getDisplayPrice(detailItem)}</ThemedText>
                  {(variantsByItemId[detailItem.itemId] || []).length > 1 && (
                    <ThemedText style={styles.detailVariants}>
                      {(variantsByItemId[detailItem.itemId] || []).length} portions available
                    </ThemedText>
                  )}
                  {isUsefulDescription(detailItem.itemDesc) ? (
                    <ThemedText style={styles.detailDesc}>{detailItem.itemDesc}</ThemedText>
                  ) : null}
                </View>
              </ScrollView>
              <View style={styles.detailFooter}>
                {(() => {
                  const variants = variantsByItemId[detailItem.itemId] || [];
                  const hasVariants = variants.length > 0;
                  const quantity = getQuantity(detailItem.itemId, hasVariants);
                  if (quantity > 0) {
                    return (
                      <View style={styles.detailQtyRow}>
                        <TouchableOpacity
                          style={styles.detailQtyBtn}
                          onPress={() => decrementQuantity(detailItem.itemId)}
                          activeOpacity={0.85}>
                          <ThemedText style={styles.detailQtyBtnText}>-</ThemedText>
                        </TouchableOpacity>
                        <ThemedText style={styles.detailQtyValue}>{quantity}</ThemedText>
                        <TouchableOpacity
                          style={styles.detailQtyBtn}
                          onPress={() => handleAdd(detailItem)}
                          activeOpacity={0.85}>
                          <ThemedText style={styles.detailQtyBtnText}>+</ThemedText>
                        </TouchableOpacity>
                      </View>
                    );
                  }
                  return (
                    <TouchableOpacity
                      style={[styles.detailAddBtn, !isKitchenOpen && styles.disabledButton]}
                      onPress={() => handleAdd(detailItem)}
                      disabled={!isKitchenOpen}
                      activeOpacity={0.85}>
                      <ThemedText style={styles.detailAddBtnText}>{t('menu.add')}</ThemedText>
                    </TouchableOpacity>
                  );
                })()}
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      ) : null}

      {variantModal ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => { setVariantModal(null); setSelectedVariantId(''); }}>
          <View style={styles.overlay}>
            <View style={[styles.variantSheet, { paddingBottom: insets.bottom + 14 }]}>
              <View style={styles.variantSheetHeader}>
                <View style={styles.variantTitleCopy}>
                  <ThemedText style={styles.variantSheetTitle}>{t('menu.selectPortion')}</ThemedText>
                  <ThemedText style={styles.variantSheetSub}>
                    {t('menu.chooseServing', { name: variantModal.itemName })}
                  </ThemedText>
                </View>
                <TouchableOpacity onPress={() => { setVariantModal(null); setSelectedVariantId(''); }} activeOpacity={0.8}>
                  <IconSymbol name="xmark.circle" size={22} color="#888" />
                </TouchableOpacity>
              </View>

              {(variantsByItemId[variantModal.itemId] || []).map((variant) => {
                const selected = selectedVariantId === variant.variantId;
                return (
                  <TouchableOpacity
                    key={variant.variantId}
                    style={[styles.variantOption, selected && styles.variantOptionSelected]}
                    onPress={() => setSelectedVariantId(variant.variantId)}
                    activeOpacity={0.85}>
                    <View>
                      <ThemedText style={styles.variantOptionName}>{variant.portionName}</ThemedText>
                      <ThemedText style={styles.variantOptionHint}>
                        {selected ? t('menu.selectedPortion') : t('menu.tapToSelect')}
                      </ThemedText>
                    </View>
                    <View style={styles.variantOptionRight}>
                      <ThemedText style={styles.variantOptionPrice}>₹{variant.price}</ThemedText>
                      {selected ? <IconSymbol name="checkmark.circle" size={18} color="#13a861" /> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[styles.variantConfirmBtn, { opacity: selectedVariantId ? 1 : 0.55 }]}
                onPress={confirmVariant}
                disabled={!selectedVariantId}
                activeOpacity={0.9}>
                <ThemedText style={styles.variantConfirmBtnText}>
                  {selectedVariantId
                    ? t('menu.addPortion', {
                        name: (variantsByItemId[variantModal.itemId] || []).find((v) => v.variantId === selectedVariantId)?.portionName || '',
                      })
                    : t('menu.selectAPortion')}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}

      <Modal visible={isOrderFormOpen} animationType="slide" onRequestClose={() => setIsOrderFormOpen(false)}>
        <CartScreen />
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f14',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#0f0f14',
  },
  loadingText: {
    color: '#eee',
    fontSize: 14,
    fontWeight: '600',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: '#0f0f14',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: '#f0f0f5',
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 4,
  },
  kitchenInfo: {
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  kitchenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  restaurantNameText: {
    color: '#f0f0f5',
    fontSize: 20,
    fontWeight: '800',
    flex: 1,
  },
  kitchenMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  kitchenStatus: {
    fontSize: 13,
    fontWeight: '700',
  },
  kitchenHours: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
  },
  categoryRow: {
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  categoryChipActive: {
    backgroundColor: '#13a861',
    borderColor: '#13a861',
  },
  categoryChipText: {
    color: '#bbb',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: '#fff',
  },
  categoryChipTopPicks: {
    backgroundColor: 'rgba(214,170,66,0.12)',
    borderColor: 'rgba(214,170,66,0.4)',
  },
  categoryChipTextTopPicks: {
    color: '#d6aa42',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 6,
  },
  sectionHeaderText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  sectionTitle: {
    color: '#f0f0f5',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCount: {
    color: '#888',
    fontSize: 12,
    fontWeight: '600',
  },
  menuItem: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: '#f0f0f5',
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
  },
  itemPrice: {
    color: '#13a861',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  itemDesc: {
    color: '#999',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  itemRight: {
    width: 100,
    alignItems: 'center',
  },
  itemImageWrap: {
    width: 100,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#1a1a22',
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  itemPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    marginTop: 6,
    height: 30,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#167a4d',
    backgroundColor: '#0d3824',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#13a861',
    fontSize: 13,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  menuButton: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: '#13a861',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  menuButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  qtyControl: {
    marginTop: 6,
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#167a4d',
    backgroundColor: '#0d3824',
    overflow: 'hidden',
  },
  qtyBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    color: '#13a861',
    fontSize: 16,
    fontWeight: '700',
  },
  qtyValue: {
    color: '#13a861',
    fontSize: 14,
    fontWeight: '800',
    minWidth: 22,
    textAlign: 'center',
  },
  customisable: {
    color: '#666',
    fontSize: 10,
    marginTop: 3,
  },
  cartBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#13a861',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cartBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cartBarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    color: '#eee',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  emptySub: {
    color: '#888',
    fontSize: 13,
    marginTop: 4,
  },
  categoryOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 100,
  },
  categorySheet: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#18181f',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  categoryOption: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  categoryName: {
    color: '#ddd',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  categoryNameActive: {
    color: '#13a861',
  },
  categoryCount: {
    color: '#ddd',
    fontSize: 15,
    fontWeight: '800',
  },
  closeCategory: {
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 400,
  },
  closeCategoryText: {
    color: '#eee',
    fontSize: 15,
    fontWeight: '700',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  variantSheet: {
    backgroundColor: '#17171d',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  variantSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  variantTitleCopy: {
    flex: 1,
  },
  variantSheetTitle: {
    color: '#f0f0f5',
    fontSize: 18,
    fontWeight: '800',
  },
  variantSheetSub: {
    color: '#999',
    fontSize: 13,
    marginTop: 3,
  },
  variantOption: {
    borderWidth: 1,
    borderColor: '#2b2c33',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#202129',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  variantOptionSelected: {
    borderColor: '#167a4d',
    backgroundColor: '#0d3824',
  },
  variantOptionName: {
    color: '#f0f0f5',
    fontSize: 14,
    fontWeight: '700',
  },
  variantOptionHint: {
    color: '#999',
    fontSize: 11,
    marginTop: 2,
  },
  variantOptionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  variantOptionPrice: {
    color: '#f0f0f5',
    fontSize: 14,
    fontWeight: '800',
  },
  variantConfirmBtn: {
    backgroundColor: '#13a861',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
variantConfirmBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    backgroundColor: '#17171d',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
  },
  detailHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#555',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  detailImage: {
    width: '100%',
    height: 220,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: '#1a1a22',
  },
  detailImagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: '#1a1a22',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  detailName: {
    color: '#f0f0f5',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
  },
  detailPrice: {
    color: '#13a861',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 6,
  },
  detailVariants: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  detailDesc: {
    color: '#bbb',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
    marginBottom: 20,
  },
  detailFooter: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2b2c33',
  },
  detailAddBtn: {
    backgroundColor: '#13a861',
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailAddBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  detailQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  detailQtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0d3824',
    borderWidth: 1,
    borderColor: '#167a4d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailQtyBtnText: {
    color: '#13a861',
    fontSize: 20,
    fontWeight: '700',
  },
  detailQtyValue: {
    color: '#13a861',
    fontSize: 20,
    fontWeight: '800',
    minWidth: 30,
    textAlign: 'center',
  },
});