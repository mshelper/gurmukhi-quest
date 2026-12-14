"use client";

import { useRouter } from "next/navigation";
import { postJson } from "./client-api";

export function SwitchPlayer() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-btn"
      onClick={() => {
        void postJson("/api/students/logout").then(() => {
          router.push("/join");
          router.refresh();
        });
      }}
    >
      Switch player
    </button>
  );
}
