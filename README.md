# Chat App

A real-time chat application where users join named rooms and talk live.

## Features

- Named chat rooms with a live user list
- Unique usernames, each with its own colour
- Typing indicators
- Edit or delete your last message
- Join and leave notices and room history while the server runs

## Tech stack

React 19, Vite, Material UI, Node.js, Express, Socket.IO

## Getting started

Server (port 9000):

```bash
git clone https://github.com/akirakayaba/chat-app.git
cd chat-app
cd server
npm install
node server.js
```

Client, in a second terminal:

```bash
cd client
npm install
npm run dev
```
