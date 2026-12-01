import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { Msg91Service } from './msg91.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CloudinaryModule } from '../cloudinary/cloudinary.module.js';

@Module({
  imports: [
    CloudinaryModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:
          config.get<string>('JWT_SECRET') ||
          process.env.JWT_SECRET ||
          'seedha_properties_jwt_secret_2026_secure_key',
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRATION') ||
            process.env.JWT_EXPIRATION ||
            '7d') as any,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, Msg91Service, JwtAuthGuard],
  exports: [AuthService, Msg91Service, JwtModule, JwtAuthGuard],
})
export class AuthModule {}
