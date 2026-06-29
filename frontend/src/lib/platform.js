export function isMobile() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function isIOS() {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function isAndroid() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

export function hasBitgetProvider() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.bitkeep?.ethereum || window.bitkeep?.ethreum || window.ethereum?.isBitKeep);
}

export function hasBitgetTronProvider() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.bitkeep?.tronLink ||
      window.bitkeep?.tronWeb ||
      window.tronLink ||
      window.tronWeb,
  );
}

export function isBitgetInAppBrowser() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.bitkeep || hasBitgetProvider() || hasBitgetTronProvider());
}

export function isBitgetInstalled() {
  return hasBitgetProvider();
}

export function isTronLinkInstalled() {
  return hasBitgetTronProvider();
}
