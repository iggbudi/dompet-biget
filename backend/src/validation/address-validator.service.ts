import { Injectable } from '@nestjs/common';
import { ChainsService } from '../chains/chains.service.js';

const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/;
const TRON_ADDRESS = /^T[1-9A-HJ-NP-Za-km-z]{32,33}$/;

@Injectable()
export class AddressValidatorService {
  constructor(private readonly chains: ChainsService) {}

  isValidEvmAddress(address: unknown): boolean {
    return typeof address === 'string' && EVM_ADDRESS.test(address.trim());
  }

  isValidTronAddress(address: unknown): boolean {
    return typeof address === 'string' && TRON_ADDRESS.test(address.trim());
  }

  validateBalanceRequest({ chain, address }: { chain: string; address: unknown }) {
    const chainConfig = this.chains.getConfig(chain);
    if (!chainConfig) {
      return { ok: false as const, error: `Chain "${chain}" belum didukung.` };
    }

    const valid =
      chain === 'trx' ? this.isValidTronAddress(address) : this.isValidEvmAddress(address);

    if (!valid) {
      return {
        ok: false as const,
        error: `Alamat tidak valid untuk ${chainConfig.label}. Gunakan format ${chainConfig.addressHint}.`,
      };
    }

    return {
      ok: true as const,
      chainConfig,
      normalizedAddress: String(address).trim(),
    };
  }
}
