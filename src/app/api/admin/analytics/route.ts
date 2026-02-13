import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, isAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin(session)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [
    users,
    totalRevenueResult,
    totalAds,
    transactions,
    recentTransactions,
  ] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      orderBy: { totalPaid: 'desc' },
      include: { _count: { select: { ads: true } } },
    }),
    prisma.user.aggregate({
      _sum: { totalPaid: true },
      where: { role: 'CUSTOMER' },
    }),
    prisma.ad.count({ where: { status: 'ACTIVE' } }),
    prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { user: { select: { name: true, email: true } } },
    }),
  ]);

  const totalRevenue = totalRevenueResult._sum.totalPaid || 0;
  const totalAdvertisers = users.filter((u) => u.totalPaid > 0).length;
  const averagePayment = transactions.length > 0
    ? transactions.reduce((sum, t) => sum + t.amount, 0) / transactions.length
    : 0;

  // Revenue by day (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentTxs = transactions.filter((t) => new Date(t.createdAt) >= thirtyDaysAgo);
  const revenueByDay: Record<string, number> = {};

  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().split('T')[0];
    revenueByDay[key] = 0;
  }

  recentTxs.forEach((tx) => {
    const key = new Date(tx.createdAt).toISOString().split('T')[0];
    if (revenueByDay[key] !== undefined) {
      revenueByDay[key] += tx.amount;
    }
  });

  const formattedUsers = users
    .filter((u) => u.totalPaid > 0)
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      totalPaid: u.totalPaid,
      percentage: totalRevenue > 0 ? (u.totalPaid / totalRevenue) * 100 : 0,
      adCount: u._count.ads,
      suspended: u.suspended,
      createdAt: u.createdAt.toISOString(),
    }));

  return NextResponse.json({
    totalRevenue,
    totalAdvertisers,
    totalAds,
    averagePayment,
    users: formattedUsers,
    revenueByDay: Object.entries(revenueByDay).map(([date, amount]) => ({
      date: date.slice(5), // MM-DD
      amount: Math.round(amount * 100) / 100,
    })),
    recentTransactions: recentTransactions.map((tx) => ({
      id: tx.id,
      userId: tx.userId,
      userName: tx.user.name || tx.user.email,
      stripePaymentId: tx.stripePaymentId,
      amount: tx.amount,
      currency: tx.currency,
      createdAt: tx.createdAt.toISOString(),
    })),
  });
}
