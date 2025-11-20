import Link from "next/link";

import { Command } from "lucide-react";

import { RegisterForm } from "../_components/register-form";

export default function RegisterV1() {
  return (
    <div className="flex h-dvh">
      <div className="bg-background flex w-full items-center justify-center p-8">
        <div className="max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <div className="font-medium tracking-tight">Register</div>
            <div className="text-muted-foreground mx-auto max-w-xl">
              Fill in your details below to add a user
            </div>
          </div>
          <div className="space-y-4">
            <RegisterForm />
          </div>
        </div>
      </div>
    </div>
  );
}
