import { _decorator, Button, Component } from 'cc';
import { AppController } from '../core/AppController';

const { ccclass, property } = _decorator;

/** Gắn lên Canvas của scene MainMenu. UI là node thật trong scene, script chỉ gắn sự kiện. */
@ccclass('MainMenuScene')
export class MainMenuScene extends Component {
    @property(Button)
    private playButton: Button = null!;

    start() {
        this.playButton.node.on(Button.EventType.CLICK, this.onPlay, this);
    }

    private onPlay(): void {
        AppController.getInstance().startGame();
    }
}
