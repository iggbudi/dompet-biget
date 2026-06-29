import { Global, Module } from '@nestjs/common';
import { AddressValidatorService } from './address-validator.service.js';

@Global()
@Module({
  providers: [AddressValidatorService],
  exports: [AddressValidatorService],
})
export class ValidationModule {}
