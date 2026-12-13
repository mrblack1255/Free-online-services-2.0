const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'messages.json');

// Admin password (can also be set via Render Environment Variables)
const ADMIN_PASSWORD = process.env.ADMIN_PASS || 'rxrabbi123';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Create data file if it does not exist
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// Helper functions to read and write messages
const readMessages = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeMessages = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

// 1. Get all messages and replies (GET)
app.get('/api/messages', (req, res) => {
    const messages = readMessages();
    res.json(messages);
});

// 2. Submit a new visitor message (POST)
app.post('/api/messages', (req, res) => {
    const { name, message } = req.body;
    if (!name || !message) {
        return res.status(400).json({ error: 'Name and message are required' });
    }

    const messages = readMessages();
    const newMsg = {
        id: Date.now().toString(),
        name: name.trim(),
        message: message.trim(),
        reply: null,
        timestamp: new Date().toLocaleString()
    };

    // Keep newest message at the top
    messages.unshift(newMsg);
    writeMessages(messages);

    res.status(201).json({ success: true, data: newMsg });
});

// 3. Post an admin reply (POST)
app.post('/api/reply', (req, res) => {
    const { id, reply, password } = req.body;

    if (password !== ADMIN_PASSWORD) {
        return res.status(401).json({ error: 'Unauthorized: Wrong Admin Password!' });
    }

    const messages = readMessages();
    const msgIndex = messages.findIndex(m => m.id === id);

    if (msgIndex === -1) {
        return res.status(404).json({ error: 'Message not found' });
    }

    messages[msgIndex].reply = reply.trim();
    writeMessages(messages);

    res.json({ success: true, data: messages[msgIndex] });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
