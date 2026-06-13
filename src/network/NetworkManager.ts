import type { C2S, S2C } from '../../shared/types';

type Handler<T extends S2C> = (msg: T) => void;

export class NetworkManager {
  private ws!: WebSocket;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private handlers: Map<string, Handler<any>> = new Map();

  /** Connect and resolve when the socket is open. */
  connect(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(url);
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', () => reject(new Error(`WebSocket error: ${url}`)));
      this.ws.addEventListener('message', (e) => {
        try {
          const msg = JSON.parse(e.data as string) as S2C;
          this.handlers.get(msg.t)?.(msg);
        } catch { /* ignore malformed messages */ }
      });
    });
  }

  on<T extends S2C['t']>(type: T, handler: Handler<Extract<S2C, { t: T }>>): void {
    this.handlers.set(type, handler as Handler<S2C>);
  }

  send(msg: C2S): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  get readyState(): number {
    return this.ws?.readyState ?? WebSocket.CLOSED;
  }
}
