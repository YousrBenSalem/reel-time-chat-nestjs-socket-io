# NestJS Real-time Chat Application

Application de chat temps réel avec NestJS, PostgreSQL et Socket.io.

## Prérequis

- Node.js
- PostgreSQL (Serveur en cours d'exécution)

## Installation

1.  Installer les dépendances (déjà fait si vous avez suivi les étapes):
    ```bash
    npm install
    ```

2.  **Configuration Base de Données**:
    - Assurez-vous que PostgreSQL est lancé.
    - Créez une base de données nommée `chat_db`.
    - Vérifiez les identifiants dans `src/app.module.ts`:
        ```typescript
        username: 'postgres',
        password: 'password', // Mettez votre mot de passe ici
        ```

3.  **Lancer l'application**:
    ```bash
    npm run start:dev
    ```

4.  **Utilisation**:
    - Ouvrez votre navigateur sur `http://localhost:3000`.
    - Entrez un nom d'utilisateur (ex: "Alice") et cliquez sur "Join".
    - Ouvrez un **autre onglet** ou une fenêtre privée.
    - Entrez un autre nom (ex: "Bob") et rejoignez.
    - Créez une "Room" (Groupe).
    - Discutez en temps réel !

## Structure du Code

- **src/app.module.ts**: Point d'entrée, configuration de la BDD et des fichiers statiques.
- **src/chat/**: Module principal du chat.
    - `chat.gateway.ts`: Gère les connexions WebSocket (Socket.io). C'est ici que les messages sont reçus et envoyés aux clients.
    - `chat.service.ts`: Contient la logique métier (sauvegarder en BDD, créer des utilisateurs/rooms).
    - `entities/`: Définition des tables de la base de données (User, Room, Message).
- **public/index.html**: Le frontend (Interface Utilisateur). Il se connecte au backend via `socket.io-client`.

## Fonctionnalités

- **Authentification Simple**: Création automatique de l'utilisateur basé sur le pseudo.
- **Groupes**: Création de groupes de discussion.
- **Temps Réel**: Les messages apparaissent instantanément sans recharger la page.
- **Historique**: Les messages sont sauvegardés en base de données.
