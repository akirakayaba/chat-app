import express from "express";
import http from "http";
import { Server } from "socket.io";
import * as data from "./data.js";
import * as colors from "./color.js";

// Reads PORT from the OS, the --env-file flag, or defaults to 9000
const PORT = process.env.PORT || 9000;

// The express server (configured, then passed to httpServer)
const app = express();

// Allows static hosting content of the public/ folder
app.use(express.static('public'));

// Parses incoming requests with JSON payloads
app.use(express.json());

// Custom application-level middleware for logging all requests
app.use((req, _res, next) => {
    const timestamp = new Date(Date.now());
    console.log(`[${timestamp.toDateString()} ${timestamp.toTimeString()}] / ${timestamp.toISOString()}`);
    console.log(req.method, req.hostname, req.path);
    console.log('headers:', req.headers);
    console.log('body:', req.body);
    next();
});

// Creating an httpServer using the express configuration
const httpServer = http.createServer(app);

// New socket server
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

/* Helper function for sending room details */
const emitRoomInfo = async (roomName) => {
    const sockets = await io.in(roomName).fetchSockets();

    const users = sockets.map(s => ({
        userName: s.data.userName,
        color: s.data.color
    }));

    const roomInfo = {
        roomName,
        userCount: users.length,
        users
    };

    io.to(roomName).emit("room info", roomInfo);
};

// Socket event handling
io.on("connect", socket => {
    console.log("New connection", socket.id);

    socket.on("join", async joinInfo => {

        const { roomName, userName } = joinInfo;

        if (data.isUserNameAvailable(userName)) {
            socket.data = joinInfo;
            socket.data.color = colors.getRandomColor();

            socket.join(roomName);

            socket.on("disconnect", async () => {
                data.unregisterUser(userName);
                colors.releaseColor(socket.data.color);

                if (roomName) {
                    const leaveMessage = { sender: '', text: `${userName} has left room` }
                    data.addMessage(roomName, leaveMessage);
                    io.to(roomName).emit("chat update", data.roomLog(roomName));
                }

                await emitRoomInfo(roomName);
                data.updateTypingStatus(roomName, userName, false);
                io.to(roomName).emit("typing", data.getTypingUsers(roomName));
            });

            data.registerUser(userName);
            socket.emit("typing", data.getTypingUsers(roomName));

            socket.on("typing", typingInfo => {
                const { roomName, userName, isTyping } = typingInfo;
                data.updateTypingStatus(roomName, userName, isTyping);
                io.to(roomName).emit("typing", data.getTypingUsers(roomName));
            });

            socket.on("message", text => {
                const { roomName, userName, color } = socket.data;
                const messageInfo = { sender: userName, text, color };
                console.log(roomName, messageInfo);

                data.addMessage(roomName, messageInfo);
                io.to(roomName).emit("chat update", data.roomLog(roomName));
            });


            // editInfo: { roomName, userName, newText }
            socket.on("edit", editInfo => {
                const { roomName, userName } = socket.data;
                const { newText } = editInfo;

                // Guard: newText must be a non-empty, non-whitespace string
                if (!newText || !newText.trim()) {
                    console.log(`Edit rejected for ${userName}: empty/whitespace text`);
                    return;
                }

                const edited = data.editMessage(roomName, userName, newText.trim());
                if (edited) {
                    console.log(`Message edited by ${userName} in ${roomName}`);
                    io.to(roomName).emit("chat update", data.roomLog(roomName));
                } else {
                    console.log(`No message found to edit for ${userName} in ${roomName}`);
                }
            });

  
            // deleteInfo: { roomName, userName }
            socket.on("delete", deleteInfo => {
                const { roomName, userName } = socket.data;

                const deleted = data.deleteMessage(roomName, userName);
                if (deleted) {
                    console.log(`Message deleted by ${userName} in ${roomName}`);
                    io.to(roomName).emit("chat update", data.roomLog(roomName));
                } else {
                    console.log(`No message found to delete for ${userName} in ${roomName}`);
                }
            });

            data.addMessage(roomName, { sender: '', text: `${userName} has joined room` });
            await emitRoomInfo(roomName);
            io.to(roomName).emit("chat update", data.roomLog(roomName));
        }
        else {
            joinInfo.error = `The name ${userName} is already taken`;
        }

        socket.emit("join-response", joinInfo);

        socket.data.userName = userName;
        socket.join(roomName);
        io.to(socket.id).emit("joined", roomName);
    });
});

// Start the server
httpServer.listen(PORT, () => console.log(`Listening on port ${PORT}`));