import { useEffect, useState } from 'react';

import { useLocation } from 'react-router-dom';

const key = 'rh-ads-consent';
let loaded = false;
let lastPath;

function trackPageView() {
  const { pathname, href } = window.location;
  if (!loaded || pathname === lastPath || pathname === '/about-us') return;
  lastPath = pathname;
  window.gtag('event', 'page_view', {
    send_to: document.querySelector('meta[name="google-ads-id"]').content,
    page_location: href,
    page_title: document.title,
  });
}

function setTracking(allowed) {
  const enabledInDev =
    import.meta.env.DEV && import.meta.env.VITE_ENABLE_GOOGLE_ADS === 'true';
  const productionHost = [
    'www.rhdetailing.co.uk',
    'rhdetailing.co.uk',
  ].includes(location.hostname);
  if (allowed === loaded || (!productionHost && !enabledInDev)) return;
  const id = document.querySelector('meta[name="google-ads-id"]').content;
  window.dataLayer ||= [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  const denied = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  };
  if (!allowed) {
    gtag('consent', 'update', denied);
    loaded = false;
    location.reload();
    return;
  }
  loaded = true;
  window.gtag = gtag;
  gtag('consent', 'default', denied);
  gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted' });
  gtag('js', new Date());
  gtag('config', id, { send_page_view: false });
  trackPageView();
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);
}

export default function CookieSettings() {
  const { pathname } = useLocation();
  useEffect(trackPageView, [pathname]);

  const [open, setOpen] = useState(false);
  useEffect(() => {
    function restore() {
      let choice;
      try {
        choice = localStorage.getItem(key);
      } catch {
        /* Storage may be blocked. */
      }
      setOpen(!['yes', 'no'].includes(choice));
      setTracking(choice === 'yes');
    }
    restore();
    window.addEventListener('storage', restore);
    return () => window.removeEventListener('storage', restore);
  }, []);
  function choose(allowed) {
    try {
      localStorage.setItem(key, allowed ? 'yes' : 'no');
    } catch {
      /* Apply only to this page. */
    }
    setOpen(false);
    setTracking(allowed);
  }
  return (
    <>
      <button className="cookie-settings" onClick={() => setOpen(true)}>
        Cookie settings
      </button>
      {open && (
        <section className="ads-choice" aria-label="Advertising cookies">
          <p>
            May we use cookies to share visit data with Google and measure how
            our ads perform? <a href="/privacy#advertising">Privacy notice</a>
          </p>
          <button onClick={() => choose(true)}>Accept</button>
          <button onClick={() => choose(false)}>Reject</button>
        </section>
      )}
    </>
  );
}
