import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createAuthService } from "../src/modules/auth/auth.service.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

type TestUser = {
  _id: string;
  name: string;
  email: string;
  emailVerifiedAt: Date | null;
  pendingEmail: string | null;
  tokenVersion: number;
};

type CreatedToken = {
  userId: string;
  type: string;
  tokenHash: string;
  expiresAt: Date;
};

type SentEmail = {
  type: string;
  to: string;
  name?: string;
  link?: string;
  newEmail?: string;
  oldEmail?: string;
};

type SentEmailInput = Omit<SentEmail, "type">;

const createHarness = ({
  user = null,
  byEmail = async () => null,
  activeToken = null,
  consumeResult = true,
}: {
  user?: TestUser | null;
  byEmail?: (email?: string) => Promise<TestUser | null>;
  activeToken?: { _id: string; userId: string } | null;
  consumeResult?: boolean;
} = {}) => {
  const emails: SentEmail[] = [];
  const tokens: CreatedToken[] = [];
  const invalidated: Array<{ userId: string; type: string }> = [];
  const consumed: string[] = [];
  const actions: {
    created: (TestUser & { password?: string }) | null;
    updatedPassword: string | null;
    verifiedAt: Date | null;
    pendingEmail: string | null;
    updatedEmail: string | null;
  } = {
    created: null,
    updatedPassword: null,
    verifiedAt: null,
    pendingEmail: null,
    updatedEmail: null,
  };

  const authRepository = {
    findByEmail: byEmail,
    findById: async () => user,
    findByIdWithPassword: async () => user,
    create: async (data: { name: string; email: string; password: string }) => {
      const created: TestUser & { password: string } = {
        _id: objectId(),
        emailVerifiedAt: null,
        pendingEmail: null,
        tokenVersion: 0,
        ...data,
      };
      actions.created = created;
      return created;
    },
    updatePassword: async (_userId: string, password: string) => {
      actions.updatedPassword = password;
    },
    markEmailVerified: async () => {
      actions.verifiedAt = new Date();
    },
    setPendingEmail: async (_userId: string, pendingEmail: string) => {
      actions.pendingEmail = pendingEmail;
      if (user) {
        user.pendingEmail = pendingEmail;
      }
    },
    updateEmail: async (_userId: string, email: string) => {
      actions.updatedEmail = email;
      if (user) {
        user.email = email;
      }
    },
  };

  const authTokenRepository = {
    invalidateActive: async (userId: string, type: string) => {
      invalidated.push({ userId, type });
    },
    create: async (data: CreatedToken) => {
      tokens.push(data);
      return data;
    },
    findActive: async () => activeToken,
    consume: async (tokenId: string) => {
      if (!consumeResult) {
        return null;
      }

      consumed.push(tokenId);
      return { _id: tokenId };
    },
  };

  const authMailer = {
    sendVerificationEmail: async (payload: SentEmailInput) => {
      emails.push({ type: "verify", ...payload });
    },
    sendPasswordReset: async (payload: SentEmailInput) => {
      emails.push({ type: "reset", ...payload });
    },
    sendEmailChange: async (payload: SentEmailInput) => {
      emails.push({ type: "email_change", ...payload });
    },
    sendEmailChangedNotice: async (payload: SentEmailInput) => {
      emails.push({ type: "email_changed", ...payload });
    },
  };

  const service = createAuthService({
    authRepository,
    authTokenRepository,
    authMailer,
  });

  return {
    service,
    emails,
    tokens,
    invalidated,
    consumed,
    actions,
  };
};

const makeUser = (overrides: Partial<TestUser> = {}): TestUser => ({
  _id: objectId(),
  name: "Test User",
  email: "test@example.com",
  emailVerifiedAt: null,
  pendingEmail: null,
  tokenVersion: 0,
  ...overrides,
});

test("register creates an unverified user and sends a verification email", async () => {
  const harness = createHarness();

  const result = await harness.service.register({
    name: "Test User",
    email: " Test@Example.com ",
    password: "password123",
  });

  assert.match(result.message, /check your inbox/i);
  const created = harness.actions.created;
  assert.ok(created);
  assert.equal(created.email, "test@example.com");
  assert.equal(created.emailVerifiedAt, null);
  assert.equal(harness.tokens.length, 1);
  assert.equal(harness.tokens[0].type, "email_verification");
  assert.equal(harness.tokens[0].tokenHash.length, 64);
  assert.equal(harness.emails[0].type, "verify");
  assert.match(harness.emails[0].link ?? "", /\/verify-email\/[a-f0-9]{64}$/);
});

test("reset requests return the same message for unknown and existing emails", async () => {
  const unknownHarness = createHarness();
  const unknown = await unknownHarness.service.requestPasswordReset(
    "missing@example.com",
  );

  const user = makeUser({ emailVerifiedAt: new Date() });
  const existingHarness = createHarness({
    user,
    byEmail: async () => user,
  });
  const existing =
    await existingHarness.service.requestPasswordReset("test@example.com");

  assert.equal(unknown.message, existing.message);
  assert.equal(unknownHarness.emails.length, 0);
  assert.equal(existingHarness.emails[0].type, "reset");
  assert.match(existingHarness.emails[0].link ?? "", /\/reset-password\//);
});

test("reset consumes an active token and updates the password", async () => {
  const user = makeUser({ emailVerifiedAt: new Date() });
  const activeToken = { _id: objectId(), userId: user._id };
  const harness = createHarness({ user, activeToken });

  const result = await harness.service.resetPassword({
    token: "a".repeat(64),
    newPassword: "new-password",
  });

  assert.match(result.message, /Password reset successful/);
  assert.equal(harness.consumed.length, 1);
  assert.ok(harness.actions.updatedPassword);

  const invalidHarness = createHarness({ user, activeToken: null });
  await assert.rejects(
    () =>
      invalidHarness.service.resetPassword({
        token: "b".repeat(64),
        newPassword: "new-password",
      }),
    /Invalid or expired reset link/,
  );
});

test("email verification marks the user and rejects reuse", async () => {
  const user = makeUser();
  const activeToken = { _id: objectId(), userId: user._id };
  const harness = createHarness({ user, activeToken });

  const result = await harness.service.verifyEmail({
    token: "c".repeat(64),
  });

  assert.match(result.message, /Email verified/);
  assert.equal(harness.consumed.length, 1);
  assert.ok(harness.actions.verifiedAt);

  const reusedHarness = createHarness({ user, activeToken: null });
  await assert.rejects(
    () => reusedHarness.service.verifyEmail({ token: "c".repeat(64) }),
    /Invalid or expired verification link/,
  );
});

test("email change requires a verified user and updates the address on confirm", async () => {
  const unverified = makeUser();
  const blocked = createHarness({ user: unverified });

  await assert.rejects(
    () =>
      blocked.service.requestEmailChange({
        userId: unverified._id,
        newEmail: "new@example.com",
      }),
    /Verify your current email/,
  );

  const user = makeUser({ emailVerifiedAt: new Date() });
  const pending = createHarness({ user });
  await pending.service.requestEmailChange({
    userId: user._id,
    newEmail: "New@Example.com",
  });

  assert.equal(pending.actions.pendingEmail, "new@example.com");
  assert.equal(pending.emails[0].type, "email_change");
  assert.match(pending.emails[0].link ?? "", /\/confirm-email-change\//);

  user.pendingEmail = "new@example.com";
  const activeToken = { _id: objectId(), userId: user._id };
  const confirmHarness = createHarness({ user, activeToken });
  const result = await confirmHarness.service.confirmEmailChange({
    token: "d".repeat(64),
  });

  assert.match(result.message, /Email changed successfully/);
  assert.equal(confirmHarness.actions.updatedEmail, "new@example.com");
  assert.equal(confirmHarness.emails[0].type, "email_changed");
});
