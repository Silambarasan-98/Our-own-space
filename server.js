const next = require("next");
const http = require("http");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

let roomState = {};

app.prepare().then(() => {
  const server = http.createServer((req, res) => {
    handle(req, res);
  });

  const io = new Server(server, {
    cors: { origin: "*" }
  });

  io.on("connection", (socket) => {

    socket.on("join-room", (roomId) => {
      socket.join(roomId);

      if (roomState[roomId]) {
        socket.emit("sync-event", roomState[roomId]);
      }
    });

    socket.on("sync-event", (data) => {
      const { roomId } = data;
      roomState[roomId] = data;
      socket.to(roomId).emit("sync-event", data);
    });

    socket.on("request-sync", (roomId) => {
      if (roomState[roomId]) {
        socket.emit("sync-event", roomState[roomId]);
      }
    });

  });

  const PORT = process.env.PORT || 3000;

  server.listen(PORT, () => {
    console.log(`Running on http://localhost:${PORT}`);
  });
});