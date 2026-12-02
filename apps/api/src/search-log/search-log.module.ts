import { Module } from '@nestjs/common';
import { SearchLogService } from './search-log.service';
import { SearchLogController } from './search-log.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SearchLog } from './entities/search-log.entity';
import { Session } from '@/session/entities/session.entity';
import { SearchLogConsumer } from './search-log.consumer';

@Module({
  imports: [TypeOrmModule.forFeature([SearchLog, Session])],
  controllers: [SearchLogController, SearchLogConsumer],
  providers: [SearchLogService],
})
export class SearchLogModule {}
