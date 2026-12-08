import { Optional } from 'sequelize';
import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  Default,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';

export enum SportType {
  PADEL = 'PADEL',
  TENNIS = 'TENNIS',
  BADMINTON = 'BADMINTON',
  SQUASH = 'SQUASH',
}

export enum CourtStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum CourtCurrency {
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
  NGN = 'NGN'
}

interface CourtAttributes {
  id: string;
  name: string;
  sportType: SportType;
  hourlyPrice: string;
  openingTime: string;
  closingTime: string;
  status: CourtStatus;
  currency: CourtCurrency;
  timeZone: string;
  createdAt: Date;
  updatedAt: Date;
}

type CourtCreationAttributes = Optional<
  CourtAttributes,
  'id' | 'status' | 'timeZone' | 'createdAt' | 'updatedAt' | 'currency'
>;

@Table({
  tableName: 'courts',
  timestamps: true,
})
export class Court
  extends Model<CourtAttributes, CourtCreationAttributes>
  implements CourtAttributes
{
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  declare name: string;

  @Column({
    type: DataType.ENUM(...Object.values(SportType)),
    allowNull: false,
  })
  declare sportType: SportType;

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false })
  declare hourlyPrice: string;

  @Column({ type: DataType.TIME, allowNull: false })
  declare openingTime: string;

  @Column({ type: DataType.TIME, allowNull: false })
  declare closingTime: string;

  @Column({
    type: DataType.ENUM(...Object.values(CourtStatus)),
    allowNull: false,
    defaultValue: CourtStatus.ACTIVE,
  })
  declare status: CourtStatus;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    defaultValue: 'UTC',
  })
  declare timeZone: string;

  @Column({
    type: DataType.ENUM(...Object.values(CourtCurrency)),
    allowNull: false,
    defaultValue: CourtCurrency.USD,
  })
  declare currency: CourtCurrency;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
