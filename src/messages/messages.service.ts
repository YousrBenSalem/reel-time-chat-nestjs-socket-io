import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from '../entities/message.entity';
import { User } from '../entities/user.entity';
import { Room } from '../entities/room.entity';

@Injectable()
export class MessagesService {
    constructor(
        @InjectRepository(Message)
        private messageRepository: Repository<Message>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(Room)
        private roomRepository: Repository<Room>,
    ) { }

    async create(roomId: number, userId: number, content: string): Promise<Message> {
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

    async findByRoom(roomId: number): Promise<Message[]> {
        return this.messageRepository.find({
            where: { room: { id: roomId } },
            relations: ['sender'],
            order: { createdAt: 'ASC' },
        });
    }
}
