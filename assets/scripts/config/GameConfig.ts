/** Toàn bộ thông số tinh chỉnh game nằm ở đây, tách khỏi logic. */
export const GameConfig = {
    arena: { width: 920, height: 520, wallThickness: 10 },
    match: { durationSeconds: 60 },
    player: {
        radius: 20,
        maxHp: 100,
        moveSpeed: 300,
        /** Thời gian tăng/giảm tốc từ đứng yên tới tốc độ tối đa. */
        accelerationSeconds: 0.1,
        attackRange: 350,
        fireIntervalSeconds: 0.3,
        bulletSpeed: 600,
        bulletRadius: 6,
        bulletDamage: 10,
    },
    joystick: { radius: 70, deadZone: 0.12 },
    spawn: {
        firstDelaySeconds: 1,
        intervalSeconds: 1.4,
        maxChasing: 8,
        maxShooting: 3,
        /** Kẻ địch bắn đạn chỉ xuất hiện sau khi trận đã trôi qua chừng này giây. */
        shootingUnlockSeconds: 20,
        /** Xác suất mỗi lượt sinh ra kẻ địch bắn đạn (sau khi đã mở khoá). */
        shootingChance: 0.25,
        minDistanceFromPlayer: 220,
        wallMargin: 30,
    },
    chasingEnemy: { radius: 18, maxHp: 30, moveSpeed: 120, contactDamage: 10, contactCooldownSeconds: 1 },
    shootingEnemy: {
        radius: 22,
        maxHp: 40,
        firstShotDelaySeconds: 0.8,
        fireIntervalSeconds: 2,
        bulletSpeed: 280,
        bulletRadius: 7,
        bulletDamage: 10,
    },
};
