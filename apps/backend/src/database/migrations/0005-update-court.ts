import { DataTypes, QueryInterface } from 'sequelize';

export async function up({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.addColumn('courts', 'currency', {
    type: DataTypes.ENUM('USD', 'EUR', 'GBP', 'NGN'),
    allowNull: false,
    defaultValue: 'USD',
  });
}

export async function down({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.removeColumn('courts', 'currency');
  await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_courts_currency";');
}