import {WebSocketServer} from 'ws';
import {GameServer} from "./GameServer.js";
import {DbManager} from "./managers/DbManager.js";

DbManager.createPool();

const wss = new WebSocketServer({port: 8080});

const server = new GameServer(wss)
// 定义消息ID常量
const MSG_TYPE = {
    MSG_REGISTER: 0x01,
    MSG_LOGIN: 0x02,
    MSG_TRANSFER: 0x03
}

console.log("服务器已启动，监听端口 8080...");



