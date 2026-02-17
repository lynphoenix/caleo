import jwt from 'jsonwebtoken';
import {
  generateToken,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  JWTPayload,
} from '../auth/jwt';
import config from '../config';

describe('JWT Module', () => {
  const testUserId = 'test-user-123';
  const testEmail = 'test@example.com';

  describe('generateToken', () => {
    test('generates valid JWT token with userId', () => {
      const token = generateToken(testUserId);

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT format: header.payload.signature
    });

    test('includes userId in token payload', () => {
      const token = generateToken(testUserId);
      const decoded = jwt.decode(token) as JWTPayload;

      expect(decoded.userId).toBe(testUserId);
    });

    test('includes email in token payload when provided', () => {
      const token = generateToken(testUserId, testEmail);
      const decoded = jwt.decode(token) as JWTPayload;

      expect(decoded.userId).toBe(testUserId);
      expect(decoded.email).toBe(testEmail);
    });

    test('omits email from token payload when not provided', () => {
      const token = generateToken(testUserId);
      const decoded = jwt.decode(token) as JWTPayload;

      expect(decoded.userId).toBe(testUserId);
      expect(decoded.email).toBeUndefined();
    });

    test('includes iat (issued at) timestamp', () => {
      const token = generateToken(testUserId);
      const decoded = jwt.decode(token) as JWTPayload;

      expect(decoded.iat).toBeTruthy();
      expect(typeof decoded.iat).toBe('number');
    });

    test('includes exp (expiration) timestamp', () => {
      const token = generateToken(testUserId);
      const decoded = jwt.decode(token) as JWTPayload;

      expect(decoded.exp).toBeTruthy();
      expect(typeof decoded.exp).toBe('number');
      expect(decoded.exp! > decoded.iat!).toBe(true);
    });

    test('signs token with configured secret', () => {
      const token = generateToken(testUserId);

      // Should be verifiable with the same secret
      expect(() => jwt.verify(token, config.JWT_SECRET)).not.toThrow();
    });
  });

  describe('verifyToken', () => {
    test('verifies and returns payload for valid token', () => {
      const token = generateToken(testUserId, testEmail);
      const payload = verifyToken(token);

      expect(payload.userId).toBe(testUserId);
      expect(payload.email).toBe(testEmail);
    });

    test('throws error for expired token', () => {
      // Create token with immediate expiration
      const expiredToken = jwt.sign(
        { userId: testUserId },
        config.JWT_SECRET,
        { expiresIn: '-1s' } // Expired 1 second ago
      );

      expect(() => verifyToken(expiredToken)).toThrow('Token has expired');
    });

    test('throws error for invalid signature', () => {
      const token = generateToken(testUserId);
      // Tamper with token by modifying last character
      const tamperedToken = token.slice(0, -1) + 'X';

      expect(() => verifyToken(tamperedToken)).toThrow('Invalid or malformed token');
    });

    test('throws error for malformed token', () => {
      const malformedToken = 'not.a.valid.jwt.token';

      expect(() => verifyToken(malformedToken)).toThrow('Invalid or malformed token');
    });

    test('throws error for empty token', () => {
      expect(() => verifyToken('')).toThrow();
    });

    test('throws error for token with wrong secret', () => {
      const wrongSecretToken = jwt.sign({ userId: testUserId }, 'wrong-secret');

      expect(() => verifyToken(wrongSecretToken)).toThrow('Invalid or malformed token');
    });

    test('preserves all payload fields', () => {
      const token = generateToken(testUserId, testEmail);
      const payload = verifyToken(token);

      expect(payload.userId).toBeTruthy();
      expect(payload.email).toBeTruthy();
      expect(payload.iat).toBeTruthy();
      expect(payload.exp).toBeTruthy();
    });
  });

  describe('decodeToken', () => {
    test('decodes token without verification', () => {
      const token = generateToken(testUserId, testEmail);
      const payload = decodeToken(token);

      expect(payload).toBeTruthy();
      expect(payload!.userId).toBe(testUserId);
      expect(payload!.email).toBe(testEmail);
    });

    test('decodes expired token successfully (no verification)', () => {
      const expiredToken = jwt.sign(
        { userId: testUserId },
        config.JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const payload = decodeToken(expiredToken);

      expect(payload).toBeTruthy();
      expect(payload!.userId).toBe(testUserId);
    });

    test('decodes token with invalid signature (no verification)', () => {
      const token = generateToken(testUserId);
      const tamperedToken = token.slice(0, -1) + 'X';

      // decode() doesn't verify, so it still extracts payload
      const payload = decodeToken(tamperedToken);

      expect(payload).toBeTruthy();
      expect(payload!.userId).toBe(testUserId);
    });

    test('returns null for completely malformed token', () => {
      const payload = decodeToken('not-a-token-at-all');

      expect(payload).toBeNull();
    });

    test('returns null for empty string', () => {
      const payload = decodeToken('');

      expect(payload).toBeNull();
    });
  });

  describe('extractTokenFromHeader', () => {
    test('extracts token from valid Bearer header', () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token';
      const authHeader = `Bearer ${token}`;

      const extracted = extractTokenFromHeader(authHeader);

      expect(extracted).toBe(token);
    });

    test('returns null for missing header', () => {
      const extracted = extractTokenFromHeader(undefined);

      expect(extracted).toBeNull();
    });

    test('returns null for empty header', () => {
      const extracted = extractTokenFromHeader('');

      expect(extracted).toBeNull();
    });

    test('returns null for header without Bearer prefix', () => {
      const extracted = extractTokenFromHeader('token-without-bearer');

      expect(extracted).toBeNull();
    });

    test('returns null for header with wrong prefix', () => {
      const extracted = extractTokenFromHeader('Basic token123');

      expect(extracted).toBeNull();
    });

    test('returns null for malformed Bearer header (missing token)', () => {
      const extracted = extractTokenFromHeader('Bearer');

      expect(extracted).toBeNull();
    });

    test('returns null for Bearer header with extra spaces', () => {
      const extracted = extractTokenFromHeader('Bearer  token  extra');

      expect(extracted).toBeNull();
    });

    test('handles case-sensitive Bearer keyword', () => {
      const token = 'test-token';

      // Correct case
      expect(extractTokenFromHeader(`Bearer ${token}`)).toBe(token);

      // Wrong case should return null
      expect(extractTokenFromHeader(`bearer ${token}`)).toBeNull();
      expect(extractTokenFromHeader(`BEARER ${token}`)).toBeNull();
    });
  });

  describe('Integration: Generate and Verify', () => {
    test('token can be generated and verified in sequence', () => {
      const token = generateToken(testUserId, testEmail);
      const payload = verifyToken(token);

      expect(payload.userId).toBe(testUserId);
      expect(payload.email).toBe(testEmail);
    });

    test('token extracted from header can be verified', () => {
      const token = generateToken(testUserId);
      const authHeader = `Bearer ${token}`;

      const extractedToken = extractTokenFromHeader(authHeader);
      expect(extractedToken).toBe(token);

      const payload = verifyToken(extractedToken!);
      expect(payload.userId).toBe(testUserId);
    });

    test('decoded token matches verified token', () => {
      const token = generateToken(testUserId, testEmail);

      const decodedPayload = decodeToken(token);
      const verifiedPayload = verifyToken(token);

      expect(decodedPayload!.userId).toBe(verifiedPayload.userId);
      expect(decodedPayload!.email).toBe(verifiedPayload.email);
    });
  });
});
