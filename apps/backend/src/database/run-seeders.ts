import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { seedUsers } from './seeders/users-seeder.js';
import { seedCourtsAndBookings } from './seeders/courts-bookings-seeder.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    await seedUsers();
    await seedCourtsAndBookings();
    console.log('Seeding completed.');
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: unknown) => {
  console.error('Seeding failed:', error);
  process.exitCode = 1;
});
