import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import prisma from '@/lib/prisma';
import Stripe from 'stripe';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const amount = parseFloat(session.metadata?.amount || '0');
    const currency = session.metadata?.currency || 'usd';

    if (!userId || !amount) {
      console.error('Missing metadata in webhook:', session.metadata);
      return NextResponse.json({ error: 'Missing metadata' }, { status: 400 });
    }

    // Check for duplicate payment processing
    const existingTx = await prisma.transaction.findUnique({
      where: { stripePaymentId: session.payment_intent as string },
    });

    if (existingTx) {
      console.log('Duplicate payment webhook, skipping:', session.payment_intent);
      return NextResponse.json({ received: true });
    }

    // Process payment: create transaction and update user's total
    await prisma.$transaction([
      prisma.transaction.create({
        data: {
          userId,
          stripePaymentId: session.payment_intent as string,
          amount,
          currency,
          status: 'succeeded',
        },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { totalPaid: { increment: amount } },
      }),
    ]);

    console.log(`Payment processed: $${amount} for user ${userId}`);
  }

  return NextResponse.json({ received: true });
}
