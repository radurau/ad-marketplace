import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const createAdSchema = z.object({
  title: z.string().min(1).max(100),
  imageUrl: z.string().url(),
  redirectUrl: z.string().url(),
});

// GET: Fetch user's dashboard data
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as any).id;

  const [user, totalPaidResult] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: {
        ads: { orderBy: { createdAt: 'desc' } },
        transactions: { orderBy: { createdAt: 'desc' } },
      },
    }),
    prisma.user.aggregate({
      _sum: { totalPaid: true },
      where: { suspended: false },
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const totalPaidAll = totalPaidResult._sum.totalPaid || 0;
  const percentage = totalPaidAll > 0 ? (user.totalPaid / totalPaidAll) * 100 : 0;

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      totalPaid: user.totalPaid,
      percentage,
    },
    ads: user.ads,
    transactions: user.transactions,
    totalPaidAll,
  });
}

// POST: Create a new ad
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as any).id;

  // Check user has paid
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.totalPaid <= 0) {
    return NextResponse.json(
      { error: 'You must purchase ad space before creating ads' },
      { status: 400 }
    );
  }

  // Check total ads limit
  const totalAds = await prisma.ad.count({ where: { status: 'ACTIVE' } });
  const maxAds = parseInt(process.env.MAX_TOTAL_ADS || '1000000', 10);
  if (totalAds >= maxAds) {
    return NextResponse.json({ error: 'Maximum ad limit reached' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const data = createAdSchema.parse(body);

    const ad = await prisma.ad.create({
      data: {
        userId,
        title: data.title,
        imageUrl: data.imageUrl,
        redirectUrl: data.redirectUrl,
      },
    });

    return NextResponse.json(ad, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create ad' }, { status: 500 });
  }
}

// DELETE: Remove own ad
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const adId = req.nextUrl.searchParams.get('id');
  if (!adId) {
    return NextResponse.json({ error: 'Ad ID required' }, { status: 400 });
  }

  const userId = (session.user as any).id;

  const ad = await prisma.ad.findFirst({
    where: { id: adId, userId },
  });

  if (!ad) {
    return NextResponse.json({ error: 'Ad not found' }, { status: 404 });
  }

  await prisma.ad.delete({ where: { id: adId } });

  return NextResponse.json({ success: true });
}
