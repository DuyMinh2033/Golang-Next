// wsClient.ts
type MessageHandler = (data: string) => void;

const wsClient = (() => {
  let ws: WebSocket | null = null;

  const connect = (userId: string, onMessage?: MessageHandler) => {
    if (ws) {
      console.warn("WebSocket already connected.");
      return;
    }

    ws = new WebSocket(`ws://localhost:9000/ws?id=${userId}`);

    ws.onopen = () => {
      console.log("✅ WebSocket connected");
    };

    ws.onmessage = (event) => {
      console.log("📨 Message from server:", event.data);
      onMessage?.(event.data);
    };

    ws.onerror = (err) => {
      console.error("❌ WebSocket error:", err);
    };

    ws.onclose = () => {
      console.log("🔌 WebSocket disconnected");
      ws = null;
    };
  };

  const disconnect = () => {
    if (
      ws &&
      (ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING)
    ) {
      ws.close();
    } else {
      console.warn("WebSocket is not connected.");
    }
  };

  return {
    connect,
    disconnect,
  };
})();

export default wsClient;