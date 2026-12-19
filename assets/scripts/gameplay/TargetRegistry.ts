import { Vec3 } from 'cc';

/** Bất kỳ thứ gì có thể bị bắn. Kẻ địch mới chỉ cần implement interface này. */
export interface Target {
    readonly position: Readonly<Vec3>;
    readonly radius: number;
    readonly isAlive: boolean;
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

    public findHit(at: Readonly<Vec3>, radius: number): Target | null {
        let hit: Target | null = null;
        this.targets.forEach((target) => {
            if (!hit && target.isAlive && Vec3.distance(at, target.position) <= radius + target.radius) {
                hit = target;
            }
        });
        return hit;
    }
}
