import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable, OneToMany } from 'typeorm';
import { User } from './user.entity';
import { Message } from './message.entity';

@Entity()
export class Room {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    // 'DIRECT' or 'GROUP'
    @Column({ default: 'GROUP' })
    type: string;

    @ManyToMany(() => User, (user) => user.rooms)
    @JoinTable()
    participants: User[];

    @OneToMany(() => Message, (message) => message.room)
    messages: Message[];
}
