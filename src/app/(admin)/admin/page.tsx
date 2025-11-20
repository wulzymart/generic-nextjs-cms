import { redirect } from "next/navigation";

export default function Page() {
  redirect("/admin/dashboard/overview");
  return <>Coming Soon</>;
}
