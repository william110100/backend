import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  ServiceUnavailableException,
} from '@nestjs/common';

export function isRetryableStatus(status?: number): boolean {
  if (status === undefined) return true;
  return [429, 500, 502, 503, 504].includes(status);
}

export function toDomainError(status?: number): HttpException {
  if (status === 429) {
    return new ServiceUnavailableException(
      'The assistant is busy — please retry.',
    );
  }
  if (status === undefined || status === 504) {
    return new GatewayTimeoutException(
      'The assistant timed out — please retry.',
    );
  }
  return new BadGatewayException(
    'The assistant is unavailable — please retry.',
  );
}
