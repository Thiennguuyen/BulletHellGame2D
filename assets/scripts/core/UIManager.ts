import { _decorator } from 'cc';
import { Singleton } from './Singleton';
import { HudView } from '../ui/HudView';
import { GameOverView } from '../ui/GameOverView';

const { ccclass } = _decorator;

/** Cửa ngõ tới UI. Mỗi scene gọi bind() với các view đặt sẵn trong scene. */
@ccclass('UIManager')
export class UIManager extends Singleton {
    private hud: HudView | null = null;
    private gameOver: GameOverView | null = null;

    public bind(hud: HudView, gameOver: GameOverView): void {
        this.hud = hud;
        this.gameOver = gameOver;
    }

    public updateTime(secondsLeft: number): void {
        this.hud?.setTime(secondsLeft);
    }

    public updateHp(current: number, max: number): void {
        this.hud?.setHp(current, max);
    }

    public showGameOver(survived: boolean, onRestart: () => void, onMenu: () => void): void {
        this.gameOver?.show(survived, onRestart, onMenu);
    }
}
