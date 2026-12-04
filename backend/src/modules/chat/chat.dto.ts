import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendChatMessageDto {
  @ApiProperty({ example: 'prop-buy-1' })
  @IsString()
  @IsNotEmpty()
  propertyId!: string;

  @ApiPropertyOptional({ example: 'usr_1794812268930' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ example: 'Venkatesh Rao' })
  @IsOptional()
  @IsString()
  ownerName?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsString()
  ownerPhone?: string;

  @ApiPropertyOptional({ example: 'Modern Villa in Jubilee Hills' })
  @IsOptional()
  @IsString()
  propertyTitle?: string;

  @ApiPropertyOptional({ example: 'Rahul Sharma' })
  @IsOptional()
  @IsString()
  senderName?: string;

  @ApiPropertyOptional({ example: 'USER', description: 'USER | OWNER | ADMIN | SYSTEM' })
  @IsOptional()
  @IsString()
  senderType?: string;

  @ApiPropertyOptional({ example: 'CUSTOMER', description: 'CUSTOMER | OWNER' })
  @IsOptional()
  @IsString()
  senderRole?: string;

  @ApiPropertyOptional({ example: 'Hi, is this property available for physical visit this Sunday?' })
  @IsOptional()
  @IsString()
  text?: string;

  @ApiPropertyOptional({ example: 'Hi, is this property available?' })
  @IsOptional()
  @IsString()
  message?: string;

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isPaymentPrompt?: boolean;

  @ApiPropertyOptional({ example: 2000 })
  @IsOptional()
  @IsNumber()
  paymentAmount?: number;

  @ApiPropertyOptional({ example: 'PENDING' })
  @IsOptional()
  @IsString()
  paymentStatus?: string;

  @ApiPropertyOptional({ example: 'TXN_123456' })
  @IsOptional()
  @IsString()
  paymentTxnId?: string;
}

export class UnlockChatDto {
  @ApiProperty({ example: 'prop-buy-1' })
  @IsString()
  @IsNotEmpty()
  propertyId!: string;

  @ApiPropertyOptional({ example: 'usr_1794812268930' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ example: 'TXN_UNLOCK_99' })
  @IsOptional()
  @IsString()
  paymentTxnId?: string;

  @ApiPropertyOptional({ example: 99 })
  @IsOptional()
  @IsNumber()
  amount?: number;

  @ApiPropertyOptional({ example: 'Venkatesh Rao' })
  @IsOptional()
  @IsString()
  ownerName?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsString()
  ownerPhone?: string;

  @ApiPropertyOptional({ example: 'Rahul Sharma' })
  @IsOptional()
  @IsString()
  senderName?: string;

  @ApiPropertyOptional({ example: 'Modern Villa in Jubilee Hills' })
  @IsOptional()
  @IsString()
  propertyTitle?: string;
}

export class MarkChatPaymentDto {
  @ApiProperty({ example: 'prop-buy-1' })
  @IsString()
  @IsNotEmpty()
  propertyId!: string;

  @ApiPropertyOptional({ example: 'msg-id-1' })
  @IsOptional()
  @IsString()
  messageId?: string;

  @ApiPropertyOptional({ example: 'TXN_TOKEN_2000' })
  @IsOptional()
  @IsString()
  paymentTxnId?: string;

  @ApiPropertyOptional({ example: 2000 })
  @IsOptional()
  @IsNumber()
  amount?: number;

  @ApiPropertyOptional({ example: 'COMPLETED' })
  @IsOptional()
  @IsString()
  paymentStatus?: string;

  @ApiPropertyOptional({ example: 'usr_1794812268930' })
  @IsOptional()
  @IsString()
  userId?: string;
}

export class ChatWebhookDto {
  @ApiProperty({ example: 'message.received' })
  @IsString()
  @IsNotEmpty()
  event!: string;

  @ApiProperty({ example: { conversationId: 'c-1', text: 'Confirmed visit' } })
  @IsNotEmpty()
  payload!: any;
}
