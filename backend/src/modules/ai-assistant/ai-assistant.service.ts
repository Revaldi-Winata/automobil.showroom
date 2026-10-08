import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class AIAssistantService {
  constructor(private prisma: PrismaService) {}

  async handleChatMessage(message: string, sessionId?: string) {
    // Assistive car recommendation logic
    const availableVehicles = await this.prisma.vehicle.findMany({
      where: { status: 'AVAILABLE' },
      include: {
        variant: {
          include: { model: { include: { brand: true } } },
        },
      },
      take: 3,
    });

    const recommendations = availableVehicles.map(
      (v) => `${v.variant.model.brand.name} ${v.variant.model.name} ${v.variant.name} (Rp ${v.price.toString()})`
    );

    return {
      reply: `Halo! Saya asisten pintar AutoMobil. Berdasarkan inventaris saat ini, kami memiliki rekomendasi mobil siap pakai untuk Anda:\n- ${recommendations.join(
        '\n- '
      )}\nApakah Anda ingin melihat detail atau memesan test drive untuk salah satu unit tersebut?`,
      recommendedVehicles: availableVehicles,
      sessionId: sessionId || 'session_' + Date.now(),
    };
  }
}
