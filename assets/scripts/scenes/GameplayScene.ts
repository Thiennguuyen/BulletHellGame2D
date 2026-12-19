import { _decorator, Component } from 'cc';
import { AppController } from '../core/AppController';
import { UIManager } from '../core/UIManager';
import { GameConfig } from '../config/GameConfig';
import { BulletSystem } from '../gameplay/BulletSystem';
import { EnemySpawner } from '../gameplay/EnemySpawner';
import { PlayerController } from '../gameplay/PlayerController';
import { TargetRegistry } from '../gameplay/TargetRegistry';
import { VirtualJoystick } from '../gameplay/VirtualJoystick';
import { GameOverView } from '../ui/GameOverView';
import { HudView } from '../ui/HudView';

const { ccclass, property } = _decorator;

/**
 * Gắn lên Canvas của scene Gameplay. Là vòng lặp duy nhất của trận đấu:
 * khi trận kết thúc, không gì được tick nữa nên mọi hoạt động đều dừng.
 */
@ccclass('GameplayScene')
export class GameplayScene extends Component {
    @property(HudView)
    private hud: HudView = null!;

    @property(GameOverView)
    private gameOver: GameOverView = null!;

    @property(PlayerController)
    private player: PlayerController = null!;

    @property(BulletSystem)
    private playerBullets: BulletSystem = null!;

    @property(VirtualJoystick)
    private joystick: VirtualJoystick = null!;

    @property(EnemySpawner)
    private spawner: EnemySpawner = null!;

    @property(BulletSystem)
    private enemyBullets: BulletSystem = null!;

    /** Kẻ địch đăng ký vào đây để người chơi tự ngắm bắn. */
    public readonly enemies = new TargetRegistry();
    /** Mục tiêu của đạn địch. */
    private readonly playerTargets = new TargetRegistry();

    private timeLeft = GameConfig.match.durationSeconds;
    private isRunning = false;

    start() {
        const ui = UIManager.getInstance();
        ui.bind(this.hud, this.gameOver);
        ui.updateTime(this.timeLeft);
        this.player.init({
            onHpChanged: (current, max) => ui.updateHp(current, max),
            onDied: () => this.endMatch(false),
        });
        this.playerTargets.add(this.player);
        this.spawner.init(this.enemies);
        this.isRunning = true;
    }

    update(deltaTime: number) {
        if (!this.isRunning) return;
        // Chặn dt lớn (vd. khi tab bị ẩn) để đạn không xuyên qua mục tiêu.
        const dt = Math.min(deltaTime, 0.05);
        const elapsed = GameConfig.match.durationSeconds - this.timeLeft;

        this.player.tick(dt, this.enemies, this.playerBullets);
        this.spawner.tick(dt, elapsed, { player: this.player, bullets: this.enemyBullets });
        if (!this.isRunning) return; // Người chơi có thể vừa chết vì va chạm.
        this.playerBullets.tick(dt, this.enemies);
        this.enemyBullets.tick(dt, this.playerTargets);
        if (!this.isRunning) return;

        this.timeLeft = Math.max(0, this.timeLeft - dt);
        UIManager.getInstance().updateTime(this.timeLeft);
        if (this.timeLeft === 0) this.endMatch(true);
    }

    public endMatch(survived: boolean): void {
        if (!this.isRunning) return;
        this.isRunning = false;
        this.joystick.node.active = false;
        const app = AppController.getInstance();
        UIManager.getInstance().showGameOver(survived, () => app.startGame(), () => app.goToMainMenu());
    }
}
