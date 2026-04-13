import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { I18nService } from './common/i18n/i18n.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: true,
    }),
  );

  const i18nService = app.get(I18nService);
  app.useGlobalFilters(new HttpExceptionFilter(i18nService));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('KIT GLOBAL API')
    .setDescription('Task management backend auth foundation')
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  // Add global Accept-Language header to all Swagger operations.
  document.components = document.components || {};
  document.components.parameters = document.components.parameters || {};
  document.components.parameters.AcceptLanguage = {
    name: 'accept-language',
    in: 'header',
    required: false,
    description: 'Response language (supported: en, ru, uk)',
    schema: {
      type: 'string',
      enum: ['en', 'ru', 'uk'],
      default: 'en',
    },
  };

  for (const pathItem of Object.values(document.paths || {})) {
    for (const operation of Object.values(pathItem || {})) {
      if (!operation || typeof operation !== 'object') {
        continue;
      }
      const op = operation as { parameters?: Array<Record<string, unknown>> };
      op.parameters = op.parameters || [];
      const hasAcceptLanguage = op.parameters.some(
        (parameter) =>
          parameter.in === 'header' && parameter.name === 'accept-language',
      );
      if (!hasAcceptLanguage) {
        op.parameters.push({ $ref: '#/components/parameters/AcceptLanguage' });
      }
    }
  }

  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT || 3000);
}

void bootstrap();
