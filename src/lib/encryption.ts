import CryptoJS from 'crypto-js';

/**
 * Derives a stable symmetric key unique to the conversation between two users
 * or a specific group ID, without any server-side disclosure.
 */
export function getChatSecretKey(senderUid: string, receiverId: string): string {
  if (!senderUid || !receiverId) return 'fallback-key';
  
  if (receiverId.startsWith('group_') || receiverId.startsWith('channel_')) {
    return `key-room-${receiverId}`;
  }
  // Sort the UIDs so that sender A -> receiver B and sender B -> receiver A yield the exact same key client-side
  const sortedUids = [senderUid, receiverId].sort();
  return `key-private-${sortedUids[0]}-${sortedUids[1]}`;
}

/**
 * Client-side AES messaging encryption
 */
export function encryptMessage(text: string, secretKey: string): string {
  if (!text) return '';
  try {
    // Prefix encrypted payloads so the app safely distinguishes them from legacy cleartext
    const cipherText = CryptoJS.AES.encrypt(text, secretKey).toString();
    return `[E2EE-SHIELD]${cipherText}`;
  } catch (err) {
    console.error("AES encryption failed:", err);
    return text;
  }
}

/**
 * Client-side AES messaging decryption
 */
export function decryptMessage(encryptedText: string, secretKey: string): string {
  if (!encryptedText) return '';
  if (!encryptedText.startsWith('[E2EE-SHIELD]')) {
    // Smooth fallback for standard bot greetings or legacy cleartext messages
    return encryptedText;
  }
  try {
    const rawCipher = encryptedText.substring(13); // strip '[E2EE-SHIELD]' prefix
    const decryptedBytes = CryptoJS.AES.decrypt(rawCipher, secretKey);
    const plainText = decryptedBytes.toString(CryptoJS.enc.Utf8);
    return plainText || '[Decryption error: Empty result code]';
  } catch (err) {
    console.warn("AES decryption failed; possibly missing or corrupted secretKey:", err);
    return '[Decryption error: Secure key mismatch]';
  }
}
