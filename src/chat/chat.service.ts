import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../entities/user.entity';
import { Room } from '../entities/room.entity';
import { Message } from '../entities/message.entity';

@Injectable()
export class ChatService {
    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(Room)
        private roomRepository: Repository<Room>,
        @InjectRepository(Message)
        private messageRepository: Repository<Message>,
    ) { }

    async findOrCreateUser(username: string): Promise<User> {
        let user = await this.userRepository.findOne({ where: { username } });
        if (!user) {
            user = this.userRepository.create({ username });
            await this.userRepository.save(user);
        }
        return user;
    }

    async createRoom(name: string, type: 'DIRECT' | 'GROUP', participantIds: number[]): Promise<Room> {
        const participants = await this.userRepository.findBy({
            id: In(participantIds)
        });

        // Check if direct room already exists
        if (type === 'DIRECT' && participants.length === 2) {
            // Logic to check existing direct chat could be added here
            // For simplicity, we just create a new one or return existing if we query it
        }

        const room = this.roomRepository.create({ name, type, participants });
        return this.roomRepository.save(room);
    }

    async getRoomsForUser(userId: number): Promise<Room[]> {
        return this.roomRepository.find({
            where: { participants: { id: userId } },
            relations: ['participants'],
        });
    }

    async addMessage(roomId: number, userId: number, content: string): Promise<Message> {
        const room = await this.roomRepository.findOne({ where: { id: roomId } });
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!room || !user) throw new Error('Room or User not found');

        const message = this.messageRepository.create({
            content,
            sender: user,
            room: room,
        });
        return this.messageRepository.save(message);
    }

    async getMessages(roomId: number): Promise<Message[]> {
        return this.messageRepository.find({
            where: { room: { id: roomId } },
            relations: ['sender'],
            order: { createdAt: 'ASC' },
        });
    }

    async getAllUsers(): Promise<User[]> {
        return this.userRepository.find();
    }
}
