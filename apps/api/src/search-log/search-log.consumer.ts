import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from '@/kafka/kafka-topics';
import type { UserSignalEvent } from '@/kafka/kafka-topics';
import { SearchLogService } from './search-log.service';

@Controller()
export class SearchLogConsumer {
  constructor(private readonly searchLogService: SearchLogService) {}

  @EventPattern(KafkaTopics.USER_SIGNALS)
  async handleUserSignal(@Payload() event: UserSignalEvent) {
    await this.searchLogService.recordSignal(event);
  }
}
