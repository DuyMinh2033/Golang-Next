import { useEffect, useRef } from "react";
import Button from "../Button";

type VideoCallProps = {
  stream: MediaStream;
  popup: Window;
  stopStream: () => void;
};

export const VideoCall: React.FC<VideoCallProps> = ({
  stream,
  popup,
  stopStream,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex items-center justify-center flex-col gap-10">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-[500px]"
      />
      <div className="btn-container">
        <Button
          type="button"
          onClick={() => {
            stopStream();
            popup.close();
          }}
          label="Cancel"
        />
      </div>
    </div>
  );
};
