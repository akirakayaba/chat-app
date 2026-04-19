import { useState, useEffect, useRef } from "react";

import io from "socket.io-client";

import {
    createTheme,
    ThemeProvider,
} from "@mui/material";

import "./App.css";

const theme = createTheme({
    palette: {
        primary: {
            light: "#d05c87",
            main: "#a4144f",
            dark: "#6f0d35",
            contrastText: "#ffffff"
        }
    }
});

/* Components */

import Header from "./components/Header";
import Login from "./components/Login";
import Chat from "./components/Chat";
import logo from './assets/logo.png'

/* App Component */

function App() {

    const notifyTyping = (typingInfo) => {
        socket.current.emit("typing", typingInfo);
    }
    const [typingUsers, setTypingUsers] = useState([]);

    /* Login */

    const [joinInfo, setJoinInfo] = useState({
        userName: '',
        roomName: '',
        error: ''
    });

    const hasJoined = () => joinInfo.userName && joinInfo.roomName && !joinInfo.error;

    const joinRoom = (joinData) => {
        if (!socket.current || !socket.current.connected) {
            connectToServer();
        }
        socket.current.emit("join", joinData);
    };

    const leaveRoom = () => {
        socket.current.disconnect();
        effectRan.current = false;
        setJoinInfo({
            userName: '',
            roomName: '',
            error: ''
        });
    }

    /* Chat */

    const [chatLog, setChatLog] = useState([]);

    const sendMessage = (text) => {
        socket.current.send(text);
    }

    /**
     * Emits an "edit" event to the server with the new text.
     * The server will find the user's last message and update it.
     */
    const editMessage = (newText) => {
        const { roomName, userName } = joinInfo;
        socket.current.emit("edit", { roomName, userName, newText });
    }

    /**
     * Emits a "delete" event to the server.
     * The server will soft-delete the user's last message.
     */
    const deleteMessage = () => {
        const { roomName, userName } = joinInfo;
        socket.current.emit("delete", { roomName, userName });
    }

    /* WebSocket */

    const effectRan = useRef(false);
    const socket = useRef();

    const [roomInfo, setRoomInfo] = useState({});

    const connectToServer = () => {
        if (effectRan.current) return;

        try {
            const wsServerAddress = window.location.hostname == "localhost" ? "localhost:9000" : "/";
            const ws = io.connect(wsServerAddress);

            ws.on("chat update", setChatLog);
            ws.on('room info', setRoomInfo);
            ws.on("join-response", setJoinInfo);
            ws.on("typing", setTypingUsers);

            socket.current = ws;
            effectRan.current = true;
        }
        catch (e) {
            console.warn(e);
        }
    };

    useEffect(() => {
        connectToServer();
    }, []);

    /* App Rendering */

    return (
        <ThemeProvider theme={theme}>
            <Header title=" Rahul K.A" />

            <div>
                <img src={logo} style={{ width: '100px', margin: '20px' }}></img>
            </div>

            {
                hasJoined() ?
                    <Chat
                        {...joinInfo}
                        sendMessage={sendMessage}
                        editMessage={editMessage}
                        deleteMessage={deleteMessage}
                        chatLog={chatLog}
                        leaveRoom={leaveRoom}
                        roomInfo={roomInfo}
                        notifyTyping={notifyTyping}
                        typingUsers={typingUsers}
                    />
                    : <Login joinRoom={joinRoom} error={joinInfo.error} />
            }

        </ThemeProvider>
    );
}

export default App;