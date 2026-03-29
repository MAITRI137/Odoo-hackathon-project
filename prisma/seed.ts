import bcrypt from "bcryptjs";
import {
  ApprovalRequestStatus,
  ExpenseCategory,
  ExpenseStatus,
  NotificationType,
  PrismaClient,
  UserRole
} from "@prisma/client";

const prisma = new PrismaClient();

function atUtc(date: string) {
  return new Date(`${date}T10:00:00.000Z`);
}

async function main() {
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.approvalRequest.deleteMany();
  await prisma.approvalRuleApprover.deleteMany();
  await prisma.approvalRule.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  const company = await prisma.company.create({
    data: {
      name: "Acme Corp",
      country: "India",
      currency: "INR",
      currencySymbol: "\u20b9"
    }
  });

  const admin = await prisma.user.create({
    data: {
      name: "Admin User",
      email: "admin@expenseflow.demo",
      passwordHash,
      role: UserRole.ADMIN,
      companyId: company.id
    }
  });

  const sarah = await prisma.user.create({
    data: {
      name: "Sarah",
      email: "manager1@expenseflow.demo",
      passwordHash,
      role: UserRole.MANAGER,
      companyId: company.id
    }
  });

  const marc = await prisma.user.create({
    data: {
      name: "Marc",
      email: "manager2@expenseflow.demo",
      passwordHash,
      role: UserRole.MANAGER,
      companyId: company.id
    }
  });

  const john = await prisma.user.create({
    data: {
      name: "John",
      email: "employee1@expenseflow.demo",
      passwordHash,
      role: UserRole.EMPLOYEE,
      companyId: company.id,
      managerId: sarah.id
    }
  });

  const alice = await prisma.user.create({
    data: {
      name: "Alice",
      email: "employee2@expenseflow.demo",
      passwordHash,
      role: UserRole.EMPLOYEE,
      companyId: company.id,
      managerId: sarah.id
    }
  });

  const bob = await prisma.user.create({
    data: {
      name: "Bob",
      email: "employee3@expenseflow.demo",
      passwordHash,
      role: UserRole.EMPLOYEE,
      companyId: company.id,
      managerId: marc.id
    }
  });

  const rule = await prisma.approvalRule.create({
    data: {
      companyId: company.id,
      name: "Standard Approval",
      isManagerApprover: true,
      isSequential: true,
      minimumApprovalPercentage: null,
      approvers: {
        create: [
          {
            approverId: sarah.id,
            sequence: 1,
            isRequired: false
          },
          {
            approverId: marc.id,
            sequence: 2,
            isRequired: false
          }
        ]
      }
    }
  });

  const teamLunch = await prisma.expense.create({
    data: {
      employeeId: john.id,
      title: "Team Lunch",
      description: "Team Lunch",
      category: ExpenseCategory.FOOD,
      date: atUtc("2025-10-04"),
      amount: 5000,
      currency: "INR",
      amountInCompanyCurrency: 5000,
      exchangeRate: 1,
      status: ExpenseStatus.DRAFT,
      remarks: "Pending submission"
    }
  });

  const officeSupplies = await prisma.expense.create({
    data: {
      employeeId: john.id,
      title: "Office Supplies",
      description: "Office Supplies",
      category: ExpenseCategory.EQUIPMENT,
      date: atUtc("2025-10-06"),
      amount: 120,
      currency: "USD",
      amountInCompanyCurrency: 9960,
      exchangeRate: 83,
      status: ExpenseStatus.SUBMITTED,
      remarks: "Awaiting manager review"
    }
  });

  await prisma.approvalRequest.create({
    data: {
      expenseId: officeSupplies.id,
      approverId: sarah.id,
      sequence: 0,
      status: ApprovalRequestStatus.PENDING
    }
  });

  await prisma.auditLog.createMany({
    data: [
      {
        expenseId: officeSupplies.id,
        actorId: john.id,
        actorName: john.name,
        action: "Submitted",
        comments: "Submitted for approval"
      }
    ]
  });

  const hotelStay = await prisma.expense.create({
    data: {
      employeeId: alice.id,
      title: "Hotel Stay",
      description: "Hotel Stay",
      category: ExpenseCategory.ACCOMMODATION,
      date: atUtc("2025-10-03"),
      amount: 15000,
      currency: "INR",
      amountInCompanyCurrency: 15000,
      exchangeRate: 1,
      status: ExpenseStatus.APPROVED,
      remarks: "Approved for reimbursement"
    }
  });

  await prisma.approvalRequest.createMany({
    data: [
      {
        expenseId: hotelStay.id,
        approverId: sarah.id,
        sequence: 0,
        status: ApprovalRequestStatus.APPROVED,
        comments: "Looks good",
        actionedAt: atUtc("2025-10-04")
      },
      {
        expenseId: hotelStay.id,
        approverId: marc.id,
        sequence: 2,
        status: ApprovalRequestStatus.APPROVED,
        comments: "Approved",
        actionedAt: atUtc("2025-10-05")
      }
    ]
  });

  await prisma.auditLog.createMany({
    data: [
      {
        expenseId: hotelStay.id,
        actorId: alice.id,
        actorName: alice.name,
        action: "Submitted",
        comments: "Submitted for approval"
      },
      {
        expenseId: hotelStay.id,
        actorId: sarah.id,
        actorName: sarah.name,
        action: "Approved",
        comments: "Looks good"
      },
      {
        expenseId: hotelStay.id,
        actorId: marc.id,
        actorName: marc.name,
        action: "Approved",
        comments: "Approved"
      },
      {
        expenseId: hotelStay.id,
        actorId: marc.id,
        actorName: marc.name,
        action: "Expense Approved",
        comments: "Final approval completed"
      }
    ]
  });

  const taxiToAirport = await prisma.expense.create({
    data: {
      employeeId: alice.id,
      title: "Taxi to Airport",
      description: "Taxi to Airport",
      category: ExpenseCategory.TRAVEL,
      date: atUtc("2025-10-07"),
      amount: 2500,
      currency: "INR",
      amountInCompanyCurrency: 2500,
      exchangeRate: 1,
      status: ExpenseStatus.REJECTED,
      remarks: "Missing receipt"
    }
  });

  await prisma.approvalRequest.create({
    data: {
      expenseId: taxiToAirport.id,
      approverId: sarah.id,
      sequence: 0,
      status: ApprovalRequestStatus.REJECTED,
      comments: "Missing receipt",
      actionedAt: atUtc("2025-10-08")
    }
  });

  await prisma.auditLog.createMany({
    data: [
      {
        expenseId: taxiToAirport.id,
        actorId: alice.id,
        actorName: alice.name,
        action: "Submitted",
        comments: "Submitted for approval"
      },
      {
        expenseId: taxiToAirport.id,
        actorId: sarah.id,
        actorName: sarah.name,
        action: "Rejected",
        comments: "Missing receipt"
      },
      {
        expenseId: taxiToAirport.id,
        actorId: sarah.id,
        actorName: sarah.name,
        action: "Expense Rejected",
        comments: "Missing receipt"
      }
    ]
  });

  const clientDinner = await prisma.expense.create({
    data: {
      employeeId: bob.id,
      title: "Client Dinner",
      description: "Client Dinner",
      category: ExpenseCategory.FOOD,
      date: atUtc("2025-10-09"),
      amount: 200,
      currency: "EUR",
      amountInCompanyCurrency: 18000,
      exchangeRate: 90,
      status: ExpenseStatus.SUBMITTED,
      remarks: "Awaiting manager review"
    }
  });

  await prisma.approvalRequest.create({
    data: {
      expenseId: clientDinner.id,
      approverId: marc.id,
      sequence: 0,
      status: ApprovalRequestStatus.PENDING
    }
  });

  await prisma.auditLog.createMany({
    data: [
      {
        expenseId: clientDinner.id,
        actorId: bob.id,
        actorName: bob.name,
        action: "Submitted",
        comments: "Submitted for approval"
      }
    ]
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: sarah.id,
        title: "New approval request",
        message: 'John submitted "Office Supplies" and it is waiting for your decision.',
        link: "/manager/approvals",
        type: NotificationType.APPROVAL_ASSIGNED
      },
      {
        userId: alice.id,
        title: "Expense approved",
        message: 'Marc marked "Hotel Stay" as approved.',
        link: `/expenses/${hotelStay.id}`,
        type: NotificationType.EXPENSE_APPROVED,
        isRead: true
      },
      {
        userId: alice.id,
        title: "Expense rejected",
        message: 'Sarah marked "Taxi to Airport" as rejected. Comment: Missing receipt',
        link: `/expenses/${taxiToAirport.id}`,
        type: NotificationType.EXPENSE_REJECTED
      },
      {
        userId: bob.id,
        title: "Expense submitted",
        message: '"Client Dinner" is in the approval workflow and waiting for review.',
        link: `/expenses/${clientDinner.id}`,
        type: NotificationType.APPROVAL_ACTIVITY
      },
      {
        userId: marc.id,
        title: "New approval request",
        message: 'Bob submitted "Client Dinner" and it is waiting for your decision.',
        link: "/manager/approvals",
        type: NotificationType.APPROVAL_ASSIGNED
      }
    ]
  });

  console.log("Seed complete");
  console.log({
    company: company.name,
    admin: admin.email,
    managers: [sarah.email, marc.email],
    employees: [john.email, alice.email, bob.email],
    ruleId: rule.id,
    draftExpenseId: teamLunch.id
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
