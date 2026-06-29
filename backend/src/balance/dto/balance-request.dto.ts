import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class BalanceRequestDto {
  @IsOptional()
  @IsString({ message: 'Parameter chain wajib berupa string.' })
  @IsIn(['bnb', 'trx'], { message: 'Chain "$value" belum didukung.' })
  chain?: string;

  @IsString({ message: 'Parameter address wajib berupa string.' })
  @IsNotEmpty({ message: 'Parameter address wajib diisi.' })
  address?: string;
}
