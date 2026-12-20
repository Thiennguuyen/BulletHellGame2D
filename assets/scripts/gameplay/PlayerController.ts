import { _decorator, Component, EventKeyboard, game, Game, input, Input, KeyCode, math, Vec2, Vec3 } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { GameEvent, gameEvents } from '../core/GameEvents';
import { BulletSystem } from './BulletSystem';
import { Health } from './Health';
import { Target, TargetRegistry } from './TargetRegistry';
import { VirtualJoystick } from './VirtualJoystick';

const { ccclass, property } = _decorator;

export interface PlayerEvents {
    onHpChanged(current: number, max: number): void;
    onDied(): void;
}

/** Di chuyển (joystick, hoặc WASD / phím mũi tên), máu và tự bắn. */
@ccclass('PlayerController')
export class PlayerController extends Component implements Target {
    @property(VirtualJoystick)
    private joystick: VirtualJoystick = null!;

    private readonly velocity = new Vec2();
    private readonly pressed = new Set<KeyCode>();
    private health = new Health(GameConfig.player.maxHp);
    private events: PlayerEvents | null = null;
    private cooldown = 0;

    public get position(): Readonly<Vec3> {
        return this.node.position;
    }

    public get radius(): number {
        return GameConfig.player.radius;
    }

    public get isAlive(): boolean {
        return !this.health.isDead;
    }

    /** Đăng ký callback một lần khi scene khởi tạo. */
    public init(events: PlayerEvents): void {
        this.events = events;
    }

    /** Đưa người chơi về trạng thái đầu trận (vị trí, máu, vận tốc). */
    public reset(): void {
        this.node.setPosition(0, 0, 0);
        this.velocity.set(0, 0);
        this.cooldown = 0;
        this.health = new Health(GameConfig.player.maxHp);
        this.events?.onHpChanged(this.health.current, this.health.max);
    }

    public takeDamage(amount: number): void {
        if (this.health.isDead) return;
        this.health.damage(amount);
        gameEvents.emit(GameEvent.PlayerDamaged, this.node.position.clone());
        this.events?.onHpChanged(this.health.current, this.health.max);
        if (this.health.isDead) this.events?.onDied();
    }

    public tick(dt: number, targets: TargetRegistry, bullets: BulletSystem): void {
        this.move(dt);
        this.autoShoot(dt, targets, bullets);
    }

    onLoad() {
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        game.on(Game.EVENT_HIDE, this.releaseKeys, this);
    }

    onDestroy() {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        game.off(Game.EVENT_HIDE, this.releaseKeys, this);
    }

    private move(dt: number): void {
        const { arena, player } = GameConfig;
        this.accelerate(this.readInput().multiplyScalar(player.moveSpeed), dt);
        if (this.velocity.lengthSqr() === 0) return;

        const limitX = arena.width / 2 - player.radius;
        const limitY = arena.height / 2 - player.radius;
        const { x, y } = this.node.position;
        this.node.setPosition(
            math.clamp(x + this.velocity.x * dt, -limitX, limitX),
            math.clamp(y + this.velocity.y * dt, -limitY, limitY),
        );
    }

    /** Joystick được ưu tiên; không chạm thì dùng bàn phím. Độ dài kết quả 0..1. */
    private readInput(): Vec2 {
        const stick = this.joystick.value;
        if (stick.x !== 0 || stick.y !== 0) return new Vec2(stick.x, stick.y);

        return new Vec2(
            this.axis(KeyCode.KEY_D, KeyCode.ARROW_RIGHT) - this.axis(KeyCode.KEY_A, KeyCode.ARROW_LEFT),
            this.axis(KeyCode.KEY_W, KeyCode.ARROW_UP) - this.axis(KeyCode.KEY_S, KeyCode.ARROW_DOWN),
        ).normalize();
    }

    /** Đưa vận tốc dần về vận tốc mong muốn để chuyển động bớt giật. */
    private accelerate(desired: Vec2, dt: number): void {
        const { moveSpeed, accelerationSeconds } = GameConfig.player;
        const step = (moveSpeed / accelerationSeconds) * dt;
        const change = desired.subtract(this.velocity);
        const length = change.length();
        if (length > step) change.multiplyScalar(step / length);
        this.velocity.add(change);
    }

    private autoShoot(dt: number, targets: TargetRegistry, bullets: BulletSystem): void {
        this.cooldown = Math.max(0, this.cooldown - dt);
        if (this.cooldown > 0) return;

        const config = GameConfig.player;
        const target = targets.findNearest(this.node.position, config.attackRange);
        if (!target) return;

        bullets.fire(this.node.position, target.position, config.bulletSpeed, config.bulletRadius, config.bulletDamage);
        this.cooldown = config.fireIntervalSeconds;
    }

    private axis(primary: KeyCode, secondary: KeyCode): number {
        return this.pressed.has(primary) || this.pressed.has(secondary) ? 1 : 0;
    }

    private onKeyDown(event: EventKeyboard): void {
        this.pressed.add(event.keyCode);
    }

    private onKeyUp(event: EventKeyboard): void {
        this.pressed.delete(event.keyCode);
    }

    private releaseKeys(): void {
        this.pressed.clear();
    }
}
