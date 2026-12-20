import { _decorator, Component, Node, Sprite, sys } from 'cc';
import { GameEvent, gameEvents } from '../core/GameEvents';

const { ccclass, property } = _decorator;

/**
 * Nút lướt trên màn hình. Chạm là phát DashRequested, GameController quyết định có lướt không.
 * Lớp phủ tối quay tròn cho biết thời gian hồi chiêu còn lại. Ẩn khi trận kết thúc.
 */
@ccclass('DashButtonView')
export class DashButtonView extends Component {
    /** Lớp phủ tối, Sprite kiểu Filled/Radial; fillRange là phần hồi chiêu còn lại. */
    @property(Sprite)
    private cooldownOverlay: Sprite = null!;

    /** Hiện khi sẵn sàng lướt, để người chơi thấy nút đã dùng được. */
    @property(Node)
    private readyMark: Node = null!;

    /** Nhãn phím tắt phía trên nút (chỉ có ý nghĩa với bàn phím, nên ẩn trên điện thoại). */
    @property(Node)
    private keyHint: Node = null!;

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onTouch, this);
        gameEvents.on(GameEvent.DashCooldownChanged, this.onCooldownChanged, this);
        gameEvents.on(GameEvent.MatchStarted, this.show, this);
        gameEvents.on(GameEvent.MatchEnded, this.hide, this);
        this.keyHint.active = !sys.isMobile;
    }

    onDestroy() {
        gameEvents.targetOff(this);
    }

    private onTouch(): void {
        gameEvents.emit(GameEvent.DashRequested);
    }

    private onCooldownChanged(ready: number): void {
        this.cooldownOverlay.fillRange = 1 - ready;
        this.readyMark.active = ready >= 1;
    }

    private show(): void {
        this.node.active = true;
    }

    private hide(): void {
        this.node.active = false;
    }
}
