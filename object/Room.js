import {EventEmitter} from 'events';

/**
 * 房间
 */
export class Room extends EventEmitter {
    constructor(opts) {
        super()
        const {maxClient, stateKey} = opts;
        this.stateKey = "state";
        this.maxClient = maxClient ?? 20;
        this.players = new Map();
        this.dirtyPlayers = new Set();
    }

    /**
     * 加入房间
     * @param playerState{State}
     */
    join(playerState) {
        const {uid} = playerState;
        this.players.set(uid, playerState);
        this.emit('playerJoin', uid, this);
    }

    canJoin() {
        return this.players.size < this.maxClient;
    }

    leave(uid) {
        this.players.delete(uid);
        this.emit('playerLeave', uid, this);
    }

    update() {
    }

    getPlayers() {
        return this.players.keys();
    }

    retrieveSyncData() {
        const data = this.syncData;
        this.syncData = null;
        return data;
    }

    getNewPlayer() {
        const data = this.newPlayer;
        this.newPlayer = [];
        return data;
    }
}

export class MapRoom extends Room {
    constructor(opts) {
        super(opts);
        const {mapId} = opts;
        this.stateKey = "mapState";
        this.mapId = mapId;
    }

    update() {
        super.update();
        // 1. 如果没人动，直接跳过，节省 CPU
        if (this.dirtyPlayers.size === 0) return;

        // 2. 收集所有 Dirty Player 的增量数据
        const chunks = [];
        let validUpdateCount = 0;

        // 预留头部位置 (Count)，稍后拼接
        const header = Buffer.allocUnsafe(2);
        for (const uid of this.dirtyPlayers) {
            const state = this.players.get(uid);
            const delta = state.packDelta();
            if(!delta) continue;

            // 写入 UID (4字节)
            const uidBuf = Buffer.allocUnsafe(4);
            uidBuf.writeUInt32LE(uid, 0);

            chunks.push(uidBuf);
            chunks.push(delta); // 直接拼接触发变化的 buffer

            validUpdateCount++;
        }

        // 3. 如果有效更新数量 > 0，开始广播
        if (validUpdateCount > 0) {
            // 写入头部数量
            header.writeUInt16LE(validUpdateCount, 0);

            // 拼接成一个大包: [Header] + [UID+Delta] + [UID+Delta] ...
            const finalPacket = Buffer.concat([header, ...chunks]);

            // 广播给房间内所有人 (没有 AOI，简单粗暴)
            this.emit('needSync', finalPacket, this);
        }

        // 4. 清空脏名单，等待下一帧
        this.dirtyPlayers.clear();
    }

    getOtherPlayers(subject) {
        const players = [];
        for (const uid of this.players.keys()) {
            if (uid === subject) continue;
            players.push(uid);
        }
        return players;
    }
}