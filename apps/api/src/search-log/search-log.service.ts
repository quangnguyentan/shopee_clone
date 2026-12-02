import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { SearchLog } from './entities/search-log.entity';
import { CreateSearchLogDto } from './dto/create-search-log.dto';
import { UserSignalEvent } from '@/kafka/kafka-topics';

@Injectable()
export class SearchLogService {
  constructor(
    @InjectRepository(SearchLog)
    private readonly repo: Repository<SearchLog>,
  ) {}

  // 🔥 Ghi log search keyword
  async create(dto: CreateSearchLogDto, userId?: number) {
    const keyword = dto.keyword?.trim().toLowerCase();
    if (!keyword) return;

    await this.repo.insert({
      keyword,
      product_id: null,
      user_id: userId ?? null,
    });

    return { success: true };
  }

  async recordSignal(event: UserSignalEvent) {
    if (!event || typeof event !== 'object') {
      throw new BadRequestException('Invalid user signal');
    }
    if (event.action !== 'search' && event.action !== 'click') {
      throw new BadRequestException('Unsupported user signal action');
    }
    if (event.keyword !== undefined && typeof event.keyword !== 'string') {
      throw new BadRequestException('keyword must be a string');
    }

    const keyword = event.keyword?.trim().toLowerCase() ?? '';
    if (event.action === 'search' && !keyword) {
      throw new BadRequestException('Search signals require a keyword');
    }

    const userId = this.parseSignalId(event.userId, 'userId');
    const productId = this.parseSignalId(event.productId, 'productId');
    if (event.action === 'click' && productId === null) {
      throw new BadRequestException('Click signals require a productId');
    }

    await this.repo.insert({
      keyword,
      product_id: productId,
      user_id: userId,
    });
  }

  private parseSignalId(value: string | number | null | undefined, field: string) {
    if (value === undefined || value === null) return null;
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new BadRequestException(`${field} must be a positive integer`);
    }
    return id;
  }

  findOne(id: number) {
    return this.repo.findOne({ where: { id } });
  }

  remove(id: number) {
    return this.repo.delete(id);
  }

  // 🔥 Top keyword hôm nay
  getTodayTopSearch(limit = 10) {
    return this.repo.manager.query(
      `
      SELECT keyword, COUNT(*)::int AS count
      FROM search_logs
      WHERE created_at::date = CURRENT_DATE
        AND keyword <> ''
      GROUP BY keyword
      ORDER BY count DESC
      LIMIT $1
      `,
      [limit],
    );
  }

  // 🔥 Suggest keyword
  suggest(keyword: string, limit = 10) {
    return this.repo.manager.query(
      `
      SELECT keyword, COUNT(*)::int AS count
      FROM search_logs
      WHERE keyword <> '' AND keyword ILIKE $1
      GROUP BY keyword
      ORDER BY count DESC
      LIMIT $2
      `,
      [`${keyword}%`, limit],
    );
  }
}
