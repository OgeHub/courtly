import { Optional } from 'sequelize';
import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  Default,
  ForeignKey,
  BelongsTo,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';

import { User } from '../../users/models/user.model.js';
import { Court, CourtCurrency } from '../../courts/models/court.model.js';

export enum BookingStatus {
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
}

export enum BookingPeriod {
  UPCOMING = 'UPCOMING',
  PAST = 'PAST',
}

interface BookingAttributes {
  id: string;
  userId: string;
  courtId: string;
  startTime: Date;
  endTime: Date;
  totalPrice: string;
  currency: CourtCurrency;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

type BookingCreationAttributes = Optional<
  BookingAttributes,
  'id' | 'status' | 'createdAt' | 'updatedAt'
>;

@Table({
  tableName: 'bookings',
  timestamps: true,
})
export class Booking
  extends Model<BookingAttributes, BookingCreationAttributes>
  implements BookingAttributes
{
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare userId: string;

  @ForeignKey(() => Court)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare courtId: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  declare startTime: Date;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  declare endTime: Date;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
  })
  declare totalPrice: string;

  @Column({
    type: DataType.STRING(3),
    allowNull: false,
  })
  declare currency: CourtCurrency;

  @Default(BookingStatus.CONFIRMED)
  @Column({
    type: DataType.ENUM(...Object.values(BookingStatus)),
    allowNull: false,
  })
  declare status: BookingStatus;

  @BelongsTo(() => User)
  declare user: User;

  @BelongsTo(() => Court)
  declare court: Court;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
