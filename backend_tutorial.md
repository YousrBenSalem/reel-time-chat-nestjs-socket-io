# Tutoriel Complet : Création du Backend Chat Temps Réel

Ce guide vous accompagne pas à pas pour recréer le backend de l'application de chat, de l'initialisation du projet jusqu'au lancement.

## Prérequis

- **Node.js** installé.
- **NestJS CLI** installé globalement : `npm i -g @nestjs/cli`
- **PostgreSQL** installé et lancé.

---

## Étape 1 : Initialisation du Projet

Ouvrez votre terminal et exécutez :

```bash
nest new reel-time-chat
cd reel-time-chat
```

Choisissez `npm` comme gestionnaire de paquets si demandé.

## Étape 2 : Installation des Dépendances

Installez les paquets nécessaires pour WebSocket, TypeORM et PostgreSQL :

```bash
npm install @nestjs/websockets @nestjs/platform-socket.io socket.io typeorm pg @nestjs/typeorm
```

## Étape 3 : Configuration de la Base de Données

1.  Créez une base de données PostgreSQL nommée `chat_db`.
2.  Modifiez [src/app.module.ts](file:///c:/Users/Client/Desktop/reel-time-chat/src/app.module.ts) pour configurer la connexion :

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ChatModule } from './chat/chat.module';
import { User } from './entities/user.entity';
import { Room } from './entities/room.entity';
import { Message } from './entities/message.entity';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'admin', // VOTRE MOT DE PASSE
      database: 'chat_db',
      entities: [User, Room, Message],
      synchronize: true, // Uniquement pour le développement
    }),
    ChatModule,
  ],
})
export class AppModule {}
```

## Étape 4 : Création des Entités

Créez un dossier `src/entities` et ajoutez les fichiers suivants :

**src/entities/user.entity.ts**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToMany } from 'typeorm';
import { Message } from './message.entity';
import { Room } from './room.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Column({ default: false })
  isOnline: boolean;

  @OneToMany(() => Message, (message) => message.sender)
  messages: Message[];

  @ManyToMany(() => Room, (room) => room.participants)
  rooms: Room[];
}
```

**src/entities/room.entity.ts**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable, OneToMany } from 'typeorm';
import { User } from './user.entity';
import { Message } from './message.entity';

@Entity()
export class Room {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column({ default: 'GROUP' })
    type: string;

    @ManyToMany(() => User, (user) => user.rooms)
    @JoinTable()
    participants: User[];

    @OneToMany(() => Message, (message) => message.room)
    messages: Message[];
}
```

**src/entities/message.entity.ts**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';
import { Room } from './room.entity';

@Entity()
export class Message {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    content: string;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => User, (user) => user.messages)
    sender: User;

    @ManyToOne(() => Room, (room) => room.messages)
    room: Room;
}
```

## Étape 5 : Création des Modules et Services

Générez les ressources avec la CLI :

```bash
nest g module chat
nest g service users
nest g service rooms
nest g service messages
```

Implémentez la logique dans chaque service (voir le code source du projet pour les détails complets de `findOrCreate`, `create`, etc.).

## Étape 6 : Le Gateway WebSocket (Le Cœur du Chat)

Créez `src/chat/chat.gateway.ts`. C'est ici que la magie opère :

```typescript
import { WebSocketGateway, SubscribeMessage, MessageBody, ConnectedSocket, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
// ... imports des services

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway {
    @WebSocketServer() server: Server;
    private userSockets: Map<number, string[]> = new Map();

    constructor(
        private usersService: UsersService,
        private roomsService: RoomsService,
        private messagesService: MessagesService
    ) {}

    // Gère la connexion
    async handleConnection(client: Socket) {
        // Logique de connexion, stockage du socket, mise à jour du statut
    }

    // Gère la création de room
    @SubscribeMessage('createRoom')
    async handleCreateRoom(@MessageBody() data, @ConnectedSocket() client: Socket) {
        // Créer la room et notifier SEULEMENT les participants
    }

    // Gère l'envoi de message
    @SubscribeMessage('sendMessage')
    async handleSendMessage(@MessageBody() data, @ConnectedSocket() client: Socket) {
        // Sauvegarder et émettre 'newMessage' à la room
    }
}
```

N'oubliez pas d'ajouter `ChatGateway` dans les `providers` de `ChatModule`.

## Étape 7 : Le Frontend

Créez un dossier `public` à la racine et ajoutez `index.html`. Ce fichier contient le HTML, CSS et le JavaScript client qui se connecte via `socket.io-client`.

## Étape 8 : Lancer !

```bash
npm run start:dev
```

Rendez-vous sur `http://localhost:3000`.
