import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

/**
 * Bootstrap entry point aplikasi backend AutoMobil IMS.
 * Menjalankan server NestJS pada port 5000, mengaktifkan CORS untuk frontend Vite,
 * dan mengonfigurasi Swagger API Documentation.
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Mengaktifkan CORS untuk frontend Vite (port 5173 dan localhost)
  app.enableCors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  });

  // Validasi global request DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Global prefix untuk API endpoints
  app.setGlobalPrefix('api');

  // Konfigurasi Swagger OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('AutoMobil IMS API')
    .setDescription('Integrated Dealer Management System REST API Documentation')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 5000;
  await app.listen(port);
  console.log(`AutoMobil IMS Backend is running on: http://localhost:${port}/api`);
  console.log(`Swagger Documentation available at: http://localhost:${port}/api/docs`);
}

bootstrap();
