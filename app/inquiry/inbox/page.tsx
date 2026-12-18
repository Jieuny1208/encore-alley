import { redirect } from "next/navigation";

// 예전 주소. 관리자 페이지로 옮겼다.
export default function Inbox() {
  redirect("/admin");
}
