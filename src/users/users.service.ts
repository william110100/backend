import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import type { SecurityConfig } from '../config/config.types';

@Injectable()
export class UsersService {
  private readonly rounds: number;
  private readonly dummyHash: string;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    config: ConfigService,
  ) {
    this.rounds = config.getOrThrow<SecurityConfig>('security').bcryptRounds;
    this.dummyHash = bcrypt.hashSync(
      'unused-placeholder-password',
      this.rounds,
    );
  }

  async create(
    name: string,
    email: string,
    password: string,
  ): Promise<UserDocument> {
    const hashed_password = await bcrypt.hash(password, this.rounds);
    try {
      return await this.userModel.create({ name, email, hashed_password });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
  }

  findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async verifyCredentials(
    email: string,
    password: string,
  ): Promise<UserDocument | null> {
    const user = await this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+hashed_password')
      .exec();

    const matches = await bcrypt.compare(
      password,
      user?.hashed_password ?? this.dummyHash,
    );
    return matches && user ? user : null;
  }
}
