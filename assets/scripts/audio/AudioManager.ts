import { _decorator, AudioSource, Component, director, input, Input, sys, warn } from 'cc';
import { EDITOR } from 'cc/env';
import { GameEvent, gameEvents } from '../core/GameEvents';
import { AudioBus, AudioDefaults } from './AudioConfig';
import { AudioId } from './AudioId';
import { EventSounds, MusicStartEvents, MusicStopEvents } from './AudioRules';
import { SoundEntry } from './SoundEntry';

const { ccclass, property } = _decorator;

interface SavedSettings {
    busVolume: Partial<Record<AudioBus, number>>;
    muted: boolean;
}

/** Các thao tác đầu tiên của người chơi, đủ để trình duyệt cho phép phát âm thanh. */
const UNLOCK_EVENTS = [Input.EventType.TOUCH_START, Input.EventType.MOUSE_DOWN, Input.EventType.KEY_DOWN];

/**
 * Hệ thống âm thanh toàn cục, đặt vào mỗi scene bằng prefab AudioManager (ở gốc scene).
 * Chỉ một bản duy nhất sống qua các scene: bản đầu tiên được giữ lại, các bản của
 * scene sau chỉ chuyển giao nhạc của scene đó rồi tự hủy. Nhờ vậy nhạc không bị ngắt
 * khi đổi scene và mỗi scene tự khai báo nhạc của mình, không scene nào điều khiển scene khác.
 *
 * Danh sách `sounds` trên prefab là nguồn duy nhất cho mọi âm thanh: mỗi dòng gồm AudioId,
 * clip kéo thả, bus, âm lượng và cooldown. Nơi khác chỉ biết AudioId.
 */
@ccclass('AudioManager')
export class AudioManager extends Component {
    private static instance: AudioManager | null = null;

    @property({ type: [SoundEntry], tooltip: 'Danh sách âm thanh: mỗi dòng một AudioId kèm clip và thông số.' })
    public sounds: SoundEntry[] = [];

    @property({ tooltip: 'AudioId của nhạc nền scene này, ví dụ music_menu. Để trống thì giữ nhạc đang phát.' })
    public sceneMusic = '';

    private readonly soundById = new Map<AudioId, SoundEntry>();
    private readonly lastPlayed = new Map<AudioId, number>();
    private readonly busVolume: Record<AudioBus, number> = { ...AudioDefaults.busVolume };
    private muted = false;

    private musicSource: AudioSource = null!;
    private sfxSource: AudioSource = null!;
    private currentMusic: AudioId | null = null;
    private sceneMusicId: AudioId | null = null;

    public static getInstance(): AudioManager | null {
        return AudioManager.instance;
    }

    onLoad() {
        // Trong editor (mở scene hoặc sửa prefab) không khởi tạo gì cả.
        if (EDITOR) return;

        if (AudioManager.instance && AudioManager.instance !== this) {
            // Đã có bản sống từ scene trước: chuyển giao nhạc của scene này rồi tự hủy.
            AudioManager.instance.enterScene(this.sceneMusic);
            this.node.destroy();
            return;
        }
        AudioManager.instance = this;
        director.addPersistRootNode(this.node);

        // Hai nguồn phát riêng: playOneShot nhân âm lượng với nguồn phát, nên nếu
        // dùng chung với nhạc nền thì hiệu ứng sẽ bị nhỏ theo nhạc.
        this.musicSource = this.addComponent(AudioSource);
        this.musicSource.playOnAwake = false;
        this.musicSource.loop = true;
        this.sfxSource = this.addComponent(AudioSource);
        this.sfxSource.playOnAwake = false;
        this.sfxSource.volume = 1;
        this.loadSettings();
        this.indexSounds();

        // Trình duyệt chặn âm thanh cho tới khi người chơi chạm hoặc bấm lần đầu
        // (nhạc menu bắt đầu trước đó nên sẽ bị câm). Lần chạm đầu tiên phát lại nhạc.
        for (const type of UNLOCK_EVENTS) input.on(type, this.onFirstInteraction, this);

        for (const event of Object.keys(EventSounds) as GameEvent[]) {
            gameEvents.on(event, (...args: unknown[]) => this.onSoundEvent(event, args), this);
        }
        for (const event of MusicStopEvents) gameEvents.on(event, () => this.stopMusic(), this);
        for (const event of MusicStartEvents) gameEvents.on(event, () => this.playSceneMusic(), this);

        this.enterScene(this.sceneMusic);
    }

    onDestroy() {
        if (AudioManager.instance !== this) return;
        AudioManager.instance = null;
        this.removeUnlockListeners();
        gameEvents.targetOff(this);
    }

    /** Lập bảng tra theo AudioId và cảnh báo mọi dòng sai hoặc AudioId còn thiếu. */
    private indexSounds(): void {
        const known = new Set<string>(Object.values(AudioId));
        for (const entry of this.sounds) {
            if (!entry) continue;
            if (!known.has(entry.id)) warn(`[Audio] id không hợp lệ trong danh sách sounds: "${entry.id}"`);
            else if (!entry.clip) warn(`[Audio] ${entry.id} chưa có clip.`);
            else this.soundById.set(entry.id as AudioId, entry);
        }
        for (const id of known) {
            if (!this.soundById.has(id as AudioId)) warn(`[Audio] Thiếu âm thanh ${id} trong prefab AudioManager.`);
        }
    }

    /** Scene mới vào: ghi nhớ nhạc của nó và phát (bài đang phát đúng bài đó thì không ngắt). */
    private enterScene(music: string): void {
        const id = (Object.values(AudioId) as string[]).includes(music) ? (music as AudioId) : null;
        if (music && !id) warn(`[Audio] sceneMusic không hợp lệ: "${music}"`);
        if (id) this.sceneMusicId = id;
        this.playSceneMusic();
    }

    private playSceneMusic(): void {
        if (this.sceneMusicId) this.playMusic(this.sceneMusicId);
    }

    private onSoundEvent(event: GameEvent, args: unknown[]): void {
        const id = EventSounds[event]?.(...args);
        if (id) this.playSfx(id);
    }

    /** Phát nhạc nền lặp. Đang phát đúng bài đó thì giữ nguyên, trừ khi restart = true. */
    public playMusic(id: AudioId, restart = false): void {
        if (!this.musicSource) return;
        if (!restart && this.currentMusic === id && this.musicSource.playing) return;
        this.currentMusic = id;
        this.startMusic();
    }

    public stopMusic(): void {
        this.currentMusic = null;
        this.musicSource?.stop();
    }

    /** Phát một tiếng ngắn. scale nhân thêm vào âm lượng của riêng lần phát này. */
    public playSfx(id: AudioId, scale = 1): void {
        const entry = this.soundById.get(id);
        if (!entry?.clip || !this.sfxSource || this.muted) return;

        const now = performance.now() / 1000;
        if (entry.cooldownSeconds > 0 && now - (this.lastPlayed.get(id) ?? -Infinity) < entry.cooldownSeconds) return;
        this.lastPlayed.set(id, now);

        this.sfxSource.playOneShot(entry.clip, entry.volume * this.busVolume[this.busOf(entry)] * scale);
    }

    public getBusVolume(bus: AudioBus): number {
        return this.busVolume[bus];
    }

    public setBusVolume(bus: AudioBus, volume: number): void {
        this.busVolume[bus] = Math.min(1, Math.max(0, volume));
        this.applyMusicVolume();
        this.saveSettings();
    }

    public isMuted(): boolean {
        return this.muted;
    }

    public setMuted(muted: boolean): void {
        this.muted = muted;
        this.applyMusicVolume();
        this.saveSettings();
    }

    private busOf(entry: SoundEntry): AudioBus {
        return entry.isMusic ? AudioBus.Music : AudioBus.Sfx;
    }

    private onFirstInteraction(): void {
        this.removeUnlockListeners();
        if (this.currentMusic) this.startMusic();
    }

    private removeUnlockListeners(): void {
        for (const type of UNLOCK_EVENTS) input.off(type, this.onFirstInteraction, this);
    }

    private startMusic(): void {
        if (!this.currentMusic || !this.musicSource) return;
        const entry = this.soundById.get(this.currentMusic);
        if (!entry?.clip) return;

        this.musicSource.stop();
        this.musicSource.clip = entry.clip;
        this.musicSource.loop = true;
        this.applyMusicVolume();
        this.musicSource.play();
    }

    private applyMusicVolume(): void {
        if (!this.currentMusic || !this.musicSource) return;
        const entry = this.soundById.get(this.currentMusic);
        if (!entry) return;
        this.musicSource.volume = this.muted ? 0 : entry.volume * this.busVolume[this.busOf(entry)];
    }

    private loadSettings(): void {
        try {
            const raw = sys.localStorage.getItem(AudioDefaults.storageKey);
            if (!raw) return;
            const saved = JSON.parse(raw) as SavedSettings;
            for (const bus of Object.values(AudioBus)) {
                const value = saved.busVolume?.[bus];
                if (typeof value === 'number') this.busVolume[bus] = Math.min(1, Math.max(0, value));
            }
            this.muted = !!saved.muted;
        } catch {
            // Dữ liệu hỏng hoặc không có localStorage: dùng mặc định.
        }
    }

    private saveSettings(): void {
        try {
            const data: SavedSettings = { busVolume: { ...this.busVolume }, muted: this.muted };
            sys.localStorage.setItem(AudioDefaults.storageKey, JSON.stringify(data));
        } catch {
            // Không lưu được thì bỏ qua, chỉ mất cài đặt ở lần chơi sau.
        }
    }
}
