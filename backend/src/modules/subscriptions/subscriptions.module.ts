import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [AuthModule],
  controllers: [SubscriptionsController],
})
export class SubscriptionsModule {}
