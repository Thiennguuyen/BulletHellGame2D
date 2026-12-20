import { Vec3 } from 'cc';

/** Bất kỳ thứ gì có thể bị bắn. Kẻ địch mới chỉ cần implement interface này. */
export interface Target {
    readonly position: Readonly<Vec3>;
    readonly radius: number;
    readonly isAlive: boolean;
    /** false: tạm thời không trúng đạn (ví dụ đang lướt). Bỏ trống nghĩa là luôn trúng được. */
    readonly isHittable?: boolean;
    takeDamage(amount: number): void;
}

export class TargetRegistry {
    private readonly targets = new Set<Target>();

    public add(target: Target): void {
        this.targets.add(target);
    }

    public remove(target: Target): void {
        this.targets.delete(target);
    }

    public findNearest(from: Readonly<Vec3>, range: number): Target | null {
        let nearest: Target | null = null;
        let best = range;
        this.targets.forEach((target) => {
            if (!target.isAlive) return;
            const distance = Vec3.distance(from, target.position);
            if (distance <= best) {
                best = distance;
                nearest = target;
            }
        });
        return nearest;
    }

    /**
     * Tìm mục tiêu đầu tiên mà viên đạn (hình tròn bán kính `radius`) chạm phải
     * khi di chuyển thẳng từ `from` tới `to` trong một frame. Kiểm tra cả đoạn
     * đường nên đạn nhanh cũng không thể xuyên qua mục tiêu.
     */
    public findHit(from: Readonly<Vec3>, to: Readonly<Vec3>, radius: number): Target | null {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const lengthSqr = dx * dx + dy * dy;
        let hit: Target | null = null;
        let hitT = Infinity;

        this.targets.forEach((target) => {
            if (!target.isAlive || target.isHittable === false) return;
            // t: vị trí hình chiếu của tâm mục tiêu lên đoạn from->to, giới hạn trong [0, 1].
            const px = target.position.x - from.x;
            const py = target.position.y - from.y;
            const t = lengthSqr === 0 ? 0 : Math.min(1, Math.max(0, (px * dx + py * dy) / lengthSqr));
            const cx = px - dx * t;
            const cy = py - dy * t;
            const reach = radius + target.radius;
            if (cx * cx + cy * cy <= reach * reach && t < hitT) {
                hit = target;
                hitT = t;
            }
        });
        return hit;
    }
}
