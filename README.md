# WebRTC Video Chat with Firebase

A real-time video chat application built with React, WebRTC, and Firebase. This application allows users to create or join video chat rooms and communicate with others in real-time.

## Features

- Real-time video and audio communication using WebRTC
- Screen sharing functionality
- Firebase Firestore for signaling
- Create or join rooms with unique IDs
- Toggle between Firebase and Socket.io signaling
- Mute/unmute audio
- Enable/disable video
- Responsive design for desktop and mobile

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- A Firebase account and project

## Setup

1. Clone the repository:
```
git clone <repository-url>
cd webrtc-react-app
```

2. Install dependencies:
```
npm install
```

3. Configure Firebase:
   - Create a Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
   - Enable Firestore database in your Firebase project
   - Update the Firebase configuration in `src/firebase-config.js` with your own Firebase project details:
   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT_ID.appspot.com",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

4. Start the development server:
```
npm start
```

5. (Optional) If you want to use the Socket.io signaling server:
```
cd server
npm install
npm start
```

## Usage

1. Open the application in your browser at `http://localhost:3000`
2. Enter your name
3. Choose to create a new room or join an existing one by entering a Room ID
4. Toggle between Firebase and Socket.io signaling if needed
5. Share the Room ID with others to invite them to your call
6. Use the controls at the bottom to toggle audio/video, share your screen, or leave the call

## Implementation Details

### Screen Sharing

The application includes screen sharing functionality that allows users to share their screen with other participants in the call. This feature uses the WebRTC `getDisplayMedia` API to capture the user's screen and transmit it to other participants.

Key aspects of the screen sharing implementation:

- Users can toggle between their camera and screen sharing with a single button
- When screen sharing is active, the user's camera feed is replaced with their screen
- When screen sharing is stopped, the application automatically reverts to the camera feed
- Screen sharing can be stopped either through the application controls or by closing the shared window/tab
- The implementation handles track replacement to ensure smooth transitions between camera and screen sharing

### WebRTC Signaling

The application provides two different implementations for WebRTC signaling:

1. **Firebase Implementation**:
   - Uses Firebase Firestore for signaling
   - Stores room information and ICE candidates in Firestore collections
   - Provides real-time updates using Firestore listeners

2. **Socket.io Implementation**:
   - Uses a local Socket.io server for signaling
   - Communicates through WebSocket connections
   - Requires running the server component

## Technologies Used

- React
- WebRTC API
- Firebase (Firestore)
- Socket.io (alternative signaling)
- CSS3

## License

This project is licensed under the MIT License - see the LICENSE file for details.
