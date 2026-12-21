import { describe, test, expect } from "vitest";
import jwt from "jsonwebtoken";

import { JWT_SECRET } from "../config/env";
import { verifiedUserwithTokenOrError } from "../utils/verifiedWhoUserIs";
import { AppError } from "../utils/errors.js";

describe("verifiedUserwithTokenOrError", () => {
  test("should return user info when token is valid", () => {
    const token = jwt.sign({ sub: "123", role: "customer", email: "test@example.com" }, JWT_SECRET);
    const req = {
      cookies: { accessToken: token },
      headers: {}
    };
    const user = verifiedUserwithTokenOrError(req);
    expect(user).toEqual({
      userId: "123",
      role: "customer",
      email: "test@example.com"
    });
  });

  test("should throw an error when cookie is invalid even if header Bearer is valid", () => {
    const token = jwt.sign({ sub: "123", role: "customer", email: "test@example.com" }, JWT_SECRET);
    const req = {
      cookies: { accessToken: "invalid" },
      headers: { authorization: `Bearer ${token}` }
    };
    expect(() => verifiedUserwithTokenOrError(req)).toThrow(jwt.JsonWebTokenError);
  });

  test("should return user info when header Bearer token is valid and cookie is missing", () => {
    const token = jwt.sign({ sub: "123", role: "customer", email: "test@example.com" }, JWT_SECRET);
    const req = {
      cookies: {},
      headers: { authorization: `Bearer ${token}` }
    };
    const user = verifiedUserwithTokenOrError(req);
    expect(user).toEqual({
      userId: "123",
      role: "customer",
      email: "test@example.com"
    });
  });

  test("should throw an error when header Bearer is invalid and cookie is missing", () => {
    const req = {
      cookies: {},
      headers: { authorization: `Bearer invalid` }
    };
    expect(() => verifiedUserwithTokenOrError(req)).toThrow(jwt.JsonWebTokenError);
  });

  test("should throw an error when both cookie and header Bearer are missing", () => {
    const req = {
      cookies: {},
      headers: {}
    };
    expect(() => verifiedUserwithTokenOrError(req)).toThrow(expect.objectContaining({
    name: 'AppError',
    message: 'Unauthorized',
    statusCode: 401
  }));
  });

  test("should throw an error when cookie token is valid but there is no role in the payload", () => {
    const token = jwt.sign({ sub: "123", email: "test@example.com" }, JWT_SECRET);
    const req = {
      cookies: { accessToken: token },
      headers: {}
    };
    expect(() => verifiedUserwithTokenOrError(req)).toThrow(expect.objectContaining({
    name: 'AppError',
    message: 'Unauthorized',
    statusCode: 401
  }));
  });
});

