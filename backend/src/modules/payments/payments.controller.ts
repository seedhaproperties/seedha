import { Controller, Post, Get, Body, Request, Query, Headers, Param, UseGuards, SetMetadata } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentOrderDto, VerifyPaymentDto } from './payments.dto.js';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { RateLimitGuard, RateLimit } from '../redis/rate-limit.guard.js';

@ApiTags('Payments & Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller(['api/v1/payments', 'api/payments'])
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Public()
  @Get('config')
  @ApiOperation({ summary: 'Get public Razorpay checkout configuration (keyId & mode)' })
  getPublicConfig() {
    return this.paymentsService.getPublicConfig();
  }

  @Post('create-order')
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 60)
  @ApiOperation({ summary: 'Create a Razorpay / payment gateway order' })
  createOrder(@Body() dto: CreatePaymentOrderDto, @Request() req: any) {
    return this.paymentsService.createOrder(dto, req.user?.sub);
  }

  @Post('verify')
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 60)
  @ApiOperation({ summary: 'Verify Razorpay signature and record transaction status in database' })
  verifyPayment(@Body() dto: VerifyPaymentDto, @Request() req: any) {
    return this.paymentsService.verifyPayment(dto, req.user?.sub);
  }

  @Post('cancel')
  @ApiOperation({ summary: 'Record a cancelled checkout attempt in database' })
  cancelPayment(@Body() dto: VerifyPaymentDto, @Request() req: any) {
    return this.paymentsService.cancelPayment(dto, req.user?.sub);
  }

  @Public()
  @Post('webhook')
  @ApiOperation({ summary: 'Razorpay Webhook receiver for live/test payment events' })
  handleWebhook(
    @Body() payload: any,
    @Headers('x-razorpay-signature') signature?: string,
    @Request() req?: any,
  ) {
    const rawBody = req?.rawBody ? String(req.rawBody) : undefined;
    return this.paymentsService.handleWebhook(payload, signature, rawBody);
  }

  @UseGuards(RolesGuard)
  @SetMetadata('roles', ['ADMIN'])
  @Post(':id/refund')
  @ApiOperation({ summary: 'Process refund for a payment transaction' })
  processRefund(@Param('id') id: string, @Body('reason') reason?: string) {
    return this.paymentsService.processRefund(id, reason);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get current user payment transaction history and receipts' })
  getMyTransactions(@Query('phone') phone?: string, @Request() req?: any) {
    return this.paymentsService.getMyTransactions(req?.user?.sub, phone);
  }

  @UseGuards(RolesGuard)
  @SetMetadata('roles', ['ADMIN'])
  @Get('all')
  @ApiOperation({ summary: 'Get all platform transactions (Admin / Management View)' })
  getAllTransactions() {
    return this.paymentsService.getAllTransactions();
  }

  @Get('terms-and-conditions')
  @ApiOperation({ summary: 'Get Payment Gateway Terms and Conditions' })
  getTerms() {
    return this.paymentsService.getTermsAndConditions();
  }
}
