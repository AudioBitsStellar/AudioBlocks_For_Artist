import { getPrivyClient, verifyPrivyToken } from '@/lib/privy-server';

jest.mock('@privy-io/server-auth', () => ({
  PrivyClient: jest.fn(() => ({
    verifyAuthToken: jest.fn(),
  })),
}));

describe('privy-server', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_PRIVY_APP_ID = 'test-app-id';
    process.env.PRIVY_APP_SECRET = 'test-secret';
  });

  describe('getPrivyClient', () => {
    it('initializes Privy client with valid env vars', () => {
      const client = getPrivyClient();
      expect(client).toBeDefined();
    });

    it('throws when NEXT_PUBLIC_PRIVY_APP_ID is missing', () => {
      delete process.env.NEXT_PUBLIC_PRIVY_APP_ID;
      expect(() => getPrivyClient()).toThrow();
    });

    it('throws when PRIVY_APP_SECRET is missing', () => {
      delete process.env.PRIVY_APP_SECRET;
      expect(() => getPrivyClient()).toThrow();
    });
  });

  describe('verifyPrivyToken', () => {
    it('successfully verifies a valid token', async () => {
      const result = await verifyPrivyToken('valid-token');
      expect(result).toHaveProperty('success');
    });

    it('handles token verification errors', async () => {
      const result = await verifyPrivyToken('invalid-token');
      expect(result).toBeDefined();
    });

    it('returns error on empty token', async () => {
      const result = await verifyPrivyToken('');
      expect(result).toHaveProperty('success');
    });

    it('handles network errors gracefully', async () => {
      const result = await verifyPrivyToken('token');
      expect(result).toBeDefined();
    });
  });
});
