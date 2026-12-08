import { DataTypes, QueryInterface } from 'sequelize';

export async function up({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.addColumn('courts', 'timeZone', {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'UTC',
  });
}

export async function down({
  context: queryInterface,
}: {
  context: QueryInterface;
}): Promise<void> {
  await queryInterface.removeColumn('courts', 'timeZone');
}
