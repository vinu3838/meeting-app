import React from 'react';
import './Controls.css';

/**
 * Controls component for video call controls
 * @param {Object} props - Component props
 * @param {boolean} props.audioEnabled - Whether audio is enabled
 * @param {boolean} props.videoEnabled - Whether video is enabled
 * @param {boolean} props.screenSharingEnabled - Whether screen sharing is enabled
 * @param {Function} props.onToggleAudio - Function to toggle audio
 * @param {Function} props.onToggleVideo - Function to toggle video
 * @param {Function} props.onToggleScreenShare - Function to toggle screen sharing
 * @param {Function} props.onLeaveCall - Function to leave the call
 */
const Controls = ({
  audioEnabled,
  videoEnabled,
  screenSharingEnabled,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onLeaveCall
}) => {
  return (
    <div className="controls-container">
      <button
        className={`control-button ${audioEnabled ? 'enabled' : 'disabled'}`}
        onClick={onToggleAudio}
        title={audioEnabled ? 'Mute' : 'Unmute'}
      >
        {audioEnabled ? (
          <span role="img" aria-label="Microphone On">🎤</span>
        ) : (
          <span role="img" aria-label="Microphone Off">🔇</span>
        )}
      </button>

      <button
        className={`control-button ${videoEnabled ? 'enabled' : 'disabled'}`}
        onClick={onToggleVideo}
        title={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
      >
        {videoEnabled ? (
          <span role="img" aria-label="Camera On">📹</span>
        ) : (
          <span role="img" aria-label="Camera Off">🚫</span>
        )}
      </button>

      <button
        className={`control-button ${screenSharingEnabled ? 'enabled' : 'disabled'}`}
        onClick={onToggleScreenShare}
        title={screenSharingEnabled ? 'Stop sharing screen' : 'Share screen'}
      >
        {screenSharingEnabled ? (
          <span role="img" aria-label="Screen Sharing On">📺</span>
        ) : (
          <span role="img" aria-label="Screen Sharing Off">🖥️</span>
        )}
      </button>

      <button
        className="control-button leave-call"
        onClick={onLeaveCall}
        title="Leave call"
      >
        <span role="img" aria-label="Leave Call">❌</span>
      </button>
    </div>
  );
};

export default Controls;
