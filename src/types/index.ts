import { Ad, Transaction, User } from '@prisma/client';

export type UserWithAds = User & {
  ads: Ad[];
  transactions: Transaction[];
};

export type AdWithUser = Ad & {
  user: User;
};

export type AdWithPercentage = AdWithUser & {
  percentage: number;
};

export type LeaderboardEntry = {
  id: string;
  name: string | null;
  image: string | null;
  totalPaid: number;
  percentage: number;
  adCount: number;
};

export type AnalyticsData = {
  totalRevenue: number;
  totalAdvertisers: number;
  totalAds: number;
  averagePayment: number;
  revenueByDay: { date: string; amount: number }[];
  topAdvertisers: LeaderboardEntry[];
};

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image: string;
      role: 'ADMIN' | 'CUSTOMER';
      totalPaid: number;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: 'ADMIN' | 'CUSTOMER';
    totalPaid: number;
  }
}
