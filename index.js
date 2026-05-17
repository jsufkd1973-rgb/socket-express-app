const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" }
});

let reportsList = []; 
let followersGroup = {}; 
let activityLogs = {};   

io.on('connection', (socket) => {
    console.log('مستخدم اتصل بالتطبيق: ' + socket.id);

    socket.on('join', (userId) => {
        socket.userId = userId;
        console.log(`المستخدم ${userId} نشط الآن.`);
    });

    socket.on('send_message', (data) => {
        io.emit('receive_message', data); 
    });

    socket.on('send_voice', (voiceData) => {
        io.emit('receive_message', {
            sender: voiceData.senderId,
            type: 'voice',
            url: voiceData.voiceUrl,
            duration: voiceData.duration
        });
    });

    socket.on('submit_report', (reportData) => {
        const newReport = {
            id: "rep_" + Date.now(),
            reporterSocketId: socket.id, 
            reportedBy: reportData.senderName,
            offenderId: reportData.targetUserId,
            violatingContent: reportData.violatingContent,
            time: new Date().toLocaleString()
        };
        reportsList.push(newReport);
        socket.emit('report_success', { message: "شكراً لك! تم استلام بلاغك وسيقوم الدعم الفني بمراجعته فوراً." });
        io.emit('admin_new_report', newReport);
    });

    socket.on('admin_resolve_report', (data) => {
        reportsList = reportsList.filter(r => r.id !== data.reportId);
        let messageToReporter = data.actionType === 'banned' 
            ? "شكراً لبلاغك! قمنا بمراجعته وتم اتخاذ إجراء بحق المستخدم المخالف."
            : "شكراً لبلاغك، قمنا بمراجعة المحتوى ولم نجد مخالفة للقوانين.";
        
        socket.to(data.reporterSocketId).emit('report_feedback', { message: messageToReporter });
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`السيرفر يعمل بنجاح على المنفذ ${PORT}`);
});
