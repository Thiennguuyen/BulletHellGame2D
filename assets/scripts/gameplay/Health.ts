/** Máu dùng chung cho người chơi và kẻ địch. */
export class Health {
    private value: number;

    constructor(public readonly max: number) {
        this.value = max;
    }

    public get current(): number {
        return this.value;
    }

    public get isDead(): boolean {
        return this.value <= 0;
    }

    public damage(amount: number): void {
        this.value = Math.max(0, this.value - amount);
    }
}
