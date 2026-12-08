import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  welcome(): string {
    return 'Welcome to Courtly API';
  }

  health(): string {
    return 'Courtly API is healthy';
  }
}
