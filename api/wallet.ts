import { getAuthHeaders } from './auth';

const API_BASE = 'https://app.grubzo.in/usr';

export interface WalletSummary {
  balance: number;
  currency: string;
  totalDebited: number;
  totalCredited: number;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  source: string;
  referenceId: string;
  status: string;
  createdDate: string;
}

export interface PaginatedResponse<T> {
  content: T[];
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

export async function getWalletSummary(): Promise<ApiResponse<WalletSummary>> {
  const headers = await getAuthHeaders();
  try {
    const response = await fetch(`${API_BASE}/app-wallet/summary`, { headers });
    return response.json();
  } catch {
    return { statusCode: '500', statusMsg: 'Request failed', data: { balance: 0, currency: 'INR', totalDebited: 0, totalCredited: 0 } };
  }
}

export async function getWalletTransactions(page: number = 0, size: number = 10): Promise<ApiResponse<PaginatedResponse<WalletTransaction>>> {
  const headers = await getAuthHeaders();
  try {
    const response = await fetch(`${API_BASE}/app-wallet/transactions?page=${page}&size=${size}`, { headers });
    return response.json();
  } catch {
    return { statusCode: '500', statusMsg: 'Request failed', data: { content: [], totalPages: 0, totalElements: 0, last: true, first: true, number: 0, size, empty: true } };
  }
}