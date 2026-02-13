'use client';

import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import StatsCard from '@/components/StatsCard';
import {
  DollarSign, PieChart, Image as ImageIcon, TrendingUp,
  Plus, ExternalLink, Trash2, CreditCard, Upload,
} from 'lucide-react';
import { formatCurrency, formatPercentage, formatDate } from '@/lib/utils';

type DashboardData = {
  user: {
    id: string;
    name: string;
    email: string;
    totalPaid: number;
    percentage: number;
  };
  ads: {
    id: string;
    title: string;
    imageUrl: string;
    redirectUrl: string;
    status: string;
    createdAt: string;
  }[];
  transactions: {
    id: string;
    stripePaymentId: string;
    amount: number;
    currency: string;
    status: string;
    createdAt: string;
  }[];
  totalPaidAll: number;
};

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdForm, setShowAdForm] = useState(false);
  const [showPayForm, setShowPayForm] = useState(false);
  const [adForm, setAdForm] = useState({ title: '', imageUrl: '', redirectUrl: '' });
  const [payAmount, setPayAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/signin');
  }, [status, router]);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'success') toast.success('Payment successful! Your space has been updated.');
    if (payment === 'cancelled') toast.error('Payment was cancelled.');
  }, [searchParams]);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/ads');
      if (res.ok) setData(await res.json());
    } catch (e) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) fetchData();
  }, [session, fetchData]);

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adForm),
      });
      if (res.ok) {
        toast.success('Ad created successfully!');
        setAdForm({ title: '', imageUrl: '', redirectUrl: '' });
        setShowAdForm(false);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to create ad');
      }
    } catch {
      toast.error('Failed to create ad');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAd = async (adId: string) => {
    if (!confirm('Are you sure you want to delete this ad?')) return;
    try {
      const res = await fetch(`/api/ads?id=${adId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Ad deleted');
        fetchData();
      }
    } catch {
      toast.error('Failed to delete ad');
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) return toast.error('Enter a valid amount');
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error(data.error || 'Failed to create payment session');
      }
    } catch {
      toast.error('Payment error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Manage your ads and view your space allocation
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard
          title="Total Invested"
          value={formatCurrency(data.user.totalPaid)}
          icon={DollarSign}
          color="green"
          delay={0}
        />
        <StatsCard
          title="Your Space"
          value={formatPercentage(data.user.percentage)}
          subtitle={`of ${formatCurrency(data.totalPaidAll)} total`}
          icon={PieChart}
          color="blue"
          delay={0.1}
        />
        <StatsCard
          title="Active Ads"
          value={data.ads.filter((a) => a.status === 'ACTIVE').length.toString()}
          icon={ImageIcon}
          color="purple"
          delay={0.2}
        />
        <StatsCard
          title="Transactions"
          value={data.transactions.length.toString()}
          icon={TrendingUp}
          color="orange"
          delay={0.3}
        />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3 mb-8">
        <button onClick={() => setShowPayForm(!showPayForm)} className="btn-primary gap-2">
          <CreditCard className="w-4 h-4" />
          Buy More Space
        </button>
        <button
          onClick={() => setShowAdForm(!showAdForm)}
          className="btn-secondary gap-2"
          disabled={data.user.totalPaid === 0}
        >
          <Plus className="w-4 h-4" />
          Create Ad
        </button>
      </div>

      {/* Payment Form */}
      {showPayForm && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="card p-6 mb-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Purchase Ad Space
          </h3>
          <form onSubmit={handlePayment} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="label">Amount (USD)</label>
              <input
                type="number"
                min="1"
                step="0.01"
                className="input"
                placeholder="Enter amount..."
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
              />
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={submitting} className="btn-primary h-[42px]">
                {submitting ? 'Processing...' : 'Pay with Stripe'}
              </button>
            </div>
          </form>
          {payAmount && parseFloat(payAmount) > 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
              This will give you approximately{' '}
              <strong>
                {formatPercentage(
                  ((data.user.totalPaid + parseFloat(payAmount)) /
                    (data.totalPaidAll + parseFloat(payAmount))) *
                    100
                )}
              </strong>{' '}
              of total screen space.
            </p>
          )}
        </motion.div>
      )}

      {/* Ad Creation Form */}
      {showAdForm && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="card p-6 mb-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Create New Ad
          </h3>
          <form onSubmit={handleCreateAd} className="space-y-4">
            <div>
              <label className="label">Ad Title</label>
              <input
                type="text"
                className="input"
                placeholder="My awesome product"
                value={adForm.title}
                onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Image URL</label>
              <input
                type="url"
                className="input"
                placeholder="https://example.com/banner.jpg"
                value={adForm.imageUrl}
                onChange={(e) => setAdForm({ ...adForm, imageUrl: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Destination URL</label>
              <input
                type="url"
                className="input"
                placeholder="https://yourwebsite.com"
                value={adForm.redirectUrl}
                onChange={(e) => setAdForm({ ...adForm, redirectUrl: e.target.value })}
                required
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Ad'}
            </button>
          </form>
        </motion.div>
      )}

      {/* Your Ads */}
      <div className="card overflow-hidden mb-8">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Your Ads</h3>
        </div>
        {data.ads.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <Upload className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No ads yet. {data.user.totalPaid === 0 ? 'Purchase space first, then create ads.' : 'Create your first ad!'}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {data.ads.map((ad) => (
              <div key={ad.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-16 h-16 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{ad.title}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{ad.redirectUrl}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{formatDate(ad.createdAt)}</p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full font-medium ${
                    ad.status === 'ACTIVE'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                      : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                  }`}
                >
                  {ad.status}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={ad.redirectUrl}
                    target="_blank"
                    className="p-2 text-gray-400 hover:text-brand-600 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => handleDeleteAd(ad.id)}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="card overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Payment History</h3>
        </div>
        {data.transactions.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No payments yet. Purchase space to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {data.transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{formatDate(tx.createdAt)}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                      {formatCurrency(tx.amount, tx.currency)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 font-medium">
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 font-mono truncate max-w-[200px]">{tx.stripePaymentId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
