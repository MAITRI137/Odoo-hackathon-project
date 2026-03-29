import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { ValidationAppError } from "@/lib/errors";
import { handleApiError, jsonOk } from "@/lib/http";
import { userUpdateSchema } from "@/lib/validators";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = userUpdateSchema.parse(body);

    const user = await db.user.findFirst({
      where: {
        id: context.params.id,
        companyId: session.user.companyId
      },
      include: {
        directReports: {
          select: { id: true }
        }
      }
    });

    if (!user) {
      throw new ValidationAppError("User not found");
    }

    if (user.role === "ADMIN") {
      throw new ValidationAppError("The original admin account cannot be edited from this page");
    }

    if (parsed.managerId === user.id) {
      throw new ValidationAppError("A user cannot be their own manager", {
        managerId: ["A user cannot be their own manager"]
      });
    }

    if (parsed.managerId && user.directReports.some((report) => report.id === parsed.managerId)) {
      throw new ValidationAppError("A direct report cannot be assigned as this user's manager", {
        managerId: ["Choose a manager outside this user's current reporting chain"]
      });
    }

    if (parsed.managerId) {
      const manager = await db.user.findFirst({
        where: {
          id: parsed.managerId,
          companyId: session.user.companyId,
          role: "MANAGER"
        }
      });

      if (!manager) {
        throw new ValidationAppError("Selected manager is invalid", {
          managerId: ["Selected manager is invalid"]
        });
      }
    }

    if (parsed.role !== "MANAGER" && user.directReports.length > 0) {
      throw new ValidationAppError(
        "Reassign this manager's direct reports before changing their role",
        {
          role: ["Reassign direct reports before changing this manager's role"]
        }
      );
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        name: parsed.name,
        role: parsed.role,
        managerId: parsed.managerId ?? null
      }
    });

    return jsonOk({ message: "User updated successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["ADMIN"]);

    const user = await db.user.findFirst({
      where: {
        id: context.params.id,
        companyId: session.user.companyId
      },
      select: {
        id: true,
        name: true,
        role: true,
        _count: {
          select: {
            directReports: true,
            expenses: true,
            assignedApprovals: true,
            auditLogs: true,
            approvalRuleApprovals: true
          }
        }
      }
    });

    if (!user) {
      throw new ValidationAppError("User not found");
    }

    if (user.role === "ADMIN" || user.id === session.user.id) {
      throw new ValidationAppError("The original admin account cannot be deleted");
    }

    const blockers: string[] = [];

    if (user._count.expenses > 0) {
      blockers.push("submitted expenses");
    }

    if (user._count.assignedApprovals > 0) {
      blockers.push("approval records");
    }

    if (user._count.auditLogs > 0) {
      blockers.push("audit log history");
    }

    if (user._count.approvalRuleApprovals > 0) {
      blockers.push("approval rule assignments");
    }

    if (blockers.length > 0) {
      throw new ValidationAppError(
        `This user cannot be deleted because they are linked to ${blockers.join(", ")}.`
      );
    }

    await db.$transaction(async (tx) => {
      if (user._count.directReports > 0) {
        await tx.user.updateMany({
          where: {
            companyId: session.user.companyId,
            managerId: user.id
          },
          data: {
            managerId: null
          }
        });
      }

      await tx.user.delete({
        where: {
          id: user.id
        }
      });
    });

    return jsonOk({
      message:
        user._count.directReports > 0
          ? `${user.name} was deleted and their direct reports were unassigned.`
          : `${user.name} was deleted successfully.`
    });
  } catch (error) {
    return handleApiError(error);
  }
}
