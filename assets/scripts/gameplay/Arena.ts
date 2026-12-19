import { _decorator, Component, Node, UITransform } from 'cc';
import { GameConfig } from '../config/GameConfig';

const { ccclass, property } = _decorator;

/** Đặt 4 bức tường theo kích thước trong GameConfig. */
@ccclass('Arena')
export class Arena extends Component {
    @property(Node)
    private wallTop: Node = null!;

    @property(Node)
    private wallBottom: Node = null!;

    @property(Node)
    private wallLeft: Node = null!;

    @property(Node)
    private wallRight: Node = null!;

    onLoad() {
        const { width, height, wallThickness: t } = GameConfig.arena;
        this.place(this.wallTop, 0, (height + t) / 2, width + t * 2, t);
        this.place(this.wallBottom, 0, -(height + t) / 2, width + t * 2, t);
        this.place(this.wallLeft, -(width + t) / 2, 0, t, height);
        this.place(this.wallRight, (width + t) / 2, 0, t, height);
    }

    private place(wall: Node, x: number, y: number, width: number, height: number): void {
        wall.setPosition(x, y);
        wall.getComponent(UITransform)!.setContentSize(width, height);
    }
}
