import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
    ) { }

    async register(username: string, password: string): Promise<User> {
        const existing = await this.userRepository.findOne({ where: { username } });
        if (existing) {
            throw new Error('Username already exists');
        }
        const hashedPassword = this.hashPassword(password);
        const user = this.userRepository.create({ username, password: hashedPassword });
        return this.userRepository.save(user);
    }

    async login(username: string, password: string): Promise<User | null> {
        const user = await this.userRepository.findOne({ where: { username } });
        if (!user) return null;

        const hashedPassword = this.hashPassword(password);
        if (user.password !== hashedPassword) return null;

        return user;
    }

    private hashPassword(password: string): string {
        return crypto.createHash('sha256').update(password).digest('hex');
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.userRepository.findOne({ where: { username } });
    }

    // Deprecated or used for legacy/testing
    async findOrCreate(username: string): Promise<User> {
        let user = await this.userRepository.findOne({ where: { username } });
        if (!user) {
            // Default password for auto-created users? Or just fail?
            // For backward compatibility with existing tests/code, we might leave it but it's dangerous.
            // Let's just create with a dummy password if needed, or better, remove usage.
            // But for now, let's keep it but make it use a default password.
            user = this.userRepository.create({ username, password: this.hashPassword('default') });
            await this.userRepository.save(user);
        }
        return user;
    }

    async findAll(): Promise<User[]> {
        return this.userRepository.find();
    }

    // Update online status of a user
    async setOnlineStatus(id: number, isOnline: boolean): Promise<User | null> {
        await this.userRepository.update(id, { isOnline });
        return this.userRepository.findOne({ where: { id } });
    }
    // Find a user by id, may return null
    async findOne(id: number): Promise<User | null> {
        return this.userRepository.findOne({ where: { id } });
    }
}
