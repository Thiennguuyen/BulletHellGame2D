import { _decorator, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('HudView')
export class HudView extends Component {
    @property(Label)
    private timeLabel: Label = null!;

    @property(Label)
    private hpLabel: Label = null!;

    public setTime(secondsLeft: number): void {
        const text = `${Math.ceil(secondsLeft)}s`;
        if (this.timeLabel.string !== text) this.timeLabel.string = text;
    }

    public setHp(current: number, max: number): void {
        this.hpLabel.string = `HP ${current}/${max}`;
    }
}
