import { describe, it, expect, vi } from "vitest";
import Button from "./Button";

describe("Button component", () => {
    it("должен рендериться с переданным текстом и типом button по умолчанию", () => {
        const button = new Button({ text: "Отправить" });
        const element = button.getContent() as HTMLButtonElement;

        expect(element.tagName).toBe("BUTTON");
        expect(element.type).toBe("button");
        expect(element.textContent?.trim()).toBe("Отправить");
    });

    it("должен применять кастомный type и class", () => {
        const button = new Button({
            text: "Войти",
            type: "submit",
            class: "primary-btn",
        });
        const element = button.getContent() as HTMLButtonElement;

        expect(element.type).toBe("submit");
        expect(element.classList.contains("ui-button")).toBe(true);
        expect(element.classList.contains("primary-btn")).toBe(true);
    });

    it("должен вызывать обработчик клика", () => {
        const onClick = vi.fn();
        const button = new Button({
            text: "Нажми",
            events: { click: onClick },
        });

        button.getContent().click();
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
