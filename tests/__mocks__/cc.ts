/**
 * Cocos Creator module mock
 * Provides stubs for all cc imports used in the project
 */

// Mock _decorator
export const _decorator = {
    ccclass: (name?: string) => (target: any) => target,
    property: (target: any, key: string, descriptor?: any) => {},
};

// Mock Component
export class Component {
    node: any = {};
    onLoad() {}
    onDestroy() {}
}

// Mock Node
export class Node {
    EventType = {
        TOUCH_START: 'touch-start',
        TOUCH_MOVE: 'touch-move',
        TOUCH_END: 'touch-end',
        TOUCH_CANCEL: 'touch-cancel',
    };
    on() {}
    off() {}
    removeFromParent() {}
    destroy() {}
    setParent() {}
    setPosition() {}
    setPositionX() {}
    setPositionY() {}
    setScale() {}
    getComponent() { return null; }
    getComponentsInChildren() { return []; }
    isValid = true;
}

// Mock Label
export class Label {
    string: string = '';
    fontSize: number = 24;
    color: any = {};
}

// Mock Button
export class Button {
    static EventType = { CLICK: 'click' };
    node: any = { on: () => {} };
    interactable: boolean = true;
}

// Mock ProgressBar
export class ProgressBar {
    progress: number = 0;
}

// Mock ScrollView
export class ScrollView {}

// Mock Prefab
export class Prefab {}

// Mock instantiate
export function instantiate(prefab: any): any {
    return new Node();
}

// Mock Vec3
export class Vec3 {
    constructor(public x: number = 0, public y: number = 0, public z: number = 0) {}
}

// Mock Color
export class Color {
    constructor(public r: number = 255, public g: number = 255, public b: number = 255, public a: number = 255) {}
}

// Mock UITransform
export class UITransform {
    setContentSize() {}
}

// Mock Sprite
export class Sprite {
    color: any = {};
}

// Mock SpriteFrame
export class SpriteFrame {}

// Mock EventTarget
export class EventTarget {
    on() {}
    once() {}
    off() {}
    emit() {}
    targetOff() {}
}

// Mock tween
export function tween(target: any) {
    return {
        to() { return { to() { return { start() {} }; }, start() {} }; },
        start() {},
    };
}
