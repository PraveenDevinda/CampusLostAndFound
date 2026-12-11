import {initializeApp} from "firebase/app";
import {getFirestore} from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyBh2rCL9Hfx4v0WYC-ZEuMQAaGcmpsUpPQ",
    authDomain: "campuslostandfound-d05e8.firebaseapp.com",
    projectId: "campuslostandfound-d05e8",
    storageBucket: "campuslostandfound-d05e8.firebasestorage.app",
    messagingSenderId: "414792092100",
    appId: "1:414792092100:web:8c5d50a678dbb084663c91"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);