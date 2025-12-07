// utils/NetworkUtils.js
import {STATE_ID} from "../config/serverConfig.js";

// 原 MessageHandler.sendJson
export function sendJson(ws, opcode, jsonObj) {
    const jsonStr = JSON.stringify(jsonObj);
    const bufferStr = Buffer.from(jsonStr, 'utf8');
    const packet = Buffer.concat([
        Buffer.from([opcode]),
        bufferStr
    ]);
    ws.send(packet);
}

// 原 MessageHandler.sendDbErr
export function sendDbErr(ws, opcode) {
    const stateId = STATE_ID.DB_ERR;
    sendJson(ws, opcode, {stateId});
}

// 原 MessageHandler.broadcastToRoom
// 注意：这里需要 gameServer 实例才能查找玩家，稍后处理
export function broadcastToRoom(gameServer, room, packet) {
    const players = [];
    for (const uid of room.getPlayers()) {
        // 这里需要 gameServer 来查找 player 对象
        const p = gameServer.getPlayerByUid(uid);
        if (p) players.push(p);
    }
    for (const player of players) {
        player.ws.send(packet);
    }
}