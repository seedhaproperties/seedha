import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PrismaService } from '../../database/prisma.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@ApiTags('Subscriptions')
@Controller('api/v1/subscriptions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SubscriptionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('status')
  async getStatus(@Request() req: any) {
    const userId = req.user?.sub;
    if (!userId) return { active: false, subscription: null };
    const now = new Date();
    const sub = await this.prisma.userSubscription.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });
    return { active: !!sub, subscription: sub };
  }

  @Post('activate')
  async activate(
    @Body() body: { planId?: string; amount?: number; paymentTxnId?: string },
    @Request() req: any,
  ) {
    const userId = req.user?.sub;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const sub = await this.prisma.userSubscription.create({
      data: {
        userId,
        planId: body.planId || 'seedha_property_pass',
        amount: body.amount ?? 200,
        paymentTxnId: body.paymentTxnId || null,
        status: 'ACTIVE',
        activatedAt: now,
        expiresAt,
      },
    });
    return { active: true, subscription: sub };
  }
}
