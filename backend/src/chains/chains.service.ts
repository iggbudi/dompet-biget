import { Injectable } from '@nestjs/common';
import { CHAIN_CONFIG, ChainConfig, ChainId } from './chains.config.js';

@Injectable()
export class ChainsService {
  getConfig(chain: string): ChainConfig | null {
    return CHAIN_CONFIG[chain as ChainId] || null;
  }

  getNativeSymbol(chain: string): string {
    return this.getConfig(chain)?.nativeSymbol || 'NATIVE';
  }

  getChainLabel(chain: string): string {
    return this.getConfig(chain)?.label || chain;
  }

  supportedChains() {
    return Object.values(CHAIN_CONFIG);
  }
}
