import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckError,
  HealthCheckService,
  HealthIndicatorResult,
  MongooseHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../common/decorators/public.decorator';
import { RedisService } from '../redis/redis.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly mongoose: MongooseHealthIndicator,
    private readonly redis: RedisService,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.mongoose.pingCheck('mongodb'),
      async (): Promise<HealthIndicatorResult> => {
        const up = await this.redis.ping();
        const result: HealthIndicatorResult = {
          redis: { status: up ? 'up' : 'down' },
        };
        if (!up) throw new HealthCheckError('Redis unreachable', result);
        return result;
      },
    ]);
  }
}
