import jwt from "jsonwebtoken"
import {DbManager} from "../DbManager.js";
import * as NetworkUtils from "../../utils/NetworkUtils.js";
import {MSG_TYPE, STATE_ID, secret} from "../../config/serverConfig.js";

/**
 * 注册
 * @param player{Player}
 * @param data {Buffer}
 * @returns {Promise<void>}
 */
export async function register(player, data) {
    const {ws} = player;
    const {username, password} = JSON.parse(data.toString('utf8'));
    const {status, result} = await DbManager.queryUser(username);
    const opcode = MSG_TYPE.REGISTER;
    if (status === "success") {
        if (result.length !== 0) {
            const stateId = STATE_ID.USER_REPEAT;
            NetworkUtils.sendJson(ws, opcode, {stateId})
        } else {
            const {status, result} = await DbManager.register(username, password);
            if (status === "success") {
                const stateId = STATE_ID.REGISTER_SUCCESS;
                NetworkUtils.sendJson(ws, opcode, {stateId});
            } else {
                NetworkUtils.sendDbErr(ws, opcode);
            }
        }
    } else {
        NetworkUtils.sendDbErr(ws, opcode);
    }
}

/**
 * 登录
 * @param player{Player}
 * @param data {Buffer}
 * @param gameServer{GameServer}
 * @returns {Promise<void>}
 */
export async function login(player, data, gameServer) {
    const {ws} = player;
    const {username, password} = JSON.parse(data.toString('utf8'));
    const {status, result} = await DbManager.queryUser(username);
    const opcode = MSG_TYPE.LOGIN;
    if (status === "success") {
        const userInfo = result[0];
        if (!userInfo) {
            const stateId = STATE_ID.USER_NOT_EXIST;
            NetworkUtils.sendJson(ws, opcode, {stateId});
            return;
        }
        if (password === userInfo.password) {
            const {uid, permission} = userInfo;
            // 检查用户是否已经在线
            if (gameServer.players.has(uid)) {
                const stateId = STATE_ID.USER_ONLINE;
                NetworkUtils.sendJson(ws, opcode, {stateId});
                return;
            }
            const payload = {uid, permission};
            const token = jwt.sign(payload, secret, {expiresIn: '30d'});
            const stateId = STATE_ID.LOGIN_SUCCESS;
            NetworkUtils.sendJson(ws, opcode, {stateId, uid, token});
            gameServer.players.set(uid, player);
            player.setup({uid, token});
        } else {
            const stateId = STATE_ID.PASSWORD_INCORRECT;
            NetworkUtils.sendJson(ws, opcode, {stateId});
        }
    } else {
        NetworkUtils.sendDbErr(ws, opcode);
    }
}

/**
 * 获取角色信息
 * @param player{Player}
 */
export async function getActorsInfo(player) {
    const {ws, uid} = player;
    const opcode = MSG_TYPE.GET_ACTOR;
    // 如果uid不存在，则客户端非法请求，返回未登录状态
    if (!uid) {
        const stateId = STATE_ID.NO_LOGIN;
        NetworkUtils.sendJson(ws, opcode, {stateId});
    } else {
        const {status, result} = await DbManager.queryActor(uid);
        if (status === "success") {
            const stateId = STATE_ID.GET_ACTORS_SUCCESS;
            NetworkUtils.sendJson(ws, opcode, {stateId, actorsData: result});
            player.refreshActorList(result);
        } else {
            NetworkUtils.sendDbErr(ws, opcode);
        }
    }
}

/**
 * 创建角色
 * @param player{Player}
 * @param data {Buffer}
 * @returns {Promise<void>}
 */
export async function createActor(player, data) {
    const {ws, uid} = player;
    const {name} = JSON.parse(data.toString('utf8'));
    // 如果uid不存在，则客户端非法请求，返回未登录状态
    const opcode = MSG_TYPE.CREATE_ACTOR;
    if (!uid) {
        const stateId = STATE_ID.NO_LOGIN;
        NetworkUtils.sendJson(ws, opcode, {stateId});
    } else {
        const {status, result} = await DbManager.createActor(uid, {name});
        if (status === "success") {
            const stateId = STATE_ID.CREATE_ACTOR_SUCCESS;
            // const actorData = player.getActorList().push(result);
            NetworkUtils.sendJson(ws, opcode, {stateId});
        } else {
            NetworkUtils.sendDbErr(ws, opcode);
        }
    }
}

/**
 * 进入游戏
 * @param player{Player}
 * @param data {Buffer}
 * @param gameServer{GameServer}
 */
export function enterGame(player, data, gameServer) {
    const {ws, uid} = player;
    const {aid} = JSON.parse(data.toString('utf8'));
    const opcode = MSG_TYPE.ENTER_WORLD;
    player.setGameActor(aid);
    const stateId = STATE_ID.ENTER_WORLD_SUCCESS;
    const mapData = gameServer.getMapInfo(player);
    gameServer.joinMapRoom(player);
    NetworkUtils.sendJson(ws, opcode, {stateId, uid, mapData});
}