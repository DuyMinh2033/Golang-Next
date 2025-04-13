/* eslint-disable @typescript-eslint/no-explicit-any */
let socket: WebSocket | null = null;

export const initSocket = (userId: string, onMessage: (msg: any) => void) => {
  socket = new WebSocket(`ws://localhost:9000/ws?userId=${userId}`);

  socket.onopen = () => {
    console.log("[WebSocket] Connected");
  };

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    console.log("[WebSocket] Received:", data);
    onMessage(data);
  };

  //   socket.onerror = (err) => {
  //     console.error("[WebSocket] Error:", err);
  //   };

  socket.onclose = () => {
    console.log("[WebSocket] Disconnected");
  };
};

export const closeSocket = () => {
  socket?.close();
};
