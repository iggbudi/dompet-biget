export const BNB_USDT_CONTRACT = '0x55d398326f99059fF775485246999027B3197955';
export const BNB_USDC_CONTRACT = '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d';

export const BNB_PRIORITY_TOKENS = [
  { contract: BNB_USDT_CONTRACT, symbol: 'USDT', name: 'Tether USD' },
  { contract: BNB_USDC_CONTRACT, symbol: 'USDC', name: 'USD Coin' },
];

const KNOWN_CONTRACTS = Object.fromEntries(
  BNB_PRIORITY_TOKENS.map((token) => [token.contract.toLowerCase(), token]),
);

export function getKnownBnbToken(contract: string) {
  return KNOWN_CONTRACTS[(contract || '').toLowerCase()] || null;
}
