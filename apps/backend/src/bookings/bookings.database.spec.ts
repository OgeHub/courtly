import { randomBytes, randomUUID } from 'node:crypto';
import { Sequelize } from 'sequelize';
import { up } from '../database/migrations/0003-create-bookings.js';

// Use a disposable test database: the migration may install the btree_gist extension.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('PostgreSQL booking exclusion constraint', () => {
  const schema = `booking_test_${randomBytes(8).toString('hex')}`;
  let admin: Sequelize;
  let database: Sequelize;
  let schemaCreated = false;
  const courtId = randomUUID();
  const userId = randomUUID();

  beforeAll(async () => {
    admin = new Sequelize(databaseUrl!, {
      dialect: 'postgres',
      logging: false,
    });
    await admin.query(`CREATE SCHEMA "${schema}"`);
    schemaCreated = true;
    database = new Sequelize(databaseUrl!, {
      dialect: 'postgres',
      schema,
      dialectOptions: { options: `-c search_path=${schema},public` },
      logging: false,
      pool: { max: 4, min: 0 },
    });
    await database.query(
      `CREATE TABLE "${schema}"."users" (id uuid PRIMARY KEY)`,
    );
    await database.query(
      `CREATE TABLE "${schema}"."courts" (id uuid PRIMARY KEY)`,
    );
    await database.query(`INSERT INTO "${schema}"."users" (id) VALUES (:id)`, {
      replacements: { id: userId },
    });
    await database.query(`INSERT INTO "${schema}"."courts" (id) VALUES (:id)`, {
      replacements: { id: courtId },
    });
    await up({ context: database.getQueryInterface() });
  });

  afterAll(async () => {
    if (database) await database.close();
    if (admin) {
      if (schemaCreated) {
        await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
      }
      await admin.close();
    }
  });

  it('allows exactly one concurrent overlap and permits adjacent or cancelled slots', async () => {
    let ready = 0;
    let release!: () => void;
    const barrier = new Promise<void>((resolve) => {
      release = resolve;
    });
    const insert = (id: string) =>
      database.transaction(async (transaction) => {
        ready++;
        if (ready === 2) release();
        await barrier;
        await database.query(
          `INSERT INTO "${schema}"."bookings"
          (id, "userId", "courtId", "startTime", "endTime", "totalPrice", status, "createdAt", "updatedAt")
         VALUES (:id, :userId, :courtId, '2030-01-02T10:00:00Z', '2030-01-02T11:00:00Z', 25, 'CONFIRMED', NOW(), NOW())`,
          { replacements: { id, userId, courtId }, transaction },
        );
      });

    const results = await Promise.allSettled([
      insert(randomUUID()),
      insert(randomUUID()),
    ]);
    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    const failure = results.find((result) => result.status === 'rejected');
    expect(failure).toMatchObject({ reason: { original: { code: '23P01' } } });

    await database.query(
      `INSERT INTO "${schema}"."bookings"
        (id, "userId", "courtId", "startTime", "endTime", "totalPrice", status, "createdAt", "updatedAt")
       VALUES (:id, :userId, :courtId, '2030-01-02T11:00:00Z', '2030-01-02T12:00:00Z', 25, 'CONFIRMED', NOW(), NOW())`,
      { replacements: { id: randomUUID(), userId, courtId } },
    );
    await database.query(
      `UPDATE "${schema}"."bookings" SET status = 'CANCELLED' WHERE "startTime" = '2030-01-02T10:00:00Z'`,
    );
    await expect(
      database.query(
        `INSERT INTO "${schema}"."bookings"
        (id, "userId", "courtId", "startTime", "endTime", "totalPrice", status, "createdAt", "updatedAt")
       VALUES (:id, :userId, :courtId, '2030-01-02T10:00:00Z', '2030-01-02T11:00:00Z', 25, 'CONFIRMED', NOW(), NOW())`,
        { replacements: { id: randomUUID(), userId, courtId } },
      ),
    ).resolves.toBeDefined();
  });
});
