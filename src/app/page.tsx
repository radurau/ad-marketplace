import prisma from '@/lib/prisma';
import { calculatePercentage, formatCurrency, formatPercentage } from '@/lib/utils';
import AdGrid from '@/components/AdGrid';
import Link from 'next/link';
import { DollarSign, Users, BarChart3, TrendingUp } from 'lucide-react';

export const revalidate = 30; // Revalidate every 30 seconds

async function getAdsData() {
  const users = await prisma.user.findMany({
    where: { totalPaid: { gt: 0 }, suspended: false },
    include: {
      ads: {
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { totalPaid: 'desc' },
  });

  const totalPaid = users.reduce((sum, u) => sum + u.totalPaid, 0);
  const totalAds = users.reduce((sum, u) => sum + u.ads.length, 0);

  const ads = users.flatMap((user) =>
    user.ads.map((ad) => ({
      id: ad.id,
      title: ad.title,
      imageUrl: ad.imageUrl,
      redirectUrl: ad.redirectUrl,
      percentage: calculatePercentage(user.totalPaid, totalPaid),
      userName: user.name,
      totalPaid: user.totalPaid,
    }))
  );

  // Group ads by user: each user's percentage is spread across their ads
  const adsWithAdjustedPercentage = ads.map((ad) => {
    const userAds = ads.filter((a) => a.userName === ad.userName);
    return {
      ...ad,
      percentage: ad.percentage / userAds.length,
    };
  });

  return {
    ads: adsWithAdjustedPercentage,
    totalPaid,
    totalAds,
    totalAdvertisers: users.length,
  };
}

export default async function HomePage() {
  const { ads, totalPaid, totalAds, totalAdvertisers } = await getAdsData();

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-purple-800 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-50" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
              Own Your Piece of the
              <span className="block text-yellow-300 mt-1">Digital Billboard</span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-white/80 max-w-2xl mx-auto">
              Purchase screen space proportional to your investment. The more you contribute,
              the bigger your ad. Ads never expire. Up to 1,000,000 ads supported.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/dashboard"
                className="px-8 py-3 bg-white text-brand-700 font-semibold rounded-xl hover:bg-yellow-50 transition-all shadow-lg hover:shadow-xl"
              >
                Buy Ad Space
              </Link>
              <a
                href="#ad-wall"
                className="px-8 py-3 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-all backdrop-blur-sm border border-white/20"
              >
                View Ad Wall
              </a>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {[
              { icon: DollarSign, label: 'Total Revenue', value: formatCurrency(totalPaid) },
              { icon: Users, label: 'Advertisers', value: totalAdvertisers.toString() },
              { icon: BarChart3, label: 'Active Ads', value: totalAds.toString() },
              { icon: TrendingUp, label: 'Available Slots', value: `${(1000000 - totalAds).toLocaleString()}` },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center border border-white/10"
              >
                <stat.icon className="w-5 h-5 mx-auto mb-2 text-yellow-300" />
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-white/60 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ad Wall */}
      <section id="ad-wall" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              The Ad Wall
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Ads sized proportionally to investment. {totalAds} ads from {totalAdvertisers} advertisers.
            </p>
          </div>
        </div>
        <div className="card overflow-hidden">
          <AdGrid ads={ads} />
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-gray-100 dark:bg-gray-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Sign Up',
                desc: 'Create an account with Google OAuth in seconds.',
              },
              {
                step: '2',
                title: 'Purchase Space',
                desc: 'Pay any amount via Stripe. Your space is proportional to your investment.',
              },
              {
                step: '3',
                title: 'Upload Your Ad',
                desc: 'Add your banner, set your destination URL, and go live instantly.',
              },
            ].map((item) => (
              <div key={item.step} className="card p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-brand-600 text-white font-bold text-xl flex items-center justify-center mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-gray-500 dark:text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            AdMarketplace &middot; Dynamic proportional advertising &middot; Ads never expire
          </p>
        </div>
      </footer>
    </div>
  );
}
