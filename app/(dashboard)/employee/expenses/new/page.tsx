"use client";

import { ExpenseForm } from "@/components/expenses/ExpenseForm";
import { RoleGate } from "@/components/layout/RoleGate";

export default function NewExpensePage() {
  return (
    <RoleGate roles={["EMPLOYEE"]}>
      <ExpenseForm mode="create" />
    </RoleGate>
  );
}
