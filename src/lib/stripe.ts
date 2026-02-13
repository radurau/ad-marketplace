import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-04-10' as any,
  typescript: true,
});

export async function createCheckoutSession({
  userId,
  userEmail,
  amount,
  currency = 'usd',
}: {
  userId: string;
  userEmail: string;
  amount: number;
  currency?: string;
}) {
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    customer_email: userEmail,
    line_items: [
      {
        price_data: {
          currency,
          product_data: {
            name: 'Ad Space Purchase',
            description: `Purchase ad space on AdMarketplace`,
          },
          unit_amount: Math.round(amount * 100), // Convert to cents
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=cancelled`,
    metadata: {
      userId,
      amount: amount.toString(),
      currency,
    },
  });

  return session;
}
