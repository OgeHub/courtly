import { NestFactory } from '@nestjs/core';
import { Sequelize } from 'sequelize-typescript';
import { AppModule } from '../app.module.js';
import { createMigrator } from './migration.config.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const sequelize = app.get(Sequelize);
    const migrator = await createMigrator(sequelize);

    const migrations = await migrator.up();

    if (migrations.length === 0) {
      console.log('Database is already up to date.');
    } else {
      console.log(
        'Migrations completed:',
        migrations.map((m) => m.name),
      );
    }
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: unknown) => {
  console.error('Migration failed:', error);
  process.exitCode = 1;
});
