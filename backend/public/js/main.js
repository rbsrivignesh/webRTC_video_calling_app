

const createUserBtn = document.getElementById("create-user");
const username = document.getElementById("username");
const socket = io();
const localVideo = document.getElementById("localVideo")
const remoteVideo = document.getElementById("remoteVideo");
const endCallBtn = document.getElementById("end-call-btn");
let caller = [];
let localStream;

//singleTom method for peer connection
const PeerConnections = (function () {
    console.log("is this working");
    let peerConnection;
    const createPeerConnection = () => {
        const config = {
            iceServers: [
                { urls: "stun:stun.l.google.com:19302" }
            ]
        };
 
        peerConnection = new RTCPeerConnection(config);
        // add local stream to peer connnection 
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });
        // listen to remote stream and add to peer connection 
        peerConnection.ontrack = function (event) {
            remoteVideo.srcObject = event.streams[0];
        }
        // listen to ice candidate
        peerConnection.onicecandidate = function (event) {
            if (event.candidate) {
                console.log(caller)
                if (username.value === caller[0]) {

                    socket.emit("icecandidate", { candidate: event.candidate, user: caller[1] });
                }
                else { socket.emit("icecandidate", { candidate: event.candidate, user: caller[0] }); }
            }
        }

        return peerConnection;

    }
    return {
        getInstance: () => {
            if (!peerConnection) {
                console.log("no peer connection")
                peerConnection = createPeerConnection();
                console.log(peerConnection);
            }

            return peerConnection;
        }
    }
})();

//handle Browser Events 

createUserBtn.addEventListener('click', (e) => {
    if (username.value !== "") {
        socket.emit("join-user", username.value);
        const usernameContainer = document.querySelector(".username-input");
        usernameContainer.style.display = "none";

    }
})


endCallBtn.addEventListener("click", (e) => {
    socket.emit("call-ended", caller)
})
//socket events 

socket.on("joined", allUsers => {
    console.log(allUsers);

    const createUserHtml = () => {
        const ul = document.getElementById("allusers");
        ul.innerHTML = "";
        for (const user in allUsers) {
            const li = document.createElement("li");
            li.textContent = `${user} ${user === username.value ? "(You)" : ""} `;
            if (user !== username.value) {
                const button = document.createElement("button");
                button.classList.add('call-btn');
                button.addEventListener("click", (e) => {
                    startCall(user);
                })
                const img = document.createElement("img");
                img.setAttribute("src", "/images/phone.png");
                img.setAttribute("width", 20);
                button.appendChild(img);
                li.appendChild(button);
            }
            ul.appendChild(li);
        }
    }
    createUserHtml();
})

socket.on("offer", async ({ from, to, offer }) => {
    const pc = PeerConnections.getInstance();

    //set remote description
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit("answer", { from, to, answer: pc.localDescription });
    caller = [from, to];
    console.log(caller)
})
socket.on("answer", async ({ from, to, answer }) => {
    const pc = PeerConnections.getInstance();

    //set remote description
    await pc.setRemoteDescription(answer);

    endCallBtn.style.display = 'block';
    socket.emit("end-call", { from, to });
    caller = [from, to];
    console.log(caller);

})

socket.on("icecandidate", async (candidate) => {
    console.log({ candidate });
    const pc = PeerConnections.getInstance();
    await pc.addIceCandidate(new RTCIceCandidate(candidate));
})

socket.on("end-call", ({ from, to }) => {
    endCallBtn.style.display = 'block';
})

socket.on("call-ended", (caller) => {
    endCall();
    endCallBtn.style.display = 'none';
})

const startCall = async (user) => {
    console.log(user);

    const pc = PeerConnections.getInstance();
    console.log(pc);
    const offer = await pc.createOffer();
    console.log(offer);
    await pc.setLocalDescription(offer);

    console.log({ from: username.value, to: user });
    caller = [username.value, user];
    socket.emit("offer", { from: username.value, to: user, offer: pc.localDescription });
}

//initialize app

const endCall = async () => {
    const pc = PeerConnections.getInstance();
    if (pc) {
        pc.close();
    }
}

const startMyVideo = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        console.log({ stream });
        localStream = stream;
        localVideo.srcObject = stream;
    } catch (error) {

    }
}

startMyVideo();