import { Controller, Post, Get, Body, Param, Query, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChatService } from './chat.service.js';
import {
  SendChatMessageDto,
  UnlockChatDto,
  MarkChatPaymentDto,
  ChatWebhookDto,
} from './chat.dto.js';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard.js';

@ApiTags('Chat & Messaging')
@ApiBearerAuth()
@Public()
@UseGuards(JwtAuthGuard)
@Controller(['api/v1/chat', 'api/chat'])
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  private resolveUserId(req: any, explicitUserId?: string): string | undefined {
    return (
      req?.user?.sub ||
      explicitUserId ||
      (req?.headers?.['x-user-id'] as string | undefined) ||
      undefined
    );
  }

  @Post('message')
  @ApiOperation({ summary: 'Send text or photo message between property owner and customer' })
  sendMessage(@Body() dto: SendChatMessageDto, @Request() req: any) {
    const userId = this.resolveUserId(req, dto.userId);
    return this.chatService.sendMessage(dto, userId);
  }

  @Get('status/:propertyId')
  @ApiOperation({ summary: 'Check if direct owner chat is unlocked for property' })
  getChatStatus(
    @Param('propertyId') propertyId: string,
    @Query('userId') queryUserId: string | undefined,
    @Request() req: any,
  ) {
    const userId = this.resolveUserId(req, queryUserId);
    return this.chatService.getChatStatus(propertyId, userId);
  }

  @Post('unlock')
  @ApiOperation({ summary: 'Unlock direct real-time chat after ₹99 payment' })
  unlockChat(@Body() dto: UnlockChatDto, @Request() req: any) {
    const userId = this.resolveUserId(req, dto.userId);
    return this.chatService.unlockChat(dto, userId);
  }

  @Post('mark-paid')
  @ApiOperation({ summary: 'Update in-chat escrow payment prompt status to COMPLETED' })
  markPaymentCompleted(@Body() dto: MarkChatPaymentDto, @Request() req: any) {
    const userId = this.resolveUserId(req, dto.userId);
    return this.chatService.markPaymentCompleted(dto, userId);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List active conversations for the current user' })
  listConversations(
    @Query('userId') queryUserId: string | undefined,
    @Request() req: any,
  ) {
    const userId = this.resolveUserId(req, queryUserId);
    return this.chatService.listConversations(userId);
  }

  @Get('conversation/:propertyId')
  @ApiOperation({ summary: 'Get full conversation history and unlock status for property' })
  getConversation(
    @Param('propertyId') propertyId: string,
    @Query('userId') queryUserId: string | undefined,
    @Request() req: any,
  ) {
    const userId = this.resolveUserId(req, queryUserId);
    return this.chatService.getConversation(propertyId, userId);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Webhook endpoint for receiving real-time chat messages and delivery status' })
  handleWebhook(@Body() dto: ChatWebhookDto) {
    return this.chatService.handleWebhook(dto);
  }
}
