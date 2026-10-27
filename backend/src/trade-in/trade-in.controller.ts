import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TradeInService } from './trade-in.service';
import { CreateTradeInAppraisalDto } from './dto/create-trade-in-appraisal.dto';
import { ApproveTradeInDto } from './dto/approve-trade-in.dto';
import { TradeInQueryDto } from './dto/trade-in-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk layanan Appraisal Tukar Tambah / Trade-In (Modul 6.2).
 */
@ApiTags('Trade-In Appraisal')
@Controller('trade-in')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TradeInController {
  constructor(private readonly tradeInService: TradeInService) {}

  @Post('appraise')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Catat hasil inspeksi dan taksiran awal appraisal mobil bekas (Sales / Manager / Admin)',
  })
  @ApiResponse({ status: 201, description: 'Data appraisal berhasil dicatat.' })
  @ApiResponse({ status: 404, description: 'Sales Order tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Data trade-in untuk Sales Order ini sudah ada.' })
  recordAppraisal(@Body() dto: CreateTradeInAppraisalDto) {
    return this.tradeInService.recordAppraisal(dto);
  }

  @Patch(':id/approve')
  @Roles(UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Persetujuan / Penolakan nilai taksiran appraisal oleh Sales Manager (TC-FIN-03)',
    description: 'Jika disetujui, tradeInAllowance otomatis dikreditkan ke Sales Order dalam transaksi atomik.',
  })
  @ApiResponse({ status: 200, description: 'Keputusan appraisal berhasil diproses.' })
  @ApiResponse({ status: 404, description: 'Data appraisal tidak ditemukan.' })
  approveAppraisal(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveTradeInDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.tradeInService.approveAppraisal(id, dto, currentUser);
  }

  @Get()
  @Roles(
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Daftar rekaman appraisal Trade-In dengan filter dan paginasi',
  })
  @ApiResponse({ status: 200, description: 'Daftar trade-in berhasil diambil.' })
  findAll(@Query() query: TradeInQueryDto) {
    return this.tradeInService.findAll(query);
  }

  @Get(':id')
  @Roles(
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Detail satu rekaman appraisal Trade-In',
  })
  @ApiResponse({ status: 200, description: 'Detail trade-in berhasil diambil.' })
  @ApiResponse({ status: 404, description: 'Data trade-in tidak ditemukan.' })
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.tradeInService.findById(id);
  }
}
