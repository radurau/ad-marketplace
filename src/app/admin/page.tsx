'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import StatsCard from '@/components/StatsCard';
import {
  DollarSign, Users, ImageIcon, TrendingUp, Download,
  Ban, Trash2, ChevronDown, ChevronUp, Trophy,
} from 'lucide-react';
import { formatCurrency, formatPercentage, formatDate } from '@/lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';

type AdminData = {
  totalRevenue: number;
  totalAdvertisers: number;
  totalAds: number;
  averagePayment: number;
  users: {
    id: string;
    name: string | null;
    email: string | null;
    totalPaid: number;
    percentage: number;
    adCount: number;
    suspended: boolean;
    createdAt: string;
  }[];
  revenueByDay: { date: string; amount: number }[];
  recentTransactions: {
    id: string;
    userId: string;
    userName: string | null;
    stripePaymentId: string;
    amount: number;
    currency: string;
    createdAt: string;
  }[];
};

const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#84CC16'];

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/signin');
    if (status === 'authenticated' && (session?.user as any)?.role !== 'ADMIN') {
      router.push('/dashboard');
      toast.error('Admin access required');
    }
  }, [status, session, router]);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/analytics');
      if (res.ok) setData(await res.json());
      else toast.error('Failed to load admin data');
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session && (session.user as any)?.role === 'ADMIN') fetchData();
  }, [session, fetchData]);

  const handleSuspendUser = async (userId: string, suspend: boolean) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, suspended: suspend }),
      });
      if (res.ok) {
        toast.success(suspend ? 'User suspended' : 'User reactivated');
        fetchData();
      }
    } catch {
      toast.error('Action failed');
    }
  };

  const handleRemoveAd = async (adId: string) => {
    if (!confirm('Remove this ad permanently?')) return;
    try {
      const res = await fetch(`/api/admin/users?adId=${adId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Ad removed');
        fetchData();
      }
    } catch {
      toast.error('Failed to remove ad');
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/admin/export');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch {
      toast.error('Export failed');
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const pieData = data.users.slice(0, 8).map((u) => ({
    name: u.name || u.email || 'Anonymous',
    value: u.percentage,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Platform analytics and management</p>
        </div>
        <button onClick={handleExport} className="btn-secondary gap-2">
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard title="Total Revenue" value={formatCurrency(data.totalRevenue)} icon={DollarSign} color="green" delay={0} />
        <StatsCard title="Advertisers" value={data.totalAdvertisers.toString()} icon={Users} color="blue" delay={0.1} />
        <StatsCard title="Active Ads" value={data.totalAds.toString()} icon={ImageIcon} color="purple" delay={0.2} />
        <StatsCard title="Avg Payment" value={formatCurrency(data.averagePayment)} icon={TrendingUp} color="orange" delay={0.3} />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.revenueByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
              <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: 8, color: '#fff' }} />
              <Bar dataKey="amount" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Space Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => `${value.toFixed(2)}%`} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Leaderboard */}
      <div className="card overflow-hidden mb-8">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-500" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Top Advertisers</h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {data.users.map((user, i) => (
            <div key={user.id}>
              <div
                className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer"
                onClick={() => setExpandedUser(expandedUser === user.id ? null : user.id)}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  i === 0 ? 'bg-yellow-100 text-yellow-700' : i === 1 ? 'bg-gray-100 text-gray-600' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-gray-500'
                }`}>
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">
                    {user.name || user.email}
                    {user.suspended && <span className="ml-2 text-xs text-red-500">(Suspended)</span>}
                  </p>
                  <p className="text-sm text-gray-500">{user.adCount} ads</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(user.totalPaid)}</p>
                  <p className="text-sm text-brand-600">{formatPercentage(user.percentage)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleSuspendUser(user.id, !user.suspended); }}
                    className={`p-2 rounded-lg transition-colors ${user.suspended ? 'text-green-500 hover:bg-green-50' : 'text-red-400 hover:bg-red-50'}`}
                    title={user.suspended ? 'Reactivate' : 'Suspend'}
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                  {expandedUser === user.id ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </div>
              </div>
              {expandedUser === user.id && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} className="px-4 pb-4 bg-gray-50 dark:bg-gray-800/30">
                  <p className="text-sm text-gray-500 py-2">User ID: {user.id} &middot; Joined: {formatDate(user.createdAt)}</p>
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stripe ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {data.recentTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4 text-sm">{formatDate(tx.createdAt)}</td>
                  <td className="px-6 py-4 text-sm">{tx.userName || 'Unknown'}</td>
                  <td className="px-6 py-4 text-sm font-medium">{formatCurrency(tx.amount, tx.currency)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 font-mono truncate max-w-[200px]">{tx.stripePaymentId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
