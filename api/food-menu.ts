import { getAuthHeaders } from './auth';

const API_BASE = 'https://app.grubzo.in/usr';

export interface FoodItemEntity {
  foodPhoto: string[];
  isActive: boolean;
  itemCode: string;
  itemDesc: string;
  itemGroup: string;
  itemId: string;
  itemName: string;
  itemRate: string;
  itemStatus: string;
  itemSubType: string;
  itemType: string;
}

export interface FoodItemVariant {
  variantId: string;
  itemId: string;
  portionName: string;
  price: number;
  active: boolean;
}

export interface NewFoodItemEntity {
  foodItem: FoodItemEntity;
  variants: FoodItemVariant[];
}

export interface FoodItemListResponse {
  statusMsg: string;
  statusCode: string;
  statusRemark: string;
  data: NewFoodItemEntity[];
}

export interface KitchenSettingsData {
  id: string;
  name: string | null;
  shortId: string | null;
  morningOnHour: number;
  morningOnMin: number;
  morningOffHour: number;
  morningOffMin: number;
  eveningOnHour: number;
  eveningOnMin: number;
  eveningOffHour: number;
  eveningOffMin: number;
}

export interface KitchenSettingsResponse {
  statusMsg: string;
  statusCode: string;
  statusRemark: string;
  data: KitchenSettingsData;
}

export interface OrderItemPayload {
  variantId?: string;
  itemId: string;
  itemCode: string;
  itemQty: number;
  itemRate: number;
}

export interface PlaceOrderPayload {
  orderItems: OrderItemPayload[];
  lunchItem: string[];
  lunchQty: number[];
  lunchRate: number[];
  orderDate: string;
  roomNo: string;
  guestPhone: string;
  foodDesc: string;
  totalAmount: number;
  gst: number;
  handlingCharge: number;
  codCharge: number;
  shortId: string;
  staffId: string;
  orderBy: string;
  orderFor: string;
  orderType: string;
  couponCode: string;
  discount: number;
}

export interface PlaceOrderResponse {
  statusMsg: string;
  statusCode: string;
  statusRemark: string;
  data: {
    orderId: string;
  };
}

export async function getFoodItemList(userId: string): Promise<FoodItemListResponse> {
  const headers = await getAuthHeaders();
  const requestBody = { itemType: 'LUNCH', userId, isActive: true };
  // console.log('[getFoodItemList] Request:', JSON.stringify({ url: `${API_BASE}/foodItems`, method: 'POST', body: requestBody }));
  try {
    const response = await fetch(`${API_BASE}/foodItems`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });
    // console.log('[getFoodItemList] Response status:', response.status, 'ok:', response.ok);
    const text = await response.text();
    // console.log('[getFoodItemList] Response body:', text.substring(0, 2000));

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('SESSION_EXPIRED');
      }
      throw new Error(`HTTP ${response.status}: ${text}`);
    }

    try {
      const data: FoodItemListResponse = JSON.parse(text);
      return data;
    } catch {
      throw new Error('Invalid response from server');
    }
  } catch (error) {
    // console.error('[getFoodItemList] Error:', error);
    throw error;
  }
}

export async function getKitchenSettings(shortId: string): Promise<KitchenSettingsResponse> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}/kitchen/settings?shortId=${encodeURIComponent(shortId)}`, {
    headers,
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('SESSION_EXPIRED');
    }
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

export async function placeFoodOrder(payload: PlaceOrderPayload): Promise<PlaceOrderResponse> {
  const headers = await getAuthHeaders();
  // console.log('[placeFoodOrder] Request:', JSON.stringify({ url: `${API_BASE}/user/foodOrder/guest`, payload }));
  try {
    const response = await fetch(`${API_BASE}/user/foodOrder/guest`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const text = await response.text();
    // console.log('[placeFoodOrder] Response status:', response.status, 'body:', text.substring(0, 2000));

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('SESSION_EXPIRED');
      }
      throw new Error(`HTTP ${response.status}: ${text}`);
    }

    try {
      const data: PlaceOrderResponse = JSON.parse(text);
      return data;
    } catch {
      throw new Error('Invalid response from server');
    }
  } catch (error) {
    // console.error('[placeFoodOrder] Error:', error);
    throw error;
  }
}

export interface DetailsByShortIdResponse {
  statusMsg: string;
  statusCode: string;
  statusRemark: string;
  data: {
    hotelInfo: {
      htlName: string;
      htlAddress1: string;
      htlCity: string;
      htlMobile: string;
      userId: string;
    };
    personalInfo: {
      userId: string;
      name: string;
      email: string;
      mobileNumber: string;
    };
  };
}

export async function getDetailsByShortId(shortId: string): Promise<DetailsByShortIdResponse> {
  const response = await fetch(`${API_BASE}/user/profile?shortId=${encodeURIComponent(shortId)}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch hotel details: ${response.status}`);
  }
  return response.json();
}