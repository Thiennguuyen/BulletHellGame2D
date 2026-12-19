import { Component, director, js, Node } from 'cc';

/**
 * Base class cho các manager toàn cục.
 * Instance được tạo khi gọi getInstance() lần đầu, nằm trên một persist root node
 * nên không bị huỷ khi đổi scene.
 */
export abstract class Singleton extends Component {
    private static readonly instances = new Map<Function, Singleton>();

    public static getInstance<T extends Singleton>(this: new () => T): T {
        let instance = Singleton.instances.get(this) as T | undefined;
        if (!instance || !instance.isValid) {
            const node = new Node(js.getClassName(this));
            director.getScene()!.addChild(node);
            instance = node.addComponent(this) as T;
            director.addPersistRootNode(node);
            Singleton.instances.set(this, instance);
        }
        return instance;
    }
}
