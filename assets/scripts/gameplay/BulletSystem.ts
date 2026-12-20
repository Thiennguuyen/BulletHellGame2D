import { _decorator, Component, instantiate, Node, NodePool, Prefab, Vec3 } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { GameEvent, gameEvents } from '../core/GameEvents';
import { TargetRegistry } from './TargetRegistry';

const { ccclass, property } = _decorator;

interface Bullet {
    node: Node;
    velocity: Vec3;
    radius: number;
    damage: number;
}

/** Quản lý một nhóm đạn: tạo, bay thẳng, va chạm, tái sử dụng qua pool. */
@ccclass('BulletSystem')
export class BulletSystem extends Component {
    @property(Prefab)
    private bulletPrefab: Prefab = null!;

    /** true: đạn của người chơi, false: đạn của kẻ địch (dùng cho âm thanh và hiệu ứng). */
    @property
    private playerOwned = true;

    private readonly pool = new NodePool();
    private readonly bullets: Bullet[] = [];

    public fire(from: Readonly<Vec3>, to: Readonly<Vec3>, speed: number, radius: number, damage: number): void {
        const velocity = new Vec3();
        Vec3.subtract(velocity, to, from);
        velocity.normalize().multiplyScalar(speed);

        const node = this.pool.get() ?? instantiate(this.bulletPrefab);
        node.setPosition(from);
        this.node.addChild(node);
        this.bullets.push({ node, velocity, radius, damage });
        gameEvents.emit(GameEvent.BulletFired, new Vec3(from), this.playerOwned);
    }

    /** Thu hồi toàn bộ đạn đang bay (dùng khi bắt đầu trận mới). */
    public clear(): void {
        for (const bullet of this.bullets) this.pool.put(bullet.node);
        this.bullets.length = 0;
    }

    /** Được GameController gọi mỗi frame; ngừng gọi là đạn đứng yên. */
    public tick(dt: number, targets: TargetRegistry): void {
        const halfWidth = GameConfig.arena.width / 2;
        const halfHeight = GameConfig.arena.height / 2;
        const previous = new Vec3();
        const next = new Vec3();

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            previous.set(bullet.node.position);
            Vec3.scaleAndAdd(next, previous, bullet.velocity, dt);
            bullet.node.setPosition(next);

            // Kiểm tra cả đoạn previous -> next để đạn nhanh không xuyên qua mục tiêu.
            const target = targets.findHit(previous, next, bullet.radius);
            if (target) {
                target.takeDamage(bullet.damage);
                gameEvents.emit(GameEvent.BulletHit, new Vec3(next), this.playerOwned);
            }

            const outside = Math.abs(next.x) > halfWidth || Math.abs(next.y) > halfHeight;
            if (target || outside) {
                this.pool.put(bullet.node);
                this.bullets.splice(i, 1);
            }
        }
    }

    onDestroy() {
        this.pool.clear();
    }
}
