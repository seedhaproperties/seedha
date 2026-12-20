import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PrismaService } from '../../database/prisma.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@ApiTags('Documents')
@Controller('api/v1/documents')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DocumentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('my')
  async getMyDocuments(@Request() req: any) {
    const userId = req.user?.sub;
    if (!userId) return [];
    return this.prisma.userDocument.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post()
  async createDocument(
    @Body() body: { name: string; category?: string; fileName?: string; fileType?: string; fileUrl: string },
    @Request() req: any,
  ) {
    const userId = req.user?.sub;
    return this.prisma.userDocument.create({
      data: {
        userId,
        name: body.name,
        category: body.category || 'KYC',
        fileName: body.fileName || null,
        fileType: body.fileType || null,
        fileUrl: body.fileUrl,
        status: 'Pending',
      },
    });
  }

  @Delete(':id')
  async deleteDocument(@Param('id') id: string, @Request() req: any) {
    const userId = req.user?.sub;
    await this.prisma.userDocument.deleteMany({
      where: { id, userId },
    });
    return { deleted: true, id };
  }
}
