import { describe, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { createUser, loginCookie } from "../../../../test/db.js";
import { gradingFixture, scores } from "../writing-helpers.js";

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền chấm bài Writing", () => {
  it("[TC-082][AC2-US-AUTH-03] requires owner even on replay and denies students", async () => {
    const { s, api, publish } = await gradingFixture();
    const other = await createUser({ role: "teacher", email: "another@demo.com" });
    const foreign = await loginCookie(s.app, other.email);
    for (const [cookie, code] of [[foreign, 404], [s.cookie, 403]] as const) {
      await api(cookie).work().expect(code);
      await api(cookie).draft().send({ scores }).expect(code);
      await api(cookie).publish().send({ scores }).expect(code);
    }
    await publish().send({ scores }).expect(200);
    await prisma.class.update({ where: { id: s.classId }, data: { ownerId: other.id } });
    await publish().send({ scores }).expect(404);
  });
});
