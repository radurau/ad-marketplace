'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { formatPercentage, formatCurrency } from '@/lib/utils';

type AdItem = {
  id: string;
  title: string;
  imageUrl: string;
  redirectUrl: string;
  percentage: number;
  userName: string | null;
  totalPaid: number;
};

function getFlexBasis(percentage: number): string {
  // Minimum 120px, scale up proportionally
  if (percentage >= 50) return '100%';
  if (percentage >= 25) return '50%';
  if (percentage >= 15) return '33.33%';
  if (percentage >= 10) return '25%';
  if (percentage >= 5) return '20%';
  if (percentage >= 2) return '16.66%';
  return '12.5%';
}

function getMinHeight(percentage: number): string {
  if (percentage >= 50) return '400px';
  if (percentage >= 25) return '300px';
  if (percentage >= 15) return '250px';
  if (percentage >= 10) return '200px';
  if (percentage >= 5) return '180px';
  return '150px';
}

export default function AdGrid({ ads }: { ads: AdItem[] }) {
  if (ads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center">
        <div className="w-24 h-24 rounded-full bg-brand-50 dark:bg-brand-950 flex items-center justify-center mb-6">
          <span className="text-4xl">📢</span>
        </div>
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          No ads yet
        </h3>
        <p className="text-gray-500 dark:text-gray-400 max-w-md">
          Be the first to purchase ad space! Your ad will be displayed here proportionally
          to your contribution.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3 p-4">
      <AnimatePresence mode="popLayout">
        {ads.map((ad, index) => (
          <motion.a
            key={ad.id}
            href={ad.redirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            layout
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            className="ad-grid-item relative group overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-xl hover:border-brand-400 dark:hover:border-brand-500 transition-all duration-300 cursor-pointer"
            style={{
              flexBasis: `calc(${getFlexBasis(ad.percentage)} - 12px)`,
              flexGrow: Math.max(1, Math.round(ad.percentage)),
              minHeight: getMinHeight(ad.percentage),
            }}
          >
            {/* Ad Image */}
            <div className="absolute inset-0">
              <img
                src={ad.imageUrl}
                alt={ad.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            </div>

            {/* Percentage Badge */}
            <div className="absolute top-3 right-3 bg-brand-600/90 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-full">
              {formatPercentage(ad.percentage)}
            </div>

            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-brand-600/0 group-hover:bg-brand-600/10 transition-colors duration-300" />

            {/* Ad Info */}
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="flex items-end justify-between">
                <div>
                  <h3 className="text-white font-semibold text-sm sm:text-base line-clamp-1">
                    {ad.title}
                  </h3>
                  <p className="text-white/70 text-xs mt-0.5">
                    by {ad.userName || 'Anonymous'} · {formatCurrency(ad.totalPaid)}
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-white/60 group-hover:text-white transition-colors flex-shrink-0" />
              </div>
            </div>
          </motion.a>
        ))}
      </AnimatePresence>
    </div>
  );
}
