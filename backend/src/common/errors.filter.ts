import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client';

const fallback: Record<number, string> = { 401: 'Oturum gerekli.', 403: 'Yetkiniz yok.', 404: 'Bulunamadı.', 413: 'Dosya ya da veri çok büyük.', 429: 'Çok fazla deneme. Biraz bekleyip tekrar deneyin.' };

/** Her hata {message: "Türkçe metin"} döner; iç ayrıntı sızdırılmaz. */
@Catch()
export class ErrorsFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    let status = 500;
    let message = 'Beklenmeyen bir hata oluştu.';
    const plain = (error as { status?: unknown }).status; // gövde ayrıştırıcı hataları
    if (error instanceof HttpException) {
      status = error.getStatus();
      const body = error.getResponse() as { tr?: boolean; message?: string };
      message = (body.tr && body.message) || fallback[status] || 'Geçersiz istek.';
    } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      status = 409;
      message = 'Bu adres ya da ad başka bir kayıtta kullanılıyor.';
    } else if (typeof plain === 'number' && plain < 500) {
      status = plain;
      message = fallback[status] ?? 'Geçersiz istek.';
    } else {
      new Logger('Errors').error(error instanceof Error ? error.stack : String(error));
    }
    host.switchToHttp().getResponse<Response>().status(status).json({ message });
  }
}
