import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth-helpers";
import { NotFoundError } from "@/lib/errors";
import { handleApiError, jsonOk } from "@/lib/http";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession();

    const notification = await db.notification.findFirst({
      where: {
        id: context.params.id,
        userId: session.user.id
      }
    });

    if (!notification) {
      throw new NotFoundError("Notification not found");
    }

    await db.notification.update({
      where: {
        id: notification.id
      },
      data: {
        isRead: true
      }
    });

    return jsonOk({
      message: "Notification marked as read"
    });
  } catch (error) {
    return handleApiError(error);
  }
}
