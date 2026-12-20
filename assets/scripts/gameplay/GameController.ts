import { _decorator, Component } from 'cc';
import { AppController } from '../core/AppController';
import { GameEvent, gameEvents } from '../core/GameEvents';
import { GameConfig } from '../config/GameConfig';
import { BulletSystem } from './BulletSystem';
import { EnemySpawner } from './EnemySpawner';
import { PlayerController } from './PlayerController';
import { TargetRegistry } from './TargetRegistry';
import { VirtualJoystick } from './VirtualJoystick';

const { ccclass, property } = _decorator;

enum GameState {
    Idle,
    Playing,
    Ended,
}

/**
 * Gắn lên một node trong scene Gameplay. Điều phối toàn bộ vòng đời trận đấu:
 * bắt đầu, chạy từng frame, kết thúc và chơi lại (không nạp lại scene).
 *
 * Giao tiếp với UI qua gameEvents:
 *  - phát: MatchStarted, MatchEnded, TimeChanged, HpChanged
 *  - nghe: RestartRequested, MenuRequested, DashRequested
 *
 * Đây là vòng lặp duy nhất của trận. Khi trận kết thúc không gì được tick
 * nữa nên người chơi, địch và đạn đều đứng yên.
 */
@ccclass('GameController')
export class GameController extends Component {
    @property(PlayerController)
    private player: PlayerController = null!;

    @property(BulletSystem)
    private playerBullets: BulletSystem = null!;

    @property(BulletSystem)
    private enemyBullets: BulletSystem = null!;

    @property(EnemySpawner)
    private spawner: EnemySpawner = null!;

    @property(VirtualJoystick)
    private joystick: VirtualJoystick = null!;

    /** Kẻ địch đăng ký vào đây để người chơi tự ngắm bắn. */
    private readonly enemies = new TargetRegistry();
    /** Mục tiêu của đạn địch. */
    private readonly playerTargets = new TargetRegistry();

    private state = GameState.Idle;
    private timeLeft = GameConfig.match.durationSeconds;

    private get isPlaying(): boolean {
        return this.state === GameState.Playing;
    }

    onLoad() {
        gameEvents.on(GameEvent.RestartRequested, this.onRestartRequested, this);
        gameEvents.on(GameEvent.MenuRequested, this.onMenuRequested, this);
        gameEvents.on(GameEvent.DashRequested, this.onDashRequested, this);
    }

    start() {
        this.player.init({
            onHpChanged: (current, max) => gameEvents.emit(GameEvent.HpChanged, current, max),
            onDied: () => this.endMatch(false),
        });
        this.playerTargets.add(this.player);
        this.spawner.init(this.enemies);
        this.startMatch();
    }

    onDestroy() {
        gameEvents.targetOff(this);
    }

    update(deltaTime: number) {
        if (!this.isPlaying) return;
        // Chặn dt lớn (vd. khi tab bị ẩn) để đạn không xuyên qua mục tiêu.
        const dt = Math.min(deltaTime, 0.05);
        const elapsed = GameConfig.match.durationSeconds - this.timeLeft;

        this.player.tick(dt, this.enemies, this.playerBullets);
        this.spawner.tick(dt, elapsed, { player: this.player, bullets: this.enemyBullets });
        if (!this.isPlaying) return; // Người chơi có thể vừa chết vì va chạm.
        this.playerBullets.tick(dt, this.enemies);
        this.enemyBullets.tick(dt, this.playerTargets);
        if (!this.isPlaying) return;

        this.timeLeft = Math.max(0, this.timeLeft - dt);
        gameEvents.emit(GameEvent.TimeChanged, this.timeLeft);
        if (this.timeLeft === 0) this.endMatch(true);
    }

    /** Dọn sạch trận cũ rồi bắt đầu trận mới trong cùng scene. */
    private startMatch(): void {
        this.timeLeft = GameConfig.match.durationSeconds;
        this.spawner.reset();
        this.playerBullets.clear();
        this.enemyBullets.clear();
        this.player.reset();
        this.joystick.node.active = true;
        this.state = GameState.Playing;

        gameEvents.emit(GameEvent.MatchStarted);
        gameEvents.emit(GameEvent.TimeChanged, this.timeLeft);
    }

    private endMatch(survived: boolean): void {
        if (!this.isPlaying) return;
        this.state = GameState.Ended;
        this.joystick.node.active = false;
        gameEvents.emit(GameEvent.MatchEnded, survived);
    }

    private onRestartRequested(): void {
        if (this.state === GameState.Ended) this.startMatch();
    }

    private onMenuRequested(): void {
        AppController.getInstance().goToMainMenu();
    }

    /** Nút hoặc phím lướt chỉ có tác dụng khi trận đang chạy. */
    private onDashRequested(): void {
        if (this.isPlaying) this.player.tryDash();
    }
}
