import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSendOtp, useValidateOtp } from '@/api/hooks';
import { useCartStore } from '@/store/cart';

export interface User {
  id: string;
  staffId: string;
  name: string;
  mobile: string;
  hotelName: string;
  hotelId: string;
  shortId: string;
  email?: string;
  userType: UserType;
}

export interface Order {
  id: string;
  amount: number;
  date: string;
  status: 'completed' | 'pending';
  incentive: number;
}

export interface WalletTransaction {
  id: string;
  type: 'credit' | 'debit' | 'withdrawal';
  amount: number;
  date: string;
  description: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  reward: number;
  deadline: string;
  type: 'orders' | 'amount';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

interface StaffData {
  totalOrders: number;
  todayOrders: number;
  totalEarnings: number;
  todayEarnings: number;
  walletBalance: number;
  orders: Order[];
  transactions: WalletTransaction[];
  challenges: Challenge[];
  achievements: Achievement[];
  streak: number;
  level: number;
}

export type UserType = 'STAFF' | 'HOTEL_ADMIN';

interface AuthContextType {
  user: User | null;
  staffData: StaffData;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (mobile: string, userType: UserType) => Promise<boolean>;
  verifyOTP: (otp: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateWalletBalance: (amount: number) => void;
  addWithdrawal: (amount: number) => Promise<boolean>;
  completeOrder: (orderId: string) => void;
}

const DEMO_STAFF_DATA: StaffData = {
  totalOrders: 247,
  todayOrders: 12,
  totalEarnings: 18450,
  todayEarnings: 890,
  walletBalance: 5680,
  orders: [
    { id: '1', amount: 650, date: '2026-03-14', status: 'completed', incentive: 20 },
    { id: '2', amount: 1250, date: '2026-03-14', status: 'completed', incentive: 50 },
    { id: '3', amount: 480, date: '2026-03-14', status: 'completed', incentive: 0 },
    { id: '4', amount: 2100, date: '2026-03-14', status: 'completed', incentive: 100 },
    { id: '5', amount: 780, date: '2026-03-14', status: 'pending', incentive: 30 },
  ],
  transactions: [
    { id: '1', type: 'credit', amount: 200, date: '2026-03-14', description: 'Incentive from Order #1247' },
    { id: '2', type: 'credit', amount: 50, date: '2026-03-14', description: 'Challenge Reward' },
    { id: '3', type: 'withdrawal', amount: 2000, date: '2026-03-13', description: 'Withdrawal to Bank' },
    { id: '4', type: 'credit', amount: 100, date: '2026-03-13', description: 'Incentive from Order #1230' },
  ],
  challenges: [
    { id: '1', title: 'Order Sprint', description: 'Complete 20 orders today', target: 20, current: 12, reward: 100, deadline: '2026-03-14', type: 'orders' },
    { id: '2', title: 'Revenue Rush', description: 'Earn ₹5000 in orders', target: 5000, current: 4200, reward: 200, deadline: '2026-03-15', type: 'amount' },
    { id: '3', title: 'Big Ticket Bonus', description: 'Complete 5 orders above ₹2000', target: 5, current: 3, reward: 150, deadline: '2026-03-16', type: 'orders' },
  ],
  achievements: [
    { id: '1', title: 'First Order', description: 'Complete your first order', icon: 'star', unlockedAt: '2026-01-15' },
    { id: '2', title: 'Speed Demon', description: 'Complete 10 orders in one day', icon: 'flash', unlockedAt: '2026-02-10' },
    { id: '3', title: 'Big Earner', description: 'Earn ₹10,000 total', icon: 'cash', unlockedAt: '2026-03-01' },
    { id: '4', title: 'Streak Master', description: '7-day work streak', icon: 'flame', unlockedAt: '2026-03-10' },
    { id: '5', title: 'Century Club', description: 'Complete 100 orders', icon: 'trophy', unlockedAt: undefined },
    { id: '6', title: 'Elite Performer', description: 'Reach Level 10', icon: 'medal', unlockedAt: undefined },
  ],
  streak: 5,
  level: 7,
};

const DemoContext = createContext<AuthContextType | undefined>(undefined);

const safeGetItem = async (key: string): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetItem = async (key: string, value: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // ignore
  }
};

const safeRemoveItem = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // ignore
  }
};

const safeGetToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('token');
  } catch {
    return null;
  }
};

const safeSetToken = async (value: string): Promise<void> => {
  try {
    await AsyncStorage.setItem('token', value);
  } catch {
    // ignore
  }
};

const safeRemoveToken = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem('token');
  } catch {
    // ignore
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [staffData, setStaffData] = useState<StaffData>(DEMO_STAFF_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingMobile, setPendingMobile] = useState<string | null>(null);
  const [pendingUserType, setPendingUserType] = useState<UserType | null>(null);

  const sendOtpMutation = useSendOtp();
  const validateOtpMutation = useValidateOtp();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const [savedUser, savedToken] = await Promise.all([
        safeGetItem('user'),
        safeGetToken(),
      ]);
      if (savedUser && savedToken) {
        setUser(JSON.parse(savedUser));
      } else if (savedToken) {
        await safeRemoveToken();
      } else if (savedUser) {
        await safeRemoveItem('user');
      }
    } catch (error) {
      // console.error('Error loading user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (mobile: string, userType: UserType): Promise<boolean> => {
    try {
      const data = await sendOtpMutation.mutateAsync({ phone: mobile, userType });
      if (data.statusCode === '200' && data.data?.otpSent) {
        setPendingMobile(mobile);
        setPendingUserType(userType);
        return true;
      }
      return false;
    } catch (error) {
      // console.error('Error sending OTP:', error);
      return false;
    }
  };

  const verifyOTP = async (otp: string): Promise<boolean> => {
    if (!pendingMobile || !pendingUserType) return false;

    try {
      const data = await validateOtpMutation.mutateAsync({ phone: pendingMobile, otp });
      // console.log('[verifyOTP] Response:', JSON.stringify(data));
      if (data.statusCode === '200' && data.data?.appUser) {
        const appUser = data.data.appUser;
        // console.log('[verifyOTP] appUser:', JSON.stringify(appUser));
        const newUser: User = {
          id: appUser?.id || '',
          staffId: appUser?.id || '',
          name: `${appUser?.firstName || ''} ${appUser?.lastName || ''}`.trim() || 'User',
          mobile: appUser?.phone || pendingMobile,
          hotelName: appUser?.hotelName || '',
          hotelId: appUser?.hotelId || '',
          shortId: appUser?.shortId || '',
          email: appUser?.email,
          userType: pendingUserType || 'STAFF',
        };
        setUser(newUser);
        await safeSetItem('user', JSON.stringify(newUser));
        if (data.data?.token) {
          await safeSetToken(data.data.token);
        }
        if (appUser?.shortId) {
          useCartStore.getState().setShortId(appUser.shortId);
        }
        setPendingMobile(null);
        setPendingUserType(null);
        return true;
      }
      return false;
    } catch (error) {
      // console.error('Error verifying OTP:', error);
      return false;
    }
  };

  const logout = async () => {
    setUser(null);
    await safeRemoveItem('user');
    await safeRemoveToken();
  };

  const updateWalletBalance = (amount: number) => {
    setStaffData(prev => ({
      ...prev,
      walletBalance: prev.walletBalance + amount,
    }));
  };

  const addWithdrawal = async (amount: number): Promise<boolean> => {
    if (amount > staffData.walletBalance) {
      return false;
    }
    const newTransaction: WalletTransaction = {
      id: Date.now().toString(),
      type: 'withdrawal',
      amount,
      date: new Date().toISOString().split('T')[0],
      description: 'Withdrawal to Bank Account',
    };
    setStaffData(prev => ({
      ...prev,
      walletBalance: prev.walletBalance - amount,
      transactions: [newTransaction, ...prev.transactions],
    }));
    return true;
  };

  const completeOrder = (orderId: string) => {
    setStaffData(prev => {
      const order = prev.orders.find(o => o.id === orderId);
      if (!order || order.status === 'completed') return prev;
      
      const updatedOrders = prev.orders.map(o =>
        o.id === orderId ? { ...o, status: 'completed' as const } : o
      );
      
      const newTransaction: WalletTransaction = {
        id: Date.now().toString(),
        type: 'credit' as const,
        amount: order.incentive,
        date: new Date().toISOString().split('T')[0],
        description: `Incentive from Order #${orderId}`,
      };
      
      return {
        ...prev,
        orders: updatedOrders,
        totalOrders: prev.totalOrders + 1,
        todayOrders: prev.todayOrders + 1,
        totalEarnings: prev.totalEarnings + order.incentive,
        todayEarnings: prev.todayEarnings + order.incentive,
        walletBalance: prev.walletBalance + order.incentive,
        transactions: [newTransaction, ...prev.transactions],
      };
    });
  };

  return (
    <DemoContext.Provider
      value={{
        user,
        staffData,
        isLoading,
        isAuthenticated: !!user,
        login,
        verifyOTP,
        logout,
        updateWalletBalance,
        addWithdrawal,
        completeOrder,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(DemoContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}