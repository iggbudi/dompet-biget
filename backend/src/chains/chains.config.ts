export type ChainId = 'bnb' | 'trx';

export type ChainConfig = {
  id: ChainId;
  label: string;
  nativeSymbol: string;
  addressHint: string;
  placeholder: string;
};

export const CHAIN_CONFIG: Record<ChainId, ChainConfig> = {
  bnb: {
    id: 'bnb',
    label: 'BNB Chain',
    nativeSymbol: 'BNB',
    addressHint: '0x... (42 karakter)',
    placeholder: '0x0000000000000000000000000000000000000000',
  },
  trx: {
    id: 'trx',
    label: 'Tron',
    nativeSymbol: 'TRX',
    addressHint: 'T... (33–34 karakter, base58)',
    placeholder: 'TYourTronAddressHere1234567890ABC',
  },
};
