import EventBus from "../core/EventBus";

export enum WSTransportEvents {
    Connected = "connected",
    Error = "error",
    Message = "message",
    Close = "close",
}

export default class WSTransport extends EventBus {
    private socket: WebSocket | null = null;
    private pingInterval: ReturnType<typeof setInterval> | null = null;
    private readonly pingIntervalTime = 30000;
    private url: string;

    constructor(url: string) {
        super();
        this.url = url;
    }

    public send(data: string | number | object): void {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
            throw new Error("WebSocket connection is not open");
        }
        this.socket.send(JSON.stringify(data));
    }

    public connect(): Promise<void> {
        if (this.socket) {
            this.close();
        }

        this.socket = new WebSocket(this.url);
        this.subscribe(this.socket);
        this.setupPing();

        return new Promise((resolve, reject) => {
            this.on(WSTransportEvents.Error, (err) => reject(err));
            this.on(WSTransportEvents.Connected, () => resolve());
        });
    }

    public close(): void {
        if (this.pingInterval) {
            clearInterval(this.pingInterval);
            this.pingInterval = null;
        }
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }

    private setupPing(): void {
        this.pingInterval = setInterval(() => {
            if (this.socket && this.socket.readyState === WebSocket.OPEN) {
                this.send({ type: "ping" });
            }
        }, this.pingIntervalTime);

        this.on(WSTransportEvents.Close, () => {
            if (this.pingInterval) {
                clearInterval(this.pingInterval);
                this.pingInterval = null;
            }
        });
    }

    private subscribe(socket: WebSocket): void {
        socket.addEventListener("open", () => {
            this.emit(WSTransportEvents.Connected);
        });

        socket.addEventListener("close", () => {
            this.emit(WSTransportEvents.Close);
        });

        socket.addEventListener("error", (event) => {
            this.emit(WSTransportEvents.Error, event);
        });

        socket.addEventListener("message", (message) => {
            try {
                const data = JSON.parse(message.data as string);
                if (data && (data.type === "pong" || data.type === "user connected")) {
                    return;
                }
                this.emit(WSTransportEvents.Message, data);
            } catch (error) {
                this.emit(WSTransportEvents.Error, error);
            }
        });
    }
}
