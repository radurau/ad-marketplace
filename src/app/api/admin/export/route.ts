import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, isAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin(session)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const transactions = await prisma.transaction.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { name: true, email: true } },
    },
  });

  // Build CSV
  const headers = ['Transaction ID', 'User Name', 'User Email', 'Stripe Payment ID', 'Amount', 'Currency', 'Status', 'Date'];
  const rows = transactions.map((tx) => [
    tx.id,
    tx.user.name || '',
    tx.user.email || '',
    tx.stripePaymentId,
    tx.amount.toString(),
    tx.currency.toUpperCase(),
    tx.status,
    tx.createdAt.toISOString(),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename=transactions-${new Date().toISOString().split('T')[0]}.csv`,
    },
  });
}
