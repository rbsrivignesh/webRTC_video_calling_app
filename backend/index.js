import express from 'express'
import "dotenv/config";
import http from 'http';
import cors from 'cors'
import { Server } from 'socket.io';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import path from 'path'


const app = express();

app.use(cors({
    origin: '*',
    credentials: true
}))
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",

    }
})

const allUsers = {};

io.on("connection", (socket) => {
    console.log(`Client connected to socket server : ${socket.id}`);
    let currentUser;
    let connectedUser;
    socket.on("join-user", (username) => {
        currentUser = username;
        console.log("joined user name is ", username);
        allUsers[username] = { username, id: socket.id }
        //inform everyone that someone joined 

        io.emit("joined", allUsers);
    });
    socket.on("offer", ({ from, to, offer }) => {
        // console.log({from,to,offer});
        // console.log({ from, to });
        io.to(allUsers[to].id).emit("offer", { from, to, offer });
        if(currentUser === from){
            connectedUser = to;
        }
        else{
            connectedUser = from;
        }
    })
    socket.on("answer", ({ from, to, answer }) => {
        // console.log({from,to,offer});
        io.to(allUsers[from]?.id).emit("answer", { from, to, answer });
    })
    socket.on("icecandidate", ({ candidate, user }) => {
        // console.log({ candidate });
        //broadcast to other peers 

        // console.log(allUsers[caller[1]]);
        // console.log(user);
        socket.broadcast.to(allUsers[user].id).emit("icecandidate", candidate)
        // io.to(allUsers[caller[1]].id).emit("icecandidate", candidate);
    });

    socket.on("end-call", ({ from, to }) => {
        io.to(allUsers[to]?.id).emit("end-call", { from, to });
    })

    socket.on("call-ended", (caller) => {
        io.to(allUsers[caller[0]]?.id).emit("call-ended", caller);
        io.to(allUsers[caller[1]]?.id).emit("call-ended", caller);
    })
    socket.on("disconnect", () => {
        delete allUsers[currentUser];
        currentUser = "";
        
        io.emit("joined", allUsers);
    })



})
const port = process.env.PORT || 5001;

// const __dirname = dirname(fileURLToPath(import.meta.url));
const __dirname = path.resolve();

app.use(express.static("public"));


// console.log(__dirname);
app.get("/", (req, res) => {
    res.sendFile(join(__dirname + "/app/index.html"))
})
server.listen(port, () => { console.log("Server running on port : ", port) })