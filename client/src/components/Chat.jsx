import { useState, useEffect, useRef } from "react";
import * as fns from 'date-fns'
import {
    Box,
    Paper,
    CardHeader,
    CardContent,
    Divider,
    Typography,
    TextField,
    Button,
    List,
    Stack,
    Drawer
} from "@mui/material";

import SendIcon from '@mui/icons-material/Send';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';



const Chat = (props) => {

    const [messageText, setMessageText] = useState("");

    const handleSendMessage = () => {
        if (!messageText) return;

        // --- /edit command ---
        // Format: /edit <newText>
        if (messageText.startsWith("/edit")) {
            const newText = messageText.slice("/edit".length).trimStart();
            // Guard: do not emit if resulting text is empty/whitespace
            if (newText.trim()) {
                props.editMessage && props.editMessage(newText);
            }
            setMessageText('');
            return;
        }

        // --- /del command ---
        if (messageText.trim() === "/del") {
            props.deleteMessage && props.deleteMessage();
            setMessageText('');
            return;
        }

        // --- Regular message ---
        props.sendMessage(messageText);
        setMessageText('');

        const { userName, roomName } = props;
        props.notifyTyping && props.notifyTyping({ roomName, userName, isTyping: false });
    }

    const handleMessageTextChange = (e) => {
        setMessageText(e.target.value);

        const startedTyping = messageText == "" && e.target.value != "";
        const finishedTyping = messageText != "" && e.target.value == "";

        if (startedTyping || finishedTyping) {
            const { userName, roomName } = props;
            let typingInfo = { roomName, userName, isTyping: startedTyping };
            props.notifyTyping && props.notifyTyping(typingInfo);
        }
    }

    /* Room Menu */

    const renderMenu = () => {
        const roomInfo = props.roomInfo || {
            roomName: "",
            userCount: 0,
            users: []
        };

        return (
            <Box sx={{ width: 250, padding: "1em" }}>
                <Typography variant="h4">
                    {roomInfo.roomName}
                </Typography>

                <Typography variant="subtitle1" sx={{ mb: 2 }}>
                    {roomInfo.userCount} current user(s)
                </Typography>

                <Divider sx={{ mb: 2 }} />

                <List>
                    {roomInfo.users.map((user, index) => (
                        <Typography
                            key={index}
                            sx={{ color: user.color, mb: 1 }}
                        >
                            {user.userName}
                        </Typography>
                    ))}
                </List>
            </Box>
        );
    };

    const [menuOpen, setMenuOpen] = useState(false);

    /* Message Rendering */

    const lastMessageRef = useRef(null);

    const renderMessage = (message, index) => {

        /* New Day Messages */
        if (message.newDay) {
            return (
                <div key={index} ref={lastMessageRef} style={{ marginBottom: "1em" }}>
                    <Typography variant="h6" textAlign="center">
                        <strong>{message.text}</strong>
                    </Typography>
                </div>
            );
        }

        /* Typing Feedback */
        if (message.typingFeedback) {
            return (
                <Typography key="typing-feedback" ref={lastMessageRef} variant="body1"
                    textAlign="center" sx={{ marginBottom: "1em" }}
                >
                    <i>{message.text}</i>
                </Typography>
            );
        }

        /* Timestamp */
        const messageTimestamp = message.timestamp
            ? fns.format(new Date(message.timestamp), "HH:mm")
            : "";

        /* Meta / System Messages (sender === '') */
        if (message.sender == '') {
            return (
                <div key={index} ref={lastMessageRef} style={{ marginTop: "1em", marginBottom: "1em" }}>
                    <Typography variant="h6" textAlign="center">
                        <i>{message.text}</i>
                    </Typography>
                    <Typography variant="body2" textAlign="center">
                        <i>{messageTimestamp}</i>
                    </Typography>
                </div>
            );
        }

        /* User Messages */
        const yourOwnMessage = message.sender == props.userName;
        const messageClassName = yourOwnMessage ? "user-message" : "message";

        // --- Deleted message rendering ---
        if (message.deletedAt) {
            const deletedTimestamp = fns.format(new Date(message.deletedAt), "HH:mm");
            return (
                <div key={index} ref={lastMessageRef} className={messageClassName}>
                    <div className="message-bubble" style={{ borderColor: message.color, opacity: 0.5 }}>
                        <Typography variant="h6" className="message-text" sx={{ color: message.color }}>
                            <strong>{message.sender}</strong>
                        </Typography>
                        {/* No text shown for deleted messages */}
                        <Typography variant="body2" sx={{ textAlign: "right" }}>
                            <i>(deleted) {deletedTimestamp}</i>
                        </Typography>
                    </div>
                </div>
            );
        }

        // --- Edited message rendering ---
        const editedTimestamp = message.editedAt
            ? fns.format(new Date(message.editedAt), "HH:mm")
            : null;

        return (
            <div key={index} ref={lastMessageRef} className={messageClassName}>
                <div className="message-bubble" style={{ borderColor: message.color }}>
                    <Typography variant="h6" className="message-text" sx={{ color: message.color }}>
                        <strong>{message.sender}</strong>
                    </Typography>
                    <Typography variant="h6" className="message-text">
                        {message.text}
                    </Typography>
                    <Typography variant="body2" sx={{ textAlign: "right" }}>
                        {/* Show "(edited) HH:mm" if edited, otherwise just "HH:mm" */}
                        {editedTimestamp
                            ? <i>(edited) {editedTimestamp}</i>
                            : <i>{messageTimestamp}</i>
                        }
                    </Typography>
                </div>
            </div>
        );
    }

    /* Chat Log */

    const renderChatLog = () => {
        const chat = props.chatLog ?? [];
        const chatWithSpecialMessages = [];

        let lastMessage = null;
        chat.forEach(message => {
            if (!lastMessage || fns.getDay(new Date(lastMessage.timestamp)) !== fns.getDay(new Date(message.timestamp))) {
                chatWithSpecialMessages.push({
                    sender: '',
                    text: fns.format(new Date(message.timestamp), "PPPP"),
                    newDay: true
                });
            }

            chatWithSpecialMessages.push(message);
            lastMessage = message;
        });

        // Typing indicator
        let typing = props.typingUsers.filter(userName => userName != props.userName);

        if (typing.length > 0) {
            let text = "";

            if (typing.length == 1) {
                text = `${typing[0]} is typing...`;
            }
            else if (typing.length == 2) {
                text = `${typing[0]} and ${typing[1]} are typing...`;
            }
            else {
                text = "Multiple users are typing...";
            }

            chatWithSpecialMessages.push({ sender: '', text, typingFeedback: true });
        }

        return chatWithSpecialMessages.map(renderMessage);
    }

    useEffect(() => {
        lastMessageRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [props.chatLog, props.typingUsers]);

    /* Render Component */

    return (
        <Paper elevation={4} sx={{ mt: "0.5em", display: "flex", flexDirection: "column" }}>
            <Drawer anchor="left" open={menuOpen} onClose={() => setMenuOpen(false)}>
                {renderMenu()}
            </Drawer>

            <Stack direction="row" sx={{
                alignItems: "center", justifyContent: "space-between",
                pl: "1em", pr: "1em"
            }}>
                <Button variant="contained" onClick={() => setMenuOpen(true)} >
                    <MenuIcon />
                </Button>
                <CardHeader title={props.roomName} />
                <Button variant="contained" onClick={props.leaveRoom}>
                    <LogoutIcon />
                </Button>
            </Stack>
            <Divider />
            <CardContent>
                <List sx={{ height: "60vh", overflowY: "scroll", textAlign: "left" }}>
                    {renderChatLog()}
                </List>
                <Divider />
                <Box sx={{ mt: "1em", display: "flex", direction: "row", flex: 1 }}>
                    <TextField fullWidth sx={{ mr: "1em", flex: 9 }}
                        value={messageText} onChange={handleMessageTextChange}
                        onKeyDown={e => e.key == "Enter" && handleSendMessage()}
                        placeholder='Type a message, /edit <text>, or /del'
                    />
                    <Button fullWidth variant="contained" sx={{ flex: 1 }} onClick={handleSendMessage}>
                        <SendIcon />
                    </Button>
                </Box>
            </CardContent>
        </Paper>
    );
};

export default Chat;