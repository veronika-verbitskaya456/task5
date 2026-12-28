import { faker } from "@faker-js/faker";
import "dotenv/config";
import { db } from "./prisma/db.js";

function createRandomUser() {
  return {
    name: faker.person.firstName(),
    email: faker.internet.email(),
    password: faker.internet.password(),
  };
}

async function generateUsers() {
  const users = Array.from({ length: 50 }, createRandomUser);
  await db.orm.public.User.createAll(users);
}

generateUsers()
  .catch((error) => {
    console.error("Error in db", error);
  })
  .finally(async () => {
    await db.$disconnect?.();
  });
