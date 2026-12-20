import { _decorator, Color, Component, Node, Sprite, SpriteFrame, UITransform, Vec3 } from 'cc';
import { GameEvent, gameEvents } from '../core/GameEvents';

const { ccclass, property } = _decorator;

interface Particle {
    node: Node;
    sprite: Sprite;
    vx: number;
    vy: number;
    age: number;
    life: number;
    startSize: number;
    endSize: number;
    color: Color;
}

const PLAYER_COLOR = new Color(120, 255, 140, 255);
const ENEMY_COLOR = new Color(255, 90, 70, 255);
/** Dùng khi sự kiện kẻ địch chết không kèm màu. */
const DEFAULT_DEATH_COLOR = new Color(255, 170, 40, 255);
const HURT_COLOR = new Color(90, 160, 255, 255);
const DASH_COLOR = new Color(90, 170, 255, 255);

/**
 * Hiệu ứng hạt đơn giản (tia lửa, nổ, vòng sóng) và rung camera. Chỉ lắng nghe
 * GameEvents nên không dính vào logic gameplay. Hạt dùng pool để không sinh rác.
 */
@ccclass('Vfx')
export class Vfx extends Component {
    @property(SpriteFrame)
    private circle: SpriteFrame = null!;

    /** Node camera sẽ rung khi người chơi bị trúng. */
    @property(Node)
    private cameraNode: Node = null!;

    private readonly active: Particle[] = [];
    private readonly free: Particle[] = [];
    private shakeTime = 0;
    private readonly shakeDuration = 0.25;
    private readonly shakeStrength = 8;
    private readonly cameraHome = new Vec3();

    onLoad() {
        if (this.cameraNode) this.cameraHome.set(this.cameraNode.position);
        gameEvents.on(GameEvent.BulletFired, this.onBulletFired, this);
        gameEvents.on(GameEvent.BulletHit, this.onBulletHit, this);
        gameEvents.on(GameEvent.EnemyDied, this.onEnemyDied, this);
        gameEvents.on(GameEvent.PlayerDamaged, this.onPlayerDamaged, this);
        gameEvents.on(GameEvent.PlayerDashed, this.onPlayerDashed, this);
        gameEvents.on(GameEvent.MatchStarted, this.clear, this);
    }

    onDestroy() {
        gameEvents.targetOff(this);
    }

    update(dt: number) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const p = this.active[i];
            p.age += dt;
            if (p.age >= p.life) {
                this.release(i);
                continue;
            }
            const t = p.age / p.life;
            const { x, y } = p.node.position;
            p.node.setPosition(x + p.vx * dt, y + p.vy * dt);
            const size = p.startSize + (p.endSize - p.startSize) * t;
            p.node.getComponent(UITransform)!.setContentSize(size, size);
            p.color.a = Math.round(255 * (1 - t));
            p.sprite.color = p.color;
        }
        this.updateShake(dt);
    }

    private onBulletFired(position: Vec3, playerOwned: boolean): void {
        this.burst(position, playerOwned ? PLAYER_COLOR : ENEMY_COLOR, 3, 90, 0.12, 5, 1);
    }

    private onBulletHit(position: Vec3, playerOwned: boolean): void {
        this.burst(position, playerOwned ? PLAYER_COLOR : ENEMY_COLOR, 6, 160, 0.25, 6, 1);
    }

    /** Nổ cùng màu với kẻ địch vừa chết. */
    private onEnemyDied(position: Vec3, color?: Color): void {
        const c = color ?? DEFAULT_DEATH_COLOR;
        this.burst(position, c, 18, 260, 0.5, 9, 2);
        this.ring(position, c);
    }

    private onPlayerDamaged(position: Vec3): void {
        this.burst(position, HURT_COLOR, 12, 220, 0.4, 8, 2);
        this.shakeTime = this.shakeDuration;
    }

    /** Vệt bóng mờ dọc đường lướt: gần điểm xuất phát thì to và tồn tại lâu hơn. */
    private onPlayerDashed(from: Vec3, to: Vec3): void {
        const steps = 8;
        for (let i = 0; i < steps; i++) {
            const t = i / (steps - 1);
            const at = new Vec3(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, 0);
            this.spawn(at, 0, 0, 0.18 + 0.2 * (1 - t), 34, 6, DASH_COLOR);
        }
        this.burst(from, DASH_COLOR, 6, 140, 0.25, 7, 1);
    }

    /** Bắn count hạt toả đều mọi hướng từ position. */
    private burst(position: Readonly<Vec3>, color: Color, count: number, speed: number, life: number, size: number, endSize: number): void {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const v = speed * (0.4 + Math.random() * 0.6);
            this.spawn(position, Math.cos(angle) * v, Math.sin(angle) * v, life * (0.7 + Math.random() * 0.3), size, endSize, color);
        }
    }

    /** Vòng sóng nở dần rồi mờ. */
    private ring(position: Readonly<Vec3>, color: Color): void {
        this.spawn(position, 0, 0, 0.35, 10, 90, color);
    }

    private spawn(position: Readonly<Vec3>, vx: number, vy: number, life: number, startSize: number, endSize: number, color: Color): void {
        const p = this.free.pop() ?? this.create();
        p.vx = vx;
        p.vy = vy;
        p.age = 0;
        p.life = life;
        p.startSize = startSize;
        p.endSize = endSize;
        p.color.set(color);
        p.node.setPosition(position.x, position.y, 0);
        p.sprite.color = p.color;
        p.node.getComponent(UITransform)!.setContentSize(startSize, startSize);
        p.node.active = true;
        this.active.push(p);
    }

    private create(): Particle {
        const node = new Node('Particle');
        node.layer = this.node.layer;
        node.addComponent(UITransform);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = this.circle;
        this.node.addChild(node);
        return { node, sprite, vx: 0, vy: 0, age: 0, life: 1, startSize: 1, endSize: 1, color: new Color() };
    }

    private release(index: number): void {
        const p = this.active[index];
        p.node.active = false;
        this.active.splice(index, 1);
        this.free.push(p);
    }

    private clear(): void {
        while (this.active.length) this.release(this.active.length - 1);
        this.shakeTime = 0;
        this.updateShake(0);
    }

    private updateShake(dt: number): void {
        if (!this.cameraNode) return;
        if (this.shakeTime <= 0) {
            this.cameraNode.setPosition(this.cameraHome);
            return;
        }
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const strength = this.shakeStrength * (this.shakeTime / this.shakeDuration);
        this.cameraNode.setPosition(
            this.cameraHome.x + (Math.random() * 2 - 1) * strength,
            this.cameraHome.y + (Math.random() * 2 - 1) * strength,
            this.cameraHome.z,
        );
    }
}
