import {State, TYPE} from "./State.js";

// 定义协议结构：变量名 -> ID映射
const PLAYER_SCHEMA = {
    "mapId": {id:0, type: TYPE.INT16},
    "x": {id: 1, type: TYPE.FLOAT32},
    "y": {id: 2, type: TYPE.FLOAT32},
    "name": {id: 3, type: TYPE.STRING}
};

export class MapState extends State {
    constructor(opts, callback) {
        super(PLAYER_SCHEMA, callback);
        const {uid} = opts;
        this._uid = uid;
        // 初始化默认值
        this.initDefault();
    }

    get uid() {
        return this._uid;
    }

    initDefault() {
        this.mapId = -1;
        this.x = -1;
        this.y = -1;
        this.name = "";
    }
}