/** Toàn bộ thông số tinh chỉnh game nằm ở đây, tách khỏi logic. */
export const GameConfig = {
    arena: { width: 920, height: 520, wallThickness: 10 },
    match: { durationSeconds: 60 },
    player: {
        radius: 20,
        maxHp: 100,
        moveSpeed: 300,
        /** Thời gian tăng/giảm tốc từ đứng yên tới tốc độ tối đa (đổi hướng thì tức thì). */
        accelerationSeconds: 0.06,
        /** Khi bắt đầu chạy, tốc độ khởi điểm bằng tỉ lệ này của tốc độ tối đa (0 = tăng từ đứng yên). */
        startSpeedRatio: 0.7,
        attackRange: 350,
        fireIntervalSeconds: 0.3,
        bulletSpeed: 600,
        bulletRadius: 6,
        bulletDamage: 10,
        /** Lướt nhanh theo hướng đang đi (hoặc hướng nhìn gần nhất nếu đứng yên). */
        dash: {
            /** Tốc độ khi lướt. Quãng đường = speed * durationSeconds (ở đây 135). */
            speed: 900,
            durationSeconds: 0.15,
            cooldownSeconds: 1.5,
            /** true: không nhận sát thương và đạn xuyên qua trong lúc lướt. */
            invulnerable: true,
        },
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
