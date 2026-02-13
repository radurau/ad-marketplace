# AdMarketplace — Full Setup & Deployment Guide

## Prerequisites

- Node.js 18+ and npm
- A Stripe account (https://stripe.com)
- A Google Cloud account (for OAuth)
- A Supabase account (https://supabase.com) — free tier works

---

## 1. Clone & Install

```bash
git clone <your-repo>
cd ad-marketplace
npm install
```

---

## 2. Supabase (PostgreSQL) Setup

1. Go to https://supabase.com and create a new project
2. Go to **Settings > Database** and copy the connection string
3. It will look like: `postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres`
4. Paste it into your `.env` file as `DATABASE_URL`

Push the schema:

```bash
npx prisma db push
```

Seed the admin user:

```bash
npm run db:seed
```

---

## 3. Google OAuth Setup

1. Go to https://console.cloud.google.com
2. Create a new project (or select existing)
3. Go to **APIs & Services > Credentials**
4. Click **Create Credentials > OAuth Client ID**
5. Application type: **Web application**
6. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://your-domain.vercel.app/api/auth/callback/google` (production)
7. Copy the **Client ID** and **Client Secret** into your `.env`

---

## 4. Stripe Setup

### API Keys

1. Go to https://dashboard.stripe.com/test/apikeys
2. Copy the **Publishable key** → `STRIPE_PUBLISHABLE_KEY`
3. Copy the **Secret key** → `STRIPE_SECRET_KEY`

### Webhook Setup

#### For Local Development:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

This prints a webhook signing secret — copy it to `STRIPE_WEBHOOK_SECRET`.

#### For Production:

1. Go to https://dashboard.stripe.com/test/webhooks
2. Click **Add endpoint**
3. URL: `https://your-domain.vercel.app/api/webhooks/stripe`
4. Select event: `checkout.session.completed`
5. Copy the signing secret → `STRIPE_WEBHOOK_SECRET`

---

## 5. Environment Variables

Copy the example and fill in values:

```bash
cp .env.example .env
```

Generate a NextAuth secret:

```bash
openssl rand -base64 32
```

### Full `.env`:

```env
DATABASE_URL="postgresql://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres"

NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-generated-secret"

GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-secret"

STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

NEXT_PUBLIC_APP_URL="http://localhost:3000"
MAX_TOTAL_ADS=1000000
```

---

## 6. Run Locally

```bash
npm run dev
```

Visit http://localhost:3000

---

## 7. Deploy to Vercel

### Option A: Via Vercel CLI

```bash
npm i -g vercel
vercel
```

### Option B: Via GitHub

1. Push to GitHub
2. Go to https://vercel.com/new
3. Import your repository
4. Add all environment variables from `.env`
5. Update `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to your Vercel domain
6. Deploy

### Post-Deploy:

- Update Google OAuth redirect URI with your Vercel domain
- Update Stripe webhook endpoint URL
- Run `npx prisma db push` if you haven't already

---

## 8. Making a User an Admin

Connect to your Supabase SQL editor and run:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```

Or update the seed file and re-run `npm run db:seed`.

---

## Architecture Overview

```
src/
├── app/
│   ├── page.tsx              # Homepage with Ad Wall
│   ├── layout.tsx            # Root layout with providers
│   ├── globals.css           # Tailwind + custom styles
│   ├── auth/signin/          # Google OAuth sign-in page
│   ├── dashboard/            # Customer dashboard
│   ├── admin/                # Admin dashboard (protected)
│   └── api/
│       ├── auth/[...nextauth]/  # NextAuth endpoints
│       ├── ads/              # CRUD for ads
│       ├── payments/         # Stripe checkout session
│       ├── admin/
│       │   ├── analytics/    # Admin analytics data
│       │   ├── users/        # Suspend/reactivate users
│       │   └── export/       # CSV export
│       └── webhooks/stripe/  # Stripe webhook handler
├── components/               # Reusable UI components
├── lib/                      # Prisma, Stripe, Auth, Utils
└── types/                    # TypeScript type definitions
```

---

## Key Features

- **Dynamic space allocation**: Ads resize proportionally based on payment
- **Stripe integration**: Secure payments with webhook verification
- **Google OAuth**: One-click sign-in
- **Admin panel**: Analytics, charts, user management, CSV export
- **Dark/light mode**: System-aware theme switching
- **Animated layouts**: Smooth Framer Motion transitions
- **Role-based access**: Middleware-protected admin routes
- **Duplicate payment protection**: Idempotent webhook handling

---

## Scaling Considerations

- **Caching**: Add Redis (Upstash) for ad data caching
- **CDN**: Use Cloudflare or Vercel's Edge for static ad images
- **Rate limiting**: Add API rate limiting via middleware
- **Image uploads**: Integrate Cloudinary or Supabase Storage
- **Database**: Supabase scales to production; add read replicas for high traffic
