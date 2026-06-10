import { getAuthHeaders } from './auth';

const API_BASE = 'https://app.grubzo.in/usr';

export interface Coupon {
  couponId: string;
  couponCode: string;
  couponDescription: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  isActive: boolean;
}

export interface CouponFailureReason {
  couponId: string;
  couponCode: string;
  couponDescription: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  reason: string;
  amountNeeded: number;
}

export interface CouponListResponse {
  statusCode: string;
  statusMsg: string;
  data: {
    eligibleCoupons: Coupon[];
    failureReasons: CouponFailureReason[];
  };
}

export interface PreApplyCouponResponse {
  statusCode: string;
  statusMsg: string;
  data: {
    orderAmount: number;
    discount: number;
    finalOrderAmount: number;
    couponCode: string;
    minOrderAmount: number;
  };
}

export async function getCouponList(
  hotelId: string,
  userId: string,
  orderAmount: number,
): Promise<CouponListResponse> {
  const headers = await getAuthHeaders();
  const url = `${API_BASE}/coupon/all?hotelId=${encodeURIComponent(hotelId)}&userId=${encodeURIComponent(userId)}&orderAmount=${encodeURIComponent(orderAmount)}`;
  // console.log('[getCouponList] Request:', url);
  const response = await fetch(url, { headers });
  const text = await response.text();
  // console.log('[getCouponList] Response status:', response.status, 'body:', text.substring(0, 3000));
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('SESSION_EXPIRED');
    }
    throw new Error(`HTTP ${response.status}: ${text}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid response from server');
  }
}

export async function preApplyCoupon(
  couponCode: string,
  hotelId: string,
  orderAmount: number,
): Promise<PreApplyCouponResponse> {
  const headers = await getAuthHeaders();
  const url = `${API_BASE}/coupon/pre-apply?couponId=${encodeURIComponent(couponCode)}&hotelId=${encodeURIComponent(hotelId)}&orderAmount=${encodeURIComponent(orderAmount)}`;
  // console.log('[preApplyCoupon] Request:', url);
  const response = await fetch(url, { headers });
  const text = await response.text();
  // console.log('[preApplyCoupon] Response status:', response.status, 'body:', text.substring(0, 3000));
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('SESSION_EXPIRED');
    }
    try {
      const data = JSON.parse(text);
      throw new Error(data.statusMsg || `Coupon application failed`);
    } catch (e) {
      if (e instanceof SyntaxError) {
        throw new Error(`HTTP ${response.status}`);
      }
      throw e;
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid response from server');
  }
}