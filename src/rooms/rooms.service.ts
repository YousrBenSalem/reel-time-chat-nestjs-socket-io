import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class RoomsService {
    constructor(
        @InjectRepository(Room)
        private roomRepository: Repository<Room>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
    ) { }

    // async create(name: string, type: 'DIRECT' | 'GROUP', participantIds: number[]): Promise<Room> {
    //     const participants = await this.userRepository.findBy({
    //         id: In(participantIds)
    //     });

    //     // Check if direct room already exists
    //     if (type === 'DIRECT' && participants.length === 2) {
    //         const user1Id = participants[0].id;
    //         const user2Id = participants[1].id;

    //         // Use QueryBuilder to find a room that has exactly these two participants
    //         const existingRoom = await this.roomRepository
    //             .createQueryBuilder('room')
    //             .innerJoin('room.participants', 'p')
    //             .where('room.type = :type', { type: 'DIRECT' })
    //             .andWhere('p.id IN (:...ids)', { ids: [user1Id, user2Id] })
    //             .groupBy('room.id')
    //             .having('COUNT(p.id) = 2')
    //             .getOne();

    //         if (existingRoom) {
    //             // Return the full room object with relations
    //             const fullRoom = await this.findOne(existingRoom.id);
    //             if (fullRoom) return fullRoom;
    //         }
    //     }

    //     const room = this.roomRepository.create({ name, type, participants });
    //     return this.roomRepository.save(room);
    // }
    async create(name: string, type: 'DIRECT' | 'GROUP', participantIds: number[]): Promise<Room> {
    if (participantIds.length < 2) {
        throw new BadRequestException('A room must have at least 2 participants');
    }

    // Récupère les utilisateurs (avec leurs relations si besoin)
    const participants = await this.userRepository.findBy({
        id: In(participantIds),
    });

    if (participants.length !== participantIds.length) {
        throw new BadRequestException('One or more participant IDs are invalid');
    }

    // ------------------------------------------------------------------
    // 1. DIRECT ROOM : on cherche un room existant avec EXACTEMENT ces 2 users
    // ------------------------------------------------------------------
    if (type === 'DIRECT') {
        if (participants.length !== 2) {
            throw new BadRequestException('Direct room must have exactly 2 participants');
        }

        const [user1, user2] = participants;

        const existingDirectRoom = await this.roomRepository
            .createQueryBuilder('room')
            .innerJoinAndSelect('room.participants', 'p') // on charge déjà les participants
            .where('room.type = :type', { type: 'DIRECT' })
            .andWhere('p.id IN (:...ids)', { ids: [user1.id, user2.id] })
            .groupBy('room.id')
            .having('COUNT(DISTINCT p.id) = 2')
            .getOne();

        if (existingDirectRoom) {
            return existingDirectRoom; // déjà complet grâce à innerJoinAndSelect
        }
    }

    // ------------------------------------------------------------------
    // 2. GROUP ROOM : on cherche un groupe existant avec EXACTEMENT les mêmes membres
    // ------------------------------------------------------------------
    if (type === 'GROUP') {
        // On trie les IDs pour garantir l'ordre identique quelle que soit la façon dont on reçoit le tableau
        const sortedIds = [...participantIds].sort((a, b) => a - b);

        const existingGroupRoom = await this.roomRepository
            .createQueryBuilder('room')
            .innerJoinAndSelect('room.participants', 'p')
            .where('room.type = :type', { type: 'GROUP' })
            .andWhere('p.id IN (:...ids)', { ids: sortedIds })
            .groupBy('room.id')
            .having('COUNT(DISTINCT p.id) = :count', { count: sortedIds.length })
            .getOne();

        if (existingGroupRoom) {
            // Optionnel : on peut vérifier que le nom est identique ou le mettre à jour
            // if (existingGroupRoom.name !== name) {
            //     existingGroupRoom.name = name;
            //     await this.roomRepository.save(existingGroupRoom);
            // }
            return existingGroupRoom;
        }
    }

    // ------------------------------------------------------------------
    // 3. Aucun doublon trouvé → on crée la nouvelle room
    // ------------------------------------------------------------------
    const room = this.roomRepository.create({
        name,
        type,
        participants,
    });

    return await this.roomRepository.save(room);
}

    async findByUser(userId: number): Promise<Room[]> {
        return this.roomRepository.find({
            where: { participants: { id: userId } },
            relations: ['participants'],
        });
    }

    async findOne(id: number): Promise<Room | null> {
        return this.roomRepository.findOne({ where: { id }, relations: ['participants'] });
    }
}
