import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = 'https://app.grubzo.in/usr/app';

export interface ApiResponse<T> {
  statusCode: string;
  statusMsg: string;
  data: T;
}

export interface SendOtpResponse {
  userExists: boolean;
  otpSent: boolean;
  message: string;
  appUser: null;
  token: null;
}

export interface ValidateOtpResponse {
  userExists: boolean;
  otpSent: boolean;
  message: string;
  appUser: AppUser | null;
  token: string | null;
}

export interface AppUser {
  id: string;
  phone: string;
  userType: string;
  hotelId: string;
  hotelName: string;
  shortId?: string;
  firstName: string;
  lastName: string;
  userStatus: string;
  createdDate: string;
  updatedDate: string;
  active: boolean;
  email?: string;
}

export async function sendOtp(phone: string, userType: string): Promise<ApiResponse<SendOtpResponse>> {
  // console.log('[sendOtp] Request:', JSON.stringify({ url: `${API_BASE}/login/send/otp`, phone, userType }));
  const response = await fetch(`${API_BASE}/login/send/otp?phone=${phone}&userType=${userType}&role=${userType}`, {
    method: 'POST',
  });
  const text = await response.text();
  // console.log('[sendOtp] Response status:', response.status, 'body:', text.substring(0, 2000));
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid response from server');
  }
}

export async function validateOtp(phone: string, otp: string): Promise<ApiResponse<ValidateOtpResponse>> {
  // console.log('[validateOtp] Request:', JSON.stringify({ url: `${API_BASE}/login/validate/otp`, phone, otp }));
  const response = await fetch(`${API_BASE}/login/validate/otp?phone=${phone}&otp=${otp}`, {
    method: 'POST',
  });
  const text = await response.text();
  // console.log('[validateOtp] Response status:', response.status, 'body:', text.substring(0, 2000));
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid response from server');
  }
}

export async function getAuthHeaders(): Promise<HeadersInit> {
  const token = await AsyncStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export { API_BASE };