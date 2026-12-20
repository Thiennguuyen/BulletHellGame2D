import { Component, Sprite, Vec3 } from 'cc';
import { GameEvent, gameEvents } from '../core/GameEvents';
import { BulletSystem } from './BulletSystem';
import { Health } from './Health';
import type { PlayerController } from './PlayerController';
import { Target } from './TargetRegistry';

/** Những gì kẻ địch cần biết mỗi frame. */
export interface EnemyContext {
    readonly player: PlayerController;
    readonly bullets: BulletSystem;
}

/**
 * Lớp cha của mọi kẻ địch. Thêm loại mới: kế thừa lớp này, khai báo radius,
 * maxHp và viết tick(). Không dùng update() để trận dừng là kẻ địch đứng yên.
 */
export abstract class Enemy extends Component implements Target {
    public abstract readonly radius: number;
    protected abstract readonly maxHp: number;
    private health: Health | null = null;

    public get position(): Readonly<Vec3> {
        return this.node.position;
    }

    public get isAlive(): boolean {
        return this.health !== null && !this.health.isDead;
    }

    public init(): void {
        this.health = new Health(this.maxHp);
    }

    public takeDamage(amount: number): void {
        if (!this.health || this.health.isDead) return;
        this.health.damage(amount);
        if (this.health.isDead) {
            // Gửi kèm màu của kẻ địch để hiệu ứng nổ cùng màu với nó.
            const color = this.getComponent(Sprite)?.color.clone();
            gameEvents.emit(GameEvent.EnemyDied, this.node.position.clone(), color);
            // Ẩn ngay; EnemySpawner sẽ huỷ node ở frame sau.
            this.node.active = false;
        }
    }

    public abstract tick(dt: number, context: EnemyContext): void;

    /** Xoay đỉnh tam giác về phía mục tiêu. */
    protected face(target: Readonly<Vec3>): void {
        const dx = target.x - this.node.position.x;
        const dy = target.y - this.node.position.y;
        this.node.angle = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
    }
}
