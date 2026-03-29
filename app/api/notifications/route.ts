import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";
import { NOTIFICATIONS_PAGE_SIZE } from "@/lib/constants";

export async function GET() {
  try {
    const session = await requireSession();

    const [notifications, unreadCount] = await Promise.all([
      db.notification.findMany({
        where: {
          userId: session.user.id
        },
        orderBy: {
          createdAt: "desc"
        },
        take: NOTIFICATIONS_PAGE_SIZE
      }),
      db.notification.count({
        where: {
          userId: session.user.id,
          isRead: false
        }
      })
    ]);

    return jsonOk({
      notifications: notifications.map((notification) => ({
        ...notification,
        createdAt: notification.createdAt.toISOString()
      })),
      unreadCount
    });
  } catch (error) {
    return handleApiError(error);
  }
}
