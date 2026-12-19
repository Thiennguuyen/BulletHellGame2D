import { _decorator } from 'cc';
import { Singleton } from './Singleton';

const { ccclass } = _decorator;

/**
 * Singleton quản lý các tài nguyên (asset) dùng chung giữa các scene.
 * Việc cập nhật HUD và Game Over không còn ở đây: các view tự lắng nghe
 * sự kiện từ GameEvents do GameController phát.
 */
@ccclass('UIManager')
export class UIManager extends Singleton {}
