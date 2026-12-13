import { betterAuth } from "better-auth";
import { getPool, query } from "../src/db/pool";
import { ensureAppUser } from "../src/lib/current-user";
import { saveNote } from "../src/services/notes.service";
import { createResource } from "../src/services/resources.service";
import { createSection } from "../src/services/sections.service";
import { createSubject, listSubjects } from "../src/services/subjects.service";
import { createTopic, updateTopic } from "../src/services/topics.service";

const DEMO_EMAIL = "learner@example.com";
const DEMO_PASSWORD = "TestPassword123!";

async function ensureDemoAuthUser(): Promise<string> {
  const existing = await query<{ id: string }>(
    `SELECT id FROM "user" WHERE email = $1`,
    [DEMO_EMAIL]
  );
  if (existing.rows[0]) {
    return existing.rows[0].id;
  }

  const seedAuth = betterAuth({
    database: getPool(),
    secret: process.env.BETTER_AUTH_SECRET || "seed-only-dev-secret-32-characters",
    emailAndPassword: { enabled: true },
  });

  const created = await seedAuth.api.signUpEmail({
    body: {
      name: "Demo Learner",
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    },
  });

  return created.user.id;
}

async function main() {
  const authSubject = await ensureDemoAuthUser();
  const userId = await ensureAppUser("better-auth", authSubject);
  const existing = await listSubjects(userId, { archived: false, limit: 1 });

  if (existing.items.length > 0) {
    console.log(`Seed data already present for ${DEMO_EMAIL}.`);
    return;
  }

  const subject = await createSubject(userId, {
    title: "Data Structures & Algorithms",
    description: "Core trees, graphs, and dynamic programming patterns.",
    goal: "Complete core tree and graph topics",
  });

  const trees = await createSection(userId, subject.id, "Trees");
  const bst = await createTopic(userId, trees.id, "Binary Search Trees");
  await updateTopic(userId, bst.id, { status: "learning", priority: "high" });
  await saveNote(userId, bst.id, null, {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "In-order traversal of a BST yields keys in sorted order.",
          },
        ],
      },
    ],
  });
  await createResource(userId, bst.id, {
    title: "Visualgo BST",
    url: "https://visualgo.net/en/bst",
  });

  const avl = await createTopic(userId, trees.id, "AVL Trees");
  await updateTopic(userId, avl.id, { status: "completed" });

  console.log(`Seeded demo user (${DEMO_EMAIL}) and sample subject.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await getPool().end();
  });
