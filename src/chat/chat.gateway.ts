import {
    WebSocketGateway,
    SubscribeMessage,
    MessageBody,
    ConnectedSocket,
    WebSocketServer,
    OnGatewayConnection,
    OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UsersService } from '../users/users.service';
import { RoomsService } from '../rooms/rooms.service';
import { MessagesService } from '../messages/messages.service';

@WebSocketGateway({
    cors: {
        origin: '*',
    },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    // Map to store userId -> socketIds (a user might have multiple tabs open)
    private userSockets: Map<number, string[]> = new Map();

    constructor(
        private readonly usersService: UsersService,
        private readonly roomsService: RoomsService,
        private readonly messagesService: MessagesService,
    ) { }

    async handleConnection(client: Socket) {
        try {
            const username = client.handshake.query.username as string;
            if (username) {
                const user = await this.usersService.findByUsername(username);
                if (!user) {
                    console.log(`Connection rejected: User ${username} not found`);
                    client.disconnect();
                    return;
                }
                client.data.user = user;
                console.log(`User connected: ${username} (${user.id})`);

                // Track socket
                const sockets = this.userSockets.get(user.id) || [];
                sockets.push(client.id);
                this.userSockets.set(user.id, sockets);

                // Auto join user's rooms
                const rooms = await this.roomsService.findByUser(user.id);
                rooms.forEach(room => {
                    client.join(`room_${room.id}`);
                });

                // Update online status
                await this.usersService.setOnlineStatus(user.id, true);
                this.broadcastUserList();
            } else {
                console.log('Connection rejected: No username provided');
                client.disconnect();
            }
        } catch (error) {
            console.error('Error in handleConnection:', error);
            client.disconnect();
        }
    }

    async handleDisconnect(client: Socket) {
        const user = client.data.user;
        if (user) {
            console.log(`User disconnected: ${user.username}`);

            // Remove socket
            let sockets = this.userSockets.get(user.id) || [];
            sockets = sockets.filter(id => id !== client.id);
            if (sockets.length === 0) {
                this.userSockets.delete(user.id);
                await this.usersService.setOnlineStatus(user.id, false);
                this.broadcastUserList();
            } else {
                this.userSockets.set(user.id, sockets);
            }
        }
    }

    @SubscribeMessage('createRoom')
    async handleCreateRoom(
        @MessageBody() data: { name: string; type: 'DIRECT' | 'GROUP'; participantIds: number[] },
        @ConnectedSocket() client: Socket,
    ) {
        const user = client.data.user;
        if (!data.participantIds.includes(user.id)) {
            data.participantIds.push(user.id);
        }
        const room = await this.roomsService.create(data.name, data.type, data.participantIds);

        // Notify ONLY participants
        room.participants.forEach(participant => {
            const sockets = this.userSockets.get(participant.id);
            if (sockets) {
                sockets.forEach(socketId => {
                    const socket = this.server.sockets.sockets.get(socketId);
                    if (socket) {
                        socket.join(`room_${room.id}`);
                        socket.emit('roomCreated', room);
                    }
                });
            }
        });

        return room;
    }

    @SubscribeMessage('joinRoom')
    async handleJoinRoom(
        @MessageBody() roomId: number,
        @ConnectedSocket() client: Socket,
    ) {
        // Verify if user is actually in the room? 
        // For now, we trust the client knows which rooms they are in (via findByUser)
        // But for better security, we should check:
        const user = client.data.user;
        const room = await this.roomsService.findOne(roomId);

        if (room && room.participants.some(p => p.id === user.id)) {
            client.join(`room_${roomId}`);
            const messages = await this.messagesService.findByRoom(roomId);
            return messages;
        } else {
            // Not authorized or room doesn't exist
            return [];
        }
    }

    @SubscribeMessage('sendMessage')
    async handleSendMessage(
        @MessageBody() data: { roomId: number; content: string },
        @ConnectedSocket() client: Socket,
    ) {
        const user = client.data.user;
        if (!user) return;

        // Verify membership
        const room = await this.roomsService.findOne(data.roomId);
        if (!room || !room.participants.some(p => p.id === user.id)) {
            return; // Unauthorized
        }

        const message = await this.messagesService.create(data.roomId, user.id, data.content);
        this.server.to(`room_${data.roomId}`).emit('newMessage', message);
        return message;
    }

    @SubscribeMessage('getUsers')
    async handleGetUsers(
        @ConnectedSocket() client: Socket,
    ) {
        const user = client.data.user;
        const users = await this.usersService.findAll();
        // Return all users except self
        return users.filter(u => u.id !== user.id);
    }

    @SubscribeMessage('getMyRooms')
    async handleGetMyRooms(
        @ConnectedSocket() client: Socket,
    ) {
        const user = client.data.user;
        if (!user) return [];
        return this.roomsService.findByUser(user.id);
    }
    async broadcastUserList() {
        const users = await this.usersService.findAll();
        this.server.emit('updateUserList', users);
    }
}
