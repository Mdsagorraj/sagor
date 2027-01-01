import React, { useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';

/**
 * Start.io Publisher / App ID (provided by site owner).
 * NOTE: Start.io does not provide a single universal drop-in website JS SDK URL without
 * publisher portal onboarding & placement approval. We intentionally do NOT invent an SDK URL.
 */
export const STARTIO_CONFIG = {
  appId: '211435362',
  integrationStatus: 'awaiting_publisher_web_tag' as const,
};

interface AdverticaBannerProps {
  enabled?: boolean;
  className?: string;
}

const ADVERTICA_SCRIPT_SRC = '//data527.click/js/responsive.js';
const ADVERTICA_SCRIPT_ID = 'quiz-earn-advertica-responsive-js';

/**
 * Dedicated responsive Advertica banner component.
 * Preserves the exact publisher-provided HTML attributes and tracking parameters.
 * Prevents duplicate script injection and mobile horizontal overflow.
 */
export const AdverticaBanner: React.FC<AdverticaBannerProps> = ({
  enabled = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const existingScript =
      document.getElementById(ADVERTICA_SCRIPT_ID) ||
      document.querySelector(`script[src="${ADVERTICA_SCRIPT_SRC}"]`);

    if (!existingScript) {
      const script = document.createElement('script');
      script.id = ADVERTICA_SCRIPT_ID;
      script.src = ADVERTICA_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }, [enabled]);

  if (!enabled) return null;

  return (
    <aside
      aria-label="বিজ্ঞাপন"
      className={`w-full max-w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 px-3 py-2.5 ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>স্পন্সরড বিজ্ঞাপন</span>
        <span>Advertica</span>
      </div>
      <div
        ref={containerRef}
        className="ad-container-responsive min-h-[54px] w-full max-w-full overflow-hidden"
      >
        <ins
          style={{ width: '728px', height: '90px', maxWidth: '100%', display: 'block' }}
          data-width="728"
          data-height="90"
          className="a90fb953e2e"
          data-domain="//data527.click"
          data-affquery="/052a2058bba852540d68/90fb953e2e/?placementName=default"
        />
      </div>
    </aside>
  );
};

// ---- Adsterra Native Banner ----
const ADSTERRA_NATIVE_SRC = 'https://bicea.org/21/2412e1433f9bc5fb479e6ce0c2af55b4';
const ADSTERRA_NATIVE_ID = 'quiz-earn-adsterra-native-js';
const ADSTERRA_NATIVE_CONTAINER_ID = 'container-2412e1433f9bc5fb479e6ce0c2af55b4';

interface AdsterraNativeBannerProps {
  enabled?: boolean;
  className?: string;
}

/**
 * Adsterra Native Banner placement.
 * Preserves the exact script URL, attributes (async, fetchpriority="high", data-cfasync="false"),
 * and target container ID without duplicate script injection.
 */
export const AdsterraNativeBanner: React.FC<AdsterraNativeBannerProps> = ({
  enabled = true,
  className = '',
}) => {
  useEffect(() => {
    if (!enabled) return;
    const existing =
      document.getElementById(ADSTERRA_NATIVE_ID) ||
      document.querySelector(`script[src="${ADSTERRA_NATIVE_SRC}"]`);

    if (!existing) {
      const script = document.createElement('script');
      script.id = ADSTERRA_NATIVE_ID;
      script.src = ADSTERRA_NATIVE_SRC;
      script.async = true;
      script.setAttribute('fetchpriority', 'high');
      script.setAttribute('data-cfasync', 'false');
      document.body.appendChild(script);
    }
  }, [enabled]);

  if (!enabled) return null;

  return (
    <aside
      aria-label="নেটিভ বিজ্ঞাপন"
      className={`w-full max-w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 px-3 py-3 ${className}`}
    >
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>স্পন্সরড বিজ্ঞাপন</span>
        <span>Adsterra Native</span>
      </div>
      <div
        id={ADSTERRA_NATIVE_CONTAINER_ID}
        className="w-full max-w-full overflow-hidden"
      />
    </aside>
  );
};

// ---- Adsterra 728x90 Banner ----
const ADSTERRA_BANNER_SRC = 'https://bicea.org/22/eebb7cc18c85f8a02e22fe5924745712';
const ADSTERRA_BANNER_KEY = 'eebb7cc18c85f8a02e22fe5924745712';

const ADSTERRA_BANNER_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        background: transparent;
        overflow: hidden;
        display: flex;
        justify-content: center;
        align-items: center;
      }
      iframe { max-width: 100%; border: 0; }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key' : '${ADSTERRA_BANNER_KEY}',
        'format' : 'iframe',
        'height' : 90,
        'width' : 728,
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="${ADSTERRA_BANNER_SRC}"></script>
  </body>
</html>`;

interface AdsterraBanner728x90Props {
  enabled?: boolean;
  className?: string;
}

/**
 * Adsterra 728x90 Banner isolated inside a responsive iframe srcDoc so synchronous
 * third-party script execution cannot overwrite the React DOM or overflow mobile screens.
 * Preserves exact atOptions key, dimensions, and script URL.
 */
export const AdsterraBanner728x90: React.FC<AdsterraBanner728x90Props> = ({
  enabled = true,
  className = '',
}) => {
  if (!enabled) return null;

  return (
    <aside
      aria-label="ব্যানার বিজ্ঞাপন"
      className={`w-full max-w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 px-3 py-2.5 ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>স্পন্সরড বিজ্ঞাপন</span>
        <span>Adsterra</span>
      </div>
      <div className="flex w-full max-w-full items-center justify-center overflow-x-auto overflow-y-hidden">
        <iframe
          title="Adsterra Advertisement"
          srcDoc={ADSTERRA_BANNER_SRCDOC}
          width={728}
          height={90}
          scrolling="no"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin"
          className="h-[90px] w-full max-w-[728px] border-0 bg-transparent"
        />
      </div>
    </aside>
  );
};

interface StartIoAdSlotProps {
  enabled?: boolean;
  appId?: string;
  className?: string;
  showNoticeToAdmin?: boolean;
}

/**
 * Dedicated Start.io integration module.
 * Uses only the verified Publisher / App ID (211435362) and intentionally avoids
 * fabricating any unsupported SDK URL.
 */
export const StartIoAdSlot: React.FC<StartIoAdSlotProps> = ({
  enabled = true,
  appId = STARTIO_CONFIG.appId,
  className = '',
  showNoticeToAdmin = false,
}) => {
  if (!enabled || !showNoticeToAdmin) return null;

  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600 ${className}`}
    >
      <p className="font-medium text-slate-800">
        Start.io বিজ্ঞাপন মডিউল প্রস্তুত (App ID: <span className="font-mono">{appId}</span>)
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        নিরাপত্তা ও নীতিমালা অনুসারে কোনো অনুমাননির্ভর SDK URL যুক্ত করা হয়নি। Start.io ড্যাশবোর্ড থেকে ওয়েব প্লেসমেন্ট অনুমোদন ও অফিসিয়াল এমবেড কোড পাওয়া গেলে তা এখানে যুক্ত করলে বিজ্ঞাপন প্রদর্শিত হবে।
      </p>
    </div>
  );
};

// ---- Adsterra Popunder ----
const ADSTERRA_POPUNDER_SRC = 'https://afders.org/1/1c5515996f3c4caf8131d64f1a5dab69';
const ADSTERRA_POPUNDER_ID = 'quiz-earn-adsterra-popunder-js';

interface AdsterraPopunderProps {
  enabled?: boolean;
}

/**
 * Safely injects the exact Adsterra Popunder script once.
 * Never rewards users for viewing/clicking ads.
 */
export const AdsterraPopunder: React.FC<AdsterraPopunderProps> = ({ enabled = true }) => {
  useEffect(() => {
    if (!enabled) {
      const existing = document.getElementById(ADSTERRA_POPUNDER_ID);
      if (existing) existing.remove();
      return;
    }

    const existing =
      document.getElementById(ADSTERRA_POPUNDER_ID) ||
      document.querySelector(`script[src="${ADSTERRA_POPUNDER_SRC}"]`);

    if (!existing) {
      const script = document.createElement('script');
      script.id = ADSTERRA_POPUNDER_ID;
      script.src = ADSTERRA_POPUNDER_SRC;
      script.async = true;
      script.setAttribute('data-cfasync', 'false');
      document.body.appendChild(script);
    }
  }, [enabled]);

  return null;
};

// ---- Adsterra 300x250 Medium Rectangle Banner ----
const ADSTERRA_RECT_KEY = 'e9d4f8bedc6a319f4e41550c6b159812';
const ADSTERRA_RECT_SRC = 'https://bicea.org/22/e9d4f8bedc6a319f4e41550c6b159812';

const ADSTERRA_RECT_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        background: transparent;
        overflow: hidden;
        display: flex;
        justify-content: center;
        align-items: center;
      }
      iframe { max-width: 100%; border: 0; }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key' : '${ADSTERRA_RECT_KEY}',
        'format' : 'iframe',
        'height' : 250,
        'width' : 300,
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="${ADSTERRA_RECT_SRC}"></script>
  </body>
</html>`;

interface AdsterraBanner300x250Props {
  enabled?: boolean;
  className?: string;
}

/**
 * Adsterra 300x250 Banner isolated inside a responsive iframe srcDoc so synchronous
 * script execution cannot overwrite the React DOM or overflow mobile screens.
 */
export const AdsterraBanner300x250: React.FC<AdsterraBanner300x250Props> = ({
  enabled = true,
  className = '',
}) => {
  if (!enabled) return null;

  return (
    <aside
      aria-label="ব্যানার বিজ্ঞাপন"
      className={`mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 px-3 py-2.5 ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>স্পন্সরড বিজ্ঞাপন</span>
        <span>Adsterra</span>
      </div>
      <div className="flex w-full items-center justify-center overflow-hidden">
        <iframe
          title="Adsterra 300x250 Advertisement"
          srcDoc={ADSTERRA_RECT_SRCDOC}
          width={300}
          height={250}
          scrolling="no"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin"
          className="h-[250px] w-full max-w-[300px] border-0 bg-transparent"
        />
      </div>
    </aside>
  );
};

// ---- Advertica Redirect Ad ----
const ADVERTICA_REDIRECT_SRC = '//data527.click/a93e1d200e6352f02504/9c6170eeec/?placementName=default';
const ADVERTICA_REDIRECT_ID = 'quiz-earn-advertica-redirect-js';

interface AdverticaRedirectAdProps {
  enabled?: boolean;
}

/**
 * Loads the exact publisher-provided Advertica Redirect Ad script safely once.
 * Disabled by default and excluded from auth, quiz, exam, and admin routes so
 * visitors and admins are never redirected away mid-session.
 */
export const AdverticaRedirectAd: React.FC<AdverticaRedirectAdProps> = ({
  enabled = false,
}) => {
  useEffect(() => {
    if (!enabled) {
      const existing = document.getElementById(ADVERTICA_REDIRECT_ID);
      if (existing) existing.remove();
      return;
    }

    const existing =
      document.getElementById(ADVERTICA_REDIRECT_ID) ||
      document.querySelector(`script[src="${ADVERTICA_REDIRECT_SRC}"]`);

    if (!existing) {
      const script = document.createElement('script');
      script.id = ADVERTICA_REDIRECT_ID;
      script.type = 'text/javascript';
      script.src = ADVERTICA_REDIRECT_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
  }, [enabled]);

  return null;
};

// ---- Advertica Direct Link ----
const ADVERTICA_DIRECT_LINK_URL = 'https://data527.click/0c723ba4c8fa723d9287/8e889f05a8/?placementName=default';

interface AdverticaDirectLinkProps {
  enabled?: boolean;
  className?: string;
}

/**
 * Clean, clearly labeled sponsored Direct Link card for Advertica.
 * Preserves exact publisher tracking URL, uses safe external link attributes
 * (no window.open), and never rewards users for clicking.
 */
export const AdverticaDirectLink: React.FC<AdverticaDirectLinkProps> = ({
  enabled = true,
  className = '',
}) => {
  if (!enabled) return null;

  return (
    <aside
      aria-label="স্পন্সরড লিংক বিজ্ঞাপন"
      className={`w-full max-w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 ${className}`}
    >
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>স্পন্সরড বিজ্ঞাপন</span>
        <span>Advertica</span>
      </div>
      <a
        href={ADVERTICA_DIRECT_LINK_URL}
        target="_blank"
        rel="noopener noreferrer nofollow sponsored"
        className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-violet-50 px-4 py-3 text-left transition-colors hover:border-blue-300 hover:from-blue-100/80 hover:to-violet-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">স্পন্সরড অফার দেখুন</p>
          <p className="truncate text-xs text-slate-500">নতুন ট্যাবে খুলবে · ক্লিকের জন্য কোনো পয়েন্ট দেওয়া হয় না</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white">
          <span>ভিজিট করুন</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </span>
      </a>
    </aside>
  );
};
