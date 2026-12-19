import { HttpException } from '@nestjs/common';

/** Kullanıcıya gösterilecek Türkçe mesajlı hata. */
export const fail = (status: number, message: string) => new HttpException({ message, tr: true }, status);
