import { _decorator, director } from 'cc';
import { Singleton } from './Singleton';
import { SceneName } from './SceneName';

const { ccclass } = _decorator;

/** Điều phối luồng ứng dụng (chuyển scene). */
@ccclass('AppController')
export class AppController extends Singleton {
    private isLoading = false;

    public goToMainMenu(): void {
        this.loadScene(SceneName.MainMenu);
    }

    /** Dùng cho cả Play và Restart: nạp lại scene Gameplay để reset trận. */
    public startGame(): void {
        this.loadScene(SceneName.Gameplay);
    }

    private loadScene(name: SceneName): void {
        if (this.isLoading) return;
        this.isLoading = true;
        const accepted = director.loadScene(name, () => {
            this.isLoading = false;
        });
        if (!accepted) this.isLoading = false;
    }
}
