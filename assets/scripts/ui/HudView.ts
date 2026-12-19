import { _decorator, Component, Label, Node } from 'cc';
import { GameEvent, gameEvents } from '../core/GameEvents';

const { ccclass, property } = _decorator;

/** HUD tự cập nhật theo sự kiện của game. */
@ccclass('HudView')
export class HudView extends Component {
    @property(Label)
    private timeLabel: Label = null!;

    /** Phần ruột của thanh máu; anchor X = 0 để co dần về bên trái. */
    @property(Node)
    private hpFill: Node = null!;

    onLoad() {
        gameEvents.on(GameEvent.TimeChanged, this.setTime, this);
        gameEvents.on(GameEvent.HpChanged, this.setHp, this);
    }

    onDestroy() {
        gameEvents.targetOff(this);
    }

    private setTime(secondsLeft: number): void {
        const text = `${Math.ceil(secondsLeft)}s`;
        if (this.timeLabel.string !== text) this.timeLabel.string = text;
    }

    private setHp(current: number, max: number): void {
        const ratio = Math.max(0, Math.min(1, current / max));
        this.hpFill.setScale(ratio, 1, 1);
    }
}
