import { _decorator, AudioClip } from 'cc';

const { ccclass, property } = _decorator;

/**
 * Một dòng trong danh sách âm thanh của prefab AudioManager: gom clip và mọi thông số
 * của âm đó vào một chỗ để chỉnh ngay trên Inspector.
 */
@ccclass('SoundEntry')
export class SoundEntry {
    @property({ tooltip: 'Giá trị AudioId, ví dụ sfx_hit. Xem enum AudioId trong AudioId.ts.' })
    public id = '';

    @property(AudioClip)
    public clip: AudioClip | null = null;

    @property({ tooltip: 'Bật: thuộc bus nhạc nền. Tắt: thuộc bus hiệu ứng.' })
    public isMusic = false;

    @property({ tooltip: 'Âm lượng tương đối của riêng âm này (0..1), nhân với âm lượng bus.' })
    public volume = 1;

    @property({ tooltip: 'Khoảng cách tối thiểu giữa hai lần phát (giây), tránh dồn tiếng. 0 là không giới hạn.' })
    public cooldownSeconds = 0;
}
