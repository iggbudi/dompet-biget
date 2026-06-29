export const TRX_USDT_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

export const TRX_PRIORITY_TOKENS = [
  { contract: TRX_USDT_CONTRACT, symbol: 'USDT', name: 'Tether USD' },
];

const KNOWN_CONTRACTS = Object.fromEntries(
  TRX_PRIORITY_TOKENS.map((token) => [token.contract, token]),
);

export function getKnownTrxToken(contract: string) {
  return KNOWN_CONTRACTS[contract] || null;
}
