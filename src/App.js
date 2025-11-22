import React, { useState, useEffect } from 'react';
import FirebaseVideoRoom from './components/FirebaseVideoRoom/FirebaseVideoRoom';
import firebaseService from './services/firebaseService';
import { firebaseConfig } from './firebase-config';
import './App.css';

function App() {
  const [roomId, setRoomId] = useState('');
  const [userName, setUserName] = useState('');
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [isJoining, setIsJoining] = useState(false);
  const [useFirebase, setUseFirebase] = useState(true); // Set to true to use Firebase, false to use socket.io

  // Initialize Firebase
  useEffect(() => {
    try {
      firebaseService.initialize(firebaseConfig);
    } catch (error) {
      console.error('Error initializing Firebase:', error);
    }
  }, []);

  // Handle room creation
  const handleCreateRoom = () => {
    if (!userName.trim()) {
      alert('Please enter your name');
      return;
    }

    // When creating a room, we'll pass null as the roomId
    // and let the FirebaseVideoRoom component create the room
    setActiveRoomId(null);
    setIsJoining(true);
  };

  // Handle room joining
  const handleJoinRoom = () => {
    if (!userName.trim()) {
      alert('Please enter your name');
      return;
    }

    if (!roomId.trim()) {
      alert('Please enter a room ID');
      return;
    }

    setActiveRoomId(roomId);
    setIsJoining(true);
  };

  // Handle leaving room
  const handleLeaveRoom = () => {
    setActiveRoomId(null);
    setIsJoining(false);
  };

  // Render join form if not in a room
  if (!isJoining) {
    return (
      <div className="app">
        <div className="join-container">
          <h1>WebRTC Video Chat with Firebase</h1>
          <div className="form-group">
            <label htmlFor="userName">Your Name</label>
            <input
              type="text"
              id="userName"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
            />
          </div>
          <div className="form-group">
            <label htmlFor="roomId">Room ID</label>
            <input
              type="text"
              id="roomId"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="Enter room ID to join"
            />
          </div>
          <div className="button-group">
            <button className="create-button" onClick={handleCreateRoom}>
              Create New Room
            </button>
            <button className="join-button" onClick={handleJoinRoom}>
              Join Room
            </button>
          </div>
          <div className="info-text">
            <p>
              Create a new room or join an existing one by entering a Room ID.
              <br />
              Share the Room ID with others to invite them to your call.
            </p>
            <div className="toggle-container">
              <label>
                <input
                  type="checkbox"
                  checked={useFirebase}
                  onChange={() => setUseFirebase(!useFirebase)}
                />
                Use Firebase for signaling (instead of Socket.io)
              </label>
            </div>
          </div>
        </div>
        <footer className="app-footer">
          <p>WebRTC Video Chat Application</p>
        </footer>
      </div>
    );
  }

  // Render video room if in a room
  return (
    <div className="app">
        <FirebaseVideoRoom
          roomId={activeRoomId}
          userName={userName}
          onLeaveRoom={handleLeaveRoom}
        />
    </div>
  );
}

export default App;
