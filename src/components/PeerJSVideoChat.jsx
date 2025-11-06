import React, { useState, useEffect, useRef } from "react";
import { Video, Phone, PhoneOff } from "lucide-react";

export default function PeerJSVideoChat() {
  const [peerId, setPeerId] = useState("");
  const [friendId, setFriendId] = useState("");
  const [isCallActive, setIsCallActive] = useState(false);
  const [callStatus, setCallStatus] = useState("idle");

  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const callRef = useRef(null);
  const myVideoRef = useRef(null);
  const partnerVideoRef = useRef(null);

  useEffect(() => {
    const loadPeerJS = () => {
      return new Promise((resolve, reject) => {
        if (typeof window.Peer !== "undefined") {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load PeerJS"));
        document.head.appendChild(script);
      });
    };

    const initializePeer = async () => {
      try {
        await loadPeerJS();
      } catch (error) {
        console.error("Error loading PeerJS:", error);
        return;
      }

      const peer = new window.Peer();
      peerRef.current = peer;

      peer.on("open", (id) => setPeerId(id));

      peer.on("call", (incomingCall) => {
        setCallStatus("connected");
        incomingCall.answer(localStreamRef.current);

        incomingCall.on("stream", (friendStream) => {
          if (partnerVideoRef.current) {
            partnerVideoRef.current.srcObject = friendStream;
            setIsCallActive(true);
          }
        });

        incomingCall.on("close", () => {
          if (partnerVideoRef.current) partnerVideoRef.current.srcObject = null;
          setIsCallActive(false);
          setCallStatus("idle");
        });

        callRef.current = incomingCall;
      });

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        localStreamRef.current = stream;
        if (myVideoRef.current) myVideoRef.current.srcObject = stream;
      } catch (error) {
        console.error("Error accessing media devices:", error);
      }
    };

    initializePeer();

    return () => {
      if (localStreamRef.current)
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      if (peerRef.current) peerRef.current.destroy();
    };
  }, []);

  const startCall = () => {
    if (!friendId.trim()) {
      alert("Please enter a peer ID to call");
      return;
    }

    setCallStatus("calling");
    const call = peerRef.current.call(friendId, localStreamRef.current);
    callRef.current = call;

    call.on("stream", (friendStream) => {
      if (partnerVideoRef.current) {
        partnerVideoRef.current.srcObject = friendStream;
        setIsCallActive(true);
        setCallStatus("connected");
      }
    });

    call.on("close", () => {
      if (partnerVideoRef.current) partnerVideoRef.current.srcObject = null;
      setIsCallActive(false);
      setCallStatus("idle");
    });
  };

  const endCall = () => {
    if (callRef.current) {
      callRef.current.close();
      setIsCallActive(false);
      setCallStatus("idle");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-3 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-gradient-to-b from-gray-900 to-black rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 md:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-white bg-opacity-20 p-3 rounded-xl backdrop-blur-sm">
                <Video className="w-6 h-6 md:w-7 md:h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl md:text-3xl font-bold text-white">
                  Video Call
                </h1>
                <p className="text-purple-100 text-xs md:text-sm">
                  Connect with anyone, anywhere
                </p>
              </div>
            </div>
            {callStatus === "connected" && (
              <div className="flex items-center gap-2 bg-green-500 bg-opacity-20 px-3 py-2 rounded-full backdrop-blur-sm self-start sm:self-auto">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-green-100 text-sm font-medium">
                  Connected
                </span>
              </div>
            )}
          </div>

          <div className="p-4 md:p-8 space-y-5">
            {/* Peer ID Display */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-4 md:p-6 shadow-xl">
              <p className="text-xs md:text-sm text-purple-100 mb-2 font-medium uppercase tracking-wide">
                Your Peer ID
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <p className="text-lg md:text-2xl font-mono font-bold text-white break-all flex-1">
                  {peerId || "Connecting..."}
                </p>
                {peerId && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(peerId);
                      alert("Peer ID copied to clipboard!");
                    }}
                    className="w-full sm:w-auto px-4 py-2 bg-white text-indigo-600 rounded-xl text-sm font-semibold hover:bg-purple-50 transition-all shadow-lg hover:shadow-xl"
                  >
                    📋 Copy ID
                  </button>
                )}
              </div>
            </div>

            {/* Call Controls */}
            <div className="bg-gray-800 bg-opacity-50 backdrop-blur-sm rounded-2xl p-4 md:p-6 space-y-4">
              <input
                type="text"
                value={friendId}
                onChange={(e) => setFriendId(e.target.value)}
                placeholder="Enter friend's Peer ID to call"
                className="w-full px-4 py-3 md:py-4 bg-gray-900 border-2 border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all text-sm md:text-lg font-mono"
              />
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={startCall}
                  disabled={!peerId || isCallActive || callStatus === "calling"}
                  className="flex-1 px-5 py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-xl font-bold text-base md:text-lg flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl disabled:cursor-not-allowed"
                >
                  <Phone className="w-5 h-5 md:w-6 md:h-6" />
                  {callStatus === "calling" ? "Calling..." : "Start Call"}
                </button>
                <button
                  onClick={endCall}
                  disabled={!isCallActive && callStatus === "idle"}
                  className="flex-1 px-5 py-3 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-xl font-bold text-base md:text-lg flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl disabled:cursor-not-allowed"
                >
                  <PhoneOff className="w-5 h-5 md:w-6 md:h-6" />
                  End Call
                </button>
              </div>
            </div>

            {/* Video Section */}
            <div className="relative bg-black rounded-2xl overflow-hidden shadow-2xl aspect-video">
              <video
                ref={partnerVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Call overlays */}
              {callStatus === "calling" && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-900 to-indigo-900">
                  <div className="text-center">
                    <div className="w-16 h-16 md:w-20 md:h-20 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4 md:mb-6"></div>
                    <p className="text-white text-lg md:text-2xl font-semibold mb-2">
                      Calling...
                    </p>
                    <p className="text-purple-300 text-sm md:text-base">
                      Waiting for response
                    </p>
                  </div>
                </div>
              )}

              {!isCallActive && callStatus === "idle" && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800">
                  <div className="text-center px-3">
                    <Video className="w-12 h-12 md:w-20 md:h-20 text-gray-600 mx-auto mb-4 md:mb-6" />
                    <p className="text-gray-300 text-lg md:text-2xl font-semibold mb-2">
                      No active call
                    </p>
                    <p className="text-gray-500 text-sm md:text-base">
                      Enter a Peer ID and start calling
                    </p>
                  </div>
                </div>
              )}

              {/* My Video */}
              <div className="absolute top-3 right-3 w-24 h-24 md:w-44 md:h-44 bg-gray-900 rounded-2xl overflow-hidden shadow-2xl border-2 md:border-4 border-white border-opacity-20">
                <video
                  ref={myVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-1 left-1 bg-black bg-opacity-70 px-2 py-1 rounded-md">
                  <span className="text-white text-xs font-semibold">You</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
