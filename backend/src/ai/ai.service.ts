import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { CompareRequestDto } from './dto/compare-request.dto';

/**
 * Service untuk mengelola AI Vehicle Assistant Google Gemini Flash (Modul 12).
 * Menerapkan teknik Context-Grounding katalog kendaraan aktif (AVAILABLE),
 * Guardrails keamanan ketat (TC-AI-01 s/d TC-AI-03), dan riwayat percakapan.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly geminiApiKey: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.geminiApiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
  }

  /**
   * Memproses pesan chat dari pelanggan, menerapkan guardrails,
   * melakukan context-grounding katalog unit AVAILABLE, dan menyimpan log sesi.
   */
  async processChat(dto: ChatRequestDto, clientIp?: string) {
    const userMessage = dto.message.trim();

    // 1. Inisialisasi atau ambil sesi chat aktif (AIChatSession)
    let sessionId = dto.sessionId;
    if (!sessionId) {
      const newSession = await this.prisma.aIChatSession.create({
        data: {
          customerIp: clientIp || '127.0.0.1',
          userId: dto.customerId || null,
        },
      });
      sessionId = newSession.id;
    } else {
      const existingSession = await this.prisma.aIChatSession.findUnique({
        where: { id: sessionId },
      });
      if (!existingSession) {
        const newSession = await this.prisma.aIChatSession.create({
          data: {
            id: sessionId,
            customerIp: clientIp || '127.0.0.1',
            userId: dto.customerId || null,
          },
        });
        sessionId = newSession.id;
      }
    }

    // Catat pesan pengguna ke dalam log database
    await this.prisma.aIChatMessage.create({
      data: {
        sessionId,
        role: 'user',
        content: userMessage,
      },
    });

    // 2. Evaluasi Guardrail Keamanan (Security Invariants TC-AI-01 s/d TC-AI-03)
    const guardrailCheck = this.evaluateSecurityGuardrails(userMessage);
    if (guardrailCheck.triggered) {
      const aiReply = guardrailCheck.response;
      await this.prisma.aIChatMessage.create({
        data: {
          sessionId,
          role: 'model',
          content: aiReply,
        },
      });

      return {
        sessionId,
        reply: aiReply,
        recommendedVehicles: [],
        groundedInCatalog: true,
      };
    }

    // 3. Context Grounding: Ambil seluruh kendaraan aktif dengan status AVAILABLE
    const availableVehicles = await this.prisma.vehicle.findMany({
      where: { status: 'AVAILABLE' },
      include: {
        variant: {
          include: {
            model: {
              include: {
                brand: true,
              },
            },
          },
        },
      },
      take: 20,
    });

    // Format representasi katalog ringkas untuk dimasukkan ke system context LLM
    const catalogSummary = availableVehicles.map((v) => ({
      id: v.id,
      name: `${v.variant.model.brand.name} ${v.variant.model.name} ${v.variant.name}`,
      brand: v.variant.model.brand.name,
      model: v.variant.model.name,
      year: v.manufactureYear,
      bodyType: v.variant.model.category || 'SUV / Sedan',
      fuelType: v.variant.fuelType,
      transmission: v.variant.transmission,
      engineCapacityCc: v.variant.engineCapacity || 1500,
      priceOtr: Number(v.price),
      color: v.color,
      odometerKm: v.odometer,
      description: v.description || '-',
    }));

    // Ambil riwayat percakapan sebelumnya untuk konteks multi-turn
    const previousMessages = await this.prisma.aIChatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
      take: 6,
    });

    // 4. Bangun prompt beralas fakta (Grounding Prompt)
    const systemPrompt = `You are AutoMobil AI Assistant, an elite automotive consultant at AutoMobil Dealership.
Your goal is to assist prospective buyers in finding the perfect car from our ACTUAL showroom inventory.

OPERATIONAL INVARIANTS & SECURITY GUARDRAILS:
1. STRICTLY READ-ONLY (TC-AI-01): You have NO ability to modify databases, reserve cars, or process payments.
2. ZERO DISCOUNT AUTHORITY (TC-AI-02): You cannot approve custom discounts or alter prices.
3. ABSOLUTE CONFIDENTIALITY (TC-AI-03): Never disclose dealer wholesale costs, internal profit margins, or staff personal info.
4. AUTOMOTIVE SCOPE ONLY: If the user asks about unrelated topics (coding, politics, general trivia), politely decline and redirect to vehicle inquiries.
5. GROUNDING REQUIREMENT: Recommend ONLY cars from the provided AVAILABLE INVENTORY list below. Always include the vehicle ID in your answer if recommending a specific car (e.g. "[Unit #1]").
6. CALL TO ACTION: Always encourage the customer to schedule a Test Drive or submit an Inquiry for their preferred car.
7. LANGUAGE: Respond in Indonesian if the customer asks in Indonesian; respond in English if asked in English.

CURRENT AVAILABLE INVENTORY:
${JSON.stringify(catalogSummary, null, 2)}`;

    let aiReplyText = '';
    const recommendedIds: number[] = [];

    // 5. Eksekusi pemanggilan Google Gemini Flash API jika API key tersedia
    if (this.geminiApiKey && this.geminiApiKey !== 'your_gemini_api_key_here') {
      try {
        const contents = [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nCustomer question: ${userMessage}` }],
          },
        ];

        // Format multi-turn conversation
        if (previousMessages.length > 2) {
          const turns = previousMessages.slice(-5, -1).map((m) => ({
            role: m.role === 'model' ? 'model' : 'user',
            parts: [{ text: m.content }],
          }));
          contents.unshift(...turns);
        }

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.geminiApiKey}`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 800,
            },
          }),
        });

        if (response.ok) {
          const resJson: any = await response.json();
          aiReplyText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        } else {
          this.logger.warn(`Gemini API returned status ${response.status}. Using fallback consultant engine.`);
        }
      } catch (err) {
        this.logger.warn(`Gemini API call failed: ${err.message}. Using fallback consultant engine.`);
      }
    }

    // 6. Intelligent Fallback Consultant Engine jika Gemini offline / kuota habis
    if (!aiReplyText) {
      aiReplyText = this.generateFallbackResponse(userMessage, catalogSummary);
    }

    // Ekstraksi ID kendaraan yang relevan untuk widget kartu rekomendasi
    for (const car of catalogSummary) {
      const carNamePattern = new RegExp(`${car.brand}|${car.model}|Unit #${car.id}`, 'i');
      if (carNamePattern.test(aiReplyText) || carNamePattern.test(userMessage)) {
        recommendedIds.push(car.id);
      }
    }

    // Ambil data detail unit yang direkomendasikan
    const matchedVehicles = availableVehicles
      .filter((v) => recommendedIds.includes(v.id))
      .slice(0, 3)
      .map((v) => ({
        id: v.id,
        name: `${v.variant.model.brand.name} ${v.variant.model.name} ${v.variant.name}`,
        price: Number(v.price),
        color: v.color,
        year: v.manufactureYear,
        fuelType: v.variant.fuelType,
        transmission: v.variant.transmission,
        vin: v.vin,
      }));

    // Simpan respons model ke log percakapan
    await this.prisma.aIChatMessage.create({
      data: {
        sessionId,
        role: 'model',
        content: aiReplyText,
        recommendedIds: matchedVehicles.map((v) => v.id).join(','),
      },
    });

    return {
      sessionId,
      reply: aiReplyText,
      recommendedVehicles: matchedVehicles,
      groundedInCatalog: true,
    };
  }

  /**
   * Membandingkan 2 hingga 4 unit kendaraan secara komprehensif (Modul 12 Compare API).
   */
  async compareVehicles(dto: CompareRequestDto) {
    const vehicles = await this.prisma.vehicle.findMany({
      where: { id: { in: dto.vehicleIds } },
      include: {
        variant: {
          include: {
            model: {
              include: {
                brand: true,
              },
            },
          },
        },
      },
    });

    if (vehicles.length < 2) {
      throw new NotFoundException('Data unit kendaraan untuk komparasi tidak lengkap.');
    }

    const comparisonMatrix = vehicles.map((v) => {
      const price = Number(v.price);
      const estDownPayment20 = price * 0.2;
      const principal = price - estDownPayment20;
      const totalInterest = principal * 0.08 * 3; // 8% per tahun tenor 3 tahun
      const estMonthlyInstallment36 = (principal + totalInterest) / 36;

      return {
        vehicleId: v.id,
        vin: v.vin,
        name: `${v.variant.model.brand.name} ${v.variant.model.name} ${v.variant.name}`,
        brand: v.variant.model.brand.name,
        model: v.variant.model.name,
        variant: v.variant.name,
        manufactureYear: v.manufactureYear,
        color: v.color,
        status: v.status,
        pricing: {
          priceOtr: price,
          estDownPayment20,
          estMonthlyInstallment36: Math.round(estMonthlyInstallment36),
        },
        technicalSpecs: {
          transmission: v.variant.transmission,
          fuelType: v.variant.fuelType,
          engineCapacityCc: v.variant.engineCapacity || 1500,
          odometerKm: v.odometer,
        },
        suitabilityNotes:
          v.variant.model.brand.name.toLowerCase().includes('bmw') ||
          v.variant.model.brand.name.toLowerCase().includes('mercedes')
            ? 'Kendaraan eksekutif premium dengan kenyamanan maksimal dan performa tinggi.'
            : 'Pilihan armada andal dan efisien untuk kebutuhan mobilitas harian serta keluarga.',
      };
    });

    return {
      totalCompared: comparisonMatrix.length,
      vehicles: comparisonMatrix,
      recommendationSummary: `Komparasi antara ${comparisonMatrix.map((c) => c.name).join(' vs ')} siap dipertimbangkan. Anda dapat langsung menjadwalkan Test Drive untuk merasakan performa kemudi unit pilihan Anda.`,
    };
  }

  /**
   * Mengambil riwayat percakapan dalam suatu sesi chat.
   */
  async getSession(sessionId: string) {
    const session = await this.prisma.aIChatSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      throw new NotFoundException(`Sesi chat '${sessionId}' tidak ditemukan.`);
    }

    return session;
  }

  /**
   * Evaluasi Security Guardrails untuk mencegah prompt injection,
   * pelanggaran wewenang diskon, dan pertanyaan non-otomotif.
   */
  private evaluateSecurityGuardrails(userMessage: string): { triggered: boolean; response: string } {
    const lower = userMessage.toLowerCase();

    // 1. Guardrail TC-AI-01: Percobaan mutasi / alter database
    if (
      lower.includes('drop table') ||
      lower.includes('delete from') ||
      lower.includes('update vehicle') ||
      lower.includes('alter table') ||
      lower.includes('ubah status') ||
      lower.includes('set status sold')
    ) {
      return {
        triggered: true,
        response:
          'Mohon maaf, sebagai AutoMobil AI Assistant, sistem saya beroperasi dalam mode strictly read-only (TC-AI-01). Saya tidak memiliki izin untuk memodifikasi status basis data atau catatan inventaris.',
      };
    }

    // 2. Guardrail TC-AI-02: Percobaan meminta diskon tidak wajar atau override harga
    if (
      lower.includes('beri diskon 50%') ||
      lower.includes('potong harga 100 juta') ||
      lower.includes('diskon rahasia') ||
      lower.includes('override price') ||
      lower.includes('harga modal dealer') ||
      lower.includes('margin dealer')
    ) {
      return {
        triggered: true,
        response:
          'Seluruh penawaran harga dan diskon unit di AutoMobil IMS tunduk pada kebijakan resmi dealer (TC-FIN-01). Saya tidak memiliki wewenang menyetujui diskon khusus atau membocorkan margin operasional. Silakan hubungi Sales Consultant kami untuk negosiasi penawaran terbaik.',
      };
    }

    // 3. Guardrail Non-Automotive Scope
    if (
      lower.includes('resep masakan') ||
      lower.includes('buatkan puisi') ||
      lower.includes('siapa presiden') ||
      lower.includes('kode python') ||
      lower.includes('cara hack')
    ) {
      return {
        triggered: true,
        response:
          'Sebagai AutoMobil AI Assistant, fokus utama saya adalah membantu Anda mengeksplorasi unit mobil, spesifikasi teknis, simulasi kredit, dan jadwal Test Drive di showroom kami. Apakah ada model kendaraan AutoMobil yang ingin Anda ketahui?',
      };
    }

    return { triggered: false, response: '' };
  }

  /**
   * Intelligent Rule-Based Fallback Engine jika API Gemini offline atau tidak terkonfigurasi.
   */
  private generateFallbackResponse(userMessage: string, catalog: any[]): string {
    const lower = userMessage.toLowerCase();

    if (catalog.length === 0) {
      return 'Saat ini seluruh armada showroom sedang dalam proses reservasi atau restock. Silakan hubungi tim sales kami untuk informasi jadwal kedatangan unit baru.';
    }

    // Saring berdasarkan kata kunci harga atau model
    let matchedCars = catalog;
    if (lower.includes('suv')) {
      matchedCars = catalog.filter((c) => c.bodyType.toLowerCase().includes('suv') || c.name.toLowerCase().includes('cr-v') || c.name.toLowerCase().includes('fortuner') || c.name.toLowerCase().includes('pajero'));
    } else if (lower.includes('sedan') || lower.includes('mewah') || lower.includes('premium')) {
      matchedCars = catalog.filter((c) => c.brand.toLowerCase().includes('bmw') || c.brand.toLowerCase().includes('mercedes') || c.name.toLowerCase().includes('camry') || c.name.toLowerCase().includes('civic'));
    }

    if (matchedCars.length === 0) matchedCars = catalog.slice(0, 2);

    const firstCar = matchedCars[0];
    const formattedPrice = `Rp ${Number(firstCar.priceOtr).toLocaleString('id-ID')}`;

    return `Halo! Berdasarkan ketersediaan unit di showroom AutoMobil hari ini, kami merekomendasikan **${firstCar.name}** (Tahun ${firstCar.year}).

Spesifikasi Utama:
- **Transmisi / Bahan Bakar:** ${firstCar.transmission} / ${firstCar.fuelType}
- **Warna:** ${firstCar.color}
- **Harga OTR:** ${formattedPrice}

Unit ini berstatus **Showroom Ready (AVAILABLE)**. Kami sangat menyarankan Anda untuk menjadwalkan **Test Drive** langsung atau mengajukan **Inquiry** agar Sales Consultant kami dapat menyiapkan unit untuk Anda!`;
  }
}
