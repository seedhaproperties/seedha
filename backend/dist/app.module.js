var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module.js';
import { RedisModule } from './modules/redis/redis.module.js';
import { JobsModule } from './modules/jobs/jobs.module.js';
import { EmailModule } from './modules/email/email.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { PropertiesModule } from './modules/properties/properties.module.js';
import { SiteVisitsModule } from './modules/site-visits/site-visits.module.js';
import { PropertyManagementModule } from './modules/property-management/property-management.module.js';
import { DocumentsModule } from './modules/documents/documents.module.js';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module.js';
import { HomeLoansModule } from './modules/home-loans/home-loans.module.js';
import { RentalAgreementsModule } from './modules/rental-agreements/rental-agreements.module.js';
import { OwnerBackgroundModule } from './modules/owner-background/owner-background.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { FirebaseNotificationModule } from './modules/firebase-notification/firebase-notification.module.js';
import { CloudinaryModule } from './modules/cloudinary/cloudinary.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { ChatModule } from './modules/chat/chat.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { KeepAliveService } from './common/keep-alive.service.js';
import { validateEnv } from './config/env.validation.js';
let AppModule = class AppModule {
};
AppModule = __decorate([
    Module({
        imports: [
            ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ['.env', '../.env'],
                validate: validateEnv,
            }),
            RedisModule,
            JobsModule,
            DatabaseModule,
            EmailModule,
            AuthModule,
            PropertiesModule,
            SiteVisitsModule,
            PropertyManagementModule,
            DocumentsModule,
            SubscriptionsModule,
            HomeLoansModule,
            RentalAgreementsModule,
            OwnerBackgroundModule,
            AdminModule,
            FirebaseNotificationModule,
            CloudinaryModule,
            EventsModule,
            PaymentsModule,
            ChatModule,
        ],
        controllers: [AppController],
        providers: [AppService, KeepAliveService],
    })
], AppModule);
export { AppModule };
//# sourceMappingURL=app.module.js.map