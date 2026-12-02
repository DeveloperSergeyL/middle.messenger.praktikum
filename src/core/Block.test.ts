import { describe, it, expect, vi } from "vitest";
import Block, { BaseProps } from "./Block";

interface DummyProps extends BaseProps {
    text: string;
    child?: Block;
}

class DummyBlock extends Block<DummyProps> {
    protected render(): string {
        return `<div class="dummy"><span>{{text}}</span>{{{child}}}</div>`;
    }
}

class ChildBlock extends Block<BaseProps> {
    protected render(): string {
        return `<p class="child">Дочерний блок</p>`;
    }
}

describe("Block", () => {
    it("должен рендерить DOM-элемент с переданными пропсами", () => {
        const block = new DummyBlock({ text: "Привет, мир" });
        const element = block.getContent();

        expect(element.tagName).toBe("DIV");
        expect(element.querySelector("span")?.textContent).toBe("Привет, мир");
    });

    it("должен реактивно обновлять DOM при изменении пропсов через setProps", () => {
        const block = new DummyBlock({ text: "Старый текст" });
        block.setProps({ text: "Новый текст" });

        expect(block.getContent().querySelector("span")?.textContent).toBe("Новый текст");
    });

    it("должен навешивать обработчики событий из props.events", () => {
        const handleClick = vi.fn();
        const block = new DummyBlock({
            text: "Кликни меня",
            events: {
                click: handleClick,
            },
        });

        block.getContent().click();
        expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("должен корректно рендерить дочерние компоненты", () => {
        const child = new ChildBlock({});
        const parent = new DummyBlock({ text: "Родитель", child });

        expect(parent.getContent().querySelector(".child")?.textContent).toBe("Дочерний блок");
    });
});
