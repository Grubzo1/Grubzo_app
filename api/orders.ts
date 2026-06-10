import { getAuthHeaders } from './auth';

const API_BASE = 'https://app.grubzo.in/usr';

export interface OrderItem {
  foItemId: string;
  foodOrderId: string;
  userId: string;
  orderFor: string;
  bookingId?: string;
  orderCharge?: string;
  orderType: string;
  itemCode: string;
  itemId?: string | null;
  itemName: string;
  itemQty: string;
  modifiedItemQty?: string | null;
  itemRate: string;
  itemNetAmount: string;
  itemStatus?: string | null;
  orderDate?: string;
  orderStatus?: string;
  createdDate: string;
  updatedDate: string;
  variantId?: string | null;
  category?: string | null;
  kitchenCost?: string | null;
  itemSummary?: string | null;
}

export interface Order {
  orderId: string;
  userId?: string;
  roomNo?: string;
  bookingId?: string;
  orderCharge?: string;
  guestPhone?: string | null;
  orderDate?: string;
  subAmount?: string;
  gstAmount?: string;
  gst?: string | null;
  totalAmount?: string | number;
  orderTotalAmount?: number;
  handlingCharge?: string | null;
  codCharge?: string | null;
  orderStatus?: string;
  staffId?: string;
  staffName?: string | null;
  orderRemark?: string;
  foodDesc?: string;
  orderTrackingUrl?: string | null;
  createdDate?: string;
  updatedDate?: string;
  orderType?: string;
  paymentMode?: string | null;
  paymentStatus?: string | null;
  paymentCashAmount?: number | null;
  paymentUpiAmount?: number | null;
  orderFor?: string;
  orderAmount?: number;
  commission?: number;
  orderItems?: OrderItem[];
  items?: OrderItem[];
  kitchenAssignmentStatus?: string;
  hotelIncentiveCredit?: string | null;
  discount?: string | null;
  deliveredDate?: string | null;
  isValid?: boolean;
}

export interface PaginatedOrders {
  content: Order[];
  totalPages: number;
  totalElements: number;
  last: boolean;
  first: boolean;
  number: number;
  size: number;
  empty: boolean;
}

export interface ApiResponse<T> {
  statusCode: string;
  statusMsg: string;
  statusRemark?: string | null;
  data: T;
}

export type DateFilter = 'today' | 'yesterday' | 'last7days' | 'last15days' | 'last30days' | 'custom';

export interface OrdersParams {
  page?: number;
  size?: number;
  dateFilter?: DateFilter;
  startDate?: string;
  endDate?: string;
  staffId?: string;
}

function getFilterDates(filter: DateFilter): { startDate: string; endDate: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (filter) {
    case 'today': {
      const start = today.toISOString().split('T')[0];
      const end = today.toISOString().split('T')[0];
      return { startDate: start, endDate: end };
    }
    case 'yesterday': {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      const d = y.toISOString().split('T')[0];
      return { startDate: d, endDate: d };
    }
    case 'last7days': {
      const end = today.toISOString().split('T')[0];
      const s = new Date(today);
      s.setDate(s.getDate() - 6);
      return { startDate: s.toISOString().split('T')[0], endDate: end };
    }
    case 'last15days': {
      const end = today.toISOString().split('T')[0];
      const s = new Date(today);
      s.setDate(s.getDate() - 14);
      return { startDate: s.toISOString().split('T')[0], endDate: end };
    }
    case 'last30days': {
      const end = today.toISOString().split('T')[0];
      const s = new Date(today);
      s.setDate(s.getDate() - 29);
      return { startDate: s.toISOString().split('T')[0], endDate: end };
    }
    default:
      return { startDate: '', endDate: '' };
  }
}

export interface StaffMember {
  id: string;
  phone: string;
  userType: string;
  hotelId: string;
  firstName: string;
  lastName: string;
  userStatus: string;
  active: boolean;
}

export async function getStaffList(): Promise<ApiResponse<StaffMember[]>> {
  const headers = await getAuthHeaders();
  const url = `${API_BASE}/staff/list`;

  // console.log('[getStaffList] Request:', url);
  try {
    const response = await fetch(url, { headers });
    const text = await response.text();
    // console.log('[getStaffList] Response status:', response.status, 'body:', text.substring(0, 2000));
    return JSON.parse(text);
  } catch (error) {
    return {
      statusCode: '500',
      statusMsg: 'Request failed',
      data: [],
    };
  }
}

export async function getStaffOrders(params: OrdersParams = {}): Promise<ApiResponse<PaginatedOrders>> {
  const { page = 0, size = 10, dateFilter, startDate, endDate, staffId } = params;
  const headers = await getAuthHeaders();

  let query = `page=${page}&size=${size}`;

  if (staffId) {
    query += `&staffId=${staffId}`;
  }

  if (dateFilter && dateFilter !== 'custom') {
    query += `&dateFilter=${dateFilter}`;
  } else if (startDate && endDate) {
    query += `&startDate=${startDate}&endDate=${endDate}`;
  }

  const url = `${API_BASE}/staff/orders?${query}`;

  // console.log('[getStaffOrders] Request:', url);
  try {
    const response = await fetch(url, { headers });
    const text = await response.text();
    // console.log('[getStaffOrders] Response status:', response.status, 'body:', text.substring(0, 3000));
    return JSON.parse(text);
  } catch (error) {
    // console.error('[getStaffOrders] Error:', error);
    return {
      statusCode: '500',
      statusMsg: 'Request failed',
      data: {
        content: [],
        totalPages: 0,
        totalElements: 0,
        last: true,
        first: true,
        number: 0,
        size,
        empty: true,
      },
    };
  }
}

export async function getAllStaffOrders(): Promise<ApiResponse<PaginatedOrders>> {
  const headers = await getAuthHeaders();
  const url = `${API_BASE}/staff/orders/all`;

  // console.log('[getAllStaffOrders] Request:', url);
  try {
    const response = await fetch(url, { headers });
    const text = await response.text();
    // console.log('[getAllStaffOrders] Response status:', response.status, 'body:', text.substring(0, 3000));
    return JSON.parse(text);
  } catch (error) {
    // console.error('[getAllStaffOrders] Error:', error);
    return {
      statusCode: '500',
      statusMsg: 'Request failed',
      data: {
        content: [],
        totalPages: 0,
        totalElements: 0,
        last: true,
        first: true,
        number: 0,
        size: 500,
        empty: true,
      },
    };
  }
}

export interface EarningProjection {
  ordersCount: number;
  orderAmount: number;
  potentialEarning: number;
}

export interface EarningProjectionsData {
  projections: EarningProjection[];
}

export async function getEarningProjections(amount: number): Promise<ApiResponse<EarningProjectionsData>> {
  const headers = await getAuthHeaders();
  const url = `${API_BASE}/staff/earning/projections?amount=${amount}`;

  // console.log('[getEarningProjections] Request:', url);
  try {
    const response = await fetch(url, { headers });
    const text = await response.text();
    // console.log('[getEarningProjections] Response status:', response.status, 'body:', text.substring(0, 2000));
    return JSON.parse(text);
  } catch (error) {
    return {
      statusCode: '500',
      statusMsg: 'Request failed',
      data: { projections: [] },
    };
  }
}

export interface CommissionCurrent {
  today: number;
  week: number;
  month: number;
}

export interface CommissionData {
  currentCommission: CommissionCurrent;
  orderAmtComm: number;
  orderAmtLeftOver: number;
  perDayBonus: number;
  perWeekBonus: number;
  totalCommission: number;
}

export async function getCommission(amount: number = 0, staffId?: string): Promise<ApiResponse<CommissionData>> {
  const headers = await getAuthHeaders();
  let url = `${API_BASE}/staff/get/commission?amount=${amount}`;
  if (staffId) {
    url += `&staffId=${staffId}`;
  }

  // console.log('[getCommission] Request:', url);
  try {
    const response = await fetch(url, { headers });
    const text = await response.text();
    // console.log('[getCommission] Response status:', response.status, 'body:', text.substring(0, 2000));
    return JSON.parse(text);
  } catch (error) {
    return {
      statusCode: '500',
      statusMsg: 'Request failed',
      data: {
        currentCommission: { today: 0, week: 0, month: 0 },
        orderAmtComm: 0,
        orderAmtLeftOver: 0,
        perDayBonus: 0,
        perWeekBonus: 0,
        totalCommission: 0,
      },
    };
  }
}