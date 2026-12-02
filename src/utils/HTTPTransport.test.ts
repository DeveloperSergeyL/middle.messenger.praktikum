import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import HTTPTransport, { BASE_URL, HTTPError, Methods } from "./HTTPTransport";

describe("HTTPTransport", () => {
    let xhrMock: {
        open: ReturnType<typeof vi.fn>;
        send: ReturnType<typeof vi.fn>;
        setRequestHeader: ReturnType<typeof vi.fn>;
        getResponseHeader: ReturnType<typeof vi.fn>;
        status: number;
        statusText: string;
        responseText: string;
        response: unknown;
        responseType: XMLHttpRequestResponseType;
        withCredentials: boolean;
        timeout: number;
        onload: (() => void) | null;
        onerror: (() => void) | null;
        onabort: (() => void) | null;
        ontimeout: (() => void) | null;
    };

    beforeEach(() => {
        xhrMock = {
            open: vi.fn(),
            send: vi.fn(),
            setRequestHeader: vi.fn(),
            getResponseHeader: vi.fn().mockReturnValue("application/json"),
            status: 200,
            statusText: "OK",
            responseText: '{"ok":true}',
            response: null,
            responseType: "",
            withCredentials: false,
            timeout: 0,
            onload: null,
            onerror: null,
            onabort: null,
            ontimeout: null,
        };

        vi.stubGlobal(
            "XMLHttpRequest",
            vi.fn(function () {
                return xhrMock;
            })
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("должен формировать GET-запрос с query-параметрами", async () => {
        const http = new HTTPTransport("/chats");
        const promise = http.get("", { data: { offset: 0, limit: 10, title: "test chat" } });

        expect(xhrMock.open).toHaveBeenCalledWith(
            Methods.GET,
            `${BASE_URL}/chats?offset=0&limit=10&title=test%20chat`
        );
        expect(xhrMock.send).toHaveBeenCalledWith();

        xhrMock.onload?.();
        const res = await promise;
        expect(res).toEqual({ ok: true });
    });

    it("должен отправлять POST-запрос с JSON-телом и заголовком Content-Type", async () => {
        const http = new HTTPTransport("/auth");
        const payload = { login: "user", password: "123" };
        const promise = http.post("/signin", { data: payload });

        expect(xhrMock.open).toHaveBeenCalledWith(Methods.POST, `${BASE_URL}/auth/signin`);
        expect(xhrMock.setRequestHeader).toHaveBeenCalledWith("Content-Type", "application/json");
        expect(xhrMock.send).toHaveBeenCalledWith(JSON.stringify(payload));

        xhrMock.onload?.();
        await expect(promise).resolves.toEqual({ ok: true });
    });

    it("должен корректно отправлять PUT и DELETE запросы", async () => {
        const http = new HTTPTransport("/user");

        const putPromise = http.put("/profile", { data: { first_name: "Ivan" } });
        expect(xhrMock.open).toHaveBeenCalledWith(Methods.PUT, `${BASE_URL}/user/profile`);
        xhrMock.onload?.();
        await putPromise;

        const deletePromise = http.delete("/avatar");
        expect(xhrMock.open).toHaveBeenCalledWith(Methods.DELETE, `${BASE_URL}/user/avatar`);
        xhrMock.onload?.();
        await deletePromise;
    });

    it("должен отклонять промис с HTTPError при статусе ответа >= 400", async () => {
        const http = new HTTPTransport("/auth");
        const promise = http.get("/user");

        xhrMock.status = 401;
        xhrMock.statusText = "Unauthorized";
        xhrMock.responseText = '{"reason":"Cookie is not valid"}';
        xhrMock.onload?.();

        await expect(promise).rejects.toBeInstanceOf(HTTPError);
    });

    it("должен отклонять промис при сетевой ошибке", async () => {
        const http = new HTTPTransport("/auth");
        const promise = http.get("/user");

        xhrMock.onerror?.();

        await expect(promise).rejects.toThrow("Network error");
    });
});
