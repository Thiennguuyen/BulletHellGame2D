import { _decorator, Button, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

/** Panel đặt sẵn trong scene, mặc định ẩn. */
@ccclass('GameOverView')
export class GameOverView extends Component {
    @property(Label)
    private resultLabel: Label = null!;

    @property(Button)
    private restartButton: Button = null!;

    @property(Button)
    private menuButton: Button = null!;

    public show(survived: boolean, onRestart: () => void, onMenu: () => void): void {
        this.resultLabel.string = survived ? 'You survived!' : 'You were defeated';
        this.restartButton.node.once(Button.EventType.CLICK, onRestart);
        this.menuButton.node.once(Button.EventType.CLICK, onMenu);
        this.node.active = true;
    }
}
