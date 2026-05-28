import { getAuthHeaders } from './auth';

const API_BASE = 'https://app.grubzo.in/usr';

export interface OrderItem {
  foItemId: string;
  foodOrderId: string;
  userId: string;
  orderFor: string;
  orderType: string;
  itemCode: string;
  itemName: string;
  itemQty: string;
  itemRate: string;
  itemNetAmount: string;
  orderStatus: string;
  createdDate: string;
  updatedDate: string;
}

export interface Order {
  orderId: string;
  orderAmount: number;
  commission: number;
  orderItems: OrderItem[];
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
  data: T;
}

export type DateFilter = 'today' | 'yesterday' | 'last7days' | 'last15days' | 'last30days' | 'custom';

export interface OrdersParams {
  page?: number;
  size?: number;
  dateFilter?: DateFilter;
  startDate?: string;
  endDate?: string;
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

export async function getStaffOrders(params: OrdersParams = {}): Promise<ApiResponse<PaginatedOrders>> {
  const { page = 0, size = 10, dateFilter, startDate, endDate } = params;
  const headers = await getAuthHeaders();

  let query = `page=${page}&size=${size}`;

  if (dateFilter && dateFilter !== 'custom') {
    const dates = getFilterDates(dateFilter);
    if (dates.startDate) {
      query += `&startDate=${dates.startDate}&endDate=${dates.endDate}`;
    }
  } else if (startDate && endDate) {
    query += `&startDate=${startDate}&endDate=${endDate}`;
  }

  const url = `${API_BASE}/staff/orders?${query}`;

  try {
    const response = await fetch(url, { headers });
    const text = await response.text();
    return JSON.parse(text);
  } catch (error) {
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