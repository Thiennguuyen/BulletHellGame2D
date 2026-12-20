import { GameEvent } from '../core/GameEvents';
import { AudioId } from './AudioId';

/**
 * Tiếng hiệu ứng theo sự kiện game, dạng dữ liệu. Đây là nơi duy nhất cần sửa khi đổi
 * cách bố trí tiếng. Logic game không có dòng code âm thanh nào, chỉ phát sự kiện.
 * (Nhạc nền của từng scene khai báo trên prefab AudioManager đặt trong scene đó.)
 */

/** Trả về AudioId cần phát, hoặc null để không phát gì. */
export type SoundRule = (...args: any[]) => AudioId | null;

export const EventSounds: Partial<Record<GameEvent, SoundRule>> = {
    // Tham số: position, playerOwned
    [GameEvent.BulletFired]: (_position, playerOwned: boolean) =>
        playerOwned ? AudioId.SfxPlayerShoot : AudioId.SfxEnemyShoot,
    // Đạn trúng người chơi đã có tiếng đau riêng nên chỉ kêu khi đạn của người chơi trúng.
    [GameEvent.BulletHit]: (_position, playerOwned: boolean) => (playerOwned ? AudioId.SfxHit : null),
    [GameEvent.EnemyDied]: () => AudioId.SfxExplode,
    [GameEvent.PlayerDamaged]: () => AudioId.SfxPlayerHurt,
    [GameEvent.PlayerDashed]: () => AudioId.SfxDash,
    // Tham số: survived
    [GameEvent.MatchEnded]: (survived: boolean) => (survived ? AudioId.JingleWin : AudioId.JingleLose),
};

/** Nhạc dừng khi trận kết thúc (nhường chỗ cho tiếng thắng hoặc thua), phát lại khi trận mới bắt đầu. */
export const MusicStopEvents: readonly GameEvent[] = [GameEvent.MatchEnded];
export const MusicStartEvents: readonly GameEvent[] = [GameEvent.MatchStarted];
