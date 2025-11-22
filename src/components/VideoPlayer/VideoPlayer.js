import React, { useRef, useEffect } from 'react';
import './VideoPlayer.css';

/**
 * VideoPlayer component for displaying video streams
 * @param {Object} props - Component props
 * @param {MediaStream} props.stream - The media stream to display
 * @param {string} props.userId - The ID of the user associated with the stream
 * @param {boolean} props.muted - Whether the video should be muted
 * @param {string} props.userName - The name of the user to display
 * @param {boolean} props.isLocal - Whether this is the local user's stream
 */
const VideoPlayer = ({ stream, userId, muted, userName, isLocal }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className={`video-container ${isLocal ? 'local-video' : 'remote-video'}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className="video-player"
      />
      <div className="user-info">
        <span className="user-name">{userName || 'User'}</span>
        {isLocal && <span className="local-label">(You)</span>}
      </div>
    </div>
  );
};

export default VideoPlayer;
