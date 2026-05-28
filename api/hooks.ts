import { useMutation, useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sendOtp, validateOtp } from './auth';
import { getWalletSummary, getWalletTransactions } from './wallet';
import { getStaffOrders } from './orders';
import { getFoodItemList, getKitchenSettings, placeFoodOrder } from './food-menu';
import type { PlaceOrderPayload } from './food-menu';
import type { UserType } from '@/contexts/auth-context';
import type { DateFilter, OrdersParams } from './orders';

async function isAuthenticated(): Promise<boolean> {
  try {
    const token = await AsyncStorage.getItem('token');
    return !!token;
  } catch {
    return false;
  }
}

export function useSendOtp() {
  return useMutation({
    mutationFn: ({ phone, userType }: { phone: string; userType: UserType }) =>
      sendOtp(phone, userType),
  });
}

export function useValidateOtp() {
  return useMutation({
    mutationFn: ({ phone, otp }: { phone: string; otp: string }) =>
      validateOtp(phone, otp),
  });
}

export function useWalletSummary() {
  return useQuery({
    queryKey: ['walletSummary'],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getWalletSummary();
      return res.data ?? null;
    },
    refetchOnWindowFocus: true,
  });
}

export function useWalletTransactions(page: number = 0, size: number = 10) {
  return useQuery({
    queryKey: ['walletTransactions', page, size],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getWalletTransactions(page, size);
      return res.data ?? null;
    },
    refetchOnWindowFocus: true,
  });
}

export function useStaffOrders(params: OrdersParams = {}) {
  return useQuery({
    queryKey: ['staffOrders', params],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getStaffOrders(params);
      return res.data ?? null;
    },
  });
}

export function useFoodItemList(userId: string) {
  return useQuery({
    queryKey: ['foodItems', userId],
    queryFn: async () => {
      const res = await getFoodItemList(userId);
      return res.data ?? [];
    },
    enabled: !!userId,
  });
}

export function useKitchenSettings(shortId: string) {
  return useQuery({
    queryKey: ['kitchenSettings', shortId],
    queryFn: async () => {
      const res = await getKitchenSettings(shortId);
      return res.data ?? null;
    },
    enabled: !!shortId,
  });
}

export function usePlaceFoodOrder() {
  return useMutation({
    mutationFn: async (payload: PlaceOrderPayload) => {
      const res = await placeFoodOrder(payload);
      return res;
    },
  });
}