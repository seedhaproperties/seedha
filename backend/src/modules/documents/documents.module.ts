import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [AuthModule],
  controllers: [DocumentsController],
})
export class DocumentsModule {}
