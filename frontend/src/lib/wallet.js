export function getBitgetProvider() {
  if (typeof window === 'undefined') return null;
  return window.bitkeep?.ethereum || window.bitkeep?.ethreum || (window.ethereum?.isBitKeep ? window.ethereum : null) || null;
}

export function getTronLinkProvider() {
  if (typeof window === 'undefined') return null;
  return window.bitkeep?.tronLink || window.tronLink || null;
}

export function getTronWebProvider() {
  if (typeof window === 'undefined') return null;
  return window.bitkeep?.tronWeb || window.tronWeb || null;
}

export function isBitgetInstalled() {
  return Boolean(getBitgetProvider());
}

export function isTronWalletInstalled() {
  return Boolean(getTronLinkProvider() || getTronWebProvider());
}

export async function connectBitgetWallet() {
  const provider = getBitgetProvider();
  if (!provider) {
    throw new Error('Provider Bitget tidak terdeteksi. Buka web ini dari browser internal Bitget Wallet.');
  }

  let accounts = [];
  if (provider.enable) {
    accounts = await provider.enable();
  } else if (provider.request) {
    accounts = await provider.request({ method: 'eth_requestAccounts' });
  }

  const address = accounts?.[0] || provider.selectedAddress;

  if (!address) {
    throw new Error('Tidak ada alamat yang dikembalikan oleh Bitget Wallet.');
  }

  return address;
}

export async function connectTronWallet() {
  const tronLink = getTronLinkProvider();
  const tronWeb = getTronWebProvider();

  if (tronLink?.request) {
    const result = await tronLink.request({ method: 'tron_requestAccounts' });
    const address = result?.data?.address || tronWeb?.defaultAddress?.base58;
    if (address) return address;
  }

  if (tronWeb?.defaultAddress?.base58) {
    return tronWeb.defaultAddress.base58;
  }

  throw new Error('Provider Tron Bitget tidak terdeteksi. Buka web ini dari browser internal Bitget Wallet.');
}

export function isValidEvmAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim());
}

export function isValidTronAddress(address) {
  return /^T[1-9A-HJ-NP-Za-km-z]{32,33}$/.test(address.trim());
}

export function isValidAddressForChain(chain, address) {
  if (chain === 'trx') return isValidTronAddress(address);
  return isValidEvmAddress(address);
}

export function shortenAddress(address) {
  if (!address) return '';
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
