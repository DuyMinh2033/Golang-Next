import ReactDOM from "react-dom/client";
import { VideoCall } from "./videoCall";
import { sendSocketMessage } from "@/app/hook/useInitSocket";

let streamRef: MediaStream | null = null;

const createCenteredPopup = (
  title: string,
  width: number,
  height: number
): Window | null => {
  const left = window.screenX + (window.outerWidth - width) / 2;
  const top = window.screenY + (window.outerHeight - height) / 2;
  return window.open(
    "",
    title,
    `width=${width},height=${height},left=${left},top=${top}`
  );
};

const cloneStylesToPopup = (popup: Window): void => {
  document.querySelectorAll("link[rel=stylesheet], style").forEach((node) => {
    popup.document.head.appendChild(node.cloneNode(true));
  });
};

const stopStream = (): void => {
  if (streamRef) {
    streamRef.getTracks().forEach((track) => track.stop());
    streamRef = null;
  }
};

export const viewVideoCall = async (receiverId: string): Promise<void> => {
  debugger;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    streamRef = stream;

    const popup = createCenteredPopup("Video Call", 1200, 700);
    if (!popup) return;

    if (receiverId) {
      sendSocketMessage({
        type: "VIDEO_CALL_REQUEST",
        to: receiverId,
      });
    }

    cloneStylesToPopup(popup);

    const container = popup.document.createElement("div");
    popup.document.body.appendChild(container);

    const root = ReactDOM.createRoot(container);

    root.render(
      <VideoCall stream={stream} popup={popup} stopStream={stopStream} />
    );

    popup.addEventListener("beforeunload", stopStream);

    const checkClosed = setInterval(() => {
      if (popup.closed) {
        stopStream();
        clearInterval(checkClosed);
      }
    }, 500);
  } catch (err) {
    console.error("Error starting video call:", err);
  }
};
