import {MapState} from "./MapState.js";
import {MSG_TYPE} from "../config/serverConfig.js";

export class Player {
    constructor(ws) {
        this.ws = ws
        this.mapState = new MapState({uid: this.uid}, this.notifyMapRoomDirty.bind(this));
        this.paramState = null;
        this.batttleState = null;
        this.mapRoom = null;
        this.actorList = new Map();
        this.actorId = null;
    }

    setup(opts) {
        const {uid, token} = opts;
        this.uid = uid;
        this.token = token;
    }

    disconnect() {
        // 退出地图
        if(this.mapState) {
            this.mapState.mapId = -1;
        }
        this.mapState = null;
        this.mapRoom = null;
    }

    send(msg) {
        this.ws.send(msg);
    }

    refreshActorList(data) {
        for (const actor of data) {
            const id = actor["actor_id"];
            this.actorList.set(id, actor)
        }
    }

    getActorList() {
        return this.actorList.values();
    }

    setGameActor(aid) {
        const actor = this.actorList.get(aid);
        const {actor_id, actor_name, map_id, map_x, map_y} = actor;
        this.mapState = new MapState({uid: this.uid}, this.notifyMapRoomDirty.bind(this));
        this.mapState.mapId = map_id;
        this.mapState.x = map_x;
        this.mapState.y = map_y;
        this.mapState.name = actor_name;
        this.actorId = actor_id;
    }

    getMapPlayers() {

    }

    getActorName() {
        return this.actorList.get(this.actorId).actor_name
    }

    getMapId() {
        return this.mapState.mapId;
    }

    getPosition() {
        const x = this.mapState.x;
        const y = this.mapState.y;
        return {x, y}
    }

    move(x, y) {
        this.mapState.x = x;
        this.mapState.y = y;
    }

    notifyMapRoomDirty() {
        if (this.mapRoom) {
            this.mapRoom.dirtyPlayers.add(this.uid);
        }
    }
}