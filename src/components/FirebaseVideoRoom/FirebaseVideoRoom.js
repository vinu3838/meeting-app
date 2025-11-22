import React, { useState, useEffect } from 'react';
import VideoPlayer from '../VideoPlayer/VideoPlayer';
import Controls from '../Controls/Controls';
import firebaseService from '../../services/firebaseService';
import './FirebaseVideoRoom.css';

/**
 * FirebaseVideoRoom component for managing video calls using Firebase and WebRTC
 * @param {Object} props - Component props
 * @param {string} props.roomId - The ID of the room (optional, if not provided a new room will be created)
 * @param {string} props.userName - The name of the user
 * @param {Function} props.onLeaveRoom - Function to call when leaving the room
 */
const FirebaseVideoRoom = ({ roomId, userName, onLeaveRoom }) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [currentRoomId, setCurrentRoomId] = useState(roomId || null);
  const [isCreator, setIsCreator] = useState(!roomId);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [screenSharingEnabled, setScreenSharingEnabled] = useState(false);
  const [screenStream, setScreenStream] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);

  // Initialize WebRTC and Firebase
  useEffect(() => {
    const initCall = async () => {
      try {
        console.log('Initializing call...');
        
        // Set up event handlers first
        console.log('Setting up event handlers...');
        
        // Set up remote stream handler
        firebaseService.onRemoteStream((stream) => {
          console.log('Remote stream received in component:', stream);
          setRemoteStream(stream);
          setIsConnected(firebaseService.isConnected());
        });
        
        // Set up room joined handler
        firebaseService.onRoomJoined((roomId) => {
          console.log('Room joined event received:', roomId);
          setCurrentRoomId(roomId);
          setIsConnected(true);
        });
        
        // Set up room closed handler
        firebaseService.onRoomClosed(() => {
          console.log('Room closed event received');
          if (onLeaveRoom) {
            onLeaveRoom();
          }
        });
        
        // Initialize local stream
        console.log('Initializing local stream...');
        const stream = await firebaseService.initLocalStream();
        console.log('Local stream initialized:', stream);
        setLocalStream(stream);
        
        // Create or join room after stream is initialized
        console.log('Creating or joining room...');
        if (isCreator) {
          console.log('Creating new room...');
          // When creating a room, we don't need to pass the roomId
          // The firebaseService will generate a new room ID
          const createdRoomId = await firebaseService.createRoom();
          console.log('Room created with ID:', createdRoomId);
        } else if (roomId) {
          console.log('Joining existing room:', roomId);
          try {
            await firebaseService.joinRoom(roomId);
            console.log('Joined room successfully');
          } catch (error) {
            console.error('Error joining room:', error);
            // If the room doesn't exist and we're supposed to be creating it,
            // switch to creator mode and create the room
            if (error.message && error.message.includes('does not exist')) {
              console.log('Room does not exist, creating it instead');
              setIsCreator(true);
              const createdRoomId = await firebaseService.createRoom();
              console.log('Room created with ID:', createdRoomId);
            } else {
              console.error('Failed to join room:', error);
              setError(`Failed to join room: ${error.message}`);
              throw error;
            }
          }
        }
      } catch (err) {
        console.error('Error initializing call:', err);
        setError('Failed to initialize call. Please check your camera and microphone permissions.');
      }
    };

    initCall();

    // Clean up on unmount
    return () => {
      firebaseService.cleanup();
    };
  }, [roomId, isCreator, onLeaveRoom]);

  // Handle toggle audio
  const handleToggleAudio = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setAudioEnabled(!audioEnabled);
    }
  };

  // Handle toggle video
  const handleToggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setVideoEnabled(!videoEnabled);
    }
  };

  // Handle toggle screen sharing
  const handleToggleScreenShare = async () => {
    try {
      if (screenSharingEnabled) {
        // Stop screen sharing
        const cameraStream = await firebaseService.stopScreenSharing();
        setScreenStream(null);
        setScreenSharingEnabled(false);
        
        // Update local stream reference to ensure UI updates
        setLocalStream(cameraStream);
      } else {
        // Start screen sharing
        const stream = await firebaseService.startScreenSharing();
        setScreenStream(stream);
        setScreenSharingEnabled(true);
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
      setError(`Failed to ${screenSharingEnabled ? 'stop' : 'start'} screen sharing: ${error.message}`);
    }
  };

  // Handle leave call
  const handleLeaveCall = () => {
    firebaseService.leaveRoom();
    setIsConnected(false);
    if (onLeaveRoom) {
      onLeaveRoom();
    }
  };

  // Check connection status periodically
  useEffect(() => {
    const connectionCheckInterval = setInterval(() => {
      // Use the isConnected method from the service
      // No need to check if peerConnection exists, the service handles that
      setIsConnected(firebaseService.isConnected());
    }, 2000);

    return () => clearInterval(connectionCheckInterval);
  }, []);

  // Render error message if there's an error
  if (error) {
    return (
      <div className="video-room-error">
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={onLeaveRoom}>Go Back</button>
      </div>
    );
  }

  return (
    <div className="firebase-video-room">
      <div className="room-header">
        <div className="room-info">
          <h2>Room ID: {currentRoomId || 'Connecting...'}</h2>
          {currentRoomId && (
            <div className="room-id-info">
              <p>Share this Room ID with others to invite them to your call</p>
              <button 
                className="copy-button" 
                onClick={() => {
                  navigator.clipboard.writeText(currentRoomId);
                  alert('Room ID copied to clipboard!');
                }}
              >
                Copy Room ID
              </button>
            </div>
          )}
        </div>
        <div className="room-status">
          <p>{isCreator ? 'You are the creator' : 'You are the joiner'}</p>
          <span className={`connection-status ${isConnected ? 'connected' : 'connecting'}`}>
            {isConnected ? 'Connected' : 'Connecting...'}
          </span>
        </div>
      </div>

      <div className="video-grid">
        {/* Local video or screen share */}
        {(localStream || screenStream) && (
          <div className={`video-item local-video-item ${screenSharingEnabled ? 'screen-sharing' : ''}`}>
            <VideoPlayer
              stream={screenSharingEnabled && screenStream ? screenStream : localStream}
              muted={true}
              userName={`${userName}${screenSharingEnabled ? ' (Screen)' : ''}`}
              isLocal={true}
            />
          </div>
        )}

        {/* Remote video */}
        {remoteStream && (
          <div className="video-item">
            <VideoPlayer
              stream={remoteStream}
              muted={false}
              userName="Remote User"
              isLocal={false}
            />
          </div>
        )}
      </div>

      <Controls
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
        screenSharingEnabled={screenSharingEnabled}
        onToggleAudio={handleToggleAudio}
        onToggleVideo={handleToggleVideo}
        onToggleScreenShare={handleToggleScreenShare}
        onLeaveCall={handleLeaveCall}
      />
    </div>
  );
};

export default FirebaseVideoRoom;
