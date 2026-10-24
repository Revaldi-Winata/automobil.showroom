import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { BookingQueryDto } from './dto/booking-query.dto';
import { CreateQuotationDto } from './dto/create-quotation.dto';

@ApiTags('Sales, Quotation & Booking')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get('bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.FINANCE_STAFF,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua reservasi booking unit kendaraan' })
  async findAllBookings(
    @Query() query: BookingQueryDto,
    @CurrentUser() user: { id: number; role: UserRole },
  ) {
    return this.salesService.findAllBookings(query, user);
  }

  @Get('bookings/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.FINANCE_STAFF,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Detail informasi booking unit mobil' })
  async findBookingById(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.findBookingById(id);
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary:
      'Booking unit mobil (Transaksi atomik, AVAILABLE -> RESERVED, tolak double-booking)',
  })
  async createBooking(
    @Body() body: CreateBookingDto,
    @CurrentUser() user?: { id: number; role: UserRole },
  ) {
    return this.salesService.createBooking(body, user);
  }

  @Patch('bookings/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.FINANCE_STAFF,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update status booking (revert unit status jika batal/expired)',
  })
  async updateBookingStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateBookingStatusDto,
    @CurrentUser() user?: { id: number; role: UserRole },
  ) {
    return this.salesService.updateBookingStatus(id, body, user);
  }

  @Get('orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.FINANCE_STAFF,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua Sales Order (SO)' })
  async findAllOrders() {
    return this.salesService.findAllOrders();
  }

  @Get('quotations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua Quotation penawaran harga' })
  async findAllQuotations() {
    return this.salesService.findAllQuotations();
  }

  @Post('quotations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buat surat penawaran harga resmi (Quotation)' })
  async createQuotation(@Body() body: CreateQuotationDto) {
    return this.salesService.createQuotation(body);
  }
}
