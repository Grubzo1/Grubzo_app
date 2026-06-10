import { useMutation, useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sendOtp, validateOtp } from './auth';
import { getWalletSummary, getWalletTransactions } from './wallet';
import { getStaffOrders, getAllStaffOrders, getEarningProjections, getCommission, getStaffList, type StaffMember } from './orders';
import { getFoodItemList, getKitchenSettings, placeFoodOrder } from './food-menu';
import type { PlaceOrderPayload } from './food-menu';
import { getCouponList, preApplyCoupon } from './coupons';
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

export function useAllStaffOrders() {
  return useQuery({
    queryKey: ['allStaffOrders'],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getAllStaffOrders();
      return res.data ?? null;
    },
  });
}

export function useEarningProjections(amount: number) {
  return useQuery({
    queryKey: ['earningProjections', amount],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getEarningProjections(amount);
      return res.data ?? null;
    },
    enabled: amount > 0,
  });
}

export function useStaffList() {
  return useQuery({
    queryKey: ['staffList'],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getStaffList();
      return res.data ?? null;
    },
  });
}

export function useCurrentCommission(staffId?: string) {
  return useQuery({
    queryKey: ['currentCommission', staffId],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getCommission(0, staffId);
      return res.data ?? null;
    },
    refetchOnWindowFocus: true,
  });
}

export function useCommissionCalculation(amount: number, staffId?: string) {
  return useQuery({
    queryKey: ['commissionCalculation', amount, staffId],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const res = await getCommission(amount, staffId);
      return res.data ?? null;
    },
    enabled: amount > 0,
  });
}

export interface StaffCommission {
  staff: StaffMember;
  commission: CommissionData | null;
}

import type { CommissionData } from './orders';

export function useStaffCommissionList() {
  return useQuery({
    queryKey: ['staffCommissionList'],
    queryFn: async () => {
      const authenticated = await isAuthenticated();
      if (!authenticated) return null;
      const staffRes = await getStaffList();
      const staffList = staffRes.data ?? [];
      const results: StaffCommission[] = await Promise.all(
        staffList.map(async (staff) => {
          const commRes = await getCommission(0, staff.id);
          return { staff, commission: commRes.data ?? null };
        })
      );
      return results;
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

export function useCouponList(hotelId: string, userId: string, orderAmount: number) {
  return useQuery({
    queryKey: ['couponList', hotelId, userId, orderAmount],
    queryFn: async () => {
      const res = await getCouponList(hotelId, userId, orderAmount);
      return res.data ?? { eligibleCoupons: [], failureReasons: [] };
    },
    enabled: !!hotelId && !!userId && orderAmount > 0,
  });
}

export function usePreApplyCoupon() {
  return useMutation({
    mutationFn: async ({ couponCode, hotelId, orderAmount }: { couponCode: string; hotelId: string; orderAmount: number }) => {
      const res = await preApplyCoupon(couponCode, hotelId, orderAmount);
      return res.data;
    },
  });
}