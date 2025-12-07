/**
 * 地图传送
 * @param player{Player}
 * @param data{Buffer}
 */
export function mapTransfer(player, data) {
    const {mapState} = player;
    const mapId = data.readUInt8(0);
    const mapX = data.readFloatLE(1);
    const mapY = data.readFloatLE(5);
    console.log(`收到移动请求: map =${mapId}, x=${mapX}, y=${mapY}`);
    // mapState.setPos(mapId, mapX, mapY);
}


/**
 * 地图移动
 * @param player{Player}
 * @param data{Buffer}
 */
export function mapMove(player, data) {
    const mapX = data.readFloatLE(0);
    const mapY = data.readFloatLE(4);
    player.move(mapX, mapY);
}