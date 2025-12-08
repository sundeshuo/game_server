const TARGET_FPS = 20;
const INTERVAL = 1000 / TARGET_FPS;


import {Player} from "./object/Player.js";
import {MapRoom} from "./object/Room.js"
import {MessageManager} from "./managers/MessageManager.js";

export class GameServer {
    constructor(ws) {
        this.ws = ws;
        this.players = new Map();
        this.mapRooms = new Map();
        this.battleRooms = new Map();
        this.serverLoop = null;
        this.startTime = new Date();
        this.registerMessage();
        this.createServerLoop();
        MessageManager.gameServer = this;
    }

    registerMessage() {
        this.ws.on('connection', this.onClientConnection.bind(this));
    }

    createServerLoop() {
        this.serverLoop = setInterval(() => {
            this.update();
        }, INTERVAL);
    }

    update() {
        this.updateMap();
    }

    updateMap() {
        for (const room of this.mapRooms.values()) {
            room.update();
        }
    }

    onClientConnection(ws, req) {
        console.log(`新的连接建立,来自${req.socket.remoteAddress}`);
        // const player = new Player(ws);
        // player.ws = ws;
        ws.player = new Player(ws);
        ws.on('message', (msg) => {
            MessageManager.processMsg(ws, msg);
        });
        ws.on('close', () => {
            this.onClientClose(ws);
        });
    }

    onClientClose(ws) {
        const {player} = ws;
        const {uid} = player;
        ws.player = null;
        if (uid) {
            this.players.delete(uid);
        }
        player.disconnect()

    }

    /**
     * 通过uid获取玩家
     * @param uid{number}
     * @returns {Player}
     */
    getPlayerByUid(uid) {
        return this.players.get(uid);
    }

    /**
     * 加入地图
     * @param player{Player}
     */
    joinMapRoom(player) {
        const mapId = player.getMapId();
        if (!this.mapRooms.has(mapId)) {
            const mapRoom = new MapRoom({mapId});
            this.mapRooms.set(mapId, mapRoom);
            mapRoom.on('needSync', (buff, room) => {
                MessageManager.broadcastMapSync(room, buff);
            });
        }
        const mapRoom = this.mapRooms.get(mapId);
        // 判断地图是否满员
        if (!mapRoom.canJoin()) {

        }
        player.mapRoom = mapRoom;
        mapRoom.join(player.mapState);
        player.mapState.markAllDirty();
    }

    /**
     * 获取地图信息
     * @param player{Player}
     */
    getMapInfo(player) {
        const {uid} = player;
        const mapId = player.getMapId();
        const data = [];
        if (this.mapRooms.has(mapId)) {
            const mapRoom = this.mapRooms.get(mapId);
            for (const playerUid of mapRoom.getOtherPlayers(uid)) {
                const player = this.players.get(playerUid);
                if (!player) continue;
                const info = {
                    uid: player.uid,
                    name: player.getActorName(),
                    x: player.getPosition().x,
                    y: player.getPosition().y,
                }
                data.push(info);
            }
        }
        return data;
    }
}




