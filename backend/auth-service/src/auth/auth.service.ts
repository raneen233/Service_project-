import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { HydratedDocument, isValidObjectId, Model } from 'mongoose';
import { randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { User } from './user.schema.js';
import { LoginDto, RegisterDto } from './auth.dto.js';

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  const candidate = await scryptAsync(password, salt, 64);
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.users.exists({ email })) throw new ConflictException('Email already registered');
    const user = await this.users.create({
      email,
      name: dto.name,
      passwordHash: await hashPassword(dto.password),
      role: dto.role ?? 'student',
    });
    return this.issueToken(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ email: dto.email.toLowerCase() }).exec();
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Wrong email or password');
    }
    return this.issueToken(user);
  }

  async me(userId: string) {
    const user = isValidObjectId(userId) ? await this.users.findById(userId).exec() : null;
    if (!user) throw new NotFoundException('User not found');
    return { id: String(user._id), name: user.name, email: user.email, role: user.role };
  }

  private async issueToken(user: HydratedDocument<User>) {
const accessToken = await this.jwt.signAsync({ userId: String(user._id), role: user.role, name: user.name });    return {
      accessToken,
      user: { id: String(user._id), name: user.name, email: user.email, role: user.role },
    };
  }
}