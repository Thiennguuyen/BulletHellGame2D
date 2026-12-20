/** Mỗi bus có một thanh âm lượng riêng để người chơi chỉnh (nhạc, hiệu ứng). */
export enum AudioBus {
    Music = 'music',
    Sfx = 'sfx',
}

/**
 * Clip, âm lượng, bus và cooldown của từng âm thanh không nằm ở đây mà khai báo trong danh sách
 * `sounds` của prefab AudioManager (kéo clip và chỉnh trực tiếp trên Inspector).
 */
export const AudioDefaults = {
    busVolume: { [AudioBus.Music]: 0.5, [AudioBus.Sfx]: 1 } as Record<AudioBus, number>,
    /** Khoá lưu cài đặt âm thanh trong localStorage. */
    storageKey: 'bullethell.audio',
};
