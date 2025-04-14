/* eslint-disable @typescript-eslint/no-explicit-any */
let socket: WebSocket | null = null;

export const initSocket = (userId: string, onMessage?: (msg: any) => void) => {
  socket = new WebSocket(`ws://localhost:9000/ws?userId=${userId}`);
  socket.onopen = () => {
    console.log("[WebSocket] Connected");
  };
  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage?.(data);
  };
};

export const closeSocket = () => {
  console.log(socket);
  if (socket) {
    socket.close();
  }
};
