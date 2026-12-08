import { User, UserRole } from '../../users/models/user.model.js';

interface SeedUser {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
}

export async function seedUsers(): Promise<void> {
  const users: SeedUser[] = [
    {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      password: 'UserPassword123!',
      role: UserRole.USER,
    },
    {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      password: 'UserPassword123!',
      role: UserRole.USER,
    },
    {
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@example.com',
      password: 'AdminPassword123!',
      role: UserRole.ADMIN,
    },
  ];

  for (const userData of users) {
    const existingUser = await User.findOne({
      where: { email: userData.email },
    });

    if (existingUser) {
      console.log(`User already exists: ${userData.email}`);
      continue;
    }

    await User.create({
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      password: userData.password,
      role: userData.role,
      isActive: true,
    });

    console.log(`Created ${userData.role}: ${userData.email}`);
  }
}
