import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, isAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';

// PATCH: Suspend/reactivate user
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin(session)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { userId, suspended } = await req.json();

  if (!userId || typeof suspended !== 'boolean') {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { suspended },
  });

  // If suspending, also suspend all their ads
  if (suspended) {
    await prisma.ad.updateMany({
      where: { userId },
      data: { status: 'SUSPENDED' },
    });
  } else {
    await prisma.ad.updateMany({
      where: { userId, status: 'SUSPENDED' },
      data: { status: 'ACTIVE' },
    });
  }

  return NextResponse.json({ success: true });
}

// DELETE: Remove an ad (admin)
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin(session)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const adId = req.nextUrl.searchParams.get('adId');
  if (!adId) {
    return NextResponse.json({ error: 'Ad ID required' }, { status: 400 });
  }

  await prisma.ad.update({
    where: { id: adId },
    data: { status: 'REMOVED' },
  });

  return NextResponse.json({ success: true });
}
