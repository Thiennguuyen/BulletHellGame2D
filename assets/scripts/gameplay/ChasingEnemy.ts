import { _decorator, Vec3 } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { Enemy, EnemyContext } from './Enemy';

const { ccclass } = _decorator;

/** Đuổi theo người chơi, gây sát thương khi chạm. */
@ccclass('ChasingEnemy')
export class ChasingEnemy extends Enemy {
    public readonly radius = GameConfig.chasingEnemy.radius;
    protected readonly maxHp = GameConfig.chasingEnemy.maxHp;
    private contactCooldown = 0;

    public tick(dt: number, { player }: EnemyContext): void {
        const { moveSpeed, contactDamage, contactCooldownSeconds } = GameConfig.chasingEnemy;
        this.face(player.position);

        const toPlayer = new Vec3();
        Vec3.subtract(toPlayer, player.position, this.node.position);
        const distance = toPlayer.length();
        const touchDistance = this.radius + player.radius;

        // Dừng ở mép người chơi để không chui vào trong.
        const step = Math.min(moveSpeed * dt, Math.max(0, distance - touchDistance * 0.8));
        if (step > 0) {
            const next = new Vec3();
            Vec3.scaleAndAdd(next, this.node.position, toPlayer.normalize(), step);
            this.node.setPosition(next);
        }

        this.contactCooldown = Math.max(0, this.contactCooldown - dt);
        if (this.contactCooldown === 0 && distance <= touchDistance) {
            player.takeDamage(contactDamage);
            this.contactCooldown = contactCooldownSeconds;
        }
    }
}
