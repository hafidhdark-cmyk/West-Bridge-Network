'use client';

import React, { useEffect } from 'react';
import { ADSENSE_CLIENT_ID } from '@/lib/siteConfig';

interface AdBannerProps {
  adSlotId?: string;
}

export default function AdBanner({ adSlotId }: AdBannerProps) {
  useEffect(() => {
    if (adSlotId && typeof window !== 'undefined') {
      try {
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      } catch (e) {
        console.warn('AdSense push exception:', e);
      }
    }
  }, [adSlotId]);

  // Mute empty placeholders during AdSense Auto Ads review
  if (!adSlotId) {
    return null;
  }

  return (
    <div className="w-full my-4 flex justify-center items-center overflow-hidden">
      <ins
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', minHeight: '90px' }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={adSlotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
