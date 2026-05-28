import { useState } from 'react';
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
import { usePlaceFoodOrder } from '@/api/hooks';
import { useCartStore } from '@/store/cart';

const ORANGE = '#FF6B35';
const GST_RATE = 0.05;
const COD_HANDLING_RATE = 0.021;

export default function CartScreen() {
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const backgroundColor = useThemeColor({}, 'background');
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
  const [alertModal, setAlertModal] = useState<{ visible: boolean; type: 'success' | 'error' | 'warning' | 'info'; title: string; message: string }>({ visible: false, type: 'info', title: '', message: '' });
  const { mutateAsync: placeOrder } = usePlaceFoodOrder();

  const itemTotal = cartItems.reduce(
    (sum, item) => sum + (parseFloat(item.itemRate) || 0) * item.quantity,
    0,
  );
  const gst = Math.round(itemTotal * GST_RATE * 100) / 100;
  const handlingCharge = Math.round(itemTotal * COD_HANDLING_RATE * 100) / 100;
  const codCharge = 0;
  const totalAmount = Math.round((itemTotal + gst + handlingCharge + codCharge) * 100) / 100;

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
        orderBy: 'GUEST',
        orderFor: 'room',
        orderType: 'COD',
        couponCode: '',
        discount: 0,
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
            const imageUrl = item.foodPhoto && item.foodPhoto.length > 0 ? item.foodPhoto[0] : null;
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
                  {item.selectedPortionName && !item.itemName.includes(item.selectedPortionName) && null}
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
                      <ThemedText style={styles.qtyBtnLabel}>−</ThemedText>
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

        <View style={[styles.billSection, { backgroundColor: cardColor }]}>
          <ThemedText style={styles.sectionTitle}>Bill Summary</ThemedText>
          <View style={styles.billRow}>
            <ThemedText style={styles.billLabel}>Item Total</ThemedText>
            <ThemedText style={styles.billValue}>₹{itemTotal.toLocaleString('en-IN')}</ThemedText>
          </View>
          <View style={styles.billRow}>
            <ThemedText style={styles.billLabel}>GST (5%)</ThemedText>
            <ThemedText style={styles.billValue}>₹{gst.toLocaleString('en-IN')}</ThemedText>
          </View>
          <View style={styles.billRow}>
            <ThemedText style={styles.billLabel}>
              Service Charge (2.1%)
            </ThemedText>
            <ThemedText style={styles.billValue}>₹{handlingCharge.toLocaleString('en-IN')}</ThemedText>
          </View>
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
              Place Order • ₹{totalAmount.toLocaleString('en-IN')}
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
  cartItemVariant: { fontSize: 12, color: ORANGE, fontWeight: '500', marginTop: 2 },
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
    borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10, backgroundColor: undefined,
  },
  inputLabel: { fontSize: 12, marginBottom: 6, fontWeight: '500' },
  textInput: { fontSize: 16, paddingVertical: 2 },
  multilineInput: { minHeight: 64, textAlignVertical: 'top' },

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