import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, addDoc, getDoc, updateDoc, onSnapshot, deleteDoc, getDocs } from 'firebase/firestore';
import { webRTCConfig } from '../firebase-config';

/**
 * Firebase Service for handling WebRTC signaling
 */
class FirebaseService {
  constructor() {
    this.app = null;
    this.db = null;
    this.roomId = null;
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.screenStream = null;
    this.isScreenSharing = false;
    this.onRemoteStreamHandler = null;
    this.onRoomJoinedHandler = null;
    this.onRoomClosedHandler = null;
    this.isCreator = false;
    
    // Firestore unsubscribe functions
    this.unsubscribeRoomSnapshot = null;
    this.unsubscribeCallerCandidates = null;
    this.unsubscribeCalleeCandidates = null;
  }

  /**
   * Initialize Firebase
   * @param {Object} config - Firebase configuration object
   */
  initialize(config) {
    try {
      this.app = initializeApp(config);
      this.db = getFirestore(this.app);
      console.log('Firebase initialized successfully');
    } catch (error) {
      console.error('Error initializing Firebase:', error);
      throw error;
    }
  }

  /**
   * Set up WebRTC peer connection
   */
  setupPeerConnection() {
    console.log('Setting up peer connection with config:', webRTCConfig);
    this.peerConnection = new RTCPeerConnection(webRTCConfig);
    
    // Set up event listeners
    this.peerConnection.addEventListener('icecandidate', event => {
      if (!event.candidate) {
        console.log('Got final candidate!');
        return;
      }
      console.log('Got local ICE candidate:', event.candidate);
      this.addIceCandidate(event.candidate);
    });
    
    this.peerConnection.addEventListener('track', event => {
      console.log('Got remote track:', event.streams[0]);
      this.remoteStream = event.streams[0];
      
      if (this.onRemoteStreamHandler) {
        this.onRemoteStreamHandler(this.remoteStream);
      }
    });
    
    this.peerConnection.addEventListener('connectionstatechange', () => {
      console.log(`Connection state change: ${this.peerConnection.connectionState}`);
      
      if (this.peerConnection.connectionState === 'connected') {
        console.log('PEERS CONNECTED!');
        if (this.onRemoteStreamHandler) {
          this.onRemoteStreamHandler(this.remoteStream);
        }
      }
      
      if (this.peerConnection.connectionState === 'failed') {
        console.error('Connection failed!');
        this.handleConnectionFailure();
      }
    });
    
    this.peerConnection.addEventListener('iceconnectionstatechange', () => {
      console.log(`ICE connection state: ${this.peerConnection.iceConnectionState}`);
    });
    
    this.peerConnection.addEventListener('signalingstatechange', () => {
      console.log(`Signaling state: ${this.peerConnection.signalingState}`);
    });
  }

  /**
   * Initialize local media stream
   * @returns {Promise<MediaStream>} The local media stream
   */
  async initLocalStream() {
    try {
      console.log('Initializing local stream...');
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      
      console.log('Local stream initialized:', this.localStream);
      
      // Set up peer connection if it doesn't exist
      if (!this.peerConnection) {
        this.setupPeerConnection();
      }
      
      // Add tracks to peer connection
      this.localStream.getTracks().forEach(track => {
        console.log('Adding track to peer connection:', track);
        this.peerConnection.addTrack(track, this.localStream);
      });
      
      return this.localStream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  /**
   * Add ICE candidate to Firestore
   * @param {RTCIceCandidate} candidate - The ICE candidate
   */
  async addIceCandidate(candidate) {
    if (!this.roomId) {
      console.warn('Cannot add ICE candidate: no room ID');
      return;
    }
    
    try {
      const roomRef = doc(this.db, 'rooms', this.roomId);
      const candidatesCollection = this.isCreator 
        ? collection(roomRef, 'callerCandidates') 
        : collection(roomRef, 'calleeCandidates');
      
      await addDoc(candidatesCollection, candidate.toJSON());
    } catch (error) {
      console.error('Error adding ICE candidate:', error);
    }
  }

  /**
   * Create a new room
   * @returns {Promise<string>} The room ID
   */
  async createRoom() {
    try {
      this.isCreator = true;
      
      // Create a new room in Firestore
      const roomsRef = collection(this.db, 'rooms');
      const roomRef = doc(roomsRef);
      this.roomId = roomRef.id;
      
      console.log('Creating room:', this.roomId);
      
      // Make sure we have a peer connection
      if (!this.peerConnection) {
        this.setupPeerConnection();
      }
      
      // Create offer
      console.log('Creating offer...');
      const offer = await this.peerConnection.createOffer();
      console.log('Created offer:', offer);
      
      // Set local description
      console.log('Setting local description...');
      await this.peerConnection.setLocalDescription(offer);
      
      // Save offer to Firestore
      const roomWithOffer = {
        offer: {
          type: offer.type,
          sdp: offer.sdp
        },
        created: new Date().toISOString()
      };
      
      console.log('Saving offer to Firestore...');
      await setDoc(roomRef, roomWithOffer);
      console.log('Offer saved to Firestore');
      
      // Listen for answer
      console.log('Setting up answer listener...');
      this.unsubscribeRoomSnapshot = onSnapshot(roomRef, async snapshot => {
        console.log('Room snapshot update');
        const data = snapshot.data();
        
        if (!data) {
          console.log('No data in snapshot');
          return;
        }
        
        console.log('Room data:', data);
        
        // Check if we have an answer and we haven't set the remote description yet
        if (data.answer && this.peerConnection && !this.peerConnection.currentRemoteDescription) {
          console.log('Got answer:', data.answer);
          
          try {
            const rtcSessionDescription = new RTCSessionDescription(data.answer);
            console.log('Setting remote description...');
            await this.peerConnection.setRemoteDescription(rtcSessionDescription);
            console.log('Remote description set successfully');
          } catch (error) {
            console.error('Error setting remote description:', error);
          }
        }
      });
      
      // Listen for remote ICE candidates
      console.log('Setting up ICE candidate listener...');
      this.unsubscribeCalleeCandidates = onSnapshot(
        collection(roomRef, 'calleeCandidates'),
        snapshot => {
          snapshot.docChanges().forEach(async change => {
            if (change.type === 'added') {
              const data = change.doc.data();
              console.log('Got remote ICE candidate:', data);
              
              if (this.peerConnection) {
                try {
                  await this.peerConnection.addIceCandidate(new RTCIceCandidate(data));
                  console.log('Added remote ICE candidate');
                } catch (error) {
                  console.error('Error adding remote ICE candidate:', error);
                }
              }
            }
          });
        }
      );
      
      // Notify that room was joined
      if (this.onRoomJoinedHandler) {
        this.onRoomJoinedHandler(this.roomId);
      }
      
      return this.roomId;
    } catch (error) {
      console.error('Error creating room:', error);
      throw error;
    }
  }

  /**
   * Join an existing room
   * @param {string} roomId - The ID of the room to join
   */
  async joinRoom(roomId) {
    try {
      this.roomId = roomId;
      this.isCreator = false;
      console.log('Joining room:', roomId);
      
      // Get room from Firestore
      const roomRef = doc(this.db, 'rooms', roomId);
      const roomSnapshot = await getDoc(roomRef);
      
      if (!roomSnapshot.exists()) {
        throw new Error(`Room ${roomId} does not exist`);
      }
      
      const data = roomSnapshot.data();
      console.log('Room data:', data);
      
      if (!data.offer) {
        throw new Error(`Room ${roomId} has no offer`);
      }
      
      // Close any existing peer connection
      if (this.peerConnection) {
        console.log('Closing existing peer connection');
        this.peerConnection.close();
        this.peerConnection = null;
      }
      
      // Create a fresh peer connection
      console.log('Creating new peer connection for joining room');
      this.setupPeerConnection();
      
      // Re-add tracks to the new peer connection
      if (this.localStream) {
        console.log('Re-adding tracks to peer connection');
        this.localStream.getTracks().forEach(track => {
          this.peerConnection.addTrack(track, this.localStream);
        });
      }
      
      // Set remote description (the offer)
      console.log('Setting remote description (offer)...');
      const offerDescription = new RTCSessionDescription(data.offer);
      await this.peerConnection.setRemoteDescription(offerDescription);
      
      // Check signaling state before creating answer
      console.log('Current signaling state:', this.peerConnection.signalingState);
      
      // Create answer
      console.log('Creating answer...');
      const answer = await this.peerConnection.createAnswer();
      console.log('Created answer:', answer);
      
      // Set local description
      console.log('Setting local description (answer)...');
      await this.peerConnection.setLocalDescription(answer);
      
      // Save answer to Firestore
      const roomWithAnswer = {
        answer: {
          type: answer.type,
          sdp: answer.sdp
        }
      };
      
      console.log('Saving answer to Firestore...');
      try {
        await updateDoc(roomRef, roomWithAnswer);
        console.log('Answer saved to Firestore');
      } catch (error) {
        console.error('Error saving answer with updateDoc:', error);
        
        // Try with setDoc as a fallback
        try {
          await setDoc(roomRef, roomWithAnswer, { merge: true });
          console.log('Answer saved to Firestore with setDoc');
        } catch (fallbackError) {
          console.error('Error saving answer with setDoc:', fallbackError);
          throw fallbackError;
        }
      }
      
      // Listen for remote ICE candidates
      console.log('Setting up ICE candidate listener...');
      this.unsubscribeCallerCandidates = onSnapshot(
        collection(roomRef, 'callerCandidates'),
        snapshot => {
          snapshot.docChanges().forEach(async change => {
            if (change.type === 'added') {
              const data = change.doc.data();
              console.log('Got remote ICE candidate:', data);
              
              if (this.peerConnection) {
                try {
                  await this.peerConnection.addIceCandidate(new RTCIceCandidate(data));
                  console.log('Added remote ICE candidate');
                } catch (error) {
                  console.error('Error adding remote ICE candidate:', error);
                }
              }
            }
          });
        }
      );
      
      // Notify that room was joined
      if (this.onRoomJoinedHandler) {
        this.onRoomJoinedHandler(this.roomId);
      }
    } catch (error) {
      console.error('Error joining room:', error);
      throw error;
    }
  }

  /**
   * Leave the current room
   */
  async leaveRoom() {
    console.log('Leaving room:', this.roomId);
    
    // Unsubscribe from all Firestore listeners
    if (this.unsubscribeRoomSnapshot) {
      this.unsubscribeRoomSnapshot();
      this.unsubscribeRoomSnapshot = null;
    }
    
    if (this.unsubscribeCallerCandidates) {
      this.unsubscribeCallerCandidates();
      this.unsubscribeCallerCandidates = null;
    }
    
    if (this.unsubscribeCalleeCandidates) {
      this.unsubscribeCalleeCandidates();
      this.unsubscribeCalleeCandidates = null;
    }
    
    if (this.roomId) {
      // Close peer connection
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }
      
      // Stop all tracks in the local stream
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => {
          track.stop();
        });
        this.localStream = null;
      }
      
      // Clear remote stream
      this.remoteStream = null;
      
      // Delete room from Firestore if we're the creator
      if (this.isCreator) {
        try {
          const roomRef = doc(this.db, 'rooms', this.roomId);
          
          // Delete caller candidates
          const callerCandidatesRef = collection(roomRef, 'callerCandidates');
          const callerCandidates = await getDocs(callerCandidatesRef);
          callerCandidates.forEach(async candidate => {
            await deleteDoc(candidate.ref);
          });
          
          // Delete callee candidates
          const calleeCandidatesRef = collection(roomRef, 'calleeCandidates');
          const calleeCandidates = await getDocs(calleeCandidatesRef);
          calleeCandidates.forEach(async candidate => {
            await deleteDoc(candidate.ref);
          });
          
          // Delete room
          await deleteDoc(roomRef);
          
          console.log('Room deleted:', this.roomId);
        } catch (error) {
          console.error('Error deleting room:', error);
        }
      }
      
      const oldRoomId = this.roomId;
      this.roomId = null;
      
      // Notify that room was closed
      if (this.onRoomClosedHandler) {
        this.onRoomClosedHandler(oldRoomId);
      }
    }
  }

  /**
   * Set the handler for remote stream events
   * @param {Function} handler - The handler function
   */
  onRemoteStream(handler) {
    this.onRemoteStreamHandler = handler;
  }

  /**
   * Set the handler for room joined events
   * @param {Function} handler - The handler function
   */
  onRoomJoined(handler) {
    this.onRoomJoinedHandler = handler;
  }

  /**
   * Set the handler for room closed events
   * @param {Function} handler - The handler function
   */
  onRoomClosed(handler) {
    this.onRoomClosedHandler = handler;
  }

  /**
   * Check if the peer connection is established
   * @returns {boolean} Whether the peer connection is established
   */
  isConnected() {
    return this.peerConnection && 
           (this.peerConnection.connectionState === 'connected' || 
            this.peerConnection.iceConnectionState === 'connected');
  }

  /**
   * Handle connection failure
   */
  async handleConnectionFailure() {
    try {
      if (!this.peerConnection) return;
      
      console.log('Attempting to restart ICE connection...');
      
      // Try to restart ICE
      if (this.peerConnection.restartIce) {
        this.peerConnection.restartIce();
        console.log('ICE restart initiated');
        
        // Create a new offer if we're the creator
        if (this.isCreator && this.roomId) {
          try {
            console.log('Creating new offer after ICE restart');
            const offer = await this.peerConnection.createOffer({ iceRestart: true });
            console.log('Created new offer with ICE restart:', offer);
            await this.peerConnection.setLocalDescription(offer);
            
            // Update the offer in Firestore
            const roomRef = doc(this.db, 'rooms', this.roomId);
            const roomWithOffer = {
              offer: {
                type: offer.type,
                sdp: offer.sdp
              }
            };
            
            await setDoc(roomRef, roomWithOffer, { merge: true });
            console.log('Updated offer in Firestore after ICE restart');
          } catch (error) {
            console.error('Error creating new offer after ICE restart:', error);
          }
        }
      } else {
        console.log('ICE restart not supported, recreating connection');
        
        // If we can't restart ICE, try to recreate the connection
        if (this.isCreator) {
          // If we're the creator, recreate the room
          await this.createRoom();
        } else if (this.roomId) {
          // If we're the joiner, rejoin the room
          await this.joinRoom(this.roomId);
        }
      }
    } catch (error) {
      console.error('Error handling connection failure:', error);
    }
  }

  /**
   * Start screen sharing
   * @returns {Promise<MediaStream>} The screen sharing stream
   */
  async startScreenSharing() {
    try {
      console.log('Starting screen sharing...');
      
      // Get screen sharing stream
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      
      console.log('Screen sharing stream obtained:', this.screenStream);
      
      // If we have an active peer connection, replace the video track
      if (this.peerConnection) {
        const videoTrack = this.screenStream.getVideoTracks()[0];
        
        // Find the sender that's currently sending video
        const senders = this.peerConnection.getSenders();
        const videoSender = senders.find(sender => 
          sender.track && sender.track.kind === 'video'
        );
        
        if (videoSender) {
          console.log('Replacing video track with screen sharing track');
          await videoSender.replaceTrack(videoTrack);
        } else {
          console.log('No video sender found, adding screen track to peer connection');
          this.peerConnection.addTrack(videoTrack, this.screenStream);
        }
      }
      
      // Set up track ended listener to revert back to camera when screen sharing stops
      this.screenStream.getVideoTracks()[0].addEventListener('ended', () => {
        console.log('Screen sharing stopped by user');
        this.stopScreenSharing();
      });
      
      this.isScreenSharing = true;
      return this.screenStream;
    } catch (error) {
      console.error('Error starting screen sharing:', error);
      throw error;
    }
  }
  
  /**
   * Stop screen sharing and revert to camera
   * @returns {Promise<MediaStream>} The local camera stream
   */
  async stopScreenSharing() {
    try {
      console.log('Stopping screen sharing...');
      
      // Stop all tracks in the screen stream
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => {
          track.stop();
        });
      }
      
      // If we have an active peer connection, replace the screen track with the camera track
      if (this.peerConnection && this.localStream) {
        const videoTrack = this.localStream.getVideoTracks()[0];
        
        if (videoTrack) {
          // Find the sender that's currently sending the screen track
          const senders = this.peerConnection.getSenders();
          const videoSender = senders.find(sender => 
            sender.track && sender.track.kind === 'video'
          );
          
          if (videoSender) {
            console.log('Replacing screen track with camera track');
            await videoSender.replaceTrack(videoTrack);
          }
        }
      }
      
      this.screenStream = null;
      this.isScreenSharing = false;
      return this.localStream;
    } catch (error) {
      console.error('Error stopping screen sharing:', error);
      throw error;
    }
  }
  
  /**
   * Check if screen sharing is active
   * @returns {boolean} Whether screen sharing is active
   */
  isScreenSharingActive() {
    return this.isScreenSharing;
  }

  /**
   * Clean up resources
   */
  cleanup() {
    // Stop screen sharing if active
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => {
        track.stop();
      });
      this.screenStream = null;
      this.isScreenSharing = false;
    }
    
    this.leaveRoom();
  }
}

// eslint-disable-next-line import/no-anonymous-default-export
export default new FirebaseService();
