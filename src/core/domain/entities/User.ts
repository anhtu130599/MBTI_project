export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role: 'user' | 'admin';
  isVerified: boolean;
  emailVerified?: boolean;
  verificationToken?: string | null;
  verificationTokenExpires?: Date | null;
  resetPasswordToken?: string | null;
  resetPasswordExpires?: Date | null;
  personalityType?: string;
  profilePicture?: string;
  avatar?: string;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserDto {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role: 'user' | 'admin';
  isVerified: boolean;
  emailVerified?: boolean;
  personalityType?: string;
  profilePicture?: string;
  avatar?: string;
}

export interface UpdateUserDto {
  username?: string;
  firstName?: string;
  lastName?: string;
  personalityType?: string;
  profilePicture?: string;
  avatar?: string;
}

export interface LoginDto {
  username: string;
  password: string;
}

export type UserResponse = Omit<
  User,
  'password' | 'verificationToken' | 'verificationTokenExpires' | 'resetPasswordToken' | 'resetPasswordExpires'
>;

export interface AuthResponse {
  user: UserResponse;
  token: string;
}
