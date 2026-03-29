import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";

export async function PATCH() {
  try {
    const session = await requireSession();

    await db.notification.updateMany({
      where: {
        userId: session.user.id,
        isRead: false
      },
      data: {
        isRead: true
      }
    });

    return jsonOk({
      message: "All notifications were marked as read"
    });
  } catch (error) {
    return handleApiError(error);
  }
}
