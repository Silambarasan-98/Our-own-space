import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export default function Home() {
  const videoRef = useRef(null);
  const socketRef = useRef(null);

  const [roomId, setRoomId] = useState("");
  const [joined, setJoined] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  // INIT SOCKET
  useEffect(() => {
    socketRef.current = io();

    socketRef.current.on("sync-event", ({ action, time, url }) => {
      const video = videoRef.current;

      if (action === "load") {
        setVideoUrl(url);
      }

      if (!video) return;

      if (action === "play") {
        video.currentTime = time;
        video.play();
      }

      if (action === "pause") {
        video.pause();
        video.currentTime = time;
      }

      if (action === "seek") {
        video.currentTime = time;
      }
    });
  }, []);

  const joinRoom = () => {
    if (!roomId) return;
    socketRef.current.emit("join-room", roomId);
    setJoined(true);
  };

  const formatLink = (url) => {
    const match = url.match(/\/d\/(.*)\//);
    if (match) {
      return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    }
    return url;
  };

  const loadVideo = () => {
    const formatted = formatLink(urlInput);
    setVideoUrl(formatted);

    socketRef.current.emit("sync-event", {
      roomId,
      action: "load",
      url: formatted,
      time: 0
    });
  };

  const send = (action) => {
    const video = videoRef.current;

    socketRef.current.emit("sync-event", {
      roomId,
      action,
      time: video.currentTime,
      url: videoUrl
    });
  };

  // drift correction
  useEffect(() => {
    const interval = setInterval(() => {
      if (!joined) return;
      socketRef.current.emit("request-sync", roomId);
    }, 5000);

    return () => clearInterval(interval);
  }, [joined, roomId]);

  if (!joined) {
    return (
      <div style={styles.center}>
        <h1 style={styles.title}>Watch Together</h1>

        <input
          style={styles.input}
          placeholder="Enter Room ID"
          onChange={(e) => setRoomId(e.target.value)}
        />

        <button style={styles.button} onClick={joinRoom}>
          Join Room
        </button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.header}>Room: {roomId}</h2>

      <div style={styles.controls}>
        <input
          style={styles.input}
          placeholder="Paste video or Google Drive link"
          onChange={(e) => setUrlInput(e.target.value)}
        />
        <button style={styles.button} onClick={loadVideo}>
          Load Video
        </button>
      </div>

      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          controls
          style={styles.video}
          onPlay={() => send("play")}
          onPause={() => send("pause")}
          onSeeked={() => send("seek")}
        />
      )}
    </div>
  );
}

const styles = {
  center: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    background: "#eef2ff"
  },
  container: {
    minHeight: "100vh",
    padding: "20px",
    background: "#f5f7ff"
  },
  title: {
    fontSize: "32px",
    color: "#4a4aff",
    marginBottom: "20px"
  },
  header: {
    color: "#4a4aff"
  },
  controls: {
    display: "flex",
    gap: "10px",
    margin: "20px 0"
  },
  input: {
    flex: 1,
    padding: "10px",
    borderRadius: "8px",
    border: "1px solid #ccc"
  },
  button: {
    padding: "10px 20px",
    background: "#4a4aff",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },
  video: {
    width: "80%",
    borderRadius: "10px",
    display: "block",
    margin: "0 auto",
    boxShadow: "0 10px 25px rgba(0,0,0,0.15)"
  }
};