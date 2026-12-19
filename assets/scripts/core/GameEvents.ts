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
}

/**
 * Bus sự kiện dùng chung. Component nào đăng ký lắng nghe phải gọi
 * gameEvents.targetOff(this) trong onDestroy.
 */
export const gameEvents = new EventTarget();
