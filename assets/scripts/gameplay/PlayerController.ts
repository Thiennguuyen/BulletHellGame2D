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

/** Phím lướt trên bàn phím. */
const DASH_KEYS = [KeyCode.SPACE, KeyCode.SHIFT_LEFT];

/** Di chuyển (joystick, hoặc WASD / phím mũi tên), lướt, máu và tự bắn. */
@ccclass('PlayerController')
export class PlayerController extends Component implements Target {
    @property(VirtualJoystick)
    private joystick: VirtualJoystick = null!;

    private readonly velocity = new Vec2();
    private readonly pressed = new Set<KeyCode>();
    private health = new Health(GameConfig.player.maxHp);
    private events: PlayerEvents | null = null;
    private cooldown = 0;

    /** Hướng nhìn gần nhất, dùng khi lướt lúc đứng yên. */
    private readonly facing = new Vec2(1, 0);
    private readonly dashDirection = new Vec2();
    private dashTimeLeft = 0;
    private dashCooldownLeft = 0;

    public get position(): Readonly<Vec3> {
        return this.node.position;
    }

    public get radius(): number {
        return GameConfig.player.radius;
    }

    public get isAlive(): boolean {
        return !this.health.isDead;
    }

    public get isDashing(): boolean {
        return this.dashTimeLeft > 0;
    }

    /** Đang lướt (và cấu hình cho phép bất tử) thì đạn đi xuyên qua. */
    public get isHittable(): boolean {
        return !(this.isDashing && GameConfig.player.dash.invulnerable);
    }

    /** Đăng ký callback một lần khi scene khởi tạo. */
    public init(events: PlayerEvents): void {
        this.events = events;
    }

    /** Đưa người chơi về trạng thái đầu trận (vị trí, máu, vận tốc). */
    public reset(): void {
        this.node.setPosition(0, 0, 0);
        this.velocity.set(0, 0);
        this.facing.set(1, 0);
        this.cooldown = 0;
        this.dashTimeLeft = 0;
        this.dashCooldownLeft = 0;
        gameEvents.emit(GameEvent.DashCooldownChanged, 1);
        this.health = new Health(GameConfig.player.maxHp);
        this.events?.onHpChanged(this.health.current, this.health.max);
    }

    public takeDamage(amount: number): void {
        if (this.health.isDead || !this.isHittable) return;
        this.health.damage(amount);
        gameEvents.emit(GameEvent.PlayerDamaged, this.node.position.clone());
        this.events?.onHpChanged(this.health.current, this.health.max);
        if (this.health.isDead) this.events?.onDied();
    }

    /** Bắt đầu lướt nếu đang sẵn sàng. Trả về true khi lướt thật. */
    public tryDash(): boolean {
        if (this.health.isDead || this.isDashing || this.dashCooldownLeft > 0) return false;

        const { dash } = GameConfig.player;
        const wanted = this.readInput();
        if (wanted.lengthSqr() > 0) this.dashDirection.set(wanted).normalize();
        else this.dashDirection.set(this.facing);

        this.dashTimeLeft = dash.durationSeconds;
        this.dashCooldownLeft = dash.cooldownSeconds;
        gameEvents.emit(GameEvent.DashCooldownChanged, 0);

        const from = this.node.position.clone();
        const to = this.clampToArena(
            from.x + this.dashDirection.x * dash.speed * dash.durationSeconds,
            from.y + this.dashDirection.y * dash.speed * dash.durationSeconds,
        );
        gameEvents.emit(GameEvent.PlayerDashed, from, to);
        return true;
    }

    public tick(dt: number, targets: TargetRegistry, bullets: BulletSystem): void {
        this.tickDashCooldown(dt);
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

    private tickDashCooldown(dt: number): void {
        if (this.dashCooldownLeft <= 0) return;
        const { cooldownSeconds } = GameConfig.player.dash;
        this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt);
        gameEvents.emit(GameEvent.DashCooldownChanged, 1 - this.dashCooldownLeft / cooldownSeconds);
    }

    private move(dt: number): void {
        const { player } = GameConfig;
        const input = this.readInput();
        if (input.lengthSqr() > 0) this.facing.set(input).normalize();

        if (this.isDashing) {
            this.velocity.set(this.dashDirection).multiplyScalar(player.dash.speed);
            this.dashTimeLeft = Math.max(0, this.dashTimeLeft - dt);
            // Hết lướt thì quay về tốc độ chạy thường để không bị khựng.
            if (this.dashTimeLeft === 0) this.velocity.set(this.dashDirection).multiplyScalar(player.moveSpeed);
        } else {
            this.accelerate(input.multiplyScalar(player.moveSpeed), dt);
        }
        if (this.velocity.lengthSqr() === 0) return;

        const { x, y } = this.node.position;
        const next = this.clampToArena(x + this.velocity.x * dt, y + this.velocity.y * dt);
        this.node.setPosition(next.x, next.y);
    }

    private clampToArena(x: number, y: number): Vec2 {
        const { arena, player } = GameConfig;
        const limitX = arena.width / 2 - player.radius;
        const limitY = arena.height / 2 - player.radius;
        return new Vec2(math.clamp(x, -limitX, limitX), math.clamp(y, -limitY, limitY));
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

    /**
     * Đổi hướng tức thì, chỉ độ lớn tốc độ mới tăng/giảm dần. Nhờ vậy đảo chiều
     * hay bẻ lái không phải đi qua tốc độ 0 (cảm giác khựng khi né đạn).
     */
    private accelerate(desired: Vec2, dt: number): void {
        const { moveSpeed, accelerationSeconds, startSpeedRatio } = GameConfig.player;
        const step = (moveSpeed / accelerationSeconds) * dt;
        const targetSpeed = desired.length();
        const speed = this.velocity.length();

        if (targetSpeed === 0) {
            // Thả tay: giảm tốc giữ nguyên hướng đang trượt.
            if (speed <= step) this.velocity.set(0, 0);
            else this.velocity.multiplyScalar((speed - step) / speed);
            return;
        }

        // Bắt đầu chạy từ một phần tốc độ tối đa thay vì từ 0.
        const from = Math.max(speed, Math.min(targetSpeed, moveSpeed * startSpeedRatio));
        const next = from < targetSpeed ? Math.min(targetSpeed, from + step) : Math.max(targetSpeed, from - step);
        this.velocity.set(desired).multiplyScalar(next / targetSpeed);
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
        if (DASH_KEYS.includes(event.keyCode)) gameEvents.emit(GameEvent.DashRequested);
    }

    private onKeyUp(event: EventKeyboard): void {
        this.pressed.delete(event.keyCode);
    }

    private releaseKeys(): void {
        this.pressed.clear();
    }
}
