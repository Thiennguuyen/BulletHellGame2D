import { _decorator, Component, EventTouch, game, Game, Node, UITransform, Vec2, Vec3, Widget } from 'cc';
import { GameConfig } from '../config/GameConfig';

const { ccclass, property } = _decorator;

/**
 * Joystick ảo kiểu "nổi": chạm vào đâu trong vùng thì joystick hiện ở đó,
 * thả tay thì quay về vị trí nghỉ. Node gắn component này là vùng nhận chạm
 * (nên cho phủ kín màn hình bằng Widget). Vị trí nghỉ của base do Widget của
 * base quyết định, nên luôn bám đúng góc màn hình dù đổi kích thước.
 */
@ccclass('VirtualJoystick')
export class VirtualJoystick extends Component {
    @property(Node)
    private base: Node = null!;

    @property(Node)
    private knob: Node = null!;

    private readonly direction = new Vec2();
    private touchId: number | null = null;

    /** Hướng kéo, độ dài 0..1 (kéo càng xa đi càng nhanh). */
    public get value(): Readonly<Vec2> {
        return this.direction;
    }

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        game.on(Game.EVENT_HIDE, this.release, this);
    }

    start() {
        // Căn vùng chạm trước rồi mới căn base (base căn theo kích thước vùng chạm).
        this.getComponent(Widget)?.updateAlignment();
        this.base.getComponent(Widget)?.updateAlignment();
    }

    onDestroy() {
        game.off(Game.EVENT_HIDE, this.release, this);
    }

    onDisable() {
        this.release();
    }

    private onTouchStart(event: EventTouch): void {
        if (this.touchId !== null) return;
        this.touchId = event.getID();
        this.base.setPosition(this.toLocal(event));
        this.knob.setPosition(Vec3.ZERO);
    }

    private onTouchMove(event: EventTouch): void {
        if (event.getID() !== this.touchId) return;

        const { radius, deadZone } = GameConfig.joystick;
        const offset = this.toLocal(event).subtract(this.base.position);
        const length = offset.length();
        if (length > radius) offset.multiplyScalar(radius / length);
        this.knob.setPosition(offset);

        const ratio = Math.min(length / radius, 1);
        if (ratio <= deadZone) {
            this.direction.set(0, 0);
            return;
        }
        const strength = (ratio - deadZone) / (1 - deadZone);
        this.direction.set(offset.x, offset.y).normalize().multiplyScalar(strength);
    }

    private onTouchEnd(event: EventTouch): void {
        if (event.getID() === this.touchId) this.release();
    }

    private release(): void {
        this.touchId = null;
        this.direction.set(0, 0);
        // Đưa base về chỗ Widget quy định (góc màn hình hiện tại).
        this.base.getComponent(Widget)?.updateAlignment();
        this.knob.setPosition(Vec3.ZERO);
    }

    private toLocal(event: EventTouch): Vec3 {
        const location = event.getUILocation();
        return this.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
    }
}
