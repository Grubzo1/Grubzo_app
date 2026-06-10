import { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AlertModal } from '@/components/alert-modal';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/auth-context';
import { usePlaceFoodOrder, useCouponList, usePreApplyCoupon } from '@/api/hooks';
import { useCartStore } from '@/store/cart';
import type { Coupon, CouponFailureReason } from '@/api/coupons';

const GST_RATE = 0.05;
const HANDLING_BASE = 0.02;
const HANDLING_GST = 0.001;

function customRound(num: number): number {
  const decimal = num - Math.floor(num);
  if (decimal < 0.5) {
    return Math.floor(num);
  } else {
    return Math.ceil(num);
  }
}

export default function CartScreen() {
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const cardColor = useThemeColor({}, 'card');
  const cardTextColor = useThemeColor({}, 'cardText');
  const mutedTextColor = useThemeColor({}, 'mutedText');

  const { user } = useAuth();
  const cartItems = useCartStore((s) => s.cartItems);
  const removeFromCart = useCartStore((s) => s.removeFromCart);
  const addToCart = useCartStore((s) => s.addToCart);
  const decrementQuantity = useCartStore((s) => s.decrementQuantity);
  const roomNo = useCartStore((s) => s.roomNo);
  const setRoomNo = useCartStore((s) => s.setRoomNo);
  const mobileNumber = useCartStore((s) => s.mobileNumber);
  const setMobileNumber = useCartStore((s) => s.setMobileNumber);
  const specialInstruction = useCartStore((s) => s.specialInstruction);
  const setSpecialInstruction = useCartStore((s) => s.setSpecialInstruction);
  const setIsOrderFormOpen = useCartStore((s) => s.setIsOrderFormOpen);
  const clearCart = useCartStore((s) => s.clearCart);

  const [isPlacing, setIsPlacing] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [minOrderAmount, setMinOrderAmount] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [alertModal, setAlertModal] = useState<{ visible: boolean; type: 'success' | 'error' | 'warning' | 'info'; title: string; message: string }>({ visible: false, type: 'info', title: '', message: '' });
  const { mutateAsync: placeOrder } = usePlaceFoodOrder();
  const { mutateAsync: preApply } = usePreApplyCoupon();

  const itemTotal = cartItems.reduce(
    (sum, item) => sum + (parseFloat(item.itemRate) || 0) * item.quantity,
    0,
  );
  const gst = itemTotal * GST_RATE;
  const handlingCharge = itemTotal * HANDLING_BASE + itemTotal * HANDLING_BASE * GST_RATE;
  const codCharge = 0;
  const totalAmount = customRound(itemTotal - discountAmount + gst + handlingCharge + codCharge);

  const hotelId = user?.hotelId || '';
  const userId = user?.id || '';

  const { data: couponData, isLoading: couponsLoading } = useCouponList(
    hotelId,
    userId,
    Math.round(itemTotal * 100) / 100,
  );

  const eligibleCoupons: Coupon[] = couponData?.eligibleCoupons ?? [];
  const failureReasons: CouponFailureReason[] = couponData?.failureReasons ?? [];

  useEffect(() => {
    if (appliedCoupon && minOrderAmount > 0 && itemTotal < minOrderAmount) {
      handleRemoveCoupon();
    }
  }, [itemTotal, appliedCoupon, minOrderAmount]);

  const handleApplyCoupon = useCallback(async (code?: string) => {
    const couponCode = (code || couponInput).trim().toUpperCase();
    if (!couponCode) {
      setCouponError('Enter a coupon code');
      return;
    }
    if (!hotelId) {
      setCouponError('Hotel info not available');
      return;
    }
    setIsApplying(true);
    setCouponError('');
    try {
      const result = await preApply({ couponCode, hotelId, orderAmount: Math.round(itemTotal * 100) / 100 });
      if (result) {
        setAppliedCoupon(result.couponCode || couponCode);
        setDiscountAmount(result.discount || 0);
        setMinOrderAmount(result.minOrderAmount || 0);
        setCouponInput('');
      }
    } catch (error: any) {
      setCouponError(error?.message || 'Failed to apply coupon');
      setAppliedCoupon(null);
      setDiscountAmount(0);
      setMinOrderAmount(0);
    } finally {
      setIsApplying(false);
    }
  }, [couponInput, hotelId, itemTotal, preApply]);

  const handleRemoveCoupon = useCallback(() => {
    setCouponInput('');
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setMinOrderAmount(0);
    setCouponError('');
  }, []);

  const formatDate = (date: Date) => {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}-${m}-${y}`;
  };

  const handlePlaceOrder = async () => {
    if (!roomNo.trim()) {
      setAlertModal({ visible: true, type: 'warning', title: 'Missing info', message: 'Please enter a room number.' });
      return;
    }

    if (!mobileNumber.trim() || mobileNumber.trim().length < 10) {
      setAlertModal({ visible: true, type: 'warning', title: 'Missing info', message: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const orderShortId = user?.shortId || '';
    if (!orderShortId) {
      setAlertModal({ visible: true, type: 'error', title: 'Error', message: 'Unable to identify hotel. Please log in again.' });
      return;
    }

    setIsPlacing(true);
    try {
      const orderItems = cartItems.map((item) => {
        const payload: {
          variantId?: string;
          itemId: string;
          itemCode: string;
          itemQty: number;
          itemRate: number;
        } = {
          itemId: item.baseItemId || item.itemId.split('::')[0],
          itemCode: item.itemCode,
          itemQty: item.quantity,
          itemRate: parseFloat(item.itemRate) || 0,
        };
        if (item.selectedVariantId) {
          payload.variantId = item.selectedVariantId;
        }
        return payload;
      });

      const result = await placeOrder({
        orderItems,
        lunchItem: cartItems.map((item) => item.itemCode),
        lunchQty: cartItems.map((item) => item.quantity),
        lunchRate: cartItems.map((item) => parseFloat(item.itemRate) || 0),
        orderDate: formatDate(new Date()),
        roomNo: roomNo.trim(),
        guestPhone: mobileNumber.trim(),
        foodDesc: specialInstruction.trim(),
        totalAmount,
        gst,
        handlingCharge,
        codCharge,
        shortId: orderShortId,
        staffId: user?.staffId || '',
        orderBy: 'GUEST',
        orderFor: 'room',
        orderType: 'COD',
        couponCode: appliedCoupon || '',
        discount: discountAmount,
      });

      if (result.statusCode === '200' || result.statusCode === '201' || result.statusCode === '1004') {
        setAlertModal({
          visible: true,
          type: 'success',
          title: 'Order Placed!',
          message: `Your order has been placed successfully.\nOrder ID: ${result.data?.orderId || ''}`,
        });
      } else {
        setAlertModal({ visible: true, type: 'error', title: 'Order Failed', message: result.statusMsg || 'Something went wrong. Please try again.' });
      }
    } catch (error) {
      setAlertModal({ visible: true, type: 'error', title: 'Error', message: 'Failed to place order. Please try again.' });
    } finally {
      setIsPlacing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setIsOrderFormOpen(false)} style={styles.headerBtn}>
            <IconSymbol name="chevron.right" size={24} color={cardTextColor} />
          </TouchableOpacity>
          <ThemedText style={styles.headerTitle}>Your Cart</ThemedText>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyWrap}>
          <View style={[styles.emptyCircle, { backgroundColor: cardColor }]}>
            <IconSymbol name="bag" size={40} color={mutedTextColor} />
          </View>
          <ThemedText style={[styles.emptyTitle, { color: cardTextColor }]}>Your cart is empty</ThemedText>
          <ThemedText style={styles.emptySub}>Add items from the menu to get started</ThemedText>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => setIsOrderFormOpen(false)}
          >
            <ThemedText style={styles.emptyBtnText}>Browse Menu</ThemedText>
          </TouchableOpacity>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setIsOrderFormOpen(false)} style={styles.headerBtn}>
          <IconSymbol name="chevron.right" size={24} color={cardTextColor} />
        </TouchableOpacity>
        <ThemedText style={styles.headerTitle}>Your Cart</ThemedText>
        <TouchableOpacity onPress={clearCart} style={styles.headerBtn}>
          <IconSymbol name="trash" size={20} color="#E53935" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.itemsSection}>
          {cartItems.map((item) => {
            const imageUrl = item.foodPhoto && item.foodPhoto.length > 0 ? item.foodPhoto.find((url) => url && url.trim()) : null;
            return (
              <View key={item.itemId} style={[styles.cartItem, { borderColor, backgroundColor: cardColor }]}>
                {imageUrl && (
                  <Image source={{ uri: imageUrl }} style={styles.cartItemImage} resizeMode="cover" />
                )}
                <View style={[styles.cartItemInfo, !imageUrl && { marginLeft: 0 }]}>
                  <ThemedText style={[styles.cartItemName, { color: cardTextColor }]} numberOfLines={2}>
                    {item.itemName}
                    {item.selectedPortionName ? ` (${item.selectedPortionName})` : ''}
                  </ThemedText>
                  <ThemedText style={styles.cartItemPrice}>
                    ₹{(parseFloat(item.itemRate) * item.quantity).toLocaleString('en-IN')}
                  </ThemedText>
                </View>
                <View style={styles.cartItemActions}>
                  <View style={styles.qtyControl}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => decrementQuantity(item.itemId)}
                    >
                      <ThemedText style={styles.qtyBtnLabel}>-</ThemedText>
                    </TouchableOpacity>
                    <ThemedText style={styles.qtyLabel}>{item.quantity}</ThemedText>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => {
                        if (item.selectedVariantId) {
                          const orig = { ...item, itemId: item.baseItemId || item.itemId };
                          addToCart(orig, {
                            variantId: item.selectedVariantId || '',
                            itemId: item.baseItemId || item.itemId,
                            portionName: item.selectedPortionName || '',
                            price: item.selectedVariantPrice || parseFloat(item.itemRate),
                            active: true,
                          });
                        } else {
                          addToCart(item);
                        }
                      }}
                    >
                      <ThemedText style={styles.qtyBtnLabel}>+</ThemedText>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity onPress={() => removeFromCart(item.itemId)} style={styles.removeBtn}>
                    <IconSymbol name="trash" size={16} color="#E53935" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.formSection}>
          <ThemedText style={styles.sectionTitle}>Order Details</ThemedText>
          <View style={[styles.inputCard, { borderColor, backgroundColor: cardColor }]}>
            <ThemedText style={[styles.inputLabel, { color: mutedTextColor }]}>Room Number *</ThemedText>
            <TextInput
              style={[styles.textInput, { color: cardTextColor }]}
              placeholder="Enter room number"
              placeholderTextColor={placeholderColor}
              value={roomNo}
              onChangeText={setRoomNo}
              keyboardType="number-pad"
            />
          </View>

          <View style={[styles.inputCard, { borderColor, backgroundColor: cardColor }]}>
            <ThemedText style={[styles.inputLabel, { color: mutedTextColor }]}>Mobile Number *</ThemedText>
            <TextInput
              style={[styles.textInput, { color: cardTextColor }]}
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor={placeholderColor}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <View style={[styles.inputCard, { borderColor, backgroundColor: cardColor }]}>
            <ThemedText style={[styles.inputLabel, { color: mutedTextColor }]}>Special Instructions</ThemedText>
            <TextInput
              style={[styles.textInput, { color: cardTextColor }]}
              placeholder="Any special requests..."
              placeholderTextColor={placeholderColor}
              value={specialInstruction}
              onChangeText={setSpecialInstruction}
              multiline
            />
          </View>
        </View>

        <View style={[styles.couponSection, { borderColor }]}>
          <View style={styles.couponHeaderRow}>
            <IconSymbol name="ticket" size={20} color={ORANGE} />
            <ThemedText style={styles.couponHeaderTitle}>
              {appliedCoupon ? `Coupon: ${appliedCoupon}` : 'Available Coupons'}
            </ThemedText>
          </View>

          {appliedCoupon && (
            <View style={[styles.appliedCoupon, { backgroundColor: '#13a86118', borderColor: '#13a861' }]}>
              <View style={styles.couponAppliedRow}>
                <ThemedText style={styles.couponAppliedCode}>{appliedCoupon}</ThemedText>
                <ThemedText style={styles.couponAppliedDiscount}>-₹{discountAmount}</ThemedText>
              </View>
              <TouchableOpacity onPress={handleRemoveCoupon} activeOpacity={0.7}>
                <ThemedText style={styles.couponRemove}>Remove</ThemedText>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.couponListContainer}>
            {couponsLoading && !eligibleCoupons.length && !failureReasons.length ? (
              <ActivityIndicator size="small" color={ORANGE} style={styles.couponLoader} />
            ) : eligibleCoupons.length === 0 && failureReasons.length === 0 ? (
              <ThemedText style={styles.noCouponsText}>No coupons available</ThemedText>
            ) : (
              <>
                {eligibleCoupons.length > 0 && (
                  <View style={styles.couponGroup}>
                    <ThemedText style={styles.couponGroupTitle}>Available Coupons</ThemedText>
                    {eligibleCoupons.map((coupon) => (
                      <TouchableOpacity
                        key={coupon.couponId || coupon.couponCode}
                        style={[styles.couponCard, appliedCoupon === coupon.couponCode && styles.couponCardActive, { borderColor }]}
                        onPress={() => handleApplyCoupon(coupon.couponCode)}
                        disabled={isApplying || !!appliedCoupon}
                        activeOpacity={0.7}
                      >
                        <View style={styles.couponCardLeft}>
                          <ThemedText style={styles.couponCardCode}>{coupon.couponCode}</ThemedText>
                          <ThemedText style={styles.couponCardDesc}>{coupon.couponDescription}</ThemedText>
                        </View>
                        <View style={styles.couponCardRight}>
                          {appliedCoupon === coupon.couponCode ? (
                            <View style={styles.appliedBadgeWrap}>
                              <ThemedText style={styles.couponAppliedBadge}>Applied</ThemedText>
                            </View>
                          ) : (
                            <ThemedText style={styles.couponApplyBadgeText}>
                              {coupon.discountType === 'PERCENTAGE'
                                ? `${coupon.discountValue}% OFF`
                                : `₹${coupon.discountValue} OFF`}
                            </ThemedText>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {failureReasons.length > 0 && (
                  <View style={styles.couponGroup}>
                    <ThemedText style={styles.couponGroupTitle}>Locked Coupons</ThemedText>
                    {failureReasons.map((coupon) => (
                      <View
                        key={coupon.couponId || coupon.couponCode}
                        style={[styles.couponCard, styles.couponCardLocked, { borderColor }]}
                      >
                        <View style={styles.couponCardLeft}>
                          <ThemedText style={styles.couponCardCodeLocked}>{coupon.couponCode}</ThemedText>
                          <ThemedText style={styles.couponCardDescLocked}>{coupon.couponDescription}</ThemedText>
                          <ThemedText style={styles.couponCardReason}>
                            Add ₹{Math.ceil(coupon.amountNeeded)} more to unlock
                          </ThemedText>
                        </View>
                        <View style={styles.couponCardRight}>
                          <ThemedText style={styles.couponLockedBadge}>
                            {coupon.discountType === 'PERCENTAGE'
                              ? `${coupon.discountValue}% OFF`
                              : `₹${coupon.discountValue} OFF`}
                          </ThemedText>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}

            <View style={styles.couponDivider}>
              <View style={[styles.couponDividerLine, { backgroundColor: borderColor }]} />
              <ThemedText style={styles.couponDividerText}>or enter code</ThemedText>
              <View style={[styles.couponDividerLine, { backgroundColor: borderColor }]} />
            </View>

            <View style={styles.couponRow}>
              <TextInput
                style={[styles.couponInput, { borderColor, color: cardTextColor }]}
                placeholder="Enter coupon code"
                placeholderTextColor={placeholderColor}
                value={couponInput}
                onChangeText={(text) => { setCouponInput(text.toUpperCase()); setCouponError(''); }}
                autoCapitalize="characters"
                maxLength={20}
                editable={!isApplying}
              />
              <TouchableOpacity
                style={[styles.couponApplyBtn, { opacity: isApplying ? 0.6 : 1 }]}
                onPress={() => handleApplyCoupon()}
                disabled={isApplying}
                activeOpacity={0.8}
              >
                {isApplying ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <ThemedText style={styles.couponApplyBtnText}>Apply</ThemedText>
                )}
              </TouchableOpacity>
            </View>
            {couponError ? <ThemedText style={styles.couponError}>{couponError}</ThemedText> : null}
          </View>
        </View>

        <View style={[styles.billSection, { backgroundColor: cardColor }]}>
          <ThemedText style={styles.sectionTitle}>Bill Summary</ThemedText>
          <View style={styles.billRow}>
            <ThemedText style={styles.billLabel}>Item Total</ThemedText>
            <ThemedText style={styles.billValue}>₹{itemTotal.toLocaleString('en-IN')}</ThemedText>
          </View>
          <View style={styles.billRow}>
            <ThemedText style={styles.billLabel}>GST (5%)</ThemedText>
<ThemedText style={styles.billValue}>₹{gst.toFixed(2)}</ThemedText>
              </View>
              <View style={styles.billRow}>
                <ThemedText style={styles.billLabel}>Handling Charge (2.1%)</ThemedText>
                <ThemedText style={styles.billValue}>₹{handlingCharge.toFixed(2)}</ThemedText>
          </View>
          {discountAmount > 0 && (
            <View style={styles.billRow}>
              <ThemedText style={styles.billLabel}>Coupon Discount ({appliedCoupon})</ThemedText>
              <ThemedText style={[styles.billValue, { color: '#13a861' }]}>-₹{discountAmount}</ThemedText>
            </View>
          )}
          <View style={[styles.billTotalRow, { borderColor }]}>
            <ThemedText style={styles.billTotalLabel}>Total</ThemedText>
            <ThemedText style={styles.billTotalValue}>₹{totalAmount.toLocaleString('en-IN')}</ThemedText>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.placeBtn, { opacity: isPlacing ? 0.7 : 1 }]}
          onPress={handlePlaceOrder}
          disabled={isPlacing}
          activeOpacity={0.8}
        >
          {isPlacing ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <ThemedText style={styles.placeBtnText}>
              Place Order - ₹{totalAmount.toLocaleString('en-IN')}
            </ThemedText>
          )}
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>

      <AlertModal
        visible={alertModal.visible}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
        buttons={
          alertModal.type === 'success'
            ? [{ text: 'OK', style: 'default', onPress: () => { clearCart(); setIsOrderFormOpen(false); } }]
            : undefined
        }
        onClose={() => setAlertModal({ visible: false, type: 'info', title: '', message: '' })}
      />
    </ThemedView>
  );
}

const ORANGE = '#FF6B35';

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 60, paddingBottom: 12, paddingHorizontal: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { fontSize: 22, fontWeight: '800' },
  headerBtn: { padding: 4 },

  scroll: { paddingHorizontal: 16 },

  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyCircle: {
    width: 80, height: 80, borderRadius: 40,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  emptySub: { fontSize: 14, opacity: 0.5, textAlign: 'center', marginBottom: 24 },
  emptyBtn: {
    backgroundColor: ORANGE, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12,
  },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  itemsSection: { marginBottom: 16 },
  cartItem: {
    flexDirection: 'row', borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10,
    alignItems: 'center',
  },
  cartItemImage: { width: 60, height: 60, borderRadius: 10, marginRight: 12 },
  cartItemInfo: { flex: 1, marginLeft: 4 },
  cartItemName: { fontSize: 14, fontWeight: '600', lineHeight: 18 },
  cartItemPrice: { fontSize: 15, fontWeight: '700', color: ORANGE, marginTop: 4 },
  cartItemActions: { alignItems: 'center', gap: 6 },
  qtyControl: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: ORANGE,
    borderRadius: 8, paddingHorizontal: 2, gap: 0,
  },
  qtyBtn: { paddingHorizontal: 10, paddingVertical: 4 },
  qtyBtnLabel: { color: '#fff', fontSize: 16, fontWeight: '700' },
  qtyLabel: { color: '#fff', fontSize: 14, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  removeBtn: { padding: 6 },

  formSection: { marginBottom: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: 12 },
  inputCard: {
    borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10,
  },
  inputLabel: { fontSize: 12, marginBottom: 6, fontWeight: '500' },
  textInput: { fontSize: 16, paddingVertical: 2 },

  couponSection: {
    marginBottom: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    borderStyle: 'dashed',
  },
  couponHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  couponHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  couponListContainer: {
    marginTop: 12,
  },
  couponGroup: {
    marginBottom: 12,
  },
  couponGroupTitle: {
    fontSize: 13,
    fontWeight: '700',
    opacity: 0.7,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  couponCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  couponCardActive: {
    borderColor: '#13a861',
    borderWidth: 2,
  },
  couponCardLocked: {
    opacity: 0.55,
  },
  couponCardLeft: {
    flex: 1,
    marginRight: 8,
  },
  couponCardRight: {
    alignItems: 'flex-end',
  },
  couponCardCode: {
    fontSize: 14,
    fontWeight: '800',
    color: ORANGE,
    letterSpacing: 0.5,
  },
  couponCardCodeLocked: {
    fontSize: 14,
    fontWeight: '800',
    opacity: 0.5,
    letterSpacing: 0.5,
  },
  couponCardDesc: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  couponCardDescLocked: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  couponCardReason: {
    fontSize: 11,
    color: ORANGE,
    fontWeight: '600',
    marginTop: 4,
  },
  couponAppliedBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  appliedBadgeWrap: {
    backgroundColor: '#13a861',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  couponApplyBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: ORANGE,
  },
  couponLockedBadge: {
    fontSize: 12,
    fontWeight: '700',
    opacity: 0.5,
  },
  noCouponsText: {
    fontSize: 14,
    opacity: 0.5,
    textAlign: 'center',
    paddingVertical: 12,
  },
  couponLoader: {
    marginVertical: 16,
  },
  couponDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 8,
  },
  couponDividerLine: {
    flex: 1,
    height: 1,
  },
  couponDividerText: {
    fontSize: 12,
    opacity: 0.5,
  },
  couponRow: {
    flexDirection: 'row',
    gap: 8,
  },
  couponInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 1,
  },
  couponApplyBtn: {
    backgroundColor: ORANGE,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  couponApplyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  appliedCoupon: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    borderStyle: 'solid',
  },
  couponAppliedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  couponAppliedCode: {
    fontSize: 15,
    fontWeight: '800',
    color: '#13a861',
  },
  couponAppliedDiscount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#13a861',
  },
  couponRemove: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E53935',
  },
  couponError: {
    fontSize: 12,
    color: '#E53935',
    marginTop: 6,
    fontWeight: '600',
  },

  billSection: { marginBottom: 16, borderRadius: 14, padding: 16 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  billLabel: { fontSize: 14, opacity: 0.6 },
  billValue: { fontSize: 14, fontWeight: '500' },
  billTotalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, marginTop: 8, paddingTop: 14 },
  billTotalLabel: { fontSize: 16, fontWeight: '800' },
  billTotalValue: { fontSize: 22, fontWeight: '800', color: ORANGE },

  placeBtn: {
    backgroundColor: '#FFD700', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  placeBtnText: { color: '#000', fontWeight: '800', fontSize: 16 },
});