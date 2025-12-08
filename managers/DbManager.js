import mysql from 'mysql2/promise';

export class DbManager {
    static pool = null;

    // host: '223.109.142.166',
    // port: '4457',
    // user: 'sundeshuo',
    // password: '2bkxYxEGNLape7Fa',
    // database: 'test_server',

    // host: '192.168.44.128',
    // user: 'root',
    // password: '123456',
    // database: 'gamedb',

    static createPool() {
        this.pool = mysql.createPool({
            host: '223.109.142.166',
            port: '4457',
            user: 'sundeshuo',
            password: '2bkxYxEGNLape7Fa',
            database: 'test_server',
            waitForConnections: true,
            connectionLimit: 10,
            maxIdle: 10, // max idle connections, the default value is the same as `connectionLimit`
            idleTimeout: 60000, // idle connections timeout, in milliseconds, the default value 60000
            queueLimit: 0,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0,
        });
        console.log("数据库连接成功")
    }

    /**
     * 查询用户账户信息
     * @param user{string}
     * @returns {Promise<{status: string}|{status: string, result: *}>}
     */
    static async queryUser(user) {
        try {
            const sql = "SELECT user, password, uid FROM user WHERE user=?";
            const [result] = await this.pool.query(sql, [user]);
            const status = "success";
            return {status, result};
        } catch (e) {
            console.log(e)
            return {status: "fail"};
        }
    }

    /**
     * 注册
     * @param user{string}
     * @param password{string}
     * @returns {Promise<{status: string, result: *}|{status: string}>}
     */
    static async register(user, password) {
        try {
            const sql = "INSERT INTO user(user, password) values(?, ?)";
            const [result] = await this.pool.query(sql, [user, password]);
            const status = "success";
            return {status, result};
        } catch (e) {
            console.log(e)
            return {status: "fail"};
        }
    }

    static async queryActor(uid) {
        try {
            const sql = "SELECT uid, actor_id, actor_name, map_id, map_x, map_y FROM actor_info WHERE uid=?";
            const [result] = await this.pool.query(sql, [uid]);
            const status = "success";
            return {status, result};
        } catch (e) {
            console.log(e)
            return {status: "fail"};
        }
    }


    /**
     * 创建角色
     * @param uid{number}
     * @param data{object}
     * @returns {Promise<{status: string, result: *}|{status: string}>}
     */
    static async createActor(uid, data) {
        // TODO 地图位置读取应该配置文件
        try {
            const {name} = data
            const sql = "INSERT INTO actor_info(uid, actor_name, map_id, map_x, map_y) values(?, ?, 1, 0, 0)";
            const [result] = await this.pool.query(sql, [uid, name]);
            const status = "success";
            const actorData = {uid, actor_name: name, map_id: 1, map_x: 0, map_y: 0}
            return {status, actorData};
        } catch (e) {
            console.log(e)
            return {status: "fail"};
        }
    }
}