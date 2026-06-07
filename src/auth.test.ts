import { describe, it, expect, beforeAll } from "vitest";
import { checkPasswordHash, hashPassword, makeJWT, validateJWT } from "./auth";

describe("Password Hashing", () => {
  const password1 = "correctPassword123!";
  const password2 = "anotherPassword456!";
  let hash1: string;
  let hash2: string;

  beforeAll(async () => {
    hash1 = await hashPassword(password1);
    hash2 = await hashPassword(password2);
  });

  it("should return true for the correct password", async () => {
    const result = await checkPasswordHash({
      password: password1,
      hash: hash1,
    });
    expect(result).toBe(true);
  });
});

describe("JWTs", () => {
  const userID = "user-123";
  const secret = "correct-secret";

  it("creates a token that validates to the user ID", () => {
    const token = makeJWT({ userID, expiresIn: 60, secret });

    expect(validateJWT({ tokenString: token, secret })).toBe(userID);
  });

  it("rejects expired tokens", () => {
    const token = makeJWT({ userID, expiresIn: -1, secret });

    expect(() => validateJWT({ tokenString: token, secret })).toThrow("invalid token");
  });

  it("rejects tokens signed with the wrong secret", () => {
    const token = makeJWT({ userID, expiresIn: 60, secret });

    expect(() => validateJWT({ tokenString: token, secret: "wrong-secret" })).toThrow(
      "invalid token",
    );
  });
});
