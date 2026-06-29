import { Injectable } from '@nestjs/common';
import crypto from 'crypto';

@Injectable()
export class BitgetSignService {
  getSignature(
    apiPath: string,
    body: string,
    apiKey: string,
    apiSecret: string,
    timestamp: string,
    queryParams: Record<string, unknown> = {},
  ): string {
    const contentTpl: Record<string, string> = {
      apiPath: '',
      body: '',
      'x-api-key': '',
      'x-api-timestamp': '',
    };

    for (const key of Object.keys(queryParams || {})) {
      contentTpl[key] = '';
    }

    const content: Record<string, string> = {
      apiPath,
      body,
      'x-api-key': apiKey,
      'x-api-timestamp': timestamp,
    };

    for (const [key, value] of Object.entries(queryParams || {})) {
      content[key] = String(value);
    }

    const sortedKeys = Object.keys(contentTpl).sort();
    const sortedContent = Object.fromEntries(sortedKeys.map((key) => [key, content[key]]));
    const payload = JSON.stringify(sortedContent);

    return crypto.createHmac('sha256', apiSecret).update(payload).digest('base64');
  }
}
