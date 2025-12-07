// 定义支持的数据类型
export const TYPE = {
    UINT8: 0,
    INT16: 1,
    INT32: 2,
    FLOAT32: 3,
    STRING: 4
};

export class State {
    constructor(schema, onChange) {
        this._schema = schema;   // 属性定义举例 { "x": {id:0, type:2}, "y": {id:1, type:2} }
        this._state = {};        // 真实数据存储
        this._dirty = new Set(); // 记录哪些字段ID变脏了
        this._onChange = onChange;

        // 返回代理对象
        return new Proxy(this, {
            get: (target, prop) => {
                // 如果访问的是内部属性（_开头）或函数，直接返回
                if (prop in target || typeof prop === 'symbol' || prop.startsWith('_')) {
                    return target[prop];
                }
                // 否则返回 state 里的数据
                return target._state[prop];
            },
            set: (target, prop, value) => {
                // 如果是内部属性，直接设置
                if (prop in target || prop.startsWith('_')) {
                    target[prop] = value;
                    return true;
                }

                // 检查是否在 Schema 定义中
                const fieldDef = target._schema[prop];
                if (fieldDef) {
                    const oldValue = target._state[prop];
                    if (oldValue !== value) {
                        target._state[prop] = value;
                        target._dirty.add(prop); // 标记为脏
                    }

                    // 数据变了，通知上层
                    if (target._onChange) {
                        target._onChange();
                    }
                } else {
                    console.warn(`警告: 属性 ${String(prop)} 未在 Schema 中定义，无法同步`);
                    target._state[prop] = value;
                }
                return true;
            }
        });
    }

    /**
     * 生成增量二进制包
     * 格式: [Count(1B)] + [FieldID(1B) + Value(?B)] * Count
     */
    packDelta() {
        if (this._dirty.size === 0) return null;

        const chunks = [];
        let count = 0;

        for (const prop of this._dirty) {
            const def = this._schema[prop];
            const value = this._state[prop];

            // 写入 Field ID (1字节，所以你的属性不能超过255个)
            const idBuf = Buffer.allocUnsafe(1);
            idBuf.writeUInt8(def.id, 0);
            chunks.push(idBuf);

            // 根据类型写入 Value
            let valBuf;
            switch (def.type) {
                case TYPE.FLOAT32:
                    valBuf = Buffer.allocUnsafe(4);
                    valBuf.writeFloatLE(value, 0);
                    break;
                case TYPE.INT32:
                    valBuf = Buffer.allocUnsafe(4);
                    valBuf.writeInt32LE(value, 0);
                    break;
                case TYPE.INT16:
                    valBuf = Buffer.allocUnsafe(2);
                    valBuf.writeInt16LE(value, 0);
                    break;
                case TYPE.UINT8:
                    valBuf = Buffer.allocUnsafe(1);
                    valBuf.writeUInt8(value, 0);
                    break;
                case TYPE.STRING:
                    const strBuf = Buffer.from(value, 'utf8');
                    const lenBuf = Buffer.allocUnsafe(1);
                    lenBuf.writeUInt8(strBuf.length, 0); // 字符串长度限制255
                    valBuf = Buffer.concat([lenBuf, strBuf]);
                    break;
            }
            chunks.push(valBuf);
            count++;
        }

        // 头部写入变更数量
        const head = Buffer.allocUnsafe(1);
        head.writeUInt8(count, 0);

        // 清空脏标记
        this._dirty.clear();

        return Buffer.concat([head, ...chunks]);
    }

    // 强制把所有属性标记为脏（用于刚进入地图时发送全量数据）
    markAllDirty() {
        for (const key in this._schema) {
            this._dirty.add(key);
        }
        if (this._onChange) {
            this._onChange()
        }
    }
}