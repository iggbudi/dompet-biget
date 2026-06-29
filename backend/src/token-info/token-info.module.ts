import { Module } from '@nestjs/common';
import { TokenInfoController } from './token-info.controller.js';

@Module({
  controllers: [TokenInfoController],
})
export class TokenInfoModule {}
