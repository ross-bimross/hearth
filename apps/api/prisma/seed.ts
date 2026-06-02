import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const childName = process.env.SEED_CHILD_NAME ?? "Olivia";
  const childDob = new Date(process.env.SEED_CHILD_DOB ?? "2025-01-01");

  const parentPhone = process.env.SEED_PARENT_PHONE;
  if (!parentPhone) {
    throw new Error(
      "SEED_PARENT_PHONE required (E.164, e.g. +447700900000) — this is the WhatsApp number you'll message from",
    );
  }
  const parentName = process.env.SEED_PARENT_NAME ?? "Parent";
  const nannyPhone = process.env.SEED_NANNY_PHONE;
  const nannyName = process.env.SEED_NANNY_NAME ?? "Nanny";

  const child = await prisma.child.upsert({
    where: { id: "seed-child" },
    update: { name: childName, dateOfBirth: childDob },
    create: { id: "seed-child", name: childName, dateOfBirth: childDob },
  });

  await prisma.careTeamMember.upsert({
    where: { phone: parentPhone },
    update: { name: parentName, role: "parent", childId: child.id },
    create: { name: parentName, role: "parent", phone: parentPhone, childId: child.id },
  });

  if (nannyPhone) {
    await prisma.careTeamMember.upsert({
      where: { phone: nannyPhone },
      update: { name: nannyName, role: "nanny", childId: child.id },
      create: { name: nannyName, role: "nanny", phone: nannyPhone, childId: child.id },
    });
  }

  console.log(`seeded child ${child.id} (${childName}) with care team`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
