import { randomUUID } from "node:crypto";
import type { ChangePasswordInput, LoginInput, SignupInput } from "@ft/core";
import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { parseCookie } from "cookie";
import { Prisma, type User } from "../generated/prisma/client.js";
import { UsersService } from "../users/users.service.js";
import { PasswordService } from "./password.service.js";
import { SESSION_COOKIE } from "./session.js";

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

@Injectable()
export class AuthService {
  private readonly dummyHash: Promise<string>;

  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
  ) {
    this.dummyHash = passwords.hash(randomUUID());
  }

  async signup(input: SignupInput): Promise<User> {
    const passwordHash = await this.passwords.hash(input.password);
    try {
      return await this.users.create({ email: input.email, passwordHash });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException("An account with this email already exists");
      }
      throw error;
    }
  }

  async changePassword(user: User, input: ChangePasswordInput): Promise<void> {
    if (!user.passwordHash) {
      throw new BadRequestException("This account signs in with 42 and has no password");
    }
    if (!(await this.passwords.verify(user.passwordHash, input.currentPassword))) {
      throw new BadRequestException({
        message: "Wrong current password",
        fields: { currentPassword: ["Wrong password"] },
      });
    }
    await this.users.setPassword(user.id, await this.passwords.hash(input.newPassword));
  }

  async validateCredentials(input: LoginInput): Promise<User | null> {
    const user = await this.users.findByEmail(input.email);
    const passwordHash = user?.passwordHash ?? (await this.dummyHash);
    const matches = await this.passwords.verify(passwordHash, input.password);
    return matches && user ? user : null;
  }

  /** A signed session token for this user (stored in the cookie, see session.ts). */
  createSessionToken(user: User): Promise<string> {
    return this.jwt.signAsync({ sub: String(user.id) });
  }

  async userFromCookieHeader(header: string | undefined): Promise<User | null> {
    const token = header ? parseCookie(header)[SESSION_COOKIE] : undefined;
    const userId = token ? await this.userIdFromToken(token) : null;
    return userId === null ? null : this.users.findById(userId);
  }

  private async userIdFromToken(token: string): Promise<number | null> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token);
      const id = Number(payload.sub);
      return Number.isInteger(id) && id > 0 ? id : null;
    } catch {
      return null; // expired, edited, or signed with another secret
    }
  }
}
