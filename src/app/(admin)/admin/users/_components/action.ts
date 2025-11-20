"use server";

import { auth } from "@/lib/auth";
import { FormSchema } from "./register-form";
import { z } from "zod";
import { Role } from "@/lib/permissions";

export async function registerUser(data: z.infer<typeof FormSchema>) {
  try {
    const res = await auth.api.createUser({
      body: {
        email: data.email,
        password: data.password,
        name: data.name,
        role: data.role as Role,
      },
    });
    return {
      success: true,
      user: res.user,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      error: error as Error,
    };
  }
}
