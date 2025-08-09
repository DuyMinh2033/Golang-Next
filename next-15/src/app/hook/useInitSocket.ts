/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useChat } from "../store/useChat";

let socket: WebSocket | null = null;
let peerConnection: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;
let remoteStream: MediaStream | null = null;

const rtcConfig = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

const initSocket = (userId: string, onMessage?: (msg: any) => void) => {
  socket = new WebSocket(`ws://localhost:9000/api/ws/?userId=${userId}`);
  socket.onopen = () => {
    console.log("[WebSocket] Connected");
  };
  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage?.(data);
  };
  console.log("[WebSocket] Listening for messages", socket);
};

export const closeSocket = () => {
  if (socket) {
    socket.close();
    socket = null;
  }
};

export function useInitSocket(userId?: string, dataUpdatedAt?: number) {
  const queryClient = useQueryClient();
  const { setMessages } = useChat();

  useEffect(() => {
    if (!userId) return;
    initSocket(userId, (msg) => {
      const type = msg?.type;

      if (["USER_ONLINE", "USER_OFFLINE"].includes(type)) {
        queryClient.invalidateQueries({ queryKey: ["get-user-online"] });
      } else if (type === "NEW_MESSAGE") {
        if (msg?.message?.data) {
          setMessages((prev) => [...prev, msg.message.data]);
        }
      } else if (type === "VIDEO_CALL_REQUEST") {
        console.log("Incoming video call request from:", msg.from);
        answerCall(msg.from);
      } else if (type === "OFFER") {
        handleOffer(msg.from, msg.offer);
      } else if (type === "ANSWER") {
        handleAnswer(msg.answer);
      } else if (type === "ICE_CANDIDATE") {
        if (msg.candidate) {
          peerConnection?.addIceCandidate(new RTCIceCandidate(msg.candidate));
        }
      }
    });
    return () => closeSocket();
  }, [dataUpdatedAt]);
}

export const sendSocketMessage = (data: any) => {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  } else {
    console.warn("[WebSocket] Not connected");
  }
};

const createPeerConnection = (receiverId: string) => {
  peerConnection = new RTCPeerConnection(rtcConfig);

  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      sendSocketMessage({
        type: "ICE_CANDIDATE",
        to: receiverId,
        candidate: event.candidate,
      });
    }
  };

  peerConnection.ontrack = (event) => {
    if (!remoteStream) {
      remoteStream = new MediaStream();
    }
    event.streams[0].getTracks().forEach((track) => {
      remoteStream?.addTrack(track);
    });
    const videoEl = document.getElementById("remoteVideo") as HTMLVideoElement;
    if (videoEl) {
      videoEl.srcObject = remoteStream;
    }
  };

  if (localStream) {
    localStream.getTracks().forEach((track) => {
      peerConnection?.addTrack(track, localStream!);
    });
  }
};
export const viewVideoCall = async (receiverId: string) => {
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    createPeerConnection(receiverId);

    const offer = await peerConnection!.createOffer();
    await peerConnection!.setLocalDescription(offer);

    sendSocketMessage({
      type: "OFFER",
      to: receiverId,
      offer,
    });
  } catch (err) {
    console.error("Error starting video call:", err);
  }
};

const handleOffer = async (from: string, offer: RTCSessionDescriptionInit) => {
  localStream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true,
  });
  createPeerConnection(from);

  await peerConnection!.setRemoteDescription(new RTCSessionDescription(offer));
  const answer = await peerConnection!.createAnswer();
  await peerConnection!.setLocalDescription(answer);

  sendSocketMessage({
    type: "ANSWER",
    to: from,
    answer,
  });
};

const handleAnswer = async (answer: RTCSessionDescriptionInit) => {
  await peerConnection!.setRemoteDescription(new RTCSessionDescription(answer));
};

const answerCall = async (callerId: string) => {
  console.log("Auto-answering call from:", callerId);
  await handleOffer(callerId, {
    type: "answer",
  });
};
