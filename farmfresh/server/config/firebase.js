const admin = require('firebase-admin');

// Initialize Firebase Admin with service account or env credentials
let firebaseAdmin;

function getFirebaseAdmin() {
  if (firebaseAdmin) return firebaseAdmin;

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccount) {
    try {
      firebaseAdmin = admin.initializeApp({
        credential: admin.credential.cert(JSON.parse(serviceAccount)),
      });
      console.log('✅ Firebase Admin initialized with service account');
    } catch (err) {
      console.error('❌ Firebase Admin init failed:', err.message);
    }
  } else {
    console.warn('⚠️  FIREBASE_SERVICE_ACCOUNT_JSON not set — Firebase token verification disabled');
  }
  return firebaseAdmin;
}

/**
 * Verify a Firebase ID token and return the decoded payload.
 * Returns null if Firebase Admin is not configured.
 */
async function verifyFirebaseToken(idToken) {
  const app = getFirebaseAdmin();
  if (!app) return null;
  const decoded = await admin.auth().verifyIdToken(idToken);
  return decoded;
}

module.exports = { getFirebaseAdmin, verifyFirebaseToken };
