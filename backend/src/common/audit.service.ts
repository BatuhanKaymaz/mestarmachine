import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly db: PrismaService) {}

  async log(who: { id?: string; username: string }, ip: string | undefined, action: string, entity = '—') {
    await this.db.auditLog.create({ data: { userId: who.id, username: who.username.slice(0, 50), action, entity, ip: ip ?? '' } });
  }
}
