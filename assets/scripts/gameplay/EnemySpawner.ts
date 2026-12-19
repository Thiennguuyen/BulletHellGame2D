import { _decorator, Component, instantiate, Prefab, Vec3 } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { Enemy, EnemyContext } from './Enemy';
import { ShootingEnemy } from './ShootingEnemy';
import { TargetRegistry } from './TargetRegistry';

const { ccclass, property } = _decorator;

/** Sinh, cập nhật và dọn kẻ địch. Kẻ địch là con của node gắn component này. */
@ccclass('EnemySpawner')
export class EnemySpawner extends Component {
    @property(Prefab)
    private chasingPrefab: Prefab = null!;

    @property(Prefab)
    private shootingPrefab: Prefab = null!;

    private readonly enemies: Enemy[] = [];
    private registry: TargetRegistry = null!;
    private countdown = GameConfig.spawn.firstDelaySeconds;
    private shootingUnlocked = false;

    public init(registry: TargetRegistry): void {
        this.registry = registry;
    }

    /** Xoá toàn bộ kẻ địch và đưa bộ sinh về trạng thái đầu trận. */
    public reset(): void {
        for (const enemy of this.enemies) {
            this.registry.remove(enemy);
            enemy.node.active = false; // Ẩn ngay, node sẽ bị huỷ cuối frame.
            enemy.node.destroy();
        }
        this.enemies.length = 0;
        this.countdown = GameConfig.spawn.firstDelaySeconds;
        this.shootingUnlocked = false;
    }

    /** elapsed: số giây trận đấu đã trôi qua. */
    public tick(dt: number, elapsed: number, context: EnemyContext): void {
        this.removeDead();

        if (!this.shootingUnlocked && elapsed >= GameConfig.spawn.shootingUnlockSeconds) {
            this.shootingUnlocked = true;
            this.countdown = 0; // Sinh ngay kẻ địch bắn đạn đầu tiên.
        }

        this.countdown -= dt;
        if (this.countdown <= 0) {
            this.countdown = GameConfig.spawn.intervalSeconds;
            this.spawn(context.player.position);
        }

        for (const enemy of this.enemies) {
            if (!context.player.isAlive) return;
            if (enemy.isAlive) enemy.tick(dt, context);
        }
    }

    private spawn(playerPosition: Readonly<Vec3>): void {
        const prefab = this.pickPrefab();
        if (!prefab) return;

        const node = instantiate(prefab);
        node.setPosition(this.pickPosition(playerPosition));
        this.node.addChild(node);

        const enemy = node.getComponent(Enemy)!;
        enemy.init();
        this.enemies.push(enemy);
        this.registry.add(enemy);
    }

    private pickPrefab(): Prefab | null {
        const { maxChasing, maxShooting, shootingChance } = GameConfig.spawn;
        const shooting = this.enemies.filter((enemy) => enemy instanceof ShootingEnemy).length;
        const chasing = this.enemies.length - shooting;

        // Sau khi mở khoá, luôn có ít nhất một kẻ địch bắn đạn.
        const wantShooting = shooting === 0 || Math.random() < shootingChance;
        if (this.shootingUnlocked && shooting < maxShooting && wantShooting) return this.shootingPrefab;
        return chasing < maxChasing ? this.chasingPrefab : null;
    }

    /** Điểm ngẫu nhiên trong đấu trường, cách người chơi đủ xa. */
    private pickPosition(playerPosition: Readonly<Vec3>): Vec3 {
        const { arena, spawn } = GameConfig;
        const halfWidth = arena.width / 2 - spawn.wallMargin;
        const halfHeight = arena.height / 2 - spawn.wallMargin;
        let farthest = new Vec3();
        let farthestDistance = -1;

        for (let i = 0; i < 20; i++) {
            const point = new Vec3((Math.random() * 2 - 1) * halfWidth, (Math.random() * 2 - 1) * halfHeight, 0);
            const distance = Vec3.distance(point, playerPosition);
            if (distance >= spawn.minDistanceFromPlayer) return point;
            if (distance > farthestDistance) {
                farthest = point;
                farthestDistance = distance;
            }
        }
        return farthest;
    }

    private removeDead(): void {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (enemy.isAlive) continue;
            this.registry.remove(enemy);
            this.enemies.splice(i, 1);
            enemy.node.destroy();
        }
    }
}
