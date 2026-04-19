let users = new Set();
class Room {

    /* Static Interface */

    static #rooms = {};

    static get(roomName) {
        if (!Room.#rooms[roomName]) {
            Room.#rooms[roomName] = new Room(roomName);
        }
        return this.#rooms[roomName];
    }

    /* Instance Methods */

    #name = "";
    #log = [];
    #typingUsers = new Set();
    constructor(name) {
        this.#name = name;
    }

    get name() {
        return this.#name;
    }
    get typingUsers() {
        return this.#typingUsers;
    }

    get log() {
        return this.#log;
    }

    addMessage(messageInfo) {
        messageInfo.timestamp = Date.now();
        this.#log.push(messageInfo);
    }

    updateTypingStatus(userName, isTyping) {
        if (isTyping) {
            this.#typingUsers.add(userName);
        }
        else {
            this.#typingUsers.delete(userName);
        }
    }

    /**
     * Finds the last message sent by userName and updates its text.
     * Sets editedAt to the current timestamp.
     * Returns true if a message was found and edited, false otherwise.
     */
    editLastMessage(userName, newText) {
        for (let i = this.#log.length - 1; i >= 0; i--) {
            const msg = this.#log[i];
            // Only edit real user messages (not meta/system messages)
            if (msg.sender === userName && !msg.deletedAt) {
                msg.text = newText;
                msg.editedAt = Date.now();
                return true;
            }
        }
        return false;
    }

    /**
     * Finds the last message sent by userName and soft-deletes it.
     * Sets deletedAt to the current timestamp.
     * Returns true if a message was found and deleted, false otherwise.
     */
    deleteLastMessage(userName) {
        for (let i = this.#log.length - 1; i >= 0; i--) {
            const msg = this.#log[i];
            if (msg.sender === userName && !msg.deletedAt) {
                msg.deletedAt = Date.now();
                return true;
            }
        }
        return false;
    }
}

const registerUser = (userName) => {
    users.add(userName);
    console.log(`User registered: ${userName}`);
}

const unregisterUser = (userName) => {
    users.delete(userName);
    console.log(`User removed: ${userName}`);
}

const isUserNameTaken = (userName) => {
    return users.has(userName);
}

const isUserNameAvailable = (userName) => {
    return !isUserNameTaken(userName);
}

const updateTypingStatus = (roomName, userName, isTyping) => {
    Room.get(roomName).updateTypingStatus(userName, isTyping);
}

const getTypingUsers = (roomName) => {
    return Array.from(Room.get(roomName).typingUsers);
}

const roomLog = roomName => {
    return Room.get(roomName).log;
}

const addMessage = (room, messageInfo) => {
    var timestamp = Date.now()
    messageInfo.timestamp = new Date(timestamp)
    Room.get(room).addMessage(messageInfo);
}

const editMessage = (roomName, userName, newText) => {
    return Room.get(roomName).editLastMessage(userName, newText);
}

const deleteMessage = (roomName, userName) => {
    return Room.get(roomName).deleteLastMessage(userName);
}

export {
    registerUser,
    unregisterUser,
    isUserNameTaken,
    isUserNameAvailable,
    roomLog,
    addMessage,
    editMessage,
    deleteMessage,
    updateTypingStatus,
    getTypingUsers
}