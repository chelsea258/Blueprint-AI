import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { config } from './config.js';
const ALGORITHM = 'aes-256-gcm';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function deriveKey() {
    return crypto.createHash('sha256').update(config.ENCRYPTION_KEY).digest();
}
export function encryptSecret(plainText) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, deriveKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}
export function decryptSecret(cipherText) {
    const [ivHex, authTagHex, dataHex] = cipherText.split(':');
    if (!ivHex || !authTagHex || !dataHex) {
        throw new Error('Malformed encrypted payload');
    }
    const decipher = crypto.createDecipheriv(ALGORITHM, deriveKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataHex, 'hex')),
        decipher.final(),
    ]);
    return decrypted.toString('utf8');
}
export function sha256(input) {
    return crypto.createHash('sha256').update(input).digest('hex');
}
export function generateRandomToken(bytes = 32) {
    return crypto.randomBytes(bytes).toString('hex');
}
// ------------------------------------------------------------------
// RFC 6238 TOTP (Two-Factor Authentication)
// ------------------------------------------------------------------
export function base32Encode(buffer) {
    let bits = 0;
    let value = 0;
    let output = '';
    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }
    return output;
}
export function base32Decode(input) {
    const cleaned = input.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
    let bits = 0;
    let value = 0;
    const output = [];
    for (const char of cleaned) {
        const idx = BASE32_ALPHABET.indexOf(char);
        if (idx === -1)
            throw new Error('Invalid base32 character');
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            output.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return Buffer.from(output);
}
export function generateTotpSecret(bytes = 20) {
    return base32Encode(crypto.randomBytes(bytes));
}
export function generateTotpCode(secret, timestampMs = Date.now(), stepSeconds = 30, digits = 6) {
    const counter = Math.floor(timestampMs / 1000 / stepSeconds);
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
    counterBuf.writeUInt32BE(counter >>> 0, 4);
    const key = base32Decode(secret);
    const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const codeInt = ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    return String(codeInt % 10 ** digits).padStart(digits, '0');
}
export function verifyTotpCode(secret, token, window = 1, timestampMs = Date.now()) {
    const normalized = token.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(normalized))
        return false;
    for (let i = -window; i <= window; i++) {
        const candidate = generateTotpCode(secret, timestampMs + i * 30_000);
        const a = Buffer.from(candidate);
        const b = Buffer.from(normalized);
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
            return true;
        }
    }
    return false;
}
export function buildOtpAuthUri(secret, accountEmail, issuer = 'Blueprint AI') {
    const label = encodeURIComponent(`${issuer}:${accountEmail}`);
    const params = new URLSearchParams({
        secret,
        issuer,
        algorithm: 'SHA1',
        digits: '6',
        period: '30',
    });
    return `otpauth://totp/${label}?${params.toString()}`;
}
export async function generateQrCodeDataUrl(otpAuthUri) {
    return QRCode.toDataURL(otpAuthUri, {
        width: 240,
        margin: 2,
        color: { dark: '#111827', light: '#FFFFFF' },
    });
}
export function generateBackupCodes(count = 8) {
    const codes = [];
    for (let i = 0; i < count; i++) {
        const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
        codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
    }
    return codes;
}
export function maskApiKey(key) {
    if (!key)
        return null;
    if (key.length <= 8)
        return '••••••••';
    return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}
//# sourceMappingURL=crypto.js.map