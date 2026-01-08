# Tutoriel Complet : Création d'une Application de Chat en Temps Réel avec NestJS

Ce guide vous explique étape par étape comment créer une application de chat en temps réel (comme celle que nous avons construite) de A à Z.

## 1. Prérequis et Installation

Assurez-vous d'avoir **Node.js** installé sur votre machine.

### Installer NestJS CLI
Ouvrez votre terminal et installez l'outil de ligne de commande NestJS :
```bash
npm i -g @nestjs/cli
```

## 2. Création du Projet

Créez un nouveau projet NestJS :
```bash
nest new reel-time-chat
cd reel-time-chat
```
Choisissez `npm` comme gestionnaire de paquets si demandé.

## 3. Installation des Dépendances

Installez les bibliothèques nécessaires pour la base de données (PostgreSQL), les WebSockets (Socket.io) et la gestion des fichiers statiques.

```bash
# Base de données et TypeORM
npm install --save @nestjs/typeorm typeorm pg

# WebSockets
npm install --save @nestjs/websockets @nestjs/platform-socket.io socket.io

# Serveur de fichiers statiques (pour le frontend)
npm install --save @nestjs/serve-static
```

## 4. Configuration de la Base de Données

Modifiez [src/app.module.ts](file:///c:/Users/Client/Desktop/reel-time-chat/src/app.module.ts) pour configurer la connexion à PostgreSQL et servir les fichiers statiques.

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { User } from './entities/user.entity';
import { Room } from './entities/room.entity';
import { Message } from './entities/message.entity';
// ... importez vos modules ici plus tard

@Module({
  imports: [
    // Servir le frontend (index.html) depuis le dossier public
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
    }),
    // Connexion Base de Données
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'admin', // VOTRE MOT DE PASSE
      database: 'chat_db', // NOM DE VOTRE BASE
      entities: [User, Room, Message],
      synchronize: true, // ATTENTION: Uniquement pour le dev (crée les tables auto)
    }),
    // ... autres modules
  ],
})
export class AppModule {}
```

## 5. Création des Modules (Backend)

Générez les ressources pour Users, Chat, Rooms et Messages.

```bash
nest generate module users
nest generate service users
nest generate controller users

nest generate module rooms
nest generate service rooms

nest generate module messages
nest generate service messages

nest generate gateway chat
```

### A. Les Entités (Modèles de Données)

Créez un dossier `src/entities` et ajoutez les fichiers suivants :

**`user.entity.ts`** :
```typescript
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Column()
  password: string; // Haché

  @Column({ default: false })
  isOnline: boolean;

  @OneToMany(() => Message, (message) => message.sender)
  messages: Message[];

  @ManyToMany(() => Room, (room) => room.participants)
  rooms: Room[];
}
```

**`room.entity.ts`** :
```typescript
@Entity()
export class Room {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  type: 'DIRECT' | 'GROUP';

  @ManyToMany(() => User, (user) => user.rooms)
  @JoinTable()
  participants: User[];

  @OneToMany(() => Message, (message) => message.room)
  messages: Message[];
}
```

**`message.entity.ts`** :
```typescript
@Entity()
export class Message {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  content: string;

  @ManyToOne(() => User, (user) => user.messages)
  sender: User;

  @ManyToOne(() => Room, (room) => room.messages)
  room: Room;

  @CreateDateColumn()
  createdAt: Date;
}
```

### B. Logique Métier (Services)

Implémentez la logique dans les services.

**`users.service.ts`** :
- `register(username, password)`: Crée un utilisateur.
- `login(username, password)`: Vérifie le mot de passe.
- `findAll()`: Récupère tous les utilisateurs.

**`rooms.service.ts`** :
- `create(name, type, participantIds)`: Crée une salle avec des participants.
- `findByUser(userId)`: Trouve les salles d'un utilisateur.

**`messages.service.ts`** :
- `create(roomId, userId, content)`: Sauvegarde un message.
- `findByRoom(roomId)`: Récupère l'historique.

### C. WebSocket Gateway (`chat.gateway.ts`)

C'est le cœur du temps réel.

```typescript
@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  // À la connexion
  async handleConnection(client: Socket) {
    // 1. Récupérer le username depuis la query
    // 2. Marquer l'utilisateur comme "En ligne"
    // 3. Rejoindre les salles Socket.io (client.join(`room_${id}`))
    // 4. Diffuser la liste des utilisateurs connectés
  }

  // Recevoir un message
  @SubscribeMessage('sendMessage')
  async handleSendMessage(@MessageBody() data, @ConnectedSocket() client) {
    // 1. Sauvegarder le message en BDD
    // 2. Diffuser à la salle : this.server.to(`room_${roomId}`).emit('newMessage', msg)
  }

  // Créer une salle
  @SubscribeMessage('createRoom')
  async handleCreateRoom(...) {
    // 1. Créer la salle en BDD
    // 2. Notifier les participants pour qu'ils rejoignent la salle en temps réel
  }
}
```

### D. Contrôleur (`users.controller.ts`)

Exposez les API REST pour l'inscription et la connexion.

```typescript
@Post('register')
register(@Body() body) { ... }

@Post('login')
login(@Body() body) { ... }
```

## 6. Frontend (Interface Utilisateur)

Créez un dossier `public` à la racine et ajoutez `index.html`.

1.  **HTML** : Structurez la page avec :
    *   Un formulaire de Login/Register (`#auth-screen`).
    *   Une Sidebar pour la liste des chats et des utilisateurs en ligne.
    *   Une zone de chat principale.
2.  **CSS** : Ajoutez du style pour rendre l'interface agréable.
3.  **JavaScript** :
    *   Utilisez `fetch` pour appeler `/users/register` et `/users/login`.
    *   Utilisez `socket.io-client` pour la connexion temps réel :
        ```javascript
        const socket = io('http://localhost:3000', { query: { username } });
        
        socket.on('newMessage', (msg) => { ... afficher le message ... });
        socket.on('updateUserList', (users) => { ... mettre à jour la sidebar ... });
        ```

## 7. Lancement du Projet

1.  **Configurer CORS** : Dans `main.ts`, ajoutez `app.enableCors()` pour autoriser le frontend à communiquer avec le backend.
2.  **Démarrer le serveur** :
    ```bash
    npm run start:dev
    ```
3.  **Accéder à l'application** :
    Ouvrez votre navigateur sur `http://localhost:3000`.

## Résumé des Commandes

```bash
# 1. Création
nest new mon-chat
cd mon-chat

# 2. Installation
npm i @nestjs/typeorm typeorm pg @nestjs/websockets @nestjs/platform-socket.io socket.io @nestjs/serve-static

# 3. Génération
nest g mo users && nest g s users && nest g co users
nest g mo rooms && nest g s rooms
nest g mo messages && nest g s messages
nest g ga chat

# 4. Développement (Coder les fichiers...)

# 5. Lancement
npm run start:dev
```
