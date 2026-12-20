/**
 * Mọi âm thanh trong game được gọi bằng id này, không bao giờ bằng đường dẫn
 * hay AudioClip. Thêm âm thanh mới: thêm id ở đây rồi thêm một mục vào danh sách
 * sounds của prefab AudioManager (kéo clip vào).
 */
export enum AudioId {
    MusicMenu = 'music_menu',
    MusicBattle = 'music_battle',

    SfxPlayerShoot = 'sfx_player_shoot',
    SfxEnemyShoot = 'sfx_enemy_shoot',
    SfxHit = 'sfx_hit',
    SfxExplode = 'sfx_explode',
    SfxPlayerHurt = 'sfx_player_hurt',
    SfxDash = 'sfx_dash',

    JingleWin = 'jingle_win',
    JingleLose = 'jingle_lose',
}
