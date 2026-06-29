import { isAndroid, isIOS, isBitgetInAppBrowser } from './platform';

const BITGET_DOWNLOAD_URL = 'https://web3.bitget.com/en/wallet-download';
const DEEP_LINK_TIMEOUT_MS = 2500;

function encodeWcUri(uri) {
  return encodeURIComponent(uri);
}

function getDeepLinkUrl(wcUri) {
  const encoded = encodeWcUri(wcUri);

  if (isAndroid()) {
    return `https://bkcode.vip/wc?uri=${encoded}`;
  }

  if (isIOS()) {
    return `https://bkcode.vip/wc?uri=${encoded}`;
  }

  return `https://bkcode.vip/wc?uri=${encoded}`;
}

export function getBitgetDownloadUrl() {
  return BITGET_DOWNLOAD_URL;
}

export function openBitgetDeepLink(wcUri) {
  if (isBitgetInAppBrowser()) return false;

  const url = getDeepLinkUrl(wcUri);

  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  iframe.src = url;
  document.body.appendChild(iframe);

  setTimeout(() => {
    try {
      document.body.removeChild(iframe);
    } catch {
      // already removed
    }
  }, 3000);

  return true;
}

export function startDeepLinkWithFallback(wcUri, onFallback) {
  if (isBitgetInAppBrowser()) {
    return () => {};
  }

  const opened = openBitgetDeepLink(wcUri);
  if (!opened) return () => {};

  let cleaned = false;
  const timeout = setTimeout(() => {
    if (!cleaned && !document.hidden) {
      onFallback?.();
    }
    cleaned = true;
  }, DEEP_LINK_TIMEOUT_MS);

  function onVisibilityChange() {
    if (document.hidden && !cleaned) {
      cleaned = true;
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    if (!cleaned) {
      cleaned = true;
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}
