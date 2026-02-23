"use strict";
/**
 * Integration tests for Journal API.
 * These run against the Firebase Emulator Suite.
 *
 * Setup: firebase emulators:start --only firestore,auth
 * Run:   npm run test -- --testPathPattern=integration
 */
Object.defineProperty(exports, "__esModule", { value: true });
describe("Journal API (Integration)", () => {
    // TODO: start emulator, create test user, mint ID token
    test.skip("POST /journal/analyze returns 201 with analysis", async () => {
        // const app = createJournalApp();
        // const res = await request(app)
        //   .post("/journal/analyze")
        //   .set("Authorization", "Bearer <test-token>")
        //   .send({ text: "Today was productive and fulfilling." });
        // expect(res.status).toBe(201);
        // expect(res.body.data.sentiment).toBeDefined();
    });
    test.skip("GET /journal/list returns paginated entries", async () => {
        // TODO
    });
});
//# sourceMappingURL=journal.integration.spec.js.map