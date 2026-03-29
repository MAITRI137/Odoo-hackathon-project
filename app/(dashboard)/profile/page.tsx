"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { profilePasswordSchema } from "@/lib/validators";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type PasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export default function ProfilePage() {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<PasswordValues>({
    resolver: zodResolver(profilePasswordSchema)
  });

  const onSubmit = handleSubmit(async (values) => {
    const response = await fetch("/api/profile/password", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });
    const result = (await response.json()) as { message: string };

    if (!response.ok) {
      showToast({
        title: "Password update failed",
        description: result.message,
        tone: "error"
      });
      return;
    }

    showToast({
      title: "Password updated",
      description: "Your password was changed successfully.",
      tone: "success"
    });
    reset();
  });

  return (
    <Card title="Profile" subtitle="Change your password after a reset or as part of regular account hygiene.">
      <form className="max-w-xl space-y-4" onSubmit={onSubmit}>
        <Input
          label="Current Password"
          type="password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <Input
          label="New Password"
          type="password"
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <Input
          label="Confirm Password"
          type="password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Button type="submit" loading={isSubmitting}>
          Update Password
        </Button>
      </form>
    </Card>
  );
}
