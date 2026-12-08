import { NestFactory } from '@nestjs/core';
import { Sequelize } from 'sequelize-typescript';
import { AppModule } from '../app.module.js';
import { createMigrator } from './migration.config.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const sequelize = app.get(Sequelize);
    //const migrator = createMigrator(sequelize);
    const migrator = await createMigrator(sequelize);

    const migrations = await migrator.down();

    if (migrations.length > 0) {
      for (const migration of migrations) {
        console.log(`Rolled back: ${migration.name}`);
      }
    } else {
      console.log('No migration available to roll back.');
    }
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: unknown) => {
  console.error('Migration rollback failed:', error);
  process.exitCode = 1;
});
