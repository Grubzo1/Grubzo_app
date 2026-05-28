import { create } from 'zustand';
import type { FoodItemEntity, FoodItemVariant } from '@/api/food-menu';

export interface CartItem extends FoodItemEntity {
  quantity: number;
  baseItemId?: string;
  selectedVariantId?: string;
  selectedPortionName?: string;
  selectedVariantPrice?: number;
}

interface CartState {
  cartItems: CartItem[];
  roomNo: string;
  specialInstruction: string;
  mobileNumber: string;
  shortId: string;
  isOrderFormOpen: boolean;
  setRoomNo: (roomNo: string) => void;
  setSpecialInstruction: (instruction: string) => void;
  setMobileNumber: (mobileNumber: string) => void;
  setShortId: (shortId: string) => void;
  setIsOrderFormOpen: (isOpen: boolean) => void;
  addToCart: (item: FoodItemEntity, variant?: FoodItemVariant) => void;
  decrementQuantity: (itemId: string) => void;
  removeFromCart: (itemId: string) => void;
  getTotalItems: () => number;
  getTotalAmount: () => number;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  cartItems: [],
  roomNo: '',
  specialInstruction: '',
  mobileNumber: '',
  shortId: '',
  isOrderFormOpen: false,

  setRoomNo: (roomNo) => set({ roomNo }),
  setSpecialInstruction: (specialInstruction) => set({ specialInstruction }),
  setMobileNumber: (mobileNumber) => set({ mobileNumber }),
  setShortId: (shortId) => set({ shortId }),
  setIsOrderFormOpen: (isOrderFormOpen) => set({ isOrderFormOpen }),

  addToCart: (item, variant) => {
    const cartItemId = variant
      ? `${item.itemId}::${variant.variantId}`
      : item.itemId;
    const { cartItems } = get();
    const existing = cartItems.find((c) => c.itemId === cartItemId);
    if (existing) {
      set({
        cartItems: cartItems.map((c) =>
          c.itemId === cartItemId ? { ...c, quantity: c.quantity + 1 } : c,
        ),
      });
    } else {
      set({
        cartItems: [
          ...cartItems,
          {
            ...item,
            itemId: cartItemId,
            itemRate: variant ? String(variant.price) : item.itemRate,
            baseItemId: item.itemId,
            selectedVariantId: variant?.variantId,
            selectedPortionName: variant?.portionName,
            selectedVariantPrice: variant?.price,
            quantity: 1,
          },
        ],
      });
    }
  },

  decrementQuantity: (itemId) => {
    const { cartItems } = get();
    const target =
      cartItems.find((c) => c.itemId === itemId) ||
      [...cartItems].reverse().find((c) => c.baseItemId === itemId);
    if (!target) return;
    set({
      cartItems: cartItems
        .map((c) =>
          c.itemId === target.itemId ? { ...c, quantity: c.quantity - 1 } : c,
        )
        .filter((c) => c.quantity > 0),
    });
  },

  removeFromCart: (itemId) => {
    set({ cartItems: get().cartItems.filter((c) => c.itemId !== itemId) });
  },

  getTotalItems: () => {
    return get().cartItems.reduce((sum, item) => sum + item.quantity, 0);
  },

  getTotalAmount: () => {
    return get().cartItems.reduce(
      (sum, item) => sum + (parseFloat(item.itemRate) || 0) * item.quantity,
      0,
    );
  },

  clearCart: () =>
    set({
      cartItems: [],
      roomNo: '',
      specialInstruction: '',
      mobileNumber: '',
      isOrderFormOpen: false,
    }),
}));