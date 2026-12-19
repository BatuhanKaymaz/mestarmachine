import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { env } from '../common/env';
import { fail } from '../common/fail';

@Injectable()
export class ImagesService {
  /** İçerik gerçekten görsel mi bakılır, WebP olarak yeniden kodlanır (EXIF düşer), küçük resim üretilir. */
  async store(bytes: Buffer) {
    const input = () => sharp(bytes, { limitInputPixels: 40_000_000 });
    let full: Buffer, small: Buffer;
    try {
      const { format } = await input().metadata();
      if (!['jpeg', 'png', 'webp'].includes(format ?? '')) throw new Error('format');
      full = await input().rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      small = await input().rotate().resize({ width: 400, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    } catch {
      throw fail(400, 'Yalnız JPEG, PNG veya WebP yüklenebilir.');
    }
    const id = randomUUID();
    await mkdir(env.uploadDir, { recursive: true });
    await writeFile(path.join(env.uploadDir, `${id}.webp`), full);
    await writeFile(path.join(env.uploadDir, `${id}-0.webp`), small);
    return { file: `/uploads/${id}.webp`, thumb: `/uploads/${id}-0.webp` };
  }

  async remove(images: { file: string; thumb: string }[]) {
    for (const url of images.flatMap((i) => [i.file, i.thumb]))
      await unlink(path.join(env.uploadDir, path.basename(url))).catch(() => {});
  }
}
