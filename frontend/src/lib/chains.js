export const CHAINS = [
  {
    id: 'bnb',
    label: 'BNB Chain',
    nativeSymbol: 'BNB',
    addressHint: '0x... (42 karakter)',
    placeholder: '0x0000000000000000000000000000000000000000',
    supportsWalletConnect: true,
    icon: '🔶',
  },
  {
    id: 'trx',
    label: 'Tron',
    nativeSymbol: 'TRX',
    addressHint: 'T... (33–34 karakter)',
    placeholder: 'TYourTronAddressHere1234567890ABC',
    supportsWalletConnect: false,
    icon: '🔴',
  },
];

export function getChainConfig(chainId) {
  return CHAINS.find((chain) => chain.id === chainId) || CHAINS[0];
}