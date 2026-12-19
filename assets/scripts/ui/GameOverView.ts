import { _decorator, Button, Component, Label, Node } from 'cc';
import { GameEvent, gameEvents } from '../core/GameEvents';

const { ccclass, property } = _decorator;

/**
 * Hiện và ẩn màn Game Over theo sự kiện của game. Component này phải nằm trên
 * một node luôn bật (node đang ẩn không chạy onLoad nên không nghe được sự kiện);
 * panel cần hiện/ẩn được gán vào `panel`.
 */
@ccclass('GameOverView')
export class GameOverView extends Component {
    @property(Node)
    private panel: Node = null!;

    @property(Label)
    private resultLabel: Label = null!;

    @property(Button)
    private restartButton: Button = null!;

    @property(Button)
    private menuButton: Button = null!;

    onLoad() {
        this.restartButton.node.on(Button.EventType.CLICK, this.onRestartClick, this);
        this.menuButton.node.on(Button.EventType.CLICK, this.onMenuClick, this);
        gameEvents.on(GameEvent.MatchStarted, this.hide, this);
        gameEvents.on(GameEvent.MatchEnded, this.show, this);
    }

    onDestroy() {
        gameEvents.targetOff(this);
    }

    private show(survived: boolean): void {
        this.resultLabel.string = survived ? 'You survived!' : 'You were defeated';
        this.panel.active = true;
    }

    private hide(): void {
        this.panel.active = false;
    }

    private onRestartClick(): void {
        gameEvents.emit(GameEvent.RestartRequested);
    }

    private onMenuClick(): void {
        gameEvents.emit(GameEvent.MenuRequested);
    }
}
