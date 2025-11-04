import { PrismaClient, TransactionType } from '../generated/prisma/client';
import { fakerEN } from '@faker-js/faker';
const faker: typeof import('@faker-js/faker').faker = fakerEN;

const prisma = new PrismaClient();

async function main() {
  const account = await prisma.bankAccount.create({
    data: {
      account_name: 'Main Account',
      balance: 0,
    },
  });

  let balance = 0;

  const transactions: {
    date: Date;
    type: TransactionType;
    price: number;
    balance_after: number;
    bankAccountId: number;
  }[] = [];

  for (let i = 0; i < 10_000; i++) {
    const typesArray: TransactionType[] = [
      TransactionType.income,
      TransactionType.expense,
    ];
    const type: TransactionType =
      typesArray[Math.floor(Math.random() * typesArray.length)];
    const price = Number(
      faker.number.float({ min: 10, max: 1000, multipleOf: 0.01 }),
    );
    balance += type === 'income' ? price : -price;

    // Generate a recent date and validate the result at runtime.
    let generatedDate: unknown;
    try {
      generatedDate = faker.date.recent({ days: 365 });
    } catch {
      generatedDate = undefined;
    }
    const safeDate = generatedDate instanceof Date ? generatedDate : new Date();

    transactions.push({
      date: safeDate,
      type,
      price,
      balance_after: balance,
      bankAccountId: account.id,
    });
  }

  await prisma.transaction.createMany({
    data: transactions,
  });

  await prisma.bankAccount.update({
    where: { id: account.id },
    data: { balance },
  });

  console.log('✅ Seed completed: 10,000 transactions');
}
main()
  .catch((e: unknown) => {
    if (e instanceof Error) {
      console.error(e.message);
    } else {
      console.error(e);
    }
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
