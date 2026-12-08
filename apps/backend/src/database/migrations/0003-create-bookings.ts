import { DataTypes, QueryInterface } from 'sequelize';

export async function up({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  // Enables GiST equality comparisons for UUID columns.
  await queryInterface.sequelize.query(
    'CREATE EXTENSION IF NOT EXISTS btree_gist;',
  );

  await queryInterface.createTable('bookings', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    courtId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'courts',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    startTime: {
      type: 'TIMESTAMPTZ',
      allowNull: false,
    },
    endTime: {
      type: 'TIMESTAMPTZ',
      allowNull: false,
    },
    totalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('CONFIRMED', 'CANCELLED'),
      allowNull: false,
      defaultValue: 'CONFIRMED',
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  // Prevent overlapping confirmed bookings for the same court.
  await queryInterface.sequelize.query(`
    ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_no_overlap"
    EXCLUDE USING GIST (
      "courtId" WITH =,
      tstzrange("startTime", "endTime", '[)') WITH &&
    )
    WHERE ("status" = 'CONFIRMED');
  `);

  // Ensure every booking has a valid positive duration.
  await queryInterface.sequelize.query(`
    ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_valid_duration"
    CHECK ("endTime" > "startTime");
  `);
}

export async function down({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.dropTable('bookings');

  await queryInterface.sequelize.query(`
    DROP TYPE IF EXISTS "enum_bookings_status";
  `);
}
