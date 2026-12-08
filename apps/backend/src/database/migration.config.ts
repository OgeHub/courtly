import { Sequelize } from 'sequelize-typescript';
import { Umzug, SequelizeStorage } from 'umzug';
import { readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = dirname(currentFile);

export async function createMigrator(sequelize: Sequelize) {
  const migrationDirectory = join(currentDirectory, 'migrations');

  const files = await readdir(migrationDirectory);

  const extension = currentFile.endsWith('.ts') ? '.ts' : '.js';
  const migrationFiles = files
    .filter((file) => file.endsWith(extension) && !file.endsWith('.d.ts'))
    .sort();

  return new Umzug({
    migrations: await Promise.all(
      migrationFiles.map(async (file) => {
        const path = pathToFileURL(join(migrationDirectory, file)).href;
        const migration = await import(path);
        const name = file.slice(0, -extension.length) + '.ts';
        return { name, path, up: migration.up, down: migration.down };
      }),
    ),

    context: sequelize.getQueryInterface(),

    storage: new SequelizeStorage({
      sequelize,
      tableName: 'SequelizeMeta',
    }),

    logger: console,
  });
}
