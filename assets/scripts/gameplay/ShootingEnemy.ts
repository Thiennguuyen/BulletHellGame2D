import { _decorator } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { Enemy, EnemyContext } from './Enemy';

const { ccclass } = _decorator;

/** Đứng yên, định kỳ bắn một viên đạn thẳng về phía người chơi. */
@ccclass('ShootingEnemy')
export class ShootingEnemy extends Enemy {
    public readonly radius = GameConfig.shootingEnemy.radius;
    protected readonly maxHp = GameConfig.shootingEnemy.maxHp;
    private cooldown = GameConfig.shootingEnemy.firstShotDelaySeconds;

    public tick(dt: number, { player, bullets }: EnemyContext): void {
        const config = GameConfig.shootingEnemy;
        this.face(player.position);

        this.cooldown -= dt;
        if (this.cooldown > 0) return;

        bullets.fire(this.node.position, player.position, config.bulletSpeed, config.bulletRadius, config.bulletDamage);
        this.cooldown += config.fireIntervalSeconds;
    }
}
