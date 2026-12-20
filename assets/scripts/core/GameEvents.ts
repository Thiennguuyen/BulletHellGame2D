import { EventTarget } from 'cc';

/** Tên các sự kiện trong vòng đời game. */
export enum GameEvent {
    /** Trận mới bắt đầu (lần đầu hoặc sau khi chơi lại). */
    MatchStarted = 'match-started',
    /** Trận kết thúc. Tham số: survived (boolean). */
    MatchEnded = 'match-ended',
    /** Thời gian còn lại thay đổi. Tham số: secondsLeft (number). */
    TimeChanged = 'time-changed',
    /** Máu người chơi thay đổi. Tham số: current, max (number). */
    HpChanged = 'hp-changed',
    /** UI yêu cầu chơi lại. */
    RestartRequested = 'restart-requested',
    /** UI yêu cầu về menu chính. */
    MenuRequested = 'menu-requested',

    // Sự kiện phục vụ âm thanh và hiệu ứng. Vị trí là toạ độ cục bộ của Canvas.
    /** Một viên đạn được bắn. Tham số: position (Vec3), playerOwned (boolean). */
    BulletFired = 'bullet-fired',
    /** Một viên đạn trúng mục tiêu. Tham số: position (Vec3), playerOwned (boolean). */
    BulletHit = 'bullet-hit',
    /** Kẻ địch chết. Tham số: position (Vec3), color (Color, màu của kẻ địch). */
    EnemyDied = 'enemy-died',
    /** Người chơi bị mất máu. Tham số: position (Vec3). */
    PlayerDamaged = 'player-damaged',
}

/**
 * Bus sự kiện dùng chung. Component nào đăng ký lắng nghe phải gọi
 * gameEvents.targetOff(this) trong onDestroy.
 */
export const gameEvents = new EventTarget();
