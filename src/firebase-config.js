// Firebase configuration
// Using environment variables for security with fallback to hardcoded values
// This ensures the app works even if environment variables are not loaded properly
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyCSP9eNiAF1hPg6KidCzN3XNEjruJBMx0Y",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "crown-db-6b7d3.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "crown-db-6b7d3",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "crown-db-6b7d3.appspot.com",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "1014776302067",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:1014776302067:web:0dbfc684098749113e6a86",
};

// Log the configuration to help with debugging
console.log('Firebase Config:', {
  apiKey: firebaseConfig.apiKey ? "Present (from " + (process.env.REACT_APP_FIREBASE_API_KEY ? "env" : "fallback") + ")" : "Missing",
  authDomain: firebaseConfig.authDomain ? "Present" : "Missing",
  projectId: firebaseConfig.projectId ? "Present" : "Missing",
  storageBucket: firebaseConfig.storageBucket ? "Present" : "Missing",
  messagingSenderId: firebaseConfig.messagingSenderId ? "Present" : "Missing",
  appId: firebaseConfig.appId ? "Present" : "Missing",
});

// WebRTC configuration
const webRTCConfig = {
  iceServers: [
    {
      urls: [
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
      ],
    },
  ],
  iceCandidatePoolSize: 10,
};

export { firebaseConfig, webRTCConfig };
