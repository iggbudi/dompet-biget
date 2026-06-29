import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsString } from 'class-validator';

export class TokenInfoRequestDto {
  @IsString({ message: 'Parameter chain wajib berupa string.' })
  @IsIn(['bnb', 'trx'], { message: 'Chain "$value" belum didukung.' })
  chain?: string;

  @IsArray({ message: 'Parameter tokens wajib berupa array.' })
  @ArrayMinSize(1, { message: 'Parameter tokens wajib berupa array.' })
  @ArrayMaxSize(100, { message: 'Maksimal 100 token per permintaan.' })
  tokens?: Array<Record<string, unknown>>;
}
