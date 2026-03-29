import "server-only";

import { NotificationType, Prisma } from "@prisma/client";

type NotificationInput = {
  userId: string;
  title: string;
  message: string;
  link?: string | null;
  type?: NotificationType;
};

type TransactionClient = Prisma.TransactionClient;

export async function createNotifications(
  tx: TransactionClient,
  notifications: NotificationInput[]
) {
  if (!notifications.length) {
    return;
  }

  await tx.notification.createMany({
    data: notifications.map((notification) => ({
      userId: notification.userId,
      title: notification.title,
      message: notification.message,
      link: notification.link ?? null,
      type: notification.type ?? NotificationType.SYSTEM
    }))
  });
}
