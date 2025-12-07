import {MSG_TYPE} from "../config/serverConfig.js";

import * as AuthHandler from './handler/AuthHandler.js';
import * as MapHandler from './handler/MapHandler.js';
import {mapMove} from "./handler/MapHandler.js";

const HANDLERS = {
    [MSG_TYPE.REGISTER]: AuthHandler.register,
    [MSG_TYPE.LOGIN]: AuthHandler.login,
    [MSG_TYPE.GET_ACTOR]: AuthHandler.getActorsInfo,
    [MSG_TYPE.CREATE_ACTOR]: AuthHandler.createActor,
    [MSG_TYPE.ENTER_WORLD]: AuthHandler.enterGame,
    // [MSG_TYPE.MOVE]: MapHandler.handleMove,
    [MSG_TYPE.MOVE]: MapHandler.mapMove
    // ... 注册其他消息
};

export class MessageManager {
    /**
     * 游戏服务器
     * @type {GameServer}
     */
    static gameServer = null;

    /**
     * 处理消息
     * @param ws{WebSocket}
     * @param msg{Buffer}
     */
    static processMsg(ws, msg) {
        const {opcode, data} = this.messageDecode(msg);
        const handler = HANDLERS[opcode];
        const {player} = ws;
        if (handler) {
            handler(player, data, this.gameServer);
        } else {
            console.error(`未知消息码: ${opcode}`);
        }
    }

    /**
     *
     * @param msg {Buffer}
     * @returns {{opcode: number, data: Buffer}|null}
     */
    static messageDecode(msg) {
        // data 是 Buffer 类型
        if (msg.length < 1) return null;
        // 1. 读取第一个字节作为 Opcode
        const opcode = msg.readUInt8(0);
        // 2. 截取剩余部分作为 Payload
        const data = msg.subarray(1);
        return {opcode, data};
    }

    /**
     * 同步地图数据
     * @param room{MapRoom}
     * @param pack{Buffer}
     */
    static broadcastMapSync(room, pack) {
        const msgHead = Buffer.allocUnsafe(1)
        msgHead.writeUInt8(MSG_TYPE.MOVE, 0);
        this.broadcastToRoom(room, Buffer.concat([msgHead, pack]));
    }


    /**
     * 同步地图数据
     * @param room{MapRoom}
     */
    static syncMapData(room) {
        const data = room.retrieveSyncData();
        if (!data) return;
        const {leave, move: moveData} = data;
        // 处理新进入的玩家信息
        const newPlayer = room.getNewPlayer();
        if (newPlayer.length > 0) {
            const playersData = [];
            for(const uid of newPlayer) {
                const player = this.gameServer.getPlayerByUid(uid);
                if (!!player) {
                    playersData.push({
                        uid: player.uid,
                        name: player.getActorName(),
                        mapPos: player.getPosition()
                    })
                }
            }
            const opcode = MSG_TYPE.ENTER_MAP;
            const jsonStr = JSON.stringify(playersData);
            const bufferStr = Buffer.from(jsonStr, 'utf8');
            const packet = Buffer.concat([
                Buffer.from([opcode]),
                bufferStr
            ]);
            this.broadcastToRoom(room, packet);
        }
        // 处理移动信息
        // 转化为二进制数据
        const playerCount = moveData.length;
        if (playerCount === 0) return null;
        // TODO 先用move的代码
        const MSG_POS_UPDATE = MSG_TYPE.MOVE;
        const BYTES_PER_PLAYER = 12; // 4(UID) + 4(X) + 4(Y)
        // 1. 计算 Buffer 总大小
        // 头部: 1(ID) + 2(数量) = 3字节
        // 身体: 人数 * 12byte
        const totalSize = 1 + 2 + (playerCount * BYTES_PER_PLAYER);
        // 2. 申请 Buffer 内存
        const buffer = Buffer.allocUnsafe(totalSize);
        // 3. 写入头部信息
        let offset = 0;
        // 写入消息 ID (Offset 0)
        buffer.writeUInt8(MSG_POS_UPDATE, offset);
        offset += 1;
        // 写入玩家数量 (Offset 1, 使用 LE 小端序)
        buffer.writeUInt16LE(playerCount, offset);
        offset += 2;
        // 4. 循环写入每个玩家的数据
        for (const pos of moveData) {
            const {uid, mapX, mapY} = pos;
            // 写入 UID (4byte)
            buffer.writeUInt32LE(uid, offset);
            offset += 4;

            // 写入 X (4byte)
            buffer.writeFloatLE(mapX, offset);
            offset += 4;

            // 写入 Y (4byte)
            buffer.writeFloatLE(mapY, offset);
            offset += 4;
        }
        this.broadcastToRoom(room, buffer);
    }

    static sendJson(ws, opcode, jsonObj) {
        const jsonStr = JSON.stringify(jsonObj);
        const bufferStr = Buffer.from(jsonStr, 'utf8');

        // 拼包：[Opcode (1B)] + [JSON Buffer]
        const packet = Buffer.concat([
            Buffer.from([opcode]),
            bufferStr
        ]);
        ws.send(packet);
    }

    /**
     * 房间广播
     * @param room {Room} 房间
     * @param packet {Buffer} 消息
     */
    static broadcastToRoom(room, packet) {
        const players = [];
        for (const uid of room.getPlayers()) {
            const player = this.gameServer.getPlayerByUid(uid);
            if(!!player){
                players.push(player);
            }
        }
        for (const player of players) {
            const {ws} = player;
            ws.send(packet);
        }
    }
}