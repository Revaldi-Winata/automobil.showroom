import { Injectable } from '@nestjs/common';
import { ReportsService } from '../reports/reports.service';

@Injectable()
export class ReportingService {
  constructor(private readonly reportsService: ReportsService) {}

  async getExecutiveKpi() {
    return this.reportsService.getKpiReport();
  }
}
