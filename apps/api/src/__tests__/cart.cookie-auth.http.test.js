import { describe, test, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app.js";
import { registerAndLogin } from "../test_helpers/authHelper.js";
import { createCart } from "../test_helpers/cartHelper.js";
import { JWT_SECRET } from "../config/env.js";

function getCartService() {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { services } = require('../composition/root');
  return services.cartService;
}

function adminToken() {
  return jwt.sign(
    { sub: "admin-test", role: "admin" },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

describe("Cart mutations on a claimed cart", () => {
  test("should accept the accessToken cookie (no Authorization header) on the user's own cart", async () => {
    // registerAndLogin returns the token extracted from the Set-Cookie header
    const token = await registerAndLogin(app, "cart-cookie");
    const cookie = `accessToken=${token}`;

    // The user's own cart (claimed: it gets a userId)
    const meRes = await request(app).get("/api/cart/me").set("Cookie", cookie);
    expect(meRes.status).toBe(200);
    const cartId = meRes.body.data.cart.cartId;

    const productRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Cookie Cart Product", priceUSD: 10, stock: 5, category: "Test" });
    expect(productRes.status).toBe(201);
    const productId = productRes.body.data.id;

    // Only the cookie, exactly like the real web app
    const addRes = await request(app)
      .post(`/api/cart/${cartId}/items`)
      .set("Cookie", cookie)
      .send({ productId, quantity: 1 });

    expect(addRes.status).toBe(200);
  });

  test("should reject the accessToken cookie on another user's cart", async () => {
    const firstToken = await registerAndLogin(app, "cart-cookie");
    const firstCookie = `accessToken=${firstToken}`;

    const secondToken = await registerAndLogin(app, "cart-cookie-2");
    const secondCookie = `accessToken=${secondToken}`;

    // Get the cart for the first user
    const firstRes = await request(app).get("/api/cart/me").set("Cookie", firstCookie);
    expect(firstRes.status).toBe(200);
    const firstUserCartId = firstRes.body.data.cart.cartId;

    // create a product to attempt adding to the first user's cart
    const productRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Another Product", priceUSD: 10, stock: 5, category: "Test" });
    expect(productRes.status).toBe(201);
    const productId = productRes.body.data.id;

    const preConditionRes = await request(app)
      .get(`/api/cart/${firstUserCartId}`)
      .set("Cookie", firstCookie);
    expect(preConditionRes.status).toBe(200);
    expect(preConditionRes.body.data.userId).toBeDefined();

    // Attempt to add item to another user's cart using only the cookie
    const addWrongCookieRes = await request(app)
      .post(`/api/cart/${firstUserCartId}/items`)
      .set("Cookie", secondCookie)
      .send({ productId, quantity: 1 });

    expect(addWrongCookieRes.status).toBe(403);
  });

  test("should reject the accessToken if the cookie is invalid", async () => {
    const token = await registerAndLogin(app, "cart-cookie");
    const cookie = `accessToken=${token}`;

    // Attempt to access the user's own cart with an invalid cookie
    const meRes = await request(app).get("/api/cart/me").set("Cookie", cookie);
    expect(meRes.status).toBe(200);
    const cartId = meRes.body.data.cart.cartId;

    const productRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Invalid Cookie Product", priceUSD: 10, stock: 5, category: "Test" });
    expect(productRes.status).toBe(201);
    const productId = productRes.body.data.id;

    const addItemRes = await request(app)
      .post(`/api/cart/${cartId}/items`)
      .set("Cookie", 'accessToken=invalidtoken')
      .send({ productId, quantity: 1 });
    expect(addItemRes.status).toBe(401);
  });

  test("Admin should be able to access any user's cart", async () => {
    // Create a cart for another user (cart with owner)
    const otherToken = await registerAndLogin(app, "other-user");
    const otherCookie = `accessToken=${otherToken}`;

    const otherCartRes = await request(app)
      .get("/api/cart/me")
      .set("Cookie", otherCookie)
    expect(otherCartRes.status).toBe(200);
    const otherCartId = otherCartRes.body.data.cart.cartId;

    // Create a product to add to the cart
    const productRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Admin Product", priceUSD: 10, stock: 5, category: "Test" });
    expect(productRes.status).toBe(201);
    const productId = productRes.body.data.id;

    // Add the product to the other user's cart
    const addRes = await request(app)
      .post(`/api/cart/${otherCartId}/items`)
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ productId, quantity: 1 });
    expect(addRes.status).toBe(200);

    // Admin attempts to access another user's cart
    const adminRes = await request(app)
      .get(`/api/cart/${otherCartId}`)
      .set("Authorization", `Bearer ${adminToken()}`);
    expect(adminRes.status).toBe(200);
  });

  test("should reject a cart secret even is valid", async () => {
    const token = await registerAndLogin(app, "cart-cookie");

    const createProductRes = await request(app)
    .post("/api/products")
    .set("Authorization", `Bearer ${adminToken()}`)
    .send({
    name: "New product",
    priceUSD: 10,
    stock: 5,
    category: "Test",
    });
    expect(createProductRes.status).toBe(201);
    const productId = createProductRes.body.data.id;

    const { cartId, cartSecret } = await createCart(app)

    const addItemRes = await request(app)
    .post(`/api/cart/${cartId}/items`)
    .set("X-Cart-Secret", cartSecret)
    .send({ productId, quantity: 1 });
    expect( addItemRes.status).toBe(200);

    // assign own using assignToUser func within a root service
    const decodedToken = jwt.verify(token, JWT_SECRET);
    const cartService = getCartService();
    await cartService.assignCartToUser(cartId, decodedToken.sub);

    // attempt to do something in the cart with a secret cart after assign ownership
    const addItemResAfterAssing = await request(app)
      .post(`/api/cart/${cartId}/items`)
      .set("X-Cart-Secret", cartSecret)
      .send({ productId, quantity: 1 });
    expect(addItemResAfterAssing.status).toBe(401);
  });
});