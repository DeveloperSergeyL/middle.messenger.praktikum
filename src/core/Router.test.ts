import { describe, it, expect, beforeEach, vi } from "vitest";
import Router from "./Router";
import Block, { BaseProps } from "./Block";

class TestPage extends Block<BaseProps> {
    protected render(): string {
        return `<div id="test-page">{{text}}</div>`;
    }
}

class SecondPage extends Block<BaseProps> {
    protected render(): string {
        return `<div id="second-page">Second</div>`;
    }
}

class NotFoundPage extends Block<BaseProps> {
    protected render(): string {
        return `<div id="not-found-page">404</div>`;
    }
}

describe("Router", () => {
    let router: Router;

    beforeEach(() => {
        document.body.innerHTML = '<div id="app"></div>';
        (Router as unknown as { __instance?: Router }).__instance = undefined;
        window.history.replaceState({}, "", "/");
        router = new Router("#app");
    });

    it("должен быть singleton-классом", () => {
        const anotherRouter = new Router("#app");
        expect(router).toBe(anotherRouter);
    });

    it("должен регистрировать маршруты через метод use и находить их через getRoute", () => {
        router.use("/test", TestPage);

        const route = router.getRoute("/test");
        expect(route).toBeDefined();
        expect(route?.match("/test")).toBe(true);
    });

    it("должен рендерить компонент нужной страницы при вызове go()", () => {
        router
            .use("/", TestPage, () => ({ text: "Главная" }))
            .use("/second", SecondPage);

        router.start();
        expect(document.querySelector("#test-page")?.textContent).toBe("Главная");

        router.go("/second");
        expect(window.location.pathname).toBe("/second");
        expect(document.querySelector("#second-page")?.textContent).toBe("Second");
        expect(document.querySelector("#test-page")).toBeNull();
    });

    it("должен перенаправлять на страницу /404 для несуществующего маршрута", () => {
        router
            .use("/", TestPage)
            .use("/404", NotFoundPage);

        router.start();
        router.go("/unknown-route");

        expect(document.querySelector("#not-found-page")?.textContent).toBe("404");
    });

    it("должен вызывать window.history.back() и forward()", () => {
        const backSpy = vi.spyOn(window.history, "back");
        const forwardSpy = vi.spyOn(window.history, "forward");

        router.back();
        router.forward();

        expect(backSpy).toHaveBeenCalledTimes(1);
        expect(forwardSpy).toHaveBeenCalledTimes(1);
    });

    it("должен выполнять редирект, если срабатывает route guard", () => {
        router
            .use("/login", TestPage, () => ({ text: "Вход" }))
            .use("/messenger", SecondPage)
            .setGuard((pathname) => (pathname === "/messenger" ? "/login" : null));

        router.start();
        router.go("/messenger");

        expect(window.location.pathname).toBe("/login");
        expect(document.querySelector("#test-page")?.textContent).toBe("Вход");
    });
});
