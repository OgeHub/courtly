import { DataTypes, QueryInterface } from 'sequelize';

export async function up({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.createTable('courts', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    sportType: {
      type: DataTypes.ENUM('PADEL', 'TENNIS', 'BADMINTON', 'SQUASH'),
      allowNull: false,
    },
    hourlyPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    openingTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    closingTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
      allowNull: false,
      defaultValue: 'ACTIVE',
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
}

export async function down({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.dropTable('courts');

  await queryInterface.sequelize.query(
    'DROP TYPE IF EXISTS "enum_courts_sportType";',
  );
  await queryInterface.sequelize.query(
    'DROP TYPE IF EXISTS "enum_courts_status";',
  );
}
